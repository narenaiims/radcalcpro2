import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Beaker, ShieldAlert, BookOpen, AlertCircle, Info, ChevronRight } from 'lucide-react';
import { oarLimitsData } from './oarLimitsData';

type FractionationMode = 'conventional' | 'hypo25' | 'hypo30';

const OARDoseLimitsPage: React.FC = () => {
  const [activeMode, setActiveMode] = useState<FractionationMode>('conventional');
  const [expandedRegions, setExpandedRegions] = useState<string[]>([oarLimitsData[0].region]);
  const [searchQuery, setSearchQuery] = useState('');

  const toggleRegion = (region: string) => {
    setExpandedRegions((prev) =>
      prev.includes(region) ? prev.filter((r) => r !== region) : [...prev, region]
    );
  };

  const expandAll = () => setExpandedRegions(oarLimitsData.map((r) => r.region));
  const collapseAll = () => setExpandedRegions([]);

  // Filter based on search query
  const filteredData = oarLimitsData.map(regionBlock => {
    const matchedLimits = regionBlock.limits.filter(limit => {
      const modeData = limit[activeMode] || [];
      return limit.organ.toLowerCase().includes(searchQuery.toLowerCase()) ||
        modeData.some(text => text.toLowerCase().includes(searchQuery.toLowerCase()));
    });
    return {
      ...regionBlock,
      limits: matchedLimits,
      isMatch: matchedLimits.length > 0 || regionBlock.region.toLowerCase().includes(searchQuery.toLowerCase())
    };
  }).filter(regionBlock => regionBlock.isMatch || regionBlock.limits.length > 0);

  return (
    <div className="max-w-5xl mx-auto space-y-6 lg:space-y-8 animate-fade-in pb-20">
      {/* Header section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 lg:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
          <ShieldAlert className="w-48 h-48 text-blue-900" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-sm mb-4">
              <ShieldAlert className="w-4 h-4" />
              Reference Guide
            </div>
            <h1 className="text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight mb-3">
              OAR Dose Constraints
            </h1>
            <p className="text-slate-500 text-lg leading-relaxed">
              Organ at Risk constraints compiled per QUANTEC, TG-101, NCCN, and ASTRO/ASCO guidelines.
            </p>
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <div className="lg:col-span-8 space-y-6">
          {/* Controls */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sticky top-4 z-20">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
              
              <div className="flex bg-slate-100 p-1 rounded-lg w-full sm:w-auto">
                <button
                  onClick={() => setActiveMode('conventional')}
                  className={`flex-1 sm:flex-none px-4 py-2 rounded-md text-sm font-semibold transition-all ${
                    activeMode === 'conventional'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Conventional (1.8–2 Gy)
                </button>
                <button
                  onClick={() => setActiveMode('hypo25')}
                  className={`flex-1 sm:flex-none px-4 py-2 rounded-md text-sm font-semibold transition-all ${
                    activeMode === 'hypo25'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  2.5 Gy/#
                </button>
                <button
                  onClick={() => setActiveMode('hypo30')}
                  className={`flex-1 sm:flex-none px-4 py-2 rounded-md text-sm font-semibold transition-all ${
                    activeMode === 'hypo30'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  3 Gy/#
                </button>
              </div>

              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Search organs or limits..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value) expandAll();
                  }}
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
                <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>

            </div>
          </div>

          {/* Warning for hypofractionation modes */}
          {/* Limits List */}
          <div className="space-y-4">
            <div className="flex justify-end gap-3 px-2">
               <button onClick={expandAll} className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors">Expand All</button>
               <span className="text-slate-300">|</span>
               <button onClick={collapseAll} className="text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors">Collapse All</button>
            </div>

            {filteredData.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                <p className="text-slate-500 font-medium">No matches found for "{searchQuery}"</p>
                <button onClick={() => setSearchQuery('')} className="mt-2 text-sm text-blue-600 hover:underline">Clear search</button>
              </div>
            ) : (
              filteredData.map((regionBlock) => (
                <div key={regionBlock.region} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200">
                  <button
                    onClick={() => toggleRegion(regionBlock.region)}
                    className="w-full flex items-center justify-between p-4 lg:p-5 bg-slate-50/50 hover:bg-slate-50 transition-colors"
                  >
                    <h2 className="text-lg font-bold text-slate-800 text-left">{regionBlock.region}</h2>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-400 bg-white px-2 py-1 rounded-md border border-slate-200 shadow-sm">
                        {regionBlock.limits.length} Organs
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-slate-400 transition-transform duration-300 ${
                          expandedRegions.includes(regionBlock.region) ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {expandedRegions.includes(regionBlock.region) && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="p-4 lg:p-5 border-t border-slate-100 space-y-4">
                          {regionBlock.limits.length === 0 ? (
                            <p className="text-sm text-slate-500 italic">No organs match search criteria in this region.</p>
                          ) : (
                            regionBlock.limits.map((limit, idx) => (
                              <div key={idx} className="group p-4 rounded-lg bg-slate-50/50 border border-slate-100 hover:border-blue-100 hover:bg-blue-50/30 transition-colors">
                                <h3 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                                  {limit.organ}
                                </h3>
                                <ul className="space-y-2 pl-3">
                                  {limit[activeMode] && limit[activeMode]!.length > 0 ? (
                                    limit[activeMode]!.map((text, tIdx) => (
                                      <li key={tIdx} className="text-sm text-slate-600 leading-relaxed relative pl-3">
                                        <span className="absolute left-0 top-2 w-1 h-1 rounded-full bg-slate-300"></span>
                                        {text}
                                      </li>
                                    ))
                                  ) : (
                                    <li className="text-sm text-slate-400 italic pl-3">Constraints not yet defined for this fractionation.</li>
                                  )}
                                </ul>
                              </div>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900 text-white rounded-xl shadow-sm p-6 sticky top-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Info className="w-5 h-5 text-blue-400" />
              </div>
              <h3 className="font-bold text-lg">General Guidelines</h3>
            </div>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <ChevronRight className="w-4 h-4 text-blue-400 flex-shrink-0 mt-1" />
                <p className="text-sm text-slate-300 leading-relaxed">
                  These constraints apply specifically to <strong className="text-white">
                    {activeMode === 'conventional' ? 'conventional fractionation (1.8–2.0 Gy per fraction)' :
                     activeMode === 'hypo25' ? 'moderate hypofractionation (2.5 Gy per fraction)' :
                     'moderate hypofractionation (3.0 Gy per fraction)'}
                  </strong>. SBRT/SRS limits differ significantly.
                </p>
              </li>
              <li className="flex items-start gap-3">
                <ChevronRight className="w-4 h-4 text-blue-400 flex-shrink-0 mt-1" />
                <p className="text-sm text-slate-300 leading-relaxed">
                  Always interpret limits in the context of the specific patient, concurrent systemic therapies, and clinical goals (curative vs palliative).
                </p>
              </li>
              <li className="flex items-start gap-3">
                <ChevronRight className="w-4 h-4 text-blue-400 flex-shrink-0 mt-1" />
                <p className="text-sm text-slate-300 leading-relaxed">
                  Maximum dose (<strong className="text-white">Dmax</strong>) in QUANTEC is strictly defined as a volume ≤ 0.03cc, not a singular voxel point dose.
                </p>
              </li>
            </ul>

            <div className="mt-6 pt-6 border-t border-slate-700/50">
              <div className="text-xs text-slate-400 flex items-center justify-between">
                <span>Sources</span>
                <span className="font-semibold text-slate-300">QUANTEC, NCCN</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OARDoseLimitsPage;
