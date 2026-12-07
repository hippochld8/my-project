"use client";

import { useEffect, useRef } from "react";
import type { TimeOfDay } from "../config";

interface Star {
  x: number;
  y: number;
  size: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  depth: number;
  warm: boolean;
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  pulseSpeed: number;
  driftPhase: number;
  depth: number;
  hue: "cream" | "amber" | "gold";
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

interface MorningPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  phase: number;
  alpha: number;
  warm: boolean;
}

interface FireworksCanvasProps {
  active: boolean;
  timeOfDay: TimeOfDay;
  /** 0..1 scroll reveal progress */
  progressRef: React.MutableRefObject<number>;
  /** Normalized -1..1 tilt/pointer parallax offset */
  parallaxRef: React.MutableRefObject<{ x: number; y: number }>;
}

const FIREFLY_COLORS: Record<Firefly["hue"], [number, number, number]> = {
  cream: [255, 241, 204],
  amber: [248, 212, 134],
  gold: [242, 194, 112],
};

export default function FireworksCanvas({
  active,
  timeOfDay,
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

    const starCount =
      timeOfDay === "night"
        ? width < 640
          ? 44
          : 68
        : timeOfDay === "afternoon"
          ? width < 640
            ? 18
            : 28
          : 0;

    const stars: Star[] = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * (timeOfDay === "afternoon" ? height * 0.55 : height),
      size: 0.7 + Math.random() * 1.4,
      baseAlpha:
        timeOfDay === "afternoon"
          ? 0.12 + Math.random() * 0.24
          : 0.16 + Math.random() * 0.42,
      twinkleSpeed: 0.45 + Math.random() * 1.15,
      phase: Math.random() * Math.PI * 2,
      depth: 0.3 + Math.random() * 0.7,
      warm: Math.random() > 0.42,
    }));

    const hues: Firefly["hue"][] = ["cream", "amber", "gold"];
    const fireflyCount =
      timeOfDay === "morning"
        ? width < 640
          ? 14
          : 22
        : width < 640
          ? 20
          : 32;

    const fireflies: Firefly[] = Array.from({ length: fireflyCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.14 - Math.random() * 0.24,
      radius: 1.5 + Math.random() * 2.1,
      phase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.75 + Math.random() * 1.1,
      driftPhase: Math.random() * Math.PI * 2,
      depth: 0.45 + Math.random() * 0.85,
      hue: hues[i % hues.length],
    }));

    const morningPetals: MorningPetal[] =
      timeOfDay === "morning"
        ? Array.from({ length: width < 640 ? 12 : 18 }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: 0.18 + Math.random() * 0.32,
            vy: 0.24 + Math.random() * 0.38,
            size: 3.5 + Math.random() * 3.5,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.02,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.28 + Math.random() * 0.32,
            warm: Math.random() > 0.4,
          }))
        : [];

    const shootingStars: ShootingStar[] = [];
    let nextShootAt = performance.now() + 2600;

    const spawnShootingStar = () => {
      const fromRight = Math.random() > 0.35;
      const startX = fromRight
        ? width * (0.45 + Math.random() * 0.5)
        : width * (0.05 + Math.random() * 0.45);
      const startY = height * (0.05 + Math.random() * 0.34);
      const speed = 4.6 + Math.random() * 2.4;
      const angle = fromRight
        ? Math.PI * (0.76 + Math.random() * 0.08)
        : Math.PI * (0.16 + Math.random() * 0.08);

      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 62 + Math.random() * 48,
        life: 0,
        maxLife: 54 + Math.random() * 26,
      });
    };

    let rafId = 0;

    const render = (now: number) => {
      const elapsedSec = now / 1000;
      const progress = Math.max(0, Math.min(1, progressRef.current));
      const px = parallaxRef.current.x;
      const py = parallaxRef.current.y;

      ctx.globalCompositeOperation = "source-over";
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);

      if (timeOfDay === "morning") {
        // Soft sunlit morning blue-cream sky
        bgGrad.addColorStop(0, "#cfe4f6");
        bgGrad.addColorStop(0.54, "#e7f1fa");
        bgGrad.addColorStop(1, "#fbf4e8");
      } else if (timeOfDay === "afternoon") {
        // Cozy golden-hour dusk twilight sky
        bgGrad.addColorStop(0, "#241e33");
        bgGrad.addColorStop(0.5, "#4a374e");
        bgGrad.addColorStop(1, "#845861");
      } else {
        // Calm Midnight Navy-Slate night sky
        bgGrad.addColorStop(0, "#0f1523");
        bgGrad.addColorStop(0.52, "#161d2e");
        bgGrad.addColorStop(1, "#1e2436");
      }

      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft ambient sun / sunset / moonlight aura
      if (timeOfDay === "morning") {
        const sunX = width * 0.76 - px * 16;
        const sunY = height * (0.16 - progress * 0.04) - py * 12;
        const sunGrad = ctx.createRadialGradient(
          sunX,
          sunY,
          8,
          sunX,
          sunY,
          Math.max(width, height) * 0.56
        );
        sunGrad.addColorStop(0, "rgba(255, 246, 214, 0.72)");
        sunGrad.addColorStop(0.38, "rgba(253, 232, 184, 0.24)");
        sunGrad.addColorStop(1, "rgba(251, 244, 232, 0)");
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, width, height);
      } else if (timeOfDay === "afternoon") {
        const duskX = width * 0.5 - px * 16;
        const duskY = height * (0.78 - progress * 0.08) - py * 10;
        const duskGrad = ctx.createRadialGradient(
          duskX,
          duskY,
          12,
          duskX,
          duskY,
          Math.max(width, height) * 0.68
        );
        duskGrad.addColorStop(0, "rgba(248, 186, 134, 0.28)");
        duskGrad.addColorStop(0.45, "rgba(218, 136, 122, 0.12)");
        duskGrad.addColorStop(1, "rgba(36, 30, 51, 0)");
        ctx.fillStyle = duskGrad;
        ctx.fillRect(0, 0, width, height);
      } else {
        const moonGrad = ctx.createRadialGradient(
          width * 0.5 - px * 14,
          height * (0.34 + progress * 0.16) - py * 10,
          12,
          width * 0.5 - px * 14,
          height * (0.34 + progress * 0.16) - py * 10,
          Math.max(width, height) * 0.58
        );
        moonGrad.addColorStop(0, "rgba(245, 213, 153, 0.065)");
        moonGrad.addColorStop(0.5, "rgba(167, 154, 214, 0.03)");
        moonGrad.addColorStop(1, "rgba(18, 24, 38, 0)");
        ctx.fillStyle = moonGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Quiet stars (night + faint upper-sky stars at dusk)
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = reducedMotion
          ? 0.8
          : 0.55 + 0.45 * Math.sin(elapsedSec * s.twinkleSpeed + s.phase);
        const sx = s.x - px * 8 * s.depth;
        const sy =
          ((s.y - progress * 28 * s.depth) % height + height) % height -
          py * 6 * s.depth;

        ctx.fillStyle = s.warm
          ? `rgba(248, 238, 220, ${(s.baseAlpha * twinkle).toFixed(3)})`
          : `rgba(216, 226, 248, ${(s.baseAlpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Morning drifting breeze petals
      if (timeOfDay === "morning") {
        for (let i = 0; i < morningPetals.length; i++) {
          const p = morningPetals[i];
          if (!reducedMotion) {
            p.x += p.vx + Math.sin(elapsedSec * 1.0 + p.phase) * 0.25;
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
          ctx.fillStyle = p.warm
            ? `rgba(255, 250, 238, ${p.alpha.toFixed(3)})`
            : `rgba(214, 200, 238, ${(p.alpha * 0.85).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Occasional slow shooting stars (night only)
      if (timeOfDay === "night" && !reducedMotion && now >= nextShootAt) {
        spawnShootingStar();
        nextShootAt = now + 3800 + Math.random() * 4400;
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const st = shootingStars[i];
        st.life += 1;
        st.x += st.vx;
        st.y += st.vy;

        const t = st.life / st.maxLife;
        if (t >= 1) {
          shootingStars.splice(i, 1);
          continue;
        }

        const env = t < 0.2 ? t / 0.2 : Math.pow(1 - (t - 0.2) / 0.8, 1.5);
        const alpha = env * 0.72;
        const speed = Math.hypot(st.vx, st.vy) || 1;
        const tailX = st.x - (st.vx / speed) * st.length;
        const tailY = st.y - (st.vy / speed) * st.length;

        const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 245, 224, ${alpha.toFixed(3)})`);
        grad.addColorStop(
          0.35,
          `rgba(245, 213, 153, ${(alpha * 0.45).toFixed(3)})`
        );
        grad.addColorStop(1, "rgba(245, 213, 153, 0)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.fillStyle = `rgba(255, 248, 232, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Warm drifting fireflies (night & dusk) / sunlit pollen motes (morning)
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        if (!reducedMotion) {
          f.x += f.vx + Math.sin(elapsedSec * 0.65 + f.driftPhase) * 0.24;
          f.y += f.vy + Math.cos(elapsedSec * 0.5 + f.phase) * 0.12;

          if (f.y < -20) {
            f.y = height + 18;
            f.x = Math.random() * width;
          }
          if (f.x < -20) f.x = width + 18;
          if (f.x > width + 20) f.x = -18;
        }

        const pulse = reducedMotion
          ? 0.65
          : 0.22 +
            0.78 * (0.5 + 0.5 * Math.sin(elapsedSec * f.pulseSpeed + f.phase));

        const fx = f.x - px * 16 * f.depth;
        const fy = f.y - py * 12 * f.depth - progress * 24 * f.depth;
        const [r, g, b] = FIREFLY_COLORS[f.hue];
        const intensity = timeOfDay === "morning" ? 0.55 : 1;
        const glowRadius = f.radius * (5.2 + pulse * 2.4);

        const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, glowRadius);
        glow.addColorStop(
          0,
          `rgba(${r}, ${g}, ${b}, ${(0.42 * pulse * intensity).toFixed(3)})`
        );
        glow.addColorStop(
          0.45,
          `rgba(${r}, ${g}, ${b}, ${(0.14 * pulse * intensity).toFixed(3)})`
        );
        glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(fx, fy, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle =
          timeOfDay === "morning"
            ? `rgba(255, 250, 232, ${(0.68 * pulse).toFixed(3)})`
            : `rgba(255, 250, 234, ${(0.82 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, f.radius * 0.78, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [active, timeOfDay, progressRef, parallaxRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
