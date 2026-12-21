import { formatAngka } from '@/lib/util/format-angka';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal } from '@/lib/util/waktu-wib';
import type { ambilDetailPembelianByNomor } from './queries';

// [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier."
//   Tugas 9 · Gerry
export type DetailPo = NonNullable<Awaited<ReturnType<typeof ambilDetailPembelianByNomor>>>;

// [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier."
//   Tugas 9 · Gerry
// Total dokumen PO = Σ jumlah dipesan × harga satuan, yaitu nilai pesanan yang dikirim ke supplier.
// Kolom total_biaya tidak dipakai karena setelah diterima isinya memakai jumlah nyata dan ongkir.
export function hitungTotalPo(detail: DetailPo): number {
  return detail.items.reduce(
    (total, item) => total + Number(item.qtyDipesan) * Number(item.hargaSatuan),
    0,
  );
}

// [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier."
//   Tugas 9 · Gerry
export function labelCaraTerima(caraTerima: string | null): string {
  if (caraTerima === 'ambil') return 'diambil sendiri';
  if (caraTerima === 'kirim') return 'dikirim supplier';
  return '—';
}

// [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier."
//   Tugas 9 · Gerry
// wa.me hanya menerima nomor internasional tanpa + dan tanpa 0 di depan. Form supplier sudah membatasi
// nomor ke format 08… atau 628…, jadi 08… cukup diganti 628…. Nomor lain dianggap tidak bisa dipakai.
export function ubahKeNomorWa(noHp: string | null): string | null {
  const angka = (noHp ?? '').replace(/\D/g, '');
  if (/^08\d{8,13}$/.test(angka)) return `62${angka.slice(1)}`;
  if (/^628\d{7,12}$/.test(angka)) return angka;
  return null;
}

// [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier."
//   Tugas 9 · Gerry
// Isi pesan WhatsApp sama dengan isi dokumen PO, karena wa.me tidak bisa melampirkan berkas.
// Mengembalikan null bila supplier belum punya nomor HP; tombol WA lalu tidak ditampilkan.
export function buatTautanWaPo(detail: DetailPo): string | null {
  const nomorWa = ubahKeNomorWa(detail.noHpSupplier);
  if (!nomorWa) return null;

  const baris = [
    `Halo ${detail.namaKontak ?? detail.namaToko}, kami dari Yourfoodoo ingin memesan bahan berikut.`,
    '',
    `Nomor PO: ${detail.nomor}`,
    `Tanggal: ${formatTanggal(detail.tanggal)}`,
    `Cara terima: ${labelCaraTerima(detail.caraTerima)}`,
    '',
    ...detail.items.map(
      (item, indeks) =>
        `${indeks + 1}. ${item.namaBahan}: ${formatAngka(item.qtyDipesan)} ${item.satuan} × ${formatRupiah(item.hargaSatuan)} = ${formatRupiah(Number(item.qtyDipesan) * Number(item.hargaSatuan))}`,
    ),
    '',
    `Total: ${formatRupiah(hitungTotalPo(detail))}`,
    ...(detail.catatan ? [`Catatan: ${detail.catatan}`] : []),
    '',
    `Terima kasih.`,
    detail.namaPencatat,
  ];

  return `https://wa.me/${nomorWa}?text=${encodeURIComponent(baris.join('\n'))}`;
}
