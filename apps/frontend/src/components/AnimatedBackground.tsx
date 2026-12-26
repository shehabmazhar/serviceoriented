'use client';

import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
}

export function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const palette = [
      'rgba(58, 87, 135, 0.28)',  // Calm Nordic Steel Blue
      'rgba(100, 116, 139, 0.26)', // Soft Cool Slate
      'rgba(161, 148, 130, 0.28)', // Warm Stone Sand
    ];

    const count = Math.min(58, Math.max(28, Math.floor((width * height) / 25000)));
    const particles: Particle[] = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.7,
      vy: (Math.random() - 0.5) * 0.7,
      r: 1.8 + Math.random() * 2.5,
      color: palette[idx % palette.length],
    }));

    const mouse = { x: -9999, y: -9999 };
    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('resize', onResize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        const dxm = p.x - mouse.x;
        const dym = p.y - mouse.y;
        const distMouse = Math.hypot(dxm, dym);
        if (distMouse > 0 && distMouse < 135) {
          p.x += (dxm / distMouse) * 0.85;
          p.y += (dym / distMouse) * 0.85;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < 150) {
            const alpha = (1 - dist / 150) * 0.14;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(79, 112, 163, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{
        backgroundImage:
          'linear-gradient(135deg, var(--store-bg) 0%, var(--store-bg-2) 52%, var(--store-bg-3) 100%)',
      }}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-300"
    >
      {/* Flowing Soft Eye-Comfort Mist Orbs (Zero-Glare) */}
      <div className="animate-aurora-a absolute -left-24 -top-24 h-[540px] w-[540px] rounded-full bg-gradient-to-br from-brand-300/30 via-slate-400/15 to-transparent blur-3xl dark:from-brand-500/15 dark:via-slate-700/15" />
      <div className="animate-aurora-b absolute -right-24 top-1/4 h-[580px] w-[580px] rounded-full bg-gradient-to-bl from-slate-400/25 via-brand-200/20 to-transparent blur-3xl dark:from-brand-400/10 dark:via-slate-800/20" />
      <div className="animate-aurora-c absolute -bottom-32 left-1/3 h-[520px] w-[520px] rounded-full bg-gradient-to-tr from-brand-200/25 via-slate-400/15 to-transparent blur-3xl dark:from-brand-600/15 dark:via-slate-800/15" />

      {/* Interactive Constellation Particles Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
