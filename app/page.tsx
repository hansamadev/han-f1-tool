"use client";

import { useState } from "react";
import { Flag, ShieldAlert, Cpu } from "lucide-react";
import ConfigurationForm from "@/components/ConfigurationForm";
import SimulationDashboard from "@/components/SimulationDashboard";
import { SimulationScenario, SimulationMetrics, Language } from "@/lib/models";

export default function Home() {
  const [metrics, setMetrics] = useState<SimulationMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lang, setLang] = useState<Language>("en");

  const handleSimulate = async (scenario: SimulationScenario) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario, lang }),
      });
      
      if (!response.ok) throw new Error("Simulation request failed");
      
      const data = await response.json();
      setMetrics(data);
    } catch (error) {
      console.error(error);
      alert("Simulation failed. Please check the console.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-300 relative selection:bg-red-500/30 overflow-hidden font-sans">
      {/* Background gradients */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-red-600/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-orange-600/5 blur-[100px]" />
      </div>

      <main className="relative z-10 flex-1 py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* Header Info */}
        <div className="mb-12 text-center md:text-left flex flex-col md:flex-row items-center md:items-start justify-between gap-6 border-b border-white/5 pb-8">
          <div>
            <h1 className="text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-red-400 sm:text-6xl flex items-center justify-center md:justify-start gap-4 mb-4 drop-shadow-lg">
              <Flag className="w-10 h-10 sm:w-14 sm:h-14 text-red-600 drop-shadow-[0_0_15px_rgba(220,38,38,0.5)]" />
              HanF1Tool
            </h1>
            <p className="max-w-2xl text-lg text-zinc-400 font-medium">
              Professional stochastic race strategy simulation engine.
            </p>
          </div>
          <div className="flex gap-4">
             <div className="px-4 py-2 rounded-full bg-red-950/30 border border-red-900/50 text-red-400 text-sm font-mono font-semibold flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                ENGINE ONLINE
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column - Form */}
          <div className="lg:col-span-8 order-2 lg:order-1">
            <ConfigurationForm onSimulate={handleSimulate} isLoading={isLoading} lang={lang} />
          </div>

          {/* Right Column - System Reference Panel */}
          <div className="lg:col-span-4 order-1 lg:order-2 space-y-6">
            <div className="bg-zinc-900/40 p-6 border border-zinc-800/50 rounded-2xl shadow-2xl backdrop-blur-md sticky top-6 font-mono text-xs text-zinc-400">
              {/* Language Toggle */}
              <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-4">
                <span className="font-bold text-zinc-300 tracking-wider">SYSTEM_LANG</span>
                <div className="flex bg-zinc-950 border border-zinc-800 rounded p-1">
                  <button
                    onClick={() => setLang("en")}
                    className={`px-3 py-1 rounded transition-colors uppercase tracking-widest font-black ${lang === "en" ? "bg-red-600 text-white" : "text-zinc-600 hover:text-zinc-400"}`}
                  >
                    EN
                  </button>
                  <button
                    onClick={() => setLang("tr")}
                    className={`px-3 py-1 rounded transition-colors uppercase tracking-widest font-black ${lang === "tr" ? "bg-red-600 text-white" : "text-zinc-600 hover:text-zinc-400"}`}
                  >
                    TR
                  </button>
                </div>
              </div>

              {/* Rules Reference */}
              <div className="space-y-4">
                <div>
                  <strong className="text-zinc-200 block mb-1 uppercase tracking-wider">{lang === "en" ? "Rule §1.1 - Compound Limits" : "Kural §1.1 - Hamur Sınırları"}</strong>
                  <p className="leading-relaxed opacity-80 decoration-zinc-800">
                    {lang === "en" 
                      ? "Pirelli constraints strongly enforce maximum stint allocations. Exceeding Hard (>55), Medium (>35), or Soft (>18) laps causes exponential degradation and high DNF probabilities."
                      : "Sert (>55), Orta (>35) veya Yumuşak (>18) tur sınırlarını aşmak tırmanan aşınmaya ve yüksek DNF olasılığına neden olur."}
                  </p>
                </div>

                <div>
                  <strong className="text-zinc-200 block mb-1 uppercase tracking-wider">{lang === "en" ? "Rule §1.2 - Mandatory Pit Stop" : "Kural §1.2 - Zorunlu Pit Stop"}</strong>
                  <p className="leading-relaxed opacity-80">
                    {lang === "en" 
                      ? "Unless the track registers wet weather ('Light/Heavy Rain'), drivers must conduct at least 1 pit stop and utilize two distinct compound types (e.g., Soft -> Medium)."
                      : "Yağmurlu seanslar haricinde sürücüler en az 1 pit stop yapmalı ve iki farklı hamur kullanmalıdır."}
                  </p>
                </div>

                <div>
                  <strong className="text-zinc-200 block mb-1 uppercase tracking-wider">{lang === "en" ? "Rule §1.3 - Weather Disasters" : "Kural §1.3 - Hava Şartları"}</strong>
                  <p className="leading-relaxed opacity-80">
                    {lang === "en" 
                      ? "Operating slick (Dry) compounds on saturated surfaces results in catastrophic aquaplaning. Correspondingly, Wet tires on dry tarmac will overheat and fail within laps."
                      : "Kuru zemin lastikleri ıslak pistlerde kritik kızaklamaya (aquaplaning) sebep olur."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {metrics && (
          <SimulationDashboard metrics={metrics} onClose={() => setMetrics(null)} lang={lang} />
        )}

        <footer className="mt-16 pb-4 text-center">
          <p className="text-[11px] text-zinc-500/40 uppercase tracking-widest font-mono">Built by Han</p>
        </footer>
      </main>
    </div>
  );
}
