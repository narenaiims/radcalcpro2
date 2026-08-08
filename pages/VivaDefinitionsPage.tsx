import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { 
  Search, BookOpen, Award, CheckCircle2, Zap, Activity, 
  Shield, Target, Radio, Stethoscope, Dna, Microscope, 
  FlaskConical, Globe, Scale, AlertTriangle, Info, ArrowRight,
  HelpCircle, Sparkles, FileText
} from 'lucide-react';

interface VivaItem {
  id: number;
  number: number;
  category: 'Physics' | 'Radiobiology' | 'Planning' | 'Brachytherapy' | 'Statistics';
  title: string;
  definition: string;
  explanation: string;
  clinicalRelevance: string;
  vivaTip: string;
  hasArtwork?: boolean;
  artworkType?: 'roentgen' | 'bragg' | 'lq' | 'point_ab' | 'kaplan' | 'cpe';
}

const VIVA_DATA: VivaItem[] = [
  // ── A. RADIATION PHYSICS ──────────────────────────────────────────────────
  {
    id: 1, number: 1, category: 'Physics',
    title: 'Roentgen (R)',
    definition: 'Unit of exposure; amount of X/gamma radiation producing 2.58×10⁻⁴ C/kg of air via ionization.',
    explanation: 'Defined strictly for photons (X and gamma rays) interacting in air. Measures the charge of ions of one sign produced in air of a specified mass under standard temperature and pressure (STP).',
    clinicalRelevance: 'Historical unit of radiation quantity. Superseded by Gray (Gy) for absorbed dose, but crucial for legacy calibration and beam output understanding.',
    vivaTip: 'Examiner loves: "Is Roentgen applicable to electrons or protons?" Answer: No, only X/gamma photons in air!',
    hasArtwork: true, artworkType: 'roentgen'
  },
  {
    id: 2, number: 2, category: 'Physics',
    title: 'Gray (Gy)',
    definition: 'SI unit of absorbed dose; 1 Gy = 1 J/kg of absorbing medium.',
    explanation: 'Measures the energy imparted by ionizing radiation per unit mass to any material (water, tissue, bone). Replaced the legacy unit "rad" (1 Gy = 100 rad).',
    clinicalRelevance: 'Universal currency of radiation oncology prescription, charting, and dose reporting across all external beam and brachytherapy modalities.',
    vivaTip: 'Be precise: specify whether dose is to water (Dw,w) or tissue. 1 cGy = 1 rad.'
  },
  {
    id: 3, number: 3, category: 'Physics',
    title: 'Sievert (Sv)',
    definition: 'Unit of equivalent/effective dose accounting for radiation weighting factor; used in radiation protection.',
    explanation: 'Calculated as Absorbed Dose (Gy) × Radiation Weighting Factor (wR) for equivalent dose, and further multiplied by Tissue Weighting Factors (wT) for effective dose.',
    clinicalRelevance: 'Used exclusively for radiation protection, occupational dose limits (20 mSv/year averaged over 5 years), and stochastic risk estimation.',
    vivaTip: 'Never prescribe treatment in Sieverts! Treatment is in Grays (Gy). Sieverts are for protection and staff/patient risk.'
  },
  {
    id: 4, number: 4, category: 'Physics',
    title: 'KERMA',
    definition: 'Kinetic Energy Released per unit MAss; energy transferred from photons to charged particles per unit mass at the point of interaction.',
    explanation: 'Expressed in Gy (J/kg). Two components: Collision Kerma (gives rise to ionization/dose) and Radiative Kerma ( bremsstrahlung production).',
    clinicalRelevance: 'KERMA occurs at the point of photon interaction, whereas absorbed dose occurs downstream where secondary electrons deposit energy (build-up).',
    vivaTip: 'Key distinction: KERMA is energy *transferred*, Dose is energy *absorbed*. At dmax in megavoltage beams, Kerma ≈ Dose.'
  },
  {
    id: 5, number: 5, category: 'Physics',
    title: 'Bragg-Gray Cavity Theory',
    definition: 'Relates ionization in a gas-filled cavity to absorbed dose in surrounding medium, provided cavity is small enough not to perturb electron fluence.',
    explanation: 'Foundation of ionization chamber dosimetry. Assumes gas cavity does not alter the spectrum or number of electrons crossing it. D_med = J · (s_m,g) · w_air.',
    clinicalRelevance: 'Used in calibration protocols (TRS-398, TG-51) to determine absolute absorbed dose to water for megavoltage photon and electron beams.',
    vivaTip: 'State the 2 key assumptions: (1) Cavity is small compared to electron range, (2) ionization is produced solely by electrons crossing the cavity.'
  },
  {
    id: 6, number: 6, category: 'Physics',
    title: 'Electronic Equilibrium (CPE)',
    definition: 'Condition where number of electrons entering a volume equals number leaving with same energy distribution.',
    explanation: 'Exists when charged particle equilibrium (CPE) is achieved. In this region, Kerma equals Absorbed Dose (ignoring radiative loss).',
    clinicalRelevance: 'Occurs at depth dmax for megavoltage photon beams. Before dmax (build-up region), Kerma > Dose because more electrons leave forward than enter.',
    vivaTip: 'Why is there skin sparing? Because electronic equilibrium builds up at a depth (dmax = 1.5 cm for 6 MV), sparing superficial skin.',
    hasArtwork: true, artworkType: 'cpe'
  },
  {
    id: 7, number: 7, category: 'Physics',
    title: 'Percentage Depth Dose (PDD)',
    definition: 'Ratio of absorbed dose at depth d to dose at reference depth (dmax) on central axis, expressed as percentage, for fixed SSD.',
    explanation: 'PDD depends on beam energy, depth, field size, and Source-Skin Distance (SSD). Increases with energy and field size; decreases with depth.',
    clinicalRelevance: 'Fundamental parameter for SSD setup calculations (e.g., electron beams, extended SSD photon treatments).',
    vivaTip: 'Remember: PDD increases with SSD (Mayneord F factor correction) because of inverse square law flattening relative depth falloff.'
  },
  {
    id: 8, number: 8, category: 'Physics',
    title: 'Tissue-Air Ratio (TAR)',
    definition: 'Ratio of dose at a point in phantom to dose in free space at same point, independent of SSD.',
    explanation: 'Introduced by Johns. Particularly useful in rotational therapy and intermediate/low energy calculations where SSD changes.',
    clinicalRelevance: 'Independent of SSD (unlike PDD). Used for calculations in SAD/isocentric setups for lower energy beams (cobalt-60, orthovoltage).',
    vivaTip: 'For megavoltage beams (>10 MV), TAR is largely replaced by TMR (Tissue Maximum Ratio).'
  },
  {
    id: 9, number: 9, category: 'Physics',
    title: 'Tissue-Phantom Ratio (TPR)',
    definition: 'Ratio of dose at depth d in phantom to dose at reference depth (usually 5 cm) in phantom, same SSD/SAD.',
    explanation: 'Independent of SSD. Measures primary and scatter attenuation as depth increases beyond reference depth.',
    clinicalRelevance: 'Standard dosimetric parameter for high-energy linac isocentric (SAD) treatment planning calculations.',
    vivaTip: 'TMR is a special case of TPR where reference depth is set at dmax.'
  },
  {
    id: 10, number: 10, category: 'Physics',
    title: 'Tissue Maximum Ratio (TMR)',
    definition: 'TPR with reference depth set at dmax.',
    explanation: 'TMR = (Dose at depth d) / (Dose at dmax for same reference field size at isocenter).',
    clinicalRelevance: 'Core of modern 3D-CRT and IMRT monitor unit (MU) manual calculation checks.',
    vivaTip: 'Always mention that TMR depends on depth and field size at depth, but is independent of SSD.'
  },
  {
    id: 11, number: 11, category: 'Physics',
    title: 'Inverse Square Law',
    definition: 'Intensity of radiation is inversely proportional to square of distance from point source (I ∝ 1/d²).',
    explanation: 'Applies to unattenuated radiation emitted from a true point source in a vacuum or uniform medium due to spherical spreading of wavefronts.',
    clinicalRelevance: 'Critical for radiation protection (distance is best shield) and brachytherapy dose calculations around miniature sources.',
    vivaTip: 'Mention caveat: only true for point sources. Extended sources (line/volume sources like linac target or radioactive tubes) deviate at close distances.'
  },
  {
    id: 12, number: 12, category: 'Physics',
    title: 'Compton Effect',
    definition: 'Interaction of photon with loosely bound outer-shell electron; photon scatters with reduced energy, electron ejected.',
    explanation: 'Dominant photon interaction mechanism in soft tissue for energies from 100 keV to 10 MeV. Interaction probability depends on electron density (electrons/gram), which is nearly constant across all soft tissues.',
    clinicalRelevance: 'Provides uniform dose deposition across soft bone and muscle in megavoltage therapy without heavy atomic number (Z) bone contrast artifacts.',
    vivaTip: 'Key viva fact: Compton scattering is independent of atomic number Z. All soft tissues absorb megavoltage photons almost equally!'
  },
  {
    id: 13, number: 13, category: 'Physics',
    title: 'Photoelectric Effect',
    definition: 'Photon completely absorbed by inner-shell electron which is ejected as a photoelectron.',
    explanation: 'Probability of interaction is proportional to Z³ / E³ (atomic number cubed divided by photon energy cubed).',
    clinicalRelevance: 'Dominant at low energies (<100 kV) and diagnostic radiology. Responsible for high bone absorption in orthovoltage therapy and diagnostic CT contrast (iodine, barium).',
    vivaTip: 'Why did orthovoltage X-rays cause severe bone necrosis and skin desquamation? Because of high photoelectric absorption in cortical bone (high Z calcium).'
  },
  {
    id: 14, number: 14, category: 'Physics',
    title: 'Pair Production',
    definition: 'High-energy photon (>1.022 MeV) interacts with nuclear electric field, disappearing and creating an electron-positron pair.',
    explanation: 'Threshold energy is 1.022 MeV (twice the rest mass energy of an electron). Probability increases with energy and Z².',
    clinicalRelevance: 'Becomes significant at energies above 10 MV in linacs. The positron annihilates with an electron, producing two 0.511 MeV annihilation photons traveling in opposite directions.',
    vivaTip: 'Important in high-energy photon beam design and shielding calculations (attenuation of annihilation radiation).'
  },
  {
    id: 15, number: 15, category: 'Physics',
    title: 'Linear Energy Transfer (LET)',
    definition: 'Average energy deposited per unit path length (keV/µm) by charged particle.',
    explanation: 'Low-LET: photons, electrons, protons (plateau region) — sparse ionization. High-LET: alpha particles, neutrons, heavy ions (Bragg peak tail) — dense, clustered ionization.',
    clinicalRelevance: 'High-LET radiation causes complex, irreparable DNA double-strand breaks, resulting in higher RBE and oxygen independence (low OER).',
    vivaTip: 'Protons are low-LET in the entrance plateau, but become high-LET right at the distal Bragg peak.'
  },
  {
    id: 16, number: 16, category: 'Physics',
    title: 'Relative Biological Effectiveness (RBE)',
    definition: 'Ratio of dose of standard radiation (250 kVp X-rays) to dose of test radiation producing same biological effect.',
    explanation: 'RBE = D_reference / D_test. Varies with LET, dose per fraction, tissue type, and oxygenation status. Maximum RBE occurs around 100 keV/µm.',
    clinicalRelevance: 'Clinical proton therapy uses a generic fixed RBE of 1.1. Heavy ion therapy (carbon ions) uses variable RBE models (Local Effect Model - LEM).',
    vivaTip: 'Never assume RBE is constant across a proton spread-out Bragg peak (SOBP); it rises at the distal edge!'
  },
  {
    id: 17, number: 17, category: 'Physics',
    title: 'Bremsstrahlung',
    definition: 'Braking radiation produced when fast electrons decelerate in the electric field of a heavy nucleus.',
    explanation: 'Continuous spectrum of X-rays ranging from zero up to the maximum kinetic energy of the incident electron.',
    clinicalRelevance: 'Used to produce megavoltage X-ray beams in clinical linear accelerators by directing high-energy electrons onto a high-Z target (tungsten).',
    vivaTip: 'Contrast with characteristic radiation (discrete energy lines from electron shell transitions).'
  },
  {
    id: 18, number: 18, category: 'Physics',
    title: 'Build-up Region',
    definition: 'Region between surface and dmax where dose increases due to progressive forward-scattered secondary electrons.',
    explanation: 'For 6 MV photons, build-up depth (dmax) is 1.5 cm; for 15 MV, it is 3.0 cm. Surface dose is typically 20-40% for megavoltage beams.',
    clinicalRelevance: 'Provides skin-sparing effect, allowing high doses to deep tumours without severe skin desquamation.',
    vivaTip: 'Application: If treating superficial skin lesions with MV beam, you must use a bolus to shift dmax to the skin surface.'
  },
  {
    id: 19, number: 19, category: 'Physics',
    title: 'Dmax',
    definition: 'Depth of maximum absorbed dose on central axis of a photon beam.',
    explanation: 'Point where secondary charged particle equilibrium (CPE) is fully established. Depth increases as beam energy increases.',
    clinicalRelevance: '6 MV: 1.5 cm; 10 MV: 2.5 cm; 15 MV: 3.0 cm; Co-60: 0.5 cm. Used as reference depth for percentage depth dose (PDD) normalisation.',
    vivaTip: 'Examiner favourite: "What is dmax for 6 MV photons?" Answer: 1.5 cm.'
  },
  {
    id: 20, number: 20, category: 'Physics',
    title: 'Penumbra',
    definition: 'Region at beam edge where dose transitions rapidly from high dose to zero dose.',
    explanation: 'Composed of three components: (1) Geometric penumbra (finite source size), (2) Transmission penumbra (beam leakage through collimator jaws/MLC), (3) Scatter penumbra (lateral scatter in patient).',
    clinicalRelevance: 'Sharp penumbra is essential for sparing adjacent critical organs at risk (OARs) when treating complex targets.',
    vivaTip: 'Geometric penumbra formula: P = s · (SSD + d - SAD) / SAD (or similar depending on geometry).'
  },
  {
    id: 21, number: 21, category: 'Physics',
    title: 'Wedge Filter / Wedge Angle',
    definition: 'Absorber creating progressive attenuation across a beam; wedge angle is angle between isodose curve and perpendicular to central axis at reference depth (typically 10 cm).',
    explanation: 'Historically physical metal wedges; now dynamic wedges ( sliding jaws) or virtual wedges in modern linacs.',
    clinicalRelevance: 'Used to compensate for tissue sloping or combine opposing fields to achieve uniform dose distribution.',
    vivaTip: 'Standard wedge angles: 15°, 30°, 45°, 60°.'
  },
  {
    id: 22, number: 22, category: 'Physics',
    title: 'Flattening Filter Free (FFF) Beam',
    definition: 'Linac photon beam delivered without the heavy conical flattening filter.',
    explanation: 'Results in a forward-peaked (bell-shaped) dose profile, significantly higher dose rate (up to 4x), reduced head scatter, and lower out-of-field neutron dose.',
    clinicalRelevance: 'Ideal for SBRT (Stereotactic Body Radiotherapy) where small fields and high dose per fraction benefit from ultra-fast delivery times.',
    vivaTip: 'Mention clinical benefit: shorter treatment delivery times reduce intrafraction patient motion.'
  },
  {
    id: 23, number: 23, category: 'Physics',
    title: 'Isodose Curve',
    definition: 'Line or surface joining points of equal absorbed dose, expressed as percentage of a reference dose.',
    explanation: 'Characterises spatial dose distribution in 2D/3D treatment plans. Spacing and shape reflect beam energy, modifiers, and patient anatomy.',
    clinicalRelevance: 'Core of radiotherapy plan evaluation (e.g., 95% isodose line covering 100% of PTV).',
    vivaTip: 'Isodose lines bulge out in low-density tissue (lung) and pinch in in high-density tissue (bone).'
  },
  {
    id: 24, number: 24, category: 'Physics',
    title: 'Bolus',
    definition: 'Tissue-equivalent material placed on skin surface during treatment.',
    explanation: 'Eliminates skin-sparing by shifting dmax to the skin surface. Examples: superflab, tissue-equivalent wax, water-filled bags.',
    clinicalRelevance: 'Used in post-mastectomy chest wall irradiation or superficial head and neck squamous cell carcinomas to ensure adequate skin dose.',
    vivaTip: 'Always check daily bolus placement in IGRT setups to prevent air gaps which distort dose build-up.'
  },
  {
    id: 25, number: 25, category: 'Physics',
    title: 'Compensator',
    definition: 'Custom-designed device or software calculation that modifies beam intensity to compensate for sloping or irregular patient contours.',
    explanation: 'Unlike bolus (which touches skin and destroys skin sparing), compensators are placed at a distance from the patient to preserve skin-sparing.',
    clinicalRelevance: 'Largely replaced by IMRT/VMAT electronic intensity modulation, but conceptually foundational.',
    vivaTip: 'Key difference from bolus: compensator preserves skin-sparing because it is placed at accessory tray level, not on skin.'
  },
  {
    id: 26, number: 26, category: 'Physics',
    title: 'Half Value Layer (HVL)',
    definition: 'Thickness of specified absorber material that reduces beam intensity to 50% of its initial value.',
    explanation: 'Direct measure of beam quality and effective energy for kV and orthovoltage X-rays. (HVL = ln(2) / µ).',
    clinicalRelevance: 'Used in radiation protection shielding calculations and beam hardening analysis.',
    vivaTip: 'Polychromatic beams exhibit "beam hardening": successive HVLs increase because lower-energy photons are filtered out first.'
  },
  {
    id: 27, number: 27, category: 'Physics',
    title: 'Effective Energy',
    definition: 'Energy of a monoenergetic photon beam that has the same Half Value Layer (HVL) as the given polychromatic beam.',
    explanation: 'Characterises penetrating quality of X-ray beams without needing full spectral analysis.',
    clinicalRelevance: 'Important in radiation protection and calculating mass attenuation coefficients for kV imaging systems.',
    vivaTip: 'Always less than the maximum accelerating potential (kVp) of the tube.'
  },
  {
    id: 28, number: 28, category: 'Physics',
    title: 'Source-Skin Distance (SSD) Technique',
    definition: 'Treatment technique where source-to-skin distance is fixed and constant (typically 100 cm).',
    explanation: 'Patient surface is set at 100 cm from the source. Depth dose is calculated using PDD tables.',
    clinicalRelevance: 'Commonly used for electron beam therapy and broad single-field palliative treatments (e.g., TBI or mantle fields historically).',
    vivaTip: 'Contrast with SAD (isocentric) technique where tumour is at isocenter.'
  },
  {
    id: 29, number: 29, category: 'Physics',
    title: 'Source-Axis Distance (SAD) / Isocentric Technique',
    definition: 'Distance from source to isocenter is fixed (e.g., 100 cm); beam central axis passes through isocenter located inside tumour.',
    explanation: 'Gantry rotates around the isocenter. Dose calculations use TMR/TPR. Patient does not need to be moved between fields.',
    clinicalRelevance: 'Standard for all modern 3D-CRT, IMRT, VMAT, and SBRT treatments.',
    vivaTip: 'Why is SAD preferred? Patient setup is done once at isocenter; multiple non-coplanar or coplanar arcs/fields can be delivered without repositioning.'
  },
  {
    id: 30, number: 30, category: 'Physics',
    title: 'Multi-Leaf Collimator (MLC)',
    definition: 'Array of individually motorized heavy metal (tungsten) leaf pairs that shape beam apertures dynamically.',
    explanation: 'Replaced traditional custom cerrometal blocks. Enables complex field shaping, intensity modulation (IMRT), and volumetric arc therapy (VMAT).',
    clinicalRelevance: 'Cornerstone of modern conformal radiotherapy. Leaf widths typically range from 2.5 mm to 10 mm at isocenter.',
    vivaTip: 'Key specs: leaf transmission (leakage between closed leaves) and interleaf leakage must be accounted for in TPS algorithms.'
  },
  {
    id: 31, number: 31, category: 'Physics',
    title: 'Dosimetric Leaf Separation (DLS)',
    definition: 'Effective gap shift between opposing MLC leaves used in treatment planning algorithms to model leaf transmission and rounding.',
    explanation: 'Account for radiation leakage and rounded leaf tips creating a dynamic effective radiation field wider than geometrical light field.',
    clinicalRelevance: 'Essential beam-model parameter in treatment planning systems (TPS) for accurate small-field and IMRT dose calculation.',
    vivaTip: 'Inaccurate DLS leads to delivery errors in high-gradient IMRT plans.'
  },
  {
    id: 32, number: 32, category: 'Physics',
    title: 'Gamma Index',
    definition: 'Composite metric combining dose difference (%) and distance-to-agreement (DTA in mm) to evaluate IMRT QA plans.',
    explanation: 'If Gamma ≤ 1, measurement matches calculation within clinical tolerance (e.g., 3% / 3mm or 2% / 2mm).',
    clinicalRelevance: 'Global standard for patient-specific quality assurance (QA) prior to delivering complex IMRT/VMAT treatments.',
    vivaTip: 'Viva distinction: Global Gamma normalizes dose difference to maximum plan dose; Local Gamma normalizes to local pixel dose.'
  },
  {
    id: 33, number: 33, category: 'Physics',
    title: 'Output Factor (Sc,p)',
    definition: 'Ratio of dose rate for a given field size to dose rate for reference field size (10×10 cm) under standard conditions.',
    explanation: 'Accounts for changes in scatter reaching the point of calculation from collimator (Sc) and phantom (Sp).',
    clinicalRelevance: 'Essential factor in manual monitor unit (MU) calculations for asymmetric or irregularly shaped fields.',
    vivaTip: 'Output factor decreases for very small fields due to source occlusion and lateral electronic disequilibrium.'
  },
  {
    id: 34, number: 34, category: 'Physics',
    title: 'Total Scatter Factor (Sc,p)',
    definition: 'Combined collimator scatter factor (Sc) and phantom scatter factor (Sp).',
    explanation: 'Sc depends on collimator jaw setting; Sp depends on patient/phantom scatter volume irradiated.',
    clinicalRelevance: 'Used in monitor unit calculations: MU = Dose / (Dose_ref · Sc · Sp · PDD/TMR · ...)',
    vivaTip: 'Always measure Sc and Sp separately or combined depending on formalism (AAPM TG-71).'
  },
  {
    id: 35, number: 35, category: 'Physics',
    title: 'Thermoluminescent Dosimeter (TLD)',
    definition: 'Passive solid-state detector (e.g., LiF:Mg,Ti) that absorbs radiation energy and releases it as light upon heating.',
    explanation: 'Trapped electrons in crystal lattice are excited by radiation and released during thermal readout in a TLD reader.',
    clinicalRelevance: 'Used for in-vivo patient dosimetry, anthropomorphic phantom measurements, and international audit networks (IAEA/WHO).',
    vivaTip: 'Advantage: small size, tissue equivalent (LiF Zeff ≈ 8.2). Disadvantage: requires annealing and careful calibration; not immediate readout.'
  },
  {
    id: 36, number: 36, category: 'Physics',
    title: 'Ionization Chamber',
    definition: 'Gas-filled detector measuring electrical charge produced by radiation ionization of air.',
    explanation: 'Operates in saturation region where all ions created are collected without recombination. Thimble chambers (Farmer chambers) are standard.',
    clinicalRelevance: 'Gold standard for absolute machine calibration and beam output verification in clinical medical physics.',
    vivaTip: 'Must apply correction factors for temperature, pressure, polarity, and ion recombination (P_ion, P_tp).'
  },
  {
    id: 37, number: 37, category: 'Physics',
    title: 'TG-51 / TRS-398 Protocol',
    definition: 'International and national calibration protocols for absolute dosimetry of megavoltage beams.',
    explanation: 'AAPM TG-51 (North America) and IAEA TRS-398 (International, based on absorbed dose to water calibration factor N_D,w).',
    clinicalRelevance: 'Mandatory physics protocol ensuring reproducible, traceable calibration of every linac worldwide.',
    vivaTip: 'TRS-398 includes proton and heavy ion beams in addition to photons and electrons.'
  },

  // ── B. RADIOBIOLOGY ───────────────────────────────────────────────────────
  {
    id: 38, number: 38, category: 'Radiobiology',
    title: 'Linear Quadratic (LQ) Model',
    definition: 'Mathematical model describing cell survival: SF = e⁻(αD + βD²).',
    explanation: 'Linear component (αD) represents single-hit lethal cell kill (proportional to dose). Quadratic component (βD²) represents two-hit lethal cell kill (proportional to dose squared).',
    clinicalRelevance: 'Foundation of modern clinical radiobiology used to calculate BED, EQD2, and evaluate fractionation schedules.',
    vivaTip: 'Limitation: LQ model overestimates cell kill at very high doses per fraction (>10 Gy per fraction, e.g., single-fraction SRS), where the linear-quadratic curve bends too low. Modified LQ or multi-target models are sometimes used.',
    hasArtwork: true, artworkType: 'lq'
  },
  {
    id: 39, number: 39, category: 'Radiobiology',
    title: 'α/β Ratio',
    definition: 'Dose at which linear (α) and quadratic (β) components of cell kill are equal (α/β = α/β).',
    explanation: 'Expressed in Grays (Gy). High α/β (~10 Gy) characterizes early-responding tissues and most cancers (acute effects, rapid cell turnover). Low α/β (~3 Gy or 1.5 Gy for prostate) characterizes late-responding normal tissues and late toxicities.',
    clinicalRelevance: 'Explaining why hypofractionation works: prostate cancer has a lower α/β (~1.5 Gy) than surrounding late-responding rectal tissue (~3 Gy), creating a therapeutic advantage for large dose per fraction (SBRT).',
    vivaTip: 'Examiner favourite: What is α/β for early vs late responding tissues? Early = 10 Gy, Late = 3 Gy, Prostate = 1.5 Gy.'
  },
  {
    id: 40, number: 40, category: 'Radiobiology',
    title: 'The 4 R’s of Radiobiology',
    definition: 'Four biological mechanisms determining response to fractionated radiotherapy: Repair, Redistribution, Reoxygenation, Repopulation.',
    explanation: '(1) Repair of sublethal damage, (2) Redistribution of cells into radiosensitive cell cycle phases (G2/M), (3) Reoxygenation of hypoxic tumour cells between fractions, (4) Repopulation of surviving clonogenic cells.',
    clinicalRelevance: 'The fundamental biological rationale for fractionated radiotherapy (giving normal tissues time to repair while targeting surviving cancer cells).',
    vivaTip: 'Modern radiobiology adds a 5th R: Intrinsic Radiosensitivity (Steel).'
  },
  {
    id: 41, number: 41, category: 'Radiobiology',
    title: '5th R — Radiosensitivity',
    definition: 'Intrinsic cellular and molecular sensitivity of individual tumours and normal tissues to radiation (Steel 1989).',
    explanation: 'Reflects genetic differences in DNA damage response, homologous recombination repair (HRR), and apoptotic pathways (e.g., p53 status).',
    clinicalRelevance: 'Explains why different tumours with identical histology respond radically differently (e.g., HPV+ oropharyngeal cancer vs HPV- H&N cancer).',
    vivaTip: 'Mention J. Wayne Steel as the radiobiologist who proposed adding the 5th R.'
  },
  {
    id: 42, number: 42, category: 'Radiobiology',
    title: 'Oxygen Enhancement Ratio (OER)',
    definition: 'Ratio of radiation doses required under hypoxic vs aerobic conditions to produce the same biological effect.',
    explanation: 'OER for X-rays is typically 2.5 to 3.0. Oxygen fixes DNA free radical damage, making radiation-induced breaks permanent (oxygen fixation hypothesis).',
    clinicalRelevance: 'Hypoxic tumour core is radioresistant. Reoxygenation between fractions (one of the 4 Rs) overcomes this.',
    vivaTip: 'High-LET radiation (neutrons, carbon ions) has an OER close to 1.0 (oxygen independent).'
  },
  {
    id: 43, number: 43, category: 'Radiobiology',
    title: 'Therapeutic Ratio / Index',
    definition: 'Ratio between tumour control probability (TCP) and normal tissue complication probability (NTCP) at a given dose.',
    explanation: 'Therapeutic Ratio = Tolerance Dose of Normal Tissue / Tumour Cidal Dose. Goal of modern RT is to maximise this ratio.',
    clinicalRelevance: 'Advanced technologies (IMRT, Protons, IGRT) aim to shift the TCP curve to the left while keeping NTCP low.',
    vivaTip: 'A therapeutic ratio > 1.0 means cure is possible without unacceptable normal tissue morbidity.'
  },
  {
    id: 44, number: 44, category: 'Radiobiology',
    title: 'Tumor Control Probability (TCP)',
    definition: 'Statistical probability of eradicating all clonogenic tumor cells at a given radiation dose.',
    explanation: 'Modelled using Poisson statistics based on the number of surviving clonogenic cells following Poisson distribution.',
    clinicalRelevance: 'Helps compare competing treatment plans in treatment planning systems to ensure adequate target coverage.',
    vivaTip: 'TCP curve is sigmoidal (steep dose-response curve).'
  },
  {
    id: 45, number: 45, category: 'Radiobiology',
    title: 'Normal Tissue Complication Probability (NTCP)',
    definition: 'Probability of a specified normal tissue toxicity occurring following a given dose-volume distribution.',
    explanation: 'Modelled using Lyman-Kutcher-Burman (LKB) or relative serial/parallel organ architecture models (QUANTEC).',
    clinicalRelevance: 'Guides optimization constraints in inverse planning to prevent severe grade ≥3 toxicities.',
    vivaTip: 'Distinguish serial organs (spinal cord — max dose critical) vs parallel organs (lung/liver — mean dose/volume effect critical).'
  },
  {
    id: 46, number: 46, category: 'Radiobiology',
    title: 'Biologically Effective Dose (BED)',
    definition: 'BED = n · d · [1 + d / (α/β)], expressed in Gy.',
    explanation: 'Quantifies the true biological dose delivered by a fractionation schedule, independent of number of fractions or dose per fraction.',
    clinicalRelevance: 'Essential for comparing different fractionation schedules (e.g., converting conventional 2 Gy/fr to SBRT 18 Gy/fr).',
    vivaTip: 'Examiner favourite: Calculate BED for 60 Gy in 30 fractions for tumour (α/β=10). BED = 60 · (1 + 2/10) = 72 Gy₁₀.'
  },
  {
    id: 47, number: 47, category: 'Radiobiology',
    title: 'Equivalent Dose in 2 Gy fractions (EQD2)',
    definition: 'EQD2 = BED / [1 + 2 / (α/β)], expressed in Gy.',
    explanation: 'Converts any fractionation scheme into an equivalent total dose delivered in standard 2 Gy fractions.',
    clinicalRelevance: 'Universal clinical language for reporting normal tissue tolerance doses (e.g., spinal cord tolerance = 50 Gy EQD2).',
    vivaTip: 'Remember: EQD2 = BED / 1.2 for tumour (α/β=10) and BED / 1.66 for late tissue (α/β=3).'
  },
  {
    id: 48, number: 48, category: 'Radiobiology',
    title: 'Sublethal Damage Repair (SLDR)',
    definition: 'Repair of radiation-induced DNA damage that alone would not be lethal, occurring within hours between fractions.',
    explanation: 'Basis of fractionation. Cells repair sublethal DNA double-strand breaks via non-homologous end joining (NHEJ) or homologous recombination (HR).',
    clinicalRelevance: 'Allows normal tissues (which have robust repair mechanisms) to recover between fractions, while tumour cells accumulate damage.',
    vivaTip: 'Occurs with a half-time (t½) of approximately 0.5 to 2 hours.'
  },
  {
    id: 49, number: 49, category: 'Radiobiology',
    title: 'Potentially Lethal Damage Repair (PLDR)',
    definition: 'Repair of DNA damage that would be lethal under normal conditions but can be repaired if cells are held in a non-dividing state post-irradiation.',
    explanation: 'Demonstrated in plateau-phase (contact-inhibited) cells in vitro. Relevant to slowly proliferating cells and brachytherapy.',
    clinicalRelevance: 'Explains why low dose rate (LDR) or protracted treatments often result in higher cell survival than acute high dose rate delivery.',
    vivaTip: 'Occurs when cells are delayed from entering mitosis (e.g., contact inhibition or nutrient deprivation).'
  },
  {
    id: 50, number: 50, category: 'Radiobiology',
    title: 'Redistribution / Reassortment',
    definition: 'Movement of surviving cells through the cell cycle into more radiosensitive phases (G2/M) between fractions.',
    explanation: 'Cells in late S phase are radioresistant; cells in G2/M phase are radiosensitive. Fractionation traps cells as they redistribute into sensitive phases.',
    clinicalRelevance: 'One of the 4 Rs. Enhances tumour cell kill during fractionated courses.',
    vivaTip: 'Synchronisation can occur with certain chemotherapeutic agents, altering radiosensitivity.'
  },
  {
    id: 51, number: 51, category: 'Radiobiology',
    title: 'Repopulation & Kick-off Time (Tk)',
    definition: 'Accelerated proliferation of surviving clonogens during a course of RT, beginning after a lag period (Tk).',
    explanation: 'In H&N cancers, accelerated repopulation typically begins around 28 days (Tk ≈ 3-4 weeks) after starting RT. Tumour stem cells double rapidly.',
    clinicalRelevance: 'Rationale for avoiding treatment gaps and utilizing altered fractionation (hyperfractionation) to outrun tumour repopulation.',
    vivaTip: 'Examiner favourite: What is the penalty for treatment gaps in H&N cancer? Loss of local control (~0.5-1% per day of gap after Tk).'
  },
  {
    id: 52, number: 52, category: 'Radiobiology',
    title: 'Bystander Effect',
    definition: 'Biological effect (damage, apoptosis, micronuclei) occurring in cells not directly irradiated but receiving signals from irradiated cells.',
    explanation: 'Mediated by gap junction intercellular communication and secreted soluble factors (cytokines, reactive oxygen species, nitric oxide).',
    clinicalRelevance: 'Challenges traditional target theory (that only directly hit cells die). May contribute to low-dose radiation responses.',
    vivaTip: 'Observed frequently in vitro; clinical significance in vivo remains an active area of investigation.'
  },
  {
    id: 53, number: 53, category: 'Radiobiology',
    title: 'Abscopal Effect',
    definition: 'Regression of tumour lesions at a site distant from the irradiated field, mediated by the immune system.',
    explanation: 'Radiation induces immunogenic cell death, releasing tumour neoantigens and danger signals that prime T-cells (synergy with checkpoint inhibitors).',
    clinicalRelevance: 'Exciting clinical paradigm in metastatic cancers treated with SBRT combined with immunotherapy (pembrolizumab, nivolumab).',
    vivaTip: 'Rare phenomenon historically, but increasingly observed when SBRT is combined with immunotherapy.'
  },
  {
    id: 54, number: 54, category: 'Radiobiology',
    title: 'Hypoxic Fraction',
    definition: 'Proportion of tumour clonogens that are radiobiologically hypoxic (pO₂ < 10 mmHg) and therefore radioresistant.',
    explanation: 'Result of structurally abnormal, leaky tumour vasculature outgrowing oxygen diffusion limits (chronic hypoxia) or transient vessel collapse (acute hypoxia).',
    clinicalRelevance: 'Primary reason for treatment failure in bulky squamous cell carcinomas and glioblastomas.',
    vivaTip: 'Addressed clinically by radiosensitizers (nimorazole), hyperfractionation (reoxygenation), or high-LET particle therapy.'
  },
  {
    id: 55, number: 55, category: 'Radiobiology',
    title: 'Direct vs Indirect Action of Radiation',
    definition: 'Direct: radiation directly ionizes DNA helix. Indirect: radiation ionizes cellular water molecules, producing free radicals (·OH) that subsequently damage DNA.',
    explanation: 'Indirect action accounts for approximately two-thirds of biological damage from X-rays and photons.',
    clinicalRelevance: 'Scavengers (like amifostine or endogenous antioxidants) can neutralize free radicals, protecting normal tissues from indirect action.',
    vivaTip: 'High-LET radiation acts predominantly via direct action; low-LET photons act predominantly via indirect action.'
  },
  {
    id: 56, number: 56, category: 'Radiobiology',
    title: 'Dose Rate Effect',
    definition: 'Decrease in biological effectiveness of radiation as dose rate is lowered, due to increased sublethal damage repair during protracted exposure.',
    explanation: 'As dose rate drops below 1 Gy/min, cells repair sublethal damage as fast as it is delivered, flattening the survival curve.',
    clinicalRelevance: 'Core principle of LDR and PDR brachytherapy (allowing normal tissue sparing while tumour cells accumulate unrepaired damage).',
    vivaTip: 'Transition zone: between 0.1 and 1.0 Gy/hour (LDR brachytherapy).'
  },
  {
    id: 57, number: 57, category: 'Radiobiology',
    title: 'Time-Dose-Fractionation (TDF) Factor',
    definition: 'Historical isoeffect model (Orton and Ellis) relating total dose, fraction number, and overall treatment time.',
    explanation: 'Calculated cumulative radiation effect (CRE) and TDF to compare different fractionation schedules before the LQ model.',
    clinicalRelevance: 'Superseded by BED and EQD2 models in modern clinical practice, but found in older radiation physics literature.',
    vivaTip: 'Mention that TDF is largely historical and replaced by LQ/BED.'
  },
  {
    id: 58, number: 58, category: 'Radiobiology',
    title: 'Nominal Standard Dose (NSD) / Ellis Formula',
    definition: 'Early isoeffect formula: NSD = D · N⁻⁰·²⁴ · T⁻⁰·¹¹.',
    explanation: 'Relates total dose (D), number of fractions (N), and overall treatment time (T) in "rets" (roentgen equivalent nominal).',
    clinicalRelevance: 'Pioneered isoeffect normalisation in the 1960s, but failed to account for differential α/β ratios between early and late responding tissues.',
    vivaTip: 'Ellis formula assumed skin tolerance was the limiting factor for all tissues.'
  },

  // ── C. TREATMENT PLANNING & DELIVERY ─────────────────────────────────────
  {
    id: 59, number: 59, category: 'Planning',
    title: 'Gross Tumor Volume (GTV)',
    definition: 'Visible or palpable extent of gross tumour demonstrated on clinical examination or imaging (ICRU 50/62/83).',
    explanation: 'Represents the actual macroscopic tumor mass. GTV-T (tumour) and GTV-N (node).',
    clinicalRelevance: 'Starting point for all radiation treatment planning. Defines where the highest therapeutic dose must be focused.',
    vivaTip: 'Always cite ICRU Report 50, 62, and 83 for volume definitions.'
  },
  {
    id: 60, number: 60, category: 'Planning',
    title: 'Clinical Target Volume (CTV)',
    definition: 'GTV plus a margin for subclinical microscopic malignant disease spread.',
    explanation: 'Microscopic disease is invisible on imaging but known to exist based on pathological patterns of spread (e.g., 5-10 mm margin around GTV).',
    clinicalRelevance: 'Must be encompassed by a prescription dose level to prevent marginal tumour recurrence.',
    vivaTip: 'CTV is a purely anatomical/biological concept, independent of machine setup uncertainties.'
  },
  {
    id: 61, number: 61, category: 'Planning',
    title: 'Internal Target Volume (ITV)',
    definition: 'CTV plus an internal margin accounting for physiological organ motion (respiratory, cardiac, bladder filling).',
    explanation: 'Compensates for internal target excursions (e.g., lung tumour movement during breathing cycle). Derived from 4D-CT maximum intensity projection (MIP).',
    clinicalRelevance: 'Essential for lung, liver, pancreas, and prostate SBRT planning.',
    vivaTip: 'ITV = CTV + Internal Margin (IM).'
  },
  {
    id: 62, number: 62, category: 'Planning',
    title: 'Planning Target Volume (PTV)',
    definition: 'ITV (or CTV) plus a geometrical margin for setup uncertainties, machine tolerances, and patient movement.',
    explanation: 'A geometrical concept (van Herk margin formula: M = 2.5Σ + 0.7σ) ensuring that the prescribed dose is actually delivered to the CTV despite daily variations.',
    clinicalRelevance: 'The volume to which the prescription is tailored and evaluated on dose-volume histograms (DVH).',
    vivaTip: 'Remember: PTV accounts for technical setup errors, whereas CTV accounts for biological microscopic spread.'
  },
  {
    id: 63, number: 63, category: 'Planning',
    title: 'Organ at Risk (OAR)',
    definition: 'Normal anatomical structure whose radiation sensitivity may significantly influence treatment planning or prescribed dose.',
    explanation: 'Examples: spinal cord, brainstem, optic chiasm, parotid glands, rectum, bladder, femoral heads.',
    clinicalRelevance: 'Dose constraints (QUANTEC) are applied to OARs to prevent severe acute or chronic radiation morbidity.',
    vivaTip: 'Classified into serial organs (cord, brainstem — point dose critical) and parallel organs (lung, parotid — mean dose/volume critical).'
  },
  {
    id: 64, number: 64, category: 'Planning',
    title: 'Planning Organ at Risk Volume (PRV)',
    definition: 'OAR plus a geometrical margin to account for organ motion and setup uncertainties (analogous to PTV for targets).',
    explanation: 'Prevents geographic miss of a moving OAR (e.g., spinal cord PRV = cord + 3mm margin).',
    clinicalRelevance: 'Ensures strict compliance with spinal cord or brainstem dose limits even with daily anatomical shifts.',
    vivaTip: 'Essential in spine SBRT and head & neck base of skull irradiation.'
  },
  {
    id: 65, number: 65, category: 'Planning',
    title: 'Conformity Index (CI)',
    definition: 'Ratio describing how closely the prescription isodose volume conforms to the target volume shape (e.g., Paddick CI = (TV_PIV² / (TV · PIV)).',
    explanation: 'Measures excess normal tissue irradiated outside the target relative to target volume.',
    clinicalRelevance: 'Ideal CI = 1.0. Higher values indicate excessive normal tissue irradiation (cold or hot spots outside PTV).',
    vivaTip: 'RTOG conformity index = (Volume of prescription isodose) / (Volume of PTV).'
  },
  {
    id: 66, number: 66, category: 'Planning',
    title: 'Homogeneity Index (HI)',
    definition: 'Measure of dose uniformity within the target volume (e.g., ICRU HI = (D2% - D98%) / Dp).',
    explanation: 'Quantifies dose spread inside the PTV. HI close to 0 indicates a highly homogeneous dose distribution.',
    clinicalRelevance: 'Important in palliative treatments (where mild heterogeneity is acceptable) vs radical/SBRT treatments (where hot spots must be strictly controlled).',
    vivaTip: 'ICRU 83 recommends reporting D2% (near-maximum), D50% (median), and D98% (near-minimum).'
  },
  {
    id: 67, number: 67, category: 'Planning',
    title: 'Dose Volume Histogram (DVH)',
    definition: 'Graphical representation of dose distribution within a defined anatomical structure (target or OAR).',
    explanation: 'Cumulative DVH plots Volume (%) on Y-axis vs Dose (Gy) on X-axis. Shows what percentage of an organ receives at least a given dose (e.g., V20 < 30%).',
    clinicalRelevance: 'Cornerstone of modern treatment plan evaluation, comparison, and radiobiological outcome prediction.',
    vivaTip: 'Cumulative DVH is standard; differential DVH shows dose bins explicitly.'
  },
  {
    id: 68, number: 68, category: 'Planning',
    title: 'Intensity Modulated Radiotherapy (IMRT)',
    definition: 'Advanced RT delivering non-uniform beam fluence across fields via inverse planning and dynamic MLC modulation.',
    explanation: 'Allows concave dose distributions that wrap around critical OARs while escalating dose to the tumour.',
    clinicalRelevance: 'Standard of care for Head & Neck, Prostate, CNS, and Anal cancers, significantly reducing xerostomia and rectal toxicity.',
    vivaTip: 'Trade-off: IMRT increases total monitor units (MU) and low-dose bath volume in normal tissues.'
  },
  {
    id: 69, number: 69, category: 'Planning',
    title: 'Volumetric Modulated Arc Therapy (VMAT)',
    definition: 'IMRT delivered via one or more continuous gantry arcs with simultaneously varying dose rate, gantry speed, and MLC leaf positions.',
    explanation: 'Combines the conformality of IMRT with ultra-fast delivery times (typically 2 minutes per arc).',
    clinicalRelevance: 'Current global standard for advanced radiation therapy across almost all tumour sites.',
    vivaTip: 'Clinical advantage over step-and-shoot IMRT: faster delivery reduces intrafraction patient motion.'
  },
  {
    id: 70, number: 70, category: 'Planning',
    title: 'Image-Guided Radiotherapy (IGRT)',
    definition: 'Use of imaging (kV planar, CBCT, MV CT, surface optical guidance, or MRI) immediately before or during treatment to verify and correct positioning.',
    explanation: 'Compensates for inter-fraction and intra-fraction anatomical shifts, enabling safe reduction of PTV margins.',
    clinicalRelevance: 'Essential prerequisite for hypofractionated SBRT and stereotactic treatments.',
    vivaTip: 'Six degrees of freedom (6DoF) couches allow rotational corrections (pitch, roll, yaw) in addition to translational shifts (X, Y, Z).'
  },
  {
    id: 71, number: 71, category: 'Planning',
    title: 'Stereotactic Body Radiotherapy (SBRT / SABR)',
    definition: 'Delivery of very high-dose, hypofractionated radiotherapy (1-5 fractions) to extracranial targets with extreme precision and steep dose gradients.',
    explanation: 'Employs multiple non-coplanar beams, robotic arms (CyberKnife), or VMAT arcs with strict image guidance.',
    clinicalRelevance: 'Curative option for medically inoperable early-stage NSCLC, oligometastases, liver, and prostate cancers.',
    vivaTip: 'Relies on ablative BED (>100 Gy₁₀) to achieve high local control.'
  },
  {
    id: 72, number: 72, category: 'Planning',
    title: 'Stereotactic Radiosurgery (SRS)',
    definition: 'Single-fraction (or oligofraction) high-precision, high-dose irradiation of intracranial targets using Gamma Knife, CyberKnife, or specialized linacs.',
    explanation: 'Sub-millimeter precision, steep dose fall-off. Used for brain metastases, meningiomas, acoustic neuromas, AVMs, and trigeminal neuralgia.',
    clinicalRelevance: 'Non-invasive alternative to neurosurgery for deep-seated or surgically inaccessible intracranial lesions.',
    vivaTip: 'QUANTEC brain constraint for single-fraction SRS: V12Gy < 10 cm³ to keep symptomatic radionecrosis < 5%.'
  },
  {
    id: 73, number: 73, category: 'Planning',
    title: '4D-CT (Four-Dimensional Computed Tomography)',
    definition: 'CT acquisition correlated with respiratory phase (using respiratory gating or tracking sensors), capturing tumour motion over time.',
    explanation: 'Produces a series of CT datasets corresponding to different phases of the breathing cycle (e.g., 10 phases from peak inhalation to peak exhalation).',
    clinicalRelevance: 'Essential for generating accurate ITV margins in lung, liver, and pancreatic radiotherapy.',
    vivaTip: 'Maximum Intensity Projection (MIP) image combines all phases to visualize total tumour excursion.'
  },
  {
    id: 74, number: 74, category: 'Planning',
    title: 'Adaptive Radiotherapy (ART)',
    definition: 'Re-planning during a course of RT to account for anatomical changes (tumour shrinkage, weight loss, bladder/rectal filling changes).',
    explanation: 'Online ART (e.g., Ethos, MR-linac) re-plans daily while patient is on the table; Offline ART re-scans and re-plans between fractions.',
    clinicalRelevance: 'Prevents underdosing of shrinking tumours and overdosing of refilled OARs (e.g., parotids, bladder, rectum).',
    vivaTip: 'Represents the future standard of personalized precision radiotherapy.'
  },
  {
    id: 75, number: 75, category: 'Planning',
    title: 'Cone Beam CT (CBCT)',
    definition: 'Volumetric CT imaging acquired directly on the linear accelerator using a cone-shaped X-ray beam and flat-panel detector.',
    explanation: 'Provides 3D soft-tissue alignment verification immediately prior to beam delivery.',
    clinicalRelevance: 'Standard IGRT modality for prostate, head & neck, thorax, and pelvic radiotherapy.',
    vivaTip: 'Trade-off: higher imaging dose to patient compared to 2D kV orthogonal films, but vastly superior soft-tissue verification.'
  },
  {
    id: 76, number: 76, category: 'Planning',
    title: 'Isocenter',
    definition: 'Point in space through which the central axes of the treatment beam pass at all gantry, collimator, and couch angles.',
    explanation: 'The mechanical intersection point of the linac gantry, collimator, and couch rotation axes.',
    clinicalRelevance: 'Reference point around which treatment plans are calculated and patient setups are aligned.',
    vivaTip: 'Laser alignment in treatment rooms must match the mechanical isocenter within ±1 mm tolerance (AAPM TG-142).'
  },
  {
    id: 77, number: 77, category: 'Planning',
    title: 'Simultaneous Integrated Boost (SIB)',
    definition: 'IMRT technique delivering different doses per fraction to different target volumes simultaneously within the same treatment session.',
    explanation: 'E.g., 2.0 Gy/fr to elective CTV and 2.4 Gy/fr to GTV simultaneously over 30 fractions.',
    clinicalRelevance: 'Saves overall treatment time, eliminates sequential boost setup errors, and exploits differential radiobiology.',
    vivaTip: 'Requires careful voxel-by-voxel radiobiological prescription and LQ model verification.'
  },
  {
    id: 78, number: 78, category: 'Planning',
    title: 'Deformable Image Registration (DIR)',
    definition: 'Algorithmic mapping establishing voxel-to-voxel correspondence between two anatomical image sets acquired at different times.',
    explanation: 'Unlike rigid registration (which moves images as a block), deformable registration bends and warps pixels to match changing anatomy.',
    clinicalRelevance: 'Crucial for accumulative dose tracking in adaptive radiotherapy and assessing prior radiation during re-irradiation.',
    vivaTip: 'Always visually inspect DIR uncertainty vectors; algorithms can introduce artifactual tissue distortion.'
  },
  {
    id: 79, number: 79, category: 'Planning',
    title: 'Electron Field Matching / Junctioning',
    definition: 'Techniques used to join adjacent photon and electron fields while avoiding hot spots (underdosing/overdosing junctions).',
    explanation: 'Methods include moving junctions (every few fractions), sloping skin surfaces, or half-beam blocks.',
    clinicalRelevance: 'Common in treating head & neck cancers with supraclavicular electron fields meeting primary photon fields.',
    vivaTip: 'Historically critical; largely superseded by seamless IMRT and VMAT matching.'
  },

  // ── D. BRACHYTHERAPY ─────────────────────────────────────────────────────
  {
    id: 80, number: 80, category: 'Brachytherapy',
    title: 'Brachytherapy',
    definition: 'Radiotherapy delivered by placing sealed radioactive sources directly within or immediately adjacent to the tumor.',
    explanation: 'Types: intracavitary (cervix, uterus), interstitial (prostate, breast), intraluminal (esophagus, bronchus), surface (skin).',
    clinicalRelevance: 'Delivers extremely high dose conformal to tumour with rapid dose fall-off, sparing adjacent OARs.',
    vivaTip: 'Key advantage: steep dose gradient (inverse square law drop-off protects normal tissues a few millimeters away).'
  },
  {
    id: 81, number: 81, category: 'Brachytherapy',
    title: 'Manchester System',
    definition: 'Classic dosimetric system for intracavitary cervical brachytherapy defining Point A and Point B for dose prescription.',
    explanation: 'Standardised applicator loading rules (bladder, rectal ovoids/tandem) ensuring uniform dose distribution to the parametrium.',
    clinicalRelevance: 'Historical gold standard for Fletcher-Suit or ovoid/tandem cervical brachytherapy planning.',
    vivaTip: 'Replaced in modern practice by 3D MRI-guided image-guided adaptive brachytherapy (IGABT per GEC-ESTRO).'
  },
  {
    id: 82, number: 82, category: 'Brachytherapy',
    title: 'Point A (Manchester System)',
    definition: 'Reference point located 2 cm superior to the external cervical os and 2 cm lateral to the uterine canal.',
    explanation: 'Represents the crossing point of the uterine artery and ureter within the parametrium.',
    clinicalRelevance: 'Historically used as the standard prescription point for cervical cancer brachytherapy.',
    vivaTip: 'Examiner favourite: Where is Point A? 2 cm up from os, 2 cm lateral to uterine midline.'
  },
  {
    id: 83, number: 83, category: 'Brachytherapy',
    title: 'Point B (Manchester System)',
    definition: 'Reference point located 3 cm lateral to Point A (5 cm lateral to midline at the level of the tandem flange).',
    explanation: 'Approximates the dose to the obturator lymph node region and pelvic sidewall.',
    clinicalRelevance: 'Evaluates pelvic sidewall dose contribution from brachytherapy sources.',
    vivaTip: 'Point B dose is typically much lower than Point A due to inverse square law.'
  },
  {
    id: 84, number: 84, category: 'Brachytherapy',
    title: 'High Dose Rate (HDR) Brachytherapy',
    definition: 'Brachytherapy delivered at a dose rate >12 Gy/hour (typically using an Ir-192 stepping source).',
    explanation: 'Outpatient procedure delivered in short fractions (e.g., 7 Gy × 4 fractions). Source is remotely afterloaded.',
    clinicalRelevance: 'Standard of care for cervix, endometrial, prostate, and breast (APBI) brachytherapy.',
    vivaTip: 'Safety advantage: Zero occupational radiation exposure because sources are stored in a heavily shielded safe and driven remotely.'
  },
  {
    id: 85, number: 85, category: 'Brachytherapy',
    title: 'Low Dose Rate (LDR) Brachytherapy',
    definition: 'Brachytherapy delivered at a dose rate between 0.4 and 2.0 Gy/hour.',
    explanation: 'Historically used Cs-137 or Ra-226 needles/tubes left in place for 40-70 hours inpatient. Still used for permanent prostate seed implants (I-125).',
    clinicalRelevance: 'Allows continuous low-dose repair of sublethal damage in normal tissues while tumour cells undergo cell cycle arrest.',
    vivaTip: 'Permanent prostate LDR uses I-125 (T½ = 59.4 days) or Pd-103.'
  },
  {
    id: 86, number: 86, category: 'Brachytherapy',
    title: 'Afterloading',
    definition: 'Technique where brachytherapy applicators are placed into the patient first (unloaded), checked via imaging, and radioactive sources are loaded later.',
    explanation: 'Can be manual or remote (HDR/PDR afterloader). Eliminates radiation exposure to surgeons, nurses, and physicists during placement.',
    clinicalRelevance: 'Universal safety standard in all modern brachytherapy suites.',
    vivaTip: 'Always check survey meters and emergency container availability before starting any brachytherapy procedure.'
  },
  {
    id: 87, number: 87, category: 'Brachytherapy',
    title: 'ICRU 38 / 89 Point Doses (Rectum & Bladder)',
    definition: 'Standardized orthogonal radiographic points defined for reporting dose to rectum and bladder in gynecological brachytherapy.',
    explanation: 'Bladder point defined on Foley balloon catheter; rectal point defined 5 cm posterior to posterior vaginal wall.',
    clinicalRelevance: 'Historically used for toxicity limitation. Largely superseded by 3D volumetric D2cc dose constraints.',
    vivaTip: 'Transitioning from 2D points to 3D volumetric D2cc is a major talking point in board vivas.'
  },
  {
    id: 88, number: 88, category: 'Brachytherapy',
    title: 'D90 and D2cc (GEC-ESTRO Parameters)',
    definition: 'Volumetric dosimetric parameters for gynecological brachytherapy: D90 = minimum dose received by 90% of high-risk CTV; D2cc = minimum dose to the most irradiated 2 cm³ of an OAR.',
    explanation: 'Calculated from post-insertion MRI/CT datasets per GEC-ESTRO recommendations.',
    clinicalRelevance: 'EMBRACE trials established clinical standards: D90 CTV-HR ≥ 85 Gy EQD2₁₀; Rectum D2cc < 75 Gy EQD2₃; Bladder D2cc < 90 Gy EQD2₃.',
    vivaTip: 'Examiner favourite: What is the target D90 for cervix IGABT? ≥85 Gy EQD2.'
  },

  // ── E. STATISTICS & TRIAL METHODOLOGY ────────────────────────────────────
  {
    id: 89, number: 89, category: 'Statistics',
    title: 'Overall Survival (OS)',
    definition: 'Time from randomisation/diagnosis to death from any cause.',
    explanation: 'The gold standard primary endpoint in oncology clinical trials. Unbiased and unambiguous.',
    clinicalRelevance: 'Definitive proof of clinical benefit. Cannot be confounded by cause-of-death attribution errors.',
    vivaTip: 'Requires long follow-up and larger sample sizes compared to surrogate endpoints like PFS.'
  },
  {
    id: 90, number: 90, category: 'Statistics',
    title: 'Progression-Free Survival (PFS)',
    definition: 'Time from randomisation to disease progression or death from any cause.',
    explanation: 'Captures tumour control earlier than OS. Frequently used in advanced cancer trials.',
    clinicalRelevance: 'Saves trial duration and sample size, but subject to investigator imaging assessment bias if not blinded.',
    vivaTip: 'Distinguish from DFS (Disease-Free Survival), which applies to patients treated with curative intent who are disease-free.'
  },
  {
    id: 91, number: 91, category: 'Statistics',
    title: 'Disease-Free Survival (DFS)',
    definition: 'Time from definitive treatment (complete response) to tumour recurrence or death from any cause.',
    explanation: 'Standard endpoint in adjuvant trials (e.g., post-operative breast, lung, or head & neck cancer).',
    clinicalRelevance: 'Measures success of eradicating micrometastatic disease.',
    vivaTip: 'Applies strictly to patients in complete remission at baseline.'
  },
  {
    id: 92, number: 92, category: 'Statistics',
    title: 'Hazard Ratio (HR)',
    definition: 'Ratio of hazard rates (instantaneous event rate) between two treatment arms in survival analysis.',
    explanation: 'Derived from Cox proportional hazards model. HR < 1 favors the experimental arm (reduces risk of event).',
    clinicalRelevance: 'E.g., HR = 0.70 means a 30% reduction in the instantaneous risk of death or progression at any time point.',
    vivaTip: 'Remember: HR is not a relative risk; it represents relative event rates over time.'
  },
  {
    id: 93, number: 93, category: 'Statistics',
    title: 'Kaplan-Meier Curve',
    definition: 'Non-parametric statistic used to estimate survival probability from time-to-event data, accounting for censored patients.',
    explanation: 'Step-down survival curve where each drop represents an event (death or progression). Censored patients are ticked off without dropping the curve.',
    clinicalRelevance: 'Visual cornerstone of all oncology survival analyses.',
    vivaTip: 'Always check numbers at risk at the bottom of a KM curve.'
  },
  {
    id: 94, number: 94, category: 'Statistics',
    title: 'Log-Rank Test',
    definition: 'Non-parametric hypothesis test used to compare survival distributions between two or more Kaplan-Meier curves.',
    explanation: 'Tests the null hypothesis that there is no difference in survival between the arms across the entire follow-up period.',
    clinicalRelevance: 'Yields a p-value determining statistical significance (p < 0.05).',
    vivaTip: 'Gives equal weight to early and late events.'
  },
  {
    id: 95, number: 95, category: 'Statistics',
    title: 'Number Needed to Treat (NNT)',
    definition: 'Number of patients who need to be treated to prevent one additional adverse outcome (or achieve one extra success).',
    explanation: 'Calculated as the inverse of Absolute Risk Reduction (NNT = 1 / ARR).',
    clinicalRelevance: 'Communicates clinical trial magnitude of benefit in an easily interpretable format for patients and clinicians.',
    vivaTip: 'Lower NNT indicates a more effective treatment.'
  },
  {
    id: 96, number: 96, category: 'Statistics',
    title: 'Phase I / II / III / IV Trials',
    definition: 'Standard developmental stages of clinical research.',
    explanation: 'Phase I: safety, dose-finding, maximum tolerated dose (MTD), dose-limiting toxicity (DLT). Phase II: preliminary efficacy, response rate. Phase III: randomized comparative efficacy vs standard of care. Phase IV: post-marketing surveillance.',
    clinicalRelevance: 'Mandatory pathway for regulatory approval of new drugs, radiation techniques, and combined modalities.',
    vivaTip: 'Examiner favourite: What is the primary endpoint of a Phase I trial? Toxicity / MTD / DLT.'
  },
  {
    id: 97, number: 97, category: 'Statistics',
    title: 'RECIST Criteria (v1.1)',
    definition: 'Response Evaluation Criteria in Solid Tumors; standardized criteria based on imaging measurements.',
    explanation: 'Defines Complete Response (CR), Partial Response (PR ≥ 30% decrease in sum of target lesions), Progressive Disease (PD ≥ 20% increase), and Stable Disease (SD).',
    clinicalRelevance: 'Universal standard for assessing tumour response in clinical trials.',
    vivaTip: 'Appears frequently in discussions of trial endpoints.'
  },
  {
    id: 98, number: 98, category: 'Statistics',
    title: 'CTCAE (v5.0)',
    definition: 'Common Terminology Criteria for Adverse Events; standardized grading system for reporting toxicities.',
    explanation: 'Grades toxicity from Grade 1 (mild) to Grade 5 (death related to adverse event).',
    clinicalRelevance: 'Mandatory reporting tool for all clinical trials and safety audits in radiation oncology.',
    vivaTip: 'Examiner favourite: What is Grade 4 toxicity? Life-threatening consequences; urgent intervention indicated.'
  },
  {
    id: 99, number: 99, category: 'Statistics',
    title: 'Equivalence vs Non-Inferiority Trial',
    definition: 'Non-inferiority trial aims to show an experimental treatment is not unacceptably worse than standard (within a pre-defined margin Δ). Equivalence trial shows treatments are clinically similar in both directions.',
    explanation: 'Used when new treatment offers advantages in cost, toxicity, or convenience without needing to be superior in efficacy.',
    clinicalRelevance: 'E.g., CHHiP trial (hypofractionated prostate RT non-inferior to conventional fractionation).',
    vivaTip: 'Crucial concept: requires a pre-specified non-inferiority margin (delta).'
  },
  {
    id: 100, number: 100, category: 'Statistics',
    title: 'Intention-to-Treat (ITT) Analysis',
    definition: 'Analysis of clinical trial outcomes based on original randomized group assignment, regardless of whether patients crossed over, dropped out, or finished treatment.',
    explanation: 'Preserves the randomisation benefit, prevents selection bias, and reflects real-world clinical effectiveness.',
    clinicalRelevance: 'Gold standard statistical analysis method for all randomized controlled trials (RCTs).',
    vivaTip: 'Contrast with Per-Protocol analysis (which only analyses patients who completed treatment strictly per protocol).'
  }
];

const CATEGORIES = [
  { id: 'All', label: 'All 100 Definitions', icon: <FileText className="w-4 h-4" /> },
  { id: 'Physics', label: 'A. Physics & Dosimetry', icon: <Radio className="w-4 h-4" /> },
  { id: 'Radiobiology', label: 'B. Radiobiology', icon: <Dna className="w-4 h-4" /> },
  { id: 'Planning', label: 'C. Planning & Delivery', icon: <Target className="w-4 h-4" /> },
  { id: 'Brachytherapy', label: 'D. Brachytherapy', icon: <Stethoscope className="w-4 h-4" /> },
  { id: 'Statistics', label: 'E. Statistics & Trials', icon: <Activity className="w-4 h-4" /> },
];

const QUICK_REF_DATA = [
  {
    category: "Physics & Constants",
    items: [
      { label: "1 Gy", value: "1 J / kg" },
      { label: "1 rad", value: "1 cGy" },
      { label: "1 Roentgen", value: "2.58 × 10⁻⁴ C/kg" },
      { label: "6 MV dmax", value: "1.5 cm in water" },
      { label: "10 MV dmax", value: "2.5 cm in water" },
      { label: "Pair Production", value: "> 1.022 MeV" },
      { label: "Compton Effect", value: "100 keV – 10 MeV" },
    ]
  },
  {
    category: "Radiobiology",
    items: [
      { label: "α/β Early / Tumour", value: "10 Gy" },
      { label: "α/β Late OAR", value: "3 Gy" },
      { label: "α/β Prostate", value: "1.5 Gy" },
      { label: "OER (X-rays)", value: "2.5 – 3.0" },
      { label: "Proton RBE", value: "1.1 (fixed)" },
      { label: "SLDR t½", value: "0.5 – 2.0 hours" },
    ]
  },
  {
    category: "Brachytherapy",
    items: [
      { label: "Point A (Manchester)", value: "2 cm up, 2 cm lateral" },
      { label: "Point B", value: "3 cm lateral to Point A" },
      { label: "HDR Definition", value: "> 12 Gy / hour" },
      { label: "Cervix D90 CTV", value: "≥ 85 Gy EQD2₁₀" },
      { label: "Rectal D2cc", value: "< 75 Gy EQD2₃" },
    ]
  }
];

const getCategoryBadgeStyle = (category: string) => {
  switch (category) {
    case 'Physics':
      return 'bg-sky-100 dark:bg-sky-950/90 text-sky-900 dark:text-sky-200 border-sky-300 dark:border-sky-800 font-extrabold';
    case 'Radiobiology':
      return 'bg-emerald-100 dark:bg-emerald-950/90 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800 font-extrabold';
    case 'Planning':
      return 'bg-purple-100 dark:bg-purple-950/90 text-purple-900 dark:text-purple-200 border-purple-300 dark:border-purple-800 font-extrabold';
    case 'Brachytherapy':
      return 'bg-rose-100 dark:bg-rose-950/90 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-800 font-extrabold';
    case 'Statistics':
      return 'bg-amber-100 dark:bg-amber-950/90 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800 font-extrabold';
    default:
      return 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-200 border-slate-300 dark:border-slate-700 font-extrabold';
  }
};

const VivaArtwork: React.FC<{ type?: string }> = ({ type }) => {
  if (type === 'roentgen') {
    return (
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 my-3 flex flex-col items-center shadow-2xs text-slate-900 dark:text-slate-100">
        <svg viewBox="0 0 300 120" className="w-full max-w-xs h-auto">
          <rect x="20" y="40" width="80" height="40" rx="6" fill="#0ea5e9" fillOpacity="0.25" stroke="#0284c7" strokeWidth="2" />
          <text x="60" y="65" textAnchor="middle" fill="currentColor" className="text-xs font-black">X-Ray Photon</text>
          <path d="M110 60 L180 60" stroke="#e11d48" strokeWidth="2" strokeDasharray="4 4" />
          <text x="145" y="50" textAnchor="middle" fill="currentColor" className="text-[10px] font-bold">Ionization in Air</text>
          <circle cx="210" cy="60" r="25" fill="#10b981" fillOpacity="0.25" stroke="#059669" strokeWidth="2" />
          <text x="210" y="65" textAnchor="middle" fill="currentColor" className="text-xs font-black">2.58×10⁻⁴ C/kg</text>
        </svg>
        <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 uppercase font-extrabold tracking-wider">Roentgen (R) Ionization Standard</span>
      </div>
    );
  }
  if (type === 'lq') {
    return (
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 my-3 flex flex-col items-center shadow-2xs text-slate-900 dark:text-slate-100">
        <svg viewBox="0 0 300 130" className="w-full max-w-xs h-auto">
          <line x1="40" y1="100" x2="280" y2="100" stroke="currentColor" strokeWidth="2" />
          <line x1="40" y1="20" x2="40" y2="110" stroke="currentColor" strokeWidth="2" />
          <path d="M40 30 Q 120 40 250 95" fill="none" stroke="#0284c7" strokeWidth="3" />
          <text x="150" y="122" textAnchor="middle" fill="currentColor" className="text-[10px] font-black">Dose (Gy)</text>
          <text x="15" y="65" textAnchor="middle" fill="currentColor" className="text-[10px] font-black" transform="rotate(-90 15 65)">Surviving Fraction</text>
          <text x="180" y="50" fill="#0284c7" className="text-[10px] font-black">SF = e⁻(αD + βD²)</text>
        </svg>
        <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 uppercase font-extrabold tracking-wider">Linear-Quadratic Survival Curve</span>
      </div>
    );
  }
  if (type === 'cpe') {
    return (
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 my-3 flex flex-col items-center shadow-2xs text-slate-900 dark:text-slate-100">
        <svg viewBox="0 0 300 120" className="w-full max-w-xs h-auto">
          <path d="M30 90 Q 90 20 160 50 Q 230 80 280 90" fill="none" stroke="#059669" strokeWidth="3" />
          <line x1="160" y1="20" x2="160" y2="100" stroke="#e11d48" strokeWidth="2" strokeDasharray="3 3" />
          <text x="160" y="15" textAnchor="middle" fill="#e11d48" className="text-[10px] font-black">dmax (CPE reached)</text>
          <text x="90" y="70" fill="currentColor" className="text-[10px] font-bold">Build-up Region</text>
        </svg>
        <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 uppercase font-extrabold tracking-wider">Percentage Depth Dose & CPE</span>
      </div>
    );
  }
  return null;
};

const VivaDefinitionsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const SIDEBAR_DATA: KeyFactSection[] = QUICK_REF_DATA.map(sec => ({
    title: sec.category,
    emoji: "📌",
    accent: "#0ea5e9",
    bg: "rgba(14, 165, 233, 0.1)",
    border: "rgba(14, 165, 233, 0.3)",
    rows: sec.items.map(item => ({ k: item.label, v: item.value, mono: false }))
  }));

  const filteredItems = useMemo(() => {
    const s = search.toLowerCase().trim();
    return VIVA_DATA.filter(item => {
      const matchCat = category === 'All' || item.category === category;
      const matchSearch = !s || 
        item.title.toLowerCase().includes(s) || 
        item.definition.toLowerCase().includes(s) || 
        item.explanation.toLowerCase().includes(s) ||
        item.number.toString() === s;
      return matchCat && matchSearch;
    });
  }, [search, category]);

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-24 fade-in px-4 sm:px-6">
      <KeyFactsSidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        onOpen={() => setIsSidebarOpen(true)} 
        data={SIDEBAR_DATA} 
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800">
              <Award className="w-3.5 h-3.5" /> MD Board Exam Masterclass
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
              <Sparkles className="w-3.5 h-3.5" /> 100 High-Yield Definitions
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            100 Viva Definitions in Radiation Oncology
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2 font-medium leading-relaxed">
            Comprehensive high-yield viva voce definitions, physical derivations, radiobiological principles, and examiner traps across 5 core domains.
          </p>
        </div>
      </div>

      {/* Search & Categories Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-xs space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input 
            type="text" 
            value={search} 
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by term, definition number (e.g., '38'), or keyword (e.g., 'LET', 'BED', 'Point A')..."
            className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all font-medium"
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all border ${
                category === cat.id
                  ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/80'
              }`}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-400 px-1">
        <span>Showing {filteredItems.length} of {VIVA_DATA.length} definitions</span>
        {search && (
          <button 
            onClick={() => setSearch('')}
            className="text-sky-600 dark:text-sky-400 hover:underline font-bold"
          >
            Clear search
          </button>
        )}
      </div>

      {/* Grid of Definitions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredItems.map(item => {
          const isOpen = expandedId === item.id;
          return (
            <motion.div 
              layout
              key={item.id}
              className={`bg-white dark:bg-slate-900 border rounded-2xl transition-all shadow-xs overflow-hidden flex flex-col group ${
                isOpen 
                  ? 'border-sky-500 dark:border-sky-500 ring-2 ring-sky-500/20 md:col-span-2 shadow-md' 
                  : 'border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 hover:shadow-sm'
              }`}
            >
              <div 
                onClick={() => setExpandedId(isOpen ? null : item.id)}
                className="p-5 cursor-pointer flex items-start justify-between gap-4 select-none"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 font-mono text-xs sm:text-sm font-black flex items-center justify-center border border-sky-200 dark:border-sky-800 flex-shrink-0 mt-0.5 shadow-2xs">
                    {item.number}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded border ${getCategoryBadgeStyle(item.category)}`}>
                        {item.category}
                      </span>
                      {item.hasArtwork && (
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Illustrated
                        </span>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-snug group-hover:text-sky-600 dark:group-hover:text-sky-400">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1.5 font-medium leading-relaxed">
                      {item.definition}
                    </p>
                  </div>
                </div>

                <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition-transform flex-shrink-0 ${isOpen ? 'rotate-180 bg-sky-100 dark:bg-sky-950/80 text-sky-600 dark:text-sky-400' : ''}`}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                </div>
              </div>

              <AnimatePresence>
                {isOpen && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-slate-200 dark:border-slate-800 px-5 pb-5 pt-4 space-y-4 bg-slate-50/80 dark:bg-slate-950/50"
                  >
                    {item.hasArtwork && <VivaArtwork type={item.artworkType} />}

                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" /> Explanation & Derivation
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-relaxed bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 font-normal shadow-2xs">
                        {item.explanation}
                      </p>
                    </div>

                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-800 dark:text-sky-300 mb-1.5 flex items-center gap-1.5">
                        <Target className="w-4 h-4" /> Clinical Relevance & Application
                      </h4>
                      <p className="text-xs sm:text-sm text-sky-950 dark:text-sky-100 leading-relaxed bg-sky-50 dark:bg-sky-950/50 p-4 rounded-xl border border-sky-200 dark:border-sky-800/80 font-normal shadow-2xs">
                        {item.clinicalRelevance}
                      </p>
                    </div>

                    <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800/80 p-4 rounded-xl shadow-2xs">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300 mb-1 flex items-center gap-1.5">
                        <HelpCircle className="w-4 h-4" /> Viva Examiner Tip & Traps
                      </h4>
                      <p className="text-xs sm:text-sm text-amber-950 dark:text-amber-100 font-medium leading-relaxed">
                        {item.vivaTip}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          <Search className="w-10 h-10 text-slate-400 dark:text-slate-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">No definitions found</h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">Try adjusting your search terms or category filter.</p>
        </div>
      )}
    </div>
  );
};

export default VivaDefinitionsPage;
