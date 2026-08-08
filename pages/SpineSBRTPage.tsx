import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Shield, Sliders, RotateCcw, Activity, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Spine SBRT Tolerances",
    emoji: "🦴",
    accent: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.1)",
    border: "rgba(56, 189, 248, 0.2)",
    rows: [
      { k: "Bilsky Classification", v: "ESCC Grade 0-3 spinal cord compression", mono: true },
      { k: "Sahgal 1-Fx", v: "14 Gy (Max point)", mono: true },
      { k: "Sahgal 3-Fx", v: "18.3 Gy (Max point)", mono: true },
      { k: "Sahgal 5-Fx", v: "23.0 Gy (Max point)", mono: true },
      { k: "PRV Margin", v: "1-2 mm volumetric expansion", mono: false }
    ]
  }
];

export default function SpineSBRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [fractions, setFractions] = useState<number>(3);
  const [maxDose, setMaxDose] = useState<number>(18); // Gy

  const toleranceDose = fractions === 1 ? 14 : fractions === 3 ? 18.3 : 23.0;
  const isSafe = maxDose <= toleranceDose;

  const chartData = useMemo(() => {
    const data = [];
    for (let f = 1; f <= 5; f++) {
      const tol = f === 1 ? 14 : f === 3 ? 18.3 : f === 5 ? 23.0 : 20.5;
      data.push({
        fractions: `${f}-Fx`,
        tolerance: tol,
        proposed: f === fractions ? maxDose : tol * 0.9
      });
    }
    return data;
  }, [fractions, maxDose]);

  const report: ClinicalReport = {
    title: "Spine SBRT Bilateral Cord Tolerance Analysis Report",
    toolName: "SpineSBRTAnalyzer",
    parameters: [
      { label: "Fractionation Schedule", value: `${fractions} Fractions` },
      { label: "Proposed Max Cord/PRV Dose", value: `${maxDose} Gy` },
      { label: "Sahgal Protocol Limit", value: `${toleranceDose} Gy` }
    ],
    results: [
      { label: "Constraint Status", value: isSafe ? 'PASS (Within safe spinal cord tolerance)' : 'EXCEEDS TOLERANCE (Risk of myelopathy)' }
    ],
    interpretation: `Spine SBRT evaluation for ${fractions}-fraction schedule with proposed max dose of ${maxDose} Gy compared against Sahgal tolerance limit of ${toleranceDose} Gy. Status: ${isSafe ? 'SAFE' : 'EXCEEDS LIMIT'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Shield className="w-5 h-5 text-sky-600" />
            Spine SBRT Bilateral Cord Tolerance Analyzer
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Spinal cord PRV cumulative dose constraint checking per Bilsky and Sahgal classifications
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setFractions(3); setMaxDose(18); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-600" /> Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Fractions</label>
              <select value={fractions} onChange={(e) => setFractions(Number(e.target.value))} className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium">
                <option value={1}>1 Fraction (Limit: 14.0 Gy)</option>
                <option value={3}>3 Fractions (Limit: 18.3 Gy)</option>
                <option value={5}>5 Fractions (Limit: 23.0 Gy)</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Proposed Max Dose (0.1cc PRV): <span className="font-mono text-sky-600">{maxDose} Gy</span></label>
              <input type="range" min="10" max="30" step="0.5" value={maxDose} onChange={(e) => setMaxDose(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
            </div>
          </div>

          <div className={`p-4 rounded-xl border text-xs space-y-1 ${isSafe ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
            <div className="font-bold flex items-center gap-1.5">
              {isSafe ? <Shield className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
              Constraint Status
            </div>
            <div className="text-sm font-black font-mono">{isSafe ? 'PASS (Safe)' : 'FAIL (Exceeds Limit)'}</div>
            <p className="text-[11px]">Sahgal limit for {fractions}-Fx is {toleranceDose} Gy.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-600" /> Spinal Cord Tolerance Comparison
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="fractions" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[10, 30]} tickFormatter={(v) => `${v} Gy`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="tolerance" name="Sahgal Tolerance Limit" stroke="#0284c7" fill="#0284c7" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
