import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Info, 
  AlertTriangle, 
  CheckCircle2, 
  Target,
  ShieldAlert,
  GraduationCap,
  Activity,
  RotateCcw
} from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { RadialGauge } from '../src/components/RadialGauge';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';
import { NumberInput } from '../src/components/NumberInput';

const STORAGE_KEY = 'radonco_cervix_dosimeter_v2';

interface BrachyFraction {
  id: string;
  hrCtvD90: number;
  bladderD2cc: number;
  rectumD2cc: number;
  sigmoidD2cc: number;
  vaginaD2cc: number;
}

const STRUCTURES = [
  { name: 'HR-CTV D90', ab: 10, goal: 85, limit: 90, color: 'cyan' },
  { name: 'Bladder D2cc', ab: 3, goal: 80, limit: 90, color: 'rose' },
  { name: 'Rectum D2cc', ab: 3, goal: 65, limit: 75, color: 'rose' },
  { name: 'Sigmoid D2cc', ab: 3, goal: 70, limit: 75, color: 'rose' },
  { name: 'Vagina D2cc', ab: 3, goal: 90, limit: 100, color: 'rose' },
];

const CervixDosimeterPage: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [ebrtDose, setEbrtDose] = useState<number>(45);
  const [ebrtFx, setEbrtFx] = useState<number>(25);
  const [ebrtDosePerFx, setEbrtDosePerFx] = useState<number>(1.8);
  const [fractions, setFractions] = useState<BrachyFraction[]>(Array.from({ length: 6 }, (_, i) => ({
    id: i.toString(), hrCtvD90: 7.5, bladderD2cc: 7.0, rectumD2cc: 5.0, sigmoidD2cc: 5.0, vaginaD2cc: 6.0
  })));
  
  const [irCtvD98, setIrCtvD98] = useState<number>(60);
  const [pointADose, setPointADose] = useState<number>(0);
  const [trak, setTrak] = useState<number>(0);

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setEbrtDose(parsed.ebrtDose || 45);
        setEbrtFx(parsed.ebrtFx || 25);
        setEbrtDosePerFx(parsed.ebrtDosePerFx || 1.8);
        setFractions(parsed.fractions || []);
        setIrCtvD98(parsed.irCtvD98 || 60);
        setPointADose(parsed.pointADose || 0);
        setTrak(parsed.trak || 0);
      } catch (e) {
        console.error("Failed to load cervix dosimeter state", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ebrtDose, ebrtFx, ebrtDosePerFx, fractions, irCtvD98, pointADose, trak }));
  }, [ebrtDose, ebrtFx, ebrtDosePerFx, fractions, irCtvD98, pointADose, trak]);

  const calcEQD2 = (dose: number, ab: number) => {
    return dose * (dose + ab) / (2 + ab);
  };

  const STRUCTURE_KEY_MAP: Record<string, keyof BrachyFraction> = {
    'HR-CTV D90':   'hrCtvD90',
    'Bladder D2cc': 'bladderD2cc',
    'Rectum D2cc':  'rectumD2cc',
    'Sigmoid D2cc': 'sigmoidD2cc',
    'Vagina D2cc':  'vaginaD2cc',
  };

  const results = useMemo(() => {
    return STRUCTURES.map(structure => {
      const ebrtEQD2 = ebrtFx * calcEQD2(ebrtDosePerFx, structure.ab);
      
      let brachyEQD2 = 0;
      let hasMappingError = false;
      
      fractions.forEach(fx => {
        const key = STRUCTURE_KEY_MAP[structure.name];
        const dose = fx[key];
        
        if (dose === undefined) {
          console.error(`Data mapping error for structure: ${structure.name}`);
          hasMappingError = true;
        } else {
          brachyEQD2 += calcEQD2(Number(dose) || 0, structure.ab);
        }
      });

      const total = ebrtEQD2 + brachyEQD2;
      return { ...structure, total, ebrtEQD2, brachyEQD2, hasMappingError };
    });
  }, [ebrtDosePerFx, ebrtFx, fractions]);

  const updateFraction = (id: string, field: keyof BrachyFraction, value: number) => {
    setFractions(fractions.map(f => f.id === id ? { ...f, [field]: value } : f));
  };

  const adaptiveResults = useMemo(() => {
    const remainingFractions = fractions.filter(f => !f.hrCtvD90 || f.hrCtvD90 === 0).length;
    if (remainingFractions === 0) return { remainingFractions: 0, maxD90: 0, maxBladder: 0 };

    const hrCtvStructure = STRUCTURES.find(s => s.name === 'HR-CTV D90')!;
    const bladderStructure = STRUCTURES.find(s => s.name === 'Bladder D2cc')!;

    const currentHrCtvEQD2 = results.find(r => r.name === 'HR-CTV D90')!.brachyEQD2;
    const currentBladderEQD2 = results.find(r => r.name === 'Bladder D2cc')!.brachyEQD2;

    const targetHrCtvEQD2 = 85 - (ebrtFx * calcEQD2(ebrtDosePerFx, hrCtvStructure.ab));
    const limitBladderEQD2 = bladderStructure.limit - (ebrtFx * calcEQD2(ebrtDosePerFx, bladderStructure.ab));

    const remainingHrCtvEQD2 = Math.max(0, targetHrCtvEQD2 - currentHrCtvEQD2);
    const remainingBladderEQD2 = Math.max(0, limitBladderEQD2 - currentBladderEQD2);

    // Solve for d_brachy: EQD2 = d * (d + ab) / (2 + ab)
    // d^2 + ab*d - EQD2*(2+ab) = 0
    // d = (-ab + sqrt(ab^2 + 4*EQD2*(2+ab))) / 2
    const solveDose = (eqd2: number, ab: number) => {
      if (eqd2 <= 0) return 0;
      return (-ab + Math.sqrt(Math.pow(ab, 2) + 4 * eqd2 * (2 + ab))) / 2;
    };

    const maxD90 = solveDose(remainingHrCtvEQD2 / remainingFractions, hrCtvStructure.ab);
    const maxBladder = solveDose(remainingBladderEQD2 / remainingFractions, bladderStructure.ab);

    return { remainingFractions, maxD90, maxBladder };
  }, [ebrtDosePerFx, ebrtFx, fractions, results]);

  const radarData = useMemo(() => {
    return results.map(res => ({
      subject: res.name.replace(' D2cc', '').replace(' D90', ''),
      EQD2: Number(res.total.toFixed(1)),
      Goal: res.goal,
      Limit: res.limit,
      fullMark: Math.max(res.limit + 10, res.total + 5),
    }));
  }, [results]);

  const barData = useMemo(() => {
    return results.map(res => {
      const structure = STRUCTURES.find(s => s.name === res.name)!;
      const ebrtEQD2 = ebrtFx * calcEQD2(ebrtDosePerFx, structure.ab);
      const dataPoint: any = { 
        name: res.name.replace(' D2cc', '').replace(' D90', ''),
        EBRT: Number(ebrtEQD2.toFixed(1)),
      };
      fractions.forEach((fx, i) => {
        const key = STRUCTURE_KEY_MAP[structure.name];
        const dose = Number(fx[key]) || 0;
        dataPoint[`Fx${i + 1}`] = Number(calcEQD2(dose, structure.ab).toFixed(1));
      });
      return dataPoint;
    });
  }, [results, ebrtFx, ebrtDosePerFx, fractions]);

  const SIDEBAR_DATA: KeyFactSection[] = [
    {
      title: "EMBRACE II Goals",
      emoji: "🎯",
      accent: "#00d4ff",
      bg: "rgba(0, 212, 255, 0.05)",
      border: "rgba(0, 212, 255, 0.2)",
      rows: [
        ...STRUCTURES.map(s => ({ k: s.name, v: `${s.goal} Gy` })),
        { k: "IR-CTV D98", v: "≥ 60 Gy" },
        { k: "Point A", v: "Historical reference" },
      ]
    },
    {
      title: "OAR Constraints (D2cc)",
      emoji: "🛡️",
      accent: "#f43f5e",
      bg: "rgba(244, 63, 94, 0.05)",
      border: "rgba(244, 63, 94, 0.2)",
      rows: [
        { k: "Bladder", v: "< 80 Gy (Goal < 70)" },
        { k: "Rectum", v: "< 65 Gy (Goal < 60)" },
        { k: "Sigmoid", v: "< 70 Gy" },
        { k: "Vagina", v: "< 65 Gy (at 2cm²)" },
      ]
    },
    {
      title: "Radiobiology",
      emoji: "🧬",
      accent: "#10b981",
      bg: "rgba(16, 185, 129, 0.05)",
      border: "rgba(16, 185, 129, 0.2)",
      rows: [
        { k: "α/β (Tumor)", v: "10 Gy" },
        { k: "α/β (OARs)", v: "3 Gy" },
        { k: "Repair T½", v: "1.5 hours" },
        { k: "EQD2 Formula", v: "D × ([d+α/β] / [2+α/β])" },
      ]
    },
    {
      title: "Clinical Pearls",
      emoji: "💡",
      accent: "#fbbf24",
      bg: "rgba(251, 191, 36, 0.05)",
      border: "rgba(251, 191, 36, 0.2)",
      rows: [
        { k: "Overall Time", v: "< 56 days (8 weeks)" },
        { k: "TRAK", v: "Total Reference Air Kerma" },
        { k: "ICRU 89", v: "Volume-based reporting" },
        { k: "HR-CTV", v: "High-Risk CTV" },
        { k: "IR-CTV", v: "Intermediate-Risk CTV" },
      ]
    }
  ];

  const reportData: ClinicalReport = useMemo(() => {
    const hrCtv = results.find(r => r.name === 'HR-CTV D90');
    const bladder = results.find(r => r.name === 'Bladder D2cc');
    const rectum = results.find(r => r.name === 'Rectum D2cc');
    return {
      title: "GEC-ESTRO Cervix Brachytherapy Dosimetry Report",
      toolName: "CervixDosimeter",
      parameters: [
        { label: 'EBRT Prescription', value: `${ebrtDose} Gy in ${ebrtFx} fx (${ebrtDosePerFx} Gy/fx)` },
        { label: 'Brachy Fractions', value: `${fractions.length} fractions` },
        { label: 'IR-CTV D98 Goal', value: `${irCtvD98} Gy` },
      ],
      results: [
        { label: 'HR-CTV D90 EQD2', value: (hrCtv?.total || 0).toFixed(1), unit: 'Gy', highlight: true },
        { label: 'Bladder D2cc EQD2', value: (bladder?.total || 0).toFixed(1), unit: 'Gy' },
        { label: 'Rectum D2cc EQD2', value: (rectum?.total || 0).toFixed(1), unit: 'Gy' },
      ],
      interpretation: `Total accumulated EQD2: HR-CTV D90 = ${(hrCtv?.total || 0).toFixed(1)} Gy (Goal ≥85 Gy), Bladder D2cc = ${(bladder?.total || 0).toFixed(1)} Gy (Limit ≤80 Gy), Rectum D2cc = ${(rectum?.total || 0).toFixed(1)} Gy (Limit ≤65 Gy).`
    };
  }, [results, ebrtDose, ebrtFx, ebrtDosePerFx, fractions.length, irCtvD98]);

  const handleReset = () => {
    setEbrtDose(45);
    setEbrtFx(25);
    setEbrtDosePerFx(1.8);
    setFractions(Array.from({ length: 4 }, (_, i) => ({
      id: i.toString(), hrCtvD90: 7.0, bladderD2cc: 5.5, rectumD2cc: 4.5, sigmoidD2cc: 4.5, vaginaD2cc: 5.5
    })));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} data={SIDEBAR_DATA} />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Activity className="w-5 h-5 text-sky-600" />
            Cervix Brachytherapy EQD2 Accumulator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            GEC-ESTRO EMBRACE II combined EBRT + Brachytherapy 3D volume dosimetry
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton report={reportData} />
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-text-primary text-xs font-semibold rounded-lg transition"
            title="Reset inputs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8 space-y-6">
            {/* EBRT Station */}
            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center gap-3 bg-bg-secondary border-b border-[var(--border-color)] px-5 py-3.5">
                <div className="w-7 h-7 rounded-lg bg-sky-100 border border-sky-200 text-sky-700 font-bold text-xs flex items-center justify-center">01</div>
                <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">EBRT Component</h3>
              </div>
              <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-muted uppercase">Total Dose (Gy)</label>
                  <NumberInput 
                    value={ebrtDose} 
                    onChange={e => setEbrtDose(Number(e.target.value))} 
                    className="w-full bg-bg-secondary border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-text-primary focus:outline-none focus:border-sky-500" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-muted uppercase">Fractions</label>
                  <NumberInput 
                    value={ebrtFx} 
                    onChange={e => setEbrtFx(Number(e.target.value))} 
                    className="w-full bg-bg-secondary border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-text-primary focus:outline-none focus:border-sky-500" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-muted uppercase">Dose/Fx (Gy)</label>
                  <NumberInput 
                    value={ebrtDosePerFx} 
                    onChange={e => setEbrtDosePerFx(Number(e.target.value))} 
                    className="w-full bg-bg-secondary border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-text-primary focus:outline-none focus:border-sky-500" 
                  />
                </div>
              </div>
            </div>

            {/* Brachytherapy Station */}
            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center justify-between bg-bg-secondary border-b border-[var(--border-color)] px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-sky-100 border border-sky-200 text-sky-700 font-bold text-xs flex items-center justify-center">02</div>
                  <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">Brachytherapy Fractions</h3>
                </div>
                <div className="flex items-center gap-2 bg-bg-primary px-3 py-1 rounded-lg border border-[var(--border-color)] shadow-xs">
                  <span className="text-[10px] uppercase font-bold text-text-muted">Planned Fx:</span>
                  <select 
                    value={fractions.length}
                    onChange={(e) => {
                      const newCount = Number(e.target.value);
                      if (newCount > fractions.length) {
                        const newFractions = [...fractions];
                        for (let i = fractions.length; i < newCount; i++) {
                          newFractions.push({ id: Date.now().toString() + i, hrCtvD90: 0, bladderD2cc: 0, rectumD2cc: 0, sigmoidD2cc: 0, vaginaD2cc: 0 });
                        }
                        setFractions(newFractions);
                      } else if (newCount < fractions.length) {
                        setFractions(fractions.slice(0, newCount));
                      }
                    }}
                    className="bg-transparent text-xs font-bold text-text-primary focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6].map(n => (
                      <option key={n} value={n} className="bg-bg-primary text-text-primary">{n}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-bg-secondary/70 border-b border-[var(--border-color)]">
                      <th className="p-3 text-[11px] font-bold text-text-muted uppercase tracking-wider">Fx</th>
                      <th className="p-3 text-[11px] font-bold text-text-muted uppercase tracking-wider">HR-CTV D90</th>
                      <th className="p-3 text-[11px] font-bold text-text-muted uppercase tracking-wider">Bladder D2cc</th>
                      <th className="p-3 text-[11px] font-bold text-text-muted uppercase tracking-wider">Rectum D2cc</th>
                      <th className="p-3 text-[11px] font-bold text-text-muted uppercase tracking-wider">Sigmoid D2cc</th>
                      <th className="p-3 text-[11px] font-bold text-text-muted uppercase tracking-wider">Vagina D2cc</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {fractions.map((fx, i) => (
                      <tr key={fx.id} className="hover:bg-bg-secondary/80 transition-colors">
                        <td className="p-3 font-mono text-xs font-bold text-text-muted">#{i + 1}</td>
                        {['hrCtvD90', 'bladderD2cc', 'rectumD2cc', 'sigmoidD2cc', 'vaginaD2cc'].map(field => (
                          <td key={field} className="p-2">
                            <NumberInput 
                              value={fx[field as keyof BrachyFraction] || ''} 
                              onChange={e => updateFraction(fx.id, field as keyof BrachyFraction, e.target.value === '' ? 0 : Number(e.target.value))} 
                              className="w-full bg-bg-secondary border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-text-primary focus:outline-none focus:border-sky-500" 
                              step="0.1"
                              min="0"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden p-4 space-y-4">
                {fractions.map((fx, i) => (
                  <div key={fx.id} className="p-4 bg-bg-secondary/50 rounded-xl border border-[var(--border-color)] space-y-3">
                    <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-2">
                      <span className="text-xs font-bold text-sky-700 uppercase tracking-wider">Fraction {i + 1}</span>
                      <div className="w-5 h-5 rounded-full bg-sky-100 flex items-center justify-center text-[10px] font-bold text-sky-800">#{i + 1}</div>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {[
                        { label: 'HR-CTV D90', field: 'hrCtvD90' },
                        { label: 'Bladder D2cc', field: 'bladderD2cc' },
                        { label: 'Rectum D2cc', field: 'rectumD2cc' },
                        { label: 'Sigmoid D2cc', field: 'sigmoidD2cc' },
                        { label: 'Vagina D2cc', field: 'vaginaD2cc' }
                      ].map(item => (
                        <div key={item.field} className="space-y-1">
                          <label className="text-[10px] font-bold text-text-muted uppercase">{item.label}</label>
                          <NumberInput 
                            value={fx[item.field as keyof BrachyFraction] || ''} 
                            onChange={e => updateFraction(fx.id, item.field as keyof BrachyFraction, e.target.value === '' ? 0 : Number(e.target.value))} 
                            className="w-full bg-bg-primary border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-medium text-text-primary" 
                            step="0.1"
                            min="0"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ICRU Station */}
            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center gap-3 bg-bg-secondary border-b border-[var(--border-color)] px-5 py-3.5">
                <div className="w-7 h-7 rounded-lg bg-sky-100 border border-sky-200 text-sky-700 font-bold text-xs flex items-center justify-center">03</div>
                <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">ICRU 89 & Legacy Parameters</h3>
              </div>
              <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-muted uppercase">IR-CTV D98 (Gy)</label>
                  <NumberInput 
                    value={irCtvD98} 
                    onChange={e => setIrCtvD98(Number(e.target.value))} 
                    className="w-full bg-bg-secondary border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-text-primary focus:outline-none focus:border-sky-500" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-muted uppercase">Point A (Gy)</label>
                  <NumberInput 
                    value={pointADose} 
                    onChange={e => setPointADose(Number(e.target.value))} 
                    className="w-full bg-bg-secondary border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-text-primary focus:outline-none focus:border-sky-500" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-muted uppercase">TRAK (cGy·m²)</label>
                  <NumberInput 
                    value={trak} 
                    onChange={e => setTrak(Number(e.target.value))} 
                    className="w-full bg-bg-secondary border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-text-primary focus:outline-none focus:border-sky-500" 
                  />
                </div>
              </div>
              <div className="px-5 pb-5">
                <div className={`p-3.5 rounded-xl border flex items-center gap-3 ${irCtvD98 >= 60 ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
                  {irCtvD98 >= 60 ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertTriangle className="w-5 h-5 text-rose-600" />}
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {irCtvD98 >= 60 ? 'IR-CTV D98 compliant (≥ 60 Gy)' : 'IR-CTV D98 NOT compliant (< 60 Gy)'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="xl:col-span-4 space-y-6">
            {/* Results Station */}
            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center gap-3 bg-sky-50 border-b border-sky-100 px-5 py-3.5">
                <div className="w-7 h-7 rounded-lg bg-sky-600 text-text-primary font-black text-xs flex items-center justify-center">∑</div>
                <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">Combined EQD2</h3>
              </div>
              <div className="p-5 space-y-4">
                {results.map(res => (
                  <div key={res.name} className="space-y-2 pb-3 border-b border-slate-100 last:border-none last:pb-0">
                    <div className="flex justify-between items-center">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-text-primary">{res.name}</p>
                        <p className="text-[11px] text-text-muted">Target: {res.goal} Gy</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className={`text-xl font-bold font-mono leading-none ${res.total >= res.goal ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {res.total.toFixed(1)}
                          </p>
                          <p className="text-[10px] text-text-muted uppercase font-bold">Gy EQD2</p>
                        </div>
                        <RadialGauge
                          value={res.total}
                          max={res.limit}
                          size={38}
                          strokeWidth={4}
                          showPercentage={true}
                        />
                      </div>
                    </div>

                    {res.hasMappingError && (
                      <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-rose-700 text-[10px] font-bold uppercase tracking-wider">
                        <AlertTriangle className="w-3 h-3" />
                        Data mapping error
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Visualizations Station */}
            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center gap-3 bg-bg-secondary border-b border-[var(--border-color)] px-5 py-3.5">
                <div className="w-7 h-7 rounded-lg bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold text-xs flex items-center justify-center">V</div>
                <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">Visualizations</h3>
              </div>
              <div className="p-4 space-y-6">
                {/* Radar Chart */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-text-muted text-center uppercase">OAR & Target Balance (EQD2)</p>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                        <PolarGrid stroke="#e2e8f0" />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 'dataMax']} tick={false} axisLine={false} />
                        <Radar name="Current Plan" dataKey="EQD2" stroke="#0284c7" fill="#38bdf8" fillOpacity={0.3} />
                        <Radar name="Goal" dataKey="Goal" stroke="#059669" fill="none" strokeDasharray="3 3" />
                        <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', color: '#0f172a', fontSize: '12px', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                        <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 600 }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Stacked Bar Chart */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-text-muted text-center uppercase">Fraction Contribution (EQD2)</p>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', color: '#0f172a', fontSize: '12px', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                        <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 600 }} />
                        <Bar dataKey="EBRT" stackId="a" fill="#94a3b8" />
                        {fractions.map((_, i) => (
                          <Bar key={`Fx${i+1}`} dataKey={`Fx${i+1}`} stackId="a" fill={`hsl(200, 75%, ${45 + i * 8}%)`} />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            {/* Adaptive Planning Station */}
            <div className="bg-sky-50/70 border border-sky-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center gap-3 bg-sky-100/60 border-b border-sky-200 px-5 py-3.5">
                <div className="w-7 h-7 rounded-lg bg-sky-600 text-text-primary font-bold text-xs flex items-center justify-center">A</div>
                <h3 className="text-sm font-bold text-sky-950 uppercase tracking-wider">Adaptive Planning</h3>
              </div>
              <div className="p-5 space-y-4">
                {adaptiveResults.remainingFractions > 0 ? (
                  <>
                    <div className="flex justify-between items-center">
                      <p className="text-xs font-bold text-slate-600 uppercase">Remaining Fractions</p>
                      <p className="text-xl font-bold font-mono text-text-primary">{adaptiveResults.remainingFractions}</p>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="p-3.5 bg-bg-primary rounded-xl border border-sky-200 space-y-1 shadow-xs">
                        <p className="text-[10px] font-bold text-text-muted uppercase">Required HR-CTV D90 / Fx</p>
                        <p className="text-2xl font-bold font-mono text-sky-700">{adaptiveResults.maxD90.toFixed(1)} <span className="text-xs font-sans text-text-muted">Gy/fx</span></p>
                      </div>
                      
                      <div className="p-3.5 bg-bg-primary rounded-xl border border-rose-200 space-y-1 shadow-xs">
                        <p className="text-[10px] font-bold text-text-muted uppercase">Max Bladder D2cc / Fx</p>
                        <p className="text-2xl font-bold font-mono text-rose-700">{adaptiveResults.maxBladder.toFixed(1)} <span className="text-xs font-sans text-text-muted">Gy/fx</span></p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2 opacity-80" />
                    <p className="text-xs font-bold text-text-primary uppercase tracking-wider">All Fractions Complete</p>
                    <p className="text-xs text-text-muted mt-0.5">Final evaluation ready</p>
                  </div>
                )}
              </div>
            </div>

            {/* Clinical Principles */}
            <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center gap-3 bg-bg-secondary border-b border-[var(--border-color)] px-5 py-3.5">
                <div className="w-7 h-7 rounded-lg bg-slate-200 text-text-primary font-bold text-xs flex items-center justify-center">?</div>
                <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">Clinical Principles</h3>
              </div>
              <div className="p-5 space-y-3 text-xs text-slate-600 leading-relaxed">
                <div className="flex gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p><strong className="text-text-primary">EQD2 Accumulation:</strong> EBRT and Brachytherapy doses are converted to EQD2 using the LQ model (α/β = 10 Gy for tumour, 3 Gy for OARs).</p>
                </div>
                <div className="flex gap-2.5">
                  <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <p><strong className="text-text-primary">Planning Goals:</strong> Target HR-CTV D90 ≥ 85 Gy. Bladder D2cc &lt; 80 Gy, Rectum/Sigmoid D2cc &lt; 65 Gy (hard limit 75 Gy).</p>
                </div>
                <div className="flex gap-2.5">
                  <GraduationCap className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <p><strong className="text-text-primary">Adaptive Planning:</strong> Calculates required dose per remaining fraction to reach EMBRACE II targets.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
};

export default CervixDosimeterPage;
