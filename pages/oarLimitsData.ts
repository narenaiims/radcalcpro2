export interface OARLimit {
  organ: string;
  conventional: string[];
  hypo25?: string[];
  hypo30?: string[];
}

export interface OARRegion {
  region: string;
  limits: OARLimit[];
}

export const oarLimitsData: OARRegion[] = [
  {
    region: 'I. SPINAL CORD (all regions)',
    limits: [
      {
        organ: 'Spinal Cord',
        conventional: [
          'Full cord transection risk (myelopathy): Dmax <50 Gy = <0.2% risk; <60 Gy = 6% risk; <69 Gy = 50% risk (QUANTEC/Emami)',
          'Practical clinical constraint: Dmax ≤45 Gy (conventional #), point max ≤50 Gy acceptable in re-irradiation-naive cord',
          'Re-irradiation cord: cumulative BED ≤135.5 Gy2 (using α/β=2); minimum inter-treatment interval ≥6 months'
        ],
        hypo25: [
          'Dmax ≤38–40 Gy in 2.5 Gy/# regimens (EQD2 ~34–36 Gy2, well under conventional 45–50 Gy cord tolerance)',
          'Practical point max not to exceed 40 Gy at 2.5 Gy/# for any thoracic/H&N hypofractionated course',
          'Re-irradiation: cumulative BED2 ≤135.5 Gy2 rule still applies — recalculate EQD2 contribution of current course before combining with prior conventional course'
        ],
        hypo30: [
          'Dmax ≤36–38 Gy physical at 3 Gy/# (EQD2 ~40–42 Gy2, comfortably under conventional tolerance)',
          'Practical ceiling: do not exceed 13 fractions (39 Gy) to any point on cord at this fraction size in re-irradiation-naive patients',
          'Re-irradiation: recalculate cumulative BED2 (α/β=2); minimum 6-month interval; consult physics for cord dose-history reconstruction'
        ]
      },
      {
        organ: 'Cauda Equina',
        conventional: ['Dmax ≤60 Gy'],
        hypo25: ['Dmax ≤45 Gy at this fractionation (more radioresistant than cord proper)'],
        hypo30: ['Dmax ≤40 Gy physical']
      }
    ]
  },
  {
    region: 'II. PAROTID GLANDS',
    limits: [
      {
        organ: 'Parotid Glands (Bilateral/Unilateral)',
        conventional: [
          'Mean dose to at least one parotid <20 Gy (if both glands can be spared) — preserves >25% baseline flow',
          'Mean dose to both parotids <25 Gy if unilateral sparing not feasible',
          'Newer data (RTOG 1008): keeping contralateral parotid mean <20 Gy and ipsilateral <26 Gy optimal'
        ],
        hypo25: [
          'Rarely treated at 2.5 Gy/# (H&N mostly conventional/moderately hypofractionated at 2.0–2.2 Gy/#); if used, mean dose <18 Gy (EQD2-adjusted equivalent of conventional <20 Gy using α/β=3)',
          'Bilateral parotid mean <22 Gy if unilateral sparing not achievable'
        ],
        hypo30: ['Mean <18 Gy physical if incidentally in field (palliative intent, sparing rarely primary objective at this fraction size)']
      },
      {
        organ: 'Submandibular Gland',
        conventional: ['Mean dose <35 Gy reduces xerostomia risk']
      }
    ]
  },
  {
    region: 'III. BRAIN',
    limits: [
      {
        organ: 'Brain (Whole Organ)',
        conventional: ['Dmax <60 Gy; V60 <0.03cc for necrosis risk minimization']
      },
      {
        organ: 'Brainstem',
        conventional: ['Dmax ≤54 Gy (point max ≤59 Gy to small volume <1cc acceptable); D1-3cc ≤59 Gy'],
        hypo25: ['Dmax ≤50 Gy EQD2-equivalent → physical dose ceiling ~47–48 Gy at 2.5 Gy/#; D1-3cc ≤50 Gy'],
        hypo30: ['Dmax ≤35–37 Gy physical (WBRT standard 30Gy/10# generally well tolerated; boost fields require individualized limit)']
      },
      {
        organ: 'Chiasm / Optic Nerves',
        conventional: [
          'Dmax ≤54 Gy',
          'Risk of optic neuropathy <3–7% up to 55 Gy; rises sharply >60 Gy'
        ],
        hypo25: ['Dmax ≤50 Gy EQD2-equivalent (~47 Gy physical at 2.5 Gy/#)'],
        hypo30: ['Dmax ≤35 Gy physical']
      },
      {
        organ: 'Cochlea',
        conventional: ['Mean dose ≤45 Gy (ideally <35 Gy to limit sensorineural hearing loss, especially pediatric)'],
        hypo25: ['Mean ≤40 Gy EQD2 (~37–38 Gy physical)'],
        hypo30: ['Mean ≤30 Gy physical (hearing preservation, particularly relevant if concurrent ototoxic chemo)']
      },
      {
        organ: 'Eyes (Globe)',
        conventional: ['Dmax <45 Gy'],
        hypo25: ['Dmax <40 Gy physical'],
        hypo30: ['Dmax <35 Gy physical']
      },
      {
        organ: 'Hippocampus',
        conventional: ['For hippocampal-avoidance WBRT: D100 ≤9 Gy, Dmax ≤16 Gy (RTOG 0933/NRG CC001)'],
        hypo25: ['Scale D100/Dmax proportionally — consult physics for site-specific EQD2 conversion; RTOG 0933 constraints are conventional-fraction validated only, extrapolate cautiously'],
        hypo30: ['HA-WBRT (NRG CC001) 30 Gy/10# validated constraints: hippocampal D100 ≤9 Gy, Dmax ≤16 Gy']
      },
      {
        organ: 'Lacrimal Gland',
        conventional: ['Mean <25 Gy (dry eye prevention)']
      },
      {
        organ: 'Lens',
        conventional: ['Dmax <10 Gy (cataractogenesis threshold; ideally <6 Gy)'],
        hypo25: ['Dmax <9 Gy physical'],
        hypo30: ['Dmax <8 Gy physical (cumulative even at low fraction number given lens radiosensitivity)']
      },
      {
        organ: 'Pituitary / Hypothalamus',
        conventional: ['Mean <40–50 Gy to limit late endocrinopathy (higher risk in pediatric/AYA)']
      },
      {
        organ: 'Retina',
        conventional: ['Dmax <45 Gy (<50 Gy if diabetic/hypertensive, lower threshold for retinopathy)']
      },
      {
        organ: 'Temporal Lobe',
        conventional: ['D0.03cc <60 Gy (necrosis risk consideration, especially skull-base/nasopharynx RT)'],
        hypo25: ['D0.03cc <54–55 Gy physical (necrosis threshold shifts lower per fraction size increase)'],
        hypo30: ['D0.03cc <45–48 Gy physical']
      }
    ]
  },
  {
    region: 'IV. HEAD AND NECK REGION',
    limits: [
      {
        organ: 'Arytenoid / Larynx',
        conventional: [
          'Mean dose <44 Gy (glottic edema)',
          '<50 Gy for supraglottic if functional preservation intent'
        ]
      },
      {
        organ: 'Brachial Plexus',
        conventional: ['Dmax ≤66 Gy (conventional #), keep D0.03cc <66–68 Gy to limit plexopathy'],
        hypo25: ['Dmax ≤45–48 Gy EQD2-equivalent'],
        hypo30: ['Dmax ≤35–38 Gy physical']
      },
      {
        organ: 'Constrictor Muscles (Pharyngeal)',
        conventional: ['Mean dose <50 Gy (superior/middle constrictors) to reduce dysphagia/aspiration risk']
      },
      {
        organ: 'Esophagus (Cervical)',
        conventional: ['Mean <45 Gy']
      },
      {
        organ: 'Lips / Oral Cavity (Non-target mucosa)',
        conventional: ['Mean <30–40 Gy to reduce mucositis severity where feasible']
      },
      {
        organ: 'Mandible',
        conventional: ['Dmax <70 Gy (osteoradionecrosis risk rises sharply >70 Gy; keep D1cc <75 Gy strict ceiling)'],
        hypo25: ['Dmax <60 Gy physical (osteoradionecrosis risk increases at larger fraction size — keep conservative)'],
        hypo30: ['Dmax <45 Gy physical (short palliative courses generally low ORN risk; caution if re-irradiation)']
      },
      {
        organ: 'Thyroid',
        conventional: ['Mean <45 Gy (hypothyroidism risk dose-dependent; V45 <50% preferred)']
      },
      {
        organ: 'Temporomandibular Joint (TMJ)',
        conventional: ['Dmax <60–65 Gy (trismus reduction)']
      }
    ]
  },
  {
    region: 'V. THORACIC REGION',
    limits: [
      {
        organ: 'Brachial Plexus',
        conventional: ['Dmax ≤66 Gy (conventional #)'],
        hypo25: ['Dmax ≤45–48 Gy physical (apical tumors)'],
        hypo30: ['Dmax ≤35–38 Gy physical']
      },
      {
        organ: 'Esophagus',
        conventional: [
          'Mean dose <34 Gy; V35 <50%; V50 <40%',
          'Acute grade ≥2 esophagitis risk rises sharply mean >34 Gy'
        ],
        hypo25: ['Mean <30 Gy physical (EQD2 ~32–34 Gy); V35(EQD2) proportionally reduced — physical V-equivalents require per-fraction recalculation'],
        hypo30: ['Mean <28 Gy physical; conservative given per-fraction mucosal sensitivity']
      },
      {
        organ: 'Great Vessels / Aorta',
        conventional: ['Point max should not exceed PTV prescription in re-irradiation or high-dose settings']
      },
      {
        organ: 'Heart',
        conventional: [
          'Mean dose <20 Gy (ideally <10 Gy where achievable)',
          'V30 <45%; V5 <60% (pericarditis correlation with V30/V50)'
        ],
        hypo25: ['Mean <18 Gy physical (proportionally reduced from conventional 20 Gy given larger fraction size cardiac sensitivity); V30(EQD2) equivalent capped similarly'],
        hypo30: ['Mean <16 Gy physical (proportionally tightened from conventional given fraction-size cardiac risk amplification)']
      },
      {
        organ: 'Lungs (Bilateral, minus GTV)',
        conventional: [
          'Mean lung dose (MLD) <20 Gy (ideal <13–16 Gy)',
          'V20 <35% (ideal <30%); V5 <60% (strong predictors of symptomatic pneumonitis)'
        ],
        hypo25: ['MLD <18 Gy physical (ideal <13 Gy); V20 <30% — pneumonitis risk per fraction-size increase requires conservative capping versus conventional 35%'],
        hypo30: ['MLD <16 Gy physical; V20-equivalent capped conservatively <25–28%']
      },
      {
        organ: 'Skin',
        conventional: ['Keep Dmax <100% prescription at surface; minimize V30 for acute desquamation risk']
      },
      {
        organ: 'Trachea / Proximal Bronchial Tree',
        conventional: ['Dmax <80 Gy (stenosis/fistula risk in high-dose RT/re-irradiation)'],
        hypo25: ['Dmax <70 Gy EQD2-equivalent (~65 Gy physical)'],
        hypo30: ['Dmax <60 Gy EQD2-equivalent (~55 Gy physical)']
      }
    ]
  },
  {
    region: 'VI. UPPER ABDOMEN',
    limits: [
      {
        organ: 'Bowel (Duodenum)',
        conventional: ['Dmax <54–55 Gy (highest-risk segment); V55 <15cc'],
        hypo25: ['Dmax <48–50 Gy physical (narrower margin than conventional given fraction-size sensitivity of duodenal mucosa)'],
        hypo30: ['Dmax <40 Gy physical (narrow margin; duodenum poorly tolerant of larger fraction size — avoid dose overlap if feasible)']
      },
      {
        organ: 'Kidneys (Bilateral)',
        conventional: [
          'Mean dose to bilateral kidney <18 Gy',
          'If unilateral sparing feasible, contralateral kidney V20 <32%'
        ],
        hypo25: ['Mean bilateral <16 Gy physical'],
        hypo30: ['Mean bilateral <14 Gy physical']
      },
      {
        organ: 'Liver',
        conventional: [
          'Mean dose <30 Gy (whole liver, non-cirrhotic)',
          'Mean <28 Gy in Child-Pugh A cirrhotic patients',
          'Effective liver volume spared should keep at least 700cc receiving <15 Gy where feasible'
        ],
        hypo25: [
          'Mean <26 Gy physical (non-cirrhotic)',
          'Child-Pugh A cirrhotic mean <24 Gy — hypofractionated liver tolerance drops further with impaired baseline function',
          'Consult liver-specific hypofractionation/SBRT constraint tables if fraction size trends toward ablative dosing'
        ],
        hypo30: [
          'Mean <24 Gy physical non-cirrhotic; Child-Pugh A <20–22 Gy',
          'Hypofractionated liver tolerance meaningfully lower than conventional; if approaching ablative range reclassify as SBRT'
        ]
      },
      {
        organ: 'Stomach',
        conventional: ['Dmax <54 Gy; V50 <10cc (perforation/ulceration risk)'],
        hypo25: ['Dmax <48 Gy physical; V50(EQD2-equivalent) minimized'],
        hypo30: ['Dmax <40 Gy physical']
      },
      {
        organ: 'Spleen',
        conventional: ['No formal universal constraint; minimize where feasible given hematologic risk']
      }
    ]
  },
  {
    region: 'VII. LOWER ABDOMEN / PELVIS',
    limits: [
      {
        organ: 'Bladder',
        conventional: [
          'V65 <50%; V70 <35%; V75 <25%; V80 <15% (cumulative DVH-based)',
          'Dmax < PTV prescription dose acceptable at small volume'
        ],
        hypo25: [
          'V37(2.5Gy#) <50% (EQD2-derived from conventional V65)',
          'V40(2.5Gy#) <35%',
          'Dmax not to exceed prescription dose at PTV overlap',
          'CHHiP/PROFIT-validated bladder constraints for 60 Gy/20# regimen: V37 <80%, V36.5 <50% institutional variants exist — confirm against specific protocol in use'
        ],
        hypo30: [
          'V37Gy(61.7%) <80%; V36.5Gy <50% (CHHiP protocol)',
          'Institutional variants: V65%dose <50%, V80%dose <25% (confirm exact table against local protocol version)'
        ]
      },
      {
        organ: 'Bowel (Small Bowel, individual loops)',
        conventional: ['V45 <195cc (absolute volume preferred); Dmax <52–54 Gy; peritoneal cavity V45 <830cc'],
        hypo25: ['V40 <5cc; Dmax <45 Gy physical — hypofractionated pelvic bowel tolerance notably reduced versus conventional, strict avoidance preferred over dose-shaping'],
        hypo30: ['V30 <500cc (absolute volume, per RTOG/consortium pelvic hypofractionation guidance)', 'small bowel individual loop Dmax <40 Gy']
      },
      {
        organ: 'Bowel Bag (alternative method)',
        conventional: ['V45 <250cc'],
        hypo30: ['V30 <500cc']
      },
      {
        organ: 'Femoral Heads (Bilateral)',
        conventional: ['Dmax <50 Gy; V50 <5% (avascular necrosis risk minimization)'],
        hypo25: ['Dmax <45 Gy physical; V37 <5%'],
        hypo30: ['Dmax <42–43 Gy physical; V37Gy <15% (CHHiP-derived)']
      },
      {
        organ: 'Penile Bulb',
        conventional: ['Mean dose <50 Gy (erectile dysfunction risk reduction)'],
        hypo25: ['Mean <42 Gy physical'],
        hypo30: ['Mean <40 Gy physical (erectile function preservation, extrapolated from conventional proportional scaling)']
      },
      {
        organ: 'Rectum',
        conventional: ['V50 <50%; V60 <35%; V65 <25%; V70 <20%; V75 <15% (QUANTEC-derived)'],
        hypo25: [
          'CHHiP/PROFIT 60Gy/20#: V28.75(V=48%EQD2equivalent) <90%',
          'Standard clinical constraint set (60 Gy/20#): V30 <65%, V40 <35%, V50 <20%, V54 <5–10%',
          'Recommend confirming exact DVH constraint table against the specific trial protocol replicated'
        ],
        hypo30: [
          'V50%dose(30Gy) <50%; V60%dose(36Gy) <35%; V70%dose(42Gy) <25%; V74%dose(44.4Gy) ≤15%; V80%dose(48Gy) ≤3%',
          '(CHHiP 60Gy/20# validated constraints — most widely adopted internationally)'
        ]
      },
      {
        organ: 'Vagina',
        conventional: ['Upper vagina tolerates higher dose; distal vagina Dmax should be minimized where not target volume']
      }
    ]
  },
  {
    region: 'VIII. BREAST / CHEST WALL',
    limits: [
      {
        organ: 'Heart (Left-sided)',
        conventional: ['Mean <20 Gy (ideally <10 Gy where achievable); V30 <45%; V5 <60%'],
        hypo25: ['Mean <18 Gy physical (proportionally reduced from conventional 20 Gy given larger fraction size cardiac sensitivity)'],
        hypo30: ['Mean <4 Gy physical for whole-breast tangential fields at this fraction-size range (deep-inspiration breath-hold strongly recommended); V17-equivalent minimized']
      },
      {
        organ: 'Ipsilateral Lung',
        conventional: ['V20 <35% (ideal <30%); V5 <60%'],
        hypo25: ['V20 <30% — pneumonitis risk per fraction-size increase requires conservative capping'],
        hypo30: ['V20-equivalent <15–20%; MLD <8 Gy physical for tangential-only fields']
      },
      {
        organ: 'Contralateral Breast',
        conventional: ['Mean <1–2 Gy physical (scatter dose minimization)'],
        hypo25: ['Mean <1–2 Gy physical (scatter dose minimization)'],
        hypo30: ['Mean <1–2 Gy physical (scatter dose minimization)']
      }
    ]
  }
];
