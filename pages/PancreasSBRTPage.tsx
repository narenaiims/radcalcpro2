import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Activity, Sliders, Shield, RotateCcw, Crosshair, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Pancreatic SBRT GI Constraints",
    emoji: "🩺",
    accent: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.1)",
    border: "rgba(245, 158, 11, 0.2)",
    rows: [
      { k: "Duodenum Max Point (D_max)", v: "< 33 Gy (5 Fx) to prevent ulcer/perforation", mono: true },
      { k: "Stomach Max Point (D_max)", v: "< 33 Gy (5 Fx)", mono: true },
      { k: "Bowel 0.1cc Limit", v: "< 35 Gy (5 Fx)", mono: true },
      { k: "Proximity Risk", v: "High risk of stricture if overlap &gt; 5cc", mono: false }
    ]
  }
];

export default function PancreasSBRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [fractions, setFractions] = useState<number>(5);
  const [duodenumDmax, setDuodenumDmax] = useState<number>(30); // Gy

  const maxDuodenumLimit = fractions === 5 ? 33 : 45;
  const isSafe = duodenumDmax <= maxDuodenumLimit;

  const chartData = useMemo(() => {
    return [
      { organ: 'Duodenum D_max', limit: 33, planned: duodenumDmax },
      { organ: 'Stomach D_max', limit: 33, planned: duodenumDmax * 0.9 },
      { organ: 'Small Bowel 0.1cc', limit: 35, planned: duodenumDmax * 0.95 }
    ];
  }, [duodenumDmax]);

  const report: ClinicalReport = {
    title: "Pancreatic SBRT Duodenal / Bowel Constraint Checker Report",
    toolName: "PancreasSBRTChecker",
    parameters: [
      { label: "Fractionation", value: `${fractions} Fractions` },
      { label: "Planned Duodenum D_max", value: `${duodenumDmax} Gy` },
      { label: "Protocol Limit", value: `${maxDuodenumLimit} Gy` }
    ],
    results: [
      { label: "GI Constraint Status", value: isSafe ? 'PASS (Safe GI sparing)' : 'EXCEEDS TOLERANCE (Risk of duodenal perforation)' }
    ],
    interpretation: `Pancreatic SBRT evaluation for ${fractions}-Fx with planned duodenal D_max of ${duodenumDmax} Gy compared to protocol limit of ${maxDuodenumLimit} Gy. Status: ${isSafe ? 'PASS' : 'FAIL'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Crosshair className="w-5 h-5 text-amber-600" />
            Pancreatic SBRT Duodenal / Bowel Constraint Checker
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Point maximum (D<sub>max</sub>) and volume threshold monitoring for GI stricture/perforation prevention
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setFractions(5); setDuodenumDmax(30); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-600" /> Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Fractions</label>
              <select value={fractions} onChange={(e) => setFractions(Number(e.target.value))} className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium">
                <option value={5}>5 Fractions (Duodenum Limit: 33 Gy)</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Duodenum Planned D<sub>max</sub>: <span className="font-mono text-amber-600">{duodenumDmax} Gy</span></label>
              <input type="range" min="15" max="45" step="0.5" value={duodenumDmax} onChange={(e) => setDuodenumDmax(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
            </div>
          </div>

          <div className={`p-4 rounded-xl border text-xs space-y-1 ${isSafe ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
            <div className="font-bold flex items-center gap-1.5">
              {isSafe ? <Shield className="w-4 h-4 text-amber-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
              GI Constraint Status
            </div>
            <div className="text-sm font-black font-mono">{isSafe ? 'PASS (Safe Sparing)' : 'FAIL (Exceeds Limit)'}</div>
            <p className="text-[11px]">Duodenal D<sub>max</sub> limit is {maxDuodenumLimit} Gy.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-600" /> Gastrointestinal OAR Tolerance Comparison
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="organ" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[10, 50]} tickFormatter={(v) => `${v} Gy`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="limit" name="Protocol Limit" stroke="#d97706" fill="#d97706" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
