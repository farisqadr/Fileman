// The welcome screen preserves the current in-memory index and selections.
function showHome(home){
 $('projects').hidden=true;
 document.body.classList.remove('moduleMode');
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
 initShortcuts();
 $('help').onclick=()=>$('guide').showModal();
 $('home').onclick=()=>showHome(true);
 $('resume').onclick=()=>showHome(false);
 $('startVerify').onchange=()=>$('verify').checked=$('startVerify').checked;
 $('startScan').onclick=()=>quickScan(null);
 $('fold').onclick=()=>foldActivity(!$('activity').classList.contains('folded'));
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
function foldActivity(folded){
 $('activity').classList.toggle('folded',folded);
 const button=$('fold');
 button.title=folded?'Perluas progres':'Ringkas progres';
 button.setAttribute('aria-label',button.title);
 button.setAttribute('aria-expanded',String(!folded));
}
// Fast jobs can finish before the first paint. Let the first cycle finish
// beside the result, without holding up navigation or another job.
let activityStart=0,settleTimer;
function hideActivity(){
 clearTimeout(settleTimer);
 $('activity').hidden=true;
 $('activity').classList.remove('done');
}
function endActivity({kind,msg='',ids=[],completed}){
 const panel=$('activity');
 const clean=panel.dataset.phase==='clean';
 const success=completed||kind==='switched'||(kind==='finish'&&ids.length>0);
 const left=(clean?3200:2450)-(performance.now()-activityStart);
 if(panel.hidden||!success||left<350||$('stop').disabled||panel.classList.contains('folded')||
    msg.includes('\n')||matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('ace-paused')){
  hideActivity();return false
 }
 panel.classList.add('done');
 $('phaseTitle').textContent=clean?'Pembersihan selesai':'Hasil pemindaian';
 $('phaseInfo').textContent=msg||$('cap').textContent;
 $('phaseInfo').title=$('phaseInfo').textContent;
 $('stop').hidden=true;
 $('track').setAttribute('aria-valuenow','100');
 $('track').style.setProperty('--done','100%');
 $('phaseCount').textContent='100%';
 clearTimeout(settleTimer);
 settleTimer=setTimeout(hideActivity,left);
 return true;
}
function showActivity({kind,msg,phase,percent}){
 const panel=$('activity');
 const step=phase||(kind==='scanning'?'read':'clean');
 const titles={read:'Memindai folder',hash:'Membandingkan file',index:'Menyusun indeks',clean:'Memindahkan ke Sampah',restore:'Memeriksa pemulihan'};
 if(panel.hidden||panel.classList.contains('done')){
  hideActivity();
  activityStart=performance.now();
  $('notice').hidden=true;$('stop').disabled=false;
  foldActivity(false);
  panel.hidden=false;
 }
 panel.dataset.phase=step;
 if(!$('stop').disabled)$('phaseTitle').textContent=titles[step];
 $('phaseInfo').textContent=msg;
 $('phaseInfo').title=msg;
 $('stop').hidden=step==='index';
 const measured=Number.isFinite(percent);
 if(measured){
  $('track').setAttribute('aria-valuenow',String(percent));
  $('track').style.setProperty('--done',percent+'%');
 }else $('track').removeAttribute('aria-valuenow');
 $('phaseCount').textContent=measured?percent+'%':'';
}

function paperStack(name,variant=''){
 const extension=name.split('.').pop().toLowerCase();
 const kind=variant||(/^(jpg|jpeg|png|heic|heif|gif|webp|tiff?|avif|svg|bmp)$/.test(extension)?'photo':
  /^(mp4|avi|mov|mkv|webm|m4v)$/.test(extension)?'movie':
  /^(aac|mp3|flac|wav|m4a|ogg)$/.test(extension)?'sound':
  /^(zip|rar|tar|gz|7z|dmg)$/.test(extension)?'package':
  /^(xlsx?|csv|numbers|ods)$/.test(extension)?'table':extension==='pdf'?'pdf':'document');
 const glyph=({photo:'imageIcon',movie:'video',sound:'audio',package:'archive',table:'sheet',folder:'folderIcon'})[kind]||'lines';
 return '<span class="paperStack '+kind+'" aria-hidden="true"><i></i><i></i><i>'+icon(glyph)+'</i></span>';
}
const icon=name=>'<svg aria-hidden="true" class="ico"><use href="#'+name+'"/></svg>';
let nextTab=null,moduleRows=[],moduleIssues=0;
const modulePicks=new Set();
function quickScan(panel){
 if(running)return;
 nextTab=panel;
 const verify=$('startVerify').checked;
 $("verify").checked=verify;
 if(native)send({op:'pick',verify});
 else outside({a:'pick',verify,panel});
}
function requestProjects(){
 if(running)return;
 if(native)send({op:'modulesPick'});
 else outside({a:'pick',modules:true});
}
function initShortcuts(){
 $('goFiles').onclick=()=>quickScan(2);
 $('goMedia').onclick=()=>quickScan(5);
 $('mascot').onclick=()=>$('startScan').click();
 $('goModules').onclick=()=>moduleRows.length?openModules():requestProjects();
 $('changeProjects').onclick=requestProjects;
 $('moduleBack').onclick=()=>showHome(!activeScan&&!baseline.files.length);
 const button=document.createElement('button');
 button.id='moduleTab';button.hidden=true;button.onclick=openModules;
 $('tabs').append(button);
 $('moduleAll').onchange=()=>{
  modulePicks.clear();
  if($('moduleAll').checked)for(const row of moduleRows)if(!row.reason)modulePicks.add(row.id);
  renderModules();
 };
 $('moduleList').onchange=e=>{
  const id=e.target.dataset.module;
  if(!id)return;
  if(e.target.checked)modulePicks.add(id);else modulePicks.delete(id);
  syncModules();
 };
 $('moduleList').onclick=e=>{
  const b=e.target.closest('[data-reveal]');
  if(b)send({op:'modulesFinder',id:b.dataset.reveal});
 };
 $('cleanModules').onclick=()=>{
  if(native&&!running&&modulePicks.size)send({op:'modulesTrash',ids:[...modulePicks]});
 };
}
function setModules(rows,issues){
 moduleRows=rows.slice().sort((x,y)=>y.size-x.size);
 moduleIssues=issues;modulePicks.clear();
 for(const row of moduleRows)if(!row.reason)modulePicks.add(row.id);
 updateModuleTab();
}
function updateModuleTab(){
 $('goModules').title=moduleRows.length?'Lihat hasil terakhir':'Pilih folder proyek';
 $('moduleTab').hidden=!moduleRows.length;
 $('moduleTab').innerHTML=icon('cube')+'node_modules · '+fmt(moduleRows.length);
}
function installModules(rows,issues){
 displayStatus({kind:'idle',msg:fmt(rows.length)+' folder node_modules',completed:true});
 setModules(rows,issues);openModules();
}
function openModules(){
 showHome(false);
 document.body.classList.add('moduleMode');
 $('projects').hidden=false;
 renderModules();window.scrollTo(0,0);
}
function finishModules(ids,message){
 displayStatus({kind:'idle',msg:message,completed:ids.length>0&&!message.includes('gagal')});
 const gone=new Set(ids);
 moduleRows=moduleRows.filter(row=>!gone.has(row.id));
 modulePicks.clear();updateModuleTab();renderModules();
 window.scrollTo(0,0);
}
function syncModules(){
 const count=moduleRows.filter(r=>!r.reason).length;
 const total=moduleRows.reduce((n,r)=>n+(modulePicks.has(r.id)?r.size:0),0);
 $('moduleAll').checked=count>0&&modulePicks.size===count;
 $('moduleAll').indeterminate=modulePicks.size>0&&modulePicks.size<count;
 $('moduleAll').disabled=count===0;
 $('cleanModules').disabled=!modulePicks.size;
 $('cleanModules').querySelector('span').textContent=modulePicks.size?'Bersihkan '+fmt(modulePicks.size)+' folder · '+size(total):'Bersihkan';
 $('moduleStats').textContent=fmt(count)+' kandidat · '+fmt(moduleRows.length-count)+' dilindungi'+(moduleIssues?' · '+fmt(moduleIssues)+' kendala baca':'');
}
function renderModules(){
 $('moduleBar').hidden=!moduleRows.length;
 $('moduleList').innerHTML=moduleRows.map(row=>{
  const id=esc(row.id);
  const project=row.path.split('/').at(-2);
  return '<div class="project"><label><input type="checkbox" data-module="'+id+'" '+(row.reason?'disabled':modulePicks.has(row.id)?'checked':'')+'>'+icon('cube')+
   '<span><strong>'+esc(project)+'</strong><small>'+esc(row.path)+'</small></span></label><span class="modSize">'+size(row.size)+'<small>'+esc(row.reason||row.lock)+'</small></span>'+
   '<button aria-label="Finder" title="Tampilkan di Finder" data-reveal="'+id+'">'+icon('folderIcon')+'</button></div>';
 }).join('')||'<div class="empty">'+icon('cube')+'<h3>Tidak ada node_modules</h3><p>Coba folder proyek lain.</p></div>';
 syncModules();
}
