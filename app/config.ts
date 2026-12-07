export type TimeOfDay = "morning" | "afternoon" | "night";

export interface CheckInOption {
  id: string;
  label: string;
  reply: string;
}

export interface TimeOfDayPreset {
  id: TimeOfDay;
  themeColor: string;
  introHeadline: string;
  introSubtext: string;
  bouquetHeadline: string;
  bouquetSubtext: string;
  bouquetClosing: string;
  checkInPrompt: string;
  checkInOptions: CheckInOption[];
}

export interface SurpriseConfig {
  /** Opsional: nama panggilan untuk ditampilkan di akhir (atau pakai URL ?untuk=Nama) */
  recipientName: string;
  /** Path file audio di folder public/ */
  audioUrl: string;
  /** Waktu mulai lagu dalam detik (1:29 = 89 detik) */
  audioStartSeconds: number;
  /** Batas akhir lagu dalam detik dengan fade-out (1:57 = 117 detik) */
  audioLoopEndSeconds: number;
  /** Preset warna, suasana, dan copywriting otomatis berdasarkan jam */
  presets: Record<TimeOfDay, TimeOfDayPreset>;
}

const SHARED_CHECK_IN_OPTIONS: CheckInOption[] = [
  {
    id: "story",
    label: "Pengen cerita tentang hari ini",
    reply:
      "Gas, langsung tumpahin aja di chat. Mau sambat soal kerjaan, orang random, atau hal ga penting juga siap dengerin kok.",
  },
  {
    id: "kdrama",
    label: "Butuh rekomendasi drakor",
    reply:
      "Wah kebetulan, stok rekomendasi masih banyak. Tinggal bilang aja mau yang bikin ketawa, baper, atau yang bikin emosi.",
  },
  {
    id: "music",
    label: "Butuh rekomendasi lagu",
    reply:
      "Boleh, langsung chat aja lagi pengen vibes yang gimana. Yang galau ada, yang adem buat pengantar tidur juga ada.",
  },
  {
    id: "nothing",
    label: "Ga butuh apa apa sih",
    reply:
      "Yaudah deh kalau gitu, lumayan kan dapet bunga gratis hari ini. Jangan lupa istirahat ya, Kak.",
  },
];

export const SURPRISE_CONFIG: SurpriseConfig = {
  recipientName: "",
  audioUrl: "/music.mp3",
  audioStartSeconds: 89, // 01:29
  audioLoopEndSeconds: 117, // 01:57
  presets: {
    morning: {
      id: "morning",
      themeColor: "#dcecf8",
      introHeadline: "Pagi, Kak! Udah bangun?",
      introSubtext: "Scroll pelan-pelan ke bawah dulu ya",
      bouquetHeadline: "Semoga hari ini santai dan lancar.",
      bouquetSubtext:
        "Jangan lupa sarapan sama minum air putih dulu ya, Kak.",
      bouquetClosing: "Have a nice day!",
      checkInPrompt: "Pagi ini lagi butuh apa, Kak?",
      checkInOptions: SHARED_CHECK_IN_OPTIONS,
    },
    afternoon: {
      id: "afternoon",
      themeColor: "#241e33",
      introHeadline: "Gimana hari ini, Kak?",
      introSubtext: "Break bentar yuk, scroll ke bawah ya",
      bouquetHeadline: "Bentaran lagi hari ini kelar kok.",
      bouquetSubtext:
        "Kalau udah mulai capek, istirahat bentar aja dulu ya, Kak.",
      bouquetClosing: "Semangat dikit lagi!",
      checkInPrompt: "Sore ini lagi butuh apa, Kak?",
      checkInOptions: SHARED_CHECK_IN_OPTIONS,
    },
    night: {
      id: "night",
      themeColor: "#121826",
      introHeadline: "Capek ya hari ini, Kak?",
      introSubtext: "Scroll pelan-pelan ke bawah ya",
      bouquetHeadline: "Akhirnya hari ini kelar juga.",
      bouquetSubtext:
        "Udah cukup buat hari ini, sekarang santai dulu dan istirahat ya, Kak.",
      bouquetClosing: "Have a good rest tonight!",
      checkInPrompt: "Lagi butuh apa nih, Kak?",
      checkInOptions: SHARED_CHECK_IN_OPTIONS,
    },
  },
};

export function resolveTimeOfDay(search: string, hour: number): TimeOfDay {
  const params = new URLSearchParams(search);
  const override = (params.get("waktu") ?? params.get("mode") ?? "")
    .trim()
    .toLowerCase();

  if (override === "pagi" || override === "morning") return "morning";
  if (override === "sore" || override === "siang" || override === "afternoon") {
    return "afternoon";
  }
  if (override === "malam" || override === "night") return "night";

  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  return "night";
}
