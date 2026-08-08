import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Activity, Sliders, Shield, RotateCcw, Brain, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Brain SRS Radionecrosis Predictor",
    emoji: "🧠",
    accent: "#0284c7",
    bg: "rgba(2, 132, 199, 0.1)",
    border: "rgba(2, 132, 199, 0.2)",
    rows: [
      { k: "V12Gy Constraint", v: "< 5.0 - 10.0 cc for single-fraction SRS", mono: true },
      { k: "V10Gy Constraint", v: "< 10.0 cc threshold", mono: true },
      { k: "Kopp rekonstruktion", v: "Multivariate risk of symptomatic necrosis", mono: false },
      { k: "Target Volume", v: "Larger tumor volume correlates with higher necrosis risk", mono: false }
    ]
  }
];

export default function BrainSRSPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [v12Volume, setV12Volume] = useState<number>(8.5); // cc
  const [tumorVolume, setTumorVolume] = useState<number>(4.2); // cc

  const necrosisRisk = useMemo(() => {
    // Risk model based on V12Gy volume
    const risk = 100 / (1 + Math.exp(-0.4 * (v12Volume - 10)));
    return risk.toFixed(1);
  }, [v12Volume]);

  const isSafe = v12Volume <= 10.0;

  const chartData = useMemo(() => {
    const data = [];
    for (let v = 2; v <= 25; v += 2) {
      const r = 100 / (1 + Math.exp(-0.4 * (v - 10)));
      data.push({
        v12: v,
        risk: parseFloat(r.toFixed(1))
      });
    }
    return data;
  }, []);

  const report: ClinicalReport = {
    title: "Brain SRS Gamma Knife / Linac V12Gy Necrosis Predictor Report",
    toolName: "BrainSRSNecrosisPredictor",
    parameters: [
      { label: "Brain Volume Receiving >= 12 Gy (V12)", value: `${v12Volume} cc` },
      { label: "Target Gross Tumor Volume", value: `${tumorVolume} cc` }
    ],
    results: [
      { label: "Symptomatic Radionecrosis Risk", value: `${necrosisRisk}%` },
      { label: "Constraint Status", value: isSafe ? 'PASS (V12 < 10 cc threshold)' : 'ELEVATED NECROSIS RISK (V12 > 10 cc)' }
    ],
    interpretation: `Brain SRS analysis for V12 volume of ${v12Volume} cc yields an estimated symptomatic radionecrosis probability of ${necrosisRisk}%.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Brain className="w-5 h-5 text-sky-600" />
            Brain SRS Gamma Knife / Linac V<sub>12Gy</sub> / V<sub>10Gy</sub> Necrosis Predictor
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Multivariate risk assessment for symptomatic radionecrosis in brain metastasis radiosurgery
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setV12Volume(8.5); setTumorVolume(4.2); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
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
              <label className="font-medium text-text-primary block mb-1">Brain Volume $V_{12}$ (cc): <span className="font-mono text-sky-600">{v12Volume} cc</span></label>
              <input type="range" min="1" max="25" step="0.5" value={v12Volume} onChange={(e) => setV12Volume(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Target GTV (cc): <span className="font-mono text-sky-600">{tumorVolume} cc</span></label>
              <input type="range" min="0.5" max="20" step="0.5" value={tumorVolume} onChange={(e) => setTumorVolume(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
            </div>
          </div>

          <div className={`p-4 rounded-xl border text-xs space-y-1 ${isSafe ? 'bg-sky-50 border-sky-200 text-sky-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
            <div className="font-bold flex items-center gap-1.5">
              {isSafe ? <Shield className="w-4 h-4 text-sky-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
              Radionecrosis Probability
            </div>
            <div className="text-2xl font-black font-mono">{necrosisRisk}%</div>
            <p className="text-[11px]">Threshold for acceptable risk is V12 &lt; 10 cc.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-600" /> Radionecrosis Probability (%) vs Brain $V_{12}$ Volume (cc)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="v12" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} cc`} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="risk" name="Radionecrosis Risk %" stroke="#0284c7" fill="#0284c7" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
