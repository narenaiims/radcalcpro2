import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Layers, Sliders, Shield, RotateCcw, Activity, AlertTriangle, Flame, Info } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "Surface Dose Physics",
    emoji: "⚛️",
    accent: "#0284c7",
    bg: "rgba(2, 132, 199, 0.1)",
    border: "rgba(2, 132, 199, 0.2)",
    rows: [
      { k: "6 MV Buildup (Flattened)", v: "1.5 cm (d_max)", mono: true },
      { k: "10 MV Buildup (Flattened)", v: "2.5 cm (d_max)", mono: true },
      { k: "18 MV Buildup (Flattened)", v: "3.5 cm (d_max)", mono: true },
      { k: "6 FFF Mode d_max", v: "1.2 cm (Softer spectrum)", mono: true },
      { k: "10 FFF Mode d_max", v: "2.1 cm (Higher surface dose)", mono: true },
      { k: "Thermoplastic Mask Effect", v: "+10% - 20% surface dose increase", mono: false },
      { k: "Bolus Purpose", v: "Shift d_max to skin surface", mono: false }
    ]
  }
];

export default function SurfaceDosePage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [energyMode, setEnergyMode] = useState<string>('6_MV'); // 6_MV, 10_MV, 15_MV, 18_MV, 6_FFF, 10_FFF
  const [bolusType, setBolusType] = useState<string>('none'); // none, 0.5cm, 1.0cm, brass_mesh
  const [hasMask, setHasMask] = useState<boolean>(false); // Thermoplastic mask
  const [hasWedge, setHasWedge] = useState<boolean>(false); // Wedge modifier
  const [entryAngle, setEntryAngle] = useState<number>(0); // 0 to 75 degrees
  const [ssd, setSsd] = useState<number>(100); // cm
  const [fieldSize, setFieldSize] = useState<number>(10); // cm x cm
  const [totalRxDose, setTotalRxDose] = useState<number>(5000); // cGy

  // Extract base energy info
  const energyDetails = useMemo(() => {
    switch (energyMode) {
      case '6_MV': return { label: '6 MV (Flattened)', dMax: 1.5, baseSurfaceDose: 25, color: '#0284c7' };
      case '10_MV': return { label: '10 MV (Flattened)', dMax: 2.5, baseSurfaceDose: 20, color: '#2563eb' };
      case '15_MV': return { label: '15 MV (Flattened)', dMax: 3.0, baseSurfaceDose: 16, color: '#4f46e5' };
      case '18_MV': return { label: '18 MV (Flattened)', dMax: 3.5, baseSurfaceDose: 14, color: '#7c3aed' };
      case '6_FFF': return { label: '6 FFF (Flattening Filter Free)', dMax: 1.2, baseSurfaceDose: 34, color: '#d97706' };
      case '10_FFF': return { label: '10 FFF (Flattening Filter Free)', dMax: 2.1, baseSurfaceDose: 28, color: '#ea580c' };
      default: return { label: '6 MV', dMax: 1.5, baseSurfaceDose: 25, color: '#0284c7' };
    }
  }, [energyMode]);

  // Bolus equivalent thickness (cm)
  const bolusEquivThick = useMemo(() => {
    if (bolusType === '0.5cm') return 0.5;
    if (bolusType === '1.0cm') return 1.0;
    if (bolusType === 'brass_mesh') return 0.2; // Equivalent to ~2mm bolus buildup
    return 0.0;
  }, [bolusType]);

  // Calculate final surface dose percentage
  const calculatedSurfaceDose = useMemo(() => {
    let dose = energyDetails.baseSurfaceDose;

    // Field size factor (larger field = more electron scatter)
    const fsFactor = 1.0 + (fieldSize - 10) * 0.015;
    dose *= fsFactor;

    // SSD factor (shorter SSD = higher electron contamination)
    const ssdFactor = Math.pow(100 / ssd, 1.2);
    dose *= ssdFactor;

    // Oblique angle factor: Surface dose increases with entry angle theta
    const cosTheta = Math.cos((entryAngle * Math.PI) / 180);
    const angleInc = (100 - dose) * Math.pow(1 - cosTheta, 1.2);
    dose += angleInc;

    // Thermoplastic mask (+12% to +18%)
    if (hasMask) {
      dose += 14.0;
    }

    // Wedge modifier (+4% scatter)
    if (hasWedge) {
      dose += 4.5;
    }

    // Bolus effect: if bolus is applied, surface dose jumps towards d_max level
    if (bolusEquivThick > 0) {
      const bolusFrac = Math.min(1.0, bolusEquivThick / energyDetails.dMax);
      dose = dose + (100 - dose) * Math.pow(bolusFrac, 0.6);
    }

    return parseFloat(Math.min(99.5, dose).toFixed(1));
  }, [energyDetails, fieldSize, ssd, entryAngle, hasMask, hasWedge, bolusEquivThick]);

  // Total surface dose in cGy
  const surfaceDoseCGy = useMemo(() => {
    return Math.round((calculatedSurfaceDose / 100) * totalRxDose);
  }, [calculatedSurfaceDose, totalRxDose]);

  // Skin Toxicity CTCAE Grade Predictor
  const skinToxicityGrade = useMemo(() => {
    if (surfaceDoseCGy < 1200) {
      return { grade: 'Grade 0 (No Toxicity)', desc: 'Asymptomatic skin surface. No visible erythema.', color: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900/60 dark:text-emerald-300' };
    } else if (surfaceDoseCGy < 3200) {
      return { grade: 'Grade 1 (Faint Erythema / Dry Desquamation)', desc: 'Mild erythema, dry desquamation, epilation, or skin flaking.', color: 'text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-900/60 dark:text-blue-300' };
    } else if (surfaceDoseCGy < 5200) {
      return { grade: 'Grade 2 (Moderate Erythema / Patchy Moist Desquamation)', desc: 'Moderate-to-brisk erythema; patchy moist desquamation confined to skin folds/creases; moderate edema.', color: 'text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-900/60 dark:text-amber-300' };
    } else if (surfaceDoseCGy < 6500) {
      return { grade: 'Grade 3 (Confluent Moist Desquamation)', desc: 'Confluent moist desquamation outside skin folds; pitting edema; bleeding induced by minor trauma.', color: 'text-orange-700 bg-orange-50 border-orange-200 dark:bg-orange-950/40 dark:border-orange-900/60 dark:text-orange-300' };
    } else {
      return { grade: 'Grade 4 (Skin Necrosis / Ulceration)', desc: 'Skin necrosis or ulceration of full thickness dermis; spontaneous bleeding.', color: 'text-red-700 bg-red-50 border-red-200 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-300' };
    }
  }, [surfaceDoseCGy]);

  // Buildup Region Depth-Dose Curve Data
  const depthData = useMemo(() => {
    const data = [];
    for (let d = 0; d <= 10; d += 0.2) {
      const effD = d + bolusEquivThick;
      let pdp = 0;
      if (effD <= energyDetails.dMax) {
        pdp = calculatedSurfaceDose + (100 - calculatedSurfaceDose) * Math.pow(effD / energyDetails.dMax, 0.6);
        if (pdp > 100) pdp = 100;
      } else {
        const mu = 0.045;
        pdp = 100 * Math.exp(-mu * (effD - energyDetails.dMax)) * Math.pow(ssd / (ssd + effD), 2);
      }
      data.push({
        depth: parseFloat(d.toFixed(1)),
        dose: parseFloat(pdp.toFixed(1))
      });
    }
    return data;
  }, [energyDetails, bolusEquivThick, calculatedSurfaceDose, ssd]);

  const report: ClinicalReport = {
    title: "Surface Dose & Skin Buildup Modeler Clinical Report",
    toolName: "SurfaceDoseEngine",
    parameters: [
      { label: "Photon Beam Energy Mode", value: energyDetails.label },
      { label: "Bolus Modifier", value: bolusType },
      { label: "Thermoplastic Mask", value: hasMask ? 'Present (+14% surface dose)' : 'None' },
      { label: "Wedge Modifier", value: hasWedge ? 'Present (+4.5% scatter)' : 'None' },
      { label: "Beam Entry Angle", value: `${entryAngle}°` },
      { label: "SSD / Field Size", value: `${ssd} cm SSD | ${fieldSize}×${fieldSize} cm²` },
      { label: "Prescribed Total Target Dose", value: `${totalRxDose} cGy` }
    ],
    results: [
      { label: "Calculated Surface Dose (%)", value: `${calculatedSurfaceDose}%` },
      { label: "Absolute Skin Surface Dose", value: `${surfaceDoseCGy} cGy` },
      { label: "Predicted CTCAE Acute Skin Toxicity", value: skinToxicityGrade.grade }
    ],
    interpretation: `Surface dose for ${energyDetails.label} beam under selected beam modifiers is estimated at ${calculatedSurfaceDose}% (${surfaceDoseCGy} cGy). Predicted CTCAE acute skin toxicity risk: ${skinToxicityGrade.grade}.`
  };

  const handleReset = () => {
    setEnergyMode('6_MV');
    setBolusType('none');
    setHasMask(false);
    setHasWedge(false);
    setEntryAngle(0);
    setSsd(100);
    setFieldSize(10);
    setTotalRxDose(5000);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 px-4 sm:px-6">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Layers className="w-5 h-5 text-sky-600" />
            Surface Dose &amp; Skin Buildup Calculator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Buildup modeling across 6–18 MV &amp; FFF modes, thermoplastic masks, bolus, wedges, &amp; CTCAE skin toxicity prediction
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
        {/* Controls Card */}
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-600" /> Beam &amp; Modifier Parameters
          </h2>

          <div className="space-y-3.5 text-xs">
            <div>
              <label className="font-semibold text-text-primary block mb-1">Photon Energy &amp; Mode</label>
              <select
                value={energyMode}
                onChange={(e) => setEnergyMode(e.target.value)}
                className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium outline-none"
              >
                <option value="6_MV">6 MV Flattened (d_max = 1.5 cm)</option>
                <option value="10_MV">10 MV Flattened (d_max = 2.5 cm)</option>
                <option value="15_MV">15 MV Flattened (d_max = 3.0 cm)</option>
                <option value="18_MV">18 MV Flattened (d_max = 3.5 cm)</option>
                <option value="6_FFF">6 FFF (Flattening Filter Free)</option>
                <option value="10_FFF">10 FFF (Flattening Filter Free)</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-text-primary block mb-1">Bolus Material / Thickness</label>
              <select
                value={bolusType}
                onChange={(e) => setBolusType(e.target.value)}
                className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-2.5 text-text-primary font-medium outline-none"
              >
                <option value="none">No Bolus (0.0 cm)</option>
                <option value="0.5cm">0.5 cm Tissue Bolus</option>
                <option value="1.0cm">1.0 cm Full Bolus</option>
                <option value="brass_mesh">Brass Mesh Bolus (Surface buildup)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <label className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-all ${hasMask ? 'bg-sky-50 border-sky-300 dark:bg-sky-950/40 dark:border-sky-800' : 'bg-bg-secondary border-[var(--border-color)]'}`}>
                <input type="checkbox" checked={hasMask} onChange={(e) => setHasMask(e.target.checked)} className="accent-sky-600" />
                <span className="font-bold text-[11px] text-text-primary">Thermoplastic Mask (+14%)</span>
              </label>
              <label className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-all ${hasWedge ? 'bg-sky-50 border-sky-300 dark:bg-sky-950/40 dark:border-sky-800' : 'bg-bg-secondary border-[var(--border-color)]'}`}>
                <input type="checkbox" checked={hasWedge} onChange={(e) => setHasWedge(e.target.checked)} className="accent-sky-600" />
                <span className="font-bold text-[11px] text-text-primary">Physical Wedge (+4.5%)</span>
              </label>
            </div>

            <div>
              <label className="font-semibold text-text-primary block mb-1">
                Beam Entry Angle ($\theta$): <span className="font-mono text-sky-600 font-bold">{entryAngle}°</span>
              </label>
              <input type="range" min="0" max="75" step="5" value={entryAngle} onChange={(e) => setEntryAngle(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-semibold text-text-primary block mb-1">
                Field Size: <span className="font-mono text-sky-600 font-bold">{fieldSize}×{fieldSize} cm²</span>
              </label>
              <input type="range" min="4" max="40" step="2" value={fieldSize} onChange={(e) => setFieldSize(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
            </div>

            <div>
              <label className="font-semibold text-text-primary block mb-1">
                Prescribed Target Dose: <span className="font-mono text-sky-600 font-bold">{totalRxDose} cGy</span>
              </label>
              <input type="range" min="2000" max="8000" step="200" value={totalRxDose} onChange={(e) => setTotalRxDose(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
            </div>
          </div>
        </div>

        {/* Output & Chart Panel */}
        <div className="lg:col-span-2 space-y-6">
          {/* Key Output Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/50 space-y-1">
              <span className="text-[11px] font-bold text-sky-900 dark:text-sky-300 uppercase flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-sky-600" /> Estimated Surface Dose
              </span>
              <div className="text-3xl font-black font-mono text-sky-700 dark:text-sky-300">
                {calculatedSurfaceDose}%
              </div>
              <p className="text-[11px] text-sky-800 dark:text-sky-400">
                Absolute skin surface dose: <strong className="font-mono">{surfaceDoseCGy} cGy</strong>
              </p>
            </div>

            <div className={`p-4 rounded-2xl border space-y-1 ${skinToxicityGrade.color}`}>
              <span className="text-[11px] font-bold uppercase flex items-center gap-1.5">
                <Flame className="w-4 h-4" /> Predicted CTCAE Skin Toxicity
              </span>
              <div className="text-base font-black leading-snug">
                {skinToxicityGrade.grade}
              </div>
              <p className="text-[11px] leading-relaxed">
                {skinToxicityGrade.desc}
              </p>
            </div>
          </div>

          {/* Depth Dose Plot */}
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-600" /> Buildup &amp; Depth-Dose Curve (% DD vs Depth in cm)
            </h3>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={depthData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="surfaceDoseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={energyDetails.color} stopOpacity={0.4}/>
                      <stop offset="95%" stopColor={energyDetails.color} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="depth" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} cm`} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 105]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="dose" stroke={energyDetails.color} strokeWidth={3} fill="url(#surfaceDoseGrad)" name="Dose %" />
                  <ReferenceLine x={energyDetails.dMax} stroke="#10b981" strokeDasharray="3 3" label={{ value: `d_max (${energyDetails.dMax} cm)`, position: 'top', fill: '#10b981', fontSize: 10 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
