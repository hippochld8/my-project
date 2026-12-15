"use client";

import { useEffect, useRef, useState } from "react";
import CardFloralDecor from "./CardFloralDecor";

type CareKey = "eat" | "drink" | "rest";
type CareState = "yes" | "no" | null;

const CARE_ITEMS: Array<{ key: CareKey; label: string }> = [
  { key: "eat", label: "Udah makan hari ini?" },
  { key: "drink", label: "Udah minum air putih?" },
  { key: "rest", label: "Udah istirahat bentar?" },
];

interface CareCheckWidgetTheme {
  cardBg: string;
  heading: string;
  subtext: string;
  mutedText: string;
  divider: string;
  replyText: string;
  optionIdle: string;
  optionSelected: string;
}

interface CareCheckWidgetProps {
  theme: CareCheckWidgetTheme;
  onUpdateCare: (summary: string) => void;
}

function getCareFeedback(status: Record<CareKey, CareState>): string {
  const missing: string[] = [];
  if (status.eat === "no") missing.push("makan");
  if (status.drink === "no") missing.push("minum air putih");
  if (status.rest === "no") missing.push("istirahat bentar");

  if (missing.length > 0) {
    return `Eits, jangan lupa ${missing.join(" sama ")} ya, Kak! Kerjaan ga bakal kabur kok, kesehatan nomor satu.`;
  }
  if (status.eat === "yes" && status.drink === "yes" && status.rest === "yes") {
    return "Mantap, komplit semua! Kalau badan udah keurus gini, lanjutin aktivitasnya pasti lebih enak.";
  }
  return "Oke aman, lanjutin terus kebiasaan baiknya ya, Kak!";
}

export default function CareCheckWidget({
  theme,
  onUpdateCare,
}: CareCheckWidgetProps) {
  const [status, setStatus] = useState<Record<CareKey, CareState>>({
    eat: null,
    drink: null,
    rest: null,
  });

  const notifyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (notifyTimerRef.current !== null) {
        window.clearTimeout(notifyTimerRef.current);
      }
    };
  }, []);

  const hasAny =
    status.eat !== null || status.drink !== null || status.rest !== null;

  const handleSelect = (key: CareKey, value: "yes" | "no") => {
    const next = { ...status, [key]: value };
    setStatus(next);

    if (notifyTimerRef.current !== null) {
      window.clearTimeout(notifyTimerRef.current);
    }
    notifyTimerRef.current = window.setTimeout(() => {
      const fmt = (v: CareState) =>
        v === "yes" ? "Udah" : v === "no" ? "Belum" : "-";
      onUpdateCare(
        `Makan: ${fmt(next.eat)}, Minum: ${fmt(next.drink)}, Istirahat: ${fmt(next.rest)}`
      );
    }, 1100);
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-left sm:px-6 ${theme.cardBg}`}
    >
      <CardFloralDecor variant="diagonal" />

      <div className="relative z-10">
        <p
          className={`text-center font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
        >
          Cek diri dulu ya, Kak
        </p>
        <p className={`mt-1.5 text-center text-xs leading-relaxed ${theme.subtext}`}>
          Di tengah sibuknya hari ini, coba cek 3 hal kecil ini dulu:
        </p>

        <div className="mt-4 space-y-2.5">
          {CARE_ITEMS.map((item) => {
            const val = status[item.key];
            return (
              <div
                key={item.key}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${theme.optionIdle}`}
              >
                <span className={`text-xs font-medium sm:text-sm ${theme.heading}`}>
                  {item.label}
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSelect(item.key, "yes")}
                    aria-pressed={val === "yes"}
                    className={`min-h-[32px] rounded-lg border px-2.5 text-xs font-medium transition-all duration-150 active:scale-95 ${
                      val === "yes" ? theme.optionSelected : theme.optionIdle
                    }`}
                  >
                    Udah
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.key, "no")}
                    aria-pressed={val === "no"}
                    className={`min-h-[32px] rounded-lg border px-2.5 text-xs font-medium transition-all duration-150 active:scale-95 ${
                      val === "no" ? theme.optionSelected : theme.optionIdle
                    }`}
                  >
                    Belum
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        aria-live="polite"
        className={`relative z-10 mt-4 min-h-[2.75rem] border-t pt-3.5 text-center ${theme.divider}`}
      >
        {hasAny ? (
          <p
            key={`${status.eat}-${status.drink}-${status.rest}`}
            className={`animate-flip-in-3d text-sm leading-relaxed ${theme.replyText}`}
          >
            {getCareFeedback(status)}
          </p>
        ) : (
          <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
            Jawab jujur ya, Kak
          </p>
        )}
      </div>
    </div>
  );
}
