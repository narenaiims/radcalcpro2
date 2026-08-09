import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Compass, Sliders, Shield, RotateCcw, Activity, Layers, BookOpen, AlertTriangle, CheckCircle2, Target, FileText } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "CSI Junction Matching Physics",
    emoji: "📐",
    accent: "#0284c7",
    bg: "rgba(2, 132, 199, 0.1)",
    border: "rgba(2, 132, 199, 0.2)",
    rows: [
      { k: "Collimator Angle", v: "θ = arctan(L / 2·SSD) to match cranial divergence", mono: true },
      { k: "Couch Kick Angle", v: "θ_couch = arctan(L_spine / 2·SAD) to match spinal divergence", mono: true },
      { k: "Geometric Gap on Skin", v: "g = (z/SSD1)·(L1/2) + (z/SSD2)·(L2/2)", mono: true },
      { k: "Gap Migration", v: "Periodic shift (0.5 - 1.0 cm every 10-12 Gy) prevents hot/cold myelitis", mono: false }
    ]
  },
  {
    title: "Clinical Protocols",
    emoji: "🧒",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "Standard Dose", v: "23.4 - 36 Gy in 1.5 - 1.8 Gy / fraction", mono: true },
      { k: "Boost", v: "Posterior fossa / tumor bed to 54 - 55.8 Gy", mono: true },
      { k: "Anesthesia", v: "Required for pediatric patients < 6 years old", mono: false },
      { k: "Immobilization", v: "Supine with head/neck thermoplastic mask + spine board", mono: false }
    ]
  }
];

const CSI_GUIDELINES_TABLE = [
  { parameter: "Cranial Field Length (L1)", standard: "15 - 22 cm typically", clinicalNote: "Encompasses cribriform plate to inferior margin at C2-C3 interspace." },
  { parameter: "Spinal Field Upper Border", standard: "C2 - C3 Interspace", clinicalNote: "Must match lower cranial field edge exactly at skin/depth." },
  { parameter: "Junction Migration Interval", standard: "Every 6 - 10 Gy (e.g. at 12 & 24 Gy)", clinicalNote: "Smears out junction dose gradient, preventing spinal cord myelopathy." },
  { parameter: "Source-to-Surface Distance (SSD)", standard: "100 cm (Cranial) / Extended SSD (Spine)", clinicalNote: "Extended SSD or SAD setup for spine depending on Linac capability." }
];

export default function CSIPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculator' | 'migration' | 'technique' | 'guidelines'>('calculator');

  // Calculator states
  const [cranialFieldLength, setCranialFieldLength] = useState<number>(20.0); // cm
  const [depthOfJunction, setDepthOfJunction] = useState<number>(5.0); // cm
  const [ssdCranial, setSsdCranial] = useState<number>(100.0); // cm
  const [ssdSpine, setSsdSpine] = useState<number>(115.0); // cm (extended SSD)
  const [totalPrescriptionGy, setTotalPrescriptionGy] = useState<number>(36.0); // Gy

  // Collimator angle calculation (arctan(L / 2*SSD))
  const collimatorAngle = useMemo(() => {
    const angle = Math.atan(cranialFieldLength / (2 * ssdCranial)) * (180 / Math.PI);
    return Number(angle.toFixed(1));
  }, [cranialFieldLength, ssdCranial]);

  // Calculated geometric skin gap
  const geometricSkinGap = useMemo(() => {
    // g = (depth / SSD1) * (L1 / 2) + (depth / SSD2) * (L2 / 2) - simplified for single junction boundary
    const gapCranial = (depthOfJunction / ssdCranial) * (cranialFieldLength / 2);
    const gapSpine = (depthOfJunction / ssdSpine) * (15.0 / 2); // assuming spine field width 15cm
    const totalGap = (gapCranial + gapSpine) * 10; // in mm
    return Number(totalGap.toFixed(1));
  }, [cranialFieldLength, depthOfJunction, ssdCranial, ssdSpine]);

  // Migration schedule data
  const migrationSteps = useMemo(() => {
    const steps = [];
    const intervalDose = totalPrescriptionGy / 3; // 3 blocks
    for (let i = 1; i <= 3; i++) {
      const doseFrom = ((i - 1) * intervalDose).toFixed(1);
      const doseTo = (i * intervalDose).toFixed(1);
      const shiftCm = (i - 1) * 0.75; // 0.75 cm shifts
      steps.push({
        phase: `Block ${i} (${doseFrom} - ${doseTo} Gy)`,
        shift: shiftCm,
        junctionLocation: `C2-C3 + ${shiftCm} cm shift`,
        doseFraction: `${Math.round((totalPrescriptionGy / 3) / 1.8)} Fx`
      });
    }
    return steps;
  }, [totalPrescriptionGy]);

  const chartData = useMemo(() => {
    return [
      { position: '-2.0cm', doseNoShift: 115, doseWithMigration: 100 },
      { position: '-1.0cm', doseNoShift: 108, doseWithMigration: 101 },
      { position: 'Junction (0)', doseNoShift: 65, doseWithMigration: 98 },
      { position: '+1.0cm', doseNoShift: 110, doseWithMigration: 102 },
      { position: '+2.0cm', doseNoShift: 118, doseWithMigration: 100 }
    ];
  }, []);

  const report: ClinicalReport = {
    title: "Craniospinal Irradiation (CSI) Junction Matching & Gap Physics Report",
    toolName: "CSIJunctionAssistant",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Cranial Field Length", value: `${cranialFieldLength} cm` },
      { label: "Depth of Junction", value: `${depthOfJunction} cm` },
      { label: "Cranial SSD", value: `${ssdCranial} cm` },
      { label: "Spinal SSD", value: `${ssdSpine} cm` },
      { label: "Total Prescription Dose", value: `${totalPrescriptionGy} Gy` }
    ],
    results: [
      { label: "Calculated Collimator Angle", value: `${collimatorAngle}°` },
      { label: "Calculated Geometric Skin Gap", value: `${geometricSkinGap} mm` },
      { label: "Junction Migration Protocol", value: "0.75 cm shifts every 12 Gy" }
    ],
    interpretation: `CSI junction calculation for cranial field length ${cranialFieldLength} cm requires a collimator angle of ${collimatorAngle}° and a skin gap of ${geometricSkinGap} mm at ${depthOfJunction} cm depth. Gap migration prevents spinal cord hot/cold spots.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold text-xs mb-2">
            <Compass className="w-3.5 h-3.5" /> Craniospinal Irradiation Physics
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Craniospinal Irradiation (CSI) Junction Matching &amp; Gap Assistant
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Calculate collimator angles, geometric skin gaps at depth, gap migration schedules, and junction dosimetry for pediatric and adult CSI.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setCranialFieldLength(20.0); setDepthOfJunction(5.0); setSsdCranial(100.0); setSsdSpine(115.0); setTotalPrescriptionGy(36.0); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] max-w-2xl">
        {[
          { id: 'calculator', label: 'Junction & Gap Calculator', icon: <Compass className="w-4 h-4" /> },
          { id: 'migration', label: 'Gap Migration Schedule', icon: <Activity className="w-4 h-4" /> },
          { id: 'technique', label: 'Dosimetry & Hot/Cold Analysis', icon: <Layers className="w-4 h-4" /> },
          { id: 'guidelines', label: 'Clinical Guidelines', icon: <BookOpen className="w-4 h-4" /> }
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

      {/* TAB 1: CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-600" /> Beam &amp; Patient Geometry
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Cranial Field Length (L):</span>
                  <span className="font-mono text-sky-600 font-bold">{cranialFieldLength} cm</span>
                </div>
                <input 
                  type="range" 
                  min="12.0" 
                  max="26.0" 
                  step="0.5" 
                  value={cranialFieldLength} 
                  onChange={(e) => setCranialFieldLength(Number(e.target.value))} 
                  className="w-full accent-sky-600 cursor-pointer" 
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Depth of Junction (z):</span>
                  <span className="font-mono text-sky-600 font-bold">{depthOfJunction} cm</span>
                </div>
                <input 
                  type="range" 
                  min="2.0" 
                  max="10.0" 
                  step="0.5" 
                  value={depthOfJunction} 
                  onChange={(e) => setDepthOfJunction(Number(e.target.value))} 
                  className="w-full accent-sky-600 cursor-pointer" 
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Cranial Field SSD:</span>
                  <span className="font-mono text-sky-600 font-bold">{ssdCranial} cm</span>
                </div>
                <input 
                  type="range" 
                  min="90.0" 
                  max="110.0" 
                  step="1.0" 
                  value={ssdCranial} 
                  onChange={(e) => setSsdCranial(Number(e.target.value))} 
                  className="w-full accent-sky-600 cursor-pointer" 
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Spinal Field SSD (Extended):</span>
                  <span className="font-mono text-sky-600 font-bold">{ssdSpine} cm</span>
                </div>
                <input 
                  type="range" 
                  min="100.0" 
                  max="130.0" 
                  step="1.0" 
                  value={ssdSpine} 
                  onChange={(e) => setSsdSpine(Number(e.target.value))} 
                  className="w-full accent-sky-600 cursor-pointer" 
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-text-primary mb-1.5">
                  <span>Total CSI Prescription Dose:</span>
                  <span className="font-mono text-sky-600 font-bold">{totalPrescriptionGy} Gy</span>
                </div>
                <input 
                  type="range" 
                  min="23.4" 
                  max="39.6" 
                  step="1.8" 
                  value={totalPrescriptionGy} 
                  onChange={(e) => setTotalPrescriptionGy(Number(e.target.value))} 
                  className="w-full accent-sky-600 cursor-pointer" 
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 dark:bg-sky-950/30 dark:border-sky-900/50 dark:text-sky-200 text-xs space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-sky-600" /> Calculated Parameters
              </div>
              <div className="text-sm font-black font-mono">
                Collimator Angle: {collimatorAngle}°
              </div>
              <div className="text-sm font-black font-mono">
                Geometric Skin Gap: {geometricSkinGap} mm
              </div>
              <p className="text-[11px] leading-relaxed">
                Matches divergence of cranial beam edge at depth {depthOfJunction} cm to prevent overlap on the spinal cord.
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-600" /> Junction Dose Distribution Comparison (Unshifted vs Migrated Gap)
            </h3>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="csiGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="position" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[50, 130]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="doseNoShift" name="No Gap Migration (Hot/Cold Spots)" stroke="#f43f5e" strokeWidth={2} fill="#f43f5e" fillOpacity={0.15} />
                  <Area type="monotone" dataKey="doseWithMigration" name="With Periodic Gap Migration (Uniform ~100%)" stroke="#0284c7" strokeWidth={3} fill="url(#csiGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

<div>
  {/* Rest of JSX */}
</div>
            <div className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] text-xs space-y-1.5">
              <span className="font-bold text-text-primary block">Physics Rationale for Gap Migration</span>
              <p className="text-text-secondary leading-relaxed">
                Without gap migration, stationary junctions between cranial and spinal fields result in severe spinal cord hot spots (&gt;115%) or cold spots (&lt;65%). Shifting the junction boundary by 0.5 to 1.0 cm at regular dose intervals smooths the dose gradient to a uniform ±5%.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MIGRATION SCHEDULE */}
      {activeTab === 'migration' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Recommended CSI Junction Migration Schedule</h3>
            <p className="text-xs text-text-muted mt-0.5">Fractionated gap shift protocol for {totalPrescriptionGy} Gy total dose delivery.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {migrationSteps.map((step, idx) => (
              <div key={idx} className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3 text-xs">
                <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/50 text-sky-600 flex items-center justify-center font-bold">
                  {idx + 1}
                </div>
                <h4 className="font-bold text-text-primary text-sm">{step.phase}</h4>
                <div className="space-y-1 font-mono text-text-secondary">
                  <div>Shift: <span className="text-sky-600 font-bold">{step.shift} cm</span></div>
                  <div>Location: <span className="text-text-primary font-bold">{step.junctionLocation}</span></div>
                  <div>Duration: <span className="text-purple-600 font-bold">{step.doseFraction}</span></div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/50 text-sky-900 dark:text-sky-200 text-xs space-y-1">
            <span className="font-bold block">Clinical Implementation Note</span>
            <p>
              Ensure all shift shifts are verified by portal imaging or CBCT prior to treatment delivery for each block. Marking the junction shifts on the immobilization mask prevents setup discrepancies.
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: DOSIMETRY */}
      {activeTab === 'technique' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Modern VMAT / IMRT vs. 3D-CRT CSI Junction Techniques</h3>
            <p className="text-xs text-text-muted mt-0.5">Comparison of junction management strategies across modern radiotherapy modalities.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <h4 className="font-bold text-text-primary text-sm">3D Conformal Radiation Therapy (3D-CRT)</h4>
              <p className="text-text-secondary leading-relaxed">
                Relies on half-beam blocks, collimator rotation to match divergence, and explicit skin gap calculations. Requires manual gap shifts every 10–12 Gy to avoid spinal cord myelitis.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <h4 className="font-bold text-text-primary text-sm">Volumetric Modulated Arc Therapy (VMAT / Tomotherapy)</h4>
              <p className="text-text-secondary leading-relaxed">
                Utilizes multiple overlapping isocenters or seamless couch translation. Dose gradients are computed dynamically across the junction region, eliminating the need for manual skin gap shifts while maintaining conformal target coverage.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GUIDELINES */}
      {activeTab === 'guidelines' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Craniospinal Irradiation Clinical Protocol Standards</h3>
            <p className="text-xs text-text-muted mt-0.5">Evidence-based guidelines for target delineation, borders, and fractionation.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Parameter / Landmark</th>
                  <th className="pb-3">Standard Specification</th>
                  <th className="pb-3">Clinical Significance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {CSI_GUIDELINES_TABLE.map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.parameter}</td>
                    <td className="py-3 font-mono text-sky-600 font-bold">{row.standard}</td>
                    <td className="py-3 text-text-secondary">{row.clinicalNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
