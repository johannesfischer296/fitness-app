/* Offline-Speicher von Formsache. Bei Änderungen an Dateien außer index.html und app.js die Version erhöhen.
   index.html und app.js kommen immer zuerst aus dem Netz (gleicher Stand), offline aus dem Speicher.
   Gespeichert werden nur erfolgreiche Antworten – keine Fehlerseiten oder WLAN-Anmeldeseiten. */
const C='fitness-v4';
const ASSETS=['./','index.html','app.js','manifest.webmanifest','foods.json','zxing.min.js','apple-touch-icon.png','icon-192.png','icon-512.png'];
const okRes=res=>res&&res.ok&&!res.redirected&&res.type==='basic';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!=='fitness-fonts').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.hostname.endsWith('openfoodfacts.org'))return;
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){e.respondWith(caches.open('fitness-fonts').then(async c=>{const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}));return}
  if(u.origin!==location.origin)return;
  const key=u.pathname.endsWith('/app.js')?'app.js':(r.mode==='navigate'||u.pathname.endsWith('/index.html')||u.pathname.endsWith('/'))?'index.html':null;
  if(key){e.respondWith(fetch(r).then(res=>{if(okRes(res)){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp))}return res}).catch(()=>caches.match(key)));return}
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(okRes(res)){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})));});
