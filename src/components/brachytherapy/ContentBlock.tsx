import React from 'react';

interface ContentBlockProps {
  body: string;
  color: string;
}

const ContentBlock: React.FC<ContentBlockProps> = ({ body, color }) => {
  if (!body) return null;
  
  const sections = body.split('\n\n');

  return (
    <div className="space-y-3 text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-relaxed font-medium pt-1">
      {sections.map((section, idx) => {
        const lines = section.split('\n');
        
        if (lines.length > 1 && (lines[0].startsWith('•') || lines[0].startsWith('1.'))) {
             return (
               <ul key={idx} className="space-y-2 pl-2">
                 {lines.map((line, i) => (
                   <li key={i} className="flex gap-2">
                     <span style={{ color }} className="font-bold min-w-[1.25em] flex-shrink-0">{line.match(/^([•\d.]+)/)?.[1]}</span>
                     <span className="text-slate-800 dark:text-slate-200">{line.replace(/^[•\d.]+\s*/, '')}</span>
                   </li>
                 ))}
               </ul>
             );
        }

        if (lines[0].trim().endsWith(':') && !lines[0].includes('http')) {
             return (
               <div key={idx} className="my-1">
                 <h4 style={{ color }} className="font-extrabold text-xs uppercase tracking-wider mb-1.5 border-b border-slate-200 dark:border-slate-800 pb-1 inline-block">
                   {lines[0]}
                 </h4>
                 {lines.slice(1).map((l, i) => <p key={i} className="mb-1 text-slate-800 dark:text-slate-200">{l}</p>)}
               </div>
             );
        }

        return <p key={idx} className="text-slate-800 dark:text-slate-200">{section}</p>;
      })}
    </div>
  );
};

export default ContentBlock;
