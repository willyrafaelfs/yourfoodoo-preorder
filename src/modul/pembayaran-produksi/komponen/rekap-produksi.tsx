import { formatAngka } from '@/lib/util/format-angka';

// [AI] prompt: "Ganti placeholder /dapur dengan jadwal produksi per tanggal ambil atau kirim yang menampilkan rekap jumlah per rasa serta daftar pesanan terkonfirmasi, diproduksi, dan siap beserta isinya, mobile-first sesuai wireframe W-20."
//   Tugas 9 · Adelio
// Ringkasan untuk belanja dan adonan: berapa kue per rasa yang harus jadi pada tanggal ini.
export function RekapProduksi({
  jumlahPesanan,
  rekap,
}: {
  jumlahPesanan: number;
  rekap: { idKue: number; namaKue: string; jumlah: number }[];
}) {
  const totalKue = rekap.reduce((total, baris) => total + baris.jumlah, 0);

  return (
    <section aria-label="Rekap produksi" className="rounded-lg bg-muted p-4">
      <h2 className="font-semibold">
        Rekap {formatAngka(jumlahPesanan)} pesanan · {formatAngka(totalKue)} kue
      </h2>
      {rekap.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">Belum ada pesanan yang perlu diproduksi.</p>
      ) : (
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {rekap.map((baris) => (
            <li key={baris.idKue} className="flex justify-between gap-2">
              <span>{baris.namaKue}</span>
              <span className="font-semibold tabular-nums">{formatAngka(baris.jumlah)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
