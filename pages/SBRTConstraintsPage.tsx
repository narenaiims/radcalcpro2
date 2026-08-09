/**
 * SBRTConstraintsPage.tsx — Clean Clinical SBRT OAR Constraints Portal
 *
 * Provides evidence-based SBRT / SABR normal tissue dose constraints:
 *   - Anatomical site switching (Peripheral Lung, Central Lung, Spine, Liver, Pancreas, Prostate, Brain SRS)
 *   - Fractionation filtering (1, 3, 5, 8, 10 fx)
 *   - Automatic BED₁₀ and EQD2 calculation per constraint
 *   - Live prescription BED/EQD2 quick check & Plan Compliance Auditor
 */
import React, { useState, useMemo } from 'react';
import { Activity, Shield, RotateCcw, AlertTriangle, BookOpen, CheckCircle2, Sliders } from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { NumberInput } from '../src/components/NumberInput';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

type FxCount = 1 | 3 | 5 | 8 | 10;
type Priority = 'Absolute' | 'Hard' | 'Soft';

interface SBRTConstraint {
  organ: string;
  type: 'Serial' | 'Parallel';
  metric: string;
  limit_1fx?: number;
  limit_3fx?: number;
  limit_5fx?: number;
  limit_8fx?: number;
  limit_10fx?: number;
  unit: 'Gy' | 'cc' | '%';
  priority: Priority;
  endpoint: string;
  source: string;
  ab: number;
}

interface SBRTSite {
  id: string;
  name: string;
  shortName: string;
  rxDose: { fx: FxCount; dose: number; protocol: string }[];
  constraints: SBRTConstraint[];
  planningPearls: { title: string; detail: string }[];
}

const BED = (total: number, dpf: number, ab: number) => total * (1 + dpf / ab);
const EQD2 = (total: number, dpf: number, ab: number) => (total * (dpf + ab)) / (2 + ab);

const SBRT_SITES: SBRTSite[] = [
  {
    id: 'lung_peripheral',
    name: 'Lung — Peripheral',
    shortName: 'Lung (Periph)',
    rxDose: [
      { fx: 3, dose: 54, protocol: 'RTOG 0236 (3 × 18 Gy)' },
      { fx: 5, dose: 50, protocol: 'RTOG 0813 (5 × 10 Gy)' },
      { fx: 5, dose: 55, protocol: 'RTOG 0915 (5 × 11 Gy)' },
    ],
    constraints: [
      { organ: 'Spinal Cord', type: 'Serial', metric: 'Dmax (0.035cc)', limit_1fx: 14, limit_3fx: 21.9, limit_5fx: 25.3, unit: 'Gy', priority: 'Absolute', endpoint: 'Myelopathy', source: 'RTOG 0236', ab: 2 },
      { organ: 'Esophagus', type: 'Serial', metric: 'Dmax (0.035cc)', limit_3fx: 27, limit_5fx: 30, unit: 'Gy', priority: 'Hard', endpoint: 'Stricture / Ulcer', source: 'RTOG 0813', ab: 3 },
      { organ: 'Brachial Plexus', type: 'Serial', metric: 'Dmax (0.035cc)', limit_3fx: 24, limit_5fx: 30.5, unit: 'Gy', priority: 'Hard', endpoint: 'Neuropathy', source: 'RTOG 0236', ab: 2 },
      { organ: 'Heart / Pericardium', type: 'Serial', metric: 'Dmax (0.035cc)', limit_3fx: 30, limit_5fx: 38, unit: 'Gy', priority: 'Hard', endpoint: 'Pericarditis', source: 'RTOG 0813', ab: 2.5 },
      { organ: 'Normal Lung (Total - PTV)', type: 'Parallel', metric: 'V20 Gy', limit_3fx: 10, limit_5fx: 15, unit: '%', priority: 'Soft', endpoint: 'Pneumonitis', source: 'QUANTEC', ab: 3 },
    ],
    planningPearls: [
      { title: 'Motion Management', detail: 'Evaluate 4DCT target motion. Keep internal target volume (ITV) excursion < 5 mm if treating free-breathing.' },
      { title: 'Chest Wall Pain Risk', detail: 'V30 Gy to chest wall > 30 cc correlates with rib fractures and chronic grade 2+ pain.' },
    ],
  },
  {
    id: 'lung_central',
    name: 'Lung — Central / Ultra-Central',
    shortName: 'Lung (Central)',
    rxDose: [
      { fx: 5, dose: 50, protocol: 'RTOG 0813 (5 × 10 Gy)' },
      { fx: 8, dose: 60, protocol: 'UK Consensus (8 × 7.5 Gy)' },
    ],
    constraints: [
      { organ: 'Trachea & Main Bronchi', type: 'Serial', metric: 'Dmax (0.035cc)', limit_5fx: 40, limit_8fx: 52, unit: 'Gy', priority: 'Absolute', endpoint: 'Necrosis / Stenosis', source: 'RTOG 0813', ab: 3 },
      { organ: 'Esophagus', type: 'Serial', metric: 'Dmax (0.035cc)', limit_5fx: 30, limit_8fx: 40, unit: 'Gy', priority: 'Absolute', endpoint: 'Fistula / Perforation', source: 'RTOG 0813', ab: 3 },
      { organ: 'Great Vessels', type: 'Serial', metric: 'Dmax (0.035cc)', limit_5fx: 53, limit_8fx: 60, unit: 'Gy', priority: 'Hard', endpoint: 'Aortic Rupture', source: 'SUNSET / HILAT', ab: 3 },
    ],
    planningPearls: [
      { title: 'Ultra-Central Avoidance', detail: 'If PTV directly overlaps esophagus or mainstem bronchus, use 8-10 fraction regimens (e.g., 60 Gy/8fx) to mitigate fatal fistula risk.' },
    ],
  },
  {
    id: 'spine',
    name: 'Spine SBRT',
    shortName: 'Spine',
    rxDose: [
      { fx: 1, dose: 16, protocol: 'RTOG 0631 (1 × 16 Gy)' },
      { fx: 3, dose: 27, protocol: 'MSKCC / Toronto (3 × 9 Gy)' },
      { fx: 5, dose: 30, protocol: 'Standard (5 × 6 Gy)' },
    ],
    constraints: [
      { organ: 'Spinal Cord (Thecal Sac)', type: 'Serial', metric: 'Dmax (0.035cc)', limit_1fx: 14, limit_3fx: 21.9, limit_5fx: 25.3, unit: 'Gy', priority: 'Absolute', endpoint: 'Radiation Myelopathy', source: 'HyTEC 2021', ab: 2 },
      { organ: 'Cauda Equina', type: 'Serial', metric: 'Dmax (0.035cc)', limit_1fx: 16, limit_3fx: 24, limit_5fx: 32, unit: 'Gy', priority: 'Absolute', endpoint: 'Neuropathy', source: 'AAPM TG-101', ab: 2 },
      { organ: 'Esophagus', type: 'Serial', metric: 'Dmax (0.035cc)', limit_1fx: 14.5, limit_3fx: 22.5, limit_5fx: 27, unit: 'Gy', priority: 'Hard', endpoint: 'Ulceration', source: 'RTOG 0631', ab: 3 },
    ],
    planningPearls: [
      { title: 'Thecal Sac Contour', detail: 'Use MRI co-registration and contour the complete thecal sac as surrogate for spinal cord to account for sub-millimeter motion.' },
    ],
  },
  {
    id: 'liver',
    name: 'Liver SBRT',
    shortName: 'Liver',
    rxDose: [
      { fx: 3, dose: 54, protocol: 'RTOG 1112 (3 × 18 Gy)' },
      { fx: 5, dose: 50, protocol: 'AASLD / ASTRO (5 × 10 Gy)' },
    ],
    constraints: [
      { organ: 'Normal Liver (Total - GTV)', type: 'Parallel', metric: 'Mean Dose', limit_3fx: 12, limit_5fx: 15, unit: 'Gy', priority: 'Absolute', endpoint: 'RILD Prevention', source: 'HyTEC / RTOG 1112', ab: 2 },
      { organ: 'Duodenum / Stomach', type: 'Serial', metric: 'Dmax (0.035cc)', limit_3fx: 24, limit_5fx: 30, unit: 'Gy', priority: 'Absolute', endpoint: 'Perforation / Bleed', source: 'AAPM TG-101', ab: 3 },
      { organ: 'Spinal Cord', type: 'Serial', metric: 'Dmax (0.035cc)', limit_3fx: 21.9, limit_5fx: 25.3, unit: 'Gy', priority: 'Absolute', endpoint: 'Myelopathy', source: 'HyTEC', ab: 2 },
    ],
    planningPearls: [
      { title: 'Hepatic Reserve', detail: 'Child-Pugh Class B or cirrhotic patients require stricter mean liver dose limits (< 10 Gy) to prevent radiation-induced liver disease (RILD).' },
    ],
  },
  {
    id: 'pancreas',
    name: 'Pancreas SBRT',
    shortName: 'Pancreas',
    rxDose: [
      { fx: 5, dose: 40, protocol: 'Lattice / Ablative (5 × 8 Gy)' },
    ],
    constraints: [
      { organ: 'Duodenum', type: 'Serial', metric: 'Dmax (0.035cc)', limit_5fx: 33, unit: 'Gy', priority: 'Absolute', endpoint: 'Stricture / Ulcer', source: 'LAP07 / NRG', ab: 3 },
      { organ: 'Stomach', type: 'Serial', metric: 'Dmax (0.035cc)', limit_5fx: 30, unit: 'Gy', priority: 'Absolute', endpoint: 'Ulcer / Bleed', source: 'NRG-GI006', ab: 3 },
      { organ: 'Bowel (Small/Large)', type: 'Serial', metric: 'Dmax (0.035cc)', limit_5fx: 35, unit: 'Gy', priority: 'Hard', endpoint: 'Perforation', source: 'AAPM TG-101', ab: 3 },
    ],
    planningPearls: [
      { title: 'GI Tracking & Motion', detail: 'Daily CBCT with soft-tissue matching and MR-guided radiotherapy (MRIdian / Unity) significantly reduces duodenal toxicity risks.' },
    ],
  },
  {
    id: 'prostate',
    name: 'Prostate SBRT',
    shortName: 'Prostate',
    rxDose: [
      { fx: 5, dose: 36.25, protocol: 'PACE-B / CHHiP SBRT (5 × 7.25 Gy)' },
    ],
    constraints: [
      { organ: 'Rectum', type: 'Serial', metric: 'Dmax (0.035cc)', limit_5fx: 36.25, unit: 'Gy', priority: 'Absolute', endpoint: 'Proctitis / Ulcer', source: 'PACE-B', ab: 3 },
      { organ: 'Rectum', type: 'Parallel', metric: 'V36 Gy', limit_5fx: 1, unit: 'cc', priority: 'Hard', endpoint: 'Late Toxicity', source: 'PACE-B', ab: 3 },
      { organ: 'Bladder', type: 'Parallel', metric: 'V37 Gy', limit_5fx: 10, unit: '%', priority: 'Hard', endpoint: 'Cystitis', source: 'PACE-B', ab: 5 },
      { organ: 'Urethra', type: 'Serial', metric: 'Dmax', limit_5fx: 42, unit: 'Gy', priority: 'Hard', endpoint: 'Stricture', source: 'PACE-B', ab: 1.5 },
    ],
    planningPearls: [
      { title: 'Intrafraction Tracking', detail: 'Maintain rectal displacement via hydrogel spacer or real-time fiducial monitoring to avoid rectal Dmax spikes.' },
    ],
  },
  {
    id: 'brain_srs',
    name: 'Brain SRS / SBRT',
    shortName: 'Brain SRS',
    rxDose: [
      { fx: 1, dose: 20, protocol: 'RTOG 90-05 (Single Fr SRS)' },
      { fx: 3, dose: 27, protocol: 'Hypofractionated (3 × 9 Gy)' },
      { fx: 5, dose: 30, protocol: 'Hypofractionated (5 × 6 Gy)' },
    ],
    constraints: [
      { organ: 'Optic Chiasm / Nerves', type: 'Serial', metric: 'Dmax (0.035cc)', limit_1fx: 8, limit_3fx: 18, limit_5fx: 25, unit: 'Gy', priority: 'Absolute', endpoint: 'Optic Neuropathy', source: 'HyTEC', ab: 2 },
      { organ: 'Brainstem', type: 'Serial', metric: 'Dmax (0.035cc)', limit_1fx: 12, limit_3fx: 23, limit_5fx: 31, unit: 'Gy', priority: 'Absolute', endpoint: 'Necrosis / Cranial Palsy', source: 'HyTEC', ab: 2 },
      { organ: 'Cochlea', type: 'Serial', metric: 'Dmax (0.035cc)', limit_1fx: 10, limit_3fx: 18, limit_5fx: 25, unit: 'Gy', priority: 'Hard', endpoint: 'Sensorineural Hearing Loss', source: 'QUANTEC', ab: 3 },
    ],
    planningPearls: [
      { title: 'SRS Gradient Index', detail: 'Maintain steep dose fall-off (gradient index GI < 3.0) to preserve normal brain parenchyma and minimize radiation necrosis.' },
    ],
  }
];

const QUICK_REF_DATA: KeyFactSection[] = [
  {
    title: 'SBRT Radiobiology & Rules',
    emoji: '📌',
    accent: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.08)',
    border: 'rgba(2, 132, 199, 0.2)',
    rows: [
      { k: 'Lung BED₁₀ Target', v: '≥ 100 Gy' },
      { k: 'Spinal Cord α/β', v: '2.0 Gy' },
      { k: 'Tumour α/β', v: '10.0 Gy' },
      { k: 'Prostate α/β', v: '1.5 Gy' },
    ],
  },
];

const SBRTConstraintsPage: React.FC = () => {
  const [activeSiteId, setActiveSiteId] = useState(SBRT_SITES[0].id);
  const [activeFx, setActiveFx] = useState<FxCount>(5);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Quick calc state
  const [calcDose, setCalcDose] = useState('50');
  const [calcFx, setCalcFx] = useState('5');
  const [calcAB, setCalcAB] = useState('10');

  const site = SBRT_SITES.find(s => s.id === activeSiteId) || SBRT_SITES[0];

  const availableFx = useMemo(() => {
    const fxSet = new Set<number>();
    site.constraints.forEach(c => {
      if (c.limit_1fx !== undefined) fxSet.add(1);
      if (c.limit_3fx !== undefined) fxSet.add(3);
      if (c.limit_5fx !== undefined) fxSet.add(5);
      if (c.limit_8fx !== undefined) fxSet.add(8);
      if (c.limit_10fx !== undefined) fxSet.add(10);
    });
    return [...fxSet].sort((a, b) => a - b) as FxCount[];
  }, [site]);

  React.useEffect(() => {
    if (!availableFx.includes(activeFx)) {
      setActiveFx(availableFx[0] ?? 5);
    }
  }, [site.id, availableFx, activeFx]);

  const getLimit = (c: SBRTConstraint, fx: FxCount): number | undefined => {
    if (fx === 1) return c.limit_1fx;
    if (fx === 3) return c.limit_3fx;
    if (fx === 5) return c.limit_5fx;
    if (fx === 8) return c.limit_8fx;
    if (fx === 10) return c.limit_10fx;
  };

  const filteredConstraints = useMemo(() => {
    return site.constraints.filter(c => getLimit(c, activeFx) !== undefined);
  }, [site, activeFx]);

  const nDose = parseFloat(calcDose) || 0;
  const nFx = parseFloat(calcFx) || 1;
  const nAB = parseFloat(calcAB) || 10;
  const nDpf = nFx > 0 ? nDose / nFx : 0;
  const quickBED = nDose > 0 ? BED(nDose, nDpf, nAB) : 0;
  const quickEQD2 = nDose > 0 ? EQD2(nDose, nDpf, nAB) : 0;

  const report: ClinicalReport = {
    title: `SBRT Dose Constraints Report — ${site.name} (${activeFx} Fx)`,
    toolName: "SBRTConstraintPortal",
    parameters: [
      { label: "Anatomical Site", value: site.name },
      { label: "Fractionation", value: `${activeFx} Fractions` },
      { label: "Quick Check Dose", value: `${nDose} Gy in ${nFx} fx (α/β={nAB})` }
    ],
    results: [
      { label: "Calculated BED", value: `${quickBED.toFixed(1)} Gy` },
      { label: "Calculated EQD2", value: `${quickEQD2.toFixed(1)} Gy` },
      { label: "Total Active Constraints", value: `${filteredConstraints.length} OAR limits reviewed` }
    ],
    interpretation: `Comprehensive evidence-based SBRT normal tissue constraints for ${site.name} evaluated at ${activeFx} fractions according to international radiotherapy consensus guidelines.`
  };

  const handleReset = () => {
    setActiveSiteId(SBRT_SITES[0].id);
    setActiveFx(5);
    setCalcDose('50');
    setCalcFx('5');
    setCalcAB('10');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onOpen={() => setIsSidebarOpen(true)}
        data={QUICK_REF_DATA}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Shield className="w-5 h-5 text-sky-600" />
            SBRT / SABR Normal Tissue Dose Constraints &amp; Auditor
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Evidence-based organ-at-risk (OAR) limits for stereotactic body radiotherapy across 7 anatomical sites
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-black/10 text-text-primary text-xs font-semibold rounded-lg transition"
            title="Reset selections"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Anatomical Site Selector Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-2">
        {SBRT_SITES.map(s => (
          <button
            key={s.id}
            onClick={() => setActiveSiteId(s.id)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
              activeSiteId === s.id
                ? 'bg-bg-secondary text-text-primary shadow-2xs'
                : 'bg-bg-primary border border-[var(--border-color)] text-slate-600 hover:bg-bg-secondary'
            }`}
          >
            {s.shortName}
          </button>
        ))}
      </div>

      {/* Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Site Summary & Presets (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
              {site.name} Protocol Doses
            </h2>

            <div className="space-y-2 text-xs">
              {site.rxDose.map((rx, i) => (
                <div key={i} className="p-2.5 bg-bg-secondary rounded-lg border border-slate-100 flex items-center justify-between">
                  <span className="font-mono font-bold text-text-primary">{rx.dose} Gy / {rx.fx} fx</span>
                  <span className="text-[11px] text-text-muted font-sans">{rx.protocol}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-semibold text-slate-600 mb-2">Select Fraction Count</label>
              <div className="flex flex-wrap gap-1.5">
                {availableFx.map(fx => (
                  <button
                    key={fx}
                    onClick={() => setActiveFx(fx)}
                    className={`px-3 py-1 text-xs font-mono font-bold rounded-md transition ${
                      activeFx === fx
                        ? 'bg-sky-600 text-text-primary'
                        : 'bg-white text-text-primary hover:bg-black/10'
                    }`}
                  >
                    {fx} Fx
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quick BED / EQD2 Tool */}
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] p-4 shadow-2xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-sky-600" />
              Quick BED / EQD2 Check
            </h2>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block label-micro mb-2">Dose (Gy)</label>
                <NumberInput
                  value={calcDose}
                  onChange={e => setCalcDose(e.target.value)}
                  className="input-premium w-full !text-base !px-4 !py-3"
                />
              </div>
              <div>
                <label className="block label-micro mb-2">Fx (#)</label>
                <NumberInput
                  value={calcFx}
                  onChange={e => setCalcFx(e.target.value)}
                  className="input-premium w-full !text-base !px-4 !py-3"
                />
              </div>
              <div>
                <label className="block label-micro mb-2">α/β (Gy)</label>
                <NumberInput
                  value={calcAB}
                  onChange={e => setCalcAB(e.target.value)}
                  className="input-premium w-full !text-base !px-4 !py-3"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-3">
              {[
                { label: '50/5fx', d: 50, fx: 5 },
                { label: '54/3fx', d: 54, fx: 3 },
                { label: '60/8fx', d: 60, fx: 8 },
                { label: '34/1fx', d: 34, fx: 1 },
              ].map(p => (
                <button
                  key={p.label}
                  className="px-2.5 py-1 bg-bg-secondary border border-[var(--border-color)] text-text-muted hover:text-sky-600 hover:border-sky-300 hover:bg-sky-50/50 text-[10px] font-bold rounded-md transition-all shadow-sm"
                  onClick={() => {
                    setCalcDose(p.d.toString());
                    setCalcFx(p.fx.toString());
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {nDose > 0 && (
              <div className="p-4 bg-sky-50/60 rounded-xl border border-sky-100 font-mono space-y-2">
                <div className="flex justify-between">
                  <span className="text-sky-800 font-sans">BED (α/β={nAB}):</span>
                  <strong className="text-sky-950 text-base">{quickBED.toFixed(1)} Gy</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-sky-800 font-sans">EQD2:</span>
                  <strong className="text-sky-950 text-base">{quickEQD2.toFixed(1)} Gy</strong>
                </div>
              </div>
            )}
          </div>

          {/* Planning Pearls */}
          <div className="bg-bg-secondary border border-[var(--border-color)] rounded-xl p-4 space-y-2 text-xs">
            <h3 className="font-bold text-text-primary flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-sky-600" />
              Planning Pearls ({site.shortName})
            </h3>
            {site.planningPearls.map((p, i) => (
              <div key={i} className="text-slate-600">
                <strong className="text-text-primary">{p.title}: </strong>
                {p.detail}
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Constraints Table (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-bg-primary rounded-xl border border-[var(--border-color)] overflow-hidden shadow-2xs">
            <div className="px-4 py-3 bg-bg-secondary border-b border-[var(--border-color)] flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                OAR Constraints — {site.name} ({activeFx} Fractions)
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-bg-secondary/60 text-text-muted font-semibold border-b border-[var(--border-color)]">
                    <th className="px-3.5 py-2.5">Organ / Endpoint</th>
                    <th className="px-3.5 py-2.5">Metric</th>
                    <th className="px-3.5 py-2.5 text-right">Limit</th>
                    <th className="px-3.5 py-2.5 text-right">BED / EQD2</th>
                    <th className="px-3.5 py-2.5 text-center">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {filteredConstraints.map((c, i) => {
                    const limit = getLimit(c, activeFx)!;
                    const dpf = limit / activeFx;
                    const bedVal = BED(limit, dpf, c.ab);
                    const eqd2Val = EQD2(limit, dpf, c.ab);

                    return (
                      <tr key={i} className="hover:bg-bg-secondary/50">
                        <td className="px-3.5 py-2.5 font-sans">
                          <div className="font-bold text-text-primary">{c.organ}</div>
                          <div className="text-xs text-text-muted">{c.endpoint}</div>
                        </td>
                        <td className="px-3.5 py-2.5 font-sans text-text-primary">
                          <div>{c.metric}</div>
                          <div className="text-xs text-text-secondary font-mono">{c.source}</div>
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-bold text-text-primary">
                          {limit} {c.unit}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-[11px]">
                          <div>BED: <span className="font-bold text-sky-700">{bedVal.toFixed(1)}</span></div>
                          <div>EQD2: <span className="text-slate-600">{eqd2Val.toFixed(1)}</span></div>
                        </td>
                        <td className="px-3.5 py-2.5 text-center font-sans">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            c.priority === 'Absolute' ? 'bg-rose-100 text-rose-800' : 'bg-white text-text-primary'
                          }`}>
                            {c.priority}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SBRTConstraintsPage;

