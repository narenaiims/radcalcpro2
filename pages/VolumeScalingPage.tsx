import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Layers, Sliders, Shield, RotateCcw, Activity, BookOpen, Calculator, Info, CheckCircle2 } from 'lucide-react';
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
      { k: "Serial Organs", v: "High volume effect (n ≈ 0.05-0.15)", mono: false },
      { k: "Parallel Organs", v: "Low volume effect (n ≈ 0.7-1.0)", mono: false },
      { k: "Parameter 'n'", v: "Volume dependence exponent", mono: true },
      { k: "Parameter 'm'", v: "Slope parameter for NTCP curve", mono: true },
      { k: "LKB Model", v: "NTCP = 1/√2π ∫ exp(-t²/2) dt", mono: true }
    ]
  },
  {
    title: "QUANTEC / LKB Presets",
    emoji: "🏥",
    accent: "#0891b2",
    bg: "rgba(8, 145, 178, 0.1)",
    border: "rgba(8, 145, 178, 0.2)",
    rows: [
      { k: "Spinal Cord", v: "TD50 = 65 Gy (n = 0.08, m = 0.15)", mono: true },
      { k: "Liver (Whole)", v: "TD50 = 40 Gy (n = 0.95, m = 0.15)", mono: true },
      { k: "Lung (Both)", v: "TD50 = 30.5 Gy (n = 0.99, m = 0.18)", mono: true },
      { k: "Kidney (Both)", v: "TD50 = 28 Gy (n = 0.70, m = 0.15)", mono: true },
      { k: "Brainstem", v: "TD50 = 65 Gy (n = 0.08, m = 0.14)", mono: true }
    ]
  }
];

const ORGAN_PRESETS = [
  { id: 'spinal_cord', name: 'Spinal Cord', type: 'serial', td50: 65.0, n: 0.08, m: 0.15, description: 'Classic serial organ with steep volume effect and high complication severity (myelopathy).' },
  { id: 'brainstem', name: 'Brainstem', type: 'serial', td50: 65.0, n: 0.08, m: 0.14, description: 'Critical serial structure; strict Dmax and point dose constraints mandatory.' },
  { id: 'optic_chiasm', name: 'Optic Chiasm / Nerves', type: 'serial', td50: 65.0, n: 0.07, m: 0.15, description: 'Serial nerve tissue; high risk of radiation-induced optic neuropathy.' },
  { id: 'liver', name: 'Liver (Whole / Partial)', type: 'parallel', td50: 40.0, n: 0.95, m: 0.15, description: 'Parallel architecture; tolerates partial volume high doses (RILD risk).' },
  { id: 'lung', name: 'Lung (Both)', type: 'parallel', td50: 30.5, n: 0.99, m: 0.18, description: 'Parallel architecture; pneumonitis risk correlated with mean lung dose and V20.' },
  { id: 'kidney', name: 'Kidneys (Bilateral)', type: 'parallel', td50: 28.0, n: 0.70, m: 0.15, description: 'Parallel organ; renal dysfunction correlates with combined volume and mean dose.' },
  { id: 'parotid', name: 'Parotid Gland', type: 'parallel', td50: 46.0, n: 0.70, m: 0.35, description: 'Parallel salivary gland; mean dose < 26 Gy preserves stimulated salivary flow.' }
];

// Error function approximation for normal cumulative distribution
function normalCDF(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x >= 0 ? 1 - prob : prob;
}

export default function VolumeScalingPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState('liver');
  const [organType, setOrganType] = useState<'serial' | 'parallel'>('parallel');
  const [td50, setTd50] = useState<number>(40.0);
  const [nParam, setNParam] = useState<number>(0.95);
  const [mParam, setMParam] = useState<number>(0.15);
  const [volumeFraction, setVolumeFraction] = useState<number>(50); // % irradiated volume
  const [deliveredDose, setDeliveredDose] = useState<number>(35); // Gy to the fraction volume

  const handlePresetChange = (id: string) => {
    setSelectedPresetId(id);
    const preset = ORGAN_PRESETS.find(p => p.id === id);
    if (preset) {
      setOrganType(preset.type as any);
      setTd50(preset.td50);
      setNParam(preset.n);
      setMParam(preset.m);
    }
  };

  // Scaled TD50 based on Kutcher-Burman volume power law: TD50(V) = TD50(1) * V^(-n)
  // Note: standard notation uses volume fraction v, and exponent n. In previous code we used aVal = 1/n.
  const scaledToleranceDose = useMemo(() => {
    const v = volumeFraction / 100;
    if (v <= 0) return td50 * 2;
    const scaled = td50 * Math.pow(v, -nParam);
    return scaled.toFixed(1);
  }, [volumeFraction, td50, nParam]);

  // NTCP Calculation using LKB model
  // EUD = D (for homogeneous partial volume v) = deliveredDose * (v)^(1/n)
  const eud = useMemo(() => {
    const v = volumeFraction / 100;
    return deliveredDose * Math.pow(v, 1 / nParam);
  }, [deliveredDose, volumeFraction, nParam]);

  const ntcpValue = useMemo(() => {
    if (td50 <= 0 || mParam <= 0) return 0;
    const t = (eud - td50) / (mParam * td50);
    const prob = normalCDF(t);
    return Math.min(100, Math.max(0, prob * 100));
  }, [eud, td50, mParam]);

  // Chart data: NTCP or Tolerance Dose vs Volume Fraction
  const chartData = useMemo(() => {
    const data = [];
    for (let v = 10; v <= 100; v += 10) {
      const frac = v / 100;
      const tol = td50 * Math.pow(frac, -nParam);
      // calculate NTCP for this volume at the current deliveredDose
      const curEud = deliveredDose * Math.pow(frac, 1 / nParam);
      const t = (curEud - td50) / (mParam * td50);
      const prob = Math.min(100, Math.max(0, normalCDF(t) * 100));

      data.push({
        volume: v,
        tolerance: parseFloat(tol.toFixed(1)),
        ntcp: parseFloat(prob.toFixed(1)),
        eud: parseFloat(curEud.toFixed(1))
      });
    }
    return data;
  }, [td50, nParam, mParam, deliveredDose]);

  const report: ClinicalReport = {
    title: "Volume Effect Scaling & LKB NTCP Clinical Report",
    toolName: "VolumeScalingTool",
    parameters: [
      { label: "Selected Organ / Preset", value: ORGAN_PRESETS.find(p => p.id === selectedPresetId)?.name || 'Custom Organ' },
      { label: "Organ Architecture", value: organType === 'serial' ? 'Serial Organ' : 'Parallel Organ' },
      { label: "TD50 (Full Volume)", value: `${td50} Gy` },
      { label: "Volume Exponent (n)", value: `${nParam}` },
      { label: "Slope Parameter (m)", value: `${mParam}` },
      { label: "Irradiated Volume Fraction", value: `${volumeFraction}%` },
      { label: "Delivered Partial Dose", value: `${deliveredDose} Gy` }
    ],
    results: [
      { label: "Scaled Tolerance Dose (TD50(V))", value: `${scaledToleranceDose} Gy` },
      { label: "Equivalent Uniform Dose (EUD)", value: `${eud.toFixed(1)} Gy` },
      { label: "Estimated NTCP", value: `${ntcpValue.toFixed(1)}%` }
    ],
    interpretation: `Lyman-Kutcher-Burman (LKB) model evaluation for ${organType} organ with volume fraction ${volumeFraction}% receiving ${deliveredDose} Gy. Scaled tolerance dose is ${scaledToleranceDose} Gy, yielding an estimated complication probability (NTCP) of ${ntcpValue.toFixed(1)}%.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-semibold text-xs mb-2">
            <Layers className="w-3.5 h-3.5" /> QUANTEC &amp; LKB Model
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Volume Effect Scaling &amp; NTCP Calculator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Lyman-Kutcher-Burman (LKB) Equivalent Uniform Dose (EUD) and partial-organ complication probability modeling.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => handlePresetChange('liver')} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Preset Selector */}
      <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 shadow-xs space-y-3">
        <label className="text-xs font-bold uppercase tracking-wider text-text-secondary block">QUANTEC Organ Presets</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {ORGAN_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => handlePresetChange(preset.id)}
              className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left flex flex-col justify-between ${
                selectedPresetId === preset.id
                  ? 'bg-rose-50 border-rose-300 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200 shadow-xs'
                  : 'bg-bg-secondary border-[var(--border-color)] text-text-secondary hover:text-text-primary'
              }`}
            >
              <span className="truncate">{preset.name}</span>
              <span className="text-[10px] opacity-70 uppercase font-mono mt-1">{preset.type}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls Panel */}
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-rose-600" /> LKB Parameters &amp; Dose
          </h2>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-medium text-text-primary mb-1">
                <span>TD50 (Full Volume):</span>
                <span className="font-mono text-rose-600 font-bold">{td50} Gy</span>
              </div>
              <input type="range" min="15" max="80" step="1" value={td50} onChange={(e) => setTd50(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
            </div>

            <div>
              <div className="flex justify-between font-medium text-text-primary mb-1">
                <span>Volume Exponent (n):</span>
                <span className="font-mono text-rose-600 font-bold">{nParam}</span>
              </div>
              <input type="range" min="0.05" max="1.0" step="0.01" value={nParam} onChange={(e) => setNParam(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
              <p className="text-[10px] text-text-muted mt-0.5">Serial (&lt;0.15) vs Parallel (&gt;0.7)</p>
            </div>

            <div>
              <div className="flex justify-between font-medium text-text-primary mb-1">
                <span>Slope Parameter (m):</span>
                <span className="font-mono text-rose-600 font-bold">{mParam}</span>
              </div>
              <input type="range" min="0.05" max="0.4" step="0.01" value={mParam} onChange={(e) => setMParam(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
            </div>

            <div className="pt-2 border-t border-[var(--border-color)] space-y-3">
              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1">
                  <span>Irradiated Volume Fraction:</span>
                  <span className="font-mono text-rose-600 font-bold">{volumeFraction}%</span>
                </div>
                <input type="range" min="10" max="100" step="5" value={volumeFraction} onChange={(e) => setVolumeFraction(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1">
                  <span>Delivered Partial Dose:</span>
                  <span className="font-mono text-rose-600 font-bold">{deliveredDose} Gy</span>
                </div>
                <input type="range" min="5" max="80" step="1" value={deliveredDose} onChange={(e) => setDeliveredDose(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
              </div>
            </div>
          </div>

          {/* Results Summary Box */}
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-900 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-200 text-xs space-y-2">
            <div className="font-bold flex items-center justify-between">
              <span className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-rose-600" /> Scaled Tolerance TD50(V)</span>
              <span className="text-base font-black font-mono text-rose-700 dark:text-rose-300">{scaledToleranceDose} Gy</span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-rose-200/50 dark:border-rose-800/50">
              <span className="font-bold">Calculated EUD:</span>
              <span className="font-mono font-bold">{eud.toFixed(1)} Gy</span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-rose-200/50 dark:border-rose-800/50">
              <span className="font-bold">Estimated NTCP:</span>
              <span className={`font-mono font-black ${ntcpValue > 15 ? 'text-rose-600' : 'text-emerald-600'}`}>{ntcpValue.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        {/* Charts & Explanation Panel */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-rose-600" /> Scaled Tolerance Dose TD50 vs Irradiated Volume (%)
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold dark:bg-rose-950/40 dark:text-rose-300">
                {organType === 'serial' ? 'Serial Organ (Steep Falloff)' : 'Parallel Organ (Flat Scaling)'}
              </span>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e11d48" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#e11d48" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="volume" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v}%`} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[10, 100]} tickFormatter={(v) => `${v} Gy`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="tolerance" stroke="#e11d48" strokeWidth={3} fill="url(#volGrad)" name="Scaled TD50 (Gy)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Info className="w-4 h-4 text-rose-600" /> Clinical Interpretation &amp; Architecture
            </h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              {ORGAN_PRESETS.find(p => p.id === selectedPresetId)?.description || 'Custom organ model parameters applied.'}
            </p>
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs space-y-1">
                <span className="font-bold text-text-primary block">Serial Architecture (Low n ≈ 0.05 - 0.15)</span>
                <p className="text-text-secondary">Subunits arranged in series (e.g. spinal cord). Damage to any single point causes organ failure. High tolerance dose scaling with reduced volume.</p>
              </div>
              <div className="p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs space-y-1">
                <span className="font-bold text-text-primary block">Parallel Architecture (High n ≈ 0.7 - 1.0)</span>
                <p className="text-text-secondary">Subunits arranged in parallel (e.g. liver, lung). Organ tolerates high doses to partial volumes as remaining functional reserve compensates.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

