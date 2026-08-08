import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Activity, Sliders, Shield, RotateCcw, HeartPulse } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Liver SBRT & RILD Prevention",
    emoji: "🩸",
    accent: "#f43f5e",
    bg: "rgba(244, 63, 94, 0.1)",
    border: "rgba(244, 63, 94, 0.2)",
    rows: [
      { k: "Child-Pugh Class A", v: "Standard baseline reserve", mono: true },
      { k: "Child-Pugh Class B", v: "High risk for RILD - restrict mean liver dose", mono: true },
      { k: "Mean Liver-GTV Dose", v: "< 15 Gy (3-5 Fx) to avoid classic RILD", mono: true },
      { k: "V15 (Normal Liver)", v: "< 35% receiving > 15 Gy", mono: false }
    ]
  }
];

export default function LiverSBRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [childPugh, setChildPugh] = useState<'A' | 'B'>('A');
  const [meanLiverDose, setMeanLiverDose] = useState<number>(12); // Gy

  const maxMeanDose = childPugh === 'A' ? 15 : 10;
  const isSafe = meanLiverDose <= maxMeanDose;

  const chartData = useMemo(() => {
    const data = [];
    for (let d = 5; d <= 25; d += 2) {
      const rildRisk = d <= 12 ? 5 : d <= 15 ? 15 : d <= 20 ? 45 : 85;
      data.push({
        meanDose: d,
        risk: rildRisk
      });
    }
    return data;
  }, []);

  const report: ClinicalReport = {
    title: "Liver SBRT Child-Pugh Score & Mean Liver Dose Modulator Report",
    toolName: "LiverSBRTModulator",
    parameters: [
      { label: "Child-Pugh Class", value: `Class ${childPugh}` },
      { label: "Mean Liver-GTV Dose", value: `${meanLiverDose} Gy` },
      { label: "Recommended Threshold", value: `${maxMeanDose} Gy` }
    ],
    results: [
      { label: "RILD Prevention Status", value: isSafe ? 'SAFE (Within mean liver tolerance)' : 'ELEVATED RILD RISK (Reduce mean dose or fractions)' }
    ],
    interpretation: `Liver SBRT evaluation for Child-Pugh Class ${childPugh} with mean liver-GTV dose of ${meanLiverDose} Gy. Threshold limit is ${maxMeanDose} Gy. Status: ${isSafe ? 'PASS' : 'WARNING'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-rose-600" />
            Liver SBRT Child-Pugh Score &amp; Mean Liver Dose Modulator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Liver-minus-GTV mean dose calculator to prevent radiation-induced liver disease (RILD)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setChildPugh('A'); setMeanLiverDose(12); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-rose-600" /> Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Child-Pugh Hepatic Reserve</label>
              <select value={childPugh} onChange={(e) => setChildPugh(e.target.value as any)} className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium">
                <option value="A">Class A (Good reserve, Mean liver &lt; 15 Gy)</option>
                <option value="B">Class B (Compromised, Mean liver &lt; 10 Gy)</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Mean Liver-GTV Dose: <span className="font-mono text-rose-600">{meanLiverDose} Gy</span></label>
              <input type="range" min="5" max="22" step="0.5" value={meanLiverDose} onChange={(e) => setMeanLiverDose(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
            </div>
          </div>

          <div className={`p-4 rounded-xl border text-xs space-y-1 ${isSafe ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-rose-600" /> RILD Safety Check</div>
            <div className="text-sm font-black font-mono">{isSafe ? 'PASS (Low RILD Risk)' : 'WARN (High RILD Risk)'}</div>
            <p className="text-[11px]">Child-Pugh {childPugh} threshold limit is {maxMeanDose} Gy.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-rose-600" /> RILD Risk Probability vs Mean Liver Dose (Gy)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="meanDose" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} Gy`} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="risk" name="RILD Risk %" stroke="#e11d48" fill="#e11d48" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
