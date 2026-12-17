import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { GalatKolom } from '@/components/umum/galat-kolom';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
type PropsKolomForm = {
  label: string;
  htmlFor: string; // samakan dengan id isian, agar klik label memfokuskan isian
  wajib?: boolean;
  petunjuk?: string;
  galat?: string[];
  children: ReactNode;
};

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Susunan baku satu isian: label (+ * merah bila wajib), isian, petunjuk, lalu galat.
export function KolomForm({ label, htmlFor, wajib, petunjuk, galat, children }: PropsKolomForm) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor}>
        {label}
        {wajib && (
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      {children}
      {petunjuk && <p className="text-xs text-muted-foreground">{petunjuk}</p>}
      <GalatKolom pesan={galat} />
    </div>
  );
}
