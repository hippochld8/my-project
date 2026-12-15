"use client";

import { useRef, useState } from "react";
import CardFloralDecor from "./CardFloralDecor";

interface SecretEnvelopeWidgetTheme {
  cardBg: string;
  heading: string;
  subtext: string;
  mutedText: string;
  divider: string;
  replyText: string;
  optionIdle: string;
  optionSelected: string;
}

interface SecretEnvelopeWidgetProps {
  theme: SecretEnvelopeWidgetTheme;
  onOpenEnvelope: (summary: string) => void;
}

export default function SecretEnvelopeWidget({
  theme,
  onOpenEnvelope,
}: SecretEnvelopeWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const notifiedRef = useRef(false);

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next && !notifiedRef.current) {
      notifiedRef.current = true;
      onOpenEnvelope("Kakak baru aja buka Amplop Surat Kecil!");
    }
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-center sm:px-6 ${theme.cardBg}`}
    >
      <CardFloralDecor variant="wreath" />

      <div className="relative z-10">
        <p
          className={`font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
        >
          Ada catatan kecil nih
        </p>
        <p className={`mt-1.5 text-xs leading-relaxed ${theme.subtext}`}>
          {isOpen
            ? "Makasih udah mau buka sampai sini ya, Kak."
            : "Ketuk amplop di bawah buat buka isinya ya, Kak."}
        </p>

        {/* Interactive 3D Envelope */}
        <div
          className="mt-7 flex flex-col items-center pt-5"
          style={{ perspective: "900px" }}
        >
          <button
            type="button"
            onClick={handleToggle}
            aria-expanded={isOpen}
            aria-label={isOpen ? "Tutup amplop surat" : "Buka amplop surat"}
            className="group relative h-[126px] w-[200px] cursor-pointer focus:outline-none"
          >
            {/* Envelope Back Body (solid crisp paper) */}
            <div className="absolute inset-0 z-0 rounded-xl border border-[#2563eb]/25 bg-[#dbeafe] shadow-md transition-transform duration-300 group-hover:scale-[1.02]" />

            {/* 3D Animated Top Flap (behind letter when open, on top when closed!) */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 h-[72px] origin-top rounded-t-xl bg-[#60a5fa] ${
                isOpen ? "z-0" : "z-30"
              }`}
              style={{
                clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                transform: isOpen ? "rotateX(170deg)" : "rotateX(0deg)",
                transition:
                  "transform 540ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />

            {/* Letter Card Inside (rises cleanly IN FRONT of opened flap, behind front pocket) */}
            <div
              className="pointer-events-none absolute inset-x-3 top-2.5 bottom-3 z-10 flex flex-col items-center justify-start rounded-lg border border-[#1e3a8a]/12 bg-[#fffdf7] px-3 pt-3 shadow-sm transition-all duration-500"
              style={{
                opacity: isOpen ? 1 : 0,
                transform: isOpen
                  ? "translate3d(0, -30px, 0)"
                  : "translate3d(0, 10px, 0)",
              }}
            >
              <span className="text-[11px] font-semibold tracking-wide text-[#1e3a8a]">
                Buat Kakak
              </span>
              <span className="mt-1.5 h-1 w-14 rounded-full bg-[#93c5fd]/70" />
              <span className="mt-1 h-1 w-10 rounded-full bg-[#fde047]/85" />
            </div>

            {/* Envelope Front Side & Bottom Pocket Folds (z-20, seamless overlap) */}
            <div
              className="pointer-events-none absolute inset-0 z-20 rounded-xl bg-[#bfdbfe]"
              style={{
                clipPath: "polygon(0 0, 51% 52%, 0 100%)",
              }}
            />
            <div
              className="pointer-events-none absolute inset-0 z-20 rounded-xl bg-[#bfdbfe]"
              style={{
                clipPath: "polygon(100% 0, 49% 52%, 100% 100%)",
              }}
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[84px] rounded-b-xl bg-[#93c5fd]"
              style={{
                clipPath: "polygon(0 100%, 50% 22%, 100% 100%)",
              }}
            />

            {/* Heart Wax Seal (dead center, z-40) */}
            <div
              className="pointer-events-none absolute top-[52px] left-1/2 z-40 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[#fffdf7] bg-[#ffd84d] text-[#142850] shadow-md transition-all duration-300"
              style={{
                opacity: isOpen ? 0 : 1,
                transform: isOpen ? "scale(0.4)" : "scale(1)",
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="-12 -11 24 22"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M0 9 C-12 1 -12 -9 -5.5 -9 C-1.5 -9 0 -5.5 0 -4.5 C0 -5.5 1.5 -9 5.5 -9 C12 -9 12 1 0 9 Z" />
              </svg>
            </div>
          </button>

          {isOpen && (
            <div
              key="letter-body"
              className={`animate-flip-in-3d mt-4 w-full rounded-xl border px-4 py-3.5 text-left ${theme.optionIdle}`}
            >
              <p className={`text-xs leading-relaxed sm:text-sm ${theme.heading}`}>
                Halo Kak, cuma mau bilang salut banget sih sama Kakak yang tetap
                jalanin deadline, penelitian, sama magang sekaligus. Kalau lagi
                capek, ga harus selalu kelihatan kuat terus kok. Pelan-pelan aja
                ya, kamu udah keren banget sejauh ini!
              </p>
            </div>
          )}
        </div>
      </div>

      <div
        className={`relative z-10 mt-4 min-h-[2.5rem] border-t pt-3 text-center ${theme.divider}`}
      >
        <button
          type="button"
          onClick={handleToggle}
          className={`text-xs font-medium underline-offset-4 hover:underline ${
            isOpen ? theme.replyText : theme.mutedText
          }`}
        >
          {isOpen ? "Tutup amplop lagi" : "Ketuk amplop untuk membuka"}
        </button>
      </div>
    </div>
  );
}
