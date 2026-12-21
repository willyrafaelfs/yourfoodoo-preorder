// [AI] prompt: "Ganti placeholder halaman utama dengan katalog kue aktif dari basis data beserta foto, harga, dan berat sesuai wireframe W-01, serta keranjang di browser yang menyimpan id kue dan jumlah."
//   Tugas 9 · Jiyad
// Keranjang hanya disimpan di browser dan hanya berisi idKue + jumlah. Harga TIDAK disimpan di sini:
// server mengambil harga dari tabel kue saat pesanan dibuat, jadi keranjang yang diubah lewat DevTools tidak berpengaruh.
export type ItemKeranjang = { idKue: number; jumlah: number };

export const KUNCI_KERANJANG = 'yf_keranjang';
export const JUMLAH_MAKS_PER_RASA = 50;

// [AI] prompt: "Ganti placeholder halaman utama dengan katalog kue aktif dari basis data beserta foto, harga, dan berat sesuai wireframe W-01, serta keranjang di browser yang menyimpan id kue dan jumlah."
//   Tugas 9 · Jiyad
// localStorage bisa gagal (mode privat, penyimpanan penuh, data rusak), jadi semua akses dibungkus try/catch.
export function bacaKeranjang(): ItemKeranjang[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KUNCI_KERANJANG) ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.flatMap((item) => {
      const idKue = Number(item?.idKue);
      const jumlah = Number(item?.jumlah);
      const sah =
        Number.isInteger(idKue) && idKue > 0 && Number.isInteger(jumlah) && jumlah >= 1 && jumlah <= JUMLAH_MAKS_PER_RASA;
      return sah ? [{ idKue, jumlah }] : [];
    });
  } catch {
    return [];
  }
}

// [AI] prompt: "Ganti placeholder halaman utama dengan katalog kue aktif dari basis data beserta foto, harga, dan berat sesuai wireframe W-01, serta keranjang di browser yang menyimpan id kue dan jumlah."
//   Tugas 9 · Jiyad
export function simpanKeranjang(isi: ItemKeranjang[]): void {
  try {
    localStorage.setItem(KUNCI_KERANJANG, JSON.stringify(isi));
  } catch {
    // Penyimpanan ditolak browser: keranjang tetap berjalan di layar, hanya tidak bertahan setelah halaman ditutup.
  }
}

// [AI] prompt: "Ganti placeholder halaman utama dengan katalog kue aktif dari basis data beserta foto, harga, dan berat sesuai wireframe W-01, serta keranjang di browser yang menyimpan id kue dan jumlah."
//   Tugas 9 · Jiyad
export function kosongkanKeranjang(): void {
  try {
    localStorage.removeItem(KUNCI_KERANJANG);
  } catch {
    // Tidak ada yang perlu dilakukan bila penyimpanan tidak bisa diakses.
  }
}
