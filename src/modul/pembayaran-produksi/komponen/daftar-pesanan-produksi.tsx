import { Badge } from '@/components/ui/badge';
import { LABEL_STATUS_PESANAN } from '@/modul/katalog-pesanan/label-status';
import type { ambilJadwalProduksi } from '../queries';
import { TombolProduksi } from './tombol-produksi';

// [AI] prompt: "Ganti placeholder /dapur dengan jadwal produksi per tanggal ambil atau kirim yang menampilkan rekap jumlah per rasa serta daftar pesanan terkonfirmasi, diproduksi, dan siap beserta isinya, mobile-first sesuai wireframe W-20."
//   Tugas 9 · Adelio
// Satu kartu per pesanan, ditulis besar untuk dibaca di HP saat tangan sedang kotor. Staf dapur mendapat tombol Mulai produksi dan Tandai siap.
export function DaftarPesananProduksi({
  daftar,
  bolehAksi,
}: {
  daftar: Awaited<ReturnType<typeof ambilJadwalProduksi>>['pesanan'];
  bolehAksi: boolean; // hanya staf dapur; admin melihat jadwal tanpa tombol
}) {
  if (daftar.length === 0) {
    return <p className="rounded-lg border p-6 text-center text-muted-foreground">Tidak ada pesanan untuk tanggal ini.</p>;
  }

  return (
    <ul className="grid gap-3">
      {daftar.map((pesanan) => (
        <li key={pesanan.kodePesanan} className="rounded-lg border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">
              {pesanan.kodePesanan} · {pesanan.metodeTerima === 'kirim' ? 'Kirim' : 'Ambil'}
            </p>
            <Badge variant={pesanan.statusPesanan === 'siap' ? 'default' : 'secondary'}>
              {LABEL_STATUS_PESANAN[pesanan.statusPesanan] ?? pesanan.statusPesanan}
            </Badge>
          </div>
          <p className="mt-2 text-base">{pesanan.isi.map((item) => `${item.namaKue} ×${item.qty}`).join(', ')}</p>
          {pesanan.catatan && <p className="mt-1 text-sm text-muted-foreground">Catatan: {pesanan.catatan}</p>}
          {bolehAksi && pesanan.statusPesanan === 'terkonfirmasi' && (
            <TombolProduksi kodePesanan={pesanan.kodePesanan} aksi="mulai" />
          )}
          {bolehAksi && pesanan.statusPesanan === 'diproduksi' && (
            <TombolProduksi kodePesanan={pesanan.kodePesanan} aksi="siap" />
          )}
        </li>
      ))}
    </ul>
  );
}
