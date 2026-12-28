# Fileman

![Fileman terbang membawa folder. Temukan Duplikasi File Lintas Folder](docs/brand/fileman.jpg)

**Fileman untuk macOS** membandingkan isi file di Mac atau disk eksternal, meski namanya berbeda. Lihat kedua lokasi, pilih file yang ingin dipertahankan, lalu konfirmasi sebelum salinan lain masuk Sampah.

**100% offline.** Setelah terpasang, Fileman bisa digunakan tanpa koneksi internet, tanpa model AI, dan tanpa mengunggah file ke cloud. Semua pemeriksaan berlangsung di Mac Anda.

**Versi 2.4** · macOS 13+ · Bahasa Indonesia · Swift, AppKit & WebKit

[**Tonton demo 52 detik**](https://github.com/farisqadr/Fileman/raw/refs/heads/main/docs/brand/fileman-demo.mp4) (MP4, 720p, 4 MB) · [Instalasi](#instalasi) · [Panduan cepat](#panduan-cepat) · [Keamanan file](#keamanan-file) · [Pengembangan](#pengembangan) · [Kontribusi](#kontribusi)

## Satu video di tiga folder

Misalnya, `Liburan.mov`, `Final.mov`, dan `Liburan (1).mov` memiliki isi identik. Jika Anda memilih menyimpan file di Arsip, dua salinan di Desktop dan Unduhan bisa dipindahkan ke Sampah setelah diperiksa.

![Contoh sebelum dan sesudah. Dari tiga file berukuran total 3,6 GB menjadi satu file 1,2 GB di Arsip](docs/brand/perbandingan.jpg)

Dalam contoh ini, total ukuran dua salinan adalah **2,4 GB**. Ruang yang benar-benar kembali bergantung pada penyimpanan dan baru tersedia setelah Sampah dikosongkan. Fileman tidak mengosongkan Sampah secara otomatis.

## Fitur

| Fitur | Cara kerja |
| --- | --- |
| Pemindaian lokal | Pilih folder beserta subfoldernya. Pantau jumlah file saat dibaca dan progres verifikasi isi. |
| Pemeriksaan duplikat | Kelompokkan file tidak kosong berdasarkan ukuran, lalu bandingkan isi dengan SHA-256. |
| Tinjauan berdampingan | Bandingkan jalur salinan dan acuan. Tampilkan file di Finder atau tinjau isinya lewat Preview dan Quick Look. |
| Set media | Kelompokkan file IMG_ berdasarkan nama dan folder. Pilih efek, hasil edit, atau file asli secara terpisah. |
| Proyek pengembang | Tinjau ukuran dan lokasi `node_modules` di beberapa folder proyek, lalu pilih kandidat untuk dibersihkan. |
| Penghapusan selektif | Centang baris lintas halaman, pilih sisi yang akan dihapus, lalu periksa daftar sebelum memindahkan file ke Sampah. |
| Aksesibilitas | Jeda animasi tanpa menghentikan pekerjaan. Antarmuka juga mengikuti pengaturan Kurangi Gerakan di macOS. |

## Progres di dalam halaman

![Robot Fileman memeriksa folder, menyapu dokumen, memotongnya dengan laser dan membuangnya ke Sampah](docs/progres.gif)

Selama pemindaian atau pembersihan, Anda tetap dapat menggulir, mencari, berpindah tab, serta menggunakan Finder dan Preview. Panah di ujung panel meringkas progres. Tombol jeda hanya mengatur animasi. Gunakan **Hentikan** untuk menghentikan pekerjaan yang tersisa.

Animasi laser hanyalah ilustrasi. Fileman memindahkan file ke Sampah setelah konfirmasi dan tidak menghancurkan isinya.

## Instalasi

Internet diperlukan untuk mengunduh kode sumber dari GitHub dan memasang alat build yang belum tersedia di Mac Anda.

Siapkan Mac dengan macOS 13 atau lebih baru, Xcode Command Line Tools, Git, dan Python 3. Akses baca ke repositori diperlukan untuk melakukan kloning.

Jika Command Line Tools belum terpasang, jalankan `xcode-select --install` dan selesaikan instalasi. Kemudian jalankan perintah berikut di Terminal.

```sh
git clone https://github.com/farisqadr/Fileman.git
cd Fileman
bash build.sh
open "Fileman.app"
```

Skrip merakit antarmuka di dalam bundel aplikasi, membuat checksum, mengompilasi Swift, lalu menandatangani dan memeriksa aplikasi secara lokal (*ad hoc*). Build lokal ini tidak dinotarisasi. Node.js hanya diperlukan untuk uji antarmuka.

## Panduan cepat

![Beranda dengan pilihan folder, verifikasi SHA-256, Set media, dan node_modules](docs/beranda.png)

1. **Pilih folder.** Mulai dari folder kecil. Biarkan verifikasi SHA-256 aktif untuk mencari duplikat. Matikan jika Anda hanya memerlukan daftar file dan ukuran.
2. **Bandingkan hasil.** Buka tab **Duplikat**, lalu periksa kedua jalur. Gunakan **Finder** untuk melihat lokasinya dan **Preview** untuk memeriksa isi.
3. **Tentukan target.** Pilihan **Salinan** menghapus file di kolom salinan. Pilihan **Acuan simpan** menghapus acuan dan mempertahankan salinan pada baris yang dipilih. Acuan yang muncul berulang hanya dihitung sekali.
4. **Centang dan konfirmasi.** Gunakan tombol hapus tercentang. Periksa jalur **Hapus** dan **Simpan**. Untuk penghapusan massal atau perubahan acuan, ketik jumlah file sesuai dialog konfirmasi.
5. **Periksa kembali.** Klik **Pindai ulang** untuk memperbarui statistik. Klik **Panduan** di sudut kanan atas kapan saja untuk membuka petunjuk singkat.

![Contoh perbandingan salinan di Unduhan dan acuan di Arsip dengan satu baris tercentang](docs/duplikat.png)

*Tangkapan layar memakai data contoh. Aplikasi hasil build dimulai dengan indeks kosong.*

### Membuka folder

Di tab **Folder**, klik ikon panah di sebelah ikon Finder untuk melihat isi folder di Fileman. Pencarian dan penghapusan per kategori mengikuti batas folder tersebut beserta subfoldernya. Baris **File di akar** hanya menampilkan file langsung di lokasi awal. Gunakan panah kembali untuk memulihkan pencarian dan halaman sebelumnya.

![Daftar folder dengan tombol Finder dan Lihat isi folder berdampingan](docs/folder.png)

### Cakupan pilihan

- Ceklis di kepala tabel memilih baris yang memenuhi syarat pada **halaman aktif**. Pindah halaman mempertahankan pilihan. Mengganti filter, urutan, tab, folder, atau target penghapusan akan membatalkannya.
- **Hapus semua di kategori** mencakup **seluruh halaman** yang cocok dengan filter. Tab **Semua file** dapat memuat file unik. Di **Kandidat lain**, satu baris dapat mewakili isi folder.
- Di **Set media**, ceklis awal baris memilih anggota set yang memenuhi syarat. Ceklis jenis berlaku untuk seluruh hasil filter.

### Set media

| Pilihan | Contoh | Hal yang perlu diperiksa |
| --- | --- | --- |
| Efek | `IMG_0123.AAE` | Menghapus file pendamping bisa menghilangkan informasi edit. |
| Enhanced | `IMG_E0123.JPG` | Pastikan hasil edit yang ingin disimpan tetap tersedia. |
| Original | `IMG_0123.HEIC`, `IMG_0123.MOV` | Foto dan video dapat membentuk satu Live Photo. |

Pengelompokan berdasarkan nama membantu peninjauan. Nama yang mirip tidak membuktikan bahwa dua file identik.

## Membersihkan node_modules lintas folder

1. Klik **node_modules** di beranda. Pilih folder induk yang berisi proyek, atau tahan ⌘ untuk memilih beberapa folder. Pemindaian biasa juga memisahkan folder dependensi dari daftar file dan duplikat.
2. Periksa daftar proyek dan batalkan centang pada folder yang masih diperlukan. Ikon folder membuka lokasinya di Finder. Ukuran menunjukkan jumlah byte isi file, bukan jaminan ruang yang akan kembali.
3. Hentikan proses proyek yang sedang berjalan. Klik **Bersihkan** sekali untuk seluruh pilihan, tinjau jalur, lalu konfirmasi pemindahan ke Sampah.

![Contoh tiga kandidat node_modules dan satu folder terlindungi](docs/node_modules.png)

Pemindai hanya memilih direktori bernama persis `node_modules`. Setiap pohon dependensi dihitung dari folder terluarnya. Tautan simbolis di dalamnya tidak diikuti. Direktori dengan `package.json` yang dapat dibaca dan lockfile npm, Yarn, pnpm atau Bun yang tidak kosong menjadi kandidat. Folder yang tidak memenuhi syarat, berisi repositori, atau tidak terbaca dilindungi. Fileman memeriksa kembali metadata isi, manifest, dan lockfile sebelum memindahkan folder.

> [!WARNING]
> Kandidat bisa saja masih dipakai. Fileman tidak mendeteksi proses yang aktif dan tidak menjamin semua dependensi dapat diunduh kembali. Perubahan lokal di dalam folder ikut dipindahkan. Pulihkan dari Sampah atau instal ulang dengan pengelola paket proyek sebelum menjalankannya lagi.

## Keamanan file

> [!IMPORTANT]
> Simpan cadangan terpisah sebelum melakukan penghapusan massal. File yang isinya identik bisa memiliki metadata berbeda atau diperlukan oleh aplikasi dan cadangan lain.

- Pemindaian tidak mengubah file sumber. Aplikasi melewati tautan, sebagian folder sistem, paket aplikasi, dan metadata berawalan `._`.
- Saat menghapus duplikat, aplikasi memeriksa ulang file target dan pasangannya. Pasangan yang berubah atau tidak dapat diverifikasi akan dilewati. Untuk file tanpa acuan, periksa sendiri apakah cadangan tersedia.
- **Hentikan** menghentikan pekerjaan yang tersisa. File yang sudah dipindahkan tetap di Sampah. Aplikasi tidak mengosongkannya secara otomatis.
- Untuk memulihkan, buka Sampah di Finder, pilih file, gunakan **Kembalikan**, lalu pindai ulang folder.
- Indeks pemindaian folder disimpan dalam memori. Jangan sertakan indeks, CSV, nama file pribadi, atau jalur asli dalam laporan masalah.

## Pengembangan

| Lokasi | Tanggung jawab |
| --- | --- |
| [main.swift](main.swift) dan [FolderUI.swift](FolderUI.swift) | Jendela macOS, pemilih folder, komunikasi WebKit, konfirmasi dan status pekerjaan |
| [Scanner.swift](Scanner.swift) | Penelusuran direktori dan verifikasi SHA-256 |
| [Modules.swift](Modules.swift) dan [ModuleUI.swift](ModuleUI.swift) | Inventaris dependensi, pemilihan beberapa lokasi, konfirmasi dan pemeriksaan ulang |
| [Engine.swift](Engine.swift) | Pemeriksaan jalur, validasi rencana dan pemindahan ke Sampah |
| [app.js](app.js), [shell.html](shell.html), [components.css](components.css) | Tabel, filter, pilihan dan set media |
| [ui/](ui/) | Beranda, panduan, indikator progres dan tema Aceternity Style berbasis CSS |
| [build.py](build.py) dan [build.sh](build.sh) | Perakitan sumber daya, kompilasi dan tanda tangan lokal |

Jalankan kembali `bash build.sh` setelah mengubah kode atau tampilan. Jangan mengedit HTML hasil build secara langsung karena aplikasi memeriksa checksum saat dibuka.

### Pengujian

Setelah build, jalankan uji Swift untuk memeriksa file contoh berukuran sama, pasangan yang berubah, serta rencana yang ikut menghapus acuan pengganti.

```sh
swiftc -module-cache-path "$PWD/cache" tests/main.swift Engine.swift Scanner.swift Modules.swift -o cache/test-scan
cache/test-scan
```

Untuk menguji antarmuka, siapkan Node.js, npm, dan Google Chrome. Pasang Playwright Core di folder cache lokal.

```sh
npm install --prefix cache/ui --no-save playwright-core@1.57.0
NODE_PATH="$PWD/cache/ui/node_modules" node tests/ui.cjs
```

Uji Swift memakai proyek sementara dan folder pengganti Sampah. Uji antarmuka memakai data sintetis dan menyimulasikan komunikasi dengan macOS. Permintaan penghapusan tidak diteruskan ke Finder.

## Pemecahan masalah

| Gejala | Tindakan |
| --- | --- |
| Folder terlihat kosong | Periksa akses folder di macOS dan jumlah entri yang dilewati. Pilih folder data biasa di luar paket aplikasi. |
| Duplikat tidak muncul | Hapus filter dan pindai ulang dengan SHA-256 aktif. Periksa apakah proses sebelumnya dihentikan. |
| File dilewati saat pembersihan | Pastikan disk masih terhubung, lalu pindai ulang. Periksa keberadaan dan isi kedua file. |
| Antarmuka gagal dimuat | Bangun ulang dari direktori proyek agar sumber daya dan checksum cocok. |

## Kontribusi

Pemilik akses repositori dapat membuka [issue](https://github.com/farisqadr/Fileman/issues) dengan versi macOS, langkah reproduksi, hasil yang diharapkan, dan hasil aktual. Gunakan data contoh untuk menunjukkan masalah.

Untuk mengusulkan perubahan, buat branch dari `main`, sertakan tes yang relevan, lalu buka pull request dengan ringkasan perubahan dan hasil pengujian. Untuk perubahan pada pembersihan, jelaskan file mana yang akan dipertahankan dan bagaimana aplikasi menangani kegagalan.

## Aset Fileman

| Aset | Berkas |
| --- | --- |
| Logo vektor | [Untuk latar gelap](docs/brand/Fileman-Malam.svg) · [Untuk latar terang](docs/brand/Fileman-Siang.svg) · [Avatar](docs/brand/Avatar.svg) |
| Gambar promosi | [Banner](docs/brand/fileman.jpg) · [Pratinjau sosial](docs/brand/Social-Preview.jpg) · [Sebelum dan sesudah](docs/brand/perbandingan.jpg) |
| Video | [Demo produk dalam bahasa Indonesia](docs/brand/fileman-demo.mp4) · 52 detik, efek suara tanpa narasi |

Tangkapan layar dan video menggunakan contoh ilustratif. Lihat [lisensi](#lisensi) untuk penggunaan ulang aset.

## Lisensi

Pemilik proyek belum menetapkan lisensi sumber terbuka. Hubungi pemilik repositori untuk izin penggunaan ulang atau distribusi.
