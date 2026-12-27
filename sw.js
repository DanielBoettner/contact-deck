/* Contact Deck 0.2.0 · 5dc43da09d02948f */
const SCOPE_PATH=new URL(self.registration.scope).pathname;
const PREFIX='contact-deck@'+encodeURIComponent(SCOPE_PATH)+'@';
const CACHE=PREFIX+'5dc43da09d02948f';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./Contact-Deck.html'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if((key.startsWith(PREFIX)||(SCOPE_PATH==='/'&&/^contact-deck-[a-f0-9]{16}$/.test(key)))&&key!==CACHE)await caches.delete(key);await clients.claim()})()));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE')event.waitUntil(self.skipWaiting())});
self.addEventListener('fetch',event=>{const req=event.request,u=new URL(req.url),scope=new URL(self.registration.scope);
 if(req.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),match=await cache.match(req,{ignoreSearch:true});if(match)return match;
 if(req.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html'))return (await cache.match('./index.html'))||Response.error();
 return new Response('Not available offline',{status:404,headers:{'Content-Type':'text/plain'}})})());});
