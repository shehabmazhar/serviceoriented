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
      'rgba(45, 118, 110, 0.32)', // Calm Pine Teal
      'rgba(90, 132, 162, 0.30)', // Soft Mist Blue
      'rgba(148, 163, 184, 0.35)', // Gentle Cool Slate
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
            ctx.strokeStyle = `rgba(71, 125, 120, ${alpha.toFixed(3)})`;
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
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#F6F8F7] via-[#EEF3F2] to-[#F3F6FA] dark:from-[#0C141D] dark:via-[#101B26] dark:to-[#0E1A22]"
    >
      {/* Flowing Soft Mist Orbs (Eye-Comfortable) */}
      <div className="animate-aurora-a absolute -left-24 -top-24 h-[540px] w-[540px] rounded-full bg-gradient-to-br from-teal-200/30 via-emerald-100/20 to-transparent blur-3xl dark:from-teal-500/15 dark:via-emerald-500/10" />
      <div className="animate-aurora-b absolute -right-24 top-1/4 h-[580px] w-[580px] rounded-full bg-gradient-to-bl from-slate-200/40 via-sky-100/25 to-transparent blur-3xl dark:from-sky-500/15 dark:via-slate-700/20" />
      <div className="animate-aurora-c absolute -bottom-32 left-1/3 h-[520px] w-[520px] rounded-full bg-gradient-to-tr from-teal-100/25 via-slate-200/20 to-transparent blur-3xl dark:from-teal-600/15 dark:via-slate-800/15" />

      {/* Interactive Constellation Particles Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
