import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import ContentBlock from './ContentBlock';

interface SubAccordionProps {
  sub: any;
  color: string;
  dimColor: string;
  subColor: string;
  borderColor: string;
}

const SubAccordion: React.FC<SubAccordionProps> = ({ sub, color }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-slate-200 dark:border-slate-800 last:border-b-0">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-left px-4 py-3 flex items-center justify-between transition-colors bg-transparent border-none hover:bg-slate-100/50 dark:hover:bg-slate-800/50 cursor-pointer"
      >
        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
          {sub.title}
        </span>
        <ChevronDown 
          size={16}
          className="transition-transform duration-200 flex-shrink-0"
          style={{
            transform: isOpen ? "rotate(180deg)" : "none",
            color: isOpen ? color : '#94a3b8',
          }}
        />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div 
              className="px-4 pb-4 pt-1 ml-4 border-l-2 my-1"
              style={{ borderLeftColor: color }}
            >
              <ContentBlock body={sub.body} color={color} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SubAccordion;
