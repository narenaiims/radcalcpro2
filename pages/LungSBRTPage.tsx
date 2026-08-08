import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Wind, Sliders, Shield, RotateCcw, Activity, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Lung SBRT (RTOG 0813/0915)",
    emoji: "🫁",
    accent: "#10b981",
    bg: "rgba(16, 185, 129, 0.1)",
    border: "rgba(16, 185, 129, 0.2)",
    rows: [
      { k: "Peripheral Tumors", v: "RTOG 0915 (e.g., 34 Gy / 1 Fx or 48 Gy / 4 Fx)", mono: true },
      { k: "Central Tumors", v: "RTOG 0813 (Strict bronchial/vessel constraints)", mono: true },
      { k: "Bronchus Max Point", v: "30 Gy (3-Fx) / 50 Gy (5-Fx)", mono: true },
      { k: "Esophagus Max Point", v: "27.5 Gy (3-Fx) / 35 Gy (5-Fx)", mono: true }
    ]
  }
];

export default function LungSBRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [tumorLocation, setTumorLocation] = useState<'peripheral' | 'central' | 'ultracentral'>('central');
  const [bronchusDose, setBronchusDose] = useState<number>(32); // Gy in 5 fx

  const maxAllowed = tumorLocation === 'peripheral' ? 50 : tumorLocation === 'central' ? 35 : 30;
  const isSafe = bronchusDose <= maxAllowed;

  const chartData = useMemo(() => {
    return [
      { loc: 'Peripheral', limit: 50, planned: Math.min(bronchusDose, 40) },
      { loc: 'Central', limit: 35, planned: Math.min(bronchusDose, 35) },
      { loc: 'Ultra-Central', limit: 30, planned: bronchusDose }
    ];
  }, [bronchusDose]);

  const report: ClinicalReport = {
    title: "Lung SBRT Peripheral vs Central Toxicity Risk Matrix Report",
    toolName: "LungSBRTMatrix",
    parameters: [
      { label: "Tumor Location", value: tumorLocation.toUpperCase() },
      { label: "Planned Bronchial Max Dose", value: `${bronchusDose} Gy` },
      { label: "Protocol Limit (RTOG)", value: `${maxAllowed} Gy` }
    ],
    results: [
      { label: "Toxicity Risk Assessment", value: isSafe ? 'ACCEPTABLE RISK (Within RTOG guidelines)' : 'HIGH TOXICITY RISK (Airway stenosis/necrosis hazard)' }
    ],
    interpretation: `Lung SBRT assessment for ${tumorLocation} lesion with planned maximum bronchial dose of ${bronchusDose} Gy against RTOG limit of ${maxAllowed} Gy. Status: ${isSafe ? 'PASS' : 'EXCEEDS LIMIT'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Wind className="w-5 h-5 text-emerald-600" />
            Lung SBRT Peripheral vs. Central Toxicity Risk Matrix
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Strict constraints for organs at risk in ultra-central vs. peripheral lung ablations (RTOG 0813 / 0915)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setTumorLocation('central'); setBronchusDose(30); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-600" /> Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Tumor Location / Strictness</label>
              <select value={tumorLocation} onChange={(e) => setTumorLocation(e.target.value as any)} className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium">
                <option value="peripheral">Peripheral (RTOG 0915)</option>
                <option value="central">Central within 2cm of bronchial tree (RTOG 0813)</option>
                <option value="ultracentral">Ultra-Central (Touching main bronchus/esophagus)</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Planned Bronchus/OAR Max Dose: <span className="font-mono text-emerald-600">{bronchusDose} Gy</span></label>
              <input type="range" min="15" max="55" step="1" value={bronchusDose} onChange={(e) => setBronchusDose(Number(e.target.value))} className="w-full accent-emerald-600 cursor-pointer" />
            </div>
          </div>

          <div className={`p-4 rounded-xl border text-xs space-y-1 ${isSafe ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
            <div className="font-bold flex items-center gap-1.5">
              {isSafe ? <Shield className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
              Toxicity Risk Check
            </div>
            <div className="text-sm font-black font-mono">{isSafe ? 'PASS (Safe)' : 'FAIL (High Risk)'}</div>
            <p className="text-[11px]">Max allowed for {tumorLocation} is {maxAllowed} Gy.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-600" /> RTOG Constraint Limit vs Planned Dose
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="loc" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[10, 60]} tickFormatter={(v) => `${v} Gy`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="limit" name="RTOG Protocol Limit" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
