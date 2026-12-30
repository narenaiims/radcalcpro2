import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trash2, Ghost, History, Download, Filter, AlertCircle } from 'lucide-react';
import { getHistory, deleteHistoryEntry, clearAllHistory, CalcHistoryEntry } from '../lib/db';

interface CalcHistoryPanelProps {
  open: boolean;
  onClose: () => void;
  calculatorId?: string;
}

export const useCalcHistory = (calculatorId?: string, enabled = true) => {
  const [entries, setEntries] = useState<CalcHistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getHistory(calculatorId);
      setEntries(data);
    } finally {
      setLoading(false);
    }
  }, [calculatorId]);

  useEffect(() => {
    if (enabled) {
      refresh();
    }
  }, [enabled, refresh]);

  return { entries, loading, refresh };
};

export const CalcHistoryPanel: React.FC<CalcHistoryPanelProps> = ({ open, onClose, calculatorId: initialCalculatorId }) => {
  const [filterId, setFilterId] = useState<string>(initialCalculatorId || 'all');
  const { entries, loading, refresh } = useCalcHistory(filterId === 'all' ? undefined : filterId, open);
  const [confirming, setConfirming] = useState(false);
  const [availableCalculators, setAvailableCalculators] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    getHistory().then((all) => {
      if (cancelled) return;
      const seen = new Map<string, string>();
      for (const h of all) {
        if (!seen.has(h.calculatorId)) {
          seen.set(h.calculatorId, h.calculatorName || h.calculatorId);
        }
      }
      setAvailableCalculators(Array.from(seen, ([id, name]) => ({ id, name })));
    });
    return () => {
      cancelled = true;
    };
  }, [open, filterId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleDelete = async (id: number) => {
    await deleteHistoryEntry(id);
    refresh();
  };

  const handleClearAll = async () => {
    await clearAllHistory();
    setConfirming(false);
    setAvailableCalculators([]);
    refresh();
  };

  const exportToCSV = () => {
    if (entries.length === 0) return;

    const headers = ['Timestamp', 'Calculator', 'Inputs', 'Outputs', 'Flags'];
    const rows = entries.map(e => [
      new Date(e.timestamp).toISOString(),
      e.calculatorName,
      JSON.stringify(e.inputs).replace(/"/g, '""'),
      JSON.stringify(e.outputs).replace(/"/g, '""'),
      e.flags.join(';')
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `radcalcpro_history_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-sm z-[90]"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 h-full w-80 md:w-96 max-w-[92vw] bg-white text-slate-900 shadow-2xl z-[100] flex flex-col border-l border-slate-200"
          >
            <div className="p-4 flex items-center justify-between border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <History size={18} className="text-blue-600" />
                <h2 className="font-bold tracking-tight text-slate-900">Calculation History</h2>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={exportToCSV}
                  disabled={entries.length === 0}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors disabled:opacity-30 text-slate-700"
                  title="Export to CSV"
                  aria-label="Export to CSV"
                >
                  <Download size={18} />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-700"
                  aria-label="Close history"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center gap-2">
              <Filter size={14} className="text-slate-500 shrink-0" />
              <select
                value={filterId}
                onChange={(e) => setFilterId(e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none flex-1 cursor-pointer"
              >
                <option value="all">All Calculators</option>
                {availableCalculators.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 overscroll-contain bg-slate-50/60 custom-scrollbar">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin rounded-full h-7 w-7 border-2 border-slate-200 border-t-blue-600" />
                </div>
              ) : entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-3">
                  <Ghost size={42} strokeWidth={1.5} />
                  <p className="text-sm font-medium text-slate-500">No calculations found</p>
                </div>
              ) : (
                entries.map((entry) => (
                  <div key={entry.id} className="bg-white border border-slate-200 p-3 rounded-xl text-sm shadow-2xs hover:border-slate-300 transition-colors relative">
                    <div className="flex justify-between items-center text-[10px] text-slate-500 mb-2 font-mono uppercase tracking-wider pr-7">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="bg-blue-50 text-blue-700 border border-blue-100 px-1.5 py-0.5 rounded font-bold truncate">{entry.calculatorName}</span>
                        {entry.flags.includes('fail') && (
                          <span className="flex items-center gap-0.5 text-red-600 font-bold shrink-0">
                            <AlertCircle size={10} /> FAIL
                          </span>
                        )}
                      </div>
                      <span className="shrink-0">{new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Inputs</p>
                        <div className="space-y-1">
                          {Object.entries(entry.inputs).map(([k, v]) => (
                            <div key={k} className="flex justify-between text-[11px] gap-1">
                              <span className="text-slate-600 truncate">{k}:</span>
                              <span className="text-slate-900 font-mono font-medium shrink-0">{typeof v === 'number' ? v.toFixed(1) : String(v)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Results</p>
                        <div className="space-y-1">
                          {Object.entries(entry.outputs).map(([k, v]) => (
                            <div key={k} className="flex justify-between text-[11px] gap-1">
                              <span className="text-slate-600 truncate">{k}:</span>
                              <span className="text-blue-700 font-mono font-bold shrink-0">{typeof v === 'number' ? v.toFixed(2) : String(v)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => entry.id && handleDelete(entry.id)}
                      className="absolute top-2.5 right-2.5 p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                      title="Delete entry"
                      aria-label="Delete entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-white">
              {confirming ? (
                <div className="flex flex-col gap-2">
                  <p className="text-[11px] text-amber-700 font-bold uppercase tracking-wider text-center">Confirm clear all history?</p>
                  <div className="flex gap-2">
                    <button
                      onClick={handleClearAll}
                      className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors"
                    >
                      Yes, Clear
                    </button>
                    <button
                      onClick={() => setConfirming(false)}
                      className="flex-1 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setConfirming(true)}
                  disabled={entries.length === 0}
                  className="w-full py-2.5 flex items-center justify-center gap-2 bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-bold rounded-lg transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Trash2 size={14} /> Clear All History
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
