import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  rotation: number;
  vRot: number;
}

const SPARKLE_COLORS = ['#D4AF37', '#FBBF24', '#F59E0B', '#FDE68A', '#EAB308'];
const SPARKLE_EVENT = 'trigger-micro-sparkles';

export function triggerMicroSparkles(event?: { clientX?: number; clientY?: number } | HTMLElement | null) {
  if (typeof window === 'undefined') return;
  let x = window.innerWidth / 2;
  let y = 100;

  if (event && 'clientX' in event && event.clientX !== undefined && event.clientY !== undefined) {
    x = event.clientX;
    y = event.clientY;
  } else if (event && event instanceof HTMLElement) {
    const rect = event.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  window.dispatchEvent(new CustomEvent(SPARKLE_EVENT, { detail: { x, y } }));
}

export const MicroSparklesCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let animationId: number | null = null;
    let width = 0;
    let height = 0;
    const particles: Particle[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.vx *= 0.96;
        p.alpha -= p.decay;
        p.rotation += p.vRot;

        if (p.alpha <= 0 || p.y > height + 24) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;

        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();

        const arm = p.size * 1.4;
        ctx.fillRect(-arm, -0.9, arm * 2, 1.8);
        ctx.fillRect(-0.9, -arm, 1.8, arm * 2);

        ctx.restore();
      }

      if (particles.length > 0) {
        animationId = requestAnimationFrame(render);
      } else {
        animationId = null;
      }
    };

    const handleTrigger = (e: Event) => {
      const customEvent = e as CustomEvent<{ x: number; y: number }>;
      const originX = customEvent.detail?.x ?? width / 2;
      const originY = customEvent.detail?.y ?? 120;

      // Cap active particles for smooth frame rates on rapid clicks
      if (particles.length > 140) {
        particles.splice(0, particles.length - 100);
      }

      for (let i = 0; i < 36; i++) {
        const angle = Math.PI * 2 * Math.random();
        const speed = 1.8 + Math.random() * 5.2;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.8,
          size: 2.5 + Math.random() * 3.8,
          color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
          alpha: 1,
          decay: 0.014 + Math.random() * 0.016,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.16,
        });
      }

      if (animationId === null) {
        animationId = requestAnimationFrame(render);
      }
    };

    window.addEventListener(SPARKLE_EVENT, handleTrigger as EventListener);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener(SPARKLE_EVENT, handleTrigger as EventListener);
      if (animationId !== null) {
        cancelAnimationFrame(animationId);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[9999] w-full h-full"
    />
  );
};

export default MicroSparklesCanvas;
