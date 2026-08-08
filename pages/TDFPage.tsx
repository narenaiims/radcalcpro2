/**
 * TDFPage.tsx — PRO LEVEL
 * Time-Dose-Fractionation (TDF) factor — historical radiobiology tool & LQ cross-converter.
 *
 * Formula (Orton & Ellis 1973):
 *   TDF = n × d^1.538 × (T/n)^−0.169 × 10^−3
 *   where: n = fractions, d = DOSE / FR (GY), T = overall time (days)
 */
import React, { useState, useMemo } from 'react';
import { BookOpen, ChevronRight, GraduationCap, RotateCcw, Clock, Activity, AlertTriangle, ArrowRightLeft, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import TumourSelector from '../components/TumourSelector';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';
import { RadiobiologyData } from '../src/data/radiobiologyData';
import { useRxContext } from '../src/context/RadiobiologyContext';
import { NumberInput } from '../src/components/NumberInput';

// ── Constants & Presets ───────────────────────────────────────────────────────
const QUICK_REF_DATA = [
  {
    category: "Historical Models",
    items: [
      { label: "NSD (Ellis 1969)", value: "D × N^−0.24 × T^−0.11" },
      { label: "CRE (Kirk 1971)", value: "D × N^−0.25 × T^−0.11" },
      { label: "TDF (Orton 1973)", value: "n × d^1.538 × (T/n)^−0.169 × 10^−3" },
    ]
  },
  {
    category: "TDF Thresholds",
    items: [
      { label: "Palliative Range", value: "< 60" },
      { label: "OAR Tolerance Zone", value: "60 - 80" },
      { label: "Radical Range", value: "80 - 100" },
      { label: "High Risk (Necrosis)", value: "> 100" },
    ]
  },
  {
    category: "Limitations",
    items: [
      { label: "SBRT/Hypofractionation", value: "Not Validated (>5 Gy/fx)" },
      { label: "Tissue Specificity", value: "No α/β ratio" },
      { label: "Repair Kinetics", value: "No mechanistic basis" },
    ]
  }
];

// ── TDF formula (Orton-Ellis) ─────────────────────────────────────────────
const calcTDF = (n: number, d: number, T: number): number => {
  if (n <= 0 || d <= 0 || T <= 0) return 0;
  // Orton-Ellis formula requires dose per fraction in rads (cGy)
  const d_cGy = d * 100;
  return n * Math.pow(d_cGy, 1.538) * Math.pow(T / n, -0.169) * 0.001;
};

// ── BED helper for comparison ─────────────────────────────────────────────
const calcBED  = (D: number, d: number, ab: number) =>
  ab > 0 && d > 0 ? D * (1 + d / ab) : 0;
const calcEQD2 = (D: number, d: number, ab: number) =>
  ab > 0 && d > 0 ? D * (d + ab) / (2 + ab) : 0;

// ── Common schedule reference matrix ─────────────────────────────────────────────
const REF_SCHEDULES = [
  { label: '30/10 (WBRT/bone)', n: 10, d: 3.0, T: 14, type: 'Hypofractionation' },
  { label: '20/5 (palliative)', n: 5, d: 4.0, T: 7, type: 'Hypofractionation' },
  { label: '40/20 (palliative)', n: 20, d: 2.0, T: 28, type: 'Standard' },
  { label: '45/25 (EBRT pelvic)', n: 25, d: 1.8, T: 35, type: 'Standard' },
  { label: '50/25 (standard)',   n: 25, d: 2.0, T: 35, type: 'Standard' },
  { label: '60/30 (radical)',    n: 30, d: 2.0, T: 42, type: 'Standard' },
  { label: '64/32 (H&N)',        n: 32, d: 2.0, T: 44, type: 'Standard' },
  { label: '66/33 (H&N)',        n: 33, d: 2.0, T: 46, type: 'Standard' },
  { label: '70/35 (H&N radical)',n: 35, d: 2.0, T: 49, type: 'Standard' },
  { label: '50.4/28 (GI)',       n: 28, d: 1.8, T: 38, type: 'Standard' },
  { label: '42.5/16 (breast hypo)',n: 16, d: 2.66,T: 22, type: 'Hypofractionation' },
  { label: '54/45 (hyperfx 1.2 BID)', n: 45, d: 1.2, T: 31, type: 'Hyperfractionation' }
];

// ── Gauge Component ─────────────────────────────────────────────────────────
const Gauge = ({ value, max, label, sublabel, color, size = 100, strokeWidth = 8 }: { value: number, max: number, label: React.ReactNode, sublabel: string, color: string, size?: number, strokeWidth?: number }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const offset = circumference - (pct / 100) * circumference;
  
  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90 w-full h-full">
          <circle cx={size/2} cy={size/2} r={radius} stroke="currentColor" strokeWidth={strokeWidth} fill="transparent" className="text-slate-200 dark:text-slate-800" />
          <motion.circle 
            cx={size/2} cy={size/2} r={radius} 
            stroke={color} strokeWidth={strokeWidth} fill="transparent" 
            strokeDasharray={circumference} strokeDashoffset={offset}
            strokeLinecap="round"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-black num" style={{ color }}>{value.toFixed(1)}</span>
        </div>
      </div>
      <p className="text-[11px] uppercase tracking-wider font-bold text-text-secondary mt-2">{label}</p>
      <p className="text-[10px] text-text-muted">{sublabel}</p>
    </div>
  );
};

export default function TDFPage() {
  const [dpf, setDpf] = useState('2.0');
  const [fx, setFx] = useState('30');
  const [days, setDays] = useState('42');
  const [alphaBeta, setAlphaBeta] = useState('10');
  const [gapDays, setGapDays] = useState('7'); // Interrupted regimen gap (days)

  const { rx, setTumourSite } = useRxContext();
  const selectedTumour = rx.selectedTumour;
  const setSelectedTumour = (entry: RadiobiologyData | null) => setTumourSite(entry?.site ?? '', entry?.subsite ?? '', entry);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const SIDEBAR_DATA: KeyFactSection[] = QUICK_REF_DATA.map(sec => ({
    title: sec.category || 'Reference',
    emoji: "📌",
    accent: "#0284c7",
    bg: "rgba(2, 132, 199, 0.1)",
    border: "rgba(2, 132, 199, 0.3)",
    rows: sec.items.map(item => ({ k: item.label, v: item.value }))
  }));

  const n = parseFloat(fx) || 0;
  const d = parseFloat(dpf) || 0;
  const T = parseFloat(days) || 0;
  const tGap = parseFloat(gapDays) || 0;
  const ab = selectedTumour?.ab ?? selectedTumour?.alphaBeta ?? (parseFloat(alphaBeta) || 10);
  const D = n * d;

  const tdf = useMemo(() => calcTDF(n, d, T), [n, d, T]);
  const bed = useMemo(() => calcBED(D, d, ab), [D, d, ab]);
  const eqd2 = useMemo(() => calcEQD2(D, d, ab), [D, d, ab]);
  const bedLate = useMemo(() => calcBED(D, d, 3), [D, d]);

  // Interrupted TDF decay formula: TDF_decayed = TDF * (T / (T + T_gap))^0.169
  const tdfDecayed = useMemo(() => {
    if (tdf <= 0 || T <= 0 || tGap <= 0) return tdf;
    return tdf * Math.pow(T / (T + tGap), 0.169);
  }, [tdf, T, tGap]);

  // LQ repopulation loss for comparison: K = 0.6 Gy/day after T_delay=28 days
  const lqRepopDoseLoss = useMemo(() => {
    const kRepop = 0.6; // Gy/day
    return tGap * kRepop; // Gy lost due to gap
  }, [tGap]);

  // TDF interpretation
  const tdfInterp = tdf <= 0 ? null :
    tdf < 60  ? { text: 'Sub-tolerance (palliative range)', level: 'info'  } :
    tdf < 80  ? { text: 'Intermediate (OAR tolerance zone)', level: 'pass'  } :
    tdf < 100 ? { text: 'Approaching tissue tolerance (~TD5/5)', level: 'warn'  } :
    tdf < 110 ? { text: 'Near TD5/5 — monitor carefully', level: 'warn'  } :
                { text: 'Exceeds TD5/5 benchmark — high toxicity risk', level: 'fail'  };

  const INTERP_STYLES = {
    info: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/40 dark:border-blue-900/60 dark:text-blue-300',
    pass: 'bg-green-50 border-green-200 text-green-800 dark:bg-green-950/40 dark:border-green-900/60 dark:text-green-300',
    warn: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-900/60 dark:text-amber-300',
    fail: 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-300',
  };

  const valid = n > 0 && d > 0 && T > 0;
  const isHypo = d > 3.0;
  const isVeryHypo = d > 5.0;

  const reportData: ClinicalReport = {
    title: "Time-Dose-Fractionation (TDF) & LQ Model Report",
    toolName: "TDFCalc",
    parameters: [
      { label: 'Dose per Fraction', value: `${dpf} Gy (${(d * 100).toFixed(0)} cGy)` },
      { label: 'Fraction Count', value: String(n) },
      { label: 'Overall Time', value: `${T} days (${(T/7).toFixed(1)} weeks)` },
      { label: 'Alpha / Beta Ratio', value: `${ab} Gy` },
      { label: 'Interrupted Gap', value: `${tGap} days` }
    ],
    results: [
      { label: 'TDF Factor', value: tdf.toFixed(2), unit: 'units', highlight: true },
      { label: 'Decayed TDF (after gap)', value: tdfDecayed.toFixed(2), unit: 'units' },
      { label: 'Total Absorbed Dose', value: D.toFixed(1), unit: 'Gy' },
      { label: 'LQ BED', value: bed.toFixed(2), unit: 'Gy' },
      { label: 'LQ EQD2', value: eqd2.toFixed(2), unit: 'Gy' },
    ],
    interpretation: tdfInterp ? `TDF = ${tdf.toFixed(2)}: ${tdfInterp.text}. Decayed TDF after a ${tGap}-day gap is ${tdfDecayed.toFixed(2)}.` : `Calculated TDF factor is ${tdf.toFixed(2)}.`
  };

  const handleReset = () => {
    setDpf('2.0');
    setFx('30');
    setDays('42');
    setAlphaBeta('10');
    setGapDays('7');
    setSelectedTumour(null);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 fade-in pb-12 px-4 sm:px-6 pt-6">
      {/* Quick Reference Sidebar */}
      <KeyFactsSidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        onOpen={() => setIsSidebarOpen(true)} 
        data={SIDEBAR_DATA} 
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Clock className="w-5 h-5 text-sky-600" />
            TDF Factor Solver &amp; Historical LQ Converter
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Orton-Ellis (1973) Time-Dose-Fractionation model, interrupted split-course decay, &amp; LQ cross-comparison
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={reportData} />
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-[var(--border-color)] text-text-primary text-xs font-semibold rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Validity Warning */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
        <div>
          <span className="font-bold">Validity range:</span> 1.8–3.0 Gy/fx (conventional fractionation).
          TDF is <span className="font-bold">NOT validated for SBRT (&gt;5 Gy/fx)</span> — use BED/EQD2 instead.
        </div>
      </div>

      {/* Formula Display */}
      <div className="bg-bg-secondary rounded-xl p-3.5 font-mono text-xs text-slate-800 dark:text-slate-200 border border-[var(--border-color)] space-y-1">
        <p className="text-[10px] text-text-muted font-sans font-black uppercase tracking-widest mb-1">Orton-Ellis Formula (1973)</p>
        <p className="text-sky-600 dark:text-sky-400 font-bold">TDF = n × d(cGy)<sup>1.538</sup> × (T/n)<sup>−0.169</sup> × 10<sup>−3</sup></p>
        <p className="text-text-muted text-[11px]">n = fraction count · d = dose per fraction (Gy) · T = overall time (days)</p>
      </div>

      {/* Inputs Card */}
      <div className="bg-bg-primary rounded-2xl border border-[var(--border-color)] overflow-hidden shadow-2xs">
        <div className="px-4 py-2.5 bg-bg-secondary border-b border-[var(--border-color)]">
          <p className="text-[11px] font-black uppercase tracking-widest text-text-secondary">Schedule Parameters</p>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase text-text-secondary mb-1">Dose / fx (Gy)</label>
              <NumberInput step="0.1" min="0.1" max="30"
                value={dpf} onChange={e => setDpf(e.target.value)}
                className={`w-full p-2.5 rounded-xl border border-[var(--border-color)] bg-bg-secondary font-mono text-xs ${isVeryHypo ? 'border-red-300' : isHypo ? 'border-amber-300' : ''}`} />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-text-secondary mb-1">Fractions ($n$)</label>
              <NumberInput step="1" min="1"
                value={fx} onChange={e => setFx(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--border-color)] bg-bg-secondary font-mono text-xs" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold uppercase text-text-secondary">Overall Time ($T$ days)</label>
                <button 
                  onClick={() => setDays(String(Math.ceil((n / 5) * 7)))}
                  className="text-[10px] font-bold text-sky-600 hover:text-sky-800 uppercase tracking-tighter cursor-pointer"
                >
                  Auto (5 fx/wk)
                </button>
              </div>
              <NumberInput step="1" min="1"
                value={days} onChange={e => setDays(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--border-color)] bg-bg-secondary font-mono text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-text-secondary mb-1">Interrupted Gap (T_gap d)</label>
              <NumberInput step="1" min="0" max="60"
                value={gapDays} onChange={e => setGapDays(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--border-color)] bg-bg-secondary font-mono text-xs" />
            </div>
          </div>

          {/* Tumour Selector for alpha/beta */}
          <div>
            <label className="block text-[11px] font-bold uppercase text-text-secondary mb-1">
              Tumour Site &amp; $\alpha/\beta$ (for LQ BED/EQD2 Cross-Comparison)
            </label>
            <TumourSelector
              selectedEntry={selectedTumour}
              onSelect={(entry) => {
                setSelectedTumour(entry);
                setAlphaBeta(entry.ab.toString());
              }}
              onClear={() => setSelectedTumour(null)}
            />
            {!selectedTumour && (
              <div className="mt-2">
                <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">
                  Or manually set $\alpha/\beta$ Ratio (Gy)
                </label>
                <NumberInput
                  step="0.1" min="0.5" max="20"
                  value={alphaBeta}
                  onChange={e => {
                    setAlphaBeta(e.target.value);
                    setSelectedTumour(null);
                  }}
                  className="w-full sm:w-1/3 p-2 rounded-xl border border-[var(--border-color)] bg-bg-secondary font-mono text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Results Section */}
      {valid && (
        <>
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl px-4 py-6 shadow-2xs">
            <p className="text-[11px] font-black uppercase tracking-widest text-text-secondary mb-6 flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-600" />
              Calculated TDF vs. LQ Comparative Metrics
            </p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Gauge value={tdf} max={120} label="TDF Unit" sublabel="Orton-Ellis 1973" color="#0284c7" />
              <Gauge value={D} max={80} label="Total Dose" sublabel="Physical Gy" color="#475569" />
              <Gauge value={bed} max={120} label={<span>BED<sub>{ab}</sub></span>} sublabel="Gy (LQ Model)" color="#059669" />
              <Gauge value={eqd2} max={80} label={<span>EQD2<sub>{ab}</sub></span>} sublabel="Gy (LQ Model)" color="#2563eb" />
            </div>
          </div>

          {/* TDF interpretation */}
          {tdfInterp && (
            <div className={`rounded-xl px-4 py-3 border text-xs font-semibold ${INTERP_STYLES[tdfInterp.level as keyof typeof INTERP_STYLES]}`}>
              TDF = {tdf.toFixed(2)}: {tdfInterp.text}
            </div>
          )}

          {/* Interrupted Regimen TDF Decay & LQ Repopulation Analysis */}
          {tGap > 0 && (
            <div className="bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/50 rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-900 dark:text-sky-200 flex items-center gap-2">
                <Clock className="w-4 h-4 text-sky-600" /> Interrupted Treatment Gap Analysis ({tGap} Days Gap)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-sky-100 dark:border-sky-900/40">
                  <span className="text-[11px] font-bold text-text-muted">TDF Split-Course Decay</span>
                  <div className="text-xl font-black font-mono text-sky-700 dark:text-sky-300 mt-0.5">
                    {tdfDecayed.toFixed(2)} TDF Units
                  </div>
                  <p className="text-[10.5px] text-text-muted mt-1">
                    Uncorrected: {tdf.toFixed(2)} → Decayed: {tdfDecayed.toFixed(2)} (Loss: -{(tdf - tdfDecayed).toFixed(2)} units).
                  </p>
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-sky-100 dark:border-sky-900/40">
                  <span className="text-[11px] font-bold text-text-muted">LQ Repopulation Dose Loss</span>
                  <div className="text-xl font-black font-mono text-red-600 dark:text-red-400 mt-0.5">
                    ~{lqRepopDoseLoss.toFixed(1)} Gy Loss
                  </div>
                  <p className="text-[10.5px] text-text-muted mt-1">
                    Based on K ≈ 0.6 Gy/day rapid tumor repopulation rate during gap.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Dual-Model Comparison Table */}
          <div className="bg-bg-primary rounded-2xl border border-[var(--border-color)] p-4 space-y-3">
            <p className="text-[11px] font-black uppercase tracking-widest text-text-secondary flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-sky-600" />
              Dual-Model Cross Comparison: TDF vs. Linear-Quadratic
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-text-muted font-mono uppercase text-[10px]">
                    <th className="py-2 px-3">Radiobiological Model</th>
                    <th className="py-2 px-3">Primary Value</th>
                    <th className="py-2 px-3">Tissue Specificity</th>
                    <th className="py-2 px-3">Mechanistic Basis</th>
                    <th className="py-2 px-3">SBRT Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] text-text-primary">
                  <tr className="bg-sky-50/30 dark:bg-sky-950/20">
                    <td className="py-2.5 px-3 font-bold text-sky-700 dark:text-sky-300">TDF (Orton &amp; Ellis 1973)</td>
                    <td className="py-2.5 px-3 font-mono font-bold">{tdf.toFixed(2)} units</td>
                    <td className="py-2.5 px-3 text-text-muted">None (Empirical single power law)</td>
                    <td className="py-2.5 px-3 text-text-muted">Empirical connective tissue tolerance fit</td>
                    <td className="py-2.5 px-3 text-red-600 font-bold">❌ Unvalidated (&gt;5 Gy/fx)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-emerald-700 dark:text-emerald-300">LQ BED ($\alpha/\beta = {ab}$)</td>
                    <td className="py-2.5 px-3 font-mono font-bold">{bed.toFixed(2)} Gy</td>
                    <td className="py-2.5 px-3 text-emerald-700 dark:text-emerald-400 font-medium">Explicit $\alpha/\beta$ ratio ({ab} Gy)</td>
                    <td className="py-2.5 px-3 text-text-muted">DNA double-strand break repair kinetics</td>
                    <td className="py-2.5 px-3 text-emerald-600 font-bold">✅ Validated for all ranges</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-blue-700 dark:text-blue-300">LQ EQD2 ($\alpha/\beta = {ab}$)</td>
                    <td className="py-2.5 px-3 font-mono font-bold">{eqd2.toFixed(2)} Gy</td>
                    <td className="py-2.5 px-3 text-blue-700 dark:text-blue-400 font-medium">Standard 2 Gy/fx equivalent dose</td>
                    <td className="py-2.5 px-3 text-text-muted">Isoeffect normalization to 2 Gy fractions</td>
                    <td className="py-2.5 px-3 text-emerald-600 font-bold">✅ Universal clinical standard</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Common Schedules Reference Matrix */}
      <div className="bg-bg-primary rounded-2xl border border-[var(--border-color)] overflow-hidden shadow-2xs">
        <div className="px-4 py-2.5 bg-bg-secondary border-b border-[var(--border-color)]">
          <p className="text-[11px] font-black uppercase tracking-widest text-text-secondary">
            Interactive TDF &amp; LQ Matrix (Click any schedule to load)
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[10px] text-text-muted uppercase border-b border-[var(--border-color)]">
                <th className="px-3 py-2 text-left">Regimen Schedule</th>
                <th className="px-3 py-2 text-left">Category</th>
                <th className="px-3 py-2 text-right">TDF</th>
                <th className="px-3 py-2 text-right">BED<sub>{ab}</sub></th>
                <th className="px-3 py-2 text-right">EQD2<sub>{ab}</sub></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {REF_SCHEDULES.map((s, i) => {
                const sTDF = calcTDF(s.n, s.d, s.T);
                const sBED = calcBED(s.n * s.d, s.d, ab);
                const sEQD2 = calcEQD2(s.n * s.d, s.d, ab);
                const isCur = Math.abs(s.d - d) < 0.01 && s.n === n;
                return (
                  <tr key={i}
                    onClick={() => { setDpf(String(s.d)); setFx(String(s.n)); setDays(String(s.T)); }}
                    className={`cursor-pointer transition-colors ${isCur ? 'bg-sky-50 dark:bg-sky-950/40 font-bold text-sky-800 dark:text-sky-200' : 'text-text-primary hover:bg-bg-secondary'}`}>
                    <td className="px-3 py-2.5 font-medium">{s.label}{isCur && ' ← Active'}</td>
                    <td className="px-3 py-2.5 text-text-muted">{s.type}</td>
                    <td className={`px-3 py-2.5 text-right font-mono font-bold ${sTDF > 100 ? 'text-red-600' : sTDF > 80 ? 'text-amber-600' : 'text-text-primary'}`}>
                      {sTDF.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">{sBED.toFixed(1)} Gy</td>
                    <td className="px-3 py-2.5 text-right font-mono">{sEQD2.toFixed(1)} Gy</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
