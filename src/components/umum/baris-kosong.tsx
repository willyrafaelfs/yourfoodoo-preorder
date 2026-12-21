import { TableCell, TableRow } from '@/components/ui/table';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Satu baris selebar tabel saat daftar kosong. colSpan = jumlah kolom tabel.
export function BarisKosong({ colSpan, pesan = 'Belum ada data.' }: { colSpan: number; pesan?: string }) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} className="py-10 text-center text-muted-foreground">
        {pesan}
      </TableCell>
    </TableRow>
  );
}
