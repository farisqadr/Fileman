const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage();const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.addInitScript(()=>{window.actions=[];window.webkit={messageHandlers:{diskIndex:{postMessage:m=>actions.push(m)}}}});
 await page.goto(require('url').pathToFileURL('Kelola Data Ext.app/Contents/Resources/Buka Indeks.html').href);
 const result=await page.evaluate(()=>{
   const test=(ok,n)=>{if(!ok)throw Error(n)};
   test(!$('app').hidden,'init');
   const large=files.length;
   test(large===0,'empty index');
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
   choose(3);test(!$('pageCheck'),'folder');choose(0);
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
