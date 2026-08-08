import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Beaker, Sliders, Shield, RotateCcw, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Chemo-Radiation Sensitizers",
    emoji: "🧪",
    accent: "#10b981",
    bg: "rgba(16, 185, 129, 0.1)",
    border: "rgba(16, 185, 129, 0.2)",
    rows: [
      { k: "Cisplatin SER", v: "1.2 - 1.4 (DNA crosslinks)", mono: true },
      { k: "Temozolomide", v: "MGMT depletion in glioblastoma", mono: false },
      { k: "PARP Inhibitors", v: "Synthetic lethality (BRCA)", mono: false },
      { k: "Enhancement Ratio (ER)", v: "Dose_control / Dose_chemoco", mono: true },
      { k: "Toxicity Tradeoff", v: "Increased mucositis/myelosuppression", mono: false }
    ]
  }
];

export default function ChemoERPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [agent, setAgent] = useState<'cisplatin' | 'temozolomide' | 'parpi'>('cisplatin');
  const [radiationDose, setRadiationDose] = useState<number>(50); // Gy

  const enhancementFactor = agent === 'cisplatin' ? 1.25 : agent === 'temozolomide' ? 1.30 : 1.40;
  const equivalentBioDose = (radiationDose * enhancementFactor).toFixed(1);

  const survivalData = useMemo(() => {
    const data = [];
    const alpha = 0.35;
    const beta = 0.03;
    for (let d = 0; d <= 8; d += 0.5) {
      // Standard cell survival
      const sfStandard = Math.exp(-alpha * d - beta * d * d);
      // Chemoradiation enhanced effective dose = d * enhancementFactor
      const dEnh = d * enhancementFactor;
      const sfEnhanced = Math.exp(-alpha * dEnh - beta * dEnh * dEnh);
      data.push({
        dose: d,
        standard: parseFloat((sfStandard * 100).toFixed(2)),
        enhanced: parseFloat((sfEnhanced * 100).toFixed(2))
      });
    }
    return data;
  }, [enhancementFactor]);

  const report: ClinicalReport = {
    title: "Chemo-Radiation Enhancement Ratio (ER) Report",
    toolName: "ChemoERModeler",
    parameters: [
      { label: "Radiosensitizing Agent", value: agent === 'cisplatin' ? 'Cisplatin (Concurrent)' : agent === 'temozolomide' ? 'Temozolomide (GBM)' : 'PARP Inhibitor (Synthetic Lethality)' },
      { label: "Sensitizer Enhancement Ratio (SER)", value: `${enhancementFactor}` },
      { label: "Physical Radiation Dose", value: `${radiationDose} Gy` }
    ],
    results: [
      { label: "Biologically Effective Equivalent Dose", value: `${equivalentBioDose} Gy (with ER)` }
    ],
    interpretation: `Concurrent administration of ${agent} with SER ${enhancementFactor} multiplies biological tumor cell kill, elevating ${radiationDose} Gy physical dose to an equivalent of ${equivalentBioDose} Gy.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 font-sans px-4">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2 tracking-tight">
            <Beaker className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Chemo-Radiation Enhancement Ratio (ER) Modeler
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium mt-0.5">
            Sensitizer enhancement factor (SEF) integration for concurrent cisplatin, temozolomide, and PARP inhibitors
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setAgent('cisplatin'); setRadiationDose(50); }} className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 shadow-2xs transition">
            <RotateCcw className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Sensitizer Parameters
          </h2>

          <div className="space-y-4 text-xs sm:text-sm">
            <div>
              <label className="font-extrabold text-slate-900 dark:text-slate-100 block mb-1.5">Chemotherapy Agent</label>
              <select value={agent} onChange={(e) => setAgent(e.target.value as any)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-slate-100 font-bold focus:ring-2 focus:ring-emerald-500 outline-none">
                <option value="cisplatin">Cisplatin (SER = 1.25)</option>
                <option value="temozolomide">Temozolomide (SER = 1.30)</option>
                <option value="parpi">PARP Inhibitor (SER = 1.40)</option>
              </select>
            </div>

            <div>
              <label className="font-extrabold text-slate-900 dark:text-slate-100 block mb-1.5">Prescribed Radiation Dose: <span className="font-mono font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">{radiationDose} Gy</span></label>
              <input type="range" min="10" max="78" step="2" value={radiationDose} onChange={(e) => setRadiationDose(Number(e.target.value))} className="w-full accent-emerald-600 dark:accent-emerald-400 cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100 text-xs sm:text-sm space-y-1.5 shadow-2xs">
            <div className="font-extrabold flex items-center gap-1.5 text-emerald-900 dark:text-emerald-200"><Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Equivalent Biological Dose</div>
            <div className="text-3xl font-black font-mono text-emerald-700 dark:text-emerald-400 tracking-tight">{equivalentBioDose} Gy_eq</div>
            <p className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">Effective tumor cell kill equivalent with concurrent sensitization.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Cell Survival Fraction (% vs Dose in Gy)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={survivalData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <defs>
                  <linearGradient id="chemoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#059669" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.3} vertical={false} />
                <XAxis dataKey="dose" stroke="#64748b" fontSize={11} fontWeight={600} tickFormatter={(v) => `${v} Gy`} />
                <YAxis stroke="#64748b" fontSize={11} fontWeight={600} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', fontSize: '12px', color: '#f8fafc', fontWeight: 'bold' }} />
                <Area type="monotone" dataKey="standard" name="Radiation Alone" stroke="#94a3b8" strokeWidth={2} fill="transparent" />
                <Area type="monotone" dataKey="enhanced" name="Chemo + Radiation" stroke="#059669" strokeWidth={3} fill="url(#chemoGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
