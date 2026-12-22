const version='intoday-1'
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll('./ index.html style.css app.js engine.js export.js scene0.webp scene1.webp indy.svg icon192.png icon512.png manifest.webmanifest'.split(' '))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{if(new URL(e.request.url).origin===location.origin)e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true})))}
