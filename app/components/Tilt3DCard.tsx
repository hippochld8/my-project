"use client";

import { useRef, type ReactNode } from "react";

interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
}

/**
 * Lightweight GPU-only 3D perspective tilt wrapper for interactive cards.
 * Responds to desktop pointer hover with smooth 3D rotateX/rotateY + soft glare,
 * while staying 100% scroll-safe on mobile touchscreens.
 */
export default function Tilt3DCard({
  children,
  className = "",
}: Tilt3DCardProps) {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = innerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    const rotY = nx * 7.5;
    const rotX = -ny * 6.5;

    el.style.transition = "transform 120ms ease-out";
    el.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(8px) scale3d(1.015, 1.015, 1.015)`;

    if (glareRef.current) {
      const gx = ((nx + 1) * 50).toFixed(1);
      const gy = ((ny + 1) * 50).toFixed(1);
      glareRef.current.style.opacity = "1";
      glareRef.current.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.20) 0%, rgba(255,216,77,0.08) 38%, transparent 70%)`;
    }
  };

  const handlePointerLeave = () => {
    const el = innerRef.current;
    if (el) {
      el.style.transition = "transform 460ms cubic-bezier(0.22, 1, 0.36, 1)";
      el.style.transform =
        "perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px) scale3d(1, 1, 1)";
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  };

  return (
    <div
      className={`h-full w-full ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: "1000px" }}
    >
      <div
        ref={innerRef}
        className="relative h-full w-full will-change-transform"
        style={{ transformStyle: "preserve-3d" }}
      >
        {children}
        <div
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300"
        />
      </div>
    </div>
  );
}
