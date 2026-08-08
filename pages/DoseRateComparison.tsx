import { useState, useEffect } from "react";
import { Activity, ShieldAlert, RotateCcw } from "lucide-react";
import KeyFactsSidebar, { KeyFactSection } from "../components/KeyFactsSidebar";
import { ExportButton, ClinicalReport } from "../src/components/ClinicalPDFExport";
import { NumberInput } from '../src/components/NumberInput';

// ─── COLOUR TOKENS ────────────────────────────────────────────────────────────
const C = {
  ldr:  { primary: "#22D3EE", glow: "rgba(34,211,238,0.25)",  bg: "rgba(34,211,238,0.08)",  border: "rgba(34,211,238,0.3)"  },
  hdr:  { primary: "#FF6B35", glow: "rgba(255,107,53,0.25)",  bg: "rgba(255,107,53,0.08)",  border: "rgba(255,107,53,0.3)"  },
  pdr:  { primary: "#A3E635", glow: "rgba(163,230,53,0.25)",  bg: "rgba(163,230,53,0.08)",  border: "rgba(163,230,53,0.3)"  },
};

// ─── MASTER DATA ──────────────────────────────────────────────────────────────
const MODALITIES: Record<string, any> = {
  ldr: {
    id: "ldr",
    name: "LDR",
    full: "Low Dose Rate",
    tagline: "Continuous · Protracted · Biological Gold Standard",
    icon: "◎",
    doseRate: "0.4 – 2 Gy/h",
    doseRateRaw: "0.4–2",
    totalTime: "20–144 hours continuous",
    sources: ["Cs-137 (obsolete)", "Ir-192 wires", "I-125 seeds", "Pd-103 seeds", "Au-198 grains"],
    mechanism: "Continuous low-dose irradiation exploits the difference in sublethal damage repair between tumour and normal tissue. The prolonged exposure allows preferential reoxygenation and redistribution of tumour cells into sensitive cell-cycle phases while normal tissues repair.",
    biology: {
      repairTime: "Continuous — full repair of SLD in normal tissues",
      reoxygenation: "Excellent — chronic hypoxia addressed over hours",
      redistribution: "Good — cells cycle through sensitive phases",
      repopulation: "Minimal advantage (short overall time)",
      alphaBetaEffect: "Maximised sparing of late-responding tissues (low α/β)",
    },
    bedFormula: "BED = D × [1 + D/(N × (α/β + g × μ))]",
    bedNote: "Requires Lea-Catcheside factor g; accounts for dose rate and repair kinetics (μ = repair rate constant)",
    clinicalSites: [
      { site: "Prostate", regimen: "I-125: 145 Gy (monotherapy) or 110 Gy (boost)", evidence: "≥15-year data; low/intermediate risk standard" },
      { site: "Prostate", regimen: "Pd-103: 125 Gy (monotherapy)", evidence: "Higher dose rate, faster decay; intermediate risk" },
      { site: "Cervix (historical)", regimen: "Cs-137 intracavitary; replaced by HDR", evidence: "Legacy — GEC-ESTRO now recommends HDR" },
      { site: "Breast (interstitial)", regimen: "Ir-192 wires; accelerated partial breast", evidence: "Multi-catheter APBI; ELIOT/GEC-ESTRO data" },
      { site: "Tongue / Oral", regimen: "Ir-192 loop; 60–70 Gy over 5–7 days", evidence: "Head & neck brachytherapy; high local control" },
    ],
    advantages: [
      "Superior radiobiology — maximum OAR sparing via continuous repair",
      "Excellent local control data spanning decades for prostate (I-125)",
      "Permanent implant (prostate seeds): single procedure, patient convenience",
      "No source exchange required for permanent implants",
      "Intrinsic dose-rate effect exploits low α/β of late-responding tissue",
    ],
    disadvantages: [
      "Inpatient isolation required for temporary implants (radiation protection)",
      "Prolonged source dwell — technically demanding catheter placement",
      "Radiation exposure risk to staff and visitors",
      "Seed migration risk for permanent prostate brachytherapy",
      "Equipment for Cs-137 no longer manufactured; I-125 handling regulations",
      "Limited to specialised centres",
    ],
    radiationProtection: "Inpatient isolation in lead-shielded room. Visitor time <30 min/day. Staff wear TLDs. Permanent seed patients: avoid close contact with pregnant women/children for 2 months.",
    colour: "#22D3EE",
  },
  hdr: {
    id: "hdr",
    name: "HDR",
    full: "High Dose Rate",
    tagline: "Pulsed · Precise · Outpatient-Friendly",
    icon: "◉",
    doseRate: ">12 Gy/h (typically 100–300 Gy/h)",
    doseRateRaw: ">12",
    totalTime: "Minutes per fraction; multiple sessions",
    sources: ["Ir-192 (3 mm stepping source)", "Co-60 (longer half-life alternative)"],
    mechanism: "Single high-activity source steps through catheters creating highly conformal dose distributions. Each fraction delivered in minutes. Biological effect relies on standard fractionation radiobiology — sublethal repair between fractions must be adequate (>6h interfraction interval).",
    biology: {
      repairTime: "Between fractions (≥6h); full repair between sessions",
      reoxygenation: "Per fraction — relies on interfraction interval",
      redistribution: "Per fraction — limited within single session",
      repopulation: "Depends on overall treatment time",
      alphaBetaEffect: "Fractionation schedule must compensate for lost dose-rate advantage",
    },
    bedFormula: "BED = n × d × [1 + d/(α/β)]",
    bedNote: "Standard LQ model applies. n = fractions, d = dose/fraction. No Lea-Catcheside factor needed (instantaneous delivery per fraction).",
    clinicalSites: [
      { site: "Cervix / Uterus", regimen: "5.5–7 Gy × 4–5 fractions (combined with EBRT 45 Gy)", evidence: "GEC-ESTRO MRI-guided standard; EMBRACE data" },
      { site: "Prostate (boost)", regimen: "9.5–15 Gy × 2 fractions (boost after EBRT 46 Gy)", evidence: "ASCENDE-RT: superior BCR-free survival vs EBRT alone" },
      { site: "Prostate (monotherapy)", regimen: "13.5 Gy × 2 fx or 9.5 Gy × 4 fx", evidence: "ISIO/GEC-ESTRO phase II data — emerging standard" },
      { site: "Breast (APBI)", regimen: "3.4 Gy × 10 fx BD or 4 Gy × 8 fx", evidence: "GEC-ESTRO/NSABP B39; non-inferior to WBI in selected" },
      { site: "Oesophagus", regimen: "4 Gy × 3–5 fractions palliative", evidence: "Effective dysphagia palliation; SIREC data" },
      { site: "Bronchus (endobronchial)", regimen: "7.5 Gy × 3 fractions", evidence: "Haemoptysis, obstruction palliation; ABS guidelines" },
      { site: "Skin (surface mould)", regimen: "3–4 Gy × 10 fractions", evidence: "Non-melanoma skin cancer, keloids" },
    ],
    advantages: [
      "Outpatient treatment — no inpatient isolation required",
      "Highly conformal with computer-optimised dwell times",
      "Flexible fractionation — multiple biological schedules possible",
      "MRI-guided adaptive planning feasible (cervix GEC-ESTRO)",
      "No radiation exposure to staff/visitors outside treatment room",
      "Applicable across many sites — cervix, prostate, breast, lung, oesophagus",
      "Shorter overall treatment time vs LDR temporary implants",
    ],
    disadvantages: [
      "Multiple anaesthetics/sedations required (catheter repositioning between fractions)",
      "Catheter displacement risk between fractions",
      "Less biological advantage vs LDR for OAR sparing",
      "High source activity requires expensive remote afterloader and bunker",
      "Strict QA requirements — source position verification mandatory each fraction",
      "Ir-192 source must be replaced every 3–4 months",
    ],
    radiationProtection: "Remote afterloader in shielded room (bunker). No staff/visitor exposure during treatment. Source requires secure storage. Emergency source retraction mandatory. Radiation survey after each treatment.",
    colour: "#FF6B35",
  },
  pdr: {
    id: "pdr",
    name: "PDR",
    full: "Pulsed Dose Rate",
    tagline: "Simulated LDR Biology · HDR Technology",
    icon: "◌",
    doseRate: "0.5–1 Gy/pulse; ~10–12 pulses/day",
    doseRateRaw: "0.5–1/pulse",
    totalTime: "1–6 days; pulses q1–2h",
    sources: ["Ir-192 (stepping source — same as HDR unit)"],
    mechanism: "Mimics LDR radiobiology using an HDR afterloader delivering pulses hourly (typically 10–12 min every 1–2 hours). The inter-pulse interval allows sublethal repair similar to continuous LDR while using same physical equipment as HDR. Dose optimisation applied to each pulse.",
    biology: {
      repairTime: "Inter-pulse interval (typically 1h) — partial repair approximates LDR",
      reoxygenation: "Good — continuous implant allows chronic reoxygenation",
      redistribution: "Good — cells cycle through sensitive phases over days",
      repopulation: "Minimal (similar total time to LDR)",
      alphaBetaEffect: "Approaches LDR sparing — depends on pulse parameters (interval, dose/pulse)",
    },
    bedFormula: "BED_PDR ≈ BED_LDR when: pulse interval ≤1h, dose/pulse ≤0.5 Gy",
    bedNote: "PDR BED increases with longer pulse interval or higher dose/pulse. Use Bourhis/Brenner PDR BED model for exact calculation. Biological equivalence to LDR not guaranteed at all pulse parameters.",
    clinicalSites: [
      { site: "Cervix / Gynaecological", regimen: "0.6 Gy/h equivalent; pulses q1h × 2–4 days", evidence: "GEC-ESTRO accepted; equivalent local control to LDR" },
      { site: "Head & Neck (interstitial)", regimen: "0.5 Gy/pulse q1h; total 50–70 Gy equivalent", evidence: "Floor of mouth, tongue, lip; high local control" },
      { site: "Breast (interstitial)", regimen: "PDR APBI; equivalent to LDR schedules", evidence: "Multi-catheter; GEC-ESTRO phase II data" },
      { site: "Anorectal", regimen: "PDR boost; limited evidence", evidence: "Selected centres; combined with EBRT" },
    ],
    advantages: [
      "Biological advantages of LDR with HDR stepping-source technology",
      "Same hardware as HDR afterloader — no additional equipment purchase",
      "Real-time dose optimisation possible per pulse (unlike fixed LDR wires)",
      "Improved dose conformity vs classical LDR (Ir-192 wires)",
      "Staff radiation safety: only exposed during catheter insertion/removal",
      "Allows daily clinical review and plan adaptation",
      "Particularly beneficial when HDR fractionated delivery is logistically difficult",
    ],
    disadvantages: [
      "Inpatient admission required for full duration (days)",
      "Requires dedicated PDR afterloader or HDR unit with PDR capability",
      "Complex scheduling — interruptions (patient care, procedures) disrupt pulse timing",
      "BED equivalence to LDR only approximated — dose/pulse and interval must be controlled",
      "Less widely available than HDR",
      "Patient comfort issues: prolonged catheter retention with movement restriction",
      "Pulse interruptions (nurse calls, vitals) can alter biological effectiveness",
    ],
    radiationProtection: "Shielded room; automated source retraction for staff entry. Radiation badge monitoring for nursing staff. Timed re-entry protocol after each pulse. Emergency retraction to safe position.",
    colour: "#A3E635",
  },
};

// ─── COMPARISON DATA ──────────────────────────────────────────────────────────
const COMPARISON_ROWS = [
  { label: "Dose Rate",          key: "doseRate",     ldr: "0.4–2 Gy/h",          hdr: ">12 Gy/h (100–300 Gy/h)",  pdr: "0.5–1 Gy/pulse q1–2h" },
  { label: "Source",             key: "source",       ldr: "I-125, Pd-103, Ir-192 wires", hdr: "Ir-192 (3mm), Co-60",  pdr: "Ir-192 (same as HDR)" },
  { label: "Treatment Time",     key: "time",         ldr: "20–144h continuous",   hdr: "Minutes/fraction",          pdr: "1–6 days (pulses)" },
  { label: "Patient Setting",    key: "setting",      ldr: "Inpatient (temp) / Day (perm)", hdr: "Outpatient",         pdr: "Inpatient" },
  { label: "Fractions",          key: "fractions",    ldr: "Continuous (1 'fraction')", hdr: "2–10 fractions",       pdr: "~10–60 pulses" },
  { label: "BED Model",          key: "bed",          ldr: "LQ + Lea-Catcheside g", hdr: "Standard LQ",              pdr: "Modified LQ (Brenner/Bourhis)" },
  { label: "OAR Sparing",        key: "oar",          ldr: "★★★★★ Maximum",         hdr: "★★★ Good (fractionated)", pdr: "★★★★ Near-LDR" },
  { label: "Dose Conformity",    key: "conformity",   ldr: "★★★ Good",              hdr: "★★★★★ Excellent (IPSA)", pdr: "★★★★ Very Good" },
  { label: "Staff Exposure",     key: "staffExp",     ldr: "HIGH (temp); Low (perm)", hdr: "NONE (remote)",          pdr: "LOW (entry protocols)" },
  { label: "Anaesthesia",        key: "anaes",        ldr: "Single (temp) / None (perm)", hdr: "Per fraction (sedation)", pdr: "Single (catheter insertion)" },
  { label: "Equipment Cost",     key: "cost",         ldr: "Seed implanters; LDR afterloader", hdr: "Remote afterloader + bunker", pdr: "HDR unit + PDR software" },
  { label: "Optimisation",       key: "opt",          ldr: "Manual / IPSA (seeds)", hdr: "IPSA / HIPO real-time",   pdr: "Per-pulse IPSA" },
  { label: "MRI-Guided",         key: "mri",          ldr: "Limited",               hdr: "Yes (cervix GEC-ESTRO)",  pdr: "Possible" },
  { label: "Half-life (source)", key: "halflife",     ldr: "I-125: 59d / Pd-103: 17d", hdr: "Ir-192: 74d / Co-60: 5.3y", pdr: "Ir-192: 74d" },
];

// ─── PHYSICS SECTION DATA ────────────────────────────────────────────────────
const PHYSICS = [
  {
    title: "Dose Rate Effect",
    icon: "⚡",
    content: "At lower dose rates, normal tissues (especially late-responding, low α/β) have more time to repair sublethal damage (SLD) between ionisation events. Tumours, especially hypoxic regions, repair less efficiently — creating a therapeutic window. This is the fundamental radiobiological advantage of LDR over HDR delivered as monotherapy."
  },
  {
    title: "Lea-Catcheside Factor (g)",
    icon: "∫",
    content: "The Lea-Catcheside factor g accounts for incomplete repair during continuous irradiation. g = [2/(μT)] × [1 – (1–e^{–μT})/(μT)] where μ = ln2/t½(repair) and T = irradiation time. For LDR: g < 1, reducing BED relative to acute delivery. For HDR: g ≈ 1 (instantaneous). PDR: g is intermediate based on pulse parameters."
  },
  {
    title: "BED Equivalence: LDR ↔ HDR",
    icon: "≡",
    content: "To convert LDR total dose D_LDR to equivalent HDR fractionation: n_HDR × d_HDR × [1 + d_HDR/(α/β)] = D_LDR × [1 + (D_LDR × g)/(T × (α/β))]. For prostate (α/β = 1.5 Gy): 145 Gy LDR (I-125) ≈ 9.5–10 Gy × 2 fractions HDR. For cervix (α/β = 10 Gy tumour): 35 Gy LDR ≈ 6–7 Gy × 4–5 fractions HDR."
  },
  {
    title: "PDR Biological Equivalence",
    icon: "≈",
    content: "PDR approximates LDR when: (1) pulse interval ≤1h, and (2) dose/pulse ≤0.5 Gy. The Brenner & Hall model shows PDR BED = LDR BED when these conditions are met. Increasing pulse interval beyond 1h or dose/pulse above 1 Gy progressively moves PDR biology toward HDR. Pulse parameters must be explicitly justified and documented."
  },
  {
    title: "α/β Ratios in Brachytherapy",
    icon: "αβ",
    content: "Prostate cancer: α/β ≈ 1.5 Gy (low — highly sensitive to dose per fraction → HDR boost highly effective). Cervix cancer: α/β ≈ 10 Gy tumour, 3 Gy (rectum/bladder OARs). Breast cancer: α/β ≈ 4 Gy. Brain: α/β ≈ 2 Gy. The lower the α/β, the greater the advantage of hypofractionation (HDR) and LDR continuous irradiation."
  },
  {
    title: "TRAK & Source Strength",
    icon: "◎",
    content: "Total Reference Air Kerma (TRAK) defines source strength. LDR: measured in μGy·m²/h (I-125 ~6.7 × 10⁻⁸ Gy·m² per seed). HDR Ir-192: ~40,000 μGy·m²/h (40,000× higher activity). TRAK used for radiation protection calculations, room shielding design, and staff dose estimation in all modalities."
  },
];

// ─── ANIMATED COUNTER ────────────────────────────────────────────────────────
function AnimatedBar({ value, max, color, label, unit }: { value: number; max: number; color: string; label: string; unit: string }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth((value / max) * 100), 200);
    return () => clearTimeout(t);
  }, [value, max]);
  return (
    <div className="mb-2.5">
      <div className="flex justify-between mb-1 text-xs font-semibold">
        <span className="text-slate-700 dark:text-slate-300">{label}</span>
        <span style={{ color }} className="font-mono font-black">
          {value}{unit}
        </span>
      </div>
      <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
        <div style={{
          height: "100%", width: `${width}%`, borderRadius: "9999px",
          background: `linear-gradient(90deg, ${color}99, ${color})`,
          transition: "width 1.2s cubic-bezier(0.4,0,0.2,1)",
          boxShadow: `0 0 8px ${color}66`
        }} />
      </div>
    </div>
  );
}

// ─── MODAL CARD ───────────────────────────────────────────────────────────────
function ModalityCard({ m, isActive, onClick }: { m: any; isActive: boolean; onClick: () => void }) {
  const col = C[m.id as keyof typeof C];
  return (
    <button onClick={onClick} className={`flex-1 min-w-[90px] p-4 rounded-2xl cursor-pointer text-center transition-all duration-300 border-2 ${
      isActive 
        ? 'bg-slate-900 text-white dark:bg-slate-900' 
        : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
    }`}
    style={{
      borderColor: isActive ? col.primary : undefined,
      boxShadow: isActive ? `0 0 24px ${col.glow}` : "none"
    }}>
      <div className="text-2xl sm:text-3xl font-mono mb-1 transition-all" style={{
        color: isActive ? col.primary : '#64748b',
        textShadow: isActive ? `0 0 16px ${col.primary}` : "none",
      }}>{m.icon}</div>
      <div className="text-lg sm:text-xl font-black uppercase tracking-wider" style={{
        color: isActive ? col.primary : undefined
      }}>{m.name}</div>
      <div className="text-[11px] font-mono font-bold mt-0.5" style={{
        color: isActive ? col.primary : '#64748b'
      }}>
        {m.doseRateRaw} Gy/h
      </div>
    </button>
  );
}

// ─── DETAIL PANEL ─────────────────────────────────────────────────────────────
function DetailPanel({ m }: { m: any }) {
  const col = C[m.id as keyof typeof C];
  const [subTab, setSubTab] = useState("overview");

  const tabs = [
    { id: "overview",  label: "Overview"   },
    { id: "clinical",  label: "Clinical"   },
    { id: "procon",    label: "Pro / Con"  },
    { id: "physics",   label: "Physics"    },
    { id: "rp",        label: "Rad Protection" },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
      {/* Panel header */}
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800" style={{
        background: `linear-gradient(135deg, ${col.bg}, transparent)`
      }}>
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl font-mono font-black flex-shrink-0" style={{
            backgroundColor: col.bg, border: `2px solid ${col.primary}`,
            color: col.primary,
            boxShadow: `0 0 20px ${col.glow}`
          }}>{m.icon}</div>
          <div>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl font-black uppercase tracking-wider" style={{ color: col.primary }}>{m.name}</span>
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{m.full}</span>
            </div>
            <div className="text-xs font-mono font-bold mt-0.5" style={{ color: col.primary }}>{m.tagline}</div>
          </div>
        </div>
        {/* Dose rate chip */}
        <div className="inline-flex items-center gap-2 mt-4 px-3.5 py-1.5 rounded-full border" style={{
          backgroundColor: col.bg, borderColor: col.border
        }}>
          <div className="w-2 h-2 rounded-full animate-pulse" style={{
            backgroundColor: col.primary, boxShadow: `0 0 8px ${col.primary}`
          }} />
          <span className="text-xs font-mono font-black" style={{ color: col.primary }}>{m.doseRate}</span>
          <span className="text-xs text-slate-700 dark:text-slate-300 font-bold">dose rate</span>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex overflow-x-auto border-b border-slate-200 dark:border-slate-800 no-scrollbar">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setSubTab(t.id)} className={`flex-shrink-0 px-4 py-3 text-xs font-mono font-bold transition border-b-2 uppercase tracking-wider ${
            subTab === t.id 
              ? 'border-b-2 text-slate-900 dark:text-slate-100 font-black' 
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
          style={{ borderColor: subTab === t.id ? col.primary : undefined, color: subTab === t.id ? col.primary : undefined }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Sub-tab content */}
      <div className="p-5 sm:p-6">

        {/* OVERVIEW */}
        {subTab === "overview" && (
          <div className="space-y-5">
            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed border-l-4 pl-3.5" style={{ borderColor: col.primary }}>
              {m.mechanism}
            </p>

            {/* Biology grid */}
            <div>
              <p className="text-xs font-mono font-black uppercase tracking-widest mb-3" style={{ color: col.primary }}>
                RADIOBIOLOGY PROFILE
              </p>
              <div className="space-y-2">
                {Object.entries(m.biology).map(([k, v]) => (
                  <div key={k} className="flex flex-col sm:flex-row gap-1 sm:gap-3 items-start p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-mono font-black uppercase tracking-wider w-32 flex-shrink-0 pt-0.5" style={{ color: col.primary }}>
                      {k.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                    <span className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed">{v as string}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* BED formula */}
            <div className="p-4 rounded-xl border space-y-1.5" style={{ backgroundColor: col.bg, borderColor: col.border }}>
              <p className="text-xs font-mono font-black uppercase tracking-widest" style={{ color: col.primary }}>BED FORMULA</p>
              <p className="text-xs sm:text-sm font-mono font-bold text-slate-900 dark:text-slate-100 overflow-x-auto whitespace-nowrap">{m.bedFormula}</p>
              <p className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">{m.bedNote}</p>
            </div>

            {/* Sources */}
            <div>
              <p className="text-xs font-mono font-black uppercase tracking-widest mb-2" style={{ color: col.primary }}>RADIOACTIVE SOURCES</p>
              <div className="flex flex-wrap gap-2">
                {(m.sources as string[]).map(s => (
                  <span key={s} className="px-3 py-1 rounded-full text-xs font-mono font-bold border" style={{ backgroundColor: col.bg, borderColor: col.border, color: col.primary }}>
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CLINICAL */}
        {subTab === "clinical" && (
          <div className="space-y-3">
            <p className="text-xs font-mono font-black uppercase tracking-widest mb-3" style={{ color: col.primary }}>CLINICAL APPLICATIONS &amp; REGIMENS</p>
            {m.clinicalSites.map((cs: any, i: number) => (
              <div key={i} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 border-l-4" style={{ borderLeftColor: col.primary }}>
                <p className="text-xs sm:text-sm font-mono font-black mb-0.5" style={{ color: col.primary }}>{cs.site}</p>
                <p className="text-xs sm:text-sm font-mono font-bold text-slate-900 dark:text-slate-100 mb-1">{cs.regimen}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium leading-relaxed">{cs.evidence}</p>
              </div>
            ))}
          </div>
        )}

        {/* PRO / CON */}
        {subTab === "procon" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <p className="text-xs font-mono font-black text-emerald-800 dark:text-emerald-300 uppercase tracking-widest mb-3">✓ ADVANTAGES</p>
              <div className="space-y-2">
                {(m.advantages as string[]).map((a, i) => (
                  <div key={i} className="flex gap-2 items-start text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold flex-shrink-0">+</span>
                    <span>{a}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-red-50/50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
              <p className="text-xs font-mono font-black text-red-800 dark:text-red-300 uppercase tracking-widest mb-3">✗ DISADVANTAGES</p>
              <div className="space-y-2">
                {(m.disadvantages as string[]).map((d, i) => (
                  <div key={i} className="flex gap-2 items-start text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                    <span className="text-red-600 dark:text-red-400 font-bold flex-shrink-0">−</span>
                    <span>{d}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PHYSICS */}
        {subTab === "physics" && (
          <div className="space-y-3">
            <p className="text-xs font-mono font-black uppercase tracking-widest mb-3" style={{ color: col.primary }}>RADIOPHYSICS PRINCIPLES</p>
            {PHYSICS.map((p, i) => (
              <div key={i} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="text-xl font-mono" style={{ color: col.primary }}>{p.icon}</span>
                  <span className="text-xs sm:text-sm font-mono font-bold text-slate-900 dark:text-slate-100">{p.title}</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium leading-relaxed">{p.content}</p>
              </div>
            ))}
          </div>
        )}

        {/* RAD PROTECTION */}
        {subTab === "rp" && (
          <div className="space-y-4">
            <p className="text-xs font-mono font-black uppercase tracking-widest" style={{ color: col.primary }}>RADIATION PROTECTION PROTOCOLS</p>
            <div className="p-4 rounded-xl border" style={{ backgroundColor: col.bg, borderColor: col.border }}>
              <p className="text-xs sm:text-sm text-slate-900 dark:text-slate-100 font-medium leading-relaxed">
                {m.radiationProtection}
              </p>
            </div>
            {/* Staff dose viz */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
              <p className="text-xs font-mono font-black uppercase tracking-widest mb-3" style={{ color: col.primary }}>RELATIVE STAFF DOSE RISK</p>
              <AnimatedBar value={m.id === "ldr" ? 75 : m.id === "hdr" ? 2 : 20}
                max={100} color={col.primary} label="Staff Exposure Risk" unit="%" />
              <AnimatedBar value={m.id === "ldr" ? 30 : m.id === "hdr" ? 5 : 15}
                max={100} color={col.primary} label="Visitor Restriction Level" unit="%" />
              <AnimatedBar value={m.id === "ldr" ? 60 : m.id === "hdr" ? 95 : 45}
                max={100} color={col.primary} label="Remote Afterloader Safety" unit="%" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── COMPARISON TABLE ─────────────────────────────────────────────────────────
function ComparisonTable() {
  const [hovered, setHovered] = useState<number | null>(null);
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-y-1">
        <thead>
          <tr>
            <th className="p-3 text-left text-xs font-mono font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider">PARAMETER</th>
            {["ldr","hdr","pdr"].map(id => (
              <th key={id} className="p-3 text-left text-lg font-black tracking-wider uppercase" style={{ color: C[id as keyof typeof C].primary }}>
                {id.toUpperCase()}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {COMPARISON_ROWS.map((row, i) => (
            <tr key={row.key}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="transition-colors"
            >
              <td className={`p-3 rounded-l-xl text-xs font-mono font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap ${
                hovered === i ? 'bg-slate-100 dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-900/60'
              }`}>
                {row.label}
              </td>
              {["ldr","hdr","pdr"].map(id => (
                <td key={id} className={`p-3 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed transition-all ${
                  hovered === i ? 'bg-slate-100 dark:bg-slate-800/80' : 'bg-slate-50 dark:bg-slate-900/60'
                }`}>
                  {(row as Record<string, any>)[id]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── BED CALCULATOR ───────────────────────────────────────────────────────────
function BEDCalculator() {
  const [mode, setMode] = useState("hdr");
  const [nFx, setNFx] = useState(4);
  const [dFx, setDFx] = useState(7);
  const [ab, setAb] = useState(10);
  const [ldrDose, setLdrDose] = useState(35);
  const [ldrRate, setLdrRate] = useState(0.6);
  const [muHalf, setMuHalf] = useState(1.5);

  // HDR BED
  const hdrBED = nFx * dFx * (1 + dFx / ab);
  const hdrEQD2 = hdrBED / (1 + 2 / ab);

  // LDR BED (simplified — Lea-Catcheside g)
  const T = ldrDose / ldrRate; // hours
  const mu = Math.log(2) / muHalf;
  const g = (2 / (mu * T)) * (1 - (1 - Math.exp(-mu * T)) / (mu * T));
  const ldrBED = ldrDose * (1 + (g * ldrDose) / (ab * T / 1)); // simplified
  const ldrEQD2 = ldrBED / (1 + 2 / ab);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
      <div className="text-xs font-mono font-black text-sky-600 dark:text-sky-400 tracking-wider">⚗ QUICK BED CALCULATOR</div>

      {/* Mode toggle */}
      <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
        {[{id:"hdr",label:"HDR BED"},{id:"ldr",label:"LDR BED"}].map(m => (
          <button key={m.id} onClick={() => setMode(m.id)} className={`flex-1 py-2 text-xs font-mono font-black rounded-lg transition-all ${
            mode === m.id
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}>
            {m.label}
          </button>
        ))}
      </div>

      {mode === "hdr" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { label: "Fractions (n)", val: nFx, set: setNFx, min: 1, max: 20, step: 1 },
              { label: "DOSE / FR (GY)", val: dFx, set: setDFx, min: 1, max: 20, step: 0.5 },
              { label: "α/β (Gy)", val: ab, set: setAb, min: 1, max: 15, step: 0.5 },
            ].map(f => (
              <div key={f.label}>
                <label className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 block mb-1">{f.label}</label>
                <NumberInput  value={f.val} min={f.min} max={f.max} step={f.step}
                  onChange={e => f.set(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "BED (Gy)", val: hdrBED.toFixed(1), color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800" },
              { label: "EQD2 (Gy)", val: hdrEQD2.toFixed(1), color: "text-blue-600 dark:text-sky-400 bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800" },
            ].map(r => (
              <div key={r.label} className={`p-4 rounded-xl border text-center ${r.color}`}>
                <div className="text-xs font-mono font-bold mb-1">{r.label}</div>
                <div className="text-2xl sm:text-3xl font-black">{r.val}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Total dose (Gy)", val: ldrDose, set: setLdrDose, min: 10, max: 200, step: 5 },
              { label: "Dose rate (Gy/h)", val: ldrRate, set: setLdrRate, min: 0.1, max: 2, step: 0.1 },
              { label: "α/β (Gy)", val: ab, set: setAb, min: 1, max: 15, step: 0.5 },
              { label: "μ½ repair (h)", val: muHalf, set: setMuHalf, min: 0.5, max: 3, step: 0.5 },
            ].map(f => (
              <div key={f.label}>
                <label className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 block mb-1">{f.label}</label>
                <NumberInput  value={f.val} min={f.min} max={f.max} step={f.step}
                  onChange={e => f.set(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
              </div>
            ))}
          </div>
          <div className="text-xs font-mono text-slate-600 dark:text-slate-400 font-bold">
            Irradiation time: {(ldrDose / ldrRate).toFixed(1)}h · Lea-Catcheside g: {g.toFixed(3)}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "BED (Gy)", val: ldrBED.toFixed(1), color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800" },
              { label: "EQD2 (Gy)", val: ldrEQD2.toFixed(1), color: "text-blue-600 dark:text-sky-400 bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800" },
            ].map(r => (
              <div key={r.label} className={`p-4 rounded-xl border text-center ${r.color}`}>
                <div className="text-xs font-mono font-bold mb-1">{r.label}</div>
                <div className="text-2xl sm:text-3xl font-black">{r.val}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── SIDEBAR DATA ─────────────────────────────────────────────────────────────
const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: 'Dose Rates',
    emoji: '⏱️',
    accent: '#22D3EE',
    bg: 'rgba(34,211,238,0.08)',
    border: 'rgba(34,211,238,0.4)',
    rows: [
      { k: 'LDR', v: '0.4 – 2 Gy/h', mono: true },
      { k: 'MDR', v: '2 – 12 Gy/h', mono: true },
      { k: 'HDR', v: '> 12 Gy/h', mono: true },
      { k: 'PDR', v: 'Pulsed (e.g. 1 Gy/h)', mono: true },
    ]
  },
  {
    title: 'Isotopes',
    emoji: '☢️',
    accent: '#FF6B35',
    bg: 'rgba(255,107,53,0.08)',
    border: 'rgba(255,107,53,0.4)',
    rows: [
      { k: 'Ir-192', v: '73.8 days (HDR/PDR)', mono: true },
      { k: 'I-125', v: '59.4 days (LDR)', mono: true },
      { k: 'Pd-103', v: '17.0 days (LDR)', mono: true },
      { k: 'Co-60', v: '5.26 years (HDR)', mono: true },
    ]
  },
  {
    title: 'Key Formulas',
    emoji: '📐',
    accent: '#A3E635',
    bg: 'rgba(163,230,53,0.08)',
    border: 'rgba(163,230,53,0.4)',
    rows: [
      { k: 'HDR BED', v: 'nd(1 + d/(α/β))', mono: true },
      { k: 'LDR BED', v: 'D(1 + D/(N(α/β + gμ)))', mono: true },
    ]
  }
];

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function DoseRateComparison() {
  const [activeModality, setActiveModality] = useState("hdr");
  const [mainTab, setMainTab] = useState("detail");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const mod = MODALITIES[activeModality];

  const reportData: ClinicalReport = {
    title: "Brachytherapy Dose Rate Radiobiology Report",
    toolName: "BrachyDoseRate",
    parameters: [
      { label: 'Active Modality', value: `${mod.name} (${mod.full})` },
      { label: 'Dose Rate Category', value: mod.doseRate },
      { label: 'Delivery Time', value: mod.totalTime },
    ],
    results: [
      { label: 'Isotopes Used', value: mod.sources.join(', ') },
      { label: 'Bed Formula', value: mod.bedFormula, highlight: true },
    ],
    interpretation: `${mod.full} (${mod.name}): ${mod.mechanism}`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 font-sans px-4">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2 tracking-tight">
            <Activity className="w-6 h-6 text-sky-600 dark:text-sky-400" />
            LDR · HDR · PDR Brachytherapy Comparison
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium mt-0.5">
            Dose rate radiobiology, Lea-Catcheside BED calculations &amp; radiation protection
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton report={reportData} />
          <button
            onClick={() => { setActiveModality('hdr'); setMainTab('detail'); }}
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition shadow-2xs"
            title="Reset to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
            Reset
          </button>
        </div>
      </div>

      {/* ── MODALITY SELECTOR ── */}
      <div className="grid grid-cols-3 gap-3">
        {Object.values(MODALITIES).map(m => (
          <ModalityCard
            key={m.id} m={m}
            isActive={activeModality === m.id}
            onClick={() => setActiveModality(m.id)}
          />
        ))}
      </div>

      {/* ── MAIN TABS ── */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-xs font-black uppercase tracking-wider">
        {[
          { id: "detail", label: "Modality Detail" },
          { id: "compare", label: "Side-by-Side" },
          { id: "calc", label: "BED Calc" },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setMainTab(t.id)}
            className={`pb-2.5 transition border-b-2 ${
              mainTab === t.id ? "border-blue-600 dark:border-sky-400 text-blue-700 dark:text-sky-400 font-black" : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── CONTENT ── */}
      {mainTab === "detail" && <DetailPanel key={activeModality} m={mod} />}
      {mainTab === "compare" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3">Full Parameter Comparison</h3>
          <ComparisonTable />
        </div>
      )}
      {mainTab === "calc" && <BEDCalculator />}

      {/* ── DISCLAIMER ── */}
      <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200 space-y-1">
        <strong className="font-extrabold flex items-center gap-1.5 text-amber-900 dark:text-amber-300">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Clinical Disclaimer
        </strong>
        <p className="leading-relaxed font-medium">
          BED calculations are approximate reference values. Clinical dose prescriptions must follow institutional protocols, GEC-ESTRO/ABS guidelines, and full treatment planning system verification.
        </p>
      </div>
    </div>
  );
}
