from pathlib import Path
import hashlib,plistlib,base64
h=Path('shell.html').read_text()
styles=['components.css','ui/tokens.css','ui/aceternity.css','ui/workspace.css']
h=h.replace('</style>', '\n'.join(Path(f).read_text() for f in styles)+'</style>')
h=h.replace('@@WORKSPACE@@',Path('ui/workspace.html').read_text())
h=h.replace('@@HERO@@','data:image/png;base64,'+base64.b64encode(Path('ui/fileman.png').read_bytes()).decode('ascii'))
h=h.replace('<div class="hero">','''<section id="folderbar" aria-label="Lokasi analisis">
<div class="folderHere"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 6a2 2 0 0 1 2-2h6l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM2 10h20"/></svg>
<div><span class="cap" id="sourceLabel">Beranda</span><strong id="folderName">Belum ada folder</strong></div></div>
<div class="folderActions"><label title="Membaca seluruh isi file yang ukurannya berulang. Jika dinonaktifkan, hanya nama, ukuran dan jenis yang dianalisis."><input type="checkbox" id="verify" checked>Verifikasi duplikat (SHA-256)</label>
<button id="backHome" hidden>Beranda</button><button id="rescan" hidden>Pindai ulang</button><button id="pick">Pilih folder…</button></div></section>
<div id="liveNotes" hidden></div>
<div class="hero">''')
h=h.replace('<div id="cmdbar">','''<section id="mediaBox" hidden aria-label="Pilih file media untuk dihapus">
<div class="row"><strong>Pilih file untuk dihapus</strong><button id="clearPicks" type="button">Kosongkan pilihan</button></div>
<div class="choices">
<label><input id="kind0" type="checkbox"><span><strong>Efek</strong> <code>.AAE</code><small id="kindinfo0"></small></span></label>
<label><input id="kind1" type="checkbox"><span><strong>Enhanced</strong> <code>IMG_E…</code><small id="kindinfo1"></small></span></label>
<label title="File IMG_ selain IMG_E dan .AAE, termasuk bagian video Live Photo"><input id="kind2" type="checkbox"><span><strong>Original</strong> <code>IMG_…</code><small id="kindinfo2"></small></span></label>
</div><p id="warning" hidden></p></section>
<div id="cmdbar">''')
h=h.replace('<details><summary>Cara membaca hasil', '''<details><summary>Cara memilih folder dan menghapus bagian set media</summary>
<p>Gunakan Pilih folder di aplikasi Mac. Pemindaian hanya mencakup folder pilihan dan subfoldernya. Matikan verifikasi SHA-256 untuk langsung mengelompokkan berdasarkan nama dan ukuran. Aktifkan untuk membandingkan isi file berukuran sama. Hanya isi yang sama dinyatakan identik. Tautan, paket aplikasi, metadata ._, folder sistem dan folder laporan dilewati.</p>
<p>Centang awal baris atau gunakan kotak di kepala tabel untuk memilih halaman ini. Pilihan tetap tersimpan saat berpindah halaman. Mengubah filter atau target akan mengosongkannya. Di Duplikat dan Perlu dijaga, pilihan Acuan simpan mempertahankan salinan pada baris yang dipilih. Jika satu acuan muncul beberapa kali, hanya satu file acuan yang dipindahkan. Periksa jalur Hapus dan Simpan di konfirmasi.</p>
<p>Dalam folder pilihan, Set media menampilkan file IMG_ dan .AAE, termasuk yang tidak memiliki pasangan. Efek memilih .AAE saja. Enhanced memilih media IMG_E. Original memilih media IMG_ lainnya, termasuk foto dan video Live Photo. Pemilihan jenis mencakup semua halaman yang lolos filter. Centang nama file untuk menyesuaikan. Mengubah filter atau folder mengosongkan pilihan. Hapus pilihan di satu baris hanya memproses berkas yang dicentang pada baris tersebut.</p>
<p>Pemindahan ke Sampah memerlukan konfirmasi dan dapat dihentikan. Memindahkan .AAE dapat menghilangkan informasi edit. Menghapus Original dapat memisahkan pasangan foto dan video. Simpan cadangan terpisah terutama untuk file tanpa acuan terverifikasi.</p></details>
<div id="originNotes"><details><summary>Cara membaca hasil''')
h=h.replace('<div class="foot" id="exports">','</div><div class="foot" id="exports">')
h=h.replace('Pengaturan','Pengaturan')
js=Path('ui/workspace.js').read_text()+'\n'+Path('app.js').read_text()
assert '</script>' not in js
p=Path('Fileman.app/Contents/Resources/Buka Indeks.html')
p.parent.mkdir(parents=True, exist_ok=True)
empty='{"s":{"all":0,"dirs":0},"files":[],"groups":[null],"dirs":[],"labels":["Tanpa kecocokan","Acuan simpan","Salinan satu folder","Salinan","Salinan antar folder","Media terkait","File teknis"],"folders":[],"sets":[],"other":[],"cats":{}}'
p.write_text(h.replace('@@DATA@@',empty)+'<script>\n'+js+'\n</script></body></html>\n')
digest=hashlib.sha256(p.read_bytes()).hexdigest()
Path('Digest.swift').write_text('let pinnedHash = "'+digest+'"\n')
app=Path('Fileman.app/Contents')
(app/'MacOS').mkdir(parents=True,exist_ok=True)
info=plistlib.loads(Path('Info.plist').read_bytes())
info.update(CFBundleVersion='5',CFBundleShortVersionString='2.3',NSRemovableVolumesUsageDescription='Menganalisis folder yang Anda pilih dan memindahkan hanya file yang disetujui ke Sampah.')
(app/'Info.plist').write_bytes(plistlib.dumps(info))
print(digest)
