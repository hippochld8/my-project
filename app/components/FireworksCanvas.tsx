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

interface AmbientPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  phase: number;
  color: string;
  alpha: number;
}

interface FireworksCanvasProps {
  active: boolean;
  /** 0..1 scroll reveal progress */
  progressRef: React.MutableRefObject<number>;
  /** Normalized -1..1 tilt/pointer parallax offset */
  parallaxRef: React.MutableRefObject<{ x: number; y: number }>;
}

// Rich pastel-vivid firework palettes tuned to pop cleanly on a pink-cream background
const BURST_PALETTES: string[][] = [
  ["#e04f7b", "#f08ca8", "#e8a43b"], // Rose & Warm Gold
  ["#ec7063", "#f4a261", "#e9c46a"], // Coral & Apricot
  ["#9c6ade", "#d977b8", "#f3a6c8"], // Lilac & Blush
  ["#4ca8d8", "#6ec1e4", "#f09ab6"], // Sky & Pink
  ["#e05a82", "#f2a65a", "#63b79b", "#8d72d6"], // Festive Confetti
];

const PETAL_COLORS = ["#f6b8c8", "#fbd4df", "#f49fb6", "#f8e2d4", "#f2a8b8"];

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

    const ambientPetals: AmbientPetal[] = Array.from(
      { length: width < 640 ? 14 : 22 },
      () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: 0.15 + Math.random() * 0.35,
        vy: 0.35 + Math.random() * 0.5,
        size: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.025,
        phase: Math.random() * Math.PI * 2,
        color: pick(PETAL_COLORS),
        alpha: 0.35 + Math.random() * 0.35,
      })
    );

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];

    const spawnBurst = (x: number, y: number, palette: string[]) => {
      const isRing = Math.random() > 0.62;
      const count = width < 640 ? 36 : 52;

      for (let i = 0; i < count; i++) {
        const angle = isRing
          ? (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.08
          : Math.random() * Math.PI * 2;
        const speed = isRing
          ? 2.5 + Math.random() * 0.85
          : 1.0 + Math.random() * 3.4;
        const color = pick(palette);

        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          alpha: 0.92,
          decay: 0.012 + Math.random() * 0.011,
          size: 1.6 + Math.random() * 1.6,
          twinkle: Math.random() > 0.55,
          trail: [],
        });
      }

      if (sparks.length > 320) {
        sparks.splice(0, sparks.length - 320);
      }
    };

    const launchRocket = () => {
      const palette = pick(BURST_PALETTES);
      const startX = width * (0.12 + Math.random() * 0.76);
      const targetY = height * (0.12 + Math.random() * 0.38);
      const vx = (Math.random() - 0.5) * 1.1;
      const vy = -(7.2 + Math.random() * 2.5);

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

      // Soft sunlit Pink & Cream gradient sky
      ctx.globalCompositeOperation = "source-over";
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#fdf7f2");
      bgGrad.addColorStop(0.55, "#fcebf0");
      bgGrad.addColorStop(1, "#f6dce4");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Gentle drifting blush/cream petals across the entire page
      for (let i = 0; i < ambientPetals.length; i++) {
        const p = ambientPetals[i];
        if (!reducedMotion) {
          p.x += p.vx + Math.sin(elapsedSec * 1.2 + p.phase) * 0.3;
          p.y += p.vy;
          p.rot += p.vRot;
          if (p.y > height + 16 || p.x > width + 20) {
            p.y = -14;
            p.x = Math.random() * width;
          }
        }
        ctx.save();
        ctx.translate(p.x - px * 10, p.y - py * 8);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.54, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Celebratory colorful fireworks blooming in parallax as user scrolls down
      if (!reducedMotion && progress > 0.22) {
        if (!hasTriggeredIntroBurst && progress > 0.45) {
          hasTriggeredIntroBurst = true;
          spawnBurst(width * 0.24, height * 0.22, BURST_PALETTES[0]);
          spawnBurst(width * 0.76, height * 0.2, BURST_PALETTES[2]);
          lastLaunch = now;
        }

        const interval = width < 640 ? 980 : 780;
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

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 7) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.075;

        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          ctx.globalAlpha = ((t + 1) / r.trail.length) * 0.5 * progress;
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

        const flicker = p.twinkle && Math.random() > 0.72 ? 0.45 : 1;
        const effectiveAlpha = p.alpha * flicker * Math.min(1, progress * 1.4);

        if (p.trail.length > 1) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.85;
          ctx.lineCap = "round";
          ctx.globalAlpha = effectiveAlpha * 0.48;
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
