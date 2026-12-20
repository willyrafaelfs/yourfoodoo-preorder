import Link from 'next/link';
import { PencilIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BadgeStatusAktif } from '@/components/umum/badge-status-aktif';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { TombolHapus } from '@/components/umum/tombol-hapus';
import { formatWaktu } from '@/lib/util/waktu-wib';
import { hapusStaf } from '../actions-staf';
import type { ambilDaftarStaf } from '../queries';
import { LABEL_PERAN_STAF } from '../validasi';
import { TombolStatusStaf } from './tombol-status-staf';

// [AI] prompt: "Tambahkan aksi hapus dan aktifkan/nonaktifkan akun staf yang menolak menghapus atau menonaktifkan akun sendiri dan admin aktif terakhir, serta mengeluarkan akun yang dinonaktifkan dengan menghapus sesinya."
//   Tugas 8 · Willy
type PropsTabelStaf = {
  daftar: Awaited<ReturnType<typeof ambilDaftarStaf>>;
  idPenggunaMasuk: number;
};

// [AI] prompt: "Buat query dan halaman daftar akun staf di /admin/staf sesuai wireframe W-19 yang hanya menampilkan akun admin dan staf dapur dan hanya bisa dibuka admin."
//   Tugas 8 · Willy
// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// [AI] prompt: "Tambahkan aksi hapus dan aktifkan/nonaktifkan akun staf yang menolak menghapus atau menonaktifkan akun sendiri dan admin aktif terakhir, serta mengeluarkan akun yang dinonaktifkan dengan menghapus sesinya."
//   Tugas 8 · Willy
// Di layar kecil, email pindah ke bawah nama, status ke bawah peran, dan tanggal dibuat disembunyikan, agar
// semua tombol tetap terlihat tanpa menggeser tabel.
// Baris akun sendiri tidak punya tombol Nonaktifkan dan Hapus (seperti wireframe). Ini hanya tampilan; yang
// benar-benar menolak adalah Server Action-nya.
export function TabelStaf({ daftar, idPenggunaMasuk }: PropsTabelStaf) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama</TableHead>
          <TableHead className="hidden lg:table-cell">Email</TableHead>
          <TableHead>Peran</TableHead>
          <TableHead className="hidden sm:table-cell">Status</TableHead>
          <TableHead className="hidden xl:table-cell">Dibuat</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={6} />}
        {daftar.map((akun) => (
          <TableRow key={akun.idPengguna}>
            <TableCell className="align-top whitespace-normal">
              <div className="font-medium break-words">
                {akun.nama}
                {akun.idPengguna === idPenggunaMasuk && (
                  <span className="ml-1 font-normal text-muted-foreground">(Anda)</span>
                )}
              </div>
              <div className="text-xs break-all text-muted-foreground lg:hidden">{akun.email}</div>
            </TableCell>
            <TableCell className="hidden align-top break-all whitespace-normal text-muted-foreground lg:table-cell">
              {akun.email}
            </TableCell>
            <TableCell className="align-top">
              <Badge variant={akun.peran === 'admin' ? 'secondary' : 'outline'}>{LABEL_PERAN_STAF[akun.peran]}</Badge>
              <div className="mt-1 sm:hidden">
                <BadgeStatusAktif statusAktif={akun.statusAktif} />
              </div>
            </TableCell>
            <TableCell className="hidden align-top sm:table-cell">
              <BadgeStatusAktif statusAktif={akun.statusAktif} />
            </TableCell>
            <TableCell className="hidden align-top text-muted-foreground xl:table-cell">
              {formatWaktu(akun.createdAt)}
            </TableCell>
            {/* Di layar kecil hanya ikon; teks tombolnya tetap dibaca pembaca layar lewat sr-only. */}
            <TableCell className="text-right align-top">
              <div className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end">
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/admin/staf/${akun.idPengguna}/ubah`}>
                    <PencilIcon />
                    <span className="sr-only lg:not-sr-only">Ubah</span>
                  </Link>
                </Button>
                {akun.idPengguna !== idPenggunaMasuk && (
                  <>
                    <TombolStatusStaf idPengguna={akun.idPengguna} statusAktif={akun.statusAktif} />
                    <TombolHapus aksiHapus={hapusStaf.bind(null, akun.idPengguna)} namaData={`akun ${akun.nama}`} />
                  </>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
