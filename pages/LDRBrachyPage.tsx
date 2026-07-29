import { NumberInput } from '../src/components/NumberInput';
import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';
import { 
  Calculator, Info, Activity, AlertTriangle, 
  ChevronRight, Clock, Zap, Database, 
  ArrowRightLeft, Beaker, BookOpen, RotateCcw
} from 'lucide-react';

// ─── Constants & Formulas ───────────────
const LN2 = Math.log(2);

interface LDRPreset {
  name: string;
  type: 'temporary' | 'permanent';
  dose: number;
  doseRate: number;
  alphaBeta: number;
  tHalfRepair: number;
  tHalfPhysical?: number; // for permanent
  description: string;
  clinicalContext?: string;
}

const PRESETS: LDRPreset[] = [
  {
    name: 'Cervix LDR (Tumour)',
    type: 'temporary',
    dose: 50,
    doseRate: 0.6,
    alphaBeta: 10,
    tHalfRepair: 1.5,
    description: 'Classic LDR tandem + ovoids (Dale 1985)',
    clinicalContext: 'Standard LDR brachytherapy for cervix cancer. The high dose rate relative to permanent implants requires careful consideration of repair kinetics. Tumour α/β is typically 10.'
  },
  {
    name: 'Cervix LDR (OAR)',
    type: 'temporary',
    dose: 50,
    doseRate: 0.6,
    alphaBeta: 3,
    tHalfRepair: 4.0,
    description: 'Late-responding tissue (rectum/bladder)',
    clinicalContext: 'Late-responding normal tissues have a lower α/β (typically 3) and longer repair half-times (up to 4h), making them more sensitive to dose rate effects.'
  },
  {
    name: 'Prostate I-125 (Tumour)',
    type: 'permanent',
    dose: 145,
    doseRate: 0.07,
    alphaBeta: 1.5,
    tHalfRepair: 1.5,
    tHalfPhysical: 60 * 24, // 60 days in hours
    description: 'I-125 Permanent Seed Implant',
    clinicalContext: 'I-125 has a low initial dose rate (0.07 Gy/h) but delivers dose over months. The low α/β (1.5) of prostate cancer makes it highly sensitive to fraction size, but the continuous low dose rate spares late-responding normal tissues.'
  },
  {
    name: 'Prostate I-125 (OAR Late)',
    type: 'permanent',
    dose: 145,
    doseRate: 0.07,
    alphaBeta: 3.0,
    tHalfRepair: 4.0,
    tHalfPhysical: 60 * 24,
    description: 'Late-responding prostate tissue',
    clinicalContext: 'Late-responding normal tissues around the prostate (rectum, urethra) have longer repair half-times (e.g., 4h), affecting their BED from continuous low dose rate exposure.'
  },
  {
    name: 'Prostate Pd-103 (Permanent)',
    type: 'permanent',
    dose: 125,
    doseRate: 0.20,
    alphaBeta: 1.5,
    tHalfRepair: 1.5,
    tHalfPhysical: 17 * 24, // 17 days in hours
    description: 'Pd-103 Permanent Seed Implant',
    clinicalContext: 'Pd-103 has a shorter physical half-life (17 days) and higher initial dose rate than I-125, delivering the dose more quickly. Often preferred for faster-growing tumours.'
  }
];

const LDRBrachyPage: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [mode, setMode] = useState<'temporary' | 'permanent'>('temporary');
  const [dose, setDose] = useState<string>('50');
  const [doseRate, setDoseRate] = useState<string>('0.6');
  const [alphaBeta, setAlphaBeta] = useState<string>('10');
  const [tHalfRepair, setTHalfRepair] = useState<string>('1.5');
  const [tHalfPhysical, setTHalfPhysical] = useState<string>('1440'); // 60 days default
  const [repairModel, setRepairModel] = useState<'standard' | 'advanced'>('standard');
  const [fastFraction, setFastFraction] = useState<string>('0.8');
  const [tHalfSlow, setTHalfSlow] = useState<string>('4.0');
  const [selectedPreset, setSelectedPreset] = useState<LDRPreset | null>(null);

  const SIDEBAR_DATA: KeyFactSection[] = [
    {
      title: 'LDR Physics',
      emoji: '☢️',
      accent: '#3b82f6',
      bg: 'rgba(59, 130, 246, 0.08)',
      border: 'rgba(59, 130, 246, 0.4)',
      rows: [
        { k: 'I-125 T1/2', v: '59.4 days', mono: true },
        { k: 'Pd-103 T1/2', v: '17.0 days', mono: true },
        { k: 'Cs-137 T1/2', v: '30.1 years', mono: true },
        { k: 'Ir-192 T1/2', v: '73.8 days', mono: true },
        { k: 'Au-198 T1/2', v: '2.7 days', mono: true },
      ]
    },
    {
      title: 'Radiobiology',
      emoji: '🧬',
      accent: '#10b981',
      bg: 'rgba(16, 185, 129, 0.08)',
      border: 'rgba(16, 185, 129, 0.4)',
      rows: [
        { k: 'Dose Rate Effect', v: 'Lower rate = higher repair', mono: false },
        { k: 'Repair T1/2', v: 'Typically 1.5h (Normal)', mono: true },
        { k: 'α/β (Prostate)', v: '1.5 - 3.0 Gy', mono: true },
        { k: 'α/β (Cervix)', v: '10 Gy (Tumour)', mono: true },
        { k: 'α/β (OAR)', v: '3 Gy (Late)', mono: true },
      ]
    },
    {
      title: 'Clinical Rules',
      emoji: '📏',
      accent: '#f43f5e',
      bg: 'rgba(244, 63, 94, 0.08)',
      border: 'rgba(244, 63, 94, 0.4)',
      rows: [
        { k: 'Prescription', v: '145 Gy (I-125 alone)', mono: true },
        { k: 'Prescription', v: '125 Gy (Pd-103 alone)', mono: true },
        { k: 'Boost Dose', v: '110 Gy (I-125) + 45 Gy EBRT', mono: true },
        { k: 'D90', v: '> 100% of prescription', mono: true },
        { k: 'V100', v: '> 95% of volume', mono: true },
      ]
    }
  ];

  // ─── Calculations ───────────────
  const results = useMemo(() => {
    const D = parseFloat(dose) || 0;
    const R = parseFloat(doseRate) || 0;
    const ab = parseFloat(alphaBeta) || 1;
    const thr = parseFloat(tHalfRepair) || 1.5;
    const tph = parseFloat(tHalfPhysical) || 1440;
    
    const A = parseFloat(fastFraction) || 0.8;
    const ths = parseFloat(tHalfSlow) || 4.0;

    const mu = LN2 / thr;
    const mu2 = LN2 / ths;
    const lambda = mode === 'permanent' ? LN2 / tph : 0;

    let bed = 0;
    let bedAcute = 0;
    let gT = 0;
    let gT1 = 0;
    let gT2 = 0;
    let duration = 0;

    if (mode === 'temporary') {
      duration = D / R;
      // g(T) = (2/muT) * [1 - (1-e^(-muT))/(muT)]
      const muT = mu * duration;
      gT = (2 / muT) * (1 - (1 - Math.exp(-muT)) / muT);
      
      if (repairModel === 'advanced') {
        const muT2 = mu2 * duration;
        gT1 = gT;
        gT2 = (2 / muT2) * (1 - (1 - Math.exp(-muT2)) / muT2);
        // BED = D * [1 + (2R / (alpha/beta)) * (A * g(T1) / mu1 + (1-A) * g(T2) / mu2)]
        bed = D * (1 + (2 * R / ab) * (A * gT1 / mu + (1 - A) * gT2 / mu2));
      } else {
        // BED = D * [1 + (2R / (mu * (alpha/beta))) * g(T)]
        bed = D * (1 + (2 * R * gT) / (mu * ab));
      }
    } else {
      // Permanent Implant
      if (repairModel === 'advanced') {
        // BED = D * [1 + (R0 / (alpha/beta)) * (A / (lambda + mu1) + (1-A) / (lambda + mu2))]
        bed = D * (1 + (R / ab) * (A / (lambda + mu) + (1 - A) / (lambda + mu2)));
      } else {
        // BED = D * [1 + (R0 / ((lambda + mu) * ab))]
        bed = D * (1 + R / ((lambda + mu) * ab));
      }
      // Acute BED (for comparison): BED = D * (1 + D / ab)
      bedAcute = D * (1 + D / ab);
    }

    const eqd2 = bed / (1 + 2 / ab);

    return { bed, bedAcute, eqd2, mu, mu2, lambda, gT, gT1, gT2, duration };
  }, [mode, dose, doseRate, alphaBeta, tHalfRepair, tHalfPhysical, repairModel, fastFraction, tHalfSlow]);

  // ─── Comparison Table Data ───────────────
  const comparisonData = useMemo(() => {
    const D = parseFloat(dose) || 50;
    const ab = parseFloat(alphaBeta) || 10;
    const thr = parseFloat(tHalfRepair) || 1.5;
    const mu = LN2 / thr;

    const rates = [
      { label: 'LDR', rate: 0.6 },
      { label: 'MDR', rate: 5.0 },
      { label: 'HDR', rate: 50.0 }
    ];

    return rates.map(r => {
      const T = D / r.rate;
      const muT = mu * T;
      const gT = (2 / muT) * (1 - (1 - Math.exp(-muT)) / muT);
      const bed = D * (1 + (2 * r.rate * gT) / (mu * ab));
      return { ...r, bed };
    });
  }, [dose, alphaBeta, tHalfRepair]);

  const applyPreset = (p: LDRPreset) => {
    setMode(p.type);
    setDose(p.dose.toString());
    setDoseRate(p.doseRate.toString());
    setAlphaBeta(p.alphaBeta.toString());
    setTHalfRepair(p.tHalfRepair.toString());
    if (p.tHalfPhysical) setTHalfPhysical(p.tHalfPhysical.toString());
    setSelectedPreset(p);
  };

  const reportData: ClinicalReport = useMemo(() => {
    return {
      title: "LDR Brachytherapy Dose Rate & BED Report",
      toolName: "LDRBrachy",
      parameters: [
        { label: 'Implant Type', value: mode.toUpperCase() },
        { label: 'Prescribed Dose', value: `${dose} Gy` },
        { label: 'Dose Rate', value: `${doseRate} Gy/h` },
        { label: 'α/β Ratio', value: `${alphaBeta} Gy` },
        { label: 'Repair T½', value: `${tHalfRepair} h` },
      ],
      results: [
        { label: 'BED', value: results?.bed.toFixed(2) || '0', unit: 'Gy', highlight: true },
        { label: 'EQD2', value: results?.eqd2.toFixed(2) || '0', unit: 'Gy' },
        { label: 'Lea-Catcheside g(t)', value: results?.gT.toFixed(4) || '0' },
      ],
      interpretation: `LDR/Permanent BED calculated according to Dale (1985) model taking incomplete repair kinetics into account.`
    };
  }, [mode, dose, doseRate, alphaBeta, tHalfRepair, results]);

  const handleReset = () => {
    applyPreset(PRESETS[0]);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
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
            <Activity className="w-5 h-5 text-sky-600" />
            LDR Dose Rate Correction &amp; BED Calculator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Dale (1985) Incomplete Repair Model for temporary and permanent implants
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton report={reportData} />
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-text-primary text-xs font-semibold rounded-lg transition"
            title="Reset to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Mode Selector */}
      <div className="flex p-1 bg-black/5 dark:bg-white/5 rounded-xl w-fit border border-[var(--border-color)]">
        <button 
          onClick={() => setMode('temporary')}
          className={`px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${mode === 'temporary' ? 'bg-bg-secondary text-text-primary shadow-2xs' : 'text-slate-600 hover:text-text-primary'}`}
        >
          Temporary (LDR/MDR)
        </button>
        <button 
          onClick={() => setMode('permanent')}
          className={`px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${mode === 'permanent' ? 'bg-bg-secondary text-text-primary shadow-2xs' : 'text-slate-600 hover:text-text-primary'}`}
        >
          Permanent (Seeds)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Inputs */}
        <div className="lg:col-span-5 space-y-5">
          <section className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">Treatment Parameters</h2>
            <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-5 shadow-2xs space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600">Total Dose (Gy)</label>
                  <NumberInput 
                    inputMode="decimal"
                    value={dose} onChange={(e) => setDose(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600">{mode === 'temporary' ? 'Dose Rate (Gy/h)' : 'Initial Rate (Gy/h)'}</label>
                  <NumberInput 
                    inputMode="decimal" step="0.01"
                    value={doseRate} onChange={(e) => setDoseRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600">α/β Ratio (Gy)</label>
                  <NumberInput 
                    inputMode="decimal" step="0.1"
                    value={alphaBeta} onChange={(e) => setAlphaBeta(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600">Repair T½ (hours)</label>
                  <NumberInput 
                    inputMode="decimal" step="0.1"
                    value={tHalfRepair} onChange={(e) => setTHalfRepair(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              {mode === 'permanent' && (
                <div className="space-y-1 pt-3 border-t border-slate-100">
                  <label className="block text-[11px] font-semibold text-slate-600">Physical T½ (hours)</label>
                  <div className="flex gap-2">
                    <NumberInput 
                      inputMode="decimal"
                      value={tHalfPhysical} onChange={(e) => setTHalfPhysical(e.target.value)}
                      className="flex-grow px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                    />
                    <div className="flex items-center px-3 bg-black/5 dark:bg-white/5 rounded-lg text-xs text-slate-600 font-mono font-bold">
                      {(parseFloat(tHalfPhysical) / 24).toFixed(1)} Days
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Advanced Repair Model Tab */}
            <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] overflow-hidden shadow-2xs">
              <div className="flex border-b border-[var(--border-color)] bg-bg-secondary">
                <button 
                  onClick={() => setRepairModel('standard')}
                  className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${repairModel === 'standard' ? 'bg-bg-primary text-text-primary border-b-2 border-sky-600' : 'text-text-muted hover:text-text-primary'}`}
                >
                  Standard Repair
                </button>
                <button 
                  onClick={() => setRepairModel('advanced')}
                  className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${repairModel === 'advanced' ? 'bg-bg-primary text-text-primary border-b-2 border-sky-600' : 'text-text-muted hover:text-text-primary'}`}
                >
                  Two-Component Repair
                </button>
              </div>
              
              {repairModel === 'advanced' && (
                <div className="p-4 space-y-3 bg-bg-secondary/50">
                  <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 flex gap-2.5">
                    <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-sky-900 leading-relaxed font-medium">
                      Models incomplete repair using both fast and slow repair components.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600">Fast Fraction (A)</label>
                      <NumberInput 
                        inputMode="decimal" step="0.1" min="0" max="1"
                        value={fastFraction} onChange={(e) => setFastFraction(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none bg-bg-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600">Slow T½ (h)</label>
                      <NumberInput 
                        inputMode="decimal" step="0.1"
                        value={tHalfSlow} onChange={(e) => setTHalfSlow(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none bg-bg-primary"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">Clinical Presets</h2>
            <div className="grid grid-cols-1 gap-2">
              {PRESETS.filter(p => p.type === mode).map((p, i) => (
                <button 
                  key={i}
                  onClick={() => applyPreset(p)}
                  className={`p-3.5 text-left rounded-xl border transition-all ${selectedPreset?.name === p.name ? 'bg-sky-50/80 border-sky-300 shadow-2xs' : 'bg-bg-primary border-[var(--border-color)] hover:border-slate-300'}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className={`text-xs font-bold transition-colors ${selectedPreset?.name === p.name ? 'text-sky-900' : 'text-text-primary'}`}>{p.name}</p>
                      <p className="text-[11px] text-text-muted mt-0.5">{p.description}</p>
                    </div>
                    <ChevronRight className={`w-4 h-4 transition-colors ${selectedPreset?.name === p.name ? 'text-sky-600' : 'text-text-secondary'}`} />
                  </div>
                </button>
              ))}
            </div>
            
            {selectedPreset?.clinicalContext && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mt-3"
              >
                <div className="flex items-start gap-3">
                  <Activity className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider mb-1">Clinical Context</h4>
                    <p className="text-xs text-emerald-950 leading-relaxed font-medium">{selectedPreset.clinicalContext}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </section>
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-7 space-y-5">
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">Biological Effect</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-6 flex flex-col items-center text-center shadow-2xs">
                <p className="text-[10px] font-bold text-amber-800 uppercase tracking-wider mb-2">Chronic BED_{alphaBeta}</p>
                <p className="text-5xl font-extrabold font-mono text-amber-950 leading-none tracking-tight">
                  {results.bed.toFixed(1)}
                </p>
                <p className="text-xs text-amber-800 mt-3 font-bold">Gy_{alphaBeta}</p>
              </div>
              <div className="bg-bg-primary border border-[var(--border-color)] rounded-xl p-6 flex flex-col items-center text-center shadow-2xs">
                <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2">{mode === 'permanent' ? 'Acute BED' : 'EQD2'}</p>
                <p className="text-5xl font-extrabold font-mono text-text-primary leading-none tracking-tight">
                  {mode === 'permanent' ? results.bedAcute.toFixed(1) : results.eqd2.toFixed(1)}
                </p>
                <p className="text-xs text-text-muted mt-3 font-semibold">
                  {mode === 'permanent' ? `Gy_${alphaBeta}` : `Gy (α/β=${alphaBeta})`}
                </p>
              </div>
            </div>
          </section>

          {mode === 'temporary' ? (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">Dose Rate Comparison</h2>
              <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] overflow-hidden shadow-2xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-bg-secondary border-b border-[var(--border-color)] text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                      <th className="p-3">Regime</th>
                      <th className="p-3">Rate (Gy/h)</th>
                      <th className="p-3">BED_{alphaBeta}</th>
                      <th className="p-3">Rel. Effect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonData.map((row, i) => (
                      <tr key={i} className="border-b border-slate-100 hover:bg-bg-secondary/60 transition-colors text-xs">
                        <td className="p-3 font-bold text-text-primary">{row.label}</td>
                        <td className="p-3 font-mono text-slate-600">{row.rate.toFixed(1)}</td>
                        <td className="p-3 font-mono font-bold text-amber-800">{row.bed.toFixed(1)}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 bg-black/5 dark:bg-white/5 rounded-full flex-grow overflow-hidden">
                              <div 
                                className="h-full bg-amber-500 rounded-full" 
                                style={{ width: `${(row.bed / comparisonData[2].bed) * 100}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-mono text-text-muted font-bold">
                              {((row.bed / comparisonData[0].bed) * 100).toFixed(0)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="p-3.5 bg-bg-secondary border-t border-[var(--border-color)]">
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    <span className="text-amber-800 font-bold">Interpretation:</span> BED_HDR &gt; BED_LDR because at low dose rates, repair is complete between dose increments → less quadratic (β) cell kill. At very low dose rates, the quadratic term β approaches 0.
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">Decay Parameters</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-bg-primary border border-[var(--border-color)] rounded-xl p-4 shadow-2xs">
                  <p className="text-[10px] text-text-muted uppercase font-bold mb-1">Decay Const (λ)</p>
                  <p className="text-base font-mono font-bold text-text-primary">{results.lambda.toExponential(3)} h⁻¹</p>
                </div>
                <div className="bg-bg-primary border border-[var(--border-color)] rounded-xl p-4 shadow-2xs">
                  <p className="text-[10px] text-text-muted uppercase font-bold mb-1">Repair Const (μ)</p>
                  <p className="text-base font-mono font-bold text-text-primary">{results.mu.toFixed(4)} h⁻¹</p>
                </div>
              </div>
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 flex gap-3">
                <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <p className="text-xs text-sky-900 leading-relaxed font-medium">
                  For permanent implants, the dose rate decays exponentially. The BED calculation accounts for the competition between continuous sublethal damage production and repair over the entire life of the source.
                </p>
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">Physics Reference</h2>
            <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-3">
              <div className="flex items-start gap-3">
                <BookOpen className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-text-primary mb-1.5">Dale (1985) Model</h4>
                  <div className="bg-bg-secondary p-3.5 rounded-xl border border-[var(--border-color)] font-mono text-xs text-text-primary space-y-1.5">
                    <p className="text-amber-800 font-bold">Temporary Implant:</p>
                    <p>BED = D × [1 + (2R / (μ × (α/β))) × g(T)]</p>
                    <p>g(T) = (2/μT) × [1 - (1 - e^-μT)/(μT)]</p>
                    <div className="h-px bg-slate-200 my-2" />
                    <p className="text-amber-800 font-bold">Permanent Implant:</p>
                    <p>BED = D × [1 + (R₀ / ((λ + μ) × (α/β)))]</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Validation Section */}
      <section className="mt-8 pt-6 border-t border-[var(--border-color)]">
        <details className="group">
          <summary className="flex items-center gap-2 mb-4 cursor-pointer list-none">
            <Beaker className="w-4 h-4 text-emerald-700" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800">Validation Benchmarks (Show Working)</h2>
            <ChevronRight className="w-4 h-4 text-emerald-700 group-open:rotate-90 transition-transform" />
          </summary>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              <h4 className="text-xs font-bold text-emerald-900 uppercase mb-2">LDR Cervix Test</h4>
              <ul className="text-[11px] text-emerald-950 space-y-1.5 font-mono">
                <li>Input: 50 Gy @ 0.6 Gy/h, t½=1.5h, α/β=10</li>
                <li>Expected: μ=0.462, g(T)≈0.0236, BED≈50.16</li>
                <li className="text-emerald-800 font-bold">Current: BED={results.bed.toFixed(2)} (Mode: Temporary)</li>
                <li className="pt-2 border-t border-emerald-200 font-sans text-xs">
                  <span className="font-bold text-emerald-900">Working:</span><br/>
                  μ = ln(2) / 1.5 = 0.462 h⁻¹<br/>
                  T = 50 / 0.6 = 83.33 h<br/>
                  μT = 0.462 * 83.33 = 38.5<br/>
                  g(T) = (2/38.5) * [1 - (1 - e^-38.5)/38.5] ≈ 0.0236<br/>
                  BED = 50 * [1 + (2*0.6 / (0.462*10)) * 0.0236] ≈ 50.16
                </li>
              </ul>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              <h4 className="text-xs font-bold text-emerald-900 uppercase mb-2">I-125 Prostate Test</h4>
              <ul className="text-[11px] text-emerald-950 space-y-1.5 font-mono">
                <li>Input: 145 Gy, R₀=0.07 Gy/h, T½_phys=60d, T½_rep=1.5h, α/β=1.5</li>
                <li>Expected: BED₁.₅≈166.6, EQD2₁.₅≈71.4</li>
                <li className="text-emerald-800 font-bold">Current: BED={results.bed.toFixed(1)}, EQD2={results.eqd2.toFixed(1)} (Mode: Permanent)</li>
                <li className="pt-2 border-t border-emerald-200 font-sans text-xs">
                  <span className="font-bold text-emerald-900">Working:</span><br/>
                  λ = ln(2) / (60*24) = 0.000481 h⁻¹<br/>
                  μ = ln(2) / 1.5 = 0.462 h⁻¹<br/>
                  BED = 145 * [1 + 0.07 / ((0.000481 + 0.462) * 1.5)]<br/>
                  BED = 145 * [1 + 0.07 / (0.462481 * 1.5)]<br/>
                  BED = 145 * [1 + 0.07 / 0.6937] ≈ 166.6
                </li>
              </ul>
            </div>
          </div>
        </details>
      </section>
    </div>
  );
};

export default LDRBrachyPage;
