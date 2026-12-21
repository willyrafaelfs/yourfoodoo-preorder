import { Badge } from '@/components/ui/badge';
import { LABEL_STATUS_PESANAN } from '@/modul/katalog-pesanan/label-status';

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
// Kolom status_pesanan bertipe VARCHAR, tetapi isinya dijamin ck_pesanan_status. Kedaluwarsa bukan nilai kolom:
// itu pesanan menunggu pembayaran yang batas bayarnya lewat, jadi ditentukan pemanggil.
export function BadgeStatusPesanan({ status, kedaluwarsa = false }: { status: string; kedaluwarsa?: boolean }) {
  if (kedaluwarsa) return <Badge variant="destructive">Kedaluwarsa</Badge>;
  const label = LABEL_STATUS_PESANAN[status] ?? status;
  if (status === 'selesai') return <Badge className="bg-sukses-latar text-sukses">{label}</Badge>;
  if (status === 'dibatalkan') return <Badge variant="destructive">{label}</Badge>;
  return <Badge variant="secondary">{label}</Badge>;
}
