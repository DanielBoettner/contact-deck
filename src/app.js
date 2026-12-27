(()=>{'use strict';
const C=DeckCore,$=id=>document.getElementById(id),VERSION='__VERSION__',PUBLIC_URL='__PUBLIC_URL__';
const pristine=document.documentElement.outerHTML,hosted=/^https?:$/.test(location.protocol),KEY='contact-deck.v1'+(hosted&&new URL('./',location.href).pathname!=='/'?':'+new URL('./',location.href).pathname:'');
let state=C.state(),stored=false,installEvent=null,registration=null,photoError='',animation=null,swipe=null,suppress=0;
try {const embedded=JSON.parse($('deck-state').textContent);let raw=embedded;if(hosted&&location.origin!=='null'){const s=localStorage.getItem(KEY);if(s){raw=JSON.parse(s);stored=true}}state=C.state(raw)}catch{}
const L=DeckI18n,T=key=>L.translate(key,state.lang),translateStatic=L.captureStatic(document.body); C.setLanguage(state.lang);
function language(){document.documentElement.lang=state.lang;translateStatic(state.lang);C.setLanguage(state.lang);$('welcomeLanguage').value=state.lang;$('settingsLanguage').value=state.lang;document.querySelector('meta[name=description]').content=T('Ein lokales, offline-fähiges QR-Kartenetui für deine Kontakte.');const input=$('foundText'),de='Handy gefunden? Bitte melden.',en=L.translate(de,'en');if(input.value===de||input.value===en)input.value=T(de);$('tabs').replaceChildren();render();if($('settingsDialog').open)settings()}
for(const id of ['welcomeLanguage','settingsLanguage'])$(id).onchange=e=>{state.lang=L.normalize(e.target.value);photoError='';language();persist()};
const p=()=>state.profile,ids=()=>C.available(p()),cards=()=>['all',...ids()],isAll=()=>state.active==='all';
const icons={
 all:'<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8" cy="10" r="2"/><path d="M5 15c.8-2 5.2-2 6 0M14 9h4M14 13h4M14 16h3"/>',
 phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 18 18 0 0 1-7.9-2.8 18 18 0 0 1-5.5-5.5 18 18 0 0 1-2.8-7.9A2 2 0 0 1 5.6 3h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 2.1l-1.3 1.2a14 14 0 0 0 4 4l1.2-1.3a2 2 0 0 1 2.1-.6l2.8.5a2 2 0 0 1 1.7 2z"/>',
 telegram:'<path d="m22 3-7 19-4-9-9-4 20-6Z M22 3 11 13"/>',whatsapp:'<path d="M20 11.5a8 8 0 0 1-8 8c-1.4 0-2.6-.3-3.8-.9L4 20l1.3-4a8 8 0 1 1 14.7-4.5Z"/><path d="M8.5 8.5c1 4 3 6 7 7"/>',signal:'<path stroke-dasharray="2 2" d="M20 12a8 8 0 0 1-8 8c-1.5 0-2.9-.4-4.1-1L4 20l1.1-4A8 8 0 1 1 20 12Z"/><path d="M9 12h6"/>',
 web:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 0 0 18M12 3a15 15 0 0 1 0 18"/>',email:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',linkedin:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v6M8 7h.01M12 10v6m0-4a2 2 0 0 1 4 0v4"/>',
 link:'<path d="M10 13a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4l-1.6 1.6M14 11a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.6-1.6"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/><circle cx="12" cy="12" r="8"/>'
};
const ico=id=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg>';
function persist(){if(hosted)try{localStorage.setItem(KEY,JSON.stringify(state));stored=true}catch{toast(T('Speicher nicht verfügbar. Sichere dein Etui als HTML.'))} }
let timer;function toast(t){$('toast').hidden=false;$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2500)}
function matrix(payload,photo=false){const seg=[qrcodegen.QrSegment.makeEci(26),qrcodegen.QrSegment.makeBytes(Array.from(new TextEncoder().encode(payload)))];const q=qrcodegen.QrCode.encodeSegments(seg,photo?qrcodegen.QrCode.Ecc.MEDIUM:qrcodegen.QrCode.Ecc.QUARTILE,1,28,-1,true);return Array.from({length:q.size},(_,y)=>Array.from({length:q.size},(_,x)=>q.getModule(x,y)))}
function svg(m){let d='';m.forEach((row,y)=>row.forEach((v,x)=>{if(v)d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'}));const s=m.length+8;return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+s+' '+s+'" role="img" aria-label="'+T('Scanbarer QR-Code')+'" shape-rendering="crispEdges"><rect width="'+s+'" height="'+s+'" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>'}
function payload(forFile=false){
 if(isAll())return C.card(p(),state.wanted,forFile?state.photo?.large:state.photoInQR?state.photo?.tiny:'');
 return !forFile&&state.modes[state.active]==='direct'?C.route(state.active,p()):C.card(p(),[state.active]);
}
function current(){try{return {payload:payload(),m:matrix(payload(),isAll()&&state.photoInQR)}}catch(e){if(isAll()&&state.photoInQR){state.photoInQR=false;photoError='Mini-Foto passt nicht zur Auswahl. QR ohne Foto.';persist();return current()}throw e}}
function closeAll(){document.querySelectorAll('dialog[open]').forEach(d=>d.close())}
function open(id){closeAll();$(id).showModal()}
document.querySelectorAll('[data-close]').forEach(el=>el.addEventListener('click',()=>el.closest('dialog').close()));
function toggle(id){const s=new Set(state.wanted);s.has(id)?s.delete(id):s.add(id);state.wanted=[...s];render();settings();persist()}
function button(id,callback,checked){const b=document.createElement('button');b.type='button';b.innerHTML=ico(id);b.title=C.labels[id];b.setAttribute('aria-label',C.labels[id]);b.setAttribute('aria-pressed',String(checked));b.addEventListener('click',callback);return b}
function render(){
 const has=!!p().name;const list=cards();
 if(!list.includes(state.active))state.active='all';
 $('identity').textContent=p().name||'Contact Deck';$('empty').hidden=has;$('tabs').hidden=!has;$('card').hidden=!has;$('globalMenu').hidden=has;
 document.documentElement.dataset.theme=has?state.active:'phone';if(!has)return;
 const id=state.active;let v;
 try{v=current()}catch{$('qr').innerHTML=T('QR zu groß. Bitte weniger Felder auswählen.');return}
 $('title').textContent=C.titles[id];$('cardIcon').innerHTML=isAll()&&state.photo?'<img alt="'+T('Kontaktbild')+'" src="'+state.photo.large+'">':ico(id);
 $('qr').innerHTML=svg(v.m);$('allFields').hidden=!isAll();$('modeGroup').classList.toggle('all-contact',isAll());
 $('contactMode').innerHTML='<span class="pill">'+ico('all')+'</span>';$('directMode').innerHTML='<span class="pill">'+ico('link')+'</span>';
 $('contactMode').setAttribute('aria-pressed',String(state.modes[id]!=='direct'));$('directMode').setAttribute('aria-pressed',String(state.modes[id]==='direct'));
 const t=$('tabs'),existing=[...t.children].map(x=>x.dataset.id).join(',');
 if(existing!==list.join(',')){t.replaceChildren(...list.map(x=>{const b=button(x,()=>choose(x),x===id);b.dataset.id=x;b.innerHTML+= '<span>'+C.labels[x]+'</span>';return b}))}
 [...t.children].forEach(b=>b.setAttribute('aria-current',String(b.dataset.id===id)));
 $('fieldIcons').replaceChildren(...ids().map(x=>button(x,()=>toggle(x),state.wanted.includes(x))));
 $('selectionCount').textContent=state.wanted.length?'':T('Nur Name')+(state.photoInQR?T(' + Foto'):'');
 if($('scanDialog').open){$('scanIcon').innerHTML=ico(id);$('scanTitle').textContent=C.titles[id];$('scanName').textContent=p().name;$('scanLarge').innerHTML=svg(v.m)}
}
function choose(id){
 if(!cards().includes(id)||id===state.active)return;const direction=cards().indexOf(id)>cards().indexOf(state.active)?1:-1;state.active=id;render();persist();
 const tab=[...$('tabs').children].find(x=>x.dataset.id===id);if(tab)$('tabs').scrollLeft=tab.offsetLeft-$('tabs').offsetLeft-($('tabs').clientWidth-tab.offsetWidth)/2;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){animation?.cancel();animation=($('scanDialog').open?$('scanLarge'):$('card')).animate([{transform:'translateX('+direction*15+'px)',opacity:.8},{transform:'translateX(0)',opacity:1}],{duration:245,easing:'ease-in-out'})}
}
function move(n){const l=cards();choose(l[(l.indexOf(state.active)+n+l.length)%l.length])}
function swipeOn(el){el.addEventListener('pointerdown',e=>{if(e.target.closest('button')&&e.target.closest('button').id!=='qr')return;swipe={x:e.clientX,y:e.clientY,id:e.pointerId}});el.addEventListener('pointerup',e=>{if(!swipe||swipe.id!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){suppress=Date.now()+350;move(dx<0?1:-1)}});el.addEventListener('pointercancel',()=>swipe=null)}
swipeOn($('card'));swipeOn($('scanLarge'));document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]:not(#scanDialog)')||!p().name)return;if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)});
$('qr').addEventListener('click',()=>{if(Date.now()<suppress)return;open('scanDialog');render()});
for(const [id,m] of [['contactMode','contact'],['directMode','direct']])$(id).addEventListener('click',()=>{state.modes[state.active]=m;render();persist()});
$('settingsBtn').innerHTML=ico('gear');
function settings(){
 $('allConfig').hidden=!p().name||!isAll();for(const id of ['exportPNG','details','download','keepDeck'])$(id).hidden=!p().name;
 $('settingsFields').replaceChildren(...ids().map(id=>{const label=document.createElement('label');label.className='setting-option';const i=document.createElement('input');i.type='checkbox';i.checked=state.wanted.includes(id);i.addEventListener('change',()=>toggle(id));const text=document.createElement('span');text.textContent=C.labels[id];label.append(i,text);return label}));
 $('settingsPhoneNote').textContent=C.exposesNumber(p(),state.wanted)?T('Auswahl enthält eine Telefonnummer, ggf. auch in Messenger-Links.'):T('Keine Telefonnummer in der Auswahl.');
 $('photoPreview').innerHTML=state.photo?'<img alt="'+T('Kontaktbild')+'" src="'+state.photo.large+'">':ico('all');$('photoQRToggle').disabled=!state.photo;$('photoQRToggle').checked=state.photoInQR;$('removePhoto').hidden=!state.photo;
 $('photoNote').textContent=T(photoError)||(state.photoInQR?T('Mini-Foto tatsächlich im QR (')+state.photo.tinySize+T(' px). Kontakte-App-Unterstützung unterschiedlich.'):state.photo?.tiny?T('Mini-Foto bereit (')+state.photo.tinySize+' px).':T('Optional. Das Foto bleibt lokal.'));
}
function options(){settings();open('settingsDialog')}
$('settingsBtn').onclick=options;$('globalMenu').onclick=options;
function edit(){for(const id of ['name',...C.ids])$(id).value=p()[id]||'';$('profileError').textContent='';open('profileDialog')}
$('start').onclick=edit;$('editProfile').onclick=edit;
$('saveProfile').onclick=()=>{try{const next=C.profile(Object.fromEntries(['name',...C.ids].map(id=>[id,$(id).value])));if(!next.name)throw Error(T('Bitte einen Namen eingeben.'));const previous=ids(),wanted=C.available(next).filter(id=>!previous.includes(id)||state.wanted.includes(id));matrix(C.card(next,C.available(next)));state.profile=next;state.wanted=wanted;state.active=state.active==='all'||C.available(next).includes(state.active)?state.active:'all';if(!previous.length)state.active='all';if(state.photoInQR){try{matrix(C.card(next,C.available(next),state.photo.tiny),true)}catch{state.photoInQR=false;photoError='Foto für die neuen Kontaktdaten zu groß.'}}persist();closeAll();render()}catch(e){$('profileError').textContent=e.message||T('Die Daten sind zu umfangreich.')}};
function crop(img,size,quality){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,size,size);const s=Math.min(img.naturalWidth,img.naturalHeight);x.drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,size,size);const data=c.toDataURL('image/jpeg',quality);return size<=48?strip(data):data}
function strip(data){const a=Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0));let i=2,out=[255,216];while(i+3<a.length&&a[i]===255){const m=a[i+1];if(m===0xda||m===0xd9){for(let j=i;j<a.length;j++)out.push(a[j]);return 'data:image/jpeg;base64,'+btoa(String.fromCharCode(...out))}const l=(a[i+2]<<8)|a[i+3];if(l<2||i+2+l>a.length)return data;if(!((m>=0xe1&&m<=0xef)||m===0xfe))for(let j=i;j<i+2+l;j++)out.push(a[j]);i+=2+l}return data}
$('choosePhoto').onclick=()=>$('photoInput').click();
$('photoInput').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;let url;try{if(file.size>25*1024*1024)throw Error(T('Bitte ein Bild unter 25 MB wählen.'));url=URL.createObjectURL(file);const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>80000000)throw Error(T('Bild zu groß.'));let tiny='',tinySize=0;outer:for(const size of [48,40,32,24,20,16,12,8])for(const q of [.7,.5,.3,.15,.05,.01]){const v=crop(img,size,q);const data=C.card(p(),ids(),v);if(new TextEncoder().encode(data).length>1700)continue;try{matrix(data,true);tiny=v;tinySize=size;break outer}catch{}}state.photo={large:crop(img,256,.84),tiny,tinySize};state.photoInQR=false;photoError=tiny?'':'Mini-Foto zu groß; nur VCF-Export möglich.';persist();render();settings()}catch(err){photoError=err.message||T('Bild konnte nicht geöffnet werden.');settings()}finally{if(url)URL.revokeObjectURL(url);e.target.value=''}};
$('photoQRToggle').onchange=e=>{photoError='';state.photoInQR=!!state.photo?.tiny&&e.target.checked;if(e.target.checked&&!state.photoInQR)photoError='Kein passendes Mini-Foto verfügbar.';render();settings();persist()};
$('removePhoto').onclick=()=>{state.photo=null;state.photoInQR=false;photoError='';render();settings();persist()};
function file(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function saveHtml(personal){const d=new DOMParser().parseFromString(pristine,'text/html');d.querySelector('#deck-state').textContent=JSON.stringify(personal?state:{lang:state.lang}).replace(/</g,'\\u003c');d.querySelectorAll('link[rel=manifest]').forEach(x=>x.remove());file(new Blob(['<!doctype html>\n'+d.documentElement.outerHTML],{type:'text/html;charset=utf-8'}),personal?T('Mein-Contact-Deck.html'):T('Contact-Deck-leer.html'))}
$('keepDeck').onclick=()=>saveHtml(true);$('blankDeck').onclick=()=>saveHtml(false);
$('download').onclick=()=>file(new Blob([payload(true)],{type:'text/vcard;charset=utf-8'}),T('kontakt.vcf'));
$('details').onclick=()=>{const v=current();$('payloadText').textContent=v.payload;$('infoNote').textContent=isAll()||state.modes[state.active]==='contact'?T('Visitenkarte zum Speichern nach dem Scan.'):T('Direkter Link; der Empfänger entscheidet, ob er ihn öffnet.');open('infoDialog')};
for(const id of ['importStart','importDeck'])$(id).onclick=()=>$('importInput').click();
$('importInput').onchange=async e=>{try{const f=e.target.files?.[0];if(!f)return;if(f.size>2e6)throw Error(T('Datei ist zu groß.'));const raw=await f.text();let s;if(f.name.toLowerCase().endsWith('.json'))s=JSON.parse(raw);else{const extract=id=>{const re=new RegExp('<script\\b[^>]*\\bid=["\']'+id+'["\'][^>]*>([\\s\\S]*?)<\\/script\\s*>','i');return re.exec(raw)?.[1]};s=JSON.parse(extract('deck-state')||'{}');
 if(!s.profile&&extract('deck-data')){const old=JSON.parse(extract('deck-data'));s.profile={name:old.name};for(const c of old.cards||[]){if(!C.ids.includes(c.id))continue;let value=c.values?.direct?.payload||'';if(c.id==='phone')value=value.replace(/^tel:/,'');if(c.id==='email')value=value.replace(/^mailto:/,'');s.profile[c.id]=value}}}
 const v=C.state({...s,lang:s.lang||state.lang});if(!v.profile.name)throw Error(T('Kein personalisiertes Contact Deck gefunden.'));matrix(C.card(v.profile,C.available(v.profile)));state=v;language();persist();closeAll();toast(T('Etui lokal übernommen.'))}catch(err){toast(err.message||T('Import fehlgeschlagen.'))}finally{e.target.value=''}};
function color(key){return getComputedStyle(document.documentElement).getPropertyValue(key).trim()||'#102126'}
function drawQR(ctx,m,x,y,side){const n=m.length+8,unit=Math.floor(side/n),s=unit*n;const xx=Math.floor(x+(side-s)/2),yy=Math.floor(y+(side-s)/2);ctx.fillStyle='#fff';ctx.fillRect(xx,yy,s,s);ctx.fillStyle='#000';m.forEach((r,j)=>r.forEach((v,i)=>{if(v)ctx.fillRect(xx+(i+4)*unit,yy+(j+4)*unit,unit,unit)}));return {x:xx,y:yy,s}}
function fitText(ctx,text,x,y,maxWidth,size,color){ctx.fillStyle=color;ctx.textAlign='center';let n=size;do{ctx.font='bold '+n+'px Arial';if(ctx.measureText(text).width<=maxWidth)break;n-=2}while(n>18);ctx.fillText(text,x,y,maxWidth)}
function png(m,title,name,opts={}){const c=document.createElement('canvas');const w=opts.w||1080,h=opts.h||1440;c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle=opts.bg||color('--bg');ctx.fillRect(0,0,w,h);const side=Math.floor(w*.84);const y=opts.wall?Math.floor(h*(opts.lower?.49:.37)):Math.floor((h-side)/2);if(opts.wall){fitText(ctx,title,w/2,y-36,w*.86,Math.floor(w*.045),'#fff')}else{fitText(ctx,name,w/2,y-125,w*.87,Math.floor(w*.057),color('--ink'));fitText(ctx,title,w/2,y-48,w*.87,Math.floor(w*.047),color('--accent'))}drawQR(ctx,m,(w-side)/2,y,side);if(opts.wall)fitText(ctx,T('QR scannen'),w/2,y+side+58,w*.8,Math.floor(w*.035),'#fff');c.toBlob(blob=>{if(blob)file(blob,opts.wall?T('Handy-gefunden.png'):'Contact-Deck.png')},'image/png')}
$('exportPNG').onclick=()=>{const v=current();png(v.m,C.titles[state.active],p().name)};
$('found').onclick=()=>{$('foundError').textContent='';open('foundDialog')};
$('foundExport').onclick=()=>{try{const id=$('foundType').value,value=C.value(id,$('foundValue').value);if(!value)throw Error(T('Bitte eine alternative Kontaktmöglichkeit eingeben.'));if(value===p()[id]&&id==='phone')throw Error(T('Bitte eine andere erreichbare Telefonnummer verwenden.'));const route=C.route(id,{[id]:value}),[w,h]=$('foundSize').value.split('x').map(Number);png(matrix(route),C.clean($('foundText').value,80)||T('Handy gefunden? Bitte melden.'),'',{wall:true,bg:'#19222c',w,h,lower:$('foundPosition').value==='lower'});$('foundError').textContent=''}catch(e){$('foundError').textContent=e.message}};
$('shareApp').onclick=()=>{$('shareCode').innerHTML=svg(matrix(PUBLIC_URL));$('shareURL').textContent=PUBLIC_URL;open('shareDialog')};
$('sharePNG').onclick=()=>png(matrix(PUBLIC_URL),T('Contact Deck installieren'),T('Kontaktkarten für alle'));
$('shareLink').onclick=async()=>{try{if(navigator.share){await navigator.share({title:'Contact Deck',url:PUBLIC_URL});return}await navigator.clipboard.writeText(PUBLIC_URL);toast(T('Link kopiert.'))}catch{toast(T('Link oben markieren und kopieren.'))}};
$('about').onclick=()=>{$('version').textContent='Version '+VERSION;$('offlineStatus').textContent=hosted?(registration&&navigator.serviceWorker.controller?T('Offline-Cache aktiv.'):T('Offline-Cache wird vorbereitet bzw. ist noch nicht bestätigt.')):T('Standalone-Datei: vollständig lokal.');$('update').hidden=!hosted;$('openSite').hidden=hosted;open('aboutDialog')};
$('openSite').onclick=()=>window.open(PUBLIC_URL,'_blank','noopener,noreferrer');
$('reset').onclick=()=>{if(!confirm(T('Alle lokalen Kontaktdaten löschen? Sichere dein Etui vorher als HTML.')))return;if(hosted)try{localStorage.removeItem(KEY)}catch{}state=C.state({lang:state.lang});closeAll();language();persist();toast(T('Lokale Kontaktdaten gelöscht.'))};
if(hosted&&'serviceWorker' in navigator){const link=document.createElement('link');link.rel='manifest';link.href='./manifest.webmanifest';document.head.append(link);const icon=document.createElement('link');icon.rel='apple-touch-icon';icon.href='./icon-192.png';document.head.append(icon);window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('install').hidden=false});$('install').onclick=async()=>{if(installEvent){await installEvent.prompt();installEvent=null;$('install').hidden=true}};navigator.serviceWorker.getRegistration().then(r=>r||navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})).then(r=>{registration=r}).catch(()=>{});$('update').onclick=async()=>{try{if(!registration)throw Error();await registration.update();let worker=registration.waiting||registration.installing;if(worker&&worker.state!=='installed'){await new Promise((ok,no)=>{const wait=setTimeout(()=>no(Error('Update timeout')),15000);const check=()=>{if(worker.state==='installed'||worker.state==='activated'){clearTimeout(wait);ok()}else if(worker.state==='redundant'){clearTimeout(wait);no(Error('Update failed'))}};worker.addEventListener('statechange',check);check()})}
 const waiting=registration.waiting;if(waiting){navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});$('offlineStatus').textContent=T('Aktualisierung wird aktiviert.');waiting.postMessage({type:'ACTIVATE'})}else $('offlineStatus').textContent=T('Keine wartende Aktualisierung. Du nutzt den bereitgestellten Stand.')}catch{$('offlineStatus').textContent=T('Keine Verbindung oder Aktualisierung nicht verfügbar.')}}}else{$('update').hidden=true;$('install').hidden=true}
language();
})();
