import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Layers, Sliders, Shield, RotateCcw, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Volume Effect & NTCP Scaling",
    emoji: "📊",
    accent: "#f43f5e",
    bg: "rgba(244, 63, 94, 0.1)",
    border: "rgba(244, 63, 94, 0.2)",
    rows: [
      { k: "Kutcher-Burman", v: "Equivalent Uniform Dose (EUD)", mono: true },
      { k: "Serial Organs", v: "High volume effect (spinal cord, n=0.08)", mono: false },
      { k: "Parallel Organs", v: "Low volume effect (liver, kidney, n=0.75)", mono: false },
      { k: "Parameter 'a'", v: "Volume dependence exponent", mono: true },
      { k: "TD50 Scaling", v: "TD50(V) = TD50(1) * V^(-1/a)", mono: true }
    ]
  }
];

export default function VolumeScalingPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [organType, setOrganType] = useState<'serial' | 'parallel'>('parallel');
  const [volumeFraction, setVolumeFraction] = useState<number>(50); // % irradiated volume

  const aVal = organType === 'serial' ? 1.5 : 3.5;
  const scaledToleranceDose = useMemo(() => {
    // Relative TD50 scaling based on fractional volume
    const v = volumeFraction / 100;
    if (v <= 0) return 100;
    const base = 45; // Gy
    const scaled = base * Math.pow(v, -1 / aVal);
    return scaled.toFixed(1);
  }, [volumeFraction, aVal]);

  const volumeData = useMemo(() => {
    const data = [];
    for (let v = 10; v <= 100; v += 10) {
      const frac = v / 100;
      const d = 45 * Math.pow(frac, -1 / aVal);
      data.push({
        volume: v,
        tolerance: parseFloat(d.toFixed(1))
      });
    }
    return data;
  }, [aVal]);

  const report: ClinicalReport = {
    title: "Volume Effect Scaling Tool & NTCP Analysis",
    toolName: "VolumeScalingTool",
    parameters: [
      { label: "Organ Architecture", value: organType === 'serial' ? 'Serial Organ (e.g., Spinal Cord)' : 'Parallel Organ (e.g., Liver / Lung)' },
      { label: "Irradiated Volume Fraction", value: `${volumeFraction}%` },
      { label: "Volume Exponent (a)", value: `${aVal}` }
    ],
    results: [
      { label: "Scaled Tolerance Dose (TD50)", value: `${scaledToleranceDose} Gy` }
    ],
    interpretation: `For a ${organType} organ with volume fraction ${volumeFraction}%, the scaled tolerance dose is estimated at ${scaledToleranceDose} Gy using the Kutcher-Burman EUD model.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Layers className="w-5 h-5 text-rose-600" />
            Volume Effect Scaling Tool
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Differential volume histogram reduction algorithms for partial-organ irradiation (liver, lung, kidney)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setOrganType('parallel'); setVolumeFraction(50); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-rose-600" /> Scaling Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Organ Architecture</label>
              <select value={organType} onChange={(e) => setOrganType(e.target.value as any)} className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium">
                <option value="parallel">Parallel Organ (e.g. Liver, Lung)</option>
                <option value="serial">Serial Organ (e.g. Spinal Cord)</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Irradiated Volume: <span className="font-mono text-rose-600">{volumeFraction}%</span></label>
              <input type="range" min="10" max="100" step="10" value={volumeFraction} onChange={(e) => setVolumeFraction(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-rose-600" /> Scaled Tolerance Dose</div>
            <div className="text-2xl font-black font-mono text-rose-700">{scaledToleranceDose} Gy</div>
            <p className="text-[11px] text-rose-800">Maximum safe dose for given partial volume fraction.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-rose-600" /> Tolerance Dose vs Irradiated Volume Fraction (%)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volumeData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <defs>
                  <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#e11d48" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#e11d48" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="volume" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v}%`} />
                <YAxis stroke="#64748b" fontSize={11} domain={[20, 100]} tickFormatter={(v) => `${v} Gy`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="tolerance" stroke="#e11d48" strokeWidth={3} fill="url(#volGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
