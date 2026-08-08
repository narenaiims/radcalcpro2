import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Radio, Sliders, Shield, RotateCcw, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "GEC-ESTRO Gyn Brachytherapy",
    emoji: "🌸",
    accent: "#f43f5e",
    bg: "rgba(244, 63, 94, 0.1)",
    border: "rgba(244, 63, 94, 0.2)",
    rows: [
      { k: "Bladder D2cc Limit", v: "< 80 Gy EQD2 (Emphasizing strict OAR sparing)", mono: true },
      { k: "Rectum D2cc Limit", v: "< 65 Gy EQD2", mono: true },
      { k: "Sigmoid D2cc Limit", v: "< 75 Gy EQD2", mono: true },
      { k: "High-Risk CTV (HR-CTV)", v: "D90 > 85 Gy EQD2 recommended", mono: false }
    ]
  }
];

export default function GynBrachyPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [bladderD2cc, setBladderD2cc] = useState<number>(75); // Gy EQD2
  const [rectumD2cc, setRectumD2cc] = useState<number>(60); // Gy EQD2

  const isBladderSafe = bladderD2cc <= 80;
  const isRectumSafe = rectumD2cc <= 65;

  const chartData = useMemo(() => {
    return [
      { organ: 'Bladder D2cc', limit: 80, planned: bladderD2cc },
      { organ: 'Rectum D2cc', limit: 65, planned: rectumD2cc },
      { organ: 'Sigmoid D2cc', limit: 75, planned: 68 },
      { organ: 'Bowel D2cc', limit: 75, planned: 62 }
    ];
  }, [bladderD2cc, rectumD2cc]);

  const report: ClinicalReport = {
    title: "Gynecological Brachytherapy GEC-ESTRO D2cc Volume Evaluator Report",
    toolName: "GynBrachyEvaluator",
    parameters: [
      { label: "Bladder D2cc EQD2", value: `${bladderD2cc} Gy` },
      { label: "Rectum D2cc EQD2", value: `${rectumD2cc} Gy` }
    ],
    results: [
      { label: "Bladder Status", value: isBladderSafe ? 'PASS (< 80 Gy)' : 'FAIL (Exceeds tolerance)' },
      { label: "Rectum Status", value: isRectumSafe ? 'PASS (< 65 Gy)' : 'FAIL (Exceeds tolerance)' }
    ],
    interpretation: `GEC-ESTRO D2cc evaluation: Bladder D2cc is ${bladderD2cc} Gy (${isBladderSafe ? 'PASS' : 'FAIL'}), Rectum D2cc is ${rectumD2cc} Gy (${isRectumSafe ? 'PASS' : 'FAIL'}).`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Radio className="w-5 h-5 text-rose-600" />
            Gynecological Brachytherapy GEC-ESTRO D<sub>2cc</sub> Volume Evaluator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Bladder, rectum, sigmoid, and bowel point and volumetric dose conversion engine
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setBladderD2cc(75); setRectumD2cc(60); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-rose-600" /> OAR Dose Parameters (EQD2)
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Bladder D<sub>2cc</sub>: <span className="font-mono text-rose-600">{bladderD2cc} Gy</span></label>
              <input type="range" min="50" max="100" step="1" value={bladderD2cc} onChange={(e) => setBladderD2cc(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Rectum D<sub>2cc</sub>: <span className="font-mono text-rose-600">{rectumD2cc} Gy</span></label>
              <input type="range" min="40" max="85" step="1" value={rectumD2cc} onChange={(e) => setRectumD2cc(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
            </div>
          </div>

          <div className={`p-4 rounded-xl border text-xs space-y-1 ${isBladderSafe && isRectumSafe ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-rose-600" /> GEC-ESTRO Compliance</div>
            <div className="text-sm font-black font-mono">{isBladderSafe && isRectumSafe ? 'PASS (All OARs Within Limits)' : 'WARN (OAR Limit Exceeded)'}</div>
            <p className="text-[11px]">Bladder limit: 80 Gy | Rectum limit: 65 Gy.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-rose-600" /> GEC-ESTRO Limit vs Planned D<sub>2cc</sub> (Gy EQD2)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="organ" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[40, 100]} tickFormatter={(v) => `${v} Gy`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="limit" name="GEC-ESTRO Limit" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.2} />
                <Area type="monotone" dataKey="planned" name="Planned D2cc" stroke="#e11d48" fill="#e11d48" fillOpacity={0.4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
