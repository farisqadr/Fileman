# Kelola Data Ext

Aplikasi macOS berbahasa Indonesia untuk meninjau isi folder di Mac atau disk eksternal. Pemindaian berlangsung lokal. Aplikasi dimulai dengan indeks kosong dan hanya memindai folder yang Anda pilih.

## Menjalankan dari sumber

Gunakan macOS 13 atau lebih baru dengan Xcode Command Line Tools (Swift dan codesign) serta Python 3. Dari direktori proyek, jalankan

```sh
bash build.sh
open "Kelola Data Ext.app"
```

Skrip merakit antarmuka HTML, CSS, dan JavaScript di dalam bundel aplikasi, membuat checksum, mengompilasi Swift, lalu menandatangani aplikasi secara lokal (ad hoc). Jalankan ulang setelah mengubah sumber.

## Meninjau file

1. Klik **Pilih folder…**. Biarkan **Verifikasi duplikat** aktif untuk membandingkan isi file berukuran sama dengan SHA-256. Pemindaian cepat tanpa verifikasi tidak memastikan duplikat.
2. Gunakan pencarian dan filter kategori. Buka lokasi dengan **Finder** atau tinjau isi dengan **Preview** dan Quick Look.
3. Di **Set media**, centang Efek (`.AAE`), Enhanced (`IMG_E…`), atau Original (`IMG_…` lainnya). Periksa setiap pilihan. Nama yang mirip tidak menjamin isi identik.
4. Tinjau jumlah file sebelum mengonfirmasi pemindahan ke Sampah. Pilihan massal mencakup semua halaman sesuai filter dan dapat mencakup file unik. Menghapus pendamping .AAE dapat menghilangkan informasi edit. Simpan cadangan terpisah.
5. Setelah ada perubahan, klik **Pindai ulang** untuk memperbarui hasil.

Indeks pribadi, laporan CSV, serta hasil build tidak disertakan. Aplikasi menggunakan AppKit dan WebKit tanpa dependensi pihak ketiga.

## Uji pemindai

Setelah build, perintah berikut memeriksa tiga file sementara dengan ukuran sama. Dua berisi data identik dan satu berbeda.

```sh
swiftc -module-cache-path "$PWD/cache" tests/main.swift Engine.swift Scanner.swift -o cache/test-scan
cache/test-scan
```
