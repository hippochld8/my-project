"use client";

export type FloralVariant =
  | "corners"
  | "top-bloom"
  | "diagonal"
  | "wreath"
  | "garland";

interface CardFloralDecorProps {
  variant?: FloralVariant;
}

/**
 * Lightweight static SVG graphic accents inspired by CORTIS "What You Want"
 * (Color Outside The Lines): 4-point sparkles, mini vinyl/sound rings,
 * music notes, and halftone dots framing each card with zero animation cost.
 */
function SparkleCluster({
  x,
  y,
  scale = 1,
  rotate = 0,
  primary = "#ff3b30",
  secondary = "#ffd60a",
  accent = "#38bdf8",
}: {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  primary?: string;
  secondary?: string;
  accent?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      {/* Kinetic dashed arc */}
      <circle
        cx="0"
        cy="0"
        r="24"
        fill="none"
        stroke={secondary}
        strokeWidth="1.6"
        strokeDasharray="4 5"
        strokeOpacity="0.42"
      />
      {/* Main 4-point star */}
      <path
        d="M0 -13 L3.2 -3.2 L13 0 L3.2 3.2 L0 13 L-3.2 3.2 L-13 0 L-3.2 -3.2 Z"
        fill={primary}
        fillOpacity="0.52"
      />
      {/* Companion mini sparkles */}
      <path
        d="M17 -14 L18.7 -9.7 L23 -8 L18.7 -6.3 L17 -2 L15.3 -6.3 L11 -8 L15.3 -9.7 Z"
        fill={secondary}
        fillOpacity="0.58"
      />
      <circle cx="-16" cy="14" r="3.4" fill={accent} fillOpacity="0.52" />
      <rect
        x="12"
        y="12"
        width="8"
        height="4"
        rx="2"
        transform="rotate(-24 16 14)"
        fill={accent}
        fillOpacity="0.45"
      />
    </g>
  );
}

function MusicVinylAccent({
  x,
  y,
  scale = 1,
  rotate = 0,
}: {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      {/* Mini vinyl groove rings */}
      <circle
        cx="0"
        cy="0"
        r="20"
        fill="#ff3b30"
        fillOpacity="0.16"
        stroke="#ff3b30"
        strokeWidth="1.4"
        strokeOpacity="0.38"
      />
      <circle
        cx="0"
        cy="0"
        r="12"
        fill="none"
        stroke="#ffd60a"
        strokeWidth="1.2"
        strokeDasharray="3 4"
        strokeOpacity="0.5"
      />
      <circle cx="0" cy="0" r="4.5" fill="#ffd60a" fillOpacity="0.52" />
      {/* Floating music note */}
      <g transform="translate(18 -18) scale(0.72)">
        <path
          d="M4 14V4l10-2v10"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.65"
        />
        <circle cx="1.5" cy="14" r="2.8" fill="#38bdf8" fillOpacity="0.65" />
        <circle cx="11.5" cy="12" r="2.8" fill="#ffd60a" fillOpacity="0.65" />
      </g>
    </g>
  );
}

function HalftoneCorner({
  x,
  y,
  color = "#38bdf8",
}: {
  x: number;
  y: number;
  color?: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`} fill={color} fillOpacity="0.42">
      <circle cx="0" cy="0" r="2.2" />
      <circle cx="10" cy="0" r="1.8" />
      <circle cx="20" cy="0" r="1.4" />
      <circle cx="0" cy="10" r="1.8" />
      <circle cx="10" cy="10" r="1.4" />
      <circle cx="0" cy="20" r="1.4" />
    </g>
  );
}

export default function CardFloralDecor({
  variant = "corners",
}: CardFloralDecorProps) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl select-none"
      aria-hidden="true"
    >
      {/* Top-left kinetic graphic accent */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -top-3 -left-3 h-20 w-20 opacity-65 sm:h-24 sm:w-24"
      >
        {variant === "top-bloom" || variant === "wreath" ? (
          <MusicVinylAccent x={24} y={24} scale={0.95} rotate={-12} />
        ) : (
          <SparkleCluster x={26} y={26} scale={0.92} rotate={-10} />
        )}
        <HalftoneCorner x={66} y={14} color="#ffd60a" />
      </svg>

      {/* Top-right accent */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -top-3 -right-3 h-20 w-20 opacity-60 sm:h-24 sm:w-24"
      >
        {variant === "diagonal" || variant === "garland" ? (
          <SparkleCluster
            x={82}
            y={26}
            scale={0.88}
            rotate={18}
            primary="#38bdf8"
            secondary="#ff3b30"
            accent="#ffd60a"
          />
        ) : (
          <HalftoneCorner x={76} y={18} color="#ff3b30" />
        )}
      </svg>

      {/* Bottom-left accent */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -bottom-3 -left-3 h-20 w-20 opacity-55 sm:h-24 sm:w-24"
      >
        {variant === "garland" || variant === "corners" ? (
          <HalftoneCorner x={16} y={76} color="#38bdf8" />
        ) : (
          <SparkleCluster
            x={26}
            y={82}
            scale={0.84}
            rotate={-18}
            primary="#ffd60a"
            secondary="#38bdf8"
            accent="#ff3b30"
          />
        )}
      </svg>

      {/* Bottom-right kinetic graphic accent */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -right-3 -bottom-3 h-20 w-20 opacity-65 sm:h-24 sm:w-24"
      >
        {variant === "top-bloom" || variant === "diagonal" ? (
          <SparkleCluster
            x={82}
            y={82}
            scale={0.94}
            rotate={14}
            primary="#ff3b30"
            secondary="#ffd60a"
            accent="#38bdf8"
          />
        ) : (
          <MusicVinylAccent x={82} y={82} scale={0.92} rotate={16} />
        )}
      </svg>
    </div>
  );
}
