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

const HEART_PATH =
  "M0 9 C-12 1 -12 -9 -5.5 -9 C-1.5 -9 0 -5.5 0 -4.5 C0 -5.5 1.5 -9 5.5 -9 C12 -9 12 1 0 9 Z";

/**
 * Lightweight static SVG love/heart corner accents harmonized with the
 * blue-yellow gradient theme (zero animation cost).
 */
function HeartCluster({
  x,
  y,
  scale = 1,
  rotate = 0,
  primary = "#ffd84d",
  secondary = "#38bdf8",
  blush = "#fda4af",
}: {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  primary?: string;
  secondary?: string;
  blush?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      {/* Main filled heart */}
      <path d={HEART_PATH} fill={primary} fillOpacity="0.52" />
      {/* Secondary medium heart */}
      <g transform="translate(15 -11) rotate(18) scale(0.68)">
        <path d={HEART_PATH} fill={secondary} fillOpacity="0.54" />
      </g>
      {/* Outlined romantic heart */}
      <g transform="translate(-14 11) rotate(-20) scale(0.75)">
        <path
          d={HEART_PATH}
          fill="none"
          stroke={primary}
          strokeWidth="1.8"
          strokeOpacity="0.58"
        />
      </g>
      {/* Tiny warm blush accent heart */}
      <g transform="translate(12 14) rotate(12) scale(0.46)">
        <path d={HEART_PATH} fill={blush} fillOpacity="0.58" />
      </g>
    </g>
  );
}

function FloatingMiniHearts({
  x,
  y,
  color = "#7dd3fc",
  accent = "#ffd84d",
}: {
  x: number;
  y: number;
  color?: string;
  accent?: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform="translate(0 0) rotate(-14) scale(0.62)">
        <path d={HEART_PATH} fill={color} fillOpacity="0.46" />
      </g>
      <g transform="translate(14 8) rotate(16) scale(0.45)">
        <path d={HEART_PATH} fill={accent} fillOpacity="0.52" />
      </g>
      <g transform="translate(-4 16) rotate(-8) scale(0.42)">
        <path
          d={HEART_PATH}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeOpacity="0.5"
        />
      </g>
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
      {/* Top-left hearts */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -top-2 -left-2 h-20 w-20 opacity-70 sm:h-24 sm:w-24"
      >
        {variant === "top-bloom" || variant === "wreath" ? (
          <HeartCluster
            x={26}
            y={26}
            scale={1.0}
            rotate={-12}
            primary="#38bdf8"
            secondary="#ffd84d"
          />
        ) : (
          <HeartCluster x={26} y={26} scale={1.0} rotate={-14} />
        )}
        <FloatingMiniHearts x={68} y={16} color="#ffd84d" accent="#7dd3fc" />
      </svg>

      {/* Top-right hearts */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -top-2 -right-2 h-20 w-20 opacity-65 sm:h-24 sm:w-24"
      >
        {variant === "diagonal" || variant === "garland" ? (
          <HeartCluster
            x={82}
            y={26}
            scale={0.92}
            rotate={18}
            primary="#7dd3fc"
            secondary="#ffd84d"
          />
        ) : (
          <FloatingMiniHearts x={74} y={20} color="#7dd3fc" accent="#fda4af" />
        )}
      </svg>

      {/* Bottom-left hearts */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -bottom-2 -left-2 h-20 w-20 opacity-60 sm:h-24 sm:w-24"
      >
        {variant === "garland" || variant === "corners" ? (
          <FloatingMiniHearts x={18} y={76} color="#ffd84d" accent="#7dd3fc" />
        ) : (
          <HeartCluster
            x={26}
            y={82}
            scale={0.88}
            rotate={-18}
            primary="#fda4af"
            secondary="#7dd3fc"
            blush="#ffd84d"
          />
        )}
      </svg>

      {/* Bottom-right hearts */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -right-2 -bottom-2 h-20 w-20 opacity-70 sm:h-24 sm:w-24"
      >
        {variant === "top-bloom" || variant === "diagonal" ? (
          <HeartCluster
            x={82}
            y={82}
            scale={0.96}
            rotate={14}
            primary="#ffd84d"
            secondary="#7dd3fc"
          />
        ) : (
          <HeartCluster
            x={82}
            y={82}
            scale={0.94}
            rotate={16}
            primary="#7dd3fc"
            secondary="#ffd84d"
          />
        )}
      </svg>
    </div>
  );
}
