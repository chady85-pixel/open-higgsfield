// Coquille en cache, contenus d'abord en ligne, vidéos téléchargées lisibles hors ligne.
const version='moveform-web-6',HL='moveform-hors-ligne'
const files=['./','style.css','donnees.js','seance.js','ecrans.js','app.js','programme.json','bibliotheque.json','boutique.json','192.png','512.png','app.webmanifest','polices/inter-latin-wght-normal.woff2','polices/playfair-display-latin-wght-normal.woff2','polices/playfair-display-latin-wght-italic.woff2','lea/bienvenue.jpg','lea/visage.jpg','lea/salon.jpg','lea/bravo.jpg','lea/force.jpg','lea/mobilite.jpg','lea/pilates.jpg','lea/recuperation.jpg','lea/respiration.jpg']
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('moveform-web-')&&x!==version).map(x=>caches.delete(x)))).then(()=>clients.claim()))
async function morceau(r,range){
 const b=await r.blob(),m=/bytes=(\d*)-(\d*)/.exec(range)
 if(!m)return new Response(b,{headers:{'Content-Type':b.type}})
 const debut=m[1]?+m[1]:Math.max(0,b.size-+m[2]),fin=m[1]&&m[2]?Math.min(+m[2],b.size-1):b.size-1
 return new Response(b.slice(debut,fin+1),{status:206,headers:{'Content-Type':r.headers.get('Content-Type')||'video/mp4','Content-Range':`bytes ${debut}-${fin}/${b.size}`,'Accept-Ranges':'bytes','Content-Length':String(fin-debut+1)}})
}
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==location.origin)return
 // Compte et administration ne passent jamais par le cache ; seuls les contenus publics y sont gardés.
 const contenu=/^\/api\/contenu\//.test(u.pathname)
 if(/^\/(admin|api)(\/|$)/.test(u.pathname)&&!contenu)return
 e.respondWith((async()=>{
  const c=await caches.open(version),range=e.request.headers.get('Range')
  if(contenu){
   try{const r=await fetch(e.request);if(r.ok&&(r.headers.get('content-type')||'').includes('json'))await c.put(e.request,r.clone());return r}
   catch{return await c.match(e.request)||Response.error()}
  }
  const hl=await (await caches.open(HL)).match(u.pathname)
  if(hl)return range?morceau(hl,range):hl
  if(range)return fetch(e.request)
  const hit=await c.match(e.request,{ignoreSearch:e.request.mode==='navigate'});if(hit)return hit
  const r=await fetch(e.request)
  if(r.status===200&&/\.(png|jpg|webp|woff2)$/.test(u.pathname))await c.put(e.request,r.clone())
  return r
 })())
}
