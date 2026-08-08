import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  Settings,
  User,
  Share2,
  Home,
  Sun,
  Moon,
  EyeOff,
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
  Sigma,
  BarChart2,
  FileSpreadsheet,
  History
} from 'lucide-react';
import { useRxContext } from '../src/context/RadiobiologyContext';
import { CalcHistoryPanel } from '../src/components/CalcHistoryPanel';
import ShareButton from './ShareButton';

// ── SECTION 1 — ROUTE MANIFEST ──────────────────────────────────────────
export const ROUTES = [
  // ── Calculators ──────────────────────────────────────────────────────────
  { path:'/eqd2',              label:'BED / EQD2',          group:'Calculators',   icon: Calculator,    keywords:['bed', 'eqd2', 'lq model', 'fractionation'] },
  { path:'/bed-eqd2',          label:'BED ↔ EQD2 Convert',  group:'Calculators',   icon: Zap,           keywords:['convert', 'bed', 'eqd2'] },
  { path:'/frac-adjust',       label:'Fractionation Adjust',group:'Calculators',   icon: Clock,         keywords:['adjust', 'fractionation', 'dose'] },
  { path:'/hdr-brachy',        label:'HDR Brachytherapy',   group:'Calculators',   icon: Radio,         keywords:['hdr', 'brachy', 'dose'] },
  { path:'/ebrt-gap',          label:'EBRT Gap (LQ)',       group:'Calculators',   icon: Layers,        keywords:['gap', 'ebrt', 'lq'] },
  { path:'/tdf',               label:'TDF Factor',          group:'Calculators',   icon: Activity,      keywords:['tdf', 'time', 'dose', 'fractionation'] },
  { path:'/reirradiation',     label:'Re-irradiation Calc', group:'Calculators',   icon: RotateCcw,     keywords:['re-rt', 're-irradiation', 'cumulative'] },
  { path:'/ntcp',              label:'NTCP Calculator',     group:'Calculators',   icon: Shield,        keywords:['ntcp', 'normal', 'tissue', 'complication'] },
  { path:'/tcp',               label:'TCP Calculator',      group:'Calculators',   icon: Target,        keywords:['tcp', 'tumor', 'control', 'probability'] },
  { path:'/ldr-brachy',        label:'LDR Brachytherapy',   group:'Calculators',   icon: Radio,         keywords:['ldr', 'brachy', 'seeds'] },
  { path:'/cervix-dosimeter',  label:'Cervix Dosimeter',    group:'Calculators',   icon: Stethoscope,   keywords:['cervix', 'dosimeter', 'eqd2'] },
  { path:'/isoeffect-chart',   label:'Isoeffect Chart',     group:'Calculators',   icon: Layout,        keywords:['isoeffect', 'chart', 'nomogram'] },
  { path:'/repair-kinetics',   label:'Repair Kinetics',     group:'Calculators',   icon: Dna,           keywords:['repair', 'kinetics', 'half-life'] },
  { path:'/oerletrbe',         label:'OER / LET / RBE',     group:'Calculators',   icon: FlaskConical,  keywords:['oer', 'let', 'rbe', 'protons'] },
  { path:'/surface-dose',      label:'Surface Dose & Build-Up', group:'Calculators', icon: Layers, keywords:['surface', 'dose', 'buildup', 'bolus'] },
  { path:'/electron-range',    label:'Electron Range (R_p)', group:'Calculators', icon: Zap, keywords:['electron', 'range', 'rp', 'energy'] },
  { path:'/chemo-er',          label:'Chemo-Radiation ER',  group:'Calculators', icon: Beaker, keywords:['chemo', 'enhancement', 'ratio', 'cisplatin'] },

  // ── Planning ─────────────────────────────────────────────────────────────
  { path:'/adaptive-rt',       label:'Adaptive RT',         group:'Planning',      icon: Crosshair,     keywords:['adaptive', 'art', 'replanning'] },
  { path:'/contouring-atlas',  label:'Contouring Atlas',    group:'Planning',      icon: Microscope,    keywords:['atlas', 'contouring', 'anatomy'] },
  { path:'/sbrt',              label:'SBRT Constraints',    group:'Planning',      icon: Target,        keywords:['sbrt', 'constraints', 'hypofractionation'] },
  { path:'/oar-limits',        label:'OAR Dose Limits',     group:'Planning',      icon: Shield,        keywords:['oar', 'limits', 'constraints', 'quantec'] },
  { path:'/pediatric-constraints', label:'Pediatric Constraints', group:'Planning', icon: Baby,        keywords:['pediatric', 'children', 'constraints'] },
  { path:'/pediatric-scaling', label:'Pediatric Dose Scaling', group:'Planning',    icon: Scale,       keywords:['pediatric', 'scaling', 'dose'] },
  { path:'/flash-rt',          label:'FLASH-RT UHDR Sim',   group:'Planning',      icon: Zap,           keywords:['flash', 'uhdr', 'dose rate', 'oxygen'] },
  { path:'/volume-scaling',    label:'Volume Effect Scaling', group:'Planning',    icon: Shield,        keywords:['volume', 'scaling', 'ntcp', 'eud'] },
  { path:'/spine-sbrt',        label:'Spine SBRT Cord Analyzer', group:'Planning', icon: Shield,     keywords:['spine', 'sbrt', 'cord', 'sahgal', 'bilsky'] },
  { path:'/lung-sbrt',         label:'Lung SBRT Toxicity Matrix', group:'Planning', icon: Wind,      keywords:['lung', 'sbrt', 'rtog', 'central', 'peripheral'] },
  { path:'/liver-sbrt',        label:'Liver SBRT RILD Modulator', group:'Planning', icon: Activity,  keywords:['liver', 'sbrt', 'rild', 'child pugh'] },
  { path:'/pancreas-sbrt',     label:'Pancreas SBRT GI Checker', group:'Planning', icon: Crosshair,  keywords:['pancreas', 'sbrt', 'duodenum', 'bowel'] },
  { path:'/prostate-sbrt',     label:'Prostate SBRT Spacer', group:'Planning',     icon: Target,        keywords:['prostate', 'sbrt', 'spacer', 'spaceoar'] },
  { path:'/brain-srs',         label:'Brain SRS V12 Necrosis', group:'Planning',   icon: Brain,         keywords:['brain', 'srs', 'v12', 'necrosis'] },
  { path:'/trigeminal-neuralgia', label:'Trigeminal Neuralgia SRS', group:'Planning', icon: Zap,      keywords:['trigeminal', 'neuralgia', 'srs', 'brainstem'] },
  { path:'/csi-junction',          label:'CSI Junction Assistant', group:'Planning', icon: Compass,     keywords:['csi', 'craniospinal', 'junction', 'pediatric'] },
  { path:'/art-trigger',           label:'ART Re-plan Trigger',   group:'Planning',     icon: RefreshCw,     keywords:['art', 'adaptive', 'replanning', 'bladder'] },
  { path:'/head-neck-atlas',       label:'H&N Contouring Atlas',  group:'Planning',     icon: BookOpen,      keywords:['head', 'neck', 'atlas', 'dahanca'] },
  { path:'/webgl-isodose',         label:'WebGL 3D Isodose Renderer', group:'Planning', icon: Box,      keywords:['webgl', '3d', 'isodose', 'surface'] },
  { path:'/beam-profiles',         label:'High-DPI Beam Profiles', group:'Planning',     icon: BarChart2,     keywords:['beam', 'profiles', 'pdd', 'canvas'] },
  { path:'/batch-calculator',      label:'Batch Calculation Engine', group:'Planning', icon: FileSpreadsheet, keywords:['batch', 'csv', 'json', 'export'] },
  { path:'/clinical-protocol-editor', label:'Clinical Protocol Editor', group:'Reference', icon: FileText,   keywords:['protocol', 'markdown', 'sop', 'editor'] },
  { path:'/radiobiological-formulae', label:'Radiobiological Formulae', group:'Education', icon: Sigma,     keywords:['bed', 'eqd2', 'lq', 'formulae'] },
  { path:'/audit-log',             label:'Audit Log & Version History', group:'Reference', icon: History,     keywords:['audit', 'history', 'estro', 'aapm'] },

  // ── Brachytherapy ────────────────────────────────────────────────────────
  { path:'/cervix-brachytherapy', label:'Cervix Brachy',    group:'Brachytherapy', icon: Radio,         keywords:['cervix', 'brachy', 'tandem', 'ring'] },
  { path:'/gyn-brachy-d2cc',       label:'Gyn Brachy D2cc Evaluator', group:'Brachytherapy', icon: Radio,   keywords:['gyn', 'brachy', 'd2cc', 'gec-estro'] },
  { path:'/manchester-auditor',    label:'Manchester Point A/B Auditor', group:'Brachytherapy', icon: Target, keywords:['manchester', 'point a', 'point b', 'cervical'] },
  { path:'/anorectal-auditor',     label:'Anorectal / Anal Auditor', group:'Brachytherapy', icon: Crosshair,  keywords:['anorectal', 'anal', 'canal', 'rtog'] },
  { path:'/brachytherapy-reference', label:'Brachy Reference', group:'Brachytherapy', icon: BookOpen,   keywords:['prostate', 'uterine', 'surface', 'brachy'] },
  { path:'/dose-rate-comparison', label:'Dose Rate Comparison', group:'Brachytherapy', icon: Activity,  keywords:['ldr', 'mdr', 'hdr', 'pdr'] },
  { path:'/eye-plaque',        label:'Eye Plaque Dosimetry', group:'Brachytherapy', icon: Radio,        keywords:['eye', 'plaque', 'i125', 'ru106'] },

  // ── Reference ────────────────────────────────────────────────────────────
  { path:'/clinical-trials',   label:'Clinical Trials',     group:'Reference',     icon: ClipboardList, keywords:['trials', 'protocols', 'rtog'] },
  { path:'/toxicity-grading',  label:'Toxicity Grading',    group:'Reference',     icon: AlertTriangle, keywords:['toxicity', 'ctcae', 'grading'] },
  { path:'/guidelines',        label:'Oncologic Emergencies', group:'Reference',   icon: Info,          keywords:['emergencies', 'guidelines', 'svc', 'cord'] },
  { path:'/dose-exposures',    label:'Dose Exposure Ref',   group:'Reference',     icon: ZapOff,        keywords:['exposure', 'occupational', 'public'] },
  { path:'/radiation-units',   label:'Radiation Units',     group:'Reference',     icon: Database,      keywords:['units', 'gray', 'sievert', 'becquerel'] },
  { path:'/icru',              label:'ICRU Standards',      group:'Reference',     icon: Globe,         keywords:['icru', 'standards', 'reporting'] },
  { path:'/secondary-cancer-risk', label:'Secondary Cancer Risk', group:'Reference', icon: AlertTriangle, keywords:['secondary', 'cancer', 'risk', 'err'] },

  // ── Education ────────────────────────────────────────────────────────────
  { path:'/radioactive-sources', label:'Radioactive Sources', group:'Education',     icon: Atom,          keywords:['sources', 'isotopes', 'half-life'] },
  { path:'/radioiodine-i131',  label:'Radioiodine I-131',   group:'Education',     icon: Beaker,        keywords:['i-131', 'thyroid', 'radioiodine'] },
  { path:'/named-effects',     label:'Named Effects',       icon: Award,           group:'Education',   keywords:['effects', 'bystander', 'abscopal'] },
  { path:'/ionizing-radiation', label:'Radiation Effects',   group:'Education',     icon: Activity,      keywords:['biological', 'effects', 'stochastic'] },
  { path:'/radiation-mechanism', label:'Radiation Mechanisms', group:'Education',    icon: Dna,           keywords:['mechanisms', 'direct', 'indirect'] },
  { path:'/cell-survival',     label:'Cell Survival Curves', group:'Education',     icon: Activity,      keywords:['survival', 'curves', 'lq'] },
  { path:'/proton-therapy',    label:'Proton Therapy Ref',  group:'Education',     icon: Zap,           keywords:['protons', 'bragg', 'peak'] },
  { path:'/viva-definitions',  label:'Viva Definitions',    group:'Education',     icon: FileText,      keywords:['viva', 'definitions', 'exam'] },
  { path:'/radiation-history', label:'History of Oncology', group:'Education',     icon: HistoryIcon,   keywords:['history', 'discovery', 'roentgen'] },
  { path:'/cell-cycle',        label:'Cell Cycle Simulator', group:'Education',    icon: Clock,         keywords:['cell cycle', 'redistribution', 'phases'] },
  { path:'/about',             label:'About',               group:'Education',     icon: User,          keywords:['developer', 'contact', 'about'] },
];

export const GROUPS = {
  Calculators:   { icon: Calculator, color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.5)' },
  Planning:      { icon: Layout,     color: '#f43f5e', glow: 'rgba(244, 63, 94, 0.5)' },
  Brachytherapy: { icon: Radio,      color: '#fbbf24', glow: 'rgba(251, 191, 36, 0.5)' },
  Reference:     { icon: BookOpen,   color: '#10b981', glow: 'rgba(16, 185, 129, 0.5)' },
  Education:     { icon: GraduationCap, color: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.5)' },
};

type GroupName = keyof typeof GROUPS;

// ── UTILS ───────────────────────────────────────────────────────────────
const fuzzyMatch = (query: string, item: typeof ROUTES[0]) => {
  const q = query.toLowerCase().trim();
  if (!q) return false;
  return (
    item.label.toLowerCase().includes(q) ||
    item.group.toLowerCase().includes(q) ||
    item.keywords.some(k => k.toLowerCase().includes(q))
  );
};

// ── ATOMS ───────────────────────────────────────────────────────────────
const RadIcon = () => (
  <svg 
    className="w-5 h-5 text-sky-400" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2"
  >
    <circle cx="12" cy="12" r="3" fill="currentColor" />
    <circle cx="12" cy="12" r="9" strokeLinecap="round" strokeDasharray="3 3" />
    <path d="M12 3v3M12 18v3M3 12h3M18 12h3" strokeLinecap="round" />
  </svg>
);

const MorphMenuIcon: React.FC<{ open: boolean }> = ({ open }) => (
  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path
      d={open ? "M 18 6 L 6 18 M 6 6 L 18 18" : "M 4 7 L 20 7 M 4 12 L 20 12 M 4 17 L 20 17"}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="transition-all duration-300"
    />
  </svg>
);

// ── MAIN COMPONENT ──────────────────────────────────────────────────────
const Header: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { rx, setTheme } = useRxContext();
  
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState<GroupName>('Calculators');
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  const isHome = location.pathname === '/';
  const currentRoute = ROUTES.find(r => r.path === location.pathname);
  const currentGroup = currentRoute?.group as GroupName || 'Calculators';
  const groupConfig = GROUPS[currentGroup];

  const handleShare = async () => {
    const shareData = {
      title: 'Rad Onco Pro 2',
      text: 'Check out Rad Onco Pro 2 - Clinical Suite & Calculators',
      url: 'https://radcalcpro2.vercel.app/'
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        alert('Link copied to clipboard!');
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  // Sync active group on route change
  useEffect(() => {
    if (currentRoute) setActiveGroup(currentRoute.group as GroupName);
    setDrawerOpen(false);
    setSearchOpen(false);
  }, [location.pathname, currentRoute]);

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

  // Cmd+K Shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Lock body scroll
  useEffect(() => {
    if (drawerOpen || searchOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }, [drawerOpen, searchOpen]);

  const searchResults = useMemo(() => {
    return ROUTES.filter(r => fuzzyMatch(searchQuery, r));
  }, [searchQuery]);

  const cycleTheme = () => {
    const themes: ('light' | 'dark' | 'dim')[] = ['light', 'dark', 'dim'];
    const nextIndex = (themes.indexOf(rx.theme) + 1) % themes.length;
    setTheme(themes[nextIndex]);
  };

  return (
    <>
      {/* ── HEADER BAR ────────────────────────────────────────────────────── */}
      <header 
        className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-4 md:px-8 pb-3.5 border-b border-zinc-200 flex items-center justify-between shadow-sm"
        style={{ paddingTop: 'max(0.875rem, env(safe-area-inset-top))' }}
      >
        {/* Left Section - Navigation & Actions */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setDrawerOpen(!drawerOpen)}
            className="p-2 bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 rounded-md transition-colors lg:hidden"
            aria-label="Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {!isHome && (
            <button 
              onClick={() => navigate(-1)}
              className="hidden lg:flex p-2 bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 rounded-md transition-colors"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          <h1 className="font-black text-zinc-900 tracking-tight text-lg md:text-xl truncate max-w-[200px] sm:max-w-[300px] md:max-w-none">
            {isHome ? 'System Dashboard' : currentRoute?.label}
          </h1>
        </div>

        {/* Right Section - Branding & Profile */}
        <div className="flex items-center gap-3">
          {/* Desktop Shortcuts */}
          <div className="hidden sm:flex items-center gap-2 mr-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="p-2 bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 rounded-md transition-colors"
              title="Search"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={() => setHistoryOpen(true)}
              className="p-2 bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 rounded-md transition-colors"
              title="History"
            >
              <HistoryIcon className="w-5 h-5" />
            </button>
          </div>

          <div className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border ${isOnline ? 'bg-emerald-50/80 border-emerald-100' : 'bg-amber-50/80 border-amber-200'}`}>
             <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
             <span className={`text-xs font-bold ${isOnline ? 'text-emerald-700' : 'text-amber-700'}`}>
                {isOnline ? 'Online' : 'Offline Mode'}
             </span>
          </div>

          <Link 
            to="/about" 
            className="w-10 h-10 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center transition-colors border border-zinc-200"
            title="About/Developer"
          >
            <User className="w-5 h-5 text-zinc-600" />
          </Link>
          <button 
            onClick={handleShare}
            className="w-10 h-10 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center transition-colors border border-zinc-200"
            title="Share"
          >
            <Share2 className="w-5 h-5 text-zinc-600" />
          </button>
          <Link 
            to="/" 
            className="w-10 h-10 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center transition-colors border border-zinc-200"
            title="Home"
          >
            <Home className="w-5 h-5 text-zinc-600" />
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
            className="fixed inset-0 z-[100] bg-zinc-900/40 backdrop-blur-sm p-4 sm:p-8 flex flex-col pt-[calc(1rem+env(safe-area-inset-top))] text-zinc-900"
          >
            <div className="max-w-2xl mx-auto w-full flex flex-col h-full bg-white rounded-2xl shadow-2xl overflow-hidden border border-zinc-200 max-h-[80vh]">
              <div className="flex items-center gap-4 p-4 border-b border-zinc-200 bg-zinc-50">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                  <input 
                    autoFocus
                    type="text"
                    placeholder="Search clinical tools, references..."
                    className="w-full bg-white border border-zinc-200 rounded-xl py-3 pl-12 pr-4 text-base text-zinc-900 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button 
                  onClick={() => setSearchOpen(false)}
                  className="p-3 hover:bg-zinc-200 rounded-xl transition-colors text-zinc-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar p-4 text-zinc-900 bg-white">
                {searchQuery.trim() === '' ? (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xs font-black text-zinc-400 uppercase tracking-widest mb-3">Suggested Categories</h3>
                      <div className="flex flex-wrap gap-2">
                        {(Object.keys(GROUPS) as GroupName[]).map(g => (
                          <button 
                            key={g}
                            onClick={() => setSearchQuery(g)}
                            className="px-3 py-1.5 rounded-lg bg-zinc-100 text-zinc-700 text-xs font-bold hover:bg-zinc-200 transition-colors"
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-zinc-400 uppercase tracking-widest mb-3">Popular Tools</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {ROUTES.slice(0, 6).map(r => (
                          <Link 
                            key={r.path}
                            to={r.path}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-200 hover:border-emerald-500 hover:shadow-sm transition-all"
                          >
                            <div className="w-8 h-8 rounded-lg bg-white border border-zinc-200 flex items-center justify-center">
                              <r.icon className="w-4 h-4 text-emerald-600" />
                            </div>
                            <span className="text-sm font-bold text-zinc-800">{r.label}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {searchResults.length > 0 ? (
                      searchResults.map(r => (
                        <Link 
                          key={r.path}
                          to={r.path}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between p-3 rounded-xl hover:bg-zinc-50 border border-transparent hover:border-zinc-200 transition-all group"
                        >
                          <div className="flex items-center gap-4">
                            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 group-hover:bg-emerald-100 transition-colors">
                              <r.icon className="w-4 h-4 text-emerald-600" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-zinc-900">{r.label}</span>
                              <span className="text-xs text-zinc-500 font-medium">{r.group}</span>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-emerald-600" />
                        </Link>
                      ))
                    ) : (
                      <div className="text-center py-12">
                        <Search className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                        <p className="text-sm font-bold text-zinc-500">No tools found matching "{searchQuery}"</p>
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
        {/* Mobile Backdrop */}
        {drawerOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[70] bg-zinc-900/40 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      <div 
        className={`fixed top-0 left-0 z-[80] h-full w-[310px] max-w-[90vw] bg-white border-r border-zinc-200 shadow-2xl lg:shadow-none transition-transform duration-300 lg:translate-x-0 overflow-y-auto no-scrollbar ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-full">
          {/* Brand Header */}
          <div 
            className="bg-white border-b border-zinc-200 px-4 pb-4 flex items-center gap-3"
            style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center hover:scale-105 transition-transform flex-shrink-0">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-slate-900 font-black tracking-tight leading-tight text-base truncate">RAD ONCO PRO 2</span>
              <span className="text-[11px] text-slate-500 font-bold tracking-widest truncate">CALCULATORS</span>
            </div>
          </div>
          
          {/* Search Filter */}
          <div className="p-3 bg-zinc-50/80 border-b border-zinc-100">
             <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                   type="text"
                   placeholder="Filter tools..."
                   className="w-full bg-white border border-zinc-200 rounded-lg py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-shadow"
                   value={searchQuery}
                   onChange={(e) => {
                     setSearchQuery(e.target.value);
                   }}
                />
             </div>
          </div>

          {/* Route List */}
          <div className="py-4 px-3 space-y-6">
            {(Object.keys(GROUPS) as GroupName[]).map(g => {
                const Icon = GROUPS[g].icon;
                const groupRoutes = ROUTES.filter(r => r.group === g && (searchQuery.trim() === '' || fuzzyMatch(searchQuery, r)));
                if (groupRoutes.length === 0) return null;

                return (
                   <div key={g} className="space-y-1.5">
                     <div className="flex items-center gap-2 px-3 py-2 bg-zinc-100/80 rounded-xl mb-1">
                        <Icon className="w-4 h-4 text-zinc-600" />
                        <h3 className="text-xs font-black uppercase tracking-widest text-zinc-800">{g}</h3>
                     </div>
                     <div className="space-y-0.5 ml-1 border-l-2 border-emerald-500/20 pl-2">
                        {groupRoutes.map(r => {
                           const isActive = location.pathname === r.path;
                           return (
                              <Link
                                 key={r.path}
                                 to={r.path}
                                 onClick={() => setDrawerOpen(false)}
                                 className={`
                                   flex items-center justify-between px-3 py-2 rounded-lg transition-all group
                                   ${isActive ? 'bg-emerald-600 text-white shadow-sm' : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'}
                                 `}
                              >
                                 <div className="flex items-center gap-3">
                                   <r.icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-600'}`} />
                                   <span className="text-sm font-medium">{r.label}</span>
                                 </div>
                                 {isActive && <ChevronRight className="w-4 h-4 text-white/80" />}
                              </Link>
                           );
                        })}
                     </div>
                   </div>
                )
            })}
          </div>
          
          {/* Footer Area */}
          <div className="p-3 bg-zinc-50/80 border-t border-zinc-100 flex items-center justify-between mt-auto">
            <button 
              onClick={() => { localStorage.clear(); window.location.reload(); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-zinc-400 hover:bg-red-50 hover:text-red-500 transition-colors text-xs font-semibold"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear Data</span>
            </button>
            <span className="text-[11px] font-bold tracking-widest text-zinc-400">V2.4 CLINICAL</span>
          </div>
        </div>
      </div>

      {/* ── HISTORY PANEL ─────────────────────────────────────────────────── */}
      <CalcHistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </>
  );
};

export default Header;
