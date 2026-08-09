import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Sliders, Shield, RotateCcw, Brain, AlertTriangle, CheckCircle2, Pill, Stethoscope, Compass, Zap, FileText } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Brain SRS Radionecrosis Guidelines",
    emoji: "🧠",
    accent: "#0284c7",
    bg: "rgba(2, 132, 199, 0.1)",
    border: "rgba(2, 132, 199, 0.2)",
    rows: [
      { k: "V12Gy Constraint (1 Fx)", v: "< 5.0 cc (Low Risk), < 10.0 cc (Acceptable limit)", mono: true },
      { k: "V10Gy Constraint", v: "< 10.0 - 15.0 cc threshold", mono: true },
      { k: "Immunotherapy Factor", v: "Concurrent ICIs (anti-PD1/CTLA4) increase necrosis risk ~2x", mono: false },
      { k: "Brain Alpha/Beta", v: "Late normal brain tissue α/β = 2.0 Gy", mono: true }
    ]
  },
  {
    title: "Management of Necrosis",
    emoji: "💉",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "First-Line Medical", v: "Corticosteroids (Dexamethasone 2-4 mg BID)", mono: false },
      { k: "Bevacizumab (Anti-VEGF)", v: "5-10 mg/kg every 2-3 weeks for refractory necrosis", mono: true },
      { k: "Advanced Therapies", v: "LITT (Laser Interstitial Thermal Therapy) or Surgical Resection", mono: false },
      { k: "Diagnostic Distinction", v: "Perfusion MRI (rCBV), PET (MET/FET) to rule out recurrence", mono: false }
    ]
  }
];

const SRS_CONSTRAINTS_TABLE = [
  { metric: "Normal Brain V12 Gy (Single Fx)", limit: "< 5.0 cc (Low), < 10 cc (Max)", significance: "Primary predictor of symptomatic radiation necrosis in single-fraction SRS." },
  { metric: "Normal Brain V14 Gy (Single Fx)", limit: "< 2.0 - 3.0 cc", significance: "High-dose brain volume associated with acute edema and tissue breakdown." },
  { metric: "Brainstem Max Point Dose", limit: "< 12.0 - 12.5 Gy (1 Fx) / < 25 Gy (5 Fx)", significance: "Prevents cranial neuropathy, brainstem necrosis, and motor deficits." },
  { metric: "Optic Chiasm / Nerves Max", limit: "< 8.0 - 10.0 Gy (1 Fx) / < 25 Gy (5 Fx)", significance: "Protects visual acuity and prevents optic neuropathy." },
  { metric: "Cochlea Mean Dose", limit: "< 14.0 Gy", significance: "Preserves sensorineural hearing." }
];

export default function BrainSRSPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculator' | 'fractionation' | 'factors' | 'management' | 'constraints'>('calculator');

  // Calculator states
  const [v12Volume, setV12Volume] = useState<number>(8.5); // cc
  const [tumorVolume, setTumorVolume] = useState<number>(4.2); // cc
  const [prescriptionDose, setPrescriptionDose] = useState<number>(20.0); // Gy in 1 fx
  const [fractions, setFractions] = useState<number>(1);
  const [hasImmunotherapy, setHasImmunotherapy] = useState<boolean>(false);
  const [brainLocation, setBrainLocation] = useState<'hemispheric' | 'deep' | 'brainstem'>('hemispheric');

  // Comprehensive risk calculation incorporating V12, immunotherapy, and location
  const necrosisRisk = useMemo(() => {
    let base = 100 / (1 + Math.exp(-0.45 * (v12Volume - 9.5)));
    if (hasImmunotherapy) base *= 1.65;
    if (brainLocation === 'brainstem') base *= 1.5;
    if (brainLocation === 'deep') base *= 1.25;
    if (fractions > 1) base *= 0.6; // lower risk with hypofractionation
    return Math.min(99.0, Math.max(1.0, Number(base.toFixed(1))));
  }, [v12Volume, hasImmunotherapy, brainLocation, fractions]);

  const isSafe = necrosisRisk < 15.0;

  // Chart data for risk vs V12 volume
  const chartData = useMemo(() => {
    const data = [];
    for (let v = 2; v <= 25; v += 1.5) {
      let r = 100 / (1 + Math.exp(-0.45 * (v - 9.5)));
      if (hasImmunotherapy) r *= 1.6;
      data.push({
        v12: Number(v.toFixed(1)),
        riskStandard: Number((100 / (1 + Math.exp(-0.45 * (v - 9.5)))).toFixed(1)),
        riskCustom: Number(Math.min(99.0, r).toFixed(1))
      });
    }
    return data;
  }, [hasImmunotherapy]);

  // Fractionation comparison data
  const fractionationData = [
    { schedule: '18 Gy / 1 Fx', v12Equivalent: '12.4 cc', necrosisRiskEst: '18.5%', tumorBed3: '52.2 Gy₁₀' },
    { schedule: '20 Gy / 1 Fx (Standard)', v12Equivalent: '8.5 cc', necrosisRiskEst: '12.0%', tumorBed3: '60.0 Gy₁₀' },
    { schedule: '24 Gy / 1 Fx (Small Lg)', v12Equivalent: '4.1 cc', necrosisRiskEst: '4.5%', tumorBed3: '81.6 Gy₁₀' },
    { schedule: '27 Gy / 3 Fx (Hypo)', v12Equivalent: '3.2 cc', necrosisRiskEst: '3.1%', tumorBed3: '51.3 Gy₁₀' },
    { schedule: '35 Gy / 5 Fx (Hypo)', v12Equivalent: '1.5 cc', necrosisRiskEst: '1.2%', tumorBed3: '59.5 Gy₁₀' }
  ];

  const report: ClinicalReport = {
    title: "Brain SRS V12Gy Radionecrosis Risk & Dosimetric Evaluation Report",
    toolName: "BrainSRSNecrosisPredictor",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Brain V12 Volume", value: `${v12Volume} cc` },
      { label: "Target GTV", value: `${tumorVolume} cc` },
      { label: "Prescription Dose & Fx", value: `${prescriptionDose} Gy / ${fractions} Fx` },
      { label: "Concurrent Immunotherapy", value: hasImmunotherapy ? 'Yes (Anti-PD1/CTLA4)' : 'No' },
      { label: "Anatomic Location", value: brainLocation }
    ],
    results: [
      { label: "Estimated Symptomatic Radionecrosis Risk", value: `${necrosisRisk}%` },
      { label: "Clinical Safety Assessment", value: isSafe ? 'LOW TO MODERATE RISK (Acceptable)' : 'ELEVATED RISK (Consider hypofractionation or volume reduction)' }
    ],
    interpretation: `Comprehensive Brain SRS evaluation yielding an estimated symptomatic radionecrosis probability of ${necrosisRisk}%. V12 volume is ${v12Volume} cc with ${hasImmunotherapy ? 'active' : 'no'} immunotherapy.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold text-xs mb-2">
            <Brain className="w-3.5 h-3.5" /> Gamma Knife &amp; Linac SRS
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Brain SRS V<sub>12Gy</sub> / V<sub>10Gy</sub> Radionecrosis &amp; Management Suite
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Advanced multivariate radionecrosis risk prediction, immunotherapy compounding factors, fractionation comparison, and evidence-based management.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setV12Volume(8.5); setTumorVolume(4.2); setPrescriptionDose(20.0); setFractions(1); setHasImmunotherapy(false); setBrainLocation('hemispheric'); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] overflow-x-auto">
        {[
          { id: 'calculator', label: 'V12 Necrosis Calculator', icon: <Activity className="w-4 h-4" /> },
          { id: 'fractionation', label: 'Hypofractionation vs 1-Fx', icon: <Zap className="w-4 h-4" /> },
          { id: 'factors', label: 'Risk Factors & ICIs', icon: <Sliders className="w-4 h-4" /> },
          { id: 'management', label: 'Necrosis Management', icon: <Stethoscope className="w-4 h-4" /> },
          { id: 'constraints', label: 'QUANTEC / Brain Limits', icon: <Shield className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm border border-[var(--border-color)]' 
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
              <Sliders className="w-4 h-4 text-sky-600" /> Dosimetric Input Parameters
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Normal Brain V12 Gy Volume:</span>
                  <span className="font-mono text-sky-600 font-bold">{v12Volume} cc</span>
                </div>
                <input 
                  type="range" 
                  min="1.0" 
                  max="25.0" 
                  step="0.5" 
                  value={v12Volume} 
                  onChange={(e) => setV12Volume(Number(e.target.value))} 
                  className="w-full accent-sky-600 cursor-pointer" 
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Target Gross Tumor Volume (GTV):</span>
                  <span className="font-mono text-sky-600 font-bold">{tumorVolume} cc</span>
                </div>
                <input 
                  type="range" 
                  min="0.5" 
                  max="30.0" 
                  step="0.5" 
                  value={tumorVolume} 
                  onChange={(e) => setTumorVolume(Number(e.target.value))} 
                  className="w-full accent-sky-600 cursor-pointer" 
                />
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1.5">Concurrent Immunotherapy (ICI)</label>
                <select 
                  value={hasImmunotherapy ? 'yes' : 'no'} 
                  onChange={(e) => setHasImmunotherapy(e.target.value === 'yes')} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value="no">No Concurrent Immunotherapy</option>
                  <option value="yes">Active / Recent Anti-PD1 / CTLA-4</option>
                </select>
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1.5">Anatomic Lesion Location</label>
                <select 
                  value={brainLocation} 
                  onChange={(e) => setBrainLocation(e.target.value as any)} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value="hemispheric">Cerebral Hemispheric / Cortical</option>
                  <option value="deep">Deep Gray Matter / Basal Ganglia</option>
                  <option value="brainstem">Brainstem / Cerebellum (High Risk)</option>
                </select>
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${isSafe ? 'bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/30 dark:border-sky-900/50 dark:text-sky-200' : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-200'}`}>
              <div className="font-bold flex items-center gap-1.5">
                {isSafe ? <Shield className="w-4 h-4 text-sky-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                Necrosis Probability Assessment
              </div>
              <div className="text-2xl font-black font-mono">
                {necrosisRisk}%
              </div>
              <p className="text-[11px] leading-relaxed">
                {isSafe ? 'V12 volume and risk profile within acceptable clinical trial parameters.' : 'Elevated risk of symptomatic radionecrosis. Consider volume reduction or 3-5 fraction SRS.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-600" /> Radionecrosis Probability (%) vs Normal Brain V12 Volume (cc)
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 font-bold dark:bg-sky-950/40 dark:text-sky-300">
                Risk: {necrosisRisk}%
              </span>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="srsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="v12" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v}cc`} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="riskStandard" name="Standard Risk Curve" stroke="#94a3b8" strokeWidth={1.5} fill="transparent" strokeDasharray="3 3" />
                  <Area type="monotone" dataKey="riskCustom" name="Adjusted Risk (ICI / Location)" stroke="#0284c7" strokeWidth={3} fill="url(#srsGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs space-y-1.5">
              <span className="font-bold text-text-primary block">Clinical Interpretation &amp; Blonigen / Milano V12 Paradigm</span>
              <p className="text-text-secondary leading-relaxed">
                The volume of normal brain receiving 12 Gy or more (V12) is the most robust dosimetric predictor of symptomatic radionecrosis following single-fraction brain radiosurgery. Keeping V12 &lt; 5-10 cc keeps risk of symptomatic necrosis generally under 10-15%.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FRACTIONATION */}
      {activeTab === 'fractionation' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Single-Fraction vs. Hypofractionated SRS (3-5 Fx)</h3>
            <p className="text-xs text-text-muted mt-0.5">Evaluating how hypofractionation dramatically reduces normal brain V12 while maintaining tumor control for large brain metastases.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Fractionation Schedule</th>
                  <th className="pb-3">Equivalent V12 Volume</th>
                  <th className="pb-3">Estimated Necrosis Risk</th>
                  <th className="pb-3">Tumor BED (α/β = 10)</th>
                  <th className="pb-3">Clinical Advantage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {fractionationData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.schedule}</td>
                    <td className="py-3 font-mono text-text-secondary">{row.v12Equivalent}</td>
                    <td className="py-3 font-mono text-sky-600 font-bold">{row.necrosisRiskEst}</td>
                    <td className="py-3 font-mono text-purple-600 font-bold">{row.tumorBed3}</td>
                    <td className="py-3 text-text-secondary">
                      {idx === 0 && "Standard for small lesions (< 2 cm)."}
                      {idx === 1 && "Most common standard SRS regimen."}
                      {idx === 2 && "High biological dose for radioresistant lesions."}
                      {idx === 3 && "Excellent for larger metastases (2-3 cm) with safe brain sparing."}
                      {idx === 4 && "Superior for large cavity or tumors > 3 cm near eloquent cortex."}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: FACTORS */}
      {activeTab === 'factors' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Compounding Risk Factors for Radionecrosis</h3>
            <p className="text-xs text-text-muted mt-0.5">Key biological, systemic, and anatomical variables that amplify radiation necrosis risk beyond pure dosimetry.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/50 text-sky-600 flex items-center justify-center font-bold">
                <Pill className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-text-primary text-sm">Immunotherapy &amp; Targeted Agents</h4>
              <p className="text-text-secondary leading-relaxed">
                Concurrent or sequential immune checkpoint inhibitors (ipilimumab, nivolumab, pembrolizumab) and targeted therapies (BRAF/MEK inhibitors, TKIs) synergize with radiation to increase vascular permeability and necrosis risk.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/50 text-sky-600 flex items-center justify-center font-bold">
                <Compass className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-text-primary text-sm">Anatomic Location &amp; Eloquence</h4>
              <p className="text-text-secondary leading-relaxed">
                Lesions located in deep gray matter (thalamus, basal ganglia), brainstem, or motor strip tolerate less high-dose volume. Even small volumes of necrosis in eloquent structures cause severe neurological deficits.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/50 text-sky-600 flex items-center justify-center font-bold">
                <FileText className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-text-primary text-sm">Prior Radiation &amp; Pathology</h4>
              <p className="text-text-secondary leading-relaxed">
                Prior whole brain radiotherapy (WBRT) or re-irradiation significantly lowers tolerance. Histology matters: renal cell carcinoma and melanoma metastases exhibit higher baseline vascular fragility and necrosis propensity.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MANAGEMENT */}
      {activeTab === 'management' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Evidence-Based Management of Radiation Necrosis</h3>
            <p className="text-xs text-text-muted mt-0.5">Step-by-step diagnostic and therapeutic algorithm for symptomatic radionecrosis.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-4">
              <div className="bg-bg-secondary border border-[var(--border-color)] rounded-xl p-4 space-y-2">
                <h4 className="font-bold text-text-primary flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-sky-600 text-white flex items-center justify-center text-[10px]">1</span>
                  Diagnostic Distinction (Necrosis vs Progression)
                </h4>
                <p className="text-text-secondary leading-relaxed">
                  Advanced MRI (Perfusion rCBV, DWI, MRS choline/ NAA ratio) and amino acid PET (11C-MET or 18F-FET PET) are essential to differentiate true progression from radiation necrosis before starting invasive therapy.
                </p>
              </div>

              <div className="bg-bg-secondary border border-[var(--border-color)] rounded-xl p-4 space-y-2">
                <h4 className="font-bold text-text-primary flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-sky-600 text-white flex items-center justify-center text-[10px]">2</span>
                  First-Line Medical Therapy
                </h4>
                <p className="text-text-secondary leading-relaxed">
                  Corticosteroids (Dexamethasone 2–4 mg BID tapered slowly) remain first-line for acute edema and mass effect. Pentoxifylline and Vitamin E are sometimes utilized for mild chronic tissue fibrosis.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-bg-secondary border border-[var(--border-color)] rounded-xl p-4 space-y-2">
                <h4 className="font-bold text-text-primary flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-sky-600 text-white flex items-center justify-center text-[10px]">3</span>
                  Bevacizumab (Anti-VEGF) Therapy
                </h4>
                <p className="text-text-secondary leading-relaxed">
                  For steroid-refractory symptomatic necrosis, Bevacizumab (5-10 mg/kg IV every 2-3 weeks for 4 doses) rapidly reduces vascular permeability, edema, and clinical symptoms with high response rates.
                </p>
              </div>

              <div className="bg-bg-secondary border border-[var(--border-color)] rounded-xl p-4 space-y-2">
                <h4 className="font-bold text-text-primary flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-sky-600 text-white flex items-center justify-center text-[10px]">4</span>
                  Interventional &amp; Surgical Options
                </h4>
                <p className="text-text-secondary leading-relaxed">
                  Laser Interstitial Thermal Therapy (LITT) or surgical decompression / resection is indicated for large necrotic masses with severe mass effect refractory to medical management or when diagnosis remains uncertain.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CONSTRAINTS */}
      {activeTab === 'constraints' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Brain SRS Organ-at-Risk (OAR) Dose Constraints</h3>
            <p className="text-xs text-text-muted mt-0.5">AAPM Task Group and QUANTEC tolerance guidelines for stereotactic radiosurgery.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Structure / Metric</th>
                  <th className="pb-3">Dose Limit</th>
                  <th className="pb-3">Clinical Significance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {SRS_CONSTRAINTS_TABLE.map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.metric}</td>
                    <td className="py-3 font-mono text-sky-600 font-bold">{row.limit}</td>
                    <td className="py-3 text-text-secondary">{row.significance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
