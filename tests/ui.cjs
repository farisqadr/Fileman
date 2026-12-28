const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage();const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.addInitScript(()=>{window.actions=[];window.webkit={messageHandlers:{diskIndex:{postMessage:m=>actions.push(m)}}}});
 await page.goto(require('url').pathToFileURL('Fileman.app/Contents/Resources/Buka Indeks.html').href);
 assert.equal(await page.locator('#home').innerText(),'Fileman');
 assert.match(await page.title(),/^Fileman/);
 for(const width of [590,1280]){
  await page.setViewportSize({width,height:800});
  assert(await page.locator('#welcome').isVisible());
  assert(!await page.locator('#view').isVisible());
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 assert.equal((await page.locator('#welcomeTitle').textContent()).trim(),'Temukan Duplikasi File Lintas Folder');
 assert(await page.locator('#mascot img').evaluate(el=>el.complete&&el.naturalWidth>0));
 await page.click('#goModules');
 assert.equal(await page.evaluate(()=>actions.at(-1).op),'modulesPick');
 await page.evaluate(()=>installModules([
   {id:'1',path:'/test/a/node_modules',size:1024,lock:'yarn.lock',reason:''},
   {id:'2',path:'/test/b/node_modules',size:2048,lock:'package-lock.json',reason:''},
   {id:'3',path:'/test/c/node_modules',size:128,lock:'',reason:'Tanpa lockfile'}],0));
 assert.equal(await page.locator('[data-module]:checked').count(),2);
 assert(await page.locator('[data-module="3"]').isDisabled());
 await page.click('#moduleAll');
 assert(await page.locator('#cleanModules').isDisabled());
 await page.click('#moduleAll');
 await page.click('#cleanModules');
 assert.deepEqual(await page.evaluate(()=>actions.at(-1)),{op:'modulesTrash',ids:['2','1'],token:'base'});
 await page.evaluate(()=>finishModules(['1','2'],'Selesai'));
 assert.equal(await page.locator('[data-module]').count(),1);
 await page.click('#moduleBack');
 await page.click('#help');
 assert(await page.locator('#guide').isVisible());
 await page.keyboard.press('Escape');
 await page.click('#startVerify');
 await page.click('#startScan');
 assert.deepEqual(await page.evaluate(()=>actions.at(-1)),{op:'pick',verify:false,token:'base'});
 await page.evaluate(()=>displayStatus({kind:'scanning',msg:'Membaca folder'}));
 assert(await page.locator('#activity').isVisible());
 assert.equal(await page.locator('#activity').evaluate(el=>el.tagName),'SECTION');
 assert(!await page.locator('dialog[open]').count());
 assert(await page.locator('.scene .inspect').isVisible());
 await page.click('#fold');
 assert(!await page.locator('#activity .scene').isVisible());
 assert(await page.locator('#stop').isVisible());
 await page.click('#fold');
 assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'),null);
 await page.evaluate(()=>displayStatus({kind:'scanning',phase:'hash',msg:'SHA-256',percent:45}));
 assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'),'45');
 await page.click('#activity .motion');
 assert.equal(await page.locator('.scene .scanRay').evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
 await page.click('#activity .motion');
 await page.click('#stop');
 assert.equal(await page.evaluate(()=>actions.at(-1).op),'stop');
 await page.evaluate(()=>displayStatus({kind:'idle',msg:'Dibatalkan'}));
 assert(!await page.locator('#activity').isVisible());
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>displayStatus({kind:'progress',phase:'clean',msg:'Memeriksa pilihan',percent:25}));
 assert(await page.locator('.scene .bin').isVisible());
 assert.equal(await page.locator('.scene .scanRay').evaluate(el=>getComputedStyle(el).animationName),'none');
 await page.evaluate(()=>displayStatus({kind:'finish',ids:[]}));
 await page.emulateMedia({reducedMotion:'no-preference'});
 const result=await page.evaluate(()=>{
   const test=(ok,n)=>{if(!ok)throw Error(n)};
   test(!$('app').hidden,'init');
   const large=files.length;
   test(large===0,'empty index');
   const empty={list:[],path:'/empty',named:'empty',token:'empty',dirs:0,free:0,volume:0,checked:false,targets:0,compared:0,issues:0,skipped:0};
   installFolder(JSON.stringify(empty),[]);
   test(document.querySelector('[data-empty=pick]'),'empty folder');
   installFolder(JSON.stringify({...empty,list:[['a.txt',3,3,'2026-01-01','',false]]}),[]);
   choose(0);document.querySelector('[data-empty=verify]').click();
   test(actions.at(-1).op==='rescan'&&actions.at(-1).verify,'verify via empty state');
   const paths=['A/B/test.txt','A/B/C/other.txt','A/Beta/miss.txt','A/C/A/B/miss.txt','root.txt'];
   installFolder(JSON.stringify({...empty,dirs:5,list:paths.map(p=>[p,1,1,'2026-01-01','',false])}),[]);
   choose(3);$('q').value='A/B';filter();
   const target=data.folders.find(r=>r[0]==='A/B');
   document.querySelector('[data-act=enter][data-id="'+target._i+'"]').click();
   test(shown.length===2&&shown.every(f=>full(f).startsWith('A/B/')),'nested exact scope');
   $('category').selectedIndex=1;filter();$('bulk').click();
   const batch=JSON.parse(actions.at(-1).payload);
   test(batch.units.length===2&&batch.units.every(([f])=>f.p.startsWith('A/B/')),'scoped batch');
   displayStatus({kind:'finish',ids:[]});$('folderReturn').click();
   test(tab===3&&$('q').value==='A/B','restore folder search');
   $('reset').click();
   const root=data.folders.find(r=>r[0]==='.');
   document.querySelector('[data-act=enter][data-id="'+root._i+'"]').click();
   test(shown.length===1&&full(shown[0])==='root.txt','root scope');
   const list=Array.from({length:40},(_,i)=>['dir/file'+i+'.txt',3,3,'2026-01-01','x'.repeat(64),false]);
   list.push(['t.tmp',4,4,'2026-01-01','',false],['IMG_005.AAE',5,5,'2026-01-01','',false],['IMG_E005.jpg',6,6,'2026-01-01','',false]);
   installFolder(JSON.stringify({list,path:'/test',named:'test',token:'test',dirs:1,free:100,volume:100,checked:true,targets:40,compared:40,issues:0,skipped:0}),[]);
   test(tab===5,'media');
   $('pageCheck').click();test(picked.size===2,'set all');document.querySelector('[data-file]').click();test($('pageCheck').indeterminate,'partial');
   choose(0);test(shown.length===39,'dupes');
   $('pageCheck').click();test(checkedRows.size===35,'page');
   $('pages1').lastChild.click();document.querySelector('[data-row]').click();test(checkedRows.size===36,'persist');
   $('trashChecked').click();const copies=JSON.parse(actions.at(-1).payload);
   test(copies.units.length===36&&!copies.references&&copies.units.every(([f])=>f.ref==='dir/file0.txt'),'copies');
   displayStatus({kind:'finish',ids:[]});
   document.querySelector('[data-row]').click();$('references').click();test(checkedRows.size===0,'clear side');
   $('pageCheck').click();$('trashChecked').click();const req=JSON.parse(actions.at(-1).payload);
   test(req.units.length===1&&req.references&&req.units[0][0].p==='dir/file0.txt'&&req.units[0][0].ref!=='dir/file0.txt','one reference');
   displayStatus({kind:'finish',ids:[0]});test(full(keeper(shown[0]))===req.units[0][0].ref,'verified keeper');test(shown.length===38&&shown.every(f=>keeper(f)!==f&&keeper(f)._i!==0),'promote');
   displayStatus({kind:'restore',ids:[0]});test(shown.length===39,'restore');
   choose(0);$('references').click();document.querySelector('button[data-act=trash]').click();
   test(JSON.parse(actions.at(-1).payload).references,'single');
   displayStatus({kind:'finish',ids:[]});choose(1);$('pageCheck').click();test(checkedRows.size===1,'other');
   choose(0);$('references').click();$('category').selectedIndex=1;filter();
   $('bulk').click();test(JSON.parse(actions.at(-1).payload).references,'category references');
   displayStatus({kind:'finish',ids:[]});
   choose(2);$('pageCheck').click();test(checkedRows.size>0&&!checkedRows.has(0),'protect');
   $('q').value='nothing';filter();test(checkedRows.size===0,'clear filter');
   document.querySelector('[data-empty=reset]').click();test(shown.length>0,'reset filter');
   $('home').click();test(!$('resume').hidden,'resume');
   $('resume').click();test($('welcome').hidden,'back to results');
   choose(3);test(!$('pageCheck'),'folder');
   const enter=document.querySelector('[data-act=enter]');
   const finder=enter.parentElement.querySelector('[data-act=finder]');
   test(Math.abs(finder.getBoundingClientRect().top-enter.getBoundingClientRect().top)<1,'same line');
   test(!enter.innerText.trim()&&enter.querySelector('svg'),'icon only');
   const dir=data.folders[+enter.dataset.id][0];
   enter.click();test(tab===2&&folderScope===dir&&shown.length===40,'open exact folder');
   $('folderReturn').click();test(tab===3,'back to folder');
   displayStatus({kind:'scanning',msg:'test'});
   test(!$('view').inert&&!$('tabs').inert,'nonblocking activity');
   document.querySelector('[data-act=enter]').click();
   test(tab===2&&document.querySelector('.paperStack'),'navigate while scanning');
   document.querySelector('[data-act=finder]').click();
   test(actions.at(-1).op==='finder','finder during scan');
   test(!document.querySelector('#results button.trash:enabled'),'disable removal');
   displayStatus({kind:'idle',msg:''});
   test(document.querySelector('#results button.trash:enabled'),'actions restored');
   choose(0);
   return [large,shown.length]
 });
 console.log(result);
 for(const width of [590,1280]){
  await page.setViewportSize({width,height:800});
  assert(await page.locator('#pageCheck').isVisible());
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 assert.deepEqual(errors,[]);console.log('UI OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
