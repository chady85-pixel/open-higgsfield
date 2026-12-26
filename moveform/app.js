// Écrans d'origine conservés (fiche du jour, carnet, mesures, étapes, méthode) et navigation.
const pct=n=>Math.round(n*100/28)
const current=()=>P.days.find(d=>!state.done.includes(d.n))?.n||28
const para=t=>t?'<p>'+t+'</p>':''
const link=(to,text,sub='')=>`<a class="link" href="#${to}"><span>${text}<span class="muted">${sub}</span></span><i>→</i></a>`
const btn=(to,title,style='')=>`<a class="btn ${style}" href="#${to}">${title}</a>`
const section=(body,cl='')=>`<section class="${cl}">${body}</section>`
const paper=body=>section(body)
const head=(title,label='Mobilité 28')=>section(`<p class="sur">${label}</p><h1>${title}</h1>`,'entete')
const card=body=>'<div class="card">'+body+'</div>'
const visual=(files,alt)=>`<div class="visual ${fondNoir(files[0])}">${many(files,(f,i)=>`<img src="${f}" alt="${esc(alt)}${files.length>1?' · position '+(i+1):''}" loading="lazy">`)}</div>`
const fold=(title,body)=>`<button class="link" aria-expanded="false" onclick="expand(this)"><span>${title}</span><i>+</i></button><div hidden>${body}</div>`
function expand(b){const open=b.nextElementSibling.hidden;b.nextElementSibling.hidden=!open;b.setAttribute('aria-expanded',open);b.lastElementChild.textContent=open?'−':'+'}
const bar=(n=Math.max(0,...state.done),global=true)=>`<div class="row"><div><b>${global?'Ta progression':'JOUR '+n+' SUR 28'}</b>${global?`<div class="muted">${state.done.length} jours cochés · ${Object.keys(state.signed).length} / 4 étapes validées</div>`:''}</div><span class="metric">${pct(n)} %</span></div><div class="bar" role="progressbar" aria-label="Progression" aria-valuenow="${pct(n)}"><div style="width:${pct(n)}%"></div></div>`
function popup(html,fermer='Fermer'){dialog.className='';dialog.innerHTML=html+`<button class="btn ghost" onclick="dialog.close()">${fermer}</button>`;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function definition(){
 return head("C'est quoi, la <em>mobilité ?</em>")+paper(`<p>La mobilité, c'est la capacité d'amener une articulation dans toute son amplitude de mouvement, activement — par ta propre force, avec contrôle, du début à la fin du geste. Pas d'élan, pas d'aide extérieure : c'est toi qui vas dans l'amplitude, et c'est toi qui la tiens.</p><h2>Mobilité ou souplesse ? Ce n'est pas la même chose</h2><p>La souplesse, c'est un allongement passif : quelqu'un te pousse, ou tu te laisses aller dans une position. La mobilité, c'est cette même amplitude atteinte par ta propre force — et donc contrôlée, utilisable dans tes mouvements de tous les jours. C'est pour cela que ce programme associe toujours les deux : ouvrir l'amplitude, puis apprendre à la contrôler et à y produire de la force, en fin d'amplitude comprise.</p><h3>Les 6 zones du programme</h3><p>Le programme travaille six zones. Pour chacune, voici ce qu'elle fait dans tes mouvements — c'est ce travail-là que chaque fiche du jour te nomme, exercice par exercice :</p>`+many(P.zones,([title,t])=>fold(title,para(t)))+card(`<h3>Et pour la voir progresser</h3><p>Tu mesures au Jour 1 (page « Mesure ta mobilité »), tu valides une étape à la fin de chaque semaine, et tu remesures au Jour 28. Ni promesse, ni examen : tes propres repères, dans le même tableau.</p>`)+btn('securite','La méthode et la sécurité'))
}
const warning="Ce programme est un programme d'entretien général. Il ne remplace pas un suivi médical. En cas de douleur persistante, consulte un professionnel de santé."
const safety=()=>`<h3>Jamais dans la douleur</h3>${para(P.method[4])}<b>Sécurité — à lire avant le Jour 1</b>${many(P.safety,para)}`
function method(){
 return head('Comment ça <em>marche</em>')+paper(card(safety())+para(P.method[0])+`<div class="timing"><div></div><div></div><div></div></div><b>5 min · Ouverture articulaire</b><p>Des rotations lentes et contrôlées, de la nuque aux chevilles.</p><b>9 min · Bloc du jour</b><p>Les exercices de la fiche du jour, en circuit chronométré, lentement.</p><b>1 min · Respiration</b><p>Respiration abdominale, pour fermer la séance calmement.</p>`+many(P.method.slice(1,4),para)+fold('Les référentiels derrière ce programme',many(P.refs,para))+para(warning)+btn('accueil','Voir la séance du jour'))
}
const levels=d=>many(d.levels,(t,i)=>para('<b>'+(d.n===28?'À retenir':'Niveau '+(i+1))+' · </b>'+t))
const tools=d=>many(d.tools,t=>para('<b>Avec ton accessoire — </b>'+t))
function mark(n,on=true){
 if(on&&!accessible('jour:'+n))return
 state.done=state.done.filter(x=>x!==n);(state.gestes||={})[n]=on?Date.now():-Date.now()
 if(on)state.done.push(n)
 else if(n%7===0)delete state.signed[n/7]
 if(on)compter('jour-fini',n,true)
 save();render()
}
function detail(n){
 const d=P.days[n-1],s=!d.exercises.length&&catalogue['j'+n],fait=state.done.includes(n)
 return `<section>${lea('mobilite')}<p class="sur">Jour ${n} sur 28</p><h1>${d.title}</h1><p class="faits">${symbol('time',17)} ${minutesEtape('jour:'+n)} min <i></i> Une chaise et un mur${n>=8&&n<22?', une marche basse':''}</p>
 ${checkpoints()[n]?btn('reprendre/'+n,'Reprendre ma séance')+btn('seance/'+n,'Repartir du début','ghost'):btn('seance/'+n,(fait?'Refaire':'Commencer')+' '+symbol('next'))}
 ${para(s?'':d.intro)}
 <h2>Les exercices</h2><div class="liste">${s?many(s.blocs,b=>ligneExo(b.ex)):ligneExo('ouverture','5 min')+many(d.exercises,e=>{const f=parNom[e.name];return f?ligneExo(f.id,e.dose.replace(/ \(esprit.*\)/,'')):''})}</div>
 ${d.levels.length?card('<h3>Deux niveaux</h3>'+levels(d)):''}${d.tools.length&&!s?fold('Avec tes accessoires',tools(d)):''}${para(s?'':d.end)}
 <button class="btn ghost" onclick="lastSummary=null;location.hash='fin/${n}'">${fait?'✓ Terminé · noter une nouvelle fois':'J’ai terminé'}</button>
 ${[1,28].includes(n)?link('mesures','Mesure ta mobilité · Jour '+n):''}${n%7?'':link('etape/'+n/7,'Étape '+n/7,'Tes repères de la semaine')}${link('securite','Méthode et sécurité')}</section>`
}
function after(){
 return head('Et après les <em>28 jours ?</em>')+paper(many(P.after,para)+btn('programmes','Choisir une séance')+'<button class="btn ghost" onclick="askReset()">Recommencer un cycle</button>'+para(warning))
}
function askReset(){popup('<h3>Recommencer au Jour 1 ?</h3><p>Cette action efface les journées, critères, validations, mesures et ressentis de ce cycle.</p><button class="btn ghost" onclick="exporter()">Exporter avant de continuer</button><button class="btn" onclick="resetCycle()">Effacer et recommencer</button>')}
function resetCycle(){state={...initial(),remise:Date.now()};save();dialog.close();location.hash='accueil'}
function note(i){return `<label>Après la semaine ${i} — Étape ${i} :<textarea rows="3" oninput="state.notes[${i}]=this.value;save()">${esc(state.notes[i])}</textarea></label>`}
function mapView(){
 return head('28 jours, un <em>parcours</em>','Carnet Mobilité 28')+section(bar())+paper(`<p>Coche chaque jour terminé : les 28 cases forment un parcours, semaine après semaine. Les cases vertes sont tes 4 jalons — aux Jours 7, 14, 21 et 28, la page Étape de la semaine t'attend, à valider avant de continuer. Un jour manqué ne casse rien. On reprend quand tu veux.</p>`+many(P.weeks,(w,k)=>{
 const i=k+1
 return `<h3>Semaine ${i} — ${w.name}</h3><div class="map">`+many(P.days.slice(k*7,i*7),({n})=>`<label class="${current()===n?'today':''}">J${n}<input aria-label="Jour ${n} terminé" type="checkbox" ${accessible('jour:'+n)?'':'disabled'} ${state.done.includes(n)?'checked':''} onchange="toggleDay(this,${n})">${n%7?'':'ÉTAPE '+i}</label>`)+`</div>${link('etape/'+i,'Étape '+i,state.signed[i]?'✓ Validée le '+dateFR(state.signed[i].date):'À valider')}<br>${note(i)}<br>`
 })+link('mesures','Comparer mes mesures')+link('suite','Et après les 28 jours ?')+'<button class="btn ghost" onclick="exporter()">Exporter mon suivi</button>')
}
function toggleDay(b,n){
 if(!b.checked&&state.signed[n/7]){
 b.checked=true;popup(`<p>Décocher J${n} retire la validation de cette étape. Les observations sont conservées.</p><button class="btn" onclick="dialog.close();mark(${n},false)">Confirmer</button>`);return
 }
 const y=scrollY;mark(n,b.checked);scrollTo({top:y,behavior:'instant'})
}
const dateFR=s=>s.split('-').reverse().join('/')
function field(id,label,type='number'){
 const v=esc(state.fields[id])
 const attrs=`id="${id}" oninput="updateField(this)"`
 return `<label>${label}`+(type==='select'?`<select ${attrs}>${many(['','Haut','Milieu','Bas du dos'],o=>`<option value="${o}" ${v===o?'selected':''}>${o||'—'}</option>`)}</select>`:`<input ${attrs} type="${type==='int'?'number':type}" ${type==='int'||type==='number'?'min="0"':''} step="${type==='int'||type==='date'?1:'any'}" value="${v}">`)+`</label>`
}
function updateField(el){
 el.setCustomValidity('')
 if(!el.validity.valid){el.setCustomValidity('Vérifie la valeur et l’unité.');el.reportValidity();return}
 state.fields[el.id]=el.value;save();diff()
}
function diff(){
 document.querySelectorAll('[data-diff]').forEach(el=>{
 const k=el.dataset.diff,a=state.fields[k+'a'],b=state.fields[k+'b']
 el.textContent='Écart · '+(a&&b?(b-a).toLocaleString('fr-FR',{maximumFractionDigits:10,signDisplay:'exceptZero'})+' '+el.dataset.unit:'—')
 })
}
function measure(){
 const inputs=[['Gauche','Droite'],['Temps','Appuis'],['Gauche','Droite'],['Appuis'],['Gauche','Droite']]
 return head('Jour 1, puis <em>Jour 28</em>','Mesure ta mobilité · Le test du programme')+paper(`<p>C'est le test du programme — celui que tu suis du premier au dernier jour. Le matin du Jour 1, avant ta première séance, fais ces cinq tests calmement et note tes relevés. Le Jour 28, tu refais exactement les mêmes tests, dans les mêmes conditions, et tu compares dans ce tableau. Entre les deux, chaque page Étape (Jours 7, 14, 21 et 28) te fait reprendre l'une de ces mesures pour voir où tu en es. Ce sont des repères personnels — pas une performance, pas un examen, et rien à « réussir ».</p><p class="muted">Enregistrement automatique. Écart = Jour 28 moins Jour 1.</p><div class="grid">`+many(P.tests,([t,c],i)=>card(`<h3>${t}</h3><p>${c}</p><div class="pair"><b>Jour 1</b><b>Jour 28</b></div>`+many(inputs[i],(label,j)=>{
 const unit=label==='Appuis'?'appuis':['cm','s','s','',''][i],k='m'+i+j
 return '<div class="measure">'+many(['a','b'],side=>field(k+side,label+(unit&&!['appuis'].includes(unit)?' ('+unit+')':''),i===4?'select':unit==='appuis'?'int':'number'))+'</div>'+(i<4?`<div class="muted" data-diff="${k}" data-unit="${unit}"></div>`:'')
 })))+`</div><h3>Comment lire tes relevés</h3><p>Compare uniquement avec toi-même, Jour 1 contre Jour 28. Un relevé qui bouge un peu, c'est déjà un chemin parcouru. Un relevé identique, c'est une information aussi : note ce que tu as ressenti pendant le programme à la page « Ton suivi ».</p>`+btn('suivi28','Ton carnet')+btn('accueil','Revenir au programme','ghost'))
}
function stage(i){
 const s=P.stages[i-1],sig=state.signed[i],ready=state.done.includes(i*7)
 return head('Étape <em>'+i+'</em>'+(sig?(i===4?' · Programme terminé':' franchie'):''),'Fin de semaine '+i+' · '+25*i+' % du programme')+paper(para(s.intro)+card(para(s.rule))+link('mesures','Mesure ta mobilité')+many(s.criteria,([title,desc],j)=>`<label class="choice"><input type="checkbox" ${state.checks[i+'-'+j]?'checked':''} onchange="state.checks['${i}-${j}']=this.checked;save()"><span><b>${title}</b><p>${desc}</p></span></label>`+(i===1&&j===2?'<div class="pair">'+field('g','Gauche (cm)')+field('d','Droite (cm)')+'</div>':''))+'<br>'+note(i)+card((sig?para('✓ Étape validée le '+dateFR(sig.date)+' · '+esc(sig.name)):'')+field('date'+i,'Étape validée le','date')+field('nom'+i,'Nom / signature','text')+'<p role="alert" id="err"></p>'+(ready?`<button class="btn" aria-pressed="${!!sig}" onclick="sign(${i})">Valider l’étape ${i}${i===4?' — programme terminé':''}</button>`:btn('programme/mobilite28','Terminer d’abord le jour '+7*i)))+(sig?para(s.next)+btn(i===4?'suite':'programme/mobilite28','Continuer'):'')+btn('suivi28','Carnet Mobilité 28','ghost'))
}
function sign(i){
 const date=$('#date'+i).value,name=$('#nom'+i).value.trim()
 if(!date||!name){$('#err').textContent='Renseigne la date et ton nom.';return}
 if(screen!=='etape'||day!==i||!state.done.includes(7*i))return
 state.signed[i]={date,name};save();render();scrollTo({top:document.body.scrollHeight,behavior:'instant'})
}
// Recherche de séances Mobilité 28, comme avant.
const categories=['Toutes les zones','Hanches','Appuis et genoux','Dos et épaules','Corps entier']
const groups=[1,2,3,4,1,2,4,1,2,3,2,1,2,4,2,1,3,2,2,4,4,1,2,3,2,4,4,4]
const outils=['Tout le matériel','Tapis','Bande élastique','Anneau','Flexoring','Rouleau','Chaussettes']
let filters=[0,0,0]
function selection(){
 const [z,t,g]=filters
 return many(P.days.filter(d=>(!z||groups[d.n-1]===z)&&(!t||(minutesEtape('jour:'+d.n)===15?1:2)===t)&&(!g||d.tools.join(' ').includes(outils[g].toUpperCase()))),d=>{
  const r='jour:'+d.n,ok=accessible(r)&&unlocked(d.n)
  return `<a class="exo ${ok?'':'ferme'}" href="#${ok?'jour/'+d.n:'programme/mobilite28'}">${vignette({photo:ANCIENNES_DEMOS?d.images[0]:'lea/mobilite.jpg'})}<span><b>${d.title}</b><small>Jour ${d.n} · ${minutesEtape(r)} min · ${state.done.includes(d.n)?'Terminée':ok?'Ouverte':jourPret(d.n)?'À débloquer':'Bientôt'}</small></span>${symbol(ok?'next':'lock',18)}</a>`
 })||'<p>Aucune séance pour ces filtres.</p>'
}
function library(){
 return `<section><h1>Trouver une <em>séance</em></h1><div class="filtres">${many([categories,['Toutes les durées','15 minutes','20 minutes'],outils],(v,i)=>`<label>${['Zone','Durée','Accessoire facultatif'][i]}<select onchange="filters[${i}]=+this.value;$('#results').innerHTML=selection()">${v.map((x,j)=>`<option value="${j}" ${j===filters[i]?'selected':''}>${x}</option>`).join('')}</select></label>`)}</div><div class="liste" id="results">${selection()}</div></section>`
}
const anciens={parcours:'programmes',jours:'programme/mobilite28',offres:'programmes',acces:'compte',outils:'boutique',carte:'progression',bienvenue:'bienvenue'}
const disciplines={yoga:'recuperation',pilates:'pilates',muscu:'force'}
const routes={bienvenue:welcome,debut,resultat,accueil,programmes,programme:chemin,termine:bilanProgramme,fiche:setupRoutine,bilan:fin,exercices,exercice,boutique:boutiquePage,pack,progression,profil,compte:comptePage,commandes,confidentialite,horsligne,biblio:library,jour:detail,definition,securite:method,suivi28:mapView,mesures:measure,etape:stage,suite:after,fin:finJour}
const nav=[['accueil','Aujourd’hui','M3 10 12 3l9 7v11h-7v-7h-4v7H3z'],['programmes','Programmes','M4 5h12a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h12'],['boutique','Boutique','M5 8h14l1 12H4zM9 8V6a3 3 0 0 1 6 0v2'],['progression','Progression','M5 20v-6m7 6V4m7 16V9'],['profil','Profil','M4 21a8 7 0 0 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0']]
const onglet={programme:'programmes',jour:'programmes',fiche:'programmes',exercices:'programmes',exercice:'programmes',biblio:'programmes',definition:'programmes',termine:'programmes',pack:'boutique',suivi28:'progression',mesures:'progression',etape:'progression',suite:'progression',compte:'profil',commandes:'profil',confidentialite:'profil',horsligne:'profil'}
function render(){
 if(timer)savePoint()
 stopTimer();if(dialog.open){dialog.onclose=null;dialog.close()}dialog.className='';finLecteur()
 let [path,id,gear]=location.hash.slice(1).split('/')
 if(path==='discipline'){path='programme';id=disciplines[id]||id}
 else if(anciens[path]){const [a,b]=anciens[path].split('/');path=a;id=b||id}
 day=+id
 const jourOk=Number.isInteger(day)&&day>=1&&day<=28&&unlocked(day)&&accessible('jour:'+day),s=Object.hasOwn(catalogue,id)?catalogue[id]:null
 const seOk=s&&routineUnlocked(id)&&accessible(id),point=path==='reprendre'?checkpoints()[id]:null
 let lancer=null
 if(!path&&!localStorage.getItem('mf-welcome'))path='bienvenue'
 // Une étape encore fermée renvoie à son chemin, jamais à une page vide.
 if(['jour','fin','seance'].includes(path)&&!jourOk){path=day>=1&&day<=28?'programme':'accueil';id='mobilite28'}
 else if(['fiche','bilan','entrainement'].includes(path)&&!seOk){id=s&&programmeDe(id)?.id;path=id?'programme':'programmes'}
 else if(path==='reprendre'){if(point&&(jourOk||seOk))lancer=[jourOk?day:id,point.gear,point];else path='accueil'}
 if(path==='seance')lancer=[day]
 if(path==='entrainement')lancer=[id,gear]
 if(path==='etape'&&(!Number.isInteger(day)||day<1||day>4||!unlocked(day*7)))path='progression'
 if(path==='debut'&&!(day>=1&&day<=6))path='accueil'
 if(path==='exercice'&&!Object.hasOwn(B.exercices,id))path='exercices'
 if(path==='termine'&&!(programme(id)&&programmeFini(programme(id))))path='programme'
 if(lancer)screen='seance';else screen=Object.hasOwn(routes,path)?path:'accueil'
 document.body.classList.toggle('intro',['bienvenue','debut','resultat'].includes(screen))
 document.body.classList.toggle('playing',screen==='seance')
 const ici=onglet[screen]||screen
 $('nav').innerHTML=many(nav,([url,t,d])=>`<a href="#${url}" ${url===ici?'aria-current="page"':''}>${trait(d,23)}${t}</a>`)
 bouton()
 if(lancer)start(...lancer)
 else main.innerHTML=routes[screen](['jour','fin','etape','debut'].includes(screen)?day:id,gear)
 if(screen==='boutique'||screen==='pack')compter('clic-boutique',screen==='pack'?id:'vitrine')
 insecables(main);if(screen==='mesures'||screen==='etape')diff();cascade();scrollTo({top:0,behavior:'instant'});main.focus({preventScroll:true})
}
// Pas de signe double isolé en début de ligne.
function insecables(z){const w=document.createTreeWalker(z,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(n.parentNode.nodeName!=='TEXTAREA'&&/ [:?!;»]|« /.test(n.data))n.data=n.data.replace(/ ([:?!;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0')}}
// Cartes en cascade au défilement, 120 ms d'écart.
let guetteur
function cascade(){
 guetteur?.disconnect()
 if(screen==='seance'||calme()||!('IntersectionObserver' in window))return
 const l=[...main.querySelectorAll('.card,.prog,.pack,.hero,.courts>a,.chemin:not(.deblocage)>li,.badge,.exo')]
 l.forEach(x=>x.classList.add('attend'))
 guetteur=new IntersectionObserver(es=>{es.filter(e=>e.isIntersecting).forEach((e,i)=>{e.target.style.transitionDelay=Math.min(i,4)*120+'ms';e.target.classList.add('visible');guetteur.unobserve(e.target);setTimeout(()=>{e.target.classList.remove('attend','visible');e.target.style.transitionDelay=''},1000)})},{rootMargin:'0px 0px -4% 0px'})
 l.forEach(x=>guetteur.observe(x))
}
const tabs=nav.map(x=>x[0])
let pagePrec=location.hash,geste=null
function mfNavigate(){
 const a=pagePrec.slice(1)||'accueil',b=location.hash.slice(1)||'accueil';pagePrec=location.hash
 const lecteur=/^(seance|entrainement|reprendre)\//
 if(a===b||screen==='seance'||lecteur.test(b)||calme()||!document.startViewTransition){render();return}
 const i=tabs.indexOf(a),j=tabs.indexOf(b)
 document.documentElement.dataset.sens=i>=0&&j>=0&&j<i?'arriere':'avant'
 document.startViewTransition(render)
}
// Glisser d'un onglet à l'autre, sans gêner les listes horizontales.
main.addEventListener('touchstart',e=>{
 geste=e.touches.length===1&&!document.body.classList.contains('intro')&&screen!=='seance'&&!e.target.closest('input,textarea,select,video,.courts')?{x:e.touches[0].clientX,y:e.touches[0].clientY,at:Date.now()}:null
},{passive:true})
main.addEventListener('touchend',e=>{
 const g=geste;geste=null;if(!g||dialog.open)return
 const t=e.changedTouches[0],dx=t.clientX-g.x,dy=t.clientY-g.y
 if(Date.now()-g.at>850||Math.abs(dx)<64||Math.abs(dx)<1.5*Math.abs(dy))return
 const i=tabs.indexOf(screen),n=i<0?null:tabs[i+(dx<0?1:-1)];if(n)location.hash=n
},{passive:true})
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})

Promise.all([fetch('programme.json').then(r=>r.json()),contenu('bibliotheque'),contenu('boutique')]).then(async([p,b,m])=>{
 P=p;B=b;boutique=m;indexer()
 let affiche=false
 const c=connecter().then(()=>{if(affiche&&compte&&screen!=='seance'&&screen!=='fin'&&screen!=='bilan'&&!dialog.open)render()})
 await Promise.race([c,new Promise(r=>setTimeout(r,2500))])
 affiche=true;render();onhashchange=mfNavigate
}).catch(e=>{console.error(e);main.innerHTML='<section><h1>Petit contretemps</h1><p>L’application n’a pas pu se charger. Vérifie ta connexion, puis réessaie.</p><button class="btn" onclick="location.reload()">Réessayer</button></section>'})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
