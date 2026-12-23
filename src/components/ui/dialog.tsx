'use client';

import { XIcon } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';

// [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=."
//   Revisi dosen · Willy
// Pop-up biasa (bukan konfirmasi seperti alert-dialog): bisa ditutup dengan tombol, Escape, atau klik di luar.
// Radix yang mengurus fokus keyboard dan peran "dialog" untuk pembaca layar.
export const Dialog = DialogPrimitive.Root;

// [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=."
//   Revisi dosen · Willy
// Tinggi dibatasi dan bisa digulir, agar rincian panjang tetap terjangkau di HP.
export function DialogContent({ className, children, ...props }: ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40" />
      <DialogPrimitive.Content
        className={cn(
          'fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-background p-4 text-foreground ring-1 ring-foreground/10 outline-none',
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close asChild>
          <Button variant="ghost" size="icon-sm" className="absolute top-3 right-3" aria-label="Tutup">
            <XIcon />
          </Button>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

// [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=."
//   Revisi dosen · Willy
export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn('pr-10 text-lg font-semibold', className)} {...props} />;
}
