import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import SubAccordion from './SubAccordion';

interface SectionCardProps {
  section: any;
  color: string;
  isOpen: boolean;
  onToggle: () => void;
  idx: number;
  cardColor: string;
  card2Color: string;
  borderColor: string;
  textColor: string;
  subTextColor: string;
  dimColor: string;
}

const SectionCard: React.FC<SectionCardProps> = ({ 
  section, color, isOpen, onToggle, 
}) => {
  return (
    <div className={`mb-3 rounded-2xl border overflow-hidden transition-all duration-200 ${
      isOpen
        ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 shadow-md'
        : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-2xs'
    }`}>
      <button 
        onClick={onToggle}
        className="w-full flex items-center gap-3.5 p-4 text-left cursor-pointer bg-transparent border-none"
      >
        <div 
          className="w-9 h-9 rounded-xl flex items-center justify-center text-lg font-black transition-all flex-shrink-0"
          style={{
            backgroundColor: isOpen ? color : 'rgba(148, 163, 184, 0.15)',
            color: isOpen ? '#ffffff' : color,
          }}
        >
          {section.icon}
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 transition-colors">
            {section.title}
          </h3>
          {!isOpen && (
            <p className="text-xs font-mono font-bold text-slate-600 dark:text-slate-400 mt-0.5">
              {section.subs.length} topics
            </p>
          )}
        </div>
        <div 
          className="w-7 h-7 rounded-full flex items-center justify-center transition-all duration-200"
          style={{
            backgroundColor: isOpen ? `${color}22` : 'transparent',
            color: isOpen ? color : '#94a3b8',
            transform: isOpen ? 'rotate(180deg)' : 'none',
          }}
        >
          <ChevronDown size={16} />
        </div>
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
              {section.subs.map((sub: any) => (
                <SubAccordion 
                  key={sub.id} 
                  sub={sub} 
                  color={color} 
                  dimColor="#94a3b8" 
                  subColor="#334155" 
                  borderColor="rgba(226, 232, 240, 0.6)" 
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SectionCard;
