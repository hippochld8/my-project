"use client";

import { useState } from "react";
import CardFloralDecor from "./CardFloralDecor";

const PHONE_DISPLAY = "+62 82130502004";
const WHATSAPP_URL =
  "https://wa.me/6282130502004?text=Halo%2C%20aku%20mau%20cerita%20nih";

interface CallCenterWidgetTheme {
  cardBg: string;
  heading: string;
  subtext: string;
  mutedText: string;
  divider: string;
  replyText: string;
  optionIdle: string;
  optionSelected: string;
}

interface CallCenterWidgetProps {
  theme: CallCenterWidgetTheme;
  onAction?: (actionLabel: string) => void;
}

export default function CallCenterWidget({
  theme,
  onAction,
}: CallCenterWidgetProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyNumber = async () => {
    onAction?.("Salin nomor WhatsApp");
    try {
      await navigator.clipboard.writeText(PHONE_DISPLAY);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-left transition-transform duration-300 lg:hover:-translate-y-0.5 sm:px-7 ${theme.cardBg}`}
    >
      <CardFloralDecor variant="wreath" />
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3">
          <p
            className={`font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
          >
            Call Center Cerita
          </p>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${theme.optionIdle}`}
          >
            <span
              className="h-2 w-2 rounded-full bg-emerald-400"
              aria-hidden="true"
            />
            Standby
          </span>
        </div>

        <p className={`mt-3 text-sm leading-relaxed ${theme.subtext}`}>
          Kalau lagi pengen cerita, sambat, atau sekadar ngobrol santai, bisa
          langsung call atau chat nomor di bawah ini ya, Kak.
        </p>

        {/* Phone Number Display + Copy */}
        <div
          className={`mt-4 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${theme.optionIdle}`}
        >
          <div className="flex items-center gap-2.5">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`shrink-0 ${theme.replyText}`}
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span
              className={`text-sm font-semibold tracking-wide tabular-nums ${theme.heading}`}
            >
              {PHONE_DISPLAY}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyNumber}
            className={`min-h-[32px] rounded-lg px-2.5 text-xs font-medium transition-opacity duration-200 hover:opacity-100 active:scale-95 ${
              copied ? theme.replyText : theme.mutedText
            }`}
          >
            {copied ? "Tersalin" : "Salin"}
          </button>
        </div>

        {/* Direct WhatsApp CTA */}
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onAction?.("Klik tombol Hubungi via WhatsApp")}
          className={`mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors duration-200 active:scale-[0.98] ${theme.optionSelected}`}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          Hubungi via WhatsApp
        </a>
      </div>

      {/* Low-pressure Disclaimer */}
      <div className={`relative z-10 mt-4 border-t pt-3.5 ${theme.divider}`}>
        <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
          Catatan: kalau misal belum nyaman atau ga berkenan pindah ke WhatsApp,
          gapapa banget kok, santai aja ya, Kak.
        </p>
      </div>
    </div>
  );
}
