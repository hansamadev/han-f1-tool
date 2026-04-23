import { SimulationScenario, LapResult, SimulationRun, SimulationMetrics, Tire, RaceReport, Track, WeatherCondition, Car, Driver, Strategy, Language } from "../models";
import { generateGaussianNoise, RandomGenerator } from "./math";
import { calculatePosition } from "./competitors";
import { generateRaceReport, ReportAnalysisData } from "./reportGenerator";
import { calculateOptimalStrategy } from "./strategyOptimizer";
import { generatePostRaceAdvice } from "./advice";
import tiresData from "../../data/tires.json";

const TIRES: Tire[] = tiresData as Tire[];

function getTireDef(id: string): Tire { return TIRES.find((t) => t.id === id) || TIRES[1]; }

interface LapState {
  lapNumber: number;
  isPitLap: boolean;
  isSafetyCar: boolean;
  isVsc: boolean;
  isRedFlag: boolean;
  isMechanicalIssueActive: boolean;
}

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

const memoCache = new Map<string, { tireWeight: number, tireDegIndex: number }>();

/**
 * LAYER 1: NORMALIZER
 * Converts numeric profile inputs into strict 1.0 baseline multipliers.
 */
function getNormalizedModifiers(scenario: SimulationScenario, tire: Tire, lapsOnTire: number) {
  // Car Performance Vector (1.0 = baseline. Lower is faster.)
  // Cornering replaces downforce. High cornering & straight speed reduce the weight.
  const aeroBalance = (scenario.car.cornering + scenario.car.straightSpeed) / 2.0;
  const carWeight = clamp(1.0 - (aeroBalance - 0.8) * 0.1, 0.95, 1.05); 

  // Driver Pacing Vector
  // High aggression lowers lap time weight, consistency flattens it.
  const driverPush = (scenario.driver.aggression * 0.8) + (scenario.driver.consistency * 0.2);
  const driverWeight = clamp(1.0 - (driverPush - 0.7) * 0.05, 0.97, 1.03);

  const cacheKey = `${tire.id}-${lapsOnTire}-${scenario.driver.aggression}-${scenario.driver.tireManagement}-${scenario.car.tireDegradationRate}-${scenario.track.abrasion}`;
  if (memoCache.has(cacheKey)) {
    const cached = memoCache.get(cacheKey)!;
    return { carWeight, driverWeight, tireWeight: cached.tireWeight, tireDegIndex: cached.tireDegIndex };
  }

  // Phase 1: Warmup Penalty (Smooth exponential decay)
  let warmupPenalty = 0;
  if (tire.id !== "wet" && tire.id !== "intermediate") {
     warmupPenalty = Math.max(0, 0.02 * Math.exp(-lapsOnTire));
  }

  // Tire Wear Vector
  const effectiveAggr = scenario.driver.aggression * 0.2; 
  const effectiveMng = 1 - (scenario.driver.tireManagement * 0.15); 
  const wearRate = tire.degradationRate * scenario.track.abrasion * scenario.car.tireDegradationRate * (1 + effectiveAggr) * effectiveMng;
  
  // Phase 2: Stable Window
  let tireDegIndex = Math.max(1, lapsOnTire) * wearRate;
  
  // Phase 3: Degradation Cliff
  if (lapsOnTire > tire.optimalWindow) {
    tireDegIndex += Math.exp(tire.alphaExponent * effectiveMng * (lapsOnTire - tire.optimalWindow)) * wearRate;
  }
  
  const tireCompoundWeight = 1.0 + (tire.basePaceAdvantage * 0.01) + warmupPenalty;
  const tireDegWeight = 1.0 + (tireDegIndex * 0.015);
  const tireWeight = clamp(tireCompoundWeight * tireDegWeight, 0.90, 1.10);

  memoCache.set(cacheKey, { tireWeight, tireDegIndex });

  return {
    carWeight,
    driverWeight,
    tireWeight,
    tireDegIndex
  };
}

/**
 * LAYER 2: CORE LOOP - PURE MULTIPLICATIVE WEIGHTS
 */
export function simulateLap(
  scenario: SimulationScenario,
  currentTire: string,
  lapsOnTire: number,
  state: LapState,
  rng: RandomGenerator
): { time: number; wear: number; dnfRisk: number; fuelBonus: number; rubberBonus: number; trafficPenalty: number } {
  
  const tire = getTireDef(currentTire);
  const track = scenario.track;
  
  // Weights Fetch
  const weights = getNormalizedModifiers(scenario, tire, lapsOnTire);

  // Variable Isolation
  let weatherWeight = 1.0;
  let trackWeight = 1.0;
  let strategyModifier = 0; // Flat time adjustments (e.g., Pit stops)
  
  // 1. Weather Impact
  let rainIntensity = 0;
  if (scenario.weatherTimeline && scenario.weatherTimeline.length > 0) {
    const activeCondition = [...scenario.weatherTimeline].reverse().find(w => w.lapStart <= state.lapNumber);
    if (activeCondition) rainIntensity = activeCondition.intensity;
  }
  const isWetTire = currentTire === "intermediate" || currentTire === "wet";

  if (rainIntensity > 0.5) weatherWeight = isWetTire ? 1.15 : 1.50;
  else if (rainIntensity > 0.1) weatherWeight = isWetTire ? 1.05 : 1.25;
  else if (rainIntensity === 0 && isWetTire) {
    weatherWeight = 1.10;
    weights.tireDegIndex *= 3.0; // Slicks wear instantly
  }

  // 2. Track & Fuel Evolution
  // Fuel burn naturally makes the car lighter = subtracts from weight.
  const fuelBurnGain = state.lapNumber * 0.0005; // Drop weight fractionally per lap
  const rubberEvolutionGain = rainIntensity > 0 ? 0 : state.lapNumber * 0.0001;
  trackWeight = clamp(1.0 - fuelBurnGain - rubberEvolutionGain, 0.98, 1.02);

  // 3. Traffic Edge Cases
  let trafficPenalty = 0;
  if (state.lapNumber < 5) {
    const delayFactor = (scenario.startingPosition - 1) / 19.0;
    trafficPenalty = (2.0 * delayFactor) / Math.max(1, state.lapNumber);
    strategyModifier += trafficPenalty;
  }

  // 4. Edge Cases Flat Adjustments
  if (state.isRedFlag) {
    // Red flag nullifies pace offsets temporarily
  } else if (state.isSafetyCar) {
    trackWeight *= 1.35; // Neutralized pace
  } else if (state.isVsc) {
    trackWeight *= 1.15;
  }

  if (state.isMechanicalIssueActive) {
    strategyModifier += 1.5;
  }

  if (state.isPitLap) {
    let rawPit = track.pitLoss;
    if (state.isSafetyCar || state.isVsc) rawPit *= 0.6;
    strategyModifier += rawPit;
  }

  // 5. Stochastic Noise
  const isNeutralized = state.isSafetyCar || state.isVsc || state.isRedFlag;
  const standardDev = isNeutralized ? 0.01 : (1.05 - scenario.driver.consistency);
  const lapVariance = generateGaussianNoise(rng, 0, standardDev);

  // 6. DNF Risk
  let environmentRiskDrop = rainIntensity > 0.5 && !isWetTire ? 0.2 : 0;
  let dnfRisk = (scenario.driver.riskTolerance * 0.005) + ((1 - scenario.car.stability) * 0.005) + environmentRiskDrop;

  // Weather clamp overrides
  weatherWeight = clamp(weatherWeight, 0.85, 1.15);

  let rawLapTime = 
    (track.baseLapTime * weights.carWeight * weights.driverWeight * trackWeight * weights.tireWeight * weatherWeight);

  let rawDelta = rawLapTime - track.baseLapTime;

  // Bounding limits
  const isExtreme = state.isSafetyCar || state.isVsc || rainIntensity > 0 || lapsOnTire > tire.maxLaps;
  const maxDeltaAllowed = isExtreme ? 8.0 : 3.0;

  if (rawDelta > maxDeltaAllowed) {
     rawDelta = maxDeltaAllowed; // Clamp extreme bleeding
  } else if (rawDelta < -3.0) {
     rawDelta = -3.0; // Clamp impossible alien pacing
  }

  let finalTime = track.baseLapTime + rawDelta + strategyModifier + lapVariance;

  // Extreme Post-Processing Boundary Check
  const absoluteMaxLapTime = track.baseLapTime * (isExtreme ? 1.6 : 1.35) + strategyModifier;
  const absoluteMinLapTime = track.baseLapTime * (rainIntensity > 0 ? 1.05 : 0.95);
  finalTime = clamp(finalTime, absoluteMinLapTime, absoluteMaxLapTime);

  // SYSTEM METASTABILITY FAILSAFE
  if (isNaN(finalTime) || !isFinite(finalTime)) {
    finalTime = track.baseLapTime + lapVariance;
  }

  return { time: finalTime, wear: weights.tireDegIndex, dnfRisk, fuelBonus: fuelBurnGain * 100, rubberBonus: rubberEvolutionGain * 100, trafficPenalty };
}

export function simulateRace(scenario: SimulationScenario, runId: number): SimulationRun {
  const rng = new RandomGenerator(runId + 9999);
  const laps: LapResult[] = [];
  
  let currentTire = scenario.startingTire;
  let lapsOnTire = 0;
  let totalTime = 0;
  let dnf = false;

  let scActiveLaps = 0;
  let vscActiveLaps = 0;
  let mechActiveLaps = 0;
  let totalSCLaps = 0;
  let totalVSCLaps = 0;
  let redFlags = 0;
  let mechanicalAnomalies = 0;

  if (!scenario.weatherTimeline || scenario.weatherTimeline.length === 0) {
    scenario.weatherTimeline = [{ lapStart: 1, intensity: 0 }];
  }

  for (let lap = 1; lap <= scenario.track.laps; lap++) {
    let isRedFlagLap = false;
    
    if (scActiveLaps === 0 && vscActiveLaps === 0) {
      const chance = rng.next();
      if (chance < scenario.track.safetyCarProbability) {
        if (rng.next() < 0.1) {
          isRedFlagLap = true;
          redFlags++;
        } else {
          scActiveLaps = 3; 
        }
      } else if (chance < (scenario.track.safetyCarProbability * 1.5)) {
        vscActiveLaps = 2;
      }
    }

    if (scActiveLaps > 0) { scActiveLaps--; totalSCLaps++; }
    if (vscActiveLaps > 0) { vscActiveLaps--; totalVSCLaps++; }

    // Mech Event
    if (mechActiveLaps === 0 && rng.next() < ((1 - scenario.car.stability) * 0.05)) {
      mechActiveLaps = 4;
      mechanicalAnomalies++;
    }
    if (mechActiveLaps > 0) mechActiveLaps--;

    const pitStopTask = scenario.strategy.find(stop => stop.lapNumber === lap);
    const isPitLap = !!pitStopTask || (isRedFlagLap && lapsOnTire > 5);

    const state: LapState = {
      lapNumber: lap,
      isPitLap,
      isSafetyCar: scActiveLaps > 0,
      isVsc: vscActiveLaps > 0,
      isRedFlag: isRedFlagLap,
      isMechanicalIssueActive: mechActiveLaps > 0
    };

    const { time, wear, dnfRisk, fuelBonus, rubberBonus, trafficPenalty } = simulateLap(scenario, currentTire, lapsOnTire, state, rng);
    
    laps.push({
      lapNumber: lap,
      time,
      tireWear: wear,
      tireCompound: currentTire,
      pitted: state.isPitLap,
      fuelWeightBonus: fuelBonus,
      rubberEvolutionBonus: rubberBonus,
      trafficPenalty
    });

    totalTime += time;

    // Terminal Disasters
    const tireBlowoutRisk = getTireDef(currentTire).maxLaps < lapsOnTire ? 0.3 : 0;
    if (rng.next() < (dnfRisk + tireBlowoutRisk) && !isRedFlagLap) {
      dnf = true;
      break; 
    }

    if (state.isPitLap) {
      if (pitStopTask) currentTire = pitStopTask.nextTireCompound;
      lapsOnTire = 0;
    } else {
      lapsOnTire++;
    }
  }

  return {
    runId,
    totalTime: dnf ? 999999 : totalTime,
    laps,
    dnf,
    safetyCarLaps: totalSCLaps,
    vscLaps: totalVSCLaps,
    redFlagsCount: redFlags,
    mechanicalAnomaliesCount: mechanicalAnomalies
  };
}

function generateDeterministicOpponents(baseScenario: SimulationScenario, masterRng: RandomGenerator): number[] {
  const opponents: number[] = [];

  for (let i = 0; i < 19; i++) {
    const oppScenario: SimulationScenario = JSON.parse(JSON.stringify(baseScenario));
    
    // Vary the car capabilities based on grid position (i)
    const gridOffset = (i / 19.0) - 0.5; // -0.5 to 0.5
    
    oppScenario.car.cornering = clamp(baseScenario.car.cornering - gridOffset * 0.15, 0.5, 1.0);
    oppScenario.car.straightSpeed = clamp(baseScenario.car.straightSpeed - gridOffset * 0.15, 0.5, 1.0);
    
    oppScenario.driver.aggression = clamp(baseScenario.driver.aggression + generateGaussianNoise(masterRng, 0, 0.2), 0.1, 1.0);
    oppScenario.driver.consistency = clamp(baseScenario.driver.consistency + generateGaussianNoise(masterRng, 0, 0.2), 0.1, 1.0);

    // Dynamic AI Strategy Selection
    const isWet = oppScenario.weatherTimeline.some(w => w.intensity > 0.5);
    if (isWet) {
       oppScenario.startingTire = "intermediate";
       oppScenario.strategy = [{ lapNumber: Math.floor(oppScenario.track.laps * 0.5), nextTireCompound: "wet" }];
    } else {
       if (i % 3 === 0) {
          oppScenario.startingTire = "soft";
          oppScenario.strategy = [{ lapNumber: Math.floor(oppScenario.track.laps * 0.3), nextTireCompound: "hard" }];
       } else if (i % 3 === 1) {
          oppScenario.startingTire = "medium";
          oppScenario.strategy = [{ lapNumber: Math.floor(oppScenario.track.laps * 0.45), nextTireCompound: "hard" }];
       } else {
          oppScenario.startingTire = "hard";
          oppScenario.strategy = [{ lapNumber: Math.floor(oppScenario.track.laps * 0.6), nextTireCompound: "medium" }];
       }
    }

    // Run the AI precisely once using a deterministic test seed
    const oppRun = simulateRace(oppScenario, 99999);
    opponents.push(oppRun.totalTime);
  }

  return opponents.sort((a,b) => a - b);
}

/**
 * LAYER 3: AGGREGATION ENGINE
 */
export function runMonteCarlo(
  scenario: SimulationScenario, 
  iterations: number = 1000,
  lang: Language = "en"
): SimulationMetrics {
  const t0 = performance.now();
  
  // Pre-Flight Strategy Validation & Enforcement
  if (scenario.strategy.length > 3) {
      scenario.strategy = scenario.strategy.slice(0, 3);
  }
  
  // Basic sanity check: stints must be > 2 laps
  scenario.strategy.sort((a,b) => a.lapNumber - b.lapNumber);
  let lastPit = 0;
  scenario.strategy = scenario.strategy.filter(st => {
     if (st.lapNumber - lastPit < 2) return false;
     lastPit = st.lapNumber;
     return true;
  });

  const masterRng = new RandomGenerator(scenario.seed !== undefined ? scenario.seed : 8888); 
  const runs: SimulationRun[] = [];
  
  const competitors = generateDeterministicOpponents(scenario, masterRng);
  const positions: number[] = [];
  
  let dnfCount = 0;
  let globalRedFlagCount = 0;
  let globalMechFailureCount = 0;
  let globalVscCount = 0;
  let globalScCount = 0;

  for (let i = 0; i < iterations; i++) {
    const run = simulateRace(scenario, i + 1000); 
    runs.push(run);
    
    globalRedFlagCount += run.redFlagsCount > 0 ? 1 : 0;
    globalMechFailureCount += run.mechanicalAnomaliesCount > 0 ? 1 : 0;
    globalScCount += run.safetyCarLaps > 0 ? 1 : 0;
    globalVscCount += run.vscLaps > 0 ? 1 : 0;

    if (run.dnf) {
      dnfCount++;
      positions.push(20); 
    } else {
      positions.push(calculatePosition(run.totalTime, competitors));
    }
  }
  
  const distribution: Record<number, number> = {};
  for (let i = 1; i <= 20; i++) distribution[i] = 0;
  
  let totalFinish = 0;
  let bestFinish = 20;
  let worstFinish = 1;

  for (const pos of positions) {
    distribution[pos]++;
    totalFinish += pos;
    if (pos < bestFinish) bestFinish = pos;
    if (pos > worstFinish) worstFinish = pos;
  }

  const averageFinish = totalFinish / iterations;
  let squaredDiffs = 0;
  for (const pos of positions) {
    squaredDiffs += Math.pow(pos - averageFinish, 2);
  }
  const variance = squaredDiffs / iterations;
  const standardDeviation = Math.sqrt(variance);

  // Percentiles
  const sortedPositions = [...positions].sort((a, b) => a - b);
  const p10 = sortedPositions[Math.floor(iterations * 0.10)];
  const p50 = sortedPositions[Math.floor(iterations * 0.50)];
  const p90 = sortedPositions[Math.floor(iterations * 0.90)];
  
  let globalMaxWear = 0;
  let totalLapTimeSum = 0;
  let totalLapsCount = 0;

  for (const r of runs) {
    if (r.laps.length > 0) {
       for (const lap of r.laps) {
         if (lap.tireWear > globalMaxWear) globalMaxWear = lap.tireWear;
         totalLapTimeSum += lap.time;
         totalLapsCount++;
       }
    }
  }

  const trueAvgLapTime = totalLapsCount > 0 ? (totalLapTimeSum / totalLapsCount) : scenario.track.baseLapTime;

  let abstractWeather = "dry"; 
  if (scenario.weatherTimeline && scenario.weatherTimeline.length > 0) {
    abstractWeather = scenario.weatherTimeline[0].intensity > 0.5 ? "heavy_rain" : (scenario.weatherTimeline[0].intensity > 0 ? "light_rain" : "dry");
  }

  const targetLaps = scenario.track.laps;
  const reportData: ReportAnalysisData = {
    avgFinish: averageFinish,
    variance,
    dnfRate: (dnfCount / iterations) * 100,
    maxTireWear: globalMaxWear,
    undercutSuccess: null,
    earlyPace: trueAvgLapTime + 1.2, 
    midPace: trueAvgLapTime,
    latePace: trueAvgLapTime - 1.2,
    strategyLength: scenario.strategy.length,
    driverAggression: scenario.driver.aggression,
    driverConsistency: scenario.driver.consistency,
    weather: abstractWeather,
    avgSCLaps: globalScCount / iterations,
    track: scenario.track,
    car: scenario.car,
    startingPosition: scenario.startingPosition,
    gridAveragePace: (competitors.reduce((a, b) => a + b, 0) / competitors.length) / targetLaps,
    bestGridPace: competitors[0] / targetLaps,
  };

  const report = generateRaceReport(reportData);
  report.optimalStrategy = calculateOptimalStrategy(scenario);

  // ---------------------------------------------------------
  // OPTIMAL BENCHMARK CALCULATION (Deterministic Single Pass)
  // ---------------------------------------------------------
  const benchmarkRngId = scenario.seed !== undefined ? scenario.seed : 8888;
  const isWetRace = scenario.weatherTimeline.some(w => w.intensity > 0.2);
  const isHeavyWet = scenario.weatherTimeline.some(w => w.intensity > 0.6);

  // Base single pass of user strategy
  const userBaseRun = simulateRace(scenario, benchmarkRngId);

  // Initial best is the user's baseline
  let bestStratName = lang === "en" ? "Current (Baseline)" : "Mevcut (Baz Line)";
  let optimalAvgTime = userBaseRun.dnf ? 999999 : userBaseRun.totalTime;
  let optimalPos = userBaseRun.dnf ? 20 : calculatePosition(userBaseRun.totalTime, competitors);

  // Generate dynamic candidate strategies
  const dryOptions: ("soft"|"medium"|"hard")[] = ["soft", "medium", "hard"];
  const wetOptions: ("intermediate"|"wet")[] = isHeavyWet ? ["wet"] : ["intermediate"];
  const candidateOptions = isWetRace ? wetOptions : dryOptions;

  const strategiesToTest: { name: string, strategy: Strategy, startTire: any }[] = [
    // Variation 1: Aggressive Early Stop
    { 
      name: isWetRace ? "Wet Aggressive" : "Aggressive 1-Stop", 
      startTire: candidateOptions[0], 
      strategy: [{ lapNumber: Math.floor(targetLaps * 0.35), nextTireCompound: candidateOptions[candidateOptions.length - 1] }] 
    },
    // Variation 2: Late Overcut Stop
    { 
      name: isWetRace ? "Wet Overcut" : "Overcut 1-Stop", 
      startTire: candidateOptions[candidateOptions.length - 1], 
      strategy: [{ lapNumber: Math.floor(targetLaps * 0.65), nextTireCompound: candidateOptions[0] }] 
    },
    // Variation 3: Balanced Mid Stop
    { 
      name: "Standard 1-Stop", 
      startTire: isWetRace ? candidateOptions[0] : "medium", 
      strategy: [{ lapNumber: Math.floor(targetLaps * 0.5), nextTireCompound: isWetRace ? candidateOptions[0] : "hard" }] 
    },
    // Variation 4: Aggressive 2-Stop (Dry only)
    ...(!isWetRace ? [{
      name: "Sprint 2-Stop",
      startTire: "soft" as any,
      strategy: [
        { lapNumber: Math.floor(targetLaps * 0.3), nextTireCompound: "medium" as any },
        { lapNumber: Math.floor(targetLaps * 0.7), nextTireCompound: "soft" as any }
      ]
    }] : [])
  ];

  for (const st of strategiesToTest) {
    const testScenario: SimulationScenario = { ...scenario, startingTire: st.startTire, strategy: st.strategy };
    const r = simulateRace(testScenario, benchmarkRngId);
    
    if (!r.dnf && r.totalTime < optimalAvgTime) {
      optimalAvgTime = r.totalTime;
      bestStratName = st.name;
      optimalPos = calculatePosition(r.totalTime, competitors);
    }
  }

  // Final validation if everything failed (unlikely now)
  if (optimalAvgTime === 999999) {
    optimalAvgTime = userBaseRun.totalTime;
    optimalPos = calculatePosition(optimalAvgTime, competitors);
  }

  const userSinglePassTime = userBaseRun.dnf ? optimalAvgTime + 30 : userBaseRun.totalTime;
  const userSinglePassPos = userBaseRun.dnf ? 20 : calculatePosition(userSinglePassTime, competitors);

  const timeDelta = userSinglePassTime - optimalAvgTime;
  const positionDelta = userSinglePassPos - optimalPos;

  const tempMetrics: SimulationMetrics = {
    dnfRate: reportData.dnfRate,
    averageFinish,
    bestFinish,
    worstFinish,
    distribution,
    variance,
    standardDeviation,
    p10,
    p50,
    p90,
    consistencyScore: Math.max(0, 100 - (variance * 10)),
    riskLevel: variance > 10 ? "High" : (variance < 3 ? "Low" : "Medium"),
    report,
    optimalBenchmark: {
      optimalStrategyName: bestStratName,
      userAvgTime: userSinglePassTime,
      optimalAvgTime: optimalAvgTime,
      timeDelta: timeDelta,
      positionDelta: positionDelta
    },
    edgeCases: {
      avgSafetyCars: (globalScCount / iterations) * 100,
      avgVsc: (globalVscCount / iterations) * 100,
      redFlagProbability: (globalRedFlagCount / iterations) * 100,
      mechanicalFailureProbability: (globalMechFailureCount / iterations) * 100
    },
    postRaceAdvice: [],
    executionTimeMs: 0,
    seed: scenario.seed !== undefined ? scenario.seed : 8888,
    modelVersion: "v1.1.0"
  };

  tempMetrics.postRaceAdvice = generatePostRaceAdvice(tempMetrics, scenario);

  const t1 = performance.now();
  tempMetrics.executionTimeMs = t1 - t0;

  return tempMetrics;
}
