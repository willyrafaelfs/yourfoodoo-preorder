import { Badge } from '@/components/ui/badge';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Nama prop mengikuti kolom status_aktif (statusAktif di skema Drizzle).
export function BadgeStatusAktif({ statusAktif }: { statusAktif: boolean }) {
  if (statusAktif) {
    return <Badge className="bg-sukses-latar text-sukses">Aktif</Badge>;
  }
  return (
    <Badge variant="outline" className="text-muted-foreground">
      Nonaktif
    </Badge>
  );
}
