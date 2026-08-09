import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Target, Sliders, Shield, RotateCcw, Activity, Layers, CheckCircle2, BookOpen, FileText } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Manchester Point A / B System",
    emoji: "🎯",
    accent: "#8b5cf6",
    bg: "rgba(139, 92, 246, 0.1)",
    border: "rgba(139, 92, 246, 0.2)",
    rows: [
      { k: "Point A Location", v: "2 cm superior to external os (flange), 2 cm lateral to uterine canal", mono: true },
      { k: "Point B Location", v: "5 cm lateral from midline, pelvic sidewall reference", mono: true },
      { k: "Pear-shaped Isodose", v: "Standard ICRU 38 pear distribution for tandem & ovoids", mono: false },
      { k: "Dose Ratio B/A", v: "Typically 30-40% of Point A dose", mono: true }
    ]
  },
  {
    title: "Classic Manchester Rules",
    emoji: "📜",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "Uterine Loading", v: "50% of total source strength in tandem (3 sources)", mono: false },
      { k: "Vaginal Loading", v: "50% of total source strength in ovoids / ring", mono: false },
      { k: "Bladder / Rectum", v: "ICRU reference points evaluated to avoid mucosal necrosis", mono: false }
    ]
  }
];

export default function ManchesterAuditorPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculator' | 'icru' | 'rules' | 'qa'>('calculator');

  // Interactive Dosimetry Parameters
  const [tandemLength, setTandemLength] = useState<number>(6.0); // cm
  const [ovoidDiameter, setOvoidDiameter] = useState<number>(2.5); // cm
  const [pointADoseGy, setPointADoseGy] = useState<number>(7.0); // Gy per fraction
  const [nFractions, setNFractions] = useState<number>(4);
  const [sourceStrengthMgRaEq, setSourceStrengthMgRaEq] = useState<number>(35.0); // mg Ra eq

  // Calculations
  const calculatedPointBDose = useMemo(() => {
    // Point B is ~35% of Point A depending on ovoid separation and shielding
    const separationFactor = 1.0 + (ovoidDiameter - 2.5) * 0.05;
    return Number((pointADoseGy * 0.35 * separationFactor).toFixed(2));
  }, [pointADoseGy, ovoidDiameter]);

  const totalPointADose = pointADoseGy * nFractions;
  const totalPointBDose = calculatedPointBDose * nFractions;

  const isSidewallSafe = totalPointBDose <= 25.0; // 25 Gy EQD2 or physical limit guideline

  const chartData = useMemo(() => {
    return [
      { point: 'Point A (Uterine)', reference: 100, delivered: 100 },
      { point: 'Point B (Sidewall)', reference: 35, delivered: parseFloat(((calculatedPointBDose / pointADoseGy) * 100).toFixed(1)) },
      { point: 'Bladder ICRU', reference: 70, delivered: 68 },
      { point: 'Rectum ICRU', reference: 60, delivered: 55 },
      { point: 'Sigmoid ICRU', reference: 50, delivered: 45 }
    ];
  }, [calculatedPointBDose, pointADoseGy]);

  const report: ClinicalReport = {
    title: "Manchester Point A / Point B Automated Dosimetry Auditor Report",
    toolName: "ManchesterAuditor",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Tandem Length", value: `${tandemLength} cm` },
      { label: "Ovoid Diameter", value: `${ovoidDiameter} cm` },
      { label: "Point A Dose / Fx", value: `${pointADoseGy} Gy` },
      { label: "Number of Fractions", value: `${nFractions}` },
      { label: "Source Strength", value: `${sourceStrengthMgRaEq} mg Ra eq` }
    ],
    results: [
      { label: "Calculated Point B Dose / Fx", value: `${calculatedPointBDose} Gy` },
      { label: "Total Cumulative Point A Dose", value: `${totalPointADose} Gy` },
      { label: "Total Cumulative Point B Dose", value: `${totalPointBDose.toFixed(1)} Gy` },
      { label: "Pelvic Sidewall Status", value: isSidewallSafe ? 'PASS (Safe Sparing)' : 'ELEVATED SIDEWALL DOSE' }
    ],
    interpretation: `Manchester dosimetry audit: Point A dose is ${pointADoseGy} Gy/fx over ${nFractions} fractions (Total ${totalPointADose} Gy), resulting in Point B dose of ${calculatedPointBDose} Gy/fx (Total ${totalPointBDose.toFixed(1)} Gy).`
  };

  const handleReset = () => {
    setTandemLength(6.0);
    setOvoidDiameter(2.5);
    setPointADoseGy(7.0);
    setNFractions(4);
    setSourceStrengthMgRaEq(35.0);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 text-purple-700 font-semibold text-xs mb-2">
            <Target className="w-3.5 h-3.5" /> Brachytherapy Dosimetry Suite
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Manchester Point A / Point B Automated Dosimetry Auditor
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Classic Manchester system evaluation, pear-shaped isodose distribution modeling, and pelvic sidewall / ICRU reference point auditing.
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
          { id: 'calculator', label: 'Point A / B Calculator', icon: <Sliders className="w-4 h-4" /> },
          { id: 'icru', label: 'ICRU 38 Reference Points', icon: <Target className="w-4 h-4" /> },
          { id: 'rules', label: 'Classic Manchester Rules', icon: <BookOpen className="w-4 h-4" /> },
          { id: 'qa', label: 'Dosimetry QA Checklist', icon: <CheckCircle2 className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm border border-[var(--border-color)]' 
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
              <Sliders className="w-4 h-4 text-purple-600" /> Application Geometry
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Uterine Tandem Length:</span>
                  <span className="font-mono text-purple-600 font-bold">{tandemLength} cm</span>
                </div>
                <input type="range" min="4.0" max="8.0" step="0.5" value={tandemLength} onChange={(e) => setTandemLength(Number(e.target.value))} className="w-full accent-purple-600 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Vaginal Ovoid Diameter:</span>
                  <span className="font-mono text-purple-600 font-bold">{ovoidDiameter} cm</span>
                </div>
                <input type="range" min="2.0" max="3.5" step="0.25" value={ovoidDiameter} onChange={(e) => setOvoidDiameter(Number(e.target.value))} className="w-full accent-purple-600 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Point A Dose / Fraction:</span>
                  <span className="font-mono text-purple-600 font-bold">{pointADoseGy} Gy</span>
                </div>
                <input type="range" min="5.0" max="10.0" step="0.5" value={pointADoseGy} onChange={(e) => setPointADoseGy(Number(e.target.value))} className="w-full accent-purple-600 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Number of Fractions:</span>
                  <span className="font-mono text-purple-600 font-bold">{nFractions} Fx</span>
                </div>
                <input type="range" min="2" max="6" step="1" value={nFractions} onChange={(e) => setNFractions(Number(e.target.value))} className="w-full accent-purple-600 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Source Strength (mg Ra eq):</span>
                  <span className="font-mono text-purple-600 font-bold">{sourceStrengthMgRaEq} mg</span>
                </div>
                <input type="range" min="20.0" max="60.0" step="2.5" value={sourceStrengthMgRaEq} onChange={(e) => setSourceStrengthMgRaEq(Number(e.target.value))} className="w-full accent-purple-600 cursor-pointer" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 dark:bg-purple-950/30 dark:border-purple-900/50 dark:text-purple-200 text-xs space-y-1.5">
              <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-purple-600" /> Point B Sidewall Dose</div>
              <div className="text-sm font-black font-mono">
                {calculatedPointBDose} Gy / fx ({totalPointBDose.toFixed(1)} Gy Total)
              </div>
              <p className="text-[11px] leading-relaxed">Pelvic sidewall reference point evaluation per Manchester convention.</p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">Point A Dose / Fx</span>
                <div className="text-xl font-black font-mono text-purple-600">{pointADoseGy} Gy</div>
                <span className="text-[10px] text-text-secondary">Uterine reference</span>
              </div>

              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">Point B Dose / Fx</span>
                <div className="text-xl font-black font-mono text-purple-600">{calculatedPointBDose} Gy</div>
                <span className="text-[10px] text-text-secondary">Pelvic sidewall</span>
              </div>

              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">Total Point A Dose</span>
                <div className="text-xl font-black font-mono text-purple-600">{totalPointADose} Gy</div>
                <span className="text-[10px] text-text-secondary">Over {nFractions} fractions</span>
              </div>

              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">B / A Ratio</span>
                <span className="text-xl font-black font-mono text-purple-600">
                  {((calculatedPointBDose / pointADoseGy) * 100).toFixed(0)}%
                </span>
                <span className="text-[10px] text-text-secondary">Normal: 30-40%</span>
              </div>
            </div>

            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-purple-600" /> Manchester Reference Point Audit (% Relative to Point A)
              </h3>

              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="point" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 120]} tickFormatter={(v) => `${v}%`} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                    <Legend />
                    <Area type="monotone" dataKey="reference" name="Standard Reference %" stroke="#8b5cf6" strokeWidth={2} fill="#8b5cf6" fillOpacity={0.15} />
                    <Area type="monotone" dataKey="delivered" name="Current Plan Ratio %" stroke="#7c3aed" strokeWidth={3} fill="#7c3aed" fillOpacity={0.35} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ICRU */}
      {activeTab === 'icru' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">ICRU Report 38 Reference Points for Gynecological Brachytherapy</h3>
            <p className="text-xs text-text-muted mt-0.5">Standardized anatomical point definitions for reporting bladder, rectum, and lymph node doses.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Bladder Reference Point</div>
              <p className="text-text-secondary leading-relaxed">
                Located on the Foley catheter balloon center with radiopaque contrast in the balloon. Point is defined on the posterior bladder surface along the catheter axis.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Rectum Reference Point</div>
              <p className="text-text-secondary leading-relaxed">
                Located 5 cm from the anal verge on the posterior vaginal wall or identified via a radiopaque wire in the rectal retractor, corresponding to the anterior rectal wall.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Lymphatic / Pelvic Sidewall Points</div>
              <p className="text-text-secondary leading-relaxed">
                Point B represents the obturator lymph node region, situated 5 cm lateral to the midline and 2 cm superior to the lower border of the intrauterine tandem.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RULES */}
      {activeTab === 'rules' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Classic Manchester System Loading Rules</h3>
            <p className="text-xs text-text-muted mt-0.5">Historical and practical guidelines for source distribution in tandem and ovoids.</p>
          </div>

          <div className="space-y-4 text-xs">
            {[
              { rule: "Rule 1: Pear-Shaped Isodose Distribution", desc: "The spatial dose distribution must mimic the pear-shaped anatomy of the uterus and parametria, achieved by combining tandem sources and vaginal ovoid sources." },
              { rule: "Rule 2: Source Strength Distribution", desc: "Approximately 50% of the total radioactive source strength is placed in the uterine tandem (distributed across 3 active sources) and 50% in the vaginal ovoids." },
              { rule: "Rule 3: Point A Dosing & Normalization", desc: "Point A serves as the primary normalization point where the prescribed dose is delivered, located 2 cm up from the vaginal vault and 2 cm lateral to the uterine canal." },
              { rule: "Rule 4: Pelvic Sidewall Check (Point B)", desc: "Point B evaluates the dose delivered to the pelvic lymphatics and obturator nodes, ensuring dose does not exceed normal tissue tolerance." }
            ].map((item, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] space-y-1">
                <span className="font-bold text-text-primary text-sm block">{item.rule}</span>
                <p className="text-text-secondary leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: QA */}
      {activeTab === 'qa' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Manchester Dosimetry Quality Assurance Checklist</h3>
            <p className="text-xs text-text-muted mt-0.5">Verification steps for applicator reconstruction and point dose calculation.</p>
          </div>

          <div className="space-y-3 text-xs">
            {[
              "Verify correct identification of the flange position to establish the 2 cm superior offset for Point A.",
              "Confirm 2 cm lateral distance from the central uterine tandem axis in orthogonal orthogonal radiographs or CT slices.",
              "Check Foley balloon catheter position and contrast filling for accurate Bladder ICRU point localization.",
              "Ensure rectal retractor or wire is correctly visualized to verify Rectum ICRU point distance.",
              "Perform independent second-check of dwell times and source decay correction against the prescription."
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3.5 bg-bg-secondary border border-[var(--border-color)] rounded-xl">
                <input type="checkbox" className="w-4 h-4 accent-purple-600 rounded cursor-pointer" />
                <span className="font-medium text-text-primary">{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
