import React from 'react';
import { ResponsiveContainer, AreaChart, Area, ReferenceLine, ReferenceArea, Tooltip } from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export interface MetricCardProps {
  label: string;
  value: number | string;
  unit?: string;
  trend: number[] | Array<{ value: number; [key: string]: any }>;
  constraint?: {
    max?: number;
    min?: number;
    target?: number;
    label?: string;
  };
  change?: number; // percentage change or slope indicator
  status?: 'optimal' | 'warning' | 'danger' | 'neutral';
  description?: string;
  className?: string;
  sparklineColor?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  unit,
  trend,
  constraint,
  change,
  status = 'neutral',
  description,
  className = '',
  sparklineColor,
}) => {
  // Normalize trend data to array of objects for recharts with zero-axis consideration
  const chartData = trend.map((item, index) => {
    const val = typeof item === 'number' ? item : item.value;
    return { index, value: val };
  });

  // Determine status color, badge styling, micro-dot color, and ambient glow styling
  let badgeBg = 'bg-gradient-to-br from-slate-50 via-slate-100/50 to-slate-200/60 dark:from-slate-800/50 dark:via-slate-800/30 dark:to-slate-900/70 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80';
  let dotColor = 'bg-slate-400';
  let defaultAreaColor = '#64748b'; // slate-500
  let ambientGlowClass = 'hover:shadow-xl hover:shadow-slate-500/10 dark:hover:shadow-slate-900/40 hover:-translate-y-1';

  if (status === 'warning') {
    badgeBg = 'bg-gradient-to-br from-amber-50 via-orange-50/50 to-amber-100/60 dark:from-amber-950/50 dark:via-amber-900/30 dark:to-amber-950/70 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/80';
    dotColor = 'bg-amber-500 animate-pulse';
    defaultAreaColor = '#f59e0b'; // amber-500
    ambientGlowClass = 'hover:shadow-2xl hover:shadow-amber-500/15 dark:hover:shadow-amber-900/30 hover:-translate-y-1 ring-1 ring-amber-500/20';
  } else if (status === 'danger') {
    badgeBg = 'bg-gradient-to-br from-rose-50 via-red-50/50 to-rose-100/60 dark:from-rose-950/50 dark:via-rose-900/30 dark:to-rose-950/70 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/80';
    dotColor = 'bg-rose-500 animate-pulse';
    defaultAreaColor = '#ef4444'; // rose-500
    ambientGlowClass = 'hover:shadow-2xl hover:shadow-rose-500/20 dark:hover:shadow-rose-900/35 hover:-translate-y-1 ring-1 ring-rose-500/30';
  } else if (status === 'optimal') {
    badgeBg = 'bg-gradient-to-br from-emerald-50 via-teal-50/50 to-emerald-100/60 dark:from-emerald-950/50 dark:via-emerald-900/30 dark:to-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/80';
    dotColor = 'bg-emerald-500';
    defaultAreaColor = '#10b981'; // emerald-500
    ambientGlowClass = 'hover:shadow-2xl hover:shadow-emerald-500/15 dark:hover:shadow-emerald-900/30 hover:-translate-y-1 ring-1 ring-emerald-500/20';
  }

  const areaColor = sparklineColor || defaultAreaColor;

  // Determine trend direction
  const isPositiveChange = change !== undefined && change > 0;
  const isNegativeChange = change !== undefined && change < 0;

  // Format value with fractional alignment simulation (tabular-nums)
  const formattedValue = typeof value === 'number' 
    ? value.toLocaleString(undefined, { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }) 
    : value;

  return (
    <div className={`relative p-5 rounded-2xl bg-white/85 dark:bg-slate-900/90 backdrop-blur-2xl border border-white/20 dark:border-slate-800/80 shadow-sm transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] ${ambientGlowClass} flex flex-col justify-between overflow-hidden ${className}`}>
      {/* Specular Top-Rim Highlight Line (iOS Glass Edge) */}
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 dark:via-white/15 to-transparent pointer-events-none" />
      {/* Dynamic Ambient Glow Backdrop (Fitness Ring Aesthetics) */}
      <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full blur-3xl opacity-10 dark:opacity-25 pointer-events-none transition-all duration-500 group-hover:opacity-30" style={{ backgroundColor: areaColor }} />
      {/* Header & Status Micro-Pill */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </h4>
          {description && (
            <p className="font-sans text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              {description}
            </p>
          )}
        </div>
        
        {status !== 'neutral' && (
          <span className={`px-2.5 py-0.5 text-[10px] font-semibold rounded-full border flex items-center gap-1.5 ${badgeBg} shadow-2xs`}>
            <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
            <span className="tracking-wide uppercase">{status}</span>
          </span>
        )}
      </div>

      {/* Main Value with JetBrains Mono & Fractional Alignment + Change Indicator */}
      <div className="flex items-baseline justify-between my-2">
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-black font-mono tabular-nums tracking-tight text-slate-900 dark:text-white transition-all duration-200">
            {formattedValue}
          </span>
          {unit && (
            <span className="font-sans text-xs font-semibold text-slate-500 dark:text-slate-400">
              {unit}
            </span>
          )}
        </div>

        {change !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-mono font-bold tabular-nums ${isPositiveChange ? 'text-emerald-600 dark:text-emerald-400' : isNegativeChange ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500'}`}>
            {isPositiveChange ? <TrendingUp className="w-3.5 h-3.5" /> : isNegativeChange ? <TrendingDown className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
            <span>{isPositiveChange ? `+${change}` : change}%</span>
          </div>
        )}
      </div>

      {/* Constraint Indicator info if present */}
      {constraint && (
        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mb-2 px-0.5">
          <span className="font-sans">Clinical Constraint:</span>
          <span className="font-mono font-bold tabular-nums text-slate-700 dark:text-slate-300">
            {constraint.max !== undefined ? `Max: ${constraint.max}${unit || ''}` : ''}
            {constraint.min !== undefined ? ` Min: ${constraint.min}${unit || ''}` : ''}
            {constraint.target !== undefined ? ` Target: ${constraint.target}${unit || ''}` : ''}
          </span>
        </div>
      )}

      {/* Zero-Axis Kinetic Sparkline with Contextual Threshold Reference Band */}
      <div className="h-16 w-full mt-1 -mb-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 6, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`gradient-${label.replace(/[^a-zA-Z0-9]/g, '-')}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={areaColor} stopOpacity={0.4} />
                <stop offset="95%" stopColor={areaColor} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-slate-900 text-white text-[10px] px-2.5 py-1 rounded-md shadow-lg font-mono tabular-nums border border-slate-700">
                      <span className="text-slate-400 mr-1.5">Value:</span>
                      <strong className="text-white">{payload[0].value}</strong> {unit || ''}
                    </div>
                  );
                }
                return null;
              }}
            />
            {/* Safe Zone Shading / Reference Area when min and max are specified */}
            {constraint?.min !== undefined && constraint?.max !== undefined && (
              <ReferenceArea
                y1={constraint.min}
                y2={constraint.max}
                fill={areaColor}
                fillOpacity={0.08}
              />
            )}
            {/* Micro-Sparkline Baseline Zero Indicator */}
            <ReferenceLine
              y={0}
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-800"
              strokeWidth={1}
            />
            {constraint?.max !== undefined && (
              <ReferenceLine
                y={constraint.max}
                stroke="#ef4444"
                strokeDasharray="3 3"
                strokeWidth={1}
              />
            )}
            {constraint?.min !== undefined && (
              <ReferenceLine
                y={constraint.min}
                stroke="#3b82f6"
                strokeDasharray="3 3"
                strokeWidth={1}
              />
            )}
            <Area
              type="monotone"
              dataKey="value"
              stroke={areaColor}
              strokeWidth={2}
              fillOpacity={1}
              fill={`url(#gradient-${label.replace(/[^a-zA-Z0-9]/g, '-')})`}
              isAnimationActive={true}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

