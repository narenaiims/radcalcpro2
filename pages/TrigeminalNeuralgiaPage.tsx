import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Zap, Sliders, Shield, RotateCcw, Activity, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Trigeminal Neuralgia SRS Dosimetry",
    emoji: "⚡",
    accent: "#ec4899",
    bg: "rgba(236, 72, 153, 0.1)",
    border: "rgba(236, 72, 153, 0.2)",
    rows: [
      { k: "Prescription Dose", v: "70 - 90 Gy to 100% isocenter", mono: true },
      { k: "Isocenter Placement", v: "Cistern portion of CN V (2-4 mm from brainstem)", mono: true },
      { k: "Brainstem Max Dose", v: "< 12 - 15 Gy constraint", mono: true },
      { k: "Numbness Risk", v: "Facial hypoesthesia correlates with maximum dose to nerve root", mono: false }
    ]
  }
];

export default function TrigeminalNeuralgiaPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [prescriptionDose, setPrescriptionDose] = useState<number>(80); // Gy
  const [brainstemDose, setBrainstemDose] = useState<number>(10); // Gy

  const isSafeBrainstem = brainstemDose <= 12;

  const chartData = useMemo(() => {
    const data = [];
    for (let d = 70; d <= 90; d += 2) {
      const numbnessRisk = 15 + (d - 70) * 3.5;
      data.push({
        dose: d,
        risk: Math.min(95, parseFloat(numbnessRisk.toFixed(1)))
      });
    }
    return data;
  }, []);

  const report: ClinicalReport = {
    title: "Trigeminal Neuralgia Stereotactic Dosing Calculator Report",
    toolName: "TrigeminalNeuralgiaCalc",
    parameters: [
      { label: "Isocenter Prescription Dose", value: `${prescriptionDose} Gy` },
      { label: "Brainstem Maximum Dose", value: `${brainstemDose} Gy` }
    ],
    results: [
      { label: "Brainstem Constraint", value: isSafeBrainstem ? 'PASS (Brainstem D_max < 12 Gy)' : 'EXCEEDS LIMIT (Risk of cranial neuropathy)' },
      { label: "Estimated Pain Relief", value: 'High probability (> 85% initial response)' }
    ],
    interpretation: `Trigeminal Neuralgia SRS prescription of ${prescriptionDose} Gy with brainstem max dose of ${brainstemDose} Gy. Brainstem safety constraint: ${isSafeBrainstem ? 'PASS' : 'FAIL'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Zap className="w-5 h-5 text-pink-600" />
            Trigeminal Neuralgia Stereotactic Dosing Calculator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Isodose prescription (70–90 Gy to 100% isocenter) and brainstem/nerve root junction dose safety check
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setPrescriptionDose(80); setBrainstemDose(10); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-pink-600" /> Dosing Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Prescription Dose (100% Isocenter): <span className="font-mono text-pink-600">{prescriptionDose} Gy</span></label>
              <input type="range" min="70" max="90" step="1" value={prescriptionDose} onChange={(e) => setPrescriptionDose(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Brainstem Max Dose (D<sub>max</sub>): <span className="font-mono text-pink-600">{brainstemDose} Gy</span></label>
              <input type="range" min="5" max="18" step="0.5" value={brainstemDose} onChange={(e) => setBrainstemDose(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
            </div>
          </div>

          <div className={`p-4 rounded-xl border text-xs space-y-1 ${isSafeBrainstem ? 'bg-pink-50 border-pink-200 text-pink-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
            <div className="font-bold flex items-center gap-1.5">
              {isSafeBrainstem ? <Shield className="w-4 h-4 text-pink-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
              Brainstem Constraint
            </div>
            <div className="text-sm font-black font-mono">{isSafeBrainstem ? 'PASS (Safe)' : 'FAIL (Exceeds Limit)'}</div>
            <p className="text-[11px]">Brainstem limit is &lt; 12 Gy.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-pink-600" /> Estimated Facial Numbness Risk (%) vs Prescription Dose (Gy)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="dose" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} Gy`} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="risk" name="Numbness Risk %" stroke="#db2777" fill="#db2777" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
