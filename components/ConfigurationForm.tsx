"use client";

import { useState } from "react";
import { Plus, Trash2, Settings2, Flag } from "lucide-react";
import { SimulationScenario, Track, Car, Driver, Strategy, PitStop, Language } from "@/lib/models";

import tracksData from "@/data/tracks.json";
import carsData from "@/data/carPresets.json";
import driversData from "@/data/driverPresets.json";
import tiresData from "@/data/tires.json";

const d = {
  en: {
    ruleViolation: "⚠️ Rule Violation: In dry races, you must make at least one pit stop and switch to a DIFFERENT compound (e.g., Soft -> Medium).",
    title: "Scenario Configuration",
    trackTitle: "Track & Conditions",
    circuit: "Circuit Select",
    laps: "Laps",
    pit: "Pit",
    weather: "Weather Forecast",
    gridPosition: "Grid Starting Position",
    wDry: "☀️ Dry",
    wLightRain: "🌧 Light Rain",
    wHeavyRain: "⛈ Heavy Rain",
    startingTire: "Starting Tire",
    tSoft: "🔴 Soft (High Grip, Fast Deg)",
    tMedium: "🟡 Medium (Balanced)",
    tHard: "⚪ Hard (Low Grip, Slow Deg)",
    tInter: "🟢 Intermediate",
    tWet: "🔵 Full Wet",
    carTitle: "Car Profile",
    customSetup: "Custom Setup...",
    cornering: "Cornering",
    straight: "Straight Speed",
    tireWear: "Tire Preservation",
    driverTitle: "Driver Style",
    customStyle: "Custom Style...",
    aggression: "Aggression",
    consistency: "Consistency",
    tireManagement: "Tire Management",
    riskTolerance: "Risk Tolerance",
    pitLabel: "Pit Stops Strategy",
    addPit: "Add Pit Stop",
    pitWarning: "According to regulations, you must pit at least once and change compounds. (0-stop=DSQ/DNF).",
    lapNo: "Lap Number",
    tireComp: "Tire Compound",
    simulate: "Initiate Monte Carlo Simulation",
    executing: "Executing Subroutines..."
  },
  tr: {
    ruleViolation: "⚠️ Kural İhlali: Kuru zemin yarışlarında en az bir kez pit yapmalı ve BAŞLAYANDAN FARKLI bir hamur türüne geçmelisiniz.",
    title: "Senaryo Konfigürasyonu",
    trackTitle: "Pist ve Koşullar",
    circuit: "Pist Seçimi",
    laps: "Tur",
    pit: "Pit",
    weather: "Hava Durumu",
    gridPosition: "Başlangıç Grid Pozisyonu",
    wDry: "☀️ Kuru Zemin",
    wLightRain: "🌧 Hafif Yağmur",
    wHeavyRain: "⛈ Sağanak Yağmur",
    startingTire: "Başlangıç Lastiği",
    tSoft: "🔴 Soft (Hızlı Aşınma)",
    tMedium: "🟡 Medium (Dengeli)",
    tHard: "⚪ Hard (Yavaş Aşınma)",
    tInter: "🟢 Intermediate (Geçiş)",
    tWet: "🔵 Full Wet (Sağanak)",
    carTitle: "Araç Profili",
    customSetup: "Özel Ayar...",
    cornering: "Viraj Hızı",
    straight: "Düzlük Hızı",
    tireWear: "Lastik Koruma",
    driverTitle: "Sürücü Stili",
    customStyle: "Özel Stil...",
    aggression: "Agresiflik",
    consistency: "Tutarlılık",
    tireManagement: "Lastik Yönetimi",
    riskTolerance: "Risk Toleransı",
    pitLabel: "Pit Stop Stratejisi",
    addPit: "Pit Ekle",
    pitWarning: "Kurallar gereği yarışta en az bir kez pit yapmalı ve farklı bir hamura geçmelisiniz. (0-stop=DSQ/DNF).",
    lapNo: "Tur",
    tireComp: "Hamur Türü",
    simulate: "Monte Carlo Simülasyonunu Başlat",
    executing: "Alt Yordamlar Çalıştırılıyor..."
  }
};

export default function ConfigurationForm({
  onSimulate,
  isLoading,
  lang = "en"
}: {
  onSimulate: (scenario: SimulationScenario) => void;
  isLoading: boolean;
  lang?: Language;
}) {
  const tracks = tracksData as Track[];
  const cars = carsData as Car[];
  const drivers = driversData as Driver[];
  const t = d[lang];

  const [selectedTrack, setSelectedTrack] = useState<Track>(tracks[0]);
  const [selectedCar, setSelectedCar] = useState<Car>(cars[0]);
  const [selectedDriver, setSelectedDriver] = useState<Driver>(drivers[0]);
  const [startingPosition, setStartingPosition] = useState<number>(1);
  const [startingTire, setStartingTire] = useState<"soft" | "medium" | "hard" | "intermediate" | "wet">("medium");
  const [strategy, setStrategy] = useState<Strategy>([]);
  const [weather, setWeather] = useState<"dry" | "light_rain" | "heavy_rain">("dry");
  const [seedInput, setSeedInput] = useState<string>("8888");

  // Sliders state (if custom is chosen)
  const isCustomCar = selectedCar.id === "custom";
  const [customCar, setCustomCar] = useState<Car>({ cornering: 0.5, straightSpeed: 0.5, tireDegradationRate: 0.5, stability: 0.5 });
  
  const isCustomDriver = selectedDriver.id === "custom";
  const [customDriver, setCustomDriver] = useState<Driver>({ aggression: 0.5, consistency: 0.5, tireManagement: 0.5, riskTolerance: 0.5 });

  const getCompoundName = (compound: string) => {
    if (compound === "intermediate") return t.tInter;
    if (compound === "wet") return t.tWet;
    if (!selectedTrack.compoundNomenclature) {
      return compound === "soft" ? t.tSoft : compound === "medium" ? t.tMedium : t.tHard;
    }
    const alias = selectedTrack.compoundNomenclature[compound as keyof typeof selectedTrack.compoundNomenclature];
    const base = compound === "soft" ? t.tSoft : compound === "medium" ? t.tMedium : t.tHard;
    return `${alias} - ${base}`;
  };

  const handleAddPitStop = () => {
    setStrategy([...strategy, { lapNumber: 15, nextTireCompound: "hard" }]);
  };

  const updatePitStop = (index: number, field: keyof PitStop, value: any) => {
    const updated = [...strategy];
    updated[index] = { ...updated[index], [field]: value };
    updated.sort((a, b) => a.lapNumber - b.lapNumber);
    setStrategy(updated);
  };

  const removePitStop = (index: number) => {
    setStrategy(strategy.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const usedCompounds = new Set([startingTire, ...strategy.map(s => s.nextTireCompound)]);
    const isWetRace = weather !== "dry";
    const usedWetTires = usedCompounds.has("intermediate") || usedCompounds.has("wet");
    const overrideCompoundRule = isWetRace || usedWetTires;
    
    if (usedCompounds.size < 2 && !overrideCompoundRule) {
      alert(t.ruleViolation);
      return;
    }

    const intensityMap = {
      "dry": 0,
      "light_rain": 0.3,
      "heavy_rain": 0.8
    };

    const weatherTimeline = [
      { lapStart: 1, intensity: intensityMap[weather as "dry"|"light_rain"|"heavy_rain"] }
    ];

    const scenario: SimulationScenario = {
      track: selectedTrack,
      car: isCustomCar ? customCar : selectedCar,
      driver: isCustomDriver ? customDriver : selectedDriver,
      weatherTimeline,
      startingTire,
      strategy,
      startingPosition,
      seed: seedInput ? parseInt(seedInput) : 8888
    };
    onSimulate(scenario);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/50 p-8 rounded-2xl shadow-xl text-zinc-300">
      <div className="flex items-center space-x-3 text-zinc-100 border-b border-zinc-800/60 pb-5">
        <div className="p-2 bg-red-500/10 rounded-lg">
          <Settings2 className="w-6 h-6 text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">{t.title}</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Left Column: Track & Conditions & Tire */}
        <div className="space-y-6">
          <div className="space-y-3 group">
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-xl font-bold tracking-tight text-white/90 drop-shadow-sm">{t.trackTitle}</h3>
              <div className="text-xs font-mono bg-black/40 px-3 py-1 rounded-full border border-zinc-800 text-zinc-400">
                {t.laps}: {selectedTrack.laps} • {t.pit}: {selectedTrack.pitLoss}s
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-zinc-400 mb-2">{t.circuit}</label>
              <select 
                className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all hover:bg-zinc-900/80 cursor-pointer"
                value={selectedTrack.id}
                onChange={(e) => setSelectedTrack(tracks.find(x => x.id === e.target.value) || tracks[0])}
              >
                {tracks.map(x => <option key={x.id} value={x.id}>{x.name} ({x.type})</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-zinc-400 mb-2 mt-4">{t.weather}</label>
              <select 
                value={weather} 
                onChange={(e) => setWeather(e.target.value as any)}
                className="w-full bg-blue-950/10 text-blue-100 border border-blue-500/20 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 hover:bg-blue-950/20 outline-none transition-all cursor-pointer"
              >
                <option value="dry">{t.wDry}</option>
                <option value="light_rain">{t.wLightRain}</option>
                <option value="heavy_rain">{t.wHeavyRain}</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-zinc-400 mb-2 mt-4">{t.gridPosition}</label>
              <select 
                className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all hover:bg-zinc-900/80 cursor-pointer"
                value={startingPosition}
                onChange={(e) => setStartingPosition(parseInt(e.target.value))}
              >
                {Array.from({ length: 20 }, (_, i) => i + 1).map(pos => (
                  <option key={pos} value={pos}>P{pos}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 group">
            <label className="block text-sm font-semibold text-zinc-400 group-focus-within:text-red-400 transition-colors">{t.startingTire}</label>
            <select 
              className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all hover:bg-zinc-900/80 cursor-pointer"
              value={startingTire}
              onChange={(e) => setStartingTire(e.target.value as any)}
            >
              <option value="soft">{getCompoundName("soft")}</option>
              <option value="medium">{getCompoundName("medium")}</option>
              <option value="hard">{getCompoundName("hard")}</option>
              <option value="intermediate">{getCompoundName("intermediate")}</option>
              <option value="wet">{getCompoundName("wet")}</option>
            </select>
          </div>
        </div>

        {/* Right Column: Car & Driver */}
        <div className="space-y-6">
          <div className="space-y-3 group">
            <label className="block text-sm font-semibold text-zinc-400 group-focus-within:text-red-400 transition-colors">{t.carTitle}</label>
            <select 
              className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all hover:bg-zinc-900/80 cursor-pointer"
              value={selectedCar.id}
              onChange={(e) => {
                if (e.target.value === "custom") setSelectedCar({ id: "custom", name: "Custom", cornering: 0.5, straightSpeed: 0.5, tireDegradationRate: 0.5, stability: 0.5 });
                else setSelectedCar(cars.find(c => c.id === e.target.value) || cars[0]);
              }}
            >
              {cars.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              <option value="custom">{t.customSetup}</option>
            </select>

            {isCustomCar && (
              <div className="p-5 bg-black/40 rounded-xl border border-zinc-800/80 space-y-4 mt-2 shadow-inner">
                {[
                  { label: "Cornering", tr_label: t.cornering, field: "cornering" },
                  { label: "Straight Speed", tr_label: t.straight,  field: "straightSpeed" },
                  { label: "Tire Wear Rate", tr_label: t.tireWear, field: "tireDegradationRate" },
                  { label: "Stability", tr_label: "Stabilite", field: "stability" }
                ].map(stat => (
                  <div key={stat.field}>
                    <div className="flex justify-between text-xs mb-2 font-medium">
                      <span className="text-zinc-400">{lang === "en" ? stat.label : stat.tr_label}</span>
                      <span className="text-red-400">{customCar[stat.field as keyof Car]}</span>
                    </div>
                    <input type="range" min="0" max="1" step="0.05"
                      value={customCar[stat.field as keyof Car] as number}
                      onChange={e => setCustomCar({ ...customCar, [stat.field]: parseFloat(e.target.value) })}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-500"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 group">
            <label className="block text-sm font-semibold text-zinc-400 group-focus-within:text-red-400 transition-colors">{t.driverTitle}</label>
            <select 
              className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all hover:bg-zinc-900/80 cursor-pointer"
              value={selectedDriver.id}
              onChange={(e) => {
                if (e.target.value === "custom") setSelectedDriver({ id: "custom", name: "Custom", aggression: 0.5, consistency: 0.5, tireManagement: 0.5, riskTolerance: 0.5 });
                else setSelectedDriver(drivers.find(d => d.id === e.target.value) || drivers[0]);
              }}
            >
              {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              <option value="custom">{t.customStyle}</option>
            </select>

            {isCustomDriver && (
              <div className="p-5 bg-black/40 rounded-xl border border-zinc-800/80 space-y-4 mt-2 shadow-inner">
                {[
                  { label: t.aggression, field: "aggression" },
                  { label: t.consistency, field: "consistency" },
                  { label: t.tireManagement, field: "tireManagement" },
                  { label: t.riskTolerance, field: "riskTolerance" }
                ].map(stat => (
                  <div key={stat.field}>
                    <div className="flex justify-between text-xs mb-2 font-medium">
                      <span className="text-zinc-400">{stat.label}</span>
                      <span className="text-red-400">{customDriver[stat.field as keyof Driver]}</span>
                    </div>
                    <input type="range" min="0" max="1" step="0.05"
                      value={customDriver[stat.field as keyof Driver] as number}
                      onChange={e => setCustomDriver({ ...customDriver, [stat.field]: parseFloat(e.target.value) })}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-500"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* UX Guidance & Presets (Quick Start) */}
      <div className="pt-6 border-t border-zinc-800">
         <div className="mb-4">
           <label className="block text-sm font-semibold text-zinc-200 mb-1">{lang === "en" ? "Strategy Presets (Quick Start)" : "Strateji Hazır Ayarları (Hızlı Başlangıç)"}</label>
           <p className="text-xs text-zinc-500">{lang === "en" ? "Select a pre-configured baseline to instantly setup weather and pit stops." : "Hava durumu ve pit stop düzenini anında kurmak için bir hazır ayar seçin."}</p>
         </div>
         <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button type="button" onClick={() => {
                setWeather("dry");
                setStartingTire("medium");
                setStrategy([{ lapNumber: Math.floor(selectedTrack.laps * 0.45), nextTireCompound: "hard" }]);
            }} className="bg-zinc-800/50 hover:bg-zinc-800 text-xs font-bold text-zinc-300 py-3 rounded-lg border border-zinc-700/50 transition-all text-center">
               {lang === "en" ? "1-Stop Balanced (Med > Hard)" : "1-Stop Dengeli (Orta > Sert)"}
            </button>
            <button type="button" onClick={() => {
                setWeather("dry");
                setStartingTire("soft");
                setStrategy([
                  { lapNumber: Math.floor(selectedTrack.laps * 0.25), nextTireCompound: "medium" },
                  { lapNumber: Math.floor(selectedTrack.laps * 0.70), nextTireCompound: "soft" }
                ]);
            }} className="bg-zinc-800/50 hover:bg-zinc-800 text-xs font-bold text-zinc-300 py-3 rounded-lg border border-zinc-700/50 transition-all text-center">
               {lang === "en" ? "2-Stop Aggressive (Soft > Med > Soft)" : "2-Stop Agresif (Yumuşak > Orta > Yumuşak)"}
            </button>
            <button type="button" onClick={() => {
                setWeather("heavy_rain");
                setStartingTire("wet");
                setStrategy([
                  { lapNumber: Math.floor(selectedTrack.laps * 0.4), nextTireCompound: "intermediate" },
                  { lapNumber: Math.floor(selectedTrack.laps * 0.8), nextTireCompound: "soft" }
                ]);
            }} className="bg-cyan-950/30 hover:bg-cyan-900/40 text-xs font-bold text-cyan-200 py-3 rounded-lg border border-cyan-800/50 transition-all text-center">
               {lang === "en" ? "Wet Crossover Setup" : "Yağmurlu Geçiş Kurulumu"}
            </button>
         </div>
      </div>

      {/* Pit Strategy */}
      <div className="pt-6 border-t border-zinc-800">
        <div className="flex items-center justify-between mb-5">
          <label className="block text-sm font-semibold text-zinc-200">{t.pitLabel}</label>
          <button type="button" onClick={handleAddPitStop} className="flex items-center space-x-1.5 text-xs font-bold text-red-100 bg-red-600/60 hover:bg-red-500 px-4 py-2 rounded-lg transition-all border border-red-500/50 shadow-[0_0_15px_rgba(220,38,38,0.2)]">
            <Plus className="w-3.5 h-3.5" />
            <span>{t.addPit}</span>
          </button>
        </div>

        {strategy.length === 0 ? (
          <div className="text-sm font-medium text-red-400/80 text-center py-8 bg-red-950/20 rounded-xl border border-dashed border-red-900/50 backdrop-blur-sm shadow-inner">
            {t.pitWarning}
          </div>
        ) : (
          <div className="space-y-3">
            {strategy.map((stop, ix) => (
              <div key={ix} className="flex items-center space-x-4 bg-zinc-950/60 p-4 rounded-xl border border-zinc-800 hover:border-zinc-600 transition-colors shadow-sm group">
                <div className="flex-1">
                  <label className="text-xs font-semibold text-zinc-500 block mb-1.5 group-hover:text-zinc-400 transition-colors">{t.lapNo}</label>
                  <input type="number" min="1" max={selectedTrack.laps}
                    value={stop.lapNumber}
                    onChange={(e) => updatePitStop(ix, "lapNumber", parseInt(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all font-mono"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs font-semibold text-zinc-500 block mb-1.5 group-hover:text-zinc-400 transition-colors">{t.tireComp}</label>
                  <select
                    value={stop.nextTireCompound}
                    onChange={(e) => updatePitStop(ix, "nextTireCompound", e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all font-mono cursor-pointer"
                  >
                    <option value="soft">{getCompoundName("soft")}</option>
                    <option value="medium">{getCompoundName("medium")}</option>
                    <option value="hard">{getCompoundName("hard")}</option>
                    <option value="intermediate">{getCompoundName("intermediate")}</option>
                    <option value="wet">{getCompoundName("wet")}</option>
                  </select>
                </div>
                <div className="pt-6">
                  <button type="button" onClick={() => removePitStop(ix)} className="text-red-400 hover:text-red-300 p-2 bg-red-950/50 hover:bg-red-900/60 rounded-lg transition-colors border border-transparent hover:border-red-800">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-6 border-t border-zinc-800">
         <label className="block text-sm font-semibold text-zinc-200 mb-1">{lang === "en" ? "Simulation Seed (Deterministic)" : "Simülasyon Tohumu (Belirlenimci)"}</label>
         <p className="text-xs text-zinc-500 mb-3">{lang === "en" ? "Enter a specific seed key to perfectly replicate chaotic Monte Carlo results." : "Kaotik Monte Carlo sonuçlarını birebir kopyalamak için belirli bir tohum (seed) değeri girin."}</p>
         <input type="text"
            value={seedInput}
            onChange={(e) => setSeedInput(e.target.value)}
            placeholder="e.g. 8888"
            className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all font-mono"
         />
      </div>

      <div className="pt-6 border-t border-zinc-800">
         <label className="block text-sm font-semibold text-zinc-200 mb-1">{lang === "en" ? "System Trust & Transparency" : "Sistem Güveni ve Şeffaflık"}</label>
         <div className="text-xs text-zinc-500 space-y-2 mt-3 bg-black/40 p-4 rounded-xl border border-zinc-800">
            <p><strong className="text-zinc-300">{lang === "en" ? "Model Assumptions:" : "Model Varsayımları:"}</strong> {lang === "en" ? "The engine evaluates laps using a deterministic multiplication matrix across Car, Driver, Track, and 3-Phase Tire lifecycles." : "Motor, turları Araç, Sürücü, Pist ve 3 Aşamalı Lastik ömür metrikleri boyunca belirlenimci bir matrisle değerlendirir."}</p>
            <p><strong className="text-zinc-300">{lang === "en" ? "Randomness Bounds:" : "Rastgelelik Sınırları:"}</strong> {lang === "en" ? "Stochastic noise is Gaussian-distributed but explicitly clamped to [-3, +3] standard dev. outliers." : "Stokastik gürültü Gauss dağılımlıdır ancak [-3, +3] standart sapma sınırında kesilmiştir."}</p>
            <p><strong className="text-zinc-300">{lang === "en" ? "Limitations:" : "Sınırlamalar:"}</strong> {lang === "en" ? "This is a statistical heuristic engine. No physical 3D collisions, per-corner physics, or live driver reactions are calculated." : "Bu istatistiksel bir sezgisel motordur. Fiziksel 3D algı, viraj başı araç fiziği veya anlık sürücü reaksiyonları hesaplanmaz."}</p>
         </div>
      </div>

      <button disabled={isLoading} type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-bold tracking-wide text-lg py-4 px-6 rounded-xl shadow-[0_0_20px_rgba(220,38,38,0.2)] hover:shadow-[0_0_30px_rgba(220,38,38,0.4)] transition-all flex justify-center items-center group mt-8 border border-red-500/50">
        {isLoading ? (
          <div className="flex items-center gap-3">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            <span>{t.executing}</span>
          </div>
        ) : (
          <span className="flex items-center gap-2">
            {t.simulate}
            <Flag className="w-4 h-4 opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
          </span>
        )}
      </button>
    </form>
  );
}
