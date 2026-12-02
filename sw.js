const C="fin-v39",F=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png"];
/* Só arquivos do próprio app. As chamadas ao Apps Script (outro domínio, POST) NUNCA passam por aqui: dados financeiros não ficam em cache. */
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(f=>c.add(f).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const guarda=(req,r)=>{if(r&&r.ok&&r.type==="basic"){const cp=r.clone();caches.open(C).then(c=>c.put(req,cp)).catch(()=>{})}return r};
const doCache=req=>caches.match(req,{ignoreSearch:true});
self.addEventListener("fetch",e=>{
 const q=e.request,u=new URL(q.url);
 if(q.method!=="GET"||u.origin!==location.origin)return;
 if(q.mode==="navigate"||/(^|\/)(index\.html)?$/.test(u.pathname)){
  /* página: rede primeiro (pega a versão nova), mas se a rede demorar mais de 4s usa a cópia guardada, para abrir rápido mesmo com sinal ruim */
  e.respondWith(new Promise(ok=>{
   let feito=false;const usaCache=()=>doCache("index.html").then(m=>{if(m&&!feito){feito=true;ok(m)}});
   const t=setTimeout(usaCache,4000);
   fetch(q,{cache:"no-cache"}).then(r=>{clearTimeout(t);if(!feito){feito=true;ok(guarda("index.html",r))}else guarda("index.html",r)})
    .catch(()=>{clearTimeout(t);if(!feito)doCache("index.html").then(m=>{feito=true;ok(m||Response.error())})})}));
  return}
 /* ícones e manifesto: cópia guardada na hora, atualizada em segundo plano */
 e.respondWith(doCache(q).then(m=>{const rede=fetch(q).then(r=>guarda(q,r)).catch(()=>m);return m||rede}))});
