"use client";

import { useState } from "react";
import { X, Trophy, Activity, Target, AlertTriangle, Globe, Lightbulb, Zap, ShieldCheck, Gauge, Flag, ActivitySquare, Crosshair, CarFront, CloudRain, ListOrdered, Download } from "lucide-react";
import { SimulationMetrics, Language, StrategyVariant, SimulationScenario } from "@/lib/models";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

interface Props {
  metrics: SimulationMetrics;
  scenario?: SimulationScenario;
  onClose: () => void;
  lang: Language;
}

export default function SimulationDashboard({ metrics, scenario, onClose, lang }: Props) {
  
  const exportToJson = () => {
     const payload = JSON.stringify({
        modelVersion: metrics.modelVersion,
        seed: metrics.seed,
        executionTimeMs: metrics.executionTimeMs,
        metrics: metrics
     }, null, 2);
     const blob = new Blob([payload], { type: "application/json" });
     const url = URL.createObjectURL(blob);
     const a = document.createElement("a");
     a.href = url;
     a.download = `HanF1Tool-Simulation-${metrics.seed}.json`;
     a.click();
     URL.revokeObjectURL(url);
  };
  // Format data for Recharts
  const chartData = Object.entries(metrics.distribution).map(([pos, count]) => ({
    position: `P${pos}`,
    count: count as number
  }));

  const riskColor = 
    metrics.riskLevel === "Low" ? "text-emerald-400" :
    metrics.riskLevel === "Medium" ? "text-amber-400" : "text-rose-400";

  const StrategyCard = ({ title, icon: Icon, variant, colorClasses }: { title: string, icon: any, variant: StrategyVariant, colorClasses: string }) => {
    return (
      <div className={`bg-gradient-to-b ${colorClasses} transition-colors rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between shadow-xl`}>
        <div className="absolute -top-10 -right-10 p-4 opacity-10 pointer-events-none">
          <Icon className="w-48 h-48" />
        </div>
        <div className="relative z-10 space-y-4 flex-1 flex flex-col">
          <div className="flex flex-col gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className="w-5 h-5 opacity-70" />
                <span className="font-bold tracking-widest uppercase text-sm">{title}</span>
              </div>
              <div className="bg-white/10 px-2 py-1 rounded text-xs font-black tracking-widest text-indigo-300">
                EV: {variant.evScore}
              </div>
            </div>
            {/* Added a mathematical evaluation line here if needed */}
          </div>
          <div className="space-y-4 flex-1">
            <div>
              <span className="opacity-50 text-xs font-semibold mb-1 uppercase tracking-wider block">{lang === "en" ? "Core Concept" : "Temel Konsept"}</span>
              <p className="font-medium leading-snug">{variant.coreIdea[lang]}</p>
            </div>
            <div className="bg-white/5 p-3 rounded-lg border border-white/10">
              <span className="opacity-70 text-xs font-bold uppercase tracking-wider block mb-1">{lang === "en" ? "Expected Behavior" : "Beklenen Davranış"}</span>
              <p className="opacity-90 text-sm leading-relaxed">{variant.expectedBehavior[lang]}</p>
            </div>

            {/* STINTS VISUALIZATION */}
            {variant.stints && variant.stints.length > 0 && (
              <div className="pt-2">
                <strong className="opacity-70 text-xs uppercase tracking-widest block mb-2">{lang === "en" ? "Stint Plan" : "Stint Akışı"}</strong>
                <div className="flex flex-wrap gap-2">
                  {variant.stints.map((st, idx) => (
                    <div key={idx} className="bg-black/30 border border-white/10 px-3 py-1.5 rounded-lg text-xs font-mono font-medium flex items-center gap-2">
                      <span className="w-4 h-4 flex justify-center items-center rounded-full bg-white/20 text-[10px]">{idx + 1}</span>
                      {st[lang]}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <strong className="text-emerald-400 text-xs uppercase tracking-widest block mb-0.5">{lang === "en" ? "Advantages" : "Avantajlar"}</strong>
                <p className="opacity-70 text-xs leading-relaxed">{variant.advantages[lang]}</p>
              </div>
              <div>
                <strong className="text-amber-400 text-xs uppercase tracking-widest block mb-0.5">{lang === "en" ? "Trade-offs" : "Takaslar"}</strong>
                <p className="opacity-70 text-xs leading-relaxed">{variant.tradeOffs[lang]}</p>
              </div>
            </div>
            <div className="pt-2">
              <strong className="text-rose-400 text-xs uppercase tracking-widest block mb-0.5">{lang === "en" ? "Risks" : "Hayati Riskler"}</strong>
              <p className="opacity-60 text-xs leading-relaxed">{variant.risks[lang]}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] w-full max-w-5xl max-h-[95vh] overflow-y-auto flex flex-col font-sans">
        {/* Header */}
        <div className="sticky top-0 bg-zinc-950/90 backdrop-blur-xl border-b border-zinc-800 p-5 flex justify-between items-center z-30">
          <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-3">
            <Activity className="text-indigo-400 w-6 h-6" />
            {lang === "en" ? "Analytical Telemetry Terminal" : "Analitik Telemetri Terminali"}
          </h2>
          
          <div className="flex items-center gap-4">
             <div className="hidden md:flex flex-col text-right mr-4 opacity-70">
                <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-400">Model: {metrics.modelVersion} | Seed: {metrics.seed}</span>
                <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-400">Execution: {metrics.executionTimeMs?.toFixed(1)}ms</span>
             </div>
             <button onClick={exportToJson} title="Export Simulation to JSON" className="p-2 text-zinc-400 hover:text-indigo-300 bg-zinc-900 rounded-xl transition-all border border-zinc-800 hover:border-indigo-500">
               <Download className="w-5 h-5" />
             </button>
             <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white bg-zinc-900 rounded-xl transition-all hover:bg-red-500 hover:text-white border border-zinc-800 hover:border-red-500">
               <X className="w-5 h-5" />
             </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 md:p-8 space-y-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] flex-1 h-full min-h-[500px]">
          {/* Top Level Comparison Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 shadow-xl backdrop-blur-md hover:border-zinc-700 transition-colors">
              <div className="flex items-center gap-2 text-zinc-400 mb-3">
                <Trophy className="w-5 h-5 text-amber-400" />
                <span className="text-sm font-bold uppercase tracking-wider">{lang === "en" ? "Expected Finish" : "Beklenen Bitiş"}</span>
              </div>
              <div className="text-5xl font-black text-white px-1 tracking-tighter">
                P{metrics.averageFinish.toFixed(1)}
              </div>
            </div>
            
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 shadow-xl backdrop-blur-md flex flex-col justify-between">
              <div className="flex items-center gap-2 text-zinc-400 mb-2">
                <ActivitySquare className="w-5 h-5 text-indigo-400" />
                <span className="text-sm font-bold uppercase tracking-wider">{lang === "en" ? "Confidence Range" : "Güven Aralığı"}</span>
              </div>
              <div>
                <span className="text-3xl font-black text-zinc-100 block mb-1">
                  P{metrics.p10} <span className="text-zinc-500 font-normal">to</span> P{metrics.p90}
                </span>
                <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Median (P50): P{metrics.p50}</span>
              </div>
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 shadow-xl backdrop-blur-md">
              <div className="flex items-center gap-2 text-zinc-400 mb-2">
                <Gauge className="w-5 h-5 text-emerald-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider">{lang === "en" ? "Time vs Optimal" : "Zaman vs Optimal"}</span>
              </div>
              <div className="text-4xl font-black tracking-tighter mt-3">
                {metrics.optimalBenchmark ? (
                  <span className={metrics.optimalBenchmark.timeDelta <= 0 ? "text-emerald-400" : "text-rose-400"}>
                    {metrics.optimalBenchmark.timeDelta > 0 ? "+" : ""}{(metrics.optimalBenchmark.timeDelta).toFixed(1)}s
                  </span>
                ) : "-"}
              </div>
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 shadow-xl backdrop-blur-md flex flex-col justify-between">
              <div className="flex items-center gap-2 text-zinc-400 mb-2">
                <AlertTriangle className={`w-5 h-5 ${metrics.dnfRate > 0 ? "text-rose-500" : riskColor}`} />
                <span className="text-[11px] font-bold uppercase tracking-wider">{lang === "en" ? "Volatility (SD)" : "Oynaklık (SD)"}</span>
              </div>
              <div className="flex justify-between items-end">
                <div className={`text-3xl font-black tracking-tighter uppercase ${riskColor}`}>
                  {metrics.riskLevel}
                </div>
                {metrics.dnfRate > 0 && (
                  <div className="text-xs text-rose-100 font-black bg-rose-500 px-2 py-1 rounded shadow-[0_0_15px_rgba(244,63,94,0.5)]">
                    %{metrics.dnfRate.toFixed(1)} DNF
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* RESULT INTERPRETATION LAYER */}
          {metrics.optimalBenchmark && (
            <div className={`p-6 rounded-2xl border ${metrics.optimalBenchmark.timeDelta <= 0 ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-100" : "bg-rose-950/20 border-rose-500/30 text-rose-100"}`}>
               <strong className="text-sm uppercase tracking-widest font-black block mb-2">
                 {lang === "en" ? "Result Interpretation" : "Sonuç Yorumu"}
               </strong>
               <p className="text-lg font-medium opacity-90 leading-relaxed">
                 {metrics.optimalBenchmark.timeDelta <= 0 
                    ? (lang === "en" ? "Your strategy aligns perfectly with the engine's optimal limit." : "Stratejiniz motorun hesapladığı en iyi sonuçlarla mükemmel eşleşiyor.")
                    : (lang === "en" 
                        ? `You are losing ${metrics.optimalBenchmark.timeDelta.toFixed(1)}s overall compared to the mathematical optimal strategy bounds (${metrics.optimalBenchmark.optimalStrategyName}). Consider adjusting your pit timing or compound choices.` 
                        : `Matematiksel olarak en uygun strateji sınırlarına (${metrics.optimalBenchmark.optimalStrategyName}) göre yarış boyunca toplam ${metrics.optimalBenchmark.timeDelta.toFixed(1)}s kaybediyorsunuz. Pit zamanını veya hamur stratejinizi revize etmeyi düşünün.`
                      )
                 }
               </p>
            </div>
          )}

          {/* POST RACE ADVICE */}
          {metrics.postRaceAdvice && metrics.postRaceAdvice.length > 0 && (
            <div className="space-y-4">
               {metrics.postRaceAdvice.map((adv, idx) => (
                  <div key={idx} className="bg-blue-950/20 border-l-4 border-blue-500 p-4 rounded-r-xl">
                    <div className="flex items-start gap-3">
                      <Lightbulb className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                      <div>
                        {/* We split by colon to bold the prefix */}
                        {(() => {
                           const text = adv[lang];
                           const parts = text.split(":");
                           if (parts.length > 1) {
                             return <p className="text-blue-100/90 leading-relaxed text-sm"><strong className="text-white uppercase tracking-wider text-xs mr-1">{parts[0]}:</strong>{parts.slice(1).join(":")}</p>
                           }
                           return <p className="text-blue-100/90 leading-relaxed text-sm">{text}</p>
                        })()}
                      </div>
                    </div>
                  </div>
               ))}
            </div>
          )}

          {/* QUAD STRATEGY MATRIX */}
          {metrics.report?.optimalStrategy && (
            <div className="space-y-6">
              <div className="px-2">
                <h3 className="text-2xl font-black text-white flex items-center gap-3 tracking-tight">
                  <Lightbulb className="w-6 h-6 text-indigo-400" />
                  {lang === "en" ? "Dynamic Quad-Strategy Paths" : "Dinamik Dörtlü-Strateji Yolları"}
                </h3>
                <p className="text-zinc-500 font-medium text-sm mt-1">{lang === "en" ? "Strategies evaluated uniquely against starting grid constraints." : "Başlangıç grid kısıtlamalarına göre benzersiz olarak değerlendirilen taktikler."}</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                
                <StrategyCard 
                  title={lang === "en" ? "Aggressive (Red-Line)" : "Agresif (Kırmızı Hat)"} 
                  icon={Zap} 
                  variant={metrics.report.optimalStrategy.aggressive} 
                  colorClasses="from-rose-950/40 to-zinc-950 border-rose-500/30 hover:border-rose-500 text-rose-100/90"
                />

                <StrategyCard 
                  title={lang === "en" ? "Balanced (Optimal)" : "Dengeli (Optimal)"} 
                  icon={ActivitySquare} 
                  variant={metrics.report.optimalStrategy.balanced} 
                  colorClasses="from-blue-950/40 to-zinc-950 border-blue-500/30 hover:border-blue-500 text-blue-100/90"
                />

                <StrategyCard 
                  title={lang === "en" ? "Conservative (Defensive)" : "Savunmacı (Defansif)"} 
                  icon={ShieldCheck} 
                  variant={metrics.report.optimalStrategy.conservative} 
                  colorClasses="from-emerald-950/40 to-zinc-950 border-emerald-500/30 hover:border-emerald-500 text-emerald-100/90"
                />

                <StrategyCard 
                  title={lang === "en" ? "Wet Weather Protocol" : "Yağmur Protokolü"} 
                  icon={CloudRain} 
                  variant={metrics.report.optimalStrategy.wetWeather} 
                  colorClasses="from-cyan-950/40 to-zinc-950 border-cyan-500/30 hover:border-cyan-500 text-cyan-100/90"
                />

              </div>
            </div>
          )}

          {/* Edge Case Matrix */}
          {metrics.edgeCases && (
            <div className="space-y-6 px-2">
                <h3 className="text-2xl font-black text-white flex items-center gap-3 tracking-tight">
                  <ShieldCheck className="w-6 h-6 text-orange-400" />
                  {lang === "en" ? "Edge-Case Event Matrix" : "Uç-Durum Olay Matrisi"}
                </h3>
                <p className="text-zinc-500 font-medium text-sm mt-1">
                  {lang === "en" 
                    ? "Monte Carlo probabilities for race-ending grid anomalies." 
                    : "Yarışı bitirebilecek veya askıya alabilecek grid anomalilerinin Monte Carlo ihtimalleri."}
                </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full mt-4">
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                   <AlertTriangle className="w-6 h-6 text-amber-500 mb-2" />
                   <span className="text-2xl font-black text-white">%{metrics.edgeCases.avgSafetyCars.toFixed(1)}</span>
                   <span className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">Safety Car</span>
                </div>
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                   <Activity className="w-6 h-6 text-blue-400 mb-2" />
                   <span className="text-2xl font-black text-white">%{metrics.edgeCases.avgVsc.toFixed(1)}</span>
                   <span className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">VSC Deploy</span>
                </div>
                <div className="bg-zinc-900/50 border border-rose-900/50 rounded-xl p-4 flex flex-col items-center justify-center text-center relative overflow-hidden">
                   <div className="absolute top-0 right-0 w-8 h-8 bg-rose-600 rounded-bl-full shadow-[0_0_15px_rgba(225,29,72,0.8)] opacity-20" />
                   <Flag className="w-6 h-6 text-rose-500 mb-2" />
                   <span className="text-2xl font-black text-rose-100">%{metrics.edgeCases.redFlagProbability.toFixed(1)}</span>
                   <span className="text-xs uppercase tracking-widest text-rose-400/80 font-bold mt-1">Red Flag Hold</span>
                </div>
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                   <Target className="w-6 h-6 text-orange-500 mb-2" />
                   <span className="text-2xl font-black text-white">%{metrics.edgeCases.mechanicalFailureProbability.toFixed(1)}</span>
                   <span className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">Mech Failure</span>
                </div>
              </div>
            </div>
          )}

          {/* Analytical Deep Dive */}
          {metrics.report && (
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-sm">
              <div className="p-8 space-y-8 text-sm text-zinc-300">
                
                {/* Positional Impact & Vehicle Comp Matrix */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Grid Impact Narrative */}
                  {metrics.report.comparativePerformance && (
                    <div className="p-6 bg-black/40 border border-zinc-800 rounded-2xl relative overflow-hidden h-full flex flex-col">
                      <div className="flex items-center justify-between mb-4">
                         <strong className="text-white flex items-center gap-2 font-black text-lg">
                           <Target className="w-5 h-5 text-indigo-400" />
                           {lang === "en" ? "Grid Position Evaluation" : "Grid Pozisyonu Değerlendirmesi"}
                         </strong>
                      </div>
                      <p className="leading-relaxed text-zinc-300 text-[15px]">{metrics.report.comparativePerformance.startingPositionImpact[lang]}</p>
                      <div className="mt-auto pt-4">
                        <div className="bg-indigo-950/20 border border-indigo-500/20 px-4 py-3 rounded-xl flex items-center justify-between">
                            <span className="font-bold text-indigo-200">{lang === "en" ? "Overall Conclusion" : "Genel Karar"}</span>
                            <span className="text-zinc-400">{metrics.report.comparativePerformance.localizedBreakdown[lang]}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Vehicle Compatibility */}
                  {metrics.report.vehicleCompatibility && (
                    <div className="p-6 bg-black/40 border border-zinc-800 rounded-2xl relative overflow-hidden h-full flex flex-col">
                      <div className="flex items-center justify-between mb-4">
                        <strong className="text-white flex items-center gap-2 font-black text-lg">
                          <CarFront className="w-5 h-5 text-emerald-400" />
                          {lang === "en" ? "Vehicle Compatibility Matrix" : "Araç Uyumluluk Matrisi"}
                        </strong>
                        <span className={`px-4 py-1.5 rounded-lg text-xs font-black tracking-widest uppercase shadow-sm ${
                          metrics.report.vehicleCompatibility.rating === "good" ? "bg-emerald-500 text-black" : 
                          metrics.report.vehicleCompatibility.rating === "poor" ? "bg-rose-500 text-white" : "bg-zinc-700 text-white"
                        }`}>
                          {metrics.report.vehicleCompatibility.rating}
                        </span>
                      </div>
                      <p className="leading-relaxed text-zinc-300 mb-5 text-[15px]">{metrics.report.vehicleCompatibility.localizedExplanation[lang]}</p>
                      <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 mt-auto">
                        <span className="text-zinc-500 text-[10px] uppercase block mb-1 font-bold tracking-widest">{lang === "en" ? "Recommended Alignment" : "Önerilen Hiza"}</span>
                        <span className="font-bold text-emerald-400">{metrics.report.vehicleCompatibility.recommendedSetup[lang]}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-8">
                  <div className="space-y-6">
                    {metrics.report.lapTimeAnalysis && (
                      <div className="bg-black/40 p-6 rounded-2xl border border-zinc-800">
                        <strong className="text-white flex items-center gap-2 mb-4 font-black text-lg">
                          <Gauge className="w-5 h-5 text-orange-400" />
                          {lang === "en" ? "Absolute Pace Bounds" : "Mutlak Tempo Sınırları"}
                        </strong>
                        <p className="leading-relaxed mb-6 text-[15px]">{metrics.report.lapTimeAnalysis.localizedExplanation[lang]}</p>
                        
                        <div className="bg-zinc-950 p-6 rounded-xl border border-zinc-800 flex justify-between items-center text-sm font-mono text-zinc-400">
                          <div className="w-1/3 text-center">
                            <span className="block mb-2 font-bold tracking-widest opacity-50">USER PACING</span>
                            <strong className="text-white text-3xl tracking-tighter">{metrics.report.lapTimeAnalysis.userAvg.toFixed(3)}<span className="text-lg opacity-50">s</span></strong>
                          </div>
                          <div className="h-12 w-px bg-zinc-800"></div>
                          <div className="w-1/3 text-center">
                            <span className="block mb-2 font-bold tracking-widest opacity-50">GRID MEDIAN</span>
                            <strong className="text-zinc-200 text-3xl tracking-tighter">{metrics.report.lapTimeAnalysis.gridAvg.toFixed(3)}<span className="text-lg opacity-50">s</span></strong>
                          </div>
                          <div className="h-12 w-px bg-zinc-800"></div>
                          <div className="w-1/3 text-center">
                            <span className="block mb-2 font-bold tracking-widest text-indigo-500/80">CIRCUIT BASE</span>
                            <strong className="text-indigo-400 text-3xl tracking-tighter">{metrics.report.lapTimeAnalysis.baseLap.toFixed(3)}<span className="text-lg opacity-50">s</span></strong>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bullets */}
                <div className="pt-2">
                   <strong className="text-white flex items-center gap-2 mb-5 text-lg font-black">
                     <Crosshair className="w-5 h-5 text-rose-500" />
                     {lang === "en" ? "Dynamic Hardware Telemetry" : "Dinamik Donanım Telemetrisi"}
                   </strong>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {metrics.report.keyInsights.length > 0 ? metrics.report.keyInsights.map((insight, idx) => (
                       <div key={idx} className="flex items-start gap-4 bg-black/40 p-5 rounded-2xl border border-zinc-800 hover:border-zinc-700 transition-colors shadow-sm">
                         <span className="w-3 h-3 mt-1.5 rounded-full bg-rose-500 shrink-0 shadow-[0_0_10px_rgba(244,63,94,0.6)]" />
                         <span className="leading-relaxed text-zinc-300 font-medium text-[15px]">{insight[lang]}</span>
                       </div>
                     )) : (
                       <div className="text-zinc-500 italic px-4">Loading operational telemetry arrays...</div>
                     )}
                   </div>
                </div>

              </div>
            </div>
          )}

          {/* Distributed Chart */}
          <div className="bg-black/40 border border-zinc-800 rounded-3xl p-8 shadow-2xl backdrop-blur-sm">
            <h3 className="text-xl font-black text-white mb-8 flex items-center gap-3">
              <Activity className="w-6 h-6 text-indigo-400" />
              {lang === "en" ? "1000-Iteration Monte Carlo Distribution" : "1000 İterasyonlu Monte Carlo Dağılımı"}
            </h3>
            <div className="w-full">
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                  <XAxis dataKey="position" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: '#18181b' }}
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '12px', padding: '12px', color: '#fff', fontWeight: 'bold' }}
                    itemStyle={{ color: '#818cf8', fontWeight: '900', fontSize: '16px' }}
                    labelStyle={{ color: '#a1a1aa', marginBottom: '8px', fontSize: '12px', textTransform: 'uppercase' }}
                  />
                  <Bar dataKey="count" fill="url(#colorUv)" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  <defs>
                    <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#818cf8" stopOpacity={1}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={1}/>
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
