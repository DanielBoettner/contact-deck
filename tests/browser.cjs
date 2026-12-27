const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const out=path.resolve('test-output');fs.mkdirSync(out,{recursive:true});
const calls=[];const server=http.createServer((req,res)=>{calls.push(req.method+' '+req.url);const n=new URL(req.url,'http://localhost').pathname;const f=path.join(process.cwd(),'dist',n==='/'?'index.html':n.slice(1));if(!f.startsWith(path.join(process.cwd(),'dist')+'/')||!fs.existsSync(f)){res.writeHead(404);res.end();return}const ext=path.extname(f);res.setHeader('content-type',{'.html':'text/html;charset=utf-8','.js':'application/javascript','.png':'image/png','.webmanifest':'application/manifest+json'}[ext]||'application/octet-stream');res.end(fs.readFileSync(f))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
const errors=[],external=[],results=[],expected=[];let ctx;
try{
 ctx=await browser.newContext({locale:'de-DE',viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))external.push(r.url())});
 const click=id=>p.locator('#'+id).click();const close=async id=>p.locator('#'+id+' [data-close]').click();
 const download=async(id,name)=>{const a=p.waitForEvent('download');await click(id);const d=await a;await d.saveAs(path.join(out,name))};
 const details=async()=>{await click('settingsBtn');await click('details');const v=await p.locator('#payloadText').textContent();await close('infoDialog');return v};
 const capture=async(name,payload)=>{await p.waitForTimeout(280);await p.locator('#qr').screenshot({path:path.join(out,name+'.png')});expected.push({name,payload})};
 await p.goto(url);assert.ok(await p.locator('#empty').isVisible());assert.equal(await p.locator('#deck-state').textContent(),'{}');
 await p.waitForFunction(()=>navigator.serviceWorker.controller!==null,{timeout:10000});
 assert.ok(await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r&&r.active.state==='activated'}));
 await click('start');const data={name:'Test Änne Beispiel',phone:'+12025550123',telegram:'https://t.me/example',whatsapp:'https://wa.me/12025550123',signal:'https://signal.me/#p/+12025550123',web:'https://example.org/',email:'test@example.org',linkedin:'https://www.linkedin.com/in/example'};
 for(const [id,v] of Object.entries(data))await p.locator('#'+id).fill(v);
 await click('saveProfile');assert.equal(await p.locator('#identity').textContent(),data.name);
 assert.equal(await p.locator('#title').textContent(),'Komplett');
 await p.screenshot({path:path.join(out,'full-screen.png')});
 const all=await details();assert.match(all,/BEGIN:VCARD/);assert.match(all,/FN:Test Änne Beispiel/);await capture('all',all);
 // Repeated direct/contact mode selection and swipe, all checks decode after render.
 for(const id of ['phone','telegram','whatsapp','signal','web','email','linkedin']){
  await p.locator('#tabs [data-id='+id+']').click();await click('directMode');const direct=await details();assert.equal(direct,id==='phone'?'tel:'+data.phone:id==='email'?'mailto:'+data.email:data[id]);await capture(id+'-direct',direct);
  await click('contactMode');const card=await details();assert.ok(card.includes('FN:'+data.name));assert.ok(card.includes(id==='phone'?'TEL;TYPE=CELL:':id==='email'?'EMAIL;TYPE=INTERNET:':'URL:'));await capture(id+'-contact',card);
 }
 await p.locator('#tabs [data-id=all]').click();
 await p.locator('#fieldIcons button[aria-label=Telefon]').click();const partial=await details();assert.doesNotMatch(partial,/TEL;TYPE=CELL/);assert.match(partial,/wa.me/);
 await click('settingsBtn');await p.locator('#photoInput').setInputFiles(path.resolve('tests/photo-fixture.png'));await p.waitForFunction(()=>!document.getElementById('photoQRToggle').disabled);
 await p.locator('#photoQRToggle').check();assert.match(await p.locator('#photoNote').textContent(),/tatsächlich im QR/);await close('settingsDialog');
 const photo=await details();assert.match(photo,/PHOTO;ENCODING/);await capture('photo',photo);await click('qr');await p.locator('#scanLarge svg').screenshot({path:path.join(out,'photo-full.png')});expected.push({name:'photo-full',payload:photo});await close('scanDialog');
 await click('settingsBtn');await download('exportPNG','card.png');expected.push({name:'card',payload:photo});
 await download('keepDeck','personal.html');await click('shareApp');await download('blankDeck','blank.html');await download('sharePNG','share.png');expected.push({name:'share',payload:'https://contactdeck.labs.est-in.eu/'});await close('shareDialog');
 await click('settingsBtn');await click('found');await p.locator('#foundValue').fill('finder@example.org');await download('foundExport','lost.png');expected.push({name:'lost',payload:'mailto:finder@example.org'});await close('foundDialog');
 const before=calls.length;await ctx.setOffline(true);await p.reload();assert.equal(await p.locator('#identity').textContent(),data.name);assert.equal(await details(),photo);assert.equal(calls.length,before);await ctx.setOffline(false);
 // Real standalone exports have no PWA dependency and retain exact selection, without any real contact data.
 const q=await ctx.newPage();q.on('pageerror',e=>errors.push(e.message));await q.goto(pathToFileURL(path.join(out,'personal.html')).href);assert.equal(await q.locator('#identity').textContent(),data.name);await q.locator('#settingsBtn').click();await q.locator('#details').click();assert.equal(await q.locator('#payloadText').textContent(),photo);
 await q.goto(pathToFileURL(path.join(out,'blank.html')).href);assert.ok(await q.locator('#empty').isVisible());assert.ok(!fs.readFileSync(path.join(out,'blank.html'),'utf8').includes(data.name));assert.ok(!fs.readFileSync(path.join(out,'blank.html'),'utf8').includes(data.phone));
 await q.locator('#importInput').setInputFiles(path.join(out,'personal.html'));await q.waitForFunction(()=>document.getElementById('identity').textContent==='Test Änne Beispiel');await q.locator('#settingsBtn').click();await q.locator('#details').click();assert.equal(await q.locator('#payloadText').textContent(),photo);
 await q.close();
 for(const [w,h] of [[320,680],[390,844],[844,390],[1280,800]]){await p.setViewportSize({width:w,height:h});await p.locator('#tabs [data-id=phone]').click();await p.waitForTimeout(280);const box=await p.locator('#qr').boundingBox();assert.ok(box.width<=w&&box.height<h);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w);await p.screenshot({path:path.join(out,'view-'+w+'x'+h+'.png')});results.push({w,h,qrPx:Math.round(box.width)})}
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);fs.writeFileSync(path.join(out,'expected.json'),JSON.stringify(expected));fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify({results,external,errors,offlineOriginRequests:0,expected:expected.length,blankExport:true,personalExport:true,photo:true,import:true,staticRequests:calls},null,2));console.log(JSON.stringify({results,external,errors,offlineOriginRequests:0,expected:expected.length,blankExport:true,personalExport:true,photo:true,import:true},null,2))
}finally{await ctx?.close();await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
