import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calculator,
  Layout,
  Radio,
  BookOpen,
  GraduationCap,
  Activity,
  Zap,
  Clock,
  Layers,
  Shield,
  Target,
  FileText,
  Info,
  History as HistoryIcon,
  Search,
  User,
  Share2,
  Check,
  Home,
  RotateCcw,
  ArrowLeft,
  X,
  Menu,
  ChevronRight,
  Stethoscope,
  Crosshair,
  Dna,
  FlaskConical,
  Microscope,
  Baby,
  Scale,
  ClipboardList,
  AlertTriangle,
  ZapOff,
  Database,
  Globe,
  Award,
  Atom,
  Wind,
  Brain,
  Beaker,
  Compass,
  RefreshCw,
  Box,
  BarChart2,
} from 'lucide-react';
import { CalcHistoryPanel } from '../src/components/CalcHistoryPanel';

// ── SECTION 1 — ROUTE MANIFEST ──────────────────────────────────────────
export const ROUTES = [
  // ── Calculators ──────────────────────────────────────────────────────────
  { path: '/ebrt-gap',         label: 'EBRT Gap (LQ)',          group: 'Calculators',   icon: Layers,        keywords: ['gap', 'ebrt', 'lq'] },
  { path: '/eqd2',             label: 'BED / EQD2',             group: 'Calculators',   icon: Calculator,    keywords: ['bed', 'eqd2', 'lq model', 'fractionation'] },
  { path: '/bed-eqd2',         label: 'BED ↔ EQD2 Convert',     group: 'Calculators',   icon: Zap,           keywords: ['convert', 'bed', 'eqd2'] },
  { path: '/frac-adjust',      label: 'Fractionation Adjust',   group: 'Calculators',   icon: Clock,         keywords: ['adjust', 'fractionation', 'dose'] },
  { path: '/reirradiation',    label: 'Re-irradiation Calc',    group: 'Calculators',   icon: RotateCcw,     keywords: ['re-rt', 're-irradiation', 'cumulative'] },
  { path: '/hdr-brachy',       label: 'HDR Brachytherapy',      group: 'Calculators',   icon: Radio,         keywords: ['hdr', 'brachy', 'dose'] },
  { path: '/tdf',              label: 'TDF Factor',             group: 'Calculators',   icon: Activity,      keywords: ['tdf', 'time', 'dose', 'fractionation'] },
  { path: '/ntcp',             label: 'NTCP Calculator',        group: 'Calculators',   icon: Shield,        keywords: ['ntcp', 'normal', 'tissue', 'complication'] },
  { path: '/tcp',              label: 'TCP Calculator',         group: 'Calculators',   icon: Target,        keywords: ['tcp', 'tumor', 'control', 'probability'] },
  { path: '/ldr-brachy',       label: 'LDR Brachytherapy',      group: 'Calculators',   icon: Radio,         keywords: ['ldr', 'brachy', 'seeds'] },
  { path: '/cervix-dosimeter', label: 'Cervix Dosimeter',       group: 'Calculators',   icon: Stethoscope,   keywords: ['cervix', 'dosimeter', 'eqd2'] },
  { path: '/isoeffect-chart',  label: 'Isoeffect Chart',        group: 'Calculators',   icon: Layout,        keywords: ['isoeffect', 'chart', 'nomogram'] },
  { path: '/repair-kinetics',  label: 'Repair Kinetics',        group: 'Calculators',   icon: Dna,           keywords: ['repair', 'kinetics', 'half-life'] },
  { path: '/oerletrbe',        label: 'OER / LET / RBE',        group: 'Calculators',   icon: FlaskConical,  keywords: ['oer', 'let', 'rbe', 'protons'] },
  { path: '/surface-dose',     label: 'Surface Dose & Build-Up', group: 'Calculators',  icon: Layers,        keywords: ['surface', 'dose', 'buildup', 'bolus'] },
  { path: '/electron-range',   label: 'Electron Range (R_p)',   group: 'Calculators',   icon: Zap,           keywords: ['electron', 'range', 'rp', 'energy'] },
  { path: '/chemo-er',         label: 'Chemo-Radiation ER',     group: 'Calculators',   icon: Beaker,        keywords: ['chemo', 'enhancement', 'ratio', 'cisplatin'] },

  // ── Planning ─────────────────────────────────────────────────────────────
  { path: '/adaptive-rt',          label: 'Adaptive RT',               group: 'Planning', icon: Crosshair,  keywords: ['adaptive', 'art', 'replanning'] },
  { path: '/contouring-atlas',     label: 'Contouring Atlas',          group: 'Planning', icon: Microscope, keywords: ['atlas', 'contouring', 'anatomy'] },
  { path: '/sbrt',                 label: 'SBRT Constraints',          group: 'Planning', icon: Target,     keywords: ['sbrt', 'constraints', 'hypofractionation'] },
  { path: '/oar-limits',           label: 'OAR Dose Limits',           group: 'Planning', icon: Shield,     keywords: ['oar', 'limits', 'constraints', 'quantec'] },
  { path: '/pediatric-constraints', label: 'Pediatric Constraints',    group: 'Planning', icon: Baby,       keywords: ['pediatric', 'children', 'constraints'] },
  { path: '/pediatric-scaling',    label: 'Pediatric Dose Scaling',    group: 'Planning', icon: Scale,      keywords: ['pediatric', 'scaling', 'dose'] },
  { path: '/flash-rt',             label: 'FLASH-RT UHDR Sim',         group: 'Planning', icon: Zap,        keywords: ['flash', 'uhdr', 'dose rate', 'oxygen'] },
  { path: '/volume-scaling',       label: 'Volume Effect Scaling',     group: 'Planning', icon: Shield,     keywords: ['volume', 'scaling', 'ntcp', 'eud'] },
  { path: '/spine-sbrt',           label: 'Spine SBRT Cord Analyzer',  group: 'Planning', icon: Shield,     keywords: ['spine', 'sbrt', 'cord', 'sahgal', 'bilsky'] },
  { path: '/lung-sbrt',            label: 'Lung SBRT Toxicity Matrix', group: 'Planning', icon: Wind,       keywords: ['lung', 'sbrt', 'rtog', 'central', 'peripheral'] },
  { path: '/liver-sbrt',           label: 'Liver SBRT RILD Modulator', group: 'Planning', icon: Activity,   keywords: ['liver', 'sbrt', 'rild', 'child pugh'] },
  { path: '/pancreas-sbrt',        label: 'Pancreas SBRT GI Checker',  group: 'Planning', icon: Crosshair,  keywords: ['pancreas', 'sbrt', 'duodenum', 'bowel'] },
  { path: '/prostate-sbrt',        label: 'Prostate SBRT Spacer',      group: 'Planning', icon: Target,     keywords: ['prostate', 'sbrt', 'spacer', 'spaceoar'] },
  { path: '/brain-srs',            label: 'Brain SRS V12 Necrosis',    group: 'Planning', icon: Brain,      keywords: ['brain', 'srs', 'v12', 'necrosis'] },
  { path: '/trigeminal-neuralgia', label: 'Trigeminal Neuralgia SRS',  group: 'Planning', icon: Zap,        keywords: ['trigeminal', 'neuralgia', 'srs', 'brainstem'] },
  { path: '/csi-junction',         label: 'CSI Junction Assistant',    group: 'Planning', icon: Compass,    keywords: ['csi', 'craniospinal', 'junction', 'pediatric'] },
  { path: '/art-trigger',          label: 'ART Re-plan Trigger',       group: 'Planning', icon: RefreshCw,  keywords: ['art', 'adaptive', 'replanning', 'bladder'] },
  { path: '/head-neck-atlas',      label: 'H&N Contouring Atlas',      group: 'Planning', icon: BookOpen,   keywords: ['head', 'neck', 'atlas', 'dahanca'] },
  { path: '/webgl-isodose',        label: 'WebGL 3D Isodose Renderer', group: 'Planning', icon: Box,        keywords: ['webgl', '3d', 'isodose', 'surface'] },
  { path: '/beam-profiles',        label: 'High-DPI Beam Profiles',    group: 'Planning', icon: BarChart2,  keywords: ['beam', 'profiles', 'pdd', 'canvas'] },
  { path: '/dose-heatmap',         label: 'Dynamic Dose Heatmap',      group: 'Planning', icon: BarChart2,  keywords: ['dose', 'heatmap', 'matrix', 'falloff', 'recharts'] },

  // ── Brachytherapy ────────────────────────────────────────────────────────
  { path: '/cervix-brachytherapy',    label: 'Cervix Brachy',             group: 'Brachytherapy', icon: Radio,     keywords: ['cervix', 'brachy', 'tandem', 'ring'] },
  { path: '/gyn-brachy-d2cc',         label: 'Gyn Brachy D2cc Evaluator', group: 'Brachytherapy', icon: Radio,     keywords: ['gyn', 'brachy', 'd2cc', 'gec-estro'] },
  { path: '/manchester-auditor',      label: 'Manchester Point A/B Auditor', group: 'Brachytherapy', icon: Target, keywords: ['manchester', 'point a', 'point b', 'cervical'] },
  { path: '/anorectal-auditor',       label: 'Anorectal / Anal Auditor',  group: 'Brachytherapy', icon: Crosshair, keywords: ['anorectal', 'anal', 'canal', 'rtog'] },
  { path: '/brachytherapy-reference', label: 'Brachy Reference',          group: 'Brachytherapy', icon: BookOpen,  keywords: ['prostate', 'uterine', 'surface', 'brachy'] },
  { path: '/dose-rate-comparison',    label: 'Dose Rate Comparison',      group: 'Brachytherapy', icon: Activity,  keywords: ['ldr', 'mdr', 'hdr', 'pdr'] },
  { path: '/eye-plaque',              label: 'Eye Plaque Dosimetry',      group: 'Brachytherapy', icon: Radio,     keywords: ['eye', 'plaque', 'i125', 'ru106'] },

  // ── Reference ────────────────────────────────────────────────────────────
  { path: '/clinical-trials',       label: 'Clinical Trials',       group: 'Reference', icon: ClipboardList, keywords: ['trials', 'protocols', 'rtog'] },
  { path: '/toxicity-grading',      label: 'Toxicity Grading',      group: 'Reference', icon: AlertTriangle, keywords: ['toxicity', 'ctcae', 'grading'] },
  { path: '/guidelines',            label: 'Oncologic Emergencies', group: 'Reference', icon: Info,          keywords: ['emergencies', 'guidelines', 'svc', 'cord'] },
  { path: '/dose-exposures',        label: 'Dose Exposure Ref',     group: 'Reference', icon: ZapOff,        keywords: ['exposure', 'occupational', 'public'] },
  { path: '/radiation-units',       label: 'Radiation Units',       group: 'Reference', icon: Database,      keywords: ['units', 'gray', 'sievert', 'becquerel'] },
  { path: '/icru',                  label: 'ICRU Standards',        group: 'Reference', icon: Globe,         keywords: ['icru', 'standards', 'reporting'] },
  { path: '/secondary-cancer-risk', label: 'Secondary Cancer Risk', group: 'Reference', icon: AlertTriangle, keywords: ['secondary', 'cancer', 'risk', 'err'] },

  // ── Education ────────────────────────────────────────────────────────────
  { path: '/cell-survival',       label: 'Cell Survival Curves',  group: 'Education', icon: Activity,    keywords: ['survival', 'curves', 'lq'] },
  { path: '/radiation-mechanism', label: 'Radiation Mechanisms',  group: 'Education', icon: Dna,         keywords: ['mechanisms', 'direct', 'indirect'] },
  { path: '/ionizing-radiation',  label: 'Radiation Effects',     group: 'Education', icon: Activity,    keywords: ['biological', 'effects', 'stochastic'] },
  { path: '/named-effects',       label: 'Named Effects',         group: 'Education', icon: Award,       keywords: ['effects', 'bystander', 'abscopal'] },
  { path: '/radioactive-sources', label: 'Radioactive Sources',   group: 'Education', icon: Atom,        keywords: ['sources', 'isotopes', 'half-life'] },
  { path: '/radioiodine-i131',    label: 'Radioiodine I-131',     group: 'Education', icon: Beaker,      keywords: ['i-131', 'thyroid', 'radioiodine'] },
  { path: '/proton-therapy',      label: 'Proton Therapy Ref',    group: 'Education', icon: Zap,         keywords: ['protons', 'bragg', 'peak'] },
  { path: '/viva-definitions',    label: 'Viva Definitions',      group: 'Education', icon: FileText,    keywords: ['viva', 'definitions', 'exam'] },
  { path: '/radiation-history',   label: 'History of Oncology',   group: 'Education', icon: HistoryIcon, keywords: ['history', 'discovery', 'roentgen'] },
  { path: '/cell-cycle',          label: 'Cell Cycle Simulator',  group: 'Education', icon: Clock,       keywords: ['cell cycle', 'redistribution', 'phases'] },
  { path: '/about',               label: 'About',                 group: 'Education', icon: User,        keywords: ['developer', 'contact', 'about'] },
];

export const GROUPS = {
  Calculators:   { icon: Calculator,    color: '#0284c7' },
  Planning:      { icon: Layout,        color: '#e11d48' },
  Brachytherapy: { icon: Radio,         color: '#d97706' },
  Reference:     { icon: BookOpen,      color: '#059669' },
  Education:     { icon: GraduationCap, color: '#7c3aed' },
};

type GroupName = keyof typeof GROUPS;
const GROUP_KEYS = Object.keys(GROUPS) as GroupName[];

const fuzzyMatch = (query: string, item: (typeof ROUTES)[0]) => {
  const q = query.toLowerCase().trim();
  if (!q) return false;
  return (
    item.label.toLowerCase().includes(q) ||
    item.group.toLowerCase().includes(q) ||
    item.keywords.some(k => k.toLowerCase().includes(q))
  );
};

// ── MAIN COMPONENT ──────────────────────────────────────────────────────
const Header: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerFilter, setDrawerFilter] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  const isHome = location.pathname === '/';
  const currentRoute = useMemo(
    () => ROUTES.find(r => r.path === location.pathname),
    [location.pathname]
  );

  const handleShare = useCallback(async () => {
    const shareData = {
      title: 'Rad Onco Pro 2',
      text: 'Check out Rad Onco Pro 2 - Clinical Suite & Calculators',
      url: 'https://radcalcpro2.vercel.app/',
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // User cancelled share or clipboard denied
    }
  }, []);

  // Close overlays on navigation
  useEffect(() => {
    setDrawerOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  // Network status listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Keyboard shortcuts (Cmd/Ctrl+K to search, Escape to close)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setDrawerOpen(false);
        setConfirmClear(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Lock body scroll safely with cleanup
  useEffect(() => {
    if (!drawerOpen && !searchOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen, searchOpen]);

  const searchResults = useMemo(
    () => (searchQuery.trim() ? ROUTES.filter(r => fuzzyMatch(searchQuery, r)) : []),
    [searchQuery]
  );

  const groupedDrawerRoutes = useMemo(() => {
    const q = drawerFilter.trim();
    return GROUP_KEYS.map(g => ({
      group: g,
      routes: ROUTES.filter(r => r.group === g && (!q || fuzzyMatch(q, r))),
    })).filter(entry => entry.routes.length > 0);
  }, [drawerFilter]);

  const handleClearData = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 4000);
      return;
    }
    localStorage.clear();
    window.location.reload();
  };

  return (
    <>
      {/* ── HEADER BAR ────────────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-4 md:px-8 pb-3.5 border-b border-slate-200 flex items-center justify-between shadow-2xs"
        style={{ paddingTop: 'max(0.875rem, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setDrawerOpen(o => !o)}
            className="p-2 bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 rounded-md transition-colors lg:hidden"
            aria-label="Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {!isHome && (
            <button
              onClick={() => navigate(-1)}
              className="hidden lg:flex p-2 bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 rounded-md transition-colors"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          <h1 className="font-bold text-slate-900 tracking-tight text-lg md:text-xl truncate">
            {isHome ? 'System Dashboard' : currentRoute?.label || 'Rad Onco Pro 2'}
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="hidden sm:flex items-center gap-2 mr-1">
            <button
              onClick={() => setSearchOpen(true)}
              className="p-2 bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 rounded-md transition-colors"
              title="Search (Ctrl+K)"
              aria-label="Search tools"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={() => setHistoryOpen(true)}
              className="p-2 bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 rounded-md transition-colors"
              title="History"
              aria-label="Open calculation history"
            >
              <HistoryIcon className="w-5 h-5" />
            </button>
          </div>

          {!isOnline && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-amber-50 border-amber-200">
              <div className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="text-xs font-bold text-amber-800">Offline</span>
            </div>
          )}

          <Link
            to="/about"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors border border-slate-200"
            title="About"
            aria-label="About"
          >
            <User className="w-4 h-4 sm:w-5 sm:h-5 text-slate-700" />
          </Link>
          <button
            onClick={handleShare}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors border border-slate-200"
            title={copied ? 'Link copied!' : 'Share'}
            aria-label={copied ? 'Link copied' : 'Share'}
          >
            {copied ? (
              <Check className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
            ) : (
              <Share2 className="w-4 h-4 sm:w-5 sm:h-5 text-slate-700" />
            )}
          </button>
          <Link
            to="/"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors border border-slate-200"
            title="Home"
            aria-label="Home"
          >
            <Home className="w-4 h-4 sm:w-5 sm:h-5 text-slate-700" />
          </Link>
        </div>
      </header>

      {/* ── SEARCH OVERLAY ────────────────────────────────────────────────── */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm p-4 sm:p-8 flex flex-col pt-[calc(1rem+env(safe-area-inset-top))] text-slate-900"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-2xl mx-auto w-full flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 max-h-[80vh]"
            >
              <div className="flex items-center gap-3 p-4 border-b border-slate-200 bg-slate-50">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    autoFocus
                    type="text"
                    placeholder="Search clinical tools, references..."
                    className="w-full bg-white border border-slate-300 rounded-xl py-2.5 pl-11 pr-4 text-base text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-colors"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button
                  onClick={() => setSearchOpen(false)}
                  className="p-2.5 hover:bg-slate-200 rounded-xl transition-colors text-slate-600"
                  aria-label="Close search"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar p-4 text-slate-900 bg-white">
                {searchQuery.trim() === '' ? (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Categories</h3>
                      <div className="flex flex-wrap gap-2">
                        {GROUP_KEYS.map(g => (
                          <button
                            key={g}
                            onClick={() => setSearchQuery(g)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200 transition-colors"
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Popular Tools</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {ROUTES.slice(0, 6).map(r => (
                          <Link
                            key={r.path}
                            to={r.path}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-500 hover:shadow-xs transition-all"
                          >
                            <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                              <r.icon className="w-4 h-4 text-emerald-600" />
                            </div>
                            <span className="text-sm font-semibold text-slate-900 truncate">{r.label}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {searchResults.length > 0 ? (
                      searchResults.map(r => (
                        <Link
                          key={r.path}
                          to={r.path}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors group"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 shrink-0">
                              <r.icon className="w-4 h-4 text-emerald-700" />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-sm font-semibold text-slate-900 truncate">{r.label}</span>
                              <span className="text-xs text-slate-600 font-medium">{r.group}</span>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
                        </Link>
                      ))
                    ) : (
                      <div className="text-center py-12">
                        <Search className="w-9 h-9 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm font-semibold text-slate-600">No tools found matching "{searchQuery}"</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── SIDE DRAWER ───────────────────────────────────────────────────── */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed top-0 left-0 z-[80] h-full w-[310px] max-w-[90vw] bg-white border-r border-slate-200 shadow-2xl lg:shadow-none transition-transform duration-200 ease-out lg:translate-x-0 overflow-y-auto no-scrollbar ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-full">
          {/* Brand Header */}
          <div
            className="bg-white border-b border-slate-200 px-4 pb-4 flex items-center gap-3"
            style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center flex-shrink-0">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-slate-900 font-black tracking-tight leading-tight text-base truncate">RAD ONCO PRO 2</span>
              <span className="text-[11px] text-slate-600 font-bold tracking-widest truncate">CALCULATORS</span>
            </div>
          </div>

          {/* Search Filter */}
          <div className="p-3 bg-slate-50 border-b border-slate-200">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter tools..."
                className="w-full bg-white border border-slate-300 rounded-lg py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-colors"
                value={drawerFilter}
                onChange={(e) => setDrawerFilter(e.target.value)}
              />
              {drawerFilter && (
                <button
                  onClick={() => setDrawerFilter('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Clear filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Route List */}
          <nav className="py-4 px-3 space-y-5 flex-1">
            {groupedDrawerRoutes.map(({ group: g, routes: groupRoutes }) => {
              const Icon = GROUPS[g].icon;
              return (
                <div key={g} className="space-y-1.5">
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg">
                    <Icon className="w-4 h-4 text-slate-700" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">{g}</h3>
                  </div>
                  <div className="space-y-0.5 ml-1 border-l-2 border-emerald-500/20 pl-2">
                    {groupRoutes.map(r => {
                      const isActive = location.pathname === r.path;
                      return (
                        <Link
                          key={r.path}
                          to={r.path}
                          onClick={() => setDrawerOpen(false)}
                          className={`flex items-center justify-between px-3 py-2 rounded-lg transition-colors group ${
                            isActive
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <r.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-800'}`} />
                            <span className="text-sm font-medium truncate">{r.label}</span>
                          </div>
                          {isActive && <ChevronRight className="w-4 h-4 text-white/90 shrink-0" />}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>

          {/* Footer Area */}
          <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between mt-auto">
            <button
              onClick={handleClearData}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors text-xs font-semibold ${
                confirmClear
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'text-slate-600 hover:bg-red-50 hover:text-red-700'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              <span>{confirmClear ? 'Confirm Clear?' : 'Clear Data'}</span>
            </button>
            <span className="text-[11px] font-bold tracking-widest text-slate-500">V2.4 CLINICAL</span>
          </div>
        </div>
      </aside>

      {/* ── HISTORY PANEL ─────────────────────────────────────────────────── */}
      <CalcHistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </>
  );
};

export default Header;
