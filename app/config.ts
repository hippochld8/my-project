export type TimeOfDay = "morning" | "afternoon" | "night";

export interface TimeOfDayPreset {
  id: TimeOfDay;
  themeColor: string;
  introHeadline: string;
  introSubtext: string;
  bouquetHeadline: string;
  bouquetSubtext: string;
  bouquetClosing: string;
  bouquetNote: string;
  batteryPrompt: string;
  checkInPrompt: string;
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

const SHARED_BOUQUET_MESSAGE = {
  bouquetHeadline: "Pelan-pelan aja, pasti kelar kok.",
  bouquetSubtext:
    "Semangat ya Kak ngerjain deadline, penelitian, sama magangnya. Kerjain satu-satu aja, jangan lupa makan sama istirahat biar ga tumbang.",
  bouquetClosing: "You got this, Kak!",
  bouquetNote: "*note: ketuk buketnya ya, warnanya bisa berubah-ubah.",
};

export const SURPRISE_CONFIG: SurpriseConfig = {
  recipientName: "",
  audioUrl: "/music.mp3",
  audioStartSeconds: 7, // 00:07 (Andai Dia Tahu)
  audioLoopEndSeconds: 40, // 00:40
  presets: {
    morning: {
      id: "morning",
      themeColor: "#2b82e3",
      introHeadline: "Halo Kak, pagi ini aman?",
      introSubtext: "Scroll pelan-pelan ke bawah dulu ya",
      ...SHARED_BOUQUET_MESSAGE,
      batteryPrompt: "Baterai pagi ini berapa persen, Kak?",
      checkInPrompt: "Pagi ini lagi butuh apa, Kak?",
    },
    afternoon: {
      id: "afternoon",
      themeColor: "#16489a",
      introHeadline: "Halo Kak, hari ini aman?",
      introSubtext: "Break bentar yuk, scroll ke bawah ya",
      ...SHARED_BOUQUET_MESSAGE,
      batteryPrompt: "Baterai hari ini sisa berapa persen, Kak?",
      checkInPrompt: "Sore ini lagi butuh apa, Kak?",
    },
    night: {
      id: "night",
      themeColor: "#0b1c40",
      introHeadline: "Halo Kak, hari ini gimana?",
      introSubtext: "Tarik napas dulu, scroll pelan-pelan ya",
      ...SHARED_BOUQUET_MESSAGE,
      batteryPrompt: "Baterai hari ini sisa berapa persen, Kak?",
      checkInPrompt: "Malam ini lagi butuh apa, Kak?",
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

export function getCheckInFeedback(text: string): string {
  const lower = text.toLowerCase();
  if (
    /makan|jajan|kopi|matcha|eskrim|es krim|manis|mie|bakso|seblak|minum|boba|martabak/.test(
      lower
    )
  ) {
    return "Valid banget sih, emang obat paling ampuh tuh jajan enak. Udah masuk catetan ya, Kak!";
  }
  if (/tidur|istirahat|rebahan|bobok|capek|pijat|lelah/.test(lower)) {
    return "Setuju banget, langsung istirahat yang bener aja dulu ya, Kak. Jangan lupa minum air putih juga.";
  }
  if (/cerita|ngobrol|curhat|telpon|call|ketemu|jalan|main/.test(lower)) {
    return "Gas, langsung kabarin aja kapan Kakak luang. Siap banget dengerin kok!";
  }
  return "Siap, udah masuk dan kebaca ya, Kak! Makasih udah isi, semoga hari ini makin aman dan seru.";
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
