import React, { Component, Suspense, lazy } from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import UpdateNotification from './components/UpdateNotification';
import { RadiobiologyProvider } from './src/context/RadiobiologyContext';
import { PageSkeleton } from './src/components/Skeleton';

// Lazy-load all pages for performance
const Home                = lazy(() => import('./pages/Home'));
const About               = lazy(() => import('./pages/About'));
const EQD2Page            = lazy(() => import('./pages/EQD2Page'));
const EBRTGapPage         = lazy(() => import('./pages/EBRTGapPage'));
const HDRBrachyPage       = lazy(() => import('./pages/HDRBrachyPage'));
const BEDtoEQD2Page       = lazy(() => import('./pages/BEDtoEQD2Page'));
const FracAdjustPage      = lazy(() => import('./pages/FracAdjustPage'));
const TDFPage             = lazy(() => import('./pages/TDFPage'));
const RadiationUnitsPage  = lazy(() => import('./pages/RadiationUnitsPage'));
const DoseExposuresPage   = lazy(() => import('./pages/DoseExposuresPage'));
const RadiationHistoryPage= lazy(() => import('./pages/RadiationHistoryPage'));
const OARDoseLimitsPage   = lazy(() => import('./pages/OARDoseLimitsPage'));
const ReirradiationCalcPage = lazy(() => import('./pages/ReirradiationCalcPage'));
const ClinicalGuidelinesPage = lazy(() => import('./pages/ClinicalGuidelinesPage'));
const SBRTConstraintsPage   = lazy(() => import('./pages/SBRTConstraintsPage'));
const RadioactiveSourcesPage = lazy(() => import('./pages/RadioactiveSourcesPage'));
const RadioiodineI131Page    = lazy(() => import('./pages/RadioiodineI131Page'));
const ICRUPage               = lazy(() => import('./pages/ICRUPage'));
const OERLETRBEPage          = lazy(() => import('./pages/oerletrbe'));
const IonizingRadiationEffectsPage = lazy(() => import('./pages/ionizingradiation'));
const NamedEffectsPage       = lazy(() => import('./pages/NamedEffectsPage'));
const RadiationMechanismPage     = lazy(() => import('./pages/radiationmechanism'));
const CellSurvivalPage           = lazy(() => import('./pages/cellsurvivalcurve'));
const PediatricConstraints     = lazy(() => import('./pages/PediatricConstraints'));
const PediatricScalingPage     = lazy(() => import('./pages/PediatricScalingPage'));
const CervixDosimeterPage      = lazy(() => import('./pages/CervixDosimeterPage'));
const ClinicalTrials           = lazy(() => import('./pages/ClinicalTrials'));
const ToxicityGrading          = lazy(() => import('./pages/ToxicityGrading'));
const DoseRateComparison       = lazy(() => import('./pages/DoseRateComparison'));
const CervixBrachytherapy      = lazy(() => import('./pages/CervixBrachytherapy'));
const BrachytherapyReference     = lazy(() => import('./pages/BrachytherapyReference'));
const AdaptiveRT                 = lazy(() => import('./pages/AdaptiveRT'));
const ContouringAtlas            = lazy(() => import('./pages/ContouringAtlas'));
const NTCPPage                   = lazy(() => import('./pages/NTCPPage'));
const TCPPage                   = lazy(() => import('./pages/TCPPage'));
const LDRBrachyPage              = lazy(() => import('./pages/LDRBrachyPage'));
const IsoeffectChartPage         = lazy(() => import('./pages/IsoeffectChartPage'));
const RepairKineticsPage         = lazy(() => import('./pages/RepairKineticsPage'));
const ProtonTherapyPage          = lazy(() => import('./pages/ProtonTherapyPage'));
const VivaDefinitionsPage        = lazy(() => import('./pages/VivaDefinitionsPage'));
const SurfaceDosePage            = lazy(() => import('./pages/SurfaceDosePage'));
const EyePlaquePage              = lazy(() => import('./pages/EyePlaquePage'));
const FlashRTPage                = lazy(() => import('./pages/FlashRTPage'));
const ElectronRangePage          = lazy(() => import('./pages/ElectronRangePage'));
const ChemoERPage                = lazy(() => import('./pages/ChemoERPage'));
const CellCyclePage              = lazy(() => import('./pages/CellCyclePage'));
const VolumeScalingPage          = lazy(() => import('./pages/VolumeScalingPage'));
const SecondaryCancerRiskPage    = lazy(() => import('./pages/SecondaryCancerRiskPage'));
const SpineSBRTPage              = lazy(() => import('./pages/SpineSBRTPage'));
const LungSBRTPage               = lazy(() => import('./pages/LungSBRTPage'));
const LiverSBRTPage              = lazy(() => import('./pages/LiverSBRTPage'));
const PancreasSBRTPage           = lazy(() => import('./pages/PancreasSBRTPage'));
const ProstateSBRTPage           = lazy(() => import('./pages/ProstateSBRTPage'));
const BrainSRSPage               = lazy(() => import('./pages/BrainSRSPage'));
const TrigeminalNeuralgiaPage    = lazy(() => import('./pages/TrigeminalNeuralgiaPage'));
const CSIPage                    = lazy(() => import('./pages/CSIPage'));
const GynBrachyPage              = lazy(() => import('./pages/GynBrachyPage'));
const ManchesterAuditorPage      = lazy(() => import('./pages/ManchesterAuditorPage'));
const ARTTriggerPage             = lazy(() => import('./pages/ARTTriggerPage'));
const HeadNeckAtlasPage          = lazy(() => import('./pages/HeadNeckAtlasPage'));
const AnorectalAuditorPage       = lazy(() => import('./pages/AnorectalAuditorPage'));
const WebGLIsodosePage           = lazy(() => import('./pages/WebGLIsodosePage'));
const ClinicalProtocolEditorPage = lazy(() => import('./pages/ClinicalProtocolEditorPage'));
const RadiobiologicalFormulaePage = lazy(() => import('./pages/RadiobiologicalFormulaePage'));
const BeamProfilesPage           = lazy(() => import('./pages/BeamProfilesPage'));
const BatchCalculatorPage        = lazy(() => import('./pages/BatchCalculatorPage'));
const AuditLogPage               = lazy(() => import('./pages/AuditLogPage'));

// ── Minimal inline spinner — no external deps ─────────────────────────────
const PageLoader: React.FC = () => {
  const location = useLocation();
  const path = location.pathname;

  let type: 'default' | 'calculator' | 'list' = 'default';

  if (['/eqd2', '/ebrt-gap', '/hdr-brachy', '/bed-eqd2', '/frac-adjust', '/tdf', '/reirradiation', '/ntcp', '/tcp', '/repair-kinetics'].includes(path)) {
    type = 'calculator';
  } else if (['/oar-limits', '/clinical-trials', '/toxicity-grading', '/brachytherapy-reference', '/contouring-atlas', '/guidelines'].includes(path)) {
    type = 'list';
  }

  return <PageSkeleton type={type} />;
};

// ── Global error boundary ─────────────────────────────────────────────────
interface ErrState { hasError: boolean; message: string }
class ErrorBoundary extends Component<{ children: React.ReactNode }, ErrState> {
  state: ErrState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrState {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center">
          <p className="text-sm font-bold text-red-700 mb-1">Page failed to load</p>
          <p className="text-xs text-slate-500 font-mono mb-4">{this.state.message}</p>
          <button
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="text-xs px-4 py-2 bg-blue-700 text-white rounded font-semibold"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ── App ───────────────────────────────────────────────────────────────────
const Layout: React.FC = () => {
  const location = useLocation();
  
  // All clinical tools and references get the dark immersive background
  const isHome = location.pathname === '/';
  const isAbout = location.pathname === '/about';
  const isImmersive = !isHome && !isAbout;

  return (
    <div className="flex flex-col min-h-screen transition-colors duration-500 bg-slate-50 lg:pl-[310px] relative">
      <div className="atmosphere-bg" />
      <div className="mesh-grid" />
      <Header />
      <PWAInstallPrompt />
      <UpdateNotification />
      <main className={`flex-grow w-full relative ${isImmersive ? '' : 'max-w-3xl mx-auto px-6 py-6 md:px-10 md:py-8 lg:px-12 lg:py-10'}`}>
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <div className="w-full h-full">
                <Routes location={location}>
                  <Route path="/"              element={<Home />} />
                  <Route path="/about"         element={<About />} />
                  <Route path="/eqd2"          element={<EQD2Page />} />
                  <Route path="/ebrt-gap"      element={<EBRTGapPage />} />
                  <Route path="/hdr-brachy"    element={<HDRBrachyPage />} />
                  <Route path="/bed-eqd2"      element={<BEDtoEQD2Page />} />
                  <Route path="/frac-adjust"   element={<FracAdjustPage />} />
                  <Route path="/tdf"           element={<TDFPage />} />
                  <Route path="/radiation-units" element={<RadiationUnitsPage />} />
                  <Route path="/dose-exposures" element={<DoseExposuresPage />} />
                  <Route path="/radiation-history" element={<RadiationHistoryPage />} />
                  <Route path="/oar-limits"    element={<OARDoseLimitsPage />} />
                  <Route path="/reirradiation" element={<ReirradiationCalcPage />} />
                  <Route path="/guidelines"    element={<ClinicalGuidelinesPage />} />
                  <Route path="/sbrt"          element={<SBRTConstraintsPage />} />
                  <Route path="/radioactive-sources" element={<RadioactiveSourcesPage />} />
                  <Route path="/radioiodine-i131" element={<RadioiodineI131Page />} />
                  <Route path="/icru"          element={<ICRUPage />} />
                  <Route path="/oerletrbe"     element={<OERLETRBEPage />} />
                  <Route path="/ionizing-radiation" element={<IonizingRadiationEffectsPage />} />
                  <Route path="/named-effects" element={<NamedEffectsPage />} />
                  <Route path="/radiation-mechanism" element={<RadiationMechanismPage />} />
                  <Route path="/cell-survival"       element={<CellSurvivalPage />} />
                  <Route path="/pediatric-constraints" element={<PediatricConstraints />} />
                  <Route path="/pediatric-scaling"     element={<PediatricScalingPage />} />
                  <Route path="/cervix-dosimeter"      element={<CervixDosimeterPage />} />
                  <Route path="/clinical-trials"       element={<ClinicalTrials />} />
                  <Route path="/toxicity-grading"      element={<ToxicityGrading />} />
                  <Route path="/dose-rate-comparison"  element={<DoseRateComparison />} />
                  <Route path="/cervix-brachytherapy"  element={<CervixBrachytherapy />} />
                  <Route path="/brachytherapy-reference" element={<BrachytherapyReference />} />
                  <Route path="/adaptive-rt"           element={<AdaptiveRT />} />
                  <Route path="/contouring-atlas"      element={<ContouringAtlas />} />
                  <Route path="/ntcp"                  element={<NTCPPage />} />
                  <Route path="/tcp"                   element={<TCPPage />} />
                  <Route path="/ldr-brachy"            element={<LDRBrachyPage />} />
                  <Route path="/isoeffect-chart"       element={<IsoeffectChartPage />} />
                  <Route path="/repair-kinetics"       element={<RepairKineticsPage />} />
                  <Route path="/proton-therapy"        element={<ProtonTherapyPage />} />
                  <Route path="/viva-definitions"      element={<VivaDefinitionsPage />} />
                  <Route path="/surface-dose"          element={<SurfaceDosePage />} />
                  <Route path="/eye-plaque"            element={<EyePlaquePage />} />
                  <Route path="/flash-rt"              element={<FlashRTPage />} />
                  <Route path="/electron-range"        element={<ElectronRangePage />} />
                  <Route path="/chemo-er"              element={<ChemoERPage />} />
                  <Route path="/cell-cycle"            element={<CellCyclePage />} />
                  <Route path="/volume-scaling"        element={<VolumeScalingPage />} />
                  <Route path="/secondary-cancer-risk" element={<SecondaryCancerRiskPage />} />
                  <Route path="/spine-sbrt"            element={<SpineSBRTPage />} />
                  <Route path="/lung-sbrt"             element={<LungSBRTPage />} />
                  <Route path="/liver-sbrt"            element={<LiverSBRTPage />} />
                  <Route path="/pancreas-sbrt"         element={<PancreasSBRTPage />} />
                  <Route path="/prostate-sbrt"         element={<ProstateSBRTPage />} />
                  <Route path="/brain-srs"             element={<BrainSRSPage />} />
                  <Route path="/trigeminal-neuralgia"  element={<TrigeminalNeuralgiaPage />} />
                   <Route path="/csi-junction"          element={<CSIPage />} />
                   <Route path="/gyn-brachy-d2cc"       element={<GynBrachyPage />} />
                   <Route path="/manchester-auditor"    element={<ManchesterAuditorPage />} />
                   <Route path="/art-trigger"           element={<ARTTriggerPage />} />
                   <Route path="/head-neck-atlas"       element={<HeadNeckAtlasPage />} />
                   <Route path="/anorectal-auditor"     element={<AnorectalAuditorPage />} />
                   <Route path="/webgl-isodose"         element={<WebGLIsodosePage />} />
                   <Route path="/clinical-protocol-editor" element={<ClinicalProtocolEditorPage />} />
                   <Route path="/radiobiological-formulae" element={<RadiobiologicalFormulaePage />} />
                   <Route path="/beam-profiles"         element={<BeamProfilesPage />} />
                   <Route path="/batch-calculator"      element={<BatchCalculatorPage />} />
                   <Route path="/audit-log"             element={<AuditLogPage />} />
                </Routes>
            </div>
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
};

const App: React.FC = () => (
  <RadiobiologyProvider>
    <Router>
      <Layout />
    </Router>
  </RadiobiologyProvider>
);

export default App;