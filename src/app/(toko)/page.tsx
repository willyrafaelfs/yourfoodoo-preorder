import { JudulHalaman } from '@/components/umum/judul-halaman';
import { KatalogKue } from '@/modul/katalog-pesanan/komponen/katalog-kue';
import { ambilUrlFotoKue } from '@/modul/katalog-pesanan/foto';
import { ambilKatalogKue } from '@/modul/katalog-pesanan/queries';

// [AI] prompt: "Ganti placeholder halaman utama dengan katalog kue aktif dari basis data beserta foto, harga, dan berat sesuai wireframe W-01, serta keranjang di browser yang menyimpan id kue dan jumlah."
//   Tugas 9 · Jiyad
// Halaman terbuka tanpa login (W-01). Data kue dibaca per permintaan agar perubahan admin langsung terlihat.
export const dynamic = 'force-dynamic';

export default async function HalamanKatalog() {
  const daftarKue = await ambilKatalogKue();
  const daftar = daftarKue.map(({ foto, ...kue }) => ({ ...kue, urlFoto: ambilUrlFotoKue(foto) }));

  return (
    <>
      <JudulHalaman judul="Katalog kue" deskripsi="Pilih kue favoritmu, lalu pesan untuk tanggal yang kamu inginkan." />

      <section aria-label="Aturan pre-order" className="mb-6 rounded-lg border bg-muted/50 p-4 text-sm">
        <h2 className="mb-2 font-semibold">Aturan pre-order</h2>
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Pesan paling lambat H-2 sebelum tanggal ambil atau kirim.</li>
          <li>Kuota pesanan per tanggal terbatas; tanggal yang penuh tidak bisa dipilih.</li>
          <li>Pembayaran DP 50% atau lunas. Pesanan yang dikirim wajib DP.</li>
          <li>Bayar paling lambat 24 jam setelah memesan, bila tidak pesanan kedaluwarsa.</li>
        </ul>
      </section>

      {daftar.length === 0 ? (
        <p className="rounded-lg border p-6 text-center text-muted-foreground">Belum ada kue yang tersedia. Silakan kembali lagi nanti.</p>
      ) : (
        <KatalogKue daftar={daftar} />
      )}
    </>
  );
}
