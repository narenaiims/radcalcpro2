import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Sliders, Shield, RotateCcw, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Second Primary Cancer Risk",
    emoji: "⚠️",
    accent: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.1)",
    border: "rgba(245, 158, 11, 0.2)",
    rows: [
      { k: "LNT Model", v: "Linear No-Threshold (conservative)", mono: true },
      { k: "Mechanistic Model", v: "Competitive cell kill & mutation", mono: false },
      { k: "EAR", v: "Excess Absolute Risk (per 10,000 PY)", mono: true },
      { k: "ERR", v: "Excess Relative Risk", mono: true },
      { k: "Peak Risk Dose", v: "Typically 3-5 Gy plateau region", mono: false }
    ]
  }
];

export default function SecondaryCancerRiskPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [doseGy, setDoseGy] = useState<number>(10); // out-of-field or scatter dose
  const [ageAtExposure, setAgeAtExposure] = useState<number>(45); // years

  const excessRelativeRisk = useMemo(() => {
    // Linear-exponential risk model: Risk = D * exp(-beta * D)
    const err = doseGy * 0.12 * Math.exp(-0.05 * doseGy);
    return err.toFixed(2);
  }, [doseGy]);

  const riskData = useMemo(() => {
    const data = [];
    for (let d = 0; d <= 60; d += 5) {
      // Bell-shaped risk curve accounting for cell sterilization at high doses
      const risk = d * 0.15 * Math.exp(-0.04 * d) * 100;
      data.push({
        dose: d,
        risk: parseFloat(risk.toFixed(1))
      });
    }
    return data;
  }, []);

  const report: ClinicalReport = {
    title: "Second Primary Cancer Risk Estimation Report",
    toolName: "SecondaryCancerRisk",
    parameters: [
      { label: "Scatter / Out-of-Field Dose", value: `${doseGy} Gy` },
      { label: "Patient Age at Exposure", value: `${ageAtExposure} years` }
    ],
    results: [
      { label: "Excess Relative Risk (ERR)", value: `${excessRelativeRisk}` }
    ],
    interpretation: `At scatter dose of ${doseGy} Gy and age ${ageAtExposure}, the mechanistically modeled excess relative risk for secondary malignancy is ${excessRelativeRisk}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            Second Primary Cancer Risk Estimator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Excess Absolute Risk (EAR) and Excess Relative Risk (ERR) calculations for secondary sarcomas and carcinomas
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setDoseGy(10); setAgeAtExposure(45); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-600" /> Risk Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Scatter / Organ Dose: <span className="font-mono text-amber-600">{doseGy} Gy</span></label>
              <input type="range" min="1" max="60" step="1" value={doseGy} onChange={(e) => setDoseGy(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Age at Exposure: <span className="font-mono text-amber-600">{ageAtExposure} yrs</span></label>
              <input type="range" min="1" max="80" step="1" value={ageAtExposure} onChange={(e) => setAgeAtExposure(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-amber-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-amber-600" /> Excess Relative Risk</div>
            <div className="text-2xl font-black font-mono text-amber-700">{excessRelativeRisk}</div>
            <p className="text-[11px] text-amber-800">Estimated relative risk increase based on mechanistic cell survival.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-600" /> Secondary Cancer Risk Curve (Relative Risk vs Dose in Gy)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={riskData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <defs>
                  <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d97706" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#d97706" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="dose" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} Gy`} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="risk" stroke="#d97706" strokeWidth={3} fill="url(#riskGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
