# Prioritas Lab

Simulasi antrean perbaikan komputer dengan **Fuzzy Mamdani**. Aplikasi menghitung skor prioritas dari jumlah komputer terdampak dan waktu menuju praktikum.

<picture>
  <source media="(max-width: 600px)" srcset="docs/screens/prioritas-phone.jpg">
  <img width="100%" src="docs/screens/prioritas-showcase.jpg" alt="Saat praktikum Lab A semakin dekat, skornya naik dari 17,59 menjadi 62,08 dan melampaui Lab B.">
</picture>

**Layar aplikasi dengan kasus simulasi** · [24 jam](docs/screens/awal-desktop.png) · [1 jam](docs/screens/ubah-hp.png) · [Antrean dan aturan aktif](docs/screens/antrean-desktop.png)

## Kapan urutan antrean berubah?

Delapan komputer di Lab A bermasalah, sementara di Lab B hanya tiga. Lab B didahulukan karena praktikumnya mulai satu jam lagi. Kalau jadwal Lab A dimajukan dari 24 jam menjadi satu jam lagi, skornya naik dari **17,59** ke **62,08**, melewati Lab B yang mendapat **50,00**.

## Menjalankan program

Unduh dan ekstrak ZIP repositori ini, lalu buka `index.html` dengan Chrome atau Edge. Aplikasi memakai HTML, CSS, dan JavaScript. Perhitungan dilakukan di peramban dan bisa dijalankan offline.

1. Di beranda, pilih **24 jam** atau **1 jam** untuk melihat perubahan urutan dua kasus contoh.
2. Klik **Buka simulasi**. Skenario yang dipilih ikut terbawa ke antrean.
3. Pilih kasus, klik **Edit kasus**, ubah isian, lalu klik **Hitung ulang**. Gunakan **Tambah kasus** untuk memasukkan kasus lain.
4. Lihat aturan aktif dan buka **Kurva dan hitungan Mamdani** pada panel hasil. Bagian **Model Mamdani** memuat grafik fungsi keanggotaan dan basis sembilan aturan.

Antrean memakai skor sebelum pembulatan dan mempertahankan urutan masuk untuk skor yang sama. Perubahan kasus berlangsung selama halaman terbuka.

## Cara menghitung skor

| Variabel | Rentang | Fungsi keanggotaan |
|---|---|---|
| Komputer terdampak | 1–30 unit bulat | Sedikit `[1,1,5,11]`, sedang `[5,14,23]`, banyak `[17,23,30,30]` |
| Waktu menuju praktikum | 0–48 jam, dapat berupa bilangan desimal | Segera `[0,0,2,6]`, dekat `[2,12,24]`, masih lama `[12,30,48,48]` |
| Skor prioritas | 0–100 poin | Rendah `[0,0,20,40]`, sedang `[25,50,75]`, tinggi `[60,80,100,100]` |

Tiga titik membentuk segitiga dan empat titik membentuk trapesium. Waktu menuju praktikum adalah selisih dari saat penilaian sampai jadwal mulai.

| Komputer terdampak | Masih lama | Dekat | Segera |
|---|---|---|---|
| Sedikit | R1 Rendah | R2 Rendah | R3 Sedang |
| Sedang | R4 Rendah | R5 Sedang | R6 Tinggi |
| Banyak | R7 Sedang | R8 Tinggi | R9 Tinggi |

1. **Fuzzifikasi.** Ubah kedua input menjadi derajat keanggotaan pada kategorinya.
2. **Evaluasi dan implikasi.** Ambil MIN dari dua derajat untuk mendapat kekuatan aturan α. Potong fungsi keanggotaan output pada α.
3. **Agregasi.** Ambil MAX dari kontribusi aturan di setiap titik skor.
4. **Centroid diskret.** Hitung `Σ(z × μ) / Σ μ` untuk titik 0, 0,1, hingga 100. Skala 0–100 menyatakan skor prioritas.

Untuk **8 unit dan 1 jam**, derajat sedikit = `(11 − 8) / (11 − 5) = 0,50`, sedang = `(8 − 5) / (14 − 5) = 1/3`, dan segera = `1`. R3 menghasilkan prioritas sedang dengan α = 0,50, sedangkan R6 menghasilkan prioritas tinggi dengan α = 1/3. Dua kurva dipotong dan digabungkan. Hasil centroid adalah `17.686,4549 / 284,8893 ≈ 62,08`.

## Hasil uji simulasi

| Kasus | Unit | Jam | Skor | Aturan aktif |
|---|---:|---:|---:|---|
| Lab A awal | 8 | 24 | 17,59 | R1 dan R4 |
| Lab B | 3 | 1 | 50,00 | R3 |
| Lab A setelah waktu diubah | 8 | 1 | 62,08 | R3 dan R6 |
| Lab C | 22 | 1 | 83,83 | R6 dan R9 |

Awalnya Lab B berada di urutan pertama. Setelah sisa waktu Lab A diubah menjadi 1 jam, Lab A naik ke urutan pertama. Pada waktu yang sama, skenario 22 unit memperoleh skor lebih tinggi daripada skenario 8 unit.

Eksekusi pada 24 November 2026 menguji seluruh **1.470 pasangan input bilangan bulat**, seluruhnya menghasilkan skor dalam rentang dan memiliki aturan aktif. Nilai desimal waktu juga diuji. Pada grid bilangan bulat terdapat **118** kenaikan skor ketika sisa waktu bertambah satu jam dan **145** penurunan skor ketika jumlah komputer bertambah satu unit. Contohnya, 21 unit dengan sisa waktu 5 dan 6 jam masing-masing menghasilkan 66,60 dan 69,13. Pembalikan lokal dapat terjadi ketika pergeseran derajat mengubah luas dan pusat kurva output. Parameter serta basis aturan disusun sebagai asumsi simulasi dan perlu dievaluasi dengan teknisi sebelum dipakai untuk keputusan nyata.

Uji aplikasi lokal di Chrome mencakup pengurutan awal, edit, tambah, batal, input tidak valid, input desimal, grafik, navigasi keyboard, pemuatan ulang, dan layout pada lebar 320, 390, 768, dan 1280 piksel.

## Berkas program

- `mamdani.js` mendefinisikan fungsi keanggotaan, tabel aturan, dan perhitungan skor.
- `app.js` menghubungkan mesin Mamdani ke formulir, antrean, dan grafik.
- `index.html` dan `landing.js` menjalankan demo di beranda.
- `simulasi.html` dan `style.css` mendefinisikan struktur dan tampilan.
- `motion.js` menangani transisi angka. Aset antarmuka TasteSkill dengan lisensi MIT disertakan di `assets/motion/`. Lisensinya tersedia di `TASTESKILL-LICENSE.txt`.

Rancangan studi kasus, skenario, dan angka parameter dibuat untuk proyek ini. [Dokumentasi proses inferensi fuzzy MathWorks](https://www.mathworks.com/help/fuzzy/fuzzy-inference-process.html) dapat dipakai untuk mempelajari istilah metode.

## Konteks proyek

Proyek Pengganti UAS Artificial Intelligence, Kelas A
Teknik Informatika, UIN Maulana Malik Ibrahim Malang
