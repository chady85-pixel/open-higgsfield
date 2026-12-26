// Écrans de l'application.
const marque=()=>'<span class="marque">MOVEFORM<small>Pilates · Mobilité · Équilibre</small></span>'
const lea=(pose,alt='Léa, coach MOVEFORM')=>`<img class="lea pose-${esc(pose)}" src="lea/${esc(pose)}.jpg" alt="${esc(alt)}">`
const promesse='<p class="promesse">BOUGE <em>MIEUX</em>, CHEZ TOI.</p>'
const prenom=()=>U.prenom?' '+esc(U.prenom):''
const LIVRAISON=65,FRAIS=7.99
const conditions=['Livraison offerte dès 65 €, sinon 7,99 €','Préparé à la commande, délai moyen de 8 jours ouvrés','Retours sous 14 jours','Paiement sécurisé','Produits Sveltus']

// ---------- Première ouverture ----------
function welcome(){
 return `<div class="welcome">${lea('bienvenue','Léa te salue')}<div class="mot">${marque()}${promesse}<h1>Bonjour, moi c’est <em>Léa.</em></h1><p>Je t’accompagne à la maison, à ton rythme. Six questions, et on commence.</p><a class="btn" href="#debut/1" onclick="vu()">C’est parti ${symbol('next')}</a><a class="link centre" href="#accueil" onclick="vu()">Passer, je découvre seul·e</a></div></div>`
}
function vu(){localStorage.setItem('mf-welcome','seen')}
const questions=[
 ['objectif','Qu’est-ce qui te ferait du bien ?',Object.entries(objectifs).map(([k,[a,b]])=>[k,a,b]),false],
 ['niveau','Où en es-tu aujourd’hui ?',[['débutant','Je débute','Ou je reprends en douceur'],['intermédiaire','Intermédiaire','Je bouge de temps en temps'],['avancé','Avancé','Je bouge chaque semaine']],false],
 ['temps','Combien de temps par jour ?',[[5,'5 minutes','Juste une parenthèse'],[10,'10 minutes','Un vrai moment'],[20,'20 minutes','Une séance complète']],false],
 ['zones','Une zone à ménager ?',zonesCorps.map(z=>[z,z[0].toUpperCase()+z.slice(1),'']),true,'Facultatif. Cette réponse reste sur ton téléphone. Je te proposerai d’abord la version douce.'],
 ['materiel','Qu’as-tu chez toi ?',['tapis','anneau','bandes','flexoring','rouleau','balle','sangle','roue','kettlebell'].map(m=>[m,nomMat(m),'','boutique/'+m+'.jpg']),true,'Rien du tout ? C’est parfait aussi.'],
 ['moment','Ton moment préféré ?',Object.entries(moments).map(([k,[a]])=>[k,a,'']),false]]
function debut(n){
 const [cle,titre,choix,multi,aide]=questions[n-1],v=U[cle]
 return `<section class="debut"><div class="row"><a class="rond" aria-label="Retour" href="#${n>1?'debut/'+(n-1):'accueil'}">${symbol('back')}</a><span class="muted">${n} sur ${questions.length}</span><a class="muted" href="#${n<6?'debut/'+(n+1):'resultat'}">Passer</a></div><div class="bar"><div style="width:${n/6*100}%"></div></div><div class="bulle">${lea('visage','')}<h1>${titre}</h1></div>${aide?`<p class="muted">${aide}</p>`:''}
 <div class="choix ${multi?'multi':''}">${many(choix,([k,a,b,img])=>`<button aria-pressed="${multi?v.includes(k):v===k}" onclick="repondre(${n},'${k}',this)">${img?`<img src="${img}" alt="">`:''}<span><b>${a}</b>${b?`<small>${b}</small>`:''}</span></button>`)}</div>
 ${multi?`<a class="btn" href="#${n<6?'debut/'+(n+1):'resultat'}">Continuer</a>`:''}</section>`
}
function repondre(n,k,b){
 const [cle,,,multi]=questions[n-1]
 if(multi){const i=U[cle].indexOf(k);i<0?U[cle].push(k):U[cle].splice(i,1);b.setAttribute('aria-pressed',i<0);saveU();return}
 U[cle]=cle==='temps'?+k:k
 if(cle==='moment'&&!U.rappel)U.rappel=moments[k][1]
 saveU();document.querySelectorAll('.choix button').forEach(x=>x.setAttribute('aria-pressed',x===b))
 setTimeout(()=>{location.hash=n<6?'debut/'+(n+1):'resultat'},calme()?0:220)
}
function resultat(){
 const conseil=B.programmes.find(p=>p.objectif===U.objectif&&p.id!=='decouverte'&&prochaine(p)>=0)
 return `<section>${lea('bienvenue','Léa, souriante, dans son salon')}<h1>Ton point de <em>départ</em></h1><p>On commence par les 7 jours de mobilité : gratuits, sans compte. ${conseil?'Ensuite, je te conseille <b>'+esc(conseil.titre)+'</b>.':''}</p><label>Ton prénom (facultatif)<input autocomplete="given-name" maxlength="30" value="${esc(U.prenom)}" oninput="U.prenom=this.value.trim();saveU()"></label><a class="btn" href="#${lienSeance('d1')}" onclick="U.actif='decouverte';saveU()">Commencer le jour 1 ${symbol('next')}</a><a class="link centre" href="#accueil">Voir l’accueil d’abord</a><p class="muted petit">Tes réponses sont enregistrées sur cet appareil. <a href="#confidentialite">Tes données</a></p></section>`
}

// ---------- Aujourd'hui ----------
function resumeCard(){
 const p=Object.values(checkpoints()).filter(x=>catalogue[x.id]?routineUnlocked(x.id):P.days[x.id-1]&&unlocked(x.id)).sort((a,b)=>b.at-a.at)[0]
 if(!p)return ''
 return `<a class="resume" href="#reprendre/${p.id}"><span><small>Ta place est gardée</small>Reprendre · ${esc(catalogue[p.id]?.titre||P.days[p.id-1].title)}</span>${symbol('next')}</a>`
}
const mots=l=>l.length?l.map(m=>nomMat(m)).join(', '):'Sans accessoire'
function accueil(){
 const p=actif(),i=p?prochaine(p):-1,h=new Date().getHours(),s=serie(),r=i>=0?p.etapes[i]:null
 const raccourcis=[['x5','Express','5 minutes','pilates'],['y1','Mobilité du matin',(catalogue.y1?.minutes||6)+' minutes','mobilite'],['soir','Détente du soir',(catalogue.soir?.minutes||8)+' minutes','respiration']].filter(x=>catalogue[x[0]])
 return `<section class="aujourdhui">${promesse}<h1>${h<18&&h>4?'Bonjour':'Bonsoir'}${U.prenom?' <em>'+esc(U.prenom)+'</em>':''}</h1>
 <p class="serie">${s?`<b>${s} jour${s>1?'s':''} de suite.</b> Continue à ton rythme.`:totalSeances()?'On reprend quand tu veux.':'Ta première séance t’attend, sans pression.'}</p>
 ${resumeCard()}
 ${r?`<article class="hero"><a href="#programme/${p.id}">${lea(p.lea)}</a><div><p class="sur">Ta séance du jour</p><h2>${esc(titreEtape(r))}</h2><p class="faits">${symbol('time',17)} ${minutesEtape(r)} min <i></i> ${esc(p.niveau)}</p><p class="faits">${esc(p.besoin.split('.')[0])}</p><a class="btn" href="#${lienSeance(r)}">Commencer ${symbol('next')}</a><a class="fine" href="#programme/${p.id}"><span>${esc(p.titre)} · ${enJours(p)?'jour':'étape'} ${i+1} sur ${p.etapes.length}</span><span class="bar"><span style="width:${100*faites(p)/p.etapes.length}%"></span></span></a></div></article>`:
 `<article class="hero">${lea('respiration')}<div><h2>Tu as tout parcouru</h2><p>Tes séances restent ouvertes. Refais celle qui te plaît.</p><a class="btn" href="#programmes">Choisir une séance</a></div></article>`}
 ${r?`<h2>Ton <em>chemin</em></h2><ol class="chemin mini">${many([i-1,i,i+1].filter(j=>j>=0&&j<p.etapes.length),j=>noeud(p,j))}</ol>`:''}
 <h2>Un moment <em>court</em></h2><div class="courts">${many(raccourcis,([id,t,d,l])=>`<a href="#fiche/${id}">${lea(l,'')}<b>${t}</b><span>${d}</span></a>`)}</div>
 ${!U.objectif?`<a class="resume" href="#debut/1"><span><small>Une minute</small>Personnaliser mes séances</span>${symbol('next')}</a>`:''}
 ${link('exercices','Tous les exercices','Avec leurs variantes douces')}${link('securite','Méthode et sécurité')}</section>`
}

// ---------- Programmes et chemin ----------
function carteProgramme(p){
 const n=p.etapes.length,f=faites(p),prets=p.etapes.filter(etapePrete).length
 return `<a class="prog" href="#programme/${p.id}">${lea(p.lea,'Léa · '+p.titre)}<div><h3>${esc(p.titre)}</h3><p>${esc(p.texte)}</p><p class="faits">${n} ${enJours(p)?'jours':'étapes'} <i></i> ${esc(p.minutes)} min <i></i> ${esc(p.niveau)}</p><p class="faits">${esc(p.besoin)}</p>${f?`<span class="bar"><span style="width:${100*f/n}%"></span></span>`:''}<p class="petit muted">${f?f+' sur '+n+' terminées':p.id==='decouverte'?'Gratuit en entier':p.id==='mobilite28'?'7 premiers jours gratuits':'Première séance gratuite'}${prets<n?' · '+(n-prets)+' à venir':''}</p>${p.bientot?'<span class="etat">Programme complet : arrive bientôt</span>':p.id==='decouverte'?'<span class="etat gratuit">Gratuit</span>':''}</div></a>`
}
function programmes(){
 return `<section><h1>Tes <em>programmes</em></h1><p>Choisis ce qui te ferait du bien. Léa s’occupe du reste.</p>${many(Object.entries(objectifs),([k,[t,d]])=>{const l=B.programmes.filter(p=>p.objectif===k);return l.length?`<div class="groupe"><h2>${t}</h2>${many(l,carteProgramme)}</div>`:''})}
 ${many(B.programmes.filter(p=>!objectifs[p.objectif]),carteProgramme)}
 ${link('exercices','Bibliothèque d’exercices','Par zone, matériel et niveau')}${link('biblio','Trouver une séance','Par zone, durée et accessoire')}${link('definition','Comprendre la mobilité')}</section>`
}
function noeud(p,i,forcer){
 const r=p.etapes[i],brut=etatEtape(p,i),e=forcer||(brut==='encours'&&i!==prochaine(p)?'ouvert':brut),ouvre=['fait','encours','ouvert'].includes(e)
 const txt={fait:'Terminée · tu peux la refaire',encours:'À toi de jouer',ouvert:'Ouverte · quand tu veux',verrou:'S’ouvre après l’étape précédente',pack:p.bientot?'Arrive bientôt':'Comprise avec un pack',bientot:'Arrive bientôt'}[e]
 return `<li class="${e}" data-i="${i}"><span class="point">${e==='fait'?'<svg viewBox="0 0 24 24" class="coche"><path d="M5 12.500l4.500 4.500L19 7.500" pathLength="1"/></svg>':['encours','ouvert'].includes(e)?i+1:symbol('lock',16)}</span><${ouvre?`a href="#${lienFiche(r)}"`:'div'} class="etape"><small>${enJours(p)?'Jour '+(estJour(r)?numJour(r):i+1):'Étape '+(i+1)} · ${minutesEtape(r)} min</small><b>${esc(titreEtape(r))}</b><span>${txt}</span></${ouvre?'a':'div'}></li>`
}
const packDe=p=>boutique.packs.find(k=>k.visible!==false&&k.programmes.includes(p.id))
// « débloque » n'est affiché que si le compte fonctionne et si le programme est complet.
function phrasePack(k){
 const l=k.programmes.map(programme).filter(Boolean);if(!l.length)return ''
 const noms=l.map(p=>p.titre).join(' et ')
 return comptes&&l.every(p=>complet(p)&&!p.bientot)?`Ce pack débloque le programme ${noms} complet.`:`Relié au programme ${noms} de l’application.`
}
function chemin(id){
 const p=programme(id);if(!p)return programmes()
 const i=prochaine(p),k=packDe(p),reste=p.etapes.some((r,j)=>etatEtape(p,j)==='pack')
 return `<section>${lea(p.lea,'Léa · '+p.titre)}<h1>${esc(p.titre)}</h1><p>${esc(p.texte)}</p><p class="faits">${symbol('time',17)} ${esc(p.minutes)} min par séance <i></i> ${esc(p.niveau)}</p><p class="faits">${esc(p.besoin)}</p>
 ${i>=0?`<a class="btn" href="#${lienSeance(p.etapes[i])}" onclick="U.actif='${p.id}';saveU()">${faites(p)?'Continuer':'Commencer'} ${symbol('next')}</a>`:programmeFini(p)?btn('termine/'+p.id,'Voir mon bilan'):''}
 <ol class="chemin">${many(p.etapes,(r,j)=>(estJour(r)&&p.etapes.length>7&&(numJour(r)-1)%7===0?`<li class="semaine"><h3>Semaine ${(numJour(r)-1)/7+1} · ${esc(P.weeks[(numJour(r)-1)/7].name)}</h3></li>`:'')+noeud(p,j))}</ol>
 ${reste&&k&&!p.bientot?`<div class="card"><p>${phrasePack(k)}</p>${btn('pack/'+k.id,'Voir le '+esc(k.nom),'ghost')}</div>`:''}</section>`
}

// ---------- Fiche d'une séance ----------
function setupRoutine(id,g){
 const s=catalogue[id],point=checkpoints()[id];g=anciensMateriels[g]||g||anciensMateriels[point?.gear]||point?.gear||gearDefaut(id)
 if(!s.options[g])g='base'
 return `<section>${lea(s.lea||programmeDe(id)?.lea||'bienvenue')}<h1>${esc(s.titre)}</h1><p class="faits">${symbol('time',17)} ${s.minutes} min <i></i> ${s.blocs.length} exercices${s.tours>1?' <i></i> '+s.tours+' tours':''}</p>
 ${Object.keys(s.options).length?`<h3>Ton matériel</h3><div class="gears">${many(['base',...Object.keys(s.options)],k=>`<button aria-pressed="${g===k}" onclick="main.innerHTML=setupRoutine('${id}','${k}')">${k==='sans'||k==='base'&&!s.avec.length?'Sans matériel':k==='base'?'Avec '+esc(s.avec.map(nomMat).join(' et ').toLowerCase()):esc(nomMat(k))}</button>`)}</div>`:''}
 ${s.avec.length&&g!=='sans'||s.blocs.some(b=>B.exercices[b.ex].materiel.includes('tapis'))?`<p class="faits">À prévoir : ${esc([s.blocs.some(b=>B.exercices[b.ex].materiel.includes('tapis'))?'tapis ou couverture':'',...(g==='sans'?[]:s.avec.map(m=>nomMat(m).toLowerCase()))].filter(Boolean).join(', '))}</p>`:''}
 ${point&&(anciensMateriels[point.gear]||point.gear)===g?btn('reprendre/'+id,'Reprendre ma séance')+btn('entrainement/'+id+'/'+g,'Repartir du début','ghost'):btn('entrainement/'+id+'/'+g,'Commencer '+symbol('next'))}
 <div class="liste">${many(variation(s,g),b=>ligneExo(b.ex,b.duree?b.duree+' s'+(b.cotes===2?' par côté':''):(b.reps||'')+' répétitions'))}</div>
 <button class="btn ghost" onclick="lastSummary=null;location.hash='bilan/${id}'">J’ai terminé</button>${link('securite','Méthode et sécurité')}</section>`
}
const dose=e=>e.duree?(e.duree>=60&&e.duree%60===0?e.duree/60+' min':e.duree+' s'):e.reps+' répétitions'
function ligneExo(id,d){
 const e=B.exercices[id];return e?`<a class="exo" href="#exercice/${id}">${vignette(e)}<span><b>${esc(e.nom)}</b><small>${esc(d||dose(e))} · ${esc(e.zones.join(', '))}</small></span>${symbol('next',18)}</a>`:''
}

// ---------- Bibliothèque d'exercices ----------
let filtreExo=['','','']
function listeExos(){
 const [z,m,n]=filtreExo
 return many(Object.values(B.exercices).filter(e=>(!z||e.zones.includes(z))&&(!m||(m==='aucun'?!e.materiel.length:e.materiel.includes(m)))&&(!n||e.niveau===n)),e=>ligneExo(e.id))||'<p>Aucun exercice pour ces filtres.</p>'
}
function exercices(){
 const mats=[...new Set(Object.values(B.exercices).flatMap(e=>e.materiel))]
 const sel=(i,t,o)=>`<label>${t}<select onchange="filtreExo[${i}]=this.value;$('#exos').innerHTML=listeExos()">${many(o,([v,x])=>`<option value="${esc(v)}" ${filtreExo[i]===v?'selected':''}>${esc(x)}</option>`)}</select></label>`
 return `<section><h1>Tous les <em>exercices</em></h1><div class="filtres">${sel(0,'Zone',[['','Toutes'],...zonesCorps.map(z=>[z,z])])}${sel(1,'Matériel',[['','Tous'],['aucun','Aucun'],...mats.map(m=>[m,nomMat(m)])])}${sel(2,'Niveau',[['','Tous'],...['débutant','intermédiaire','avancé'].map(n=>[n,n])])}</div><div class="liste" id="exos">${listeExos()}</div></section>`
}
function exercice(id){
 const e=B.exercices[id]
 return `<section><div class="ecran fixe ${fondNoir(e.photo)}"><img src="${esc(e.photo)}" alt="Démonstration : ${esc(e.nom)}">${e.video?`<video class="prete" playsinline muted loop ${calme()?'controls':'autoplay'} src="${esc(e.video)}" onerror="this.remove()"></video>`:''}</div><h1>${esc(e.nom)}</h1><p class="faits">${dose(e)} <i></i> ${esc(e.niveau)}</p><p class="faits">${esc(e.zones.join(', '))}</p>
 <ul class="consignes">${many(e.consignes,(c,i)=>`<li><span>${trait(picto[['pos','mvt','res'][i]]||picto.mvt)}</span>${esc(c)}</li>`)}</ul>
 <div class="accordeon"><details><summary>Plus facile</summary><p>${esc(e.facile)}</p></details><details><summary>Plus intense</summary><p>${esc(e.intense)}</p></details></div>
 ${e.sans?`<div class="card"><h3>Sans matériel</h3><p>${esc(e.sans)}</p></div>`:''}<h3>Matériel</h3>${e.materiel.length?`<div class="mats">${many(e.materiel,m=>`<div>${['haltères','barre'].includes(m)?'':`<img src="boutique/${esc(m)}.jpg" alt="" onerror="this.remove()">`}<span>${esc(nomMat(m))}${m==='tapis'?' (confort)':''}</span></div>`)}</div>`:'<p>Aucun.</p>'}
 ${link('exercices','Tous les exercices')}</section>`
}

// ---------- Fin de séance ----------
const ressentis=[['bien','Bien'],['moyen','Moyen'],['dur','Difficile']]
let validee=null
function fin(ref){
 validee=null
 const l=lastSummary?.ref===ref?lastSummary:null
 return `<section class="fin">${lea('bravo','Léa, assise en tailleur, respire calmement')}<h1>Bravo${prenom()} <em>!</em></h1><p>${l&&l.elapsed>=1000?`Tu as bougé <b>${fmt(l.elapsed)}</b>. `:''}${esc(titreEtape(ref))}, c’est fait.</p><h2>Comment c’était ?</h2><div class="ressenti">${many(ressentis,([k,t],i)=>`<button onclick="noter('${ref}','${k}')"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><path d="${['M12 23q8 8 16 0','M12 25q8 4 16 0','M12 26h16'][i]}M14 15v2M26 15v2"/></svg>${t}</button>`)}</div><div id="suite"></div></section>`
}
function finJour(n){return fin('jour:'+n)}
function noter(ref,k){
 if(validee===ref)return;validee=ref
 const premiere=!U.journal.length&&!state.done.length&&!Object.keys(studioLog()).length
 const p=programmeDe(ref),i=p?p.etapes.indexOf(ref):-1,avant=p?p.etapes.map((r,j)=>etatEtape(p,j)):[]
 const l=lastSummary?.ref===ref?lastSummary:null
 U.journal.push({id:ref,at:Date.now(),ms:l?.elapsed||0,r:k})
 if(estJour(ref)){const n=numJour(ref);(state.gestes||={})[n]=Date.now();if(!state.done.includes(n)){state.done.push(n);compter('jour-fini',n,true)}save()}
 else{const s=studioLog();s[ref]=(s[ref]||0)+1;ecrire('mf-studio-done',s)}
 const c=checkpoints();delete c[estJour(ref)?numJour(ref):ref];ecrire(checkpointKey,c)
 compter('seance-fin',ref);if(p)compter('programme',p.id,true);saveU()
 document.querySelector('.ressenti').innerHTML='<p>Merci, c’est noté.</p>'
 const j=i>=0?p.etapes.findIndex((r,j)=>j>i&&etatEtape(p,j)==='encours'):-1
 const ouvre=j>=0&&avant[j]!=='encours'
 const fini=p&&programmeFini(p)&&avant[i]!=='fait'
 if(fini)compter('programme-fini',p.id,true)
 let h=''
 if(i>=0)h+=`<ol class="chemin deblocage">${noeud(p,i,'fait')}${j>=0?noeud(p,j,'encours'):i+1<p.etapes.length?noeud(p,i+1):''}</ol>`
 if(fini)h+=btn('termine/'+p.id,'Voir mon bilan '+symbol('next'))
 else if(j>=0)h+=`<p class="centre">${ouvre?'L’étape suivante est ouverte.':'La suite est prête.'}</p>${btn(lienSeance(p.etapes[j]),'Enchaîner '+symbol('next'))}`
 if(numLibre(ref))compter('jour-fini',numLibre(ref),true)
 if(estJour(ref)&&numJour(ref)%7===0)h+=link('etape/'+numJour(ref)/7,'Mes repères de la semaine','Cinq observations à cocher')
 h+=btn('accueil','C’est tout pour aujourd’hui','ghost')
 // Installation et compte : seulement une fois la première séance terminée.
 if(premiere)h+=cartesApresSeance()
 else h+=packDoux(ref)
 const z=$('#suite');z.innerHTML=h;insecables(z);z.scrollIntoView({behavior:calme()?'instant':'smooth',block:'start'})
 if(!calme()){const a=z.querySelector('.deblocage'),n=a?.children[1];a?.classList.add('anime');if(ouvre&&n)n.classList.add('ouvre')}
}
function packDoux(ref){
 if(estJour(ref))return ''
 const s=catalogue[ref],manque=[...Object.keys(s.options),...s.avec].filter(m=>!U.materiel.includes(m))
 const k=boutique.packs.find(k=>k.visible!==false&&k.programmes.includes(programmeDe(ref)?.id)&&k.materiel.some(m=>manque.includes(m)))
 if(!k||U.packVu[k.id])return ''
 U.packVu[k.id]=1;saveU()
 return `<p class="muted centre petit">Cette séance existe aussi avec : ${esc(mots(manque.filter(m=>k.materiel.includes(m))).toLowerCase())}. <a href="#pack/${k.id}">Voir le ${esc(k.nom)}</a></p>`
}
function cartesApresSeance(){
 let h=''
 if(comptes&&!compte)h+=`<div class="card"><h3>Garder ta progression</h3><p>Avec un compte, tu la retrouves sur tous tes appareils. C’est le même que sur moveform.fr.</p>${btn('compte','Créer mon compte','ghost')}</div>`
 return h+carteInstaller()
}
function bilanProgramme(id){
 const p=programme(id);if(!p)return programmes()
 const l=U.journal.filter(x=>p.etapes.includes(x.id)),s=suggestion(p)
 return `<section class="fin">${lea('bravo','Léa, assise en tailleur, respire calmement')}<h1>${esc(p.titre)}, <em>terminé.</em></h1><div class="badge gagne">${symbol('check',26)}<b>${esc(p.titre)}</b></div><div class="chiffres"><div><b>${faites(p)}</b>étapes validées</div><div><b>${l.length||faites(p)}</b>séances</div><div><b>${minutesDe(l)}</b>minutes</div></div>${p.id==='decouverte'?'<p>Une semaine complète, chez toi. Prends un instant pour sentir ce qui a changé.</p>'+link('mesures','Reprendre mes mesures'):''}${s?`<h2>Et maintenant ?</h2>${carteProgramme(s)}`:''}${btn('accueil','Retour à l’accueil','ghost')}</section>`
}

// ---------- Progression ----------
let moisVu=0
function calendrier(){
 const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+moisVu)
 const s=joursActifs(),debut=(d.getDay()+6)%7,nb=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),auj=jourLocal()
 return `<div class="row"><button class="rond" aria-label="Mois précédent" onclick="moisVu--;$('#cal').innerHTML=calendrier()">${symbol('back')}</button><h3>${d.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}</h3><button class="rond" aria-label="Mois suivant" ${moisVu>=0?'disabled':''} onclick="moisVu++;$('#cal').innerHTML=calendrier()">${symbol('next')}</button></div><div class="cal">${many([...'LMMJVSD'],x=>`<b>${x}</b>`)}${'<span></span>'.repeat(debut)}${many(Array.from({length:nb},(_,i)=>i+1),n=>{const k=jourLocal(new Date(d.getFullYear(),d.getMonth(),n)),a=s.has(k);return `<span class="${a?'actif':''} ${k===auj?'auj':''}" ${a?`aria-label="${n}, séance faite"`:''}>${n}</span>`})}</div>`
}
function progression(){
 const w=semaine()
 return `<section><h1>Ta <em>progression</em></h1><div class="chiffres"><div><b>${minutesDe(w)}</b>minutes cette semaine</div><div><b>${totalSeances()}</b>séances terminées</div><div><b>${serie()}</b>jours de suite</div></div><div class="card" id="cal">${calendrier()}</div>
 <h2>Tes repères</h2><div class="badges">${many(badges(),([t,ok])=>`<div class="badge ${ok?'gagne':''}">${symbol(ok?'check':'lock',22)}<b>${esc(t)}</b><small>${ok?'Obtenu':'À venir'}</small></div>`)}</div>
 <h2>Tes programmes</h2>${many(B.programmes,p=>`<a class="fine" href="#programme/${p.id}"><span class="row"><b>${esc(p.titre)}</b><span>${faites(p)} / ${p.etapes.length}</span></span><span class="bar"><span style="width:${100*faites(p)/p.etapes.length}%"></span></span></a>`)}
 ${link('suivi28','Carnet Mobilité 28','Les 28 cases, tes notes, tes étapes')}${link('mesures','Mesure ta mobilité','Compare-toi seulement à toi')}</section>`
}

// ---------- Boutique ----------
const prixPack=(k,t)=>{const v=k.variantes.find(v=>String(v.id)===String(t));return v?.prix??k.prix}
function boutiquePage(){
 return `<section><img class="lea pose-salon" src="lea/salon.jpg" alt="Accessoires de Pilates rangés dans un panier, au salon"><h1>La <em>boutique</em></h1><p>Aucun accessoire n’est nécessaire pour suivre tes séances. Ceux-ci les prolongent.</p><div class="packs">${many(boutique.packs.filter(k=>k.visible!==false),k=>`<a class="pack" href="#pack/${k.id}"><img src="${esc(k.image)}" alt="${esc(k.nom)}" loading="lazy"><div><h3>${esc(k.nom)}</h3><p class="petit muted">${esc(k.materiel.map(nomMat).join(', '))}${k.pdf?', programme PDF':''}</p><b class="prix">${euros(k.prix)}</b></div></a>`)}</div><ul class="conditions">${many(conditions,c=>`<li>${symbol('check',18)}${c}</li>`)}</ul><a class="link" href="https://moveform.fr"><span>Aller sur moveform.fr<span class="muted">La boutique en ligne</span></span><i>→</i></a></section>`
}
function pack(id){
 const k=boutique.packs.find(x=>x.id===id&&x.visible!==false);if(!k)return boutiquePage()
 const f=k.prix>=LIVRAISON,tailles=k.variantes.filter(v=>v.taille)
 return `<section class="fiche-pack"><img class="photo" src="${esc(k.image)}" alt="${esc(k.nom)}"><h1>${esc(k.nom)}</h1><b class="prix grand">${euros(k.prix)}</b><p>${phrasePack(k)}</p>
 <h2>Ce qu’il y a dedans</h2><div class="liste">${many(k.materiel,m=>`<div class="exo"><span class="vig"><img src="boutique/${esc(m)}.jpg" alt="" onerror="this.remove()"></span><span><b>${esc(nomMat(m))}</b></span><i class="ok">${symbol('check',16)}</i></div>`)}${k.pdf?`<div class="exo"><span class="vig repos">PDF</span><span><b>Programme Mobilité 28</b><small>Envoyé par e-mail après la commande</small></span><i class="ok">${symbol('check',16)}</i></div>`:''}</div>
 ${tailles.length>1?`<label>Taille des chaussettes<select id="taille">${many(tailles,v=>`<option value="${v.id}" ${v.dispo===false?'disabled':''}>${esc(v.taille)}${v.dispo===false?' · indisponible':''}</option>`)}</select></label>`:''}
 <div class="livre">${symbol('camion',26)}<span><b>${f?'Livraison offerte sur ce pack':'Livraison 7,99 €, offerte dès 65 €'}</b><small>Préparé à la commande, délai moyen de 8 jours ouvrés</small></span></div>
 <button class="btn" ${k.variantes.every(v=>v.dispo===false)?'disabled':''} onclick="ajouter('${k.id}',$('#taille')?.value)">Ajouter au panier <span class="btn-prix">${euros(k.prix)}</span></button>
 <ul class="conditions">${many(conditions.slice(2),c=>`<li>${symbol('check',18)}${c}</li>`)}</ul>${many(k.programmes.map(programme).filter(Boolean),p=>link('programme/'+p.id,'Voir le programme '+esc(p.titre)))}</section>`
}
const panier=()=>lire('mf-panier',[]).filter(l=>boutique.packs.some(k=>k.id===l.id&&k.variantes.some(v=>String(v.id)===l.v)))
function majPanier(l){ecrire('mf-panier',l);bouton()}
function bouton(){const n=panier().reduce((t,l)=>t+l.q,0),b=$('#panier');b.innerHTML=symbol('sac',21)+(n?`<i>${n}</i>`:'');b.setAttribute('aria-label','Ton panier, '+n+' article'+(n>1?'s':''))}
function ajouter(id,v){
 const k=boutique.packs.find(x=>x.id===id),l=panier();v=String(v||k.variantes.find(v=>v.dispo!==false)?.id||k.variantes[0].id)
 const x=l.find(x=>x.v===v);x?x.q++:l.push({id,v,q:1});majPanier(l);compter('ajout-panier',id);ouvrirPanier()
}
function quantite(v,d){majPanier(panier().map(x=>x.v===v?{...x,q:x.q+d}:x).filter(x=>x.q>0&&x.q<10));ouvrirPanier()}
function ouvrirPanier(){
 const l=panier(),total=l.reduce((t,x)=>t+x.q*prixPack(boutique.packs.find(k=>k.id===x.id),x.v),0),f=total>=LIVRAISON
 const dedans=new Set(l.flatMap(x=>boutique.packs.find(k=>k.id===x.id).materiel)),flex=boutique.packs.find(k=>k.id==='flexoring'&&k.visible!==false&&!dedans.has('flexoring'))
 dialog.className='panier';dialog.innerHTML=`<div class="row"><h2>Ton panier <span class="nb">${l.reduce((t,x)=>t+x.q,0)}</span></h2><button class="rond" aria-label="Fermer" onclick="dialog.close()">${symbol('close')}</button></div>${l.length?`
 <div class="livre"><span>${symbol('camion',26)}</span><span><b>${f?'Livraison offerte':'Plus que '+euros(LIVRAISON-total)+' pour la livraison offerte'}</b><span class="bar"><span style="width:${Math.min(100,total/LIVRAISON*100)}%"></span></span></span></div>
 ${many(l,x=>{const k=boutique.packs.find(k=>k.id===x.id),v=k.variantes.find(v=>String(v.id)===x.v);return `<div class="ligne"><img src="${esc(k.image)}" alt=""><div><h3>${esc(k.nom)}</h3>${v.taille?`<small>Taille ${esc(v.taille)}</small>`:''}<b class="prix">${euros(prixPack(k,x.v))}</b><div class="row"><span class="qte"><button aria-label="Retirer un" onclick="quantite('${x.v}',-1)">−</button>${x.q}<button aria-label="Ajouter un" onclick="quantite('${x.v}',1)">+</button></span><button aria-label="Supprimer ${esc(k.nom)}" onclick="quantite('${x.v}',-99)">${symbol('poubelle')}</button></div></div></div>`})}
 ${flex?`<div class="ligne creme"><img src="${esc(flex.image)}" alt=""><div><h3>${esc(flex.nom)}</h3><b class="prix">${euros(flex.prix)}</b></div><button class="rond terre" aria-label="Ajouter le Flexoring" onclick="ajouter('flexoring')">+</button></div>`:''}
 <p class="row"><span>Sous-total</span><b>${euros(total)}</b></p><p class="row"><span>Livraison</span><b>${f?'Offerte':euros(FRAIS)}</b></p>
 <a class="btn" href="https://moveform.fr/cart/${l.map(x=>x.v+':'+x.q).join(',')}?attributes%5Bsource%5D=application" onclick="compter('clic-boutique','commande')">Passer commande ${symbol('next')}</a><p class="petit muted centre">Tu termines ta commande sur moveform.fr. Paiement sécurisé, retours sous 14 jours.</p>`:`<p>Ton panier est vide.</p><a class="btn ghost" href="#boutique" onclick="dialog.close()">Voir les packs</a>`}`
 if(!dialog.open)dialog.showModal();dialog.onclose=()=>{dialog.className='';dialog.onclose=null}
}

// ---------- Profil ----------
function profil(){
 const sel=(cle,t,o)=>`<label>${t}<select onchange="U.${cle}=${cle==='temps'?'+':''}this.value;saveU()"><option value="">Non précisé</option>${many(o,([v,x])=>`<option value="${esc(v)}" ${String(U[cle])===String(v)?'selected':''}>${esc(x)}</option>`)}</select></label>`
 const puces=(cle,l)=>`<div class="gears">${many(l,([v,x])=>`<button aria-pressed="${U[cle].includes(v)}" onclick="basculer('${cle}','${v}',this)">${esc(x)}</button>`)}</div>`
 return `<section><h1>Ton <em>profil</em></h1>
 ${comptes?compte?`<div class="card"><small>Connecté</small><h3>${esc(compte.email)}</h3><p>Ta progression est sauvegardée sur ton compte.</p>${droits.length?`<p>Programmes compris : ${esc(droits.map(d=>programme(d)?.titre).filter(Boolean).join(', '))}</p>`:''}</div>`:`<div class="card"><h3>Un seul compte</h3><p>Le même que sur moveform.fr. Il sauvegarde ta progression et ouvre les programmes de tes packs.</p>${btn('compte','Me connecter')}</div>`:''}
 <label>Ton prénom<input autocomplete="given-name" maxlength="30" value="${esc(U.prenom)}" oninput="U.prenom=this.value.trim();saveU()"></label>
 ${sel('objectif','Ton objectif',Object.entries(objectifs).map(([k,v])=>[k,v[0]]))}${sel('niveau','Ton niveau',['débutant','intermédiaire','avancé'].map(x=>[x,x]))}${sel('temps','Ton temps par jour',[5,10,20].map(x=>[x,x+' minutes']))}
 <h3>Ton matériel</h3>${puces('materiel',['tapis','anneau','bandes','flexoring','rouleau','balle','sangle','roue','kettlebell','haltères'].map(m=>[m,nomMat(m)]))}
 <h3>Zones à ménager</h3><p class="petit muted">Reste sur ce téléphone.</p>${puces('zones',zonesCorps.map(z=>[z,z]))}
 <h3>Ton rappel</h3><p class="petit muted">Un seul par jour, à ton heure, dans l’agenda de ton téléphone.</p><div class="deux"><label>Heure<input type="time" value="${esc(U.rappel||'18:00')}" onchange="U.rappel=this.value;saveU()"></label><button class="btn ghost" onclick="rappel()">Ajouter à mon agenda</button></div>
 <h3>Plus</h3>${link('horsligne','Téléchargements','Tes séances sans connexion')}${comptes&&compte?link('commandes','Mes commandes'):`<a class="link" href="https://account.moveform.fr" onclick="compter('clic-boutique','commandes')"><span>Mes commandes<span class="muted">Sur moveform.fr</span></span><i>→</i></a>`}
 <a class="link" href="https://moveform.fr"><span>Aller sur moveform.fr<span class="muted">La boutique en ligne</span></span><i>→</i></a>
 ${installee()?'':`<button class="link" onclick="installer()"><span>Installer l’application</span><i>→</i></button>`}
 <button class="link" onclick="voiceMenu()"><span>La voix de Léa</span><i>→</i></button>${link('securite','Méthode et sécurité')}${link('confidentialite','Tes données')}<a class="link" href="mailto:moveform.commercial85@outlook.com"><span>Aide et contact<span class="muted">moveform.commercial85@outlook.com</span></span><i>→</i></a>
 ${compte?'<button class="link" onclick="deconnexion()"><span>Me déconnecter</span></button>':''}<p class="petit muted">MOVEFORM propose un entretien général. L’application ne remplace pas un avis médical.</p></section>`
}
function basculer(cle,v,b){const i=U[cle].indexOf(v);i<0?U[cle].push(v):U[cle].splice(i,1);b.setAttribute('aria-pressed',i<0);saveU()}
function telecharger(nom,texte,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([texte],{type}));a.download=nom;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
function rappel(){
 const [h,m]=(U.rappel||'18:00').split(':'),d=new Date(),z=n=>String(n).padStart(2,'0')
 const textes=['5 minutes pour ton dos, quand tu es prêt.','Un moment pour toi, si tu en as envie.','Léa t’attend, à ton rythme.','Respire, étire-toi, c’est déjà bien.','Quelques gestes doux avant la suite ?','Une petite pause pour tes hanches ?','On reprend quand tu veux.']
 const j=['SU','MO','TU','WE','TH','FR','SA']
 const ev=textes.map((t,i)=>{const x=new Date(d);x.setDate(x.getDate()+i+1);const s=`${x.getFullYear()}${z(x.getMonth()+1)}${z(x.getDate())}T${h}${m}00`
  return ['BEGIN:VEVENT','UID:moveform-'+j[x.getDay()]+'@moveform.fr','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART:'+s,'DURATION:PT10M','RRULE:FREQ=WEEKLY;BYDAY='+j[x.getDay()],'SUMMARY:'+t.replace(/,/g,'\\,'),'URL:'+location.origin+'/','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:MOVEFORM','TRIGGER:PT0M','END:VALARM','END:VEVENT'].join('\r\n')})
 telecharger('rappel-moveform.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MOVEFORM//FR',...ev,'END:VCALENDAR',''].join('\r\n'),'text/calendar')
}
function confidentialite(){
 return `<section><h1>Tes <em>données</em></h1><div class="card"><p>Sans compte, tout reste sur cet appareil : réponses, séances, mesures et notes.</p><p>Avec un compte, ta progression, tes badges et tes réglages sont sauvegardés sur nos serveurs, liés à ton e-mail. Tes zones à ménager et tes notes libres ne quittent jamais ton téléphone.</p><p>Nous comptons des totaux anonymes, par exemple « jour 1 terminé », sans identifiant.</p></div>
 <label class="choice"><input type="checkbox" ${U.sansStats?'':'checked'} onchange="U.sansStats=!this.checked;saveU()"><span><b>Participer aux totaux anonymes</b></span></label>
 <button class="btn ghost" onclick="exporter()">Exporter mes données</button><label class="btn ghost">Restaurer une sauvegarde<input type="file" accept="application/json,.json" hidden onchange="restaurer(this.files[0])"></label><button class="btn danger" onclick="demanderSuppression()">${compte?'Supprimer mon compte et mes données':'Supprimer mes données'}</button><p class="petit muted">L’application ne remplace pas un avis médical.</p></section>`
}
function exporter(){telecharger('moveform-suivi.json',JSON.stringify({...aEnvoyer(),state,suivi:U},null,2),'application/json')}
async function restaurer(f){
 try{
  let d=JSON.parse(await f.text());if(Array.isArray(d.done))d={state:d}
  if(!Array.isArray(d.state?.done))throw 0
  const l=x=>Array.isArray(x)?x:[]
  d.state.done=d.state.done.filter(n=>Number.isInteger(n)&&n>0&&n<29);if(d.suivi)for(const k of ['journal','materiel','zones'])d.suivi[k]=l(d.suivi[k])
  fusionner(d);state.notes={...(d.state.notes||{}),...state.notes};ecrire(key,state);synchroniser();popup('<h3>C’est retrouvé.</h3><p>Ta progression a été ajoutée à celle de cet appareil.</p>')
 }catch{popup('<h3>Fichier non reconnu</h3><p>Choisis un fichier exporté depuis MOVEFORM.</p>')}
}
function demanderSuppression(){popup(`<h3>Tout supprimer ?</h3><p>Ta progression, tes réglages et tes notes seront effacés${compte?' de cet appareil et de ton compte MOVEFORM. Tes commandes restent dans ton compte moveform.fr':' de cet appareil'}. C’est définitif.</p><button class="btn danger" onclick="supprimer()">Supprimer définitivement</button>`,'Garder mes données')}
async function vider(){
 pret=false;clearTimeout(attente)
 for(const k of Object.keys(localStorage))if(/^(mf-|moveform\.)/.test(k))localStorage.removeItem(k)
 try{await caches.delete('moveform-hors-ligne')}catch{}
}
async function supprimer(){
 if(compte)try{await api('moi',{method:'DELETE'})}catch{popup('<h3>Suppression impossible</h3><p>Vérifie ta connexion et réessaie. Rien n’a été effacé.</p>');return}
 await vider();location.href='./'
}
async function deconnexion(){
 try{await envoyer();await vider();localStorage.setItem('mf-welcome','seen');location.href='/api/deconnexion'}
 catch{popup('<h3>Pas de connexion</h3><p>Ta progression doit d’abord être sauvegardée. Réessaie en ligne.</p>')}
}
function comptePage(){
 if(compte)return profil()
 if(!comptes)return `<section>${lea('bienvenue')}<h1>Ton <em>compte</em></h1><p>La connexion n’est pas disponible pour le moment. Ta progression est gardée sur cet appareil.</p>${btn('confidentialite','Exporter ma progression','ghost')}</section>`
 return `<section>${lea('bienvenue','Léa te salue')}<h1>Un seul <em>compte</em></h1><p>Le même que sur moveform.fr. Tu reçois un code par e-mail, sans mot de passe à retenir.</p><ul class="conditions"><li>${symbol('check',18)}Ta progression sur tous tes appareils</li><li>${symbol('check',18)}Les programmes de tes packs, ouverts avec ton e-mail d’achat</li><li>${symbol('check',18)}Tes commandes au même endroit</li></ul><label class="choice"><input id="accord" type="checkbox"><span>J’accepte que ma progression et mes réglages soient sauvegardés sur mon compte. <a href="#confidentialite">En savoir plus</a></span></label><button class="btn" onclick="$('#accord').checked?location.href='/api/connexion':$('#accord').focus()">Me connecter</button><p class="petit muted">Coche la case pour continuer. Tu peux tout supprimer quand tu veux.</p></section>`
}
function commandes(){
 const l=compte?.commandes||[]
 return `<section><h1>Tes <em>commandes</em></h1>${l.length?many(l,c=>`<div class="card"><div class="row"><h3>${esc(c.nom)}</h3><b>${euros(c.total)}</b></div><p class="muted">${new Date(c.date).toLocaleDateString('fr-FR',{dateStyle:'long'})}${c.annule?' · Annulée':''}</p><p>${esc((c.articles||[]).join(', '))}</p></div>`):'<p>Aucune commande avec cet e-mail pour le moment.</p>'}<a class="link" href="https://account.moveform.fr"><span>Suivi et factures sur moveform.fr</span><i>→</i></a></section>`
}

// ---------- Hors ligne et installation ----------
const fichiersDe=p=>{
 const l=new Set(['lea/'+p.lea+'.jpg']),pousser=f=>{if(f)for(const u of [f.photo,f.video])if(u)l.add(u)}
 for(const r of p.etapes)if(etapePrete(r)&&etapeOuverte(r)){
  if(estJour(r)&&P.days[numJour(r)-1].exercises.length)plan(P.days[numJour(r)-1]).forEach(e=>pousser(fiche(e)))
  else{const s=catalogue[estJour(r)?'j'+numJour(r):r];s.blocs.forEach(b=>pousser(B.exercices[b.ex]));Object.values(s.options).forEach(o=>Object.values(o).forEach(x=>pousser(B.exercices[x])))}
 }
 return [...l]
}
function horsligne(){
 const f=lire('mf-hors-ligne',[])
 return `<section><h1>Tes <em>téléchargements</em></h1><p>Prends tes séances avec toi, même sans réseau. De préférence en wifi.</p>${many(B.programmes.filter(p=>p.etapes.some(r=>etapePrete(r)&&etapeOuverte(r))),p=>`<div class="card row"><span><b>${esc(p.titre)}</b><br><small id="hl-${p.id}">${f.includes(p.id)?'Disponible hors ligne':'Pas encore téléchargé'}</small></span><button class="btn ghost court" onclick="prendre('${p.id}',this)">${f.includes(p.id)?'Actualiser':'Télécharger'}</button></div>`)}${f.length?'<button class="link" onclick="libererHL()"><span>Libérer l’espace</span></button>':''}</section>`
}
async function prendre(id,b){
 const l=fichiersDe(programme(id)),t=$('#hl-'+id);b.disabled=true
 try{
  const c=await caches.open('moveform-hors-ligne');let n=0
  for(const u of l){if(!await c.match(u)){const r=await fetch(u);if(!r.ok)throw 0;await c.put(u,r)}t.textContent=Math.round(++n/l.length*100)+' %'}
  ecrire('mf-hors-ligne',[...new Set([...lire('mf-hors-ligne',[]),id])]);t.textContent='Disponible hors ligne'
 }catch{t.textContent='Téléchargement interrompu. Réessaie avec du réseau.'}
 b.disabled=false
}
async function libererHL(){await caches.delete('moveform-hors-ligne');localStorage.removeItem('mf-hors-ligne');render()}
let invite=null
addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e})
const installee=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
const iOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
function carteInstaller(){
 if(installee()||!(invite||iOS()))return ''
 return `<div class="card installe"><img src="192.png" alt=""><div><h3>MOVEFORM sur ton écran d’accueil</h3><p>Pour retrouver Léa en un geste.</p><button class="btn ghost" onclick="installer()">Installer</button></div></div>`
}
async function installer(){
 if(invite){invite.prompt();await invite.userChoice;invite=null;return}
 popup(iOS()?`<h3>Installer sur iPhone</h3><ol class="pas"><li>Ouvre cette page dans Safari.</li><li>Touche le bouton Partager.</li><li>Choisis « Sur l’écran d’accueil ».</li></ol><p class="muted">${compte?'Reconnecte-toi une fois dans l’application installée : ta progression t’y attend.':'L’application installée démarre avec un espace vide. '+(comptes?'Crée ton compte avant, pour retrouver ta progression.':'Exporte ta progression depuis « Tes données », puis restaure-la dedans.')}</p>`:'<h3>Installer MOVEFORM</h3><p>Dans le menu de ton navigateur, choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».</p>')
}
