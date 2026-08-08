import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Target, Sliders, Shield, RotateCcw, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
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
      { k: "Point A Location", v: "2 cm superior to external os, 2 cm lateral to uterine canal", mono: true },
      { k: "Point B Location", v: "5 cm lateral from midline, pelvic sidewall reference", mono: true },
      { k: "Pear-shaped Isodose", v: "Standard ICRU 38 pear distribution for tandem & ovoids", mono: false },
      { k: "Dose Ratio B/A", v: "Typically 30-40% of Point A dose", mono: true }
    ]
  }
];

export default function ManchesterAuditorPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [pointADoseRate, setPointADoseRate] = useState<number>(45); // Gy/hr equivalent or Gy total
  const [pointBDoseRatio, setPointBDoseRatio] = useState<number>(35); // % of Point A

  const calculatedPointBDose = (pointADoseRate * pointBDoseRatio) / 100;
  const isPelvicSidewallSafe = calculatedPointBDose <= 25; // Example safe threshold relative to total

  const chartData = useMemo(() => {
    return [
      { point: 'Point A (Uterine)', reference: 100, delivered: 100 },
      { point: 'Point B (Sidewall)', reference: 35, delivered: pointBDoseRatio },
      { point: 'Bladder Point', reference: 70, delivered: 65 },
      { point: 'Rectum Point', reference: 60, delivered: 55 }
    ];
  }, [pointBDoseRatio]);

  const report: ClinicalReport = {
    title: "Manchester Point A / Point B Automated Dosimetry Auditor Report",
    toolName: "ManchesterAuditor",
    parameters: [
      { label: "Point A Dose", value: `${pointADoseRate} Gy` },
      { label: "Point B to A Ratio", value: `${pointBDoseRatio}%` },
      { label: "Calculated Point B Dose", value: `${calculatedPointBDose.toFixed(1)} Gy` }
    ],
    results: [
      { label: "Pelvic Sidewall Dose Status", value: isPelvicSidewallSafe ? 'PASS (Normal Sidewall Sparing)' : 'ELEVATED SIDEWALL DOSE' }
    ],
    interpretation: `Manchester dosimetry audit: Point A dose is ${pointADoseRate} Gy, resulting in Point B dose of ${calculatedPointBDose.toFixed(1)} Gy (${pointBDoseRatio}% of Point A).`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Target className="w-5 h-5 text-purple-600" />
            Manchester Point A / Point B Automated Dosimetry Auditor
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Checking pear-shaped isodose distribution and pelvic sidewall dose limits in intracavitary cervical insertions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setPointADoseRate(45); setPointBDoseRatio(35); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-purple-600" /> Dosimetry Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Point A Reference Dose: <span className="font-mono text-purple-600">{pointADoseRate} Gy</span></label>
              <input type="range" min="30" max="70" step="1" value={pointADoseRate} onChange={(e) => setPointADoseRate(Number(e.target.value))} className="w-full accent-purple-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Point B / A Ratio (%): <span className="font-mono text-purple-600">{pointBDoseRatio}%</span></label>
              <input type="range" min="20" max="60" step="1" value={pointBDoseRatio} onChange={(e) => setPointBDoseRatio(Number(e.target.value))} className="w-full accent-purple-600 cursor-pointer" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-purple-50 border border-purple-100 text-purple-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-purple-600" /> Point B Sidewall Dose</div>
            <div className="text-2xl font-black font-mono text-purple-700">{calculatedPointBDose.toFixed(1)} Gy</div>
            <p className="text-[11px] text-purple-850">Evaluates pelvic sidewall dose contribution.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-purple-600" /> Manchester Reference Point Audit (Delivered vs Reference %)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="point" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 120]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="reference" name="Standard Reference %" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} />
                <Area type="monotone" dataKey="delivered" name="Delivered Audit %" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
