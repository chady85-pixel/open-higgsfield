// Serveur MOVEFORM (Cloudflare). Un seul fichier, sans dépendance.
// Liaisons : DB (base D1), MEDIAS (KV). Secrets : ADMIN_PASSWORD, SHOPIFY_CLIENT_ID, SHOPIFY_CLIENT_SECRET, SHOPIFY_WEBHOOK_SECRET.
const BOUTIQUE='https://moveform.fr'
const enc=new TextEncoder()
const json=(d,status=200,h={})=>new Response(JSON.stringify(d),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...h}})
class Erreur extends Error{constructor(status,m){super(m);this.status=status}}
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)))
const alea=n=>b64u(crypto.getRandomValues(new Uint8Array(n)))
const sha=t=>crypto.subtle.digest('SHA-256',typeof t==='string'?enc.encode(t):t)
async function hmac(cle,data){const k=await crypto.subtle.importKey('raw',enc.encode(cle),{name:'HMAC',hash:'SHA-256'},false,['sign']);return crypto.subtle.sign('HMAC',k,typeof data==='string'?enc.encode(data):data)}
// Comparaison à durée constante, sur des empreintes de même longueur.
async function egal(a,b){const [x,y]=await Promise.all([sha(a),sha(b)]);const u=new Uint8Array(x),v=new Uint8Array(y);let d=0;for(let i=0;i<32;i++)d|=u[i]^v[i];return d===0}
const cookie=(r,n)=>(r.headers.get('Cookie')||'').split(/;\s*/).find(x=>x.startsWith(n+'='))?.slice(n.length+1)||''
const poser=(n,v,age,same='Lax')=>`${n}=${v}; Path=/; HttpOnly; Secure; SameSite=${same}; Max-Age=${age}`

let prete
const TABLES=[
 'CREATE TABLE IF NOT EXISTS utilisateurs(email TEXT PRIMARY KEY,cree INTEGER,vu INTEGER,donnees TEXT)',
 'CREATE TABLE IF NOT EXISTS sessions(jeton TEXT PRIMARY KEY,email TEXT,expire INTEGER)',
 'CREATE TABLE IF NOT EXISTS achats(id TEXT PRIMARY KEY,email TEXT,nom TEXT,date INTEGER,total REAL,articles TEXT,variantes TEXT,source TEXT,annule INTEGER DEFAULT 0)',
 'CREATE INDEX IF NOT EXISTS achats_email ON achats(email)',
 'CREATE TABLE IF NOT EXISTS contenu(cle TEXT PRIMARY KEY,valeur TEXT,maj INTEGER)',
 'CREATE TABLE IF NOT EXISTS compteurs(jour TEXT,type TEXT,ref TEXT,n INTEGER,PRIMARY KEY(jour,type,ref))',
 'CREATE TABLE IF NOT EXISTS essais(ip TEXT PRIMARY KEY,n INTEGER,debut INTEGER)']
function base(env){
 if(!env.DB)throw new Erreur(503,'Base de données non reliée')
 return prete||=env.DB.batch(TABLES.map(t=>env.DB.prepare(t))).catch(e=>{prete=null;throw e})
}
const memeOrigine=r=>{const o=r.headers.get('Origin');if(o!==new URL(r.url).origin)throw new Erreur(403,'Origine refusée')}
async function corps(r,max=1e6){
 if(+(r.headers.get('Content-Length')||0)>max)throw new Erreur(413,'Trop volumineux')
 const t=await r.text();if(t.length>max)throw new Erreur(413,'Trop volumineux')
 try{const d=JSON.parse(t);if(d===null||typeof d!=='object')throw 0;return d}catch{throw new Erreur(400,'Format invalide')}
}

// ---------- Contenus ----------
async function lireContenu(env,r,cle){
 const x=await env.DB.prepare('SELECT valeur FROM contenu WHERE cle=?').bind(cle).first()
 return x?JSON.parse(x.valeur):(await env.ASSETS.fetch(new URL('/'+cle+'.json',r.url))).json()
}
// Prix, tailles et disponibilité viennent toujours de Shopify : le prix affiché est le prix payé.
async function prixReels(b){
 await Promise.all(b.packs.map(async k=>{
  try{
   const x=await fetch(`${BOUTIQUE}/products/${encodeURIComponent(k.handle)}.js`,{cf:{cacheTtl:600,cacheEverything:true}});if(!x.ok)throw 0
   const p=await x.json(),avant=Object.fromEntries((k.variantes||[]).map(v=>[v.id,v]))
   k.prix=p.price/100
   k.variantes=p.variants.map(v=>({id:v.id,taille:p.variants.length>1?v.title:avant[v.id]?.taille||'',prix:v.price/100,dispo:v.available}))
   k.source='shopify'
  }catch{k.source='secours'}
 }));return b
}
function publique(b){
 for(const s of Object.values(b.seances))if(s.acces==='pack'&&s.blocs?.length){
  const sec=s.blocs.reduce((t,x)=>t+((x.duree||(x.reps||0)*4)+(s.repos||0))*(x.cotes||1),0)*(s.tours||1)
  s.minutes=Math.max(1,Math.round(sec/60));s.pret=true;s.blocs=[]
 }
 return b
}
function verifier(cle,d){
 const id=/^[a-z0-9-]{1,60}$/i,ko=m=>{throw new Erreur(400,m)}
 const lien=u=>u===''||/^(\/?medias|media|prises|lea|boutique)\/[\w./-]+$/.test(u)&&!u.includes('..')
 if(cle==='bibliotheque'){
  if(!d.exercices||!d.seances||!Array.isArray(d.programmes))ko('Bibliothèque incomplète')
  for(const [k,e] of Object.entries(d.exercices)){
   if(!id.test(k)||!e.nom)ko('Exercice sans nom : '+k)
   if(!Array.isArray(e.consignes)||e.consignes.length>3)ko('3 consignes maximum : '+e.nom)
   if(!Array.isArray(e.zones)||!Array.isArray(e.materiel))ko('Zones ou matériel manquants : '+e.nom)
   if(!(e.duree>0)&&!(e.reps>0))ko('Durée ou répétitions manquantes : '+e.nom)
   if(!lien(e.photo||'')||!lien(e.video||''))ko('Adresse de média non acceptée : '+e.nom)
  }
  for(const [k,s] of Object.entries(d.seances)){
   if(!id.test(k)||!s.titre||!Array.isArray(s.blocs))ko('Séance incomplète : '+k)
   for(const b of s.blocs){if(!d.exercices[b.ex])ko(`La séance « ${s.titre} » utilise un exercice supprimé`);if(!(b.duree>0)&&!(b.reps>0))ko('Durée manquante dans « '+s.titre+' »')}
   for(const o of Object.values(s.options||{}))for(const x of Object.values(o))if(!d.exercices[x])ko(`Une variante de « ${s.titre} » utilise un exercice supprimé`)
  }
  for(const p of d.programmes){
   if(!id.test(p.id||'')||!p.titre||!Array.isArray(p.etapes)||!p.etapes.length||typeof p.besoin!=='string')ko('Programme incomplet : '+(p.titre||p.id))
   for(const e of p.etapes)if(!(/^jour:([1-9]|1\d|2[0-8])$/.test(e)||d.seances[e]))ko(`Le programme « ${p.titre} » utilise une séance supprimée`)
  }
 }else{
  if(!Array.isArray(d.packs))ko('Boutique incomplète')
  for(const k of d.packs){if(!id.test(k.id||'')||!k.nom||!/^[a-z0-9-]+$/.test(k.handle||'')||!Array.isArray(k.materiel)||!Array.isArray(k.programmes)||!lien(k.image||''))ko('Produit incomplet : '+(k.nom||k.id))}
 }
}

// ---------- Compte : connexion par le compte client de moveform.fr ----------
const decouverte=async x=>(await fetch(`${BOUTIQUE}/.well-known/${x}`,{cf:{cacheTtl:3600,cacheEverything:true}})).json()
async function connexion(r,env){
 if(!env.SHOPIFY_CLIENT_ID||!env.SHOPIFY_CLIENT_SECRET)throw new Erreur(503,'Connexion non configurée')
 const c=await decouverte('openid-configuration'),etat=alea(24),nonce=alea(24),verif=alea(48),u=new URL(c.authorization_endpoint)
 for(const [k,v] of Object.entries({scope:'openid email customer-account-api:full',client_id:env.SHOPIFY_CLIENT_ID,response_type:'code',redirect_uri:new URL('/api/retour',r.url).href,state:etat,nonce,code_challenge:b64u(await sha(verif)),code_challenge_method:'S256',ui_locales:'fr'}))u.searchParams.set(k,v)
 return new Response(null,{status:302,headers:{Location:u.href,'Cache-Control':'no-store','Set-Cookie':poser('__Host-mfo',[etat,nonce,verif].join('.'),600)}})
}
async function retour(r,env){
 const u=new URL(r.url),[etat,nonce,verif]=cookie(r,'__Host-mfo').split('.'),fin=(h,c=[])=>{const x=new Headers({Location:h,'Cache-Control':'no-store'});for(const v of [poser('__Host-mfo','',0),...c])x.append('Set-Cookie',v);return new Response(null,{status:302,headers:x})}
 if(!etat||u.searchParams.get('state')!==etat||!u.searchParams.get('code'))return fin('/#compte')
 const c=await decouverte('openid-configuration')
 const t=await fetch(c.token_endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'MOVEFORM',Authorization:'Basic '+btoa(env.SHOPIFY_CLIENT_ID+':'+env.SHOPIFY_CLIENT_SECRET)},body:new URLSearchParams({grant_type:'authorization_code',client_id:env.SHOPIFY_CLIENT_ID,redirect_uri:new URL('/api/retour',r.url).href,code:u.searchParams.get('code'),code_verifier:verif})})
 if(!t.ok){console.error('jeton',t.status);return fin('/#compte')}
 const jet=await t.json()
 // Jeton reçu directement de Shopify en HTTPS : on contrôle émetteur, destinataire, usage unique et date.
 const x=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(jet.id_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))
 if(x.iss!==c.issuer||![].concat(x.aud).includes(env.SHOPIFY_CLIENT_ID)||x.nonce!==nonce||x.exp*1000<Date.now()||!x.email||x.email_verified===false)return fin('/#compte')
 const email=x.email.trim().toLowerCase(),now=Date.now()
 await env.DB.prepare('INSERT INTO utilisateurs(email,cree,vu) VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET vu=excluded.vu').bind(email,now,now).run()
 try{await importerCommandes(env,email,jet.access_token)}catch(e){console.error('commandes',e.message)}
 const s=alea(32)
 await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expire<?').bind(now),env.DB.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(b64u(await sha(s)),email,now+90*864e5)])
 return fin('/#profil',[poser('__Host-mf',s,90*86400)])
}
async function importerCommandes(env,email,jeton){
 const {graphql_api}=await decouverte('customer-account-api')
 const q='query{customer{orders(first:50,sortKey:PROCESSED_AT,reverse:true){nodes{id name processedAt financialStatus cancelledAt totalPrice{amount} lineItems(first:50){nodes{title quantity variantId}}}}}}'
 const r=await fetch(graphql_api,{method:'POST',headers:{'Content-Type':'application/json',Authorization:jeton,'User-Agent':'MOVEFORM'},body:JSON.stringify({query:q})})
 const d=await r.json();if(!d.data?.customer)throw new Error(JSON.stringify(d.errors||r.status).slice(0,300))
 for(const o of d.data.customer.orders.nodes)await enregistrer(env,{id:o.id.split('/').pop().split('?')[0],email,nom:o.name,date:Date.parse(o.processedAt),total:+o.totalPrice.amount,articles:o.lineItems.nodes.map(l=>l.quantity+' × '+l.title),variantes:o.lineItems.nodes.map(l=>(l.variantId||'').split('/').pop()),source:null,annule:o.cancelledAt||!['PAID','PARTIALLY_REFUNDED'].includes(o.financialStatus)?1:0})
}
const enregistrer=(env,a)=>env.DB.prepare('INSERT INTO achats VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET email=excluded.email,annule=excluded.annule,source=COALESCE(excluded.source,achats.source)').bind(a.id,a.email,a.nom,a.date,a.total,JSON.stringify(a.articles),JSON.stringify(a.variantes),a.source,a.annule).run()
async function moi(r,env){
 const s=cookie(r,'__Host-mf');if(!s)return null
 return env.DB.prepare('SELECT u.* FROM sessions s JOIN utilisateurs u ON u.email=s.email WHERE s.jeton=? AND s.expire>?').bind(b64u(await sha(s)),Date.now()).first()
}
const achatsDe=async(env,email)=>(await env.DB.prepare('SELECT * FROM achats WHERE email=? ORDER BY date DESC').bind(email).all()).results
function droits(achats,bout){
 const d=new Set()
 for(const a of achats)if(!a.annule){const v=new Set(JSON.parse(a.variantes));for(const k of bout.packs)if((k.variantes||[]).some(x=>v.has(String(x.id))))k.programmes.forEach(p=>d.add(p))}
 return [...d]
}
async function pageMoi(r,env){
 const u=await moi(r,env)
 if(r.method==='GET'){
  if(!u)return json({email:null})
  const [a,bout,bib]=await Promise.all([achatsDe(env,u.email),lireContenu(env,r,'boutique').then(prixReels),lireContenu(env,r,'bibliotheque')])
  const d=droits(a,bout),seances={}
  for(const p of bib.programmes)if(d.includes(p.id))for(const e of p.etapes){
   const k=e.startsWith('jour:')?'j'+e.slice(5):e;if(bib.seances[k]?.acces==='pack')seances[k]=bib.seances[k]
  }
  await env.DB.prepare('UPDATE utilisateurs SET vu=? WHERE email=?').bind(Date.now(),u.email).run()
  return json({email:u.email,droits:d,seances,donnees:JSON.parse(u.donnees||'null'),commandes:a.map(x=>({nom:x.nom,date:x.date,total:x.total,articles:JSON.parse(x.articles),annule:!!x.annule}))})
 }
 memeOrigine(r);if(!u)throw new Erreur(401,'Connexion nécessaire')
 if(r.method==='PUT'){
  const d=await corps(r,4e5)
  if(!Array.isArray(d.state?.done)||typeof d.suivi!=='object')throw new Erreur(400,'Format invalide')
  delete d.suivi.zones;delete d.state.notes
  await env.DB.prepare('UPDATE utilisateurs SET donnees=?,vu=? WHERE email=?').bind(JSON.stringify(d),Date.now(),u.email).run();return json({ok:true})
 }
 if(r.method==='DELETE'){
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE email=?').bind(u.email),env.DB.prepare("UPDATE achats SET email='' WHERE email=?").bind(u.email),env.DB.prepare('DELETE FROM utilisateurs WHERE email=?').bind(u.email)])
  return json({ok:true},200,{'Set-Cookie':poser('__Host-mf','',0)})
 }
 throw new Erreur(405,'Méthode refusée')
}

// ---------- Commandes Shopify : le programme s'ouvre dès le paiement ----------
async function commande(r,env){
 if(!env.SHOPIFY_WEBHOOK_SECRET)throw new Erreur(503,'Non configuré')
 const t=await r.arrayBuffer()
 if(!await egal(b64(await hmac(env.SHOPIFY_WEBHOOK_SECRET,t)),r.headers.get('X-Shopify-Hmac-Sha256')||''))throw new Erreur(401,'Signature refusée')
 const o=JSON.parse(new TextDecoder().decode(t)),email=(o.email||o.contact_email||o.customer?.email||'').trim().toLowerCase(),sujet=r.headers.get('X-Shopify-Topic')
 if(!o.id||!['orders/paid','orders/cancelled'].includes(sujet))return json({ok:true})
 const l=o.line_items||[]
 await enregistrer(env,{id:String(o.id),email,nom:o.name||'',date:Date.parse(o.created_at)||Date.now(),total:+o.total_price||0,articles:l.map(x=>x.quantity+' × '+x.title),variantes:l.map(x=>String(x.variant_id)),source:(o.note_attributes||[]).some(a=>a.name==='source'&&a.value==='application')?'application':null,annule:o.cancelled_at?1:0})
 return json({ok:true})
}

// ---------- Compteurs anonymes ----------
const TYPES=['jour1-debut','jour-fini','seance-debut','seance-fin','programme','programme-fini','clic-boutique','ajout-panier']
async function compteur(r,env){
 memeOrigine(r);const d=await corps(r,500)
 if(!TYPES.includes(d.type)||!/^[a-z0-9:-]{0,60}$/i.test(d.ref||''))throw new Erreur(400,'Compteur inconnu')
 await env.DB.prepare('INSERT INTO compteurs VALUES(?,?,?,1) ON CONFLICT(jour,type,ref) DO UPDATE SET n=n+1').bind(new Date().toISOString().slice(0,10),d.type,d.ref||'').run()
 return json({ok:true})
}

// ---------- Espace admin ----------
const signer=async(env,exp)=>b64u(await hmac('admin:'+env.ADMIN_PASSWORD,String(exp)))
async function estAdmin(r,env){
 const [exp,sig]=cookie(r,'__Host-mfadmin').split('.');return !!env.ADMIN_PASSWORD&&+exp>Date.now()&&await egal(sig||'',await signer(env,exp))
}
async function admin(r,env,chemin){
 if((env.ADMIN_PASSWORD||'').length<12)throw new Erreur(503,'Définis ADMIN_PASSWORD (12 caractères minimum) dans Cloudflare')
 if(r.method!=='GET')memeOrigine(r)
 if(chemin==='connexion'&&r.method==='POST'){
  const ip=b64u(await sha(r.headers.get('CF-Connecting-IP')||'local')),now=Date.now(),e=await env.DB.prepare('SELECT * FROM essais WHERE ip=?').bind(ip).first(),recent=e&&now-e.debut<9e5
  if(recent&&e.n>=8)throw new Erreur(429,'Trop d’essais. Réessaie dans 15 minutes.')
  if(!await egal(String((await corps(r,2000)).motdepasse||''),env.ADMIN_PASSWORD)){
   await env.DB.prepare('INSERT INTO essais VALUES(?,1,?) ON CONFLICT(ip) DO UPDATE SET n=?,debut=?').bind(ip,now,recent?e.n+1:1,recent?e.debut:now).run()
   throw new Erreur(401,'Mot de passe incorrect')
  }
  await env.DB.prepare('DELETE FROM essais WHERE ip=?').bind(ip).run()
  const exp=now+12*36e5;return json({ok:true},200,{'Set-Cookie':poser('__Host-mfadmin',exp+'.'+await signer(env,exp),43200,'Strict')})
 }
 if(!await estAdmin(r,env))throw new Erreur(401,'Connexion nécessaire')
 if(chemin==='deconnexion')return json({ok:true},200,{'Set-Cookie':poser('__Host-mfadmin','',0,'Strict')})
 if(chemin==='tout'&&r.method==='GET'){
  const q=async s=>(await env.DB.prepare(s).all()).results
  const [bib,bout,us,co,ac,jours]=await Promise.all([lireContenu(env,r,'bibliotheque'),lireContenu(env,r,'boutique').then(prixReels),q('SELECT email,cree,vu,donnees FROM utilisateurs ORDER BY vu DESC LIMIT 1000'),q('SELECT type,ref,SUM(n) n FROM compteurs GROUP BY type,ref'),q("SELECT email,variantes,annule,source FROM achats"),env.ASSETS.fetch(new URL('/programme.json',r.url)).then(x=>x.json())])
  const [{n:inscrits}]=await q('SELECT COUNT(*) n FROM utilisateurs')
  const parMail={};for(const a of ac)if(a.email)(parMail[a.email]||=[]).push(a)
  return json({bibliotheque:bib,boutique:bout,jours:jours.days.map(d=>({titre:d.title,pret:d.exercises.length>0})),compteurs:co,inscrits,achatsApp:ac.filter(a=>a.source==='application'&&!a.annule).length,achats:ac.filter(a=>!a.annule).length,
   utilisateurs:us.map(u=>{const d=JSON.parse(u.donnees||'{}'),j=d.suivi?.journal||[];return {email:u.email,cree:u.cree,vu:u.vu,prenom:d.suivi?.prenom||'',jours:[...new Set([...(d.state?.done||[]),...Object.keys(d.studio||{}).filter(k=>/^d[1-7]$/.test(k)).map(k=>+k[1])])],seances:j.length,minutes:Math.round(j.reduce((t,x)=>t+(x.ms||0),0)/6e4),droits:droits(parMail[u.email]||[],bout)}}),
   medias:!!env.MEDIAS,connexion:!!(env.SHOPIFY_CLIENT_ID&&env.SHOPIFY_CLIENT_SECRET),webhook:!!env.SHOPIFY_WEBHOOK_SECRET})
 }
 const c=/^contenu\/(bibliotheque|boutique)$/.exec(chemin)
 if(c&&r.method==='PUT'){
  const d=await corps(r,3e6);verifier(c[1],d)
  await env.DB.batch([env.DB.prepare("INSERT OR REPLACE INTO contenu SELECT cle||':precedent',valeur,maj FROM contenu WHERE cle=?").bind(c[1]),env.DB.prepare('INSERT OR REPLACE INTO contenu VALUES(?,?,?)').bind(c[1],JSON.stringify(d),Date.now())]);return json({ok:true})
 }
 const m=/^media\/([a-z0-9-]{1,60}\.(mp4|jpg|png|webp))$/.exec(chemin)
 if(m&&r.method==='PUT'){
  if(!env.MEDIAS)throw new Erreur(503,'Stockage des vidéos non relié')
  if(+(r.headers.get('Content-Length')||0)>24e6)throw new Erreur(413,'24 Mo maximum par fichier')
  const b=await r.arrayBuffer();if(b.byteLength>24e6)throw new Erreur(413,'24 Mo maximum par fichier')
  await env.MEDIAS.put(m[1],b);return json({adresse:'medias/'+m[1]})
 }
 throw new Erreur(404,'Introuvable')
}
const MIME={mp4:'video/mp4',jpg:'image/jpeg',png:'image/png',webp:'image/webp'}
async function media(r,env,nom){
 const b=env.MEDIAS&&/^[a-z0-9-]+\.(mp4|jpg|png|webp)$/.test(nom)?await env.MEDIAS.get(nom,'arrayBuffer'):null
 if(!b)return new Response('Introuvable',{status:404})
 const h={'Content-Type':MIME[nom.split('.').pop()],'Cache-Control':'public, max-age=31536000, immutable','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'},m=/^bytes=(\d*)-(\d*)$/.exec(r.headers.get('Range')||'')
 if(!m||(!m[1]&&!m[2]))return new Response(b,{headers:h})
 const t=b.byteLength,a=m[1]?+m[1]:Math.max(0,t-+m[2]),z=m[1]&&m[2]?Math.min(+m[2],t-1):t-1
 if(a>z)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+t}})
 return new Response(b.slice(a,z+1),{status:206,headers:{...h,'Content-Range':`bytes ${a}-${z}/${t}`}})
}
async function route(r,env){
 const p=new URL(r.url).pathname
 if(p.startsWith('/medias/'))return media(r,env,p.slice(8))
 if(!p.startsWith('/api/')){
  const x=await env.ASSETS.fetch(r);if(!p.startsWith('/admin'))return x
  const y=new Response(x.body,x);y.headers.set('X-Robots-Tag','noindex');y.headers.set('X-Frame-Options','DENY');y.headers.set('Cache-Control','no-store');return y
 }
 const a=p.slice(5);await base(env)
 if(a==='contenu/bibliotheque')return json(publique(await lireContenu(env,r,'bibliotheque')))
 if(a==='contenu/boutique')return json(await prixReels(await lireContenu(env,r,'boutique')))
 if(a==='connexion')return connexion(r,env)
 if(a==='retour')return retour(r,env)
 if(a==='deconnexion'){
  const s=cookie(r,'__Host-mf');if(s)await env.DB.prepare('DELETE FROM sessions WHERE jeton=?').bind(b64u(await sha(s))).run()
  return new Response(null,{status:302,headers:{Location:'/','Cache-Control':'no-store','Set-Cookie':poser('__Host-mf','',0)}})
 }
 if(a==='moi'){
  // Sans identifiants Shopify, l'application masque le compte au lieu de proposer une connexion cassée.
  if(r.method==='GET'&&!(env.SHOPIFY_CLIENT_ID&&env.SHOPIFY_CLIENT_SECRET))return json({email:null,compte:false})
  return pageMoi(r,env)
 }
 if(r.method==='POST'&&a==='compteur')return compteur(r,env)
 if(r.method==='POST'&&a==='shopify/commande')return commande(r,env)
 if(a.startsWith('admin/'))return admin(r,env,a.slice(6))
 throw new Erreur(404,'Introuvable')
}
export default{async fetch(r,env){try{return await route(r,env)}catch(e){if(!(e instanceof Erreur))console.error(e.stack);return json({erreur:e instanceof Erreur?e.message:'Erreur du serveur'},e.status||500)}}}
