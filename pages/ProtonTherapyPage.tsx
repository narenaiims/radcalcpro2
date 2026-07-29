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
  RotateCcw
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

  const reportData: ClinicalReport = useMemo(() => {
    return {
      title: "Proton Therapy Physical & Radiobiological Analysis Report",
      toolName: "ProtonTherapy",
      parameters: [
        { label: 'Radiation Type', value: 'Heavy Charged Particles (Protons)' },
        { label: 'Reference Photon Energy', value: '6 MV Photons' },
        { label: 'Standard Proton RBE', value: '1.1 (Generic Clinical Constant)' },
        { label: 'Range Uncertainty', value: '3.5% + 1mm (Safety Margin)' },
      ],
      results: [
        { label: 'Peak Characteristic', value: 'Bragg Peak at depth (Finite Range, Zero Exit Dose)' },
        { label: 'SOBP', value: 'Spread-Out Bragg Peak for target coverage' },
        { label: 'Distal Edge RBE', value: 'Elevated RBE (up to 1.3 - 1.5) at end of range' },
      ],
      interpretation: `Proton therapy provides physical selectivity via Bragg Peak energy deposition, eliminating distal exit dose and reducing integral dose to normal tissue.`
    };
  }, []);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar 
        data={SIDEBAR_DATA} 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        onOpen={() => setIsSidebarOpen(true)} 
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Zap className="w-5 h-5 text-sky-600" />
            Proton Therapy Physics &amp; Radiobiology
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Bragg Peak depth-dose analysis, RBE 1.1 considerations &amp; SOBP principles
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton report={reportData} />
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-text-primary text-xs font-semibold rounded-lg transition"
            title="Reset"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Key Concepts */}
        <div className="lg:col-span-4 space-y-4">
          <section className="bg-bg-primary border border-[var(--border-color)] rounded-xl p-4 shadow-2xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-sky-500" /> Core Principles
            </h2>
            
            <div className="space-y-3">
              {[
                { title: "Bragg Peak", desc: "The phenomenon where protons deposit most of their energy at a specific depth, followed by a sharp drop-off." },
                { title: "SOBP", desc: "Spread-Out Bragg Peak: Superimposing multiple Bragg peaks of different energies to cover a target volume." },
                { title: "RBE of 1.1", desc: "Protons are roughly 10% more biologically effective than megavoltage photons." },
                { title: "Range Uncertainty", desc: "Sensitivity to tissue density variations (CT Hounsfield units) and patient motion." }
              ].map((item, i) => (
                <div key={i} className="p-3 rounded-lg bg-bg-secondary border border-[var(--border-color)]">
                  <h3 className="text-xs font-bold text-text-primary mb-0.5">{item.title}</h3>
                  <p className="text-[11px] text-slate-600 leading-normal">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-bg-primary border border-[var(--border-color)] rounded-xl p-4 shadow-2xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-emerald-500" /> Clinical Advantages
            </h3>
            <ul className="space-y-2">
              {[
                "Reduced integral dose to normal tissues",
                "No exit dose beyond the target",
                "Ideal for pediatric malignancies",
                "Superior for base of skull & CNS lesions"
              ].map((text, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-text-primary">
                  <ChevronRight className="w-3.5 h-3.5 text-sky-500 mt-0.5 shrink-0" />
                  {text}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right Column: Visualizations */}
        <div className="lg:col-span-8 space-y-4">
          {/* Depth Dose Chart */}
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-xl p-5 shadow-2xs h-[420px] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">Depth Dose Distribution</h3>
                <p className="text-[11px] text-text-muted">Comparison between Photons (6MV) and Protons</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                  <div className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Proton
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Photon
                </div>
              </div>
            </div>

            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={BRAGG_PEAK_DATA} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="colorProton" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis 
                    dataKey="depth" 
                    stroke="#64748b" 
                    fontSize={10} 
                    tickFormatter={(v) => `${v} cm`}
                    label={{ value: 'Depth (cm)', position: 'insideBottom', offset: -5, fontSize: 10, fill: '#64748b' }}
                  />
                  <YAxis 
                    stroke="#64748b" 
                    fontSize={10} 
                    domain={[0, 110]}
                    tickFormatter={(v) => `${v}%`}
                    label={{ value: 'Relative Dose', angle: -90, position: 'insideLeft', fontSize: 10, fill: '#64748b' }}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }}
                    itemStyle={{ fontSize: '11px' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="proton" 
                    stroke="#0284c7" 
                    strokeWidth={2.5} 
                    fillOpacity={1} 
                    fill="url(#colorProton)" 
                    animationDuration={1000}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="photon" 
                    stroke="#94a3b8" 
                    strokeWidth={2} 
                    strokeDasharray="4 4"
                    fill="transparent"
                    animationDuration={1000}
                  />
                  <ReferenceLine x={10} stroke="#e11d48" strokeDasharray="3 3" label={{ value: 'Bragg Peak', position: 'top', fill: '#e11d48', fontSize: 10 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Comparison Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-bg-primary border border-[var(--border-color)] rounded-xl p-4 shadow-2xs">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 bg-sky-50 rounded-lg">
                  <Activity className="text-sky-600 w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-text-primary">Physical Selectivity</h4>
              </div>
              <p className="text-xs text-slate-600 leading-normal">
                Protons have a finite range. Beyond the Bragg peak, the dose drops to near zero, sparing critical structures located deep to the target.
              </p>
            </div>
            <div className="bg-bg-primary border border-[var(--border-color)] rounded-xl p-4 shadow-2xs">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 bg-rose-50 rounded-lg">
                  <TrendingUp className="text-rose-600 w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-text-primary">Biological Effect</h4>
              </div>
              <p className="text-xs text-slate-600 leading-normal">
                The LET increases as protons slow down, reaching a maximum at the distal edge of the SOBP. This leads to a slight increase in RBE at the end of the range.
              </p>
            </div>
          </div>

          {/* Warning Box */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3">
            <AlertCircle className="text-amber-600 w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-amber-900 mb-0.5">Clinical Note: Range Uncertainty</h4>
              <p className="text-xs text-amber-800 leading-normal">
                Range uncertainty (typically 3.5% + 1mm) is a critical factor in proton planning. Beams are rarely pointed directly at critical OARs to avoid "overshoot" due to density variations.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
