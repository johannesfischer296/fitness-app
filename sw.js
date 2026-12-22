/* Offline-Speicher von Formsache. Bei Änderungen an Dateien außer index.html und app.js die Version erhöhen.
   index.html und app.js kommen immer zuerst aus dem Netz (gleicher Stand), offline aus dem Speicher.
   Gespeichert werden nur erfolgreiche Antworten – keine Fehlerseiten oder WLAN-Anmeldeseiten. */
const C='fitness-v5';
const ASSETS=['./','index.html','app.js','manifest.webmanifest','foods.json','zxing.min.js','fonts/manrope.woff2','apple-touch-icon.png','icon-192.png','icon-512.png'];
const okRes=res=>res&&res.ok&&!res.redirected&&res.type==='basic';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.hostname.endsWith('openfoodfacts.org'))return;
  if(u.origin!==location.origin)return;
  const key=u.pathname.endsWith('/app.js')?'app.js':(r.mode==='navigate'||u.pathname.endsWith('/index.html')||u.pathname.endsWith('/'))?'index.html':null;
  if(key){e.respondWith(fetch(r).then(res=>{if(okRes(res)){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp));return res}
    if(!res.ok)return caches.match(key).then(hit=>hit||res);return res}).catch(()=>caches.match(key)));return}   /* Server-Fehler (z. B. 404): lieber die gespeicherte App zeigen */
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(okRes(res)){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})));});
