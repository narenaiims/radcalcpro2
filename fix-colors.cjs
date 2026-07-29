const fs = require('fs');
const path = require('path');

const dirs = ['pages', 'components'];

const replacements = [
  // backgrounds
  { regex: /bg-slate-900\/[0-9]+/g, replace: 'bg-bg-secondary' },
  { regex: /bg-slate-900(?!-)/g, replace: 'bg-bg-secondary' },
  { regex: /bg-slate-800\/[0-9]+/g, replace: 'bg-black/5 dark:bg-white/10' },
  { regex: /bg-slate-800(?!-)/g, replace: 'bg-black/10 dark:bg-white/10' },
  { regex: /bg-gray-800\/[0-9]+/g, replace: 'bg-black/5 dark:bg-white/10' },
  { regex: /bg-gray-800(?!-)/g, replace: 'bg-black/10 dark:bg-white/10' },
  { regex: /bg-gray-900\/[0-9]+/g, replace: 'bg-bg-secondary' },
  { regex: /bg-gray-900(?!-)/g, replace: 'bg-bg-secondary' },
  { regex: /bg-white\/5/g, replace: 'bg-black/5 dark:bg-white/5' },
  { regex: /bg-white\/10/g, replace: 'bg-black/10 dark:bg-white/10' },
  { regex: /bg-slate-50(?!-)/g, replace: 'bg-bg-secondary' },
  { regex: /bg-slate-100(?!-)/g, replace: 'bg-black/5 dark:bg-white/5' },
  
  // text colors
  { regex: /text-white\/[0-9]+/g, replace: 'text-text-muted' },
  { regex: /text-white(?!-)/g, replace: 'text-text-primary' },
  { regex: /text-slate-400/g, replace: 'text-text-secondary' },
  { regex: /text-slate-300/g, replace: 'text-text-secondary' },
  { regex: /text-slate-500/g, replace: 'text-text-muted' },
  { regex: /text-slate-900/g, replace: 'text-text-primary' },
  { regex: /text-slate-800/g, replace: 'text-text-primary' },
  { regex: /text-slate-700/g, replace: 'text-text-primary' },
  { regex: /text-gray-400/g, replace: 'text-text-secondary' },
  { regex: /text-gray-300/g, replace: 'text-text-secondary' },
  { regex: /text-gray-500/g, replace: 'text-text-muted' },
  { regex: /text-gray-900/g, replace: 'text-text-primary' },
  
  // cyan and others for light mode contrast
  { regex: /text-cyan-400/g, replace: 'text-cyan-600 dark:text-cyan-400' },
  { regex: /text-cyan-300/g, replace: 'text-cyan-700 dark:text-cyan-300' },
  { regex: /text-blue-400/g, replace: 'text-blue-600 dark:text-blue-400' },
  { regex: /text-blue-300/g, replace: 'text-blue-700 dark:text-blue-300' },
  { regex: /text-emerald-400/g, replace: 'text-emerald-600 dark:text-emerald-400' },
  { regex: /text-emerald-300/g, replace: 'text-emerald-700 dark:text-emerald-300' },
  { regex: /text-amber-400/g, replace: 'text-amber-600 dark:text-amber-400' },
  { regex: /text-amber-500(?!-)/g, replace: 'text-amber-600 dark:text-amber-500' },
  { regex: /text-indigo-400/g, replace: 'text-indigo-600 dark:text-indigo-400' },
  { regex: /text-purple-400/g, replace: 'text-purple-600 dark:text-purple-400' },
  
  // borders
  { regex: /border-slate-800\/[0-9]+/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-slate-800(?!-)/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-slate-700\/[0-9]+/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-slate-700(?!-)/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-gray-800\/[0-9]+/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-gray-800(?!-)/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-gray-700\/[0-9]+/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-gray-700(?!-)/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-white\/10/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-white\/20/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-white\/5/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-slate-200(?!-)/g, replace: 'border-[var(--border-color)]' },
  { regex: /border-gray-200(?!-)/g, replace: 'border-[var(--border-color)]' },
  
  // hover states
  { regex: /hover:bg-slate-800\/[0-9]+/g, replace: 'hover:bg-black/10 dark:hover:bg-white/10' },
  { regex: /hover:bg-slate-800(?!-)/g, replace: 'hover:bg-black/10 dark:hover:bg-white/10' },
  { regex: /hover:bg-gray-800\/[0-9]+/g, replace: 'hover:bg-black/10 dark:hover:bg-white/10' },
  { regex: /hover:bg-gray-800(?!-)/g, replace: 'hover:bg-black/10 dark:hover:bg-white/10' },
  { regex: /hover:bg-slate-700\/[0-9]+/g, replace: 'hover:bg-black/10 dark:hover:bg-white/10' },
  { regex: /hover:bg-slate-700(?!-)/g, replace: 'hover:bg-black/10 dark:hover:bg-white/10' },
  { regex: /hover:bg-white\/10/g, replace: 'hover:bg-black/10 dark:hover:bg-white/10' },
  { regex: /hover:bg-white\/5/g, replace: 'hover:bg-black/5 dark:hover:bg-white/5' },
  { regex: /hover:bg-slate-100/g, replace: 'hover:bg-black/5 dark:hover:bg-white/5' },
  { regex: /hover:bg-slate-200/g, replace: 'hover:bg-black/10 dark:hover:bg-white/10' },

  // extra fixes for some light themes backgrounds manually set to bg-white
  { regex: /bg-white(?!(\/|-))/g, replace: 'bg-bg-primary' },
];

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;
  
  replacements.forEach(({ regex, replace }) => {
    if (regex.test(content)) {
      content = content.replace(regex, replace);
      changed = true;
    }
  });
  
  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${filePath}`);
  }
}

function traverse(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      traverse(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      processFile(fullPath);
    }
  }
}

dirs.forEach(traverse);
console.log('Done.');
