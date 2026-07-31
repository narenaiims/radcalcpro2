import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Calculator, Activity, 
  Target, Layers, RotateCcw, BookOpen, AlertTriangle
} from 'lucide-react';
import { 
  CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend, Line, ComposedChart, Area, XAxis, YAxis
} from 'recharts';
import { Link } from 'react-router-dom';

import { NumberInput } from '../src/components/NumberInput';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

// ─── TCP Parameters (LQ-Poisson Model) ──────────────────────────────────────
interface TumourParams {
  site: string;
  alpha: number; // alpha parameter (Gy^-1)
  beta: number;  // beta parameter (Gy^-2)
  n0_default: number; // Initial clonogen number
  citation: string;
}

const TUMOUR_DATABASE: TumourParams[] = [
  { site: 'H&N SCC (early T1/T2)', alpha: 0.3, beta: 0.03, n0_default: 1e7, citation: 'Suit HD et al. IJROBP 1992 (TCD50 ≈ 50-55 Gy)' },
  { site: 'H&N SCC (advanced)', alpha: 0.25, beta: 0.025, n0_default: 1e9, citation: 'Webb S & Nahum AE. Phys Med Biol 1993 (TCD50 ≈ 70-75 Gy)' },
  { site: 'Prostate', alpha: 0.15, beta: 0.10, n0_default: 1e6, citation: 'Brenner & Hall IJROBP 1999 (TCD50 ≈ 65-70 Gy)' },
  { site: 'Lung NSCLC', alpha: 0.3, beta: 0.03, n0_default: 1e7, citation: 'Martel 1994 (TCD50 ≈ 84 Gy BED10)' },
  { site: 'Breast', alpha: 0.3, beta: 0.075, n0_default: 1e5, citation: 'Post-lumpectomy EQD2 (TCD50 ≈ 45 Gy)' },
];

const TCPPage: React.FC = () => {
  const [selectedTumour, setSelectedTumour] = useState<TumourParams>(TUMOUR_DATABASE[0]);
  const [dose, setDose] = useState<string>('60');
  const [fractions, setFractions] = useState<string>('30');
  const [logN0, setLogN0] = useState<number>(Math.log10(TUMOUR_DATABASE[0].n0_default));
  const [ntcpD50, setNtcpD50] = useState<string>('65');
  const [ntcpGamma, setNtcpGamma] = useState<string>('2');
  const [useRepop, setUseRepop] = useState<boolean>(false);
  const [tpot, setTpot] = useState<string>('5');
  const [tk, setTk] = useState<string>('21');

  const nDose = parseFloat(dose) || 0;
  const nFx = parseInt(fractions) || 1;
  const dpf = nFx > 0 ? nDose / nFx : 0;
  const n0 = Math.pow(10, logN0);
  const d50 = parseFloat(ntcpD50) || 65;
  const gamma = parseFloat(ntcpGamma) || 2;
  const nTpot = parseFloat(tpot) || 5;
  const nTk = parseFloat(tk) || 21;

  // TCP Calculation (LQ-Poisson Model)
  const calculateTCP = (D: number, d: number, alpha: number, beta: number, N0: number, applyRepop: boolean) => {
    if (D <= 0 || d <= 0) return 0;
    const sf_per_fx = Math.exp(-alpha * d - beta * d * d);
    const n = D / d;
    let sf_total = Math.pow(sf_per_fx, n);
    if (applyRepop && nTpot > 0) {
       const ott = n * (7 / 5); // Approximate OTT based on 5 fractions per week
       const daysOverTk = Math.max(0, ott - nTk);
       const repopFactor = Math.exp(Math.LN2 * daysOverTk / nTpot);
       sf_total = sf_total * repopFactor;
    }
    return Math.exp(-N0 * sf_total) * 100;
  };

  // Simple Sigmoid NTCP Calculation
  const calculateNTCP = (D: number, D50: number, gamma50: number) => {
    if (D <= 0) return 0;
    const val = 1 / (1 + Math.exp(4 * gamma50 * (1 - D / D50)));
    return val * 100;
  };

  const results = useMemo(() => {
    if (nDose <= 0 || dpf <= 0) return null;
    const { alpha, beta } = selectedTumour;
    const tcp = calculateTCP(nDose, dpf, alpha, beta, n0, useRepop);
    const ntcp = calculateNTCP(nDose, d50, gamma);
    const sf_per_fx = Math.exp(-alpha * dpf - beta * dpf * dpf);
    let sf_total = Math.pow(sf_per_fx, nFx);
    if (useRepop && nTpot > 0) {
       const ott = nFx * (7 / 5);
       sf_total = sf_total * Math.exp(Math.LN2 * Math.max(0, ott - nTk) / nTpot);
    }
    return { tcp, ntcp, sf_per_fx, sf_total };
  }, [nDose, dpf, nFx, selectedTumour, n0, d50, gamma, useRepop, nTpot, nTk]);

  const chartData = useMemo(() => {
    const data = [];
    const { alpha, beta } = selectedTumour;
    for (let D = 0; D <= 120; D += 2) {
      const tcpVal = calculateTCP(D, dpf, alpha, beta, n0, useRepop);
      const ntcpVal = calculateNTCP(D, d50, gamma);
      const window = Math.max(0, tcpVal - ntcpVal);
      data.push({
        dose: D,
        tcp: tcpVal,
        ntcp: ntcpVal,
        window: window > 0 ? [ntcpVal, tcpVal] : null
      });
    }
    return data;
  }, [selectedTumour, n0, dpf, d50, gamma, useRepop, nTpot, nTk]);

  const handleTumourChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const tumour = TUMOUR_DATABASE.find(t => t.site === e.target.value);
    if (tumour) {
      setSelectedTumour(tumour);
      setLogN0(Math.log10(tumour.n0_default));
    }
  };

  const reportData: ClinicalReport = {
    title: "Tumour Control Probability (TCP) & Therapeutic Ratio Report",
    toolName: "TCPCalc",
    parameters: [
      { label: 'Tumour Type', value: selectedTumour.site },
      { label: 'Prescription Dose', value: `${nDose} Gy in ${nFx} fx (${dpf.toFixed(2)} Gy/fx)` },
      { label: 'Alpha / Beta', value: `α = ${selectedTumour.alpha} Gy⁻¹, β = ${selectedTumour.beta} Gy⁻²` },
      { label: 'Clonogen Count (N₀)', value: `10^${logN0.toFixed(1)}` },
      { label: 'OAR NTCP D50', value: `${d50} Gy (slope γ = ${gamma})` },
    ],
    results: [
      { label: 'TCP (Tumour Control Probability)', value: results ? results.tcp.toFixed(1) : '0', unit: '%', highlight: true },
      { label: 'NTCP (OAR Risk)', value: results ? results.ntcp.toFixed(1) : '0', unit: '%' },
      { label: 'Total Surviving Fraction', value: results ? results.sf_total.toExponential(3) : '0' },
    ],
    interpretation: `At ${nDose} Gy in ${nFx} fractions, predicted TCP is ${results?.tcp.toFixed(1)}% and NTCP is ${results?.ntcp.toFixed(1)}%.`
  };

  return (
    <div className="min-h-screen bg-bg-secondary pb-20 px-6 sm:px-10 pt-10 text-text-primary">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-sky-100 rounded-xl text-sky-600">
                <Target size={28} />
              </div>
              <h1 className="text-3xl font-black tracking-tight text-text-primary">TCP & Window</h1>
            </div>
            <p className="text-sm font-medium text-text-muted pl-1">
              Tumour Control Probability & Therapeutic Window Analysis
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ExportButton report={reportData} />
            <button
              onClick={() => {
                setSelectedTumour(TUMOUR_DATABASE[0]);
                setDose('60'); setFractions('30');
                setLogN0(Math.log10(TUMOUR_DATABASE[0].n0_default));
                setNtcpD50('65'); setNtcpGamma('2');
              }}
              className="flex items-center gap-2 px-4 py-2 bg-bg-primary border border-[var(--border-color)] rounded-xl text-xs font-bold text-slate-600 hover:bg-bg-secondary transition shadow-2xs"
            >
              <RotateCcw size={14} />
              RESET
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Controls */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Tumour Selection */}
            <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-6 shadow-2xs space-y-4">
              <div>
                <label className="block label-micro mb-3">Tumour Type</label>
                <select 
                  value={selectedTumour.site}
                  onChange={handleTumourChange}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-2xl px-4 py-3.5 text-text-primary font-bold focus:ring-2 focus:ring-sky-500 outline-none transition appearance-none"
                >
                  {TUMOUR_DATABASE.map(t => (
                    <option key={t.site} value={t.site}>{t.site}</option>
                  ))}
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-bg-secondary rounded-2xl p-4 border border-slate-100">
                  <p className="text-xs text-text-secondary font-black uppercase tracking-widest mb-1">α (Gy⁻¹)</p>
                  <p className="text-xl font-black text-text-primary">{selectedTumour.alpha}</p>
                </div>
                <div className="bg-bg-secondary rounded-2xl p-4 border border-slate-100">
                  <p className="text-xs text-text-secondary font-black uppercase tracking-widest mb-1">β (Gy⁻²)</p>
                  <p className="text-xl font-black text-text-primary">{selectedTumour.beta}</p>
                </div>
              </div>
              <p className="text-xs text-text-secondary italic font-medium px-1 leading-relaxed">
                Source: {selectedTumour.citation}
              </p>
            </div>

            {/* Clonogens Slider */}
            <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-6 shadow-2xs">
              <div className="flex justify-between items-center mb-4">
                <label className="block label-micro">Initial Clonogens (N₀)</label>
                <div className="px-3 py-1 bg-sky-50 text-sky-700 rounded-lg text-xs font-black">
                  10^{logN0.toFixed(1)}
                </div>
              </div>
              <input 
                type="range" 
                min="5" max="10" step="0.1"
                value={logN0}
                onChange={(e) => setLogN0(parseFloat(e.target.value))}
                className="w-full accent-sky-600 h-1.5 bg-white rounded-lg appearance-none cursor-pointer"
              />
              <div className="mt-4 p-4 bg-sky-50 rounded-2xl border border-sky-100/50">
                <p className="text-[11px] text-sky-800 leading-relaxed font-medium">
                   Typical clonogen density is ~1% of total cells. A 1cm³ tumour contains ~10⁸ total cells, implying N₀ ≈ 10⁶.
                </p>
              </div>
            </div>

            {/* Repopulation Input */}
            <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-6 shadow-2xs">
              <div className="flex items-center gap-3 mb-4">
                <input 
                  type="checkbox"
                  checked={useRepop}
                  onChange={(e) => setUseRepop(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <label className="block label-micro">Apply Repopulation Correction</label>
              </div>
              
              {useRepop && (
                <div className="space-y-4 pt-2 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-black text-text-secondary uppercase tracking-widest mb-1">Tk (days)</label>
                      <NumberInput 
                        value={tk}
                        onChange={(e) => setTk(e.target.value)}
                        className="input-premium w-full !text-base !px-4 !py-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-black text-text-secondary uppercase tracking-widest mb-1">T_pot (days)</label>
                      <NumberInput 
                        value={tpot}
                        onChange={(e) => setTpot(e.target.value)}
                        className="input-premium w-full !text-base !px-4 !py-3"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-text-muted leading-relaxed font-medium px-1">
                    Tk: Kick-off time for accelerated repopulation.<br/>
                    T_pot: Potential doubling time.
                  </p>
                </div>
              )}
            </div>

            {/* Dose Inputs */}
            <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-6 shadow-2xs space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block label-micro mb-2">Total Dose (Gy)</label>
                  <NumberInput 
                    value={dose}
                    onChange={(e) => setDose(e.target.value)}
                    className="input-premium w-full !text-2xl !font-black !px-4 !py-3"
                  />
                </div>
                <div>
                  <label className="block label-micro mb-2">Fractions</label>
                  <NumberInput 
                    value={fractions}
                    onChange={(e) => setFractions(e.target.value)}
                    className="input-premium w-full !text-2xl !font-black !px-4 !py-3"
                  />
                </div>
              </div>
              <div className="bg-sky-600 rounded-2xl p-4 text-center shadow-lg shadow-sky-200">
                <p className="text-xs text-sky-100 font-black uppercase tracking-widest mb-1">Dose per fraction</p>
                <p className="text-2xl font-black text-text-primary tracking-tight">{dpf.toFixed(2)} Gy</p>
              </div>
            </div>

            {/* NTCP Parameters */}
            <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-6 shadow-2xs space-y-4">
              <h3 className="label-micro mb-2">NTCP Model (Sigmoid)</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block label-micro mb-2">D₅₀ (Gy)</label>
                  <NumberInput 
                    value={ntcpD50}
                    onChange={(e) => setNtcpD50(e.target.value)}
                    className="input-premium w-full !text-lg !font-black !px-4 !py-3"
                  />
                </div>
                <div>
                  <label className="block label-micro mb-2">γ₅₀ (Slope)</label>
                  <NumberInput 
                    value={ntcpGamma}
                    onChange={(e) => setNtcpGamma(e.target.value)}
                    className="input-premium w-full !text-lg !font-black !px-4 !py-3"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Results & Charts */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* Primary Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-bg-primary rounded-3xl p-8 border border-[var(--border-color)] shadow-sm relative overflow-hidden"
              >
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                    <p className="label-micro">TCP (Tumour Control)</p>
                  </div>
                  <h2 className="text-6xl font-black text-text-primary tracking-tighter">
                    {results ? results.tcp.toFixed(1) : '0.0'}<span className="text-2xl ml-1 text-text-secondary">%</span>
                  </h2>
                </div>
                <div className="absolute -bottom-6 -right-6 opacity-5 rotate-12">
                  <Target size={160} />
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 }}
                className="bg-bg-primary rounded-3xl p-8 border border-[var(--border-color)] shadow-sm relative overflow-hidden"
              >
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                    <p className="label-micro">NTCP (OAR Risk)</p>
                  </div>
                  <h2 className="text-6xl font-black text-text-primary tracking-tighter">
                    {results ? results.ntcp.toFixed(1) : '0.0'}<span className="text-2xl ml-1 text-text-secondary">%</span>
                  </h2>
                </div>
                <div className="absolute -bottom-6 -right-6 opacity-5 rotate-12">
                  <AlertTriangle size={160} />
                </div>
              </motion.div>
            </div>

            {/* Chart */}
            <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-8 shadow-sm space-y-6">
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <h3 className="text-xs font-black text-text-primary uppercase tracking-widest">Therapeutic Window Plot</h3>
                  <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">LQ-Poisson (TCP) vs Sigmoid (NTCP)</p>
                </div>
                <Link to="/ntcp" className="flex items-center gap-2 px-3 py-1.5 bg-sky-50 text-sky-600 rounded-xl text-xs font-black hover:bg-sky-100 transition-colors">
                  <Layers size={14} />
                  DETAILED NTCP
                </Link>
              </div>
              
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 10, right: 10, bottom: 20, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="dose" 
                      fontSize={10} 
                      tick={{fill: '#94a3b8', fontWeight: 600}} 
                      axisLine={false}
                      tickLine={false}
                      label={{ value: 'Total Dose (Gy)', position: 'insideBottom', offset: -10, fontSize: 10, fill: '#94a3b8', fontWeight: 800 }}
                    />
                    <YAxis 
                      fontSize={10} 
                      tick={{fill: '#94a3b8', fontWeight: 600}} 
                      axisLine={false}
                      tickLine={false}
                      unit="%"
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px' }}
                      labelStyle={{ fontWeight: '800', color: '#1e293b', marginBottom: '4px', fontSize: '12px' }}
                      itemStyle={{ fontSize: '11px', padding: '2px 0' }}
                      formatter={(value: number, name: string) => [
                        `${value.toFixed(1)}%`, 
                        name === 'tcp' ? 'TCP (Control)' : name === 'ntcp' ? 'NTCP (OAR Risk)' : 'Therapeutic Window'
                      ]}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 800, paddingTop: '20px' }} />
                    <ReferenceLine x={nDose.toString()} stroke="#cbd5e1" strokeDasharray="4 4" label={{ value: 'Plan Dose', position: 'top', fill: '#94a3b8', fontSize: 10, fontWeight: 800 }} />
                    
                    <Area 
                      type="monotone" 
                      dataKey="window" 
                      stroke="none" 
                      fill="#10b981" 
                      fillOpacity={0.1} 
                      name="Window"
                    />
                    
                    <Line name="tcp" type="monotone" dataKey="tcp" stroke="#10b981" strokeWidth={4} dot={false} animationDuration={1500} />
                    <Line name="ntcp" type="monotone" dataKey="ntcp" stroke="#ef4444" strokeWidth={4} dot={false} animationDuration={1500} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              
              <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-2xl border border-emerald-100/50">
                <BookOpen size={18} className="text-emerald-600 flex-shrink-0" />
                <p className="text-[11px] text-emerald-800 leading-relaxed font-medium">
                  The <span className="font-black">Therapeutic Window</span> is maximized where the separation between the TCP and NTCP curves is greatest. Radiobiologically, higher fractions per day (hypofractionation) can shift these curves depending on the relative α/β of the tumour vs late-reacting tissues.
                </p>
              </div>
            </div>

            {/* Working Section */}
            {results && (
              <div className="bg-bg-primary rounded-3xl border border-[var(--border-color)] p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-white rounded-xl">
                    <Calculator size={18} className="text-slate-600" />
                  </div>
                  <h4 className="text-xs font-black text-text-primary uppercase tracking-widest">Model Validation (Show Working)</h4>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 font-mono text-[11px]">
                  <div className="space-y-4">
                    <div className="p-4 bg-bg-secondary rounded-2xl border border-slate-100">
                      <p className="text-[11px] font-black text-text-secondary uppercase tracking-widest mb-2">Step 1: Cell Survival</p>
                      <p className="text-text-primary">SF_fx = exp(-αd - βd²)</p>
                      <p className="text-sky-600 font-bold mt-1">= {results.sf_per_fx.toExponential(3)}</p>
                    </div>
                    <div className="p-4 bg-bg-secondary rounded-2xl border border-slate-100">
                      <p className="text-[11px] font-black text-text-secondary uppercase tracking-widest mb-2">Step 2: Total Survival</p>
                      <p className="text-text-primary">SF_total = (SF_fx)^n</p>
                      <p className="text-sky-600 font-bold mt-1">= {results.sf_total.toExponential(3)}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="p-4 bg-bg-secondary rounded-2xl border border-slate-100">
                      <p className="text-[11px] font-black text-text-secondary uppercase tracking-widest mb-2">Step 3: Poisson TCP</p>
                      <p className="text-text-primary">TCP = exp(-N₀ · SF_total)</p>
                      <p className="text-emerald-600 font-bold mt-1">= {results.tcp.toFixed(4)}%</p>
                    </div>
                    <div className="p-4 bg-bg-secondary rounded-2xl border border-slate-100">
                      <p className="text-[11px] font-black text-text-secondary uppercase tracking-widest mb-2">Plan Details</p>
                      <p className="text-text-muted font-medium">{nDose} Gy / {nFx} Fx / {dpf.toFixed(2)} Gy per Fx</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TCPPage;
