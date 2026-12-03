export interface SurpriseConfig {
  /** Opsional: nama panggilan untuk ditampilkan di akhir (atau pakai URL ?untuk=Nama) */
  recipientName: string;
  /** Path file audio di folder public/ */
  audioUrl: string;
  /** Waktu mulai lagu dalam detik (2:38 = 158 detik) */
  audioStartSeconds: number;
  /** Batas loop lagu dalam detik sebelum suara ombak di akhir (3:21 = 201 detik) */
  audioLoopEndSeconds: number;
  /** Copy layar hitam setelah tombol Coba lagi ditekan */
  stillErrorHeadline: string;
  stillErrorSubtext: string;
  /** Copy utama di bawah buket bunga 3D */
  bouquetHeadline: string;
  bouquetSubtext: string;
  /** Kalimat penutup tambahan */
  bouquetClosing: string;
}

export const SURPRISE_CONFIG: SurpriseConfig = {
  recipientName: "",
  audioUrl: "/music.mp3",
  audioStartSeconds: 158, // 02:38
  audioLoopEndSeconds: 201, // 03:21
  stillErrorHeadline: "Loh, masih error?",
  stillErrorSubtext: "Coba scroll ke bawah pelan-pelan ya",
  bouquetHeadline: "Semangat skripsi sama penelitiannya ya, Kak!",
  bouquetSubtext:
    "Semoga lancar terus prosesnya, semangat juga buat hari ini.",
  bouquetClosing: "If you need any help, just let me know!",
};
