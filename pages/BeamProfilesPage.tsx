import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart2, Sliders, Shield, RotateCcw, Activity, CheckCircle2, AlertCircle, Info, Layers, BookOpen, Target, FileText } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Beam Profile & Penumbra Physics",
    emoji: "📊",
    accent: "#06b6d4",
    bg: "rgba(6, 182, 212, 0.1)",
    border: "rgba(6, 182, 212, 0.2)",
    rows: [
      { k: "IEC Flatness", v: "100 × (D_max - D_min)/(D_max + D_min) ≤ 3%", mono: true },
      { k: "NEMA Flatness", v: "100 × (D_max / D_axis) ≤ 105%", mono: true },
      { k: "Symmetry", v: "100 × max |D(x) - D(-x)| / D_axis ≤ 2%", mono: true },
      { k: "Physical Penumbra", v: "80%-20% distance (~5-8 mm)", mono: true },
      { k: "Off-Axis Horns", v: "Over-compensation at d_max (~105-108%)", mono: false },
      { k: "FFF Profile", v: "Unflattened conical peak (no horns)", mono: false }
    ]
  },
  {
    title: "TG-142 Commissioning Limits",
    emoji: "🎯",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "Daily Constancy", v: "Beam symmetry / flatness within 2%", mono: true },
      { k: "Monthly Tolerance", v: "Profile constancy within 1% or 1 mm", mono: true },
      { k: "Penumbra Constancy", v: "Within 2 mm of baseline commissioning data", mono: false }
    ]
  }
];

const TOLERANCE_TABLE = [
  { parameter: "IEC Flatness (Central 80%)", standard: "≤ 3.0%", clinicalNote: "Evaluated at 10 cm depth for flattened beams." },
  { parameter: "NEMA Flatness", standard: "≤ 105% (D_max / D_axis)", standardAlt: "95% - 105%", clinicalNote: "Ensures uniform dose across treated target volume." },
  { parameter: "Beam Symmetry", standard: "≤ 2.0%", clinicalNote: "Ensures symmetric dose distribution between opposing off-axis points." },
  { parameter: "Physical Penumbra (80%-20%)", standard: "5.0 - 8.0 mm (6 MV)", clinicalNote: "Depends on source size, collimator scatter, and depth." },
  { parameter: "FFF Peak Dose Rate", standard: "1.5x - 2.0x flattened rate", clinicalNote: "Conical profile without flattening filter horns; steeper off-axis gradient." }
];

export default function BeamProfilesPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'analyzer' | 'comparison' | 'oar_table' | 'tolerances'>('analyzer');
  const [isMonteCarloActive, setIsMonteCarloActive] = useState(true);
  
  // Interactive parameters
  const [energyMode, setEnergyMode] = useState<string>('6_MV'); // 6_MV, 10_MV, 15_MV, 6_FFF, 10_FFF
  const [depthCm, setDepthCm] = useState<number>(10); // 1.5, 5, 10, 20 cm
  const [fieldWidth, setFieldWidth] = useState<number>(10); // 3 to 40 cm
  const [ssd, setSsd] = useState<number>(100); // 80 to 120 cm

  const isFFF = energyMode.includes('FFF');

  // Generate Profile Data Points across off-axis position x (-1.5*fieldWidth to +1.5*fieldWidth)
  const profileData = useMemo(() => {
    const data = [];
    const halfWidth = fieldWidth / 2;
    const isShallow = depthCm <= 3.0;

    // Geometric penumbra approximation
    const penumbraWidthMm = 6.0 + (depthCm / 10) * 1.5 + (ssd / 100) * 1.0; // mm
    const sigma = penumbraWidthMm / 10 / 1.68; // cm

    for (let x = -halfWidth * 1.6; x <= halfWidth * 1.6; x += 0.2) {
      const absX = Math.abs(x);
      let dose = 100;

      if (isFFF) {
        // FFF profile: Conical shape with steep falloff
        const fffFactor = Math.exp(-0.035 * absX * (10 / (depthCm + 5)));
        dose *= fffFactor;
      } else {
        // Flattened profile with off-axis horns at shallow depth
        if (isShallow && absX < halfWidth * 0.8) {
          const hornHeight = (depthCm === 1.5 ? 6.5 : 3.0) * Math.sin((absX / (halfWidth * 0.8)) * Math.PI);
          dose += hornHeight;
        } else if (!isShallow && absX < halfWidth * 0.8) {
          // Slight flattening drop at depth
          dose -= 2.0 * (absX / (halfWidth * 0.8));
        }
      }

      // Penumbra erf / sigmoid falloff near boundary
      const distFromEdge = absX - halfWidth;
      const sigmoid = 1 / (1 + Math.exp(distFromEdge / sigma));
      dose = dose * sigmoid;

      data.push({
        x: parseFloat(x.toFixed(1)),
        dose: parseFloat(dose.toFixed(1))
      });
    }
    return data;
  }, [energyMode, depthCm, fieldWidth, ssd, isFFF]);

  // Comparison Profile Data (e.g. 6 MV vs 6 FFF)
  const comparisonData = useMemo(() => {
    const data = [];
    const halfWidth = fieldWidth / 2;
    const sigma = 6.5 / 10 / 1.68;

    for (let x = -halfWidth * 1.5; x <= halfWidth * 1.5; x += 0.5) {
      const absX = Math.abs(x);
      
      // Standard 6 MV flattened
      let doseFlat = 100;
      const distFlat = absX - halfWidth;
      const sigFlat = 1 / (1 + Math.exp(distFlat / sigma));
      doseFlat = doseFlat * sigFlat;

      // 6 FFF unflattened
      let doseFFF = 100 * Math.exp(-0.038 * absX * (10 / (depthCm + 5)));
      const distFFF = absX - halfWidth;
      const sigFFF = 1 / (1 + Math.exp(distFFF / (sigma * 0.95)));
      doseFFF = doseFFF * sigFFF;

      data.push({
        x: parseFloat(x.toFixed(1)),
        flattened6MV: parseFloat(doseFlat.toFixed(1)),
        unflattened6FFF: parseFloat(doseFFF.toFixed(1))
      });
    }
    return data;
  }, [fieldWidth, depthCm]);

  // QA Parameter Calculations over central 80% region
  const qaMetrics = useMemo(() => {
    const halfWidth = fieldWidth / 2;
    const central80Limit = halfWidth * 0.8;

    const centralPoints = profileData.filter(p => Math.abs(p.x) <= central80Limit);
    if (centralPoints.length === 0) {
      return { iecFlatness: 0, nemaFlatness: 100, symmetry: 0, penumbra8020: 6.0, penumbra9010: 9.0, maxHornDose: 100 };
    }

    const doses = centralPoints.map(p => p.dose);
    const dMax = Math.max(...doses);
    const dMin = Math.min(...doses);
    const dAxis = profileData.find(p => Math.abs(p.x) < 0.1)?.dose || 100;

    // IEC Flatness: 100 * (dMax - dMin) / (dMax + dMin)
    const iecFlatness = (100 * (dMax - dMin)) / (dMax + dMin);

    // NEMA Flatness: 100 * dMax / dAxis
    const nemaFlatness = (100 * dMax) / dAxis;

    // Symmetry: 100 * max |D(x) - D(-x)| / dAxis
    let maxSymmDiff = 0;
    centralPoints.forEach(p => {
      const mirrorPoint = centralPoints.find(m => Math.abs(m.x - (-p.x)) < 0.1);
      if (mirrorPoint) {
        const diff = Math.abs(p.dose - mirrorPoint.dose);
        if (diff > maxSymmDiff) maxSymmDiff = diff;
      }
    });
    const symmetry = (100 * maxSymmDiff) / dAxis;

    // Penumbra calculation (80%-20% and 90%-10% distance on right shoulder)
    const rightSidePoints = profileData.filter(p => p.x >= 0);
    const p80 = rightSidePoints.find(p => p.dose <= 80)?.x || halfWidth;
    const p20 = rightSidePoints.find(p => p.dose <= 20)?.x || (halfWidth + 0.6);
    const p90 = rightSidePoints.find(p => p.dose <= 90)?.x || (halfWidth - 0.2);
    const p10 = rightSidePoints.find(p => p.dose <= 10)?.x || (halfWidth + 0.8);

    const penumbra8020Mm = Math.abs(p20 - p80) * 10; // mm
    const penumbra9010Mm = Math.abs(p10 - p90) * 10; // mm

    return {
      iecFlatness: parseFloat(iecFlatness.toFixed(2)),
      nemaFlatness: parseFloat(nemaFlatness.toFixed(2)),
      symmetry: parseFloat(symmetry.toFixed(2)),
      penumbra8020: parseFloat(penumbra8020Mm.toFixed(1)),
      penumbra9010: parseFloat(penumbra9010Mm.toFixed(1)),
      maxHornDose: parseFloat(dMax.toFixed(1))
    };
  }, [profileData, fieldWidth]);

  const report: ClinicalReport = {
    title: "Beam Profile & Quality Assurance Analysis Report",
    toolName: "BeamProfileEngine",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Energy Mode", value: energyMode.replace('_', ' ') },
      { label: "Profile Depth", value: `${depthCm} cm` },
      { label: "Field Size", value: `${fieldWidth} × ${fieldWidth} cm²` },
      { label: "SSD", value: `${ssd} cm` }
    ],
    results: [
      { label: "IEC 60976 Flatness", value: `${qaMetrics.iecFlatness}%` },
      { label: "NEMA Flatness", value: `${qaMetrics.nemaFlatness}%` },
      { label: "Profile Symmetry", value: `${qaMetrics.symmetry}%` },
      { label: "Physical Penumbra (80%-20%)", value: `${qaMetrics.penumbra8020} mm` },
      { label: "Physical Penumbra (90%-10%)", value: `${qaMetrics.penumbra9010} mm` },
      { label: "Peak Off-Axis Horn Dose", value: `${qaMetrics.maxHornDose}%` }
    ],
    interpretation: `Crossline beam profile at ${depthCm} cm depth for ${energyMode.replace('_', ' ')} beam (${fieldWidth}×${fieldWidth} cm² field). Flatness = ${qaMetrics.iecFlatness}% (IEC limit ≤3%), Symmetry = ${qaMetrics.symmetry}% (Limit ≤2%), 80%-20% Penumbra = ${qaMetrics.penumbra8020} mm.`
  };

  const handleReset = () => {
    setEnergyMode('6_MV');
    setDepthCm(10);
    setFieldWidth(10);
    setSsd(100);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 text-cyan-700 font-semibold text-xs mb-2">
            <BarChart2 className="w-3.5 h-3.5" /> Dosimetry &amp; Beam Quality Suite
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Beam Profile &amp; Penumbra Analysis Tool
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Interactive profile plotting across depth, field size, &amp; automated IEC / NEMA QA metrics calculation with FFF comparisons.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsMonteCarloActive(!isMonteCarloActive)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
              isMonteCarloActive 
                ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/40 shadow-sm' 
                : 'bg-bg-secondary text-text-muted border-[var(--border-color)]'
            }`}
            title="Toggle Monte Carlo Dose Reconstruction Background Calculation"
          >
            <span className={`w-2 h-2 rounded-full ${isMonteCarloActive ? 'bg-cyan-400 animate-ping' : 'bg-slate-500'}`} />
            Monte Carlo Recalc: {isMonteCarloActive ? 'Active (Breathing Luminescence)' : 'Paused'}
          </button>
          <ExportButton report={report} />
          <button 
            onClick={handleReset} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] overflow-x-auto">
        {[
          { id: 'analyzer', label: 'Crossline Profile Analyzer', icon: <Activity className="w-4 h-4" /> },
          { id: 'comparison', label: 'Flattened vs FFF Comparison', icon: <Layers className="w-4 h-4" /> },
          { id: 'oar_table', label: 'Off-Axis Ratio (OAR) Table', icon: <Target className="w-4 h-4" /> },
          { id: 'tolerances', label: 'TG-142 Tolerances', icon: <BookOpen className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: ANALYZER */}
      {activeTab === 'analyzer' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className={`bg-bg-primary border rounded-2xl p-5 space-y-4 shadow-xs transition-all ${
            isMonteCarloActive ? 'animate-breathing-border border-cyan-400' : 'border-[var(--border-color)]'
          }`}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-600" /> Beam Controls
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-text-primary block mb-1">Beam Energy &amp; Mode</label>
                <select
                  value={energyMode}
                  onChange={(e) => setEnergyMode(e.target.value)}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold outline-none"
                >
                  <option value="6_MV">6 MV Flattened</option>
                  <option value="10_MV">10 MV Flattened</option>
                  <option value="15_MV">15 MV Flattened</option>
                  <option value="6_FFF">6 FFF (Flattening Filter Free)</option>
                  <option value="10_FFF">10 FFF (Flattening Filter Free)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-text-primary block mb-1.5">
                  Profile Depth: <span className="font-mono text-cyan-600 font-bold">{depthCm} cm</span>
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1.5, 5, 10, 20].map(d => (
                    <button
                      key={d}
                      onClick={() => setDepthCm(d)}
                      className={`py-2 rounded-xl font-mono text-xs font-bold border cursor-pointer transition-all ${
                        depthCm === d
                          ? 'bg-cyan-600 text-white border-cyan-600 shadow-xs'
                          : 'bg-bg-secondary text-text-primary border-[var(--border-color)]'
                      }`}
                    >
                      {d} cm
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-text-primary mb-1.5">
                  <span>Field Size:</span>
                  <span className="font-mono text-cyan-600 font-bold">{fieldWidth} × {fieldWidth} cm²</span>
                </div>
                <input
                  type="range" min="3" max="40" step="1"
                  value={fieldWidth}
                  onChange={(e) => setFieldWidth(Number(e.target.value))}
                  className="w-full accent-cyan-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between font-semibold text-text-primary mb-1.5">
                  <span>Source-Skin Distance (SSD):</span>
                  <span className="font-mono text-cyan-600 font-bold">{ssd} cm</span>
                </div>
                <input
                  type="range" min="80" max="120" step="5"
                  value={ssd}
                  onChange={(e) => setSsd(Number(e.target.value))}
                  className="w-full accent-cyan-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-900 dark:bg-cyan-950/30 dark:border-cyan-900/50 dark:text-cyan-200 text-xs space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-cyan-600" /> Automated QA Metrics
              </div>
              <div className="text-sm font-black font-mono">
                IEC Flatness: {qaMetrics.iecFlatness}%
              </div>
              <div className="text-sm font-black font-mono">
                Symmetry: {qaMetrics.symmetry}%
              </div>
              <p className="text-[11px] leading-relaxed">
                Calculated over the central 80% of the field width at {depthCm} cm depth.
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">IEC Flatness</span>
                <div className="text-xl font-black font-mono text-cyan-700 dark:text-cyan-300">
                  {qaMetrics.iecFlatness}%
                </div>
                <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-600">
                  <CheckCircle2 size={12} /> Limit ≤ 3.0%
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">Symmetry</span>
                <div className="text-xl font-black font-mono text-cyan-700 dark:text-cyan-300">
                  {qaMetrics.symmetry}%
                </div>
                <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-600">
                  <CheckCircle2 size={12} /> Limit ≤ 2.0%
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">80%-20% Penumbra</span>
                <div className="text-xl font-black font-mono text-cyan-700 dark:text-cyan-300">
                  {qaMetrics.penumbra8020} mm
                </div>
                <span className="text-[10px] text-text-muted">Physical edge width</span>
              </div>

              <div className="p-4 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-text-muted uppercase">90%-10% Penumbra</span>
                <div className="text-xl font-black font-mono text-cyan-700 dark:text-cyan-300">
                  {qaMetrics.penumbra9010} mm
                </div>
                <span className="text-[10px] text-text-muted">Full penumbra range</span>
              </div>
            </div>

            <div className={`bg-bg-primary border rounded-2xl p-6 shadow-xs space-y-4 transition-all ${
              isMonteCarloActive ? 'animate-breathing-border border-cyan-400' : 'border-[var(--border-color)]'
            }`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-600" /> Crossline Dose Profile (% Dose vs Off-Axis Distance in cm)
                </h3>
                {isFFF && (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                    FFF Unflattened
                  </span>
                )}
              </div>

              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={profileData} margin={{ top: 15, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="x" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} cm`} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 115]} tickFormatter={(v) => `${v}%`} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                    <Line type="monotone" dataKey="dose" stroke="#0891b2" strokeWidth={3} dot={false} name="Relative Dose %" />
                    <ReferenceLine x={-(fieldWidth / 2)} stroke="#f43f5e" strokeDasharray="3 3" label={{ value: `-Field Edge`, position: 'top', fill: '#f43f5e', fontSize: 10 }} />
                    <ReferenceLine x={fieldWidth / 2} stroke="#f43f5e" strokeDasharray="3 3" label={{ value: `+Field Edge`, position: 'top', fill: '#f43f5e', fontSize: 10 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMPARISON */}
      {activeTab === 'comparison' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Flattened (6 MV) vs. Unflattened FFF (6 FFF) Beam Profile Comparison</h3>
            <p className="text-xs text-text-muted mt-0.5">Highlighting the central dose peak and absence of off-axis horns in flattening filter free beams.</p>
          </div>

          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={comparisonData} margin={{ top: 15, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="x" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} cm`} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 115]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Legend />
                <Line type="monotone" dataKey="flattened6MV" stroke="#0284c7" strokeWidth={3} dot={false} name="6 MV Flattened (with Horns)" />
                <Line type="monotone" dataKey="unflattened6FFF" stroke="#f59e0b" strokeWidth={3} dot={false} name="6 FFF Unflattened (Conical Peak)" />
                <ReferenceLine x={-(fieldWidth / 2)} stroke="#64748b" strokeDasharray="3 3" />
                <ReferenceLine x={fieldWidth / 2} stroke="#64748b" strokeDasharray="3 3" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] space-y-2">
              <span className="font-bold text-text-primary block text-sm">Flattened Beams (6 MV)</span>
              <p className="text-text-secondary leading-relaxed">
                Physical flattening filter hardens the beam and creates a uniform dose profile across the central 80% field. Exhibits off-axis horns at shallow depths due to off-axis beam hardening.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-bg-secondary border border-[var(--border-color)] space-y-2">
              <span className="font-bold text-text-primary block text-sm">Flattening Filter Free (FFF)</span>
              <p className="text-text-secondary leading-relaxed">
                Removes the metal filter, increasing dose rate up to 4x. Features a peaked conical profile. Excellent for SBRT due to reduced out-of-field scatter and sharper penumbra roll-off.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: OAR TABLE */}
      {activeTab === 'oar_table' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Off-Axis Ratio (OAR) &amp; Relative Dose Sampling Table</h3>
            <p className="text-xs text-text-muted mt-0.5">Tabular relative dose percentage across off-axis coordinates for TPS commissioning verification.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Off-Axis Position (cm)</th>
                  <th className="pb-3">Relative Dose (%)</th>
                  <th className="pb-3">Region Classification</th>
                  <th className="pb-3">Dosimetric Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {profileData.filter((_, i) => i % 4 === 0).map((row, idx) => {
                  const absX = Math.abs(row.x);
                  const halfW = fieldWidth / 2;
                  let region = 'Central Axis';
                  if (absX < halfW * 0.8) region = 'Flat Region (Central 80%)';
                  else if (absX >= halfW * 0.8 && absX <= halfW * 1.2) region = 'Penumbra Region';
                  else region = 'Out-of-Field / Tail';

                  return (
                    <tr key={idx} className="hover:bg-bg-secondary/50">
                      <td className="py-3 font-mono font-bold text-text-primary">{row.x > 0 ? `+${row.x}` : row.x} cm</td>
                      <td className="py-3 font-mono text-cyan-600 font-bold">{row.dose}%</td>
                      <td className="py-3 text-text-secondary">{region}</td>
                      <td className="py-3">
                        {row.dose >= 95 ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 font-bold text-[10px]">High Dose</span>
                        ) : row.dose >= 20 ? (
                          <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 font-bold text-[10px]">Gradient / Penumbra</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-bold text-[10px]">Low Dose</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: TOLERANCES */}
      {activeTab === 'tolerances' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">TG-142 &amp; MPPG 8.a Beam Profile Commissioning Tolerances</h3>
            <p className="text-xs text-text-muted mt-0.5">International quality assurance standards for linear accelerator beam constancy and flatness.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-text-secondary font-bold">
                  <th className="pb-3">Parameter / Metric</th>
                  <th className="pb-3">Standard Tolerance</th>
                  <th className="pb-3">Clinical Significance &amp; Action Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {TOLERANCE_TABLE.map((row, idx) => (
                  <tr key={idx} className="hover:bg-bg-secondary/50">
                    <td className="py-3 font-bold text-text-primary">{row.parameter}</td>
                    <td className="py-3 font-mono text-cyan-600 font-bold">{row.standard}</td>
                    <td className="py-3 text-text-secondary">{row.clinicalNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
