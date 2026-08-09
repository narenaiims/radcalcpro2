import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Wind, Sliders, Shield, RotateCcw, Activity, AlertTriangle, BookOpen, Calculator, Layers, CheckCircle2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Lung SBRT (RTOG 0813 / 0915)",
    emoji: "🫁",
    accent: "#10b981",
    bg: "rgba(16, 185, 129, 0.1)",
    border: "rgba(16, 185, 129, 0.2)",
    rows: [
      { k: "Peripheral Tumors", v: "RTOG 0915 (e.g., 34 Gy / 1 Fx or 48 Gy / 4 Fx)", mono: true },
      { k: "Central Tumors", v: "RTOG 0813 (Strict bronchial/vessel constraints)", mono: true },
      { k: "Ultra-Central", v: "Within 1 cm of proximal bronchial tree / esophagus", mono: true },
      { k: "Bronchus Max Point", v: "30 Gy (3-Fx) / 50 Gy (5-Fx)", mono: true },
      { k: "Esophagus Max Point", v: "27.5 Gy (3-Fx) / 35 Gy (5-Fx)", mono: true }
    ]
  },
  {
    title: "Key Toxicity Risks",
    emoji: "⚠️",
    accent: "#059669",
    bg: "rgba(5, 150, 105, 0.1)",
    border: "rgba(5, 150, 105, 0.2)",
    rows: [
      { k: "Airway Stenosis", v: "Risk in ultra-central and central tumors", mono: false },
      { k: "Fatal Hemoptysis", v: "Vascular encasement hazard in ultra-central", mono: false },
      { k: "Esophageal Fistula", v: "Severe late complication near main bronchi", mono: false },
      { k: "Radiation Pneumonitis", v: "V20 < 10% recommended for lung minus GTV", mono: true }
    ]
  }
];

const OAR_CONSTRAINTS_TABLE = [
  { oar: "Proximal Bronchial Tree", f3: "30.0 Gy", f5: "50.0 Gy", f1: "20.0 Gy", risk: "Severe stenosis, necrosis" },
  { oar: "Esophagus", f3: "27.5 Gy", f5: "35.0 Gy", f1: "15.4 Gy", risk: "Ulceration, fistula, stricture" },
  { oar: "Heart / Pericardium", f3: "30.0 Gy", f5: "38.0 Gy", f1: "22.0 Gy", risk: "Pericardial effusion, ischemia" },
  { oar: "Great Vessels (Aorta/Pulm)", f3: "39.0 Gy", f5: "53.0 Gy", f1: "31.0 Gy", risk: "Aneurysm, fatal hemorrhage" },
  { oar: "Skin / Chest Wall", f3: "30.0 Gy", f5: "35.0 Gy", f1: "24.0 Gy", risk: "Rib fracture, chronic pain, ulcer" },
  { oar: "Spinal Cord", f3: "18.3 Gy", f5: "23.0 Gy", f1: "14.0 Gy", risk: "Radiation myelopathy, paresis" }
];

export default function LungSBRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'matrix' | 'constraints' | 'bed' | 'guidelines'>('matrix');

  const [tumorLocation, setTumorLocation] = useState<'peripheral' | 'central' | 'ultracentral'>('central');
  const [fractions, setFractions] = useState<number>(5);
  const [plannedDose, setPlannedDose] = useState<number>(45); // Gy max point in OAR

  // RTOG limit mapping based on fractions and location
  const protocolLimit = useMemo(() => {
    if (tumorLocation === 'peripheral') {
      return fractions === 1 ? 34 : fractions === 4 ? 48 : 50;
    } else if (tumorLocation === 'central') {
      return fractions === 3 ? 30 : fractions === 5 ? 50 : 40;
    } else {
      // Ultra-central is extremely strict
      return fractions === 3 ? 25 : fractions === 5 ? 40 : 30;
    }
  }, [tumorLocation, fractions]);

  const isSafe = plannedDose <= protocolLimit;

  // BED calculation (assuming alpha/beta = 3 for late lung/bronchial toxicities)
  const bed3 = useMemo(() => {
    const dosePerFx = plannedDose / fractions;
    return plannedDose * (1 + dosePerFx / 3);
  }, [plannedDose, fractions]);

  const chartData = useMemo(() => {
    return [
      { location: 'Peripheral (RTOG 0915)', limit: 50, planned: tumorLocation === 'peripheral' ? plannedDose : 30 },
      { location: 'Central (RTOG 0813)', limit: 40, planned: tumorLocation === 'central' ? plannedDose : 25 },
      { location: 'Ultra-Central', limit: 30, planned: tumorLocation === 'ultracentral' ? plannedDose : 20 }
    ];
  }, [tumorLocation, plannedDose]);

  const report: ClinicalReport = {
    title: "Lung SBRT Peripheral vs. Central Toxicity Risk Matrix Report",
    toolName: "LungSBRTMatrix",
    parameters: [
      { label: "Tumor Location Category", value: tumorLocation.toUpperCase() },
      { label: "Fractionation Schedule", value: `${fractions} Fractions` },
      { label: "Planned OAR Max Dose", value: `${plannedDose} Gy` },
      { label: "Protocol Limit (RTOG)", value: `${protocolLimit} Gy` },
      { label: "Calculated BED3 (α/β=3)", value: `${bed3.toFixed(1)} Gy³` }
    ],
    results: [
      { label: "Toxicity Risk Assessment", value: isSafe ? 'ACCEPTABLE RISK (Within RTOG guidelines)' : 'HIGH TOXICITY RISK (Airway stenosis/hemorrhage hazard)' }
    ],
    interpretation: `Lung SBRT assessment for ${tumorLocation} lesion treated in ${fractions} fractions with planned maximum OAR dose of ${plannedDose} Gy compared against protocol limit of ${protocolLimit} Gy. BED3 is ${bed3.toFixed(1)} Gy³. Status: ${isSafe ? 'PASS' : 'EXCEEDS LIMIT'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-xs mb-2">
            <Wind className="w-3.5 h-3.5" /> RTOG 0813 / 0915 Protocols
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Lung SBRT Peripheral vs. Central Toxicity Risk Matrix
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Strict organ-at-risk constraints, bronchial/esophageal toxicity evaluation, and BED modeling for thoracic SBRT.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setTumorLocation('central'); setFractions(5); setPlannedDose(40); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] max-w-2xl">
        {[
          { id: 'matrix', label: 'Toxicity Risk Matrix', icon: <Activity className="w-4 h-4" /> },
          { id: 'constraints', label: 'OAR Constraints Table', icon: <Shield className="w-4 h-4" /> },
          { id: 'bed', label: 'BED3 & EQD2 Calculator', icon: <Calculator className="w-4 h-4" /> },
          { id: 'guidelines', label: 'Clinical Guidelines', icon: <BookOpen className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: MATRIX */}
      {activeTab === 'matrix' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" /> Tumor &amp; Dose Parameters
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1.5">Tumor Location &amp; Proximity</label>
                <select 
                  value={tumorLocation} 
                  onChange={(e) => setTumorLocation(e.target.value as any)} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value="peripheral">Peripheral (&gt;2 cm from proximal bronchial tree)</option>
                  <option value="central">Central (Within 2 cm of bronchial tree)</option>
                  <option value="ultracentral">Ultra-Central (Touching main bronchus / esophagus)</option>
                </select>
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1.5">Fractionation Schedule</label>
                <select 
                  value={fractions} 
                  onChange={(e) => setFractions(Number(e.target.value))} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value={1}>1 Fraction (Single-fraction SBRT)</option>
                  <option value={3}>3 Fractions (Standard RTOG schedule)</option>
                  <option value={4}>4 Fractions (RTOG 0915)</option>
                  <option value={5}>5 Fractions (Standard fractionation)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Planned OAR Max Point Dose:</span>
                  <span className="font-mono text-emerald-600 font-bold">{plannedDose} Gy</span>
                </div>
                <input 
                  type="range" 
                  min="15" 
                  max="65" 
                  step="1" 
                  value={plannedDose} 
                  onChange={(e) => setPlannedDose(Number(e.target.value))} 
                  className="w-full accent-emerald-600 cursor-pointer" 
                />
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${isSafe ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-200' : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-200'}`}>
              <div className="font-bold flex items-center gap-1.5">
                {isSafe ? <Shield className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                Toxicity Risk Check
              </div>
              <div className="text-sm font-black font-mono">
                {isSafe ? 'PASS (Within Protocol Limit)' : 'FAIL (High Toxicity Hazard)'}
              </div>
              <p className="text-[11px] leading-relaxed">
                Protocol limit for {tumorLocation} ({fractions}-Fx) is {protocolLimit} Gy. Calculated BED3 is {bed3.toFixed(1)} Gy³.
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" /> Location Risk Matrix &amp; RTOG Protocol Thresholds
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold dark:bg-emerald-950/40 dark:text-emerald-300">
                Max Limit: {protocolLimit} Gy
              </span>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="lungGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="location" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[10, 60]} tickFormatter={(v) => `${v} Gy`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="limit" name="RTOG Limit (Gy)" stroke="#10b981" strokeWidth={3} fill="url(#lungGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs">
                <span className="font-bold text-emerald-600 block mb-0.5">Peripheral Tumors</span>
                <p className="text-text-secondary text-[11px]">Lowest toxicity risk. Excellent local control with 34 Gy/1Fx or 48-54 Gy/3-5Fx.</p>
              </div>
              <div className="p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs">
                <span className="font-bold text-amber-600 block mb-0.5">Central Tumors</span>
                <p className="text-text-secondary text-[11px]">Within 2 cm of proximal bronchial tree. Requires strict fractionation (e.g. 50 Gy in 5 Fx).</p>
              </div>
              <div className="p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs">
                <span className="font-bold text-rose-600 block mb-0.5">Ultra-Central</span>
                <p className="text-text-secondary text-[11px]">Touching main bronchus, esophagus, or pulmonary artery. High risk of fatal hemoptysis or stenosis.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONSTRAINTS TABLE */}
      {activeTab === 'constraints' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">RTOG 0813 / 0915 Thoracic OAR Dose Constraints Table</h3>
            <p className="text-xs text-text-muted mt-0.5">Maximum point dose (max 0.cc or absolute point) constraints for critical thoracic organs at risk across fractionation schedules.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Organ at Risk (OAR)</th>
                  <th className="pb-3">1-Fraction Limit</th>
                  <th className="pb-3">3-Fraction Limit</th>
                  <th className="pb-3">5-Fraction Limit</th>
                  <th className="pb-3">Primary Toxicity Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {OAR_CONSTRAINTS_TABLE.map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.oar}</td>
                    <td className="py-3 font-mono text-emerald-600 font-bold">{row.f1}</td>
                    <td className="py-3 font-mono text-emerald-600 font-bold">{row.f3}</td>
                    <td className="py-3 font-mono text-emerald-600 font-bold">{row.f5}</td>
                    <td className="py-3 text-text-secondary">{row.risk}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: BED3 CALCULATOR */}
      {activeTab === 'bed' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Lung SBRT Biologically Effective Dose (BED3) Calculator</h3>
            <p className="text-xs text-text-muted mt-0.5">Evaluate late pulmonary and airway toxicity using α/β = 3 Gy for late-responding normal tissues.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-4 bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6">
              <h4 className="font-bold text-text-primary text-sm">Dose &amp; Fractionation</h4>
              <div>
                <label className="font-medium text-text-primary block mb-1">Total Dose (Gy): <span className="font-mono font-bold text-emerald-600">{plannedDose} Gy</span></label>
                <input type="range" min="10" max="70" step="1" value={plannedDose} onChange={(e) => setPlannedDose(Number(e.target.value))} className="w-full accent-emerald-600 cursor-pointer" />
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1">Fractions: <span className="font-mono font-bold text-emerald-600">{fractions} Fx</span></label>
                <input type="range" min="1" max="10" step="1" value={fractions} onChange={(e) => setFractions(Number(e.target.value))} className="w-full accent-emerald-600 cursor-pointer" />
              </div>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="text-[10px] font-black uppercase tracking-wider text-text-muted block">Radiobiological Metrics</span>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Dose Per Fraction:</span>
                  <span className="font-mono font-bold text-text-primary">{(plannedDose / fractions).toFixed(2)} Gy/Fx</span>
                </div>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Calculated BED3 (α/β = 3 Gy):</span>
                  <span className="font-mono font-bold text-emerald-600 text-sm">{bed3.toFixed(1)} Gy³</span>
                </div>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">EQD2 (α/β = 3 Gy):</span>
                  <span className="font-mono font-bold text-text-primary">{(bed3 / (1 + 2 / 3)).toFixed(1)} Gy</span>
                </div>
              </div>

              <p className="text-[11px] text-text-muted italic">
                BED3 &gt; 150 Gy³ is typically associated with high rates of local tumor control in NSCLC SBRT, but increases bronchial stenosis risk in ultra-central locations.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GUIDELINES */}
      {activeTab === 'guidelines' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Thoracic SBRT Clinical Practice Guidelines</h3>
            <p className="text-xs text-text-muted mt-0.5">Essential planning recommendations from AAPM TG-101 and RTOG clinical trials.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center font-bold">1</div>
              <h4 className="font-bold text-text-primary text-sm">Motion Management (4DCT)</h4>
              <p className="text-text-secondary leading-relaxed">
                4D-CT acquisition is mandatory to construct internal target volumes (ITV) accounting for respiratory tumor motion. Abdominal compression or breath-hold techniques should be utilized for tumors with motion &gt; 1 cm.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center font-bold">2</div>
              <h4 className="font-bold text-text-primary text-sm">Heterogeneity Corrections</h4>
              <p className="text-text-secondary leading-relaxed">
                Monte Carlo or advanced collapsed cone convolution algorithms with tissue density heterogeneity corrections are mandatory for accurate low-density lung dose calculation.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center font-bold">3</div>
              <h4 className="font-bold text-text-primary text-sm">Image Guidance &amp; Verification</h4>
              <p className="text-text-secondary leading-relaxed">
                Cone-beam CT (CBCT) or ExacTrac alignment prior to every fraction with soft-tissue matching or fiducial tracking ensures safe delivery near critical mediastinal structures.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

