import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Radio, Sliders, Shield, RotateCcw, Activity, Layers, Target, CheckCircle2, BookOpen, FileText } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "GEC-ESTRO Gyn Recommendations",
    emoji: "🌸",
    accent: "#f43f5e",
    bg: "rgba(244, 63, 94, 0.1)",
    border: "rgba(244, 63, 94, 0.2)",
    rows: [
      { k: "HR-CTV D90 Goal", v: "≥ 85 Gy EQD2 (Total EBRT + Brachy)", mono: true },
      { k: "Bladder D2cc Limit", v: "< 80 Gy EQD2", mono: true },
      { k: "Rectum D2cc Limit", v: "< 65 Gy EQD2", mono: true },
      { k: "Sigmoid / Bowel D2cc", v: "< 75 Gy EQD2", mono: true }
    ]
  },
  {
    title: "Applicator & Imaging",
    emoji: "🩻",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "Imaging Modality", v: "MRI preferred for HR-CTV delineation (T2W axial/sagittal)", mono: false },
      { k: "Applicator Types", v: "Tandem & Ring / Ovoids + Interstitial Needles for parametrial extension", mono: false }
    ]
  }
];

export default function GynBrachyPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculator' | 'targets' | 'fractionation' | 'qa'>('calculator');

  // EBRT Inputs
  const [ebrtDose, setEbrtDose] = useState<number>(45.0); // Gy
  const [ebrtFracs, setEbrtFracs] = useState<number>(25);

  // Brachytherapy Inputs
  const [brachyDosePerFx, setBrachyDosePerFx] = useState<number>(7.0); // Gy
  const [brachyFracs, setBrachyFracs] = useState<number>(4);

  // OAR D2cc % relative to prescribed brachy dose or direct D2cc values per fraction
  const [bladderD2ccFx, setBladderD2ccFx] = useState<number>(4.5); // Gy per fx
  const [rectumD2ccFx, setRectumD2ccFx] = useState<number>(3.5); // Gy per fx
  const [sigmoidD2ccFx, setSigmoidD2ccFx] = useState<number>(3.8); // Gy per fx
  const [hrCtvD90Fx, setHrCtvD90Fx] = useState<number>(7.5); // Gy per fx

  // Alpha/Beta
  const abTumor = 10.0; // Gy
  const abOar = 3.0; // Gy

  // EQD2 Calculation function: EQD2 = D_ebrt * (d_ebrt + ab) / (2 + ab) + N * d_brachy * (d_brachy + ab) / (2 + ab)
  const calculateEQD2 = (dosePerFx: number, nFracs: number, ab: number) => {
    const ebrtDosePerFx = ebrtDose / ebrtFracs;
    const ebrtEqd2 = ebrtDose * ((ebrtDosePerFx + ab) / (2.0 + ab));
    const brachyEqd2 = nFracs * dosePerFx * ((dosePerFx + ab) / (2.0 + ab));
    return Number((ebrtEqd2 + brachyEqd2).toFixed(1));
  };

  const hrCtvEqd2 = calculateEQD2(hrCtvD90Fx, brachyFracs, abTumor);
  const bladderEqd2 = calculateEQD2(bladderD2ccFx, brachyFracs, abOar);
  const rectumEqd2 = calculateEQD2(rectumD2ccFx, brachyFracs, abOar);
  const sigmoidEqd2 = calculateEQD2(sigmoidD2ccFx, brachyFracs, abOar);

  const isHrCtvPass = hrCtvEqd2 >= 85.0;
  const isBladderPass = bladderEqd2 <= 80.0;
  const isRectumPass = rectumEqd2 <= 65.0;
  const isSigmoidPass = sigmoidEqd2 <= 75.0;

  const chartData = useMemo(() => {
    return [
      { organ: 'HR-CTV D90', planned: hrCtvEqd2, limit: 85.0, type: 'Target (Goal ≥ 85)' },
      { organ: 'Bladder D2cc', planned: bladderEqd2, limit: 80.0, type: 'OAR (Limit ≤ 80)' },
      { organ: 'Sigmoid D2cc', planned: sigmoidEqd2, limit: 75.0, type: 'OAR (Limit ≤ 75)' },
      { organ: 'Rectum D2cc', planned: rectumEqd2, limit: 65.0, type: 'OAR (Limit ≤ 65)' },
    ];
  }, [hrCtvEqd2, bladderEqd2, sigmoidEqd2, rectumEqd2]);

  const report: ClinicalReport = {
    title: "Gyn Brachytherapy GEC-ESTRO EQD2 & D2cc Dosimetric Report",
    toolName: "GynBrachyGECESTROEngine",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "EBRT Dose / Fx", value: `${ebrtDose} Gy in ${ebrtFracs} Fx` },
      { label: "Brachytherapy Dose / Fx", value: `${brachyDosePerFx} Gy in ${brachyFracs} Fx` },
      { label: "HR-CTV D90 per Fx", value: `${hrCtvD90Fx} Gy` },
      { label: "Bladder D2cc per Fx", value: `${bladderD2ccFx} Gy` },
      { label: "Rectum D2cc per Fx", value: `${rectumD2ccFx} Gy` }
    ],
    results: [
      { label: "HR-CTV D90 EQD2", value: `${hrCtvEqd2} Gy (${isHrCtvPass ? 'PASS' : 'SUBOPTIMAL'})` },
      { label: "Bladder D2cc EQD2", value: `${bladderEqd2} Gy (${isBladderPass ? 'PASS' : 'EXCEEDS LIMIT'})` },
      { label: "Rectum D2cc EQD2", value: `${rectumEqd2} Gy (${isRectumPass ? 'PASS' : 'EXCEEDS LIMIT'})` },
      { label: "Sigmoid D2cc EQD2", value: `${sigmoidEqd2} Gy (${isSigmoidPass ? 'PASS' : 'EXCEEDS LIMIT'})` }
    ],
    interpretation: `GEC-ESTRO cumulative EQD2 evaluation: HR-CTV D90 is ${hrCtvEqd2} Gy (Alpha/Beta=10), Bladder D2cc is ${bladderEqd2} Gy, Rectum D2cc is ${rectumEqd2} Gy (Alpha/Beta=3).`
  };

  const handleReset = () => {
    setEbrtDose(45.0);
    setEbrtFracs(25);
    setBrachyDosePerFx(7.0);
    setBrachyFracs(4);
    setBladderD2ccFx(4.5);
    setRectumD2ccFx(3.5);
    setSigmoidD2ccFx(3.8);
    setHrCtvD90Fx(7.5);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-semibold text-xs mb-2">
            <Radio className="w-3.5 h-3.5" /> Gyn Brachytherapy Suite
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Gynecological Brachytherapy GEC-ESTRO EQD2 &amp; D<sub>2cc</sub> Engine
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Combined EBRT + HDR/PDR brachytherapy EQD2 calculation, HR-CTV target coverage, and OAR D2cc constraint evaluation per GEC-ESTRO recommendations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={handleReset} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] overflow-x-auto">
        {[
          { id: 'calculator', label: 'EQD2 & D2cc Calculator', icon: <Sliders className="w-4 h-4" /> },
          { id: 'targets', label: 'GEC-ESTRO Target Definitions', icon: <Target className="w-4 h-4" /> },
          { id: 'fractionation', label: 'Fractionation Regimens', icon: <Activity className="w-4 h-4" /> },
          { id: 'qa', label: 'Clinical QA & Workflow', icon: <CheckCircle2 className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-rose-600" /> Treatment Parameters
            </h2>

            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)] space-y-3">
                <span className="font-bold text-text-primary block">External Beam RT (EBRT)</span>
                <div>
                  <div className="flex justify-between font-medium text-text-secondary mb-1">
                    <span>Total Dose:</span>
                    <span className="font-mono text-rose-600 font-bold">{ebrtDose} Gy</span>
                  </div>
                  <input type="range" min="30" max="50" step="1.8" value={ebrtDose} onChange={(e) => setEbrtDose(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
                </div>
                <div>
                  <div className="flex justify-between font-medium text-text-secondary mb-1">
                    <span>Fractions:</span>
                    <span className="font-mono text-rose-600 font-bold">{ebrtFracs} Fx</span>
                  </div>
                  <input type="range" min="15" max="28" step="1" value={ebrtFracs} onChange={(e) => setEbrtFracs(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)] space-y-3">
                <span className="font-bold text-text-primary block">Brachytherapy HDR</span>
                <div>
                  <div className="flex justify-between font-medium text-text-secondary mb-1">
                    <span>Fractions:</span>
                    <span className="font-mono text-rose-600 font-bold">{brachyFracs} Fx</span>
                  </div>
                  <input type="range" min="2" max="6" step="1" value={brachyFracs} onChange={(e) => setBrachyFracs(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
                </div>
                <div>
                  <div className="flex justify-between font-medium text-text-secondary mb-1">
                    <span>HR-CTV D90 per Fx:</span>
                    <span className="font-mono text-rose-600 font-bold">{hrCtvD90Fx} Gy</span>
                  </div>
                  <input type="range" min="5.0" max="10.0" step="0.5" value={hrCtvD90Fx} onChange={(e) => setHrCtvD90Fx(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)] space-y-3">
                <span className="font-bold text-text-primary block">OAR D2cc Dose per Fraction</span>
                <div>
                  <div className="flex justify-between font-medium text-text-secondary mb-1">
                    <span>Bladder D2cc / Fx:</span>
                    <span className="font-mono text-rose-600 font-bold">{bladderD2ccFx} Gy</span>
                  </div>
                  <input type="range" min="2.0" max="7.0" step="0.2" value={bladderD2ccFx} onChange={(e) => setBladderD2ccFx(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
                </div>
                <div>
                  <div className="flex justify-between font-medium text-text-secondary mb-1">
                    <span>Rectum D2cc / Fx:</span>
                    <span className="font-mono text-rose-600 font-bold">{rectumD2ccFx} Gy</span>
                  </div>
                  <input type="range" min="2.0" max="6.0" step="0.2" value={rectumD2ccFx} onChange={(e) => setRectumD2ccFx(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
                </div>
                <div>
                  <div className="flex justify-between font-medium text-text-secondary mb-1">
                    <span>Sigmoid D2cc / Fx:</span>
                    <span className="font-mono text-rose-600 font-bold">{sigmoidD2ccFx} Gy</span>
                  </div>
                  <input type="range" min="2.0" max="6.5" step="0.2" value={sigmoidD2ccFx} onChange={(e) => setSigmoidD2ccFx(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
                </div>
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${isHrCtvPass && isBladderPass && isRectumPass && isSigmoidPass ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-200' : 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-200'}`}>
              <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-rose-600" /> GEC-ESTRO Compliance Summary</div>
              <div className="text-sm font-black font-mono">
                {isHrCtvPass && isBladderPass && isRectumPass && isSigmoidPass ? 'PASS (All Constraints Met)' : 'REVIEW (Constraint Exceeded)'}
              </div>
              <p className="text-[11px] leading-relaxed">HR-CTV D90 ≥ 85 Gy | Bladder ≤ 80 Gy | Rectum ≤ 65 Gy | Sigmoid ≤ 75 Gy.</p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className={`p-4 rounded-2xl border bg-bg-primary shadow-xs space-y-1 ${isHrCtvPass ? 'border-emerald-200 dark:border-emerald-900/50' : 'border-rose-200 dark:border-rose-900/50'}`}>
                <span className="text-[10px] font-bold text-text-muted uppercase">HR-CTV D90 EQD2</span>
                <div className="text-xl font-black font-mono text-rose-600">{hrCtvEqd2} Gy</div>
                <div className="text-[10px] font-bold text-text-secondary">Goal: ≥ 85.0 Gy</div>
              </div>

              <div className={`p-4 rounded-2xl border bg-bg-primary shadow-xs space-y-1 ${isBladderPass ? 'border-emerald-200 dark:border-emerald-900/50' : 'border-rose-200 dark:border-rose-900/50'}`}>
                <span className="text-[10px] font-bold text-text-muted uppercase">Bladder D2cc EQD2</span>
                <div className="text-xl font-black font-mono text-rose-600">{bladderEqd2} Gy</div>
                <div className="text-[10px] font-bold text-text-secondary">Limit: ≤ 80.0 Gy</div>
              </div>

              <div className={`p-4 rounded-2xl border bg-bg-primary shadow-xs space-y-1 ${isRectumPass ? 'border-emerald-200 dark:border-emerald-900/50' : 'border-rose-200 dark:border-rose-900/50'}`}>
                <span className="text-[10px] font-bold text-text-muted uppercase">Rectum D2cc EQD2</span>
                <div className="text-xl font-black font-mono text-rose-600">{rectumEqd2} Gy</div>
                <div className="text-[10px] font-bold text-text-secondary">Limit: ≤ 65.0 Gy</div>
              </div>

              <div className={`p-4 rounded-2xl border bg-bg-primary shadow-xs space-y-1 ${isSigmoidPass ? 'border-emerald-200 dark:border-emerald-900/50' : 'border-rose-200 dark:border-rose-900/50'}`}>
                <span className="text-[10px] font-bold text-text-muted uppercase">Sigmoid D2cc EQD2</span>
                <div className="text-xl font-black font-mono text-rose-600">{sigmoidEqd2} Gy</div>
                <div className="text-[10px] font-bold text-text-secondary">Limit: ≤ 75.0 Gy</div>
              </div>
            </div>

            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-rose-600" /> Cumulative EQD2 Dose vs. GEC-ESTRO Tolerance Thresholds
              </h3>

              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="organ" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[30, 110]} tickFormatter={(v) => `${v} Gy`} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                    <Legend />
                    <Area type="monotone" dataKey="limit" name="GEC-ESTRO Limit / Goal" stroke="#f43f5e" strokeWidth={2} fill="#f43f5e" fillOpacity={0.15} />
                    <Area type="monotone" dataKey="planned" name="Planned Cumulative EQD2" stroke="#e11d48" strokeWidth={3} fill="#e11d48" fillOpacity={0.35} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TARGETS */}
      {activeTab === 'targets' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">GEC-ESTRO Recommendations for Target Volume Delineation</h3>
            <p className="text-xs text-text-muted mt-0.5">International consensus definitions for GTVp, HR-CTV, and IR-CTV in cervical cancer brachytherapy.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">GTVp (Gross Tumor Volume)</div>
              <p className="text-text-secondary leading-relaxed">
                Demonstrated gross tumor visible on clinical examination (speculum / palpation) and MRI (T2W high signal intensity).
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">HR-CTV (High-Risk CTV)</div>
              <p className="text-text-secondary leading-relaxed">
                Includes GTVp plus the entire cervix, plus whole presumed macroscopic tumor extension at time of brachytherapy. Goal: D90 ≥ 85 Gy EQD2.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">IR-CTV (Intermediate-Risk CTV)</div>
              <p className="text-text-secondary leading-relaxed">
                HR-CTV plus a 5–15 mm safety margin accounting for microscopic spread and tumor regression patterns. Goal: D90 ≥ 60 Gy EQD2.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FRACTIONATION */}
      {activeTab === 'fractionation' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Standard Clinical Brachytherapy Fractionation Schedules</h3>
            <p className="text-xs text-text-muted mt-0.5">Commonly accepted HDR and PDR fractionation regimens combined with 45-50 Gy EBRT.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Regimen Name</th>
                  <th className="pb-3">EBRT Dose</th>
                  <th className="pb-3">Brachytherapy Dose</th>
                  <th className="pb-3">Clinical Indication</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {[
                  { regimen: '4 Fractions of 7.0 Gy', ebrt: '45 Gy / 25 Fx', brachy: '4 × 7.0 Gy (HDR)', note: 'Most common international standard for locally advanced cervical cancer.' },
                  { regimen: '5 Fractions of 5.5 - 6.0 Gy', ebrt: '45 - 50 Gy / 25 Fx', brachy: '5 × 5.5 Gy (HDR)', note: 'Reduced fractional dose to lower rectal/bladder D2cc toxicity.' },
                  { regimen: '2 Insertions of 7.0 Gy x 2', ebrt: '50 Gy / 25 Fx', brachy: '2 insertions, 2 fractions per insertion (Total 4 Fx)', note: 'Useful in departments with limited operating theatre scheduling.' },
                  { regimen: 'Pulsed Dose Rate (PDR)', ebrt: '45 Gy / 25 Fx', brachy: '0.6 - 0.8 Gy/hr continuous pulsing to 50 - 60 Gy', note: 'Biologically equivalent to LDR with inverse dose rate optimization.' }
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.regimen}</td>
                    <td className="py-3 font-mono text-rose-600 font-bold">{row.ebrt}</td>
                    <td className="py-3 font-mono text-rose-600 font-bold">{row.brachy}</td>
                    <td className="py-3 text-text-secondary">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: QA */}
      {activeTab === 'qa' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Gyn Brachytherapy Quality Assurance &amp; Safety Checklist</h3>
            <p className="text-xs text-text-muted mt-0.5">Essential steps for safe applicator insertion, imaging, reconstruction, and dose delivery.</p>
          </div>

          <div className="space-y-3 text-xs">
            {[
              "Confirm applicator stability and secure fixation (uterine tandem and ring/ovoids) with packing.",
              "Obtain high-resolution T2-weighted MRI or CT scan with applicator in place for target delineation.",
              "Verify catheter reconstruction coordinates and dwell time distribution against source calibration.",
              "Check bladder and rectal balloon volume / Foley catheter position to minimize OAR doses.",
              "Perform independent physics check of cumulative EQD2 for HR-CTV D90 and OAR D2cc values prior to treatment."
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3.5 bg-bg-secondary border border-[var(--border-color)] rounded-xl">
                <input type="checkbox" className="w-4 h-4 accent-rose-600 rounded cursor-pointer" />
                <span className="font-medium text-text-primary">{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
