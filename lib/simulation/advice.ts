import { SimulationMetrics, SimulationScenario, LocalizedText, PitStop, WeatherCondition } from "../models";

export function generatePostRaceAdvice(
  metrics: SimulationMetrics, 
  scenario: SimulationScenario
): LocalizedText[] {
  const advice: LocalizedText[] = [];
  
  const { optimalBenchmark, standardDeviation, dnfRate } = metrics;
  
  // Optimal Bounds Output
  if (optimalBenchmark) {
    if (optimalBenchmark.timeDelta > 5.0) {
      advice.push({
        en: `Optimal Comparison: You lost ${optimalBenchmark.timeDelta.toFixed(1)}s overall compared to the engine's ${optimalBenchmark.optimalStrategyName}. Your strategy is bleeding time.`,
        tr: `Optimal Karşılaştırma: Motorun ${optimalBenchmark.optimalStrategyName} staretjisine göre toplamda ${optimalBenchmark.timeDelta.toFixed(1)}s kaybettiniz. Stratejiniz zaman kaybediyor.`
      });
    } else if (optimalBenchmark.timeDelta > 0) {
      advice.push({
        en: `Optimal Comparison: Very close. The baseline ${optimalBenchmark.optimalStrategyName} was only ${optimalBenchmark.timeDelta.toFixed(1)}s faster. You are near the limit.`,
        tr: `Optimal Karşılaştırma: Çok yakın. Temel ${optimalBenchmark.optimalStrategyName} sadece ${optimalBenchmark.timeDelta.toFixed(1)}s daha hızlıydı. Sınıra yakınsınız.`
      });
    } else {
      advice.push({
        en: "Optimal Comparison: Perfect alignment. Your setup matched or beat the mathematical baseline effectively.",
        tr: "Optimal Karşılaştırma: Mükemmel eşleşme. Kurulumunuz matematiksel sınırları yakaladı veya geçti."
      });
    }
  }

  // Risk Management Constraints
  if (standardDeviation > 12 || dnfRate > 15) {
     advice.push({
        en: "Risk Management: Your setup is highly volatile. The sheer aggression or low car stability is causing massive variance in outcomes. Drop driver aggression or choose harder compounds to stabilize finishes.",
        tr: "Risk Yönetimi: Kurulumunuz oldukça oynak. Aşırı agresiflik veya düşük araç stabilitesi, sonuçlarda devasa dalgalanmalara neden oluyor. Puanları stabilize etmek için agresifliği düşürün veya daha sert hamurlar seçin."
     });
  } else if (standardDeviation < 3) {
     advice.push({
        en: "Risk Management: Extremely stable setup. However, if your average finish is outside the points, you may be playing it too safe. Consider increasing driver aggression.",
        tr: "Risk Yönetimi: Son derece istikrarlı kurulum. Ancak, ortalama bitiş noktanız puanların dışındaysa çok güvenli oynuyor olabilirsiniz. Sürücü agresifliğini artırmayı düşünün."
     });
  }

  // Strategy Space Anomalies
  if (scenario.strategy.length === 0) {
     advice.push({
        en: "Strategy Improvement: 0-Stop strategies are impossible without a DSQ/DNF under normal regulations unless extreme weather hits. You MUST pit.",
        tr: "Strateji Geliştirme: Kurallar gereği, aşırı hava koşulları vurmadığı sürece DNF (diskalifiye) olmadan 0-Pit stratejisi imkansızdır. Pit YAPMALISINIZ."
     });
  } else if (scenario.strategy.length === 1) {
     advice.push({
        en: "Strategy Improvement: Solid structural 1-stop strategy. Ensure you are not stretching the Soft compound beyond its Phase 3 degradation cliff.",
        tr: "Strateji Geliştirme: Sağlam yapısal 1-Pit stratejisi. Yumuşak hamuru Faz 3 aşınma uçurumunun ötesine uzatmadığınızdan emin olun."
     });
  } else if (scenario.strategy.length >= 3) {
     advice.push({
        en: "Strategy Improvement: 3+ stop strategies lose enormous amounts of time in the pitlane. The extreme grip advantage is usually fully negated by stationary pit loss time.",
        tr: "Strateji Geliştirme: 3 ve daha fazla pit stratejileri pit yolunda devasa zaman kaybettirir. Elde edilen olağanüstü yol tutuş avantajı, pit stop zamanı nedeniyle tamamen sıfırlanır."
     });
  }

  // Tire Combinations
  let peakIntensity = 0;
  scenario.weatherTimeline.forEach((w: WeatherCondition) => {
    if (w.intensity > peakIntensity) peakIntensity = w.intensity;
  });

  const weatherState = peakIntensity < 0.2 ? "dry" : (peakIntensity <= 0.6 ? "intermediate" : "wet");

  const allTires = [scenario.startingTire, ...scenario.strategy.map((s: PitStop) => s.nextTireCompound)];
  const usedSlicks = allTires.some(t => t === "soft" || t === "medium" || t === "hard");
  const usedIntermediate = allTires.some(t => t === "intermediate");
  const usedWet = allTires.some(t => t === "wet");

  if (weatherState === "wet" && usedSlicks) {
    advice.push({
        en: "Tire Usage: Operating slick dry-weather tires during heavy rain sequences is suicidal and spikes DNF rates instantly. Always transition to Full Wets.",
        tr: "Lastik Kullanımı: Sağanak yağmur sekansları sırasında oluksuz kuru zemin lastikleriyle yarışmak intihardır ve DNF oranını anında uçurur. Daima Tam Yağmur (Full Wet) lastiklerine dönün."
    });
  }

  if (weatherState === "intermediate" && usedSlicks && !usedIntermediate && !usedWet) {
    advice.push({
        en: "Tire Usage: You attempted to survive mixed Intermediate conditions on slicks. This results in heavy lap time bleeding. Use Intermediate tires when rain intensity is between 20% and 60%.",
        tr: "Lastik Kullanımı: Karışık Geçiş (Intermediate) koşullarında kuru zemin lastiklerinde hayatta kalmaya çalıştınız. Bu tur zamanında devasa kayıplara neden olur. Yağmur şiddeti %20 ile %60 arasındayken Geçiş lastiklerini kullanın."
    });
  }

  if (weatherState === "dry" && (usedWet || usedIntermediate)) {
    advice.push({
        en: "Tire Usage: Running Wet or Intermediate tires on a fully dry track physically melts the compounds and destroys lap times. Stick to slicks in dry conditions.",
        tr: "Lastik Kullanımı: Tamamen kuru bir pistte Yağmur veya Geçiş lastikleri kullanmak hamuru fiziksel olarak eritir ve tur zamanlarını mahveder. Kuru koşullarda kuru zemin (Slick) lastiklerinde kalın."
    });
  }

  return advice;
}
