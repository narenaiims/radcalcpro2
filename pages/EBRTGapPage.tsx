/**
 * EBRTGapPage.tsx — Clean, Decluttered Clinical Portal Version
 *
 * Preserves full LQ radiobiology & Withers 1988 gap compensation logic:
 *   - Relative (% of planned EQD2) + absolute dose loss urgency assessment
 *   - Direct k * effectiveRepopDays EQD2 loss calculation
 *   - Quadratic solve for Strategy B (increased dpf) with cord α/β=2 safety check
 *   - Strategy A extra fraction calculation with over-compensation disclosure
 *   - Strategy C twice-daily (BID) schedule with mandatory ≥6h interval safety warning
 *   - Interactive step-and-shoot cumulative EQD2 chart
 */
import React, { useState, useMemo, useEffect } from 'react';
import {
  Activity, AlertTriangle, CheckCircle, Info, RotateCcw,
  Zap, ArrowRight, ShieldAlert, FileText, ChevronDown, ChevronUp
} from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { RadiobiologyData, getInterpretation } from '../src/data/radiobiologyData';
import TumourSelector from '../components/TumourSelector';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend
} from 'recharts';
import { NumberInput } from '../src/components/NumberInput';

// ── Quick reference sidebar data ──────────────────────────────────────────
const QUICK_REF_DATA = [
  {
    category: 'Gap Principles',
    items: [
      { label: 'OTT Impact',   value: 'Repopulation Loss' },
      { label: 'K-value',      value: 'EQD2 loss/day (Gy)' },
      { label: 'Tk',           value: 'Kick-off time (days)' },
      { label: 'Formula',      value: 'Loss = k × max[0, gap − max[0,Tk−elapsed]]' },
    ],
  },
  {
    category: 'Compensation Methods',
    items: [
      { label: 'Strategy A', value: 'Extra fractions at same d/fx' },
      { label: 'Strategy B', value: 'Increase dose/fx for remaining' },
      { label: 'Strategy C', value: 'BID days (≥6h inter-fraction)' },
    ],
  },
  {
    category: 'Key k Values (Gy EQD2/day)',
    items: [
      { label: 'H&N SCC',     value: '0.6 (Tk 21d)' },
      { label: 'Cervix SCC',  value: '0.6 (Tk 21d)' },
      { label: 'NSCLC Adeno', value: '0.4 (Tk 28d)' },
      { label: 'SCLC',        value: '1.0 (Tk 14d)' },
      { label: 'Prostate',    value: '0.0 (no repop)' },
    ],
  },
];

interface GapState {
  totalDose: number;
  dosePerFx: number;
  fxCompleted: number;
  gapDays: number;
  fxPerWeek: number;
  bidDosePerFx: number;
  bidInterval: number;
}

const INITIAL_STATE: GapState = {
  totalDose: 60,
  dosePerFx: 2.0,
  fxCompleted: 15,
  gapDays: 5,
  fxPerWeek: 5,
  bidDosePerFx: 1.5,
  bidInterval: 6,
};

// Pure calculation helpers
const calcEQD2 = (dose: number, dpf: number, ab: number): number =>
  ab > 0 && dpf > 0 ? (dose * (dpf + ab)) / (2 + ab) : 0;

const calcBED = (dose: number, dpf: number, ab: number): number =>
  ab > 0 && dpf > 0 ? dose * (1 + dpf / ab) : 0;

function getUrgency(eqd2Loss: number, eqd2Total: number) {
  const relFrac = eqd2Total > 0 ? eqd2Loss / eqd2Total : 0;

  let absTier = 0;
  if (eqd2Loss <= 0)  absTier = 0;
  else if (eqd2Loss < 2)  absTier = 1;
  else if (eqd2Loss < 5)  absTier = 2;
  else if (eqd2Loss < 10) absTier = 3;
  else                    absTier = 4;

  let relTier = 0;
  if (relFrac <= 0)        relTier = 0;
  else if (relFrac < 0.03) relTier = 1;
  else if (relFrac < 0.07) relTier = 2;
  else if (relFrac < 0.12) relTier = 3;
  else                     relTier = 4;

  const tier = Math.max(absTier, relTier);

  const tiers = [
    { label: 'No Effect', color: 'text-text-primary', bg: 'bg-white', border: 'border-[var(--border-color)]', icon: '✓' },
    { label: 'Low Impact', color: 'text-emerald-800', bg: 'bg-emerald-50', border: 'border-emerald-200', icon: '●' },
    { label: 'Moderate', color: 'text-amber-800', bg: 'bg-amber-50', border: 'border-amber-200', icon: '▲' },
    { label: 'High Urgency', color: 'text-orange-800', bg: 'bg-orange-50', border: 'border-orange-200', icon: '⚠' },
    { label: 'CRITICAL', color: 'text-rose-800', bg: 'bg-rose-50', border: 'border-rose-200', icon: '✕' },
  ];
  return { ...tiers[tier], relPct: (relFrac * 100).toFixed(1), tier };
}

function getUrgencyMessage(eqd2Loss: number, eqd2Total: number, extraFx: number, dpf: number): string {
  const relPct = eqd2Total > 0 ? ((eqd2Loss / eqd2Total) * 100).toFixed(1) : '0';
  if (eqd2Loss <= 0) {
    return 'No repopulation effect — gap occurred before kick-off time (Tk). No compensation required.';
  }
  const loss = eqd2Loss.toFixed(1);
  const tier = Math.max(
    eqd2Loss < 2 ? 1 : eqd2Loss < 5 ? 2 : eqd2Loss < 10 ? 3 : 4,
    eqd2Total > 0 ? (eqd2Loss / eqd2Total < 0.03 ? 1 : eqd2Loss / eqd2Total < 0.07 ? 2 : eqd2Loss / eqd2Total < 0.12 ? 3 : 4) : 0
  );
  if (tier === 1) return `Minor gap effect (${loss} Gy EQD2, ${relPct}% of planned). Minimal clinical impact. Document and continue course.`;
  if (tier === 2) return `Significant gap effect (${loss} Gy EQD2, ${relPct}% of planned). Compensation recommended: add ${extraFx} fraction(s) of ${dpf} Gy.`;
  if (tier === 3) return `Major gap effect (${loss} Gy EQD2, ${relPct}% of planned). Urgent compensation required. Add ${extraFx} fractions or use BID schedule. Physics review recommended.`;
  return `CRITICAL gap effect (${loss} Gy EQD2, ${relPct}% of planned). Substantial dose deficit — Physics peer review MANDATORY before treatment resumption.`;
}

const EBRTGapPage: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [compensationTab, setCompensationTab] = useState<'A' | 'B' | 'C'>('A');
  const [showParamsDetails, setShowParamsDetails] = useState(false);
  
  const [data, setData] = useState<GapState>(INITIAL_STATE);
  const [selectedTumour, setSelectedTumour] = useState<RadiobiologyData | null>(null);

  const STORAGE_KEY = 'radonco_ebrt_gap_v1';

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setData(JSON.parse(saved));
      } catch { /* ignore */ }
    }
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }, 500);
    return () => clearTimeout(handler);
  }, [data]);

  const getAB = (t: RadiobiologyData | null): number =>
    t ? (t.ab ?? t.alphaBeta ?? 10) : 10;

  const totalFx = data.dosePerFx > 0 ? Math.round(data.totalDose / data.dosePerFx) : 0;
  const doseDelivered = data.fxCompleted * data.dosePerFx;

  const results = useMemo(() => {
    if (!selectedTumour) return null;

    const ab = getAB(selectedTumour);
    const k = selectedTumour.k ?? 0.6;
    const tk = selectedTumour.tk ?? 28;
    const dpf = data.dosePerFx;

    if (ab <= 0 || dpf <= 0) return null;

    const eqd2Total = calcEQD2(data.totalDose, dpf, ab);
    const bedTotal = calcBED(data.totalDose, dpf, ab);
    const eqd2Delivered = calcEQD2(doseDelivered, dpf, ab);

    const fxPerWeek = Math.max(1, Math.min(14, data.fxPerWeek || 5));
    const estimatedOverallTime = totalFx <= fxPerWeek
      ? totalFx
      : Math.round((totalFx / fxPerWeek) * 7);

    const daysElapsedAtGapStart = totalFx > 0
      ? Math.round((data.fxCompleted / totalFx) * estimatedOverallTime)
      : 0;

    const idealOTT = estimatedOverallTime;
    const actualOTT = idealOTT + data.gapDays;
    const idealRepopDays = Math.max(0, idealOTT - tk);
    const actualRepopDays = Math.max(0, actualOTT - tk);
    const effectiveRepopDays = Math.max(0, actualRepopDays - idealRepopDays);

    // eqd2Loss = k * effectiveRepopDays directly (Withers 1988 convention)
    const eqd2Loss = k * effectiveRepopDays;
    const tkReachedBeforeGap = daysElapsedAtGapStart >= tk;

    const conversionFactor = (1 + 2 / ab) / (1 + dpf / ab);
    const physicalDoseLoss = eqd2Loss * conversionFactor;

    // Strategy A
    const extraFxExact = dpf > 0 ? physicalDoseLoss / dpf : 0;
    const extraFxA = Math.ceil(extraFxExact);
    const newTotalDoseA = data.totalDose + extraFxA * dpf;
    const newTotalFxA = totalFx + extraFxA;
    const actualStratAComp = calcEQD2(extraFxA * dpf, dpf, ab);
    const overCompensationGy = Math.max(0, actualStratAComp - eqd2Loss);

    // Strategy B
    const fxRemaining = Math.max(0, totalFx - data.fxCompleted);
    let stratB_newDpf = dpf;
    let stratB_addPerFx = 0;
    if (fxRemaining > 0 && eqd2Loss > 0) {
      const bedLossTarget = eqd2Loss * (1 + 2 / ab);
      const remainingBED = calcBED(data.totalDose - doseDelivered, dpf, ab);
      const bedPerFxNeeded = (remainingBED + bedLossTarget) / fxRemaining;
      const disc = ab * ab + 4 * ab * bedPerFxNeeded;
      if (disc >= 0) {
        stratB_newDpf = (-ab + Math.sqrt(disc)) / 2;
        stratB_addPerFx = Math.max(0, stratB_newDpf - dpf);
      }
    }
    const stratB_newTotalDose = doseDelivered + fxRemaining * stratB_newDpf;

    const stratB_cordEQD2old = calcEQD2(data.totalDose, dpf, 2);
    const stratB_cordEQD2new = calcEQD2(doseDelivered, dpf, 2) + calcEQD2(fxRemaining * stratB_newDpf, stratB_newDpf, 2);
    const stratB_cordExceeds = stratB_cordEQD2new > 45;

    // Strategy C
    const eqd2PerFraction = calcEQD2(dpf, dpf, ab);
    const eqd2PerBIDday = 2 * eqd2PerFraction;
    const bidDaysNeeded = eqd2PerBIDday > 0 ? Math.ceil(eqd2Loss / eqd2PerBIDday) : 0;
    const bidExtraFx = bidDaysNeeded * 2;
    const bidNewTotalDose = data.totalDose + bidExtraFx * dpf;
    const bidIntervalOk = data.bidInterval >= 6;

    const interpretation = getInterpretation(k);
    const urgency = getUrgency(eqd2Loss, eqd2Total);

    // Step-and-shoot Accumulation Chart
    const chartData = [];
    let currentEqd2Ideal = 0;
    let currentEqd2Actual = 0;
    let currentEqd2CompA = 0;
    let currentEqd2CompB = 0;
    let currentEqd2CompC = 0;
    let fxCountIdeal = 0;
    let fxCountActual = 0;
    let fxCountCompA = 0;
    let fxCountCompB = 0;
    let fxCountCompC = 0;
    let bidDaysDone = 0;

    const totalDaysIdeal = estimatedOverallTime;
    const gapStartDay = daysElapsedAtGapStart;
    const gapEndDay = gapStartDay + data.gapDays;
    const totalDaysActual = totalDaysIdeal + data.gapDays;
    const eqd2PerFx = calcEQD2(dpf, dpf, ab);

    for (let day = 0; day <= Math.max(totalDaysIdeal, totalDaysActual + extraFxA * (7/fxPerWeek) + 5); day++) {
      if (day > 0 && fxCountIdeal < totalFx) {
        const dayOfWeek = day % 7;
        if (dayOfWeek > 0 && dayOfWeek <= fxPerWeek) {
          currentEqd2Ideal += eqd2PerFx;
          fxCountIdeal++;
        }
      }

      const isGap = day > gapStartDay && day <= gapEndDay;

      // Actual (Uncompensated)
      if (day > 0 && fxCountActual < totalFx) {
        if (!isGap) {
          const dayOfWeek = day % 7;
          if (dayOfWeek > 0 && dayOfWeek <= fxPerWeek) {
            currentEqd2Actual += eqd2PerFx;
            fxCountActual++;
          }
        }
      }

      // Strategy A (Extra Fx)
      if (day > 0 && fxCountCompA < newTotalFxA) {
        if (!isGap) {
          const dayOfWeek = day % 7;
          if (dayOfWeek > 0 && dayOfWeek <= fxPerWeek) {
            currentEqd2CompA += eqd2PerFx;
            fxCountCompA++;
          }
        }
      }

      // Strategy B (Adjust d/fx)
      if (day > 0 && fxCountCompB < totalFx) {
        if (!isGap) {
          const dayOfWeek = day % 7;
          if (dayOfWeek > 0 && dayOfWeek <= fxPerWeek) {
            if (fxCountCompB < data.fxCompleted) {
              currentEqd2CompB += eqd2PerFx;
            } else {
              currentEqd2CompB += calcEQD2(stratB_newDpf, stratB_newDpf, ab);
            }
            fxCountCompB++;
          }
        }
      }

      // Strategy C (BID)
      if (day > 0 && fxCountCompC < totalFx + bidExtraFx) { // wait, total fractions increases in BID because each BID day adds an extra fx
        if (!isGap) {
          const dayOfWeek = day % 7;
          if (dayOfWeek > 0 && dayOfWeek <= fxPerWeek) {
            currentEqd2CompC += eqd2PerFx;
            fxCountCompC++;
            // Check if we need to do BID on this day
            if (fxCountCompC > data.fxCompleted && bidDaysDone < bidDaysNeeded) {
               currentEqd2CompC += eqd2PerFx;
               fxCountCompC++;
               bidDaysDone++;
            }
          }
        }
      }

      let repopLossIdeal = day > tk ? (day - tk) * k : 0;
      let repopLossActual = day > tk ? (day - tk) * k : 0;
      
      chartData.push({
        day,
        ideal: Math.max(0, currentEqd2Ideal - repopLossIdeal),
        actual: Math.max(0, currentEqd2Actual - repopLossActual),
        compA: Math.max(0, currentEqd2CompA - repopLossActual),
        compB: Math.max(0, currentEqd2CompB - repopLossActual),
        compC: Math.max(0, currentEqd2CompC - repopLossActual),
      });
    }

    return {
      ab, k, tk,
      eqd2Total, bedTotal,
      eqd2Delivered,
      eqd2Loss,
      physicalDoseLoss,
      extraFxExact, extraFxA, newTotalDoseA, newTotalFxA,
      actualStratAComp, overCompensationGy,
      stratB_newDpf, stratB_addPerFx, stratB_newTotalDose, fxRemaining,
      stratB_cordEQD2old, stratB_cordEQD2new, stratB_cordExceeds,
      bidDaysNeeded, bidExtraFx, bidNewTotalDose, bidIntervalOk,
      interpretation, urgency,
      effectiveRepopDays, daysElapsedAtGapStart, tkReachedBeforeGap,
      estimatedOverallTime, fxPerWeek, chartData,
    };
  }, [data, selectedTumour, doseDelivered, totalFx]);

  const updateData = (field: keyof GapState, value: number) =>
    setData(prev => ({ ...prev, [field]: value }));

  const reportData: ClinicalReport | null = useMemo(() => {
    if (!results || !selectedTumour) return null;
    return {
      title: "EBRT Treatment Gap Correction Analysis",
      toolName: "EBRT Gap Correction",
      parameters: [
        { label: 'Tumour Site', value: `${selectedTumour.subsite} (${selectedTumour.tumour})` },
        { label: 'Prescription', value: `${data.totalDose} Gy in ${totalFx} fx (${data.dosePerFx} Gy/fx)` },
        { label: 'α/β Ratio', value: `${results.ab} Gy` },
        { label: 'Repopulation (k)', value: `${results.k.toFixed(2)} Gy/day (Tk = ${results.tk}d)` },
        { label: 'Gap Occurred At', value: `Fx ${data.fxCompleted} of ${totalFx}` },
        { label: 'Gap Duration', value: `${data.gapDays} calendar days` },
      ],
      results: [
        { label: 'EQD2 Biological Loss', value: results.eqd2Loss.toFixed(2), unit: 'Gy' },
        { label: 'Effective Repopulation', value: results.effectiveRepopDays.toString(), unit: 'days' },
        { label: 'Strategy A: Extra Fx', value: `+${results.extraFxA} fx`, unit: `(Total ${results.newTotalDoseA.toFixed(1)} Gy)` },
        { label: 'Strategy B: New d/fx', value: results.stratB_newDpf.toFixed(3), unit: 'Gy/fx' },
        { label: 'Strategy C: BID Days', value: `+${results.bidDaysNeeded} days`, unit: `(Total ${results.bidNewTotalDose.toFixed(1)} Gy)` },
      ],
      interpretation: `${results.urgency.label}: ${getUrgencyMessage(results.eqd2Loss, results.eqd2Total, results.extraFxA, data.dosePerFx)}`,
      urgencyLabel: results.urgency.label,
    };
  }, [results, selectedTumour, data, totalFx]);

  const SIDEBAR_DATA: KeyFactSection[] = QUICK_REF_DATA.map(sec => ({
    title: sec.category,
    emoji: '📌',
    accent: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.08)',
    border: 'rgba(2, 132, 199, 0.2)',
    rows: sec.items.map(item => ({ k: item.label, v: item.value })),
  }));

  return (
    <div className="max-w-6xl mx-auto space-y-6 px-6 sm:px-10 py-8">

      {/* ── Page Top Header ─────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Activity className="w-5 h-5 text-sky-600" />
            EBRT Gap Correction &amp; Compensation
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Linear-Quadratic model with Withers (1988) accelerated repopulation kinetics
          </p>
        </div>

        <div className="flex items-center gap-2">
          {reportData && <ExportButton report={reportData} />}
          <button
            onClick={() => { setData(INITIAL_STATE); setSelectedTumour(null); }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-black/10 text-text-primary text-xs font-semibold rounded-lg transition"
            title="Reset to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* ── Main Two-Column Layout ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: Clinical Inputs (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* Section 1: Tumour Site */}
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              1. Tumour Site &amp; Repopulation
            </h2>

            <TumourSelector
              selectedEntry={selectedTumour}
              onSelect={(entry) => setSelectedTumour(entry)}
              onClear={() => setSelectedTumour(null)}
            />

            {selectedTumour ? (
              <div className="p-3 bg-bg-secondary rounded-lg border border-[var(--border-color)] text-xs space-y-1.5">
                <div className="flex items-center justify-between font-mono">
                  <span className="text-text-muted">Repopulation Rate (k):</span>
                  <span className="font-bold text-text-primary">{selectedTumour.k ?? 0.6} Gy EQD2/day</span>
                </div>
                <div className="flex items-center justify-between font-mono">
                  <span className="text-text-muted">Kick-off Time (Tk):</span>
                  <span className="font-bold text-text-primary">{selectedTumour.tk ?? 28} days</span>
                </div>
                <div className="flex items-center justify-between font-mono">
                  <span className="text-text-muted">Tumour α/β Ratio:</span>
                  <span className="font-bold text-text-primary">{getAB(selectedTumour)} Gy</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-600 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                Please select a tumour site to calculate gap repopulation loss.
              </p>
            )}
          </div>

          {/* Section 2: Prescription & Gap Parameters */}
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              2. Prescription &amp; Interruption
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block label-micro mb-2">Total Dose (Gy)</label>
                <NumberInput
                  step="0.5"
                  value={isNaN(data.totalDose) ? '' : data.totalDose}
                  onChange={e => updateData('totalDose', e.target.value === '' ? NaN : parseFloat(e.target.value))}
                  className="input-premium w-full !text-base !px-4 !py-3"
                />
              </div>

              <div>
                <label className="block label-micro mb-2">DOSE / FR (GY)</label>
                <NumberInput
                  step="0.1"
                  value={isNaN(data.dosePerFx) ? '' : data.dosePerFx}
                  onChange={e => updateData('dosePerFx', e.target.value === '' ? NaN : parseFloat(e.target.value))}
                  className="input-premium w-full !text-base !px-4 !py-3"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block label-micro mb-2">Fx Completed Before Gap</label>
                <NumberInput
                  step="1"
                  value={isNaN(data.fxCompleted) ? '' : data.fxCompleted}
                  onChange={e => updateData('fxCompleted', e.target.value === '' ? NaN : parseFloat(e.target.value))}
                  className="input-premium w-full !text-base !px-4 !py-3"
                />
              </div>

              <div>
                <label className="block label-micro mb-2">Gap Duration (Days)</label>
                <NumberInput
                  step="1"
                  value={isNaN(data.gapDays) ? '' : data.gapDays}
                  onChange={e => updateData('gapDays', e.target.value === '' ? NaN : parseFloat(e.target.value))}
                  className="input-premium w-full !text-base !px-4 !py-3"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {[{label: 'Weekend', val: 2}, {label: 'Long Wknd', val: 3}, {label: '1 Wk', val: 7}, {label: '2 Wks', val: 14}].map(preset => (
                    <button
                      key={preset.label}
                      className="px-2.5 py-1 bg-bg-secondary border border-[var(--border-color)] text-text-muted hover:text-sky-600 hover:border-sky-300 hover:bg-sky-50/50 text-[10px] font-bold rounded-md transition-all shadow-sm"
                      onClick={() => updateData('gapDays', preset.val)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-text-muted font-medium">
              <span>Planned: <strong className="text-text-primary font-mono">{totalFx} fx</strong></span>
              <span>Delivered: <strong className="text-text-primary font-mono">{doseDelivered.toFixed(1)} Gy</strong></span>
              <span>Fx / Week: <strong className="text-text-primary font-mono">{data.fxPerWeek}</strong></span>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Results & Compensation Strategies (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          
          {results ? (
            <>
              {/* Urgency & Loss Summary Banner */}
              <div className={`p-4 rounded-xl border ${results.urgency.bg} ${results.urgency.border} space-y-2`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border bg-white/60 ${results.urgency.color}`}>
                    {results.urgency.icon} {results.urgency.label}
                  </span>
                  <span className="text-xs font-mono font-bold text-text-primary">
                    Loss: {results.eqd2Loss.toFixed(2)} Gy EQD2 ({results.urgency.relPct}%)
                  </span>
                </div>

                <p className={`text-xs font-medium leading-relaxed ${results.urgency.color}`}>
                  {getUrgencyMessage(results.eqd2Loss, results.eqd2Total, results.extraFxA, data.dosePerFx)}
                </p>

                <div className="text-[11px] text-slate-600 pt-1 border-t border-black/5 flex items-center justify-between font-mono">
                  <span>Gap Start: Day ~{results.daysElapsedAtGapStart}</span>
                  <span>Tk Status: {results.tkReachedBeforeGap ? 'Tk Reached' : 'Pre-Tk'}</span>
                  <span>Effective Repop Days: {results.effectiveRepopDays}d</span>
                </div>
              </div>

              {/* Compensation Strategy Selector & Card */}
              <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] shadow-2xs overflow-hidden">
                <div className="flex border-b border-[var(--border-color)] bg-bg-secondary/50">
                  <button
                    onClick={() => setCompensationTab('A')}
                    className={`flex-1 py-3 text-xs font-bold transition border-b-2 ${
                      compensationTab === 'A'
                        ? 'border-sky-600 text-sky-700 bg-bg-primary'
                        : 'border-transparent text-text-muted hover:text-text-primary'
                    }`}
                  >
                    Strategy A: Extra Fx
                  </button>
                  <button
                    onClick={() => setCompensationTab('B')}
                    className={`flex-1 py-3 text-xs font-bold transition border-b-2 ${
                      compensationTab === 'B'
                        ? 'border-sky-600 text-sky-700 bg-bg-primary'
                        : 'border-transparent text-text-muted hover:text-text-primary'
                    }`}
                  >
                    Strategy B: Adjust d/fx
                  </button>
                  <button
                    onClick={() => setCompensationTab('C')}
                    className={`flex-1 py-3 text-xs font-bold transition border-b-2 ${
                      compensationTab === 'C'
                        ? 'border-sky-600 text-sky-700 bg-bg-primary'
                        : 'border-transparent text-text-muted hover:text-text-primary'
                    }`}
                  >
                    Strategy C: BID Days
                  </button>
                </div>

                <div className="p-4 space-y-4">
                  {/* Strategy A Content */}
                  {compensationTab === 'A' && (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600">
                        Deliver extra fractions at the original dose of <strong>{data.dosePerFx} Gy/fraction</strong>.
                      </p>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-sky-50/60 border border-sky-100 rounded-lg p-3 text-center">
                          <span className="text-xs font-bold uppercase text-sky-800 tracking-wider">Extra Fractions Needed</span>
                          <p className="text-2xl font-bold font-mono text-sky-900 mt-0.5">+{results.extraFxA} fx</p>
                          <p className="text-xs text-sky-700 font-mono mt-0.5">exact: {results.extraFxExact.toFixed(2)}</p>
                        </div>
                        <div className="bg-bg-secondary border border-[var(--border-color)] rounded-lg p-3 text-center">
                          <span className="text-xs font-bold uppercase text-text-muted tracking-wider">New Course Total</span>
                          <p className="text-2xl font-bold font-mono text-text-primary mt-0.5">{results.newTotalDoseA.toFixed(1)} Gy</p>
                          <p className="text-xs text-text-muted font-mono mt-0.5">{results.newTotalFxA} total fx</p>
                        </div>
                      </div>

                      {results.overCompensationGy > 0.01 && (
                        <p className="text-[11px] text-text-muted bg-bg-secondary p-2.5 rounded-lg border border-[var(--border-color)] leading-snug">
                          <strong>Over-compensation Note:</strong> Rounding up to {results.extraFxA} full fraction(s) delivers {results.actualStratAComp.toFixed(2)} Gy EQD2, over-compensating by +{results.overCompensationGy.toFixed(2)} Gy.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Strategy B Content */}
                  {compensationTab === 'B' && (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600">
                        Increase fraction dose for the remaining <strong>{results.fxRemaining} fractions</strong> to complete on schedule.
                      </p>

                      {results.fxRemaining > 0 && results.eqd2Loss > 0 ? (
                        <>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-sky-50/60 border border-sky-100 rounded-lg p-3 text-center">
                              <span className="text-xs font-bold uppercase text-sky-800 tracking-wider">New Dose / Fraction</span>
                              <p className="text-2xl font-bold font-mono text-sky-900 mt-0.5">{results.stratB_newDpf.toFixed(3)} Gy</p>
                              <p className="text-xs text-sky-700 font-mono mt-0.5">+{results.stratB_addPerFx.toFixed(3)} Gy/fx</p>
                            </div>
                            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-lg p-3 text-center">
                              <span className="text-xs font-bold uppercase text-text-muted tracking-wider">New Total Dose</span>
                              <p className="text-2xl font-bold font-mono text-text-primary mt-0.5">{results.stratB_newTotalDose.toFixed(1)} Gy</p>
                              <p className="text-xs text-text-muted font-mono mt-0.5">{totalFx} fx</p>
                            </div>
                          </div>

                          <div className={`p-2.5 rounded-lg border text-xs ${results.stratB_cordExceeds ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                            <strong>Spinal Cord Tolerance (α/β=2):</strong> EQD2₂ = {results.stratB_cordEQD2new.toFixed(1)} Gy 
                            {results.stratB_cordExceeds ? ' ⚠ Exceeds 45 Gy cord threshold!' : ' (within tolerance)'}
                          </div>
                        </>
                      ) : (
                        <p className="text-xs text-text-muted italic">No remaining fractions or no loss to compensate.</p>
                      )}
                    </div>
                  )}

                  {/* Strategy C Content */}
                  {compensationTab === 'C' && (
                    <div className="space-y-3">
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-xs space-y-1">
                        <p className="font-bold flex items-center gap-1">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          Mandatory Safety Requirement: ≥ 6 Hours Inter-Fraction Interval
                        </p>
                        <p className="text-[11px] text-amber-800 leading-relaxed">
                          Sublethal DNA repair requires at least 6 hours between BID fractions to prevent excessive late normal tissue damage (Thames 1985).
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <label className="text-xs font-semibold text-slate-600">Inter-fraction interval (h):</label>
                        <NumberInput
                          step="0.5"
                          min="6"
                          value={isNaN(data.bidInterval) ? '' : data.bidInterval}
                          onChange={e => updateData('bidInterval', e.target.value === '' ? NaN : parseFloat(e.target.value))}
                          className={`w-24 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold ${
                            data.bidInterval < 6 ? 'border-rose-400 bg-rose-50 text-rose-900' : 'border-[var(--border-color)]'
                          }`}
                        />
                      </div>

                      {results.bidIntervalOk ? (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-sky-50/60 border border-sky-100 rounded-lg p-3 text-center">
                            <span className="text-xs font-bold uppercase text-sky-800 tracking-wider">BID Days Needed</span>
                            <p className="text-2xl font-bold font-mono text-sky-900 mt-0.5">+{results.bidDaysNeeded} days</p>
                            <p className="text-xs text-sky-700 font-mono mt-0.5 font-sans">({results.bidExtraFx} extra fx)</p>
                          </div>
                          <div className="bg-bg-secondary border border-[var(--border-color)] rounded-lg p-3 text-center">
                            <span className="text-xs font-bold uppercase text-text-muted tracking-wider">New Total Dose</span>
                            <p className="text-2xl font-bold font-mono text-text-primary mt-0.5">{results.bidNewTotalDose.toFixed(1)} Gy</p>
                            <p className="text-xs text-text-muted font-mono mt-0.5">{totalFx + results.bidExtraFx} fx</p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-rose-600 font-semibold">
                          Interval must be ≥ 6.0 hours before scheduling BID treatments.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Dose Accumulation Chart */}
              <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Cumulative EQD2 Delivery (Planned vs. Actual Gap)
                </h3>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={results.chartData} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="day" fontSize={10} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis fontSize={10} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                        formatter={(val: number, name: string) => {
                          const labels: Record<string, string> = {
                             'ideal': 'Planned Course',
                             'actual': 'Uncompensated Gap',
                             'compA': 'Compensated (Strategy A)',
                             'compB': 'Compensated (Strategy B)',
                             'compC': 'Compensated (Strategy C)'
                          };
                          return [`${val.toFixed(1)} Gy`, labels[name] || name];
                        }}
                      />
                      <Line name="ideal" type="stepAfter" dataKey="ideal" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                      <Line name="actual" type="stepAfter" dataKey="actual" stroke="#f43f5e" strokeWidth={2} dot={false} />
                      {compensationTab === 'A' && <Line name="compA" type="stepAfter" dataKey="compA" stroke="#0ea5e9" strokeWidth={2} dot={false} />}
                      {compensationTab === 'B' && <Line name="compB" type="stepAfter" dataKey="compB" stroke="#0ea5e9" strokeWidth={2} dot={false} />}
                      {compensationTab === 'C' && <Line name="compC" type="stepAfter" dataKey="compC" stroke="#0ea5e9" strokeWidth={2} dot={false} />}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-8 text-center text-text-muted text-xs">
              Select a tumour site on the left to display compensation analysis.
            </div>
          )}

        </div>

      </div>

      {/* Quick Reference Sidebar */}
      <KeyFactsSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onOpen={() => setIsSidebarOpen(true)}
        data={SIDEBAR_DATA}
      />
    </div>
  );
};

export default EBRTGapPage;
