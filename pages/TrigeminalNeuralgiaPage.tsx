import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Sliders, Shield, RotateCcw, Activity, AlertTriangle, CheckCircle2, Target, BookOpen, Stethoscope, FileText, Award } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Trigeminal Neuralgia SRS Dosimetry",
    emoji: "⚡",
    accent: "#ec4899",
    bg: "rgba(236, 72, 153, 0.1)",
    border: "rgba(236, 72, 153, 0.2)",
    rows: [
      { k: "Prescription Dose", v: "70 - 90 Gy (Typically 75-80 Gy) to 100% isocenter", mono: true },
      { k: "Collimator Size", v: "4 mm cone / collimator focused on cisternal portion", mono: true },
      { k: "Isocenter Distance", v: "2 - 4 mm anterior to the pons / brainstem border", mono: true },
      { k: "Brainstem D_max", v: "< 12.0 Gy strict constraint", mono: true }
    ]
  },
  {
    title: "Clinical Outcomes & BNI Scale",
    emoji: "🎯",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "Initial Pain Relief", v: "85 - 95% of patients achieve BNI Grade I-III", mono: false },
      { k: "Median Latency", v: "7 - 14 days post-SRS for pain reduction", mono: true },
      { k: "Facial Numbness", v: "10 - 20% mild facial hypoesthesia (BNI Grade II-III)", mono: false },
      { k: "Recurrence Rate", v: "25 - 30% at 3-5 years; repeat SRS feasible", mono: false }
    ]
  }
];

const BNI_PAIN_TABLE = [
  { grade: "Grade I", description: "No pain, no medication", clinicalMeaning: "Complete pain relief and freedom from all medications." },
  { grade: "Grade II", description: "Occasional pain, no medication required", clinicalMeaning: "Excellent response; mild sporadic twinges." },
  { grade: "Grade III", description: "Some pain, adequately controlled with medication", clinicalMeaning: "Good response; pain managed with reduced doses." },
  { grade: "Grade IV", description: "Some pain, not adequately controlled with medication", clinicalMeaning: "Partial response; requires further intervention." },
  { grade: "Grade V", description: "Severe pain / no pain relief", clinicalMeaning: "Treatment failure; consider repeat SRS or microvascular decompression." }
];

const BNI_NUMBNESS_TABLE = [
  { grade: "Grade I", description: "No facial numbness", clinicalMeaning: "Normal sensory examination." },
  { grade: "Grade II", description: "Mild facial numbness (not bothersome)", clinicalMeaning: "Asymptomatic or unnoticed by patient during daily life." },
  { grade: "Grade III", description: "Moderate facial numbness (somewhat bothersome)", clinicalMeaning: "Noticeable hypoesthesia, not requiring medication." },
  { grade: "Grade IV", description: "Severe facial numbness (very bothersome)", clinicalMeaning: "Significant dysesthesia or troublesome numbness requiring management." }
];

export default function TrigeminalNeuralgiaPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculator' | 'bni' | 'technique' | 'outcomes'>('calculator');

  const [prescriptionDose, setPrescriptionDose] = useState<number>(80.0); // Gy
  const [brainstemDose, setBrainstemDose] = useState<number>(10.0); // Gy
  const [targetDistanceMm, setTargetDistanceMm] = useState<number>(3.0); // mm from brainstem
  const [isRepeatSRS, setIsRepeatSRS] = useState<boolean>(false);

  // Pain relief probability and numbness risk calculations
  const painReliefProb = useMemo(() => {
    let prob = 70 + (prescriptionDose - 70) * 1.8;
    if (isRepeatSRS) prob *= 0.85;
    return Math.min(98.0, Math.max(50.0, Number(prob.toFixed(1))));
  }, [prescriptionDose, isRepeatSRS]);

  const numbnessRisk = useMemo(() => {
    let risk = 5 + (prescriptionDose - 70) * 1.5;
    if (targetDistanceMm < 2.0) risk *= 1.4;
    if (isRepeatSRS) risk *= 1.8;
    return Math.min(60.0, Math.max(2.0, Number(risk.toFixed(1))));
  }, [prescriptionDose, targetDistanceMm, isRepeatSRS]);

  const isSafeBrainstem = brainstemDose <= 12.0;

  const chartData = useMemo(() => {
    const data = [];
    for (let d = 70; d <= 90; d += 2) {
      data.push({
        dose: d,
        painRelief: Math.min(98, Number((70 + (d - 70) * 1.8).toFixed(1))),
        numbness: Math.min(60, Number((5 + (d - 70) * 1.5).toFixed(1)))
      });
    }
    return data;
  }, []);

  const report: ClinicalReport = {
    title: "Trigeminal Neuralgia Stereotactic Radiosurgery (SRS) Clinical Report",
    toolName: "TrigeminalSRSPlanner",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Prescription Dose", value: `${prescriptionDose} Gy (100% Isocenter)` },
      { label: "Brainstem D_max", value: `${brainstemDose} Gy` },
      { label: "Isocenter Distance from Pons", value: `${targetDistanceMm} mm` },
      { label: "Procedure Type", value: isRepeatSRS ? 'Repeat SRS (Re-irradiation)' : 'Primary SRS' }
    ],
    results: [
      { label: "Estimated Initial Pain Relief (BNI I-III)", value: `${painReliefProb}%` },
      { label: "Estimated Facial Numbness Risk", value: `${numbnessRisk}%` },
      { label: "Brainstem Safety Status", value: isSafeBrainstem ? 'PASS (D_max <= 12 Gy)' : 'WARNING (Exceeds 12 Gy limit)' }
    ],
    interpretation: `Trigeminal neuralgia SRS evaluated at ${prescriptionDose} Gy with target positioned ${targetDistanceMm}mm from the brainstem. Estimated pain relief probability is ${painReliefProb}% with a facial numbness risk of ${numbnessRisk}%. Brainstem status: ${isSafeBrainstem ? 'SAFE' : 'ELEVATED RISK'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-50 text-pink-700 font-semibold text-xs mb-2">
            <Zap className="w-3.5 h-3.5" /> Gamma Knife &amp; Linac SRS
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Trigeminal Neuralgia SRS Dosing &amp; Outcomes Suite
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Optimizing 70–90 Gy prescription dose, 4mm isocenter placement in the cisternal nerve root, BNI pain/numbness scoring, and brainstem sparing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setPrescriptionDose(80.0); setBrainstemDose(10.0); setTargetDistanceMm(3.0); setIsRepeatSRS(false); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] max-w-2xl">
        {[
          { id: 'calculator', label: 'Dose & Numbness Calculator', icon: <Activity className="w-4 h-4" /> },
          { id: 'bni', label: 'BNI Pain & Numbness Scales', icon: <Award className="w-4 h-4" /> },
          { id: 'technique', label: 'Targeting & Technique', icon: <Target className="w-4 h-4" /> },
          { id: 'outcomes', label: 'Outcomes & Re-irradiation', icon: <BookOpen className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-pink-600" /> Dosimetric &amp; Anatomical Parameters
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Prescription Dose (100% Isocenter):</span>
                  <span className="font-mono text-pink-600 font-bold">{prescriptionDose} Gy</span>
                </div>
                <input 
                  type="range" 
                  min="70.0" 
                  max="90.0" 
                  step="1.0" 
                  value={prescriptionDose} 
                  onChange={(e) => setPrescriptionDose(Number(e.target.value))} 
                  className="w-full accent-pink-600 cursor-pointer" 
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Brainstem Maximum Dose (D_max):</span>
                  <span className="font-mono text-pink-600 font-bold">{brainstemDose} Gy</span>
                </div>
                <input 
                  type="range" 
                  min="6.0" 
                  max="16.0" 
                  step="0.5" 
                  value={brainstemDose} 
                  onChange={(e) => setBrainstemDose(Number(e.target.value))} 
                  className="w-full accent-pink-600 cursor-pointer" 
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Isocenter Distance from Pons:</span>
                  <span className="font-mono text-pink-600 font-bold">{targetDistanceMm} mm</span>
                </div>
                <input 
                  type="range" 
                  min="1.0" 
                  max="6.0" 
                  step="0.5" 
                  value={targetDistanceMm} 
                  onChange={(e) => setTargetDistanceMm(Number(e.target.value))} 
                  className="w-full accent-pink-600 cursor-pointer" 
                />
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1.5">Procedure Type</label>
                <select 
                  value={isRepeatSRS ? 'repeat' : 'primary'} 
                  onChange={(e) => setIsRepeatSRS(e.target.value === 'repeat')} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value="primary">Primary SRS (Naïve Nerve)</option>
                  <option value="repeat">Repeat SRS (Recurrent TN)</option>
                </select>
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${isSafeBrainstem ? 'bg-pink-50 border-pink-200 text-pink-900 dark:bg-pink-950/30 dark:border-pink-900/50 dark:text-pink-200' : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-200'}`}>
              <div className="font-bold flex items-center gap-1.5">
                {isSafeBrainstem ? <Shield className="w-4 h-4 text-pink-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                Brainstem Safety Check
              </div>
              <div className="text-sm font-black font-mono">
                {isSafeBrainstem ? `PASS (${brainstemDose} Gy <= 12 Gy)` : `WARN (${brainstemDose} Gy exceeds 12 Gy limit)`}
              </div>
              <p className="text-[11px] leading-relaxed">
                {isSafeBrainstem ? 'Brainstem maximum point dose is within safe radiation tolerance.' : 'Exceeding 12 Gy brainstem limit significantly increases risk of brainstem necrosis or cranial neuropathy.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-pink-600" /> Pain Relief vs. Facial Numbness Risk by Prescription Dose
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-pink-50 text-pink-700 font-bold dark:bg-pink-950/40 dark:text-pink-300">
                Pain Relief: {painReliefProb}% | Numbness: {numbnessRisk}%
              </span>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="painGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ec4899" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#ec4899" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="dose" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} Gy`} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="painRelief" name="Pain Relief Probability (%)" stroke="#ec4899" strokeWidth={3} fill="url(#painGrad)" />
                  <Area type="monotone" dataKey="numbness" name="Facial Numbness Risk (%)" stroke="#f43f5e" strokeWidth={2} fill="#f43f5e" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs space-y-1.5">
              <span className="font-bold text-text-primary block">Clinical Trade-off in Trigeminal Neuralgia SRS</span>
              <p className="text-text-secondary leading-relaxed">
                Prescribing 80 Gy to the cisternal segment of CN V provides optimal balance between high initial pain relief (&gt;85%) and acceptable mild facial numbness risk (&lt;20%). Doses above 85 Gy increase pain control durability but significantly raise the incidence of bothersome facial hypoesthesia.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BNI SCALES */}
      {activeTab === 'bni' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
            <div>
              <h3 className="text-lg font-bold text-text-primary">Barrow Neurological Institute (BNI) Pain Scale</h3>
              <p className="text-xs text-text-muted mt-0.5">Standardized clinical grading scale for trigeminal neuralgia pain outcomes post-radiosurgery.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                    <th className="pb-3">BNI Grade</th>
                    <th className="pb-3">Pain Status</th>
                    <th className="pb-3">Clinical Meaning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {BNI_PAIN_TABLE.map((row, idx) => (
                    <tr key={idx} className="hover:bg-bg-secondary/50">
                      <td className="py-3 font-bold text-pink-600 font-mono">{row.grade}</td>
                      <td className="py-3 font-medium text-text-primary">{row.description}</td>
                      <td className="py-3 text-text-secondary">{row.clinicalMeaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
            <div>
              <h3 className="text-lg font-bold text-text-primary">Barrow Neurological Institute (BNI) Facial Numbness Scale</h3>
              <p className="text-xs text-text-muted mt-0.5">Grading scale for radiation-induced facial hypoesthesia or dysesthesia.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                    <th className="pb-3">BNI Numbness Grade</th>
                    <th className="pb-3">Description</th>
                    <th className="pb-3">Clinical Assessment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {BNI_NUMBNESS_TABLE.map((row, idx) => (
                    <tr key={idx} className="hover:bg-bg-secondary/50">
                      <td className="py-3 font-bold text-purple-600 font-mono">{row.grade}</td>
                      <td className="py-3 font-medium text-text-primary">{row.description}</td>
                      <td className="py-3 text-text-secondary">{row.clinicalMeaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TECHNIQUE */}
      {activeTab === 'technique' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Targeting &amp; Simulation Technique Guidelines</h3>
            <p className="text-xs text-text-muted mt-0.5">MRI-CT fusion protocols and isocenter placement standards for trigeminal radiosurgery.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-950/50 text-pink-600 flex items-center justify-center font-bold">1</div>
              <h4 className="font-bold text-text-primary text-sm">High-Resolution MRI (FIESTA / CISS)</h4>
              <p className="text-text-secondary leading-relaxed">
                Thin-slice (1 mm) constructive interference in steady state (CISS) or fast imaging employing steady-state acquisition (FIESTA) MRI sequences are mandatory to visualize the cisternal segment of CN V and adjacent neurovascular conflicts.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-950/50 text-pink-600 flex items-center justify-center font-bold">2</div>
              <h4 className="font-bold text-text-primary text-sm">Isocenter Placement (2-4 mm from Pons)</h4>
              <p className="text-text-secondary leading-relaxed">
                The 4 mm collimator isocenter is typically placed on the cisternal portion of the trigeminal nerve approximately 2 to 4 mm anterior to the junction of the nerve with the pons, avoiding excessive brainstem dose.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-950/50 text-pink-600 flex items-center justify-center font-bold">3</div>
              <h4 className="font-bold text-text-primary text-sm">Frame Fixation &amp; Quality Assurance</h4>
              <p className="text-text-secondary leading-relaxed">
                Rigid stereotactic frame fixation (or frameless mask-based systems with high-precision optical tracking) ensures sub-millimeter targeting accuracy required for this small intracranial target.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: OUTCOMES */}
      {activeTab === 'outcomes' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Clinical Outcomes &amp; Management of Recurrence</h3>
            <p className="text-xs text-text-muted mt-0.5">Long-term pain control expectations and considerations for repeat radiosurgery.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <h4 className="font-bold text-text-primary text-sm">Pain Latency &amp; Durability</h4>
              <p className="text-text-secondary leading-relaxed">
                Patients typically experience pain relief latency ranging from 7 days to 2 weeks post-SRS, with gradual tapering of carbamazepine or oxcarbazepine. Long-term durability shows ~70% pain relief at 5 years.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <h4 className="font-bold text-text-primary text-sm">Repeat SRS (Re-irradiation)</h4>
              <p className="text-text-secondary leading-relaxed">
                For patients with recurrent trigeminal neuralgia after initial successful SRS, repeat radiosurgery (typically 50-70 Gy to a slightly more distal nerve segment) provides salvage pain relief in 70-80% of cases, with careful cumulative brainstem dose evaluation.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
