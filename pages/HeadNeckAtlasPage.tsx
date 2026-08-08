import React, { useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Sliders, CheckCircle2, RotateCcw, Shield } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Head & Neck Contouring (DAHANCA / EORTC)",
    emoji: "👤",
    accent: "#0284c7",
    bg: "rgba(2, 132, 199, 0.1)",
    border: "rgba(2, 132, 199, 0.2)",
    rows: [
      { k: "Level IA", v: "Submental space (between anterior bellies of digastric)", mono: true },
      { k: "Level IB", v: "Submandibular space (between digastric and stylohyoid)", mono: true },
      { k: "Level II-IV", v: "Jugular chain nodes (Upper, Mid, Lower)", mono: true },
      { k: "Level VII", v: "Superior mediastinal nodes", mono: false }
    ]
  }
];

const HN_LEVELS = [
  { id: 'ia', name: 'Level IA (Submental)', boundary: 'Hyoid bone inferiorly, mylohyoid superiorly, anterior digastric medially' },
  { id: 'ib', name: 'Level IB (Submandibular)', boundary: 'Mandible superiorly, posterior belly of digastric posteriorly, mylohyoid floor' },
  { id: 'iia', name: 'Level IIA (Upper Jugular - Anterior)', boundary: 'Skull base to inferior edge of hyoid bone, anterior to spinal accessory nerve' },
  { id: 'iib', name: 'Level IIB (Upper Jugular - Posterior)', boundary: 'Posterior to spinal accessory nerve, lateral to levator scapulae' },
  { id: 'iii', name: 'Level III (Mid Jugular)', boundary: 'Inferior edge of hyoid bone to inferior edge of cricoid cartilage' },
  { id: 'iv', name: 'Level IV (Lower Jugular)', boundary: 'Inferior edge of cricoid to clavicle' },
  { id: 'v', name: 'Level V (Posterior Triangle)', boundary: 'Posterior to sternocleidomastoid and trapezius' },
  { id: 'vi', name: 'Level VI (Anterior / Central Compartment)', boundary: 'Hyoid to sternal notch, carotid to carotid (thyroid, paratracheal)' },
  { id: 'vii', name: 'Level VII (Superior Mediastinal)', boundary: 'Innominate artery superiorly, sternal notch inferiorly' }
];

export default function HeadNeckAtlasPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [checkedLevels, setCheckedLevels] = useState<Record<string, boolean>>({});

  const toggleLevel = (id: string) => {
    setCheckedLevels(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = Object.values(checkedLevels).filter(Boolean).length;

  const report: ClinicalReport = {
    title: "Head & Neck Contouring Atlas Companion Report",
    toolName: "HeadNeckAtlasChecker",
    parameters: [
      { label: "Consensus Guidelines", value: "DAHANCA / EORTC / Grégoire Guidelines" },
      { label: "Levels Verified", value: `${completedCount} / ${HN_LEVELS.length}` }
    ],
    results: [
      { label: "Contouring Checklist Status", value: completedCount === HN_LEVELS.length ? 'COMPLETE (All nodal levels verified)' : 'IN PROGRESS' }
    ],
    interpretation: `Head & Neck contouring checklist verified ${completedCount} of ${HN_LEVELS.length} standard nodal stations per DAHANCA/EORTC consensus.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-600" />
            Head &amp; Neck Contouring Atlas Companion
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Automated guideline reference checklist for Level Ia/b through VII neck node levels per DAHANCA / EORTC consensus
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => setCheckedLevels({})} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Shield className="w-4 h-4 text-sky-600" /> Verification Progress
          </h2>
          <div className="p-4 rounded-xl bg-sky-50 border border-sky-100 text-sky-900 text-xs space-y-2">
            <div className="font-bold">Checklist Completion</div>
            <div className="text-2xl font-black font-mono text-sky-700">{completedCount} / {HN_LEVELS.length}</div>
            <p className="text-[11px] text-sky-850">Verify all neck levels prior to clinical sign-off.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-sky-600" /> DAHANCA / EORTC Consensus Nodal Levels
          </h3>
          <div className="space-y-2.5">
            {HN_LEVELS.map((lvl) => {
              const checked = !!checkedLevels[lvl.id];
              return (
                <div key={lvl.id} onClick={() => toggleLevel(lvl.id)} className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${checked ? 'bg-sky-50/50 border-sky-200' : 'bg-bg-secondary border-[var(--border-color)]'}`}>
                  <input type="checkbox" checked={checked} onChange={() => {}} className="mt-0.5 accent-sky-600 cursor-pointer" />
                  <div className="space-y-0.5 text-xs">
                    <div className="font-bold text-text-primary">{lvl.name}</div>
                    <div className="text-text-muted">{lvl.boundary}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
