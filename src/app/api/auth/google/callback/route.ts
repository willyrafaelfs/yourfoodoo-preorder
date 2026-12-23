import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { ambilBerandaPeran, ambilLanjutAman, buatSesi } from '@/lib/auth';
import { catatGalat } from '@/lib/log';
import {
  ambilProfilGoogle,
  ambilUrlCallback,
  bacaSimpananGoogle,
  cariAtauBuatAkunGoogle,
  jawabanHalamanGalat,
  NAMA_COOKIE_GOOGLE,
  PATH_COOKIE_GOOGLE,
} from '@/modul/akun-laporan/login-google';

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// GET /api/auth/google/callback?code=...&state=...  (dipanggil browser setelah pengguna setuju di Google)
// Alur: cocokkan state → tukar code dengan profil → tolak email belum terverifikasi → cari/buat pelanggan
//       → buat sesi → buka tujuan, atau /profil bila no_hp/alamat belum diisi.
// [AI] prompt: "Izinkan admin dan staf dapur masuk dengan Google bila emailnya sudah terdaftar di tabel pengguna, arahkan sesuai perannya, tolak akun Google lain yang mencoba memakai akun yang sudah terhubung, lepaskan hubungan Google saat email staf diganti, lalu ganti email admin dan satu staf dapur di data awal dengan Gmail uji yang saya berikan."
//   Revisi dosen · Willy
// Sekarang admin dan staf juga lewat sini: mereka langsung ke /admin atau /dapur, tanpa pemeriksaan profil.
export async function GET(request: NextRequest) {
  const parameter = request.nextUrl.searchParams;
  const cookieStore = await cookies();
  const simpanan = bacaSimpananGoogle(cookieStore.get(NAMA_COOKIE_GOOGLE)?.value);
  // Sekali pakai: state dan verifier tidak boleh dipakai ulang, berhasil maupun gagal.
  cookieStore.delete({ name: NAMA_COOKIE_GOOGLE, path: PATH_COOKIE_GOOGLE });

  // Pengguna menekan "Batal" di halaman Google → Google mengirim ?error=access_denied.
  if (parameter.get('error')) {
    return jawabanHalamanGalat('Login Google dibatalkan. Silakan coba lagi bila ingin masuk.', 400);
  }

  const state = parameter.get('state');
  const code = parameter.get('code');
  // State tidak cocok berarti permintaan ini bukan kelanjutan dari tombol "Masuk dengan Google" di browser
  // ini (cookie sudah lewat 10 menit, dibuka di browser lain, atau ada yang memalsukan URL).
  if (!simpanan || !state || state !== simpanan.state || !code) {
    return jawabanHalamanGalat('Permintaan login tidak sah atau sudah kedaluwarsa. Silakan ulangi dari halaman masuk.', 400);
  }

  let tujuan: string;
  try {
    const profil = await ambilProfilGoogle(code, simpanan.verifier, ambilUrlCallback(request.nextUrl.origin));
    // Email yang belum diverifikasi Google belum tentu milik orang ini, jadi tidak boleh dipakai untuk
    // mencocokkan akun yang sudah ada.
    if (!profil.emailTerverifikasi) {
      return jawabanHalamanGalat('Email akun Google ini belum terverifikasi. Silakan verifikasi email di Google dulu.', 403);
    }

    const hasil = await cariAtauBuatAkunGoogle(profil);
    if (!hasil.diterima) {
      return jawabanHalamanGalat(hasil.pesan, 403);
    }

    // Sesi sama persis dengan login admin/staf: baris di tabel sesi + cookie yf_sesi.
    await buatSesi(hasil.idPengguna);
    // Isi cookie bisa diubah pemilik browser, jadi tujuannya diperiksa ulang.
    const lanjut = ambilLanjutAman(simpanan.lanjut);
    // [AI] prompt: "Izinkan admin dan staf dapur masuk dengan Google bila emailnya sudah terdaftar di tabel pengguna, arahkan sesuai perannya, tolak akun Google lain yang mencoba memakai akun yang sudah terhubung, lepaskan hubungan Google saat email staf diganti, lalu ganti email admin dan satu staf dapur di data awal dengan Gmail uji yang saya berikan."
    //   Revisi dosen · Willy
    // ?lanjut= adalah halaman pelanggan (misalnya /checkout), jadi tidak dipakai untuk admin dan staf.
    if (hasil.peran !== 'pelanggan') tujuan = ambilBerandaPeran(hasil.peran);
    else tujuan = hasil.sudahLengkap ? lanjut : `/profil?lanjut=${encodeURIComponent(lanjut)}`;
  } catch (e) {
    // Detail (jawaban Google, galat basis data) hanya di log server.
    // [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
    //   Tugas 9 · Willy
    catatGalat('login google: callback', e);
    return jawabanHalamanGalat('Login Google gagal. Silakan coba lagi beberapa saat lagi.', 500);
  }

  // Di luar try/catch karena redirect() bekerja dengan melempar error khusus.
  redirect(tujuan);
}
