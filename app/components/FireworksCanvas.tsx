"use client";

import { useEffect, useRef } from "react";

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  palette: string[];
  trail: Array<{ x: number; y: number }>;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  decay: number;
  size: number;
  twinkle: boolean;
  trail: Array<{ x: number; y: number }>;
}

interface Flash {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

interface Star {
  xRatio: number;
  yRatio: number;
  r: number;
  phase: number;
  speed: number;
  depth: number;
}

interface FireworksCanvasProps {
  active: boolean;
  /** 0..1 scroll reveal progress */
  progressRef: React.MutableRefObject<number>;
  /** Normalized -1..1 tilt/pointer parallax offset */
  parallaxRef: React.MutableRefObject<{ x: number; y: number }>;
}

const BURST_PALETTES: string[][] = [
  ["#ff6b9d", "#ffd166", "#fff1c9"], // Rose & Gold
  ["#72efdd", "#4cc9f0", "#e0fbfc"], // Cyan & Ice
  ["#c77dff", "#ff7eb6", "#ffd6e7"], // Violet & Pink
  ["#ff9f68", "#ffcf56", "#ff5d8f"], // Sunset Coral
  ["#80ed99", "#56cfe1", "#ffd166"], // Mint & Gold
  ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#c77dff"], // Rainbow
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function FireworksCanvas({
  active,
  progressRef,
  parallaxRef,
}: FireworksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const stars: Star[] = Array.from({ length: 64 }, () => ({
      xRatio: Math.random(),
      yRatio: Math.random() * 0.92,
      r: 0.6 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 1.4,
      depth: 0.4 + Math.random() * 0.8,
    }));

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const flashes: Flash[] = [];

    const spawnBurst = (x: number, y: number, palette: string[]) => {
      const isRing = Math.random() > 0.65;
      const count = width < 640 ? 40 : 58;

      flashes.push({
        x,
        y,
        radius: 6,
        maxRadius: width < 640 ? 92 : 132,
        color: palette[0],
        alpha: 0.4,
      });

      for (let i = 0; i < count; i++) {
        const angle = isRing
          ? (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.08
          : Math.random() * Math.PI * 2;
        const speed = isRing
          ? 2.7 + Math.random() * 0.9
          : 1.0 + Math.random() * 3.7;
        const color = pick(palette);

        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.011,
          size: 1.4 + Math.random() * 1.6,
          twinkle: Math.random() > 0.55,
          trail: [],
        });
      }

      if (sparks.length > 340) {
        sparks.splice(0, sparks.length - 340);
      }
    };

    const launchRocket = () => {
      const palette = pick(BURST_PALETTES);
      const startX = width * (0.12 + Math.random() * 0.76);
      const targetY = height * (0.12 + Math.random() * 0.4);
      const vx = (Math.random() - 0.5) * 1.2;
      const vy = -(7.4 + Math.random() * 2.6);

      rockets.push({
        x: startX,
        y: height + 10,
        vx,
        vy,
        targetY,
        color: palette[0],
        palette,
        trail: [],
      });
    };

    let lastLaunch = 0;
    let hasTriggeredIntroBurst = false;
    let rafId = 0;

    const render = (now: number) => {
      const elapsedSec = now / 1000;
      const progress = Math.max(0, Math.min(1, progressRef.current));
      const px = parallaxRef.current.x;
      const py = parallaxRef.current.y;

      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#050508";
      ctx.fillRect(0, 0, width, height);

      // Subtle parallax night starfield
      const starScrollY = progress * 56;
      if (progress > 0.04) {
        const starVis = Math.min(1, (progress - 0.04) / 0.38);
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const twinkle =
            0.22 + (Math.sin(elapsedSec * s.speed + s.phase) + 1) * 0.34;
          const sx = s.xRatio * width - px * 18 * s.depth;
          const sy = s.yRatio * height - starScrollY * s.depth - py * 14 * s.depth;

          ctx.fillStyle = `rgba(244, 240, 232, ${(twinkle * starVis).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion && progress > 0.22) {
        if (!hasTriggeredIntroBurst && progress > 0.45) {
          hasTriggeredIntroBurst = true;
          spawnBurst(width * 0.24, height * 0.24, BURST_PALETTES[0]);
          spawnBurst(width * 0.76, height * 0.2, BURST_PALETTES[1]);
          lastLaunch = now;
        }

        const interval = width < 640 ? 960 : 760;
        if (now - lastLaunch > interval) {
          launchRocket();
          if (Math.random() > 0.68) {
            launchRocket();
          }
          lastLaunch = now;
        }
      }

      ctx.save();
      ctx.translate(-px * 16, -py * 12 - progress * 24);
      ctx.globalCompositeOperation = "lighter";

      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.radius += (f.maxRadius - f.radius) * 0.14;
        f.alpha *= 0.9;
        if (f.alpha < 0.015) {
          flashes.splice(i, 1);
          continue;
        }
        const grad = ctx.createRadialGradient(
          f.x,
          f.y,
          0,
          f.x,
          f.y,
          f.radius
        );
        grad.addColorStop(0, f.color);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = f.alpha * Math.min(1, progress * 1.4);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 7) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.075;

        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          ctx.globalAlpha = ((t + 1) / r.trail.length) * 0.65 * progress;
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        if (r.y <= r.targetY || r.vy >= -0.6) {
          spawnBurst(r.x, r.y, r.palette);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 5) p.trail.shift();

        p.vx *= 0.982;
        p.vy *= 0.982;
        p.vy += 0.042;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = p.twinkle && Math.random() > 0.72 ? 0.35 : 1;
        const effectiveAlpha = p.alpha * flicker * Math.min(1, progress * 1.5);

        if (p.trail.length > 1) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.85;
          ctx.lineCap = "round";
          ctx.globalAlpha = effectiveAlpha * 0.55;
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let t = 1; t < p.trail.length; t++) {
            ctx.lineTo(p.trail[t].x, p.trail[t].y);
          }
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }

        ctx.globalAlpha = effectiveAlpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [active, progressRef, parallaxRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
