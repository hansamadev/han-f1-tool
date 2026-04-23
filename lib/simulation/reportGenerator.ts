import { RaceReport, LocalizedText, Track, Car, LapTimeAnalysis, ComparativePerformance, CircuitDataExplanation, VehicleCompatibility } from "../models";

export interface ReportAnalysisData {
  avgFinish: number;
  variance: number;
  dnfRate: number;
  maxTireWear: number;
  undercutSuccess: boolean | null; 
  earlyPace: number;
  midPace: number;
  latePace: number;
  strategyLength: number;
  driverAggression: number;
  driverConsistency: number;
  weather: string;
  avgSCLaps: number;
  track: Track;
  car: Car;
  startingPosition: number;
  gridAveragePace: number;
  bestGridPace: number;
}

export function generateRaceReport(data: ReportAnalysisData): RaceReport {
  
  let userAvgOverall = (data.earlyPace + data.midPace + data.latePace) / 3;
  const gridPace = data.gridAveragePace;

  // --- VEHICLE COMPATIBILITY ---
  let vehRating: "good" | "average" | "poor";
  let vehExpl: LocalizedText;
  let vehRec: LocalizedText;

  if (data.track.type === "high_speed") {
    if (data.car.straightSpeed < 0.45) {
      vehRating = "poor";
      vehExpl = {
        en: `Critical aerodynamic mismatch. Generating only ${(data.car.straightSpeed * 100).toFixed(0)}% top speed efficiency creates an immense drag penalty down the long straights of ${data.track.name}. You are constantly losing structural lap time regardless of your tire strategy.`,
        tr: `Kritik aero uyumsuzluğu. Yalnızca %${(data.car.straightSpeed * 100).toFixed(0)} top speed verimliliği üretmek, ${data.track.name} pistinin uzun düzlüklerinde devasa bir drag (hava direncine bağlı yavaşlama) cezası yaratıyor. Lastik stratejiniz ne olursa olsun düzlüklerde saf tur zamanı kaybediyorsunuz.`
      };
      vehRec = { en: "High straight-line speed, low-drag aerodynamic profile.", tr: "Düşük drag (low-drag) ve yüksek VMax sunan aerodinamik profil." };
    } else if (data.car.straightSpeed > 0.75) {
      vehRating = "good";
      vehExpl = {
        en: `Excellent hardware alignment. Passing the ${(data.car.straightSpeed * 100).toFixed(0)}% straight-line threshold allows the car to exploit the maximum throttle zones of ${data.track.name} efficiently.`,
        tr: `Mükemmel donanım hizalaması. %${(data.car.straightSpeed * 100).toFixed(0)} düzlük hızı eşiğini aşmak, aracın ${data.track.name} pistinin maksimum gaz (throttle) bölgelerinden verimli bir şekilde faydalanmasını sağlıyor.`
      };
      vehRec = { en: "Current Setup matches High-Speed criteria.", tr: "Mevcut ayar 'Yüksek Hız' kriterleriyle tam eşleşiyor." };
    } else {
      vehRating = "average";
      vehExpl = {
        en: `Acceptable pacing configuration (${(data.car.straightSpeed * 100).toFixed(0)}% Speed). The car neither excels nor severely limits itself on straights, demanding perfect slipstreaming to overtake.`,
        tr: `Kabul edilebilir tempo konfigürasyonu (%${(data.car.straightSpeed * 100).toFixed(0)} Hız). Düzlüklerde ne tam sınırları aşıyor ne de ciddi şekilde geride kalıyor; geçiş yapmak için kusursuz hava koridoru (slipstream) istiyor.`
      };
      vehRec = { en: "Prioritize slightly higher top speed to guarantee overtaking.", tr: "Geçişleri garantiye almak için biraz daha yüksek son hıza (top speed) öncelik verin." };
    }
  } else if (data.track.type === "street" || data.track.type === "technical") {
    if (data.car.cornering < 0.45) {
      vehRating = "poor";
      vehExpl = {
        en: `Severe lateral deficit. Attempting to navigate the tight confines of ${data.track.name} with a cornering chassis stat of ${(data.car.cornering * 100).toFixed(0)}% is forcing the driver to overslow at every apex to prevent hitting the barriers.`,
        tr: `Ciddi lateral eksiklik. ${data.track.name} pistinin dar ve teknik bölümlerinde sadece %${(data.car.cornering * 100).toFixed(0)} mekanik yol tutuşu ile dönmeye çalışmak, sürücüyü bariyerlerden kaçınmak için her apekste gereğinden fazla yavaşlamaya zorluyor.`
      };
      vehRec = { en: "High downforce, maximum cornering grip layout.", tr: "Maksimum downforce ve mekanik yol tutuş (grip) odaklı şasi düzeni." };
    } else if (data.car.cornering > 0.75) {
      vehRating = "good";
      vehExpl = {
        en: `Perfect chassis tuning. A cornering ability of ${(data.car.cornering * 100).toFixed(0)}% ensures the car rotates exactly as required around the low-speed technical sectors without punishing the rear tires.`,
        tr: `Kusursuz şasi ayarı. %${(data.car.cornering * 100).toFixed(0)} viraj kabiliyeti, arka lastikleri mahvetmeden düşük hızlı teknik sektörlerde aracın tam da gerektiği gibi dönmesini sağlıyor.`
      };
      vehRec = { en: "Current Setup matches Technical criteria.", tr: "Mevcut ayar 'Teknik/Sokak' kriterleriyle tam eşleşiyor." };
    } else {
      vehRating = "average";
      vehExpl = {
        en: `Functional mid-tier technical chassis (${(data.car.cornering * 100).toFixed(0)}% Cornering). It won't set sector records through the hairpins but maintains an adequate defensive line.`,
        tr: `İşlevsel orta sınıf teknik şasi (%${(data.car.cornering * 100).toFixed(0)} Viraj). Firkete (Hairpin) virajlarda sektör rekoru kırmayacak ancak yeterli bir savunma çizgisi sunuyor.`
      };
      vehRec = { en: "Increase cornering grip slightly if the setup feels unresponsive under braking.", tr: "Eğer frenleme esnasında araç tepkisiz geliyorsa viraj tutuşunu biraz daha artırın." };
    }
  } else {
    vehRating = "average";
    vehExpl = { en: "General setup evaluation.", tr: "Genel ayar değerlendirmesi." };
    vehRec = { en: "-", tr: "-" };
  }

  const vehicleCompatibility: VehicleCompatibility = {
    rating: vehRating,
    localizedExplanation: vehExpl,
    recommendedSetup: vehRec
  };

  // --- LAP TIME ANALYSIS ---
  let deltaToGrid = userAvgOverall - gridPace;

  const maxExtremeLimit = 8.0;
  const maxStandardLimit = 3.0;
  const isExtremeConditions = data.weather !== "dry" || data.maxTireWear > 1.3 || data.avgSCLaps > 0.1 || data.dnfRate > 5.0;
  const currentLimit = isExtremeConditions ? maxExtremeLimit : maxStandardLimit;

  if (deltaToGrid > currentLimit) {
      deltaToGrid = currentLimit;
      userAvgOverall = gridPace + currentLimit; 
  } else if (deltaToGrid < -currentLimit) {
      deltaToGrid = -currentLimit;
      userAvgOverall = gridPace - currentLimit;
  }

  const percentageOffset = (deltaToGrid / gridPace) * 100;
  
  let lapRating: "good" | "average" | "poor";
  let localizedLapExplanation: LocalizedText;

  if (deltaToGrid < -0.3) {
    lapRating = "good";
    localizedLapExplanation = {
      en: `Your simulated pacing boundary ([${userAvgOverall.toFixed(3)}s]) securely undercut the core grid average ([${gridPace.toFixed(3)}s]) by exactly ${Math.abs(deltaToGrid).toFixed(3)}s per lap, yielding a pure timing advantage of ${Math.abs(percentageOffset).toFixed(2)}%.`,
      tr: `Ortalama tur temponuz ([${userAvgOverall.toFixed(3)}s]), grid ortalamasının ([${gridPace.toFixed(3)}s]) tur başına ${Math.abs(deltaToGrid).toFixed(3)}s altına inerek mükemmel bir Pace Delta yarattı. Kronometre üzerinde %${Math.abs(percentageOffset).toFixed(2)}'lik net bir tempo avantajınız var.`
    };
  } else if (deltaToGrid > 0.5) {
    lapRating = "poor";
    localizedLapExplanation = {
      en: `Structurally compromised output. Falling to a mean lap time of [${userAvgOverall.toFixed(3)}s], the car lost ${Math.abs(deltaToGrid).toFixed(3)}s per orbit against the grid median of [${gridPace.toFixed(3)}s]. A ${percentageOffset.toFixed(2)}% deficit is completely unsurmountable through strategy alone.`,
      tr: `Yapısal olarak taviz verilmiş bir çıktı. Ortalama [${userAvgOverall.toFixed(3)}s] tur süresine düşen araç, [${gridPace.toFixed(3)}s] olan medyan grip temposuna kıyasla turlarda arka arkaya ${Math.abs(deltaToGrid).toFixed(3)}s kaybetti. Strateji ile tek başına düzeltilemeyecek (%${percentageOffset.toFixed(2)}) bir açık.`
    };
  } else {
    lapRating = "average";
    localizedLapExplanation = {
      en: `Statistical mirroring. Running at [${userAvgOverall.toFixed(3)}s], the setup operated within a microscopic ±${Math.abs(percentageOffset).toFixed(2)}% variance of the primary F1 grid benchmark ([${gridPace.toFixed(3)}s]), demanding extraordinary track-position management to progress.`,
      tr: `İstatistiksel kopyalama (Mirroring). Kurulan şema [${userAvgOverall.toFixed(3)}s] hızında seyrederek ana F1 Grid kriterine ([${gridPace.toFixed(3)}s]) karşı sadece ±%${Math.abs(percentageOffset).toFixed(2)}'lik mikroskobik bir fark üretti. İlerlemek için olağanüstü yol-pozisyonu idaresi gerekiyor.`
    };
  }

  const lapTimeAnalysis: LapTimeAnalysis = {
    baseLap: data.track.baseLapTime,
    gridAvg: gridPace,
    userAvg: userAvgOverall,
    deltaToGrid,
    percentageOffset,
    rating: lapRating,
    localizedExplanation: localizedLapExplanation
  };

  // --- COMPARATIVE PERFORMANCE & POSITION TRACKING ---
  const advantageOverGrid = data.avgFinish < 10;
  const advantageOverLeader = data.avgFinish < 2.5;

  const positionsDelta = data.startingPosition - data.avgFinish;
  let posImpactText: LocalizedText;

  if (positionsDelta > 3) {
    posImpactText = {
      en: `Tremendous Forward Variance: Your configuration mathematically overrides the P${data.startingPosition} dirty-air penalty, consistently carving through the field to claw back an average of ${positionsDelta.toFixed(1)} track positions per run.`,
      tr: `Sıra Dışı İleri Varyans: Yaptığınız kurgulama o en baştaki P${data.startingPosition} kirli hava (dirty air) cezasını silip atıyor ve grubu yararak her seferinde ortalama ${positionsDelta.toFixed(1)} ekstra geçiş (pozisyon kazanımı) garanti ediyor.`
    };
  } else if (positionsDelta < -3) {
    posImpactText = {
      en: `Systematic Erosion: Starting from P${data.startingPosition}, the setup completely fails to hold its defensive posture. The Monte Carlo sweep estimates a structural collapse yielding an average loss of ${Math.abs(positionsDelta).toFixed(1)} positions deeper into the pack.`,
      tr: `Piste Düşüş (Drop-off): P${data.startingPosition} cebinden başlayıp defansif çizginizi koruma noktasında sınıfta kalıyorsunuz. Monte Carlo taraması, tempo eksikliği nedeniyle ortalama ${Math.abs(positionsDelta).toFixed(1)} pozisyon kaybederek grubun arkalarına düştüğünüzü kanıtlıyor.`
    };
  } else {
    posImpactText = {
      en: `Grid Lock: The chosen track position (P${data.startingPosition}) severely restricts progress. You are mathematically stagnant, floating within ±${Math.abs(positionsDelta).toFixed(1)} bounds of your starting spot.`,
      tr: `Trafik Kilidi: Seçtiğiniz gride tutunuyorsunuz (P${data.startingPosition}). Stratejiniz pozitif bir overcut veya undercut tetiklemiyor. Başlangıç pozisyonunuzun etrafında ±${Math.abs(positionsDelta).toFixed(1)} sınırında tıkalı durumdasınız.`
    };
  }

  let compText: LocalizedText;
  if (advantageOverLeader) {
    compText = {
      en: `A profound performance advantage. Extracting an aggregate score of P${data.avgFinish.toFixed(1)}, this configuration systematically defeated the best-performing elite simulation boundaries.`,
      tr: `Sarsılmaz (Profound) bir performans avantajı. Ortalama P${data.avgFinish.toFixed(1)} skorunu (aggregate score) çıkartan bu konfigürasyon, sistemi en iyi elit simülasyon sınırlarına karşı sistematik olarak yendi.`
    };
  } else if (advantageOverGrid) {
    compText = {
      en: `A positive midfield advantage. Averaging a P${data.avgFinish.toFixed(1)} outcome proves the strategy generates just enough thermal and structural leverage to outpace the grid average over 1000 iter constraints.`,
      tr: `Pozitif bir Orta-Sıra avantajı. Ortalama P${data.avgFinish.toFixed(1)} skorunu bulan bu strateji, 1000 iterasyonluk bir kısıtlama karşısında Grid ortalamasını geçmeye yetecek termal ve yapısal koz (leverage) üretiyor.`
    };
  } else {
    compText = {
      en: `A distinct strategic disadvantage. The Monte Carlo engine logged an average tracking of P${data.avgFinish.toFixed(1)}, visually confirming this branch forces the driver into unrecoverable traffic loops far behind standard competitors.`,
      tr: `Belirgin bir stratejik dezavantaj. Monte Carlo motoru ortalama P${data.avgFinish.toFixed(1)} logladı. Bu durum, aracın standart rakiplerin çok gerisinde toparlanamaz (unrecoverable) bir trafik döngüsüne hapsolduğunu matematiksel olarak onaylıyor.`
    };
  }

  const comparativePerformance: ComparativePerformance = {
    advantageOverGrid,
    advantageOverLeader,
    startingPositionImpact: posImpactText,
    localizedBreakdown: compText
  };

  // --- CIRCUIT DATA ---
  const circuitDataExplanation: CircuitDataExplanation = {
    overall: {
      en: `The Track Constraints Matrix directly shifts outcomes here: With a pitlane penalty of purely ${data.track.pitLoss}s, any extra stop demands the driver mathematically claw back [${(data.track.pitLoss / data.track.laps).toFixed(2)}s] per lap. Simultaneous Tire Stress inputs (operating at ${(data.track.abrasion * 100).toFixed(0)}% severity) actively mutate compound degradation curves exponentially the longer they remain on track.`,
      tr: `Pist Kısıtlamaları Matrisi tamamen sonuçları şu şekilde saptırır: Tam ${data.track.pitLoss} saniyelik bir pit yolu cezası sebebiyle atılan her ekstra pit stop, matematiksel olarak sürücüden her tur [${(data.track.pitLoss / data.track.laps).toFixed(2)}s] geri kazanmasını bekler. Eş zamanlı olan Lastik Aşınma (Tire Stress) skalası (şu an %${(data.track.abrasion * 100).toFixed(0)} şiddetinde), hamurların pistte kaldıkları süre boyunca aşınma grafiğini dikey olarak büker (mutate).`
    }
  };

  // 1. Dynamic Bullet Insights
  const keyInsights: LocalizedText[] = [];
  
  if (data.strategyLength > 0) {
    keyInsights.push({
      en: `Deploying a ${data.strategyLength}-sequence layout triggered a direct calculation of -${(data.strategyLength * data.track.pitLoss).toFixed(0)} seconds of stationary penalties.`,
      tr: `${data.strategyLength} dizilimlik (sequence) bir şema uygulayarak doğrudan -${(data.strategyLength * data.track.pitLoss).toFixed(0)} saniyelik durağanlık cezaları (stationary penalties) ateşlendi.`
    });
  }

  if (Math.abs(data.earlyPace - data.latePace) > 2) {
    keyInsights.push({
      en: `A colossal ${Math.abs(data.earlyPace - data.latePace).toFixed(2)}s spread in pace rhythm signals massive variance between heavy-fuel output and low-fuel racing parameters.`,
      tr: `Agresif ${Math.abs(data.earlyPace - data.latePace).toFixed(2)}s'lik tempo yayılımı; ağır-yakıt (heavy-fuel) çıktısı ile az-yakıt yarış parametreleri arasında devasa bir varyansa işaret ediyor.`
    });
  } else {
    keyInsights.push({
      en: `A microscopically tight ${Math.abs(data.earlyPace - data.latePace).toFixed(2)}s tracking span shows absolute preservation of mechanical stability from lap 1 to the flag.`,
      tr: `Sadece ${Math.abs(data.earlyPace - data.latePace).toFixed(2)}s olarak kaydedilen mikroskobik sapma; kalkış anından damalı bayrağa kadar mekanik dengenin mutlak sürekliliğini kanıtlıyor.`
    });
  }

  if (data.maxTireWear > 1.0) {
    keyInsights.push({
      en: `Pushing a wear index multiplier of [${data.maxTireWear.toFixed(2)}] shattered the manufacturer operating window, actively accelerating DNF statistics to ${data.dnfRate.toFixed(1)}%.`,
      tr: `Geçirgen lastik aşınma sabiti sınırını [${data.maxTireWear.toFixed(2)}] bandında sürmek üretici firmaların belirttiği performans yelpazesini yırtarak, Flaş Crash (DNF) ihtimallerini %${data.dnfRate.toFixed(1)} seviyesine ittirdi.`
    });
  }

  return {
    summary: { en: "N/A", tr: "N/A" }, // Deprecated but held for schema compliance temporarily.
    strategyAnalysis: { en: "N/A", tr: "N/A" }, // To be removed or used in Dashboard layout if needed, though replaced mostly by deep analytics.
    tireAnalysis: { en: "N/A", tr: "N/A" },
    riskAnalysis: { en: "N/A", tr: "N/A" },
    phaseBreakdown: { en: "N/A", tr: "N/A" },
    weatherImpact: { en: "-", tr: "-" },
    safetyCarReport: { en: "-", tr: "-" },
    keyInsights,
    lapTimeAnalysis,
    comparativePerformance,
    circuitDataExplanation,
    vehicleCompatibility
  };
}
