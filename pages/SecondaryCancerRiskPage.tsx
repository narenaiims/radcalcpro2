import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Sliders, Shield, RotateCcw, Activity, Layers, Target, CheckCircle2, BookOpen, FileText } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "BEIR VII & Mechanistic Risk Physics",
    emoji: "⚠️",
    accent: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.1)",
    border: "rgba(245, 158, 11, 0.2)",
    rows: [
      { k: "Linear-Exponential Model", v: "Risk = D × exp(-β × D) for cell sterilization", mono: true },
      { k: "EAR (Excess Absolute Risk)", v: "Cases per 10,000 Person-Years (PY)", mono: true },
      { k: "ERR (Excess Relative Risk)", v: "Relative increase over baseline incidence", mono: true },
      { k: "Latency Period", v: "Minimum 2-5 years (leukemia), 10+ years (solid tumors)", mono: false }
    ]
  },
  {
    title: "Modality Comparison",
    emoji: "⚡",
    accent: "#d97706",
    bg: "rgba(217, 119, 6, 0.1)",
    border: "rgba(217, 119, 6, 0.2)",
    rows: [
      { k: "IMRT vs 3D-CRT", v: "Higher total monitor units leading to increased integral body dose", mono: false },
      { k: "Proton Therapy", v: "Bragg peak advantage significantly reduces out-of-field integral dose", mono: false },
      { k: "Flattening Filter Free (FFF)", v: "Reduced head scatter and lower leakage radiation", mono: false }
    ]
  }
];

export default function SecondaryCancerRiskPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculator' | 'organs' | 'mechanisms' | 'mitigation'>('calculator');

  // Interactive Parameters
  const [organ, setOrgan] = useState<'breast' | 'lung' | 'thyroid' | 'stomach' | 'colon'>('lung');
  const [doseGy, setDoseGy] = useState<number>(10.0); // Gy (scatter or organ dose)
  const [ageAtExposure, setAgeAtExposure] = useState<number>(40); // years
  const [attainedAge, setAttainedAge] = useState<number>(60); // years
  const [modality, setModality] = useState<'imrt' | 'vmat' | 'protons' | 'fff'>('imrt');

  // Organ specific risk coefficients (beta / sensitivity weight)
  const organCoeffs = {
    breast: { baseRate: 120, alpha: 0.14, name: 'Breast' },
    lung: { baseRate: 60, alpha: 0.18, name: 'Lung' },
    thyroid: { baseRate: 15, alpha: 0.35, name: 'Thyroid' },
    stomach: { baseRate: 40, alpha: 0.10, name: 'Stomach' },
    colon: { baseRate: 50, alpha: 0.08, name: 'Colon' },
  };

  const currentOrgan = organCoeffs[organ];

  // Modality multiplier for integral dose & leakage
  const modalityMultiplier = {
    imrt: 1.35,
    vmat: 1.20,
    protons: 0.65,
    fff: 0.90,
  }[modality];

  const excessRelativeRisk = useMemo(() => {
    // Linear-exponential risk model: ERR = D * alpha * exp(-beta * D) * modifier
    const beta = 0.04;
    const err = doseGy * currentOrgan.alpha * Math.exp(-beta * doseGy) * modalityMultiplier;
    // Age modification: risk decreases with age at exposure
    const ageModifier = Math.exp(-0.03 * Math.max(0, ageAtExposure - 30));
    return Number((err * ageModifier).toFixed(2));
  }, [doseGy, currentOrgan, ageAtExposure, modalityMultiplier]);

  const excessAbsoluteRisk = useMemo(() => {
    // EAR = ERR * Background Rate * attained age factor
    const timeSinceExposure = Math.max(1, attainedAge - ageAtExposure);
    const timeFactor = Math.pow(timeSinceExposure / 20, 1.5);
    const ear = excessRelativeRisk * currentOrgan.baseRate * Math.max(0.2, timeFactor);
    return Number(ear.toFixed(1));
  }, [excessRelativeRisk, currentOrgan, attainedAge, ageAtExposure]);

  // Risk curve data over dose range 0 to 60 Gy
  const riskData = useMemo(() => {
    const data = [];
    const beta = 0.04;
    for (let d = 0; d <= 60; d += 2) {
      const err = d * currentOrgan.alpha * Math.exp(-beta * d) * modalityMultiplier;
      const ear = err * currentOrgan.baseRate;
      data.push({
        dose: d,
        err: parseFloat(err.toFixed(2)),
        ear: parseFloat(ear.toFixed(1)),
      });
    }
    return data;
  }, [currentOrgan, modalityMultiplier]);

  const report: ClinicalReport = {
    title: "Second Primary Cancer Risk Estimation Report (BEIR VII Model)",
    toolName: "SecondaryCancerRiskEngine",
    parameters: [
      { label: "Organ Site", value: currentOrgan.name },
      { label: "Radiation Modality", value: modality.toUpperCase() },
      { label: "Organ / Scatter Dose", value: `${doseGy} Gy` },
      { label: "Age at Exposure", value: `${ageAtExposure} years` },
      { label: "Attained Age", value: `${attainedAge} years` }
    ],
    results: [
      { label: "Excess Relative Risk (ERR)", value: `${excessRelativeRisk}` },
      { label: "Excess Absolute Risk (EAR)", value: `${excessAbsoluteRisk} cases / 10,000 PY` }
    ],
    interpretation: `Mechanistic BEIR VII risk modeling for ${currentOrgan.name} at ${doseGy} Gy (${modality.toUpperCase()}): Excess Relative Risk is ${excessRelativeRisk} and Excess Absolute Risk is ${excessAbsoluteRisk} per 10,000 person-years.`
  };

  const handleReset = () => {
    setOrgan('lung');
    setDoseGy(10.0);
    setAgeAtExposure(40);
    setAttainedAge(60);
    setModality('imrt');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-700 font-semibold text-xs mb-2">
            <AlertTriangle className="w-3.5 h-3.5" /> Radiobiology &amp; Radiation Protection
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Second Primary Cancer Risk Estimator (BEIR VII Model)
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Mechanistic linear-exponential modeling of Excess Absolute Risk (EAR) and Excess Relative Risk (ERR) for out-of-field scatter and integral doses.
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
          { id: 'calculator', label: 'Risk Calculator', icon: <Sliders className="w-4 h-4" /> },
          { id: 'organs', label: 'Organ Sensitivity Matrix', icon: <Target className="w-4 h-4" /> },
          { id: 'mechanisms', label: 'Mechanistic Cell Kill', icon: <Activity className="w-4 h-4" /> },
          { id: 'mitigation', label: 'Risk Mitigation Strategies', icon: <CheckCircle2 className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm border border-[var(--border-color)]' 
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
              <Sliders className="w-4 h-4 text-amber-600" /> Patient &amp; Dosimetric Parameters
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1">Target / At-Risk Organ</label>
                <select
                  value={organ}
                  onChange={(e) => setOrgan(e.target.value as any)}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold outline-none cursor-pointer"
                >
                  <option value="lung">Lung (Baseline Risk: Moderate)</option>
                  <option value="breast">Breast (High Sensitivity)</option>
                  <option value="thyroid">Thyroid (Pediatric High Risk)</option>
                  <option value="stomach">Stomach (Abdominal Field)</option>
                  <option value="colon">Colon (Pelvic / Abdominal Scatter)</option>
                </select>
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1">Treatment Modality / Technique</label>
                <select
                  value={modality}
                  onChange={(e) => setModality(e.target.value as any)}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold outline-none cursor-pointer"
                >
                  <option value="imrt">Standard IMRT (Higher Monitor Units)</option>
                  <option value="vmat">VMAT / RapidArc (Moderate Integral Dose)</option>
                  <option value="protons">Proton Beam Therapy (Lowest Integral Dose)</option>
                  <option value="fff">Flattening Filter Free (Reduced Leakage)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Organ / Scatter Dose:</span>
                  <span className="font-mono text-amber-600 font-bold">{doseGy} Gy</span>
                </div>
                <input type="range" min="1.0" max="60.0" step="1.0" value={doseGy} onChange={(e) => setDoseGy(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Age at Exposure:</span>
                  <span className="font-mono text-amber-600 font-bold">{ageAtExposure} yrs</span>
                </div>
                <input type="range" min="1" max="80" step="1" value={ageAtExposure} onChange={(e) => setAgeAtExposure(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Attained Age:</span>
                  <span className="font-mono text-amber-600 font-bold">{attainedAge} yrs</span>
                </div>
                <input type="range" min={Math.max(5, ageAtExposure + 1)} max="95" step="1" value={attainedAge} onChange={(e) => setAttainedAge(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-200 text-xs space-y-1.5">
              <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-amber-600" /> Mechanistic Risk Summary</div>
              <div className="text-sm font-black font-mono">
                {excessAbsoluteRisk} cases / 10,000 PY
              </div>
              <p className="text-[11px] leading-relaxed">Calculated via BEIR VII linear-exponential model with competing cell sterilization.</p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">Excess Relative Risk (ERR)</span>
                <div className="text-2xl font-black font-mono text-amber-600">{excessRelativeRisk}</div>
                <span className="text-[10px] text-text-secondary">Multiplier over normal baseline incidence</span>
              </div>

              <div className="p-5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">Excess Absolute Risk (EAR)</span>
                <div className="text-2xl font-black font-mono text-amber-600">{excessAbsoluteRisk}</div>
                <span className="text-[10px] text-text-secondary">Cases per 10,000 Person-Years</span>
              </div>
            </div>

            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-600" /> Bell-Shaped Risk Curve (Competing Mutation vs. Cell Sterilization)
              </h3>

              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={riskData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <defs>
                      <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="dose" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} Gy`} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 'auto']} tickFormatter={(v) => `${v}`} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                    <Legend />
                    <Area type="monotone" dataKey="err" name="Excess Relative Risk (ERR)" stroke="#d97706" strokeWidth={3} fill="url(#riskGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ORGANS */}
      {activeTab === 'organs' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Organ-Specific Radiation Sensitivity Matrix (BEIR VII)</h3>
            <p className="text-xs text-text-muted mt-0.5">Baseline cancer incidence and radio-sensitivity parameters across vulnerable anatomical sites.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Organ / Tissue</th>
                  <th className="pb-3">Baseline Rate (per 10k PY)</th>
                  <th className="pb-3">Alpha Sensitivity</th>
                  <th className="pb-3">Relative Radiosensitivity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {[
                  { organ: 'Thyroid', base: '15', alpha: '0.35', sens: 'Very High (Especially pediatric patients)' },
                  { organ: 'Breast', base: '120', alpha: '0.14', sens: 'High (Significant lifetime risk)' },
                  { organ: 'Lung', base: '60', alpha: '0.18', sens: 'Moderate-High (Dependent on smoking & scatter)' },
                  { organ: 'Stomach', base: '40', alpha: '0.10', sens: 'Moderate (Abdominal irradiation)' },
                  { organ: 'Colon', base: '50', alpha: '0.08', sens: 'Moderate (Pelvic / lower abdomen)' }
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.organ}</td>
                    <td className="py-3 font-mono text-amber-600 font-bold">{row.base}</td>
                    <td className="py-3 font-mono text-amber-600 font-bold">{row.alpha}</td>
                    <td className="py-3 text-text-secondary">{row.sens}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MECHANISMS */}
      {activeTab === 'mechanisms' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Mechanistic Cell Kill and Mutation Competition Model</h3>
            <p className="text-xs text-text-muted mt-0.5">Why secondary cancer risk curves decrease at high therapeutic doses.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Low-to-Intermediate Dose Region (0 – 10 Gy)</div>
              <p className="text-text-secondary leading-relaxed">
                In out-of-field scatter regions and low-dose bath zones, DNA mutations occur without lethal cellular damage. The risk increases linearly or near-linearly with dose per the Linear-No-Threshold (LNT) hypothesis.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">High-Dose Region (30 – 60+ Gy)</div>
              <p className="text-text-secondary leading-relaxed">
                Within and immediately adjacent to the high-dose PTV, cell sterilization (reproductive cell death) dominates. Damaged cells are killed outright rather than mutating into viable clonogenic malignant cells, leading to a bell-shaped risk decline.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MITIGATION */}
      {activeTab === 'mitigation' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Clinical Strategies to Minimize Secondary Cancer Risk</h3>
            <p className="text-xs text-text-muted mt-0.5">Physics and planning techniques to reduce integral dose and scatter radiation.</p>
          </div>

          <div className="space-y-3 text-xs">
            {[
              "Utilize Proton Beam Therapy (PBT) where clinically indicated to eliminate exit dose and drastically reduce integral body dose.",
              "Optimize beam angles and avoid beam entry paths through critical parallel organs in young patients.",
              "Consider Flattening Filter Free (FFF) photon beams to reduce head scatter, leakage radiation, and treatment delivery time.",
              "Minimize MU (Monitor Units) complexity during inverse planning to avoid excessive low-dose bath dispersion.",
              "Perform rigorous out-of-field dosimetry audits for pediatric and young adult radiation therapy courses."
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3.5 bg-bg-secondary border border-[var(--border-color)] rounded-xl">
                <input type="checkbox" className="w-4 h-4 accent-amber-600 rounded cursor-pointer" />
                <span className="font-medium text-text-primary">{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
