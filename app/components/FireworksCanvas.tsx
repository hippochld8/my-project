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

interface LightMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  pulseSpeed: number;
  driftPhase: number;
  depth: number;
  hue: "butter" | "amber" | "sage";
}

interface FloatingLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  phase: number;
  alpha: number;
  isYellow: boolean;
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

interface FireworksCanvasProps {
  active: boolean;
  timeOfDay: TimeOfDay;
  /** 0..1 scroll reveal progress */
  progressRef: React.MutableRefObject<number>;
  /** Normalized -1..1 tilt/pointer parallax offset */
  parallaxRef: React.MutableRefObject<{ x: number; y: number }>;
}

const MOTE_COLORS: Record<LightMote["hue"], [number, number, number]> = {
  butter: [255, 236, 176],
  amber: [244, 198, 102],
  sage: [198, 224, 186],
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

    const starCount = timeOfDay === "night" ? (width < 640 ? 40 : 62) : 0;
    const stars: Star[] = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 0.7 + Math.random() * 1.35,
      baseAlpha: 0.16 + Math.random() * 0.4,
      twinkleSpeed: 0.45 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      depth: 0.3 + Math.random() * 0.7,
      warm: Math.random() > 0.35,
    }));

    const hues: LightMote["hue"][] = ["butter", "amber", "sage"];
    const moteCount =
      timeOfDay === "night"
        ? width < 640
          ? 22
          : 34
        : width < 640
          ? 16
          : 26;

    const motes: LightMote[] = Array.from({ length: moteCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.24,
      vy: -0.14 - Math.random() * 0.22,
      radius: 1.5 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.7 + Math.random() * 1.05,
      driftPhase: Math.random() * Math.PI * 2,
      depth: 0.45 + Math.random() * 0.85,
      hue: hues[i % hues.length],
    }));

    const leafCount = timeOfDay === "night" ? 0 : width < 640 ? 12 : 20;
    const leaves: FloatingLeaf[] = Array.from({ length: leafCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0.18 + Math.random() * 0.32,
      vy: 0.22 + Math.random() * 0.34,
      size: 4 + Math.random() * 3.8,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.022,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.24 + Math.random() * 0.26,
      isYellow: Math.random() > 0.58,
    }));

    const shootingStars: ShootingStar[] = [];
    let nextShootAt = performance.now() + 3000;

    const spawnShootingStar = () => {
      const fromRight = Math.random() > 0.35;
      const startX = fromRight
        ? width * (0.45 + Math.random() * 0.5)
        : width * (0.05 + Math.random() * 0.45);
      const startY = height * (0.05 + Math.random() * 0.34);
      const speed = 4.4 + Math.random() * 2.2;
      const angle = fromRight
        ? Math.PI * (0.76 + Math.random() * 0.08)
        : Math.PI * (0.16 + Math.random() * 0.08);

      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 58 + Math.random() * 44,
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
        // Fresh Sage Matcha & Butter Cream morning sky
        bgGrad.addColorStop(0, "#dfeadb");
        bgGrad.addColorStop(0.52, "#edf3e8");
        bgGrad.addColorStop(1, "#faf5e6");
      } else if (timeOfDay === "afternoon") {
        // Warm Honey Butter & Soft Terracotta afternoon cafe glow
        bgGrad.addColorStop(0, "#efe1c4");
        bgGrad.addColorStop(0.52, "#f6ebd4");
        bgGrad.addColorStop(1, "#e7d3b4");
      } else {
        // Deep Forest Pine & Warm Butter night sky
        bgGrad.addColorStop(0, "#0f1916");
        bgGrad.addColorStop(0.52, "#16241f");
        bgGrad.addColorStop(1, "#1e3028");
      }

      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Diagonal soft sunbeams in morning & afternoon
      if (timeOfDay !== "night") {
        const beamAlpha = timeOfDay === "morning" ? 0.24 : 0.3;
        const beamColor =
          timeOfDay === "morning" ? "255, 250, 232" : "255, 236, 190";
        const sway = reducedMotion ? 0 : Math.sin(elapsedSec * 0.35) * 18;

        for (let b = 0; b < 3; b++) {
          const originX = width * (0.2 + b * 0.32) - px * 22 + sway;
          const beamWidth = Math.max(110, width * 0.18);
          const grad = ctx.createLinearGradient(
            originX,
            0,
            originX - height * 0.28,
            height * 0.92
          );
          grad.addColorStop(0, `rgba(${beamColor}, ${beamAlpha})`);
          grad.addColorStop(0.65, `rgba(${beamColor}, ${(beamAlpha * 0.3).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${beamColor}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(originX - beamWidth * 0.4, 0);
          ctx.lineTo(originX + beamWidth * 0.5, 0);
          ctx.lineTo(originX - height * 0.22 + beamWidth * 0.9, height);
          ctx.lineTo(originX - height * 0.34 - beamWidth * 0.3, height);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // Soft warm butter-lantern glow in night mode
        const glowX = width * 0.5 - px * 14;
        const glowY = height * (0.36 + progress * 0.14) - py * 10;
        const nightGlow = ctx.createRadialGradient(
          glowX,
          glowY,
          12,
          glowX,
          glowY,
          Math.max(width, height) * 0.58
        );
        nightGlow.addColorStop(0, "rgba(244, 212, 134, 0.08)");
        nightGlow.addColorStop(0.5, "rgba(132, 174, 146, 0.04)");
        nightGlow.addColorStop(1, "rgba(15, 25, 22, 0)");
        ctx.fillStyle = nightGlow;
        ctx.fillRect(0, 0, width, height);
      }

      // Quiet stars (night)
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = reducedMotion
          ? 0.8
          : 0.55 + 0.45 * Math.sin(elapsedSec * s.twinkleSpeed + s.phase);
        const sx = s.x - px * 8 * s.depth;
        const sy =
          ((s.y - progress * 26 * s.depth) % height + height) % height -
          py * 6 * s.depth;

        ctx.fillStyle = s.warm
          ? `rgba(252, 242, 214, ${(s.baseAlpha * twinkle).toFixed(3)})`
          : `rgba(218, 238, 226, ${(s.baseAlpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating sage leaves & tiny yellow petals (morning & afternoon)
      for (let i = 0; i < leaves.length; i++) {
        const lf = leaves[i];
        if (!reducedMotion) {
          lf.x += lf.vx + Math.sin(elapsedSec * 0.95 + lf.phase) * 0.28;
          lf.y += lf.vy;
          lf.rot += lf.vRot;
          if (lf.y > height + 16 || lf.x > width + 20) {
            lf.y = -14;
            lf.x = Math.random() * width;
          }
        }

        ctx.save();
        ctx.translate(lf.x - px * 12, lf.y - py * 8);
        ctx.rotate(lf.rot);
        ctx.fillStyle = lf.isYellow
          ? `rgba(244, 200, 82, ${lf.alpha.toFixed(3)})`
          : `rgba(132, 168, 128, ${lf.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, lf.size, lf.size * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Occasional shooting stars (night)
      if (timeOfDay === "night" && !reducedMotion && now >= nextShootAt) {
        spawnShootingStar();
        nextShootAt = now + 4000 + Math.random() * 4400;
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
        const alpha = env * 0.68;
        const speed = Math.hypot(st.vx, st.vy) || 1;
        const tailX = st.x - (st.vx / speed) * st.length;
        const tailY = st.y - (st.vy / speed) * st.length;

        const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 246, 218, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.4, `rgba(242, 204, 118, ${(alpha * 0.42).toFixed(3)})`);
        grad.addColorStop(1, "rgba(242, 204, 118, 0)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }

      // Warm floating light motes / fireflies
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (!reducedMotion) {
          m.x += m.vx + Math.sin(elapsedSec * 0.65 + m.driftPhase) * 0.24;
          m.y += m.vy + Math.cos(elapsedSec * 0.5 + m.phase) * 0.12;
          if (m.y < -20) {
            m.y = height + 18;
            m.x = Math.random() * width;
          }
          if (m.x < -20) m.x = width + 18;
          if (m.x > width + 20) m.x = -18;
        }

        const pulse = reducedMotion
          ? 0.65
          : 0.24 +
            0.76 * (0.5 + 0.5 * Math.sin(elapsedSec * m.pulseSpeed + m.phase));

        const fx = m.x - px * 16 * m.depth;
        const fy = m.y - py * 12 * m.depth - progress * 24 * m.depth;
        const [r, g, b] = MOTE_COLORS[m.hue];
        const intensity = timeOfDay === "night" ? 1 : 0.65;
        const glowRadius = m.radius * (4.8 + pulse * 2.2);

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

        ctx.fillStyle = `rgba(255, 250, 232, ${(0.76 * pulse * intensity).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, m.radius * 0.72, 0, Math.PI * 2);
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
