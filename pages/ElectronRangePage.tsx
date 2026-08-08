import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Activity, Sliders, Shield, RotateCcw, Zap, Layers, Grid, Compass, AlertTriangle, Info } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Electron Beam Physics",
    emoji: "⚡",
    accent: "#8b5cf6",
    bg: "rgba(139, 92, 246, 0.1)",
    border: "rgba(139, 92, 246, 0.2)",
    rows: [
      { k: "Mean Surface Energy", v: "E_0 ≈ 2.33 × R_50", mono: true },
      { k: "Practical Range", v: "R_p (cm) ≈ E_0 / 2", mono: true },
      { k: "Therapeutic Depth", v: "R_90 ≈ E_0 / 3.2 | R_80 ≈ E_0 / 2.8", mono: true },
      { k: "Lateral Equilibrium Radius", v: "r_eq ≈ 1.5 × √(E_0) cm", mono: true },
      { k: "Bremsstrahlung Tail", v: "~0.5% - 2.5% photon dose", mono: false },
      { k: "Surface Dose", v: "75% - 95% (increases with E_0)", mono: true },
      { k: "CET Rule", v: "d_eq = d_tissue × CET", mono: true }
    ]
  }
];

const TISSUE_CET = [
  { name: 'Water / Soft Tissue', cet: 1.00, density: '1.00 g/cm³' },
  { name: 'Cortical Bone', cet: 1.65, density: '1.85 g/cm³' },
  { name: 'Compact Bone', cet: 1.50, density: '1.60 g/cm³' },
  { name: 'Spongy / Trabecular Bone', cet: 1.10, density: '1.20 g/cm³' },
  { name: 'Fat', cet: 0.92, density: '0.92 g/cm³' },
  { name: 'Lung (Deflated)', cet: 0.50, density: '0.50 g/cm³' },
  { name: 'Lung (Inflated)', cet: 0.25, density: '0.25 g/cm³' },
  { name: 'Air Cavity', cet: 0.00, density: '0.001 g/cm³' },
];

export default function ElectronRangePage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'pdd' | 'heterogeneity' | 'cutout' | 'oblique'>('pdd');

  // Electron parameters
  const [energyE0, setEnergyE0] = useState<number>(12); // MeV
  const [targetDepth, setTargetDepth] = useState<number>(3.0); // cm
  
  // Heterogeneity & Bolus state
  const [tissueType, setTissueType] = useState<string>('Cortical Bone');
  const [tissueThickness, setTissueThickness] = useState<number>(1.5); // cm
  const [bolusThickness, setBolusThickness] = useState<number>(0.5); // cm

  // Cutout parameters
  const [cutoutWidth, setCutoutWidth] = useState<number>(4.0); // cm
  const [cutoutLength, setCutoutLength] = useState<number>(4.0); // cm
  const [applicatorSize, setApplicatorSize] = useState<number>(10); // 10x10 cm

  // Oblique incidence parameters
  const [entryAngle, setEntryAngle] = useState<number>(30); // degrees

  // Key depth metrics
  const rp = useMemo(() => energyE0 / 2.0, [energyE0]); // Practical range (cm)
  const r50 = useMemo(() => energyE0 / 2.33, [energyE0]); // Half-value depth (cm)
  const r90 = useMemo(() => energyE0 / 3.2, [energyE0]); // 90% depth (cm)
  const r80 = useMemo(() => energyE0 / 2.8, [energyE0]); // 80% depth (cm)
  const dmax0 = useMemo(() => Math.min(3.0, 0.2 * Math.pow(energyE0, 0.8) + 0.6), [energyE0]); // depth of dmax
  const surfaceDose0 = useMemo(() => Math.min(96, 74 + energyE0 * 0.9), [energyE0]);
  const bremsTail = useMemo(() => 0.5 + 0.08 * energyE0, [energyE0]);

  // Lateral equilibrium requirement
  const reqEquilRadius = useMemo(() => 1.5 * Math.sqrt(energyE0), [energyE0]); // cm
  const reqEquilSquare = useMemo(() => 2.11 * Math.sqrt(energyE0), [energyE0]); // cm

  // Cutout Output Factor (OF) calculation (Khan's Gaussian approximation)
  const cutoutEqSquare = useMemo(() => {
    return (2 * cutoutWidth * cutoutLength) / (cutoutWidth + cutoutLength);
  }, [cutoutWidth, cutoutLength]);

  const outputFactor = useMemo(() => {
    const ratio = cutoutEqSquare / reqEquilSquare;
    if (ratio >= 1) return 1.0;
    // Exponential drop off when smaller than equilibrium
    const of = 1.0 - Math.exp(-1.6 * Math.pow(ratio, 1.8));
    return parseFloat(Math.max(0.35, Math.min(1.0, of)).toFixed(3));
  }, [cutoutEqSquare, reqEquilSquare]);

  // Oblique impact metrics
  const cosAngle = useMemo(() => Math.cos((entryAngle * Math.PI) / 180), [entryAngle]);
  const obliqueSurfaceDose = useMemo(() => {
    const inc = (100 - surfaceDose0) * Math.pow(1 - cosAngle, 1.1);
    return Math.min(99.5, surfaceDose0 + inc);
  }, [surfaceDose0, cosAngle]);
  const obliqueDmax = useMemo(() => dmax0 * cosAngle, [dmax0, cosAngle]);
  const obliqueR90 = useMemo(() => r90 * cosAngle, [r90, cosAngle]);

  // Heterogeneity & Bolus calculation
  const selectedCETObj = TISSUE_CET.find(t => t.name === tissueType) || TISSUE_CET[1];
  const equivalentWaterDepth = useMemo(() => tissueThickness * selectedCETObj.cet, [tissueThickness, selectedCETObj]);
  const depthShift = useMemo(() => tissueThickness - equivalentWaterDepth, [tissueThickness, equivalentWaterDepth]);
  
  // Required bolus to pull R90 or dmax to desired depth
  const requiredBolusForTarget = useMemo(() => {
    // If target depth < r90, bolus = r90 - targetDepth
    const needed = r90 - targetDepth;
    return needed > 0 ? parseFloat(needed.toFixed(1)) : 0;
  }, [r90, targetDepth]);

  // PDD Data Curve
  const pdpData = useMemo(() => {
    const data = [];
    const maxD = rp * 1.5;
    for (let d = 0; d <= maxD; d += 0.1) {
      let dose = 100;
      const effectiveD = d + bolusThickness;
      
      if (effectiveD <= dmax0) {
        // Buildup region
        dose = surfaceDose0 + (100 - surfaceDose0) * Math.pow(effectiveD / dmax0, 0.7);
      } else if (effectiveD <= rp) {
        // Falloff region
        const frac = (effectiveD - dmax0) / (rp - dmax0);
        dose = 100 - frac * (100 - bremsTail);
      } else {
        // Bremsstrahlung tail
        dose = bremsTail * Math.exp(-0.2 * (effectiveD - rp));
      }
      if (dose < bremsTail) dose = bremsTail;

      data.push({
        depth: parseFloat(d.toFixed(1)),
        dose: parseFloat(dose.toFixed(1)),
        obliqueDose: parseFloat((dose * (obliqueSurfaceDose / surfaceDose0)).toFixed(1))
      });
    }
    return data;
  }, [energyE0, dmax0, rp, surfaceDose0, bremsTail, bolusThickness, obliqueSurfaceDose]);

  const report: ClinicalReport = {
    title: "Electron Beam Physics & Cutout Modeler Clinical Report",
    toolName: "ElectronPhysicsEngine",
    parameters: [
      { label: "Nominal Surface Energy (E0)", value: `${energyE0} MeV` },
      { label: "Selected Cutout Dimensions", value: `${cutoutWidth} × ${cutoutLength} cm² (Eq Sq: ${cutoutEqSquare.toFixed(1)} cm)` },
      { label: "Tissue Heterogeneity", value: `${tissueType} (${tissueThickness} cm, CET: ${selectedCETObj.cet})` },
      { label: "Beam Incidence Angle", value: `${entryAngle}°` },
      { label: "Applied Bolus", value: `${bolusThickness} cm` }
    ],
    results: [
      { label: "Practical Range (Rp)", value: `${rp.toFixed(1)} cm` },
      { label: "Therapeutic Depth (R90)", value: `${r90.toFixed(1)} cm` },
      { label: "Half-Value Depth (R50)", value: `${r50.toFixed(1)} cm` },
      { label: "Lateral Equilibrium Req.", value: `${reqEquilSquare.toFixed(1)} cm side` },
      { label: "Cutout Output Factor (OF)", value: `${outputFactor}` },
      { label: "Oblique Surface Dose", value: `${obliqueSurfaceDose.toFixed(1)}%` },
    ],
    interpretation: `Electron beam of ${energyE0} MeV yields Rp = ${rp.toFixed(1)} cm, R90 = ${r90.toFixed(1)} cm. Small cutout OF estimation is ${outputFactor} (lateral equilibrium boundary: ${reqEquilSquare.toFixed(1)} cm). Heterogeneous tissue layer shifts effective depth by ${depthShift >= 0 ? '+' : ''}${depthShift.toFixed(2)} cm water-equivalent.`
  };

  const handleReset = () => {
    setEnergyE0(12);
    setTargetDepth(3.0);
    setTissueType('Cortical Bone');
    setTissueThickness(1.5);
    setBolusThickness(0.0);
    setCutoutWidth(4.0);
    setCutoutLength(4.0);
    setEntryAngle(0);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 px-4 sm:px-6">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Zap className="w-5 h-5 text-purple-600" />
            Electron Beam Physics &amp; Cutout Modeler
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Full PDD profiling, small cutout output factor drop, CET heterogeneity correction, and oblique entry shift
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={handleReset} className="flex items-center gap-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-[var(--border-color)] rounded-lg text-xs font-semibold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
            <RotateCcw className="w-3.5 h-3.5" /> Reset All
          </button>
        </div>
      </div>

      {/* Top Energy Control Panel */}
      <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Zap className="w-4 h-4 text-purple-600" /> Nominal Surface Energy ($E_0$) Selection
          </label>
          <div className="flex flex-wrap gap-1.5">
            {[6, 9, 12, 15, 18, 20].map((e) => (
              <button
                key={e}
                onClick={() => setEnergyE0(e)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  energyE0 === e
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-bg-secondary text-text-primary hover:bg-purple-50 dark:hover:bg-purple-950/40'
                }`}
              >
                {e} MeV
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-2 border-t border-[var(--border-color)] text-xs">
          <div className="p-2.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40">
            <span className="text-[10px] font-bold text-text-muted uppercase">Practical Range ($R_p$)</span>
            <div className="text-base font-black text-purple-700 dark:text-purple-300 font-mono mt-0.5">{rp.toFixed(1)} cm</div>
            <span className="text-[9.5px] text-text-muted">≈ E0 / 2.0</span>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40">
            <span className="text-[10px] font-bold text-text-muted uppercase">Therapeutic ($R_{90}$)</span>
            <div className="text-base font-black text-purple-700 dark:text-purple-300 font-mono mt-0.5">{r90.toFixed(1)} cm</div>
            <span className="text-[9.5px] text-text-muted">≈ E0 / 3.2</span>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40">
            <span className="text-[10px] font-bold text-text-muted uppercase">Depth ($R_{80}$)</span>
            <div className="text-base font-black text-purple-700 dark:text-purple-300 font-mono mt-0.5">{r80.toFixed(1)} cm</div>
            <span className="text-[9.5px] text-text-muted">≈ E0 / 2.8</span>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40">
            <span className="text-[10px] font-bold text-text-muted uppercase">Half-Value ($R_{50}$)</span>
            <div className="text-base font-black text-purple-700 dark:text-purple-300 font-mono mt-0.5">{r50.toFixed(1)} cm</div>
            <span className="text-[9.5px] text-text-muted">≈ E0 / 2.33</span>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40">
            <span className="text-[10px] font-bold text-text-muted uppercase">Surface Dose ($D_0$)</span>
            <div className="text-base font-black text-purple-700 dark:text-purple-300 font-mono mt-0.5">{surfaceDose0.toFixed(0)}%</div>
            <span className="text-[9.5px] text-text-muted">at skin surface</span>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40">
            <span className="text-[10px] font-bold text-text-muted uppercase">Bremsstrahlung</span>
            <div className="text-base font-black text-purple-700 dark:text-purple-300 font-mono mt-0.5">{bremsTail.toFixed(1)}%</div>
            <span className="text-[9.5px] text-text-muted">photon contamination</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-white dark:bg-slate-900 p-1 rounded-2xl border border-[var(--border-color)] shadow-2xs">
        {[
          { id: 'pdd', label: 'Interactive PDD Profile', icon: Activity },
          { id: 'heterogeneity', label: 'CET & Bolus Calculator', icon: Layers },
          { id: 'cutout', label: 'Cutout & Output Factor', icon: Grid },
          { id: 'oblique', label: 'Oblique Entry Shift', icon: Compass },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === t.id
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <t.icon size={15} />
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: PDD Profile */}
      {activeTab === 'pdd' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple-600" /> Curve Controls
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-text-primary block mb-1">
                  Custom Energy ($E_0$): <span className="font-mono text-purple-600 font-bold">{energyE0} MeV</span>
                </label>
                <input
                  type="range" min="4" max="22" step="1"
                  value={energyE0}
                  onChange={(e) => setEnergyE0(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="font-semibold text-text-primary block mb-1">
                  Virtual Bolus Overlay: <span className="font-mono text-purple-600 font-bold">{bolusThickness} cm</span>
                </label>
                <input
                  type="range" min="0" max="3" step="0.2"
                  value={bolusThickness}
                  onChange={(e) => setBolusThickness(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
                <p className="text-[10.5px] text-text-muted mt-1">
                  Adding bolus shifts d_max and R90 closer to the skin surface.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/50 text-xs space-y-2">
                <div className="font-bold flex items-center gap-1.5 text-purple-900 dark:text-purple-200">
                  <Shield className="w-4 h-4 text-purple-600" /> Lead Shielding Thickness Rule
                </div>
                <p className="text-[11px] text-purple-800 dark:text-purple-300 leading-relaxed">
                  Required lead cutout shielding thickness:
                  <br />
                  <span className="font-mono font-bold">t_lead (mm) ≈ E0/2 + 1 mm</span>
                  <br />
                  For {energyE0} MeV: <strong className="text-purple-900 dark:text-purple-100">{(energyE0 / 2 + 1).toFixed(1)} mm Lead</strong> (or ~{( (energyE0 / 2 + 1) * 1.2 ).toFixed(1)} mm Cerrobend).
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Activity className="w-4 h-4 text-purple-600" /> Electron Percentage Depth Dose (% DD vs Depth in cm)
            </h3>
            <div className="h-[360px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={pdpData} margin={{ top: 15, right: 25, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="elecGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="depth" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} cm`} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 105]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="dose" stroke="#8b5cf6" strokeWidth={3} fill="url(#elecGrad)" name="Dose %" />
                  <ReferenceLine x={parseFloat(dmax0.toFixed(1))} stroke="#10b981" strokeDasharray="3 3" label={{ value: `d_max (${dmax0.toFixed(1)} cm)`, position: 'top', fill: '#10b981', fontSize: 10 }} />
                  <ReferenceLine x={parseFloat(r90.toFixed(1))} stroke="#3b82f6" strokeDasharray="3 3" label={{ value: `R_90 (${r90.toFixed(1)} cm)`, position: 'top', fill: '#3b82f6', fontSize: 10 }} />
                  <ReferenceLine x={parseFloat(rp.toFixed(1))} stroke="#f43f5e" strokeDasharray="3 3" label={{ value: `R_p (${rp.toFixed(1)} cm)`, position: 'top', fill: '#f43f5e', fontSize: 10 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Heterogeneity & Bolus */}
      {activeTab === 'heterogeneity' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-600" /> Heterogeneity &amp; Target Controls
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-text-primary block mb-1">Tissue Inhomogeneity Type</label>
                <select
                  value={tissueType}
                  onChange={(e) => setTissueType(e.target.value)}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium outline-none"
                >
                  {TISSUE_CET.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} (CET = {t.cet})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-text-primary block mb-1">
                  Tissue Layer Thickness: <span className="font-mono text-purple-600 font-bold">{tissueThickness} cm</span>
                </label>
                <input
                  type="range" min="0.5" max="5.0" step="0.1"
                  value={tissueThickness}
                  onChange={(e) => setTissueThickness(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="font-semibold text-text-primary block mb-1">
                  Superficial Target Depth (d_target): <span className="font-mono text-purple-600 font-bold">{targetDepth} cm</span>
                </label>
                <input
                  type="range" min="0.5" max="6.0" step="0.1"
                  value={targetDepth}
                  onChange={(e) => setTargetDepth(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-600" /> CET (Coefficient of Equivalent Thickness) Analysis
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-bg-secondary border border-[var(--border-color)] space-y-2 text-xs">
                <span className="font-bold text-text-secondary uppercase text-[11px]">Water-Equivalent Depth (d_eq)</span>
                <div className="text-2xl font-black font-mono text-purple-700 dark:text-purple-300">
                  {equivalentWaterDepth.toFixed(2)} cm
                </div>
                <p className="text-[11px] text-text-muted">
                  Formula: d_eq = t_tissue × CET = {tissueThickness} × {selectedCETObj.cet}
                </p>
                <div className="pt-2 border-t border-[var(--border-color)] text-[11px] text-text-secondary">
                  Shift relative to water: <span className="font-mono font-bold text-purple-600">{depthShift >= 0 ? `+${depthShift.toFixed(2)}` : depthShift.toFixed(2)} cm</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50 space-y-2 text-xs">
                <span className="font-bold text-purple-900 dark:text-purple-200 uppercase text-[11px]">Virtual Bolus Recommendation</span>
                <div className="text-2xl font-black font-mono text-purple-700 dark:text-purple-300">
                  {requiredBolusForTarget > 0 ? `${requiredBolusForTarget} cm Bolus` : 'No Bolus Required'}
                </div>
                <p className="text-[11px] text-purple-800 dark:text-purple-300">
                  Current $R_{90}$ is <span className="font-bold font-mono">{r90.toFixed(1)} cm</span>. Target depth is <span className="font-bold font-mono">{targetDepth} cm</span>.
                </p>
                <p className="text-[10.5px] text-purple-700 dark:text-purple-400">
                  Adding {requiredBolusForTarget} cm bolus pulls $R_{90}$ up to ensure 90% dose covers skin target.
                </p>
              </div>
            </div>

            {/* Reference Table of CET Values */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-text-secondary uppercase">Common Anatomical CET Reference Values</p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-color)] text-text-muted font-mono uppercase text-[10px]">
                      <th className="py-2 px-3">Tissue Medium</th>
                      <th className="py-2 px-3">Mass Density</th>
                      <th className="py-2 px-3">CET Value</th>
                      <th className="py-2 px-3">Clinical Effect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)] text-text-primary">
                    {TISSUE_CET.map((t) => (
                      <tr key={t.name} className={t.name === tissueType ? 'bg-purple-50/60 dark:bg-purple-950/40 font-bold' : ''}>
                        <td className="py-2 px-3">{t.name}</td>
                        <td className="py-2 px-3 font-mono">{t.density}</td>
                        <td className="py-2 px-3 font-mono text-purple-600 dark:text-purple-400">{t.cet}</td>
                        <td className="py-2 px-3 text-text-muted">
                          {t.cet > 1.0 ? 'Attenuates electron range (pulls dose shallower)' : t.cet < 1.0 ? 'Extends electron range (pushes dose deeper)' : 'Standard reference'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Small Cutout Output Factor */}
      {activeTab === 'cutout' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Grid className="w-4 h-4 text-purple-600" /> Cutout Dimensions
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-text-primary block mb-1">
                  Cutout Width ($W$): <span className="font-mono text-purple-600 font-bold">{cutoutWidth} cm</span>
                </label>
                <input
                  type="range" min="1.0" max="15.0" step="0.5"
                  value={cutoutWidth}
                  onChange={(e) => setCutoutWidth(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="font-semibold text-text-primary block mb-1">
                  Cutout Length ($L$): <span className="font-mono text-purple-600 font-bold">{cutoutLength} cm</span>
                </label>
                <input
                  type="range" min="1.0" max="15.0" step="0.5"
                  value={cutoutLength}
                  onChange={(e) => setCutoutLength(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="font-semibold text-text-primary block mb-1">Standard Cone Applicator</label>
                <select
                  value={applicatorSize}
                  onChange={(e) => setApplicatorSize(Number(e.target.value))}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium"
                >
                  <option value={6}>6 × 6 cm² Cone</option>
                  <option value={10}>10 × 10 cm² Cone (Standard Ref)</option>
                  <option value={15}>15 × 15 cm² Cone</option>
                  <option value={20}>20 × 20 cm² Cone</option>
                </select>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Grid className="w-4 h-4 text-purple-600" /> Lateral Equilibrium Loss &amp; Output Factor (OF)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-bg-secondary border border-[var(--border-color)] space-y-2 text-xs">
                <span className="font-bold text-text-secondary uppercase text-[11px]">Lateral Equilibrium Boundary</span>
                <div className="text-xl font-black font-mono text-purple-700 dark:text-purple-300">
                  Side: {reqEquilSquare.toFixed(1)} cm
                </div>
                <p className="text-[11px] text-text-muted">
                  Minimum field side required for full lateral electron scatter equilibrium: S_req = 2.11 × √(E0) = {reqEquilSquare.toFixed(1)} cm.
                </p>
                <div className="text-[11px] text-text-secondary font-mono">
                  Equivalent Square of Cutout: <strong>{cutoutEqSquare.toFixed(1)} cm</strong>
                </div>
              </div>

              <div className={`p-4 rounded-2xl border space-y-2 text-xs ${
                outputFactor < 0.95
                  ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50'
                  : 'bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-900/50'
              }`}>
                <span className="font-bold uppercase text-[11px] text-purple-900 dark:text-purple-200">Cutout Output Factor (OF)</span>
                <div className="text-3xl font-black font-mono text-purple-700 dark:text-purple-300">
                  {outputFactor}
                </div>
                <p className="text-[11px] text-purple-900 dark:text-purple-200">
                  {outputFactor < 0.95
                    ? '⚠️ Cutout is smaller than lateral equilibrium boundary! Dose output drops significantly. Clinical measurement or cutout factor correction is mandatory.'
                    : '✅ Full lateral equilibrium maintained. Minimal output factor change.'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 text-xs space-y-2">
              <p className="font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-purple-600" /> Khan's Gaussian Pencil Beam Scatter Rule
              </p>
              <p className="text-[11.5px] text-purple-800 dark:text-purple-300 leading-relaxed">
                When cutout size S &lt; Seq, lateral electron equilibrium is lost at central axis (d_max shifts shallower and D_max decreases). Output factor is approximated as:
                <br />
                <span className="font-mono font-bold">OF(S) ≈ OF(10x10) × [1 - exp(-1.6 × (S / Seq)^1.8)]</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Oblique Incidence */}
      {activeTab === 'oblique' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Compass className="w-4 h-4 text-purple-600" /> Angle Controls
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-text-primary block mb-1">
                  Incidence Angle (θ): <span className="font-mono text-purple-600 font-bold">{entryAngle}°</span>
                </label>
                <input
                  type="range" min="0" max="60" step="5"
                  value={entryAngle}
                  onChange={(e) => setEntryAngle(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
                <p className="text-[10.5px] text-text-muted mt-1">
                  Angle measured between beam central axis and normal to skin surface.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Compass className="w-4 h-4 text-purple-600" /> Surface Dose Increase &amp; Depth Shift
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-bg-secondary border border-[var(--border-color)] space-y-1 text-xs">
                <span className="font-bold text-text-secondary uppercase text-[10px]">Surface Dose (D_surf)</span>
                <div className="text-2xl font-black font-mono text-purple-700 dark:text-purple-300">
                  {obliqueSurfaceDose.toFixed(1)}%
                </div>
                <p className="text-[10.5px] text-text-muted">
                  Baseline (0°): {surfaceDose0.toFixed(0)}% (Increase: +{(obliqueSurfaceDose - surfaceDose0).toFixed(1)}%)
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-bg-secondary border border-[var(--border-color)] space-y-1 text-xs">
                <span className="font-bold text-text-secondary uppercase text-[10px]">Shifted d_max</span>
                <div className="text-2xl font-black font-mono text-purple-700 dark:text-purple-300">
                  {obliqueDmax.toFixed(2)} cm
                </div>
                <p className="text-[10.5px] text-text-muted">
                  Baseline (0°): {dmax0.toFixed(2)} cm (d_max × cos θ)
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-bg-secondary border border-[var(--border-color)] space-y-1 text-xs">
                <span className="font-bold text-text-secondary uppercase text-[10px]">Shifted R90</span>
                <div className="text-2xl font-black font-mono text-purple-700 dark:text-purple-300">
                  {obliqueR90.toFixed(2)} cm
                </div>
                <p className="text-[10.5px] text-text-muted">
                  Baseline (0°): {r90.toFixed(2)} cm (R90 × cos θ)
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50 text-xs space-y-2">
              <p className="font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> Clinical Implication of Oblique Entry
              </p>
              <p className="text-[11.5px] text-purple-800 dark:text-purple-300 leading-relaxed">
                As incidence angle θ increases beyond 0°:
                <br />
                1. Increased electron side-scattering near skin surface elevates <strong>skin surface dose</strong> (D_surf).
                <br />
                2. Depth of maximum dose (d_max) and 80%/90% depth dose contours <strong>shift closer to skin surface</strong> by factor cos θ.
                <br />
                3. Practical range along central beam axis remains roughly constant, but perpendicular depth coverage shrinks.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
