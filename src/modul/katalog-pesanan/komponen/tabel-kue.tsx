import Link from 'next/link';
import { ImageIcon, Pencil } from 'lucide-react';
import { BadgeStatusAktif } from '@/components/umum/badge-status-aktif';
import { BarisKosong } from '@/components/umum/baris-kosong';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { TombolHapus } from '@/components/umum/tombol-hapus';
import { TombolStatusKue } from './tombol-status-kue';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { hapusKue } from '../actions';
import { ambilUrlFotoKue } from '../foto';
import type { ambilDaftarKue } from '../queries';

type PropsTabelKue = {
  daftar: Awaited<ReturnType<typeof ambilDaftarKue>>;
};

// [AI] prompt: "Buat query pembaca data kue dan halaman daftar kue di /admin/kue sesuai wireframe W-11 yang menampilkan data langsung dari basis data."
//   Tugas 7 · Jiyad
// Tombol ubah dan hapus membawa ID agar aksi bekerja pada baris yang dipilih.
export function TabelKue({ daftar }: PropsTabelKue) {
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nama kue</TableHead>
            <TableHead>Berat</TableHead>
            <TableHead>Harga</TableHead>
            <TableHead>Jumlah bahan</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {daftar.length === 0 ? (
            <BarisKosong colSpan={6} pesan="Belum ada data kue." />
          ) : (
            daftar.map((item) => {
              const urlFoto = ambilUrlFotoKue(item.foto);
              return (
                <TableRow key={item.idKue}>
                  <TableCell>
                    {/* [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman." */}
                    {/*   Tugas 8 · Jiyad */}
                    <div className="flex items-center gap-3">
                      {urlFoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={urlFoto}
                          alt={`Foto ${item.namaKue}`}
                          width={40}
                          height={40}
                          className="size-10 shrink-0 rounded-md border object-cover"
                        />
                      ) : (
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                          <ImageIcon className="size-4" aria-hidden="true" />
                        </div>
                      )}
                      <span className="font-medium">{item.namaKue}</span>
                    </div>
                  </TableCell>
                  <TableCell>{item.beratGram} gr</TableCell>
                  <TableCell>{formatRupiah(item.harga)}</TableCell>
                  <TableCell>{item.jumlahBahan}</TableCell>
                  <TableCell>
                    <BadgeStatusAktif statusAktif={item.statusAktif} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/admin/kue/${item.idKue}/ubah`}>
                          <Pencil aria-hidden="true" />
                          Ubah
                        </Link>
                      </Button>
                      <TombolStatusKue
                        idKue={item.idKue}
                        statusAktif={item.statusAktif}
                      />
                      <TombolHapus
                        aksiHapus={hapusKue.bind(null, item.idKue)}
                        namaData={item.namaKue}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
