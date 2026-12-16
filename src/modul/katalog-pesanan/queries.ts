import { asc, count, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { bahanBaku, kue, resepKue } from '@/lib/db/skema';

// [AI] prompt: "Buat query pembaca data kue dan halaman daftar kue di /admin/kue sesuai wireframe W-11 yang menampilkan data langsung dari basis data."
//   Tugas 7 · Jiyad
// Jumlah bahan dihitung dari resep agar daftar selalu mengikuti data basis data.
export async function ambilDaftarKue() {
  return db
    .select({
      idKue: kue.idKue,
      namaKue: kue.namaKue,
      beratGram: kue.beratGram,
      harga: kue.harga,
      statusAktif: kue.statusAktif,
      jumlahBahan: count(resepKue.idResep),
    })
    .from(kue)
    .leftJoin(resepKue, eq(kue.idKue, resepKue.idKue))
    .groupBy(kue.idKue)
    .orderBy(asc(kue.namaKue));
}

// [AI] prompt: "Buat query pembaca data kue dan halaman daftar kue di /admin/kue sesuai wireframe W-11 yang menampilkan data langsung dari basis data."
//   Tugas 7 · Jiyad
// LEFT JOIN mempertahankan kue yang belum memiliki resep agar form tetap bisa dibuka.
export async function ambilKueBesertaResep(idKue: number) {
  const baris = await db
    .select({
      kue: {
        idKue: kue.idKue,
        namaKue: kue.namaKue,
        deskripsi: kue.deskripsi,
        beratGram: kue.beratGram,
        harga: kue.harga,
        statusAktif: kue.statusAktif,
        foto: kue.foto,
      },
      resep: {
        idResep: resepKue.idResep,
        idBahan: resepKue.idBahan,
        takaran: resepKue.takaran,
      },
      bahan: {
        namaBahan: bahanBaku.namaBahan,
        satuan: bahanBaku.satuan,
      },
    })
    .from(kue)
    .leftJoin(resepKue, eq(kue.idKue, resepKue.idKue))
    .leftJoin(bahanBaku, eq(resepKue.idBahan, bahanBaku.idBahan))
    .where(eq(kue.idKue, idKue));

  if (baris.length === 0) return null;

  return {
    ...baris[0].kue,
    resep: baris.flatMap((item) =>
      item.resep && item.bahan
        ? [
            {
              idResep: item.resep.idResep,
              idBahan: item.resep.idBahan,
              takaran: item.resep.takaran,
              namaBahan: item.bahan.namaBahan,
              satuan: item.bahan.satuan,
            },
          ]
        : [],
    ),
  };
}

// [AI] prompt: "Buat query pembaca data kue dan halaman daftar kue di /admin/kue sesuai wireframe W-11 yang menampilkan data langsung dari basis data."
//   Tugas 7 · Jiyad
// Pilihan dibatasi ke bahan aktif supaya resep baru tidak memakai bahan yang dihentikan.
export async function ambilBahanAktifUntukResep() {
  return db
    .select({
      idBahan: bahanBaku.idBahan,
      namaBahan: bahanBaku.namaBahan,
      satuan: bahanBaku.satuan,
    })
    .from(bahanBaku)
    .where(eq(bahanBaku.statusAktif, true))
    .orderBy(asc(bahanBaku.namaBahan));
}
