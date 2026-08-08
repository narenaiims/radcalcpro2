import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Compass, Sliders, Shield, RotateCcw, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "CSI Junction Matching Physics",
    emoji: "📐",
    accent: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.1)",
    border: "rgba(56, 189, 248, 0.2)",
    rows: [
      { k: "Collimator Angle", v: "Matches divergence of cranial field (theta = arctan(SSD / SSD_spinal))", mono: true },
      { k: "Couch Rotation", v: "Kicks out to match lateral divergence", mono: true },
      { k: "Gap Migration", v: "Periodic shift (e.g., every 10 Gy) to prevent hotspot/coldspot", mono: false },
      { k: "Spinal Length", v: "Typically requires 2 spinal fields with matching junctions", mono: true }
    ]
  }
];

export default function CSIPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [cranialFieldLength, setCranialFieldLength] = useState<number>(20); // cm
  const [ssdSpine, setSsdSpine] = useState<number>(100); // cm

  const collimatorAngle = useMemo(() => {
    // arctan(L / (2 * SSD)) in degrees
    const angle = Math.atan(cranialFieldLength / (2 * 100)) * (180 / Math.PI);
    return angle.toFixed(1);
  }, [cranialFieldLength]);

  const gapMigrationSteps = useMemo(() => {
    const data = [];
    for (let dose = 0; dose <= 36; dose += 6) {
      const shift = (dose / 6) * 0.5; // 0.5 cm shift every 6 Gy
      data.push({
        dose: `${dose} Gy`,
        shift: parseFloat(shift.toFixed(1))
      });
    }
    return data;
  }, []);

  const report: ClinicalReport = {
    title: "Craniospinal Irradiation (CSI) Junction Matching Report",
    toolName: "CSIJunctionAssistant",
    parameters: [
      { label: "Cranial Field Length", value: `${cranialFieldLength} cm` },
      { label: "Spinal SSD", value: `${ssdSpine} cm` }
    ],
    results: [
      { label: "Calculated Collimator / Couch Angle", value: `${collimatorAngle}°` },
      { label: "Junction Shift Protocol", value: "0.5 cm shift every 6 Gy to prevent hot/cold overlap" }
    ],
    interpretation: `CSI junction matching for cranial field length ${cranialFieldLength} cm requires a collimator/couch rotation angle of ${collimatorAngle}° with systematic gap migration.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Compass className="w-5 h-5 text-sky-600" />
            Craniospinal Irradiation (CSI) Junction Matching Assistant
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Couch and collimator angle calculator for gap migration in pediatric medulloblastoma treatments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setCranialFieldLength(20); setSsdSpine(100); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-600" /> Geometry Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Cranial Field Length (L): <span className="font-mono text-sky-600">{cranialFieldLength} cm</span></label>
              <input type="range" min="10" max="30" step="1" value={cranialFieldLength} onChange={(e) => setCranialFieldLength(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Spinal SSD: <span className="font-mono text-sky-600">{ssdSpine} cm</span></label>
              <input type="range" min="80" max="120" step="5" value={ssdSpine} onChange={(e) => setSsdSpine(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-sky-50 border border-sky-100 text-sky-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-sky-600" /> Required Angle</div>
            <div className="text-2xl font-black font-mono text-sky-700">{collimatorAngle}°</div>
            <p className="text-[11px] text-sky-850">Collimator / couch rotation angle to match divergence.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-600" /> Junction Shift Schedule (Shift in cm vs Dose)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={gapMigrationSteps} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="dose" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 2.5]} tickFormatter={(v) => `${v} cm`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="step" dataKey="shift" stroke="#0284c7" fill="#0284c7" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
