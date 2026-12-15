"use client";

import { useState } from "react";
import CardFloralDecor from "./CardFloralDecor";

interface MoodOption {
  id: string;
  label: string;
  swatch: string;
  reply: string;
}

const MOOD_OPTIONS: MoodOption[] = [
  {
    id: "yellow",
    label: "Kuning Cerah (Santai)",
    swatch: "#ffd84d",
    reply:
      "Asik, pertahanin vibes cerahnya ya Kak! Semoga lancar terus sampai malam.",
  },
  {
    id: "blue",
    label: "Biru Tenang (Lagi Fokus)",
    swatch: "#38bdf8",
    reply:
      "Mode fokus aktif nih! Jangan lupa kedip sama tarik napas bentar ya, Kak.",
  },
  {
    id: "pink",
    label: "Pink Hangat (Lagi Happy)",
    swatch: "#f9a8d4",
    reply:
      "Ikut seneng dengernya! Semoga hal baiknya nambah terus hari ini ya, Kak.",
  },
  {
    id: "purple",
    label: "Ungu Random (Campur Aduk)",
    swatch: "#c084fc",
    reply:
      "Gapapa banget kok kalau hari ini agak random, jalanin pelan-pelan aja ya, Kak.",
  },
  {
    id: "slate",
    label: "Abu Teduh (Agak Capek)",
    swatch: "#94a3b8",
    reply:
      "Semangat ya Kak! Kalau udah mulai berat, stop bentar dan istirahat dulu.",
  },
];

interface MoodColorWidgetTheme {
  cardBg: string;
  heading: string;
  subtext: string;
  mutedText: string;
  divider: string;
  replyText: string;
  optionIdle: string;
  optionSelected: string;
}

interface MoodColorWidgetProps {
  theme: MoodColorWidgetTheme;
  onSelectMood: (moodLabel: string) => void;
}

export default function MoodColorWidget({
  theme,
  onSelectMood,
}: MoodColorWidgetProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = MOOD_OPTIONS.find((m) => m.id === selectedId) ?? null;

  const handlePick = (mood: MoodOption) => {
    setSelectedId(mood.id);
    onSelectMood(mood.label);
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-center sm:px-7 ${theme.cardBg}`}
    >
      <CardFloralDecor variant="garland" />

      <div className="relative z-10">
        <p
          className={`font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
        >
          Warna mood hari ini apa?
        </p>
        <p className={`mt-1.5 text-xs leading-relaxed sm:text-sm ${theme.subtext}`}>
          Pilih 1 warna yang paling ngegambarin perasaan Kakak sekarang:
        </p>

        {/* 5 Tactile Mood Swatches */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {MOOD_OPTIONS.map((mood) => {
            const isSelected = selectedId === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => handlePick(mood)}
                aria-label={mood.label}
                aria-pressed={isSelected}
                className={`group flex flex-col items-center gap-1.5 rounded-xl border px-3 py-2.5 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
                  isSelected ? theme.optionSelected : theme.optionIdle
                }`}
              >
                <span
                  className="h-7 w-7 rounded-full border-2 border-white/80 shadow-sm transition-transform duration-200 group-hover:scale-110"
                  style={{ backgroundColor: mood.swatch }}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium">
                  {mood.label.split(" ")[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        aria-live="polite"
        className={`relative z-10 mt-5 min-h-[2.75rem] border-t pt-3.5 text-center ${theme.divider}`}
      >
        {selected ? (
          <div key={selected.id} className="animate-flip-in-3d space-y-1">
            <p className={`text-xs ${theme.mutedText}`}>{selected.label}</p>
            <p className={`text-sm leading-relaxed ${theme.replyText}`}>
              {selected.reply}
            </p>
          </div>
        ) : (
          <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
            Ketuk salah satu warna di atas ya, Kak
          </p>
        )}
      </div>
    </div>
  );
}
