import React, { useState, useMemo, useEffect } from 'react';
import { 
  Shield, Activity, Clock, Zap, AlertTriangle, CheckCircle2, RotateCcw, ChevronDown, ChevronUp, Copy, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';

import { NumberInput } from '../src/components/NumberInput';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

// ── Models & Types ────────────────────────────────────────────────────────
interface OARModel {
  id: string;
  name: string;
  shortName: string;
  category: string;
  ab: number;
  bedLimit: number;
  eqd2Limit: number;
  singleCourseMaxBED: number;
  recoveryModel: 'nieder' | 'sahgal' | 'gradual' | 'none';
  recoveryThresholdMonths: number;
  recoveryFraction: number;
  maxRecovery: number;
  endpoint: string;
  clinicalPearl: string;
  references: string[];
}

const OAR_MODELS: OARModel[] = [
  {
    id: 'cord_conv',
    name: 'Spinal Cord — Conventional',
    shortName: 'Cord (conv)',
    category: 'Spine',
    ab: 2,
    bedLimit: 135,
    eqd2Limit: 67.5,
    singleCourseMaxBED: 98,
    recoveryModel: 'nieder',
    recoveryThresholdMonths: 6,
    recoveryFraction: 0.25,
    maxRecovery: 0.25,
    endpoint: 'Myelopathy (TD5/5)',
    clinicalPearl: 'Neither course should exceed 98 Gy₂ alone. Gap ≥6 months earns 25% BED₁ credit. Treat partial cord where possible.',
    references: ['Nieder C et al. IJROBP 2005', 'Nieder C et al. Radiother Oncol 2013'],
  },
  {
    id: 'cord_sbrt',
    name: 'Spinal Cord — SBRT Re-RT',
    shortName: 'Cord (SBRT)',
    category: 'Spine',
    ab: 2,
    bedLimit: 50,
    eqd2Limit: 25,
    singleCourseMaxBED: 0,
    recoveryModel: 'sahgal',
    recoveryThresholdMonths: 5,
    recoveryFraction: 0.20,
    maxRecovery: 0.25,
    endpoint: 'Myelopathy (Thecal sac Dmax ≤25 Gy EQD2₂ cumulative)',
    clinicalPearl: 'Sahgal 2012 dataset (n=14). Interval ≥5 months. Cumulative thecal sac EQD2₂ ≤25 Gy.',
    references: ['Sahgal A et al. IJROBP 2012'],
  },
  {
    id: 'brainstem',
    name: 'Brainstem',
    shortName: 'Brainstem',
    category: 'CNS',
    ab: 2,
    bedLimit: 108,
    eqd2Limit: 54,
    singleCourseMaxBED: 0,
    recoveryModel: 'none',
    recoveryThresholdMonths: 999,
    recoveryFraction: 0,
    maxRecovery: 0,
    endpoint: 'Brainstem necrosis (QUANTEC)',
    clinicalPearl: 'No validated recovery model. Conservative cumulative BED₂ ≤108 Gy (EQD2 ≤54 Gy).',
    references: ['Mayo C et al. IJROBP 2010'],
  },
  {
    id: 'brain_necrosis',
    name: 'Brain (Radionecrosis)',
    shortName: 'Brain',
    category: 'CNS',
    ab: 2,
    bedLimit: 200,
    eqd2Limit: 100,
    singleCourseMaxBED: 0,
    recoveryModel: 'gradual',
    recoveryThresholdMonths: 6,
    recoveryFraction: 0.30,
    maxRecovery: 0.50,
    endpoint: 'Symptomatic Radionecrosis',
    clinicalPearl: 'Significant recovery over 12-24 months. Cumulative BED₂ <200 Gy often cited for 5% necrosis risk, but highly dependent on volume.',
    references: ['Mayer R et al. IJROBP 2008'],
  },
  {
    id: 'optic',
    name: 'Optic Apparatus',
    shortName: 'Optic',
    category: 'CNS',
    ab: 2,
    bedLimit: 100,
    eqd2Limit: 50,
    singleCourseMaxBED: 0,
    recoveryModel: 'none',
    recoveryThresholdMonths: 999,
    recoveryFraction: 0,
    maxRecovery: 0,
    endpoint: 'Optic neuropathy / blindness',
    clinicalPearl: 'Serial structure — no safe recovery model. Risk rises sharply above 50-54 Gy EQD2₂.',
    references: ['Parsons JT et al. IJROBP 1994'],
  },
  {
    id: 'rectum',
    name: 'Rectum',
    shortName: 'Rectum',
    category: 'Pelvis',
    ab: 3,
    bedLimit: 125,
    eqd2Limit: 75,
    singleCourseMaxBED: 0,
    recoveryModel: 'gradual',
    recoveryThresholdMonths: 12,
    recoveryFraction: 0.15,
    maxRecovery: 0.20,
    endpoint: 'Severe proctitis / fistula',
    clinicalPearl: 'V75Gy < 15% and D2cc < 75 Gy EQD2₃ are typical goals. Recovery is slow and often partial.',
    references: ['QUANTEC 2010'],
  },
  {
    id: 'chest_wall',
    name: 'Chest Wall / Skin',
    shortName: 'Skin / CW',
    category: 'Thorax',
    ab: 3,
    bedLimit: 130,
    eqd2Limit: 78,
    singleCourseMaxBED: 0,
    recoveryModel: 'gradual',
    recoveryThresholdMonths: 6,
    recoveryFraction: 0.30,
    maxRecovery: 0.50,
    endpoint: 'Severe fibrosis / ulceration',
    clinicalPearl: 'Skin shows strong time-dependent recovery. Re-RT well tolerated if >12 months and no severe late toxicity from first course.',
    references: ['Nieder C et al. IJROBP 2000'],
  },
  {
    id: 'custom',
    name: 'Custom OAR',
    shortName: 'Custom',
    category: 'Other',
    ab: 3,
    bedLimit: 120,
    eqd2Limit: 72,
    singleCourseMaxBED: 0,
    recoveryModel: 'none',
    recoveryThresholdMonths: 6,
    recoveryFraction: 0,
    maxRecovery: 0,
    endpoint: 'User-defined endpoint',
    clinicalPearl: 'Enter custom α/β and BED limits.',
    references: ['User defined'],
  },
];

interface Preset {
  label: string;
  icon: string;
  oarId: string;
  d1Total: string;
  d1Fx: string;
  months: string;
  d2Total: string;
  d2Fx: string;
}

const PRESETS: Preset[] = [
  { label: 'H&N re-RT (cord)', icon: '🔁', oarId: 'cord_conv', d1Total: '66', d1Fx: '33', months: '24', d2Total: '60', d2Fx: '30' },
  { label: 'Spine SBRT re-RT', icon: '⚡', oarId: 'cord_sbrt', d1Total: '30', d1Fx: '10', months: '12', d2Total: '24', d2Fx: '3' },
  { label: 'Prostate salvage', icon: '🎯', oarId: 'rectum', d1Total: '74', d1Fx: '37', months: '36', d2Total: '36', d2Fx: '6' },
];

const calcBED  = (total: number, dpf: number, ab: number) => ab > 0 && dpf > 0 ? total * (1 + dpf / ab) : 0;
const calcEQD2 = (total: number, dpf: number, ab: number) => ab > 0 && dpf > 0 ? total * (dpf + ab) / (2 + ab) : 0;

function getRecovery(model: OARModel, months: number): number {
  if (model.recoveryModel === 'none') return 0;
  if (months < model.recoveryThresholdMonths) return 0;
  if (model.recoveryModel === 'nieder' || model.recoveryModel === 'sahgal') return model.recoveryFraction;
  const span = model.recoveryThresholdMonths;
  const beyond = months - model.recoveryThresholdMonths;
  const frac = Math.min(1, beyond / span);
  return Math.min(model.maxRecovery, model.recoveryFraction * frac);
}

const ReirradiationCalcPage: React.FC = () => {
  const [oarId, setOarId] = useState('cord_conv');
  const [d1Total, setD1Total] = useState('45');
  const [d1Fx, setD1Fx] = useState('25');
  const [months, setMonths] = useState('12');
  const [d2Total, setD2Total] = useState('30');
  const [d2Fx, setD2Fx] = useState('10');
  const [customAb, setCustomAb] = useState('3');
  const [customLim, setCustomLim] = useState('120');
  const [showPearl, setShowPearl] = useState(false);
  const [copied, setCopied] = useState(false);

  const oar = OAR_MODELS.find(o => o.id === oarId) ?? OAR_MODELS[0];
  const ab = oarId === 'custom' ? (parseFloat(customAb) || 3) : oar.ab;
  const bedLimit = oarId === 'custom' ? (parseFloat(customLim) || 120) : oar.bedLimit;

  const n1 = parseFloat(d1Total) || 0;
  const f1 = parseFloat(d1Fx) || 0;
  const n2 = parseFloat(d2Total) || 0;
  const f2 = parseFloat(d2Fx) || 0;
  const mo = parseFloat(months) || 0;
  const dpf1 = f1 > 0 ? n1 / f1 : 0;
  const dpf2 = f2 > 0 ? n2 / f2 : 0;

  const res = useMemo(() => {
    const bed1 = calcBED(n1, dpf1, ab);
    const bed2 = calcBED(n2, dpf2, ab);
    const recFrac = getRecovery(oar, mo);
    const effBed1 = bed1 * (1 - recFrac);
    const cumBED = effBed1 + bed2;
    const pctUsed = bedLimit > 0 ? Math.min(1, cumBED / bedLimit) : 0;
    const headroom = Math.max(0, bedLimit - cumBED);
    
    // EQD2 equivalents
    const toEQD2 = (bedVal: number) => bedVal / (1 + 2 / ab);
    const effEqd2_1 = toEQD2(effBed1);
    const eqd2_2 = toEQD2(bed2);
    const cumEQD2 = toEQD2(cumBED);
    const limitEQD2 = toEQD2(bedLimit);
    const headroomEQD2 = toEQD2(headroom);
    
    const maxSafeBED2 = Math.max(0, bedLimit - effBed1);
    const maxSafeTotal = dpf2 > 0 ? maxSafeBED2 / (1 + dpf2 / ab) : 0;
    
    const safeSchedules = [1.5, 1.8, 2.0, 2.5, 3.0, 5.0, 8.0].map(d => {
      const st = maxSafeBED2 / (1 + d / ab);
      const fx = Math.floor(st / d);
      return { dosePerFx: d, totalSafe: st, wholeFx: fx, actualTotal: fx * d };
    });
    
    return { 
      bed1, bed2, recFrac, effBed1, cumBED, pctUsed, headroom, 
      maxSafeTotal, maxSafeBED2, safeSchedules,
      effEqd2_1, eqd2_2, cumEQD2, limitEQD2, headroomEQD2 
    };
  }, [n1, f1, n2, f2, dpf1, dpf2, ab, oar, mo, bedLimit]);

  const bedDecayData = useMemo(() => {
    const data = [];
    for (let m = 0; m <= 60; m += 6) {
      const recPct = getRecovery(oar, m);
      const effB1 = res.bed1 * (1 - recPct);
      data.push({ months: m, 'Effective BED1': Number(effB1.toFixed(1)), 'Cumulative BED': Number((effB1 + res.bed2).toFixed(1)), Limit: bedLimit });
    }
    return data;
  }, [res.bed1, res.bed2, oar, bedLimit]);

  const reportData: ClinicalReport = {
    title: "Re-irradiation Safety Report",
    toolName: "Re-RT Calc",
    parameters: [
      { label: 'OAR', value: oar.name },
      { label: 'Course 1', value: `${n1} Gy in ${f1} fx` },
      { label: 'Interval', value: `${mo} months` },
      { label: 'Course 2', value: `${n2} Gy in ${f2} fx` }
    ],
    results: [
      { label: 'Cumulative BED', value: res.cumBED.toFixed(1), unit: 'Gy₂', highlight: true },
      { label: 'Headroom', value: res.headroom.toFixed(1), unit: 'Gy₂' }
    ],
    interpretation: `Cumulative BED is ${res.cumBED.toFixed(1)} Gy₂ / ${bedLimit} Gy₂.`
  };

  return (
    <div className="min-h-screen bg-bg-secondary pb-20 px-6 sm:px-10 pt-10 text-text-primary">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-sky-100 rounded-xl text-sky-600">
                <Shield size={28} />
              </div>
              <h1 className="text-3xl font-black tracking-tight text-text-primary">Re-RT Recovery</h1>
            </div>
            <p className="text-sm font-medium text-text-muted pl-1">
              Time-Dependent OAR Recovery & Cumulative BED
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ExportButton report={reportData} />
            <button
              onClick={() => { setD1Total('45'); setD1Fx('25'); setMonths('12'); setD2Total('30'); setD2Fx('10'); }}
              className="flex items-center gap-2 px-4 py-2 bg-bg-primary border border-[var(--border-color)] rounded-xl text-xs font-bold text-slate-600 hover:bg-bg-secondary transition shadow-2xs"
            >
              <RotateCcw size={14} />
              RESET
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Presets */}
            <div className="space-y-3">
              <p className="text-xs font-black uppercase tracking-widest text-text-secondary">Clinical Presets</p>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map(p => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setOarId(p.oarId); setD1Total(p.d1Total); setD1Fx(p.d1Fx);
                      setMonths(p.months); setD2Total(p.d2Total); setD2Fx(p.d2Fx);
                    }}
                    className={`px-3 py-2.5 rounded-xl border transition-all text-left text-[11px] font-bold ${
                      oarId === p.oarId && d1Total === p.d1Total
                        ? 'bg-sky-600 text-text-primary border-sky-600 shadow-md'
                        : 'bg-bg-primary text-slate-600 border-[var(--border-color)] hover:border-sky-300 hover:bg-sky-50'
                    }`}
                  >
                    {p.icon} {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* OAR Selection */}
            <div className="space-y-3">
              <p className="text-xs font-black uppercase tracking-widest text-text-secondary">Organ at Risk</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {OAR_MODELS.map(o => (
                  <button
                    key={o.id}
                    onClick={() => setOarId(o.id)}
                    className={`px-3 py-2.5 rounded-xl border transition-all text-left ${
                      oarId === o.id
                        ? 'bg-bg-secondary text-text-primary border-slate-900 shadow-sm'
                        : 'bg-bg-primary text-slate-600 border-[var(--border-color)] hover:border-slate-400'
                    }`}
                  >
                    <p className="text-[11px] font-black uppercase tracking-tight truncate">{o.shortName}</p>
                    <p className="text-[10px] opacity-60 font-bold tracking-wider">α/β={o.ab}</p>
                  </button>
                ))}
              </div>
              
              {/* Custom OAR Inputs */}
              {oarId === 'custom' && (
                <div className="grid grid-cols-2 gap-4 mt-4 p-4 bg-sky-50 border border-sky-100 rounded-2xl animate-in fade-in slide-in-from-top-2">
                  <div>
                    <label className="block text-xs font-black text-sky-800 uppercase tracking-widest mb-2">Custom α/β</label>
                    <NumberInput value={customAb} onChange={e => setCustomAb(e.target.value)} className="input-clinical num" />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-sky-800 uppercase tracking-widest mb-2">BED Limit (Gy)</label>
                    <NumberInput value={customLim} onChange={e => setCustomLim(e.target.value)} className="input-clinical num" />
                  </div>
                </div>
              )}
            </div>

            {/* Inputs */}
            <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-6 shadow-2xs space-y-6">
              {/* Course 1 */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center text-xs font-black">1</div>
                  <p className="text-xs font-black uppercase tracking-widest text-text-secondary">Course 1 (Prior)</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-text-secondary uppercase tracking-widest mb-2">Total (Gy)</label>
                    <NumberInput value={d1Total} onChange={e => setD1Total(e.target.value)} className="input-clinical num" />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-text-secondary uppercase tracking-widest mb-2">Fractions</label>
                    <NumberInput value={d1Fx} onChange={e => setD1Fx(e.target.value)} className="input-clinical num" />
                  </div>
                </div>
              </div>

              {/* Interval */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-text-secondary" />
                  <p className="text-xs font-black uppercase tracking-widest text-text-secondary">Time Interval</p>
                </div>
                <div>
                  <label className="block text-xs font-black text-text-secondary uppercase tracking-widest mb-2">Months since Course 1</label>
                  <div className="flex items-center gap-4">
                    <NumberInput value={months} onChange={e => setMonths(e.target.value)} className="w-24 input-clinical num" />
                    <div className="flex-1 px-4 py-3 bg-sky-50 rounded-2xl border border-sky-100 text-center">
                      <p className="text-xl font-black text-sky-700">{(res.recFrac * 100).toFixed(0)}%</p>
                      <p className="text-[11px] font-black text-sky-600/60 uppercase">Recovery</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Course 2 */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-xs font-black">2</div>
                  <p className="text-xs font-black uppercase tracking-widest text-text-secondary">Course 2 (Planned)</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-text-secondary uppercase tracking-widest mb-2">Total (Gy)</label>
                    <NumberInput value={d2Total} onChange={e => setD2Total(e.target.value)} className="input-clinical num" />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-text-secondary uppercase tracking-widest mb-2">Fractions</label>
                    <NumberInput value={d2Fx} onChange={e => setD2Fx(e.target.value)} className="input-clinical num" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Metrics & Results */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Gauge */}
            <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-8 shadow-sm space-y-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                   <div className={`w-2 h-2 rounded-full ${res.cumBED > bedLimit ? 'bg-rose-500' : 'bg-emerald-500'}`}></div>
                   <p className="text-xs font-black text-text-secondary uppercase tracking-widest">Cumulative Exposure</p>
                </div>
                <div className="flex gap-2">
                  <span className="text-xs font-black text-text-muted bg-white px-2 py-1 rounded-md uppercase tracking-wider border border-slate-100">
                    Lim: {bedLimit} Gy<sub className="font-sans font-normal opacity-70">{ab}</sub>
                  </span>
                  <span className="text-xs font-black text-text-muted bg-white px-2 py-1 rounded-md uppercase tracking-wider border border-slate-100 hidden sm:inline-block">
                    EQD2 Lim: {res.limitEQD2.toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="relative pt-2">
                <div className="h-6 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                  <div className="h-full bg-sky-400 transition-all duration-500" style={{ width: `${Math.min(100, (res.effBed1 / bedLimit) * 100)}%` }} />
                  <div className="h-full bg-orange-500 transition-all duration-500" style={{ width: `${Math.min(100 - (res.effBed1/bedLimit)*100, (res.bed2 / bedLimit) * 100)}%` }} />
                </div>
                {res.cumBED > bedLimit && (
                   <div className="absolute top-2 right-0 h-6 bg-rose-500/30 w-[15%] animate-pulse rounded-r-full" />
                )}
              </div>

              <div className="grid grid-cols-3 gap-6 pt-4">
                <div className="text-center space-y-1">
                  <p className="text-[10px] font-black text-text-secondary uppercase tracking-widest">Effective Crse 1</p>
                  <p className="text-3xl sm:text-4xl font-black text-sky-600 mt-2">{res.effBed1.toFixed(1)}</p>
                  <p className="text-[11px] font-bold text-slate-400">EQD2: {res.effEqd2_1.toFixed(1)}</p>
                </div>
                <div className="text-center space-y-1 border-x border-slate-100">
                  <p className="text-[10px] font-black text-text-secondary uppercase tracking-widest">Planned Crse 2</p>
                  <p className="text-3xl sm:text-4xl font-black mt-2 text-orange-600">{res.bed2.toFixed(1)}</p>
                  <p className="text-[11px] font-bold text-slate-400">EQD2: {res.eqd2_2.toFixed(1)}</p>
                </div>
                <div className="text-center space-y-1">
                  <p className="text-[10px] font-black text-text-secondary uppercase tracking-widest">Cumulative Total</p>
                  <p className={`text-3xl sm:text-4xl font-black mt-2 ${res.cumBED > bedLimit ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {res.cumBED.toFixed(1)}
                  </p>
                  <p className={`text-[11px] font-bold ${res.cumEQD2 > res.limitEQD2 ? 'text-rose-400' : 'text-slate-400'}`}>
                    EQD2: {res.cumEQD2.toFixed(1)}
                  </p>
                </div>
              </div>
            </div>

            {/* Safe Fractionation Matrix */}
            <div className="bg-bg-primary rounded-3xl p-8 border border-[var(--border-color)] shadow-sm relative overflow-hidden">
               <div className="relative z-10 space-y-6">
                 <div className="flex items-center justify-between">
                   <div className="flex items-center gap-2">
                     <Zap size={16} className="text-amber-600" />
                     <p className="text-xs font-black text-text-secondary uppercase tracking-widest">Safe Re-RT Fractionation</p>
                   </div>
                   <div className="text-right">
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Remaining BED</p>
                     <p className="text-lg font-black text-amber-600">{res.headroom.toFixed(1)} Gy<sub className="font-sans font-normal">{ab}</sub></p>
                   </div>
                 </div>
                 
                 <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                   {res.safeSchedules.map((sched, i) => (
                     <div key={i} className="flex flex-col items-center p-3 bg-bg-secondary rounded-xl border border-[var(--border-color)]">
                       <p className="text-[10px] font-black text-text-secondary uppercase tracking-widest mb-1">{sched.dosePerFx.toFixed(1)}</p>
                       {sched.wholeFx > 0 ? (
                         <>
                           <p className="text-lg font-black text-text-primary">{sched.actualTotal}</p>
                           <p className="text-[9px] font-bold text-slate-400 mt-1">{sched.wholeFx} fx</p>
                         </>
                       ) : (
                         <p className="text-xs font-black text-rose-500 mt-2">N/A</p>
                       )}
                     </div>
                   ))}
                 </div>
                 
                 <p className="text-[10px] text-text-secondary font-bold uppercase tracking-widest text-center mt-2 border-t border-slate-100 pt-4">
                   Maximum exact safe dose at planned {dpf2.toFixed(2)} Gy/fx: <span className="text-sky-600">{res.maxSafeTotal.toFixed(1)} Gy</span>
                 </p>
               </div>
            </div>

            {/* Chart */}
            <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-8 shadow-sm">
              <p className="text-xs font-black uppercase tracking-widest text-text-secondary mb-8">BED Decay & Accumulation</p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={bedDecayData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="months" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '11px' }} />
                    <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 800, paddingTop: '10px' }} />
                    <Line type="monotone" dataKey="Cumulative BED" stroke="#3b82f6" strokeWidth={3} dot={false} />
                    <Line type="monotone" dataKey="Limit" stroke="#ef4444" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pearl */}
            <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-6 shadow-sm">
              <button 
                onClick={() => setShowPearl(!showPearl)}
                className="w-full flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
                    <Activity size={16} />
                  </div>
                  <p className="text-xs font-black text-text-primary uppercase tracking-widest">{oar.name} Clinical Pearl</p>
                </div>
                {showPearl ? <ChevronUp size={16} className="text-text-secondary" /> : <ChevronDown size={16} className="text-text-secondary" />}
              </button>
              <AnimatePresence>
                {showPearl && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-4 space-y-4">
                      <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                        {oar.clinicalPearl}
                      </p>
                      <div className="p-4 bg-bg-secondary rounded-2xl border border-slate-100">
                         <p className="text-[11px] font-black text-text-secondary uppercase mb-2">Key References</p>
                         <ul className="space-y-1">
                           {oar.references.map(r => (
                             <li key={r} className="text-xs font-bold text-sky-600">{r}</li>
                           ))}
                         </ul>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default ReirradiationCalcPage;
