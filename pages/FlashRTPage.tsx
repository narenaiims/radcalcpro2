import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Sliders, Shield, RotateCcw, Activity, Droplets, BookOpen, Calculator, Globe, CheckCircle2, FlaskConical, Stethoscope } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "FLASH-RT Biophysics",
    emoji: "⚡",
    accent: "#ec4899",
    bg: "rgba(236, 72, 153, 0.1)",
    border: "rgba(236, 72, 153, 0.2)",
    rows: [
      { k: "Dose Rate Threshold", v: "> 40 Gy/s (mean)", mono: true },
      { k: "Conventional Rate", v: "~0.01 - 0.1 Gy/s", mono: true },
      { k: "Oxygen Depletion", v: "Transient cellular hypoxia", mono: false },
      { k: "Peroxyl Scavenging", v: "Reduced radical damage", mono: false },
      { k: "Tumor Control", v: "Equivalent TCP to conv.", mono: false },
      { k: "Normal Tissue Sparing", v: "Increased therapeutic window", mono: true }
    ]
  },
  {
    title: "Modalities",
    emoji: "🔬",
    accent: "#0891b2",
    bg: "rgba(8, 145, 178, 0.1)",
    border: "rgba(8, 145, 178, 0.2)",
    rows: [
      { k: "Electrons", v: "Clinically tested (FAST-01)", mono: true },
      { k: "Protons", v: "Deep-seated tumors", mono: true },
      { k: "VHEE (50-250 MeV)", v: "High penetration potential", mono: true },
      { k: "X-rays / Synchrotron", v: "Preclinical research", mono: true }
    ]
  }
];

const CLINICAL_TRIALS = [
  {
    name: "FAST-01",
    modality: "Proton UHDR",
    indication: "Bone Metastases of Extremities",
    status: "Completed (2022)",
    findings: "Demonstrated feasibility and safety of single 35 Gy FLASH proton beam.",
    sponsor: "Cincinnati Children's / Varian"
  },
  {
    name: "FAST-02",
    modality: "Proton UHDR",
    indication: "Thoracic Bone Metastases",
    status: "Active / Recruiting",
    findings: "Evaluating pain relief and pulmonary normal tissue sparing at ultra-high dose rates.",
    sponsor: "University of Cincinnati"
  },
  {
    name: "IMPULSE / LATTICE",
    modality: "Electron UHDR",
    indication: "Superficial Skin Cancers / Melanoma",
    status: "Ongoing Trials",
    findings: "Assessing skin sparing and cosmetic outcomes with intraoperative FLASH electrons.",
    sponsor: "CHUV Lausanne"
  },
  {
    name: "Deem-FLASH",
    modality: "VHEE & Proton",
    indication: "Brain Tumors (Glioblastoma)",
    status: "Early Phase I / Preclinical",
    findings: "Investigating brain tissue sparing and cognitive preservation.",
    sponsor: "Multi-institutional Consortium"
  }
];

export default function FlashRTPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'simulator' | 'calculator' | 'trials' | 'mechanisms'>('simulator');
  
  // Simulator state
  const [doseRate, setDoseRate] = useState<number>(100); // Gy/s
  const [pulseDose, setPulseDose] = useState<number>(5); // Gy per pulse
  const [fractionDose, setFractionDose] = useState<number>(10); // Gy

  // Calculator state
  const [calcModality, setCalcModality] = useState<'electrons' | 'protons' | 'vhee'>('protons');
  const [targetDose, setTargetDose] = useState<number>(30); // Gy
  const [pulseFreq, setPulseFreq] = useState<number>(200); // Hz
  const [dosePerPulseInput, setDosePerPulseInput] = useState<number>(1.5); // Gy/pulse

  const oxygenData = useMemo(() => {
    const data = [];
    for (let t = 0; t <= 500; t += 10) {
      const depletionFactor = doseRate > 40 ? Math.exp(-t / 80) * (doseRate / 200) : 0;
      const oxygenLevel = Math.max(0, 21 - 18 * depletionFactor * Math.exp(-t / 150));
      data.push({
        time: t,
        oxygen: parseFloat(oxygenLevel.toFixed(1))
      });
    }
    return data;
  }, [doseRate, pulseDose]);

  const isFlashEffectTriggered = doseRate >= 40;

  // Calculator computations
  const totalPulsesNeeded = Math.ceil(targetDose / dosePerPulseInput);
  const estimatedDeliveryTimeSec = totalPulsesNeeded / pulseFreq;
  const calculatedMeanDoseRate = estimatedDeliveryTimeSec > 0 ? (targetDose / estimatedDeliveryTimeSec).toFixed(1) : '0';
  const isCalcFlashAchieved = parseFloat(calculatedMeanDoseRate) >= 40;

  const report: ClinicalReport = {
    title: "FLASH-RT Ultra-High Dose Rate Clinical & Biophysical Report",
    toolName: "FlashRTPortal",
    parameters: [
      { label: "Active Tab", value: activeTab },
      { label: "Dose Rate", value: `${doseRate} Gy/s` },
      { label: "Modality", value: calcModality }
    ],
    results: [
      { label: "FLASH Effect Status", value: isFlashEffectTriggered ? 'TRIGGERED (> 40 Gy/s)' : 'CONVENTIONAL' },
      { label: "Calculated UHDR Delivery Time", value: `${estimatedDeliveryTimeSec.toFixed(2)} seconds (${totalPulsesNeeded} pulses)` }
    ],
    interpretation: `FLASH-RT clinical evaluation under ${activeTab} protocol. Mean dose rate ${doseRate} Gy/s with ${isFlashEffectTriggered ? 'transient oxygen depletion' : 'conventional oxygen kinetics'}.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-50 text-pink-700 font-semibold text-xs mb-2">
            <Zap className="w-3.5 h-3.5" /> Ultra-High Dose Rate (UHDR) &gt; 40 Gy/s
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            FLASH-RT Clinical Portal &amp; Bio-Physical Simulator
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Modeling transient oxygen depletion, beam delivery parameters, clinical trials, and radical scavenging mechanisms.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={() => { setDoseRate(100); setPulseDose(5); setFractionDose(10); }} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] max-w-2xl">
        {[
          { id: 'simulator', label: 'Biophysical Simulator', icon: <Activity className="w-4 h-4" /> },
          { id: 'calculator', label: 'UHDR Delivery Calculator', icon: <Calculator className="w-4 h-4" /> },
          { id: 'trials', label: 'Clinical Trials Tracker', icon: <Globe className="w-4 h-4" /> },
          { id: 'mechanisms', label: 'Radiobiology', icon: <FlaskConical className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-pink-600" /> UHDR Parameters
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1.5">Mean Dose Rate: <span className="font-mono text-pink-600 font-bold">{doseRate} Gy/s</span></label>
                <input type="range" min="1" max="500" step="10" value={doseRate} onChange={(e) => setDoseRate(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
                <div className="flex justify-between text-[10px] text-text-muted mt-1">
                  <span>Conv (0.1 Gy/s)</span>
                  <span className="font-bold text-pink-600">Threshold (40 Gy/s)</span>
                  <span>UHDR (500 Gy/s)</span>
                </div>
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1.5">Dose Per Pulse: <span className="font-mono text-pink-600 font-bold">{pulseDose} Gy</span></label>
                <input type="range" min="1" max="20" step="1" value={pulseDose} onChange={(e) => setPulseDose(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1.5">Total Fraction Dose: <span className="font-mono text-pink-600 font-bold">{fractionDose} Gy</span></label>
                <input type="range" min="2" max="30" step="2" value={fractionDose} onChange={(e) => setFractionDose(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
              </div>
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${isFlashEffectTriggered ? 'bg-pink-50 border-pink-200 text-pink-900 dark:bg-pink-950/30 dark:border-pink-900/50 dark:text-pink-200' : 'bg-slate-50 border-slate-200 text-slate-800 dark:bg-slate-900/50 dark:border-slate-800 dark:text-slate-200'}`}>
              <div className="font-bold flex items-center gap-1.5"><Shield className="w-4 h-4 text-pink-600" /> FLASH Status</div>
              <div className="text-sm font-black font-mono">{isFlashEffectTriggered ? 'FLASH Sparing Active' : 'Standard Conventional Response'}</div>
              <p className="text-[11px] leading-relaxed">{isFlashEffectTriggered ? 'Oxygen depletion rate exceeds reoxygenation, sparing normal tissue while maintaining tumor control.' : 'Dose rate is below 40 Gy/s threshold required for transient oxygen depletion.'}</p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-pink-600" /> Transient Oxygen Concentration ($pO_2$ in mmHg vs Time in ms)
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-pink-50 text-pink-700 font-bold">
                {isFlashEffectTriggered ? 'Micro-Hypoxia Induced' : 'Normoxia Maintained'}
              </span>
            </div>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={oxygenData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="flashGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#db2777" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#db2777" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} ms`} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 25]} tickFormatter={(v) => `${v} mmHg`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="oxygen" stroke="#db2777" strokeWidth={3} fill="url(#flashGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-text-muted italic text-center">
              Simulation models rapid radiolytic oxygen consumption within the first 50ms followed by vascular diffusion recovery.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">UHDR Beam Delivery &amp; Pulse Calculator</h3>
            <p className="text-xs text-text-muted mt-0.5">Calculate required pulse repetition frequency, total delivery time, and mean dose rate for clinical UHDR delivery.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-text-primary block mb-1">Modality</label>
                <select 
                  value={calcModality} 
                  onChange={(e) => setCalcModality(e.target.value as any)}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl px-3 py-2.5 font-bold text-text-primary"
                >
                  <option value="protons">Proton UHDR (Scattering / Pencil Beam Scanning)</option>
                  <option value="electrons">Electron UHDR (Intraoperative / Linear Accelerator)</option>
                  <option value="vhee">Very High Energy Electrons (VHEE 50-250 MeV)</option>
                </select>
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1">Target Prescription Dose: <span className="font-mono font-bold text-pink-600">{targetDose} Gy</span></label>
                <input type="range" min="5" max="60" step="5" value={targetDose} onChange={(e) => setTargetDose(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1">Pulse Repetition Frequency (PRF): <span className="font-mono font-bold text-pink-600">{pulseFreq} Hz</span></label>
                <input type="range" min="10" max="500" step="10" value={pulseFreq} onChange={(e) => setPulseFreq(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
              </div>

              <div>
                <label className="font-medium text-text-primary block mb-1">Dose Per Pulse: <span className="font-mono font-bold text-pink-600">{dosePerPulseInput} Gy/pulse</span></label>
                <input type="range" min="0.5" max="10" step="0.5" value={dosePerPulseInput} onChange={(e) => setDosePerPulseInput(Number(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
              </div>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="text-[10px] font-black uppercase tracking-wider text-text-muted block">Delivery Metrics Output</span>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Total Pulses Required:</span>
                  <span className="font-mono font-bold text-text-primary">{totalPulsesNeeded} pulses</span>
                </div>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Estimated Delivery Time:</span>
                  <span className="font-mono font-bold text-text-primary">{estimatedDeliveryTimeSec.toFixed(3)} seconds</span>
                </div>
                <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                  <span className="text-xs text-text-secondary">Calculated Mean Dose Rate:</span>
                  <span className="font-mono font-bold text-pink-600">{calculatedMeanDoseRate} Gy/s</span>
                </div>
              </div>

              <div className={`p-4 rounded-xl border text-xs text-center font-bold ${isCalcFlashAchieved ? 'bg-pink-50 border-pink-200 text-pink-800 dark:bg-pink-950/30 dark:border-pink-900/50 dark:text-pink-300' : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-300'}`}>
                {isCalcFlashAchieved ? '✓ UHDR Threshold Met (> 40 Gy/s)' : '⚠ Mean Dose Rate Below 40 Gy/s Threshold'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TRIALS */}
      {activeTab === 'trials' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs">
            <h3 className="text-lg font-bold text-text-primary mb-1">Key Clinical Trials in FLASH Radiotherapy</h3>
            <p className="text-xs text-text-muted mb-6">Overview of landmark human trials and active investigations evaluating ultra-high dose rate radiation therapy.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CLINICAL_TRIALS.map((trial, i) => (
                <div key={i} className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-pink-600 bg-pink-50 dark:bg-pink-950/40 px-2.5 py-1 rounded-full">{trial.modality}</span>
                      <h4 className="text-base font-bold text-text-primary mt-1.5">{trial.name}</h4>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[var(--border-color)] text-text-secondary">{trial.status}</span>
                  </div>
                  <div className="text-xs text-text-secondary space-y-1">
                    <p><strong className="text-text-primary">Indication:</strong> {trial.indication}</p>
                    <p><strong className="text-text-primary">Sponsor:</strong> {trial.sponsor}</p>
                    <p className="pt-2 text-text-primary font-medium italic border-t border-[var(--border-color)]">{trial.findings}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MECHANISMS */}
      {activeTab === 'mechanisms' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Radiobiological Mechanisms of the FLASH Effect</h3>
            <p className="text-xs text-text-muted mt-0.5">Comprehensive biophysical hypotheses explaining differential normal tissue sparing.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-950/50 text-pink-600 flex items-center justify-center font-bold">1</div>
              <h4 className="font-bold text-text-primary text-sm">Oxygen Depletion Hypothesis</h4>
              <p className="text-text-secondary leading-relaxed">
                UHDR irradiation consumes local tissue oxygen through radiolytic reactions faster than vascular replenishment can occur (&lt;100ms), creating transient micro-environment hypoxia that protects normal cells.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-950/50 text-pink-600 flex items-center justify-center font-bold">2</div>
              <h4 className="font-bold text-text-primary text-sm">Peroxyl Radical Scavenging</h4>
              <p className="text-text-secondary leading-relaxed">
                High radical density leads to radical-radical recombination rather than interaction with biological macromolecules, reducing permanent DNA single- and double-strand breaks in healthy tissue.
              </p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-950/50 text-pink-600 flex items-center justify-center font-bold">3</div>
              <h4 className="font-bold text-text-primary text-sm">Immune &amp; Vascular Preservation</h4>
              <p className="text-text-secondary leading-relaxed">
                Endothelial cells and resident immune cells exhibit significantly lower apoptosis and senescence following FLASH-RT compared to conventional dose rates, preserving microvasculature.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

