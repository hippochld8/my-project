"use client";

import { useCallback, useRef, useState } from "react";
import Bouquet3DCanvas, {
  type Bouquet3DController,
  type BouquetVariant,
} from "./Bouquet3DCanvas";

export type Hero3DController = Bouquet3DController;

interface Hero3DShowcaseProps {
  progressRef: React.MutableRefObject<number>;
  parallaxRef: React.MutableRefObject<{ x: number; y: number }>;
  controllerRef?: React.MutableRefObject<Hero3DController | null>;
  onInteract?: () => void;
}

interface HeartBurstItem {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  color: string;
  size: number;
}

const BOUQUET_CYCLE: BouquetVariant[] = ["right", "center", "left"];

const HEART_BURST_COLORS = [
  "#ffd84d", // Sunshine yellow
  "#38bdf8", // Sky blue
  "#93c5fd", // Soft ice blue
  "#fda4af", // Soft blush pink
  "#fde047", // Warm butter yellow
  "#ffffff", // Crisp white
];

export default function Hero3DShowcase({
  progressRef,
  parallaxRef,
  controllerRef,
  onInteract,
}: Hero3DShowcaseProps) {
  const [cycleIdx, setCycleIdx] = useState(0);
  const [flipAngle, setFlipAngle] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [bursts, setBursts] = useState<HeartBurstItem[]>([]);
  const burstIdRef = useRef(0);

  const spawnHeartBurst = useCallback(() => {
    const batch: HeartBurstItem[] = Array.from({ length: 16 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.35;
      const dist = 95 + Math.random() * 90;
      return {
        id: ++burstIdRef.current,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 28,
        rot: (Math.random() - 0.5) * 60,
        color: HEART_BURST_COLORS[i % HEART_BURST_COLORS.length],
        size: 13 + Math.random() * 10,
      };
    });

    setBursts((prev) => [...prev.slice(-24), ...batch]);
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setBursts((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 950);
  }, []);

  const handleTapBouquet = useCallback(() => {
    spawnHeartBurst();
    setIsFlipping(true);
    setFlipAngle((prev) => prev + 360);
    // Swap to the next bouquet variant right at the midpoint of the 3D spin!
    window.setTimeout(() => {
      setCycleIdx((prev) => (prev + 1) % BOUQUET_CYCLE.length);
    }, 210);
    window.setTimeout(() => {
      setIsFlipping(false);
    }, 620);
  }, [spawnHeartBurst]);

  const activeVariant = BOUQUET_CYCLE[cycleIdx];

  return (
    <div
      className="relative mx-auto flex items-center justify-center"
      style={{ perspective: "1200px" }}
    >
      {/* 3D Spin-Flip Transition Wrapper */}
      <div
        className="relative flex items-center justify-center will-change-transform"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateY(${flipAngle}deg) scale(${isFlipping ? 1.07 : 1})`,
          transition:
            "transform 620ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Subtle 3D glowing aura behind bouquet */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[250px] w-[250px] rounded-full sm:h-[310px] sm:w-[310px]"
          style={{
            transform: "translateZ(-48px)",
            background:
              "radial-gradient(circle, rgba(255,216,77,0.26) 0%, rgba(56,189,248,0.18) 52%, transparent 74%)",
          }}
        />

        <Bouquet3DCanvas
          variant={activeVariant}
          progressRef={progressRef}
          parallaxRef={parallaxRef}
          controllerRef={controllerRef}
          onInteract={onInteract}
          onTap={handleTapBouquet}
        />
      </div>

      {/* Tap Love-Heart Burst Particles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
      >
        {bursts.map((item) => (
          <svg
            key={item.id}
            viewBox="-12 -11 24 22"
            className="animate-hero-confetti absolute drop-shadow-sm"
            style={
              {
                width: `${item.size}px`,
                height: `${item.size}px`,
                color: item.color,
                "--dx": `${item.dx.toFixed(0)}px`,
                "--dy": `${item.dy.toFixed(0)}px`,
                "--rot": `${item.rot.toFixed(0)}deg`,
              } as React.CSSProperties
            }
            fill="currentColor"
          >
            <path d="M0 9 C-12 1 -12 -9 -5.5 -9 C-1.5 -9 0 -5.5 0 -4.5 C0 -5.5 1.5 -9 5.5 -9 C12 -9 12 1 0 9 Z" />
          </svg>
        ))}
      </div>
    </div>
  );
}
