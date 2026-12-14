// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Bentuk baku nilai kembali setiap Server Action, dipakai bersama useActionState di form.
export type HasilAksi = {
  berhasil: boolean;
  pesan?: string; // pesan umum (sukses/gagal)
  galat?: Record<string, string[] | undefined>; // galat per kolom form
  nilai?: Record<string, string>; // isian terakhir, untuk mengisi ulang form
};

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// State awal untuk useActionState(aksi, HASIL_AWAL).
export const HASIL_AWAL: HasilAksi = { berhasil: false };
