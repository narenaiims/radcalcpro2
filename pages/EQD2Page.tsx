/**
 * EQD2Page.tsx — Clean, Decluttered Clinical EQD2 & BED Analyzer
 *
 * Provides straightforward Linear-Quadratic radiobiological calculations:
 *   - BED = D * [1 + d / (α/β)]
 *   - EQD2 = BED / [1 + 2 / (α/β)]
 *   - α/β sensitivity comparison table
 *   - Clinical PDF export support
 */
import React, { useState, useMemo, useEffect } from 'react';
import { Activity, Calculator, RotateCcw, BookOpen } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { RadiobiologyData } from '../src/data/radiobiologyData';
import TumourSelector from '../components/TumourSelector';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';
import { NumberInput } from '../src/components/NumberInput';

const STORAGE_KEY = 'radonco_eqd2_analyzer_state_v1';

const QUICK_REF_DATA = [
  {
    category: 'Radiobiology Formulas',
    items: [
      { label: 'BED', value: 'D × [1 + d / (α/β)]' },
      { label: 'EQD2', value: 'BED / [1 + 2 / (α/β)]' },
      { label: 'EQDx', value: 'BED / [1 + x / (α/β)]' },
      { label: 'α/β (Tumour)', value: 'Typically 10 Gy' },
      { label: 'α/β (Late OAR)', value: 'Typically 3 Gy' },
    ],
  },
  {
    category: 'Standard Fractionation',
    items: [
      { label: 'Conventional', value: '1.8 - 2.0 Gy/fx' },
      { label: 'Hypofractionation', value: '2.5 - 4.0 Gy/fx' },
      { label: 'SBRT / SABR', value: '5.0 - 20.0 Gy/fx' },
      { label: 'Hyperfractionation', value: '1.1 - 1.2 Gy/fx (BID)' },
    ],
  },
  {
    category: 'Clinical α/β Ratios',
    items: [
      { label: 'H&N SCC', value: '10 Gy' },
      { label: 'Prostate', value: '1.5 Gy' },
      { label: 'Breast', value: '4.0 Gy' },
      { label: 'Melanoma', value: '0.6 - 2.5 Gy' },
      { label: 'Spinal Cord', value: '2.0 Gy' },
    ],
  },
];

const EQD2CalculatorPage: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [totalDose, setTotalDose] = useState('60');
  const [dosePerFx, setDosePerFx] = useState('2.0');
  const [ab, setAb] = useState('10');
  const [selectedTumour, setSelectedTumour] = useState<RadiobiologyData | null>(null);

  const SIDEBAR_DATA: KeyFactSection[] = QUICK_REF_DATA.map(sec => ({
    title: sec.category,
    emoji: '📌',
    accent: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.08)',
    border: 'rgba(2, 132, 199, 0.2)',
    rows: sec.items.map(item => ({ k: item.label, v: item.value })),
  }));

  // Load state
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.totalDose) setTotalDose(parsed.totalDose);
        if (parsed.dosePerFx) setDosePerFx(parsed.dosePerFx);
        if (parsed.ab) setAb(parsed.ab);
      } catch (e) {
        /* ignore */
      }
    }
  }, []);

  // Save state
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ totalDose, dosePerFx, ab }));
  }, [totalDose, dosePerFx, ab]);

  const nTotal = parseFloat(totalDose) || 0;
  const nDpf = parseFloat(dosePerFx) || 0;
  const nAb = parseFloat(ab) || 10;
  const nFx = nDpf > 0 ? nTotal / nDpf : 0;

  const results = useMemo(() => {
    if (nTotal <= 0 || nDpf <= 0 || nAb <= 0) return null;

    const bed = nTotal * (1 + nDpf / nAb);
    const eqd2 = bed / (1 + 2 / nAb);

    return { bed, eqd2 };
  }, [nTotal, nDpf, nAb]);

  const reportData: ClinicalReport | null = useMemo(() => {
    if (!results) return null;
    return {
      title: "Schedule Analysis Report",
      toolName: "EQD2 Analyzer",
      parameters: [
        { label: 'Tumour Site / Label', value: selectedTumour?.subsite || 'Custom' },
        { label: 'Total Dose', value: `${nTotal} Gy` },
        { label: 'Dose per Fraction', value: `${nDpf} Gy` },
        { label: 'Fractions', value: `${nFx.toFixed(1)}` },
        { label: 'α/β Ratio', value: `${nAb} Gy` },
      ],
      results: [
        { label: 'BED', value: results.bed.toFixed(1), unit: `Gy${nAb}` },
        { label: 'EQD2', value: results.eqd2.toFixed(1), unit: 'Gy' },
      ],
      interpretation: `Prescription of ${nTotal} Gy in ${nFx.toFixed(1)} fractions (${nDpf} Gy/fx) yields a BED of ${results.bed.toFixed(1)} Gy${nAb} and an EQD2 of ${results.eqd2.toFixed(1)} Gy.`
    };
  }, [results, nTotal, nDpf, nAb, nFx, selectedTumour]);

  const sensitivityData = useMemo(() => {
    if (nTotal <= 0 || nDpf <= 0) return [];
    return [1.5, 2, 3, 4, 10, 15].map(val => {
      const bed = nTotal * (1 + nDpf / val);
      const eqd2 = bed / (1 + 2 / val);
      return { ab: val, bed, eqd2, isCurrent: Math.abs(val - nAb) < 0.1 };
    });
  }, [nTotal, nDpf, nAb]);

  const handleReset = () => {
    setTotalDose('60');
    setDosePerFx('2.0');
    setAb('10');
    setSelectedTumour(null);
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
            EQD2 &amp; BED Schedule Analyzer
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Linear-Quadratic model analysis for fractionation schedule comparison
          </p>
        </div>

        <div className="flex items-center gap-2">
          {reportData && <ExportButton report={reportData} />}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Column (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              Prescription Parameters
            </h2>
            
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Total Prescription Dose (Gy)</label>
                <NumberInput 
                  value={totalDose} 
                  onChange={e => setTotalDose(e.target.value)}
                  step="0.5"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
              
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Dose per Fraction (Gy)</label>
                <NumberInput 
                  value={dosePerFx} 
                  onChange={e => setDosePerFx(e.target.value)}
                  step="0.1"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-bg-secondary rounded-lg border border-[var(--border-color)] flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Calculated Fractions:</span>
                <span className="font-mono font-bold text-text-primary">{nFx.toFixed(1)} fx</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <label className="block text-[11px] font-semibold text-slate-600">Tumour Site Preset &amp; α/β Ratio</label>
              <TumourSelector 
                selectedEntry={selectedTumour}
                onSelect={(entry) => {
                  setSelectedTumour(entry);
                  setAb(entry.ab.toString());
                }}
                onClear={() => setSelectedTumour(null)}
              />
              
              {!selectedTumour && (
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted uppercase mb-1">Manual α/β Ratio (Gy)</label>
                  <NumberInput 
                    value={ab} 
                    onChange={e => setAb(e.target.value)}
                    step="0.5"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="bg-bg-secondary border border-[var(--border-color)] rounded-xl p-4 text-xs text-slate-600 leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-text-primary mb-1">
              <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />
              Clinical Radiobiology Standard
            </div>
            EQD2 standardizes non-conventional fractionation schedules to a 2.0 Gy/fx equivalent, facilitating direct comparison against historic clinical trial data and normal tissue tolerance thresholds.
          </div>
        </div>

        {/* Results Column (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {results ? (
            <>
              {/* Primary Results Display */}
              <div className="bg-bg-primary border border-[var(--border-color)] rounded-xl p-5 shadow-2xs space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Biological Equivalent Results
                </h2>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-sky-50/60 border border-sky-100 rounded-xl text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800">EQD₂ Value</span>
                    <p className="text-3xl font-extrabold font-mono text-sky-950 mt-1">{results.eqd2.toFixed(1)} <span className="text-xs font-sans text-sky-700 font-normal">Gy</span></p>
                    <p className="text-[10px] text-sky-700 mt-1">Normalized to 2 Gy/fx</p>
                  </div>

                  <div className="p-4 bg-bg-secondary border border-[var(--border-color)] rounded-xl text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">BED Value</span>
                    <p className="text-3xl font-extrabold font-mono text-text-primary mt-1">{results.bed.toFixed(1)} <span className="text-xs font-sans text-text-muted font-normal">Gy<sub>{nAb}</sub></span></p>
                    <p className="text-[10px] text-text-muted mt-1">Total biological dose</p>
                  </div>
                </div>

                <div className="p-3 bg-bg-secondary rounded-lg border border-slate-100 flex items-center justify-between text-xs text-slate-600 font-mono">
                  <span>Schedule Regimen:</span>
                  <span className="font-bold text-text-primary">
                    {nDpf > 2.2 ? 'Hypofractionated' : nDpf < 1.8 ? 'Hyperfractionated' : 'Conventional 2.0 Gy/fx'}
                  </span>
                </div>
              </div>

              {/* Sensitivity Analysis Table */}
              <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] overflow-hidden shadow-2xs">
                <div className="px-4 py-3 bg-bg-secondary border-b border-[var(--border-color)] flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">α/β Sensitivity Analysis</h3>
                  <span className="text-[11px] text-text-muted">Preset Ratios</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-bg-secondary/60 text-text-muted font-semibold border-b border-[var(--border-color)]">
                        <th className="px-4 py-2.5">α/β Ratio</th>
                        <th className="px-4 py-2.5 text-right">BED</th>
                        <th className="px-4 py-2.5 text-right">EQD2</th>
                        <th className="px-4 py-2.5 text-right">Tissue Category</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {sensitivityData.map((row) => (
                        <tr key={row.ab} className={row.isCurrent ? 'bg-sky-50/70 font-semibold' : 'hover:bg-bg-secondary/50'}>
                          <td className="px-4 py-2 text-text-primary">
                            {row.ab} Gy
                            {row.isCurrent && <span className="ml-2 text-[9px] bg-sky-600 text-text-primary px-1.5 py-0.2 rounded">Selected</span>}
                          </td>
                          <td className="px-4 py-2 text-right text-slate-600">{row.bed.toFixed(1)}</td>
                          <td className="px-4 py-2 text-right text-text-primary">{row.eqd2.toFixed(1)} Gy</td>
                          <td className="px-4 py-2 text-right font-sans text-text-muted text-[11px]">
                            {row.ab <= 3 ? 'Late-responding OAR' : row.ab >= 10 ? 'Acute / Tumour' : 'Intermediate'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-8 text-center text-text-muted text-xs">
              Enter valid prescription parameters on the left to display biological equivalency results.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EQD2CalculatorPage;
