import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Download, Sliders, Shield, RotateCcw, Activity, FileSpreadsheet } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "CSV / JSON Batch Calculation Engine",
    emoji: "📁",
    accent: "#10b981",
    bg: "rgba(16, 185, 129, 0.1)",
    border: "rgba(16, 185, 129, 0.2)",
    rows: [
      { k: "Batch Export", v: "Export multiple fractionation presets into CSV or JSON", mono: true },
      { k: "Trial Analysis", v: "Retrospective clinical trial data collection format", mono: true },
      { k: "Standard Compliance", v: "Compatible with institutional research databases", mono: false }
    ]
  }
];

const MOCK_BATCH_DATA = [
  { patientId: 'PT-001', tumor: 'NSCLC SBRT', dosePerFx: 18, fractions: 3, totalDose: 54, bed: 151.2, eqd2: 90.7 },
  { patientId: 'PT-002', tumor: 'Prostate SBRT', dosePerFx: 7.25, fractions: 5, totalDose: 36.25, bed: 88.7, eqd2: 53.2 },
  { patientId: 'PT-003', tumor: 'Brain SRS', dosePerFx: 18, fractions: 1, totalDose: 18, bed: 50.4, eqd2: 30.2 },
  { patientId: 'PT-004', tumor: 'H&N Radical', dosePerFx: 2.0, fractions: 35, totalDose: 70, bed: 84.0, eqd2: 70.0 },
  { patientId: 'PT-005', tumor: 'Cervix Brachy', dosePerFx: 7.0, fractions: 4, totalDose: 28, bed: 77.0, eqd2: 46.2 }
];

export default function BatchCalculatorPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const exportCSV = () => {
    const headers = ['Patient ID,Tumor Site,Dose/Fx (Gy),Fractions,Total Dose (Gy),BED (Gy),EQD2 (Gy)\n'];
    const rows = MOCK_BATCH_DATA.map(d => `${d.patientId},"${d.tumor}",${d.dosePerFx},${d.fractions},${d.totalDose},${d.bed},${d.eqd2}\n`);
    const blob = new Blob([...headers, ...rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RadOnc_Batch_Calculations_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(MOCK_BATCH_DATA, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RadOnc_Batch_Calculations_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const report: ClinicalReport = {
    title: "Batch Calculation Export Report",
    toolName: "BatchCalculatorEngine",
    parameters: [
      { label: "Total Records Exported", value: `${MOCK_BATCH_DATA.length} patient cases` },
      { label: "Formats Supported", value: "CSV and JSON" }
    ],
    results: [
      { label: "Batch Status", value: 'READY FOR CLINICAL TRIAL EXPORT' }
    ],
    interpretation: `Retrospective clinical trial batch calculation dataset successfully prepared for export across ${MOCK_BATCH_DATA.length} records.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            Exportable CSV / JSON Batch Calculation Engine
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Bulk calculation export for clinical trial data collection and retrospective research analysis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <div className="flex gap-2">
            <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button onClick={exportJSON} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold shadow-xs">
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-600" /> Batch Summary
          </h2>

          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-900 text-xs space-y-2">
            <div className="font-bold">Active Cohort Records</div>
            <div className="text-2xl font-black font-mono text-emerald-700">{MOCK_BATCH_DATA.length} Cases</div>
            <p className="text-[11px] text-emerald-850">Includes radiobiological BED and EQD2 calculations ready for research export.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-600" /> Clinical Trial Dataset Preview
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-muted">
                  <th className="pb-2 font-semibold">Patient ID</th>
                  <th className="pb-2 font-semibold">Tumor Site</th>
                  <th className="pb-2 font-semibold">Dose/Fx</th>
                  <th className="pb-2 font-semibold">Fx</th>
                  <th className="pb-2 font-semibold">Total</th>
                  <th className="pb-2 font-semibold">BED</th>
                  <th className="pb-2 font-semibold">EQD2</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-text-primary">
                {MOCK_BATCH_DATA.map((row, i) => (
                  <tr key={i} className="hover:bg-bg-secondary transition-colors">
                    <td className="py-2.5 font-mono font-medium">{row.patientId}</td>
                    <td className="py-2.5">{row.tumor}</td>
                    <td className="py-2.5 font-mono">{row.dosePerFx} Gy</td>
                    <td className="py-2.5 font-mono">{row.fractions}</td>
                    <td className="py-2.5 font-mono font-bold">{row.totalDose} Gy</td>
                    <td className="py-2.5 font-mono text-emerald-600">{row.bed}</td>
                    <td className="py-2.5 font-mono text-emerald-600">{row.eqd2}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
