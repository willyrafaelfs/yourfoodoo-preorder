import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
export const metadata = { title: 'Jadwal produksi' };

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Placeholder W-20. Diganti oleh pemilik modul Pembayaran & Produksi.
export default async function HalamanJadwalProduksi() {
  // [AI] prompt: "Iya, kerjakan keduanya di branch feature/willy-akun-laporan" (pasang wajibPeran di /dapur dan hapus ambilPenggunaSementara)
  //   Tugas 8 · Willy
  await wajibPeran('admin', 'staf_dapur');

  return (
    <div className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
      Jadwal produksi (W-20) menyusul.
    </div>
  );
}
