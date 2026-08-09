import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { BookOpen, ChevronRight, Activity, RotateCcw, Search, ChevronDown, Zap, Sliders } from "lucide-react";
import KeyFactsSidebar, { KeyFactSection } from "../components/KeyFactsSidebar";
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

// ─── DATA ────────────────────────────────────────────────────────────────────

const PEDIATRIC_DATA = {
  CNS: {
    label: "CNS / Brain",
    icon: "🧠",
    color: "bg-purple-100 dark:bg-purple-900/20",
    accent: "text-purple-600 dark:text-purple-400",
    border: "border-purple-200 dark:border-purple-800",
    organs: [
      {
        name: "Whole Brain",
        ageGroups: [
          { age: "< 3 yrs", constraint: "Avoid if possible; if necessary < 18 Gy", metric: "D_mean", risk: "Neurocognitive impairment", severity: "high", limitValue: 18 },
          { age: "3–6 yrs", constraint: "< 23.4 Gy (CSI); < 18 Gy preferred", metric: "D_mean", risk: "IQ loss ~2 pts/Gy", severity: "high", limitValue: 23.4 },
          { age: "> 6 yrs", constraint: "< 36 Gy (CSI); cognitive acceptable", metric: "D_mean", risk: "Memory, processing speed", severity: "medium", limitValue: 36 },
        ],
        note: "Cognitive effects inversely proportional to age. Hippocampal sparing mandatory."
      },
      {
        name: "Hippocampus",
        ageGroups: [
          { age: "All pediatric", constraint: "D_mean < 7.3 Gy (VMAT/proton preferred)", metric: "D_mean", risk: "Verbal memory loss", severity: "medium", limitValue: 7.3 },
          { age: "< 5 yrs", constraint: "D_mean < 5 Gy (strict)", metric: "D_mean", risk: "Severe memory deficit", severity: "high", limitValue: 5 },
        ],
        note: "RTOG 0933 hippocampal avoidance guidelines adapted for pediatrics."
      },
      {
        name: "Brainstem",
        ageGroups: [
          { age: "< 5 yrs", constraint: "D_max < 54 Gy; D_1cc < 50 Gy", metric: "D_max", risk: "Necrosis, neuropathy", severity: "high", limitValue: 54 },
          { age: "5–18 yrs", constraint: "D_max < 54 Gy; D_1cc < 52 Gy", metric: "D_max", risk: "Cranial nerve palsy", severity: "medium", limitValue: 54 },
        ],
        note: "Point max must be respected; small volumes can exceed with caution."
      },
      {
        name: "Optic Nerves & Chiasm",
        ageGroups: [
          { age: "All pediatric", constraint: "D_max < 54 Gy; D_0.1cc < 50 Gy", metric: "D_max", risk: "Optic neuropathy, blindness", severity: "high", limitValue: 54 },
          { age: "< 3 yrs", constraint: "D_max < 45 Gy (stricter)", metric: "D_max", risk: "Vision loss in critical dev. period", severity: "high", limitValue: 45 },
        ],
        note: "Risk increased with concurrent chemotherapy (vincristine, carboplatin)."
      },
      {
        name: "Cochlea / Inner Ear",
        ageGroups: [
          { age: "< 5 yrs", constraint: "D_mean < 30 Gy (SIOP); ideally < 25 Gy", metric: "D_mean", risk: "Grade 3+ sensorineural hearing loss", severity: "high", limitValue: 30 },
          { age: "5–18 yrs", constraint: "D_mean < 35 Gy", metric: "D_mean", risk: "High-frequency hearing loss", severity: "medium", limitValue: 35 },
        ],
        note: "Cochlear dose critical with concurrent cisplatin (synergistic ototoxicity). Assess with SIOP Ototoxicity Scale."
      },
      {
        name: "Pituitary / Hypothalamus",
        ageGroups: [
          { age: "< 10 yrs", constraint: "D_mean < 10 Gy preferred; < 30 Gy acceptable", metric: "D_mean", risk: "GH deficiency, precocious puberty", severity: "high", limitValue: 10 },
          { age: "> 10 yrs", constraint: "D_mean < 40 Gy", metric: "D_mean", risk: "Hormonal axis dysfunction", severity: "medium", limitValue: 40 },
        ],
        note: "GH axis most sensitive. Thyroid, ACTH, gonadotropin axes at higher doses."
      },
    ]
  },
  Thorax: {
    label: "Thorax",
    icon: "🫁",
    color: "bg-sky-100 dark:bg-sky-900/20",
    accent: "text-sky-600 dark:text-sky-400",
    border: "border-sky-200 dark:border-sky-800",
    organs: [
      {
        name: "Lung (both)",
        ageGroups: [
          { age: "< 3 yrs", constraint: "V10 < 35%; MLD < 12 Gy", metric: "V10 / MLD", risk: "Pulmonary fibrosis, growth restriction", severity: "high", limitValue: 12 },
          { age: "3–10 yrs", constraint: "V20 < 30%; MLD < 14 Gy", metric: "V20 / MLD", risk: "Radiation pneumonitis", severity: "medium", limitValue: 14 },
          { age: "> 10 yrs", constraint: "V20 < 35%; MLD < 16 Gy", metric: "V20 / MLD", risk: "Pneumonitis", severity: "medium", limitValue: 16 },
        ],
        note: "Growing lungs highly sensitive. Pulmonary function testing recommended pre/post RT."
      },
      {
        name: "Heart",
        ageGroups: [
          { age: "All pediatric", constraint: "V25 < 10%; D_mean < 15 Gy", metric: "V25 / D_mean", risk: "Cardiomyopathy, pericarditis", severity: "high", limitValue: 15 },
          { age: "< 5 yrs", constraint: "D_mean < 10 Gy (critical)", metric: "D_mean", risk: "Late cardiac death (30-yr risk)", severity: "high", limitValue: 10 },
        ],
        note: "Anthracycline use compounds cardiac risk significantly. Echocardiogram surveillance mandatory."
      },
      {
        name: "Spinal Cord",
        ageGroups: [
          { age: "< 5 yrs", constraint: "D_max < 45 Gy; D_0.1cc < 42 Gy", metric: "D_max", risk: "Myelopathy, Lhermitte’s, growth", severity: "high", limitValue: 45 },
          { age: "5–18 yrs", constraint: "D_max < 50 Gy; D_0.1cc < 45 Gy", metric: "D_max", risk: "Radiation myelopathy", severity: "high", limitValue: 50 },
        ],
        note: "Vertebral body constraints equally important for scoliosis prevention."
      },
      {
        name: "Esophagus",
        ageGroups: [
          { age: "All pediatric", constraint: "D_mean < 27 Gy; D_max < 60 Gy", metric: "D_mean / D_max", risk: "Stricture, dysphagia", severity: "medium", limitValue: 27 },
          { age: "< 5 yrs", constraint: "D_mean < 20 Gy preferred", metric: "D_mean", risk: "Growth failure, stricture", severity: "high", limitValue: 20 },
        ],
        note: "Late stricture risk increased in young children with high max doses."
      },
      {
        name: "Breast / Chest Wall (female)",
        ageGroups: [
          { age: "< 13 yrs (female)", constraint: "Minimise dose; D_mean < 3 Gy (breast bud)", metric: "D_mean", risk: "Breast aplasia / asymmetry / secondary BC at 20–30 yrs", severity: "high", limitValue: 3 },
          { age: "13–18 yrs (female)", constraint: "D_mean < 5 Gy", metric: "D_mean", risk: "Secondary BC risk", severity: "medium", limitValue: 5 },
        ],
        note: "Breast bud sensitivity is extreme in pre-pubertal females. Minimise dose to chest wall."
      },
    ]
  },
  Abdomen: {
    label: "Abdomen & Pelvis",
    icon: "🫘",
    color: "bg-emerald-100 dark:bg-emerald-900/20",
    accent: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-200 dark:border-emerald-800",
    organs: [
      {
        name: "Kidney (each)",
        ageGroups: [
          { age: "All pediatric", constraint: "V18 < 30%; D_mean < 15 Gy per kidney", metric: "V18 / D_mean", risk: "Renal insufficiency", severity: "high", limitValue: 15 },
          { age: "Single kidney", constraint: "D_mean < 10 Gy; V12 < 25%", metric: "D_mean", risk: "Renal failure", severity: "high", limitValue: 10 },
        ],
        note: "GFR monitoring essential. Nephroblastoma (Wilms) — contralateral kidney constraint paramount."
      },
      {
        name: "Liver",
        ageGroups: [
          { age: "< 3 yrs", constraint: "D_mean < 20 Gy; V30 < 30%", metric: "D_mean / V30", risk: "RILD, growth failure", severity: "high", limitValue: 20 },
          { age: "3–18 yrs", constraint: "D_mean < 25 Gy; V30 < 40%", metric: "D_mean / V30", risk: "Radiation-induced liver disease", severity: "medium", limitValue: 25 },
        ],
        note: "Higher sensitivity in children vs adults. Portal hypertension risk."
      },
      {
        name: "Bowel (Small)",
        ageGroups: [
          { age: "All pediatric", constraint: "V45 < 195cc; D_max < 52 Gy", metric: "V45 / D_max", risk: "Obstruction, fistula, chronic enteritis", severity: "high", limitValue: 45 },
          { age: "< 5 yrs", constraint: "V35 < 150cc; D_max < 45 Gy", metric: "V35 / D_max", risk: "Growth, malabsorption", severity: "high", limitValue: 35 },
        ],
        note: "QUANTEC bowel constraints adapted — pediatric thresholds stricter."
      },
      {
        name: "Gonads – Ovaries",
        ageGroups: [
          { age: "Prepubertal", constraint: "< 2 Gy: mild; < 6 Gy: partial failure", metric: "D_mean", risk: "Premature ovarian failure", severity: "high", limitValue: 2 },
          { age: "Postpubertal", constraint: "< 4 Gy: regular cycles possible; > 10 Gy: permanent failure", metric: "D_mean", risk: "Infertility, early menopause", severity: "high", limitValue: 4 },
        ],
        note: "Oophoropexy should be considered pre-RT. Fertility preservation counselling mandatory."
      },
      {
        name: "Gonads – Testes",
        ageGroups: [
          { age: "All pediatric", constraint: "< 1–2 Gy: temporary azoospermia; < 0.1 Gy: preferred for fertility", metric: "D_mean", risk: "Azoospermia, Leydig cell dysfunction", severity: "high", limitValue: 1 },
          { age: "Prepubertal", constraint: "< 1 Gy for spermatogenesis preservation", metric: "D_mean", risk: "Infertility", severity: "high", limitValue: 1 },
        ],
        note: "Testicular shielding essential when possible. Gonadal dose audit mandatory."
      },
      {
        name: "Vertebral Bodies",
        ageGroups: [
          { age: "< 6 yrs", constraint: "Avoid asymmetric dosing; V20 entire VB < 50%", metric: "Asymmetry", risk: "Scoliosis, kyphosis, short stature", severity: "high", limitValue: 20 },
          { age: "6–18 yrs", constraint: "Minimize dose gradient across vertebral body", metric: "Dose gradient", risk: "Growth asymmetry, scoliosis", severity: "medium", limitValue: 30 },
        ],
        note: "Entire vertebral body (not just thecal sac) must be contoured and dose assessed symmetrically."
      },
      {
        name: "Iliac Crests / Growth Plates",
        ageGroups: [
          { age: "< 10 yrs", constraint: "D_mean < 20 Gy (growth plate)", metric: "D_mean", risk: "Limb length discrepancy", severity: "high", limitValue: 20 },
          { age: "> 10 yrs", constraint: "D_mean < 30 Gy", metric: "D_mean", risk: "Reduced bone density, fracture", severity: "medium", limitValue: 30 },
        ],
        note: "Orthopedic assessment pre and post-RT for extremity/pelvic fields."
      },
    ]
  },
  HeadNeck: {
    label: "Head & Neck",
    icon: "🦷",
    color: "bg-rose-100 dark:bg-rose-900/20",
    accent: "text-rose-600 dark:text-rose-400",
    border: "border-rose-200 dark:border-rose-800",
    organs: [
      {
        name: "Thyroid Gland",
        ageGroups: [
          { age: "< 10 yrs", constraint: "D_mean < 20 Gy (SIOP); < 10 Gy preferred", metric: "D_mean", risk: "Hypothyroidism, growth failure", severity: "high", limitValue: 10 },
          { age: "10–18 yrs", constraint: "D_mean < 30 Gy", metric: "D_mean", risk: "Hypothyroidism, secondary thyroid cancer", severity: "high", limitValue: 30 },
        ],
        note: "TSH surveillance q6–12 months lifelong. Risk of secondary thyroid cancer even at low doses."
      },
      {
        name: "Salivary Glands",
        ageGroups: [
          { age: "All pediatric", constraint: "Parotid D_mean < 26 Gy; Submandibular < 35 Gy", metric: "D_mean", risk: "Xerostomia, caries, dental decay", severity: "medium", limitValue: 26 },
          { age: "< 10 yrs", constraint: "D_mean < 20 Gy preferred (dental development)", metric: "D_mean", risk: "Permanent dentition damage", severity: "high", limitValue: 20 },
        ],
        note: "Dental development critically affected by fields including developing tooth buds < 9 yrs."
      },
      {
        name: "Mandible / Dental Buds",
        ageGroups: [
          { age: "< 9 yrs", constraint: "Minimize dose to dental buds; < 10 Gy preferred", metric: "D_mean to buds", risk: "Abnormal dentition, microdontia", severity: "high", limitValue: 10 },
          { age: "9–18 yrs", constraint: "D_max mandible < 70 Gy (ORN threshold)", metric: "D_max", risk: "Osteoradionecrosis, malocclusion", severity: "medium", limitValue: 70 },
        ],
        note: "Panoramic OPG before RT to document dental status. Fluoride trays mandatory post-RT."
      },
      {
        name: "Lens of Eye",
        ageGroups: [
          { age: "All pediatric", constraint: "D_max < 5 Gy (cataract threshold lower in children)", metric: "D_max", risk: "Cataract formation", severity: "medium", limitValue: 5 },
          { age: "< 3 yrs", constraint: "D_max < 2 Gy", metric: "D_max", risk: "Amblyopia, visual development", severity: "high", limitValue: 2 },
        ],
        note: "Eye shielding where feasible. Ophthalmology review at 1, 3, 5 years post-RT."
      },
    ]
  }
};

const SEVERITY_CONFIG = {
  high: { bg: "bg-rose-50 dark:bg-rose-900/20", border: "border-rose-200 dark:border-rose-800", text: "text-rose-700 dark:text-rose-300", dot: "bg-rose-500", badge: "STRICT" },
  medium: { bg: "bg-amber-50 dark:bg-amber-900/20", border: "border-amber-200 dark:border-amber-800", text: "text-amber-700 dark:text-amber-300", dot: "bg-amber-500", badge: "CAUTION" },
  low: { bg: "bg-emerald-50 dark:bg-emerald-900/20", border: "border-emerald-200 dark:border-emerald-800", text: "text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500", badge: "WATCH" },
};

// ─── SIDEBAR DATA ─────────────────────────────────────────────────────────────
const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: 'CNS Constraints',
    emoji: '🧠',
    accent: '#7C3AED',
    bg: 'rgba(124,58,237,0.08)',
    border: 'rgba(124,58,237,0.4)',
    rows: [
      { k: 'Whole Brain (<3y)', v: '< 18 Gy', mono: true },
      { k: 'Hippocampus', v: 'Dmean < 7.3 Gy', mono: true },
      { k: 'Brainstem (<5y)', v: 'Dmax < 54 Gy', mono: true },
      { k: 'Cochlea (<5y)', v: 'Dmean < 30 Gy', mono: true },
      { k: 'Optic Nerve', v: 'Dmax < 54 Gy', mono: true },
      { k: 'Pituitary', v: 'Dmean < 10 Gy (GH risk)', mono: true },
    ]
  },
  {
    title: 'Thorax Constraints',
    emoji: '🫁',
    accent: '#0891B2',
    bg: 'rgba(8,145,178,0.08)',
    border: 'rgba(8,145,178,0.4)',
    rows: [
      { k: 'Lung (<3y)', v: 'MLD < 12 Gy', mono: true },
      { k: 'Heart (<5y)', v: 'Dmean < 10 Gy', mono: true },
      { k: 'Spinal Cord (<5y)', v: 'Dmax < 45 Gy', mono: true },
      { k: 'Esophagus', v: 'Dmean < 27 Gy', mono: true },
      { k: 'Breast Buds', v: 'Avoid (Dmean < 1 Gy)', mono: true },
    ]
  },
  {
    title: 'Abdomen Constraints',
    emoji: '🫀',
    accent: '#059669',
    bg: 'rgba(5,150,105,0.08)',
    border: 'rgba(5,150,105,0.4)',
    rows: [
      { k: 'Kidney (Bilateral)', v: 'Dmean < 12 Gy', mono: true },
      { k: 'Liver (Whole)', v: 'Dmean < 15 Gy', mono: true },
      { k: 'Ovaries', v: 'Dmean < 2 Gy', mono: true },
      { k: 'Testes', v: 'Dmean < 1 Gy', mono: true },
      { k: 'Stomach', v: 'Dmean < 22 Gy', mono: true },
      { k: 'Bowel', v: 'Dmax < 45 Gy', mono: true },
    ]
  },
  {
    title: 'Growth & Bone',
    emoji: '🦴',
    accent: '#f43f5e',
    bg: 'rgba(244, 63, 94, 0.08)',
    border: 'rgba(244, 63, 94, 0.4)',
    rows: [
      { k: 'Growth Plates', v: 'Avoid asymmetric dose', mono: false },
      { k: 'Femoral Head', v: 'Dmean < 25 Gy', mono: true },
      { k: 'Vertebral Body', v: 'Homogeneous dose (Scoliosis)', mono: false },
      { k: 'Mandible', v: 'Dmax < 45 Gy', mono: true },
    ]
  }
];

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function PediatricConstraints() {
  const [activeSystem, setActiveSystem] = useState<string | null>("CNS");
  const [activeTab, setActiveTab] = useState("constraints");
  const [searchTerm, setSearchTerm] = useState("");
  const [patientAge, setPatientAge] = useState<string>("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Interactive Plan Auditor state
  const [auditOrgan, setAuditOrgan] = useState("Whole Brain");
  const [auditDose, setAuditDose] = useState<number>(20); // Gy

  const handleSystemClick = (key: string) => setActiveSystem(prev => prev === key ? null : key);

  useEffect(() => {
    if (!searchTerm.trim()) { setSearchResults([]); return; }
    const term = searchTerm.toLowerCase();
    const results: any[] = [];
    Object.entries(PEDIATRIC_DATA).forEach(([sysKey, sys]) => {
      sys.organs.forEach(organ => {
        if (
          organ.name.toLowerCase().includes(term) ||
          organ.ageGroups.some(ag =>
            ag.constraint.toLowerCase().includes(term) ||
            ag.risk.toLowerCase().includes(term)
          )
        ) {
          results.push({ sysKey, sys, organ });
        }
      });
    });
    setSearchResults(results);
  }, [searchTerm]);

  const TABS = [
    { key: "constraints", label: "Constraints", icon: <BookOpen className="w-4 h-4" /> },
    { key: "auditor", label: "Plan Auditor", icon: <Sliders className="w-4 h-4" /> },
    { key: "principles", label: "Principles", icon: <Activity className="w-4 h-4" /> },
  ];

  // Auditor limit finder
  const currentAuditLimit = useMemo(() => {
    let limit = 30; // default
    Object.values(PEDIATRIC_DATA).forEach(sys => {
      sys.organs.forEach(org => {
        if (org.name.toLowerCase() === auditOrgan.toLowerCase()) {
          if (org.ageGroups[0]?.limitValue) limit = org.ageGroups[0].limitValue;
        }
      });
    });
    return limit;
  }, [auditOrgan]);

  const auditStatus = useMemo(() => {
    const ratio = auditDose / currentAuditLimit;
    if (ratio <= 0.8) return { label: 'Safe (Within Tolerable Limits)', color: 'text-emerald-500 bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20' };
    if (ratio <= 1.0) return { label: 'Caution (Approaching Threshold)', color: 'text-amber-500 bg-amber-50 border-amber-200 dark:bg-amber-900/20' };
    return { label: 'Exceeded Constraint Limit!', color: 'text-rose-500 bg-rose-50 border-rose-200 dark:bg-rose-900/20' };
  }, [auditDose, currentAuditLimit]);

  const allOrgansList = useMemo(() => {
    const list: string[] = [];
    Object.values(PEDIATRIC_DATA).forEach(sys => {
      sys.organs.forEach(org => list.push(org.name));
    });
    return Array.from(new Set(list));
  }, []);

  const reportData: ClinicalReport = useMemo(() => {
    return {
      title: "Pediatric OAR Dose Constraints & Plan Audit",
      toolName: "PediatricConstraints",
      parameters: [
        { label: 'Active System', value: activeSystem || 'All Systems' },
        { label: 'Patient Age', value: patientAge ? `${patientAge} years` : 'Not specified' },
        { label: 'Active Tab', value: activeTab },
      ],
      results: [
        { label: 'Primary Reference', value: 'PENTEC (2021) / QUANTEC Pediatric' },
        { label: 'Audited Organ', value: `${auditOrgan} (${auditDose} Gy vs limit ${currentAuditLimit} Gy)` },
      ],
      interpretation: `Pediatric normal tissue constraints and plan compliance reviewed under PENTEC guidelines.`
    };
  }, [activeSystem, patientAge, activeTab, auditOrgan, auditDose, currentAuditLimit]);

  const parsedAge = patientAge ? parseFloat(patientAge) : NaN;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} data={SIDEBAR_DATA} />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-6">
        <div>
          <h1 className="text-2xl font-black text-text-primary flex items-center gap-2 tracking-tight">
            <Activity className="w-6 h-6 text-indigo-500" />
            Pediatric Constraints &amp; Plan Auditor
          </h1>
          <p className="text-sm text-text-muted mt-1 font-medium">
            PENTEC &amp; COG evidence-based age-stratified normal tissue constraints with interactive compliance checker
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton report={reportData} />
          <button
            onClick={() => { setSearchTerm(''); setActiveSystem('CNS'); setActiveTab('constraints'); setPatientAge(''); }}
            className="flex items-center gap-1.5 px-3 py-2 bg-bg-secondary hover:bg-slate-200 dark:hover:bg-slate-800 text-text-primary text-xs font-bold rounded-xl transition-colors border border-[var(--border-color)]"
            title="Reset filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            RESET
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search organs or risks..."
            className="w-full pl-9 pr-4 py-3 bg-bg-primary border border-[var(--border-color)] rounded-2xl text-sm font-medium text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow shadow-sm"
          />
        </div>
        <div className="relative flex items-center gap-3">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl px-4 py-3 flex-1 flex items-center shadow-sm focus-within:ring-2 focus-within:ring-indigo-500 transition-shadow">
            <span className="text-sm font-bold text-text-secondary mr-3 whitespace-nowrap">Age</span>
            <input
              type="number"
              value={patientAge}
              onChange={e => setPatientAge(e.target.value)}
              placeholder="Years (optional)"
              className="w-full bg-transparent border-none p-0 text-sm font-medium text-text-primary placeholder:text-text-muted focus:ring-0"
              min="0"
              max="18"
              step="0.1"
            />
          </div>
          {patientAge && (
             <div className="flex-shrink-0 bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1.5 rounded-full border border-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800">
               Filtering by age
             </div>
          )}
        </div>
      </div>

      {/* Search Results Preview */}
      {searchResults.length > 0 && (
        <div className="bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-800 rounded-2xl p-4 shadow-sm animate-in fade-in slide-in-from-top-2">
          <h3 className="text-xs font-black text-indigo-800 dark:text-indigo-400 uppercase tracking-widest mb-3">Search Results</h3>
          <div className="space-y-3">
            {searchResults.map((r, i) => (
              <div key={i} className="bg-bg-primary rounded-xl p-3 shadow-sm border border-[var(--border-color)]">
                <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-2 flex items-center gap-2">
                  <span className="text-base">{r.sys.icon}</span> 
                  {r.sys.label} <ChevronRight className="w-3 h-3 text-indigo-300" /> {r.organ.name}
                </div>
                <div className="space-y-1.5 pl-7">
                  {r.organ.ageGroups.map((ag: any, j: number) => (
                    <div key={j} className="text-sm text-text-secondary">
                      <span className="font-bold text-text-primary">{ag.age}</span>: {ag.constraint}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {searchTerm && searchResults.length === 0 && (
        <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-text-muted">No constraints found for "{searchTerm}"</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex bg-bg-secondary p-1 rounded-2xl border border-[var(--border-color)] w-full max-w-md mx-auto shadow-sm">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.key 
                ? "bg-bg-primary text-indigo-600 shadow-sm border border-[var(--border-color)]" 
                : "text-text-secondary hover:text-text-primary transparent border border-transparent"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] shadow-sm overflow-hidden">
        {activeTab === "constraints" && (
          <div className="p-2 sm:p-4">
            
            {/* System Accordions */}
            <div className="space-y-3">
              {Object.entries(PEDIATRIC_DATA).map(([key, system]) => {
                const isActive = activeSystem === key;
                return (
                  <div key={key} className={`rounded-2xl overflow-hidden border transition-colors ${isActive ? 'bg-bg-secondary border-[var(--border-color)]' : 'bg-bg-primary border-[var(--border-color)] hover:border-slate-300 dark:hover:border-slate-700'}`}>
                    <button
                      onClick={() => handleSystemClick(key)}
                      className="w-full flex items-center justify-between p-4 sm:p-5 text-left focus:outline-none"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-sm ${isActive ? system.color : 'bg-bg-secondary'}`}>
                          {system.icon}
                        </div>
                        <div>
                          <h3 className={`text-base font-black ${isActive ? system.accent : 'text-text-primary'}`}>{system.label}</h3>
                          <p className="text-xs font-medium text-text-muted mt-0.5">{system.organs.length} organs documented</p>
                        </div>
                      </div>
                      <ChevronDown className={`w-5 h-5 transition-transform duration-300 ${isActive ? system.accent + ' rotate-180' : 'text-text-muted'}`} />
                    </button>
                    
                    <AnimatePresence>
                      {isActive && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="px-4 pb-4 sm:px-5 sm:pb-5 space-y-3"
                        >
                          {system.organs.map((organ, idx) => (
                            <OrganCard 
                              key={idx} 
                              organ={organ} 
                              patientAge={parsedAge} 
                            />
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "auditor" && (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 block mb-1">Interactive Clinical Compliance</span>
                <h3 className="text-xl font-black text-text-primary">Pediatric Plan Dose Auditor</h3>
                <p className="text-xs text-text-secondary mt-1">Select an organ and enter the planned dose to evaluate compliance against standard PENTEC thresholds.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-text-muted block mb-2">Select Organ</label>
                  <select
                    value={auditOrgan}
                    onChange={e => setAuditOrgan(e.target.value)}
                    className="w-full bg-bg-primary border border-[var(--border-color)] rounded-xl px-4 py-3 text-sm text-text-primary font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {allOrgansList.map(org => (
                      <option key={org} value={org}>{org}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-text-muted block mb-2">Planned Dose: {auditDose} Gy (Limit: {currentAuditLimit} Gy)</label>
                  <input
                    type="range"
                    min="1"
                    max="70"
                    step="1"
                    value={auditDose}
                    onChange={e => setAuditDose(parseFloat(e.target.value))}
                    className="w-full accent-indigo-500 mt-3 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-text-muted mt-1">
                    <span>1 Gy</span>
                    <span>35 Gy</span>
                    <span>70 Gy</span>
                  </div>
                </div>
              </div>

              <div className={`p-6 rounded-2xl border text-center space-y-2 ${auditStatus.color}`}>
                <span className="text-[10px] font-black uppercase tracking-widest opacity-80 block">Compliance Status Evaluation</span>
                <div className="text-lg font-bold">{auditStatus.label}</div>
                <p className="text-xs font-medium opacity-90">
                  Planned dose of {auditDose} Gy compared against pediatric baseline limit of {currentAuditLimit} Gy.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "principles" && (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6 shadow-sm">
              <h3 className="text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-4 flex items-center gap-2"><Zap className="w-4 h-4" /> Core Radiobiological Principles</h3>
              <ul className="space-y-3">
                {[
                  "Pediatric tissues have higher α/β ratios — more sensitive to radiation, particularly rapidly dividing tissues (bone marrow, gonads, CNS in neonates).",
                  "Volume effect: children receive proportionally higher bath doses due to smaller body habitus — relative organ volume within field is higher.",
                  "Long life expectancy means late effects (secondary malignancy, endocrine dysfunction, neurocognitive) must be weighted heavily.",
                  "Dose tolerance is age-dependent — constraints for a 2-year-old differ substantially from a 16-year-old.",
                  "Scatter dose to non-target regions (e.g., scatter to gonads in craniospinal RT) must be minimized and documented."
                ].map((item, i) => (
                  <li key={i} className="flex gap-3 text-sm text-text-secondary leading-relaxed">
                    <span className="text-indigo-500 mt-1 flex-shrink-0">◆</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6 shadow-sm">
                <h3 className="text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest mb-4">High-Risk Late Effects</h3>
                <ul className="space-y-3">
                  {[
                    "Secondary malignancies: risk elevated 3–10× vs adult population; peak latency 10–20 years post-RT.",
                    "Neurocognitive: IQ, memory, processing speed — worse in younger age and with WBI/CSI.",
                    "Endocrine: GH deficiency (pituitary), hypothyroidism, premature ovarian failure.",
                    "Cardiovascular: cardiomyopathy, especially combined with anthracyclines.",
                    "Musculoskeletal: growth plate injury, limb length discrepancy, scoliosis."
                  ].map((item, i) => (
                    <li key={i} className="flex gap-3 text-sm text-text-secondary leading-relaxed">
                      <span className="text-amber-500 mt-1 flex-shrink-0">◆</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6 shadow-sm">
                <h3 className="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-4">Planning Strategies</h3>
                <ul className="space-y-3">
                  {[
                    "Proton therapy increasingly first-line where available to eliminate exit dose.",
                    "Always contour full vertebral body (not just cord) for scoliosis assessment; dose symmetry across VB is mandatory.",
                    "Extend contours to include growth plates and developing organs (e.g., tooth buds).",
                    "Oophoropexy and testicular shielding should be pre-planned with surgery.",
                    "Utilize DIBH or respiratory gating for thoracic targets."
                  ].map((item, i) => (
                    <li key={i} className="flex gap-3 text-sm text-text-secondary leading-relaxed">
                      <span className="text-emerald-500 mt-1 flex-shrink-0">◆</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6 shadow-sm">
              <h3 className="text-xs font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-4">Chemotherapy Interactions</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                 {[
                  "Cisplatin + cochlear RT: synergistic ototoxicity.",
                  "Anthracyclines + cardiac RT: cumulative cardiotoxicity.",
                  "Vincristine + spinal RT: additive peripheral neuropathy.",
                  "Actinomycin-D: radiation recall and enhanced acute skin/GI toxicity.",
                  "Bleomycin + lung RT: severe pneumonitis risk."
                ].map((item, i) => (
                  <div key={i} className="flex gap-3 text-sm text-text-secondary leading-relaxed bg-bg-primary p-3 rounded-xl border border-[var(--border-color)]">
                    <span className="text-rose-500 mt-0.5 flex-shrink-0">◆</span>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── HELPER COMPONENTS ────────────────────────────────────────────────────────

function OrganCard({ organ, patientAge }: { organ: any, patientAge: number }) {
  const [open, setOpen] = useState(false);

  const isAgeRelevant = (ageStr: string, age: number): boolean => {
    if (isNaN(age)) return false;
    if (ageStr.includes("All pediatric") || ageStr.includes("Single kidney") || ageStr.includes("Prepubertal") || ageStr.includes("Postpubertal")) return true;
    if (ageStr.includes("< 3 yrs") && age < 3) return true;
    if (ageStr.includes("3–6 yrs") && age >= 3 && age <= 6) return true;
    if (ageStr.includes("> 6 yrs") && age > 6) return true;
    if (ageStr.includes("< 5 yrs") && age < 5) return true;
    if (ageStr.includes("5–18 yrs") && age >= 5 && age <= 18) return true;
    if (ageStr.includes("3–10 yrs") && age >= 3 && age <= 10) return true;
    if (ageStr.includes("> 10 yrs") && age > 10) return true;
    if (ageStr.includes("< 13 yrs") && age < 13) return true;
    if (ageStr.includes("13–18 yrs") && age >= 13 && age <= 18) return true;
    if (ageStr.includes("3–18 yrs") && age >= 3 && age <= 18) return true;
    if (ageStr.includes("< 6 yrs") && age < 6) return true;
    if (ageStr.includes("6–18 yrs") && age >= 6 && age <= 18) return true;
    if (ageStr.includes("< 10 yrs") && age < 10) return true;
    if (ageStr.includes("10–18 yrs") && age >= 10 && age <= 18) return true;
    if (ageStr.includes("< 9 yrs") && age < 9) return true;
    if (ageStr.includes("9–18 yrs") && age >= 9 && age <= 18) return true;
    return false;
  };

  return (
    <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 text-left focus:outline-none"
      >
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-6 bg-indigo-500 rounded-full"></div>
          <span className="text-sm font-bold text-text-primary">{organ.name}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest hidden sm:inline-block">
            {organ.ageGroups.length} Age Groups
          </span>
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-4 pb-4 border-t border-[var(--border-color)]"
          >
            <div className="mt-4 space-y-2">
              {organ.ageGroups.map((row: any, i: number) => {
                const isHighlighted = isAgeRelevant(row.age, patientAge);
                const sevCfg = SEVERITY_CONFIG[row.severity as keyof typeof SEVERITY_CONFIG] || SEVERITY_CONFIG.medium;
                
                return (
                  <div 
                    key={i} 
                    className={`grid grid-cols-1 sm:grid-cols-[120px_1fr_auto] gap-2 sm:gap-4 p-3 rounded-xl border items-start transition-colors ${
                      isHighlighted 
                        ? 'bg-indigo-50/50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800 ring-1 ring-indigo-200 dark:ring-indigo-800' 
                        : 'bg-bg-secondary border-[var(--border-color)]'
                    }`}
                  >
                    <div className="text-xs font-bold text-text-secondary pt-0.5 whitespace-nowrap">
                      {row.age}
                      {isHighlighted && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>}
                    </div>
                    
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-text-primary">{row.constraint}</div>
                      <div className="text-xs font-medium text-text-secondary">
                        <span className="text-slate-400 dark:text-slate-500 font-mono">{row.metric}</span> &middot; {row.risk}
                      </div>
                    </div>
                    
                    <div className={`mt-2 sm:mt-0 self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black tracking-widest ${sevCfg.bg} ${sevCfg.text} ${sevCfg.border}`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${sevCfg.dot}`}></div>
                      {sevCfg.badge}
                    </div>
                  </div>
                );
              })}
            </div>
            
            {organ.note && (
              <div className="mt-4 bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 flex gap-3">
                <BookOpen className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs font-medium text-text-secondary leading-relaxed">
                  {organ.note}
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
