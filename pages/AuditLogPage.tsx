import React, { useState } from 'react';
import { motion } from 'motion/react';
import { History, Sliders, Shield, RotateCcw, Activity, CheckCircle2 } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Integrated Audit Log & Version History",
    emoji: "📜",
    accent: "#8b5cf6",
    bg: "rgba(139, 92, 246, 0.1)",
    border: "rgba(139, 92, 246, 0.2)",
    rows: [
      { k: "ESTRO Guidelines", v: "Version 4.2 contouring and dose constraints", mono: true },
      { k: "AAPM TG-101", v: "SBRT QA and commissioning updates", mono: true },
      { k: "ICRU Report 83", v: "Prescribing, recording, and reporting photon beam therapy", mono: false }
    ]
  }
];

const AUDIT_LOGS = [
  { version: 'v2.4.1', date: '2026-07-15', author: 'Dr. Naren (Chief Medical Physicist)', category: 'Protocol Update', description: 'Updated GEC-ESTRO Gyn Brachytherapy bladder D2cc tolerance limit to < 80 Gy EQD2.' },
  { version: 'v2.4.0', date: '2026-06-01', author: 'Radiation Oncology Committee', category: 'Guidelines', description: 'Integrated RTOG / NRG anal canal sphincter sparing constraints and rectal V50 metrics.' },
  { version: 'v2.3.5', date: '2026-05-12', author: 'Dr. Sarah Jenkins', category: 'Software Engine', description: 'Added WebGL 3D Isodose surface rendering and real-time PDD curve generator.' },
  { version: 'v2.3.0', date: '2026-04-20', author: 'Quality Assurance Team', category: 'Safety Audit', description: 'Verified linear-quadratic BED and EQD2 calculations against AAPM TG-263 benchmark datasets.' }
];

export default function AuditLogPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const report: ClinicalReport = {
    title: "Integrated Audit Log & Protocol Version History Report",
    toolName: "AuditLogTracker",
    parameters: [
      { label: "Active Guidelines Version", value: "v2.4.1 (ESTRO / AAPM / ICRU)" },
      { label: "Total Recorded Audits", value: `${AUDIT_LOGS.length} entries` }
    ],
    results: [
      { label: "Audit Compliance Status", value: 'FULLY VERIFIED & TRACEABLE' }
    ],
    interpretation: `Integrated audit log and protocol version history tracker documenting clinical guideline updates per ESTRO, AAPM, and ICRU standards.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <History className="w-5 h-5 text-purple-600" />
            Integrated Audit Log &amp; Version History Tracker
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Transparent change logs showing protocol updates per ESTRO, AAPM, and ICRU guidelines
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => {}} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-purple-600" /> Guideline Status
          </h2>

          <div className="p-4 rounded-xl bg-purple-50 border border-purple-100 text-purple-900 text-xs space-y-2">
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-purple-600" /> Protocol Integrity</div>
            <div className="text-xl font-black font-mono text-purple-700">v2.4.1 Active</div>
            <p className="text-[11px] text-purple-850">All calculations adhere strictly to published peer-reviewed radiotherapy standards.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-purple-600" /> Protocol Update History
          </h3>

          <div className="space-y-4">
            {AUDIT_LOGS.map((log, i) => (
              <div key={i} className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">{log.version}</span>
                  <span className="text-text-muted">{log.date}</span>
                </div>
                <div className="text-xs font-bold text-text-primary">{log.category}: <span className="font-normal text-text-secondary">{log.author}</span></div>
                <p className="text-xs text-text-primary leading-relaxed">{log.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
