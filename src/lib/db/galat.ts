import { catatGalat } from '@/lib/log';

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Galat aturan bisnis yang pesannya aman ditampilkan ke pengguna.
// Contoh: throw new GalatAplikasi('STOK_KURANG', 'Stok mentega tidak cukup.');
export class GalatAplikasi extends Error {
  kode: string;

  constructor(kode: string, pesan: string) {
    super(pesan);
    this.name = 'GalatAplikasi';
    this.kode = kode;
  }
}

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
export type GalatPg = {
  kode: string; // SQLSTATE, misalnya "23505"
  constraint?: string; // nama constraint, misalnya "uq_kue_nama"
  detail?: string;
};

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Drizzle versi baru membungkus galat pg di dalam `cause`, jadi `e` dan `e.cause` sama-sama diperiksa.
// Kode SQLSTATE selalu 5 karakter; ini membedakannya dari galat jaringan seperti "ECONNREFUSED".
export function ambilGalatPg(e: unknown): GalatPg | null {
  const kandidat = [e, (e as { cause?: unknown } | null)?.cause];

  for (const k of kandidat) {
    if (typeof k !== 'object' || k === null) continue;
    const g = k as { code?: unknown; constraint?: string; detail?: string };
    if (typeof g.code === 'string' && /^[0-9A-Z]{5}$/.test(g.code)) {
      // [AI] prompt: "Iya" (menyetujui: ubah ambilGalatPg agar kode 23001 diperlakukan seperti 23503)
      // FK dengan ON DELETE RESTRICT ditolak dengan kode 23001, bukan 23503. Keduanya berarti "data masih
      // dirujuk", jadi disamakan agar pesan "Gunakan tombol Nonaktifkan" di setiap modul tetap muncul.
      const kode = g.code === '23001' ? '23503' : g.code;
      return { kode, constraint: g.constraint, detail: g.detail };
    }
  }
  return null;
}

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Mengubah galat apa pun menjadi kalimat ramah untuk pengguna.
// pesanPerConstraint dipakai bila modul ingin pesan khusus, misalnya
// { uq_kue_nama: 'Nama kue sudah dipakai.' }.
export function terjemahkanGalatDb(
  e: unknown,
  pesanPerConstraint?: Record<string, string>,
): string {
  if (e instanceof GalatAplikasi) return e.message;

  // [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
  //   Tugas 9 · Willy
  // Detail teknis hanya untuk log server, tidak pernah dikirim ke browser. Galat aturan bisnis (GalatAplikasi)
  // sudah keluar di atas dan tidak dicatat, karena itu bukan kerusakan, hanya penolakan yang wajar.
  catatGalat('basis data', e);

  const galatPg = ambilGalatPg(e);
  if (!galatPg) return 'Terjadi kesalahan pada server. Silakan coba lagi.';

  if (galatPg.constraint && pesanPerConstraint?.[galatPg.constraint]) {
    return pesanPerConstraint[galatPg.constraint];
  }

  switch (galatPg.kode) {
    case '23505':
      return 'Data dengan nilai tersebut sudah ada.';
    case '23503':
      return 'Data ini masih dipakai oleh data lain.';
    case '23514':
      return 'Isian tidak memenuhi aturan data.';
    case '23502':
      return 'Ada kolom wajib yang belum diisi.';
    default:
      return 'Terjadi kesalahan pada server. Silakan coba lagi.';
  }
}
