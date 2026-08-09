import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, Sliders, Shield, RotateCcw, Activity, AlertTriangle, CheckCircle2, Target, BookOpen, Stethoscope, Layers, Zap, FileText } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Adaptive RT (ART) Triggers",
    emoji: "🔄",
    accent: "#10b981",
    bg: "rgba(16, 185, 129, 0.1)",
    border: "rgba(16, 185, 129, 0.2)",
    rows: [
      { k: "H&N Weight Loss", v: "> 7-10% weight loss or parotid shift > 10 mm", mono: true },
      { k: "Bladder Volume", v: "> 50% shift from planning volume", mono: true },
      { k: "Target Coverage", v: "PTV D95 < 95% on daily CBCT/deformed anatomy", mono: true },
      { k: "Spinal Cord V_max", v: "OAR incursion exceeding safe tolerance limits", mono: false }
    ]
  },
  {
    title: "Online vs. Offline Decision",
    emoji: "⚡",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "Online ART (Ethos/MR-Linac)", v: "Daily couch adaptation for random shifts & organ filling", mono: false },
      { k: "Offline ART (Plan of Day)", v: "Library of plans for systematic organ variation (Bladder/Cervix)", mono: false },
      { k: "Full Re-simulation", v: "Required for progressive weight loss / tumor shrinkage in H&N", mono: false }
    ]
  }
];

const SITE_THRESHOLDS = [
  { site: "Head & Neck", keyMetric: "Weight Loss / Parotid Shrinkage", actionLevel: "> 7% weight loss or parotid overlap > 20%", modality: "Offline Re-simulation / Re-plan at Wk 3-4" },
  { site: "Bladder", keyMetric: "Bladder Volume Variation", actionLevel: "> 50% filling difference from planning CT", modality: "Plan of the Day (PoD) Library of Plans" },
  { site: "Prostate SBRT", keyMetric: "Rectal/Bladder Filling & Prostate Shift", actionLevel: "Prostate motion > 5mm or rectal wall V36 excess", modality: "Online MR-Linac / CBCT Adaptive (Ethos)" },
  { site: "Lung / Thorax", keyMetric: "Tumor Shrinkage / Atelectasis Resolution", actionLevel: "GTV volume reduction > 30% or lung density change", modality: "Offline Re-plan or Online Adaptive" },
  { site: "Cervix / Gyn", keyMetric: "Uterine/Cervix Position & Tumor Regression", actionLevel: "Significant organ displacement or shrinkage", modality: "Plan of the Day or Online Gyn Adaptive" }
];

export default function ARTTriggerPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'evaluator' | 'protocols' | 'matrix' | 'checklist'>('evaluator');

  // Evaluator parameters
  const [treatmentSite, setTreatmentSite] = useState<string>('Head & Neck');
  const [weightLossPct, setWeightLossPct] = useState<number>(6.5); // %
  const [bladderShiftPct, setBladderShiftPct] = useState<number>(35.0); // %
  const [ptvCoverageD95, setPtvCoverageD95] = useState<number>(93.5); // %
  const [oarOverdoseRisk, setOarOverdoseRisk] = useState<boolean>(false);

  // Trigger score calculation
  const artUrgencyScore = useMemo(() => {
    let score = 0;
    if (treatmentSite === 'Head & Neck') {
      score += weightLossPct * 4.5;
    } else if (treatmentSite === 'Bladder' || treatmentSite === 'Cervix / Gyn') {
      score += bladderShiftPct * 0.8;
    }
    score += (98.0 - ptvCoverageD95) * 3.5;
    if (oarOverdoseRisk) score += 35;
    return Math.min(100, Math.max(5, Number(score.toFixed(1)) ));
  }, [treatmentSite, weightLossPct, bladderShiftPct, ptvCoverageD95, oarOverdoseRisk]);

  const decisionLevel = useMemo(() => {
    if (artUrgencyScore >= 65) return { status: 'URGENT RE-PLAN REQUIRED', color: 'text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-200', action: treatmentSite === 'Head & Neck' ? 'Initiate immediate Re-CT sim and offline adaptive re-planning.' : 'Switch to daily online adaptive workflow / re-optimize plan.' };
    if (artUrgencyScore >= 35) return { status: 'CONSIDER ADAPTIVE RE-PLAN', color: 'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-200', action: 'Perform secondary dose accumulation check and physics review within 48 hours.' };
    return { status: 'STABLE (Continue Current Plan)', color: 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-200', action: 'Anatomical variations remain within acceptable dosimetric tolerance.' };
  }, [artUrgencyScore, treatmentSite]);

  const chartData = useMemo(() => {
    return [
      { metric: 'PTV D95 Drop (%)', current: Number((100 - ptvCoverageD95).toFixed(1)), threshold: 5.0 },
      { metric: 'Weight Loss (%)', current: weightLossPct, threshold: 7.0 },
      { metric: 'Bladder Shift (%)', current: bladderShiftPct, threshold: 50.0 },
      { metric: 'Urgency Score', current: artUrgencyScore, threshold: 50.0 }
    ];
  }, [ptvCoverageD95, weightLossPct, bladderShiftPct, artUrgencyScore]);

  const report: ClinicalReport = {
    title: "Adaptive Radiotherapy (ART) Daily Re-planning Trigger Evaluation Report",
    toolName: "ARTTriggerAssistant",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Treatment Site", value: treatmentSite },
      { label: "Weight Loss", value: `${weightLossPct}%` },
      { label: "Bladder/Organ Volume Shift", value: `${bladderShiftPct}%` },
      { label: "PTV D95 Coverage", value: `${ptvCoverageD95}%` },
      { label: "OAR Overdose Risk", value: oarOverdoseRisk ? 'Yes' : 'No' }
    ],
    results: [
      { label: "ART Urgency Score", value: `${artUrgencyScore} / 100` },
      { label: "Decision Status", value: decisionLevel.status },
      { label: "Recommended Action", value: decisionLevel.action }
    ],
    interpretation: `ART trigger evaluation for ${treatmentSite}: Urgency score is ${artUrgencyScore}/100. Status: ${decisionLevel.status}. Action: ${decisionLevel.action}`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-xs mb-2">
            <RefreshCw className="w-3.5 h-3.5" /> Adaptive Radiotherapy Suite
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Adaptive Radiotherapy (ART) Daily Re-planning Trigger &amp; Decision Support
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Quantitative anatomical variance detector, PTV coverage degradation tracker, online vs offline decision matrix, and QA checklists.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setTreatmentSite('Head & Neck'); setWeightLossPct(6.5); setBladderShiftPct(35.0); setPtvCoverageD95(93.5); setOarOverdoseRisk(false); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] overflow-x-auto">
        {[
          { id: 'evaluator', label: 'Daily Trigger Evaluator', icon: <Activity className="w-4 h-4" /> },
          { id: 'protocols', label: 'Site-Specific Protocols', icon: <BookOpen className="w-4 h-4" /> },
          { id: 'matrix', label: 'Online vs Offline Matrix', icon: <Zap className="w-4 h-4" /> },
          { id: 'checklist', label: 'ART Workflow Checklist', icon: <CheckCircle2 className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: EVALUATOR */}
      {activeTab === 'evaluator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" /> Anatomical &amp; Dosimetric Inputs
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1.5">Primary Treatment Site</label>
                <select 
                  value={treatmentSite} 
                  onChange={(e) => setTreatmentSite(e.target.value)} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value="Head & Neck">Head &amp; Neck (Weight Loss / Parotid)</option>
                  <option value="Bladder">Bladder (Organ Filling)</option>
                  <option value="Prostate SBRT">Prostate SBRT (Motion / Rectum)</option>
                  <option value="Lung / Thorax">Lung / Thorax (Tumor Shrinkage)</option>
                  <option value="Cervix / Gyn">Cervix / Gyn (Uterine Motion)</option>
                </select>
              </div>

              {treatmentSite === 'Head & Neck' && (
                <div>
                  <div className="flex justify-between font-medium text-text-primary mb-1.5">
                    <span>Patient Weight Loss (%):</span>
                    <span className="font-mono text-emerald-600 font-bold">{weightLossPct}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="15" 
                    step="0.5" 
                    value={weightLossPct} 
                    onChange={(e) => setWeightLossPct(Number(e.target.value))} 
                    className="w-full accent-emerald-600 cursor-pointer" 
                  />
                </div>
              )}

              {(treatmentSite === 'Bladder' || treatmentSite === 'Cervix / Gyn') && (
                <div>
                  <div className="flex justify-between font-medium text-text-primary mb-1.5">
                    <span>Organ Volume Shift (%):</span>
                    <span className="font-mono text-emerald-600 font-bold">{bladderShiftPct}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    step="5" 
                    value={bladderShiftPct} 
                    onChange={(e) => setBladderShiftPct(Number(e.target.value))} 
                    className="w-full accent-emerald-600 cursor-pointer" 
                  />
                </div>
              )}

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Current PTV D95 Coverage (%):</span>
                  <span className="font-mono text-emerald-600 font-bold">{ptvCoverageD95}%</span>
                </div>
                <input 
                  type="range" 
                  min="80.0" 
                  max="100.0" 
                  step="0.5" 
                  value={ptvCoverageD95} 
                  onChange={(e) => setPtvCoverageD95(Number(e.target.value))} 
                  className="w-full accent-emerald-600 cursor-pointer" 
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)]">
                <span className="font-medium text-text-primary">OAR Tolerance Exceeded?</span>
                <input 
                  type="checkbox" 
                  checked={oarOverdoseRisk} 
                  onChange={(e) => setOarOverdoseRisk(e.target.checked)} 
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer" 
                />
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${decisionLevel.color}`}>
              <div className="font-bold flex items-center gap-1.5">
                <Shield className="w-4 h-4" /> ART Urgency Score: {artUrgencyScore}/100
              </div>
              <div className="text-sm font-black font-mono">
                {decisionLevel.status}
              </div>
              <p className="text-[11px] leading-relaxed">
                {decisionLevel.action}
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" /> Anatomical &amp; Dosimetric Variance vs Thresholds
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold dark:bg-emerald-950/40 dark:text-emerald-300">
                Score: {artUrgencyScore}
              </span>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="artGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="metric" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="current" name="Current Value" stroke="#10b981" strokeWidth={3} fill="url(#artGrad)" />
                  <Area type="monotone" dataKey="threshold" name="Action Threshold" stroke="#f43f5e" strokeWidth={2} fill="transparent" strokeDasharray="3 3" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs space-y-1.5">
              <span className="font-bold text-text-primary block">Clinical Recommendation Summary</span>
              <p className="text-text-secondary leading-relaxed">
                Adaptive radiotherapy decision-making balances daily anatomical changes against resource utilization. When target coverage drops below 95% or organ-at-risk dose limits are breached, re-planning prevents geometric misses and excessive normal tissue toxicity.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROTOCOLS */}
      {activeTab === 'protocols' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Site-Specific Adaptive Radiotherapy Trigger Thresholds</h3>
            <p className="text-xs text-text-muted mt-0.5">Clinical standards for identifying when anatomical shifts necessitate re-planning across major tumor sites.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Tumor Site</th>
                  <th className="pb-3">Key Anatomical Metric</th>
                  <th className="pb-3">Action Threshold</th>
                  <th className="pb-3">Recommended Modality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {SITE_THRESHOLDS.map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.site}</td>
                    <td className="py-3 font-medium text-text-secondary">{row.keyMetric}</td>
                    <td className="py-3 font-mono text-emerald-600 font-bold">{row.actionLevel}</td>
                    <td className="py-3 text-text-secondary">{row.modality}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ONLINE VS OFFLINE MATRIX */}
      {activeTab === 'matrix' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Online vs. Offline Adaptive Radiotherapy Comparison</h3>
            <p className="text-xs text-text-muted mt-0.5">Comparing couch-time adaptation with library-of-plans offline workflows.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm">
                <Zap className="w-4 h-4" /> Online ART (e.g., Ethos, MR-Linac)
              </div>
              <ul className="space-y-2 text-text-secondary">
                <li>• <strong>Timing:</strong> Performed daily while patient is on treatment couch (~15-25 min session).</li>
                <li>• <strong>Strengths:</strong> Accounts for random daily organ motion, bladder/rectum filling, and immediate anatomical shifts.</li>
                <li>• <strong>Limitations:</strong> High machine time, rigorous online physician/physics review required per fraction.</li>
              </ul>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-purple-600 font-bold text-sm">
                <Layers className="w-4 h-4" /> Offline ART (Plan of the Day / Re-sim)
              </div>
              <ul className="space-y-2 text-text-secondary">
                <li>• <strong>Timing:</strong> Performed between fractions based on systematic trends (e.g. weight loss at Wk 3).</li>
                <li>• <strong>Strengths:</strong> Standard QA protocols, less time pressure on treatment machine, excellent for H&amp;N and bladder libraries.</li>
                <li>• <strong>Limitations:</strong> Does not correct for random daily organ motion occurring on treatment day.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CHECKLIST */}
      {activeTab === 'checklist' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Adaptive Radiotherapy Quality Assurance (QA) Checklist</h3>
            <p className="text-xs text-text-muted mt-0.5">Essential steps for safe execution and verification of an adaptive re-plan.</p>
          </div>

          <div className="space-y-3 text-xs">
            {[
              "Verify daily CBCT image quality and registration accuracy (ROI alignment).",
              "Validate Deformable Image Registration (DIR) contours for target and OAR structures.",
              "Review accumulated dose distribution across completed fractions.",
              "Perform independent physics secondary dose calculation on the adapted plan.",
              "Check patient-specific QA or Mobius/ RadCalc verification before beam delivery.",
              "Obtain dual physician sign-off for online adapted plan modification."
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3.5 bg-bg-secondary border border-[var(--border-color)] rounded-xl">
                <input type="checkbox" className="w-4 h-4 accent-emerald-600 rounded cursor-pointer" />
                <span className="font-medium text-text-primary">{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
