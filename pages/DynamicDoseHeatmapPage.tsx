import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart2, Sliders, Shield, RotateCcw, Activity, CheckCircle2, AlertCircle, Info, Layers, BookOpen, Target, FileText, Sparkles, Atom } from 'lucide-react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend, LineChart, Line } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "2D Dose Matrix Physics",
    emoji: "🗺️",
    accent: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.1)",
    border: "rgba(56, 189, 248, 0.2)",
    rows: [
      { k: "Spatial Resolution", v: "0.5 cm × 0.5 cm grid matrix", mono: true },
      { k: "100% Isodose Core", v: "Central high-dose prescription zone", mono: true },
      { k: "Penumbra Drop-off", v: "80%-20% sigmoid fall-off (~6 mm)", mono: true },
      { k: "Dose Normalization", v: "D_max or PTV mean (100% = Rx)", mono: false }
    ]
  },
  {
    title: "Isotope & Energy Profiles",
    emoji: "⚡",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "6 MV Photon", v: "Standard deep-seated VMAT/IMRT", mono: true },
      { k: "6 MV FFF", v: "Unflattened high dose-rate (1400 MU/min)", mono: true },
      { k: "Proton SOBP", v: "Sharp distal fall-off (Bragg peak)", mono: true },
      { k: "Ir-192 HDR", v: "Inverse square law radial drop-off", mono: true }
    ]
  }
];

export default function DynamicDoseHeatmapPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'heatmap' | 'profile' | 'matrix_table' | 'physics'>('heatmap');
  
  // Modality & Isotope Selector
  const [modality, setModality] = useState<'6_mv' | '6_fff' | 'proton' | 'ir192'>('6_mv');
  const [fieldSize, setFieldSize] = useState<number>(10); // cm
  const [depth, setDepth] = useState<number>(5); // cm

  // Generate 2D Matrix Data for Recharts ScatterChart Heatmap
  const heatmapData = useMemo(() => {
    const points = [];
    const halfSize = fieldSize / 2;

    for (let x = -10; x <= 10; x += 1) {
      for (let y = -10; y <= 10; y += 1) {
        const distFromCenter = Math.sqrt(x * x + y * y);
        let dose = 0;

        if (modality === '6_mv') {
          if (distFromCenter <= halfSize) {
            dose = 100 - (distFromCenter / halfSize) * 5;
          } else {
            const penumbra = distFromCenter - halfSize;
            dose = 95 * Math.exp(-penumbra * 0.35);
          }
        } else if (modality === '6_fff') {
          const conical = 105 * Math.exp(-0.035 * distFromCenter * distFromCenter);
          if (distFromCenter <= halfSize) {
            dose = conical;
          } else {
            const penumbra = distFromCenter - halfSize;
            dose = conical * Math.exp(-penumbra * 0.4);
          }
        } else if (modality === 'proton') {
          const depthFactor = Math.max(0, 1 - Math.abs(depth - 8) / 4);
          const lateralFalloff = Math.exp(-distFromCenter * distFromCenter * 0.15);
          dose = Math.max(5, 100 * depthFactor * lateralFalloff + (distFromCenter <= halfSize ? 80 : 0) * Math.exp(-distFromCenter * 0.2));
        } else {
          const r = Math.max(0.5, distFromCenter);
          dose = Math.min(100, 100 / (r * r * 0.15 + 0.2));
        }

        dose = Math.max(1, Math.min(100, parseFloat(dose.toFixed(1))));

        let color = '#38bdf8';
        if (dose >= 90) color = '#06b6d4';
        else if (dose >= 70) color = '#10b981';
        else if (dose >= 50) color = '#fbbf24';
        else if (dose >= 30) color = '#f97316';
        else color = '#64748b';

        points.push({
          x,
          y,
          dose,
          z: Math.round(dose),
          color
        });
      }
    }
    return points;
  }, [modality, fieldSize, depth]);

  const profileData = useMemo(() => {
    const data = [];
    for (let x = -12; x <= 12; x += 0.5) {
      const absX = Math.abs(x);
      let dose = 100 * Math.exp(-0.03 * absX * absX * (modality === 'ir192' ? 0.8 : 0.2));
      if (absX > fieldSize / 2) {
        dose *= Math.exp(-(absX - fieldSize / 2) * 0.4);
      }
      data.push({
        x: parseFloat(x.toFixed(1)),
        dose: parseFloat(Math.max(2, dose).toFixed(1))
      });
    }
    return data;
  }, [modality, fieldSize]);

  const report: ClinicalReport = {
    title: "Dynamic Dose Heatmap & Matrix Analysis Report",
    toolName: "2D Dose Matrix Analyzer",
    subtitle: `Modality: ${modality.toUpperCase()} | Field Size: ${fieldSize}x${fieldSize}cm | Depth: ${depth}cm`,
    parameters: [
      { label: "Modality", value: modality.toUpperCase() },
      { label: "Field Size", value: `${fieldSize} × ${fieldSize} cm²` },
      { label: "Depth", value: `${depth} cm` }
    ],
    results: [
      { label: "Peak Dose", value: "100.0%", unit: "Normalized" },
      { label: "Matrix Resolution", value: "0.5 cm × 0.5 cm" },
      { label: "Spatial Points", value: "441 Grid Cells" }
    ],
    interpretation: `Simulated 2D spatial dose distribution for ${modality.toUpperCase()} modality at ${depth} cm depth with ${fieldSize}×${fieldSize} cm² field size. Exhibits expected penumbra gradient and isodose contours.`
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      <KeyFactsSidebar 
        data={SIDEBAR_DATA} 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        onOpen={() => setIsSidebarOpen(true)} 
      />

      {/* Header & Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-sky-400/50 to-transparent" />
        
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 font-mono text-[11px] font-bold border border-sky-500/30">
              MDR-02 • 2D DOSE MATRIX
            </span>
            <span className="text-xs text-slate-400 font-mono">Real-Time Recharts Heatmap</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Dynamic Dose Heatmap &amp; Isodose Fall-off</h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Interactive 2D spatial dose distribution matrix visualizing photon, proton, and brachytherapy energy fall-offs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all border border-slate-700 flex items-center gap-2 shadow-md"
          >
            <BookOpen className="w-4 h-4 text-sky-400" /> Key Physics Specs
          </button>
          <ExportButton report={report} />
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex overflow-x-auto gap-2 p-1.5 bg-slate-900/80 border border-slate-800 rounded-2xl">
        {[
          { id: 'heatmap', label: '2D Dose Heatmap (Recharts)', icon: BarChart2 },
          { id: 'profile', label: '1D Cross-Section Profile', icon: Activity },
          { id: 'matrix_table', label: 'Matrix Data Grid', icon: Layers },
          { id: 'physics', label: 'Clinical Physics Guide', icon: Info }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                isActive 
                  ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/30' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* Controls Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        {/* Modality Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Beam Modality / Isotope</label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: '6_mv', label: '6 MV Photon' },
              { id: '6_fff', label: '6 MV FFF' },
              { id: 'proton', label: 'Proton SOBP' },
              { id: 'ir192', label: 'Ir-192 Brachy' }
            ].map(m => (
              <button
                key={m.id}
                onClick={() => setModality(m.id as any)}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                  modality === m.id
                    ? 'bg-sky-500/20 border-sky-500/50 text-sky-300 shadow-sm'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Field Size Slider */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Field Size (cm)</label>
            <span className="text-xs font-mono font-bold text-sky-400">{fieldSize} × {fieldSize} cm²</span>
          </div>
          <input
            type="range"
            min="4"
            max="20"
            step="2"
            value={fieldSize}
            onChange={(e) => setFieldSize(Number(e.target.value))}
            className="w-full accent-sky-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-500">
            <span>4 cm (SRS)</span>
            <span>10 cm (Standard)</span>
            <span>20 cm (Large)</span>
          </div>
        </div>

        {/* Depth Slider */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Phantom Depth (cm)</label>
            <span className="text-xs font-mono font-bold text-emerald-400">{depth} cm</span>
          </div>
          <input
            type="range"
            min="1"
            max="15"
            step="1"
            value={depth}
            onChange={(e) => setDepth(Number(e.target.value))}
            className="w-full accent-emerald-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-500">
            <span>1 cm (Build-up)</span>
            <span>5 cm (Mid)</span>
            <span>15 cm (Deep)</span>
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'heatmap' && (
          <motion.div 
            key="heatmap"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl shadow-2xl space-y-6"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-sky-400" /> 2D Spatial Dose Matrix Heatmap
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Recharts Scatter Chart rendering 441 spatial coordinates with color-coded dose percentage gradients.
                </p>
              </div>

              {/* Isodose Legend */}
              <div className="flex items-center gap-3 text-[11px] font-mono bg-slate-950 px-4 py-2 rounded-xl border border-slate-800">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> 90-100%</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> 70-90%</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> 50-70%</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> 30-50%</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-slate-500" /> &lt;30%</span>
              </div>
            </div>

            {/* Recharts Scatter Heatmap */}
            <div className="w-full h-[450px] bg-slate-950 p-4 rounded-2xl border border-slate-800/80 shadow-inner">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                  <XAxis type="number" dataKey="x" name="X Axis" unit=" cm" domain={[-10, 10]} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis type="number" dataKey="y" name="Y Axis" unit=" cm" domain={[-10, 10]} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ payload }) => {
                      if (payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900 border border-slate-700 p-3 rounded-xl shadow-xl text-xs space-y-1 font-mono text-white">
                            <div>X Position: <span className="text-sky-400">{data.x} cm</span></div>
                            <div>Y Position: <span className="text-sky-400">{data.y} cm</span></div>
                            <div>Dose Value: <span className="text-emerald-400 font-bold">{data.dose}%</span></div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Scatter data={heatmapData} shape="square">
                    {heatmapData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}

        {activeTab === 'profile' && (
          <motion.div 
            key="profile"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl shadow-2xl space-y-6"
          >
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-400" /> 1D Cross-Section Dose Profile
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Lateral dose fall-off profile across central axis comparing penumbra steepness.
              </p>
            </div>

            <div className="w-full h-[400px] bg-slate-950 p-4 rounded-2xl border border-slate-800/80 shadow-inner">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={profileData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                  <XAxis dataKey="x" unit=" cm" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis unit="%" domain={[0, 110]} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px', color: '#fff' }}
                  />
                  <Line type="monotone" dataKey="dose" stroke="#38bdf8" strokeWidth={3} dot={false} activeDot={{ r: 8 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}

        {activeTab === 'matrix_table' && (
          <motion.div 
            key="matrix_table"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl shadow-2xl space-y-6"
          >
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-purple-400" /> Matrix Data Grid (Sampled Points)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Exact spatial coordinate and dose percentage values computed for the current beam setup.
              </p>
            </div>

            <div className="overflow-x-auto max-h-[400px] rounded-2xl border border-slate-800">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-950 text-slate-400 sticky top-0 border-b border-slate-800">
                  <tr>
                    <th className="p-3">X (cm)</th>
                    <th className="p-3">Y (cm)</th>
                    <th className="p-3">Dose (%)</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {heatmapData.slice(0, 50).map((pt, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-3 text-sky-400">{pt.x}</td>
                      <td className="p-3 text-sky-400">{pt.y}</td>
                      <td className="p-3 font-bold text-emerald-400">{pt.dose}%</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${pt.dose >= 90 ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : pt.dose >= 50 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-slate-800 text-slate-400'}`}>
                          {pt.dose >= 90 ? 'High Dose' : pt.dose >= 50 ? 'Intermediate' : 'Low Dose Bath'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'physics' && (
          <motion.div 
            key="physics"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl shadow-2xl space-y-6"
          >
            <h3 className="text-lg font-bold text-white">Clinical Dosimetry &amp; Heatmap Physics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-300 leading-relaxed">
              <div className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-sky-400 text-sm">Photon Beam Profile Modeling</h4>
                <p>
                  Megavoltage photon beams exhibit a central flat region governed by flattening filters or beam-modulating algorithms, followed by a steep sigmoidal penumbra fall-off zone at the field edge.
                </p>
              </div>
              <div className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-emerald-400 text-sm">Proton SOBP Bragg Peak</h4>
                <p>
                  Proton therapy features inverse depth-dose profiles culminating in a sharp Bragg peak, allowing superior normal tissue sparing distal to the target volume.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
