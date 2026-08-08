import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sigma, Sliders, Shield, RotateCcw, Activity } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Radiobiological Formulas Engine",
    emoji: "📐",
    accent: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.1)",
    border: "rgba(245, 158, 11, 0.2)",
    rows: [
      { k: "BED Formula", v: "BED = n \\times d \\times (1 + \\frac{d}{\\alpha/\\beta})", mono: true },
      { k: "EQD2 Formula", v: "EQD2 = BED / (1 + \\frac{2}{\\alpha/\\beta})", mono: true },
      { k: "TCP Model", v: "Poisson cell survival probability model", mono: false }
    ]
  }
];

export default function RadiobiologicalFormulaePage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [dosePerFraction, setDosePerFraction] = useState<number>(2.0); // Gy
  const [fractions, setFractions] = useState<number>(30);
  const [alphaBeta, setAlphaBeta] = useState<number>(10); // Gy

  const totalDose = dosePerFraction * fractions;
  const bed = totalDose * (1 + dosePerFraction / alphaBeta);
  const eqd2 = bed / (1 + 2 / alphaBeta);

  const report: ClinicalReport = {
    title: "Interactive Mathematical Radiobiological Formulae Report",
    toolName: "RadiobiologicalFormulaeCalculator",
    parameters: [
      { label: "Dose per Fraction (d)", value: `${dosePerFraction} Gy` },
      { label: "Number of Fractions (n)", value: `${fractions}` },
      { label: "Total Dose", value: `${totalDose} Gy` },
      { label: "Alpha / Beta Ratio", value: `${alphaBeta} Gy` }
    ],
    results: [
      { label: "Calculated BED", value: `${bed.toFixed(2)} Gy` },
      { label: "Calculated EQD2", value: `${eqd2.toFixed(2)} Gy` }
    ],
    interpretation: `Radiobiological calculation: Total dose ${totalDose} Gy in ${fractions} fractions of ${dosePerFraction} Gy with a/b = ${alphaBeta} Gy yields BED = ${bed.toFixed(2)} Gy and EQD2 = ${eqd2.toFixed(2)} Gy.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Sigma className="w-5 h-5 text-amber-600" />
            Interactive Radiobiological Formulae Engine (LQ, BED, EQD2)
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Real-time interactive typesetting and calculations for complex radiobiological equations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setDosePerFraction(2.0); setFractions(30); setAlphaBeta(10); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-600" /> Fractionation Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Dose / Fraction (d): <span className="font-mono text-amber-600">{dosePerFraction} Gy</span></label>
              <input type="range" min="1.0" max="10.0" step="0.2" value={dosePerFraction} onChange={(e) => setDosePerFraction(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Fractions (n): <span className="font-mono text-amber-600">{fractions}</span></label>
              <input type="range" min="1" max="40" step="1" value={fractions} onChange={(e) => setFractions(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Alpha/Beta Ratio: <span className="font-mono text-amber-600">{alphaBeta} Gy</span></label>
              <input type="range" min="1.5" max="15" step="0.5" value={alphaBeta} onChange={(e) => setAlphaBeta(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-amber-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-amber-600" /> Total Dose Delivered</div>
            <div className="text-2xl font-black font-mono text-amber-700">{totalDose.toFixed(1)} Gy</div>
            <p className="text-[11px] text-amber-850">Standard linear-quadratic radiobiological conversion.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-600" /> Equations &amp; Calculated Outputs
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-bg-secondary border border-[var(--border-color)] space-y-2">
              <div className="text-[11px] font-bold uppercase text-text-muted">Biologically Effective Dose (BED)</div>
              <div className="text-3xl font-black font-mono text-amber-600">{bed.toFixed(2)} Gy</div>
              <p className="text-xs font-mono text-text-secondary">BED = D × (1 + d / [α/β])</p>
            </div>

            <div className="p-5 rounded-xl bg-bg-secondary border border-[var(--border-color)] space-y-2">
              <div className="text-[11px] font-bold uppercase text-text-muted">Equivalent Dose in 2 Gy Fractions (EQD2)</div>
              <div className="text-3xl font-black font-mono text-amber-600">{eqd2.toFixed(2)} Gy</div>
              <p className="text-xs font-mono text-text-secondary">EQD2 = BED / (1 + 2 / [α/β])</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] space-y-2 text-xs">
            <div className="font-bold text-text-primary">Radiobiological Context</div>
            <p className="text-text-muted leading-relaxed">
              The linear-quadratic model estimates cell survival after ionizing radiation exposure. Using an α/β ratio of {alphaBeta} Gy reflects typical {alphaBeta > 5 ? 'late responding normal tissue or tumor' : 'early responding acute tissue'} characteristics.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
