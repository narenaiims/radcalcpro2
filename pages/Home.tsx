import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES, GROUPS } from '../components/Header';
import { incrementVisitCount } from '@/src/services/pwaService';
import TiltCard from '../src/components/TiltCard';

// ── Types ─────────────────────────────────────────────────────────────────
interface RecentItem {
  path: string;
  label: string;
  summary: string;
}

// ── Recent-session detector ───────────────────────────────────────────────
function getRecentSessions(): RecentItem[] {
  const checks: { key: string; path: string; label: string; summarise: (d: Record<string, string>) => string }[] = [
    {
      key: 'radonco_eqd2_state_v2',
      path: '/eqd2',
      label: 'BED / EQD2',
      summarise: d => {
        const td = (parseFloat(d.dosePerFx) || 0) * (parseFloat(d.fractions) || 0);
        const ab = parseFloat(d.alphaBeta) || 10;
        const dpf = parseFloat(d.dosePerFx) || 0;
        const bed = td * (1 + dpf / ab);
        const eqd2 = ab > 0 ? bed / (1 + 2 / ab) : 0;
        return `${td.toFixed(1)} Gy → EQD2 ${eqd2.toFixed(1)} Gy (α/β=${ab})`;
      },
    },
    {
      key: 'radonco_brachy_state_v3',
      path: '/hdr-brachy',
      label: 'HDR Brachytherapy',
      summarise: d => `${d.activeLabel || 'Cervix'} · Target ${d.activeTarget || '85'} Gy EQD2`,
    },
    {
      key: 'radonco_gap_state_v2',
      path: '/ebrt-gap',
      label: 'EBRT Gap (LQ)',
      summarise: d => `${d.daysOfGap || '?'} day gap · ${d.tumourSite || ''}`,
    },
    {
      key: 'radonco_frac_adjust_state_v2',
      path: '/frac-adjust',
      label: 'Fractionation Adjust',
      summarise: d => `${d.newFractions || '?'} fx plan`,
    },
    {
      key: 'radonco_bed_eqd2_state_v2',
      path: '/bed-eqd2',
      label: 'BED ↔ EQD2 Convert',
      summarise: d => {
        const val = parseFloat(d.input) || 0;
        const ab = parseFloat(d.ab) || 10;
        const isBtoE = d.mode === 'BED_TO_EQD2';
        const res = isBtoE ? val / (1 + 2 / ab) : val * (1 + 2 / ab);
        return isBtoE
          ? `BED ${val.toFixed(1)} → EQD2 ${res.toFixed(1)} (α/β=${ab})`
          : `EQD2 ${val.toFixed(1)} → BED ${res.toFixed(1)} (α/β=${ab})`;
      },
    },
    {
      key: 'radonco_units_state_v2',
      path: '/radiation-units',
      label: 'Radiation Units',
      summarise: d => `${d.convValue || '0'} ${d.fromUnit || ''} → ${d.toUnit || ''}`,
    },
  ];
  const results: RecentItem[] = [];
  checks.forEach(c => {
    try {
      const raw = localStorage.getItem(c.key);
      if (raw) {
        results.push({ path: c.path, label: c.label, summary: c.summarise(JSON.parse(raw)) });
      }
    } catch {
      /* ignore corrupt storage */
    }
  });
  return results;
}

// ── Group metadata ────────────────────────────────────────────────────────
const GROUP_META: Record<string, { color: string; dot: string; desc: string }> = {
  Calculators: {
    color: 'text-sky-800',
    dot: 'bg-sky-600',
    desc: 'LQ-model radiobiology calculators',
  },
  Planning: {
    color: 'text-rose-800',
    dot: 'bg-rose-600',
    desc: 'Planning constraints and atlas',
  },
  Brachytherapy: {
    color: 'text-amber-800',
    dot: 'bg-amber-600',
    desc: 'Brachytherapy dosimetry and reference',
  },
  Reference: {
    color: 'text-emerald-800',
    dot: 'bg-emerald-600',
    desc: 'QUANTEC / GEC-ESTRO / RTOG constraints',
  },
  Education: {
    color: 'text-violet-800',
    dot: 'bg-violet-600',
    desc: 'Radiobiology, history, units',
  },
};

// ── Route descriptions (supplementary to label) ───────────────────────────
const ROUTE_HINTS: Record<string, string> = {
  '/eqd2': 'BED = D·(1+d/α/β)  EQD2 = BED/(1+2/α/β)',
  '/bed-eqd2': 'Direct BED ↔ EQD2 interconversion',
  '/frac-adjust': 'Iso-effective schedule conversion',
  '/hdr-brachy': 'GEC-ESTRO cervix · vaginal vault · prostate boost',
  '/ebrt-gap': 'LQ repopulation model  Tk=28d, Tp=3d',
  '/tdf': 'Time-Dose-Fractionation (Orton & Ellis)',
  '/reirradiation': 'Cumulative BED with time-recovery (Dale model)',
  '/ntcp': 'Normal Tissue Complication Probability (LKB model)',
  '/tcp': 'Tumour Control Probability (Poisson model)',
  '/ldr-brachy': 'LDR Brachytherapy BED with repair kinetics',
  '/isoeffect-chart': 'Interactive fractionation isoeffect visualiser',
  '/repair-kinetics': 'Sublethal damage repair kinetics visualiser',
  '/oerletrbe': 'Oxygen Enhancement Ratio · Linear Energy Transfer · RBE',
  '/oar-limits': 'QUANTEC 2010 · SBRT constraints · DVH metrics',
  '/pediatric-constraints': 'Age-stratified OAR limits · PENTEC · COG',
  '/pediatric-scaling': 'BSA · Weight · Age-based pediatric dose scaling',
  '/cervix-dosimeter': 'Combined EBRT + Brachytherapy EQD2 tracker',
  '/clinical-trials': 'Landmark RT trials · RTOG · EORTC · NCI',
  '/toxicity-grading': 'RTOG v2.0 · CTCAE v5.0 · Management ladder',
  '/dose-rate-comparison': 'LDR · HDR · PDR · Radiobiology · BED Calc',
  '/cervix-brachytherapy': 'Applicator selection · Dosimetry · GEC-ESTRO · Insertion workflow',
  '/adaptive-rt': 'Online vs Offline ART · Modalities · Clinical Indications',
  '/contouring-atlas': 'H&N · Pelvis · Thorax · Nodal Stations · Error Atlas',
  '/sbrt': 'RTOG 0236/0813 · PACE-B · SMART · Sahgal · OAR constraints',
  '/guidelines': 'SVC syndrome · MSCC · pericardial effusion · SVCO',
  '/dose-exposures': 'Imaging dose reference · LNT/BEIR VII risk models',
  '/radiation-units': 'Gy · Sv · Bq · Ci · R — SI & legacy conversions',
  '/radioactive-sources': 'Co-60 · Ir-192 · I-125 · Lu-177 · Ra-223 · EBRT vs Brachy sources',
  '/radioiodine-i131': 'Thyroid cancer · Graves disease · Hyperthyroidism · Dose calculations',
  '/icru': 'ICRU 50/62/83/91 · GTV/CTV/PTV · D50%/D2%/D98% · Reporting standards',
  '/ionizing-radiation': 'Deterministic & Stochastic effects · 5 Rs of Radiobiology · Modifiers',
  '/radiation-mechanism': 'Photoelectric · Compton · Pair Production · DNA Damage',
  '/cell-survival': 'LQ Model · 5 Rs · Fractionation · Alpha/Beta',
  '/proton-therapy': 'Bragg Peak · RBE 1.1 · SOBP · Range Uncertainty',
  '/radiation-history': 'Röntgen 1895 → IMRT → MRgRT → AI-adaptive',
  '/about': 'Developer info · ecosystem · feedback',
};

const GROUP_KEYS = Object.keys(GROUPS);

const ChevronRight = () => (
  <svg className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-600 transition-colors flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
  </svg>
);

// ── Home ──────────────────────────────────────────────────────────────────
const Home: React.FC = () => {
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>('All');
  const [filterQuery, setFilterQuery] = useState<string>('');

  useEffect(() => {
    incrementVisitCount();
    setRecent(getRecentSessions());
  }, []);

  const groupedSections = useMemo(() => {
    const q = filterQuery.toLowerCase().trim();
    return GROUP_KEYS.filter(g => selectedGroup === 'All' || selectedGroup === g)
      .map(group => ({
        group,
        routes: ROUTES.filter(r => {
          if (r.group !== group) return false;
          if (!q) return true;
          return (
            r.label.toLowerCase().includes(q) ||
            r.group.toLowerCase().includes(q) ||
            r.keywords.some(k => k.toLowerCase().includes(q))
          );
        }),
      }))
      .filter(section => section.routes.length > 0);
  }, [selectedGroup, filterQuery]);

  return (
    <div className="space-y-6 pb-8 fade-in">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="border-b border-slate-200 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Radiation Oncology Clinical Portal
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              LQ radiobiology calculators, QUANTEC/HyTEC OAR constraints &amp; contouring atlas
            </p>
          </div>
          <span className="inline-flex items-center self-start sm:self-auto px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 font-mono text-[11px] font-semibold">
            {ROUTES.length} Verified Tools
          </span>
        </div>

        {/* Quick Filter Input */}
        <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Filter by keyword (e.g., EQD2, QUANTEC, Cervix, SBRT)..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="w-full pl-9 pr-14 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-500/20 transition-colors"
            />
            <svg className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {filterQuery && (
              <button
                onClick={() => setFilterQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-900 text-xs font-semibold"
              >
                Clear
              </button>
            )}
          </div>

          {/* Group Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
            {['All', ...GROUP_KEYS].map(g => (
              <button
                key={g}
                onClick={() => setSelectedGroup(g)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors border ${
                  selectedGroup === g
                    ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Recent sessions ───────────────────────────────────────────── */}
      {recent.length > 0 && !filterQuery && selectedGroup === 'All' && (
        <TiltCard className="rounded-xl shadow-xs" maxTilt={2.5}>
          <section className="bg-sky-50 border border-sky-200 rounded-xl p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-900 mb-2 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-600" />
              Recent Clinical Calculations
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {recent.map(r => (
                <Link
                  key={r.path}
                  to={r.path}
                  className="flex items-center justify-between p-2.5 bg-white border border-sky-200 rounded-lg hover:border-sky-400 transition-colors shadow-2xs group"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-semibold text-slate-900 leading-snug group-hover:text-sky-700">{r.label}</p>
                    <p className="text-[11px] text-slate-600 font-mono truncate">{r.summary}</p>
                  </div>
                  <span className="text-xs font-semibold text-sky-700 shrink-0">Resume →</span>
                </Link>
              ))}
            </div>
          </section>
        </TiltCard>
      )}

      {/* ── Tool grid ─────────────────────────────────────────────────── */}
      <div className="space-y-6">
        {groupedSections.map(({ group, routes: groupRoutes }) => {
          const meta = GROUP_META[group];
          return (
            <section key={group} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                  <h2 className={`text-xs font-bold uppercase tracking-wider ${meta.color}`}>
                    {group}
                  </h2>
                </div>
                <span className="text-[11px] text-slate-600 font-medium">{meta.desc}</span>
              </div>

              <TiltCard className="rounded-xl shadow-xs" maxTilt={2}>
                <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                  {groupRoutes.map(r => {
                    const Icon = r.icon;
                    return (
                      <Link
                        key={r.path}
                        to={r.path}
                        className="flex items-center gap-3 px-3.5 py-3 hover:bg-slate-50 transition-colors group"
                      >
                        <div className="p-2 rounded-lg bg-slate-100 text-slate-700 group-hover:bg-sky-50 group-hover:text-sky-700 transition-colors shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 leading-tight group-hover:text-sky-700 transition-colors">
                            {r.label}
                          </p>
                          <p className="text-[11px] text-slate-600 truncate mt-0.5">
                            {ROUTE_HINTS[r.path] || r.keywords.join(' · ')}
                          </p>
                        </div>

                        <ChevronRight />
                      </Link>
                    );
                  })}
                </div>
              </TiltCard>
            </section>
          );
        })}

        {groupedSections.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
            <p className="text-sm text-slate-600 font-medium">No clinical tools match your search criteria.</p>
            <button
              onClick={() => { setFilterQuery(''); setSelectedGroup('All'); }}
              className="mt-2 text-xs font-semibold text-sky-700 hover:underline"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* ── Clinical Verification Footer Notice ───────────────────────── */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700 leading-relaxed">
        <p className="font-semibold text-slate-900 flex items-center gap-1.5 mb-1">
          <span>⚕</span> Evidence-Based Verification Notice
        </p>
        Calculations are based on Linear-Quadratic (LQ) radiobiology models, QUANTEC/HyTEC published constraints, and GEC-ESTRO EMBRACE protocols. All output parameters should be independently reviewed against institutional treatment planning guidelines by a certified Radiation Oncologist or Medical Physicist prior to patient treatment.
      </div>
    </div>
  );
};

export default Home;