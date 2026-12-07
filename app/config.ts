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
      introHeadline: "Pagi, Kak! Udah siap mulai hari ini?",
      introSubtext: "Pelan-pelan aja dulu, scroll ke bawah ya",
      bouquetHeadline: "Semoga hari ini berjalan lebih ringan.",
      bouquetSubtext:
        "Jangan lupa sarapan dan minum air putih dulu sebelum mulai aktivitas ya, Kak.",
      bouquetClosing: "Have a gentle morning!",
      checkInPrompt: "Pagi ini lagi butuh apa, Kak?",
      checkInOptions: [
        {
          id: "coffee",
          label: "Es kopi / teh hangat dulu",
          reply:
            "Biar melek pelan-pelan. Pelan-pelan aja mulainya, nggak usah buru-buru ya, Kak.",
        },
        {
          id: "mood",
          label: "Mood booster dikit",
          reply:
            "Semoga ada satu hal kecil hari ini yang bikin Kak senyum tanpa sadar ya.",
        },
        {
          id: "calm",
          label: "Hari yang nggak terlalu hectic",
          reply:
            "Aamiin paling kenceng. Semoga semua urusan hari ini lancar tanpa drama.",
        },
        {
          id: "sleepy",
          label: "Sebenarnya masih pengen tidur",
          reply:
            "Valid banget sih. Pelan-pelan aja kumpulin nyawanya, semangat mulai harinya ya, Kak!",
        },
      ],
    },
    afternoon: {
      id: "afternoon",
      themeColor: "#2b2338",
      introHeadline: "Gimana hari ini sejauh ini, Kak?",
      introSubtext: "Istirahat sebentar yuk, scroll pelan-pelan ya",
      bouquetHeadline: "Udah setengah jalan lebih, keren banget.",
      bouquetSubtext:
        "Kalau mulai capek, nggak apa-apa banget kok buat pause sebentar dan tarik napas.",
      bouquetClosing: "Take it easy this afternoon!",
      checkInPrompt: "Sore ini lagi pengen apa, Kak?",
      checkInOptions: [
        {
          id: "treat",
          label: "Jajan manis / es kopi sore",
          reply:
            "Wajib banget sih buat nge-charge mood di jam-jam rawan ngantuk kayak gini.",
        },
        {
          id: "break",
          label: "Rebahan 15 menit aja",
          reply:
            "Ambil break bentar nggak bikin dunia runtuh kok. Istirahat dulu ya, Kak.",
        },
        {
          id: "finish",
          label: "Cepat-cepat beres hari ini",
          reply:
            "Tinggal dikit lagi kok, habis ini waktunya lepas dari semua urusan hari ini.",
        },
        {
          id: "vent",
          label: "Cerita dikit soal hari ini",
          reply:
            "Kapan pun lagi pengen cerita — mau panjang atau cuma keluh kesah singkat — aku selalu siap dengerin kok.",
        },
      ],
    },
    night: {
      id: "night",
      themeColor: "#121826",
      introHeadline: "Capek ya hari ini, Kak?",
      introSubtext: "Tarik napas bentar, terus scroll pelan-pelan ya",
      bouquetHeadline: "Hari yang hectic akhirnya selesai juga.",
      bouquetSubtext:
        "Makasih udah bertahan sampai malam ini. Sekarang waktunya istirahat ya, Kak.",
      bouquetClosing: "Have a good rest tonight!",
      checkInPrompt: "Lagi butuh apa nih, Kak?",
      checkInOptions: [
        {
          id: "sleep",
          label: "Tidur 8 jam tanpa alarm",
          reply:
            "Setuju banget. HP-nya di-silent dulu ya, dunia bisa nunggu sampai besok pagi.",
        },
        {
          id: "treat",
          label: "Jajan manis / es kopi",
          reply:
            "Deserve banget sih setelah hari yang padat. Besok jangan lupa jajan yang bikin mood naik ya.",
        },
        {
          id: "recharge",
          label: "Diem dulu, recharge energi",
          reply:
            "Nggak apa-apa banget kok buat pause sebentar. Take all the quiet time you need malam ini.",
        },
        {
          id: "vent",
          label: "Cerita dikit soal hari ini",
          reply:
            "Kapan pun lagi pengen cerita — mau panjang atau cuma keluh kesah singkat — aku selalu siap dengerin kok.",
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
