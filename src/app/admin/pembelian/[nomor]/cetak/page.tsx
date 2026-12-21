import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon, MessageCircleIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { wajibPeran } from '@/lib/auth';
import { formatTanggal } from '@/lib/util/waktu-wib';
import { buatTautanWaPo } from '@/modul/inventori-pembelian/dokumen-po';
import { DokumenPo } from '@/modul/inventori-pembelian/komponen/dokumen-po';
import { TombolCetak } from '@/modul/inventori-pembelian/komponen/tombol-cetak';
import { ambilDetailPembelianByNomor } from '@/modul/inventori-pembelian/queries';

// [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier."
//   Tugas 9 · Gerry
// Judul tab dipakai browser sebagai nama berkas saat "Simpan sebagai PDF", jadi memuat nomor PO.
// Hanya membaca nomor dari URL, tidak membaca data, sehingga tidak perlu pemeriksaan peran di sini.
export async function generateMetadata({
  params,
}: PageProps<'/admin/pembelian/[nomor]/cetak'>): Promise<Metadata> {
  const { nomor } = await params;
  return { title: `Dokumen ${nomor}` };
}

// [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier."
//   Tugas 9 · Gerry
// Menu admin berasal dari layout bersama, jadi disembunyikan lewat CSS cetak di halaman ini saja:
// sidebar (aside) dihilangkan dan grid layout dijadikan satu kolom agar dokumen memakai lebar kertas penuh.
// Tag <style> tanpa precedence dirender di tempat, sehingga ikut hilang saat admin pindah halaman.
const CSS_CETAK = `
@page { size: A4; margin: 15mm; }
@media print {
  aside { display: none !important; }
  div:has(> aside) { display: block !important; }
  main { max-width: none !important; margin: 0 !important; padding: 0 !important; }
}
`;

// [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier."
//   Tugas 9 · Gerry
// Belanja eceran tidak punya dokumen PO karena tidak dipesan ke supplier, jadi nomor EC menampilkan 404.
export default async function HalamanCetakPo({ params }: PageProps<'/admin/pembelian/[nomor]/cetak'>) {
  await wajibPeran('admin');
  const { nomor } = await params;
  const detail = await ambilDetailPembelianByNomor(nomor);
  if (!detail || detail.jenis !== 'po') notFound();

  const tautanWa = buatTautanWaPo(detail);

  return (
    <>
      <style>{CSS_CETAK}</style>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="outline" asChild>
          <Link href={`/admin/pembelian/${detail.nomor}`}>
            <ArrowLeftIcon />
            Kembali ke detail
          </Link>
        </Button>
        <div className="flex flex-wrap gap-2">
          {tautanWa && (
            <Button variant="outline" asChild>
              <a href={tautanWa} target="_blank" rel="noopener noreferrer">
                <MessageCircleIcon />
                Kirim lewat WhatsApp
              </a>
            </Button>
          )}
          <TombolCetak />
        </div>
      </div>

      <div className="mb-4 space-y-1 text-sm text-muted-foreground print:hidden">
        {!tautanWa && (
          <p>Supplier ini belum punya nomor HP, jadi PO tidak bisa dikirim lewat WhatsApp. Cetak atau simpan sebagai PDF.</p>
        )}
        {detail.status === 'diterima' && detail.tanggalDiterima && (
          <p>PO ini sudah diterima pada {formatTanggal(detail.tanggalDiterima)}. Dokumen menampilkan jumlah yang dipesan.</p>
        )}
        {detail.status === 'dibatalkan' && <p>PO ini sudah dibatalkan.</p>}
      </div>

      <DokumenPo detail={detail} />
    </>
  );
}
