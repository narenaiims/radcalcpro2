import React, { useState, useMemo } from 'react';
import { Activity, RotateCcw, TrendingUp } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';
import { NumberInput } from '../src/components/NumberInput';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine 
} from 'recharts';

const IsoeffectChartPage: React.FC = () => {
  const [targetBED, setTargetBED] = useState<string>('100');
  const [alphaBeta, setAlphaBeta] = useState<string>('10');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const nBED = parseFloat(targetBED) || 0;
  const nAB = parseFloat(alphaBeta) || 10;

  // Isoeffect Curve: Total Dose D vs Dose per fraction d
  // D = BED / (1 + d / (alpha/beta))
  const chartData = useMemo(() => {
    const data = [];
    for (let d = 0.5; d <= 20; d += 0.5) {
      const D = nBED / (1 + d / nAB);
      data.push({
        dpf: d,
        totalDose: D,
        fractions: D / d
      });
    }
    return data;
  }, [nBED, nAB]);

  // Common clinical points for the scatter plot
  const clinicalPoints = useMemo(() => [
    { name: 'Conventional (2Gy)', dpf: 2, totalDose: nBED / (1 + 2 / nAB) },
    { name: 'Hypofractionated (3Gy)', dpf: 3, totalDose: nBED / (1 + 3 / nAB) },
    { name: 'SBRT (10Gy)', dpf: 10, totalDose: nBED / (1 + 10 / nAB) },
    { name: 'SBRT (18Gy)', dpf: 18, totalDose: nBED / (1 + 18 / nAB) },
  ], [nBED, nAB]);

  const reportData: ClinicalReport = {
    title: "Isoeffect & Dose-Fractionation Report",
    toolName: "IsoeffectChart",
    parameters: [
      { label: 'Target BED Goal', value: `${targetBED} Gy` },
      { label: 'Alpha / Beta Ratio', value: `${alphaBeta} Gy` },
    ],
    results: [
      { label: '2 Gy/fx Total Dose (Conventional)', value: (nBED / (1 + 2 / nAB)).toFixed(1), unit: 'Gy' },
      { label: '3 Gy/fx Total Dose (Hypofractionated)', value: (nBED / (1 + 3 / nAB)).toFixed(1), unit: 'Gy' },
      { label: '10 Gy/fx Total Dose (SBRT 5fx)', value: (nBED / (1 + 10 / nAB)).toFixed(1), unit: 'Gy', highlight: true },
      { label: '18 Gy/fx Total Dose (SBRT 3fx)', value: (nBED / (1 + 18 / nAB)).toFixed(1), unit: 'Gy' },
    ],
    interpretation: `At BED = ${nBED} Gy (α/β = ${nAB} Gy), conventional 2 Gy/fx requires ${(nBED / (1 + 2 / nAB)).toFixed(1)} Gy total dose, whereas 10 Gy/fx SBRT requires ${(nBED / (1 + 10 / nAB)).toFixed(1)} Gy.`
  };

  const SIDEBAR_DATA: KeyFactSection[] = [
    {
      title: 'Isoeffect Principles',
      emoji: '📈',
      accent: '#0284c7',
      bg: 'rgba(2, 132, 199, 0.08)',
      border: 'rgba(2, 132, 199, 0.2)',
      rows: [
        { k: 'Iso-BED', v: 'Schedules with same biological effect' },
        { k: 'Dose/Fx Effect', v: 'Higher d/fx = Lower total dose for same BED' },
        { k: 'α/β Sensitivity', v: 'Lower α/β = More sensitive to d/fx' },
      ]
    }
  ];

  const handleReset = () => {
    setTargetBED('100');
    setAlphaBeta('10');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 px-6 sm:px-10 py-8">
      <KeyFactsSidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        onOpen={() => setIsSidebarOpen(true)} 
        data={SIDEBAR_DATA} 
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Activity className="w-5 h-5 text-sky-600" />
            Isoeffect Dose-Fractionation Chart
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Interactive iso-BED curve visualizer across conventional and hypofractionated regimens
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton report={reportData} />
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-black/10 text-text-primary text-xs font-semibold rounded-lg transition"
            title="Reset inputs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-5 shadow-2xs space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block label-micro mb-2">Target BED (Gy)</label>
            <NumberInput 
              value={targetBED}
              onChange={(e) => setTargetBED(e.target.value)}
              className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl px-4 py-3 text-lg font-mono font-bold text-text-primary focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition-all"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {[ {label: 'Curative (100)', v: 100}, {label: 'Post-op (72)', v: 72}, {label: 'Pall (39)', v: 39} ].map(p => (
                <button
                  key={p.label}
                  className="px-2.5 py-1 bg-bg-secondary border border-[var(--border-color)] text-text-muted hover:text-sky-600 hover:border-sky-300 hover:bg-sky-50/50 text-[10px] font-bold rounded-md transition-all shadow-sm"
                  onClick={() => setTargetBED(p.v.toString())}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block label-micro mb-2">α/β Ratio (Gy)</label>
            <NumberInput 
              value={alphaBeta}
              onChange={(e) => setAlphaBeta(e.target.value)}
              className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl px-4 py-3 text-lg font-mono font-bold text-text-primary focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition-all"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {[ {label: 'Tumour/Acute (10)', v: 10}, {label: 'Late Tissue (3)', v: 3}, {label: 'Prostate (1.5)', v: 1.5} ].map(p => (
                <button
                  key={p.label}
                  className="px-2.5 py-1 bg-bg-secondary border border-[var(--border-color)] text-text-muted hover:text-sky-600 hover:border-sky-300 hover:bg-sky-50/50 text-[10px] font-bold rounded-md transition-all shadow-sm"
                  onClick={() => setAlphaBeta(p.v.toString())}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="h-[380px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis 
                dataKey="dpf" 
                fontSize={11} 
                tick={{fill: '#64748b'}} 
                axisLine={false}
                tickLine={false}
                label={{ value: 'DOSE / FR (GY)', position: 'insideBottom', offset: -10, fontSize: 11, fill: '#64748b', fontWeight: 'bold' }}
              />
              <YAxis 
                fontSize={11} 
                tick={{fill: '#64748b'}} 
                axisLine={false}
                tickLine={false}
                label={{ value: 'Total Isoeffect Dose (Gy)', angle: -90, position: 'insideLeft', offset: 0, fontSize: 11, fill: '#64748b', fontWeight: 'bold' }}
              />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)', fontSize: '12px' }}
                labelStyle={{ fontWeight: 'bold', color: '#0f172a' }}
                formatter={(value: number) => [value.toFixed(1) + ' Gy', 'Total Dose']}
                labelFormatter={(label) => label + ' Gy/fx'}
              />
              <Line 
                type="monotone" 
                dataKey="totalDose" 
                stroke="#0284c7" 
                strokeWidth={3} 
                dot={false}
              />
              {clinicalPoints.map((point, i) => (
                <ReferenceLine 
                  key={i}
                  x={point.dpf} 
                  stroke="#94a3b8" 
                  strokeDasharray="3 3" 
                  label={{ value: point.name, position: 'top', fontSize: 10, fill: '#64748b', fontWeight: 'bold' }} 
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        
        <div className="p-3 bg-sky-50 rounded-lg border border-sky-100 flex items-start gap-2 text-xs text-sky-900">
          <TrendingUp className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            This curve displays total physical dose required for iso-BED of <strong>{nBED} Gy</strong> across fraction sizes. 
            Higher dose per fraction reduced physical dose required, exploiting LQ quadratic curvature.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 space-y-1">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-text-primary">Low α/β (1.5 – 3 Gy)</h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            Late-responding tissues &amp; prostate carcinoma. High fractionation sensitivity; curve drops steeply with increasing d/fx.
          </p>
        </div>
        <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 space-y-1">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-text-primary">Medium α/β (4 – 6 Gy)</h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            Breast adenocarcinoma &amp; soft tissue sarcomas. Moderate fractionation sensitivity.
          </p>
        </div>
        <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 space-y-1">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-text-primary">High α/β (10+ Gy)</h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            Early-responding mucosa/skin &amp; standard carcinomas (H&amp;N, Lung). Flatter curve; lower sensitivity to d/fx.
          </p>
        </div>
      </div>
    </div>
  );
};

export default IsoeffectChartPage;
