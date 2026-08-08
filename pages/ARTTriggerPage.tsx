import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { RefreshCw, Sliders, Shield, RotateCcw, Activity, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Adaptive RT (ART) Re-plan Trigger",
    emoji: "🔄",
    accent: "#10b981",
    bg: "rgba(16, 185, 129, 0.1)",
    border: "rgba(16, 185, 129, 0.2)",
    rows: [
      { k: "Bladder Vol Change", v: "> 50% shift triggers anatomical re-simulation", mono: true },
      { k: "Weight Loss / Shrinkage", v: "> 7% body weight loss or parotid shrinkage > 20%", mono: true },
      { k: "Target Overlap", v: "Significant loss of PTV coverage or OAR incursion", mono: false },
      { k: "Action Threshold", v: "Immediate online or offline adaptive replan recommended", mono: false }
    ]
  }
];

export default function ARTTriggerPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [bladderVolChange, setBladderVolChange] = useState<number>(45); // % change
  const [weightLoss, setWeightLoss] = useState<number>(5.5); // %

  const needsReplan = bladderVolChange > 50 || weightLoss > 7.0;

  const chartData = useMemo(() => {
    return [
      { factor: 'Bladder Vol Change (%)', threshold: 50, current: bladderVolChange },
      { factor: 'Weight Loss (%)', threshold: 7.0, current: weightLoss * 5 }, // Scaled for chart
      { factor: 'Parotid Shrinkage (%)', threshold: 20, current: 18 }
    ];
  }, [bladderVolChange, weightLoss]);

  const report: ClinicalReport = {
    title: "Adaptive Radiotherapy (ART) Daily Re-planning Trigger Report",
    toolName: "ARTTriggerEvaluator",
    parameters: [
      { label: "Bladder Volume Change", value: `${bladderVolChange}%` },
      { label: "Patient Weight Loss", value: `${weightLoss}%` }
    ],
    results: [
      { label: "Re-planning Decision", value: needsReplan ? 'TRIGGER RE-PLAN (Anatomical variance exceeds limits)' : 'STABLE (Continue current plan)' }
    ],
    interpretation: `ART evaluation: Bladder volume change is ${bladderVolChange}% and weight loss is ${weightLoss}%. Re-plan recommended: ${needsReplan ? 'YES' : 'NO'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-emerald-600" />
            Adaptive Radiotherapy (ART) Daily Re-planning Trigger
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Anatomical volume change threshold detector (bladder filling, weight loss, tumour shrinkage)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setBladderVolChange(45); setWeightLoss(5.5); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-600" /> Anatomical Variance Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Bladder Volume Shift (%): <span className="font-mono text-emerald-600">{bladderVolChange}%</span></label>
              <input type="range" min="0" max="100" step="2" value={bladderVolChange} onChange={(e) => setBladderVolChange(Number(e.target.value))} className="w-full accent-emerald-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Patient Weight Loss (%): <span className="font-mono text-emerald-600">{weightLoss}%</span></label>
              <input type="range" min="0" max="15" step="0.5" value={weightLoss} onChange={(e) => setWeightLoss(Number(e.target.value))} className="w-full accent-emerald-600 cursor-pointer" />
            </div>
          </div>

          <div className={`p-4 rounded-xl border text-xs space-y-1 ${!needsReplan ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
            <div className="font-bold flex items-center gap-1.5">
              {!needsReplan ? <Shield className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-amber-600" />}
              ART Re-plan Status
            </div>
            <div className="text-sm font-black font-mono">{!needsReplan ? 'STABLE (No Re-plan Needed)' : 'TRIGGER ADAPTIVE RE-PLAN'}</div>
            <p className="text-[11px]">Thresholds: Bladder &gt; 50%, Weight loss &gt; 7%.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-600" /> Anatomical Shift vs Action Thresholds
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="factor" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="threshold" name="Re-plan Threshold" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
                <Area type="monotone" dataKey="current" name="Current Variance" stroke="#059669" fill="#059669" fillOpacity={0.4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
