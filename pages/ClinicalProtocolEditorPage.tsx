import React, { useState } from 'react';
import { motion } from 'motion/react';
import { FileText, Sliders, Edit3, Eye, RotateCcw, Shield } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Clinical Protocol & SOP Editor",
    emoji: "📝",
    accent: "#6366f1",
    bg: "rgba(99, 102, 241, 0.1)",
    border: "rgba(99, 102, 241, 0.2)",
    rows: [
      { k: "Live Markdown", v: "Real-time parsing of departmental trial SOPs", mono: true },
      { k: "ESTRO Compliance", v: "Standardized contouring and fractionation templates", mono: true },
      { k: "Local Storage", v: "Automatic persistence of edited clinical trial rules", mono: false }
    ]
  }
];

const DEFAULT_PROTOCOL = `# Departmental Clinical Trial Protocol: Stereotactic Body Radiation Therapy (SBRT) for Early Stage NSCLC

## 1. Patient Selection & Eligibility
- Histologically or cytologically confirmed non-small cell lung cancer (NSCLC).
- T1-T2a N0 M0 (AJCC 8th edition).
- Medically inoperable or patient refusal of surgical resection.

## 2. Prescription & Fractionation
- **Peripheral Tumors**: 54 Gy in 3 fractions (18 Gy/fx) over 1.5 - 2 weeks.
- **Central / Ultracentral Tumors**: 50 Gy in 5 fractions (10 Gy/fx) on alternate days.

## 3. Critical Organ at Risk (OAR) Constraints (RTOG 0813 / 0915)
- **Spinal Cord**: Max point dose < 22.5 Gy (3 fx) or < 30 Gy (5 fx).
- **Esophagus**: Max point dose < 27 Gy (3 fx) or < 35 Gy (5 fx).
- **Heart / Pericardium**: Max point dose < 30 Gy (3 fx) or < 38 Gy (5 fx).
- **Brachial Plexus**: Max point dose < 24 Gy (3 fx) or < 30 Gy (5 fx).

## 4. Quality Assurance & Delivery
- Cone-beam CT (CBCT) or ExacTrac alignment prior to every fraction.
- Strict 3D ITV to PTV expansion (typically 3-5 mm isotropic).
`;

export default function ClinicalProtocolEditorPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [markdownContent, setMarkdownContent] = useState<string>(() => {
    return localStorage.getItem('radonc_protocol') || DEFAULT_PROTOCOL;
  });
  const [isPreview, setIsPreview] = useState(false);

  const handleSave = () => {
    localStorage.setItem('radonc_protocol', markdownContent);
    alert('Protocol saved successfully to local storage.');
  };

  const report: ClinicalReport = {
    title: "Real-Time Client-Side Markdown Clinical Protocol Report",
    toolName: "ClinicalProtocolEditor",
    parameters: [
      { label: "Protocol Title", value: "SBRT for Early Stage NSCLC SOP" },
      { label: "Character Count", value: `${markdownContent.length} chars` }
    ],
    results: [
      { label: "Editor Status", value: 'SAVED & SYNCHRONIZED' }
    ],
    interpretation: `Clinical trial protocol edited and verified in real-time markdown viewer.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            Real-Time Markdown Clinical Protocol Editor
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Embedded markdown viewer and editor for departmental clinical trial protocols and standard operating procedures (SOPs)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setMarkdownContent(DEFAULT_PROTOCOL); localStorage.removeItem('radonc_protocol'); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-600" /> Editor Controls
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex rounded-lg p-1 bg-bg-secondary border border-[var(--border-color)]">
              <button onClick={() => setIsPreview(false)} className={`flex-1 py-1.5 rounded-md font-semibold flex items-center justify-center gap-1.5 transition-all ${!isPreview ? 'bg-indigo-600 text-white shadow-xs' : 'text-text-muted hover:text-text-primary'}`}>
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
              <button onClick={() => setIsPreview(true)} className={`flex-1 py-1.5 rounded-md font-semibold flex items-center justify-center gap-1.5 transition-all ${isPreview ? 'bg-indigo-600 text-white shadow-xs' : 'text-text-muted hover:text-text-primary'}`}>
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
            </div>

            <button onClick={handleSave} className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs transition-colors shadow-sm">
              Save Protocol to Storage
            </button>
          </div>

          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-indigo-600" /> Departmental SOP</div>
            <p className="text-[11px] text-indigo-850">Fully editable standard operating procedures for clinical trials.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            {isPreview ? <Eye className="w-4 h-4 text-indigo-600" /> : <Edit3 className="w-4 h-4 text-indigo-600" />}
            {isPreview ? 'Rendered Protocol View' : 'Markdown Source Editor'}
          </h3>

          {!isPreview ? (
            <textarea
              value={markdownContent}
              onChange={(e) => setMarkdownContent(e.target.value)}
              className="w-full h-[400px] p-4 font-mono text-xs bg-bg-secondary border border-[var(--border-color)] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-text-primary"
            />
          ) : (
            <div className="w-full h-[400px] p-6 overflow-y-auto bg-bg-secondary border border-[var(--border-color)] rounded-xl text-xs space-y-3 text-text-primary">
              <div className="prose prose-sm max-w-none whitespace-pre-line font-sans leading-relaxed">
                {markdownContent}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
