import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Scale, 
  AlertTriangle, 
  User, 
  Baby, 
  Ruler, 
  Activity,
  BookOpen,
  Calculator,
  RotateCcw,
  Zap,
  Info
} from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';
import { NumberInput } from '../src/components/NumberInput';

// ─── TYPES & CONSTANTS ───────────────────────────────────────────────────────

interface ScalingResult {
  id: string;
  method: string;
  formula: string;
  dose: number;
  description: string;
  color: string;
  bg: string;
  border: string;
  isPreferred?: boolean;
}

const SAFETY_NOTE = "Pediatric radiotherapy requires expert multidisciplinary review. Doses must be adapted to account for organ maturity, growth plate proximity, and long-term survivorship. BSA-based scaling is a starting point, not a definitive protocol.";

const COG_CONSTRAINTS = [
  { organ: "Whole Brain", rules: ["< 3y: Avoid or < 18 Gy", "3-5y: < 24 Gy", "> 5y: < 36 Gy"] },
  { organ: "Spinal Cord", rules: ["< 5y: Dmax < 45 Gy", "5-18y: Dmax < 50 Gy"] },
  { organ: "Lungs (Bilateral)", rules: ["< 3y: MLD < 12 Gy", "3-10y: MLD < 14 Gy", "> 10y: MLD < 16 Gy"] },
  { organ: "Heart", rules: ["< 5y: Dmean < 10 Gy", "> 5y: Dmean < 15 Gy"] },
  { organ: "Kidneys (Bilateral)", rules: ["All ages: Dmean < 15 Gy", "Single: Dmean < 10 Gy"] },
  { organ: "Liver", rules: ["< 3y: Dmean < 20 Gy", "> 3y: Dmean < 25 Gy"] },
];

const ADULT_REF_WEIGHT = 70; // kg
const ADULT_REF_BSA = 1.73;   // m²

// Typical growth data for reference (simplified)
const GROWTH_REFERENCE = [
  { age: 1, weight: 10, height: 75, bsa: 0.45 },
  { age: 3, weight: 14, height: 95, bsa: 0.61 },
  { age: 5, weight: 18, height: 110, bsa: 0.74 },
  { age: 8, weight: 25, height: 128, bsa: 0.94 },
  { age: 12, weight: 40, height: 150, bsa: 1.30 },
  { age: 15, weight: 55, height: 165, bsa: 1.58 },
];

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

const InputField = ({ label, value, onChange, icon: Icon, unit, min = 0, max = 300, step = 0.1, highlight = false }: any) => (
  <div className={`p-4 rounded-2xl border transition-all ${highlight ? 'bg-sky-50 dark:bg-sky-900/20 border-sky-200 dark:border-sky-800' : 'bg-bg-primary border-[var(--border-color)]'}`}>
    <label className={`text-[10px] font-black uppercase tracking-widest mb-2 flex items-center gap-1.5 ${highlight ? 'text-sky-800' : 'text-text-secondary'}`}>
      {Icon && <Icon size={14} className={highlight ? 'text-sky-600' : 'text-text-muted'} />}
      {label}
    </label>
    <div className="relative">
      <NumberInput
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="w-full bg-transparent border-b-2 border-slate-200 focus:border-sky-500 rounded-none px-0 py-2 text-2xl font-black text-text-primary outline-none transition-colors"
      />
      {unit && (
        <span className="absolute right-0 bottom-3 text-sm font-bold text-text-muted uppercase">
          {unit}
        </span>
      )}
    </div>
  </div>
);

const ScalingCard = ({ result, adultDose }: { result: ScalingResult; adultDose: number }) => {
  const pct = adultDose > 0 ? (result.dose / adultDose) * 100 : 0;
  
  return (
    <div className={`relative overflow-hidden rounded-3xl p-6 border transition-all ${result.bg} ${result.border}`}>
      {result.isPreferred && (
        <div className="absolute top-0 right-0 bg-sky-500 text-white text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-bl-xl shadow-sm z-10">
          Preferred Clinical Standard
        </div>
      )}
      
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div>
          <h3 className={`text-xs font-black uppercase tracking-widest ${result.color} mb-1 flex items-center gap-2`}>
            {result.method}
          </h3>
          <p className="text-[11px] font-bold text-text-secondary tracking-wider">
            {result.formula}
          </p>
        </div>
      </div>
      
      <div className="flex items-baseline gap-2 mb-4 relative z-10">
        <span className="text-4xl font-black tracking-tighter text-text-primary">
          {result.dose.toFixed(1)}
        </span>
        <span className="text-sm font-bold text-text-secondary">Gy</span>
        <span className="ml-auto text-sm font-bold text-text-muted">
          {pct.toFixed(0)}% of adult
        </span>
      </div>

      <div className="w-full h-2 bg-slate-200/50 dark:bg-slate-700/50 rounded-full overflow-hidden mb-4 relative z-10 shadow-inner">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(pct, 100)}%` }}
          transition={{ type: "spring", stiffness: 50, damping: 15 }}
          className={`h-full ${result.color.replace('text-', 'bg-')}`}
        />
      </div>

      <p className="text-[11px] text-text-secondary font-medium leading-relaxed relative z-10">
        {result.description}
      </p>
    </div>
  );
};

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function PediatricScalingPage() {
  const [adultDose, setAdultDose] = useState<number>(50);
  const [age, setAge] = useState<number>(8);
  const [weight, setWeight] = useState<number>(25);
  const [height, setHeight] = useState<number>(128);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem('ped_scaling_state_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.adultDose) setAdultDose(parsed.adultDose);
        if (parsed.age) setAge(parsed.age);
        if (parsed.weight) setWeight(parsed.weight);
        if (parsed.height) setHeight(parsed.height);
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('ped_scaling_state_v2', JSON.stringify({ adultDose, age, weight, height }));
  }, [adultDose, age, weight, height]);

  // Calculations
  const bsa = useMemo(() => {
    if (weight <= 0 || height <= 0) return 0;
    // Mosteller formula: sqrt(H*W/3600)
    return Math.sqrt((height * weight) / 3600);
  }, [weight, height]);

  const scalingResults = useMemo((): ScalingResult[] => {
    if (adultDose <= 0) return [];

    return [
      {
        id: "bsa",
        method: "Body Surface Area",
        formula: "Dose × (BSA / 1.73)",
        dose: bsa > 0 ? adultDose * (bsa / ADULT_REF_BSA) : 0,
        description: "Standard oncological method. Accounts for metabolic rate, extracellular fluid volume, and physiological maturity better than weight.",
        color: "text-sky-600",
        bg: "bg-sky-50/50 dark:bg-sky-900/20",
        border: "border-sky-200 dark:border-sky-800",
        isPreferred: true
      },
      {
        id: "weight",
        method: "Weight-Based (Clark)",
        formula: "Dose × (Weight / 70)",
        dose: weight > 0 ? adultDose * (weight / ADULT_REF_WEIGHT) : 0,
        description: "Simple linear approximation. May underestimate dose in infants and significantly overestimate in obese children.",
        color: "text-emerald-600",
        bg: "bg-emerald-50/50 dark:bg-emerald-900/20",
        border: "border-emerald-200 dark:border-emerald-800"
      },
      {
        id: "age",
        method: "Age-Based (Young)",
        formula: "Dose × [Age / (Age + 12)]",
        dose: age > 0 ? adultDose * (age / (age + 12)) : 0,
        description: "Traditional pharmacokinetic rule for ages 1–12. Less accurate for modern RT but useful for historical context and quick estimation.",
        color: "text-amber-600",
        bg: "bg-amber-50/50 dark:bg-amber-900/20",
        border: "border-amber-200 dark:border-amber-800"
      }
    ];
  }, [adultDose, weight, bsa, age]);

  const SIDEBAR_DATA: KeyFactSection[] = [
    {
      title: "Scaling Principles",
      emoji: "📐",
      accent: "#0ea5e9",
      bg: "rgba(14, 165, 233, 0.08)",
      border: "rgba(14, 165, 233, 0.4)",
      rows: [
        { k: "BSA Preferred", v: "Matches metabolic rate", mono: false },
        { k: "Adult BSA Ref", v: "1.73 m²", mono: true },
        { k: "Adult Wt Ref", v: "70 kg", mono: true },
        { k: "Mosteller BSA", v: "√(cm × kg / 3600)", mono: true },
      ]
    },
    {
      title: "Clinical Caveats",
      emoji: "⚠️",
      accent: "#f43f5e",
      bg: "rgba(244, 63, 94, 0.08)",
      border: "rgba(244, 63, 94, 0.4)",
      rows: [
        { k: "Infants (<1y)", v: "Extreme sensitivity", mono: false },
        { k: "Growth Plates", v: "High radiosensitivity", mono: false },
        { k: "Cognitive", v: "Risk if < 3 years old", mono: false },
        { k: "Secondary Cancer", v: "Higher lifetime risk", mono: false },
      ]
    }
  ];

  const bsaResult = scalingResults.find(r => r.id === 'bsa')?.dose || 0;

  const reportData: ClinicalReport = {
    title: "Pediatric Radiotherapy Dose Scaling Report",
    toolName: "PediatricScaling",
    parameters: [
      { label: 'Adult Reference Dose', value: `${adultDose} Gy` },
      { label: 'Patient Age', value: `${age} years` },
      { label: 'Patient Weight', value: `${weight} kg` },
      { label: 'Patient Height', value: `${height} cm` },
      { label: 'Calculated BSA (Mosteller)', value: `${bsa.toFixed(2)} m²` },
    ],
    results: [
      { label: 'BSA-Based Scaled Dose (Preferred)', value: bsaResult.toFixed(2), unit: 'Gy', highlight: true },
      { label: 'Weight-Based Scaled Dose (Clark)', value: (scalingResults.find(r => r.id === 'weight')?.dose || 0).toFixed(2), unit: 'Gy' },
      { label: 'Age-Based Scaled Dose (Young)', value: (scalingResults.find(r => r.id === 'age')?.dose || 0).toFixed(2), unit: 'Gy' },
    ],
    interpretation: `For an adult reference dose of ${adultDose} Gy, the BSA-scaled pediatric dose is ${bsaResult.toFixed(2)} Gy (${((bsaResult / adultDose)*100).toFixed(1)}% of adult dose).`
  };

  const handleReset = () => {
    setAdultDose(50);
    setAge(8);
    setWeight(25);
    setHeight(128);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20 fade-in">
      <KeyFactsSidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        onOpen={() => setIsSidebarOpen(true)} 
        data={SIDEBAR_DATA} 
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-6">
        <div>
          <h1 className="text-3xl font-black text-text-primary flex items-center gap-3 tracking-tight">
            <Scale className="w-8 h-8 text-sky-500" />
            Pediatric Dose Scaling
          </h1>
          <p className="text-sm text-text-muted mt-2 font-medium">
            BSA, Weight, and Age-based reference scaling for pediatric radiotherapy
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ExportButton report={reportData} />
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 bg-bg-secondary hover:bg-slate-200 dark:hover:bg-slate-800 text-text-primary text-xs font-bold rounded-xl transition-colors border border-[var(--border-color)]"
            title="Reset inputs"
          >
            <RotateCcw className="w-4 h-4" />
            RESET
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Left Column: Inputs & Reference */}
        <div className="xl:col-span-4 space-y-6">
          
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-3xl p-6 shadow-sm">
            <h2 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-6 flex items-center gap-2">
              <Calculator size={16} className="text-sky-500" /> Patient Parameters
            </h2>
            
            <div className="space-y-4">
              <InputField 
                label="Adult Ref Dose" 
                value={adultDose} 
                onChange={setAdultDose} 
                icon={Activity} 
                unit="Gy"
                highlight={true}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Age" value={age} onChange={setAge} icon={Baby} unit="Yrs" max={18} />
                <InputField label="Weight" value={weight} onChange={setWeight} icon={User} unit="kg" />
              </div>
              <InputField label="Height" value={height} onChange={setHeight} icon={Ruler} unit="cm" />

              <div className="mt-6 p-4 bg-bg-secondary rounded-2xl border border-[var(--border-color)] flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-text-secondary mb-1">Calculated BSA</div>
                  <div className="text-xs font-bold text-text-muted">Mosteller Formula</div>
                </div>
                <div className="text-2xl font-black text-sky-600 font-mono tracking-tighter">
                  {bsa.toFixed(2)} <span className="text-sm font-bold text-sky-400">m²</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-bg-primary border border-[var(--border-color)] rounded-3xl p-6 shadow-sm">
            <h2 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-4 flex items-center gap-2">
              <BookOpen size={16} className="text-emerald-500" /> Growth Reference
            </h2>
            <div className="overflow-hidden rounded-xl border border-[var(--border-color)]">
              <div className="grid grid-cols-4 bg-bg-secondary text-[10px] font-black text-text-secondary uppercase tracking-widest py-2 px-3">
                <span>Age</span>
                <span className="text-center">Wt (kg)</span>
                <span className="text-center">Ht (cm)</span>
                <span className="text-right">BSA</span>
              </div>
              <div className="divide-y divide-[var(--border-color)]">
                {GROWTH_REFERENCE.map((ref, i) => (
                  <button 
                    key={i}
                    onClick={() => { setAge(ref.age); setWeight(ref.weight); setHeight(ref.height); }}
                    className="grid grid-cols-4 w-full text-xs font-bold text-text-secondary py-2.5 px-3 hover:bg-sky-50 dark:hover:bg-sky-900/20 hover:text-sky-600 transition-colors text-left group"
                  >
                    <span>{ref.age}y</span>
                    <span className="text-center group-hover:text-sky-600">{ref.weight}</span>
                    <span className="text-center group-hover:text-sky-600">{ref.height}</span>
                    <span className="text-right font-mono group-hover:text-sky-600">{ref.bsa.toFixed(2)}</span>
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[10px] font-bold text-text-muted text-center mt-3 uppercase tracking-widest">
              Click row to auto-fill
            </p>
          </div>

        </div>

        {/* Right Column: Results & Info */}
        <div className="xl:col-span-8 space-y-6">
          
          <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-3xl p-6 flex gap-4 items-start shadow-sm">
            <AlertTriangle className="text-amber-500 w-6 h-6 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-black text-amber-800 dark:text-amber-400 uppercase tracking-widest mb-2">Safety Notice</h4>
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300/80 leading-relaxed">
                {SAFETY_NOTE}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <AnimatePresence mode="popLayout">
              {scalingResults.map((res, idx) => (
                <motion.div
                  key={res.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className={res.id === 'bsa' ? 'sm:col-span-2' : ''}
                >
                  <ScalingCard result={res} adultDose={adultDose} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-3xl p-6 shadow-sm mt-6">
            <h2 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-6 flex items-center gap-2">
              <Zap size={16} className="text-rose-500" /> Reference Organ Constraints
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {COG_CONSTRAINTS.map((item, idx) => (
                <div key={idx} className="p-4 bg-bg-secondary rounded-2xl border border-[var(--border-color)]">
                  <div className="text-sm font-black text-text-primary mb-3">{item.organ}</div>
                  <ul className="space-y-2">
                    {item.rules.map((rule, rIdx) => (
                      <li key={rIdx} className="text-xs font-medium text-text-secondary flex gap-2">
                        <span className="text-rose-400">◆</span>
                        {rule}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
