import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const pkg=JSON.parse(read('package.json','utf8')),v=pkg.version,text=p=>read(p,'utf8');
const canonical=new URL(process.env.CONTACT_DECK_URL||'https://contactdeck.labs.est-in.eu/');if(canonical.protocol!=='https:'||canonical.username||canonical.password||canonical.search||canonical.hash||!canonical.pathname.endsWith('/'))throw Error('CONTACT_DECK_URL must be an HTTPS URL ending in /');
const parts={'__LICENSE__':text('LICENSE'),'__STYLE__':text('src/style.css'),'__QR_LIB__':text('vendor/qrcodegen.js'),'__I18N__':text('src/i18n.js'),'__CORE__':text('src/core.js'),'__APP__':text('src/app.js').replaceAll('__VERSION__',v).replace('__PUBLIC_URL__',()=>canonical.href.replace(/'/g,'%27'))};
let html=text('src/template.html');
for(const [token,value] of Object.entries(parts))html=html.replace(token,()=>value);
mkdirSync('dist',{recursive:true});write('dist/index.html',html);write('dist/Contact-Deck.html',html);
for(const f of readdirSync('static'))copyFileSync('static/'+f,'dist/'+f);
const manifest={id:'./',name:'Contact Deck',short_name:'Contact Deck',description:'Local, offline-capable QR contact deck',start_url:'./',scope:'./',display:'standalone',background_color:'#102126',theme_color:'#102126',lang:'en',icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'icon-maskable.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]};
write('dist/manifest.webmanifest',JSON.stringify(manifest,null,2)+'\n');
const digest=createHash('sha256');for(const f of ['index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','Contact-Deck.html'])digest.update(f).update(read('dist/'+f));
const hash=digest.digest('hex').slice(0,16);
write('dist/sw.js',`/* Contact Deck ${v} · ${hash} */
const SCOPE_PATH=new URL(self.registration.scope).pathname;
const PREFIX='contact-deck@'+encodeURIComponent(SCOPE_PATH)+'@';
const CACHE=PREFIX+'${hash}';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./Contact-Deck.html'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if((key.startsWith(PREFIX)||(SCOPE_PATH==='/'&&/^contact-deck-[a-f0-9]{16}$/.test(key)))&&key!==CACHE)await caches.delete(key);await clients.claim()})()));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE')event.waitUntil(self.skipWaiting())});
self.addEventListener('fetch',event=>{const req=event.request,u=new URL(req.url),scope=new URL(self.registration.scope);
 if(req.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),match=await cache.match(req,{ignoreSearch:true});if(match)return match;
 if(req.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html'))return (await cache.match('./index.html'))||Response.error();
 return new Response('Not available offline',{status:404,headers:{'Content-Type':'text/plain'}})})());});
`);
write('dist/_headers',`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/sw.js
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/manifest.webmanifest
  Cache-Control: no-cache
/Contact-Deck.html
  Content-Disposition: attachment; filename="Contact-Deck.html"
`);
console.log('Contact Deck',v,'build',hash,Buffer.byteLength(html),'bytes; no dependencies');
