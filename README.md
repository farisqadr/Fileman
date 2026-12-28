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

## Menghapus file tercentang

- Di **Duplikat** atau **Perlu dijaga**, pilih **Salinan** (default) atau **Acuan simpan** sebagai target penghapusan. Salinan pada baris yang dipilih menjadi pengganti jika acuannya dihapus. Satu acuan yang muncul berulang hanya dihitung sekali.
- Centang baris satu per satu atau gunakan ceklis di kepala tabel untuk halaman aktif. Pilihan tetap ada saat berpindah halaman. Mengubah filter, urutan, tab atau target akan mengosongkan pilihan.
- Klik tombol hapus tercentang, lalu periksa jalur **Hapus** dan **Simpan**. Untuk penghapusan massal atau perubahan acuan, ketik jumlah file sesuai konfirmasi. Aplikasi memeriksa kembali kedua file dengan SHA-256 dan melewati pasangan yang tidak cocok.
- Pada **Set media**, ceklis awal baris memilih semua anggota yang memenuhi syarat. Pada **Kandidat lain**, satu baris bisa mewakili isi folder. Pada **Semua file**, pilihan dapat mencakup file unik. Tab **Folder** hanya untuk navigasi.

Untuk uji antarmuka opsional, siapkan Node.js, Google Chrome dan modul `playwright-core`, lalu jalankan `node tests/ui.cjs` setelah build. Pengujian memakai data contoh dan menampung permintaan penghapusan tanpa meneruskannya ke macOS.
