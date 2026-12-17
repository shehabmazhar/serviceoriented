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
      'rgba(14, 165, 233, 0.58)', // BF3 Cold Steel Blue
      'rgba(249, 115, 22, 0.56)', // BF3 Ember Flare Orange
      'rgba(56, 189, 248, 0.45)', // Frost Tactical Cyan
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
            const alpha = (1 - dist / 150) * 0.24;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(14, 165, 233, ${alpha.toFixed(3)})`;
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
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#EEF4FA] via-[#E3EEF8] to-[#FFF4EB]"
    >
      {/* Flowing Battlefield 3 Cold Steel & Ember Orbs */}
      <div className="animate-aurora-a absolute -left-24 -top-24 h-[540px] w-[540px] rounded-full bg-gradient-to-br from-sky-500/30 via-blue-400/20 to-transparent blur-3xl" />
      <div className="animate-aurora-b absolute -right-24 top-1/4 h-[580px] w-[580px] rounded-full bg-gradient-to-bl from-orange-400/30 via-amber-300/20 to-transparent blur-3xl" />
      <div className="animate-aurora-c absolute -bottom-32 left-1/3 h-[520px] w-[520px] rounded-full bg-gradient-to-tr from-cyan-400/25 via-sky-300/20 to-transparent blur-3xl" />

      {/* Interactive Constellation Particles Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
