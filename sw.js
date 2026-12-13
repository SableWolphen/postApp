'use strict';
// The cache holds public code and art only. Never store API responses or household records.
const cacheName='cradlefolk-shell-v1';
const shell=['index.html','website.html','family.js','app.js','ui.css','model.js','icons.js','vault.js','account.js','account.css','mobile/app.css','mobile/screens.js','mobile/compact.css','mobile/phone.css','art/together.webp','art/home.svg','art/heart.svg','mobile/icon.png','mobile/icon-512.png','mobile/icon-192.png','manifest.webmanifest','fonts/DMSans_400Regular.woff','fonts/DMSans_700Bold.woff','fonts/Fraunces_400Regular.woff'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(shell))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cradlefolk-shell-')&&k!==cacheName).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url),asset=u.pathname==='/'?'index.html':u.pathname.slice(1);
 if(event.request.method!=='GET'||u.origin!==self.location.origin||!shell.includes(asset)||u.search)return;
 event.respondWith(fetch(event.request).then(async r=>{
  if(r.ok&&!r.redirected){const c=await caches.open(cacheName);await c.put(asset,r.clone())}
  return r;
 }).catch(()=>caches.match(asset)));
});
