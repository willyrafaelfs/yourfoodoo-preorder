// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Pesan galat di bawah satu isian form, misalnya dari state.galat?.nama_toko.
export function GalatKolom({ pesan }: { pesan?: string[] }) {
  if (!pesan || pesan.length === 0) return null;

  return (
    <p className="text-xs font-medium text-destructive" role="alert">
      {pesan.join(' ')}
    </p>
  );
}
