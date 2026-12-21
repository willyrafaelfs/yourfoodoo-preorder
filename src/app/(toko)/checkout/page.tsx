import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPelangganLengkap } from '@/lib/auth';
import { db } from '@/lib/db';
import { pengguna } from '@/lib/db/skema';
import { eq } from 'drizzle-orm';
import { FormCheckout } from '@/modul/katalog-pesanan/komponen/form-checkout';
import { ambilKatalogKue, ambilPilihanTanggal } from '@/modul/katalog-pesanan/queries';

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
export const metadata = { title: 'Checkout' };
export const dynamic = 'force-dynamic';

// W-04. Hanya pelanggan dengan profil lengkap (no_hp dan alamat) yang boleh sampai sini.
export default async function HalamanCheckout() {
  const pelanggan = await wajibPelangganLengkap('/checkout');

  // Alamat profil menjadi isian awal alamat kirim; pelanggan boleh mengubahnya untuk pesanan ini saja.
  const [profil] = await db
    .select({ alamat: pengguna.alamat })
    .from(pengguna)
    .where(eq(pengguna.idPengguna, pelanggan.idPengguna))
    .limit(1);

  const [daftarKue, pilihanTanggal] = await Promise.all([ambilKatalogKue(), ambilPilihanTanggal()]);

  return (
    <>
      <JudulHalaman judul="Checkout" deskripsi="Periksa pesananmu, lalu pilih cara terima, tanggal, dan skema bayar." />
      <FormCheckout
        daftarKue={daftarKue.map(({ idKue, namaKue, harga }) => ({ idKue, namaKue, harga }))}
        pilihanTanggal={pilihanTanggal}
        alamatAwal={profil?.alamat ?? ''}
      />
    </>
  );
}
