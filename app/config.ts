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

const SHARED_KOLOKIUM_MESSAGE = {
  bouquetHeadline: "Akhirnya kelar juga kolokiumnya!",
  bouquetSubtext:
    "Ciee udah beres kolokium! Jangan seneng dulu ya, penelitiannya masih nungguin tuh. Bercanda kok, santai dulu hari ini.",
  bouquetClosing: "Selamat ya, Kak!",
  bouquetNote: "*note: coba ketuk fotonya deh, ada yang berubah.",
};

export const SURPRISE_CONFIG: SurpriseConfig = {
  recipientName: "",
  audioUrl: "/music.mp3",
  audioStartSeconds: 45, // 00:45 (Chorus & Reff "What You Want" - CORTIS)
  audioLoopEndSeconds: 89, // 01:29 (Akhir reff "1, 2, 3, FOUR!")
  presets: {
    morning: {
      id: "morning",
      themeColor: "#fff4d6",
      introHeadline: "Halo Kak, pagi ini udah lega dong?",
      introSubtext: "Scroll pelan-pelan ke bawah dulu ya",
      ...SHARED_KOLOKIUM_MESSAGE,
      batteryPrompt: "Baterai pagi ini berapa persen, Kak?",
      checkInPrompt: "Pagi ini lagi butuh apa, Kak?",
    },
    afternoon: {
      id: "afternoon",
      themeColor: "#231229",
      introHeadline: "Wih Kak, udah lega banget nih?",
      introSubtext: "Scroll ke bawah bentar yuk",
      ...SHARED_KOLOKIUM_MESSAGE,
      batteryPrompt: "Baterai hari ini sisa berapa persen, Kak?",
      checkInPrompt: "Sore ini lagi butuh apa, Kak?",
    },
    night: {
      id: "night",
      themeColor: "#11121c",
      introHeadline: "Halo Kak, hari ini aman?",
      introSubtext: "Scroll pelan-pelan ke bawah dulu ya",
      ...SHARED_KOLOKIUM_MESSAGE,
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
