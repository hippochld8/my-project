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
  depth: number;
  color: [number, number, number];
}

interface TapSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: [number, number, number];
}

interface TapRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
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
  [255, 174, 132], // Soft coastal peach
  [124, 186, 252], // Crisp sky blue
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
          ? 48
          : 78
        : timeOfDay === "afternoon"
          ? width < 640
            ? 20
            : 32
          : 0;

    const stars: Star[] = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * (timeOfDay === "afternoon" ? height * 0.48 : height),
      size: 0.7 + Math.random() * 1.4,
      baseAlpha:
        timeOfDay === "afternoon"
          ? 0.14 + Math.random() * 0.26
          : 0.18 + Math.random() * 0.46,
      twinkleSpeed: 0.5 + Math.random() * 1.15,
      phase: Math.random() * Math.PI * 2,
      depth: 0.22 + Math.random() * 0.55,
      warm: Math.random() > 0.45,
    }));

    const bokehPalette =
      timeOfDay === "morning"
        ? MORNING_BOKEH_COLORS
        : timeOfDay === "afternoon"
          ? SUNSET_BOKEH_COLORS
          : NIGHT_BOKEH_COLORS;

    // Multi-depth out-of-focus city / sunset bokeh orbs
    const bokehCount = width < 640 ? 18 : 30;
    const bokehOrbs: CityBokeh[] = Array.from({ length: bokehCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: -0.35 - Math.random() * 0.65,
      vy: (Math.random() - 0.5) * 0.16,
      radius: 10 + Math.random() * 26,
      phase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.55 + Math.random() * 0.85,
      depth: 0.5 + Math.random() * 1.15,
      color: bokehPalette[i % bokehPalette.length],
    }));

    // Gliding highway light streaks at mid-depth
    const streakCount = width < 640 ? 8 : 15;
    const streaks: LightStreak[] = Array.from({ length: streakCount }, (_, i) => ({
      x: Math.random() * width,
      y: height * (0.1 + Math.random() * 0.8),
      speed: 1.8 + Math.random() * 2.8,
      length: 60 + Math.random() * 110,
      alpha:
        timeOfDay === "morning"
          ? 0.18 + Math.random() * 0.14
          : 0.14 + Math.random() * 0.2,
      width: 1.0 + Math.random() * 1.3,
      depth: 0.6 + Math.random() * 0.7,
      color: bokehPalette[i % bokehPalette.length],
    }));

    // Interactive tap/click sky sparks & expanding halo rings
    const tapSparks: TapSpark[] = [];
    const tapRings: TapRing[] = [];
    let pointerX = width * 0.5;
    let pointerY = height * 0.4;
    let hasPointer = false;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        pointerX = e.clientX;
        pointerY = e.clientY;
        hasPointer = true;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (reducedMotion) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        target.closest("button, input, a, [role='application']")
      ) {
        return;
      }

      const x = e.clientX;
      const y = e.clientY;
      const ringColor =
        bokehPalette[Math.floor(Math.random() * bokehPalette.length)];

      tapRings.push({
        x,
        y,
        radius: 6,
        maxRadius: 56 + Math.random() * 28,
        alpha: 0.52,
        color: ringColor,
      });

      const count = width < 640 ? 10 : 14;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 1.2 + Math.random() * 2.4;
        tapSparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          size: 1.6 + Math.random() * 1.8,
          alpha: 0.9,
          decay: 0.018 + Math.random() * 0.014,
          color: bokehPalette[i % bokehPalette.length],
        });
      }

      if (tapSparks.length > 90) {
        tapSparks.splice(0, tapSparks.length - 90);
      }
      if (tapRings.length > 8) {
        tapRings.splice(0, tapRings.length - 8);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });

    let smoothPx = 0;
    let smoothPy = 0;
    let smoothScroll = 0;
    let rafId = 0;

    const render = (now: number) => {
      const elapsedSec = now / 1000;
      const targetScroll = Math.max(0, Math.min(1, progressRef.current));
      smoothScroll += (targetScroll - smoothScroll) * 0.1;
      smoothPx += (parallaxRef.current.x - smoothPx) * 0.08;
      smoothPy += (parallaxRef.current.y - smoothPy) * 0.08;

      ctx.globalCompositeOperation = "source-over";
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);

      if (timeOfDay === "morning") {
        bgGrad.addColorStop(0, "#c2dff6");
        bgGrad.addColorStop(0.55, "#e2effa");
        bgGrad.addColorStop(1, "#f7ece2");
      } else if (timeOfDay === "afternoon") {
        bgGrad.addColorStop(0, "#1c1a36");
        bgGrad.addColorStop(0.46, "#4b2e52");
        bgGrad.addColorStop(0.8, "#9c4d5b");
        bgGrad.addColorStop(1, "#cc715b");
      } else {
        bgGrad.addColorStop(0, "#080d1a");
        bgGrad.addColorStop(0.52, "#0f1933");
        bgGrad.addColorStop(1, "#182445");
      }

      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Ambient horizon glow with smooth scroll & tilt parallax
      if (timeOfDay === "morning") {
        const sunX = width * 0.78 - smoothPx * 24;
        const sunY = height * (0.2 - smoothScroll * 0.06) - smoothPy * 16;
        const sunGrad = ctx.createRadialGradient(
          sunX,
          sunY,
          8,
          sunX,
          sunY,
          Math.max(width, height) * 0.56
        );
        sunGrad.addColorStop(0, "rgba(255, 245, 220, 0.72)");
        sunGrad.addColorStop(0.45, "rgba(255, 214, 178, 0.22)");
        sunGrad.addColorStop(1, "rgba(247, 236, 226, 0)");
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, width, height);
      } else if (timeOfDay === "afternoon") {
        const glowX = width * 0.5 - smoothPx * 26;
        const glowY = height * (0.88 - smoothScroll * 0.14) - smoothPy * 14;
        const duskGrad = ctx.createRadialGradient(
          glowX,
          glowY,
          12,
          glowX,
          glowY,
          Math.max(width, height) * 0.74
        );
        duskGrad.addColorStop(0, "rgba(255, 178, 114, 0.36)");
        duskGrad.addColorStop(0.45, "rgba(232, 114, 108, 0.15)");
        duskGrad.addColorStop(1, "rgba(28, 26, 54, 0)");
        ctx.fillStyle = duskGrad;
        ctx.fillRect(0, 0, width, height);
      } else {
        const cityGlowX = width * 0.5 - smoothPx * 24;
        const cityGlowY = height * (0.78 - smoothScroll * 0.14) - smoothPy * 14;
        const nightGlow = ctx.createRadialGradient(
          cityGlowX,
          cityGlowY,
          12,
          cityGlowX,
          cityGlowY,
          Math.max(width, height) * 0.68
        );
        nightGlow.addColorStop(0, "rgba(255, 152, 106, 0.12)");
        nightGlow.addColorStop(0.42, "rgba(96, 152, 245, 0.08)");
        nightGlow.addColorStop(1, "rgba(8, 13, 26, 0)");
        ctx.fillStyle = nightGlow;
        ctx.fillRect(0, 0, width, height);
      }

      // Subtle interactive cursor aura on desktop
      if (hasPointer && !reducedMotion) {
        const cursorAura = ctx.createRadialGradient(
          pointerX,
          pointerY,
          0,
          pointerX,
          pointerY,
          180
        );
        cursorAura.addColorStop(
          0,
          timeOfDay === "morning"
            ? "rgba(255, 255, 255, 0.16)"
            : "rgba(255, 176, 128, 0.085)"
        );
        cursorAura.addColorStop(1, "rgba(255, 176, 128, 0)");
        ctx.fillStyle = cursorAura;
        ctx.fillRect(0, 0, width, height);
      }

      // Distant stars (slowest parallax layer)
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = reducedMotion
          ? 0.8
          : 0.55 + 0.45 * Math.sin(elapsedSec * s.twinkleSpeed + s.phase);
        const sx = s.x - smoothPx * 12 * s.depth;
        const sy =
          ((s.y - smoothScroll * 38 * s.depth) % height + height) % height -
          smoothPy * 9 * s.depth;

        ctx.fillStyle = s.warm
          ? `rgba(255, 240, 218, ${(s.baseAlpha * twinkle).toFixed(3)})`
          : `rgba(196, 222, 255, ${(s.baseAlpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mid-depth gliding highway light streaks
      for (let i = 0; i < streaks.length; i++) {
        const st = streaks[i];
        if (!reducedMotion) {
          st.x -= st.speed * st.depth;
          if (st.x + st.length < -20) {
            st.x = width + 40 + Math.random() * 120;
            st.y = height * (0.1 + Math.random() * 0.82);
          }
        }
        const [r, g, b] = st.color;
        const sx = st.x - smoothPx * 18 * st.depth;
        const sy = st.y - smoothPy * 14 * st.depth - smoothScroll * 52 * st.depth;
        const grad = ctx.createLinearGradient(sx, sy, sx + st.length, sy);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, ${st.alpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = st.width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + st.length, sy);
        ctx.stroke();
      }

      // Foreground soft bokeh orbs (strongest parallax depth)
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
          : 0.45 +
            0.55 * (0.5 + 0.5 * Math.sin(elapsedSec * b.pulseSpeed + b.phase));

        const bx = b.x - smoothPx * 32 * b.depth;
        const by =
          ((b.y - smoothScroll * 72 * b.depth) % (height + b.radius * 4) +
            (height + b.radius * 4)) %
            (height + b.radius * 4) -
          b.radius * 2 -
          smoothPy * 20 * b.depth;
        const [r, g, bl] = b.color;
        const peakAlpha = (timeOfDay === "morning" ? 0.18 : 0.17) * pulse;

        const orbGrad = ctx.createRadialGradient(bx, by, 0, bx, by, b.radius);
        orbGrad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${peakAlpha.toFixed(3)})`);
        orbGrad.addColorStop(
          0.55,
          `rgba(${r}, ${g}, ${bl}, ${(peakAlpha * 0.45).toFixed(3)})`
        );
        orbGrad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);

        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(bx, by, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Interactive expanding halo rings on background tap/click
      for (let i = tapRings.length - 1; i >= 0; i--) {
        const ring = tapRings[i];
        ring.radius += (ring.maxRadius - ring.radius) * 0.09;
        ring.alpha *= 0.94;
        if (ring.alpha < 0.02) {
          tapRings.splice(i, 1);
          continue;
        }
        const [r, g, b] = ring.color;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${ring.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Interactive tap sparks
      for (let i = tapSparks.length - 1; i >= 0; i--) {
        const sp = tapSparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        sp.vy += 0.02;
        sp.alpha -= sp.decay;
        if (sp.alpha <= 0.02) {
          tapSparks.splice(i, 1);
          continue;
        }
        const [r, g, b] = sp.color;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${sp.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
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
