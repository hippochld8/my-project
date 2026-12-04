export interface SurpriseConfig {
  /** Opsional: nama panggilan untuk ditampilkan di akhir (atau pakai URL ?untuk=Nama) */
  recipientName: string;
  /** Path file audio di folder public/ */
  audioUrl: string;
  /** Waktu mulai lagu dalam detik (0:48 = 48 detik) */
  audioStartSeconds: number;
  /** Batas loop lagu dalam detik sebelum suara tepuk tangan studio (3:32 = 212 detik) */
  audioLoopEndSeconds: number;
  /** Copy layar pembuka */
  introHeadline: string;
  introSubtext: string;
  /** Copy utama di bawah buket tulip 3D */
  bouquetHeadline: string;
  bouquetSubtext: string;
  /** Kalimat penutup weekend */
  bouquetClosing: string;
}

export const SURPRISE_CONFIG: SurpriseConfig = {
  recipientName: "",
  audioUrl: "/music.mp3",
  audioStartSeconds: 48, // 00:48
  audioLoopEndSeconds: 212, // 03:32
  introHeadline: "Udah nggak error lagi kok",
  introSubtext: "Coba scroll ke bawah pelan-pelan ya",
  bouquetHeadline: "You’re doing amazing every day, I hope you know that!",
  bouquetSubtext:
    "Jangan lupa istirahat dan nikmatin waktu luangnya ya, Kak.",
  bouquetClosing: "Happy weekend, Kak!",
};
