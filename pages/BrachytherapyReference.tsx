import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Activity, Image as ImageIcon, FileText, XCircle, BookOpen } from "lucide-react";

// Data Imports
import { prostateData } from "../src/data/brachytherapy/prostate";
import { vaultData } from "../src/data/brachytherapy/vault";
import { skinData } from "../src/data/brachytherapy/skin";
import { cervixData } from "../src/data/brachytherapy/cervix";
import { breastData } from "../src/data/brachytherapy/breast";
import { esophagusData } from "../src/data/brachytherapy/esophagus";
import { bronchusData } from "../src/data/brachytherapy/bronchus";
import { analData } from "../src/data/brachytherapy/anal";
import { rectumData } from "../src/data/brachytherapy/rectum";

// Component Imports
import SectionCard from "../src/components/brachytherapy/SectionCard";
import QuickRefPanel from "../src/components/brachytherapy/QuickRefPanel";
import DiagramPanel from "../src/components/brachytherapy/DiagramPanel";

// ══════════════════════════════════════════════════════════════════════════════
// COLOUR SYSTEM (Legacy Fallbacks)
// ══════════════════════════════════════════════════════════════════════════════
const C = {
  bg:      "#f8fafc",
  card:    "#ffffff",
  card2:   "#f1f5f9",
  border:  "#e2e8f0",
  text:    "#0f172a",
  sub:     "#475569",
  dim:     "#64748b",
  // site accents
  cyan:    "#0891b2",
  cyanBg:  "#ecfeff",
  cyanBd:  "#cffafe",
  pink:    "#db2777",
  pinkBg:  "#fdf2f8",
  pinkBd:  "#fce7f3",
  amber:   "#d97706",
  amberBg: "#fffbeb",
  amberBd: "#fef3c7",
  emerald: "#059669",
  emeraldBg:"#ecfdf5",
  emeraldBd:"#d1fae5",
  indigo:  "#4f46e5",
  indigoBg: "#eef2ff",
  indigoBd: "#e0e7ff",
  orange:  "#ea580c",
  orangeBg: "#fff7ed",
  orangeBd: "#ffedd5",
};

const SITES: Record<string, any> = {
  prostate: { label: "Prostate", icon: "💎", primary: C.cyan,    bg: C.cyanBg,    border: C.cyanBd },
  vault:    { label: "Vault",    icon: "🎀", primary: C.pink,    bg: C.pinkBg,    border: C.pinkBd },
  skin:     { label: "Skin",     icon: "🧴", primary: C.amber,   bg: C.amberBg,   border: C.amberBd },
  cervix:   { label: "Cervix",   icon: "🌺", primary: C.emerald, bg: C.emeraldBg, border: C.emeraldBd },
  breast:   { label: "Breast",   icon: "🌸", primary: C.indigo,  bg: C.indigoBg,  border: C.indigoBd },
  esophagus:{ label: "Esophagus",icon: "🥖", primary: C.orange,  bg: C.orangeBg,  border: C.orangeBd },
  bronchus: { label: "Bronchus", icon: "🫁", primary: "#86EFAC", bg: "rgba(134,239,172,0.09)", border: "rgba(134,239,172,0.28)" },
  anal:     { label: "Anal",     icon: "⭕", primary: "#F472B6", bg: "rgba(244,114,182,0.09)", border: "rgba(244,114,182,0.28)" },
  rectum:   { label: "Rectum",   icon: "🔭", primary: "#60A5FA", bg: "rgba(96,165,250,0.09)", border: "rgba(96,165,250,0.28)" },
};

const KB: Record<string, any[]> = {
  prostate: prostateData,
  vault:    vaultData,
  skin:     skinData,
  cervix:   cervixData,
  breast:   breastData,
  esophagus:esophagusData,
  bronchus: bronchusData,
  anal:     analData,
  rectum:   rectumData,
};

export default function BrachytherapyReference() {
  const [activeSite, setActiveSite] = useState("prostate");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"content" | "diagram">("content");
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const site = SITES[activeSite];
  const data = KB[activeSite];

  const filtered = useMemo(() => {
    if (!search) return data;
    const s = search.toLowerCase();
    return data.filter((sec: any) => 
      sec.title.toLowerCase().includes(s) || 
      sec.subs.some((sub: any) => sub.title.toLowerCase().includes(s) || sub.body.toLowerCase().includes(s))
    );
  }, [data, search]);

  return (
    <div className="min-h-screen bg-bg-secondary pb-20 px-6 sm:px-10 pt-10 text-text-primary">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-sky-100 rounded-xl">
              <Activity size={28} className="text-sky-600" />
            </div>
            <h1 className="text-3xl font-black tracking-tight text-text-primary">Brachytherapy Reference</h1>
          </div>
          <p className="text-sm font-medium text-text-muted pl-1">
            Clinical protocols, dosimetry & anatomy guides
          </p>
        </header>

        {/* Site Selector */}
        <div className="grid grid-cols-3 gap-3">
          {Object.entries(SITES).map(([id, cfg]) => (
            <button
              key={id}
              onClick={() => { setActiveSite(id); setOpenSection(null); }}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                activeSite === id 
                  ? "bg-white dark:bg-slate-900 shadow-md scale-105 z-10" 
                  : "bg-white/80 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-2xs hover:shadow-sm"
              }`}
              style={{ 
                borderColor: activeSite === id ? cfg.primary : undefined,
                borderWidth: activeSite === id ? '2px' : '1px'
              }}
            >
              <span className="text-2xl mb-1">{cfg.icon}</span>
              <span className={`text-xs font-black uppercase tracking-widest ${activeSite === id ? "" : "text-slate-700 dark:text-slate-300"}`} style={{ color: activeSite === id ? cfg.primary : undefined }}>
                {cfg.label}
              </span>
            </button>
          ))}
        </div>

        {/* Search & Tabs */}
        <div className="space-y-4">
          <div className="relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input
              type="text"
              placeholder={`Search ${site.label} topics...`}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-2xs focus:ring-2 focus:ring-sky-500 outline-none transition-all text-sm font-medium"
            />
          </div>

          <div className="flex bg-white dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-inner">
            {[
              { id: "content", label: "Content", icon: FileText },
              { id: "diagram", label: "Diagrams", icon: ImageIcon },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${tab === t.id ? "text-slate-900 font-bold shadow-sm" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"}`}
                style={{ backgroundColor: tab === t.id ? site.primary : "transparent" }}
              >
                <t.icon size={16} />
                {t.label.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="min-h-[400px]">
          <AnimatePresence mode="wait">
            {tab === "content" ? (
              <motion.div
                key="content"
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-3"
              >
                {filtered.length === 0 ? (
                  <div className="text-center py-24 bg-bg-primary border border-[var(--border-color)] rounded-3xl space-y-4">
                    <div className="p-4 bg-bg-secondary rounded-full w-fit mx-auto">
                      <Search size={40} className="text-text-secondary" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-base font-bold text-text-primary">No results found</p>
                      <p className="text-sm text-text-muted font-medium">Try searching for different keywords</p>
                    </div>
                  </div>
                ) : (
                  filtered.map((sec: any, idx: number) => (
                    <SectionCard
                      key={sec.id}
                      section={sec}
                      color={site.primary}
                      isOpen={openSection === sec.id}
                      onToggle={() => setOpenSection(p => p===sec.id ? null : sec.id)}
                      idx={idx}
                      cardColor={C.card}
                      card2Color={C.card2}
                      borderColor={C.border}
                      textColor={C.text}
                      subTextColor={C.sub}
                      dimColor={C.dim}
                    />
                  ))
                )}
              </motion.div>
            ) : (
              <motion.div
                key="diagram"
                initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-4"
              >
                <div className="bg-bg-primary border border-[var(--border-color)] rounded-3xl p-8 shadow-2xs">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 rounded-lg" style={{ backgroundColor: site.primary + '15' }}>
                      <ImageIcon size={20} style={{ color: site.primary }} />
                    </div>
                    <div className="text-xs font-black uppercase tracking-widest font-mono" style={{ color: site.primary }}>
                      {activeSite.toUpperCase()} APPLICATOR / GEOMETRY DIAGRAM
                    </div>
                  </div>
                  <DiagramPanel siteId={activeSite} primaryColor={site.primary} dimColor={C.dim} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <footer className="mt-20 pt-10 border-t border-[var(--border-color)] text-center">
          <p className="text-[11px] text-text-secondary font-bold tracking-wide uppercase mb-2">Evidence-Based Reference</p>
          <p className="text-[11px] text-text-muted font-medium leading-relaxed italic">
            Clinical data synthesized from ABS, GEC-ESTRO, and institutional guidelines.<br />
            Always verify with current departmental protocols.
          </p>
        </footer>

        {/* Disclaimer */}
        <div className="mt-8 p-6 rounded-3xl border border-[var(--border-color)] bg-bg-primary shadow-2xs">
          <div className="flex items-center gap-3 mb-3">
             <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: site.primary }}></div>
             <div className="text-xs font-black uppercase tracking-widest font-mono text-text-secondary">
               CLINICAL DISCLAIMER
             </div>
          </div>
          <p className="text-[11px] leading-relaxed font-medium text-text-muted">
            This application is for educational reference only. It does not constitute medical advice. Radiation oncologists and physicists must exercise clinical judgment and verify all data against primary sources before patient treatment.
          </p>
        </div>
      </div>

      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-bg-secondary backdrop-blur-sm z-[100]"
            />
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-full max-w-sm bg-bg-primary shadow-2xl z-[110] flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg" style={{ backgroundColor: site.primary + '15' }}>
                    <BookOpen size={20} style={{ color: site.primary }} />
                  </div>
                  <h3 className="font-bold text-text-primary">Quick Reference</h3>
                </div>
                <button onClick={() => setIsSidebarOpen(false)} className="text-text-secondary hover:text-text-muted transition-colors">
                  <XCircle size={24} />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6">
                <div className="flex items-center gap-2 mb-6">
                  <div className="text-xs font-black text-sky-600 uppercase tracking-widest bg-sky-50 px-2 py-1 rounded-md">
                    ⚡ {site.label}
                  </div>
                </div>
                <QuickRefPanel siteData={data} color={site.primary} card2Color={C.card2} dimColor={C.dim} />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {!isSidebarOpen && (
        <motion.button 
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsSidebarOpen(true)}
          className="fixed right-6 bottom-6 w-14 h-14 rounded-full shadow-lg shadow-sky-200/50 flex items-center justify-center z-50 text-text-primary"
          style={{ backgroundColor: site.primary }}
        >
          <BookOpen size={24} />
        </motion.button>
      )}
    </div>
  );
}
