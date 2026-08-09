import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, 
  Info, 
  Target, 
  ChevronRight, 
  BookOpen, 
  Activity,
  Shield,
  Layers,
  TrendingUp,
  AlertCircle,
  RotateCcw,
  Cpu,
  Compass,
  Building2,
  Users,
  CheckCircle2,
  Sliders
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceLine,
  Legend
} from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Proton Physics & Formulas",
    emoji: "⚛️",
    accent: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.1)",
    border: "rgba(56, 189, 248, 0.2)",
    rows: [
      { k: "Rest Energy", v: "938.3 MeV", mono: true },
      { k: "Range-Energy", v: "R ≈ 0.022 × E^1.77 (cm)", mono: true },
      { k: "Range Uncertainty", v: "3.5% of range + 1.0 mm", mono: true },
      { k: "Clinical RBE", v: "1.1 (constant standard)", mono: true },
      { k: "Distal LET Spike", v: "Up to 10–20 keV/μm", mono: true },
      { k: "Spot Size (σ)", v: "3.0 – 10.0 mm in air", mono: true }
    ]
  },
  {
    title: "Clinical Indications",
    emoji: "🎯",
    accent: "#10b981",
    bg: "rgba(16, 185, 129, 0.1)",
    border: "rgba(16, 185, 129, 0.2)",
    rows: [
      { k: "Skull Base", v: "Chordoma & Chondrosarcoma", mono: false },
      { k: "Pediatric", v: "Medulloblastoma / Craniospinal", mono: false },
      { k: "Ocular", v: "Uveal Melanoma", mono: false },
      { k: "Thoracic", v: "Stage III NSCLC / Esophageal", mono: false }
    ]
  }
];

export default function ProtonTherapyPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculator' | 'sobp' | 'rbe' | 'indications' | 'qa'>('calculator');

  // Calculator states
  const [calcMode, setCalcMode] = useState<'energyToRange' | 'rangeToEnergy'>('energyToRange');
  const [energyMeV, setEnergyMeV] = useState<number>(160); // MeV
  const [targetDepthCm, setTargetDepthCm] = useState<number>(15.0); // cm
  const [sobpWidthCm, setSobpWidthCm] = useState<number>(4.0); // cm

  // Calculated Range from Energy: R = 0.022 * E^1.77
  const calculatedRangeCm = useMemo(() => {
    return Number((0.022 * Math.pow(energyMeV, 1.77)).toFixed(2));
  }, [energyMeV]);

  // Calculated Energy from Depth: E = (R / 0.022)^(1 / 1.77)
  const calculatedEnergyMeV = useMemo(() => {
    return Number(Math.pow(targetDepthCm / 0.022, 1 / 1.77).toFixed(1));
  }, [targetDepthCm]);

  // Range uncertainty margin: 3.5% of range + 1 mm
  const rangeUncertaintyCm = useMemo(() => {
    const range = calcMode === 'energyToRange' ? calculatedRangeCm : targetDepthCm;
    return Number((0.035 * range + 0.1).toFixed(2));
  }, [calcMode, calculatedRangeCm, targetDepthCm]);

  // SOBP depth dose curve data generator
  const sobpData = useMemo(() => {
    const data = [];
    const distalDepth = calcMode === 'energyToRange' ? calculatedRangeCm : targetDepthCm;
    const proximalDepth = Math.max(0, distalDepth - sobpWidthCm);

    for (let d = 0; d <= distalDepth + 4; d += 0.5) {
      let dose = 10;
      if (d >= proximalDepth && d <= distalDepth) {
        dose = 100; // Flat SOBP region
      } else if (d < proximalDepth) {
        // Entrance buildup
        dose = Math.min(100, 30 + 70 * (d / Math.max(0.1, proximalDepth)));
      } else {
        // Falloff region
        const falloffDist = d - distalDepth;
        dose = Math.max(0, 100 * Math.exp(-1.8 * falloffDist));
      }
      data.push({
        depth: parseFloat(d.toFixed(1)),
        dose: parseFloat(dose.toFixed(1)),
        distalLimit: d === Math.round(distalDepth * 2) / 2 ? 100 : 0
      });
    }
    return data;
  }, [calcMode, calculatedRangeCm, targetDepthCm, sobpWidthCm]);

  const reportData: ClinicalReport = useMemo(() => {
    const activeRange = calcMode === 'energyToRange' ? calculatedRangeCm : targetDepthCm;
    const activeEnergy = calcMode === 'energyToRange' ? energyMeV : calculatedEnergyMeV;
    return {
      title: "Proton Therapy Dosimetry & Range Verification Report",
      toolName: "ProtonTherapyMasterclass",
      parameters: [
        { label: "Calculation Mode", value: calcMode === 'energyToRange' ? 'Beam Energy to Tissue Range' : 'Target Depth to Required Beam Energy' },
        { label: "Beam Energy", value: `${activeEnergy} MeV` },
        { label: "Target Depth (R80)", value: `${activeRange} cm` },
        { label: "SOBP Width", value: `${sobpWidthCm} cm` },
        { label: "Range Uncertainty Margin", value: `± ${rangeUncertaintyCm} cm (3.5% + 1 mm)` }
      ],
      results: [
        { label: "Distal Falloff", value: "Steep dose gradient (zero exit dose beyond range)" },
        { label: "Clinical RBE", value: "1.1 constant (with variable distal LET boost)" }
      ],
      interpretation: `Proton beam delivery at ${activeEnergy} MeV provides a therapeutic range of ${activeRange} cm with a ${sobpWidthCm} cm SOBP. Range uncertainty requires a distal margin of ${rangeUncertaintyCm} cm.`
    };
  }, [calcMode, calculatedRangeCm, targetDepthCm, energyMeV, calculatedEnergyMeV, sobpWidthCm, rangeUncertaintyCm]);

  const handleReset = () => {
    setCalcMode('energyToRange');
    setEnergyMeV(160);
    setTargetDepthCm(15.0);
    setSobpWidthCm(4.0);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold text-xs mb-2">
            <Zap className="w-3.5 h-3.5" /> Advanced Particle Therapy Suite
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Proton Therapy Dosimetry &amp; Range Calculation Engine
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Practical range-energy calculators, SOBP depth-dose profiling, range uncertainty margins, variable RBE modeling, and clinical commissioning QA.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={reportData} />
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
          { id: 'calculator', label: 'Range & Energy Calculator', icon: <Sliders className="w-4 h-4" /> },
          { id: 'sobp', label: 'SOBP & Depth Dose', icon: <Activity className="w-4 h-4" /> },
          { id: 'rbe', label: 'Variable RBE & LET', icon: <Target className="w-4 h-4" /> },
          { id: 'indications', label: 'Clinical Indications', icon: <Shield className="w-4 h-4" /> },
          { id: 'qa', label: 'Commissioning & QA', icon: <CheckCircle2 className="w-4 h-4" /> }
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

      {/* TAB 1: CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-600" /> Range-Energy Solver
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1">Calculation Direction</label>
                <select
                  value={calcMode}
                  onChange={(e) => setCalcMode(e.target.value as any)}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold outline-none cursor-pointer"
                >
                  <option value="energyToRange">Beam Energy (MeV) ➔ Tissue Range (cm)</option>
                  <option value="rangeToEnergy">Target Depth (cm) ➔ Required Energy (MeV)</option>
                </select>
              </div>

              {calcMode === 'energyToRange' ? (
                <div>
                  <div className="flex justify-between font-medium text-text-secondary mb-1">
                    <span>Proton Beam Energy:</span>
                    <span className="font-mono text-sky-600 font-bold">{energyMeV} MeV</span>
                  </div>
                  <input type="range" min="70" max="250" step="5" value={energyMeV} onChange={(e) => setEnergyMeV(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
                </div>
              ) : (
                <div>
                  <div className="flex justify-between font-medium text-text-secondary mb-1">
                    <span>Target Depth (Distal Edge):</span>
                    <span className="font-mono text-sky-600 font-bold">{targetDepthCm} cm</span>
                  </div>
                  <input type="range" min="2.0" max="32.0" step="0.5" value={targetDepthCm} onChange={(e) => setTargetDepthCm(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
                </div>
              )}

              <div>
                <div className="flex justify-between font-medium text-text-secondary mb-1">
                  <span>SOBP Width:</span>
                  <span className="font-mono text-sky-600 font-bold">{sobpWidthCm} cm</span>
                </div>
                <input type="range" min="1.0" max="10.0" step="0.5" value={sobpWidthCm} onChange={(e) => setSobpWidthCm(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 dark:bg-sky-950/30 dark:border-sky-900/50 dark:text-sky-200 text-xs space-y-1.5">
              <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-sky-600" /> Range Uncertainty Safety</div>
              <div className="text-sm font-black font-mono">
                ± {rangeUncertaintyCm} cm margin
              </div>
              <p className="text-[11px] leading-relaxed">Computed as 3.5% of range + 1.0 mm setup/CT calibration uncertainty per ICRU guidelines.</p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">
                  {calcMode === 'energyToRange' ? 'Calculated Range (R80)' : 'Required Beam Energy'}
                </span>
                <div className="text-2xl font-black font-mono text-sky-600">
                  {calcMode === 'energyToRange' ? `${calculatedRangeCm} cm` : `${calculatedEnergyMeV} MeV`}
                </div>
                <span className="text-[10px] text-text-secondary">Water equivalent thickness</span>
              </div>

              <div className="p-5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">Range Uncertainty Margin</span>
                <div className="text-2xl font-black font-mono text-amber-600">± {rangeUncertaintyCm} cm</div>
                <span className="text-[10px] text-text-secondary">Mandatory distal safety buffer</span>
              </div>
            </div>

            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-600" /> Spread-Out Bragg Peak (SOBP) Profile Preview
              </h3>

              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sobpData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="depth" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} cm`} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 110]} tickFormatter={(v) => `${v}%`} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                    <Legend />
                    <Area type="monotone" dataKey="dose" name="SOBP Dose (%)" stroke="#0284c7" strokeWidth={3} fill="#0284c7" fillOpacity={0.25} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SOBP & DEPTH DOSE */}
      {activeTab === 'sobp' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Spread-Out Bragg Peak (SOBP) Physics</h3>
            <p className="text-xs text-text-muted mt-0.5">How monoenergetic Bragg peaks are superimposed to cover tumors of finite thickness.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Monoenergetic Bragg Peak</div>
              <p className="text-text-secondary leading-relaxed">
                A single proton beam of fixed energy has a very narrow high-dose region (Bragg peak) spanning only a few millimeters. While ideal for tiny targets (e.g. intracranial radiosurgery), tumors are typically centimeters thick.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Superposition &amp; SOBP</div>
              <p className="text-text-secondary leading-relaxed">
                By modulating beam energies (using range shifters or a variable cyclotron/synchrotron), multiple Bragg peaks of decreasing energies and weights are stacked together to form a uniform dose plateau (SOBP) covering the entire tumor volume.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: VARIABLE RBE & LET */}
      {activeTab === 'rbe' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Variable RBE and Linear Energy Transfer (LET)</h3>
            <p className="text-xs text-text-muted mt-0.5">Understanding the clinical RBE = 1.1 assumption vs. biological reality at the distal edge.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Clinical Standard (RBE = 1.1)</div>
              <p className="text-text-secondary leading-relaxed">
                Globally, clinical trials and treatment planning systems assume a constant RBE of 1.1 across the entire SOBP, meaning protons are 10% more biologically effective than 6 MV photons.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">LET Elevation at Distal Edge</div>
              <p className="text-text-secondary leading-relaxed">
                As protons slow down near the end of their range, Linear Energy Transfer (LET) spikes from ~1 keV/μm up to 10–20+ keV/μm. This causes local biological effectiveness to rise to 1.3 – 1.5.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">Clinical Implication</div>
              <p className="text-text-secondary leading-relaxed">
                If serial organs-at-risk (like the brainstem or spinal cord) sit immediately distal to the target, biological hotspot toxicity can occur due to increased RBE, requiring careful beam angle optimization.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: INDICATIONS */}
      {activeTab === 'indications' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Primary Clinical Indications for Proton Therapy</h3>
            <p className="text-xs text-text-muted mt-0.5">Where proton therapy provides the greatest clinical therapeutic gain over advanced photons.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Disease Site</th>
                  <th className="pb-3">Primary Rationale</th>
                  <th className="pb-3">Critical Organ Spared</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {[
                  { site: 'Pediatric CNS (Medulloblastoma)', rationale: 'CSI with proton scatter reduction prevents cognitive decline & secondary malignancies', organ: 'Normal developing brain & temporal lobes' },
                  { site: 'Skull Base (Chordoma / Chondrosarcoma)', rationale: 'High dose escalation required adjacent to critical neural structures', organ: 'Brainstem & optic chiasm' },
                  { site: 'Head and Neck (Sinonasal / Adenoid Cystic)', rationale: 'Unmatched conformity sparing salivary glands and optical pathways', organ: 'Parotid glands & optic nerves' },
                  { site: 'Thoracic (Stage III NSCLC)', rationale: 'Reduces cardiac toxicity and radiation pneumonitis compared to IMRT', organ: 'Heart & normal lung parenchyma' }
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.site}</td>
                    <td className="py-3 text-sky-600 font-medium">{row.rationale}</td>
                    <td className="py-3 text-text-secondary">{row.organ}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: QA */}
      {activeTab === 'qa' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Proton Commissioning &amp; Quality Assurance (QA) Checklist</h3>
            <p className="text-xs text-text-muted mt-0.5">Rigorous daily and annual checks required for pencil-beam scanning (PBS) delivery systems.</p>
          </div>

          <div className="space-y-3 text-xs">
            {[
              "Perform absolute dose calibration in water tank using Farmer-type ionization chamber per TRS-398 / TG-224 protocols.",
              "Verify proton beam range (R80) constancy using multi-layer ionization chambers (MLIC) or water scanning tanks within ± 1 mm.",
              "Measure pencil beam spot size (sigma in air) across all energy layers using scintillator screens or strip ionization chambers.",
              "Validate SOBP modulation width, distal falloff gradient, and penumbra profiles against treatment planning system (TPS) commissioning data.",
              "Check patient positioning image guidance systems (CBCT / 2D orthogonal X-ray) alignment with proton nozzle isocenter."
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
