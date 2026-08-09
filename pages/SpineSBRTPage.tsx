import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Sliders, RotateCcw, Activity, AlertTriangle, BookOpen, Calculator, Layers, CheckCircle2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Spine SBRT Tolerances",
    emoji: "🦴",
    accent: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.1)",
    border: "rgba(56, 189, 248, 0.2)",
    rows: [
      { k: "Bilsky ESCC Grade", v: "0 (bone only) to 3 (complete block)", mono: true },
      { k: "Sahgal 1-Fx Limit", v: "14.0 Gy (max 0.1cc)", mono: true },
      { k: "Sahgal 3-Fx Limit", v: "18.3 Gy (max 0.1cc)", mono: true },
      { k: "Sahgal 5-Fx Limit", v: "23.0 Gy (max 0.1cc)", mono: true },
      { k: "PRV Margin", v: "1-2 mm volumetric expansion", mono: false },
      { k: "Re-irradiation", v: "Min 4-6 months interval; cumulative BED < 120 Gy2", mono: true }
    ]
  },
  {
    title: "Bilsky Grading (ESCC)",
    emoji: "⚡",
    accent: "#0284c7",
    bg: "rgba(2, 132, 199, 0.1)",
    border: "rgba(2, 132, 199, 0.2)",
    rows: [
      { k: "Grade 0", v: "Bone only, no canal compromise", mono: true },
      { k: "Grade 1", v: "Indentation, no cord deformation", mono: true },
      { k: "Grade 2", v: "Cord compression, CSF visible", mono: true },
      { k: "Grade 3", v: "Complete CSF block, severe compression", mono: true }
    ]
  }
];

const BILSKY_CLASSIFICATIONS = [
  { grade: "Grade 0", title: "Bone Only", desc: "Tumor involves bone without encroachment on the epidural space." },
  { grade: "Grade 1", title: "Indentation", desc: "Epidural extension without significant spinal cord compression (subdivided into 1a, 1b, 1c)." },
  { grade: "Grade 2", title: "Compression (CSF Visible)", desc: "Spinal cord compression present, but cerebrospinal fluid is still visible around the cord." },
  { grade: "Grade 3", title: "Complete Block", desc: "Spinal cord compression with complete obliteration of CSF space; spinal cord severely deformed." }
];

export default function SpineSBRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'analyzer' | 'bilsky' | 'reirradiation' | 'guidelines'>('analyzer');
  
  // Analyzer state
  const [fractions, setFractions] = useState<number>(3);
  const [maxDose, setMaxDose] = useState<number>(18.0); // Gy (0.1cc PRV max)
  const [priorDoseEQD2, setPriorDoseEQD2] = useState<number>(0); // Gy

  // Sahgal tolerance table
  const toleranceDose = fractions === 1 ? 14.0 : fractions === 2 ? 16.5 : fractions === 3 ? 18.3 : fractions === 4 ? 20.9 : 23.0;
  const isSafe = maxDose <= toleranceDose;

  // Re-irradiation cumulative estimation (assuming alpha/beta = 2 for spinal cord)
  const currentBED2 = maxDose * (1 + maxDose / (2 * fractions));
  const totalCumulativeBED2 = priorDoseEQD2 + currentBED2;
  const isReirradSafe = totalCumulativeBED2 <= 120; // typical 120 Gy2 safe cumulative threshold

  const chartData = useMemo(() => {
    const data = [];
    for (let f = 1; f <= 5; f++) {
      const tol = f === 1 ? 14.0 : f === 2 ? 16.5 : f === 3 ? 18.3 : f === 4 ? 20.9 : 23.0;
      data.push({
        fractions: `${f}-Fx`,
        tolerance: tol,
        proposed: f === fractions ? maxDose : tol * 0.85
      });
    }
    return data;
  }, [fractions, maxDose]);

  const report: ClinicalReport = {
    title: "Spine SBRT Bilateral Cord Tolerance & Re-irradiation Report",
    toolName: "SpineSBRTAnalyzer",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Fractionation Schedule", value: `${fractions} Fractions` },
      { label: "Proposed Max Cord/PRV Dose (0.1cc)", value: `${maxDose} Gy` },
      { label: "Sahgal Protocol Limit", value: `${toleranceDose} Gy` },
      { label: "Prior Spine RT (EQD2)", value: `${priorDoseEQD2} Gy` }
    ],
    results: [
      { label: "Primary Constraint Status", value: isSafe ? 'PASS (Within safe spinal cord tolerance)' : 'EXCEEDS TOLERANCE (Risk of myelopathy)' },
      { label: "Cumulative BED2 (α/beta=2)", value: `${totalCumulativeBED2.toFixed(1)} Gy² (${isReirradSafe ? 'Safe Cumulative' : 'High Re-irradiation Risk'})` }
    ],
    interpretation: `Spine SBRT evaluation for ${fractions}-fraction schedule with proposed max dose of ${maxDose} Gy compared against Sahgal tolerance limit of ${toleranceDose} Gy. Cumulative BED2 is ${totalCumulativeBED2.toFixed(1)} Gy². Status: ${isSafe && isReirradSafe ? 'SAFE' : 'EXCEEDS THRESHOLD'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold text-xs mb-2">
            <Shield className="w-3.5 h-3.5" /> Sahgal / AAPM TG-101 Guidelines
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Spine SBRT Bilateral Cord Tolerance Analyzer
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Spinal cord PRV cumulative dose constraint checking, Bilsky ESCC grading, and re-irradiation evaluation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setFractions(3); setMaxDose(18.0); setPriorDoseEQD2(0); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] max-w-2xl">
        {[
          { id: 'analyzer', label: 'Cord Tolerance Analyzer', icon: <Activity className="w-4 h-4" /> },
          { id: 'bilsky', label: 'Bilsky ESCC Classification', icon: <BookOpen className="w-4 h-4" /> },
          { id: 'reirradiation', label: 'Re-irradiation Calculator', icon: <Calculator className="w-4 h-4" /> },
          { id: 'guidelines', label: 'Protocol Guidelines', icon: <Layers className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: ANALYZER */}
      {activeTab === 'analyzer' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-600" /> SBRT Fractionation &amp; Dose
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1.5">Fractionation Schedule</label>
                <select 
                  value={fractions} 
                  onChange={(e) => setFractions(Number(e.target.value))} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value={1}>1 Fraction (Sahgal Limit: 14.0 Gy)</option>
                  <option value={2}>2 Fractions (Sahgal Limit: 16.5 Gy)</option>
                  <option value={3}>3 Fractions (Sahgal Limit: 18.3 Gy)</option>
                  <option value={4}>4 Fractions (Sahgal Limit: 20.9 Gy)</option>
                  <option value={5}>5 Fractions (Sahgal Limit: 23.0 Gy)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Proposed Max Cord/PRV (0.1cc):</span>
                  <span className="font-mono text-sky-600 font-bold">{maxDose} Gy</span>
                </div>
                <input 
                  type="range" 
                  min="8" 
                  max="30" 
                  step="0.5" 
                  value={maxDose} 
                  onChange={(e) => setMaxDose(Number(e.target.value))} 
                  className="w-full accent-sky-600 cursor-pointer" 
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Prior Spine RT (EQD2 @ α/β=2):</span>
                  <span className="font-mono text-sky-600 font-bold">{priorDoseEQD2} Gy</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="60" 
                  step="2" 
                  value={priorDoseEQD2} 
                  onChange={(e) => setPriorDoseEQD2(Number(e.target.value))} 
                  className="w-full accent-sky-600 cursor-pointer" 
                />
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${isSafe && isReirradSafe ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-200' : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-200'}`}>
              <div className="font-bold flex items-center gap-1.5">
                {isSafe && isReirradSafe ? <Shield className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                Constraint Status Evaluation
              </div>
              <div className="text-sm font-black font-mono">
                {isSafe && isReirradSafe ? 'PASS (Within Safe Limits)' : 'EXCEEDS TOLERANCE THRESHOLD'}
              </div>
              <p className="text-[11px] leading-relaxed">
                Sahgal limit for {fractions}-Fx is {toleranceDose} Gy (max 0.1cc). Cumulative BED2 is {totalCumulativeBED2.toFixed(1)} Gy².
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-600" /> Spinal Cord Tolerance Curve (Sahgal / AAPM TG-101)
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 font-bold dark:bg-sky-950/40 dark:text-sky-300">
                Limit: {toleranceDose} Gy
              </span>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="spineGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="fractions" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[10, 30]} tickFormatter={(v) => `${v} Gy`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="tolerance" name="Sahgal Tolerance Limit (Gy)" stroke="#0284c7" strokeWidth={3} fill="url(#spineGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-text-muted italic text-center">
              Constraints apply to the spinal cord absolute point max (0.1cc) with a 1-2 mm PRV expansion depending on immobilization and image guidance accuracy.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: BILSKY */}
      {activeTab === 'bilsky' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Bilsky Epidural Spinal Cord Compression (ESCC) Scale</h3>
            <p className="text-xs text-text-muted mt-0.5">Standardized classification for epidural disease extent, guiding surgical decompression vs. upfront Spine SBRT.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {BILSKY_CLASSIFICATIONS.map((b, i) => (
              <div key={i} className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-sky-600 bg-sky-50 dark:bg-sky-950/40 px-2.5 py-1 rounded-full">{b.grade}</span>
                  <span className="text-xs font-bold text-text-primary">{b.title}</span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed pt-1">{b.desc}</p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 dark:bg-sky-950/30 dark:border-sky-900/50 text-xs text-sky-900 dark:text-sky-200 space-y-1">
            <span className="font-bold block">Clinical Decision Rule:</span>
            <p>Grade 0-1c are generally excellent candidates for definitive upfront Spine SBRT. Grade 2-3 with mechanical instability or acute neurological deficit frequently require surgical separation surgery prior to high-dose hypofractionation.</p>
          </div>
        </div>
      )}

      {/* TAB 3: REIRRADIATION */}
      {activeTab === 'reirradiation' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Spine Re-Irradiation Calculator &amp; Cumulative BED</h3>
            <p className="text-xs text-text-muted mt-0.5">Estimate cumulative Biologically Effective Dose (α/β = 2 Gy) for prior conventional RT and salvage SBRT.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-4 bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6">
              <h4 className="font-bold text-text-primary text-sm">Re-irradiation Parameters</h4>
              <div>
                <label className="font-medium text-text-primary block mb-1">Prior Course BED2 (Gy²): <span className="font-mono font-bold text-sky-600">{priorDoseEQD2} Gy²</span></label>
                <input type="range" min="0" max="80" step="2" value={priorDoseEQD2} onChange={(e) => setPriorDoseEQD2(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1">Salvage SBRT Proposed Dose ({fractions}-Fx): <span className="font-mono font-bold text-sky-600">{maxDose} Gy</span></label>
                <input type="range" min="10" max="30" step="0.5" value={maxDose} onChange={(e) => setMaxDose(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
              </div>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="text-[10px] font-black uppercase tracking-wider text-text-muted block">Cumulative Toxicity Output</span>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Salvage SBRT BED2:</span>
                  <span className="font-mono font-bold text-text-primary">{currentBED2.toFixed(1)} Gy²</span>
                </div>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Total Cumulative BED2:</span>
                  <span className="font-mono font-bold text-text-primary">{totalCumulativeBED2.toFixed(1)} Gy²</span>
                </div>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Safe Threshold (&lt; 120 Gy²):</span>
                  <span className={`font-mono font-bold ${isReirradSafe ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {isReirradSafe ? 'Within Safe Limits' : 'High Myelopathy Risk'}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-text-muted italic">
                A minimum interval of 4-6 months is strongly recommended between courses to allow sublethal spinal cord cellular repair.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GUIDELINES */}
      {activeTab === 'guidelines' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Spine SBRT Technical &amp; Delivery Guidelines</h3>
            <p className="text-xs text-text-muted mt-0.5">Key quality assurance and contouring principles for high-precision spine radiosurgery.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/50 text-sky-600 flex items-center justify-center font-bold">1</div>
              <h4 className="font-bold text-text-primary text-sm">Target &amp; PRV Definition</h4>
              <p className="text-text-secondary leading-relaxed">
                GTV includes gross tumor in bone and epidural space. CTV includes the entire involved vertebral body plus adjacent uninvolved bone at risk. Spinal cord PRV is generated with a 1-2 mm margin.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/50 text-sky-600 flex items-center justify-center font-bold">2</div>
              <h4 className="font-bold text-text-primary text-sm">Dose Gradient &amp; Falloff</h4>
              <p className="text-text-secondary leading-relaxed">
                Steep dose gradients are mandatory to protect the anterior spinal cord PRV. High conformity indices are required to achieve 100% prescription to PTV while restricting cord point max strictly.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/50 text-sky-600 flex items-center justify-center font-bold">3</div>
              <h4 className="font-bold text-text-primary text-sm">Image Guidance (IGRT)</h4>
              <p className="text-text-secondary leading-relaxed">
                Cone-beam CT (CBCT) prior to every fraction with 6-DOF robotic couch corrections is mandatory to ensure sub-millimeter setup accuracy for adjacent spinal cord protection.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

