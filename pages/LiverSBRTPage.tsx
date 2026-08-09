import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Sliders, Shield, RotateCcw, HeartPulse, BookOpen, Calculator, Layers, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Liver SBRT & RILD Prevention",
    emoji: "🩸",
    accent: "#f43f5e",
    bg: "rgba(244, 63, 94, 0.1)",
    border: "rgba(244, 63, 94, 0.2)",
    rows: [
      { k: "Child-Pugh Class A", v: "Score 5-6 (Standard reserve)", mono: true },
      { k: "Child-Pugh Class B", v: "Score 7-9 (Compromised, high RILD risk)", mono: true },
      { k: "Mean Liver-GTV", v: "< 15 Gy (Class A) / < 10 Gy (Class B)", mono: true },
      { k: "Normal Liver V15", v: "< 35% receiving > 15 Gy", mono: true },
      { k: "Classic RILD", v: "Anicteric hepatomegaly, ascites, alk phos elevation", mono: false }
    ]
  },
  {
    title: "QUANTEC Constraints",
    emoji: "🏥",
    accent: "#e11d48",
    bg: "rgba(225, 29, 72, 0.1)",
    border: "rgba(225, 29, 72, 0.2)",
    rows: [
      { k: "Whole Liver Mean", v: "< 15 Gy (3-5 Fx)", mono: true },
      { k: "Normal Liver V20", v: "< 10% (Multi-fx)", mono: true },
      { k: "Spinal Cord", v: "Max < 18-23 Gy (3-5 Fx)", mono: true },
      { k: "Duodenum / Stomach", v: "< 25 Gy (Max 0.1cc)", mono: true }
    ]
  }
];

const QUANTEC_LIVER_TABLE = [
  { parameter: "Mean Normal Liver Dose", limitClassA: "< 15.0 Gy", limitClassB: "< 10.0 Gy", clinicalSignificance: "Primary predictor of classic RILD and fatal liver failure." },
  { parameter: "Normal Liver V15", limitClassA: "< 35%", limitClassB: "< 20%", clinicalSignificance: "Percentage of normal liver receiving > 15 Gy in 3-5 fractions." },
  { parameter: "Normal Liver V20", limitClassA: "< 10%", limitClassB: "< 5%", clinicalSignificance: "Strict high-dose constraint to prevent parenchymal necrosis." },
  { parameter: "Duodenum / Stomach Max", limitClassA: "< 25.0 Gy", limitClassB: "< 25.0 Gy", clinicalSignificance: "Strict point max (0.1cc) to prevent ulceration, bleeding, or perforation." },
  { parameter: "Right Kidney Mean", limitClassA: "< 15.0 Gy", limitClassB: "< 15.0 Gy", clinicalSignificance: "Prevents combined nephrotoxicity in upper abdominal irradiation." }
];

export default function LiverSBRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'modulator' | 'childpugh' | 'constraints' | 'guidelines'>('modulator');

  // Child-Pugh Calculator State
  const [bilirubinScore, setBilirubinScore] = useState<number>(1); // 1: <2, 2: 2-3, 3: >3
  const [albuminScore, setAlbuminScore] = useState<number>(1);   // 1: >3.5, 2: 2.8-3.5, 3: <2.8
  const [inrScore, setInrScore] = useState<number>(1);           // 1: <1.7, 2: 1.7-2.2, 3: >2.2
  const [ascitesScore, setAscitesScore] = useState<number>(1);   // 1: None, 2: Mild, 3: Severe
  const [encephalopathyScore, setEncephalopathyScore] = useState<number>(1); // 1: None, 2: Grade 1-2, 3: Grade 3-4

  const totalChildPughScore = bilirubinScore + albuminScore + inrScore + ascitesScore + encephalopathyScore;
  const derivedClass = totalChildPughScore <= 6 ? 'A' : totalChildPughScore <= 9 ? 'B' : 'C';

  // Modulator State
  const [childPughClass, setChildPughClass] = useState<'A' | 'B'>('A');
  const [meanLiverDose, setMeanLiverDose] = useState<number>(12.0); // Gy
  const [fractions, setFractions] = useState<number>(5);

  const maxMeanDose = childPughClass === 'A' ? 15.0 : 10.0;
  const isSafe = meanLiverDose <= maxMeanDose;

  // Estimated RILD risk logistic approximation
  const rildRiskPercent = useMemo(() => {
    const threshold = childPughClass === 'A' ? 15 : 10;
    const diff = meanLiverDose - threshold;
    if (diff <= -3) return 2;
    if (diff <= 0) return 8;
    if (diff <= 3) return 25;
    if (diff <= 6) return 60;
    return 90;
  }, [meanLiverDose, childPughClass]);

  const chartData = useMemo(() => {
    const data = [];
    for (let d = 5; d <= 25; d += 2) {
      const thresh = childPughClass === 'A' ? 15 : 10;
      const risk = d <= thresh - 3 ? 3 : d <= thresh ? 10 : d <= thresh + 3 ? 35 : d <= thresh + 6 ? 70 : 95;
      data.push({
        meanDose: d,
        risk: risk
      });
    }
    return data;
  }, [childPughClass]);

  const report: ClinicalReport = {
    title: "Liver SBRT Child-Pugh Score & Mean Liver Dose Modulator Report",
    toolName: "LiverSBRTModulator",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Child-Pugh Class", value: `Class ${childPughClass} (Score: ${totalChildPughScore})` },
      { label: "Fractionation Schedule", value: `${fractions} Fractions` },
      { label: "Mean Liver-GTV Dose", value: `${meanLiverDose} Gy` },
      { label: "Recommended Threshold", value: `${maxMeanDose} Gy` }
    ],
    results: [
      { label: "RILD Prevention Status", value: isSafe ? 'SAFE (Within mean liver tolerance)' : 'ELEVATED RILD RISK (Reduce mean dose or fractions)' },
      { label: "Estimated RILD Risk Probability", value: `${rildRiskPercent}%` }
    ],
    interpretation: `Liver SBRT evaluation for Child-Pugh Class ${childPughClass} with mean liver-GTV dose of ${meanLiverDose} Gy. Threshold limit is ${maxMeanDose} Gy. Estimated RILD risk is ${rildRiskPercent}%. Status: ${isSafe ? 'PASS' : 'WARNING'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-semibold text-xs mb-2">
            <HeartPulse className="w-3.5 h-3.5" /> QUANTEC &amp; RILD Prevention
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Liver SBRT Child-Pugh Score &amp; Mean Liver Dose Modulator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Hepatic reserve assessment, normal liver mean dose constraints, and radiation-induced liver disease (RILD) risk modeling.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setChildPughClass('A'); setMeanLiverDose(12.0); setFractions(5); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] max-w-2xl">
        {[
          { id: 'modulator', label: 'RILD Dose Modulator', icon: <Activity className="w-4 h-4" /> },
          { id: 'childpugh', label: 'Child-Pugh Calculator', icon: <Calculator className="w-4 h-4" /> },
          { id: 'constraints', label: 'QUANTEC Constraints', icon: <Shield className="w-4 h-4" /> },
          { id: 'guidelines', label: 'Clinical Guidelines', icon: <BookOpen className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: MODULATOR */}
      {activeTab === 'modulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-rose-600" /> Hepatic Reserve &amp; Dose
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1.5">Child-Pugh Hepatic Reserve Class</label>
                <select 
                  value={childPughClass} 
                  onChange={(e) => setChildPughClass(e.target.value as any)} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value="A">Class A (Score 5-6, Mean liver limit &lt; 15 Gy)</option>
                  <option value="B">Class B (Score 7-9, Mean liver limit &lt; 10 Gy)</option>
                </select>
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1.5">Fractionation Schedule</label>
                <select 
                  value={fractions} 
                  onChange={(e) => setFractions(Number(e.target.value))} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value={3}>3 Fractions (Hypofractionated)</option>
                  <option value={5}>5 Fractions (Standard SBRT)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Mean Normal Liver-GTV Dose:</span>
                  <span className="font-mono text-rose-600 font-bold">{meanLiverDose} Gy</span>
                </div>
                <input 
                  type="range" 
                  min="5" 
                  max="24" 
                  step="0.5" 
                  value={meanLiverDose} 
                  onChange={(e) => setMeanLiverDose(Number(e.target.value))} 
                  className="w-full accent-rose-600 cursor-pointer" 
                />
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${isSafe ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-200' : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-200'}`}>
              <div className="font-bold flex items-center gap-1.5">
                {isSafe ? <Shield className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                RILD Safety Check
              </div>
              <div className="text-sm font-black font-mono">
                {isSafe ? 'PASS (Low RILD Risk)' : 'EXCEEDS TOLERANCE THRESHOLD'}
              </div>
              <p className="text-[11px] leading-relaxed">
                Child-Pugh Class {childPughClass} limit is {maxMeanDose} Gy. Estimated RILD probability is {rildRiskPercent}%.
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-rose-600" /> RILD Risk Probability vs Mean Normal Liver Dose (Gy)
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold dark:bg-rose-950/40 dark:text-rose-300">
                Limit: {maxMeanDose} Gy
              </span>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="liverGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e11d48" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#e11d48" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="meanDose" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} Gy`} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="risk" name="RILD Risk Probability (%)" stroke="#e11d48" strokeWidth={3} fill="url(#liverGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs space-y-1.5">
              <span className="font-bold text-text-primary block">Understanding Classic RILD</span>
              <p className="text-text-secondary leading-relaxed">
                Radiation-Induced Liver Disease typically presents 2 weeks to 4 months post-SBRT with non-malignant weight gain, painful hepatomegaly, and disproportionate elevation of alkaline phosphatase in the absence of jaundice. Strict mean liver dose constraints prevent this complication.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CHILD PUGH CALCULATOR */}
      {activeTab === 'childpugh' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
            <div>
              <h3 className="text-lg font-bold text-text-primary">Child-Pugh Score Interactive Calculator</h3>
              <p className="text-xs text-text-muted mt-0.5">Assess liver cirrhosis severity and functional reserve prior to SBRT planning.</p>
            </div>
            <div className="px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-900 text-rose-900 dark:text-rose-200 text-center">
              <span className="text-[10px] font-black uppercase tracking-wider block">Total Score &amp; Class</span>
              <span className="text-lg font-black font-mono">{totalChildPughScore} (Class {derivedClass})</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-4 space-y-2">
              <label className="font-bold text-text-primary block">1. Total Bilirubin (mg/dL)</label>
              <select value={bilirubinScore} onChange={(e) => setBilirubinScore(Number(e.target.value))} className="w-full bg-bg-primary border border-[var(--border-color)] rounded-xl p-2.5 font-medium">
                <option value={1}>&lt; 2.0 mg/dL (1 pt)</option>
                <option value={2}>2.0 - 3.0 mg/dL (2 pts)</option>
                <option value={3}>&gt; 3.0 mg/dL (3 pts)</option>
              </select>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-4 space-y-2">
              <label className="font-bold text-text-primary block">2. Serum Albumin (g/dL)</label>
              <select value={albuminScore} onChange={(e) => setAlbuminScore(Number(e.target.value))} className="w-full bg-bg-primary border border-[var(--border-color)] rounded-xl p-2.5 font-medium">
                <option value={1}>&gt; 3.5 g/dL (1 pt)</option>
                <option value={2}>2.8 - 3.5 g/dL (2 pts)</option>
                <option value={3}>&lt; 2.8 g/dL (3 pts)</option>
              </select>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-4 space-y-2">
              <label className="font-bold text-text-primary block">3. Prothrombin Time (INR)</label>
              <select value={inrScore} onChange={(e) => setInrScore(Number(e.target.value))} className="w-full bg-bg-primary border border-[var(--border-color)] rounded-xl p-2.5 font-medium">
                <option value={1}>&lt; 1.7 (1 pt)</option>
                <option value={2}>1.7 - 2.2 (2 pts)</option>
                <option value={3}>&gt; 2.2 (3 pts)</option>
              </select>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-4 space-y-2">
              <label className="font-bold text-text-primary block">4. Ascites</label>
              <select value={ascitesScore} onChange={(e) => setAscitesScore(Number(e.target.value))} className="w-full bg-bg-primary border border-[var(--border-color)] rounded-xl p-2.5 font-medium">
                <option value={1}>None (1 pt)</option>
                <option value={2}>Mild / Controlled with diuretics (2 pts)</option>
                <option value={3}>Severe / Refractory (3 pts)</option>
              </select>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-4 space-y-2">
              <label className="font-bold text-text-primary block">5. Hepatic Encephalopathy</label>
              <select value={encephalopathyScore} onChange={(e) => setEncephalopathyScore(Number(e.target.value))} className="w-full bg-bg-primary border border-[var(--border-color)] rounded-xl p-2.5 font-medium">
                <option value={1}>None (1 pt)</option>
                <option value={2}>Grade 1-2 / Controlled with lactulose (2 pts)</option>
                <option value={3}>Grade 3-4 / Refractory (3 pts)</option>
              </select>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 dark:bg-rose-950/30 dark:border-rose-900/50 text-xs text-rose-900 dark:text-rose-200 space-y-1">
            <span className="font-bold block">Clinical Recommendation based on Child-Pugh Class:</span>
            <p>
              {derivedClass === 'A' ? 'Class A (Score 5-6): Excellent candidate for Liver SBRT with standard mean liver dose constraint (< 15 Gy).' :
               derivedClass === 'B' ? 'Class B (Score 7-9): Compromised reserve. Strict mean liver dose limit (< 10 Gy) required; consider multifraction or proton therapy.' :
               'Class C (Score 10-15): High risk of decompensation and liver failure. SBRT is generally contraindicated; palliative systemic therapy or best supportive care recommended.'}
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: QUANTEC CONSTRAINTS TABLE */}
      {activeTab === 'constraints' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">QUANTEC &amp; AAPM TG-101 Liver SBRT Constraints</h3>
            <p className="text-xs text-text-muted mt-0.5">Dose-volume limits for normal liver parenchyma and surrounding hollow viscus organs at risk.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Parameter / Organ at Risk</th>
                  <th className="pb-3">Child-Pugh Class A Limit</th>
                  <th className="pb-3">Child-Pugh Class B Limit</th>
                  <th className="pb-3">Clinical Significance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {QUANTEC_LIVER_TABLE.map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.parameter}</td>
                    <td className="py-3 font-mono text-rose-600 font-bold">{row.limitClassA}</td>
                    <td className="py-3 font-mono text-rose-600 font-bold">{row.limitClassB}</td>
                    <td className="py-3 text-text-secondary">{row.clinicalSignificance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: GUIDELINES */}
      {activeTab === 'guidelines' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Liver SBRT Technical &amp; Delivery Guidelines</h3>
            <p className="text-xs text-text-muted mt-0.5">Key motion management and contouring principles for primary and metastatic liver tumors.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center font-bold">1</div>
              <h4 className="font-bold text-text-primary text-sm">Respiratory Motion Management</h4>
              <p className="text-text-secondary leading-relaxed">
                Liver tumors exhibit significant craniocaudal motion (often &gt; 2 cm). 4D-CT combined with active breathing coordination (ABC) or breath-hold (DIBH) is mandatory to minimize ITV expansion.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center font-bold">2</div>
              <h4 className="font-bold text-text-primary text-sm">Multimodality Fusion</h4>
              <p className="text-text-secondary leading-relaxed">
                Rigid or deformable MRI (T1/T2 with Primovist/Eovist) and contrast-enhanced CT fusion in the arterial and portal venous phases is essential for accurate GTV delineation.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center font-bold">3</div>
              <h4 className="font-bold text-text-primary text-sm">IGRT &amp; Fiducials</h4>
              <p className="text-text-secondary leading-relaxed">
                Gold fiducial markers placed near the tumor or soft-tissue CBCT matching with respiratory gating ensures precise targeting while respecting adjacent bowel constraints.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

