"use client";

import { useState, type FormEvent } from "react";
import CardFloralDecor from "./CardFloralDecor";

interface SongRequestWidgetTheme {
  cardBg: string;
  heading: string;
  subtext: string;
  mutedText: string;
  divider: string;
  replyText: string;
  optionIdle: string;
  optionSelected: string;
}

interface SongRequestWidgetProps {
  theme: SongRequestWidgetTheme;
  onSubmitSong: (songSummary: string) => void;
}

export default function SongRequestWidget({
  theme,
  onSubmitSong,
}: SongRequestWidgetProps) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [submittedSong, setSubmittedSong] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanArtist = artist.trim();
    if (!cleanTitle) return;

    const summary = cleanArtist ? `${cleanTitle} - ${cleanArtist}` : cleanTitle;
    onSubmitSong(summary);
    setSubmittedSong(summary);
    setTitle("");
    setArtist("");
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-left transition-transform duration-300 lg:hover:-translate-y-0.5 sm:px-6 ${theme.cardBg}`}
    >
      <CardFloralDecor variant="top-bloom" />

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2">
          <p
            className={`font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
          >
            Titip lagu yuk, Kak
          </p>
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${theme.optionIdle}`}
            aria-hidden="true"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={theme.replyText}
            >
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
          </span>
        </div>

        <p className={`mt-2 text-xs leading-relaxed ${theme.subtext}`}>
          Lagi sering muter lagu apa nih? Titip di sini ya, siapa tau buat
          update berikutnya.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul lagu..."
            maxLength={80}
            aria-label="Judul lagu yang ingin dititipkan"
            className={`min-h-[44px] w-full rounded-xl border px-3.5 text-sm outline-none transition-colors duration-200 placeholder:opacity-60 ${theme.optionIdle}`}
          />
          <input
            type="text"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            placeholder="Penyanyi / band (opsional)..."
            maxLength={60}
            aria-label="Nama penyanyi atau band"
            className={`min-h-[44px] w-full rounded-xl border px-3.5 text-sm outline-none transition-colors duration-200 placeholder:opacity-60 ${theme.optionIdle}`}
          />
          <button
            type="submit"
            disabled={title.trim().length === 0}
            className={`min-h-[44px] w-full rounded-xl border px-4 text-sm font-medium transition-colors duration-200 active:scale-[0.98] disabled:opacity-45 ${theme.optionSelected}`}
          >
            Titip lagu
          </button>
        </form>
      </div>

      <div
        aria-live="polite"
        className={`relative z-10 mt-4 min-h-[2.75rem] border-t pt-3.5 text-center ${theme.divider}`}
      >
        {submittedSong ? (
          <div key={submittedSong} className="animate-flip-in-3d space-y-1">
            <p className={`text-xs ${theme.mutedText}`}>
              Masuk antrean: &ldquo;{submittedSong}&rdquo;
            </p>
            <p className={`text-sm leading-relaxed ${theme.replyText}`}>
              Siap, udah dicatet! Tungguin aja ya, siapa tau next update
              langsung diputer di sini.
            </p>
          </div>
        ) : (
          <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
            Bebas genre apa aja kok, Kak
          </p>
        )}
      </div>
    </div>
  );
}
