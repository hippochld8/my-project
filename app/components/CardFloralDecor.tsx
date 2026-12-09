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
 * Lightweight static SVG floral accents (sunset roses, blue hydrangea florets,
 * and silver-sage eucalyptus leaves) that frame each card with zero animation overhead.
 */
function RoseCluster({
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
      {/* Eucalyptus leaves */}
      <ellipse
        cx="-22"
        cy="6"
        rx="13"
        ry="5.5"
        transform="rotate(-26 -22 6)"
        fill="#7da8ac"
        fillOpacity="0.45"
      />
      <ellipse
        cx="20"
        cy="-12"
        rx="12"
        ry="5"
        transform="rotate(34 20 -12)"
        fill="#6b969c"
        fillOpacity="0.42"
      />
      <ellipse
        cx="16"
        cy="18"
        rx="11"
        ry="4.8"
        transform="rotate(18 16 18)"
        fill="#8cb7ba"
        fillOpacity="0.38"
      />

      {/* Sunset rose outer petals */}
      <circle cx="-7" cy="-5" r="9.5" fill="#f28f76" fillOpacity="0.52" />
      <circle cx="8" cy="-4" r="9" fill="#f7a88a" fillOpacity="0.5" />
      <circle cx="0" cy="8" r="9.5" fill="#ea7d6a" fillOpacity="0.5" />
      <circle cx="-6" cy="5" r="8" fill="#ffb899" fillOpacity="0.52" />
      <circle cx="7" cy="6" r="8" fill="#f59a7f" fillOpacity="0.48" />
      {/* Rose inner core */}
      <circle cx="0" cy="0" r="6.5" fill="#ffd2bc" fillOpacity="0.62" />
      <circle cx="0" cy="0" r="3.2" fill="#e06f5d" fillOpacity="0.55" />

      {/* Blue periwinkle hydrangea florets */}
      <g transform="translate(-19 -14) scale(0.85)">
        <circle cx="-4" cy="0" r="4.2" fill="#89b5fc" fillOpacity="0.58" />
        <circle cx="4" cy="0" r="4.2" fill="#a8c9ff" fillOpacity="0.58" />
        <circle cx="0" cy="-4" r="4.2" fill="#78a6f8" fillOpacity="0.55" />
        <circle cx="0" cy="4" r="4.2" fill="#bdd8ff" fillOpacity="0.58" />
        <circle cx="0" cy="0" r="1.6" fill="#fff3df" fillOpacity="0.7" />
      </g>

      <g transform="translate(18 4) scale(0.72)">
        <circle cx="-4" cy="0" r="4.2" fill="#9bc0ff" fillOpacity="0.55" />
        <circle cx="4" cy="0" r="4.2" fill="#7ca9fa" fillOpacity="0.52" />
        <circle cx="0" cy="-4" r="4.2" fill="#bed8ff" fillOpacity="0.55" />
        <circle cx="0" cy="4" r="4.2" fill="#8bb6fc" fillOpacity="0.52" />
        <circle cx="0" cy="0" r="1.5" fill="#fff3df" fillOpacity="0.68" />
      </g>
    </g>
  );
}

function HydrangeaSprig({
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
      <ellipse
        cx="-14"
        cy="12"
        rx="11"
        ry="4.5"
        transform="rotate(-35 -14 12)"
        fill="#7ba6aa"
        fillOpacity="0.4"
      />
      <ellipse
        cx="14"
        cy="10"
        rx="10"
        ry="4.2"
        transform="rotate(30 14 10)"
        fill="#8ab5b8"
        fillOpacity="0.38"
      />
      {[
        [-8, -4, 0.9],
        [7, -6, 0.85],
        [0, 6, 0.92],
        [10, 7, 0.72],
        [-10, 7, 0.72],
      ].map(([fx, fy, fs], i) => (
        <g key={i} transform={`translate(${fx} ${fy}) scale(${fs})`}>
          <circle cx="-3.8" cy="0" r="4" fill="#8cb7ff" fillOpacity="0.55" />
          <circle cx="3.8" cy="0" r="4" fill="#b3d0ff" fillOpacity="0.55" />
          <circle cx="0" cy="-3.8" r="4" fill="#79a6f8" fillOpacity="0.52" />
          <circle cx="0" cy="3.8" r="4" fill="#cadfff" fillOpacity="0.55" />
          <circle cx="0" cy="0" r="1.4" fill="#fff4e0" fillOpacity="0.65" />
        </g>
      ))}
      {/* Tiny peach bud */}
      <circle cx="0" cy="-14" r="4.5" fill="#ffa988" fillOpacity="0.55" />
      <circle cx="0" cy="-14" r="2.2" fill="#ffe0ce" fillOpacity="0.6" />
    </g>
  );
}

function MiniBlossom({
  x,
  y,
  blue = false,
  scale = 1,
}: {
  x: number;
  y: number;
  blue?: boolean;
  scale?: number;
}) {
  const c1 = blue ? "#8db8ff" : "#ff9f82";
  const c2 = blue ? "#c0daff" : "#ffd0b8";
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx="-3.5" cy="0" r="3.6" fill={c1} fillOpacity="0.46" />
      <circle cx="3.5" cy="0" r="3.6" fill={c2} fillOpacity="0.46" />
      <circle cx="0" cy="-3.5" r="3.6" fill={c1} fillOpacity="0.44" />
      <circle cx="0" cy="3.5" r="3.6" fill={c2} fillOpacity="0.44" />
      <circle cx="0" cy="0" r="1.5" fill="#fff5e6" fillOpacity="0.65" />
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
      {/* Top-left floral cluster */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -top-3 -left-3 h-24 w-24 opacity-60 sm:h-28 sm:w-28"
      >
        {variant === "top-bloom" || variant === "wreath" ? (
          <>
            <HydrangeaSprig x={28} y={28} scale={1.08} rotate={-15} />
            <MiniBlossom x={72} y={18} scale={0.95} />
            <MiniBlossom x={18} y={70} blue scale={0.85} />
          </>
        ) : (
          <>
            <RoseCluster x={28} y={28} scale={1.0} rotate={-18} />
            <MiniBlossom x={74} y={20} blue scale={0.9} />
            <MiniBlossom x={20} y={72} scale={0.85} />
          </>
        )}
      </svg>

      {/* Top-right floral accent */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -top-3 -right-3 h-24 w-24 opacity-55 sm:h-28 sm:w-28"
      >
        {variant === "diagonal" || variant === "garland" ? (
          <>
            <RoseCluster x={82} y={28} scale={0.96} rotate={24} />
            <MiniBlossom x={38} y={18} blue scale={0.9} />
            <MiniBlossom x={90} y={72} scale={0.85} />
          </>
        ) : (
          <>
            <HydrangeaSprig x={82} y={28} scale={1.02} rotate={22} />
            <MiniBlossom x={38} y={20} scale={0.9} />
            <MiniBlossom x={88} y={70} blue scale={0.8} />
          </>
        )}
      </svg>

      {/* Bottom-left floral accent */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -bottom-3 -left-3 h-24 w-24 opacity-55 sm:h-28 sm:w-28"
      >
        {variant === "garland" || variant === "corners" ? (
          <>
            <HydrangeaSprig x={28} y={82} scale={1.0} rotate={-25} />
            <MiniBlossom x={74} y={90} scale={0.92} />
            <MiniBlossom x={20} y={38} blue scale={0.82} />
          </>
        ) : (
          <>
            <RoseCluster x={28} y={82} scale={0.95} rotate={-22} />
            <MiniBlossom x={74} y={90} blue scale={0.9} />
            <MiniBlossom x={18} y={38} scale={0.8} />
          </>
        )}
      </svg>

      {/* Bottom-right floral cluster */}
      <svg
        viewBox="0 0 110 110"
        className="absolute -right-3 -bottom-3 h-24 w-24 opacity-60 sm:h-28 sm:w-28"
      >
        {variant === "top-bloom" || variant === "diagonal" ? (
          <>
            <HydrangeaSprig x={82} y={82} scale={1.06} rotate={28} />
            <MiniBlossom x={36} y={92} scale={0.9} />
            <MiniBlossom x={90} y={38} blue scale={0.85} />
          </>
        ) : (
          <>
            <RoseCluster x={82} y={82} scale={1.02} rotate={18} />
            <MiniBlossom x={36} y={90} blue scale={0.92} />
            <MiniBlossom x={90} y={40} scale={0.82} />
          </>
        )}
      </svg>
    </div>
  );
}
