export type TrackType = "high_speed" | "technical" | "street" | "balanced";

export interface Track {
  id: string;
  name: string;
  type: TrackType;
  abrasion: number; // Multiplies tire deg (e.g. 1.2 high, 0.8 low)
  overtakingDifficulty: number; // Modifies chance and cost of passing
  drsEffectiveness: number; // Time saved in slipstream/DRS per lap
  pitLoss: number; // Fixed base penalty for passing pitlane
  baseLapTime: number; // Reference lap in clean air perfectly driven
  laps: number;
  safetyCarProbability: number; // Per-lap % chance
  compoundNomenclature?: { soft: string; medium: string; hard: string; };
}

export interface OpponentProfile {
  id: string;
  name: string;
  basePaceOffset: number; // Modifies base lap time (e.g. -0.5s for fast driver, +0.5s for slow)
  strategy: ("aggressive" | "balanced" | "conservative" | "long_stint");
  car: Car;
  driver: Driver;
}

export interface Car {
  id?: string;
  name?: string;
  cornering: number; 
  straightSpeed: number; 
  tireDegradationRate: number; 
  stability: number; 
}

export interface Driver {
  id?: string;
  name?: string;
  aggression: number; 
  consistency: number; 
  tireManagement: number; 
  riskTolerance: number; 
}

export interface Tire {
  id: "soft" | "medium" | "hard" | "intermediate" | "wet";
  name: string;
  basePaceAdvantage: number; // Time delta injected immediately (e.g. -1.0s for soft vs hard)
  degradationRate: number; // The base structural breakdown factor
  alphaExponent: number; // The curve steepness multiplier
  optimalWindow: number; // When curve transitions from linear to exponential
  maxLaps: number; // Hard physical burst limit
}

export interface PitStop {
  lapNumber: number;
  nextTireCompound: "soft" | "medium" | "hard" | "intermediate" | "wet";
}

export interface WeatherCondition {
  lapStart: number;
  intensity: number; // 0 = dry, 0.3 = light rain, 0.8 = heavy rain
}

export type Strategy = PitStop[];

export interface SimulationScenario {
  track: Track;
  car: Car;
  driver: Driver;
  weatherTimeline: WeatherCondition[];
  startingTire: "soft" | "medium" | "hard" | "intermediate" | "wet";
  strategy: Strategy;
  startingPosition: number;
  seed?: number; // Optional user-defined deterministic seed
}

export interface LapResult {
  lapNumber: number;
  time: number;
  tireWear: number;
  tireCompound: string;
  pitted: boolean;
  fuelWeightBonus: number;
  rubberEvolutionBonus: number;
  trafficPenalty: number;
}

export type Language = "en" | "tr";

export interface LocalizedText {
  en: string;
  tr: string;
}

export interface StrategyVariant {
  evScore: number;
  coreIdea: LocalizedText;
  expectedBehavior: LocalizedText;
  advantages: LocalizedText;
  risks: LocalizedText;
  tradeOffs: LocalizedText;
  stints: LocalizedText[];
}

export interface OptimalStrategyProfile {
  aggressive: StrategyVariant;
  balanced: StrategyVariant;
  conservative: StrategyVariant;
  wetWeather: StrategyVariant;
}

export interface LapTimeAnalysis {
  baseLap: number;
  gridAvg: number;
  userAvg: number;
  deltaToGrid: number;
  percentageOffset: number;
  rating: "good" | "average" | "poor";
  localizedExplanation: LocalizedText;
}

export interface ComparativePerformance {
  advantageOverGrid: boolean;
  advantageOverLeader: boolean;
  startingPositionImpact: LocalizedText;
  localizedBreakdown: LocalizedText;
}

export interface CircuitDataExplanation {
  overall: LocalizedText;
}

export interface VehicleCompatibility {
  rating: "good" | "average" | "poor";
  localizedExplanation: LocalizedText;
  recommendedSetup: LocalizedText;
}

export interface RaceReport {
  summary: LocalizedText;
  strategyAnalysis: LocalizedText;
  tireAnalysis: LocalizedText;
  riskAnalysis: LocalizedText;
  phaseBreakdown: LocalizedText;
  weatherImpact: LocalizedText;
  safetyCarReport: LocalizedText;
  keyInsights: LocalizedText[];
  lapTimeAnalysis?: LapTimeAnalysis;
  comparativePerformance?: ComparativePerformance;
  circuitDataExplanation?: CircuitDataExplanation;
  vehicleCompatibility?: VehicleCompatibility;
  optimalStrategy?: OptimalStrategyProfile;
}

export interface SimulationRun {
  runId: number;
  totalTime: number;
  laps: LapResult[];
  dnf?: boolean;
  safetyCarLaps: number;
  vscLaps: number;
  redFlagsCount: number;
  mechanicalAnomaliesCount: number;
}

export interface SimulationMetrics {
  dnfRate: number;
  averageFinish: number;
  bestFinish: number;
  worstFinish: number;
  distribution: Record<number, number>;
  variance: number;
  standardDeviation: number;
  p10: number;
  p50: number;
  p90: number;
  consistencyScore: number;
  riskLevel: "Low" | "Medium" | "High";
  report: RaceReport;
  optimalBenchmark?: {
    optimalStrategyName: string;
    userAvgTime: number;
    optimalAvgTime: number;
    timeDelta: number;
    positionDelta: number;
  };
  edgeCases: {
    avgSafetyCars: number;
    avgVsc: number;
    redFlagProbability: number;
    mechanicalFailureProbability: number;
  };
  postRaceAdvice: LocalizedText[];
  executionTimeMs: number;
  seed: number;
  modelVersion: string;
}
