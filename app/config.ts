export interface CheckInOption {
  id: string;
  label: string;
  reply: string;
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
  /** Copy layar pembuka */
  introHeadline: string;
  introSubtext: string;
  /** Copy utama di bawah buket chamomile & lavender 3D */
  bouquetHeadline: string;
  bouquetSubtext: string;
  /** Kalimat penutup malam */
  bouquetClosing: string;
  /** Mini check-in interaktif */
  checkInPrompt: string;
  checkInOptions: CheckInOption[];
}

export const SURPRISE_CONFIG: SurpriseConfig = {
  recipientName: "",
  audioUrl: "/music.mp3",
  audioStartSeconds: 89, // 01:29
  audioLoopEndSeconds: 117, // 01:57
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
};
