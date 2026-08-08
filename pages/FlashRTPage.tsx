import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Zap, Sliders, Shield, RotateCcw, Activity, Droplets } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "FLASH-RT Biophysics",
    emoji: "⚡",
    accent: "#ec4899",
    bg: "rgba(236, 72, 153, 0.1)",
    border: "rgba(236, 72, 153, 0.2)",
    rows: [
      { k: "Dose Rate Threshold", v: "> 40 Gy/s (mean)", mono: true },
      { k: "Conventional Rate", v: "~0.01 - 0.1 Gy/s", mono: true },
      { k: "Oxygen Depletion", v: "Transient cellular hypoxia", mono: false },
      { k: "Peroxyl Scavenging", v: "Reduced radical damage in normal tissue", mono: false },
      { k: "Tumor Control", v: "Equivalent TCP to conventional", mono: false },
      { k: "Normal Tissue Sparing", v: "Increased therapeutic window", mono: true }
    ]
  }
];

export default function FlashRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [doseRate, setDoseRate] = useState<number>(100); // Gy/s
  const [pulseDose, setPulseDose] = useState<number>(5); // Gy per pulse
  const [fractionDose, setFractionDose] = useState<number>(10); // Gy

  const oxygenData = useMemo(() => {
    const data = [];
    // Time in milliseconds after ultra-high dose rate pulse
    for (let t = 0; t <= 500; t += 10) {
      // Oxygen depletion model: oxygen drops sharply during pulse, recovers via diffusion
      const depletionFactor = doseRate > 40 ? Math.exp(-t / 80) * (doseRate / 200) : 0;
      const oxygenLevel = Math.max(0, 21 - 18 * depletionFactor * Math.exp(-t / 150));
      data.push({
        time: t,
        oxygen: parseFloat(oxygenLevel.toFixed(1))
      });
    }
    return data;
  }, [doseRate, pulseDose]);

  const isFlashEffectTriggered = doseRate >= 40;

  const report: ClinicalReport = {
    title: "FLASH-RT Ultra-High Dose Rate Biophysical Simulation",
    toolName: "FlashRTSimulator",
    parameters: [
      { label: "Dose Rate", value: `${doseRate} Gy/s` },
      { label: "Dose Per Pulse", value: `${pulseDose} Gy` },
      { label: "Total Fraction Dose", value: `${fractionDose} Gy` }
    ],
    results: [
      { label: "FLASH Effect Status", value: isFlashEffectTriggered ? 'TRIGGERED (> 40 Gy/s threshold)' : 'CONVENTIONAL (Sub-threshold)' },
      { label: "Estimated O2 Depletion", value: isFlashEffectTriggered ? 'Transient micro-hypoxia achieved' : 'Minimal oxygen consumption' }
    ],
    interpretation: `At ${doseRate} Gy/s, the FLASH-RT biophysical simulation indicates ${isFlashEffectTriggered ? 'successful induction of transient oxygen depletion and normal tissue sparing' : 'conventional dose-rate kinetics without significant radical scavenging'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Zap className="w-5 h-5 text-pink-600" />
            FLASH-RT Ultra-High Dose Rate (UHDR) Bio-Physical Simulator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Modeling transient oxygen depletion, peroxyl radical scavenging, and differential normal tissue sparing
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setDoseRate(100); setPulseDose(5); setFractionDose(10); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-pink-600" /> UHDR Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Mean Dose Rate: <span className="font-mono text-pink-600">{doseRate} Gy/s</span></label>
              <input type="range" min="1" max="500" step="10" value={doseRate} onChange={(e) => setDoseRate(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
              <div className="flex justify-between text-[10px] text-text-muted mt-0.5">
                <span>Conv (0.1 Gy/s)</span>
                <span className="font-bold text-pink-600">Threshold (40 Gy/s)</span>
                <span>UHDR (500 Gy/s)</span>
              </div>
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Dose Per Pulse: <span className="font-mono text-pink-600">{pulseDose} Gy</span></label>
              <input type="range" min="1" max="20" step="1" value={pulseDose} onChange={(e) => setPulseDose(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Total Fraction Dose: <span className="font-mono text-pink-600">{fractionDose} Gy</span></label>
              <input type="range" min="2" max="30" step="2" value={fractionDose} onChange={(e) => setFractionDose(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
            </div>
          </div>

          <div className={`p-4 rounded-xl border text-xs space-y-1 ${isFlashEffectTriggered ? 'bg-pink-50 border-pink-200 text-pink-900' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-pink-600" /> FLASH Status</div>
            <div className="text-sm font-black font-mono">{isFlashEffectTriggered ? 'FLASH Sparing Active' : 'Standard Conventional Response'}</div>
            <p className="text-[11px]">{isFlashEffectTriggered ? 'Oxygen depletion rate exceeds reoxygenation, sparing healthy tissue.' : 'Dose rate is below 40 Gy/s threshold required for FLASH effect.'}</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-pink-600" /> Transient Oxygen Concentration ($pO_2$ in mmHg vs Time in ms)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={oxygenData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <defs>
                  <linearGradient id="flashGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#db2777" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#db2777" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} ms`} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 25]} tickFormatter={(v) => `${v} mmHg`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="oxygen" stroke="#db2777" strokeWidth={3} fill="url(#flashGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
