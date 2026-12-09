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
  bouquetNote: string;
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
    label: "Ada cerita random nih",
    reply:
      "Gas, langsung tumpahin aja di chat. Mau cerita serius atau kejadian aneh hari ini juga siap dengerin kok.",
  },
  {
    id: "snack",
    label: "Lagi pengen jajan sesuatu",
    reply:
      "Valid banget sih, abis capek emang obatnya jajan. Lagi kepikiran yang manis, gurih, atau es kopi nih, Kak?",
  },
  {
    id: "bored",
    label: "Lagi bosen, butuh hiburan",
    reply:
      "Kebetulan banget nih, chat aja ya. Mau bahas hal random, tebak-tebakan garing, atau ngobrol ngalor ngidul juga hayuk.",
  },
  {
    id: "nothing",
    label: "Ga butuh apa apa sih",
    reply:
      "Sip lah kalau gitu, berarti hari ini aman terkendali. Jangan lupa minum air putih sama istirahat yang bener ya, Kak.",
  },
];

const SHARED_BOUQUET_MESSAGE = {
  bouquetHeadline: "Hadiah kecil buat yang hebat kemarin.",
  bouquetSubtext:
    "Ini buat Kakak yang kemarin udah capek-capek ngerjain penelitiannya. Udah ya jangan nangis lagi, nanti cantiknya luntur... eh engga deng, Kakak mah bakal selalu cantik, ga bakal luntur kok.",
  bouquetClosing: "Bangga banget sama Kakak!",
  bouquetNote: "*note: sesuai janji ya, kali ini bunganya udah dibanyakin.",
};

export const SURPRISE_CONFIG: SurpriseConfig = {
  recipientName: "",
  audioUrl: "/music.mp3",
  audioStartSeconds: 52, // 00:52 (LUGIA - Memikat)
  audioLoopEndSeconds: 88, // 01:28
  presets: {
    morning: {
      id: "morning",
      themeColor: "#cfe5f7",
      introHeadline: "Halo Kak, pagi ini aman?",
      introSubtext: "Scroll pelan-pelan dulu ya",
      ...SHARED_BOUQUET_MESSAGE,
      batteryPrompt: "Baterai pagi ini berapa persen, Kak?",
      checkInPrompt: "Pagi ini lagi butuh apa, Kak?",
      checkInOptions: SHARED_CHECK_IN_OPTIONS,
    },
    afternoon: {
      id: "afternoon",
      themeColor: "#1e1c38",
      introHeadline: "Halo Kak, hari ini aman?",
      introSubtext: "Break bentar yuk, scroll ke bawah ya",
      ...SHARED_BOUQUET_MESSAGE,
      batteryPrompt: "Baterai hari ini sisa berapa persen, Kak?",
      checkInPrompt: "Sore ini lagi butuh apa, Kak?",
      checkInOptions: SHARED_CHECK_IN_OPTIONS,
    },
    night: {
      id: "night",
      themeColor: "#0a1020",
      introHeadline: "Halo Kak, hari ini gimana?",
      introSubtext: "Tarik napas dulu, scroll pelan-pelan ya",
      ...SHARED_BOUQUET_MESSAGE,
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
