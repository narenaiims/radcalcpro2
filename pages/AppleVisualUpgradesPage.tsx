import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Check, 
  Sliders, 
  Smartphone, 
  Eye, 
  Zap, 
  Layers, 
  Activity, 
  Shield, 
  RotateCcw,
  CheckCircle2,
  Cpu,
  Monitor,
  Heart
} from 'lucide-react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Apple Design Philosophy",
    emoji: "🍏",
    accent: "#0ea5e9",
    bg: "rgba(14, 165, 233, 0.1)",
    border: "rgba(14, 165, 233, 0.2)",
    rows: [
      { k: "Human Interface Guidelines", v: "Clarity, Deference, and Depth", mono: false },
      { k: "Fluid Physics", v: "Spring-based damping and inertia", mono: true },
      { k: "Typographic Hierarchy", v: "Proportional tabular numerals", mono: true },
      { k: "OLED Optimization", v: "True black #000000 with vibrant accents", mono: false }
    ]
  }
];

interface UpgradeItem {
  id: string;
  number: number;
  title: string;
  category: string;
  description: string;
  clinicalImpact: string;
  defaultActive: boolean;
  icon: any;
}

const UPGRADES: UpgradeItem[] = [
  {
    id: 'liquid_blur',
    number: 1,
    title: 'Dynamic Liquid Blur Glassmorphism',
    category: 'Visual Aesthetics',
    description: 'Frosted translucent navigation and header panels with real-time backdrop blur refraction (backdrop-blur-xl).',
    clinicalImpact: 'Maintains situational awareness of underlying charts and anatomical canvases while navigating menus.',
    defaultActive: true,
    icon: Sparkles
  },
  {
    id: 'sf_typography',
    number: 2,
    title: 'SF Pro Proportional & Tabular Numerals',
    category: 'Typography',
    description: 'Ultra-crisp geometric typography featuring tabular lining numbers to ensure dose figures align perfectly in columns.',
    clinicalImpact: 'Eliminates dosimetric reading errors caused by uneven numeric spacing in quick calculation tables.',
    defaultActive: true,
    icon: Layers
  },
  {
    id: 'spring_physics',
    number: 3,
    title: 'Tactile Haptic Spring Physics',
    category: 'Motion & Feedback',
    description: 'Smooth spring damping and button depression scales on every touch/click event.',
    clinicalImpact: 'Provides immediate tactile confirmation during sterile glove or fast-paced contouring reviews.',
    defaultActive: true,
    icon: Zap
  },
  {
    id: 'oled_black',
    number: 4,
    title: 'OLED True-Black Dark Mode',
    category: 'Theme & Contrast',
    description: 'Obsidian #000000 background layers paired with luminous neon amber and sky accents.',
    clinicalImpact: 'Reduces eye fatigue during late-night on-call contouring and high-precision SRS plan evaluations.',
    defaultActive: true,
    icon: Eye
  },
  {
    id: 'dynamic_island',
    number: 5,
    title: 'Dynamic Island Header & Quick Pill',
    category: 'Layout Architecture',
    description: 'Floating capsule header displaying active calculation states, convergence status, and quick tool switching.',
    clinicalImpact: 'Keeps critical patient parameters (e.g., active EQD2 or tumor BED) visible across all menu switches.',
    defaultActive: true,
    icon: Monitor
  },
  {
    id: 'segmented_pills',
    number: 6,
    title: 'Micro-Interactive Segmented Pill Controls',
    category: 'Controls',
    description: 'iOS-style sliding background pill selectors with fluid active-state morphing.',
    clinicalImpact: 'Accelerates modality and organ switching speed during multi-criteria treatment planning comparisons.',
    defaultActive: true,
    icon: Sliders
  },
  {
    id: 'card_elevation',
    number: 7,
    title: 'Mathematical Card Elevation & Radii',
    category: 'Layout Architecture',
    description: 'Mathematically nested border radii (16px outer, 12px inner) with subtle 1px hairline borders.',
    clinicalImpact: 'Clean visual separation of complex radiobiological variables without cognitive clutter.',
    defaultActive: true,
    icon: Shield
  },
  {
    id: 'live_counters',
    number: 8,
    title: 'Live Rolling Numeric Counter Animations',
    category: 'Motion & Feedback',
    description: 'Spring-based animated rolling counters when modifying fractionation doses or biological weighting.',
    clinicalImpact: 'Visualizes second-order gradient changes instantly during interactive slider adjustments.',
    defaultActive: false,
    icon: Activity
  },
  {
    id: 'haptic_toggles',
    number: 9,
    title: 'iOS Tactile Toggle Switches & Halos',
    category: 'Controls',
    description: 'Custom iOS-style toggle switches featuring smooth sliding thumbs and soft glow halos on activation.',
    clinicalImpact: 'Provides unambiguous binary state confirmation for safety-critical constraint overrides.',
    defaultActive: true,
    icon: CheckCircle2
  },
  {
    id: 'focus_theater',
    number: 10,
    title: 'Immersive Focus Theater Mode',
    category: 'Workflow',
    description: 'One-tap full-screen distraction-free mode for 3D isodose visualization and beam profile analysis.',
    clinicalImpact: 'Maximizes canvas screen real estate for intricate contouring and dose-volume histogram reviews.',
    defaultActive: false,
    icon: Cpu
  }
];

export default function AppleVisualUpgradesPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'picker' | 'guidelines' | 'preview'>('picker');
  const [activeUpgrades, setActiveUpgrades] = useState<Record<string, boolean>>(
    UPGRADES.reduce((acc, item) => ({ ...acc, [item.id]: item.defaultActive }), {})
  );

  const toggleUpgrade = (id: string) => {
    setActiveUpgrades(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const enableAll = () => {
    setActiveUpgrades(UPGRADES.reduce((acc, item) => ({ ...acc, [item.id]: true }), {}));
  };

  const resetDefaults = () => {
    setActiveUpgrades(UPGRADES.reduce((acc, item) => ({ ...acc, [item.id]: item.defaultActive }), {}));
  };

  const activeCount = Object.values(activeUpgrades).filter(Boolean).length;

  const report: ClinicalReport = {
    title: "Apple-Grade Visual Upgrades Suite Selection Report",
    toolName: "AppleVisualUpgradesManager",
    parameters: [
      { label: "Active Upgrades Enabled", value: `${activeCount} / ${UPGRADES.length}` },
      { label: "Target Platform", value: "Luxury Mobile-First Clinical Suite for Radiation Oncologists" }
    ],
    results: UPGRADES.map(u => ({
      label: `#${u.number} ${u.title}`,
      value: activeUpgrades[u.id] ? 'ENABLED (Active)' : 'DISABLED'
    })),
    interpretation: `Radiation Oncology suite configured with ${activeCount} Apple-grade visual and kinetic upgrades for supreme clinical workflow precision.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold text-xs mb-2 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5" /> Apple HIG Design System
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            10 Apple-Grade Visual &amp; Kinetic Upgrades for RadOnc Pro
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Select, customize, and preview Apple Human Interface Guidelines (HIG) visual enhancements tailored for radiation oncologists.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={resetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] overflow-x-auto">
        {[
          { id: 'picker', label: `Upgrade Selector (${activeCount}/10 Active)`, icon: <Sliders className="w-4 h-4" /> },
          { id: 'guidelines', label: 'HIG Design Guidelines', icon: <Smartphone className="w-4 h-4" /> },
          { id: 'preview', label: 'Live Interactive Showcase', icon: <Eye className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: PICKER */}
      {activeTab === 'picker' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex items-center justify-between bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/50 p-4 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-sky-600 text-white rounded-xl shadow-xs">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-sky-900 dark:text-sky-200">Interactive Upgrade Picker</div>
                <div className="text-[11px] text-sky-700 dark:text-sky-400">Toggle individual Apple-grade enhancements below to customize your RadOnc Pro clinical workspace.</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={enableAll}
                className="px-3 py-1.5 bg-sky-600 text-white rounded-xl text-xs font-bold hover:bg-sky-700 transition-all shadow-xs"
              >
                Enable All (10/10)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {UPGRADES.map((item) => {
              const IconComponent = item.icon;
              const isActive = activeUpgrades[item.id];
              return (
                <motion.div
                  key={item.id}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => toggleUpgrade(item.id)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-4 ${
                    isActive 
                      ? 'bg-bg-primary border-sky-500 shadow-md ring-2 ring-sky-500/20' 
                      : 'bg-bg-secondary/60 border-[var(--border-color)] opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-xl font-bold text-xs ${isActive ? 'bg-sky-600 text-white shadow-xs' : 'bg-slate-200 dark:bg-slate-800 text-text-muted'}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-text-secondary">#0{item.number}</span>
                          <span className="text-[10px] font-bold text-sky-600 uppercase tracking-wider">{item.category}</span>
                        </div>
                        <h3 className="text-sm font-bold text-text-primary mt-0.5">{item.title}</h3>
                      </div>
                    </div>

                    <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${isActive ? 'bg-sky-600 text-white' : 'border border-[var(--border-color)] bg-bg-secondary'}`}>
                      {isActive && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </div>

                  <p className="text-xs text-text-secondary leading-relaxed">
                    {item.description}
                  </p>

                  <div className="p-3 rounded-xl bg-bg-secondary/80 border border-[var(--border-color)] text-[11px] text-text-secondary space-y-1">
                    <span className="font-bold text-text-primary block">Clinical Value:</span>
                    <span>{item.clinicalImpact}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: GUIDELINES */}
      {activeTab === 'guidelines' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Apple Human Interface Guidelines (HIG) in Radiation Oncology</h3>
            <p className="text-xs text-text-muted mt-0.5">Core design tenets translating iOS/macOS precision into high-stakes clinical physics.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">1. Clarity</div>
              <p className="text-text-secondary leading-relaxed">
                Every dosimetric value, BED equation, and tissue constraint is legible at a glance. Text is never cramped or hidden behind obscure tooltips.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">2. Deference</div>
              <p className="text-text-secondary leading-relaxed">
                The interface fluidly steps aside. Canvas visuals, beam profiles, and isodose surfaces take center stage, framed by minimalist frosted glass controls.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="font-bold text-text-primary text-sm">3. Depth</div>
              <p className="text-text-secondary leading-relaxed">
                Layered glassmorphism, spring physics, and subtle OLED dark mode shadows establish spatial hierarchy between active calculators and reference tables.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PREVIEW */}
      {activeTab === 'preview' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Live Interactive Apple-Grade Component Showcase</h3>
            <p className="text-xs text-text-muted mt-0.5">Testing active upgrades in real-time on a simulated iPhone / iPad clinical viewport.</p>
          </div>

          <div className="p-6 rounded-3xl bg-slate-900 text-white space-y-6 shadow-xl border border-slate-800">
            {/* Simulated Dynamic Island Header */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-black/60 border border-white/10 backdrop-blur-xl">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-rose-500 animate-pulse" />
                <span className="text-xs font-mono font-bold text-sky-400">RADONC PRO • ACTIVE PLAN</span>
              </div>
              <div className="px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 font-mono text-[11px] font-bold border border-sky-500/30">
                EQD2: 78.4 Gy3
              </div>
            </div>

            {/* Interactive Control Pill */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Segmented Pill Control</span>
              <div className="flex bg-slate-800/80 p-1 rounded-xl border border-slate-700">
                <button className="flex-1 py-2 bg-sky-600 text-white rounded-lg text-xs font-bold shadow-sm">
                  Proton Beam
                </button>
                <button className="flex-1 py-2 text-slate-400 hover:text-white rounded-lg text-xs font-bold transition-all">
                  Photon IMRT
                </button>
              </div>
            </div>

            {/* Tactile Toggle Test */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-800/50 border border-slate-700">
              <div>
                <div className="text-xs font-bold text-white">Haptic Range Uncertainty Buffer</div>
                <div className="text-[10px] text-slate-400">Apply 3.5% + 1mm distal margin automatically</div>
              </div>
              <div className="w-12 h-6 bg-sky-600 rounded-full p-1 flex items-center justify-end cursor-pointer">
                <div className="w-4 h-4 bg-white rounded-full shadow-md" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
