import Link from 'next/link';
import { PencilIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BadgeStatusAktif } from '@/components/umum/badge-status-aktif';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { formatWaktu } from '@/lib/util/waktu-wib';
import type { ambilDaftarStaf } from '../queries';
import { LABEL_PERAN_STAF } from '../validasi';

// [AI] prompt: "Buat query dan halaman daftar akun staf di /admin/staf sesuai wireframe W-19 yang hanya menampilkan akun admin dan staf dapur dan hanya bisa dibuka admin."
//   Tugas 8 · Willy
// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Di HP, email pindah ke bawah nama dan tanggal dibuat disembunyikan, agar peran dan status tetap terlihat
// tanpa menggeser tabel.
export function TabelStaf({ daftar }: { daftar: Awaited<ReturnType<typeof ambilDaftarStaf>> }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama</TableHead>
          <TableHead className="hidden md:table-cell">Email</TableHead>
          <TableHead>Peran</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="hidden lg:table-cell">Dibuat</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={6} />}
        {daftar.map((akun) => (
          <TableRow key={akun.idPengguna}>
            <TableCell className="align-top whitespace-normal">
              <div className="font-medium break-words">{akun.nama}</div>
              <div className="text-xs break-all text-muted-foreground md:hidden">{akun.email}</div>
            </TableCell>
            <TableCell className="hidden align-top break-all whitespace-normal text-muted-foreground md:table-cell">
              {akun.email}
            </TableCell>
            <TableCell className="align-top">
              <Badge variant={akun.peran === 'admin' ? 'secondary' : 'outline'}>{LABEL_PERAN_STAF[akun.peran]}</Badge>
            </TableCell>
            <TableCell className="align-top">
              <BadgeStatusAktif statusAktif={akun.statusAktif} />
            </TableCell>
            <TableCell className="hidden align-top text-muted-foreground lg:table-cell">
              {formatWaktu(akun.createdAt)}
            </TableCell>
            {/* Di HP hanya ikon pensil; teks "Ubah" tetap dibaca pembaca layar lewat sr-only. */}
            <TableCell className="text-right align-top">
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/admin/staf/${akun.idPengguna}/ubah`}>
                  <PencilIcon />
                  <span className="sr-only sm:not-sr-only">Ubah</span>
                </Link>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
