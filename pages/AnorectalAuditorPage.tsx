import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Crosshair, Sliders, Shield, RotateCcw, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Anorectal & Anal Canal RTOG/NRG",
    emoji: "🎯",
    accent: "#ec4899",
    bg: "rgba(236, 72, 153, 0.1)",
    border: "rgba(236, 72, 153, 0.2)",
    rows: [
      { k: "Anal Sphincter", v: "External & Internal sphincter sparing constraints", mono: true },
      { k: "Penile Bulb / Vulva", v: "< 30-40 Gy mean dose constraint", mono: true },
      { k: "Pelvic Nodal Basins", v: "Presacral, internal/external iliac, inguinal nodes", mono: false },
      { k: "Total Dose", v: "Typically 45-50.5 Gy prophylactic, up to 54-59 Gy boost", mono: true }
    ]
  }
];

export default function AnorectalAuditorPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sphincterMeanDose, setSphincterMeanDose] = useState<number>(35); // Gy
  const [prescribedDose, setPrescribedDose] = useState<number>(54); // Gy

  const isSphincterSafe = sphincterMeanDose <= 40;

  const chartData = useMemo(() => {
    return [
      { organ: 'Anal Sphincter Mean', limit: 40, planned: sphincterMeanDose },
      { organ: 'Penile Bulb Mean', limit: 35, planned: 28 },
      { organ: 'Femoral Heads V50', limit: 5, planned: 2.1 },
      { organ: 'Small Bowel V45', limit: 195, planned: 120 } // cc
    ];
  }, [sphincterMeanDose]);

  const report: ClinicalReport = {
    title: "Anorectal / Anal Canal Contouring & Dose Auditor Report",
    toolName: "AnorectalAuditor",
    parameters: [
      { label: "Anal Sphincter Mean Dose", value: `${sphincterMeanDose} Gy` },
      { label: "Prescribed Target Dose", value: `${prescribedDose} Gy` }
    ],
    results: [
      { label: "Sphincter Sparing Status", value: isSphincterSafe ? 'PASS (Within sphincter sparing tolerance)' : 'EXCEEDS TOLERANCE (Risk of fecal incontinence)' }
    ],
    interpretation: `Anorectal audit: Anal sphincter mean dose is ${sphincterMeanDose} Gy (limit <= 40 Gy). Status: ${isSphincterSafe ? 'PASS' : 'FAIL'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Crosshair className="w-5 h-5 text-pink-600" />
            Anorectal / Anal Canal Contouring &amp; Dose Auditor
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Standardized RTOG / NRG contouring guidelines for sphincter, bulb, and pelvic nodal basins
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setSphincterMeanDose(35); setPrescribedDose(54); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-pink-600" /> Anal Canal Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Anal Sphincter Mean Dose: <span className="font-mono text-pink-600">{sphincterMeanDose} Gy</span></label>
              <input type="range" min="20" max="55" step="1" value={sphincterMeanDose} onChange={(e) => setSphincterMeanDose(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Target Prescription: <span className="font-mono text-pink-600">{prescribedDose} Gy</span></label>
              <input type="range" min="45" max="60" step="0.5" value={prescribedDose} onChange={(e) => setPrescribedDose(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
            </div>
          </div>

          <div className={`p-4 rounded-xl border text-xs space-y-1 ${isSphincterSafe ? 'bg-pink-50 border-pink-200 text-pink-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-pink-600" /> Sphincter Sparing Check</div>
            <div className="text-sm font-black font-mono">{isSphincterSafe ? 'PASS (Sphincter Protected)' : 'FAIL (High Incontinence Risk)'}</div>
            <p className="text-[11px]">Sphincter mean dose limit is &le; 40 Gy.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-pink-600" /> RTOG / NRG Pelvic OAR Constraints vs Planned Dose
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="organ" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 60]} tickFormatter={(v) => `${v} Gy`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="limit" name="RTOG Limit" stroke="#db2777" fill="#db2777" fillOpacity={0.2} />
                <Area type="monotone" dataKey="planned" name="Planned Dose" stroke="#ec4899" fill="#ec4899" fillOpacity={0.4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
