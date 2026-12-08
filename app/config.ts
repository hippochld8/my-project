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
  batteryPrompt: string;
  checkInPrompt: string;
  checkInOptions: CheckInOption[];
}

export interface SurpriseConfig {
  /** Opsional: nama panggilan untuk ditampilkan di akhir (atau pakai URL ?untuk=Nama) */
  recipientName: string;
  /** Path file audio di folder public/ */
  audioUrl: string;
  /** Waktu mulai lagu dalam detik */
  audioStartSeconds: number;
  /** Batas akhir lagu dalam detik dengan fade-out */
  audioLoopEndSeconds: number;
  /** Preset warna, suasana, dan copywriting otomatis berdasarkan jam */
  presets: Record<TimeOfDay, TimeOfDayPreset>;
}

const SHARED_CHECK_IN_OPTIONS: CheckInOption[] = [
  {
    id: "story",
    label: "Pengen cerita tentang hari ini",
    reply:
      "Duduk manis dulu, langsung kirim aja voice note atau ketikan panjangnya di chat. Udah siap jadi pendengar setia nih.",
  },
  {
    id: "kdrama",
    label: "Butuh rekomendasi drakor",
    reply:
      "Siap laksanakan! Tinggal sebut mau yang bikin susah tidur mikirin plot twist atau yang bikin senyum-senyum sendiri.",
  },
  {
    id: "music",
    label: "Butuh rekomendasi lagu",
    reply:
      "Gampang, playlist masih banyak banget yang belum keluar. Lagi pengen yang bikin semangat atau yang cocok buat bengong di jalan?",
  },
  {
    id: "nothing",
    label: "Ga butuh apa apa sih",
    reply:
      "Sip lah kalau gitu, berarti hari ini aman terkendali. Jangan lupa minum air putih sama istirahat yang bener ya, Kak.",
  },
];

export const SURPRISE_CONFIG: SurpriseConfig = {
  recipientName: "",
  audioUrl: "/music.mp3",
  audioStartSeconds: 47, // 00:47 (Reff Joyride - Cortis)
  audioLoopEndSeconds: 144, // 02:24 (Akhir reff kedua sebelum outro)
  presets: {
    morning: {
      id: "morning",
      themeColor: "#cfe5f7",
      introHeadline: "Halo Kak, pagi ini aman?",
      introSubtext: "Scroll pelan-pelan dulu ya",
      bouquetHeadline: "Semoga hari ini lebih santai dari kemarin.",
      bouquetSubtext:
        "Pelan-pelan aja ngerjainnya, jangan lupa sarapan sama minum air putih ya, Kak.",
      bouquetClosing: "Have a good one today!",
      batteryPrompt: "Baterai pagi ini berapa persen, Kak?",
      checkInPrompt: "Pagi ini lagi butuh apa, Kak?",
      checkInOptions: SHARED_CHECK_IN_OPTIONS,
    },
    afternoon: {
      id: "afternoon",
      themeColor: "#1e1c38",
      introHeadline: "Halo Kak, hari ini aman?",
      introSubtext: "Break bentar yuk, scroll ke bawah ya",
      bouquetHeadline: "Semoga sisa hari ini lancar terus.",
      bouquetSubtext:
        "Kalau udah mulai capek atau bosen, istirahat bentar aja dulu ya, Kak.",
      bouquetClosing: "Semangat dikit lagi!",
      batteryPrompt: "Baterai hari ini sisa berapa persen, Kak?",
      checkInPrompt: "Sore ini lagi butuh apa, Kak?",
      checkInOptions: SHARED_CHECK_IN_OPTIONS,
    },
    night: {
      id: "night",
      themeColor: "#0a1020",
      introHeadline: "Halo Kak, hari ini gimana?",
      introSubtext: "Tarik napas dulu, scroll pelan-pelan ya",
      bouquetHeadline: "Akhirnya hari ini kelar juga.",
      bouquetSubtext:
        "Udah cukup buat hari ini, sekarang santai dulu dan istirahat ya, Kak.",
      bouquetClosing: "Have a good rest tonight!",
      batteryPrompt: "Baterai hari ini sisa berapa persen, Kak?",
      checkInPrompt: "Malam ini lagi butuh apa, Kak?",
      checkInOptions: SHARED_CHECK_IN_OPTIONS,
    },
  },
};

export function getBatteryFeedback(level: number): string {
  if (level <= 15) {
    return "Waduh udah mode hemat daya banget nih. Langsung rebahan aja, HP taruh dulu ya, Kak.";
  }
  if (level <= 35) {
    return "Lumayan lowbat nih. Kayaknya butuh jajan manis, es kopi, atau tidur darurat.";
  }
  if (level <= 60) {
    return "Masih aman lah ya setengah lagi. Jangan diforsir, sisain tenaga buat santai nanti.";
  }
  if (level <= 85) {
    return "Wah masih oke banget nih energinya. Semoga mood-nya juga ikut aman sampai malam.";
  }
  return "Full charge nih ceritanya! Bagi-bagi dong energinya, semoga harinya seru terus ya, Kak.";
}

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
