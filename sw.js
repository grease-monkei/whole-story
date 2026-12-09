// The Whole Story: offline cache. Bump SHELL when index.html changes, DATA when the Bible data changes.
const SHELL='ws-shell-v13',DATA='ws-data-v6';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==SHELL&&x!==DATA).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  // Bible data and fonts never change: use the saved copy first
  if((u.origin===location.origin&&u.pathname.includes('/data/')&&!u.pathname.endsWith('files.json'))||/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    const store=u.origin===location.origin?DATA:SHELL;
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();caches.open(store).then(x=>x.put(req,c))}return r})));
    return;
  }
  if(u.origin!==location.origin)return;
  // App page: newest when online, saved copy when offline
  e.respondWith(fetch(req).then(r=>{if(r.ok){const c=r.clone();caches.open(SHELL).then(x=>x.put(req,c))}return r})
    .catch(()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||(req.mode==='navigate'?caches.match('index.html'):undefined))));
});
