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
  [255, 184, 96],
  [255, 126, 108],
  [112, 182, 255],
  [255, 224, 168],
];

const SUNSET_BOKEH_COLORS: Array<[number, number, number]> = [
  [255, 198, 132],
  [255, 146, 118],
  [255, 234, 196],
  [168, 184, 244],
];

const MORNING_BOKEH_COLORS: Array<[number, number, number]> = [
  [255, 244, 214],
  [255, 174, 132],
  [124, 186, 252],
];

const SKY_BACKGROUNDS: Record<TimeOfDay, string> = {
  morning: "linear-gradient(180deg, #c2dff6 0%, #e2effa 55%, #f7ece2 100%)",
  afternoon:
    "linear-gradient(180deg, #1c1a36 0%, #4b2e52 46%, #9c4d5b 80%, #cc715b 100%)",
  night: "linear-gradient(180deg, #080d1a 0%, #0f1933 52%, #182445 100%)",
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

  // 1. Sunset Peach-Coral Rose sprite
  const makeRose = (outer: string, mid: string, core: string) => {
    const size = 64;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const c = off.getContext("2d");
    if (c) {
      c.translate(32, 32);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        c.fillStyle = outer;
        c.beginPath();
        c.arc(Math.cos(a) * 11, Math.sin(a) * 11, 10.5, 0, Math.PI * 2);
        c.fill();
      }
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5 + 0.35;
        c.fillStyle = mid;
        c.beginPath();
        c.arc(Math.cos(a) * 6.2, Math.sin(a) * 6.2, 7.6, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = core;
      c.beginPath();
      c.arc(0, 0, 5.2, 0, Math.PI * 2);
      c.fill();
    }
    return off;
  };

  // 2. Blue-Periwinkle 4-petal Hydrangea floret sprite
  const makeHydrangea = (petalA: string, petalB: string) => {
    const size = 56;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const c = off.getContext("2d");
    if (c) {
      c.translate(28, 28);
      const pts: Array<[number, number, string]> = [
        [-9, 0, petalA],
        [9, 0, petalB],
        [0, -9, petalB],
        [0, 9, petalA],
      ];
      for (const [px, py, col] of pts) {
        c.fillStyle = col;
        c.beginPath();
        c.arc(px, py, 9.2, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#fff5e4";
      c.beginPath();
      c.arc(0, 0, 3.2, 0, Math.PI * 2);
      c.fill();
    }
    return off;
  };

  // 3. Delicate floating petal / eucalyptus leaf sprite
  const makePetal = (col: string) => {
    const size = 40;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const c = off.getContext("2d");
    if (c) {
      c.translate(20, 20);
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0, -14);
      c.quadraticCurveTo(11, -2, 0, 14);
      c.quadraticCurveTo(-11, -2, 0, -14);
      c.fill();
    }
    return off;
  };

  if (timeOfDay === "morning") {
    sprites.push(
      makeRose("#f28b70", "#ffb499", "#ffe2d2"),
      makeRose("#f5a687", "#ffd0b8", "#fff0e4"),
      makeHydrangea("#76a7f6", "#a8caff"),
      makeHydrangea("#8cb8ff", "#c4ddff"),
      makePetal("#7ea8ac"),
      makePetal("#ffaa8b")
    );
  } else if (timeOfDay === "afternoon") {
    sprites.push(
      makeRose("#f28c74", "#ffb596", "#ffe3cc"),
      makeRose("#e87a78", "#ffa99c", "#ffd9cc"),
      makeHydrangea("#88b0fc", "#b8d2ff"),
      makeHydrangea("#a2befc", "#d2e2ff"),
      makePetal("#8eb4b8"),
      makePetal("#ffbe98")
    );
  } else {
    sprites.push(
      makeRose("#e88470", "#f8ae94", "#ffe0cc"),
      makeRose("#f29d80", "#ffc4a8", "#ffead8"),
      makeHydrangea("#7ea8fa", "#afcaff"),
      makeHydrangea("#9ac0ff", "#cfe2ff"),
      makePetal("#7aa4aa"),
      makePetal("#ffb494")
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
      g.addColorStop(0, "rgba(255, 245, 220, 0.72)");
      g.addColorStop(0.45, "rgba(255, 214, 178, 0.22)");
      g.addColorStop(1, "rgba(247, 236, 226, 0)");
    } else if (timeOfDay === "afternoon") {
      g.addColorStop(0, "rgba(255, 178, 114, 0.36)");
      g.addColorStop(0.45, "rgba(232, 114, 108, 0.15)");
      g.addColorStop(1, "rgba(28, 26, 54, 0)");
    } else {
      g.addColorStop(0, "rgba(255, 152, 106, 0.14)");
      g.addColorStop(0.45, "rgba(96, 152, 245, 0.08)");
      g.addColorStop(1, "rgba(8, 13, 26, 0)");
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
      height = window.innerHeight;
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
      className="pointer-events-none fixed inset-0 h-full w-full"
      style={{ background: SKY_BACKGROUNDS[timeOfDay] }}
      aria-hidden="true"
    />
  );
}
