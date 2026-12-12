"use client";

import { useEffect, useRef, useState } from "react";

export interface Hero3DController {
  reset: () => void;
}

interface Hero3DShowcaseProps {
  parallaxRef: React.MutableRefObject<{ x: number; y: number }>;
  controllerRef?: React.MutableRefObject<Hero3DController | null>;
  onInteract?: () => void;
}

interface ConfettiBurstItem {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  color: string;
  shape: "rect" | "circle" | "star";
  size: number;
}

const CORTIS_BURST_COLORS = [
  "#ff3b30", // Cortis crimson red
  "#ffd60a", // Electric sunshine yellow
  "#38bdf8", // Sky cobalt
  "#ff7a59", // Vivid coral
  "#ff8fb1", // Bouquet rose pink
  "#ffffff", // Crisp white
];

export default function Hero3DShowcase({
  parallaxRef,
  controllerRef,
  onInteract,
}: Hero3DShowcaseProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const onInteractRef = useRef(onInteract);

  const [bursts, setBursts] = useState<ConfettiBurstItem[]>([]);
  const [isSmiling, setIsSmiling] = useState(false);
  const burstIdRef = useRef(0);

  useEffect(() => {
    onInteractRef.current = onInteract;
  }, [onInteract]);

  useEffect(() => {
    const stage = stageRef.current;
    const card = cardRef.current;
    const sheen = sheenRef.current;
    if (!stage || !card) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rotX = 4;
    let rotY = -6;
    let targetRotX = 4;
    let targetRotY = -6;
    let scale = 1;
    let targetScale = 1;
    let dragging = false;
    let pointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let moved = 0;
    let interacted = false;

    const markInteracted = () => {
      if (!interacted) {
        interacted = true;
        onInteractRef.current?.();
      }
    };

    const spawnCelebrationBurst = () => {
      if (reducedMotion) return;
      const batch: ConfettiBurstItem[] = Array.from({ length: 18 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.35;
        const dist = 95 + Math.random() * 95;
        const shapes: Array<"rect" | "circle" | "star"> = [
          "rect",
          "circle",
          "star",
        ];
        return {
          id: ++burstIdRef.current,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 24,
          rot: (Math.random() - 0.5) * 420,
          color: CORTIS_BURST_COLORS[i % CORTIS_BURST_COLORS.length],
          shape: shapes[i % shapes.length],
          size: 7 + Math.random() * 7,
        };
      });

      setBursts((prev) => [...prev.slice(-24), ...batch]);
      window.setTimeout(() => {
        const ids = new Set(batch.map((b) => b.id));
        setBursts((prev) => prev.filter((item) => !ids.has(item.id)));
      }, 950);
    };

    if (controllerRef) {
      controllerRef.current = {
        reset: () => {
          targetRotX = 4;
          targetRotY = -6;
          targetScale = 1;
          spawnCelebrationBurst();
        },
      };
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      dragging = true;
      pointerId = e.pointerId;
      // Only capture mouse pointers so touch vertical scrolling stays 100% native on mobile
      if (e.pointerType === "mouse") {
        stage.setPointerCapture(e.pointerId);
      }
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      moved = 0;
      targetScale = 1.03;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (dragging && e.pointerId === pointerId) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        moved += Math.hypot(dx, dy);
        if (moved > 5) markInteracted();

        targetRotY = Math.max(-34, Math.min(34, targetRotY + dx * 0.35));
        targetRotX = Math.max(-26, Math.min(26, targetRotX - dy * 0.35));
      } else if (!dragging && e.pointerType === "mouse") {
        const rect = stage.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
        targetRotY = Math.max(-22, Math.min(22, nx * 20));
        targetRotX = Math.max(-18, Math.min(18, -ny * 16));
      }
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (dragging && e.pointerId === pointerId) {
        dragging = false;
        pointerId = null;
        targetScale = 1;

        const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
        if (e.type === "pointerup" && moved < 12 && dist < 12) {
          // Tap toggles smile + celebration bounce + confetti burst!
          setIsSmiling((prev) => !prev);
          targetScale = 1.08;
          window.setTimeout(() => {
            targetScale = 1;
          }, 160);
          spawnCelebrationBurst();
          markInteracted();
        }
      }
    };

    const onPointerLeave = () => {
      if (!dragging) {
        targetRotX = 4;
        targetRotY = -6;
        targetScale = 1;
      }
    };

    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerup", onPointerEnd);
    stage.addEventListener("pointercancel", onPointerEnd);
    stage.addEventListener("pointerleave", onPointerLeave);

    let rafId = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const t = (now - startTime) / 1000;

      // Subtle organic floating sway + device tilt when idle
      const idleRotY =
        dragging || reducedMotion
          ? 0
          : Math.sin(t * 1.15) * 6 + parallaxRef.current.x * 10;
      const idleRotX =
        dragging || reducedMotion
          ? 0
          : Math.cos(t * 0.95) * 4 - parallaxRef.current.y * 8;
      const floatY = reducedMotion ? 0 : Math.sin(t * 1.7) * 6;

      rotX += (targetRotX + idleRotX - rotX) * 0.12;
      rotY += (targetRotY + idleRotY - rotY) * 0.12;
      scale += (targetScale - scale) * 0.18;

      card.style.transform = `translate3d(0, ${floatY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

      if (sheen) {
        const sx = 50 + rotY * 1.6;
        const sy = 50 - rotX * 1.6;
        sheen.style.background = `radial-gradient(circle at ${sx.toFixed(1)}% ${sy.toFixed(1)}%, rgba(255,255,255,0.28) 0%, rgba(255,214,10,0.10) 35%, transparent 72%)`;
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      if (controllerRef) controllerRef.current = null;
      window.cancelAnimationFrame(rafId);
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerup", onPointerEnd);
      stage.removeEventListener("pointercancel", onPointerEnd);
      stage.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [parallaxRef, controllerRef]);

  return (
    <div
      ref={stageRef}
      role="application"
      aria-label="Foto 3D interaktif, geser kiri-kanan untuk memutar 3D atau ketuk untuk senyum dan konfeti"
      className="relative mx-auto flex h-[340px] w-[310px] cursor-grab items-center justify-center touch-pan-y select-none active:cursor-grabbing sm:h-[410px] sm:w-[370px]"
      style={{ perspective: "1100px" }}
    >
      {/* 3D Tiltable Multi-Layer Stage */}
      <div
        ref={cardRef}
        className="relative flex h-full w-full items-center justify-center will-change-transform"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Back 3D Layer: Cortis kinetic halo ring + vibrant graphic aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[250px] w-[250px] rounded-full sm:h-[300px] sm:w-[300px]"
          style={{
            transform: "translateZ(-42px)",
            background:
              "conic-gradient(from 40deg, rgba(255,59,48,0.28), rgba(255,214,10,0.26), rgba(56,189,248,0.28), rgba(255,143,177,0.24), rgba(255,59,48,0.28))",
            boxShadow:
              "0 0 60px rgba(255, 107, 53, 0.22), inset 0 0 36px rgba(255, 255, 255, 0.14)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[272px] w-[272px] rounded-full border-2 border-dashed border-[#ffd60a]/45 sm:h-[326px] sm:w-[326px]"
          style={{ transform: "translateZ(-28px) rotate(-8deg)" }}
        />

        {/* Middle 3D Layer: Crisp Transparent Photo Cutout (Normal <-> Smiling on tap) */}
        <div
          className="pointer-events-none relative flex h-[300px] w-[300px] items-center justify-center sm:h-[365px] sm:w-[360px]"
          style={{ transform: "translateZ(12px)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/kolokium-hero.png"
            alt="Foto hadiah buket 3D"
            draggable={false}
            className={`absolute h-full w-full object-contain drop-shadow-[0_22px_28px_rgba(8,12,24,0.48)] transition-opacity duration-200 ${
              isSmiling ? "opacity-0" : "opacity-100"
            }`}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/kolokium-hero-smile.png"
            alt="Foto hadiah buket 3D tersenyum"
            draggable={false}
            className={`absolute h-full w-full object-contain drop-shadow-[0_22px_28px_rgba(8,12,24,0.48)] transition-opacity duration-200 ${
              isSmiling ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>

        {/* Dynamic 3D Light Sheen Overlay */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 rounded-full mix-blend-screen"
          style={{ transform: "translateZ(26px)" }}
        />

        {/* Floating 3D graphic sparkle stars */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-12 right-5 h-6 w-6 text-[#ffd60a] drop-shadow-md"
          style={{ transform: "translateZ(42px)" }}
          fill="currentColor"
        >
          <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute bottom-14 left-5 h-5 w-5 text-[#38bdf8] drop-shadow-md"
          style={{ transform: "translateZ(38px)" }}
          fill="currentColor"
        >
          <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
        </svg>
      </div>

      {/* Tap Celebration Confetti Particles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
      >
        {bursts.map((item) => (
          <span
            key={item.id}
            className="animate-hero-confetti absolute"
            style={
              {
                width: `${item.size}px`,
                height:
                  item.shape === "rect"
                    ? `${Math.max(4, item.size * 0.55)}px`
                    : `${item.size}px`,
                backgroundColor: item.color,
                borderRadius:
                  item.shape === "circle"
                    ? "9999px"
                    : item.shape === "star"
                      ? "2px"
                      : "2px",
                "--dx": `${item.dx.toFixed(0)}px`,
                "--dy": `${item.dy.toFixed(0)}px`,
                "--rot": `${item.rot.toFixed(0)}deg`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
