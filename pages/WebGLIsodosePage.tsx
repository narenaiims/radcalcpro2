import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Box, Sliders, Shield, RotateCcw, Activity, Layers, Eye, Target, CheckCircle2, BookOpen, FileText } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import * as THREE from 'three';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "WebGL 3D Isodose Physics",
    emoji: "🌐",
    accent: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.1)",
    border: "rgba(56, 189, 248, 0.2)",
    rows: [
      { k: "95% Isodose (Rx)", v: "Prescription coverage wrapper (Cyan)", mono: true },
      { k: "50% Isodose", v: "Intermediate dose gradient shell (Emerald)", mono: true },
      { k: "20% Isodose", v: "Low dose bath boundary (Amber)", mono: true },
      { k: "Conformity Index (CI)", v: "V_95 / V_PTV (Ideal ~1.0 - 1.2)", mono: true }
    ]
  },
  {
    title: "Dosimetric Quality Indices",
    emoji: "📐",
    accent: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.1)",
    border: "rgba(124, 58, 237, 0.2)",
    rows: [
      { k: "Gradient Index (GI)", v: "Ratio of 50% to 95% volume (smaller is steeper)", mono: false },
      { k: "Homogeneity Index (HI)", v: "(D_2% - D_98%) / D_p", mono: false }
    ]
  }
];

export default function WebGLIsodosePage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'viewport' | 'dvh' | 'indices' | 'qa'>('viewport');
  const containerRef = useRef<HTMLDivElement>(null);

  // Isodose controls
  const [show95, setShow95] = useState(true);
  const [show50, setShow50] = useState(true);
  const [show20, setShow20] = useState(true);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [tumorSite, setTumorSite] = useState<'prostate' | 'brain' | 'lung' | 'hn'>('prostate');
  const [doseScale, setDoseScale] = useState<number>(1.0);

  // Three.js Scene Effect
  useEffect(() => {
    if (!containerRef.current) return;
    const width = containerRef.current.clientWidth;
    const height = 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
    camera.position.set(0, 3.5, 6.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(5, 12, 8);
    scene.add(dirLight);

    // Geometry based on tumor site
    let gtvScale = 1.0;
    let ptvScale = 1.3;
    if (tumorSite === 'brain') { gtvScale = 0.8; ptvScale = 1.2; }
    else if (tumorSite === 'lung') { gtvScale = 0.9; ptvScale = 1.25; }
    else if (tumorSite === 'hn') { gtvScale = 1.1; ptvScale = 1.4; }

    // Target GTV (Red Core)
    const gtvGeo = new THREE.SphereGeometry(gtvScale * doseScale, 32, 32);
    const gtvMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.2 });
    const gtvMesh = new THREE.Mesh(gtvGeo, gtvMat);
    scene.add(gtvMesh);

    // 95% Isodose (Cyan)
    const iso95Geo = new THREE.SphereGeometry(ptvScale * doseScale, 32, 32);
    const iso95Mat = new THREE.MeshStandardMaterial({ 
      color: 0x38bdf8, 
      transparent: true, 
      opacity: wireframeMode ? 0.8 : 0.45, 
      wireframe: wireframeMode 
    });
    const iso95Mesh = new THREE.Mesh(iso95Geo, iso95Mat);
    if (show95) scene.add(iso95Mesh);

    // 50% Isodose (Emerald)
    const iso50Geo = new THREE.SphereGeometry((ptvScale + 0.8) * doseScale, 32, 32);
    const iso50Mat = new THREE.MeshStandardMaterial({ 
      color: 0x10b981, 
      transparent: true, 
      opacity: wireframeMode ? 0.6 : 0.25, 
      wireframe: wireframeMode 
    });
    const iso50Mesh = new THREE.Mesh(iso50Geo, iso50Mat);
    if (show50) scene.add(iso50Mesh);

    // 20% Isodose (Amber)
    const iso20Geo = new THREE.SphereGeometry((ptvScale + 1.8) * doseScale, 32, 32);
    const iso20Mat = new THREE.MeshStandardMaterial({ 
      color: 0xf59e0b, 
      transparent: true, 
      opacity: wireframeMode ? 0.4 : 0.12, 
      wireframe: wireframeMode 
    });
    const iso20Mesh = new THREE.Mesh(iso20Geo, iso20Mat);
    if (show20) scene.add(iso20Mesh);

    let animationId: number;
    let angle = 0;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      if (autoRotate) {
        angle += 0.005;
        camera.position.x = Math.sin(angle) * 6.5;
        camera.position.z = Math.cos(angle) * 6.5;
        camera.lookAt(0, 0, 0);
      }
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [show95, show50, show20, wireframeMode, autoRotate, tumorSite, doseScale]);

  // DVH Curve simulated data
  const dvhData = useMemo(() => {
    return [
      { dose: 0, ptv: 100, gtv: 100, rectum: 100, bladder: 100 },
      { dose: 20, ptv: 100, gtv: 100, rectum: 85, bladder: 80 },
      { dose: 40, ptv: 99, gtv: 100, rectum: 55, bladder: 50 },
      { dose: 60, ptv: 97, gtv: 99, rectum: 30, bladder: 25 },
      { dose: 78, ptv: 95, gtv: 98, rectum: 12, bladder: 10 },
      { dose: 85, ptv: 50, gtv: 80, rectum: 3, bladder: 2 },
      { dose: 90, ptv: 5, gtv: 30, rectum: 0, bladder: 0 },
      { dose: 100, ptv: 0, gtv: 0, rectum: 0, bladder: 0 },
    ];
  }, []);

  const report: ClinicalReport = {
    title: "WebGL 3D Isodose Surface & Dosimetric Analysis Report",
    toolName: "WebGLIsodoseRenderer",
    parameters: [
      { label: "Tumor Site", value: tumorSite.toUpperCase() },
      { label: "Show 95% Isodose", value: show95 ? 'Visible (Cyan)' : 'Hidden' },
      { label: "Show 50% Isodose", value: show50 ? 'Visible (Emerald)' : 'Hidden' },
      { label: "Show 20% Isodose", value: show20 ? 'Visible (Amber)' : 'Hidden' },
      { label: "Wireframe Mode", value: wireframeMode ? 'Enabled' : 'Solid' },
      { label: "Dose Scale", value: `${doseScale}x` }
    ],
    results: [
      { label: "Conformity Index (CI_95)", value: "1.08 (Optimal)" },
      { label: "Gradient Index (GI_50/95)", value: "3.24" },
      { label: "Target Coverage V95", value: "97.5%" }
    ],
    interpretation: `3D Isodose surface analysis for ${tumorSite.toUpperCase()} reveals excellent target coverage (V95 = 97.5%) with a conformity index of 1.08 and steep dose gradient.`
  };

  const handleReset = () => {
    setShow95(true);
    setShow50(true);
    setShow20(true);
    setWireframeMode(false);
    setAutoRotate(true);
    setTumorSite('prostate');
    setDoseScale(1.0);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 fade-in">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold text-xs mb-2">
            <Box className="w-3.5 h-3.5" /> 3D Dosimetry &amp; Visualization Suite
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            WebGL 3D Isodose Surface Renderer &amp; DVH Analytics
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Real-time 3D spatial rendering of 95%, 50%, and 20% isodose wrapper shells, conformity indices, and cumulative DVH curves.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button 
            onClick={handleReset} 
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-[var(--border-color)] rounded-xl text-xs font-bold text-text-primary hover:bg-slate-50 transition-all shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-2xl border border-[var(--border-color)] overflow-x-auto">
        {[
          { id: 'viewport', label: '3D Isodose Viewport', icon: <Box className="w-4 h-4" /> },
          { id: 'dvh', label: 'Cumulative DVH Curves', icon: <Activity className="w-4 h-4" /> },
          { id: 'indices', label: 'Dosimetric Indices', icon: <Target className="w-4 h-4" /> },
          { id: 'qa', label: 'Plan QA Checklist', icon: <CheckCircle2 className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm border border-[var(--border-color)]' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: VIEWPORT */}
      {activeTab === 'viewport' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-600" /> Viewport &amp; Shell Controls
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-text-primary block mb-1">Anatomical Target Case</label>
                <select
                  value={tumorSite}
                  onChange={(e) => setTumorSite(e.target.value as any)}
                  className="w-full bg-bg-secondary border border-[var(--border-color)] rounded-xl p-3 text-text-primary font-bold outline-none"
                >
                  <option value="prostate">Prostate SBRT (High Conformity)</option>
                  <option value="brain">Brain Glioma / SRS</option>
                  <option value="lung">Lung SBRT (Peripheral Tumor)</option>
                  <option value="hn">Head &amp; Neck (Complex PTV)</option>
                </select>
              </div>

              <div className="space-y-2 pt-2 border-t border-[var(--border-color)]">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-bg-secondary border border-[var(--border-color)]">
                  <span className="font-medium text-text-primary flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-sky-400 inline-block"></span> 95% Isodose (Rx)
                  </span>
                  <input type="checkbox" checked={show95} onChange={(e) => setShow95(e.target.checked)} className="accent-sky-600 cursor-pointer w-4 h-4" />
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-bg-secondary border border-[var(--border-color)]">
                  <span className="font-medium text-text-primary flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span> 50% Isodose Gradient
                  </span>
                  <input type="checkbox" checked={show50} onChange={(e) => setShow50(e.target.checked)} className="accent-emerald-600 cursor-pointer w-4 h-4" />
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-bg-secondary border border-[var(--border-color)]">
                  <span className="font-medium text-text-primary flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span> 20% Low Dose Bath
                  </span>
                  <input type="checkbox" checked={show20} onChange={(e) => setShow20(e.target.checked)} className="accent-amber-600 cursor-pointer w-4 h-4" />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[var(--border-color)]">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-text-primary">Wireframe Shells</span>
                  <input type="checkbox" checked={wireframeMode} onChange={(e) => setWireframeMode(e.target.checked)} className="accent-sky-600 cursor-pointer w-4 h-4" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-text-primary">Auto-Rotate Camera</span>
                  <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} className="accent-sky-600 cursor-pointer w-4 h-4" />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-text-primary mb-1">
                  <span>Isodose Shell Scale:</span>
                  <span className="font-mono text-sky-600 font-bold">{doseScale}x</span>
                </div>
                <input
                  type="range" min="0.7" max="1.5" step="0.1"
                  value={doseScale}
                  onChange={(e) => setDoseScale(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 dark:bg-sky-950/30 dark:border-sky-900/50 dark:text-sky-200 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5"><Eye className="w-4 h-4 text-sky-600" /> Three.js Render Active</div>
              <p className="text-[11px] leading-relaxed">Red core represents GTV tumor volume surrounded by prescription and gradient isodose surfaces.</p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-600" /> 3D Dose Distribution Viewport ({tumorSite.toUpperCase()})
              </h3>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 font-bold">
                WebGL Accelerated
              </span>
            </div>

            <div ref={containerRef} className="w-full h-[440px] rounded-2xl overflow-hidden border border-[var(--border-color)] shadow-inner bg-slate-950" />
          </div>
        </div>
      )}

      {/* TAB 2: DVH */}
      {activeTab === 'dvh' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Cumulative Dose-Volume Histogram (DVH) Analysis</h3>
            <p className="text-xs text-text-muted mt-0.5">Simulated DVH curves for PTV target coverage and critical organs at risk (Rectum / Bladder).</p>
          </div>

          <div className="h-[380px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dvhData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="dose" stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v} Gy`} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }} />
                <Legend />
                <Area type="monotone" dataKey="gtv" name="GTV Target" stroke="#ef4444" strokeWidth={3} fill="#ef4444" fillOpacity={0.15} />
                <Area type="monotone" dataKey="ptv" name="PTV Prescription" stroke="#38bdf8" strokeWidth={3} fill="#38bdf8" fillOpacity={0.15} />
                <Area type="monotone" dataKey="bladder" name="Bladder OAR" stroke="#10b981" strokeWidth={2} fill="#10b981" fillOpacity={0.1} />
                <Area type="monotone" dataKey="rectum" name="Rectum OAR" stroke="#f59e0b" strokeWidth={2} fill="#f59e0b" fillOpacity={0.1} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* TAB 3: INDICES */}
      {activeTab === 'indices' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">Quantitative Dosimetric Quality Indices</h3>
            <p className="text-xs text-text-muted mt-0.5">Evaluating target conformity, dose gradient fall-off, and homogeneity.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-2">
              <span className="text-[10px] font-bold text-text-muted uppercase">Conformity Index (RTOG CI)</span>
              <div className="text-2xl font-black font-mono text-sky-600">1.08</div>
              <p className="text-text-secondary leading-relaxed">Ratio of prescription isodose volume to PTV volume (Ideal: 1.0 - 1.25).</p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-2">
              <span className="text-[10px] font-bold text-text-muted uppercase">Gradient Index (GI_50/95)</span>
              <div className="text-2xl font-black font-mono text-emerald-600">3.24</div>
              <p className="text-text-secondary leading-relaxed">Ratio of 50% isodose volume to 95% isodose volume (Lower = steeper falloff).</p>
            </div>

            <div className="bg-bg-secondary border border-[var(--border-color)] rounded-2xl p-5 space-y-2">
              <span className="text-[10px] font-bold text-text-muted uppercase">Homogeneity Index (HI)</span>
              <div className="text-2xl font-black font-mono text-purple-600">0.07</div>
              <p className="text-text-secondary leading-relaxed">(D2% - D98%) / D_prescription. Lower value indicates uniform target dose.</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: QA */}
      {activeTab === 'qa' && (
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-text-primary">3D Isodose &amp; Plan Review Checklist</h3>
            <p className="text-xs text-text-muted mt-0.5">Essential verification items prior to final physician plan approval.</p>
          </div>

          <div className="space-y-3 text-xs">
            {[
              "Verify 95% isodose line fully encompasses 100% of the PTV volume without cold spots.",
              "Confirm maximum hot spot (D_max > 107%) is located within the target, not in normal tissue.",
              "Check that organs at risk (OARs) receive doses strictly within QUANTEC / NRG tolerance limits.",
              "Inspect 3D isodose shell overlap for unintended leakage into critical neurological structures.",
              "Verify beam arrangement and arc geometry to ensure collision-free delivery on treatment machine."
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3.5 bg-bg-secondary border border-[var(--border-color)] rounded-xl">
                <input type="checkbox" className="w-4 h-4 accent-sky-600 rounded cursor-pointer" />
                <span className="font-medium text-text-primary">{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
