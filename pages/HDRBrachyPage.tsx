/**
 * HDRBrachyPage.tsx — Clean Clinical HDR Brachytherapy Calculator & OAR Portal
 *
 * Provides combined EBRT + HDR brachytherapy radiobiology calculations:
 *   - Combined EQD2 calculation: EQD2_total = EQD2_ebrt + EQD2_brachy
 *   - Preset clinical protocols (Cervix EMBRACE, Prostate Boost, Vaginal Vault, Breast APBI, Skin, Oesophagus)
 *   - Organ-at-risk (OAR) D2cc / Dmax EQD3 tolerance evaluation
 *   - PDF Clinical Report export
 */
import React, { useState, useMemo, useEffect } from 'react';
import { Activity, RotateCcw, BookOpen, CheckCircle2, AlertTriangle } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';
import { NumberInput } from '../src/components/NumberInput';

const STORAGE_KEY = 'radonco_brachy_state_v3';

const QUICK_REF_DATA = [
  {
    category: "HDR α/β Ratios",
    items: [
      { label: "Tumour (General)", value: "10 Gy" },
      { label: "Cervix (HR-CTV)", value: "10 Gy" },
      { label: "Prostate", value: "1.5 - 3 Gy" },
      { label: "Late OARs", value: "3 Gy" },
      { label: "Skin (Acute)", value: "10 Gy" },
    ]
  },
  {
    category: "Cervix Constraints (EMBRACE)",
    items: [
      { label: "HR-CTV D90", value: "≥ 85 Gy EQD2" },
      { label: "Bladder D2cc", value: "< 80-90 Gy EQD2" },
      { label: "Rectum D2cc", value: "< 65-75 Gy EQD2" },
      { label: "Sigmoid D2cc", value: "< 70-75 Gy EQD2" },
    ]
  },
];

interface SitePreset {
  id: string;
  name: string;
  ab: number;
  dpf: number;
  fx: number;
  ebrtTotal: number;
  ebrtDpf: number;
  targetEQD2: number;
  protocol: string;
  oarConstraints: { name: string; metric: string; limit: string; ab: number }[];
  notes: string[];
}

const PRESETS: SitePreset[] = [
  {
    id: 'cervix',
    name: 'Cervix (GEC-ESTRO)',
    ab: 10, dpf: 7.0, fx: 4,
    ebrtTotal: 45.0, ebrtDpf: 1.8,
    targetEQD2: 85,
    protocol: 'GEC-ESTRO EMBRACE I/II · ICRU 89',
    oarConstraints: [
      { name: 'Rectum', metric: 'D2cc', limit: '< 65 Gy', ab: 3 },
      { name: 'Sigmoid', metric: 'D2cc', limit: '< 75 Gy', ab: 3 },
      { name: 'Bladder', metric: 'D2cc', limit: '< 80 Gy', ab: 3 },
    ],
    notes: [
      'HR-CTV D90 ≥ 85 Gy EQD2₁₀ (EMBRACE benchmark goal).',
      'OAR EQD2₃ represents cumulative EBRT + HDR brachy D2cc dose.',
      'MRI-guided contouring recommended for HR-CTV and IR-CTV.',
    ],
  },
  {
    id: 'prostate',
    name: 'Prostate Boost (HDR)',
    ab: 1.5, dpf: 15.0, fx: 1,
    ebrtTotal: 46.0, ebrtDpf: 2.0,
    targetEQD2: 116.7,
    protocol: 'Demanes 2011 · RTOG 0321',
    oarConstraints: [
      { name: 'Urethra', metric: 'D10%', limit: '< 105 Gy', ab: 5 },
      { name: 'Rectum', metric: 'D2cc', limit: '< 65 Gy', ab: 3 },
      { name: 'Bladder', metric: 'D2cc', limit: '< 75 Gy', ab: 5 },
    ],
    notes: [
      'Single 15 Gy HDR boost combined with 46 Gy EBRT achieves high local control.',
      'Maintain strict urethral Dmax limits using catheter placement.',
    ],
  },
  {
    id: 'vault',
    name: 'Vaginal Vault (Post-op)',
    ab: 10, dpf: 7.0, fx: 3,
    ebrtTotal: 0, ebrtDpf: 0,
    targetEQD2: 65,
    protocol: 'PORTEC-2 · NCCN Endometrial',
    oarConstraints: [
      { name: 'Rectum', metric: 'D2cc', limit: '< 70 Gy', ab: 3 },
      { name: 'Bladder', metric: 'D2cc', limit: '< 80 Gy', ab: 3 },
    ],
    notes: [
      'PORTEC-2: Vaginal cuff brachytherapy is non-inferior to EBRT for low-risk endometrial stage I.',
      '7 Gy × 3 prescribed to cylinder surface.',
    ],
  },
];

function calcEQD2(total: number, dpf: number, ab: number): number {
  if (ab === 0 || dpf === 0) return 0;
  const bed = total * (1 + dpf / ab);
  return bed / (1 + 2 / ab);
}

const HDRBrachyPage: React.FC = () => {
  const [presetId, setPresetId] = useState('cervix');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [dpf, setDpf] = useState('7.0');
  const [fx, setFx] = useState('4');
  const [ab, setAb] = useState('10');
  const [ebrtTotal, setEbrtTotal] = useState('45.0');
  const [ebrtDpf, setEbrtDpf] = useState('1.8');
  const [targetEQD2, setTargetEQD2] = useState('85');

  const preset = useMemo(() => PRESETS.find(p => p.id === presetId) ?? PRESETS[0], [presetId]);

  useEffect(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) {
        const p = JSON.parse(s);
        if (p.presetId) setPresetId(p.presetId);
        if (p.dpf) setDpf(String(p.dpf));
        if (p.fx) setFx(String(p.fx));
        if (p.ab) setAb(String(p.ab));
        if (p.ebrtTotal) setEbrtTotal(String(p.ebrtTotal));
        if (p.ebrtDpf) setEbrtDpf(String(p.ebrtDpf));
        if (p.targetEQD2) setTargetEQD2(String(p.targetEQD2));
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ presetId, dpf, fx, ab, ebrtTotal, ebrtDpf, targetEQD2 }));
  }, [presetId, dpf, fx, ab, ebrtTotal, ebrtDpf, targetEQD2]);

  const applyPreset = (p: SitePreset) => {
    setPresetId(p.id);
    setDpf(String(p.dpf));
    setFx(String(p.fx));
    setAb(String(p.ab));
    setEbrtTotal(String(p.ebrtTotal));
    setEbrtDpf(String(p.ebrtDpf));
    setTargetEQD2(String(p.targetEQD2));
  };

  const nDpf = parseFloat(dpf) || 0;
  const nFx = parseFloat(fx) || 0;
  const nAb = parseFloat(ab) || 0;
  const nEbrtTotal = parseFloat(ebrtTotal) || 0;
  const nEbrtDpf = parseFloat(ebrtDpf) || 0;
  const nTarget = parseFloat(targetEQD2) || 0;

  const brachyTotal = nDpf * nFx;
  const brachyBED = nAb > 0 ? brachyTotal * (1 + nDpf / nAb) : 0;
  const brachyEQD2 = nAb > 0 ? brachyBED / (1 + 2 / nAb) : 0;

  const ebrtBED = nAb > 0 && nEbrtDpf > 0 ? nEbrtTotal * (1 + nEbrtDpf / nAb) : 0;
  const ebrtEQD2 = nAb > 0 && nEbrtDpf > 0 ? ebrtBED / (1 + 2 / nAb) : 0;

  const totalEQD2 = brachyEQD2 + ebrtEQD2;
  const targetMet = totalEQD2 >= nTarget;

  const reportData: ClinicalReport = {
    title: "HDR Brachytherapy Combined Report",
    toolName: "HDRBrachy",
    parameters: [
      { label: 'Clinical Site Preset', value: preset.name },
      { label: 'EBRT Dose', value: `${ebrtTotal} Gy in ${nEbrtDpf} Gy/fx` },
      { label: 'HDR Brachy Dose', value: `${nDpf} Gy × ${fx} fx` },
      { label: 'Tumour α/β', value: `${nAb} Gy` },
      { label: 'Target EQD2 Goal', value: `${nTarget} Gy` },
    ],
    results: [
      { label: 'EBRT EQD2', value: ebrtEQD2.toFixed(1), unit: 'Gy' },
      { label: 'HDR Brachy EQD2', value: brachyEQD2.toFixed(1), unit: 'Gy' },
      { label: 'Combined Cumulative EQD2', value: totalEQD2.toFixed(1), unit: 'Gy', highlight: true },
    ],
    interpretation: `Combined EBRT (${ebrtEQD2.toFixed(1)} Gy EQD2) and HDR Brachytherapy (${brachyEQD2.toFixed(1)} Gy EQD2) delivers ${totalEQD2.toFixed(1)} Gy cumulative EQD2. Target goal: ${nTarget} Gy.`
  };

  const SIDEBAR_DATA: KeyFactSection[] = QUICK_REF_DATA.map(sec => ({
    title: sec.category,
    emoji: '📌',
    accent: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.08)',
    border: 'rgba(2, 132, 199, 0.2)',
    rows: sec.items.map(item => ({ k: item.label, v: item.value })),
  }));

  const handleReset = () => {
    applyPreset(PRESETS[0]);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 px-6 sm:px-10 py-8">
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
            HDR Brachytherapy Radiobiology Calculator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Combined EBRT + HDR brachytherapy cumulative EQD₂ dose analysis
          </p>
        </div>

        <div className="flex items-center gap-2">
          {totalEQD2 > 0 && <ExportButton report={reportData} />}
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

      {/* Preset selection tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-2">
        {PRESETS.map(p => (
          <button
            key={p.id}
            onClick={() => applyPreset(p)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
              presetId === p.id
                ? 'bg-bg-secondary text-text-primary shadow-2xs'
                : 'bg-bg-primary border border-[var(--border-color)] text-slate-600 hover:bg-bg-secondary'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Inputs Column (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* EBRT Component */}
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              EBRT Component
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Total Dose (Gy)</label>
                <NumberInput
                  step="0.5"
                  value={ebrtTotal}
                  onChange={e => setEbrtTotal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Dose/Fx (Gy)</label>
                <NumberInput
                  step="0.1"
                  value={ebrtDpf}
                  onChange={e => setEbrtDpf(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="p-2.5 bg-bg-secondary rounded-lg border border-slate-100 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-600 font-sans">EBRT EQD2:</span>
              <span className="font-bold text-text-primary">{ebrtEQD2.toFixed(1)} Gy</span>
            </div>
          </div>

          {/* HDR Component */}
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              HDR Brachytherapy Component
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Dose/Fx (Gy)</label>
                <NumberInput
                  step="0.5"
                  value={dpf}
                  onChange={e => setDpf(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fractions (#)</label>
                <NumberInput
                  step="1"
                  value={fx}
                  onChange={e => setFx(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tumour α/β Ratio (Gy)</label>
              <NumberInput
                step="0.5"
                value={ab}
                onChange={e => setAb(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="p-2.5 bg-bg-secondary rounded-lg border border-slate-100 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-600 font-sans">Brachy EQD2:</span>
              <span className="font-bold text-sky-700">{brachyEQD2.toFixed(1)} Gy</span>
            </div>
          </div>
        </div>

        {/* Right Output Column (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Main Results Card */}
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-5 shadow-2xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
              Cumulative Radiobiological EQD₂
            </h2>

            <div className="p-4 bg-sky-50/60 border border-sky-100 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800">Total Combined EQD₂</span>
                <p className="text-3xl font-extrabold font-mono text-sky-950 mt-1">{totalEQD2.toFixed(1)} <span className="text-xs font-sans text-sky-700">Gy</span></p>
                <p className="text-[10px] text-sky-700 mt-0.5">Target Prescription Goal: {nTarget} Gy</p>
              </div>

              <div>
                {targetMet ? (
                  <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Goal Met
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-full">
                    <AlertTriangle className="w-3.5 h-3.5" /> Below Goal
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 bg-bg-secondary rounded-lg border border-slate-100">
                <span className="text-text-muted font-sans text-[11px]">EBRT Share:</span>
                <div className="font-bold text-text-primary text-sm mt-0.5">{ebrtEQD2.toFixed(1)} Gy</div>
              </div>
              <div className="p-3 bg-bg-secondary rounded-lg border border-slate-100">
                <span className="text-text-muted font-sans text-[11px]">Brachy Share:</span>
                <div className="font-bold text-sky-700 text-sm mt-0.5">{brachyEQD2.toFixed(1)} Gy</div>
              </div>
            </div>
          </div>

          {/* OAR Constraints Table */}
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] overflow-hidden shadow-2xs">
            <div className="px-4 py-2.5 bg-bg-secondary border-b border-[var(--border-color)]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Key Organ-at-Risk (OAR) D2cc Benchmark Limits ({preset.name})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-bg-secondary/60 text-text-muted font-semibold border-b border-[var(--border-color)]">
                    <th className="px-3.5 py-2">Organ at Risk</th>
                    <th className="px-3.5 py-2">Metric</th>
                    <th className="px-3.5 py-2 text-right">Guideline Limit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {preset.oarConstraints.map((c, i) => (
                    <tr key={i} className="hover:bg-bg-secondary/50">
                      <td className="px-3.5 py-2 font-sans font-semibold text-text-primary">{c.name}</td>
                      <td className="px-3.5 py-2 font-sans text-slate-600 text-[11px]">{c.metric} (α/β={c.ab} Gy)</td>
                      <td className="px-3.5 py-2 text-right text-text-primary font-bold">{c.limit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Protocol Notes */}
          <div className="bg-bg-secondary border border-[var(--border-color)] rounded-xl p-4 space-y-2 text-xs">
            <h3 className="font-bold text-text-primary flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-sky-600" />
              Clinical Protocol Guidelines ({preset.protocol})
            </h3>
            <ul className="space-y-1 text-slate-600 list-disc list-inside">
              {preset.notes.map((note, i) => (
                <li key={i}>{note}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HDRBrachyPage;
