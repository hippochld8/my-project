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

interface CityBokeh {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  pulseSpeed: number;
  depth: number;
  color: [number, number, number];
}

interface LightStreak {
  x: number;
  y: number;
  speed: number;
  length: number;
  alpha: number;
  width: number;
  color: [number, number, number];
}

interface FireworksCanvasProps {
  active: boolean;
  timeOfDay: TimeOfDay;
  /** 0..1 scroll reveal progress */
  progressRef: React.MutableRefObject<number>;
  /** Normalized -1..1 tilt/pointer parallax offset */
  parallaxRef: React.MutableRefObject<{ x: number; y: number }>;
}

const NIGHT_BOKEH_COLORS: Array<[number, number, number]> = [
  [255, 184, 96], // Warm streetlamp amber
  [255, 126, 108], // Sunset taillight coral
  [112, 182, 255], // Cool highway cobalt-sky
  [255, 224, 168], // Soft headlight cream
];

const SUNSET_BOKEH_COLORS: Array<[number, number, number]> = [
  [255, 198, 132], // Golden hour amber
  [255, 146, 118], // Sunset coral
  [255, 234, 196], // Warm horizon cream
  [168, 184, 244], // Twilight periwinkle
];

const MORNING_BOKEH_COLORS: Array<[number, number, number]> = [
  [255, 244, 214], // Sunlit cream
  [255, 192, 146], // Soft coastal peach
  [158, 208, 252], // Crisp sky blue
];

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
      y: Math.random() * (timeOfDay === "afternoon" ? height * 0.45 : height),
      size: 0.7 + Math.random() * 1.35,
      baseAlpha:
        timeOfDay === "afternoon"
          ? 0.14 + Math.random() * 0.24
          : 0.18 + Math.random() * 0.42,
      twinkleSpeed: 0.5 + Math.random() * 1.15,
      phase: Math.random() * Math.PI * 2,
      depth: 0.3 + Math.random() * 0.7,
      warm: Math.random() > 0.45,
    }));

    const bokehPalette =
      timeOfDay === "morning"
        ? MORNING_BOKEH_COLORS
        : timeOfDay === "afternoon"
          ? SUNSET_BOKEH_COLORS
          : NIGHT_BOKEH_COLORS;

    // Soft drifting city-light / coastal bokeh orbs (Joyride window-view vibe)
    const bokehCount = width < 640 ? 16 : 26;
    const bokehOrbs: CityBokeh[] = Array.from({ length: bokehCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: -0.35 - Math.random() * 0.55,
      vy: (Math.random() - 0.5) * 0.14,
      radius: 10 + Math.random() * 24,
      phase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.55 + Math.random() * 0.8,
      depth: 0.4 + Math.random() * 0.9,
      color: bokehPalette[i % bokehPalette.length],
    }));

    // Subtle horizontal/angled cruising light streaks ("driving so fast")
    const streakCount = width < 640 ? 7 : 12;
    const streaks: LightStreak[] = Array.from({ length: streakCount }, (_, i) => ({
      x: Math.random() * width,
      y: height * (0.12 + Math.random() * 0.78),
      speed: 1.6 + Math.random() * 2.4,
      length: 55 + Math.random() * 95,
      alpha: timeOfDay === "morning" ? 0.16 + Math.random() * 0.14 : 0.12 + Math.random() * 0.18,
      width: 1 + Math.random() * 1.2,
      color: bokehPalette[i % bokehPalette.length],
    }));

    let rafId = 0;

    const render = (now: number) => {
      const elapsedSec = now / 1000;
      const progress = Math.max(0, Math.min(1, progressRef.current));
      const px = parallaxRef.current.x;
      const py = parallaxRef.current.y;

      ctx.globalCompositeOperation = "source-over";
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);

      if (timeOfDay === "morning") {
        // Crisp Coastal Highway Morning Sky
        bgGrad.addColorStop(0, "#c2dff6");
        bgGrad.addColorStop(0.55, "#e2effa");
        bgGrad.addColorStop(1, "#f7ece2");
      } else if (timeOfDay === "afternoon") {
        // Golden Highway Sunset Cruise
        bgGrad.addColorStop(0, "#1c1a36");
        bgGrad.addColorStop(0.48, "#4b2e52");
        bgGrad.addColorStop(0.82, "#9c4d5b");
        bgGrad.addColorStop(1, "#cc715b");
      } else {
        // Midnight Highway Joyride (deep electric midnight-cobalt)
        bgGrad.addColorStop(0, "#080d1a");
        bgGrad.addColorStop(0.52, "#0f1933");
        bgGrad.addColorStop(1, "#182445");
      }

      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Ambient horizon glow (coastal sun / sunset glow / midnight city horizon)
      if (timeOfDay === "morning") {
        const sunX = width * 0.78 - px * 16;
        const sunY = height * 0.2 - py * 12;
        const sunGrad = ctx.createRadialGradient(
          sunX,
          sunY,
          8,
          sunX,
          sunY,
          Math.max(width, height) * 0.54
        );
        sunGrad.addColorStop(0, "rgba(255, 245, 220, 0.72)");
        sunGrad.addColorStop(0.45, "rgba(255, 214, 178, 0.22)");
        sunGrad.addColorStop(1, "rgba(247, 236, 226, 0)");
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, width, height);
      } else if (timeOfDay === "afternoon") {
        const glowX = width * 0.5 - px * 18;
        const glowY = height * (0.86 - progress * 0.08) - py * 10;
        const duskGrad = ctx.createRadialGradient(
          glowX,
          glowY,
          12,
          glowX,
          glowY,
          Math.max(width, height) * 0.7
        );
        duskGrad.addColorStop(0, "rgba(255, 178, 114, 0.34)");
        duskGrad.addColorStop(0.45, "rgba(232, 114, 108, 0.14)");
        duskGrad.addColorStop(1, "rgba(28, 26, 54, 0)");
        ctx.fillStyle = duskGrad;
        ctx.fillRect(0, 0, width, height);
      } else {
        const cityGlowX = width * 0.5 - px * 16;
        const cityGlowY = height * (0.76 - progress * 0.1) - py * 10;
        const nightGlow = ctx.createRadialGradient(
          cityGlowX,
          cityGlowY,
          12,
          cityGlowX,
          cityGlowY,
          Math.max(width, height) * 0.65
        );
        nightGlow.addColorStop(0, "rgba(255, 152, 106, 0.11)");
        nightGlow.addColorStop(0.42, "rgba(96, 152, 245, 0.07)");
        nightGlow.addColorStop(1, "rgba(8, 13, 26, 0)");
        ctx.fillStyle = nightGlow;
        ctx.fillRect(0, 0, width, height);
      }

      // Stars (night & upper twilight sky)
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = reducedMotion
          ? 0.8
          : 0.55 + 0.45 * Math.sin(elapsedSec * s.twinkleSpeed + s.phase);
        const sx = s.x - px * 8 * s.depth;
        const sy =
          ((s.y - progress * 24 * s.depth) % height + height) % height -
          py * 6 * s.depth;

        ctx.fillStyle = s.warm
          ? `rgba(255, 240, 218, ${(s.baseAlpha * twinkle).toFixed(3)})`
          : `rgba(196, 222, 255, ${(s.baseAlpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gliding light streaks (subtle motion-cruising feel)
      for (let i = 0; i < streaks.length; i++) {
        const st = streaks[i];
        if (!reducedMotion) {
          st.x -= st.speed;
          if (st.x + st.length < -20) {
            st.x = width + 40 + Math.random() * 120;
            st.y = height * (0.1 + Math.random() * 0.82);
          }
        }
        const [r, g, b] = st.color;
        const sy = st.y - py * 10 - progress * 18;
        const grad = ctx.createLinearGradient(st.x, sy, st.x + st.length, sy);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, ${st.alpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = st.width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(st.x, sy);
        ctx.lineTo(st.x + st.length, sy);
        ctx.stroke();
      }

      // Soft out-of-focus city / sunset bokeh orbs gliding past
      for (let i = 0; i < bokehOrbs.length; i++) {
        const b = bokehOrbs[i];
        if (!reducedMotion) {
          b.x += b.vx * b.depth;
          b.y += b.vy + Math.sin(elapsedSec * 0.5 + b.phase) * 0.14;
          if (b.x < -b.radius * 2) {
            b.x = width + b.radius * 2;
            b.y = Math.random() * height;
          }
          if (b.y < -b.radius * 2) b.y = height + b.radius * 2;
          if (b.y > height + b.radius * 2) b.y = -b.radius * 2;
        }

        const pulse = reducedMotion
          ? 0.7
          : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsedSec * b.pulseSpeed + b.phase));

        const bx = b.x - px * 18 * b.depth;
        const by = b.y - py * 12 * b.depth - progress * 22 * b.depth;
        const [r, g, bl] = b.color;
        const peakAlpha =
          (timeOfDay === "morning" ? 0.18 : 0.16) * pulse;

        const orbGrad = ctx.createRadialGradient(bx, by, 0, bx, by, b.radius);
        orbGrad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${peakAlpha.toFixed(3)})`);
        orbGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${bl}, ${(peakAlpha * 0.45).toFixed(3)})`);
        orbGrad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);

        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(bx, by, b.radius, 0, Math.PI * 2);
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
