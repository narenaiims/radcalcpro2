/**
 * FracAdjustPage.tsx — Clean, Decluttered Fractionation Adjustment Tool
 *
 * Iso-BED schedule conversion & normal tissue safety analysis:
 *   - Maintains target Tumour BED across different fraction sizes
 *   - Provides exact integer-fraction rounding options (Dose/fx compensation)
 *   - Checks OAR EQD2 thresholds against QUANTEC TD5/5 limits
 *   - Evaluates LQ model validity thresholds for hypofractionation
 */
import React, { useState, useMemo, useEffect } from 'react';
import { Activity, RotateCcw, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { RadiobiologyData } from '../src/data/radiobiologyData';
import { useRxContext } from '../src/context/RadiobiologyContext';
import TumourSelector from '../components/TumourSelector';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';
import { NumberInput } from '../src/components/NumberInput';

const STORAGE_KEY = 'radonco_frac_adjust_state_v2';

const QUICK_REF_DATA = {
  principles: [
    { label: 'Iso-BED', value: 'Maintain BED when changing fx' },
    { label: 'Rounding', value: 'Fractions must be integers' },
    { label: 'Compensation', value: 'Adjust dose/fx for rounding' },
  ],
  benchmarks: [
    { label: 'CHHiP', value: '60 Gy / 20 fx' },
    { label: 'FAST-Forward', value: '26 Gy / 5 fx' },
    { label: 'START-B', value: '40 Gy / 15 fx' },
  ],
  alphaBeta: [
    { label: 'Prostate', value: '1.5 Gy' },
    { label: 'Breast', value: '4.0 Gy' },
    { label: 'Late Tissue', value: '3.0 Gy' },
  ],
};

interface ScheduleExample {
  label: string;
  from: string;
  to: string;
  ab: number;
  origDose: number;
  origDpf: number;
  newDpf: number;
  trial: string;
}

const SCHEDULE_EXAMPLES: ScheduleExample[] = [
  { label: 'Prostate — CHHiP', from: '74 Gy/37fx', to: '60 Gy/20fx (3 Gy)', ab: 1.5, origDose: 74, origDpf: 2.0, newDpf: 3.0, trial: 'Dearnaley 2016' },
  { label: 'Breast — FAST-Forward', from: '50 Gy/25fx', to: '26 Gy/5fx (5.2 Gy)', ab: 4, origDose: 50, origDpf: 2.0, newDpf: 5.2, trial: 'Murray Brunt 2020' },
  { label: 'Breast — START-B', from: '50 Gy/25fx', to: '40 Gy/15fx (2.67 Gy)', ab: 4, origDose: 50, origDpf: 2.0, newDpf: 2.67, trial: 'Bentzen 2008' },
  { label: 'Lung SBRT', from: '60 Gy/30fx', to: '54 Gy/3fx (18 Gy)', ab: 10, origDose: 60, origDpf: 2.0, newDpf: 18.0, trial: 'RTOG 0236' },
  { label: 'Palliative Bone', from: '30 Gy/10fx', to: '8 Gy/1fx (8 Gy)', ab: 10, origDose: 30, origDpf: 3.0, newDpf: 8.0, trial: 'RTOG 9714' },
];

interface OarConstraint {
  name: string;
  ab: number;
  eqd2Limit: number;
  eqd2Warn: number;
  endpoint: string;
}

const OAR_CONSTRAINTS: OarConstraint[] = [
  { name: 'Spinal Cord', ab: 2, eqd2Limit: 50, eqd2Warn: 45, endpoint: 'Myelopathy' },
  { name: 'Brainstem', ab: 2, eqd2Limit: 54, eqd2Warn: 48, endpoint: 'Necrosis' },
  { name: 'Optic Chiasm', ab: 2, eqd2Limit: 54, eqd2Warn: 48, endpoint: 'Blindness' },
  { name: 'Rectum', ab: 3, eqd2Limit: 75, eqd2Warn: 67, endpoint: 'Severe proctitis' },
  { name: 'Bladder', ab: 5, eqd2Limit: 80, eqd2Warn: 72, endpoint: 'Severe cystitis' },
];

const calcBED = (d: number, dpf: number, ab: number) =>
  ab > 0 && dpf > 0 ? d * (1 + dpf / ab) : 0;

const calcEQD2 = (d: number, dpf: number, ab: number) =>
  ab > 0 && dpf > 0 ? d * (dpf + ab) / (2 + ab) : 0;

function roundedFxCorrection(bed: number, newDpf: number, ab: number) {
  if (ab === 0 || newDpf === 0) return null;
  const exactFx = bed / (newDpf * (1 + newDpf / ab));
  const roundedUp = Math.ceil(exactFx);
  const roundedDn = Math.floor(exactFx);
  const solveD = (n: number) => {
    const disc = ab * ab + 4 * ab * (bed / n);
    return disc >= 0 ? (-ab + Math.sqrt(disc)) / 2 : 0;
  };
  const dpfUp = solveD(roundedUp);
  const dpfDn = solveD(roundedDn);
  return {
    exactFx: exactFx.toFixed(2),
    roundedUp,
    roundedDn,
    dpfRoundUp: dpfUp.toFixed(3),
    dpfRoundDn: dpfDn.toFixed(3),
    totalUp: (roundedUp * dpfUp).toFixed(1),
    totalDn: (roundedDn * dpfDn).toFixed(1),
  };
}

function getLQValidity(dpf: number): { level: 'ok' | 'caution' | 'warning'; message: string } {
  if (dpf <= 6) return { level: 'ok', message: '' };
  if (dpf <= 15) {
    return {
      level: 'caution',
      message: `Caution: Dose per fraction (${dpf.toFixed(1)} Gy) exceeds 6 Gy. Standard LQ model may underestimate cell kill.`,
    };
  }
  return {
    level: 'warning',
    message: `Warning: High fraction size (${dpf.toFixed(1)} Gy) is in SRS/SBRT range (>15 Gy). Standard LQ extrapolations require specialized SBRT models.`,
  };
}

const FracAdjustPage: React.FC = () => {
  const [ab, setAb] = useState('10');
  const [oarAb, setOarAb] = useState('3');
  const [origDose, setOrigDose] = useState('60');
  const [origDpf, setOrigDpf] = useState('2.0');
  const [newDpf, setNewDpf] = useState('3.0');
  const { rx, setTumourSite } = useRxContext();
  const selectedTumour = rx.selectedTumour;

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const SIDEBAR_DATA: KeyFactSection[] = Object.entries(QUICK_REF_DATA).map(([key, items]) => ({
    title: key.charAt(0).toUpperCase() + key.slice(1),
    emoji: '📌',
    accent: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.08)',
    border: 'rgba(2, 132, 199, 0.2)',
    rows: (items as { label: string; value: string }[]).map(item => ({ k: item.label, v: item.value })),
  }));

  useEffect(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) {
        const p = JSON.parse(s);
        if (p.ab) setAb(String(p.ab));
        if (p.oarAb) setOarAb(String(p.oarAb));
        if (p.origDose) setOrigDose(String(p.origDose));
        if (p.origDpf) setOrigDpf(String(p.origDpf));
        if (p.newDpf) setNewDpf(String(p.newDpf));
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ab, oarAb, origDose, origDpf, newDpf }));
  }, [ab, oarAb, origDose, origDpf, newDpf]);

  const nAb = parseFloat(ab) || 0;
  const nOarAb = parseFloat(oarAb) || 3;
  const nOrigDose = parseFloat(origDose) || 0;
  const nOrigDpf = parseFloat(origDpf) || 0;
  const nNewDpf = parseFloat(newDpf) || 0;
  const origFx = nOrigDpf > 0 ? Math.round(nOrigDose / nOrigDpf) : 0;

  const baseBED = useMemo(() => calcBED(nOrigDose, nOrigDpf, nAb), [nOrigDose, nOrigDpf, nAb]);
  const newTotal = useMemo(() =>
    nAb > 0 && nNewDpf > 0 ? baseBED / (1 + nNewDpf / nAb) : 0,
  [baseBED, nNewDpf, nAb]);
  const newFx = useMemo(() => nNewDpf > 0 ? newTotal / nNewDpf : 0, [newTotal, nNewDpf]);

  const oarCheckResults = useMemo(() => {
    if (newTotal <= 0 || nNewDpf <= 0) return [];
    return OAR_CONSTRAINTS.map(oar => {
      const eqd2New = calcEQD2(newTotal, nNewDpf, oar.ab);
      const eqd2Old = calcEQD2(nOrigDose, nOrigDpf, oar.ab);
      const delta = eqd2New - eqd2Old;
      const status = eqd2New > oar.eqd2Limit ? 'fail'
                    : eqd2New > oar.eqd2Warn ? 'warn'
                    : 'pass';
      return { ...oar, eqd2New, eqd2Old, delta, status };
    });
  }, [newTotal, nNewDpf, nOrigDose, nOrigDpf]);

  const rounding = useMemo(() =>
    baseBED > 0 ? roundedFxCorrection(baseBED, nNewDpf, nAb) : null,
  [baseBED, nNewDpf, nAb]);

  const lqValidity = useMemo(() => getLQValidity(nNewDpf), [nNewDpf]);

  const reportData: ClinicalReport = {
    title: "Fractionation Adjustment Report",
    toolName: "FracAdjust",
    parameters: [
      { label: 'Tumour Site', value: selectedTumour?.subsite || 'Custom' },
      { label: 'Original Dose', value: `${nOrigDose} Gy in ${origFx} fx` },
      { label: 'Original Dose/Fx', value: `${nOrigDpf} Gy` },
      { label: 'New Target Dose/Fx', value: `${nNewDpf} Gy` },
      { label: 'Tumour α/β', value: `${nAb} Gy` },
    ],
    results: [
      { label: 'New Total Dose (Exact)', value: newTotal.toFixed(1), unit: 'Gy' },
      { label: 'New Fractions (Exact)', value: newFx.toFixed(2), unit: 'fx' },
      { label: 'Target BED Preserved', value: baseBED.toFixed(1), unit: `Gy${nAb}` },
    ],
    interpretation: `Adjusting prescription from ${nOrigDose} Gy in ${origFx} fractions to ${nNewDpf} Gy/fx. Iso-BED equivalent is ${newTotal.toFixed(1)} Gy in ${newFx.toFixed(2)} fractions.`
  };

  const valid = nAb > 0 && nOrigDose > 0 && nOrigDpf > 0 && nNewDpf > 0;

  const handleReset = () => {
    setAb('10');
    setOarAb('3');
    setOrigDose('60');
    setOrigDpf('2.0');
    setNewDpf('3.0');
    setTumourSite('', '', null);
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
            Fractionation Adjustment Calculator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Iso-BED schedule conversion &amp; normal tissue safety validation
          </p>
        </div>

        <div className="flex items-center gap-2">
          {valid && <ExportButton report={reportData} />}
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

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Inputs (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Baseline Schedule */}
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              Original Schedule (Baseline)
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Total Dose (Gy)</label>
                <NumberInput
                  step="0.5"
                  value={origDose}
                  onChange={e => setOrigDose(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Dose/Fx (Gy)</label>
                <NumberInput
                  step="0.1"
                  value={origDpf}
                  onChange={e => setOrigDpf(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="p-2.5 bg-bg-secondary rounded-lg border border-slate-100 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-600 font-sans">Baseline BED:</span>
              <span className="font-bold text-sky-700">{baseBED.toFixed(1)} Gy<sub>{nAb}</sub></span>
            </div>
          </div>

          {/* New Schedule Targets */}
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              New Target Parameters
            </h2>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Target Dose per Fraction (Gy)</label>
              <NumberInput
                step="0.1"
                value={newDpf}
                onChange={e => setNewDpf(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <label className="block text-[11px] font-semibold text-slate-600">Tumour Site &amp; α/β Ratio</label>
              <TumourSelector
                selectedEntry={selectedTumour}
                onSelect={(entry) => {
                  setTumourSite(entry.site, entry.subsite, entry);
                  setAb(entry.ab.toString());
                }}
                onClear={() => setTumourSite('', '', null)}
              />

              {!selectedTumour && (
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted uppercase mb-1">Manual α/β Ratio (Gy)</label>
                  <NumberInput
                    step="0.5"
                    value={ab}
                    onChange={e => setAb(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] text-sm font-mono font-semibold focus:border-sky-500 focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Clinical Presets */}
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">Trial Benchmark Presets</h2>
            <div className="space-y-1.5 text-xs">
              {SCHEDULE_EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setOrigDose(String(ex.origDose));
                    setOrigDpf(String(ex.origDpf));
                    setNewDpf(String(ex.newDpf));
                    setAb(String(ex.ab));
                  }}
                  className="w-full text-left p-2 rounded-lg border border-slate-100 hover:border-sky-200 hover:bg-sky-50/50 transition flex items-center justify-between"
                >
                  <span className="font-semibold text-text-primary">{ex.label}</span>
                  <span className="font-mono text-[11px] text-text-muted">{ex.to}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Outputs (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {valid ? (
            <>
              {/* Warnings / Validity Alerts */}
              {lqValidity.level !== 'ok' && (
                <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                  lqValidity.level === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-sky-50 border-sky-200 text-sky-900'
                }`}>
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">LQ Validity Notice: </span>
                    {lqValidity.message}
                  </div>
                </div>
              )}

              {/* Iso-BED Calculated Schedule */}
              <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-5 shadow-2xs space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Iso-BED Adjusted Schedule (Exact Math)
                </h2>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-sky-50/60 border border-sky-100 rounded-xl text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800">New Total Dose</span>
                    <p className="text-3xl font-extrabold font-mono text-sky-950 mt-1">{newTotal.toFixed(1)} <span className="text-xs font-sans text-sky-700">Gy</span></p>
                    <p className="text-[10px] text-sky-700 mt-1">Target BED: {baseBED.toFixed(1)} Gy</p>
                  </div>

                  <div className="p-4 bg-bg-secondary border border-[var(--border-color)] rounded-xl text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Calculated Fractions</span>
                    <p className="text-3xl font-extrabold font-mono text-text-primary mt-1">{newFx.toFixed(2)} <span className="text-xs font-sans text-text-muted">fx</span></p>
                    <p className="text-[10px] text-text-muted mt-1">@ {nNewDpf} Gy / fraction</p>
                  </div>
                </div>
              </div>

              {/* Fraction Rounding Options */}
              {rounding && (
                <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-text-muted" />
                    Integer Fraction Rounding &amp; Dose Compensation
                  </h3>
                  <p className="text-[11px] text-text-muted">
                    Fractions must be delivered as discrete integers. Choose rounded fractions and adjusted dose/fx to maintain target BED:
                  </p>

                  <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                    <div className="p-3 bg-bg-secondary rounded-lg border border-[var(--border-color)] space-y-1">
                      <div className="font-sans font-bold text-text-primary text-[11px] border-b border-[var(--border-color)] pb-1">Option A: Round Up</div>
                      <div>Fractions: <strong className="text-text-primary">{rounding.roundedUp} fx</strong></div>
                      <div>Dose/fx: <strong className="text-sky-700">{rounding.dpfRoundUp} Gy</strong></div>
                      <div>Total Dose: <strong className="text-text-primary">{rounding.totalUp} Gy</strong></div>
                    </div>

                    <div className="p-3 bg-bg-secondary rounded-lg border border-[var(--border-color)] space-y-1">
                      <div className="font-sans font-bold text-text-primary text-[11px] border-b border-[var(--border-color)] pb-1">Option B: Round Down</div>
                      <div>Fractions: <strong className="text-text-primary">{rounding.roundedDn} fx</strong></div>
                      <div>Dose/fx: <strong className="text-sky-700">{rounding.dpfRoundDn} Gy</strong></div>
                      <div>Total Dose: <strong className="text-text-primary">{rounding.totalDn} Gy</strong></div>
                    </div>
                  </div>
                </div>
              )}

              {/* OAR Tolerance Safety Check Table */}
              <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] overflow-hidden shadow-2xs">
                <div className="px-4 py-2.5 bg-bg-secondary border-b border-[var(--border-color)] flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">OAR EQD₂ Tolerance Check (QUANTEC Limits)</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-bg-secondary/60 text-text-muted font-semibold border-b border-[var(--border-color)]">
                        <th className="px-3.5 py-2">Organ at Risk</th>
                        <th className="px-3.5 py-2 text-right">Orig EQD₂</th>
                        <th className="px-3.5 py-2 text-right">New EQD₂</th>
                        <th className="px-3.5 py-2 text-right">TD5/5 Limit</th>
                        <th className="px-3.5 py-2 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {oarCheckResults.map(oar => (
                        <tr key={oar.name} className="hover:bg-bg-secondary/50">
                          <td className="px-3.5 py-2 font-sans font-semibold text-text-primary">{oar.name} (α/β={oar.ab})</td>
                          <td className="px-3.5 py-2 text-right text-text-muted">{oar.eqd2Old.toFixed(1)} Gy</td>
                          <td className="px-3.5 py-2 text-right font-bold text-text-primary">{oar.eqd2New.toFixed(1)} Gy</td>
                          <td className="px-3.5 py-2 text-right text-text-muted">{oar.eqd2Limit} Gy</td>
                          <td className="px-3.5 py-2 text-center">
                            {oar.status === 'pass' && (
                              <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-sans font-bold border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3" /> Safe
                              </span>
                            )}
                            {oar.status === 'warn' && (
                              <span className="inline-flex items-center gap-1 text-[10px] bg-amber-50 text-amber-800 px-2 py-0.5 rounded font-sans font-bold border border-amber-200">
                                <AlertTriangle className="w-3 h-3" /> Caution
                              </span>
                            )}
                            {oar.status === 'fail' && (
                              <span className="inline-flex items-center gap-1 text-[10px] bg-rose-50 text-rose-700 px-2 py-0.5 rounded font-sans font-bold border border-rose-200">
                                Exceeded
                              </span>
                            )}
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
              Enter valid prescription baseline and target parameters to calculate schedule adjustments.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FracAdjustPage;
