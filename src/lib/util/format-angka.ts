// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Untuk jumlah bahan, takaran, dan stok (NUMERIC 3–4 desimal) dengan pemisah gaya Indonesia.
// Contoh: formatAngka("1.980") → "1,98", formatAngka("0.008") → "0,008", formatAngka(1500) → "1.500".
export function formatAngka(nilai: string | number, maksDesimal = 3): string {
  const angka = Number(nilai);
  if (Number.isNaN(angka)) return '-';

  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: maksDesimal }).format(angka);
}
