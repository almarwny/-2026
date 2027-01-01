/* الحزمة الموحدة — يعمل دون إنترنت بعد أول زيارة */
const CACHE='unified-ops-v165', ASSETS=['./','./index.html','./safe.js','./office.html','./branch.html','./merchant.html','./prices.html','./emblem.png','./xlsx.full.min.js','./manifest.webmanifest','./icon.svg','./fonts/Cairo-ar.woff2','./fonts/Cairo-la.woff2','./manifest.json'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(e.request.url.indexOf('firebasedatabase.app')>-1)return; /* v112: بيانات حية لا تُخزَّن */
  if((e.request.headers.get('accept')||'')==='text/event-stream')return;
  e.respondWith(
    fetch(e.request).then(r=>{
      const cp=r.clone();
      if(r.ok)caches.open(CACHE).then(c=>c.put(e.request,cp)).catch(()=>{});
      return r;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match('./index.html')))
  );
});
