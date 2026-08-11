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

export function triggerMicroSparkles(event?: { clientX?: number; clientY?: number } | HTMLElement | null) {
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

  window.dispatchEvent(new CustomEvent('trigger-micro-sparkles', { detail: { x, y } }));
}

export const MicroSparklesCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let particles: Particle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const handleTrigger = (e: Event) => {
      const customEvent = e as CustomEvent<{ x: number; y: number }>;
      const originX = customEvent.detail?.x ?? window.innerWidth / 2;
      const originY = customEvent.detail?.y ?? 120;

      // Spawn 45 golden-amber particles
      const colors = ['#D4AF37', '#FBBF24', '#F59E0B', '#FDE68A', '#FFD700', '#fbbf24'];
      for (let i = 0; i < 45; i++) {
        const angle = (Math.PI * 2 * Math.random());
        const speed = 2 + Math.random() * 6;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2, // initial upward burst bias
          size: 3 + Math.random() * 5,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1.0,
          decay: 0.012 + Math.random() * 0.018,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.2
        });
      }
    };

    window.addEventListener('trigger-micro-sparkles', handleTrigger as EventListener);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (particles.length > 0) {
        ctx.save();
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.22; // gravity pulling downward
          p.vx *= 0.96; // air resistance
          p.alpha -= p.decay;
          p.rotation += p.vRot;

          if (p.alpha <= 0) {
            particles.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillStyle = p.color;
          ctx.shadowColor = '#F59E0B';
          ctx.shadowBlur = 8;

          // Draw star / sparkle shape or circle
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();

          // Add cross sparkle
          ctx.fillRect(-p.size * 1.5, -1, p.size * 3, 2);
          ctx.fillRect(-1, -p.size * 1.5, 2, p.size * 3);

          ctx.restore();
        }
        ctx.restore();
      }

      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('trigger-micro-sparkles', handleTrigger as EventListener);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="fixed inset-0 pointer-events-none z-[99999]" 
    />
  );
};

export default MicroSparklesCanvas;
