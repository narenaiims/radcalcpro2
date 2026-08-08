import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Activity, Sliders, Shield, RotateCcw, Clock } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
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
      { k: "M Phase", v: "Most radiosensitive", mono: true },
      { k: "G2 Phase", v: "Highly radiosensitive", mono: true },
      { k: "Late S Phase", v: "Most radioresistant", mono: true },
      { k: "G1 Phase", v: "Variable sensitivity", mono: false },
      { k: "Redistribution", v: "Cell cycle block & progression", mono: false }
    ]
  }
];

export default function CellCyclePage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [timeHours, setTimeHours] = useState<number>(12); // hours post irradiation

  const phaseData = useMemo(() => {
    const data = [];
    for (let h = 0; h <= 24; h += 2) {
      // Approximate redistribution simulation
      const g1 = 40 + 15 * Math.sin((h / 24) * Math.PI * 2);
      const s = 30 + 10 * Math.cos((h / 24) * Math.PI * 2);
      const g2m = 30 - 25 * Math.sin((h / 24) * Math.PI * 2);
      data.push({
        hour: h,
        G1: Math.max(10, Math.round(g1)),
        S: Math.max(10, Math.round(s)),
        G2M: Math.max(5, Math.round(g2m))
      });
    }
    return data;
  }, []);

  const report: ClinicalReport = {
    title: "Cell Cycle Phase Redistribution Simulator Report",
    toolName: "CellCycleSimulator",
    parameters: [
      { label: "Post-Irradiation Time", value: `${timeHours} hours` }
    ],
    results: [
      { label: "Phase Distribution", value: "Dynamic redistribution tracked across G1, S, and G2/M phases" }
    ],
    interpretation: `At ${timeHours} hours post irradiation, cells demonstrate cycle redistribution and block at G2/M checkpoint, explaining fractionation advantage.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Clock className="w-5 h-5 text-sky-600" />
            Cell Cycle Phase Redistribution Simulator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Age-distribution matrix tracking radiation sensitivity across G1, S, G2, and M phases
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => setTimeHours(12)} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-600" /> Simulation Controls
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Time Elapsed: <span className="font-mono text-sky-600">{timeHours} hours</span></label>
              <input type="range" min="0" max="24" step="2" value={timeHours} onChange={(e) => setTimeHours(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-sky-50 border border-sky-100 text-sky-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-sky-600" /> Radiobiology Insight</div>
            <p className="text-[11px] text-sky-800">Cells surviving in resistant S-phase progress into radiosensitive G2/M phase over 12-24 hours.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-600" /> Phase Population Percentage vs Time (Hours)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={phaseData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="hour" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v}h`} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="G1" name="G1 Phase" stroke="#0284c7" fill="#0284c7" fillOpacity={0.3} stackId="1" />
                <Area type="monotone" dataKey="S" name="S Phase (Resistant)" stroke="#10b981" fill="#10b981" fillOpacity={0.3} stackId="1" />
                <Area type="monotone" dataKey="G2M" name="G2/M Phase (Sensitive)" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.3} stackId="1" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
