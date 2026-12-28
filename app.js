'use strict';
const $=x=>document.getElementById(x),fmt=n=>n.toLocaleString('id-ID'),esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const size=n=>{let i=0;while(n>=1000&&i<4){i++;n/=1000}return n.toLocaleString('id-ID',{maximumFractionDigits:2})+' '+['B','kB','MB','GB','TB'][i]};
const url=(p,d=false)=>'../'+(p==='.'?'':p.split('/').map(encodeURIComponent).join('/')+(d?'/':''));
const link=(p,txt,d=false,cl='')=>'<a class="'+cl+'" target="_blank" rel="noopener noreferrer" href="'+esc(url(p,d))+'">'+esc(txt)+'</a>';
const row=(a,b,c,m,cl='')=>'<div class="grid '+cl+'"><div>'+a+'</div><div data-mobile="'+esc(m)+'">'+b+'</div><div class="number">'+c+'</div></div>';
const money=(n,sub)=>'<strong>'+size(n)+'</strong><small>'+sub+'</small>';
const options=(el,all,values)=>{el.replaceChildren(new Option(all,''));for(const v of values)el.add(new Option(v,v))};
const csvs=['01 - Tinjau duplikat.csv','02 - Kandidat lain.csv','03 - Ringkasan folder.csv','04 - Duplikat khusus.csv','05 - Indeks file.csv','06 - Set media identik.csv'];
let data,s,files,dirs,groups,labels,tab,rows,page=0,limit=35,shown=[],byFolder=false;
const panels=[
['Duplikat','Salinan untuk ditinjau','Periksa kedua lokasi sebelum menentukan file yang akan disimpan. Periksa metadata ._ jika ditandai. Salinan antarbackup bisa diperlukan untuk menjaga tiap cadangan tetap lengkap.',0,['Salinan untuk ditinjau','Acuan simpan','Isi salinan']],
['Kandidat lain','Pratinjau, indeks dan file lain','Ukuran di sini memakai alokasi disk dan mencakup file pendamping di dalam folder. Baca syarat pemeriksaan tiap baris. Angka ini bisa tumpang tindih dengan daftar duplikat.',1,['Lokasi','Syarat pemeriksaan','Alokasi']],
['Semua file','Indeks per kategori','Cari file berdasarkan nama, jenis, atau folder utama. Ukuran besar saja belum cukup untuk memutuskan penghapusan.',4,['Nama dan lokasi','Kategori dan status','Ukuran isi']],
['Folder','Pemakaian per folder','Menampilkan dua tingkat pertama. Setiap baris mencakup subfolder. Pilih Subfolder dan urutkan berdasarkan Potensi terbesar untuk meninjau file satuan serta set media per lokasi.',2,['Lokasi','Salinan untuk ditinjau','Alokasi']],
['Perlu dijaga','Duplikat yang perlu dijaga','Pertahankan media yang berpasangan serta file pendukung aplikasi dan proyek. Set media sudah termasuk di sini. Hindari menghitungnya dua kali atau menghapus anggota set secara terpisah.',3,['Salinan khusus','Acuan simpan','Isi salinan']],
['Set media','Set media identik','Setiap anggota bernama sama dan cocok secara SHA-256 dengan pasangannya di folder acuan. Tinjau seluruh set bersama-sama dan pertahankan set acuan lengkap meskipun acuan satu file di daftar 04 berbeda. Angka ini sudah termasuk dalam “Perlu dijaga”.',5,['Set untuk ditinjau','Folder acuan','Ukuran set']]
];
function full(r){return (dirs[r[0]]?dirs[r[0]]+'/':'')+r[1]}
function locationCell(r){
 const p=full(r),d=dirs[r[0]],ok=/\.(jpe?g|mov|mp4|heic|heif|png|gif|webp|mp3|m4a|wav|pdf|m4v|mkv|aac|tiff?|avif)$/i.test(p)&&!r[1].startsWith('._');
 return paperStack(r[1])+(ok?link(p,r[1],false,'open'):'<strong>'+esc(r[1])+'</strong>')+'<span class="path">'+link(d||'.',d||rootName(),true)+'</span>';
}
function getpath(r){return tab===5?clipPath(r[0],r[2].join(' ')):tab===1||tab===3?r[0]:full(r)}
function getsize(r){return tab===1?r[6]:tab===5?r._parts.reduce((n,f)=>n+(deleted.has(f._i)?0:f[2]),0):tab===3?r[3]:r[2]}
function cat(r){return tab===5?(r[2].some(x=>x.toLowerCase().endsWith('.aae'))?'Dengan riwayat edit':r[2].length===1?'Tanpa pasangan':'Tanpa .AAE'):tab===1?r[1]:tab===2?r[5]:tab===3?(r[0].includes('/')?'Subfolder':'Folder utama'):labels[r[7]]}
let folderScope=null,folderHistory=null;
function choose(i,q='',c='',directory=null){
 folderScope=i===2?directory:null;
 $('folderReturn').hidden=folderScope===null;
 $('areaLabel').hidden=folderScope!==null;
 showHome(false);
 clearTimeout(delayFilter);picked.clear();$('copies').checked=true;tab=i;const panel=panels[i];
 const extraSort=$('order').querySelector('option[value="review"]');if(extraSort)extraSort.remove();
 if(i===3)$('order').add(new Option('Potensi terbesar','review'));
 $('tabs').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(Number(b.dataset.panel)===i)));
 $('mediaBox').hidden=tab!==5;$('title').textContent=folderScope===null?panel[1]:folderScope==='.'?'File di akar':folderScope;
 $('csv').textContent='Buka daftar CSV';$('csv').href=encodeURIComponent(csvs[panel[3]]);
 rows=i===0?files.filter(r=>[2,3,4].includes(r[7])):i===1?data.other:i===2?files:i===3?data.folders:i===5?data.sets:files.filter(r=>[5,6].includes(r[7]));
 if(folderScope!==null){
  rows=rows.filter(r=>{
   const path=dirs[r[0]];
   return folderScope==='.'?!path:path===folderScope||path.startsWith(folderScope+'/');
  });
 }
 options($('category'),i===3?'Dua tingkat':'Semua kategori',Array.from(new Set(rows.map(cat))).sort());
 $('category').value=c;$('q').value=q;$('area').value='';$('order').value='big';filter();
}
function filter(){
 $('results').inert=false;
 checkedRows.clear();picked.clear();
 const q=$('q').value.trim().toLowerCase(),c=$('category').value,area=$('area').value,ord=$('order').value;
 page=0;
 shown=rows.filter(r=>{
 if(!stillListed(r)||c&&cat(r)!==c)return false;
 if(!area&&!q)return true;
 const p=getpath(r);
 if(area&&(p.includes('/')?p.split('/')[0]:tab===3?p:'.')!==area)return false;
 return !q||p.toLowerCase().includes(q)||(tab===5&&r[1].toLowerCase().includes(q))||((tab===0||tab===4)&&full(keeper(r)).toLowerCase().includes(q));
 });
 if(ord==='review')shown.sort((a,b)=>(b[8]+b[10])-(a[8]+a[10]));
 else if(ord==='az')shown.sort((a,b)=>getpath(a).localeCompare(getpath(b),'id'));
 else if(ord==='small')shown.sort((a,b)=>getsize(a)-getsize(b));
 else if(activeScan||tab===1||tab===3||tab===5)shown.sort((a,b)=>getsize(b)-getsize(a));
 $('sum').textContent=fmt(shown.length)+' '+(tab===3?'folder':tab===1?'lokasi':tab===5?'set':'file')+(tab===3?'':'  ·  '+size(shown.reduce((n,r)=>n+getsize(r),0))+(tab===1?' alokasi':''));
 show();
}
const native=!!window.webkit?.messageHandlers?.diskIndex;
let fileIDs=new Map(), memberSets=new Map(),setKeep=new Set(),deleted=new Set(),running=false,nativeOK=false;
const send=msg=>window.webkit.messageHandlers.diskIndex.postMessage({...msg,token});
function tell(msg,sticky=false){
 $('notice').hidden=false;$('noticeText').textContent=msg;
 $('dismiss').hidden=sticky;
}
function outside(msg){
 const uri='keloladataext://action?data='+encodeURIComponent(JSON.stringify(msg));
 tell('Tindakan dilanjutkan di Fileman. Jika belum terbuka, klik dua kali Fileman.app di folder laporan, lalu gunakan tombol di sana.');
 location.href=uri;
}
function idof(r){return r._i}
function lookup(p){const i=fileIDs.get(p);return i===undefined?null:files[i]}
function why(r){
 if(!r)return 'Tidak tercatat';
 if(deleted.has(r._i))return 'Di Sampah';
 if(r._oldKeep||r[7]===1||promoted.has(r._i)||setKeep.has(r._i))return 'Acuan disimpan';
 if(r[1].startsWith('._')||r[5]==='Metadata macOS')return 'Metadata dijaga';
 if(memberSets.has(r._i))return 'Bagian set';
 if(r[7]===7||r[7]===8)return 'Periksa dulu';
 return '';
}
function manifest(r,ref=null){
 const g=r[6]?groups[r[6]]:null;
 return {i:r._i,originalID:r._archive??null,p:full(r),n:r[2],stamp:r[4],sha:g?g[1]:'',ref:ref|| (g?full(keeper(r)):''),role:r[7]};
}
function readyIndex(){
 if(!fileIDs.size)files.forEach((r,i)=>{r._i=i;fileIDs.set(full(r),i)});
 data.sets.forEach((r,i)=>{
   r._i=i;
   if(!activeScan){
     r._parts=r[2].map(name=>lookup(clipPath(r[0],name)));r._refs=r[2].map(name=>lookup(clipPath(r[1],name)));
   }
   r._parts.forEach(f=>memberSets.set(f._i,i));
   r._refs.filter(Boolean).forEach(f=>setKeep.add(f._i));
 });
 data.folders.forEach((r,i)=>r._i=i);
 const otherDirs=data.other.filter(r=>r[3]);
 data.other.forEach((r,i)=>{r._i=i;r._parts=r[3]?[]:[lookup(r[0])].filter(Boolean)});
 if(otherDirs.length){
  const owners=dirs.map(d=>otherDirs.find(r=>d===r[0]||d.startsWith(r[0]+'/')));
  for(const r of files){const folder=owners[r[0]];if(folder)folder._parts.push(r)}
 }
 if(!baselineMap){
   baseline=data;baseline.setRefs=new Set(setKeep);baselineMap=fileIDs;baseProtected=new Set(setKeep);
   files.forEach(f=>{if(f[7]===1)baseProtected.add(f._i)});
   homeHeader=[$('intro').innerHTML,$('capacity').innerHTML];
   scanControls();mediaActions();tableActions();
 }
 document.body.classList.toggle('native',native);
 $('bridge').hidden=native;
 $('launch').onclick=()=>outside({a:'open'});
 $('dismiss').onclick=()=>$('notice').hidden=true;

 $('refresh').onclick=()=>{if(native)send({op:'restore',items:Array.from(deleted,i=>({i,p:full(files[i])}))})};
 $('bulk').onclick=()=>{
  if(tab===5){requestMedia(shown.filter(r=>chosen(r).length),true);return}
  if(![0,1,2,4,5].includes(tab)||!$('category').value||running)return;
  const req={a:'batch',directory:folderScope,refs:reverseTarget(),t:tab,c:$('category').value,q:$('q').value,area:$('area').value};
  clearTimeout(delayFilter);filter();
  if(!native)outside(req);else handleRequest(req);
 };
}
function actionButtons(t,r,side=0){
 const folder=t===3||(t===1&&r[3]);
 const base=' data-t="'+t+'" data-id="'+r._i+'" data-side="'+side+'"';
 const btn=(cmd,text,tooltip)=>'<button type="button" '+base+' data-act="'+cmd+'" aria-label="'+text+'" title="'+esc(tooltip)+'">'+icon(cmd==='finder'?'folderIcon':cmd==='enter'?'enterFolder':'eye')+'</button>';
 let list='';
 if(t===5){
  const remaining=r._parts.map((f,i)=>[f,i]).filter(([f])=>side||!deleted.has(f._i));
  const def=remaining.find(([f])=>mediaType(f)!==0)||remaining[0];
  list='<select aria-label="Pilih anggota set untuk Preview">'+remaining.map(([f,i])=>'<option value="'+i+'" '+(def?.[1]===i?'selected':'')+'>'+esc(f[1])+'</option>').join('')+'</select>';
 }
 return '<div class="acts">'+list+btn('finder','Finder',folder?'Buka folder di Finder':'Tampilkan di Finder')+(t===3?btn('enter','Lihat isi folder','Lihat isi folder di Fileman'):folder?'':btn('preview','Preview','Lihat dengan Preview atau Quick Look'))+'</div>';
}
function canDelete(t,r){
 if(t===3)return false;
 if(pairTab(t))return !!pairTarget(t,r);
 if(t===5)return chosen(r).length>0;
 return t===1?r._parts.some(f=>!why(f)):!why(r);
}
function deleteButton(t,r){
 if(t===3)return '';
 if(!canDelete(t,r)){
  const setI=(t===2||t===4)?memberSets.get(r._i):undefined;
  if(setI!==undefined)return '<button class="link" data-set="'+setI+'">Lihat set</button>';
  return '<small class="guard">'+esc(t===1||t===5?'Dilindungi':pairTab(t)&&reverseTarget()?'Acuan dilindungi':why(r)||'Dilindungi')+'</small>';
 }
 return '<button class="trash" data-act="trash" data-t="'+t+'" data-id="'+r._i+'">'+(t===5?'Hapus set':t===1&&r[3]?'Hapus isi':pairTab(t)?reverseTarget()?'Hapus acuan':'Hapus salinan':'Hapus')+'</button>';
}
function stillListed(r){
 if(tab===3)return true;
 if(pairTab(tab)&&keeper(r)===r)return false;
 if(tab===1||tab===5)return !r._parts.length||!r._parts.every(f=>deleted.has(f._i));
 return !deleted.has(r._i);
}
function syncToolbar(){
 syncChecks();
 for(const id of ['pick','rescan','backHome','verify'])$(id).disabled=running;
 $('bulk').hidden=tab===3||(tab!==5&&(!$('category').value||checkedRows.size>0));
 if(tab===5){$('scope').hidden=false;$('cmdbar').hidden=false;$('refresh').hidden=!native||!deleted.size;$('refresh').disabled=running;updateMedia();return}

 const count=tab===3||!$('category').value?0:shown.reduce((n,r)=>n+Number(canDelete(tab,r)),0);
 const total=count&&reverseTarget()?new Set(shown.filter(r=>canDelete(tab,r)).map(r=>keeper(r)._i)).size:count;
 $('bulk').disabled=!$('category').value||!count||running||checkedRows.size>0;
 $('bulk').textContent=(reverseTarget()?'Hapus semua acuan di kategori':'Hapus semua di kategori')+($('category').value&&count?' ('+fmt(total)+')':'');
 $('scope').hidden=tab===3||(!checkedRows.size&&!$('category').value);
 $('scope').textContent=checkedRows.size?selectionText():!$('category').value?'':
 (count?'Semua halaman hasil filter. ':'Tidak ada yang bisa dihapus. ')+(shown.length-count?fmt(shown.length-count)+' baris dilindungi. ':'')+(tab===2?'Termasuk file unik.':tab===1?'Folder tetap ada.':'');
 $('refresh').hidden=!native||!deleted.size;
 $('refresh').disabled=running;
 $('cmdbar').hidden=$('scope').hidden&&$('refresh').hidden;
}
function origin(t){return t===5?data.sets:t===1?data.other:t===3?data.folders:files}
function selected(t,r,side,member){
 if(t===3)return [{p:r[0],dir:true}];
 if(t===1)return [{p:r[0],dir:r[3]}];
 if(t===5)return (side?r._refs:r._parts).filter((f,i)=>f&&(side||!deleted.has(f._i))&&(member===null||i===member)).map(f=>({p:full(f),dir:false}));
 const f=side&&r[6]?keeper(r):r;
 return [{p:full(f),dir:false}];
}
function startPlan(t,selection,batch,refs=false){
 if(!native||running||scanning)return;
 pendingKeepers.clear();
 const pending=[],seen=new Set();let omitted=0;
 for(const r of selection){
  if(t===5){
   const unit=[];
   r._parts.forEach((f,i)=>{
    if(!allowed(f)||!picked.has(f._i)||seen.has(f._i))return;
    const ref=mediaRef(r,i);seen.add(f._i);
    unit.push(manifest(f,ref?full(ref):null))
   });
   if(unit.length)pending.push(unit);
   continue;
  }
  if(pairTab(t)){
   const f=pairTarget(t,r,refs);
   if(!f){omitted++;continue}
   if(seen.has(f._i))continue;
   seen.add(f._i);
   const entry=manifest(f,full(refs?r:keeper(r)));
   if(refs){
    entry.role=1;
    pendingKeepers.set(f._i,r);
   }
   pending.push([entry]);
   continue;
  }
  const one=t===1?r._parts:[r];
  for(const f of one){
   if(seen.has(f._i))continue;seen.add(f._i);
   if(why(f)){omitted++;continue}
   pending.push([manifest(f)]);
  }
 }
 if(!pending.length){tell('Tidak ada file yang memenuhi syarat untuk dihapus.');return}
 const multi=batch||(t===1&&selection[0][3]);
 const scope=batch&&tab!==t?panels[t][0]:batch?[panels[t][0],folderScope,$('category').value,$('area').value,$('q').value].filter(Boolean).join('  /  '):t===1?selection[0][0]:t===5?'Satu set media':panels[t][0];
 running=true;syncToolbar();tell('Menyiapkan daftar untuk diperiksa…');
 send({op:'trash',payload:JSON.stringify({scope:scope+(pairTab(t)?refs?" · Hapus acuan simpan":" · Hapus salinan":""),references:refs,units:pending,omitted,multi,media:t===5,technical:t===1||t===4})});
}
function handleRequest(req){
 if(!native||!req||typeof req!=='object')return;
 const {a,t,i}=req;
 if(a==='open')return;
 if(a==='pick'){
  if(req.modules===true){send({op:'modulesPick'});return}
  nextTab=[2,5].includes(req.panel)?req.panel:null;
  send({op:'pick',verify:req.verify===true});return
 }
 if(a==='media'){
   if(running||activeScan)return;
   choose(5);if(!unpackMedia(req.bits))return;
   show();startPlan(5,shown.filter(r=>chosen(r).length),!!req.multi);return
 }
 if(t===5&&(a==='trash'||a==='batch'))return;
 if(![0,1,2,3,4,5].includes(t))return;
 const refs=pairTab(t)&&req.refs===true;
 if(a==='checked'){
  if(running||t===3||t===5||!Array.isArray(req.ids)||!req.ids.length)return;
  const selectedRows=[];
  for(const item of req.ids){
   if(!Array.isArray(item)||!Number.isSafeInteger(item[0]))return;
   const r=origin(t)[item[0]];
   if(!r||!matchesTab(t,r)||!stillAvailable(t,r,refs,item[1])){
    tell('Pilihan telah berubah. Centang ulang di aplikasi Mac.');return
   }
   selectedRows.push(r);
  }
  startPlan(t,selectedRows,true,refs);return
 }
 if(a==='batch'){
  if(running||t===3||!req.c||typeof req.q!=='string'||typeof req.area!=='string')return;
  if(req.directory!=null&&(t!==2||!data.folders.some(row=>row[0]===req.directory)))return;
  clearTimeout(delayFilter);choose(t,req.q,req.c,req.directory??null);$('area').value=req.area;
  if($('category').value!==req.c||$('area').value!==req.area||$('q').value!==req.q)return;
  $('references').checked=refs;if(!refs)$('copies').checked=true;filter();startPlan(t,shown,true,refs);return;
 }
 if(!Number.isSafeInteger(i)||i<0)return;
 const r=origin(t)[i];if(!r)return;
 if(t===0&&![2,3,4].includes(r[7])||t===4&&![5,6].includes(r[7]))return;
 if(a==='trash'&&t!==3){if(!stillAvailable(t,r,refs,req.expected))tell('Item dilindungi atau berubah. Pilih ulang di aplikasi Mac.');else startPlan(t,[r],false,refs);return}
 if(!['finder','preview'].includes(a))return;
 const it=selected(t,r,req.side===1,a==='preview'?(Number.isSafeInteger(req.member)?req.member:0):null);
 if(!it.length||a==='preview'&&it[0].dir)return;
 send({op:a,items:it});
}
function checkOldSets(){
 if(!native||activeScan)return;
 const rows=baseline.sets.flatMap(r=>r._parts.filter(f=>!deleted.has(f._i)).map(f=>({i:f._i,p:full(f)})));
 send({op:'mediaIndex',rows})
}
function displayStatus(event){
 const {kind,ids,msg}=event;
 if(kind==='unavailable'){
   if(activeScan||running)return;
   let changed=false;
   for(const i of ids){if(!deleted.has(i)){unavailable.add(i);deleted.add(i);picked.delete(i);changed=true}}
   if(changed){
     refreshKeepers();
     const prevPage=page,chosenBefore=new Set(picked);
     filter();for(const id of chosenBefore)picked.add(id);
     page=Math.min(prevPage,Math.max(0,Math.ceil(shown.length/limit)-1));show();
     tell(fmt(unavailable.size)+' file set media tidak ditemukan di lokasi lama dan disembunyikan. Gunakan Pilih folder untuk menganalisis ulang.');
   }
   return
 }
 if(kind==='ready'||kind==='switched')setTimeout(checkOldSets,50);
 if(kind==='restore')for(const i of ids)unavailable.delete(i);

 if(kind==='scanning'||kind==='progress'){
   scanState(true);showActivity(event);return
 }
 const settling=['idle','switched','finish','restore'].includes(kind)&&endActivity(event);
 if(kind==='idle'||kind==='switched'){
   nextTab=null;scanState(false);syncToolbar();
   if(kind==='switched'&&$('projects').hidden)showHome(!activeScan&&!files.length);
   if(msg&&!settling)tell(msg);return
 }
 if(kind==='finish'||kind==='restore'){scanState(false);picked.clear()}
 if(kind==='ready'||kind==='finish'||kind==='restore'){
   if(kind==='ready'){nativeOK=true;deleted.clear()}
   if(kind==='restore')for(const i of ids)deleted.delete(i);
   else for(const i of ids||[])deleted.add(i);
   if(kind==='finish'){
    for(const id of ids||[]){
     const kept=pendingKeepers.get(id);
     if(kept){
      if(!data.savedKeepers)data.savedKeepers=new Map();
      data.savedKeepers.set(kept[6],kept);
     }
    }
    pendingKeepers.clear();
   }
   running=false;
   if(kind!=='ready'||deleted.size){
    refreshKeepers();
    const oldPage=page;filter();page=Math.min(oldPage,Math.max(0,Math.ceil(shown.length/limit)-1));show();
   }
   if(kind==='ready'&&!deleted.size)$('notice').hidden=true;
   if(kind==='ready'&&deleted.size)tell(fmt(deleted.size)+' file yang sebelumnya dipindahkan disembunyikan. Pilih folder untuk memeriksa kondisi terkini.');
 }
 if(msg&&!settling)tell(msg);
}
function resultsClick(e){
 const b=e.target.closest('button,a');if(!b)return;
 if(b.dataset.empty){emptyAction(b.dataset.empty);return}
 if(b.hasAttribute('data-set')){
  const group=data.sets[+b.dataset.set];choose(5,group[2][0]);$('view').scrollIntoView();return;
 }
 if(tab===3&&b.dataset.act==='enter'){
  const folder=data.folders[Number(b.dataset.id)];
  if(!folder)return;
  folderHistory={q:$('q').value,category:$('category').value,area:$('area').value,order:$('order').value,page,scroll:window.scrollY,id:folder._i};
  choose(2,'','',folder[0]);$('view').scrollIntoView();$('folderReturn').focus({preventScroll:true});return
 }
 if(!b.dataset.act)return;
 if(tab===5&&b.dataset.act==='trash'){requestMedia([data.sets[+b.dataset.id]],false);return}
 const req={a:b.dataset.act,refs:reverseTarget(),expected:pairTab(tab)?keeper(files[+b.dataset.id])._i:null,t:+b.dataset.t,i:+b.dataset.id,side:+(b.dataset.side||0),member:+(b.parentNode.querySelector('select')?.value||0)};
 if(native)handleRequest(req);else outside(req);
}
function render(r,j){
 const buttons=actionButtons(tab,r);
 const amount=(n,detail)=>money(n,detail)+deleteButton(tab,r);
 if(tab===5)return mediaLine(r);
 if(tab===1)return row(paperStack(r[0],r[3]?'folder':'')+'<strong>'+(r[3]?link(r[0],r[0],true):esc(r[0]))+'</strong><span class="meta">'+esc(r[1])+'</span>'+buttons,esc(r[2])+'<small>'+fmt(r[4])+' file saat pemindaian · '+fmt(r._parts.filter(f=>!why(f)).length)+' bisa dipilih</small>',amount(r[6],size(r[5])+' isi'),'Syarat pemeriksaan');
 if(tab===3)return row('<div class="folderLine">'+paperStack('','folder')+'<span><strong>'+link(r[0],r[0]==='.'?'File di akar':r[0],true)+'</strong><small>'+fmt(r[1])+' file</small></span>'+buttons+'</div>',fmt(r[7])+(activeScan?' file duplikat':' file · '+fmt(r[9])+' set')+'<small>'+size(r[8]+r[10])+' isi salinan</small>',money(r[3],size(r[2])+' isi'),'Salinan untuk ditinjau','folderRow');
 if(tab===2)return row(locationCell(r)+buttons,esc(r[5])+'<small>'+esc(labels[promoted.has(r._i)?1:r[7]])+(r[6]?' · D'+String(r[6]).padStart(5,'0'):'')+'</small>',amount(r[2],r[4]),'Kategori dan status','files');
 const g=groups[r[6]];
 return row(locationCell(r)+'<span class="meta">'+esc(labels[r[7]])+' · '+esc(r[5])+(r[8]?' · Ada metadata ._':'')+'</span>'+buttons,locationCell(keeper(r))+'<small>D'+String(r[6]).padStart(5,'0')+' · '+fmt(g[2])+' file identik saat dipindai</small>'+actionButtons(tab,r,1),amount(r[2],r[4]),'Acuan simpan');
}
let delayFilter;

function show(){
 syncToolbar();
 const total=Math.max(1,Math.ceil(shown.length/limit)),lo=page*limit,hi=Math.min(shown.length,lo+limit);
 const h=panels[tab][4];
 $('results').innerHTML=shown.length?row(h[0],h[1],h[2],'','titles '+(tab===2?'files':''))+shown.slice(lo,hi).map((r,i)=>render(r,i+lo)).join(''):emptyResults();
 mountChecks(lo,hi);
 if(running)for(const control of $('results').querySelectorAll('input,button.trash'))control.disabled=true;
 $('range').textContent=shown.length?fmt(lo+1)+'–'+fmt(hi)+' dari '+fmt(shown.length):'';
 for(const id of ['pages1','pages2']){
 const el=$(id);el.replaceChildren();if(total<=1)continue;
 const make=(str,j)=>{const b=document.createElement('button');b.textContent=str;b.disabled=j<0||j>=total;b.onclick=()=>{page=j;show();$('view').scrollIntoView()};return b};
 el.append(make('Kembali',page-1),document.createTextNode(fmt(page+1)+' / '+fmt(total)),make('Lanjut',page+1));
 }
}
function init(){
 data=JSON.parse($('records').textContent);({s,files,groups,dirs,labels}=data);$('records').remove();
 $('date').textContent='Analisis lokal';
 $('cap').textContent='Mulai';
 $('intro').innerHTML='Klik <strong>Pilih folder…</strong> untuk mencari duplikat, meninjau media, dan mengelola file.';
 $('capacity').textContent='Aktifkan verifikasi SHA-256 untuk membandingkan isi file berukuran sama.';
 $('csv').hidden=$('exports').hidden=$('originNotes').hidden=true;
 [0,5,1,2,3,4].forEach(i=>{const panel=panels[i];const b=document.createElement('button');b.dataset.panel=i;b.innerHTML=icon(['docs','reviewIcon','disk','folderIcon','shield','imageIcon'][i])+panel[0];b.onclick=()=>choose(i);$('tabs').append(b)});
 csvs.forEach(name=>{const a=document.createElement('a');a.href=encodeURIComponent(name);a.download=name;a.textContent=name.slice(5,-4);$('exports').append(a)});
 options($('area'),'Semua folder',data.folders.map(r=>r[0]).filter(p=>!p.includes('/')).sort());
 $('q').oninput=()=>{clearTimeout(delayFilter);checkedRows.clear();picked.clear();$('trashChecked').disabled=true;$('results').inert=true;$('bulk').disabled=true;delayFilter=setTimeout(filter,160)};
 for(const id of ['category','area','order'])$(id).onchange=filter;
 $('reset').onclick=()=>choose(tab,'','',folderScope);
 $('folderReturn').onclick=()=>{
   const h=folderHistory;
   if(!h){choose(3);return}
   choose(3,h.q,h.category);$('area').value=h.area;$('order').value=h.order;filter();
   page=Math.min(h.page,Math.max(0,Math.ceil(shown.length/limit)-1));show();
   window.scrollTo(0,h.scroll);
   $('results').querySelector('[data-act="enter"][data-id="'+h.id+'"]')?.focus({preventScroll:true});
 };
 $('results').onclick=resultsClick;
 $('collection').innerHTML=paperStack('','summary');
 readyIndex();
 if(native)document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return;e.preventDefault();
 if(a.hasAttribute('download')){const n=csvs.indexOf(decodeURIComponent(a.getAttribute('href')));if(n>=0)send({op:'csv',i:n});return}
 const p=decodeURIComponent(a.getAttribute('href').slice(3)),d=p.endsWith('/')||!p;
 send({op:d?'finder':'preview',items:[{p:d?p.slice(0,-1)||'.':p,dir:d}]});
 });
 panels[5][2]='Pilih jenis atau centang file satu per satu. Aplikasi menyimpan acuan dan memeriksa kembali isi salinan sebelum menghapus.';
 panels[5][4]=['File dalam set','Acuan simpan','Terpilih'];
 choose(5);$('load').hidden=true;$('app').hidden=false;initWorkspace();if(native)send({op:'ready'});
}
let baseline,baselineMap,baseProtected,homeHeader,activeScan=null,token='base',scanning=false;
const clipPath=(dir,name)=>dir?dir+'/'+name:name;
const rootName=()=>activeScan?activeScan.named:'Data Ext';
const folderGroups=[
 ['Video','mp4 mov avi m4v mkv wmv 3gp webm mts m2ts mpg mpeg'],
 ['Foto dan gambar','heic heif jpg jpeg jpe tif tiff png gif webp bmp dng cr2 cr3 raw nef arw rw2 avif'],
 ['Audio','m4a wav flac mp3 aac opus ogg m4b aiff'],
 ['Dokumen','doc docx txt pdf xlsx xls pptx ppt csv pages numbers key odt rtf md vcf'],
 ['Arsip','zip 7z rar gz bz2 tar xz'],['Pemasang','dmg pkg msi apk iso ipa exe'],
 ['Pendamping media','aae xmp thm lrv srt'],['Desain dan proyek','psd ai fig eps cdr xd sketch svg'],
 ['Kode dan data','js json ts tsx jsx py swift rb html htm css php sql db sqlite xml yaml yml go c cpp rs java sh']
];
const fileKinds=new Map(folderGroups.flatMap(([kind,list])=>list.split(' ').map(ext=>[ext,kind])));
function mediaType(f){
 const n=f[1].toLowerCase();
 if(n.endsWith('.aae'))return 0;
 if(!['Foto dan gambar','Video'].includes(f[5]))return -1;
 if(n.startsWith('img_e'))return 1;
 if(n.startsWith('img_'))return 2;
 return -1
}
function buildLive(a){
 const ds=[],ids=new Map(),fs=[],gs=[null],sets=[],others=[],setsByKey=new Map(),digests=new Map(),totals=new Map(),cats={};
 const stats={all:a.list.length,dirs:a.dirs,data:0,allocated:0,free:a.free,disk:a.volume,date:a.date,extra:0,exbytes:0,checked:a.compared,target:a.targets};
 for(const [p,n,alloc,stamp,sha,bad] of a.list){
   const slash=p.lastIndexOf('/'),name=p.substring(slash+1),d=slash>=0?p.substring(0,slash):'',key=name.toLowerCase();
   if(!ids.has(d)){ids.set(d,ds.length);ds.push(d)}
   const kind=['.ds_store','thumbs.db','desktop.ini'].includes(key)?'Indeks sistem':('/'+d+'/').toLowerCase().includes('/.thumbnails/')?'Pratinjau Android':fileKinds.get(key.split('.').pop())||'Lainnya';
   const r=[ids.get(d),name,n,alloc,stamp,kind,0,bad?8:0];
   r._i=fs.length;r._archive=a.homePrefix==null?undefined:baselineMap.get(a.homePrefix+p);
   r._oldKeep=r._archive!==undefined&&baseProtected.has(r._archive);
   fs.push(r);stats.data+=n;stats.allocated+=alloc;
   if(!cats[kind])cats[kind]=[0,0,0];const st=cats[kind];st[0]++;st[1]+=n;st[2]+=alloc;
   if(sha){const k=n+'#'+sha;if(!digests.has(k))digests.set(k,[]);digests.get(k).push(r)}
   if(mediaType(r)>=0){
      const stem=key.replace(/\.[^.]+$/,'').replace(/^img_[eo](?=\d)/,'img_');
      const k=r[0]+'#'+stem;
      if(!setsByKey.has(k))setsByKey.set(k,[]);
      setsByKey.get(k).push(r);
   }
   if(kind==='Indeks sistem'||kind==='Pemasang'||/\.(crdownload|part|tmp)$/.test(key)){
     others.push([p,kind==='Indeks sistem'?'Indeks tampilan':kind==='Pemasang'?'Pemasang':'File sementara','Pastikan file tidak diperlukan dan tidak sedang dipakai.',false,1,n,alloc,0]);
   }
 }
 const relative=r=>clipPath(ds[r[0]],r[1]);
 const bySize=(x,y)=>y[2]-x[2]||relative(x).localeCompare(relative(y));
 for(const [key,items] of digests){
   if(items.length<2)continue;
   items.sort((x,y)=>Number(y._oldKeep)-Number(x._oldKeep)||Number(mediaType(x)===1)-Number(mediaType(y)===1)||x[4].localeCompare(y[4])||relative(x).localeCompare(relative(y)));
   const first=items[0],id=gs.length;
   gs.push([first._i,key.split('#')[1],items.length]);
   items.forEach((f,i)=>{
     f[6]=id;
     if(!i){f[7]=1;return}
     f[7]=/\/(?:node_modules|vendor|\.git|wp-includes|\.thumbnails)\//i.test('/'+relative(f))?6:f[0]===first[0]?2:4;
     stats.extra++;stats.exbytes+=f[2];
   });
 }
 for(const parts of setsByKey.values()){
   parts.sort((x,y)=>mediaType(x)-mediaType(y)||x[1].localeCompare(y[1]));
   const r=[ds[parts[0][0]],'',parts.map(f=>f[1]),parts.reduce((n,f)=>n+f[2],0),parts.reduce((n,f)=>n+f[3],0)];
   r._parts=parts;r._refs=parts.map(f=>f[6]&&f[7]!==1?fs[gs[f[6]][0]]:null);
   sets.push(r);
 }
 for(const r of fs){
   const dir=ds[r[0]],pieces=dir.split('/'),pieces2=dir?pieces.slice(0,2):['.'];
   for(let i=1;i<=pieces2.length;i++){
     const path=pieces2.slice(0,i).join('/');
     if(!totals.has(path))totals.set(path,[path,0,0,0,0,0,0,0,0,0,0]);
     const v=totals.get(path);v[1]++;v[2]+=r[2];v[3]+=r[3];
     if([2,3,4,5,6].includes(r[7])){v[5]++;v[6]+=r[2];if(!r._oldKeep){v[7]++;v[8]+=r[2]}}
   }
 }
 sets.sort((x,y)=>y[3]-x[3]);others.sort((x,y)=>y[6]-x[6]);stats.sets=sets.length;stats.groups=gs.length-1;
 const updatedLabels=baseline.labels.slice();
 updatedLabels[0]=a.checked?'Tanpa kecocokan':'Belum ada kecocokan terverifikasi';
 return {s:stats,dirs:ds,files:fs,groups:gs,labels:updatedLabels,sets,other:others,folders:[...totals.values()].sort((a,b)=>b[3]-a[3]),cats};
}
function installFolder(raw,previous){
 folderHistory=null;
 const a=raw?JSON.parse(raw):null;
 const newData=a?buildLive(a):baseline;
 if(a)delete a.list;
 activeScan=a;data=newData;({s,files,dirs,groups,labels}=data);
 token=a?a.token:'base';
 unavailable.clear();deleted=new Set(a?[]:previous);
 fileIDs=a?new Map():baselineMap;memberSets.clear();setKeep.clear();picked.clear();
 readyIndex();refreshKeepers();
 $('folderName').textContent=a?a.path:'Belum ada folder';
 $('sourceLabel').textContent=a?'Folder aktif':'Beranda';
 $('backHome').hidden=!a;$('rescan').hidden=!a;

 $('liveNotes').hidden=!a||(!a.interrupted&&!a.issues);
 $('date').textContent=a?'Pemindaian  /  '+s.date+' WIB':'Analisis lokal';
 $('cap').textContent=fmt(s.all)+' file  ·  '+fmt(s.dirs)+' folder';
 if(a){
   const checked=a.interrupted?'Verifikasi terhenti':'Hasil pemindaian';
   $('intro').textContent=size(s.data)+' · '+(a.checked||a.interrupted?fmt(s.extra)+' duplikat · '+size(s.exbytes):'Tanpa verifikasi isi');
   $('capacity').innerHTML='<small>Ruang tersisa</small><div><b>'+(s.disk?size(s.free):'Tidak tersedia')+'</b></div><div class="bar"><i style="flex:'+Math.max(0,s.disk-s.free)+'"></i><i style="flex:'+s.free+'"></i></div><small>'+size(s.allocated)+' alokasi file di folder ini</small>';
   $('liveNotes').textContent=checked+' · '+fmt(a.compared)+' / '+fmt(a.targets)+' file · '+fmt(a.issues)+' kendala · '+fmt(a.skipped)+' dilewati';
 }else{
   $('intro').innerHTML=homeHeader[0];$('capacity').innerHTML=homeHeader[1];
 }
 options($('area'),'Semua folder',data.folders.map(r=>r[0]).filter(p=>!p.includes('/')).sort());
 panels[3][2]=a?'Ukuran setiap folder mencakup subfolder. Kolom salinan menampilkan duplikat yang terverifikasi di dalam pilihan ini.':originalFolderText;
 panels[0][2]=a?'Hanya file dengan nilai SHA-256 yang sama dalam folder pilihan yang ditampilkan.':originalDupeText;
 panels[5][2]=a?'Nama dalam satu folder dipasangkan berdasarkan nomor IMG_. Beberapa file bisa unik. Periksa acuan sebelum menghapus.':'Pilih jenis atau centang file satu per satu. Aplikasi menyimpan acuan dan memeriksa kembali isi salinan sebelum menghapus.';
 panels[5][1]=a?'Set media dalam folder':'Set media identik';
 panels[5][4]=['File dalam set',a?'Status dan lokasi':'Acuan simpan','Terpilih'];
 setModules(a?.modules||[],0);
 if(a)delete a.modules;
 const preferred=nextTab;nextTab=null;
 choose(preferred??(data.sets.length?5:a&&s.extra?0:2));
 if(!files.length&&moduleRows.length)openModules();
 window.scrollTo(0,0);
 return token
}
const originalFolderText=panels[3][2],originalDupeText=panels[0][2];
function scanControls(){
 $('pick').onclick=()=>{
    nextTab=null;
    const verify=$('verify').checked;
    if(native)send({op:'pick',verify});else outside({a:'pick',verify});
 };
 $('rescan').onclick=()=>{if(!running)send({op:'rescan',verify:$('verify').checked})};
 $('backHome').onclick=()=>{if(!running)send({op:'home'})};
}
function scanState(lock){
 if(lock&&scanning)return;
 const wasBusy=scanning;
 scanning=lock;running=lock;
 for(const key of ['pick','rescan','backHome','verify'])$(key).disabled=lock;
 document.body.classList.toggle('busy',lock);
 for(const key of ['startScan','startVerify','mascot','goFiles','goMedia','goModules','changeProjects'])$(key).disabled=lock;
 $('moduleBar').inert=lock;$('moduleList').inert=lock;
 if(wasBusy!==lock)show();
 if(!lock)$('notice').hidden=true;
}

const unavailable=new Set();
const picked=new Set(),typeText=['Efek','Enhanced','Original'];
function protectedFile(f){
 if(!f||deleted.has(f._i))return true;
 return f._oldKeep||promoted.has(f._i)||[1,7,8].includes(f[7])||setKeep.has(f._i)||f[1].startsWith('._');
}
function allowed(f){return !protectedFile(f)&&mediaType(f)>=0}
function chosen(r){return r._parts.filter(f=>picked.has(f._i)&&allowed(f))}
function applyMedia(id,checked){
 for(const r of shown)for(const f of r._parts)if(allowed(f)&&mediaType(f)===id){
   if(checked)picked.add(f._i);else picked.delete(f._i);
 }
 show()
}
function updateMedia(){
 const totals=[0,0,0],checked=[0,0,0],sizes=[0,0,0];let n=0,bytes=0,sets=0,unique=0;
 for(const r of shown){
   let some=false;
   for(const f of r._parts){
     if(!allowed(f))continue;
     const i=mediaType(f);totals[i]++;sizes[i]+=f[2];
     if(picked.has(f._i)){n++;bytes+=f[2];checked[i]++;some=true;if(!f[6])unique++}
   }
   if(some)sets++;
 }
 for(let i=0;i<3;i++){
   const cb=$('kind'+i);
   cb.disabled=totals[i]===0||running;cb.checked=checked[i]>0&&checked[i]===totals[i];
   cb.indeterminate=checked[i]>0&&checked[i]<totals[i];
   $('kindinfo'+i).textContent=fmt(checked[i])+' / '+fmt(totals[i])+' file · '+size(sizes[i]);
 }
 $('clearPicks').hidden=!picked.size;$('clearPicks').disabled=running||!picked.size;
 $('scope').textContent=n?fmt(n)+' file dalam '+fmt(sets)+' set · '+size(bytes)+(unique?' · '+fmt(unique)+' tanpa acuan identik':''):'';
 $('cmdbar').hidden=!n&&$('refresh').hidden;
 $('bulk').textContent=n?'Hapus terpilih ('+fmt(n)+')':'Hapus terpilih';$('bulk').disabled=running||!n;
 $('warning').textContent=[checked[0]?'Menghapus .AAE bisa menghilangkan riwayat edit.':'',checked[2]?'Original mencakup foto dan video asli, termasuk pasangan Live Photo.':'',unique?'Terdapat file tanpa salinan identik yang terverifikasi.':''].filter(Boolean).join(' ');
 $('warning').hidden=!$('warning').textContent;
}
function mediaActions(){
 for(let i=0;i<3;i++)$('kind'+i).onchange=()=>applyMedia(i,$('kind'+i).checked);
 $('clearPicks').onclick=()=>{picked.clear();show()};
 $('results').onchange=e=>{
   const input=e.target;
   if(input.matches('input[data-row],#pageCheck')){toggleRows(input);return}
   if(tab!==5||!input.matches('input[data-file]'))return;
   const f=files[Number(input.dataset.file)];
   if(!allowed(f))return;
   if(input.checked)picked.add(f._i);else picked.delete(f._i);
   show();
   $('results').querySelector('input[data-file="'+f._i+'"]')?.focus({preventScroll:true});
 };
}
function packMedia(list){
 const ids=new Set(list.map(r=>r._i));let bits='',part=0,n=0;
 for(const r of data.sets)for(const f of r._parts){
   if(ids.has(r._i)&&allowed(f)&&picked.has(f._i))part|=1<<n;
   if(++n===4){bits+=part.toString(16);part=0;n=0}
 }
 return bits+(n?part.toString(16):'')
}
function unpackMedia(bits){
 if(activeScan||typeof bits!=='string'||!/^[0-9a-f]+$/.test(bits))return false;
 let idx=0;const result=[];
 for(const r of data.sets)for(const f of r._parts){
   if((parseInt(bits[idx>>2],16)&(1<<(idx%4)))&&allowed(f))result.push(f._i);
   idx++;
 }
 if(bits.length!==Math.ceil(idx/4))return false;
 picked.clear();for(const i of result)picked.add(i);return true;
}
function requestMedia(list,multi){
 if(running||!list.length)return;
 if(native){startPlan(5,list,multi);return}
 outside({a:'media',t:5,bits:packMedia(list),multi})
}
function mediaLine(r){
 let links='',anchor='',bytes=0,count=0,available=0;
 r._parts.forEach((f,i)=>{
   if(deleted.has(f._i))return;
   const type=mediaType(f),locked=!allowed(f),yes=!locked&&picked.has(f._i);
   if(yes){count++;bytes+=f[2]}
   if(!locked)available++;
   const ref=mediaRef(r,i);
   links+='<label class="filecheck'+(yes?' checked':'')+'"><input type="checkbox" data-file="'+f._i+'" '+(locked?'disabled':yes?'checked':'')+'><span>'+esc(f[1])+'<small>'+esc(typeText[type]||'Lainnya')+' · '+size(f[2])+(locked?' · Dilindungi':'')+'</small></span></label>';
   if(activeScan)anchor+='<small class="match">'+esc(f[1])+'<br>'+(ref?link(full(ref),full(ref),false):f._oldKeep||f[7]===1?'Acuan disimpan':f[7]===8?'Gagal dibaca':'Tanpa acuan terverifikasi')+'</small>';
 });
 const total=r._parts.reduce((n,f)=>n+(deleted.has(f._i)?0:f[2]),0);
 const main=paperStack('','photo')+'<span class="path setpath">'+link(r[0]||'.',r[0]||rootName(),true)+'</span>'+links+actionButtons(5,r);
 const refContent=activeScan?anchor:link(r[1],r[1],true)+'<small>'+r[2].length+' anggota cocok saat pemindaian</small>'+actionButtons(5,r,1);
 const right=money(bytes,fmt(count)+' file')+'<button class="trash" data-act="trash" data-t="5" data-id="'+r._i+'" '+(!count||running?'disabled':'')+'>Hapus pilihan</button><small>'+size(total)+' dalam set</small>';
 return row(main,refContent,right,panels[5][4][1],'mediaRow');
}

// Row selections use stable record IDs, independent of ordering and pagination.
const checkedRows=new Map(),promoted=new Set(),fallback=new Map();
const pendingKeepers=new Map();
const pairTab=t=>t===0||t===4;
const reverseTarget=()=>pairTab(tab)&&$('references').checked;
const keeper=r=>fallback.get(r[6])||files[groups[r[6]][0]];
function refreshKeepers(){
 promoted.clear();fallback.clear();
 if(!deleted.size)return;
 // Prefer the actual verified file shown under Simpan, including on a later rerender.
 for(const f of data.savedKeepers?.values()||[]){
  if(!deleted.has(f._i)&&deleted.has(groups[f[6]][0])){
   fallback.set(f[6],f);promoted.add(f._i);
  }
 }
 for(const f of files){
  if(!f[6]||deleted.has(f._i)||fallback.has(f[6])||f[1].startsWith('._'))continue;
  if(deleted.has(groups[f[6]][0])){
   fallback.set(f[6],f);promoted.add(f._i);
  }
 }
}
function mediaRef(r,i){
 const ref=r._refs[i];
 return ref&&deleted.has(ref._i)?keeper(r._parts[i]):ref;
}
function matchesTab(t,r){
 return t===0?[2,3,4].includes(r[7]):t===4?[5,6].includes(r[7]):t===1||t===2;
}
function pairTarget(t,r,refs=reverseTarget()){
 if(!matchesTab(t,r)||deleted.has(r._i)||!r[6])return null;
 const ref=keeper(r);
 if(!ref||ref===r||deleted.has(ref._i))return null;
 if(!refs)return why(r)?null:r;
 // A reference protected by a complete archived media set must remain intact.
 if(setKeep.has(ref._i)||(!activeScan&&memberSets.has(ref._i))||
    (activeScan&&baseline.setRefs.has(ref._archive))||
    ref[1].startsWith('._')||ref[5]==='Metadata macOS'||r[1].startsWith('._'))return null;
 return ref;
}
function stillAvailable(t,r,refs,expected){
 if(!pairTab(t))return canDelete(t,r);
 return !!pairTarget(t,r,refs)&&keeper(r)._i===expected;
}
function selectionText(){
 const ids=new Set();let bytes=0;
 for(const r of checkedRows.values()){
  const targets=tab===1?r._parts.filter(f=>!why(f)):[pairTab(tab)?pairTarget(tab,r):r];
  for(const f of targets)if(f&&!ids.has(f._i)){ids.add(f._i);bytes+=f[2]}
 }
 return fmt(checkedRows.size)+' baris · '+fmt(ids.size)+(reverseTarget()?' acuan unik':' file')+' · '+size(bytes);
}
function syncChecks(){
 const pair=pairTab(tab),refs=reverseTarget(),regular=tab!==5&&tab!==3;
 if(pair)$('title').textContent=refs?'Acuan simpan untuk ditinjau':panels[tab][1];
 $('targetBar').hidden=!pair;
 $('targetNote').textContent=refs?'Salinan tetap disimpan.':'';
 for(const id of ['copies','references'])$(id).disabled=running;
 $('trashChecked').hidden=!regular||!checkedRows.size;$('resetChecked').hidden=!regular||!checkedRows.size;
 $('trashChecked').textContent=refs?'Hapus acuan tercentang':pair?'Hapus salinan tercentang':'Hapus tercentang';
 $('trashChecked').disabled=running||!checkedRows.size;
 $('resetChecked').disabled=running;
 $('results').classList.toggle('targetRight',refs);
 $('results').classList.toggle('pair',pair);
}
function tableActions(){
 for(const id of ['copies','references'])$(id).onchange=()=>{checkedRows.clear();show()};
 $('resetChecked').onclick=()=>{checkedRows.clear();show()};
 $('trashChecked').onclick=()=>{
  if(running||!checkedRows.size||tab===3||tab===5)return;
  const selection=[...checkedRows.values()];
  if(native){startPlan(tab,selection,true,reverseTarget());return}
  const ids=selection.map(r=>[r._i,pairTab(tab)?keeper(r)._i:null]);
  const req={a:'checked',t:tab,refs:reverseTarget(),ids};
  if(encodeURIComponent(JSON.stringify(req)).length>11000){
   tell('Pilihan terlalu besar untuk dikirim dari browser. Gunakan Fileman.app untuk memilih lebih banyak baris.');return
  }
  outside(req);
 };
}
function mountChecks(lo,hi){
 if(tab===3||hi===lo)return;
 const grid=$('results').children;
 let total=0,marked=0;
 function insert(el,index,n,k,label){
  const cb=document.createElement('input');
  cb.type='checkbox';cb.disabled=running||!n;cb.checked=k>0&&k===n;cb.indeterminate=k>0&&k<n;
  cb.title=label;cb.setAttribute('aria-label',label);
  if(index===null)cb.id='pageCheck';else cb.dataset.row=index;
  el.classList.add('selectable');el.classList.toggle('marked',k>0&&index!==null);
  el.prepend(cb);
 }
 for(let i=lo;i<hi;i++){
  const r=shown[i];
  const n=tab===5?r._parts.filter(allowed).length:Number(canDelete(tab,r));
  const k=tab===5?chosen(r).length:Number(checkedRows.has(r._i));
  total+=n;marked+=k;
  const name=tab===5?r[2].join(', '):tab===1?r[0]:full(reverseTarget()?keeper(r):r);
  insert(grid[i-lo+1],i,n,k,(n?'Pilih untuk dihapus · ':'Dilindungi · ')+name);
 }
 insert(grid[0],null,total,marked,'Pilih semua yang bisa dihapus di halaman ini');
 if(pairTab(tab)){
  const heads=grid[0].querySelectorAll('div');
  heads[0].textContent=reverseTarget()?'Simpan · Salinan':'Hapus · Salinan';
  heads[1].textContent=reverseTarget()?'Hapus · Acuan simpan':'Simpan · Acuan simpan';
 }
}
function toggleRows(input){
 if(running)return;
 const all=input.id==='pageCheck',start=all?page*limit:Number(input.dataset.row);
 for(const r of shown.slice(start,start+(all?limit:1))){
  if(tab===5){
   for(const f of r._parts)if(allowed(f)){
    if(input.checked)picked.add(f._i);else picked.delete(f._i);
   }
  }else if(canDelete(tab,r)){
   if(input.checked)checkedRows.set(r._i,r);else checkedRows.delete(r._i);
  }
 }
 show();
 $('results').querySelector(all?'#pageCheck':'[data-row="'+start+'"]')?.focus({preventScroll:true});
}

try{init()}catch(e){$('load').className='error';$('load').textContent='Indeks tidak bisa dimuat.';console.error(e)}
