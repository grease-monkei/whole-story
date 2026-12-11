// The Whole Story: offline cache.
// Bump SHELL when index.html changes. NEVER rename DATA: renaming it wipes the saved Bible on every phone.
// Changed data files are found by the hashes in data/files.json and replaced one by one.
const SHELL='ws-shell-v21',DATA='ws-data-v8',FONTS='ws-fonts';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==SHELL&&x!==DATA&&x!==FONTS).map(x=>caches.delete(x)))));self.clients.claim()});
const saved=(store,req,r)=>{if(r.ok||r.type==='opaque'){const c=r.clone();caches.open(store).then(x=>x.put(req,c))}return r};
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  // Bible data and fonts: the saved copy first
  if((u.origin===location.origin&&u.pathname.includes('/data/')&&!u.pathname.endsWith('files.json'))||/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    const store=u.origin===location.origin?DATA:FONTS;
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>saved(store,req,r))));
    return;
  }
  if(u.origin!==location.origin||u.pathname.endsWith('files.json'))return;
  // App page: the newest if the network answers within 3 seconds, otherwise the saved copy (weak signal = same as no signal)
  const fromCache=()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||(req.mode==='navigate'?caches.match('index.html'):undefined));
  const net=fetch(req).then(r=>saved(SHELL,req,r));
  e.respondWith(new Promise(res=>{
    let done=false;const fin=r=>{if(!done&&r){done=true;res(r)}};
    const t=setTimeout(()=>fromCache().then(fin),3000);
    net.then(r=>{clearTimeout(t);fin(r)}).catch(()=>{clearTimeout(t);fromCache().then(r=>fin(r||Response.error()))});
  }));
});
