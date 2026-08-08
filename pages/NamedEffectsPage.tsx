import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { Search, BookOpen, ChevronRight, GraduationCap, Zap, Activity } from 'lucide-react';
import { NAMED_EFFECTS } from '@/src/data/namedEffectsData';
import { NamedEffectIcon }   from '@/src/components/NamedEffectIcon';
import { DynamicEffectIcon } from '@/src/components/DynamicEffectIcon';

const QUICK_REF_DATA = [
  {
    category: "Physics & Dosimetry",
    items: [
      { label: "LET", value: "keV/μm" },
      { label: "RBE (Proton)", value: "1.1" },
      { label: "α/β Early", value: "10 Gy" },
      { label: "α/β Late", value: "3 Gy" },
      { label: "Compton", value: "Dominant MV" },
      { label: "Photoelectric", value: "Dominant kV" },
      { label: "Pair Production", value: "> 1.022 MeV" },
      { label: "Lead K-edge", value: "88 keV" },
      { label: "Iodine K-edge", value: "33 keV" },
    ]
  },
  {
    category: "Radiobiology",
    items: [
      { label: "4 R's", value: "Repair, Redistribution, Reox, Repop" },
      { label: "5th R", value: "Radiosensitivity" },
      { label: "Cell Cycle", value: "G2/M most sensitive" },
      { label: "DNA Repair", value: "NHEJ (fast) / HR (slow)" },
      { label: "OER", value: "2.5 - 3.0" },
      { label: "FLASH", value: "Ultra-high dose rate" },
      { label: "Abscopal", value: "Remote immune effect" },
      { label: "Bystander", value: "Non-targeted cells" },
    ]
  },
  {
    category: "Clinical Concepts",
    items: [
      { label: "Therapeutic Ratio", value: "TCP / NTCP" },
      { label: "NSD", value: "1800 rets" },
      { label: "Hormesis", value: "Low-dose stimulation" },
      { label: "Oxygen Effect", value: "Sensitisation (OER)" },
      { label: "Inverse Square", value: "1/d² intensity drop" },
      { label: "Bragg Peak", value: "Proton depth dose" },
    ]
  }
];

const NamedEffectsPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const SIDEBAR_DATA: KeyFactSection[] = QUICK_REF_DATA.map(sec => ({
    title: sec.category || 'Reference',
    emoji: "📌",
    accent: "#00d4ff",
    bg: "rgba(0, 212, 255, 0.1)",
    border: "rgba(0, 212, 255, 0.3)",
    rows: sec.items.map(item => ({ k: item.label, v: item.value }))
  }));


  const categories = [
    { id: 'all', label: 'All' },
    { id: 'classic', label: 'Classic' },
    { id: 'cell', label: 'Cell' },
    { id: 'dna', label: 'DNA' },
    { id: 'physical', label: 'Physical' },
    { id: 'modern', label: 'Modern' },
    { id: 'eponymous', label: 'Eponymous' },
    { id: 'molecular', label: 'Molecular' },
  ];

  const filteredEffects = useMemo(() => {
    return NAMED_EFFECTS.filter(effect => {
      const matchesSearch = effect.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            effect.definition.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === 'all' || effect.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, activeCategory]);
  
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans pb-12">
      {/* Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-8 px-6 text-center relative overflow-hidden">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
          Radiobiology <span className="text-sky-600 dark:text-sky-400">Named Effects</span>
        </h1>
        <div className="flex gap-2.5 justify-center mt-4 flex-wrap relative z-10">
          <span className="text-xs font-extrabold text-slate-600 dark:text-slate-400 uppercase tracking-wider px-2.5 py-1">{NAMED_EFFECTS.length} Effects</span>
          <span className="font-mono text-xs px-3 py-1 rounded-full border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 font-extrabold">SVG Illustrated</span>
          <span className="font-mono text-xs px-3 py-1 rounded-full border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 font-extrabold">Exam Ready</span>
          <span className="font-mono text-xs px-3 py-1 rounded-full border border-sky-300 dark:border-sky-800 text-sky-900 dark:text-sky-200 bg-sky-50 dark:bg-sky-950/40 font-extrabold">Clinical Uses</span>
        </div>
      </header>

      {/* Controls */}
      <div className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 pb-4 flex gap-2 items-center flex-wrap shadow-xs" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
          <input
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg py-2 pl-10 pr-4 text-sm font-semibold outline-none focus:border-sky-500 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 transition shadow-2xs"
            type="text"
            placeholder="Search effects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`font-mono text-xs px-3 py-2 rounded-lg border transition font-extrabold ${
              activeCategory === cat.id 
                ? 'bg-sky-600 text-white border-sky-600 shadow-xs' 
                : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400 hover:text-slate-900 dark:hover:text-slate-100 bg-white dark:bg-slate-900'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="p-6 max-w-7xl mx-auto">
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          layout
        >
          <AnimatePresence>
            {filteredEffects.map(effect => (
              <motion.div
                key={effect.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:border-sky-400 dark:hover:border-sky-600 transition-all shadow-xs hover:shadow-md group flex flex-col"
              >
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-4 gap-2">
                    <div>
                      <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors leading-tight">{effect.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">{effect.subtitle}</p>
                    </div>
                    <span className="text-[11px] uppercase tracking-wider font-mono px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-extrabold whitespace-nowrap">{effect.category}</span>
                  </div>
                  
                  <div className="mb-4 flex justify-center py-6 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 relative overflow-hidden group-hover:border-sky-300 dark:group-hover:border-sky-700 transition-colors">
                    <div className="absolute inset-0 bg-gradient-to-br from-sky-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    {effect.svgData ? (
                      <div className="w-16 h-16" dangerouslySetInnerHTML={{ __html: effect.svgData }} />
                    ) : (
                      <div className="w-16 h-16 flex items-center justify-center text-sky-600 dark:text-sky-400">
                        <Activity size={32} />
                      </div>
                    )}
                  </div>
                  
                  <p className="text-sm text-slate-800 dark:text-slate-200 mb-5 leading-relaxed flex-1 font-medium">{effect.definition}</p>
                  
                  <div className="space-y-4 mt-auto pt-4 border-t border-slate-200 dark:border-slate-800">
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-1.5 flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400"/> Mechanism</h4>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{effect.mechanism}</p>
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-1.5 flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400"/> Clinical Relevance</h4>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{effect.clinicalRelevance}</p>
                    </div>
                    {effect.examPoints && effect.examPoints.length > 0 && (
                      <div>
                        <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-1.5 flex items-center gap-1.5"><GraduationCap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"/> Exam Points</h4>
                        <ul className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc list-inside space-y-1 font-medium">
                          {effect.examPoints.map((pt, i) => <li key={i}>{pt}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
        {filteredEffects.length === 0 && (
          <p className="text-center text-slate-500 dark:text-slate-400 font-mono mt-10">
            No effects found matching your criteria.
          </p>
        )}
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

export default NamedEffectsPage;

