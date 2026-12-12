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
  spriteIdx: number;
}

interface LightStreak {
  x: number;
  y: number;
  speed: number;
  length: number;
  alpha: number;
  width: number;
  depth: number;
  rgb: string;
}

interface FloatingFlower {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  phase: number;
  depth: number;
  alpha: number;
  spriteIdx: number;
}

interface TapSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  rgb: string;
}

interface TapRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  rgb: string;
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
  [255, 59, 48], // Cortis electric crimson
  [255, 214, 10], // Acid sunshine yellow
  [56, 189, 248], // Vivid cobalt sky
  [255, 138, 101], // Warm coral pop
];

const SUNSET_BOKEH_COLORS: Array<[number, number, number]> = [
  [255, 84, 72], // Energetic crimson coral
  [255, 214, 10], // Bright yellow pop
  [96, 165, 250], // Electric periwinkle
  [255, 172, 128], // Warm highlight
];

const MORNING_BOKEH_COLORS: Array<[number, number, number]> = [
  [255, 72, 66], // Bold red accent
  [255, 196, 0], // Vibrant sunshine
  [47, 128, 237], // Crisp cobalt blue
];

const SKY_BACKGROUNDS: Record<TimeOfDay, string> = {
  morning: "linear-gradient(160deg, #fff6db 0%, #ffe6d6 52%, #dceeff 100%)",
  afternoon:
    "linear-gradient(160deg, #211028 0%, #4b1838 48%, #8f293c 82%, #d9534f 100%)",
  night: "linear-gradient(160deg, #0d0e16 0%, #17162a 52%, #24182f 100%)",
};

function createBokehSprite(col: [number, number, number]): HTMLCanvasElement {
  const size = 64;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  if (octx) {
    const r = size * 0.5;
    const g = octx.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},1)`);
    g.addColorStop(0.55, `rgba(${col[0]},${col[1]},${col[2]},0.42)`);
    g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
    octx.fillStyle = g;
    octx.fillRect(0, 0, size, size);
  }
  return off;
}

function createFlowerSprites(timeOfDay: TimeOfDay): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = [];

  // 1. Crisp 4-point CORTIS sparkle star sprite
  const makeSparkle = (fill: string, core: string) => {
    const size = 56;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const c = off.getContext("2d");
    if (c) {
      c.translate(28, 28);
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(0, -22);
      c.quadraticCurveTo(4, -4, 22, 0);
      c.quadraticCurveTo(4, 4, 0, 22);
      c.quadraticCurveTo(-4, 4, -22, 0);
      c.quadraticCurveTo(-4, -4, 0, -22);
      c.closePath();
      c.fill();
      c.fillStyle = core;
      c.beginPath();
      c.arc(0, 0, 4.5, 0, Math.PI * 2);
      c.fill();
    }
    return off;
  };

  // 2. Crisp floating music note sprite
  const makeMusicNote = (col: string) => {
    const size = 52;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const c = off.getContext("2d");
    if (c) {
      c.translate(26, 26);
      c.strokeStyle = col;
      c.fillStyle = col;
      c.lineWidth = 3.2;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(-6, 10);
      c.lineTo(-6, -10);
      c.lineTo(10, -14);
      c.lineTo(10, 6);
      c.stroke();
      c.beginPath();
      c.ellipse(-10, 11, 5.2, 4, -0.3, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(6, 7, 5.2, 4, -0.3, 0, Math.PI * 2);
      c.fill();
    }
    return off;
  };

  // 3. Graphic confetti pill / kinetic ring sprite
  const makeConfetti = (col: string, isRing: boolean) => {
    const size = 40;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const c = off.getContext("2d");
    if (c) {
      c.translate(20, 20);
      if (isRing) {
        c.strokeStyle = col;
        c.lineWidth = 2.8;
        c.beginPath();
        c.arc(0, 0, 11, 0, Math.PI * 2);
        c.stroke();
      } else {
        c.rotate(-0.4);
        c.fillStyle = col;
        c.beginPath();
        c.roundRect(-12, -5, 24, 10, 5);
        c.fill();
      }
    }
    return off;
  };

  if (timeOfDay === "morning") {
    sprites.push(
      makeSparkle("#ff3b30", "#fff5e4"),
      makeSparkle("#f59e0b", "#ffffff"),
      makeMusicNote("#2563eb"),
      makeMusicNote("#ff3b30"),
      makeConfetti("#ff5733", false),
      makeConfetti("#2563eb", true)
    );
  } else if (timeOfDay === "afternoon") {
    sprites.push(
      makeSparkle("#ffd60a", "#ffffff"),
      makeSparkle("#ff4d42", "#fff3e0"),
      makeMusicNote("#7dd3fc"),
      makeMusicNote("#ffd60a"),
      makeConfetti("#ff6b4a", false),
      makeConfetti("#7dd3fc", true)
    );
  } else {
    sprites.push(
      makeSparkle("#ffd60a", "#ffffff"),
      makeSparkle("#ff3b30", "#ffe4d6"),
      makeMusicNote("#38bdf8"),
      makeMusicNote("#ffd60a"),
      makeConfetti("#ff4d42", false),
      makeConfetti("#38bdf8", true)
    );
  }

  return sprites;
}

function createHorizonGlowSprite(timeOfDay: TimeOfDay): HTMLCanvasElement {
  const size = 160;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  if (octx) {
    const r = size * 0.5;
    const g = octx.createRadialGradient(r, r, 2, r, r, r);
    if (timeOfDay === "morning") {
      g.addColorStop(0, "rgba(255, 214, 10, 0.36)");
      g.addColorStop(0.45, "rgba(255, 92, 72, 0.16)");
      g.addColorStop(1, "rgba(255, 246, 219, 0)");
    } else if (timeOfDay === "afternoon") {
      g.addColorStop(0, "rgba(255, 84, 72, 0.34)");
      g.addColorStop(0.45, "rgba(255, 214, 10, 0.14)");
      g.addColorStop(1, "rgba(33, 16, 40, 0)");
    } else {
      g.addColorStop(0, "rgba(255, 59, 48, 0.18)");
      g.addColorStop(0.45, "rgba(56, 189, 248, 0.10)");
      g.addColorStop(1, "rgba(13, 14, 22, 0)");
    }
    octx.fillStyle = g;
    octx.fillRect(0, 0, size, size);
  }
  return off;
}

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

    // DPR 1 is ideal for soft ambient sky/bokeh and eliminates heavy full-screen fill-rate stalls
    const resize = () => {
      width = window.innerWidth;
      height = Math.max(window.innerHeight, document.documentElement.clientHeight);
      canvas.width = width;
      canvas.height = height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const bokehPalette =
      timeOfDay === "morning"
        ? MORNING_BOKEH_COLORS
        : timeOfDay === "afternoon"
          ? SUNSET_BOKEH_COLORS
          : NIGHT_BOKEH_COLORS;

    // Pre-render all radial gradients & floral sprites once into tiny cached offscreen canvases
    const bokehSprites = bokehPalette.map(createBokehSprite);
    const flowerSprites = createFlowerSprites(timeOfDay);
    const horizonGlowSprite = createHorizonGlowSprite(timeOfDay);

    const starCount =
      timeOfDay === "night"
        ? width < 640
          ? 42
          : 64
        : timeOfDay === "afternoon"
          ? width < 640
            ? 16
            : 26
          : 0;

    const stars: Star[] = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * (timeOfDay === "afternoon" ? height * 0.48 : height),
      size: 1.2 + Math.random() * 1.4,
      baseAlpha:
        timeOfDay === "afternoon"
          ? 0.16 + Math.random() * 0.26
          : 0.22 + Math.random() * 0.48,
      twinkleSpeed: 0.5 + Math.random() * 1.15,
      phase: Math.random() * Math.PI * 2,
      depth: 0.22 + Math.random() * 0.55,
      warm: Math.random() > 0.45,
    }));

    const bokehCount = width < 640 ? 12 : 18;
    const bokehOrbs: CityBokeh[] = Array.from({ length: bokehCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: -0.45 - Math.random() * 0.75,
      vy: (Math.random() - 0.5) * 0.18,
      radius: 12 + Math.random() * 26,
      phase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.55 + Math.random() * 0.85,
      depth: 0.5 + Math.random() * 1.15,
      spriteIdx: i % bokehSprites.length,
    }));

    // Abundant multi-depth floating floral blossoms & petals in background (zero-lag cached sprites!)
    const flowerCount = width < 640 ? 16 : 26;
    const floatingFlowers: FloatingFlower[] = Array.from(
      { length: flowerCount },
      (_, i) => {
        const depth = 0.28 + Math.random() * 0.95;
        const spriteIdx = i % flowerSprites.length;
        const isPetal = spriteIdx >= 4;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (isPetal ? -0.32 : -0.16) - Math.random() * 0.28,
          vy: (isPetal ? 0.22 : 0.08) + Math.random() * 0.18,
          size: isPetal
            ? 14 + Math.random() * 14
            : 22 + Math.random() * 26 * depth,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * (isPetal ? 0.018 : 0.008),
          phase: Math.random() * Math.PI * 2,
          depth,
          alpha:
            timeOfDay === "morning"
              ? 0.24 + depth * 0.22
              : 0.18 + depth * 0.2,
          spriteIdx,
        };
      }
    );

    const streakCount = width < 640 ? 6 : 11;
    const streaks: LightStreak[] = Array.from({ length: streakCount }, (_, i) => {
      const c = bokehPalette[i % bokehPalette.length];
      return {
        x: Math.random() * width,
        y: height * (0.1 + Math.random() * 0.8),
        speed: 2.2 + Math.random() * 3.0,
        length: 55 + Math.random() * 95,
        alpha:
          timeOfDay === "morning"
            ? 0.14 + Math.random() * 0.12
            : 0.12 + Math.random() * 0.16,
        width: 1.0 + Math.random() * 1.2,
        depth: 0.6 + Math.random() * 0.7,
        rgb: `rgb(${c[0]},${c[1]},${c[2]})`,
      };
    });

    const tapSparks: TapSpark[] = [];
    const tapRings: TapRing[] = [];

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
      const rc = bokehPalette[Math.floor(Math.random() * bokehPalette.length)];

      tapRings.push({
        x,
        y,
        radius: 6,
        maxRadius: 56 + Math.random() * 28,
        alpha: 0.52,
        rgb: `rgb(${rc[0]},${rc[1]},${rc[2]})`,
      });

      const count = width < 640 ? 10 : 14;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 1.4 + Math.random() * 2.5;
        const c = bokehPalette[i % bokehPalette.length];
        tapSparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          size: 1.8 + Math.random() * 1.8,
          alpha: 0.9,
          decay: 0.022 + Math.random() * 0.015,
          rgb: `rgb(${c[0]},${c[1]},${c[2]})`,
        });
      }

      if (tapSparks.length > 64) {
        tapSparks.splice(0, tapSparks.length - 64);
      }
      if (tapRings.length > 6) {
        tapRings.splice(0, tapRings.length - 6);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown, { passive: true });

    let smoothPx = 0;
    let smoothPy = 0;
    let smoothScroll = 0;
    let rafId = 0;

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);

      const elapsedSec = now / 1000;
      const targetScroll = Math.max(0, Math.min(1, progressRef.current));
      smoothScroll += (targetScroll - smoothScroll) * 0.28;
      smoothPx += (parallaxRef.current.x - smoothPx) * 0.1;
      smoothPy += (parallaxRef.current.y - smoothPy) * 0.1;

      ctx.clearRect(0, 0, width, height);

      // Pre-rendered ambient horizon glow (1 single fast drawImage)
      const glowRadius = Math.max(width, height) * (timeOfDay === "morning" ? 0.56 : 0.68);
      const glowX =
        timeOfDay === "morning"
          ? width * 0.78 - smoothPx * 24
          : width * 0.5 - smoothPx * 24;
      const glowY =
        timeOfDay === "morning"
          ? height * (0.2 - smoothScroll * 0.06) - smoothPy * 16
          : height * (0.82 - smoothScroll * 0.14) - smoothPy * 14;
      ctx.globalAlpha = 1;
      ctx.drawImage(
        horizonGlowSprite,
        glowX - glowRadius,
        glowY - glowRadius,
        glowRadius * 2,
        glowRadius * 2
      );

      // Distant stars (fast fillRect, zero arc overhead)
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = reducedMotion
          ? 0.8
          : 0.55 + 0.45 * Math.sin(elapsedSec * s.twinkleSpeed + s.phase);
        const sx = s.x - smoothPx * 12 * s.depth;
        const sy =
          (((s.y - smoothScroll * 38 * s.depth) % height) + height) % height -
          smoothPy * 9 * s.depth;
        ctx.globalAlpha = s.baseAlpha * twinkle;
        ctx.fillStyle = s.warm ? "#fff0da" : "#c4deff";
        ctx.fillRect(sx, sy, s.size, s.size);
      }

      // Mid-depth gliding highway light streaks (solid stroke, zero per-frame gradients)
      ctx.lineCap = "round";
      for (let i = 0; i < streaks.length; i++) {
        const st = streaks[i];
        if (!reducedMotion) {
          st.x -= st.speed * st.depth;
          if (st.x + st.length < -20) {
            st.x = width + 40 + Math.random() * 120;
            st.y = height * (0.1 + Math.random() * 0.82);
          }
        }
        const sx = st.x - smoothPx * 18 * st.depth;
        const sy = st.y - smoothPy * 14 * st.depth - smoothScroll * 52 * st.depth;
        ctx.globalAlpha = st.alpha;
        ctx.strokeStyle = st.rgb;
        ctx.lineWidth = st.width;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + st.length, sy);
        ctx.stroke();
      }

      // Foreground soft bokeh orbs (fast cached sprite drawImage, zero radial gradients!)
      for (let i = 0; i < bokehOrbs.length; i++) {
        const b = bokehOrbs[i];
        if (!reducedMotion) {
          b.x += b.vx * b.depth;
          b.y += b.vy + Math.sin(elapsedSec * 0.5 + b.phase) * 0.16;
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
          (((b.y - smoothScroll * 72 * b.depth) % (height + b.radius * 4)) +
            (height + b.radius * 4)) %
            (height + b.radius * 4) -
          b.radius * 2 -
          smoothPy * 20 * b.depth;

        ctx.globalAlpha = (timeOfDay === "morning" ? 0.18 : 0.17) * pulse;
        ctx.drawImage(
          bokehSprites[b.spriteIdx],
          bx - b.radius,
          by - b.radius,
          b.radius * 2,
          b.radius * 2
        );
      }

      // Abundant floating roses, blue hydrangeas & petals across parallax depths
      for (let i = 0; i < floatingFlowers.length; i++) {
        const f = floatingFlowers[i];
        if (!reducedMotion) {
          f.x += f.vx * f.depth;
          f.y += f.vy * f.depth + Math.sin(elapsedSec * 0.7 + f.phase) * 0.18;
          f.rot += f.vRot;
          if (f.x < -f.size) {
            f.x = width + f.size;
            f.y = Math.random() * height;
          }
          if (f.y > height + f.size) {
            f.y = -f.size;
            f.x = Math.random() * width;
          }
        }

        const fx = f.x - smoothPx * 28 * f.depth;
        const fy =
          (((f.y - smoothScroll * 64 * f.depth) % (height + f.size * 2)) +
            (height + f.size * 2)) %
            (height + f.size * 2) -
          f.size -
          smoothPy * 18 * f.depth;
        const half = f.size * 0.5;
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(
          flowerSprites[f.spriteIdx],
          fx - half,
          fy - half,
          f.size,
          f.size
        );
      }

      // Interactive expanding halo rings on background tap/click
      for (let i = tapRings.length - 1; i >= 0; i--) {
        const ring = tapRings[i];
        ring.radius += (ring.maxRadius - ring.radius) * 0.11;
        ring.alpha *= 0.93;
        if (ring.alpha < 0.02) {
          tapRings.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = ring.alpha;
        ctx.strokeStyle = ring.rgb;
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
        sp.vy += 0.022;
        sp.alpha -= sp.decay;
        if (sp.alpha <= 0.02) {
          tapSparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = sp.alpha;
        ctx.fillStyle = sp.rgb;
        ctx.fillRect(
          sp.x - sp.size * 0.5,
          sp.y - sp.size * 0.5,
          sp.size,
          sp.size
        );
      }

      ctx.globalAlpha = 1;
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [active, timeOfDay, progressRef, parallaxRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed top-0 left-0 h-[100lvh] min-h-[100dvh] w-full"
      style={{ background: SKY_BACKGROUNDS[timeOfDay] }}
      aria-hidden="true"
    />
  );
}
