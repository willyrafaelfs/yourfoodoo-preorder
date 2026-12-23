// [AI] prompt: "tolong buatkan untuk sus nya karna aku mau pakai google form"
//   Tugas 10 · Willy
// Cara pakai: buka https://script.google.com → Proyek baru → tempel seluruh isi berkas ini → Run buatFormSus → beri izin.
// Tautan form dicetak di Execution log (View → Logs). Kuesioner SUS standar, 10 butir berurutan, skala 1–5, semua wajib.
function buatFormSus() {
  var form = FormApp.create('Kuesioner Kegunaan Yourfoodoo (SUS)');
  form.setDescription(
    'Terima kasih sudah mencoba sistem Yourfoodoo. Pilih angka yang paling sesuai dengan kesan Anda setelah memakai sistem ini.\n' +
    '1 = Sangat tidak setuju, 5 = Sangat setuju. Tidak ada jawaban benar atau salah, dan semua butir wajib diisi.'
  );
  form.setCollectEmail(false);
  form.setShuffleQuestions(false); // butir harus berurutan

  form.addTextItem().setTitle('Kode pengguna (diisi fasilitator, misalnya P1)').setRequired(true);

  var butir = [
    'Saya rasa saya akan sering memakai sistem ini.',
    'Saya merasa sistem ini rumit tanpa perlu.',
    'Saya merasa sistem ini mudah dipakai.',
    'Saya rasa saya butuh bantuan orang teknis untuk bisa memakai sistem ini.',
    'Saya merasa fitur-fitur sistem ini terpadu dengan baik.',
    'Saya merasa ada terlalu banyak hal yang tidak konsisten di sistem ini.',
    'Saya rasa kebanyakan orang akan cepat belajar memakai sistem ini.',
    'Saya merasa sistem ini sangat merepotkan dipakai.',
    'Saya merasa yakin saat memakai sistem ini.',
    'Saya perlu belajar banyak hal sebelum bisa memakai sistem ini.'
  ];
  butir.forEach(function (teks, i) {
    form.addScaleItem()
      .setTitle((i + 1) + '. ' + teks)
      .setBounds(1, 5)
      .setLabels('Sangat tidak setuju', 'Sangat setuju')
      .setRequired(true);
  });

  Logger.log('Isi form (edit): ' + form.getEditUrl());
  Logger.log('Tautan untuk responden: ' + form.getPublishedUrl());
}
