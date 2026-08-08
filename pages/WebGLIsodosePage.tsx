import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Box, Sliders, Shield, RotateCcw, Activity, Layers, Eye } from 'lucide-react';
import * as THREE from 'three';
import KeyFactsSidebar, { KeyFactSection } from '../components/KeyFactsSidebar';
import { ExportButton, ClinicalReport } from '../src/components/ClinicalPDFExport';

const SIDEBAR_DATA: KeyFactSection[] = [
  {
    title: "WebGL 3D Isodose Renderer",
    emoji: "🌐",
    accent: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.1)",
    border: "rgba(56, 189, 248, 0.2)",
    rows: [
      { k: "95% Isodose", v: "Prescription coverage wrapper (Cyan wireframe/mesh)", mono: true },
      { k: "50% Isodose", v: "Intermediate dose gradient shell (Green)", mono: true },
      { k: "20% Isodose", v: "Low dose bath boundary (Orange/Red)", mono: true },
      { k: "Target GTV/PTV", v: "Central red core representing tumor volume", mono: false }
    ]
  }
];

export default function WebGLIsodosePage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [show95, setShow95] = useState(true);
  const [show50, setShow50] = useState(true);
  const [show20, setShow20] = useState(true);
  const [doseScale, setDoseScale] = useState<number>(1.0);

  useEffect(() => {
    if (!containerRef.current) return;
    const width = containerRef.current.clientWidth;
    const height = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(0, 3, 6);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);

    // Target GTV
    const gtvGeo = new THREE.SphereGeometry(0.8 * doseScale, 32, 32);
    const gtvMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.2 });
    const gtvMesh = new THREE.Mesh(gtvGeo, gtvMat);
    scene.add(gtvMesh);

    // 95% Isodose (Cyan)
    const iso95Geo = new THREE.SphereGeometry(1.3 * doseScale, 32, 32);
    const iso95Mat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4, wireframe: false });
    const iso95Mesh = new THREE.Mesh(iso95Geo, iso95Mat);
    if (show95) scene.add(iso95Mesh);

    // 50% Isodose (Emerald)
    const iso50Geo = new THREE.SphereGeometry(2.0 * doseScale, 32, 32);
    const iso50Mat = new THREE.MeshStandardMaterial({ color: 0x10b981, transparent: true, opacity: 0.25 });
    const iso50Mesh = new THREE.Mesh(iso50Geo, iso50Mat);
    if (show50) scene.add(iso50Mesh);

    // 20% Isodose (Amber)
    const iso20Geo = new THREE.SphereGeometry(3.0 * doseScale, 32, 32);
    const iso20Mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.15 });
    const iso20Mesh = new THREE.Mesh(iso20Geo, iso20Mat);
    if (show20) scene.add(iso20Mesh);

    let animationId: number;
    let angle = 0;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      angle += 0.005;
      camera.position.x = Math.sin(angle) * 6;
      camera.position.z = Math.cos(angle) * 6;
      camera.lookAt(0, 0, 0);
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
  }, [show95, show50, show20, doseScale]);

  const report: ClinicalReport = {
    title: "WebGL 3D Isodose Surface Renderer Report",
    toolName: "WebGLIsodoseRenderer",
    parameters: [
      { label: "Show 95% Isodose", value: show95 ? 'Visible (Cyan)' : 'Hidden' },
      { label: "Show 50% Isodose", value: show50 ? 'Visible (Emerald)' : 'Hidden' },
      { label: "Show 20% Isodose", value: show20 ? 'Visible (Amber)' : 'Hidden' },
      { label: "Dose Gradient Scale", value: `${doseScale}x` }
    ],
    results: [
      { label: "3D Spatial Visualization Status", value: 'ACTIVE (Real-time WebGL rendering)' }
    ],
    interpretation: `Interactive 3D isodose volume visualization rendered with active shells for 95%, 50%, and 20% dose levels surrounding the GTV target.`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <KeyFactsSidebar data={SIDEBAR_DATA} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onOpen={() => setIsSidebarOpen(true)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Box className="w-5 h-5 text-sky-600" />
            WebGL 3D Isodose Surface Renderer
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Interactive 3D visualization of 95%, 50%, and 20% isodose volumes wrapping around target structures
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton report={report} />
          <button onClick={() => { setShow95(true); setShow50(true); setShow20(true); setDoseScale(1.0); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-[var(--border-color)] rounded-lg text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-[var(--border-color)] rounded-2xl p-5 space-y-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-600" /> Layer Controls
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)]">
              <span className="font-medium text-text-primary flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-sky-500 inline-block"></span> 95% Isodose (Prescription)
              </span>
              <input type="checkbox" checked={show95} onChange={(e) => setShow95(e.target.checked)} className="accent-sky-600 cursor-pointer w-4 h-4" />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)]">
              <span className="font-medium text-text-primary flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span> 50% Isodose (Gradient)
              </span>
              <input type="checkbox" checked={show50} onChange={(e) => setShow50(e.target.checked)} className="accent-emerald-600 cursor-pointer w-4 h-4" />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-bg-secondary border border-[var(--border-color)]">
              <span className="font-medium text-text-primary flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span> 20% Isodose (Low Dose Bath)
              </span>
              <input type="checkbox" checked={show20} onChange={(e) => setShow20(e.target.checked)} className="accent-amber-600 cursor-pointer w-4 h-4" />
            </div>

            <div>
              <label className="font-medium text-text-primary block mb-1">Volume Scale: <span className="font-mono text-sky-600">{doseScale}x</span></label>
              <input type="range" min="0.6" max="1.6" step="0.1" value={doseScale} onChange={(e) => setDoseScale(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-sky-50 border border-sky-100 text-sky-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Eye className="w-4 h-4 text-sky-600" /> Rendering Active</div>
            <p className="text-[11px] text-sky-850">Real-time Three.js spatial mesh rotation active.</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-bg-primary border border-[var(--border-color)] rounded-2xl p-6 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-600" /> 3D Dose Distribution Viewport
          </h3>
          <div ref={containerRef} className="w-full h-[400px] rounded-xl overflow-hidden border border-[var(--border-color)] shadow-inner" />
        </div>
      </div>
    </div>
  );
}
