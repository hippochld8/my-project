"use client";

import { useState } from "react";

export interface NavItem {
  id: string;
  label: string;
  group: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: "sec-hero", label: "Buket 3D & Ucapan", group: "Utama" },
  { id: "sec-battery", label: "Baterai Energi", group: "Hari Ini" },
  { id: "sec-weather", label: "Cek Cuaca", group: "Hari Ini" },
  { id: "sec-checkin", label: "Lagi Butuh Apa", group: "Hari Ini" },
  { id: "sec-quiz", label: "Iseng Nanya (Quiz)", group: "Seru-Seruan" },
  { id: "sec-song", label: "Titip Lagu", group: "Seru-Seruan" },
  { id: "sec-call", label: "Call Center WA", group: "Seru-Seruan" },
  { id: "sec-envelope", label: "Amplop Surat 3D", group: "Personal" },
  { id: "sec-care", label: "Cek Diri", group: "Personal" },
  { id: "sec-capsule", label: "Kapsul Harapan", group: "Personal" },
  { id: "sec-mood", label: "Warna Mood", group: "Personal" },
  { id: "sec-cheer", label: "Butuh Semangat!", group: "Personal" },
];

interface QuickNavSidebarTheme {
  controlBtn: string;
  cardBg: string;
  heading: string;
  mutedText: string;
  divider: string;
  optionIdle: string;
  optionSelected: string;
  replyText: string;
}

interface QuickNavSidebarProps {
  theme: QuickNavSidebarTheme;
  onNavigate: (targetId: string) => void;
}

export default function QuickNavSidebar({
  theme,
  onNavigate,
}: QuickNavSidebarProps) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>("sec-hero");

  const handlePick = (id: string) => {
    setActiveId(id);
    setOpen(false);
    onNavigate(id);
  };

  return (
    <>
      {/* Top-left Menu Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buka menu fitur"
        aria-expanded={open}
        className={`fixed top-[max(1rem,env(safe-area-inset-top))] left-[max(1rem,env(safe-area-inset-left))] z-30 flex h-11 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold shadow-xs transition-all duration-200 hover:scale-105 active:scale-95 ${theme.controlBtn}`}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="16" y2="12" />
          <line x1="4" y1="17" x2="20" y2="17" />
        </svg>
        <span>Menu</span>
      </button>

      {/* Dimmed Backdrop */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/45 transition-opacity duration-300 ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Slide-in Sidebar Drawer */}
      <aside
        aria-label="Menu navigasi fitur"
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-[272px] max-w-[82vw] flex-col border-r shadow-2xl transition-transform duration-300 ease-out ${theme.cardBg} ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div
          className={`flex items-center justify-between border-b px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3.5 ${theme.divider}`}
        >
          <div>
            <p className={`font-serif text-xl tracking-[-0.01em] ${theme.heading}`}>
              Menu Fitur
            </p>
            <p className={`text-[11px] ${theme.mutedText}`}>
              Langsung lompat ke bagian mana aja
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup menu"
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition-transform active:scale-90 ${theme.optionIdle}`}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-3">
          <div className="space-y-1.5">
            {NAV_ITEMS.map((item, idx) => {
              const showGroup =
                idx === 0 || NAV_ITEMS[idx - 1].group !== item.group;
              const isActive = activeId === item.id;
              return (
                <div key={item.id}>
                  {showGroup && (
                    <p
                      className={`mt-2.5 mb-1 px-2 text-[10px] font-semibold tracking-wider uppercase first:mt-0 ${theme.mutedText}`}
                    >
                      {item.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => handlePick(item.id)}
                    className={`flex min-h-[40px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-left text-sm font-medium transition-all duration-150 active:scale-[0.98] ${
                      isActive ? theme.optionSelected : theme.optionIdle
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className={`text-xs opacity-60 ${isActive ? theme.replyText : ""}`}
                    >
                      &rarr;
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </nav>

        <div
          className={`border-t px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-center ${theme.divider}`}
        >
          <p className={`text-[11px] ${theme.mutedText}`}>
            Daily Reminder · Buat Kakak
          </p>
        </div>
      </aside>
    </>
  );
}
