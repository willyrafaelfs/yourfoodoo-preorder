import { LogOutIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { keluar } from '@/modul/akun-laporan/actions-sesi';

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Memakai form (POST), bukan tautan: logout mengubah data, dan tautan bisa terbuka tanpa sengaja oleh prefetch.
export function TombolKeluar() {
  return (
    <form action={keluar}>
      <Button type="submit" variant="outline" size="sm">
        <LogOutIcon aria-hidden="true" />
        Keluar
      </Button>
    </form>
  );
}
