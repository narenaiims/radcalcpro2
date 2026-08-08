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
  ReferenceLine
} from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

// ─── TYPES & CONSTANTS ───────────────────────────────────────────────────────

const BRAGG_PEAK_DATA = [
  { depth: 0, photon: 100, proton: 30 },
  { depth: 1, photon: 95, proton: 31 },
  { depth: 2, photon: 90, proton: 32 },
  { depth: 3, photon: 85, proton: 33 },
  { depth: 4, photon: 80, proton: 34 },
  { depth: 5, photon: 75, proton: 35 },
  { depth: 6, photon: 70, proton: 37 },
  { depth: 7, photon: 66, proton: 40 },
  { depth: 8, photon: 62, proton: 45 },
  { depth: 9, photon: 58, proton: 55 },
  { depth: 10, photon: 55, proton: 100 }, // Bragg Peak
  { depth: 10.2, photon: 54, proton: 10 },
  { depth: 10.5, photon: 53, proton: 2 },
  { depth: 11, photon: 52, proton: 0 },
  { depth: 12, photon: 50, proton: 0 },
  { depth: 13, photon: 48, proton: 0 },
  { depth: 14, photon: 46, proton: 0 },
  { depth: 15, photon: 44, proton: 0 },
];

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Proton Physics",
    emoji: "⚛️",
    accent: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.1)",
    border: "rgba(56, 189, 248, 0.2)",
    rows: [
      { k: "Mass", v: "1.67 × 10⁻²⁷ kg", mono: true },
      { k: "Rest Energy", v: "938.3 MeV", mono: true },
      { k: "Charge", v: "+1.6 × 10⁻¹⁹ C", mono: true },
      { k: "Interaction", v: "Coulomb (Inelastic)", mono: false },
      { k: "Bragg Peak", v: "End-of-range peak", mono: false },
      { k: "SOBP", v: "Summed Bragg Peaks", mono: false },
      { k: "Range", v: "∝ Energy¹·⁷⁸", mono: true },
      { k: "Scattering", v: "Multiple Coulomb (MCS)", mono: false },
    ]
  },
  {
    title: "Radiobiology",
    emoji: "🧬",
    accent: "#f43f5e",
    bg: "rgba(244, 63, 94, 0.1)",
    border: "rgba(244, 63, 94, 0.2)",
    rows: [
      { k: "RBE", v: "1.1 (Clinical standard)", mono: true },
      { k: "LET", v: "0.5–2.0 keV/μm (avg)", mono: true },
      { k: "Distal LET", v: "Up to 10+ keV/μm", mono: true },
      { k: "OER", v: "2.5–3.0 (Low LET)", mono: true },
      { k: "Cell Cycle", v: "Sensitive in G2/M", mono: false },
      { k: "Repair", v: "Sublethal damage repair", mono: false },
    ]
  },
  {
    title: "Clinical Delivery",
    emoji: "🏥",
    accent: "#10b981",
    bg: "rgba(16, 185, 129, 0.1)",
    border: "rgba(16, 185, 129, 0.2)",
    rows: [
      { k: "PBS", v: "Pencil Beam Scanning", mono: false },
      { k: "DS", v: "Double Scattering", mono: false },
      { k: "Aperture", v: "Brass (for DS)", mono: false },
      { k: "Compensator", v: "Lucite/Wax (for DS)", mono: false },
      { k: "Snout", v: "Holds apertures/shifters", mono: false },
      { k: "Spot Size", v: "3–10 mm (sigma)", mono: true },
    ]
  }
];

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function ProtonTherapyPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'physics' | 'engineering' | 'clinical' | 'benefits'>('overview');
  const [selectedFacilityComponent, setSelectedFacilityComponent] = useState<'accelerator' | 'transport' | 'gantry'>('accelerator');
  const [customEnergy, setCustomEnergy] = useState<number>(150); // MeV

  const estimatedRange = useMemo(() => {
    // Rough empirical formula for proton range in water: R ≈ 0.022 * E^1.77 (cm)
    return (0.022 * Math.pow(customEnergy, 1.77)).toFixed(1);
  }, [customEnergy]);

  const reportData: ClinicalReport = useMemo(() => {
    return {
      title: "Proton Therapy Physical & Radiobiological Analysis Report",
      toolName: "ProtonTherapy",
      parameters: [
        { label: 'Radiation Type', value: 'Heavy Charged Particles (Protons)' },
        { label: 'Reference Photon Energy', value: '6 MV Photons' },
        { label: 'Standard Proton RBE', value: '1.1 (Generic Clinical Constant)' },
        { label: 'Range Uncertainty', value: '3.5% + 1mm (Safety Margin)' },
        { label: 'Beam Energy', value: `${customEnergy} MeV` },
        { label: 'Estimated Range in Tissue', value: `${estimatedRange} cm` },
      ],
      results: [
        { label: 'Peak Characteristic', value: 'Bragg Peak at depth (Finite Range, Zero Exit Dose)' },
        { label: 'SOBP', value: 'Spread-Out Bragg Peak for target coverage' },
        { label: 'Distal Edge RBE', value: 'Elevated RBE (up to 1.3 - 1.5) at end of range' },
      ],
      interpretation: `Proton therapy at ${customEnergy} MeV yields an estimated range of ${estimatedRange} cm in tissue, providing physical selectivity via Bragg Peak energy deposition and eliminating distal exit dose.`
    };
  }, [customEnergy, estimatedRange]);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar 
        data={SIDEBAR_DATA} 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        onOpen={() => setIsSidebarOpen(true)} 
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2.5 tracking-tight">
            <Zap className="w-6 h-6 text-sky-600 dark:text-sky-400" />
            Proton Therapy Physics &amp; Engineering Masterclass
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 font-medium">
            Bragg Peak depth-dose analysis, 200-ton accelerators, 3-story gantries &amp; clinical indications
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ExportButton report={reportData} />
          <button
            onClick={() => {
              setCustomEnergy(150);
              setSelectedFacilityComponent('accelerator');
              setActiveTab('overview');
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition border border-slate-300 dark:border-slate-700"
            title="Reset"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'overview', label: 'Overview', icon: BookOpen },
          { id: 'physics', label: '1. Core Physics (Bragg Peak)', icon: Activity },
          { id: 'engineering', label: '2. Facility & Engineering', icon: Building2 },
          { id: 'clinical', label: '3. Clinical Workflow', icon: Target },
          { id: 'benefits', label: '4. Who Benefits Most?', icon: Shield },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                isActive 
                  ? 'bg-sky-600 text-white shadow-xs' 
                  : 'bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {/* OVERVIEW TAB */}
        {(activeTab === 'overview' || activeTab === 'physics') && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 shrink-0">
                <Zap className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-1.5">
                  Introduction to Proton Beam Radiotherapy
                </h2>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                  Proton therapy is an advanced form of radiation treatment for cancer. Instead of using traditional X-rays (photons), it uses a targeted beam of protons (positively charged subatomic particles) to destroy tumor cells. Because of the massive machinery required to accelerate these particles, a proton therapy center isn't just a clinic—it is a monumental architectural and engineering marvel designed specifically around the physics of the proton beam.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div 
                onClick={() => setActiveTab('physics')}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-sky-500 dark:hover:border-sky-400 transition group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black text-sky-700 dark:text-sky-400 uppercase tracking-wider">Physics</span>
                  <ChevronRight className="w-4 h-4 text-sky-600 dark:text-sky-400 group-hover:translate-x-1 transition" />
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 mb-1">The Bragg Peak Phenomenon</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-normal">
                  Zero exit dose beyond the tumor boundary due to finite kinetic energy deposition.
                </p>
              </div>

              <div 
                onClick={() => setActiveTab('engineering')}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-emerald-500 dark:hover:border-emerald-400 transition group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">Engineering</span>
                  <ChevronRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition" />
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 mb-1">200-Ton Cyclotrons &amp; Gantries</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-normal">
                  Bedrock shielding, vacuum beam transport lines, and 3-story rotating gantries.
                </p>
              </div>

              <div 
                onClick={() => setActiveTab('clinical')}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-rose-500 dark:hover:border-rose-400 transition group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black text-rose-700 dark:text-rose-400 uppercase tracking-wider">Clinical</span>
                  <ChevronRight className="w-4 h-4 text-rose-600 dark:text-rose-400 group-hover:translate-x-1 transition" />
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 mb-1">Pencil-Beam Scanning &amp; SIB</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-normal">
                  Ultra-precise layer-by-layer painting for pediatric cancers and skull-base tumours.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 1. CORE PHYSICS (BRAGG PEAK) */}
        {(activeTab === 'overview' || activeTab === 'physics') && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                    1. The Core Physics: The "Bragg Peak"
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 font-medium">
                    Comparing traditional photon exponential attenuation vs. proton finite-range Bragg Peak deposition.
                  </p>
                </div>
                
                {/* Interactive Energy Slider */}
                <div className="flex items-center gap-3.5 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
                  <Sliders className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <div>
                    <div className="flex items-center justify-between gap-4 text-xs font-extrabold">
                      <span className="text-slate-600 dark:text-slate-400">Energy:</span>
                      <span className="text-sky-700 dark:text-sky-300 font-mono">{customEnergy} MeV</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      <span>Est. Range:</span>
                      <span className="font-mono text-slate-900 dark:text-slate-100">{estimatedRange} cm</span>
                    </div>
                  </div>
                  <input 
                    type="range" 
                    min="70" 
                    max="250" 
                    step="5"
                    value={customEnergy}
                    onChange={(e) => setCustomEnergy(parseInt(e.target.value))}
                    className="w-28 accent-sky-600 cursor-pointer"
                  />
                </div>
              </div>

              <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed space-y-2.5 font-normal">
                <p>
                  When traditional X-rays enter the body, they deposit their maximum energy just beneath the skin and continue to release energy as they travel completely through the patient, damaging healthy tissue on both the entry and exit paths.
                </p>
                <p>
                  Protons act differently. Because they are heavy, charged particles, they slow down gradually as they interact with atomic electrons in tissue. As they reach the end of their path, their rate of energy loss spikes dramatically—forming the sharp <strong>Bragg Peak</strong>—after which they stop completely. There is practically zero "exit dose" beyond the tumor.
                </p>
              </div>

              {/* Chart */}
              <div className="h-[380px] w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={BRAGG_PEAK_DATA} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <defs>
                      <linearGradient id="colorProtonEnhanced" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" vertical={false} />
                    <XAxis 
                      dataKey="depth" 
                      stroke="#475569" 
                      fontSize={11} 
                      tickFormatter={(v) => `${v} cm`}
                      label={{ value: 'Depth in Tissue (cm)', position: 'insideBottom', offset: -5, fontSize: 11, fill: '#475569' }}
                    />
                    <YAxis 
                      stroke="#475569" 
                      fontSize={11} 
                      domain={[0, 110]}
                      tickFormatter={(v) => `${v}%`}
                      label={{ value: 'Relative Dose (%)', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#475569' }}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px', color: '#f8fafc' }}
                      itemStyle={{ fontSize: '11px', color: '#f8fafc' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="proton" 
                      name="Proton Beam (Bragg Peak)"
                      stroke="#0284c7" 
                      strokeWidth={3} 
                      fillOpacity={1} 
                      fill="url(#colorProtonEnhanced)" 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="photon" 
                      name="Traditional X-Ray (Photon)"
                      stroke="#64748b" 
                      strokeWidth={2} 
                      strokeDasharray="4 4"
                      fill="transparent"
                    />
                    <ReferenceLine x={10} stroke="#e11d48" strokeDasharray="3 3" label={{ value: `Bragg Peak (${estimatedRange} cm)`, position: 'top', fill: '#e11d48', fontSize: 11, fontWeight: 'bold' }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* 2. FACILITY CONCEPT & ENGINEERING */}
        {(activeTab === 'overview' || activeTab === 'engineering') && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-1">
                <Building2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                2. The Facility Concept and Engineering Marvel
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium">
                To create, guide, and deliver this beam, the building itself functions as a giant, highly calibrated machine. The facility is heavily shielded, sometimes built directly into bedrock with concrete walls 10 to 15 feet thick to prevent radiation leakage.
              </p>
            </div>

            {/* Interactive Facility Components */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { 
                  id: 'accelerator', 
                  title: 'The Accelerator', 
                  subtitle: 'Cyclotron or Synchrotron', 
                  icon: Cpu,
                  desc: 'Extracts protons from hydrogen gas and accelerates them to ~2/3 the speed of light (200 tons, 6-12 ft diameter).' 
                },
                { 
                  id: 'transport', 
                  title: 'Beam Transport System', 
                  subtitle: 'Vacuum Tubes & Magnets', 
                  icon: Compass,
                  desc: 'Steers and focuses the high-speed beam down subterranean corridors using powerful dipole and quadrupole magnets.' 
                },
                { 
                  id: 'gantry', 
                  title: 'The Treatment Gantry', 
                  subtitle: '3-Story Rotating Steel Framework', 
                  icon: Building2,
                  desc: 'Weighs over 100 tons, spans 40 feet in diameter, and rotates 360 degrees around the patient for optimal delivery.' 
                },
              ].map((comp) => {
                const isSelected = selectedFacilityComponent === comp.id;
                const Icon = comp.icon;
                return (
                  <div
                    key={comp.id}
                    onClick={() => setSelectedFacilityComponent(comp.id as any)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected 
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 dark:border-emerald-600 shadow-2xs' 
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 mb-2">
                      <div className={`p-2 rounded-lg ${isSelected ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-slate-800'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">{comp.title}</h3>
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{comp.subtitle}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-normal">{comp.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Detailed view of selected facility component */}
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              {selectedFacilityComponent === 'accelerator' && (
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    The Accelerator (Cyclotron or Synchrotron)
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                    The heart of the facility. A cyclotron extracts protons from hydrogen gas by stripping their electrons, then uses massive electromagnets and radiofrequency electric fields to accelerate them in a spiral path until they reach approximately 60% the speed of light (~180,000 km/s). These machines weigh up to <strong className="font-extrabold text-slate-900 dark:text-slate-100">200 tons</strong> and span 6 to 12 feet in diameter, requiring massive superconducting magnets cooled by liquid helium.
                  </p>
                </div>
              )}
              {selectedFacilityComponent === 'transport' && (
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    The Beam Transport System
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                    Once protons reach target energy, they are shot into a high-vacuum beamline tube running behind treatment rooms. Because air molecules would scatter the beam, a deep vacuum is maintained. Heavy magnetic lenses—specifically <strong className="font-extrabold text-slate-900 dark:text-slate-100">dipole magnets</strong> (for bending the beam around corners) and <strong className="font-extrabold text-slate-900 dark:text-slate-100">quadrupole magnets</strong> (for focusing)—steer and shape the beam with sub-millimeter precision.
                  </p>
                </div>
              )}
              {selectedFacilityComponent === 'gantry' && (
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    The Treatment Gantry
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                    When a patient enters a treatment room, they see a clean medical space. However, they are in the center of a monstrous engineering structure. Hidden behind the walls is the gantry—a rotating steel framework <strong className="font-extrabold text-slate-900 dark:text-slate-100">3 to 4 stories tall</strong>, measuring <strong className="font-extrabold text-slate-900 dark:text-slate-100">40 feet in diameter</strong>, and weighing over <strong className="font-extrabold text-slate-900 dark:text-slate-100">100 tons</strong>. It rotates 360 degrees around the patient, bending the proton beam precisely to target the tumor from any angle.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. CLINICAL APPLICATION */}
        {(activeTab === 'overview' || activeTab === 'clinical') && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Target className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                3. Clinical Application: How It's Used
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 font-medium">
                Because the proton beam is so precise, patient preparation and execution demand rigorous clinical protocols.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                {
                  step: '01',
                  title: 'Simulation & 3D Mapping',
                  desc: 'High-resolution MRI and CT scans are fused to create a sub-millimeter 3D virtual model of the tumor and surrounding critical structures.'
                },
                {
                  step: '02',
                  title: 'Rigid Immobilization',
                  desc: 'Patients are fitted with custom thermoplastic molds or rigid mesh masks. Because the beam stops abruptly, even a 1mm shift can cause a miss or overdose.'
                },
                {
                  step: '03',
                  title: 'Pencil-Beam Scanning (PBS)',
                  desc: 'The magnetic gantry rapidly sweeps an ultra-fine proton beam back and forth, essentially "painting" the tumor layer by layer with absolute conformity.'
                },
                {
                  step: '04',
                  title: 'Treatment Session Duration',
                  desc: 'Actual beam delivery lasts only 1 to 3 minutes, though setup and verification imaging take 15 to 30 minutes. The treatment is entirely painless.'
                },
              ].map((item, i) => (
                <div key={i} className="p-4.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex gap-3.5 shadow-2xs">
                  <span className="text-lg sm:text-xl font-black font-mono text-rose-600 dark:text-rose-400 shrink-0">{item.step}</span>
                  <div>
                    <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 mb-1">{item.title}</h3>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-normal">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. WHO BENEFITS MOST? */}
        {(activeTab === 'overview' || activeTab === 'benefits') && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Shield className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                4. Who Benefits Most?
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 font-medium">
                By eliminating the exit dose of radiation, proton therapy is specifically indicated for cases where collateral damage must be avoided at all costs.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-5 rounded-xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/80 space-y-2.5 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-sky-600 text-white rounded-lg">
                    <Users className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-sky-950 dark:text-sky-200">Pediatric Cancers</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-normal">
                  Children's developing bodies and brains are exceptionally sensitive to radiation-induced secondary malignancies and cognitive deficits. Proton therapy dramatically reduces integral dose to normal growing tissues, lowering long-term survivorship risks.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 space-y-2.5 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-emerald-600 text-white rounded-lg">
                    <Target className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-emerald-950 dark:text-emerald-200">Tumors Near Vital Organs</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-normal">
                  Complex tumors of the <strong className="font-extrabold">brain, skull base, spinal cord, head &amp; neck, and prostate</strong>, as well as lesions immediately abutting the <strong className="font-extrabold">heart and lungs</strong>, where traditional photon exit dose would cause unacceptable organ toxicity.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
