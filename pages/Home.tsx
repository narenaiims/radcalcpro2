import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES, GROUPS } from '../components/Header';
import { Download, X, Share2 } from 'lucide-react';
import { getDeferredPrompt, installPWA, incrementVisitCount } from '@/src/services/pwaService';
import TiltCard from '../src/components/TiltCard';

// ── Types ─────────────────────────────────────────────────────────────────
interface RecentItem {
  path: string;
  label: string;
  summary: string;
}

// ── Recent-session detector ───────────────────────────────────────────────
function getRecentSessions(): RecentItem[] {
  const checks: { key: string; path: string; label: string; summarise: (d: any) => string }[] = [
    {
      key: 'radonco_eqd2_state_v2', path: '/eqd2', label: 'BED / EQD2',
      summarise: d => {
        const td = (parseFloat(d.dosePerFx) || 0) * (parseFloat(d.fractions) || 0);
        const ab = parseFloat(d.alphaBeta) || 10;
        const dpf = parseFloat(d.dosePerFx) || 0;
        const bed = td * (1 + dpf / ab);
        const eqd2 = ab > 0 ? bed / (1 + 2 / ab) : 0;
        return `${td.toFixed(1)} Gy → EQD2 ${eqd2.toFixed(1)} Gy (α/β=${ab})`;
      }
    },
    {
      key: 'radonco_brachy_state_v3', path: '/hdr-brachy', label: 'HDR Brachytherapy',
      summarise: d => `${d.activeLabel || 'Cervix'} · Target ${d.activeTarget || '85'} Gy EQD2`
    },
    {
      key: 'radonco_gap_state_v2', path: '/ebrt-gap', label: 'EBRT Gap (LQ)',
      summarise: d => `${d.daysOfGap || '?'} day gap · ${d.tumourSite || ''}`
    },
    {
      key: 'radonco_frac_adjust_state_v2', path: '/frac-adjust', label: 'Fractionation Adjust',
      summarise: d => `${d.newFractions || '?'} fx plan`
    },
    {
      key: 'radonco_bed_eqd2_state_v2', path: '/bed-eqd2', label: 'BED ↔ EQD2 Convert',
      summarise: d => {
        const val = parseFloat(d.input) || 0;
        const ab = parseFloat(d.ab) || 10;
        const isBtoE = d.mode === 'BED_TO_EQD2';
        const res = isBtoE ? val / (1 + 2 / ab) : val * (1 + 2 / ab);
        return isBtoE 
          ? `BED ${val.toFixed(1)} → EQD2 ${res.toFixed(1)} (α/β=${ab})`
          : `EQD2 ${val.toFixed(1)} → BED ${res.toFixed(1)} (α/β=${ab})`;
      }
    },
    {
      key: 'radonco_units_state_v2', path: '/radiation-units', label: 'Radiation Units',
      summarise: d => `${d.convValue || '0'} ${d.fromUnit || ''} → ${d.toUnit || ''}`
    }
  ];
  const results: RecentItem[] = [];
  checks.forEach(c => {
    try {
      const raw = localStorage.getItem(c.key);
      if (raw) {
        const d = JSON.parse(raw);
        results.push({ path: c.path, label: c.label, summary: c.summarise(d) });
      }
    } catch { /* ignore */ }
  });
  return results;
}

// ── Group metadata ────────────────────────────────────────────────────────
const GROUP_META: Record<string, { color: string; dot: string; desc: string }> = {
  Calculators: {
    color: 'text-blue-700',
    dot: 'bg-blue-600',
    desc: 'LQ-model radiobiology calculators',
  },
  Planning: {
    color: 'text-rose-700',
    dot: 'bg-rose-600',
    desc: 'Planning constraints and atlas',
  },
  Brachytherapy: {
    color: 'text-amber-700',
    dot: 'bg-amber-600',
    desc: 'Brachytherapy dosimetry and reference',
  },
  Reference: {
    color: 'text-teal-700',
    dot: 'bg-teal-600',
    desc: 'QUANTEC / GEC-ESTRO / RTOG constraints',
  },
  Education: {
    color: 'text-slate-600',
    dot: 'bg-bg-secondary0',
    desc: 'Radiobiology, history, units',
  },
};

// ── Route descriptions (supplementary to label) ───────────────────────────
const ROUTE_HINTS: Record<string, string> = {
  '/eqd2':             'BED = D·(1+d/α/β)  EQD2 = BED/(1+2/α/β)',
  '/bed-eqd2':         'Direct BED ↔ EQD2 interconversion',
  '/frac-adjust':      'Iso-effective schedule conversion',
  '/hdr-brachy':       'GEC-ESTRO cervix · vaginal vault · prostate boost',
  '/ebrt-gap':         'LQ repopulation model  Tk=28d, Tp=3d',
  '/tdf':              'Time-Dose-Fractionation (Orton & Ellis)',
  '/reirradiation':    'Cumulative BED with time-recovery (Dale model)',
  '/ntcp':             'Normal Tissue Complication Probability (LKB model)',
  '/tcp':              'Tumour Control Probability (Poisson model)',
  '/ldr-brachy':       'LDR Brachytherapy BED with repair kinetics',
  '/isoeffect-chart':  'Interactive fractionation isoeffect visualiser',
  '/repair-kinetics':  'Sublethal damage repair kinetics visualiser',
  '/oerletrbe':        'Oxygen Enhancement Ratio · Linear Energy Transfer · RBE',
  '/oar-limits':       'QUANTEC 2010 · SBRT constraints · DVH metrics',
  '/pediatric-constraints': 'Age-stratified OAR limits · PENTEC · COG',
  '/pediatric-scaling':     'BSA · Weight · Age-based pediatric dose scaling',
  '/cervix-dosimeter':      'Combined EBRT + Brachytherapy EQD2 tracker',
  '/clinical-trials':      'Landmark RT trials · RTOG · EORTC · NCI',
  '/toxicity-grading':     'RTOG v2.0 · CTCAE v5.0 · Management ladder',
  '/dose-rate-comparison': 'LDR · HDR · PDR · Radiobiology · BED Calc',
  '/cervix-brachytherapy': 'Applicator selection · Dosimetry · GEC-ESTRO · Insertion workflow',
  '/adaptive-rt':          'Online vs Offline ART · Modalities · Clinical Indications',
  '/contouring-atlas':     'H&N · Pelvis · Thorax · Nodal Stations · Error Atlas',
  '/sbrt':             'RTOG 0236/0813 · PACE-B · SMART · Sahgal · OAR constraints',
  '/guidelines':       'SVC syndrome · MSCC · pericardial effusion · SVCO',
  '/dose-exposures':   'Imaging dose reference · LNT/BEIR VII risk models',
  '/radiation-units':  'Gy · Sv · Bq · Ci · R — SI & legacy conversions',
  '/radioactive-sources': 'Co-60 · Ir-192 · I-125 · Lu-177 · Ra-223 · EBRT vs Brachy sources',
  '/radioiodine-i131': 'Thyroid cancer · Graves disease · Hyperthyroidism · Dose calculations',
  '/icru':             'ICRU 50/62/83/91 · GTV/CTV/PTV · D50%/D2%/D98% · Reporting standards',
  '/ionizing-radiation': 'Deterministic & Stochastic effects · 5 Rs of Radiobiology · Modifiers',
  '/radiation-mechanism': 'Photoelectric · Compton · Pair Production · DNA Damage',
  '/cell-survival':       'LQ Model · 5 Rs · Fractionation · Alpha/Beta',
  '/proton-therapy':      'Bragg Peak · RBE 1.1 · SOBP · Range Uncertainty',
  '/radiation-history':'Röntgen 1895 → IMRT → MRgRT → AI-adaptive',
  '/about':            'Developer info · ecosystem · feedback',
};

// ── Inline SVG arrows ─────────────────────────────────────────────────────
const ChevronRight = () => (
  <svg className="w-3.5 h-3.5 text-text-secondary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
  </svg>
);

// ── Home ──────────────────────────────────────────────────────────────────
const Home: React.FC = () => {
  const [recent, setRecent] = React.useState<RecentItem[]>([]);
  const [selectedGroup, setSelectedGroup] = React.useState<string>('All');
  const [filterQuery, setFilterQuery] = React.useState<string>('');

  React.useEffect(() => {
    incrementVisitCount();
    setRecent(getRecentSessions());
  }, []);

  const filteredRoutes = React.useMemo(() => {
    return ROUTES.filter(r => {
      const matchesGroup = selectedGroup === 'All' || r.group === selectedGroup;
      const q = filterQuery.toLowerCase().trim();
      const matchesQuery = !q || r.label.toLowerCase().includes(q) || r.group.toLowerCase().includes(q) || r.keywords.some(k => k.toLowerCase().includes(q));
      return matchesGroup && matchesQuery;
    });
  }, [selectedGroup, filterQuery]);

  return (
    <div className="space-y-6 pb-8">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="border-b border-[var(--border-color)] pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-text-primary">
              Radiation Oncology Clinical Portal
            </h1>
            <p className="text-xs text-text-muted mt-0.5">
              LQ radiobiology calculators, QUANTEC/HyTEC OAR constraints &amp; contouring atlas
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-text-secondary font-medium">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white text-slate-600 font-mono text-[11px]">
              35+ Verified Tools
            </span>
          </div>
        </div>

        {/* Quick Filter Input */}
        <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Filter by keyword (e.g., EQD2, QUANTEC, Cervix, SBRT)..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-bg-primary border border-[var(--border-color)] rounded-lg text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all"
            />
            <svg className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {filterQuery && (
              <button onClick={() => setFilterQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-slate-600 text-xs">
                Clear
              </button>
            )}
          </div>

          {/* Group Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
            {['All', ...Object.keys(GROUPS)].map(g => (
              <button
                key={g}
                onClick={() => setSelectedGroup(g)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedGroup === g
                    ? 'bg-bg-secondary text-text-primary shadow-sm'
                    : 'bg-bg-primary text-slate-600 hover:bg-white border border-[var(--border-color)]'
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
        <TiltCard className="rounded-xl shadow-xs">
          <section className="bg-sky-50/50 border border-sky-100 rounded-xl p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-900 mb-2 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
              Recent Clinical Calculations
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {recent.map(r => (
                <Link
                  key={r.path}
                  to={r.path}
                  className="flex items-center justify-between p-2.5 bg-bg-primary border border-sky-100 rounded-lg hover:border-sky-300 transition-all shadow-2xs group"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-semibold text-text-primary leading-snug group-hover:text-sky-600">{r.label}</p>
                    <p className="text-[11px] text-text-muted font-mono truncate">{r.summary}</p>
                  </div>
                  <span className="text-xs font-medium text-sky-600 shrink-0">Resume →</span>
                </Link>
              ))}
            </div>
          </section>
        </TiltCard>
      )}

      {/* ── Tool grid ─────────────────────────────────────────────────── */}
      <div className="space-y-6">
        {Object.keys(GROUPS).map(group => {
          if (selectedGroup !== 'All' && selectedGroup !== group) return null;
          const groupRoutes = filteredRoutes.filter(r => r.group === group);
          if (groupRoutes.length === 0) return null;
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
                <span className="text-[11px] text-text-secondary font-normal">{meta.desc}</span>
              </div>

              <TiltCard className="rounded-xl shadow-xs">
                <div className="bg-bg-primary rounded-xl border border-[var(--border-color)]/80 divide-y divide-slate-100 overflow-hidden">
                  {groupRoutes.map(r => {
                    const Icon = r.icon;
                    return (
                      <Link
                        key={r.path}
                        to={r.path}
                        className="flex items-center gap-3 px-3.5 py-3 hover:bg-bg-secondary/80 transition-colors group"
                      >
                        <div className="p-2 rounded-lg bg-white text-slate-600 group-hover:bg-sky-50 group-hover:text-sky-600 transition-colors shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-text-primary leading-tight group-hover:text-sky-600 transition-colors">
                              {r.label}
                            </p>
                          </div>
                          <p className="text-[11px] text-text-muted truncate mt-0.5">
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

        {filteredRoutes.length === 0 && (
          <div className="text-center py-12 bg-bg-primary rounded-xl border border-[var(--border-color)]">
            <p className="text-sm text-text-muted font-medium">No clinical tools match your search criteria.</p>
            <button
              onClick={() => { setFilterQuery(''); setSelectedGroup('All'); }}
              className="mt-2 text-xs font-semibold text-sky-600 hover:underline"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* ── Clinical Verification Footer Notice ───────────────────────── */}
      <div className="rounded-xl border border-[var(--border-color)] bg-bg-secondary p-3.5 text-xs text-slate-600 leading-relaxed">
        <p className="font-semibold text-text-primary flex items-center gap-1.5 mb-1">
          <span>⚕</span> Evidence-Based Verification Notice
        </p>
        Calculations are based on Linear-Quadratic (LQ) radiobiology models, QUANTEC/HyTEC published constraints, and GEC-ESTRO EMBRACE protocols. All output parameters should be independently reviewed against institutional treatment planning guidelines by a certified Radiation Oncologist or Medical Physicist prior to patient treatment.
      </div>
    </div>
  );
};

export default Home;