import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Sliders, Shield, RotateCcw, Target, BookOpen, Calculator, Layers, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Prostate SBRT & Rectal Spacers",
    emoji: "🛡️",
    accent: "#8b5cf6",
    bg: "rgba(139, 92, 246, 0.1)",
    border: "rgba(139, 92, 246, 0.2)",
    rows: [
      { k: "SpaceOAR Hydrogel", v: "Creates ~10-15 mm separation between prostate and rectum", mono: true },
      { k: "Rectal V36 Gy", v: "Reduced by > 75% with spacer deployment", mono: true },
      { k: "Rectal V50 Gy", v: "Typically < 5cc with spacer", mono: false },
      { k: "Prostate SBRT Dose", v: "36.25 Gy to 40 Gy in 5 fractions", mono: true }
    ]
  },
  {
    title: "Key Organ Constraints",
    emoji: "🎯",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "Rectal Wall V32", v: "< 50%", mono: true },
      { k: "Rectal Wall V36", v: "< 20% (Goal < 10%)", mono: true },
      { k: "Bladder V37", v: "< 35%", mono: true },
      { k: "Penile Bulb Mean", v: "< 20 Gy", mono: true }
    ]
  }
];

const PROSTATE_CONSTRAINTS_TABLE = [
  { organ: "Rectal Wall V36 (Gy)", limitNoSpacer: "< 35%", limitSpacer: "< 10%", clinicalSignificance: "Primary predictor of acute and chronic rectal bleeding/proctitis." },
  { organ: "Rectal Wall V40 (Gy)", limitNoSpacer: "< 15%", limitSpacer: "< 3%", clinicalSignificance: "High-dose rectal volume limit to prevent ulceration and stricture." },
  { organ: "Bladder Neck V37 (Gy)", limitNoSpacer: "< 35%", limitSpacer: "< 35%", clinicalSignificance: "Prevents severe urinary frequency, dysuria, and retention." },
  { organ: "Penile Bulb Mean", limitNoSpacer: "< 20.0 Gy", limitSpacer: "< 15.0 Gy", clinicalSignificance: "Preserves erectile function preservation post-SBRT." },
  { organ: "Femoral Heads Max", limitNoSpacer: "< 25.0 Gy", limitSpacer: "< 25.0 Gy", clinicalSignificance: "Prevents femoral neck osteoradionecrosis or insufficiency fracture." }
];

export default function ProstateSBRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'modulator' | 'constraints' | 'bed' | 'guidelines'>('modulator');

  const [hasSpacer, setHasSpacer] = useState<boolean>(true);
  const [spacerGapMm, setSpacerGapMm] = useState<number>(12); // mm separation
  const [prescriptionDose, setPrescriptionDose] = useState<number>(40.0); // Gy in 5 fx
  const [fractions, setFractions] = useState<number>(5);

  // Rectal V36 calculation based on spacer gap
  const rectalV36 = useMemo(() => {
    if (!hasSpacer) return 18.5;
    // greater gap = lower V36
    const base = 15.0;
    const reduction = spacerGapMm * 0.9;
    return Math.max(1.5, Number((base - reduction).toFixed(1)));
  }, [hasSpacer, spacerGapMm]);

  const isSafe = rectalV36 <= 15.0;

  // BED3 calculation (alpha/beta = 3 for late rectal mucosa)
  const bed3 = useMemo(() => {
    const dosePerFx = prescriptionDose / fractions;
    return prescriptionDose * (1 + dosePerFx / 3);
  }, [prescriptionDose, fractions]);

  const chartData = useMemo(() => {
    return [
      { metric: 'Rectal V20 (%)', withoutSpacer: 38.0, withSpacer: Math.max(4.0, 38.0 - spacerGapMm * 2.2) },
      { metric: 'Rectal V32 (%)', withoutSpacer: 25.0, withSpacer: Math.max(2.5, 25.0 - spacerGapMm * 1.8) },
      { metric: 'Rectal V36 (%)', withoutSpacer: 18.5, withSpacer: rectalV36 },
      { metric: 'Rectal V40 (%)', withoutSpacer: 11.0, withSpacer: Math.max(0.8, 11.0 - spacerGapMm * 0.8) }
    ];
  }, [spacerGapMm, rectalV36]);

  const report: ClinicalReport = {
    title: "Prostate SBRT Rectal Spacer & Dosimetry Evaluation Report",
    toolName: "ProstateSpacerAnalyzer",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Hydrogel Spacer Deployment", value: hasSpacer ? `Deployed (Spacer Gap: ${spacerGapMm} mm)` : 'No Spacer (Standard apposition)' },
      { label: "Prescription Dose", value: `${prescriptionDose} Gy / ${fractions} Fx` },
      { label: "Calculated Rectal V36", value: `${rectalV36}%` },
      { label: "Calculated BED3", value: `${bed3.toFixed(1)} Gy³` }
    ],
    results: [
      { label: "Rectal Sparing Status", value: isSafe ? 'OPTIMAL RECTAL SPARING (Meets clinical trial standards)' : 'ELEVATED RECTAL DOSE (Consider spacer optimization)' }
    ],
    interpretation: `Prostate SBRT evaluation with ${hasSpacer ? `SpaceOAR hydrogel spacer (${spacerGapMm}mm gap)` : 'no spacer'} at ${prescriptionDose} Gy in ${fractions} fractions. Resulting rectal V36 is ${rectalV36}%. Status: ${isSafe ? 'PASS' : 'WARNING'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 text-purple-700 font-semibold text-xs mb-2">
            <Target className="w-3.5 h-3.5" /> SpaceOAR Hydrogel &amp; SBRT
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Prostate SBRT Rectal Spacer &amp; Dosimetry Modulator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Quantifying rectal V<sub>20</sub> to V<sub>40</sub> sparing efficacy, spacer separation gap simulation, and rectal toxicity risk reduction.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setHasSpacer(true); setSpacerGapMm(12); setPrescriptionDose(40.0); setFractions(5); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] max-w-2xl">
        {[
          { id: 'modulator', label: 'Spacer Gap Modulator', icon: <Activity className="w-4 h-4" /> },
          { id: 'constraints', label: 'QUANTEC Constraints', icon: <Shield className="w-4 h-4" /> },
          { id: 'bed', label: 'BED3 & EQD2 Calculator', icon: <Calculator className="w-4 h-4" /> },
          { id: 'guidelines', label: 'Placement Guidelines', icon: <BookOpen className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm border border-[var(--border-color)]' 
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
              <Sliders className="w-4 h-4 text-purple-600" /> Spacer &amp; Dose Parameters
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1.5">Hydrogel Spacer Deployment Status</label>
                <select 
                  value={hasSpacer ? 'yes' : 'no'} 
                  onChange={(e) => setHasSpacer(e.target.value === 'yes')} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value="yes">SpaceOAR Hydrogel Deployed</option>
                  <option value="no">No Spacer (Direct Rectal Apposition)</option>
                </select>
              </div>

              {hasSpacer && (
                <div>
                  <div className="flex justify-between font-medium text-text-primary mb-1.5">
                    <span>Rectal Separation Gap:</span>
                    <span className="font-mono text-purple-600 font-bold">{spacerGapMm} mm</span>
                  </div>
                  <input 
                    type="range" 
                    min="5" 
                    max="18" 
                    step="1" 
                    value={spacerGapMm} 
                    onChange={(e) => setSpacerGapMm(Number(e.target.value))} 
                    className="w-full accent-purple-600 cursor-pointer" 
                  />
                </div>
              )}

              <div>
                <label className="font-medium text-text-primary block mb-1.5">Fractionation Schedule</label>
                <select 
                  value={fractions} 
                  onChange={(e) => setFractions(Number(e.target.value))} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value={5}>5 Fractions (Standard SBRT - e.g., 40 Gy)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Prescription Dose (5 Fx):</span>
                  <span className="font-mono text-purple-600 font-bold">{prescriptionDose} Gy</span>
                </div>
                <input 
                  type="range" 
                  min="35.0" 
                  max="42.5" 
                  step="0.5" 
                  value={prescriptionDose} 
                  onChange={(e) => setPrescriptionDose(Number(e.target.value))} 
                  className="w-full accent-purple-600 cursor-pointer" 
                />
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${isSafe ? 'bg-purple-50 border-purple-200 text-purple-900 dark:bg-purple-950/30 dark:border-purple-900/50 dark:text-purple-200' : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-200'}`}>
              <div className="font-bold flex items-center gap-1.5">
                {isSafe ? <Shield className="w-4 h-4 text-purple-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                Rectal V36 Sparing Evaluation
              </div>
              <div className="text-sm font-black font-mono">
                {isSafe ? `PASS (${rectalV36}% Rectal V36)` : `WARN (${rectalV36}% exceeds 15% limit)`}
              </div>
              <p className="text-[11px] leading-relaxed">
                {hasSpacer ? `SpaceOAR hydrogel creating ${spacerGapMm}mm separation successfully reduces rectal wall dose.` : 'Without spacer, rectal wall receives significant high-dose radiation.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-purple-600" /> Rectal Volume Dose Comparison (With vs Without Hydrogel Spacer)
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 font-bold dark:bg-purple-950/40 dark:text-purple-300">
                V36: {rectalV36}%
              </span>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="spacerGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="metric" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 40]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="withoutSpacer" name="Without Spacer" stroke="#f43f5e" strokeWidth={2} fill="#f43f5e" fillOpacity={0.15} />
                  <Area type="monotone" dataKey="withSpacer" name="With SpaceOAR Hydrogel" stroke="#8b5cf6" strokeWidth={3} fill="url(#spacerGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs space-y-1.5">
              <span className="font-bold text-text-primary block">Clinical Impact of SpaceOAR Hydrogel in Prostate SBRT</span>
              <p className="text-text-secondary leading-relaxed">
                By temporarily displacing the anterior rectal wall away from the prostate by an average of 12 mm, SpaceOAR hydrogel significantly reduces the rectal volume receiving high doses (V36 and V40), leading to substantial reductions in acute and chronic rectal toxicity, bleeding, and bowel urgency.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONSTRAINTS TABLE */}
      {activeTab === 'constraints' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Prostate SBRT Organ-at-Risk (OAR) Dose Constraints</h3>
            <p className="text-xs text-text-muted mt-0.5">Comparison of dose-volume constraints for prostate SBRT with and without hydrogel spacer deployment.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Organ at Risk (OAR) / Metric</th>
                  <th className="pb-3">Without Spacer Limit</th>
                  <th className="pb-3">With Hydrogel Spacer Limit</th>
                  <th className="pb-3">Clinical Significance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {PROSTATE_CONSTRAINTS_TABLE.map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.organ}</td>
                    <td className="py-3 font-mono text-rose-600 font-bold">{row.limitNoSpacer}</td>
                    <td className="py-3 font-mono text-purple-600 font-bold">{row.limitSpacer}</td>
                    <td className="py-3 text-text-secondary">{row.clinicalSignificance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: BED CALCULATOR */}
      {activeTab === 'bed' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Prostate SBRT Biologically Effective Dose (BED3) Calculator</h3>
            <p className="text-xs text-text-muted mt-0.5">Calculate BED and EQD2 using alpha/beta = 3 Gy for late rectal tissue and alpha/beta = 1.5 Gy for prostate adenocarcinoma.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-4 bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6">
              <h4 className="font-bold text-text-primary text-sm">Prescription &amp; Fractionation</h4>
              <div>
                <label className="font-medium text-text-primary block mb-1">Total Dose (Gy): <span className="font-mono font-bold text-purple-600">{prescriptionDose} Gy</span></label>
                <input type="range" min="35.0" max="45.0" step="0.5" value={prescriptionDose} onChange={(e) => setPrescriptionDose(Number(e.target.value))} className="w-full accent-purple-600 cursor-pointer" />
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1">Fractions: <span className="font-mono font-bold text-purple-600">{fractions} Fx</span></label>
                <input type="range" min="3" max="5" step="2" value={fractions} onChange={(e) => setFractions(Number(e.target.value))} className="w-full accent-purple-600 cursor-pointer" />
              </div>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="text-[10px] font-black uppercase tracking-wider text-text-muted block">Radiobiological Metrics</span>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Dose Per Fraction:</span>
                  <span className="font-mono font-bold text-text-primary">{(prescriptionDose / fractions).toFixed(2)} Gy/Fx</span>
                </div>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">BED for Tumor (alpha/beta = 1.5 Gy):</span>
                  <span className="font-mono font-bold text-purple-600 text-sm">{(prescriptionDose * (1 + (prescriptionDose / fractions) / 1.5)).toFixed(1)} Gy₁.₅</span>
                </div>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">BED for Late Rectum (alpha/beta = 3 Gy):</span>
                  <span className="font-mono font-bold text-text-primary">{bed3.toFixed(1)} Gy₃</span>
                </div>
              </div>

              <p className="text-[11px] text-text-muted italic">
                Prostate SBRT capitalizes on low alpha/beta (~1.5 Gy) of prostate cancer relative to late-responding normal tissues, providing high biological tumor dose while spacer deployment protects the rectum.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GUIDELINES */}
      {activeTab === 'guidelines' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">SpaceOAR Hydrogel Placement &amp; SBRT Guidelines</h3>
            <p className="text-xs text-text-muted mt-0.5">Procedural standards and image guidance protocols for prostate stereotactic body radiation therapy.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/50 text-purple-600 flex items-center justify-center font-bold">1</div>
              <h4 className="font-bold text-text-primary text-sm">Transperineal Hydrogel Injection</h4>
              <p className="text-text-secondary leading-relaxed">
                Under transrectal ultrasound guidance, hydrogel is injected into the perirectal fat space between Denonvilliers' fascia and the rectum, creating a temporary spacer that dissolves in ~6 months.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/50 text-purple-600 flex items-center justify-center font-bold">2</div>
              <h4 className="font-bold text-text-primary text-sm">MRI-CT Fusion &amp; Fiducials</h4>
              <p className="text-text-secondary leading-relaxed">
                Planning requires high-resolution T2-weighted MRI fused with planning CT. Intraprostatic gold fiducials or electromagnetic transponder beacons (Calypso) ensure real-time intrafraction motion monitoring.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/50 text-purple-600 flex items-center justify-center font-bold">3</div>
              <h4 className="font-bold text-text-primary text-sm">Rectal Prep &amp; Bladder Protocol</h4>
              <p className="text-text-secondary leading-relaxed">
                Standardized daily bowel preparation (enemas or mild laxatives) and consistent bladder filling protocols (e.g. 500 mL water 30 minutes prior to CT and each treatment) minimize organ deformation.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
