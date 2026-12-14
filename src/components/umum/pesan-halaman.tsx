import { CircleCheckIcon } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Nilai ?pesan= yang dikenali. Server Action mengarahkan ke, misalnya, /admin/supplier?pesan=ditambah.
const TEKS_PESAN: Record<string, string> = {
  ditambah: 'Data berhasil ditambahkan.',
  diubah: 'Data berhasil diubah.',
  dihapus: 'Data berhasil dihapus.',
  status: 'Status berhasil diubah.',
};

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Pemakaian di halaman: const { pesan } = await searchParams; <PesanHalaman pesan={pesan} />
export function PesanHalaman({ pesan }: { pesan?: string | string[] }) {
  const kunci = Array.isArray(pesan) ? pesan[0] : pesan;
  const teks = kunci ? TEKS_PESAN[kunci] : undefined;
  if (!teks) return null;

  return (
    <Alert className="mb-4 border-sukses/30 bg-sukses-latar text-sukses">
      <CircleCheckIcon />
      <AlertDescription className="text-sukses">{teks}</AlertDescription>
    </Alert>
  );
}
