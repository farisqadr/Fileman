// The welcome screen preserves the current in-memory index and selections.
function showHome(home){
 document.body.classList.toggle('atHome',home);
 $('welcome').hidden=!home;
 $('resume').hidden=!activeScan&&!baseline.files.length;
 $('resume').textContent=activeScan?'Kembali ke hasil':'Buka indeks HDD';
 $('startVerify').checked=$('verify').checked;
 if(home||window.scrollY<5)window.scrollTo(0,0);
}
function initWorkspace(){
 const rays=$('rays');
 for(let i=0;i<17;i++){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d','M-20 '+(80+i*13)+' C230 '+(340-i*13)+' 330 '+(74+i*6)+' 600 146 S990 '+(310-i*15)+' 1220 '+(40+i*14));
  path.setAttribute('pathLength','100');path.setAttribute('class','base');rays.append(path);
  if(i%3===0){
   const light=path.cloneNode();
   light.setAttribute('class','beam');light.setAttribute('stroke','url(#ribbon)');
   light.style.animationDelay=(-i*.83)+'s';rays.append(light);
  }
 }
 for(const b of document.querySelectorAll('.motion'))b.onclick=()=>{
  const paused=document.body.classList.toggle('ace-paused');
  for(const control of document.querySelectorAll('.motion')){
   control.title=paused?'Lanjutkan animasi':'Jeda animasi';
   control.setAttribute('aria-label',control.title);
   control.querySelector('use').setAttribute('href',paused?'#play':'#pause');
  }
 };
 $('help').onclick=()=>$('guide').showModal();
 $('home').onclick=()=>{if(!running)showHome(true)};
 $('resume').onclick=()=>showHome(false);
 $('startVerify').onchange=()=>$('verify').checked=$('startVerify').checked;
 $('startScan').onclick=()=>{$('verify').checked=$('startVerify').checked;$('pick').click()};
 $('activity').oncancel=e=>e.preventDefault();
 $('stop').onclick=()=>{
  if(!native||$('stop').disabled)return;
  $('stop').disabled=true;$('phaseTitle').textContent='Menghentikan proses…';
  send({op:'stop'});
 };
 showHome(true);
}
function emptyResults(){
 const filtered=$('q').value.trim()||$('category').value||$('area').value;
 const unverified=activeScan&&!activeScan.checked;
 const states=[
  unverified?['Verifikasi belum lengkap','Pindai ulang dengan SHA-256 untuk membandingkan isi file.','verify','Pindai dengan SHA-256']:
  ['Tidak ada duplikat untuk ditinjau','Salinan khusus dapat muncul di Perlu dijaga.','guard','Lihat yang perlu dijaga'],
  ['Tidak ada kandidat lain','Tidak ditemukan pemasang atau file sementara yang sesuai.'],
  ['Tidak ada file tersisa','Semua file dalam tampilan ini sudah dipindahkan.'],
  ['Tidak ada folder untuk ditampilkan','Coba pilih folder lain.','pick','Pilih folder lain'],
  ['Tidak ada salinan khusus','Lihat daftar lengkap untuk memeriksa file lain.'],
  ['Tidak ada set media','Pilih folder yang berisi foto IMG_, hasil edit IMG_E, atau file .AAE.','pick','Pilih folder lain']
 ];
 const [title,body,action='files',label='Lihat semua file']=!files.length?
  ['Tidak ada file yang dapat ditampilkan','Folder ini kosong atau isinya dilewati saat pemindaian.','pick','Pilih folder lain']:
  filtered?['Tidak ada hasil yang cocok','Coba kata kunci lain atau hapus filter untuk melihat seluruh daftar.','reset','Atur ulang filter']:states[tab];
 return '<div class="empty"><svg class="ico"><use href="#reviewIcon"/></svg><h3>'+title+'</h3><p>'+body+'</p>'+
  (tab===2&&action==='files'?'':'<button data-empty="'+action+'">'+label+'</button>')+'</div>';
}
function emptyAction(action){
 if(action==='verify'){$('verify').checked=true;$('rescan').click()}
 else if(action==='files'||action==='guard')choose(action==='guard'?4:2);
 else $(action).click();
}
function showActivity({kind,msg,phase,percent}){
 const dialog=$('activity');
 const step=phase||(kind==='scanning'?'read':'clean');
 const titles={read:'Memindai folder',hash:'Membandingkan file',index:'Menyusun indeks',clean:'Membersihkan pilihan',restore:'Memeriksa pemulihan'};
 if(!dialog.open){
  if($('guide').open)$('guide').close();
  $('notice').hidden=true;$('stop').disabled=false;
  dialog.showModal();
 }
 dialog.dataset.phase=step;
 if(!$('stop').disabled)$('phaseTitle').textContent=titles[step];
 $('phaseInfo').textContent=msg;
 $('stop').hidden=step==='index';
 const measured=Number.isFinite(percent);
 if(measured){
  $('track').setAttribute('aria-valuenow',String(percent));
  $('track').style.setProperty('--done',percent+'%');
 }else $('track').removeAttribute('aria-valuenow');
 $('phaseCount').textContent=measured?percent+'%':step==='read'?'Membaca isi folder…':step==='index'?'Hampir selesai…':'Sedang diproses…';
}
