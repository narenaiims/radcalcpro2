import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Activity, Sliders, Shield, RotateCcw, Target } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Prostate SBRT & Rectal Spacers",
    emoji: "🛡️",
    accent: "#8b5cf6",
    bg: "rgba(139, 92, 246, 0.1)",
    border: "rgba(139, 92, 246, 0.2)",
    rows: [
      { k: "SpaceOAR Hydrogel", v: "Creates ~10-15 mm separation between prostate and rectum", mono: true },
      { k: "Rectal V36 Gy", v: "Reduced by > 75% with spacer deployment", mono: true },
      { k: "Rectal V50 Gy", v: "Typically &lt; 5cc with spacer", mono: false },
      { k: "Prostate SBRT Dose", v: "36.25 Gy to 40 Gy in 5 fractions", mono: true }
    ]
  }
];

export default function ProstateSBRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [hasSpacer, setHasSpacer] = useState<boolean>(true);
  const [prescriptionDose, setPrescriptionDose] = useState<number>(40); // Gy in 5 fx

  const rectalV36WithoutSpacer = 18; // %
  const rectalV36 = hasSpacer ? 3.5 : rectalV36WithoutSpacer;

  const chartData = useMemo(() => {
    return [
      { metric: 'Rectal V20 (%)', withoutSpacer: 35, withSpacer: 8 },
      { metric: 'Rectal V36 (%)', withoutSpacer: 18, withSpacer: 3.5 },
      { metric: 'Rectal V40 (%)', withoutSpacer: 10, withSpacer: 1.2 }
    ];
  }, []);

  const report: ClinicalReport = {
    title: "Prostate SBRT Rectal Spacer (Hydrogel) Protection Factor Report",
    toolName: "ProstateSpacerAnalyzer",
    parameters: [
      { label: "Hydrogel Spacer Deployment", value: hasSpacer ? 'Deployed (SpaceOAR ~12mm separation)' : 'No Spacer (Direct apposition)' },
      { label: "Prescription Dose", value: `${prescriptionDose} Gy / 5 Fx` }
    ],
    results: [
      { label: "Rectal V36 Gy", value: `${rectalV36}% (${hasSpacer ? 'Significant sparing achieved' : 'High rectal toxicity risk'})` }
    ],
    interpretation: `Prostate SBRT dosimetry evaluation with ${hasSpacer ? 'SpaceOAR hydrogel spacer' : 'no spacer'}. Spacer deployment reduces rectal V36 to ${rectalV36}%.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Target className="w-5 h-5 text-purple-600" />
            Prostate SBRT Rectal Spacer (Hydrogel) Protection Factor
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Quantifying rectal V<sub>20</sub> to V<sub>40</sub> sparing efficacy when SpaceOAR is deployed
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setHasSpacer(true); setPrescriptionDose(40); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-purple-600" /> Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Hydrogel Spacer Status</label>
              <select value={hasSpacer ? 'yes' : 'no'} onChange={(e) => setHasSpacer(e.target.value === 'yes')} className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium">
                <option value="yes">SpaceOAR Hydrogel Deployed (~12 mm gap)</option>
                <option value="no">No Spacer (Standard Anatomy)</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Prescription Dose (5 Fx): <span className="font-mono text-purple-600">{prescriptionDose} Gy</span></label>
              <input type="range" min="35" max="42.5" step="0.5" value={prescriptionDose} onChange={(e) => setPrescriptionDose(Number(e.target.value))} className="w-full accent-purple-600 cursor-pointer" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-purple-50 border border-purple-100 text-purple-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-purple-600" /> Rectal V36 Sparing</div>
            <div className="text-2xl font-black font-mono text-purple-700">{rectalV36}%</div>
            <p className="text-[11px] text-purple-800">{hasSpacer ? 'Excellent rectal wall sparing achieved.' : 'High rectal dose volume without spacer.'}</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-purple-600" /> Rectal Volume Dose Comparison (With vs Without Hydrogel Spacer)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="metric" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 40]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="withoutSpacer" name="Without Spacer" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.2} />
                <Area type="monotone" dataKey="withSpacer" name="With SpaceOAR Hydrogel" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
