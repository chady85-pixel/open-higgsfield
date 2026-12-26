const $=s=>document.querySelector(s),main=$('main'),nav=$('nav')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const many=(l,f)=>l.map(f).join(''),copie=x=>JSON.parse(JSON.stringify(x))
const media=u=>u?'/'+u.replace(/^\//,''):''
const materiels={tapis:'Tapis',anneau:'Anneau',bandes:'Bandes élastiques',flexoring:'Flexoring',rouleau:'Rouleau',balle:'Balle de massage',sangle:'Sangle',roue:'Roue de yoga',kettlebell:'Kettlebell','haltères':'Haltères',barre:'Barre'}
const accessoires={...materiels,chaussettes:'Chaussettes',acupression:'Tapis d’acupression','roue-abdominale':'Roue abdominale',elastiques:'Set de 3 élastiques'}
const zones=['dos','hanches','épaules','nuque','jambes','centre'],niveaux=['débutant','intermédiaire','avancé']
const objectifs={pilates:'Pilates doux',mobilite:'Mobilité quotidienne',recuperation:'Récupération',force:'Force à la maison'}
const poses={bienvenue:'Accueil',pilates:'Pilates',mobilite:'Mobilité',recuperation:'Récupération',respiration:'Respiration',force:'Force',bravo:'Fin de séance'}
let D,E,onglet='stats',modifie=false
async function api(c,o={}){
 const r=await fetch('/api/admin/'+c,{credentials:'same-origin',...o});let d={}
 try{d=await r.json()}catch{throw new Error('Le serveur ne répond pas. Vérifie que la base est reliée dans Cloudflare.')}
 if(!r.ok)throw Object.assign(new Error(d.erreur),{code:r.status});return d
}
let tm;function dire(t){$('#etat').textContent=t;clearTimeout(tm);tm=setTimeout(()=>$('#etat').textContent='',5000)}
async function charger(){
 try{D=await api('tout');nav.hidden=false;aller(onglet)}
 catch(e){nav.hidden=true;main.innerHTML=`<section><h1>Espace <em>admin</em></h1>${e.code===401?'':`<p class="alerte">${esc(e.message)}</p>`}<form onsubmit="entrer(event)"><label>Mot de passe<input id="mdp" type="password" autocomplete="current-password" required></label><button class="btn">Entrer</button></form></section>`}
}
async function entrer(e){e.preventDefault();try{await api('connexion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({motdepasse:$('#mdp').value})});charger()}catch(x){dire(x.message)}}
async function sortir(){await api('deconnexion',{method:'POST'});charger()}
const pages={stats:['Statistiques',stats],exercices:['Exercices',exercices],seances:['Séances',seances],programmes:['Programmes',programmes],boutique:['Boutique',boutique],utilisateurs:['Utilisateurs',utilisateurs]}
function aller(o){
 if(modifie&&!confirm('Quitter sans enregistrer ?'))return
 modifie=false;onglet=o
 nav.innerHTML=many(Object.entries(pages),([k,[t]])=>`<button onclick="aller('${k}')" ${k===o?'aria-current="page"':''}>${t}</button>`)+'<button onclick="sortir()">Sortir</button>'
 main.innerHTML='<section>'+pages[o][1]()+'</section>';scrollTo(0,0)
}
main.addEventListener('input',()=>modifie=true)
addEventListener('beforeunload',e=>{if(modifie)e.preventDefault()})
async function publier(cle,data,retour){
 try{await api('contenu/'+cle,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});modifie=false;D[cle]=data;dire('Publié dans l’application');aller(retour)}catch(e){dire(e.message)}
}
const slug=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)
const neuf=(t,o)=>{let s=slug(t)||'element',i=2,b=s;while(Object.hasOwn(o,s))s=b+'-'+i++;return s}
const champ=(id,t,v='',type='text',plus='')=>`<label>${t}<input id="${id}" type="${type}" value="${esc(v)}" ${plus}></label>`
const choix=(id,t,o,v)=>`<label>${t}<select id="${id}">${many(Object.entries(o),([k,x])=>`<option value="${esc(k)}" ${k===String(v)?'selected':''}>${esc(x)}</option>`)}</select></label>`
const puces=(nom,o,v)=>`<div class="puces">${many(Object.entries(o),([k,x])=>`<label><input type="checkbox" name="${nom}" value="${esc(k)}" ${v.includes(k)?'checked':''}>${esc(x)}</label>`)}</div>`
const coches=n=>[...document.querySelectorAll(`[name=${n}]:checked`)].map(x=>x.value)
const val=id=>$('#'+id).value.trim()
const pied=(f,s)=>`<div class="pied"><button class="btn" onclick="${f}">Enregistrer et publier</button><button class="btn ghost" onclick="aller(onglet)">Annuler</button>${s?`<button class="btn danger" onclick="${s}">Supprimer</button>`:''}</div>`

// ---------- Statistiques ----------
const somme=(t,r)=>D.compteurs.filter(c=>c.type===t&&(r===undefined||c.ref===String(r))).reduce((s,c)=>s+c.n,0)
const titreDe=r=>r.startsWith('jour:')?'Jour '+r.slice(5)+' · '+D.jours[r.slice(5)-1]?.titre:D.bibliotheque.seances[r]?.titre||r
function classement(t,f){const l=D.compteurs.filter(c=>c.type===t).sort((a,b)=>b.n-a.n).slice(0,10);return l.length?many(l,c=>`<div class="lig"><span>${esc(f(c.ref))}</span><b>${c.n}</b></div>`):'<p class="muted">Rien pour le moment.</p>'}
function stats(){
 const j=[1,2,3,4,5,6,7].map(n=>somme('jour-fini',n)),base=Math.max(somme('jour1-debut'),...j,1)
 return `<h1>Statistiques</h1>${D.connexion?'':'<p class="alerte">La connexion au compte moveform.fr n’est pas encore configurée. L’application fonctionne sans compte.</p>'}${D.webhook?'':'<p class="alerte">Les notifications de commande Shopify ne sont pas encore reliées : les achats faits depuis l’application ne sont pas comptés.</p>'}
 <div class="chiffres"><div><b>${D.inscrits}</b>inscrits</div><div><b>${somme('jour1-debut')}</b>ont commencé le jour 1</div><div><b>${j[6]}</b>ont terminé le jour 7</div></div>
 <h2>Les 7 jours gratuits</h2><div class="card">${many(j,(n,i)=>{const avant=i?j[i-1]:somme('jour1-debut'),p=avant?Math.round((1-n/avant)*100):0;return `<div class="jour"><b>Jour ${i+1}</b><span class="bar"><span style="width:${n/base*100}%"></span></span><span>${n}${p>0?` <span class="perte">−${p} %</span>`:''}</span></div>`})}<p class="petit muted">Le pourcentage indique combien s’arrêtent entre deux jours.</p></div>
 <div class="deux"><div class="card"><h3>Séances les plus faites</h3>${classement('seance-fin',titreDe)}</div><div class="card"><h3>Programmes les plus suivis</h3>${classement('programme',r=>D.bibliotheque.programmes.find(p=>p.id===r)?.titre||r)}</div></div>
 <h2>Boutique</h2><div class="chiffres"><div><b>${somme('clic-boutique')}</b>clics vers la boutique</div><div><b>${somme('ajout-panier')}</b>ajouts au panier</div><div><b>${D.achatsApp}</b>commandes venues de l’application</div></div><p class="petit muted">Totaux anonymes, une fois par appareil pour les jours. Quelqu’un qui utilise deux appareils compte deux fois.</p>`
}
// ---------- Exercices ----------
function exercices(){
 return `<div class="row"><h1>Exercices</h1><button class="btn" onclick="editerExo()">Ajouter</button></div>${many(Object.entries(D.bibliotheque.exercices).sort((a,b)=>a[1].nom.localeCompare(b[1].nom)),([id,e])=>`<button class="lig" onclick="editerExo('${id}')"><img src="${esc(media(e.photo))}" alt="" loading="lazy"><span><b>${esc(e.nom)}</b><small>${esc(e.zones.join(', '))} · ${e.duree?e.duree+' s':e.reps+' répétitions'} · ${e.video?'vidéo':'photo seule'}</small></span>→</button>`)}`
}
function editerExo(id){
 const e=id?D.bibliotheque.exercices[id]:{nom:'',photo:'',video:'',duree:40,materiel:[],zones:[],niveau:'débutant',consignes:['','',''],facile:'',intense:''}
 E=copie(e)
 main.innerHTML=`<section><h1>${id?esc(e.nom):'Nouvel exercice'}</h1>${champ('nom','Nom court',e.nom,'text','maxlength="50"')}
 <div id="vue">${vueMedia()}</div><div class="grille"><label>Vidéo de Léa (MP4, 24 Mo maximum)<input type="file" accept="video/mp4" onchange="envoyer(this,'video')"></label><label>Photo (JPG, PNG ou WebP)<input type="file" accept="image/jpeg,image/png,image/webp" onchange="envoyer(this,'photo')"></label></div>${D.medias?'':'<p class="alerte">Le stockage des vidéos n’est pas encore relié dans Cloudflare.</p>'}
 <div class="grille">${choix('unite','Mesure',{duree:'Durée en secondes',reps:'Répétitions'},e.duree?'duree':'reps')}${champ('valeur','Valeur',e.duree||e.reps,'number','min="1" max="1200"')}${choix('niveau','Niveau',Object.fromEntries(niveaux.map(n=>[n,n])),e.niveau)}</div>
 <h3>Matériel</h3><p class="petit muted">Rien de coché : aucun matériel.</p>${puces('mat',materiels,e.materiel)}<h3>Zone du corps</h3>${puces('zone',Object.fromEntries(zones.map(z=>[z,z])),e.zones)}
 <h3>Trois consignes</h3>${champ('c0','Position de départ',e.consignes[0])}${champ('c1','Mouvement',e.consignes[1])}${champ('c2','Respiration',e.consignes[2])}
 ${champ('facile','Variante plus facile',e.facile)}${champ('intense','Variante plus intense',e.intense)}${pied(`garderExo('${id||''}')`,id?`oterExo('${id}')`:'')}</section>`;scrollTo(0,0)
}
const vueMedia=()=>E.video?`<video class="apercu-media" controls playsinline muted src="${esc(media(E.video))}" poster="${esc(media(E.photo))}"></video>`:E.photo?`<img class="apercu-media" src="${esc(media(E.photo))}" alt="">`:''
async function envoyer(i,k){
 const f=i.files[0];if(!f)return
 if(f.size>24e6){dire('Fichier trop lourd : 24 Mo maximum');i.value='';return}
 dire('Envoi en cours…');const x={'video/mp4':'mp4','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.type]
 try{const d=await api('media/'+(slug(val('nom'))||'media')+'-'+Date.now().toString(36)+'.'+x,{method:'PUT',body:f});E[k]=d.adresse;modifie=true;$('#vue').innerHTML=vueMedia();dire('Fichier envoyé')}catch(e){dire(e.message)}
}
function garderExo(id){
 const b=copie(D.bibliotheque),n=val('nom');if(!n||!+val('valeur')||!val('c1'))return dire('Il faut un nom, une valeur et la consigne de mouvement')
 if(!E.photo)return dire('Ajoute une photo : elle s’affiche pendant que la vidéo se charge')
 const e={...E,nom:n,niveau:val('niveau'),materiel:coches('mat'),zones:coches('zone'),consignes:[val('c0'),val('c1'),val('c2')].filter(Boolean),facile:val('facile'),intense:val('intense')}
 delete e.duree;delete e.reps;delete e.id;e[val('unite')]=+val('valeur')
 if(!e.zones.length)return dire('Choisis au moins une zone du corps')
 b.exercices[id||neuf(n,b.exercices)]=e;publier('bibliotheque',b,'exercices')
}
function oterExo(id){
 const b=copie(D.bibliotheque),l=Object.values(b.seances).filter(s=>s.blocs.some(x=>x.ex===id)||Object.values(s.options||{}).some(o=>o[id]||Object.values(o).includes(id)))
 if(l.length)return dire('Utilisé dans : '+l.map(s=>s.titre).join(', ')+'. Retire-le d’abord.')
 if(b.exercices[id].noms?.length)return dire('Cet exercice sert au programme Mobilité 28. Tu peux le modifier, pas le supprimer.')
 if(!confirm('Supprimer cet exercice ?'))return
 delete b.exercices[id];publier('bibliotheque',b,'exercices')
}
// ---------- Séances ----------
const resume=s=>s.blocs.length?s.blocs.length+' exercices'+(s.tours>1?' × '+s.tours+' tours':''):'Vide · affichée « Arrive bientôt »'
function seances(){
 return `<div class="row"><h1>Séances</h1><button class="btn" onclick="editerSeance()">Créer</button></div>${many(Object.entries(D.bibliotheque.seances),([id,s])=>`<button class="lig" onclick="editerSeance('${id}')"><span><b>${esc(s.titre)}</b><small>${resume(s)} · ${s.acces==='pack'?'comprise avec un pack':'gratuite'}</small></span>→</button>`)}
 <h2>Jours 8 à 28</h2><p>Ces jours n’ont pas encore de contenu en ligne. Compose-les ici : ils s’ouvriront aux acheteurs du pack relié à Mobilité 28.</p>${many(D.jours.map((j,i)=>[i+1,j]).filter(([n,j])=>!j.pret&&!D.bibliotheque.seances['j'+n]),([n,j])=>`<button class="lig" onclick="editerSeance('j${n}',true)"><span><b>Jour ${n} · ${esc(j.titre)}</b></span>Composer →</button>`)}`
}
function editerSeance(id,neuve){
 const n=id&&neuve?+id.slice(1):0
 E={id:id||'',neuve:!id||!!neuve,s:copie(id&&!neuve?D.bibliotheque.seances[id]:{titre:n?'Jour '+n+' · '+D.jours[n-1].titre:'',type:'mobilite',tours:1,repos:10,blocs:[],acces:n?'pack':''})};vueSeance();scrollTo(0,0)
}
function vueSeance(){
 const s=E.s,ex=Object.entries(D.bibliotheque.exercices).sort((a,b)=>a[1].nom.localeCompare(b[1].nom))
 main.innerHTML=`<section><h1>${E.neuve&&!E.id?'Nouvelle séance':esc(s.titre)}</h1>${champ('titre','Titre',s.titre,'text','maxlength="60"')}<div class="grille">${champ('tours','Nombre de tours',s.tours||1,'number','min="1" max="10"')}${champ('repos','Repos entre exercices (secondes)',s.repos||0,'number','min="0" max="180"')}${choix('acces','Accès',{'':'Gratuite',pack:'Comprise avec un pack'},s.acces||'')}</div>
 <h3>Exercices, dans l’ordre</h3>${many(s.blocs,(b,i)=>`<div class="bloc"><b>${i+1}</b><select aria-label="Exercice" onchange="E.s.blocs[${i}].ex=this.value">${many(ex,([k,e])=>`<option value="${k}" ${k===b.ex?'selected':''}>${esc(e.nom)}</option>`)}</select><select aria-label="Mesure" onchange="mesure(${i},this.value)"><option value="duree">secondes</option><option value="reps" ${b.duree?'':'selected'}>répét.</option></select><input aria-label="Valeur" type="number" min="1" value="${b.duree||b.reps}" onchange="E.s.blocs[${i}][E.s.blocs[${i}].duree!==undefined?'duree':'reps']=+this.value"><select aria-label="Côtés" onchange="E.s.blocs[${i}].cotes=+this.value"><option value="1">1 fois</option><option value="2" ${b.cotes===2?'selected':''}>par côté</option></select>${outils('E.s.blocs',i,'vueSeance')}</div>`)}
 <button class="btn ghost" onclick="noterSeance();E.s.blocs.push({ex:'${ex[0]?.[0]}',duree:40});modifie=true;vueSeance()">Ajouter un exercice</button>${pied('garderSeance()',E.neuve?'':'oterSeance()')}</section>`
}
const outils=(l,i,f)=>`<span class="outils"><button aria-label="Monter" onclick="bouger(${l},${i},-1,${f})">↑</button><button aria-label="Descendre" onclick="bouger(${l},${i},1,${f})">↓</button><button aria-label="Retirer" onclick="bouger(${l},${i},0,${f})">✕</button></span>`
function bouger(l,i,d,f){f===vueSeance?noterSeance():noterProg();if(!d)l.splice(i,1);else if(l[i+d]!==undefined)[l[i],l[i+d]]=[l[i+d],l[i]];modifie=true;f()}
function mesure(i,k){const b=E.s.blocs[i],v=b.duree||b.reps;delete b.duree;delete b.reps;b[k]=v}
function noterSeance(){Object.assign(E.s,{titre:val('titre'),tours:+val('tours')||1,repos:+val('repos')||0,acces:val('acces')});if(!E.s.acces)delete E.s.acces}
function garderSeance(){
 noterSeance();if(!E.s.titre)return dire('Il manque un titre')
 const b=copie(D.bibliotheque),s=E.s;delete s.minutes
 // Une variante par accessoire ne garde que les exercices encore présents.
 for(const o of Object.values(s.options||{}))for(const k of Object.keys(o))if(!s.blocs.some(x=>x.ex===k))delete o[k]
 for(const k of Object.keys(s.options||{}))if(!Object.keys(s.options[k]).length)delete s.options[k]
 b.seances[E.id||neuf(s.titre,b.seances)]=s;publier('bibliotheque',b,'seances')
}
function oterSeance(){
 const b=copie(D.bibliotheque),l=b.programmes.filter(p=>p.etapes.includes(E.id));if(l.length)return dire('Utilisée dans : '+l.map(p=>p.titre).join(', ')+'. Retire-la d’abord.')
 if(!confirm('Supprimer cette séance ?'))return
 delete b.seances[E.id];publier('bibliotheque',b,'seances')
}
// ---------- Programmes ----------
function programmes(){return `<div class="row"><h1>Programmes</h1><button class="btn" onclick="editerProg(-1)">Créer</button></div>${many(D.bibliotheque.programmes,(p,i)=>`<button class="lig" onclick="editerProg(${i})"><img src="/lea/${esc(p.lea)}.jpg" alt=""><span><b>${esc(p.titre)}</b><small>${p.etapes.length} étapes · ${esc(objectifs[p.objectif]||'')}</small></span>→</button>`)}`}
function editerProg(i){E={i,p:copie(i>=0?D.bibliotheque.programmes[i]:{id:'',titre:'',texte:'',objectif:'mobilite',lea:'mobilite',minutes:'10',niveau:'débutant',besoin:'Sans matériel.',etapes:[]})};vueProg();scrollTo(0,0)}
const fixe=()=>E.p.id==='mobilite28'
function vueProg(){
 const p=E.p,o={};D.jours.forEach((j,i)=>o['jour:'+(i+1)]='Jour '+(i+1)+' · '+j.titre);for(const [k,s] of Object.entries(D.bibliotheque.seances))if(!/^j\d+$/.test(k))o[k]=s.titre
 const lib=Object.entries(o).filter(([k])=>!k.startsWith('jour:')),opt=v=>many(p.etapes.some(e=>e.startsWith('jour:'))?Object.entries(o):lib,([k,t])=>`<option value="${k}" ${k===v?'selected':''}>${esc(t)}</option>`)
 main.innerHTML=`<section><h1>${esc(p.titre)||'Nouveau programme'}</h1>${champ('titre','Titre',p.titre)}${champ('texte','Description courte',p.texte)}<div class="grille">${choix('objectif','Objectif',objectifs,p.objectif)}${choix('lea','Photo de Léa',poses,p.lea)}${choix('niveau','Niveau',Object.fromEntries(niveaux.map(n=>[n,n])),p.niveau)}${champ('minutes','Minutes par séance',p.minutes)}${choix('bientot','Contenu',{'':'Complet',oui:'Incomplet · « Arrive bientôt »'},p.bientot?'oui':'')}</div>${champ('besoin','Matériel requis, en toute honnêteté',p.besoin)}
 <h3>Étapes, dans l’ordre</h3>${fixe()?'<p class="alerte">Les jours de ce programme portent la progression de tes utilisateurs. Leur ordre est donc fixe. Tu peux modifier leurs textes et leurs exercices.</p>'+`<p>${p.etapes.length} jours</p>`:`<div class="etapes">${many(p.etapes,(e,i)=>`<div class="bloc"><b>${i+1}</b><select aria-label="Séance" onchange="E.p.etapes[${i}]=this.value">${opt(e)}</select>${outils('E.p.etapes',i,'vueProg')}</div>`)}</div><button class="btn ghost" onclick="noterProg();E.p.etapes.push('${lib[0]?.[0]}');modifie=true;vueProg()">Ajouter une séance</button>`}${pied('garderProg()',E.i>=0&&!fixe()?'oterProg()':'')}</section>`
}
function noterProg(){for(const k of ['titre','texte','objectif','lea','niveau','minutes','besoin'])E.p[k]=val(k);if(val('bientot'))E.p.bientot=true;else delete E.p.bientot}
function garderProg(){
 noterProg();const b=copie(D.bibliotheque),p=E.p;if(!p.titre||!p.etapes.length)return dire('Il faut un titre et au moins une séance')
 if(new Set(p.etapes).size!==p.etapes.length)return dire('Une séance apparaît deux fois dans ce programme')
 if(E.i>=0)b.programmes[E.i]=p;else{p.id=neuf(p.titre,Object.fromEntries(b.programmes.map(x=>[x.id,1])));b.programmes.push(p)}
 publier('bibliotheque',b,'programmes')
}
function oterProg(){
 const l=D.boutique.packs.filter(k=>k.programmes.includes(E.p.id));if(l.length)return dire('Relié à : '+l.map(k=>k.nom).join(', ')+'. Détache-le dans Boutique d’abord.')
 if(!confirm('Supprimer ce programme ? Les séances sont conservées.'))return
 const b=copie(D.bibliotheque);b.programmes.splice(E.i,1);publier('bibliotheque',b,'programmes')
}
// ---------- Boutique ----------
const euros=n=>Number(n).toLocaleString('fr-FR',{style:'currency',currency:'EUR'})
function boutique(){return `<div class="row"><h1>Boutique</h1><button class="btn" onclick="editerPack(-1)">Ajouter</button></div><p class="alerte">Les prix se changent dans Shopify. L’application les relit toutes les 10 minutes : le prix affiché est toujours celui que le client paie. <a href="https://admin.shopify.com/products" target="_blank" rel="noopener">Ouvrir mes produits Shopify</a></p>${many(D.boutique.packs,(k,i)=>`<button class="lig" onclick="editerPack(${i})"><img src="${esc(media(k.image))}" alt=""><span><b>${esc(k.nom)}</b><small>${k.visible===false?'Masqué':'Visible'}${k.source==='secours'?' · produit introuvable sur Shopify':''}</small></span><b>${euros(k.prix)}</b></button>`)}`}
function editerPack(i){
 E={i,p:copie(i>=0?D.boutique.packs[i]:{id:'',handle:'',nom:'',prix:0,programmes:[],materiel:[],pdf:false,variantes:[],image:'',visible:true})};const k=E.p
 main.innerHTML=`<section><h1>${esc(k.nom)||'Nouveau produit'}</h1>${k.nom?`<p>Prix Shopify : <b>${euros(k.prix)}</b></p>`:''}${champ('nom','Nom affiché',k.nom)}${champ('handle','Adresse du produit sur moveform.fr (lien complet ou fin du lien)',k.handle)}<div id="vue">${k.image?`<img class="apercu-media" src="${esc(media(k.image))}" alt="">`:''}</div><label>Image<input type="file" accept="image/jpeg,image/png,image/webp" onchange="E.photo='';envoyer(this,'photo')"></label><h3>Contenu</h3>${puces('mat',accessoires,k.materiel)}<h3>Programmes débloqués</h3>${puces('prog',Object.fromEntries(D.bibliotheque.programmes.map(p=>[p.id,p.titre])),k.programmes)}<div class="puces"><label><input type="checkbox" id="pdf" ${k.pdf?'checked':''}>Programme PDF inclus</label><label><input type="checkbox" id="visible" ${k.visible===false?'':'checked'}>Visible dans l’application</label></div>${pied('garderPack()',i>=0?'oterPack()':'')}</section>`;scrollTo(0,0)
}
function garderPack(){
 const b=copie(D.boutique),k=E.p;Object.assign(k,{nom:val('nom'),handle:val('handle').split('?')[0].replace(/\/$/,'').split('/').pop(),materiel:coches('mat'),programmes:coches('prog'),pdf:$('#pdf').checked,visible:$('#visible').checked});if(E.photo)k.image=E.photo
 if(!k.nom||!k.handle||!k.image)return dire('Il faut un nom, l’adresse du produit et une image')
 delete k.source
 if(E.i>=0)b.packs[E.i]=k;else{k.id=neuf(k.nom,Object.fromEntries(b.packs.map(x=>[x.id,1])));b.packs.push(k)}
 publier('boutique',b,'boutique').then(charger)
}
function oterPack(){if(!confirm('Retirer ce produit de l’application ? Il reste sur Shopify. Les acheteurs perdraient l’accès lié à ce pack : préfère « masquer » si des clients l’ont acheté.'))return;const b=copie(D.boutique);b.packs.splice(E.i,1);publier('boutique',b,'boutique')}
// ---------- Utilisateurs ----------
function utilisateurs(){
 const d=t=>new Date(t).toLocaleDateString('fr-FR')
 return `<h1>Utilisateurs</h1><p>${D.inscrits} inscrits. Les personnes sans compte n’apparaissent que dans les totaux anonymes.</p><div class="defile"><table><thead><tr><th>E-mail</th><th>Prénom</th><th>7 jours</th><th>Séances</th><th>Minutes</th><th>Programmes</th><th>Inscription</th><th>Dernière visite</th></tr></thead><tbody>${many(D.utilisateurs,u=>`<tr><td>${esc(u.email)}</td><td>${esc(u.prenom)}</td><td class="n">${u.jours.filter(n=>n<8).length} / 7</td><td class="n">${u.seances}</td><td class="n">${u.minutes}</td><td>${esc(u.droits.map(x=>D.bibliotheque.programmes.find(p=>p.id===x)?.titre||x).join(', ')||'–')}</td><td>${d(u.cree)}</td><td>${d(u.vu)}</td></tr>`)}</tbody></table></div>`
}
charger()
