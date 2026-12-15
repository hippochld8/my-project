"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import CardFloralDecor from "./CardFloralDecor";

const STORAGE_KEY = "daily-reminder-hope-capsule";

const subscribeNoop = () => () => {};
const getSavedHopeSnapshot = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
};
const getServerHopeSnapshot = () => "";

interface HopeCapsuleWidgetTheme {
  cardBg: string;
  heading: string;
  subtext: string;
  mutedText: string;
  divider: string;
  replyText: string;
  optionIdle: string;
  optionSelected: string;
}

interface HopeCapsuleWidgetProps {
  theme: HopeCapsuleWidgetTheme;
  onSaveHope: (hopeText: string) => void;
}

export default function HopeCapsuleWidget({
  theme,
  onSaveHope,
}: HopeCapsuleWidgetProps) {
  const initialSaved = useSyncExternalStore(
    subscribeNoop,
    getSavedHopeSnapshot,
    getServerHopeSnapshot
  );

  const [savedHope, setSavedHope] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const activeHope = savedHope ?? (initialSaved || null);
  const showSavedCard = Boolean(activeHope) && !isEditing;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    setSavedHope(cleaned);
    setIsEditing(false);
    setDraft("");
    try {
      window.localStorage.setItem(STORAGE_KEY, cleaned);
    } catch {
      // Ignore storage quota errors
    }
    onSaveHope(cleaned);
  };

  const handleStartEdit = () => {
    setDraft(activeHope ?? "");
    setIsEditing(true);
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-left sm:px-6 ${theme.cardBg}`}
    >
      <CardFloralDecor variant="top-bloom" />

      <div className="relative z-10">
        <p
          className={`text-center font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
        >
          Kapsul Harapan
        </p>
        <p className={`mt-1.5 text-center text-xs leading-relaxed ${theme.subtext}`}>
          1 hal yang paling pengen Kakak lakuin begitu penelitian &amp; magang
          kelar:
        </p>

        {showSavedCard ? (
          <div
            key={activeHope}
            className={`animate-flip-in-3d mt-4 rounded-xl border px-4 py-4 text-center ${theme.optionSelected}`}
          >
            <p className={`text-[11px] font-semibold tracking-wide uppercase ${theme.mutedText}`}>
              Tersimpan di Kapsul
            </p>
            <p className={`mt-2 text-sm leading-relaxed font-medium ${theme.heading}`}>
              &ldquo;{activeHope}&rdquo;
            </p>
            <button
              type="button"
              onClick={handleStartEdit}
              className={`mt-3 min-h-[34px] rounded-lg border px-3 text-xs font-medium transition-colors duration-200 active:scale-95 ${theme.optionIdle}`}
            >
              Ubah harapan
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5">
            <textarea
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Misal liburan tenang, tidur puas, atau rayain bareng orang terdekat..."
              maxLength={160}
              aria-label="Tulis harapan setelah penelitian dan magang selesai"
              className={`w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed outline-none transition-colors duration-200 placeholder:opacity-60 ${theme.optionIdle}`}
            />
            <button
              type="submit"
              disabled={draft.trim().length === 0}
              className={`min-h-[44px] w-full rounded-xl border px-4 text-sm font-medium transition-colors duration-200 active:scale-[0.98] disabled:opacity-45 ${theme.optionSelected}`}
            >
              Simpan di kapsul
            </button>
          </form>
        )}
      </div>

      <div
        aria-live="polite"
        className={`relative z-10 mt-4 min-h-[2.75rem] border-t pt-3.5 text-center ${theme.divider}`}
      >
        {showSavedCard ? (
          <p className={`animate-flip-in-3d text-sm leading-relaxed ${theme.replyText}`}>
            Aamiin! Ikut doain semoga semua lancar sampai harinya tiba ya, Kak.
          </p>
        ) : (
          <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
            Otomatis tersimpan di sini buat jadi pengingat semangat, Kak
          </p>
        )}
      </div>
    </div>
  );
}
