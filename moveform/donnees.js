// État, bibliothèque, étapes et compte. Les clés de stockage historiques sont conservées.
const $=s=>document.querySelector(s), main=$('main'), dialog=$('dialog')
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
const ecrire=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
const key='moveform.programme.v1', checkpointKey='mf-checkpoints-v1', suiviKey='mf-suivi-v2'
const initial=()=>({version:1,done:[],checks:{},signed:{},notes:{},fields:{}})
let state={...initial(),...lire(key,{})}
let P,B={exercices:{},seances:{},programmes:[]},boutique={packs:[]},screen,day
let compte=null,serveur=false,comptes=false,droits=[],contenuPlus={}
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const many=(arr,fn)=>arr.map(fn).join('')
const euros=n=>Number(n).toLocaleString('fr-FR',{style:'currency',currency:'EUR'})
const calme=()=>matchMedia('(prefers-reduced-motion: reduce)').matches

// Réglages : reprise des anciennes préférences si elles existent.
let U=lire(suiviKey,null)
if(!U){
 const a=lire('mf-preferences',null)
 U={prenom:'',objectif:'',niveau:'',temps:0,zones:[],materiel:[],moment:'',rappel:'',journal:[],packVu:{},maj:0}
 if(Array.isArray(a)){
  U.objectif=a[0]===4?'recuperation':'mobilite'
  U.niveau=['débutant','intermédiaire','avancé'][a[1]]||''
  U.temps=20
  const m=[null,'tapis','bandes','anneau','flexoring','rouleau','chaussettes'][a[3]]
  if(m)U.materiel=[m]
 }
}
const objectifs={pilates:['Pilates doux','Centre, respiration, posture'],mobilite:['Mobilité quotidienne','Hanches, dos, chevilles'],recuperation:['Récupération','Relâcher et respirer'],force:['Force à la maison','Renforcer tout le corps']}
const materiels={tapis:'Tapis',anneau:'Anneau',bandes:'Bandes élastiques',flexoring:'Flexoring',rouleau:'Rouleau',balle:'Balle de massage',sangle:'Sangle',roue:'Roue de yoga',kettlebell:'Kettlebell','haltères':'Haltères',barre:'Barre',chaussettes:'Chaussettes antidérapantes',acupression:'Tapis d’acupression','roue-abdominale':'Roue abdominale',elastiques:'Set de 3 élastiques'}
const nomMat=m=>materiels[m]||m
const zonesCorps=['dos','hanches','épaules','nuque','jambes','centre']
const moments={matin:['Le matin','07:30'],midi:['À midi','12:30'],soir:['Le soir','20:30'],libre:['Quand je peux','18:00']}

function save(){ecrire(key,state);synchroniser()}
function saveU(){U.maj=Date.now();ecrire(suiviKey,U);synchroniser()}
const checkpoints=()=>lire(checkpointKey,{})
const studioLog=()=>lire('mf-studio-done',{})

// ---------- Exercices, séances et programmes ----------
let parNom={},catalogue={}
// Les anciennes démonstrations montrent un autre mannequin : en attendant les vidéos de Léa, sa photo les remplace.
// Passer à true pour les réafficher.
const ANCIENNES_DEMOS=false
const ancienne=f=>/^(prises|media)\//.test(f||'')
const accessoiresDe=blocs=>[...new Set(blocs.flatMap(b=>B.exercices[b.ex].materiel))].filter(m=>m!=='tapis')
function indexer(){
 parNom={};catalogue={}
 for(const [id,e] of Object.entries(B.exercices)){
  e.id=id;if(!ANCIENNES_DEMOS){if(ancienne(e.photo))e.photo='lea/'+(e.lea||'mobilite')+'.jpg';if(ancienne(e.video))e.video=''}
  for(const n of [e.nom,...(e.noms||[])])parNom[n]=e
 }
 for(const [id,s] of Object.entries({...B.seances,...contenuPlus})){
  const blocs=(s.blocs||[]).filter(b=>B.exercices[b.ex])
  const sec=blocs.reduce((t,b)=>t+((b.duree||(b.reps||0)*4)+(s.repos||0))*(b.cotes||1),0)*(s.tours||1)
  // « Sans matériel » est proposé quand chaque exercice avec accessoire a sa version sans.
  const avec=accessoiresDe(blocs),options={...(s.options||{})},sans=s.sans||{}
  if(avec.length&&blocs.every(b=>accessoiresDe([b]).length===0||B.exercices[b.ex].sans||B.exercices[sans[b.ex]]))options.sans=Object.fromEntries(Object.entries(sans).filter(([,v])=>B.exercices[v]))
  catalogue[id]={...s,id,blocs,avec,tours:s.tours||1,repos:s.repos||0,options,pret:blocs.length>0||!!s.pret,minutes:blocs.length?Math.max(1,Math.round(sec/60)):s.minutes||0}
 }
}
const fiche=e=>e?.fiche||parNom[e?.name]
const programme=id=>B.programmes.find(p=>p.id===id)
const estJour=r=>r.startsWith('jour:')
const numJour=r=>+r.slice(5)
// Les 7 jours gratuits : séances d1 à d7. Un jour déjà fait dans l'ancienne version reste acquis.
const numLibre=r=>/^d[1-7]$/.test(r)?+r[1]:0
const enJours=p=>estJour(p.etapes[0])||!!numLibre(p.etapes[0])
const gearDefaut=id=>{const s=catalogue[id];return s?.options.sans&&!s.avec.every(m=>U.materiel.includes(m))?'sans':'base'}
// Un jour de Mobilité 28 est jouable s'il a son contenu d'origine ou une séance « j8 », « j9 »… créée dans l'espace admin.
const jourPret=n=>!!P.days[n-1]?.exercises.length||!!catalogue['j'+n]?.pret
function unlocked(n){return n<=7||(droits.includes('mobilite28')&&(P.days[n-1]?.exercises.length>0||catalogue['j'+n]?.blocs.length>0))}
function routineUnlocked(id){
 const s=catalogue[id];if(!s||!s.blocs.length)return false
 return s.acces!=='pack'||B.programmes.some(p=>droits.includes(p.id)&&p.etapes.includes(id))
}
const etapePrete=r=>estJour(r)?jourPret(numJour(r)):!!catalogue[r]?.pret
const etapeOuverte=r=>estJour(r)?unlocked(numJour(r)):routineUnlocked(r)
const etapeFaite=r=>estJour(r)?state.done.includes(numJour(r)):!!studioLog()[r]||(numLibre(r)>0&&state.done.includes(numLibre(r)))
const enPause=r=>!!checkpoints()[estJour(r)?numJour(r):r]
const titreEtape=r=>estJour(r)?P.days[numJour(r)-1]?.title||'':catalogue[r]?.titre||''
const minutesEtape=r=>estJour(r)?([7,14,21,27].includes(numJour(r))?20:15):catalogue[r]?.minutes||0
const lienSeance=r=>estJour(r)?'seance/'+numJour(r):'entrainement/'+r+'/'+gearDefaut(r)
const lienFiche=r=>estJour(r)?'jour/'+numJour(r):'fiche/'+r
// fait, encours, bientot (pas encore de contenu), pack (compris avec un pack), verrou
// Séances courtes proposées sur l'accueil : toujours ouvertes, comme avant.
const libres=['x5','y1','soir']
function etatEtape(p,i){
 const r=p.etapes[i]
 if(etapeFaite(r))return 'fait'
 if(!etapePrete(r))return 'bientot'
 if(!etapeOuverte(r))return 'pack'
 return i===0||etapeFaite(p.etapes[i-1])||enPause(r)||libres.includes(r)?'encours':'verrou'
}
const prochaine=p=>p.etapes.findIndex((r,i)=>etatEtape(p,i)==='encours')
const faites=p=>p.etapes.filter(etapeFaite).length
const programmeFini=p=>{const l=p.etapes.filter(r=>etapePrete(r)&&etapeOuverte(r));return l.length>0&&l.every(etapeFaite)}
const complet=p=>p.etapes.every(etapePrete)
const programmeDe=r=>B.programmes.find(p=>p.id===U.actif&&p.etapes.includes(r))||B.programmes.find(p=>p.etapes.includes(r))
// Une étape s'ouvre si au moins un programme la propose.
const accessible=r=>!B.programmes.some(p=>p.etapes.includes(r))||B.programmes.some(p=>p.etapes.includes(r)&&['fait','encours'].includes(etatEtape(p,p.etapes.indexOf(r))))
function actif(){
 let p=programme(U.actif)||programme('decouverte')||B.programmes[0]
 if(p&&programmeFini(p))p=suggestion(p)||p
 return p
}
function suggestion(sauf){
 const o=sauf&&U.objectif===sauf.objectif?'':U.objectif
 const l=B.programmes.filter(p=>p!==sauf&&prochaine(p)>=0)
 return l.find(p=>p.objectif===o)||l[0]
}

// ---------- Journal ----------
const jourLocal=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')
const joursActifs=()=>new Set(U.journal.map(x=>jourLocal(new Date(x.at))))
function serie(){
 const s=joursActifs(),d=new Date();let n=0
 if(!s.has(jourLocal(d)))d.setDate(d.getDate()-1)
 while(s.has(jourLocal(d))){n++;d.setDate(d.getDate()-1)}
 return n
}
const minutesDe=l=>Math.round(l.reduce((t,x)=>t+(x.ms||0),0)/60000)
function semaine(){
 const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7)
 return U.journal.filter(x=>x.at>=+d)
}
const totalSeances=()=>Math.max(U.journal.length,state.done.length+Object.values(studioLog()).reduce((a,b)=>a+b,0))
function badges(){
 return [
  ['Première séance',totalSeances()>=1],
  ['5 séances',totalSeances()>=5],
  ['7 jours de mobilité',[1,2,3,4,5,6,7].every(n=>etapeFaite('d'+n))],
  ['100 minutes bougées',minutesDe(U.journal)>=100],
  ['Première étape signée',Object.keys(state.signed).length>0],
  ...B.programmes.filter(p=>p.id!=='decouverte'&&p.etapes.length>1&&p.etapes.every(etapeFaite)).map(p=>[p.titre,true])
 ]
}

// ---------- Serveur (facultatif : sans lui, tout reste sur l'appareil) ----------
async function api(chemin,options={}){
 const r=await fetch('/api/'+chemin,{credentials:'same-origin',...options,headers:options.body?{'Content-Type':'application/json'}:{}})
 if(!(r.headers.get('content-type')||'').includes('json'))throw new Error('serveur absent')
 const d=await r.json();if(!r.ok)throw Object.assign(new Error(d.erreur||'erreur'),{code:r.status})
 return d
}
const contenu=async nom=>{
 try{return await api('contenu/'+nom)}catch{}
 return (await fetch(nom+'.json')).json()
}
// Compteur anonyme : aucun identifiant n'est envoyé, seulement « +1 ».
function compter(type,ref='',unique=false){
 if(!serveur||U.sansStats)return
 const vu=lire('mf-compteurs',{}),k=type+':'+ref
 if(unique){if(vu[k])return;vu[k]=1;ecrire('mf-compteurs',vu)}
 fetch('/api/compteur',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({type,ref:String(ref)})}).catch(()=>{})
}
// Les zones sensibles et les notes libres ne quittent jamais le téléphone.
function aEnvoyer(){
 const {zones,...u}=U,{notes,...s}=state
 return {state:s,suivi:u,studio:studioLog(),reprises:checkpoints()}
}
function fusionner(d){
 if(!d)return
 const s=d.state||{},u=d.suivi||{}
 // Une remise à zéro volontaire l'emporte sur une progression plus ancienne.
 const rl=state.remise||0,rs=s.remise||0
 if(rs>rl)state={...initial(),notes:state.notes,...s}
 else if(rs===rl){
  // Le dernier geste sur chaque jour compte : un jour décoché ne revient pas d'un autre appareil.
  const g={...(s.gestes||{})};for(const [n,t] of Object.entries(state.gestes||{}))if(Math.abs(t)>=Math.abs(g[n]||0))g[n]=t
  state.gestes=g;state.done=[...new Set([...state.done,...(s.done||[])])].filter(n=>!(g[n]<0))
  for(const k of ['checks','signed','fields'])state[k]={...(s[k]||{}),...state[k]}
 }
 const j=new Map([...(u.journal||[]),...U.journal].map(x=>[x.at+x.id,x]))
 const recent=(u.maj||0)>(U.maj||0)?{...U,...u}:{...u,...U}
 U={...recent,zones:U.zones,journal:[...j.values()].sort((a,b)=>a.at-b.at)}
 const l=studioLog();for(const [k,n] of Object.entries(d.studio||{}))l[k]=Math.max(l[k]||0,n)
 const c=checkpoints();for(const [k,x] of Object.entries(d.reprises||{}))if(!c[k]&&!etapeFaite(+k?'jour:'+k:k))c[k]=x
 ecrire('mf-studio-done',l);ecrire(key,state);ecrire(suiviKey,U);ecrire(checkpointKey,c)
}
let attente,pret=false
function synchroniser(){
 if(!compte||!pret)return
 clearTimeout(attente);attente=setTimeout(()=>envoyer().catch(()=>{}),1500)
}
// On relit le compte avant d'écrire, pour ne pas écraser une séance faite sur un autre appareil.
async function envoyer(){
 const d=await api('moi');if(!d.email||!pret)return
 fusionner(d.donnees);await api('moi',{method:'PUT',body:JSON.stringify(aEnvoyer())})
}
async function connecter(){
 try{
  const d=await api('moi');serveur=true;comptes=d.compte!==false
  if(d.email){
   ouvrirCompte(d);ecrire('mf-compte',{email:d.email,droits:d.droits,seances:d.seances,commandes:d.commandes})
   fusionner(d.donnees);pret=true;synchroniser()
  }else localStorage.removeItem('mf-compte')
 }catch{
  serveur=comptes=false
  // Sans réseau, les programmes déjà ouverts restent disponibles.
  const d=lire('mf-compte',null);if(d?.email){ouvrirCompte(d);comptes=true}
 }
}
function ouvrirCompte(d){compte=d;droits=d.droits||[];contenuPlus=d.seances||{};indexer()}
addEventListener('online',()=>{if(B&&!serveur)connecter()})
