/**
 * BEDtoEQD2Page.tsx — Clean, Decluttered BED ↔ EQD2 Converter
 *
 * Provides direct radiobiological conversion between BED and EQD2 using the LQ model:
 *   - EQD2 = BED / (1 + 2 / α/β)
 *   - BED = EQD2 * (1 + 2 / α/β)
 * Includes cross α/β comparison table and clinical reference schedules.
 */
import React, { useState, useEffect, useMemo } from 'react';
import { Activity, RotateCcw } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { RadiobiologyData } from '../src/data/radiobiologyData';
import TumourSelector from '../components/TumourSelector';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';
import { NumberInput } from '../src/components/NumberInput';

const STORAGE_KEY = 'radonco_bed_eqd2_state_v2';

const QUICK_REF_DATA = {
  abRatios: [
    { label: 'Tumour (Early)', value: '10 Gy' },
    { label: 'Late Tissues', value: '3 Gy' },
    { label: 'Prostate', value: '1.5 Gy' },
    { label: 'Breast', value: '4 Gy' },
    { label: 'CNS / Cord', value: '2 Gy' },
  ],
  formulas: [
    { label: 'BED', value: 'D × (1 + d / α/β)' },
    { label: 'EQD2', value: 'BED / (1 + 2 / α/β)' },
  ],
  thresholds: [
    { label: 'Lung SBRT BED₁₀', value: '≥ 100 Gy' },
    { label: 'Cord EQD2₃', value: '< 50 Gy' },
    { label: 'Rectum EQD2₃', value: '< 75 Gy' },
  ]
};

interface ClinicalReference {
  label: string;
  note: string;
  bedVal: number;
  eqd2Val: number;
  abKey: string;
}

const CLINICAL_REF: ClinicalReference[] = [
  { label: 'WBRT Palliative (30/10)', bedVal: 39.0, eqd2Val: 32.5, abKey: '10', note: 'Standard palliation' },
  { label: 'H&N Radical (70/35)', bedVal: 84.0, eqd2Val: 70.0, abKey: '10', note: 'Standard fractionation' },
  { label: 'Breast (50/25)', bedVal: 75.0, eqd2Val: 50.0, abKey: '4', note: 'Conventional' },
  { label: 'Breast START-B (40/15)', bedVal: 66.7, eqd2Val: 44.5, abKey: '4', note: 'START-B (2.67 Gy/fx)' },
  { label: 'Breast FAST-Forward (26/5)', bedVal: 59.8, eqd2Val: 39.9, abKey: '4', note: 'FAST-Forward (5.2 Gy/fx)' },
  { label: 'Prostate (78/39)', bedVal: 182.0, eqd2Val: 78.0, abKey: '1.5', note: 'α/β=1.5 (Standard)' },
  { label: 'Prostate CHHiP (60/20)', bedVal: 180.0, eqd2Val: 77.1, abKey: '1.5', note: 'CHHiP (3 Gy/fx)' },
  { label: 'Lung SBRT (54/3)', bedVal: 151.2, eqd2Val: 126.0, abKey: '10', note: 'RTOG 0236' },
  { label: 'Lung SABR (48/4)', bedVal: 105.6, eqd2Val: 88.0, abKey: '10', note: 'Common peripheral SBRT' },
  { label: 'Lung SABR (60/5)', bedVal: 132.0, eqd2Val: 110.0, abKey: '10', note: 'Stereotactic (12 Gy/fx)' },
  { label: 'Bone Palliation (8/1)', bedVal: 14.4, eqd2Val: 12.0, abKey: '10', note: 'Single fraction' },
  { label: 'Spinal Cord Limit (45/25)', bedVal: 85.5, eqd2Val: 42.75, abKey: '2', note: 'TD5/5 Conventional' },
];

const bedToEQD2 = (bed: number, ab: number) => ab > 0 ? bed / (1 + 2 / ab) : 0;
const eqd2ToBED = (eqd2: number, ab: number) => ab > 0 ? eqd2 * (1 + 2 / ab) : 0;

const BEDtoEQD2Page: React.FC = () => {
  const [ab, setAb] = useState('10');
  const [input, setInput] = useState('100');
  const [mode, setMode] = useState<'BED_TO_EQD2'|'EQD2_TO_BED'>('BED_TO_EQD2');
  const [selectedTumour, setSelectedTumour] = useState<RadiobiologyData | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [targetDpf, setTargetDpf] = useState('2.0');

  const SIDEBAR_DATA: KeyFactSection[] = Object.entries(QUICK_REF_DATA).map(([key, items]) => ({
    title: key.charAt(0).toUpperCase() + key.slice(1),
    emoji: "📌",
    accent: "#0284c7",
    bg: "rgba(2, 132, 199, 0.08)",
    border: "rgba(2, 132, 199, 0.2)",
    rows: (items as {label: string, value: string}[]).map(item => ({ k: item.label, v: item.value }))
  }));

  useEffect(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) {
        const p = JSON.parse(s);
        if (p.ab) setAb(String(p.ab));
        if (p.input) setInput(String(p.input));
        if (p.mode) setMode(p.mode);
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ab, input, mode }));
  }, [ab, input, mode]);

  const nAb = parseFloat(ab) || 0;
  const nInput = parseFloat(input) || 0;

  const result = useMemo(() =>
    nAb > 0 && nInput > 0
      ? mode === 'BED_TO_EQD2'
        ? bedToEQD2(nInput, nAb)
        : eqd2ToBED(nInput, nAb)
      : 0,
  [mode, nInput, nAb]);

  const crossAbRows = useMemo(() => {
    if (nInput <= 0) return [];
    return [1.5, 2, 3, 4, 5, 8, 10, 15, 20].map(a => ({
      ab: a,
      result: mode === 'BED_TO_EQD2' ? bedToEQD2(nInput, a) : eqd2ToBED(nInput, a),
      isCur: Math.abs(a - nAb) < 0.01,
    }));
  }, [nInput, nAb, mode]);

  const isBtoE = mode === 'BED_TO_EQD2';
  const valid = nAb > 0 && nInput > 0;

  const nTargetDpf = parseFloat(targetDpf) || 2;
  const targetBed = isBtoE ? nInput : result;
  const targetFx = (targetBed && nTargetDpf && nAb) ? targetBed / (nTargetDpf * (1 + nTargetDpf / nAb)) : 0;
  const targetTotal = targetFx * nTargetDpf;

  const reportData: ClinicalReport | null = useMemo(() => {
    if (!valid) return null;
    return {
      title: "BED-EQD2 Direct Conversion Report",
      toolName: "BED-EQD2 Converter",
      parameters: [
        { label: "Input Dose", value: `${nInput} Gy` },
        { label: "α/β Ratio", value: `${nAb} Gy` },
        { label: "Conversion Direction", value: isBtoE ? "BED → EQD2" : "EQD2 → BED" }
      ],
      results: [
        { label: isBtoE ? "Resulting EQD2" : "Resulting BED", value: `${result.toFixed(2)} Gy`, highlight: true },
        { label: "Normalisation Factor (1 + 2 / α/β)", value: (1 + 2 / nAb).toFixed(3) }
      ],
      interpretation: `${isBtoE ? 'BED to EQD2' : 'EQD2 to BED'} conversion using α/β = ${nAb} Gy. Result: ${result.toFixed(2)} Gy.`
    };
  }, [valid, isBtoE, nInput, nAb, result]);

  const handleReset = () => {
    setAb('10');
    setInput('100');
    setMode('BED_TO_EQD2');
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
            BED ↔ EQD2 Conversion Tool
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Direct iso-effective dose conversion under Linear-Quadratic radiobiology
          </p>
        </div>

        <div className="flex items-center gap-2">
          {reportData && <ExportButton report={reportData} />}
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

      {/* Direction Toggle */}
      <div className="flex rounded-lg border border-[var(--border-color)] bg-bg-primary p-1">
        <button
          onClick={() => setMode('BED_TO_EQD2')}
          className={`flex-1 py-2 text-xs font-bold rounded-md transition ${
            mode === 'BED_TO_EQD2'
              ? 'bg-bg-secondary text-text-primary shadow-xs'
              : 'text-slate-600 hover:bg-white'
          }`}
        >
          BED → EQD2
        </button>
        <button
          onClick={() => setMode('EQD2_TO_BED')}
          className={`flex-1 py-2 text-xs font-bold rounded-md transition ${
            mode === 'EQD2_TO_BED'
              ? 'bg-bg-secondary text-text-primary shadow-xs'
              : 'text-slate-600 hover:bg-white'
          }`}
        >
          EQD2 → BED
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Input Column (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-4">
            <h2 className="label-micro text-text-secondary flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              Input Parameters
            </h2>

            <div>
              <label className="block label-micro mb-2">
                {isBtoE ? 'Input BED (Gy)' : 'Input EQD2 (Gy)'}
              </label>
              <NumberInput
                step="0.5"
                value={input}
                onChange={e => setInput(e.target.value)}
                className="input-premium w-full !text-base !px-4 !py-3"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <label className="block label-micro mb-2">Tumour Site Preset &amp; α/β Ratio</label>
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
                  <label className="block label-micro mb-2">Manual α/β Ratio (Gy)</label>
                  <NumberInput
                    step="0.5"
                    value={ab}
                    onChange={e => {
                      setAb(e.target.value);
                      setSelectedTumour(null);
                    }}
                    className="input-premium w-full !text-base !px-4 !py-3"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="p-3 bg-bg-secondary rounded-xl border border-[var(--border-color)] text-xs font-mono text-text-primary space-y-1">
            <div className="font-bold text-text-primary">Conversion Formula:</div>
            <div>
              {isBtoE ? (
                <span>EQD2 = BED / (1 + 2 / α/β)</span>
              ) : (
                <span>BED = EQD2 × (1 + 2 / α/β)</span>
              )}
            </div>
            <div className="text-[11px] text-text-muted font-sans mt-1">
              Normalisation factor at α/β={nAb} Gy: <strong className="font-mono text-text-primary">{(1 + 2 / nAb).toFixed(3)}</strong>
            </div>
          </div>
        </div>

        {/* Right Output Column (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {valid ? (
            <>
              {/* Main Result Card */}
              <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-5 shadow-2xs space-y-3">
                <span className="label-micro text-text-secondary">
                  {isBtoE ? 'Resulting EQD2' : 'Resulting BED'} Value
                </span>
                
                <div className="p-6 bg-sky-50/60 border border-sky-100 rounded-2xl text-center">
                  <span className="label-micro text-sky-800">
                    {isBtoE ? 'EQD₂ (Gy₂)' : `BED (Gy${nAb})`}
                  </span>
                  <p className="text-5xl font-black font-mono text-sky-950 mt-3 mb-2">
                    {result.toFixed(2)} <span className="text-lg font-sans text-sky-700 font-bold">Gy</span>
                  </p>
                  <p className="text-xs text-sky-700 font-mono">
                    {isBtoE
                      ? `${nInput.toFixed(1)} / (1 + 2 / ${nAb}) = ${result.toFixed(2)} Gy`
                      : `${nInput.toFixed(1)} × (1 + 2 / ${nAb}) = ${result.toFixed(2)} Gy`
                    }
                  </p>
                </div>
              </div>

              {/* Cross α/β Comparison Table */}
              <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] overflow-hidden shadow-2xs">
                <div className="px-4 py-2.5 bg-bg-secondary border-b border-[var(--border-color)] flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                    {isBtoE ? 'EQD2' : 'BED'} Across Tissue Types (Input: {nInput} Gy)
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-bg-secondary/60 text-text-muted font-semibold border-b border-[var(--border-color)]">
                        <th className="px-3.5 py-2">α/β (Gy)</th>
                        <th className="px-3.5 py-2">Tissue Type</th>
                        <th className="px-3.5 py-2 text-right">Factor</th>
                        <th className="px-3.5 py-2 text-right">{isBtoE ? 'EQD2' : 'BED'} (Gy)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {crossAbRows.map(r => (
                        <tr key={r.ab} className={r.isCur ? 'bg-sky-50/70 font-semibold' : 'hover:bg-bg-secondary/50'}>
                          <td className="px-3.5 py-2 text-text-primary">
                            {r.ab} Gy {r.isCur && '←'}
                          </td>
                          <td className="px-3.5 py-2 font-sans text-slate-600 text-[11px]">
                            {r.ab === 1.5 ? 'Prostate' :
                             r.ab === 2 ? 'CNS / Cord' :
                             r.ab === 3 ? 'Late OAR' :
                             r.ab === 4 ? 'Breast' :
                             r.ab === 10 ? 'Tumour / Early' : 'Custom'}
                          </td>
                          <td className="px-3.5 py-2 text-right text-text-muted">{(1 + 2 / r.ab).toFixed(3)}</td>
                          <td className="px-3.5 py-2 text-right font-bold text-text-primary">{r.result.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Fraction Finder UI */}
              <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Target Fractionation Finder
                </h3>
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <div className="w-full sm:w-1/3">
                    <label className="block label-micro mb-2">TARGET DOSE / FR (GY)</label>
                    <NumberInput
                      step="0.1"
                      value={targetDpf}
                      onChange={e => setTargetDpf(e.target.value)}
                      className="input-premium w-full !text-base !px-4 !py-3 !focus:border-emerald-500"
                    />
                  </div>
                  <div className="w-full sm:w-2/3 grid grid-cols-2 gap-4">
                    <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100/50">
                      <p className="text-[11px] font-semibold text-emerald-800 uppercase">Required Fractions</p>
                      <p className="text-xl font-black text-emerald-900">{targetFx.toFixed(1)}</p>
                    </div>
                    <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100/50">
                      <p className="text-[11px] font-semibold text-emerald-800 uppercase">Total Physical Dose</p>
                      <p className="text-xl font-black text-emerald-900">{targetTotal.toFixed(1)} Gy</p>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  To achieve the exact target BED of {targetBed.toFixed(1)} Gy using {nTargetDpf} Gy/fx, you would need {targetFx.toFixed(1)} fractions (totaling {targetTotal.toFixed(1)} Gy).
                </p>
              </div>

              {/* Clinical Schedule Presets Table */}
              <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] overflow-hidden shadow-2xs">
                <div className="px-4 py-2.5 bg-bg-secondary border-b border-[var(--border-color)]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                    Standard Prescriptions &amp; Reference Doses (Click to Load)
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-bg-secondary/60 text-text-muted font-semibold border-b border-[var(--border-color)]">
                        <th className="px-3.5 py-2">Clinical Regimen</th>
                        <th className="px-3.5 py-2 text-right">BED (Gy)</th>
                        <th className="px-3.5 py-2 text-right">EQD2 (Gy)</th>
                        <th className="px-3.5 py-2">Context</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {CLINICAL_REF.map((r, i) => (
                        <tr
                          key={i}
                          onClick={() => {
                            setMode('BED_TO_EQD2');
                            setAb(r.abKey);
                            setInput(String(r.bedVal));
                          }}
                          className="hover:bg-sky-50/50 cursor-pointer transition-colors"
                        >
                          <td className="px-3.5 py-2 font-sans font-medium text-text-primary">{r.label}</td>
                          <td className="px-3.5 py-2 text-right text-sky-700 font-bold">{r.bedVal.toFixed(1)}<sub>{r.abKey}</sub></td>
                          <td className="px-3.5 py-2 text-right text-text-primary">{r.eqd2Val.toFixed(1)}</td>
                          <td className="px-3.5 py-2 font-sans text-text-muted text-[11px]">{r.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-8 text-center text-text-muted text-xs">
              Enter dose and α/β values to perform BED ↔ EQD2 conversion.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BEDtoEQD2Page;
