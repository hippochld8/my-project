"use client";

import { useEffect, useRef, useState } from "react";
import CardFloralDecor from "./CardFloralDecor";

interface CheerButtonWidgetTheme {
  cardBg: string;
  heading: string;
  subtext: string;
  mutedText: string;
  divider: string;
  replyText: string;
  optionIdle: string;
  optionSelected: string;
}

interface CheerButtonWidgetProps {
  theme: CheerButtonWidgetTheme;
  onCheerTap: (summary: string) => void;
}

interface MiniHeartBurst {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  color: string;
  size: number;
}

const BURST_COLORS = ["#ffd84d", "#38bdf8", "#fda4af", "#fde047", "#93c5fd"];

function getCheerReply(count: number): string {
  if (count === 1) {
    return "Notif udah meluncur! Tarik napas bentar ya, Kak, pelan-pelan aja ngerjainnya.";
  }
  if (count <= 3) {
    return "Lagi padet banget ya hari ini? Istirahat bentar dulu yuk, jangan lupa minum air putih.";
  }
  if (count <= 6) {
    return "Udah masuk sinyalnya berkali-kali nih! Kamu hebat banget udah bertahan sejauh ini, Kak.";
  }
  return "Wih tombolnya sampai panas nih! Tutup laptop bentar 5 menit ya Kak, rebahan dulu dikit.";
}

export default function CheerButtonWidget({
  theme,
  onCheerTap,
}: CheerButtonWidgetProps) {
  const [tapCount, setTapCount] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [bursts, setBursts] = useState<MiniHeartBurst[]>([]);

  const burstIdRef = useRef(0);
  const notifyTimerRef = useRef<number | null>(null);
  const sentInitialRef = useRef(false);

  useEffect(() => {
    return () => {
      if (notifyTimerRef.current !== null) {
        window.clearTimeout(notifyTimerRef.current);
      }
    };
  }, []);

  const handlePress = () => {
    const nextCount = tapCount + 1;
    setTapCount(nextCount);
    setIsPressed(true);
    window.setTimeout(() => setIsPressed(false), 160);

    // Spawn 12 floating love hearts outward
    const batch: MiniHeartBurst[] = Array.from({ length: 12 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.4;
      const dist = 56 + Math.random() * 58;
      return {
        id: ++burstIdRef.current,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 22,
        rot: (Math.random() - 0.5) * 50,
        color: BURST_COLORS[i % BURST_COLORS.length],
        size: 11 + Math.random() * 8,
      };
    });
    setBursts((prev) => [...prev.slice(-18), ...batch]);
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setBursts((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 900);

    // Send immediately on 1st tap, then debounce follow-up bursts so ntfy stays clean
    if (!sentInitialRef.current) {
      sentInitialRef.current = true;
      onCheerTap("Kakak lagi pencet tombol Butuh Semangat nih!");
    } else {
      if (notifyTimerRef.current !== null) {
        window.clearTimeout(notifyTimerRef.current);
      }
      notifyTimerRef.current = window.setTimeout(() => {
        onCheerTap(`Kakak pencet tombol Butuh Semangat (${nextCount}x)`);
      }, 2200);
    }
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-center sm:px-7 ${theme.cardBg}`}
    >
      <CardFloralDecor variant="corners" />

      <div className="relative z-10">
        <p
          className={`font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
        >
          Lagi mentok atau capek?
        </p>
        <p className={`mt-1.5 text-xs leading-relaxed sm:text-sm ${theme.subtext}`}>
          Pencet tombol ini kapan aja kalau lagi butuh disemangatin, nanti
          langsung masuk sinyal ke sini.
        </p>

        {/* Tactile 3D Push Button + Heart Burst */}
        <div className="relative mt-5 flex justify-center">
          <button
            type="button"
            onClick={handlePress}
            className={`relative inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl border-2 px-7 py-3 text-base font-semibold shadow-[0_6px_0_rgba(15,36,71,0.32)] transition-all duration-150 select-none hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_1px_0_rgba(15,36,71,0.32)] ${
              isPressed
                ? "translate-y-1 scale-[0.97] shadow-[0_1px_0_rgba(15,36,71,0.32)]"
                : ""
            } ${theme.optionSelected}`}
          >
            <svg
              width="20"
              height="20"
              viewBox="-12 -11 24 22"
              fill="currentColor"
              className="shrink-0 text-[#ffd84d] drop-shadow-xs"
              aria-hidden="true"
            >
              <path d="M0 9 C-12 1 -12 -9 -5.5 -9 C-1.5 -9 0 -5.5 0 -4.5 C0 -5.5 1.5 -9 5.5 -9 C12 -9 12 1 0 9 Z" />
            </svg>
            <span>Butuh Semangat!</span>
            {tapCount > 0 && (
              <span className="ml-1 rounded-full bg-white/20 px-2 py-0.5 text-xs font-bold tabular-nums">
                {tapCount}x
              </span>
            )}
          </button>

          {/* Heart Burst Particles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
          >
            {bursts.map((item) => (
              <svg
                key={item.id}
                viewBox="-12 -11 24 22"
                className="animate-hero-confetti absolute"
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
      </div>

      <div
        aria-live="polite"
        className={`relative z-10 mt-5 min-h-[2.75rem] border-t pt-3.5 text-center ${theme.divider}`}
      >
        {tapCount > 0 ? (
          <p
            key={Math.min(tapCount, 7)}
            className={`animate-flip-in-3d text-sm leading-relaxed ${theme.replyText}`}
          >
            {getCheerReply(tapCount)}
          </p>
        ) : (
          <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
            Pencet aja sepuasnya kalau lagi butuh energi tambahan ya, Kak
          </p>
        )}
      </div>
    </div>
  );
}
