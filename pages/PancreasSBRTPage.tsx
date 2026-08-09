import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Sliders, Shield, RotateCcw, Crosshair, AlertTriangle, BookOpen, Calculator, Layers, CheckCircle2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Pancreatic SBRT GI Constraints",
    emoji: "🩺",
    accent: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.1)",
    border: "rgba(245, 158, 11, 0.2)",
    rows: [
      { k: "Duodenum D_max", v: "< 33.0 Gy (5 Fx) / < 23.0 Gy (3 Fx)", mono: true },
      { k: "Stomach D_max", v: "< 33.0 Gy (5 Fx) / < 24.0 Gy (3 Fx)", mono: true },
      { k: "Small Bowel 0.1cc", v: "< 35.0 Gy (5 Fx)", mono: true },
      { k: "Common Bile Duct", v: "< 40.0 Gy (5 Fx) stricture hazard", mono: true },
      { k: "Hydrogel Spacer", v: "EUS-guided injection to push duodenum > 1cm", mono: false }
    ]
  },
  {
    title: "Key Toxicities",
    emoji: "⚠️",
    accent: "#d97706",
    bg: "rgba(217, 119, 6, 0.1)",
    border: "rgba(217, 119, 6, 0.2)",
    rows: [
      { k: "Duodenal Ulceration", v: "Severe bleeding or perforation hazard", mono: false },
      { k: "Biliary Stricture", v: "Stent placement often required", mono: false },
      { k: "Gastric Outlet Obstruction", v: "Nausea, vomiting, delayed emptying", mono: false }
    ]
  }
];

const PANCREAS_OAR_TABLE = [
  { organ: "Duodenum (Max 0.1cc)", f3: "23.0 Gy", f5: "33.0 Gy", f1: "12.5 Gy", risk: "Ulceration, bleeding, perforation, stricture" },
  { organ: "Stomach (Max 0.1cc)", f3: "24.0 Gy", f5: "33.0 Gy", f1: "14.0 Gy", risk: "Gastritis, ulceration, outlet obstruction" },
  { organ: "Small Bowel (Max 0.1cc)", f3: "25.0 Gy", f5: "35.0 Gy", f1: "15.0 Gy", risk: "Perforation, fistula, chronic obstruction" },
  { organ: "Common Bile Duct", f3: "30.0 Gy", f5: "40.0 Gy", f1: "18.0 Gy", risk: "Biliary stricture, jaundice, cholangitis" },
  { organ: "Spinal Cord", f3: "18.3 Gy", f5: "23.0 Gy", f1: "14.0 Gy", risk: "Radiation myelopathy, paresis" },
  { organ: "Kidneys (Mean both)", f3: "12.0 Gy", f5: "15.0 Gy", f1: "8.0 Gy", risk: "Nephropathy" }
];

export default function PancreasSBRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'modulator' | 'constraints' | 'bed' | 'guidelines'>('modulator');

  const [fractions, setFractions] = useState<number>(5);
  const [duodenumDmax, setDuodenumDmax] = useState<number>(31.0); // Gy
  const [hasSpacer, setHasSpacer] = useState<boolean>(false);

  // Adjusted limit if hydrogel spacer is used (allows slight buffer)
  const baseLimit = fractions === 5 ? 33.0 : fractions === 3 ? 23.0 : 40.0;
  const maxDuodenumLimit = hasSpacer ? baseLimit + 3.0 : baseLimit;
  const isSafe = duodenumDmax <= maxDuodenumLimit;

  // BED3 calculation (alpha/beta = 3 for late GI mucosa)
  const bed3 = useMemo(() => {
    const dosePerFx = duodenumDmax / fractions;
    return duodenumDmax * (1 + dosePerFx / 3);
  }, [duodenumDmax, fractions]);

  const chartData = useMemo(() => {
    return [
      { organ: 'Duodenum D_max', limit: maxDuodenumLimit, planned: duodenumDmax },
      { organ: 'Stomach D_max', limit: 33.0, planned: duodenumDmax * 0.92 },
      { organ: 'Small Bowel 0.1cc', limit: 35.0, planned: duodenumDmax * 0.88 },
      { organ: 'Bile Duct Max', limit: 40.0, planned: duodenumDmax * 0.95 }
    ];
  }, [duodenumDmax, maxDuodenumLimit]);

  const report: ClinicalReport = {
    title: "Pancreatic SBRT Duodenal & GI Constraint Evaluation Report",
    toolName: "PancreasSBRTChecker",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Fractionation Schedule", value: `${fractions} Fractions` },
      { label: "Hydrogel Spacer Used", value: hasSpacer ? 'Yes (EUS-guided)' : 'No' },
      { label: "Planned Duodenum D_max", value: `${duodenumDmax} Gy` },
      { label: "Protocol Limit (Adjusted)", value: `${maxDuodenumLimit} Gy` },
      { label: "Calculated BED3", value: `${bed3.toFixed(1)} Gy³` }
    ],
    results: [
      { label: "GI Constraint Status", value: isSafe ? 'PASS (Safe GI sparing)' : 'EXCEEDS TOLERANCE (Risk of duodenal ulcer/perforation)' }
    ],
    interpretation: `Pancreatic SBRT evaluation for ${fractions}-Fx with planned duodenal D_max of ${duodenumDmax} Gy compared to protocol limit of ${maxDuodenumLimit} Gy (${hasSpacer ? 'with spacer' : 'without spacer'}). Calculated BED3 is ${bed3.toFixed(1)} Gy³. Status: ${isSafe ? 'PASS' : 'FAIL'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-700 font-semibold text-xs mb-2">
            <Crosshair className="w-3.5 h-3.5" /> NRG/RTOG GI Constraints
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Pancreatic SBRT Duodenal &amp; GI Constraint Modulator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Strict point maximum (D<sub>max</sub>) and volume threshold monitoring for duodenal perforation, ulceration, and biliary stricture prevention.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setFractions(5); setDuodenumDmax(31.0); setHasSpacer(false); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] max-w-2xl">
        {[
          { id: 'modulator', label: 'GI Dose Modulator', icon: <Activity className="w-4 h-4" /> },
          { id: 'constraints', label: 'OAR Constraints Table', icon: <Shield className="w-4 h-4" /> },
          { id: 'bed', label: 'BED3 & EQD2 Calculator', icon: <Calculator className="w-4 h-4" /> },
          { id: 'guidelines', label: 'Spacer & Guidelines', icon: <BookOpen className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm border border-[var(--border-color)]' 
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
              <Sliders className="w-4 h-4 text-amber-600" /> Fractionation &amp; Sparing
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1.5">Fractionation Schedule</label>
                <select 
                  value={fractions} 
                  onChange={(e) => setFractions(Number(e.target.value))} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold"
                >
                  <option value={5}>5 Fractions (Standard SBRT - 33 Gy limit)</option>
                  <option value={3}>3 Fractions (Hypofractionated - 23 Gy limit)</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)]">
                <div>
                  <span className="font-bold text-text-primary block">Hydrogel Spacer Used?</span>
                  <span className="text-[10px] text-text-muted">EUS-guided spacer adds +3 Gy buffer</span>
                </div>
                <input 
                  type="checkbox" 
                  checked={hasSpacer} 
                  onChange={(e) => setHasSpacer(e.target.checked)} 
                  className="w-4 h-4 accent-amber-600 rounded cursor-pointer" 
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Planned Duodenum D<sub>max</sub>:</span>
                  <span className="font-mono text-amber-600 font-bold">{duodenumDmax} Gy</span>
                </div>
                <input 
                  type="range" 
                  min="15" 
                  max="45" 
                  step="0.5" 
                  value={duodenumDmax} 
                  onChange={(e) => setDuodenumDmax(Number(e.target.value))} 
                  className="w-full accent-amber-600 cursor-pointer" 
                />
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${isSafe ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-200' : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-200'}`}>
              <div className="font-bold flex items-center gap-1.5">
                {isSafe ? <Shield className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                GI Constraint Status
              </div>
              <div className="text-sm font-black font-mono">
                {isSafe ? 'PASS (Safe GI Sparing)' : 'FAIL (Exceeds Tolerance)'}
              </div>
              <p className="text-[11px] leading-relaxed">
                Adjusted duodenal limit is {maxDuodenumLimit} Gy ({baseLimit} Gy base {hasSpacer ? '+ 3 Gy spacer buffer' : ''}). BED3 is {bed3.toFixed(1)} Gy³.
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-600" /> Gastrointestinal OAR Tolerance Comparison
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-bold dark:bg-amber-950/40 dark:text-amber-300">
                Duodenum Limit: {maxDuodenumLimit} Gy
              </span>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="pancreasGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="organ" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[10, 50]} tickFormatter={(v) => `${v} Gy`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="limit" name="Protocol Limit (Gy)" stroke="#f59e0b" strokeWidth={3} fill="url(#pancreasGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs space-y-1.5">
              <span className="font-bold text-text-primary block">Anatomical Proximity &amp; GI Toxicity</span>
              <p className="text-text-secondary leading-relaxed">
                The close proximity of the duodenum, stomach, and small bowel to the pancreatic head/body makes gastrointestinal toxicity the primary dose-limiting factor in pancreatic SBRT. Strict point maximum (D<sub>max</sub>) constraints (e.g. 33 Gy in 5 fractions) are critical to prevent fatal ulceration or perforation.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONSTRAINTS TABLE */}
      {activeTab === 'constraints' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Pancreatic SBRT Thoracoabdominal OAR Constraints</h3>
            <p className="text-xs text-text-muted mt-0.5">Maximum point dose (0.1cc) limits for gastrointestinal and critical neighboring organs.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Organ at Risk (OAR)</th>
                  <th className="pb-3">3-Fraction Limit</th>
                  <th className="pb-3">5-Fraction Limit</th>
                  <th className="pb-3">1-Fraction Limit</th>
                  <th className="pb-3">Primary Toxicity Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {PANCREAS_OAR_TABLE.map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.organ}</td>
                    <td className="py-3 font-mono text-amber-600 font-bold">{row.f3}</td>
                    <td className="py-3 font-mono text-amber-600 font-bold">{row.f5}</td>
                    <td className="py-3 font-mono text-amber-600 font-bold">{row.f1}</td>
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
            <h3 className="text-lg font-bold text-text-primary">Pancreatic SBRT Biologically Effective Dose (BED3) Calculator</h3>
            <p className="text-xs text-text-muted mt-0.5">Evaluate mucosal tolerance and tumor control probability using α/β = 3 Gy for GI mucosa.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-4 bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6">
              <h4 className="font-bold text-text-primary text-sm">Dose &amp; Fractionation</h4>
              <div>
                <label className="font-medium text-text-primary block mb-1">Duodenal D<sub>max</sub> Total Dose (Gy): <span className="font-mono font-bold text-amber-600">{duodenumDmax} Gy</span></label>
                <input type="range" min="15" max="50" step="0.5" value={duodenumDmax} onChange={(e) => setDuodenumDmax(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1">Fractions: <span className="font-mono font-bold text-amber-600">{fractions} Fx</span></label>
                <input type="range" min="3" max="5" step="2" value={fractions} onChange={(e) => setFractions(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
              </div>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="text-[10px] font-black uppercase tracking-wider text-text-muted block">Radiobiological Metrics</span>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Dose Per Fraction:</span>
                  <span className="font-mono font-bold text-text-primary">{(duodenumDmax / fractions).toFixed(2)} Gy/Fx</span>
                </div>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Calculated BED3 (α/β = 3 Gy):</span>
                  <span className="font-mono font-bold text-amber-600 text-sm">{bed3.toFixed(1)} Gy³</span>
                </div>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">EQD2 (α/β = 3 Gy):</span>
                  <span className="font-mono font-bold text-text-primary">{(bed3 / (1 + 2 / 3)).toFixed(1)} Gy</span>
                </div>
              </div>

              <p className="text-[11px] text-text-muted italic">
                BED3 &gt; 100 Gy³ in the duodenum correlates with significantly elevated risk of severe ulceration and bleeding without mucosal sparing.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GUIDELINES & SPACERS */}
      {activeTab === 'guidelines' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Pancreatic SBRT Technical &amp; Spacer Guidelines</h3>
            <p className="text-xs text-text-muted mt-0.5">Advanced motion management and hydrogel spacer techniques for margin reduction.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center font-bold">1</div>
              <h4 className="font-bold text-text-primary text-sm">EUS-Guided Hydrogel Spacers</h4>
              <p className="text-text-secondary leading-relaxed">
                Endoscopic ultrasound-guided injection of bioabsorbable hydrogel between the pancreatic head/tumor and the duodenal wall creates a &gt; 1 cm separation, substantially lowering duodenal dose and enabling ablative tumor doses.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center font-bold">2</div>
              <h4 className="font-bold text-text-primary text-sm">Fiducial Placement &amp; Motion</h4>
              <p className="text-text-secondary leading-relaxed">
                Because pancreatic tumors exhibit respiratory and peristaltic motion, gold fiducials placed directly into or around the tumor are mandatory for daily CBCT alignment and real-time tracking (e.g. CyberKnife / TrueBeam).
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center font-bold">3</div>
              <h4 className="font-bold text-text-primary text-sm">Simultaneous Integrated Boost (SIB)</h4>
              <p className="text-text-secondary leading-relaxed">
                Delivering 33-40 Gy in 5 fractions to the GTV while maintaining the PTV prescription at 25-30 Gy optimizes local control in locally advanced unresectable pancreatic cancer (LAPC).
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

