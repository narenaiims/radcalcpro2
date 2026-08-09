import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Sliders, Shield, RotateCcw, Activity, CheckCircle2, Target, Layers, FileText, Search, MapPin, Eye } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "H&N Contouring Consensus",
    emoji: "👤",
    accent: "#0284c7",
    bg: "rgba(2, 132, 199, 0.1)",
    border: "rgba(2, 132, 199, 0.2)",
    rows: [
      { k: "DAHANCA / EORTC / RTOG", v: "International consensus guidelines for elective nodal DTVs", mono: false },
      { k: "Parotid Constraint", v: "Mean dose < 26 Gy (or contralateral parotid < 20 Gy)", mono: true },
      { k: "Spinal Cord Max", v: "D_max < 45 Gy (PRV Cord < 50 Gy)", mono: true },
      { k: "Constrictor Muscles", v: "Mean dose < 40-50 Gy to prevent severe dysphagia", mono: true }
    ]
  },
  {
    title: "Vertebral Landmark Guide",
    emoji: "🦴",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "Skull Base / C1", v: "Upper border of Level II/V (Retropharyngeal nodes)", mono: true },
      { k: "Hyoid Bone (C3)", v: "Boundary between Level IIa/b and Level III; Level Ia/b inferior margin", mono: true },
      { k: "Cricoid Cartilage (C6)", v: "Boundary between Level III and Level IV; larynx/pharynx transition", mono: true },
      { k: "Sternal Notch (T2)", v: "Inferior border of Level IV and Level VII (Superior mediastinum)", mono: true }
    ]
  }
];

const HN_LEVELS = [
  { id: 'ia', name: 'Level IA (Submental)', boundary: 'Hyoid bone inferiorly, mylohyoid superiorly, anterior bellies of digastric medially', clinicalIndication: 'Oral cavity floor, lip, anterior tongue tumors', landmark: 'Between anterior digastrics' },
  { id: 'ib', name: 'Level IB (Submandibular)', boundary: 'Mandible superiorly, posterior belly of digastric posteriorly, mylohyoid floor', clinicalIndication: 'Oral cavity, submandibular gland, anterior tongue', landmark: 'Lateral to Level IA' },
  { id: 'iia', name: 'Level IIA (Upper Jugular - Anterior)', boundary: 'Skull base to inferior edge of hyoid bone, anterior to spinal accessory nerve', clinicalIndication: 'Oropharynx, nasopharynx, oral cavity, hypopharynx, larynx', landmark: 'Anterior to Spinal Accessory Nerve' },
  { id: 'iib', name: 'Level IIB (Upper Jugular - Posterior)', boundary: 'Posterior to spinal accessory nerve, lateral to levator scapulae, skull base to hyoid', clinicalIndication: 'Nasopharynx, Oropharynx (often spared if clinically N0)', landmark: 'Posterior to SAN' },
  { id: 'iii', name: 'Level III (Mid Jugular)', boundary: 'Inferior edge of hyoid bone to inferior edge of cricoid cartilage (C6)', clinicalIndication: 'Oropharynx, hypopharynx, larynx, oral cavity', landmark: 'Hyoid to Cricoid' },
  { id: 'iv', name: 'Level IV (Lower Jugular)', boundary: 'Inferior edge of cricoid to clavicle / sternoclavicular joint', clinicalIndication: 'Hypopharynx, larynx, cervical esophagus, thyroid', landmark: 'Cricoid to Clavicle' },
  { id: 'va', name: 'Level VA (Posterior Triangle - Upper)', boundary: 'Skull base to inferior border of cricoid, posterior to SCM and trapezius', clinicalIndication: 'Nasopharynx, skin of posterior scalp/neck', landmark: 'Posterior Triangle (Upper)' },
  { id: 'vb', name: 'Level VB (Posterior Triangle - Lower)', boundary: 'Inferior border of cricoid to clavicle, posterior to SCM and trapezius', clinicalIndication: 'Thyroid, nasopharynx, advanced primary tumors', landmark: 'Posterior Triangle (Lower)' },
  { id: 'vi', name: 'Level VI (Anterior / Central Compartment)', boundary: 'Hyoid to sternal notch, medial to carotid arteries (thyroid, paratracheal, prelaryngeal)', clinicalIndication: 'Larynx, hypopharynx, thyroid cancers', landmark: 'Central visceral space' },
  { id: 'vii', name: 'Level VII (Superior Mediastinal)', boundary: 'Innominate artery superiorly, sternal notch inferiorly, carotid to carotid', clinicalIndication: 'Advanced laryngeal, hypopharyngeal, thyroid, or esophageal primaries', landmark: 'Superior mediastinum' }
];

const PRIMARY_SITE_TEMPLATES = [
  { site: 'Nasopharynx', electiveLevels: 'Level II, III, IV, V, VII, Retropharyngeal', highRiskDose: '70 Gy / 35 Fx', electiveDose: '54 - 56 Gy', keyOARs: 'Brainstem, Chiasm, Temporal Lobes, Cochlea' },
  { site: 'Oropharynx (p16+)', electiveLevels: 'Level II, III, IV, parfois IB / VII', highRiskDose: '70 Gy / 35 Fx (or 60-66 Gy if HPV+ de-escalated)', electiveDose: '50 - 54 Gy', keyOARs: 'Parotid Glands, Constrictor Muscles, Mandible' },
  { site: 'Oral Cavity', electiveLevels: 'Level I, II, III, IV (if N+ or floor of mouth)', highRiskDose: '66 - 70 Gy', electiveDose: '50 - 54 Gy', keyOARs: 'Mandible (Osteoradionecrosis risk), Oral Mucosa' },
  { site: 'Larynx / Hypopharynx', electiveLevels: 'Level II, III, IV, VI', highRiskDose: '70 Gy', electiveDose: '50 - 54 Gy', keyOARs: 'Spinal Cord, Laryngeal Voice Box, Carotid Arteries' }
];

export default function HeadNeckAtlasPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'levels' | 'templates' | 'oars' | 'landmarks'>('levels');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [checkedLevels, setCheckedLevels] = useState<Record<string, boolean>>({});

  const toggleLevel = (id: string) => {
    setCheckedLevels(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredLevels = useMemo(() => {
    if (!searchQuery) return HN_LEVELS;
    const q = searchQuery.toLowerCase();
    return HN_LEVELS.filter(l => l.name.toLowerCase().includes(q) || l.boundary.toLowerCase().includes(q) || l.clinicalIndication.toLowerCase().includes(q));
  }, [searchQuery]);

  const completedCount = Object.values(checkedLevels).filter(Boolean).length;

  const report: ClinicalReport = {
    title: "Head & Neck Contouring Atlas & Protocol Companion Report",
    toolName: "HeadNeckAtlasAssistant",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Consensus Guidelines", value: "DAHANCA / EORTC / RTOG" },
      { label: "Levels Verified", value: `${completedCount} / ${HN_LEVELS.length}` },
      { label: "Search Filter", value: searchQuery || 'None' }
    ],
    results: [
      { label: "Checklist Status", value: completedCount === HN_LEVELS.length ? 'COMPLETE (All stations verified)' : 'IN PROGRESS' }
    ],
    interpretation: `Head & Neck contouring checklist verified ${completedCount} of ${HN_LEVELS.length} standard nodal stations per DAHANCA/EORTC consensus guidelines.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold text-xs mb-2">
            <BookOpen className="w-3.5 h-3.5" /> Head &amp; Neck Oncology Suite
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Head &amp; Neck Contouring Atlas &amp; Protocol Companion
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            DAHANCA/EORTC consensus nodal boundaries, primary site treatment templates, OAR dose constraints, and vertebral landmark correlation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setCheckedLevels({}); setSearchQuery(''); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] overflow-x-auto">
        {[
          { id: 'levels', label: 'Nodal Levels (I - VII)', icon: <Layers className="w-4 h-4" /> },
          { id: 'templates', label: 'Primary Site Templates', icon: <Target className="w-4 h-4" /> },
          { id: 'oars', label: 'OAR Dose Constraints', icon: <Shield className="w-4 h-4" /> },
          { id: 'landmarks', label: 'Vertebral Landmarks', icon: <MapPin className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: NODAL LEVELS */}
      {activeTab === 'levels' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Shield className="w-4 h-4 text-sky-600" /> Atlas Verification Progress
            </h2>

            <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 dark:bg-sky-950/30 dark:border-sky-900/50 dark:text-sky-200 text-xs space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600" /> Stations Verified
              </div>
              <div className="text-2xl font-black font-mono">
                {completedCount} / {HN_LEVELS.length}
              </div>
              <p className="text-[11px] leading-relaxed">
                Check off each nodal level upon CT simulation and contour validation per international consensus guidelines.
              </p>
            </div>

            <div className="space-y-2">
              <label className="font-medium text-text-primary block text-xs">Search Nodal Levels</label>
              <div className="relative">
                <Search className="w-4 h-4 text-text-muted absolute left-3 top-3" />
                <input 
                  type="text" 
                  placeholder="e.g. Submental, Hyoid, Level II..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl pl-9 pr-3 py-2.5 text-xs text-text-primary font-medium"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-sky-600" /> DAHANCA / EORTC Consensus Nodal Boundaries &amp; Indications
            </h3>

            <div className="space-y-3">
              {filteredLevels.map((lvl) => {
                const checked = !!checkedLevels[lvl.id];
                return (
                  <div 
                    key={lvl.id} 
                    onClick={() => toggleLevel(lvl.id)} 
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                      checked ? 'bg-sky-50/70 border-sky-300 dark:bg-sky-950/40 dark:border-sky-800' : 'bg-bg-secondary border-[var(--border-color)] hover:border-sky-200'
                    }`}
                  >
                    <input 
                      type="checkbox" 
                      checked={checked} 
                      onChange={() => {}} 
                      className="mt-1 accent-sky-600 cursor-pointer w-4 h-4 rounded" 
                    />
                    <div className="space-y-1 text-xs flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-text-primary text-sm">{lvl.name}</span>
                        <span className="font-mono px-2 py-0.5 rounded bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 text-[10px] font-bold">
                          {lvl.landmark}
                        </span>
                      </div>
                      <div className="text-text-secondary leading-relaxed">
                        <strong className="text-text-primary">Boundaries:</strong> {lvl.boundary}
                      </div>
                      <div className="text-text-muted italic">
                        <strong className="text-text-secondary not-italic">Clinical Indication:</strong> {lvl.clinicalIndication}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRIMARY SITE TEMPLATES */}
      {activeTab === 'templates' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Primary Site Elective &amp; High-Risk Dosing Templates</h3>
            <p className="text-xs text-text-muted mt-0.5">Standardized target volume definitions and dose prescriptions by primary tumor site.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {PRIMARY_SITE_TEMPLATES.map((tmpl, idx) => (
              <div key={idx} className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-text-primary text-sm">{tmpl.site}</h4>
                  <span className="font-mono px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 font-bold">
                    {tmpl.highRiskDose}
                  </span>
                </div>
                <div className="space-y-1.5 text-text-secondary">
                  <div><strong className="text-text-primary">Elective Nodal Levels:</strong> {tmpl.electiveLevels}</div>
                  <div><strong className="text-text-primary">Elective Dose:</strong> <span className="font-mono text-sky-600 font-bold">{tmpl.electiveDose}</span></div>
                  <div><strong className="text-text-primary">Critical OARs at Risk:</strong> {tmpl.keyOARs}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: OAR DOSE CONSTRAINTS */}
      {activeTab === 'oars' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Head &amp; Neck Organs at Risk (OAR) Dose Constraints (QUANTEC / EORTC)</h3>
            <p className="text-xs text-text-muted mt-0.5">Safe tolerance limits for critical structures to prevent severe radiation toxicities (xerostomia, myelopathy, dysphagia).</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Organ at Risk (OAR)</th>
                  <th className="pb-3">Dose Limit / Constraint</th>
                  <th className="pb-3">Clinical Toxicity / Endpoint</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {[
                  { oar: 'Spinal Cord', limit: 'D_max < 45 Gy (PRV Cord < 50 Gy)', toxicity: 'Radiation Myelitis / Paralysis' },
                  { oar: 'Brainstem', limit: 'D_max < 54 Gy', toxicity: 'Brainstem Necrosis / Cranial Nerve Palsy' },
                  { oar: 'Parotid Glands', limit: 'Mean Dose < 26 Gy (or one parotid < 20 Gy)', toxicity: 'Permanent Xerostomia (Dry Mouth)' },
                  { oar: 'Submandibular Glands', limit: 'Mean Dose < 39 Gy (or spare at least one)', toxicity: 'Basal Salivary Flow Reduction' },
                  { oar: 'Swallowing Structures (Constrictors)', limit: 'Mean Dose < 40 - 50 Gy', toxicity: 'Severe Chronic Dysphagia / Aspiration' },
                  { oar: 'Mandible', limit: 'D_max < 70 Gy (Avoid hot spots in bone)', toxicity: 'Osteoradionecrosis (ORN)' },
                  { oar: 'Cochlea', limit: 'Mean Dose < 45 Gy', toxicity: 'Sensorineural Hearing Loss' }
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.oar}</td>
                    <td className="py-3 font-mono text-sky-600 font-bold">{row.limit}</td>
                    <td className="py-3 text-text-secondary">{row.toxicity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: VERTEBRAL LANDMARKS */}
      {activeTab === 'landmarks' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Vertebral Body &amp; Anatomical Landmark Correlation Guide</h3>
            <p className="text-xs text-text-muted mt-0.5">Standard radiological landmarks on CT simulation to guide superior/inferior borders of neck contouring.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {[
              { landmark: 'Skull Base / C1 Atlas', border: 'Superior margin for Level II, V, and Retropharyngeal nodal groups.' },
              { landmark: 'Hyoid Bone (C3 Vertebral Level)', border: 'Inferior margin for Level IA/IB; superior boundary for Level III; separation between Level IIa and IIb.' },
              { landmark: 'Cricoid Cartilage (C6 Vertebral Level)', border: 'Inferior margin for Level III; superior margin for Level IV; transition from larynx to trachea and esophagus.' },
              { landmark: 'Sternal Notch / Clavicles (T2 Level)', border: 'Inferior boundary for Level IV, Level VI, and Level VII (superior mediastinum).' }
            ].map((item, idx) => (
              <div key={idx} className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-2">
                <div className="font-bold text-text-primary text-sm flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-sky-600" /> {item.landmark}
                </div>
                <p className="text-text-secondary leading-relaxed">{item.border}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
