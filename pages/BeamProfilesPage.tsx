import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { BarChart2, Sliders, Shield, RotateCcw, Activity, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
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
  }
];

export default function BeamProfilesPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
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
    <div className="max-w-6xl mx-auto space-y-6 pb-12 px-4 sm:px-6">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-cyan-600" />
            Beam Profile &amp; Penumbra Analysis Tool
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Interactive profile plotting across depth, field size, &amp; automated IEC / NEMA QA metrics calculation
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={handleReset} className="flex items-center gap-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-[var(--border-color)] rounded-lg text-xs font-semibold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls Panel */}
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-600" /> Beam Controls
          </h2>

          <div className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-text-primary block mb-1">Beam Energy &amp; Mode</label>
              <select
                value={energyMode}
                onChange={(e) => setEnergyMode(e.target.value)}
                className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium outline-none"
              >
                <option value="6_MV">6 MV Flattened</option>
                <option value="10_MV">10 MV Flattened</option>
                <option value="15_MV">15 MV Flattened</option>
                <option value="6_FFF">6 FFF (Flattening Filter Free)</option>
                <option value="10_FFF">10 FFF (Flattening Filter Free)</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-text-primary block mb-1">
                Profile Depth: <span className="font-mono text-cyan-600 font-bold">{depthCm} cm</span>
              </label>
              <div className="grid grid-cols-4 gap-1.5 mt-1">
                {[1.5, 5, 10, 20].map(d => (
                  <button
                    key={d}
                    onClick={() => setDepthCm(d)}
                    className={`py-1.5 rounded-lg font-mono text-xs font-bold border cursor-pointer transition-all ${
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
              <label className="font-semibold text-text-primary block mb-1">
                Field Size: <span className="font-mono text-cyan-600 font-bold">{fieldWidth}×{fieldWidth} cm²</span>
              </label>
              <input
                type="range" min="3" max="40" step="1"
                value={fieldWidth}
                onChange={(e) => setFieldWidth(Number(e.target.value))}
                className="w-full accent-cyan-600 cursor-pointer"
              />
            </div>

            <div>
              <label className="font-semibold text-text-primary block mb-1">
                Source-Skin Distance (SSD): <span className="font-mono text-cyan-600 font-bold">{ssd} cm</span>
              </label>
              <input
                type="range" min="80" max="120" step="5"
                value={ssd}
                onChange={(e) => setSsd(Number(e.target.value))}
                className="w-full accent-cyan-600 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Profile Chart & QA Analysis */}
        <div className="lg:col-span-2 space-y-6">
          {/* Automated QA Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-text-muted uppercase">IEC Flatness</span>
              <div className="text-xl font-black font-mono text-cyan-700 dark:text-cyan-300">
                {qaMetrics.iecFlatness}%
              </div>
              <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-600">
                <CheckCircle2 size={12} /> Limit ≤ 3.0%
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-text-muted uppercase">Symmetry</span>
              <div className="text-xl font-black font-mono text-cyan-700 dark:text-cyan-300">
                {qaMetrics.symmetry}%
              </div>
              <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-600">
                <CheckCircle2 size={12} /> Limit ≤ 2.0%
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-text-muted uppercase">80%-20% Penumbra</span>
              <div className="text-xl font-black font-mono text-cyan-700 dark:text-cyan-300">
                {qaMetrics.penumbra8020} mm
              </div>
              <span className="text-[10px] text-text-muted">Physical edge width</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-bg-primary border border-[var(--border-color)] shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-text-muted uppercase">90%-10% Penumbra</span>
              <div className="text-xl font-black font-mono text-cyan-700 dark:text-cyan-300">
                {qaMetrics.penumbra9010} mm
              </div>
              <span className="text-[10px] text-text-muted">Full penumbra range</span>
            </div>
          </div>

          {/* Beam Profile Line Chart */}
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-600" /> Beam Crossline Dose Profile (% Dose vs Off-Axis Distance in cm)
              </h3>
              {isFFF && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                  FFF Unflattened Spectrum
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
    </div>
  );
}
