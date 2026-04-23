import { SimulationScenario, OptimalStrategyProfile, StrategyVariant } from "../models";

export function calculateOptimalStrategy(scenario: SimulationScenario): OptimalStrategyProfile {
  const { track, weatherTimeline, startingPosition, car, driver } = scenario;
  
  // Is it wet?
  const isWetWeather = weatherTimeline && weatherTimeline.length > 0 && weatherTimeline[0].intensity > 0;
  
  // Track layout logic
  const isMonaco = track.id === "monaco" || track.overtakingDifficulty > 0.9;
  const isHighDeg = track.abrasion > 1.2;

  // Driver/Car modifiers
  const driverEVBoost = driver.consistency; 
  const carEVBoost = car.stability;

  let aggressive: StrategyVariant;
  let balanced: StrategyVariant;
  let conservative: StrategyVariant;
  let wetWeather: StrategyVariant;

  // Calculate Base EV (Expected Value 0-100) per strategy
  // EV reflects probability of achieving maximum possible result
  let evAggressive = 50 + (driver.aggression * 20) - (track.overtakingDifficulty * 15);
  let evBalanced = 70 + (driverEVBoost * 15) - (track.safetyCarProbability * 50);
  let evConservative = 40 + (track.overtakingDifficulty * 30) - (track.abrasion * 20);

  // Position specific EV shifts
  if (startingPosition <= 5) {
    evBalanced += 10;
    evAggressive -= 5;
  } else if (startingPosition > 15) {
    evAggressive += 25; // Hail Mary becomes statistically favorable vs giving up
    evConservative -= 20; 
  }

  // Constrain EV 0-100
  evAggressive = Math.max(0, Math.min(100, Math.round(evAggressive)));
  evBalanced = Math.max(0, Math.min(100, Math.round(evBalanced)));
  evConservative = Math.max(0, Math.min(100, Math.round(evConservative)));
  const evWet = isWetWeather ? 95 : 15;

  // Wet Weather Target
  wetWeather = {
    evScore: evWet,
    coreIdea: {
      en: "Dynamic Intercepts. Cross-over modeling between dry slick vectors and deep-tread water clearance based on the intensity timeline.",
      tr: "Dinamik Kesişmeler. Yoğunluk (intensity) zaman çizelgesine göre kuru lastik vektörleri ile derin oluklu su tahliye yüzeyi arasındaki çapraz (cross-over) tespiti."
    },
    expectedBehavior: {
      en: "Strict algorithmic adherence to track state crossover points. Pitting immediately when grip delta swings.",
      tr: "Pist durumu geçiş noktalarına sıkı algoritmik bağlılık. Yol tutuş (grip) deltası döndüğü an anında pite girme."
    },
    advantages: {
      en: "Mathematical invulnerability to hydro-planing DNF flags.",
      tr: "Kızaklama (hydroplaning) dışı kalma risklerine karşı matematiksel bağışıklık."
    },
    risks: {
      en: "Jumping the crossover logic heavily damages wet-tire exponential structural blocks on dry asphalt.",
      tr: "Geçiş mantığında (crossover) erken atlanması, yağmur lastiğinin yapısal bloklarını kuru asfaltta aşırı eritir."
    },
    tradeOffs: {
      en: "Trading total dry pacing rhythm for complete hydro-planning immunity.",
      tr: "Kuru zemin akış ritmini, kızaklama dokunulmazlığıyla takas etme."
    },
    stints: [
      { en: "Phase 1: Grid Default (Wait for EV Shift)", tr: "Faz 1: Grid Ön Ayarı (EV Kaymasını Bekle)" },
      { en: "Phase 2: Immediate Crossover Action", tr: "Faz 2: Anında Geçiş (Crossover) Aksiyonu" }
    ]
  };

  if (isWetWeather) {
    wetWeather.stints = [
      { en: "Phase 1: Weather Baseline (Hold Line)", tr: "Faz 1: Hava Şartları (Çizgiyi Koru)" },
      { en: "Phase 2: Track Drying -> Slick Crossover", tr: "Faz 2: Pistin Kuruması -> Slick Geçişi" }
    ];
  }

  const isFront = startingPosition <= 5;
  const isMidfield = startingPosition > 5 && startingPosition <= 15;
  const isBack = startingPosition > 15;

  if (isFront) {
    aggressive = {
      evScore: evAggressive,
      coreIdea: {
        en: "Executing a powerful Phase-1 Undercut. Exploiting the Track Evolution multiplier to override dirty air.",
        tr: "Güçlü bir Faz-1 Undercut (erken pit) atılımı. Pist kauçuklanma (rubbering) avantajını kirli havayı ezecek şekilde kullanmak."
      },
      expectedBehavior: {
        en: "Intense structural pressure on the out-lap tires. The tire baseline degradation coefficient will surge.",
        tr: "Pit çıkış turunda (out-lap) tekerleklere devasa yapısal basınç. Temel lastik aşınma (degradation) katsayısı sıçrama yapacaktır."
      },
      advantages: {
        en: "Dictates the absolute rhythm of the race through EV maximization.",
        tr: "Beklenen Değer (EV) maksimizasyonu üstünden yarışın tüm ritmini dikte eder."
      },
      risks: {
        en: "Undercutting directly into a Midfield DRS pocket nullifies the maneuver instantly via Overtaking Difficulty blocks.",
        tr: "Doğrudan orta-sıra DRS ceplerinin içine pitten çıkılırsa, pist geçiş zorluk oranlarına takılıp manevra anında sıfırlanır."
      },
      tradeOffs: {
        en: "Shaving maximum lap physical integrity early to establish algorithmic position safety.",
        tr: "Algoritmik pozisyon güvenliğini baştan sağlamak için lastiklerin fiziksel ömründen erken harcamak."
      },
      stints: [
        { en: "Stint 1: Soft (Sprint EV Curve)", tr: "Stint 1: Soft (Sprint EV Eğrisi)" },
        { en: "Stint 2: Medium (Undercut Dominance)", tr: "Stint 2: Medium (Undercut Hakimiyeti)" }
      ]
    };
    balanced = {
      evScore: evBalanced,
      coreIdea: {
        en: "Champion's EV Matrix. Symmetrically spreading Tire Degradation across two structural phases using Front-Grid clean air.",
        tr: "Şampiyon EV Matrisi. Ön-Sıra temiz havasını kullanarak lastik aşınmasını iki yapısal faz arasında simetrik biçimde yaymak."
      },
      expectedBehavior: {
        en: "Flat variance. A predictable mathematical extrapolation of the Factory Lap pacing models.",
        tr: "Düz varyans. Fabrika Tur (Baseline) modellerinin öngörülebilir bir matematiksel uzantısı."
      },
      advantages: {
        en: "Statistically immune to random stochastic noise unless an unforced error occurs (ErrorProb flag).",
        tr: "Küsuratlı hatalar yaşanmadığı sürece (ErrorProb), rastgele gürültüye (stochastic noise) karşı istatistiksel dokunulmazlık."
      },
      risks: {
        en: "Mathematical plateau leaves you heavily exposed to late-race Safety Car thermal spikes.",
        tr: "Matematiksel durağanlığınız sizi yarışın sonunda gelecek Güvenlik Aracı termal zıplamalarına yem yapar."
      },
      tradeOffs: {
        en: "Trading outlier overtaking velocity for strict pace safety bounds.",
        tr: "Uçarı geçiş / atak hızından feragat edip kesin güvenlik sınırlarına yaslanmak."
      },
      stints: [
        { en: "Stint 1: Medium (Pace Decay Mngmt)", tr: "Stint 1: Medium (Aşınma Yönetimi)" },
        { en: "Stint 2: Hard (Risk-Averse Hold)", tr: "Stint 2: Hard (Risk-İten Koruma)" }
      ]
    };
    conservative = {
      evScore: evConservative,
      coreIdea: {
        en: "Overcut Structural Hold. Operating past the Tire Optimal Window into the cliff to delay stationary tracking loss.",
        tr: "Overcut Yapısal Kapama Tutuşu. Sabit zaman (pit) kaybını ötelemek uğruna Lastik Optimal Penceresini geçip uçuruma (cliff) sürüş yapmak."
      },
      expectedBehavior: {
        en: "The exponential curve formula forces lap times to drop by +1s/lap near the pit-box entry.",
        tr: "Üstel aşınma eğrisi (exponential curve) pit öncesi tur zamanlarınızı +1s/tur hızında geriletecek."
      },
      advantages: {
        en: "Unlocks the ability to combat high Pit Loss thresholds with pure Track Position geometry.",
        tr: "Saf Pist Pozisyonu geometrisi sayesinde devasa Pit Kaybı eşiklerini kırma gücü sağlar."
      },
      risks: {
        en: "Tire blowouts trigger DNF brackets at a 0.5x multiplier during the deep thermal overload.",
        tr: "Termal aşırı-yük (thermal overload) sürecinde lastik patlama ihtimali DNF oranına 0.5x katkı yapar."
      },
      tradeOffs: {
        en: "Surrendering all Track Evolution bonuses by staying on dead rubber.",
        tr: "Ölü lastikle pistte kalarak sağlanan tüm pist-tutama (Evolution) bonuslarından vazgeçmek."
      },
      stints: [
        { en: "Stint 1: Hard (Extreme Rubber Deficit)", tr: "Stint 1: Hard (Aşırı Kauçuk Aşınması)" },
        { en: "Stint 2: Medium (Late Vector Intercept)", tr: "Stint 2: Medium (Geç Vektörel Kesişim)" }
      ]
    };

  } else if (isMidfield) {
    // MIDFIELD
    aggressive = {
      evScore: evAggressive,
      coreIdea: {
        en: "Dirty Air Subversion. Exploiting multi-stop intervals ahead of the degradation curve to escape the Midfield DRS penalty array.",
        tr: "Kirli Hava Yıkımı (Subversion). Orta-sıra DRS okyanusundan (DRS Penalty Array) kurtulmak ve aşınma eğrisinin önünde kalmak için çoklu-stop kurgusu."
      },
      expectedBehavior: {
        en: "Frequent entry into the pit lane overriding the Track Pit Loss rule in exchange for constant Peak Tire Baseline states.",
        tr: "Pistin Pit Kaybı (Pit Loss) kuralını ezip yerine daimi Tepe-Nokta Lastik Modülünü (Peak Tire) alabilmek adına sık pit duruşu."
      },
      advantages: {
        en: "Isolates the vehicle into Clean Air running tracks natively skipping the Accordion Effect.",
        tr: "Araç fiziksini saf Temiz Havaya taşıyıp arka sıra Akordeon Etkisinden (Accordion Effect) kopartır."
      },
      risks: {
        en: "Heavy Overtaking Difficulty stat checks on out-laps against heavily degraded backmarkers.",
        tr: "Bitik lastikli geri-sıra (backmarker) araçlarına karşı pit-çıkış (out) turlarında zorlu Atak İstatistiği testleri (Overtaking checks)."
      },
      tradeOffs: {
        en: "Using massive stationary pit time to buy aerodynamic freedom.",
        tr: "Aerodinamik özgürlük (temiz hava) satın almak için masaya devasa bir duran-zaman (pit süresi) koymak."
      },
      stints: [
        { en: "Stint 1: Soft (Escape the Vector)", tr: "Stint 1: Soft (Vektörden Kaçış)" },
        { en: "Stint 2: Soft (Push Base Pace)", tr: "Stint 2: Soft (Temel Tempoyu Zorla)" },
        { en: "Stint 3: Medium (Stabilize)", tr: "Stint 3: Medium (Dengeleme)" }
      ]
    };
    balanced = {
      evScore: evBalanced,
      coreIdea: {
        en: "Traffic Absorption Protocol. Moving perfectly in tandem with calculated pack behavior.",
        tr: "Trafik Absorbe Protokolü. Paketin hesaplanmış davranışıyla (pack behavior) birebir eşzamanlı hareketlilik."
      },
      expectedBehavior: {
        en: "High DRS Effectiveness yielding negative dirty-air loops until the structural shift initiates.",
        tr: "Yapısal geçiş tetiklenene değin kirli-hava dalgalarını sıfırlayan Yüksek DRS Etkisi (DRS Effectiveness)."
      },
      advantages: {
        en: "Provides the highest structural Reliability EV within tight confines.",
        tr: "Dar kapışma alanları içerisinde en yüksek fiziksel Dayanıklılık (Reliability) EV'si sunar."
      },
      risks: {
        en: "Stuck behind slower drivers algorithmically limits your Lap Pace permanently.",
        tr: "Önünüzdeki yavaş sürücülerin Tur Saniyesi (Lap Pace), algoritmik olarak sizin sınırınız haline gelir."
      },
      tradeOffs: {
        en: "Exchanging free-air time deltas for group safety pacing.",
        tr: "Bağımsız (Serbest Kısım) tur hızını grup savunma hızı ile değiştirmek."
      },
      stints: [
        { en: "Stint 1: Medium (Array Sync)", tr: "Stint 1: Medium (Grup Senkronizasyonu)" },
        { en: "Stint 2: Hard (Follow Physics)", tr: "Stint 2: Hard (Fiziği Takip Et)" }
      ]
    };
    conservative = {
      evScore: evConservative,
      coreIdea: {
        en: "Overcut Accumulation. Operating at minimum baseline to let the pack dive out, clearing the DRS blocks entirely.",
        tr: "Overcut Birikimi. Grubu pite sokup DRS yığınlarını temizlemek uğruna olası en düşük taban hızda (baseline) dolaşma."
      },
      expectedBehavior: {
        en: "Horrible initial lap times offset entirely by a completely un-obstructed closing rhythm phase.",
        tr: "Başlangıçtaki dehşet verici kötü tur zamanları, kapanış fazındaki sıfır-engelli temiz hava temposuyla silinir."
      },
      advantages: {
        en: "A massive late race Pace Injection scalar (+1.0s) against dead-rubber opponents.",
        tr: "Ölü lastikle dönen rakiplere karşı yarış sonu korkutucu bir Tempo Enyeksiyon Sabiti (+1.0s)."
      },
      risks: {
        en: "Low Overtaking Difficulty circuits might render the offset irrelevant.",
        tr: "Geçiş Zorluğunun (Overtaking Diff) çok düşük olduğu pistler bu stratejiyi çöpe atar; düzlükte avlanırsınız."
      },
      tradeOffs: {
        en: "Trading early positions for mathematical absolute pacing dominance late.",
        tr: "Erken turlardaki pozisyonları verip karşılığında sonda mutlak matematiksel hızı almak."
      },
      stints: [
        { en: "Stint 1: Hard (Aero Suffer)", tr: "Stint 1: Hard (Aero Baskısı Çekimi)" },
        { en: "Stint 2: Medium (Offset Release)", tr: "Stint 2: Medium (Offset Serbestiyeti)" }
      ]
    };
  } else {
    // BACK GRID
    aggressive = {
      evScore: evAggressive,
      coreIdea: {
        en: "Stochastic Nullification (Hail Mary). Abusing highest tier Softs in multi-vectors to break the P20 dirty air lock.",
        tr: "Stokastik Sıfırlama (Ölüm Kumarı). P20'nin kirli hava kilidini kırabilmek için en üst kademe Soft (Yumuşak) lastikleri birden çok periyotta sömürme."
      },
      expectedBehavior: {
        en: "Absolute systemic chaos. Flashing purple sectors paired with devastating stationary penalties.",
        tr: "Sistemik kaos hali. Mor sektörler (En hızlı) art arda yanarken sürekli bitmek bilmeyen pit kayıpları."
      },
      advantages: {
        en: "The only mathematical logic path out of the 1.5s/lap traffic penalty bracket.",
        tr: "Sistemde seni hapseden o 1.5s/lap (tur başına) trafik cezasından yırtaiblmenin tek matematiksel yolu budur."
      },
      risks: {
        en: "Raises overall unforced error matrix computations by +25%. Heavy DNF mapping.",
        tr: "Basit hata matris hesaplamalarını anında +%25 fırlatır. Yoğun DNF (Patlama / Kaza) haritası."
      },
      tradeOffs: {
        en: "Discarding safety curves entirely for pure dice-roll speed differentials.",
        tr: "Zar atmak misali saf hız farklılıkları uğruna güvenlik eğrilerinin (safety curves) çöpe atılması."
      },
      stints: [
        { en: "Stint 1: Soft (Panic Pace)", tr: "Stint 1: Soft (Panik Hız Tırmanışı)" },
        { en: "Stint 2: Soft (Aero Attack)", tr: "Stint 2: Soft (Aero Saldırısı)" },
        { en: "Stint 3: Soft (Hold EV Line)", tr: "Stint 3: Soft (EV Hedefini Tut)" }
      ]
    };
    balanced = {
      evScore: evBalanced,
      coreIdea: {
        en: "Inverted Safety Vector. Starting on the rigid Hard block to actively absorb front-runner Crash Data & Safety Cars naturally.",
        tr: "Tersine Çevrilmiş Güvenlik Vektörü. Katı Hard blokla start alıp ön rakiplerin Kaza İstatistiklerini (Crash Data) veya Güvenlik Araçlarını doğal yolla emme (absorbe)."
      },
      expectedBehavior: {
        en: "Operating primarily off track. Extremely passive input behavior relying on environmental RNG.",
        tr: "Pistin ana mücadelesi dışında kalmak. Çevresel RNG'ye (rastgele olgulara) güvenerek fazlasıyla pasif girdi davranışı."
      },
      advantages: {
        en: "Safety Car RNG spikes natively save 30% pit loss if activated aligned with your strategy window.",
        tr: "Güvenlik Aracı (Safety Car) RNG'si vurup da pit pencereni tutturursa anında %30 Pit Süresi (Loss) kârı bırakır."
      },
      risks: {
        en: "A flawless, clean deterministic race structurally bricks your advancement matrix (P20 Finish).",
        tr: "Eğer safkan deterministik, kazasız temiz bir yarış olursa; gelişim matrisini anında tuğlaya çevirir (P20 Sonuncu Bitiş)."
      },
      tradeOffs: {
        en: "Abstaining from track battles to play pure predictive mathematical roulette.",
        tr: "Salt prediktif matematiksel rulet oynamak adına pist içi yarışmayı kesmek."
      },
      stints: [
        { en: "Stint 1: Hard (RNG Soak Phase)", tr: "Stint 1: Hard (RNG Emme Fazı)" },
        { en: "Stint 2: Medium (Closure Velocity)", tr: "Stint 2: Medium (Kapatma/Avlama Hızı)" }
      ]
    };
    conservative = {
      evScore: evConservative,
      coreIdea: {
        en: "Blockade Formation. Acknowledging track position limits by shutting down passing vectors behind via maximum block density.",
        tr: "Barikat Formasyonu (Blockade). Pozisyon tırmanışını reddedip eldekini savunmak adına en yoğun kauçuk bloğuyla arkadan gelen geçiş vektörlerini (passing vectors) kapattırma."
      },
      expectedBehavior: {
        en: "Extreme lift and coast inputs pushing Tire Degradation constants into the negative (safe) quadrant.",
        tr: "Aşırı gaz kes ve süzül (lift and coast). Lastik aşınım katsayılarını negatif (güvenli) çeyreğe doğru geriletir."
      },
      advantages: {
        en: "Completely ignores the Track Abrasion integer.",
        tr: "Mekanik Pist Aşınma faktörünü (Track Abrasion integer) komple yok sayar."
      },
      risks: {
        en: "Structurally ensures Blue Flag operations, compounding the time-loss algorithms further.",
        tr: "Varlığı itibarıyla Mavi Bayrak işlemlerini (tur bindirme) çekeceği için oklüzyon algoritmalarına maruz kalmanı hızlandırır."
      },
      tradeOffs: {
        en: "Prioritizing component lifespan over points collection.",
        tr: "Puan toplamaktansa teknik parça / kauçuk ömrünün maksimize edilmesini seçer."
      },
      stints: [
        { en: "Stint 1: Hard (Infinite Hold)", tr: "Stint 1: Hard (Sonsuz Koruma)" },
        { en: "Stint 2: Medium (Endurance Flag)", tr: "Stint 2: Medium (Dayanıklılık Bayrağı)" }
      ]
    };
  }

  return { aggressive, balanced, conservative, wetWeather };
}
