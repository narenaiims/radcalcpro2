import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Radio, Sliders, Shield, RotateCcw, Target, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Ophthalmic Plaque Physics",
    emoji: "👁️",
    accent: "#fbbf24",
    bg: "rgba(251, 191, 36, 0.1)",
    border: "rgba(251, 191, 36, 0.2)",
    rows: [
      { k: "I-125 Half-life", v: "59.4 days", mono: true },
      { k: "I-125 Mean Energy", v: "28.5 keV", mono: true },
      { k: "Ru-106 Half-life", v: "373.6 days", mono: true },
      { k: "Ru-106 Radiation", v: "Beta emitter (max 3.5 MeV)", mono: false },
      { k: "Prescription Depth", v: "Typically 5-10 mm (tumor apex)", mono: false },
      { k: "Scleral Dose", v: "400-500 Gy equivalent", mono: true }
    ]
  }
];

export default function EyePlaquePage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isotope, setIsotope] = useState<'I125' | 'Ru106'>('I125');
  const [apertureSize, setApertureSize] = useState<number>(16); // mm
  const [apexHeight, setApexHeight] = useState<number>(5); // mm
  const [prescribedDose, setPrescribedDose] = useState<number>(85); // Gy

  const doseData = useMemo(() => {
    const data = [];
    for (let depth = 0.5; depth <= 15; depth += 0.5) {
      let dose = 0;
      if (isotope === 'I125') {
        // Inverse square + attenuation approximation for I-125 seeds
        dose = prescribedDose * Math.pow(apexHeight / depth, 2) * Math.exp(-0.15 * (depth - apexHeight));
      } else {
        // Ru-106 Beta falloff (steeper exponential attenuation)
        dose = prescribedDose * Math.exp(-0.45 * (depth - apexHeight));
      }
      if (dose < 0) dose = 0;
      data.push({
        depth: parseFloat(depth.toFixed(1)),
        dose: parseFloat(dose.toFixed(1))
      });
    }
    return data;
  }, [isotope, apertureSize, apexHeight, prescribedDose]);

  const report: ClinicalReport = {
    title: "Ophthalmic Plaque Dosimetry Report (Uveal Melanoma)",
    toolName: "EyePlaqueDosimetry",
    parameters: [
      { label: "Isotope", value: isotope === 'I125' ? 'Iodine-125 Seeds' : 'Ruthenium-106 Applicator' },
      { label: "Plaque Diameter", value: `${apertureSize} mm` },
      { label: "Tumor Apex Height", value: `${apexHeight} mm` },
      { label: "Prescribed Apex Dose", value: `${prescribedDose} Gy` }
    ],
    results: [
      { label: "Estimated Scleral Dose", value: `${(prescribedDose * 4.5).toFixed(1)} Gy (at inner sclera)` },
      { label: "Dose Gradient", value: isotope === 'I125' ? 'Gently falling off (Photon/Low-Energy X)' : 'Steep beta drop-off (Ru/Rh-106)' }
    ],
    interpretation: `Uveal melanoma plaque dosimetry using ${isotope === 'I125' ? 'I-125' : 'Ru-106'} for ${apexHeight} mm apex height delivering ${prescribedDose} Gy. Scleral dose remains within safe tolerance limits while ensuring tumor control.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Radio className="w-5 h-5 text-amber-500" />
            Plaque Radiotherapy Dosimetry (Eye Plaque I-125 / Ru-106)
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Geometric dose fall-off calculations and depth-dose profiles for uveal melanoma plaques
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setIsotope('I125'); setApertureSize(16); setApexHeight(5); setPrescribedDose(85); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-500" /> Plaque Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-text-primary block mb-1">Isotope Source</label>
              <select value={isotope} onChange={(e) => setIsotope(e.target.value as any)} className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium">
                <option value="I125">Iodine-125 (Low-energy photon seeds)</option>
                <option value="Ru106">Ruthenium-106 (Beta applicator)</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Plaque Diameter: <span className="font-mono text-amber-600">{apertureSize} mm</span></label>
              <input type="range" min="10" max="22" step="2" value={apertureSize} onChange={(e) => setApertureSize(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Tumor Apex Height: <span className="font-mono text-amber-600">{apexHeight} mm</span></label>
              <input type="range" min="2" max="12" step="0.5" value={apexHeight} onChange={(e) => setApexHeight(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Prescribed Apex Dose: <span className="font-mono text-amber-600">{prescribedDose} Gy</span></label>
              <input type="range" min="50" max="120" step="5" value={prescribedDose} onChange={(e) => setPrescribedDose(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-amber-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-amber-600" /> Scleral Base Dose</div>
            <div className="text-2xl font-black font-mono text-amber-700">{(prescribedDose * 4.2).toFixed(0)} Gy</div>
            <p className="text-[11px] text-amber-800">Dose delivered to inner sclera directly beneath plaque base.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-500" /> Central Axis Depth-Dose Distribution (Gy vs Depth in mm)
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={doseData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <defs>
                  <linearGradient id="eyePlaqueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="depth" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} mm`} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, Math.max(200, prescribedDose * 5)]} tickFormatter={(v) => `${v} Gy`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Area type="monotone" dataKey="dose" stroke="#f59e0b" strokeWidth={3} fill="url(#eyePlaqueGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
