// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Semua waktu ditampilkan dalam WIB, apa pun zona waktu server (Neon/Netlify berjalan di UTC).
export const ZONA_WAKTU = 'Asia/Jakarta';

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Ditulis sendiri (bukan dari Intl) agar singkatannya pasti sama di semua komputer.
const NAMA_BULAN_SINGKAT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Mengambil tahun, bulan, hari, jam, dan menit sebuah waktu menurut jam WIB.
function ambilBagianWaktuWIB(waktu: Date) {
  const bagian = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA_WAKTU,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(waktu);

  const ambil = (jenis: Intl.DateTimeFormatPartTypes) =>
    bagian.find((b) => b.type === jenis)?.value ?? '';

  return {
    tahun: ambil('year'),
    bulan: ambil('month'),
    hari: ambil('day'),
    jam: ambil('hour'),
    menit: ambil('minute'),
  };
}

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Tanggal hari ini di WIB dalam format kolom DATE, misalnya "2026-10-30".
export function hariIniWIB(): string {
  const { tahun, bulan, hari } = ambilBagianWaktuWIB(new Date());
  return `${tahun}-${bulan}-${hari}`;
}

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Bulan ini di WIB, misalnya "2026-10". Dipakai untuk filter laporan per bulan.
export function bulanIniWIB(): string {
  return hariIniWIB().slice(0, 7);
}

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// "2026-10-30" → "30 Okt 2026". String DATE dipecah langsung, tidak lewat new Date(),
// karena new Date("2026-10-30") dianggap tengah malam UTC dan bisa bergeser satu hari.
export function formatTanggal(tanggal: string): string {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal);
  if (!cocok) return tanggal;

  const [, tahun, bulan, hari] = cocok;
  return `${Number(hari)} ${NAMA_BULAN_SINGKAT[Number(bulan) - 1]} ${tahun}`;
}

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Untuk kolom TIMESTAMPTZ (dibaca sebagai Date): → "27 Okt 2026 18.10 WIB".
export function formatWaktu(waktu: Date | string): string {
  const objekWaktu = typeof waktu === 'string' ? new Date(waktu) : waktu;
  if (Number.isNaN(objekWaktu.getTime())) return '-';

  const { tahun, bulan, hari, jam, menit } = ambilBagianWaktuWIB(objekWaktu);
  return `${Number(hari)} ${NAMA_BULAN_SINGKAT[Number(bulan) - 1]} ${tahun} ${jam}.${menit} WIB`;
}

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// "2026-10" → { awal: "2026-10-01", akhir: "2026-10-31" }, untuk WHERE tanggal BETWEEN awal AND akhir.
export function rentangBulan(bulan: string): { awal: string; akhir: string } {
  const [tahun, nomorBulan] = bulan.split('-').map(Number);
  // Hari ke-0 bulan berikutnya = hari terakhir bulan ini (Februari kabisat ikut benar).
  const hariTerakhir = new Date(Date.UTC(tahun, nomorBulan, 0)).getUTCDate();
  const bb = String(nomorBulan).padStart(2, '0');
  return {
    awal: `${tahun}-${bb}-01`,
    akhir: `${tahun}-${bb}-${String(hariTerakhir).padStart(2, '0')}`,
  };
}
