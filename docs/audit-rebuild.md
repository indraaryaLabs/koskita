# Audit dan perombakan KosKita

Audit dilakukan terhadap `996b150` di cabang `master`. Pemeriksaan database terhubung bersifat baca saja dan mencakup struktur tabel, RLS, konfigurasi bucket privat, serta definisi penomoran.

| Area | Temuan | Perubahan |
| --- | --- | --- |
| Pekerjaan harian | Halaman lama memisahkan tagihan berdasarkan waktu, tetapi tombol rincian selalu membuka daftar umum. Bukti bayar sulit ditemukan dari navigasi. | Ringkasan menampilkan prioritas, bukti terbuka, penerimaan, dan hunian. Tiap tagihan langsung membuka rinciannya. |
| Kamar & penghuni | Form tambah kamar tidak mengirim properti yang diwajibkan aksi server. Tautan dari kartu kamar tidak mengisi pilihan kamar, dan salinan portal menggunakan path relatif. | Form membawa properti dan lantai, daftar punya filter serta pencarian, dan pengelola dapat menyalin atau mengirim URL portal lengkap. |
| Tagihan | Beberapa ringkasan menambahkan denda pada total yang sudah memuat denda. Daftar utama belum memuat riwayat tagihan lunas. | Satu rumus sisa tagihan, empat tampilan status, dan bukti privat yang dibuka lewat sesi pengguna. |
| Penomoran & periode | Format SQL memakai spesifier yang tidak didukung PostgreSQL. Periode pertama model anniversary tidak mengisi tanggal akhir dan jadwal belum dapat menerbitkan tagihan sebelum tanggal mulai. | Migrasi memperbaiki penomoran berurutan, periode pertama serta penerbitan sebelum jatuh tempo, dan mengenali tagihan lama berdasarkan periode atau tanggal jatuh tempo. |
| Pembayaran | Trigger AFTER berusaha mengisi nomor kwitansi, tetapi perubahan pada baris pembayaran tidak tersimpan. Pembatalan verifikasi juga tidak memperbarui saldo. | Trigger BEFORE menyimpan nomor, trigger AFTER menghitung saldo, dan penguncian per tagihan melindungi perubahan bersamaan. Portal membatasi satu bukti menunggu dan mengecek sisa tagihan. |
| Akun | Percobaan login yang gagal bisa memicu pendaftaran. URL kembali diterima tanpa aturan yang sama pada semua jalur masuk. | Login dan pendaftaran menjadi tindakan terpisah. Tujuan kembali diverifikasi sebagai path internal. |

## Referensi produk

- [Mamikos](https://help.mamikos.com/post/bagaimana-cara-melihat-tagihan-penyewa-kos-saya) memberi acuan status tagihan yang mudah dipindai. [Manajemen kamar Mamikos](https://help.mamikos.com/post/di-mana-saya-bisa-mengatur-ketersediaan-kamar) menjadi rujukan pengelompokan kamar per lantai.
- [SuperKos](https://superkos.id/aplikasi-manajemen-kos/) memberi acuan pengingat WhatsApp sesuai kebiasaan pengelola kos di Indonesia.
- [RentRedi](https://help.rentredi.com/en/collections/19731881-help-for-landlords) dan [Buildium](https://www.buildium.com/features/resident-center/) memberi acuan pembagian antara pekerjaan pengelola dan portal penghuni.
- [Apartments.com Rental Manager](https://www.apartments.com/rental-manager/maintenance) memberi acuan alur laporan, tindak lanjut, dan status perbaikan.

## Rilis

- Uji brownfield pada staging dengan database yang memuat skema lama. Jalankan migrasi baru sebelum aplikasi mengandalkan aturan bukti bayar dan pembaruan saldo.
- Periksa satu rangkaian nyata dari membuat kamar dan penghuni, penerbitan tagihan, unggah bukti, verifikasi, hingga unduh kwitansi. Demo `/demo` memakai data contoh dan tidak membutuhkan Supabase.
- Regresi baru ada di `supabase/tests/0002_payment_lifecycle_tests.sql`. Skrip lama `0001_billing_tests.sql` masih memuat `PERFORM` di luar blok PL/pgSQL dan referensi fixture yang belum dibuat. Hasil regresi baru tidak mewakili skrip lama.
- Metode QRIS yang sudah ditulis di pengaturan masih mengandalkan kode QR yang diberikan pengelola. Integrasi pembayaran atau pengiriman pesan otomatis memerlukan pekerjaan tersendiri.
