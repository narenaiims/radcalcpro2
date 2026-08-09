import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, Sliders, Shield, RotateCcw, Activity, Layers, Target, CheckCircle2, BookOpen } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Cell Cycle Phase Radio-Sensitivity",
    emoji: "🔄",
    accent: "#0284c7",
    bg: "rgba(2, 132, 199, 0.1)",
    border: "rgba(2, 132, 199, 0.2)",
    rows: [
      { k: "M Phase", v: "Most radiosensitive (mitotic arrest)", mono: true },
      { k: "G2 Phase", v: "Highly radiosensitive (DNA damage checkpoint)", mono: true },
      { k: "Late S Phase", v: "Most radioresistant (high DNA repair capacity)", mono: true },
      { k: "G1 / Early S", v: "Variable sensitivity depending on restriction point", mono: false },
      { k: "Redistribution", v: "Synchronous progression into sensitive phases", mono: false }
    ]
  },
  {
    title: "The 4 Rs of Radiobiology",
    emoji: "🧬",
    accent: "#0369a1",
    bg: "rgba(3, 105, 161, 0.1)",
    border: "rgba(3, 105, 161, 0.2)",
    rows: [
      { k: "Repair", v: "Sublethal damage repair (SLD) between fractions", mono: false },
      { k: "Redistribution", v: "Cell cycle block & progression into sensitive phases", mono: false },
      { k: "Repopulation", v: "Accelerated clonogenic repopulation during late course", mono: false },
      { k: "Reoxygenation", v: "Hypoxic cells reoxygenate as tumor shrinks", mono: false }
    ]
  }
];

export default function CellCyclePage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'simulator' | 'fourRs' | 'matrix' | 'fractionation'>('simulator');

  // Interactive Simulator Parameters
  const [timeHours, setTimeHours] = useState<number>(12); // hours post irradiation
  const [doseGy, setDoseGy] = useState<number>(2.0); // Gy initial dose causing G2 block
  const [cellLineType, setCellLineType] = useState<'squamous' | 'adenocarcinoma' | 'melanoma'>('squamous');

  const phaseData = useMemo(() => {
    const data = [];
    const blockFactor = Math.min(1.5, doseGy * 0.3);
    for (let h = 0; h <= 24; h += 2) {
      // Dynamic redistribution and G2M checkpoint block simulation
      const g1 = Math.max(10, 45 - 20 * Math.sin((h / 24) * Math.PI * 2) * (1 + blockFactor * 0.2));
      const s = Math.max(10, 30 + 15 * Math.cos((h / 24) * Math.PI * 2));
      const g2m = Math.max(10, 100 - g1 - s);
      data.push({
        hour: h,
        G1: Math.round(g1),
        S: Math.round(s),
        G2M: Math.round(g2m)
      });
    }
    return data;
  }, [doseGy]);

  // Current phase distribution at selected timeHours
  const currentDistribution = useMemo(() => {
    // Find closest data point or interpolate
    const idx = Math.min(phaseData.length - 1, Math.round(timeHours / 2));
    return phaseData[idx] || { G1: 40, S: 30, G2M: 30 };
  }, [phaseData, timeHours]);

  const report: ClinicalReport = {
    title: "Cell Cycle Phase Redistribution & Radiobiology Simulator Report",
    toolName: "CellCycleRedistributionEngine",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Post-Irradiation Time", value: `${timeHours} hours` },
      { label: "Initial Radiation Dose", value: `${doseGy} Gy` },
      { label: "Cell Line Type", value: cellLineType.toUpperCase() }
    ],
    results: [
      { label: "G1 Phase Population", value: `${currentDistribution.G1}%` },
      { label: "S Phase Population (Resistant)", value: `${currentDistribution.S}%` },
      { label: "G2/M Phase Population (Sensitive)", value: `${currentDistribution.G2M}%` },
      { label: "Therapeutic Implication", value: `Significant G2/M arrest and redistribution observed at ${timeHours}h` }
    ],
    interpretation: `Cell cycle redistribution simulation at ${timeHours} hours post-${doseGy} Gy irradiation for ${cellLineType} cell line shows G1: ${currentDistribution.G1}%, S: ${currentDistribution.S}%, G2/M: ${currentDistribution.G2M}%.`
  };

  const handleReset = () => {
    setTimeHours(12);
    setDoseGy(2.0);
    setCellLineType('squamous');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold text-xs mb-2">
            <Clock className="w-3.5 h-3.5" /> Radiobiology &amp; Kinetic Suite
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Cell Cycle Phase Redistribution Simulator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Dynamic age-distribution matrix tracking radiation sensitivity, G2/M checkpoint arrest, and fractional redistribution across the 4 Rs of radiobiology.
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
          { id: 'simulator', label: 'Redistribution Simulator', icon: <Sliders className="w-4 h-4" /> },
          { id: 'fourRs', label: 'The 4 Rs of Radiobiology', icon: <BookOpen className="w-4 h-4" /> },
          { id: 'matrix', label: 'Phase Radiosensitivity Matrix', icon: <Target className="w-4 h-4" /> },
          { id: 'fractionation', label: 'Fractionation Implications', icon: <Activity className="w-4 h-4" /> }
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

      {/* TAB 1: SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-600" /> Simulation Parameters
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1">Cell Line Model</label>
                <select
                  value={cellLineType}
                  onChange={(e) => setCellLineType(e.target.value as any)}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold outline-none cursor-pointer"
                >
                  <option value="squamous">Squamous Cell Carcinoma (Moderate cell cycle transit)</option>
                  <option value="adenocarcinoma">Adenocarcinoma (Slower kinetics / prolonged S-phase)</option>
                  <option value="melanoma">Melanoma (Radioresistant / rapid repair)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Initial Radiation Dose:</span>
                  <span className="font-mono text-sky-600 font-bold">{doseGy} Gy</span>
                </div>
                <input type="range" min="0.5" max="6.0" step="0.5" value={doseGy} onChange={(e) => setDoseGy(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Post-Irradiation Time:</span>
                  <span className="font-mono text-sky-600 font-bold">{timeHours} hours</span>
                </div>
                <input type="range" min="0" max="24" step="2" value={timeHours} onChange={(e) => setTimeHours(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 dark:bg-sky-950/30 dark:border-sky-900/50 dark:text-sky-200 text-xs space-y-1.5">
              <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-sky-600" /> Kinetic Insight</div>
              <div className="text-sm font-black font-mono">
                G2/M Block Active ({currentDistribution.G2M}%)
              </div>
              <p className="text-[11px] leading-relaxed">Radiation induces transient cell cycle arrest, concentrating survivors into radiosensitive phases over 12-24 hours.</p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">G1 Phase Population</span>
                <div className="text-2xl font-black font-mono text-sky-600">{currentDistribution.G1}%</div>
                <span className="text-[10px] text-text-secondary">Variable sensitivity</span>
              </div>

              <div className="p-5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">S Phase (Resistant)</span>
                <div className="text-2xl font-black font-mono text-emerald-600">{currentDistribution.S}%</div>
                <span className="text-[10px] text-text-secondary">High DNA repair capacity</span>
              </div>

              <div className="p-5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">G2/M Phase (Sensitive)</span>
                <div className="text-2xl font-black font-mono text-rose-600">{currentDistribution.G2M}%</div>
                <span className="text-[10px] font-bold text-text-secondary">Peak radiosensitivity</span>
              </div>
            </div>

            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-600" /> 24-Hour Phase Distribution Matrix (% vs Time)
              </h3>

              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={phaseData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="hour" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v}h`} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                    <Legend />
                    <Area type="monotone" dataKey="G1" name="G1 Phase" stroke="#0284c7" fill="#0284c7" fillOpacity={0.3} stackId="1" />
                    <Area type="monotone" dataKey="S" name="S Phase (Resistant)" stroke="#10b981" fill="#10b981" fillOpacity={0.3} stackId="1" />
                    <Area type="monotone" dataKey="G2M" name="G2/M Phase (Sensitive)" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.3} stackId="1" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FOUR Rs */}
      {activeTab === 'fourRs' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">The 4 Rs of Radiobiology in Fractionated Radiotherapy</h3>
            <p className="text-xs text-text-muted mt-0.5">Fundamental radiobiological mechanisms governing therapeutic ratio and fractionation.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">1. Repair of Sublethal Damage (SLD)</div>
              <p className="text-text-secondary leading-relaxed">
                Normal tissues and tumor cells repair DNA double-strand breaks between radiation fractions. Normal cells typically repair more efficiently due to intact checkpoint controls, sparing late-responding normal tissues.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">2. Redistribution (Reassortment)</div>
              <p className="text-text-secondary leading-relaxed">
                Radiation kills cells in sensitive phases (G2/M) while resistant S-phase survivors progress through the cell cycle. Given time between fractions, these cells redistribute into radiosensitive phases.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">3. Repopulation</div>
              <p className="text-text-secondary leading-relaxed">
                Clonogenic tumor cells and normal stem cells proliferate in response to radiation-induced depletion. Accelerated repopulation in tumors during the later weeks of a course necessitates completing treatment on schedule.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">4. Reoxygenation</div>
              <p className="text-text-secondary leading-relaxed">
                Chronic hypoxic tumor cells are radioresistant (OER ~ 3). As well-oxygenated tumor cells are killed by initial fractions, diffusion geometry improves and hypoxic cells reoxygenate, becoming sensitive to subsequent fractions.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MATRIX */}
      {activeTab === 'matrix' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Cell Cycle Phase Radiosensitivity Matrix</h3>
            <p className="text-xs text-text-muted mt-0.5">Detailed breakdown of radiation sensitivity and molecular checkpoint status across phases.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Cell Cycle Phase</th>
                  <th className="pb-3">Relative Radiosensitivity</th>
                  <th className="pb-3">Key Molecular Checkpoint</th>
                  <th className="pb-3">DNA Repair Mechanism</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {[
                  { phase: 'Mitosis (M)', sens: 'Highest (Most Sensitive)', check: 'Spindle assembly checkpoint', repair: 'Minimal repair active during condensation' },
                  { phase: 'G2 Phase', sens: 'High', check: 'G2/M DNA damage checkpoint (ATM/ATR)', repair: 'Homologous Recombination (HR)' },
                  { phase: 'Late S Phase', sens: 'Lowest (Most Resistant)', check: 'Intra-S checkpoint', repair: 'Robust HR & non-homologous end joining' },
                  { phase: 'G1 Phase', sens: 'Intermediate / Variable', check: 'G1/S restriction point (p53 / p21)', repair: 'NHEJ predominant' }
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.phase}</td>
                    <td className="py-3 font-mono text-sky-600 font-bold">{row.sens}</td>
                    <td className="py-3 text-text-secondary">{row.check}</td>
                    <td className="py-3 text-text-secondary">{row.repair}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: FRACTIONATION */}
      {activeTab === 'fractionation' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Clinical Fractionation Implications</h3>
            <p className="text-xs text-text-muted mt-0.5">How fractionation exploits cell cycle redistribution to maximize tumor control.</p>
          </div>

          <div className="space-y-3 text-xs">
            {[
              "Standard fractionation (1.8–2.0 Gy per fraction, once daily) provides sufficient time interval (24 hours) for surviving resistant S-phase cells to progress into sensitive G2/M phases.",
              "Hyperfractionation (multiple small fractions per day) reduces late normal tissue toxicity while maintaining tumor cell killing by leveraging redistribution and sparing.",
              "Accelerated fractionation shortens overall treatment time to combat tumor clonogen repopulation, particularly in head and neck squamous cell carcinomas.",
              "Hypofractionation (SBRT / SRS) relies less on redistribution due to high single-dose cell kill, instead inducing endothelial damage and direct vascular apoptosis."
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3.5 bg-bg-secondary border border-[var(--border-color)] rounded-xl">
                <input type="checkbox" className="w-4 h-4 accent-sky-600 rounded cursor-pointer" />
                <span className="font-medium text-text-primary">{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
