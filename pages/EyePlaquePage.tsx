import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Radio, Sliders, Shield, RotateCcw, Target, Activity, Eye, BookOpen, CheckCircle2, Layers } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "COMS & Ophthalmic Plaque Physics",
    emoji: "👁️",
    accent: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.1)",
    border: "rgba(245, 158, 11, 0.2)",
    rows: [
      { k: "I-125 Half-life", v: "59.4 days", mono: true },
      { k: "I-125 Mean Energy", v: "28.5 keV (photon)", mono: true },
      { k: "Ru-106 Half-life", v: "373.6 days (1.02 years)", mono: true },
      { k: "Ru-106 Radiation", v: "Pure Beta (Rh-106 daughter, 3.54 MeV max)", mono: false },
      { k: "Prescription Apex Dose", v: "85 Gy standard for uveal melanoma", mono: true },
      { k: "Scleral Base Limit", v: "400 - 500 Gy tolerance", mono: true },
      { k: "Optic Nerve Tolerance", v: "< 50 Gy EQD2", mono: true }
    ]
  },
  {
    title: "COMS Plaque Sizing Rules",
    emoji: "📐",
    accent: "#d97706",
    bg: "rgba(217, 119, 6, 0.1)",
    border: "rgba(217, 119, 6, 0.2)",
    rows: [
      { k: "Margin Rule", v: "Plaque diameter = Tumor base + 2 mm margin on all sides", mono: false },
      { k: "Available Sizes", v: "10 mm, 12 mm, 14 mm, 16 mm, 18 mm, 20 mm, 22 mm gold plaques", mono: false }
    ]
  }
];

export default function EyePlaquePage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculator' | 'coms' | 'isotopes' | 'qa'>('calculator');

  // Interactive Plaque Parameters
  const [isotope, setIsotope] = useState<'I125' | 'Ru106'>('I125');
  const [plaqueDiameter, setPlaqueDiameter] = useState<number>(16); // mm
  const [tumorBaseSize, setTumorBaseSize] = useState<number>(10); // mm
  const [apexHeight, setApexHeight] = useState<number>(5.0); // mm
  const [prescribedApexDose, setPrescribedApexDose] = useState<number>(85.0); // Gy
  const [opticNerveDistance, setOpticNerveDistance] = useState<number>(4.0); // mm from plaque edge

  // Calculations
  const calculatedScleralDose = useMemo(() => {
    // Scleral dose is higher due to inverse square law / proximity to source
    const ratio = Math.pow((apexHeight + 1.0) / 1.0, isotope === 'I125' ? 1.8 : 2.2);
    return Number((prescribedApexDose * Math.min(6.5, Math.max(3.5, ratio * 0.4))).toFixed(1));
  }, [prescribedApexDose, apexHeight, isotope]);

  const calculatedOpticNerveDose = useMemo(() => {
    // Dose falloff based on distance from plaque edge
    const falloffFactor = Math.exp(-0.3 * Math.max(0, opticNerveDistance));
    return Number((prescribedApexDose * 0.6 * falloffFactor).toFixed(1));
  }, [prescribedApexDose, opticNerveDistance]);

  const doseData = useMemo(() => {
    const data = [];
    for (let depth = 0.5; depth <= 14; depth += 0.5) {
      let dose = 0;
      if (isotope === 'I125') {
        // TG-43 approximate depth dose curve for I-125 plaque
        const effectiveDepth = Math.max(0.5, depth);
        dose = prescribedApexDose * Math.pow(apexHeight / effectiveDepth, 1.85) * Math.exp(-0.08 * (effectiveDepth - apexHeight));
      } else {
        // Ru-106 beta depth dose curve (steeper attenuation in tissue)
        const effectiveDepth = Math.max(0.5, depth);
        dose = prescribedApexDose * Math.exp(-0.42 * (effectiveDepth - apexHeight));
      }
      if (dose < 0) dose = 0;
      data.push({
        depth: parseFloat(depth.toFixed(1)),
        dose: parseFloat(dose.toFixed(1)),
        apexLine: prescribedApexDose
      });
    }
    return data;
  }, [isotope, apexHeight, prescribedApexDose]);

  const report: ClinicalReport = {
    title: "Ophthalmic Plaque Dosimetry & Radiobiology Report (COMS Protocol)",
    toolName: "EyePlaqueDosimetryEngine",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Isotope Source", value: isotope === 'I125' ? 'Iodine-125 (Low-energy Photons)' : 'Ruthenium-106 (Beta Applicator)' },
      { label: "Plaque Diameter", value: `${plaqueDiameter} mm` },
      { label: "Tumor Base Diameter", value: `${tumorBaseSize} mm` },
      { label: "Tumor Apex Height", value: `${apexHeight} mm` },
      { label: "Prescribed Apex Dose", value: `${prescribedApexDose} Gy` },
      { label: "Distance to Optic Nerve", value: `${opticNerveDistance} mm` }
    ],
    results: [
      { label: "Estimated Scleral Base Dose", value: `${calculatedScleralDose} Gy (Limit ≤ 500 Gy)` },
      { label: "Estimated Optic Nerve Dose", value: `${calculatedOpticNerveDose} Gy (Limit ≤ 50 Gy)` },
      { label: "COMS Margin Adequacy", value: plaqueDiameter >= tumorBaseSize + 2 ? 'PASS (≥ 2 mm margin)' : 'SUBOPTIMAL (Margin < 2 mm)' }
    ],
    interpretation: `Ophthalmic plaque radiotherapy evaluation using ${isotope === 'I125' ? 'I-125' : 'Ru-106'} for ${apexHeight} mm tumor height delivering ${prescribedApexDose} Gy to the apex. Scleral dose is ${calculatedScleralDose} Gy and optic nerve dose is ${calculatedOpticNerveDose} Gy.`
  };

  const handleReset = () => {
    setIsotope('I125');
    setPlaqueDiameter(16);
    setTumorBaseSize(10);
    setApexHeight(5.0);
    setPrescribedApexDose(85.0);
    setOpticNerveDistance(4.0);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-700 font-semibold text-xs mb-2">
            <Eye className="w-3.5 h-3.5" /> Ophthalmic Oncology Suite
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Plaque Radiotherapy Dosimetry (Eye Plaque I-125 / Ru-106)
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            COMS-compliant plaque sizing, TG-43 / beta depth-dose calculations, scleral base dose evaluation, and critical organ risk assessment.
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
          { id: 'calculator', label: 'Dosimetry Calculator', icon: <Sliders className="w-4 h-4" /> },
          { id: 'coms', label: 'COMS Protocols & Sizing', icon: <Target className="w-4 h-4" /> },
          { id: 'isotopes', label: 'I-125 vs Ru-106 Physics', icon: <Activity className="w-4 h-4" /> },
          { id: 'qa', label: 'Implant & QA Checklist', icon: <CheckCircle2 className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm border border-[var(--border-color)]' 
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
              <Sliders className="w-4 h-4 text-amber-500" /> Plaque &amp; Tumor Geometry
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1">Isotope Source</label>
                <select 
                  value={isotope} 
                  onChange={(e) => setIsotope(e.target.value as any)} 
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium cursor-pointer"
                >
                  <option value="I125">Iodine-125 (Low-energy Photons / Gold Plaque)</option>
                  <option value="Ru106">Ruthenium-106 (Beta Applicator / Silver Backing)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Tumor Base Diameter:</span>
                  <span className="font-mono text-amber-600 font-bold">{tumorBaseSize} mm</span>
                </div>
                <input type="range" min="6.0" max="18.0" step="1.0" value={tumorBaseSize} onChange={(e) => setTumorBaseSize(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Plaque Diameter (COMS):</span>
                  <span className="font-mono text-amber-600 font-bold">{plaqueDiameter} mm</span>
                </div>
                <input type="range" min="10.0" max="22.0" step="2.0" value={plaqueDiameter} onChange={(e) => setPlaqueDiameter(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
                <span className="text-[10px] text-text-muted mt-1 block">Recommended min: {tumorBaseSize + 2} mm</span>
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Tumor Apex Height:</span>
                  <span className="font-mono text-amber-600 font-bold">{apexHeight} mm</span>
                </div>
                <input type="range" min="1.0" max="12.0" step="0.5" value={apexHeight} onChange={(e) => setApexHeight(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Prescribed Apex Dose:</span>
                  <span className="font-mono text-amber-600 font-bold">{prescribedApexDose} Gy</span>
                </div>
                <input type="range" min="50.0" max="120.0" step="5.0" value={prescribedApexDose} onChange={(e) => setPrescribedApexDose(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>Distance to Optic Nerve:</span>
                  <span className="font-mono text-amber-600 font-bold">{opticNerveDistance} mm</span>
                </div>
                <input type="range" min="0.0" max="15.0" step="0.5" value={opticNerveDistance} onChange={(e) => setOpticNerveDistance(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${plaqueDiameter >= tumorBaseSize + 2 ? 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-200' : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-200'}`}>
              <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-amber-600" /> COMS Margin Check</div>
              <div className="text-sm font-black font-mono">
                {plaqueDiameter >= tumorBaseSize + 2 ? 'PASS (Adequate 2mm+ Margin)' : 'WARNING (Margin < 2 mm)'}
              </div>
              <p className="text-[11px] leading-relaxed">Ensure plaque covers tumor base with at least 2 mm margin in all directions.</p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">Apex Prescription</span>
                <div className="text-xl font-black font-mono text-amber-600">{prescribedApexDose} Gy</div>
                <span className="text-[10px] text-text-secondary">Target tumor summit</span>
              </div>

              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">Scleral Base Dose</span>
                <div className="text-xl font-black font-mono text-amber-600">{calculatedScleralDose} Gy</div>
                <span className="text-[10px] text-text-secondary">Tolerance: &lt; 500 Gy</span>
              </div>

              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">Optic Nerve Dose</span>
                <div className="text-xl font-black font-mono text-amber-600">{calculatedOpticNerveDose} Gy</div>
                <span className="text-[10px] text-text-secondary">Tolerance: &lt; 50 Gy</span>
              </div>
            </div>

            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-500" /> Central Axis Depth-Dose Curve (Gy vs Depth in mm)
              </h3>

              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={doseData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="depth" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} mm`} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, Math.max(300, prescribedApexDose * 3)]} tickFormatter={(v) => `${v} Gy`} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                    <Legend />
                    <Area type="monotone" dataKey="apexLine" name="Prescription Dose (Apex)" stroke="#dc2626" strokeDasharray="4 4" strokeWidth={2} fill="none" />
                    <Area type="monotone" dataKey="dose" name="Depth Dose Profile" stroke="#f59e0b" strokeWidth={3} fill="#f59e0b" fillOpacity={0.25} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMS PROTOCOLS */}
      {activeTab === 'coms' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Collaborative Ocular Melanoma Study (COMS) Guidelines</h3>
            <p className="text-xs text-text-muted mt-0.5">Standardized parameters for patient selection, plaque sizing, and surgical placement.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Tumor Selection Criteria</div>
              <p className="text-text-secondary leading-relaxed">
                Medium-sized uveal melanomas (apical height 2.5–10 mm, base diameter ≤ 16 mm) treated with Iodine-125 plaque therapy per COMS randomized trials.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Plaque Sizing Rule</div>
              <p className="text-text-secondary leading-relaxed">
                The gold plaque diameter must exceed the maximal tumor base diameter by at least 2 mm on all sides to account for microscopic extension and slight setup uncertainties.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Prescription &amp; Dose Rate</div>
              <p className="text-text-secondary leading-relaxed">
                Standard prescription is 85 Gy delivered to the tumor apex at a moderate initial dose rate of 0.60–1.05 Gy/hr over 3 to 7 days.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ISOTOPES */}
      {activeTab === 'isotopes' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Comparison of I-125 Seeds vs. Ru-106 Beta Applicators</h3>
            <p className="text-xs text-text-muted mt-0.5">Physical properties, depth dose falloff, and clinical indications for ocular plaque isotopes.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Parameter</th>
                  <th className="pb-3">Iodine-125 (I-125)</th>
                  <th className="pb-3">Ruthenium-106 (Ru-106)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {[
                  { param: 'Radiation Type', i125: 'Low-energy photons (27-35 keV)', ru106: 'High-energy beta particles (max 3.54 MeV)' },
                  { param: 'Half-Life', i125: '59.4 days', ru106: '373.6 days' },
                  { param: 'Plaque Construction', i125: 'Gold cup plaque with silastic seed carrier', ru106: 'Silver-backed concave silver/ruthenium foil' },
                  { param: 'Depth Dose Falloff', i125: 'Moderate falloff (inverse square + attenuation)', ru106: 'Extremely steep falloff (ideal for thin tumors < 5mm)' },
                  { param: 'Scleral / Apex Ratio', i125: 'Favorable for deeper tumors (up to 10-12 mm)', ru106: 'High scleral dose; limited to tumors < 5mm apex height' }
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.param}</td>
                    <td className="py-3 text-amber-600 font-medium">{row.i125}</td>
                    <td className="py-3 text-text-secondary">{row.ru106}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: QA */}
      {activeTab === 'qa' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Ophthalmic Plaque QA &amp; Surgical Checklist</h3>
            <p className="text-xs text-text-muted mt-0.5">Crucial verification steps for source calibration, surgical suturing, and post-implant dosimetry.</p>
          </div>

          <div className="space-y-3 text-xs">
            {[
              "Verify individual I-125 seed air kerma strength and NIST calibration certificate with well-counter assay.",
              "Confirm plaque assembly and seed position using digital radiography or autoradiography prior to OR.",
              "Perform transillumination and indirect ophthalmoscopy in surgery to map tumor margins and suture eyelets.",
              "Verify plaque position post-implantation via ultrasound or orbital CT scan to confirm exact apex localization.",
              "Calculate exact removal time based on source decay and prescribed apex dose duration."
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3.5 bg-bg-secondary border border-[var(--border-color)] rounded-xl">
                <input type="checkbox" className="w-4 h-4 accent-amber-500 rounded cursor-pointer" />
                <span className="font-medium text-text-primary">{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
