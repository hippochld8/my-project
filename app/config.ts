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
      checkInOptions: [
        {
          id: "coffee",
          label: "Es kopi / teh hangat dulu",
          reply:
            "Wajib sih biar melek pelan-pelan. Semangat mulai harinya ya, Kak.",
        },
        {
          id: "mood",
          label: "Mood booster dikit",
          reply:
            "Semoga ada hal seru hari ini yang bikin mood naik ya.",
        },
        {
          id: "calm",
          label: "Hari yang nggak terlalu hectic",
          reply:
            "Aamiin paling kenceng. Semoga urusan hari ini lancar semua.",
        },
        {
          id: "sleepy",
          label: "Sebenarnya masih ngantuk",
          reply:
            "Valid banget sih haha. Pelan-pelan aja mulainya ya, Kak.",
        },
      ],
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
      checkInPrompt: "Sore ini lagi pengen apa, Kak?",
      checkInOptions: [
        {
          id: "treat",
          label: "Jajan manis / es kopi sore",
          reply:
            "Cocok banget sih buat ngusir ngantuk jam segini.",
        },
        {
          id: "break",
          label: "Rebahan 15 menit aja",
          reply:
            "Gas, istirahat bentar biar nggak makin capek ya, Kak.",
        },
        {
          id: "finish",
          label: "Cepat-cepat beres hari ini",
          reply:
            "Dikit lagi kok, habis ini udah bebas dari kerjaan hari ini.",
        },
        {
          id: "vent",
          label: "Cerita dikit soal hari ini",
          reply:
            "Kalau lagi pengen cerita, chat aja ya. Bebas mau singkat atau panjang.",
        },
      ],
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
      checkInOptions: [
        {
          id: "sleep",
          label: "Tidur 8 jam tanpa alarm",
          reply:
            "Setuju banget. HP-nya di-silent dulu aja, lanjut besok pagi.",
        },
        {
          id: "treat",
          label: "Jajan manis / es kopi",
          reply:
            "Deserve banget sih abis hari yang padet. Besok jajan yang enak ya.",
        },
        {
          id: "recharge",
          label: "Diem dulu, recharge energi",
          reply:
            "Santai aja, nggak usah ngapa-ngapain dulu malam ini.",
        },
        {
          id: "vent",
          label: "Cerita dikit soal hari ini",
          reply:
            "Kalau lagi pengen cerita, chat aja ya. Bebas mau singkat atau panjang.",
        },
      ],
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
