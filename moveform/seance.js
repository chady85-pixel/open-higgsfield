// Lecteur de séance. La file d'intervalles des jours reste celle d'origine.
const opening={name:'Ouverture — CARs',dose:'5 min',goal:'Rotations articulaires contrôlées'}
const breath={name:'Respiration abdominale',dose:'1 min',goal:'Respiration et centre'}
const TEMPO=4000 // une répétition lente
const anciensMateriels={strap:'sangle',ring:'flexoring',band:'bandes',weights:'haltères',bar:'barre'}
function plan(d){
 const q=[],n=d.n
 const add=(group,e,sec=0,label='',props={})=>q.push({group,...e,sec,label,...props})
 add(-1,n===28?{...d.exercises[0],goal:opening.goal}:opening,300)
 d.exercises.forEach((e,i)=>{
  if(n===28&&i===0||n===4&&i>0)return
  const {sets,sides,mode,value}=e.guide
  if(mode==='tours'){
   for(let t=1;t<=value;t++){
    add(i,e,0,'Tour '+t+' / '+value,{tour:true})
    if(t<value&&[4,26].includes(n))add(i,n===4?d.exercises[2]:breath,60,'Entre les tours',{breathe:true})
   }
   return
  }
  if(mode==='cycles'){
   for(const side of ['Gauche','Droite'])for(let c=1;c<=2;c++){
    const label='Côté '+side.toLowerCase()+' · Cycle '+c+' / 2'
    add(i,e,10,label,{phase:'Montée progressive',cote:side})
    add(i,e,10,label,{phase:'Tenue',cote:side})
    add(i,e,0,label,{phase:'Relâche lentement',release:true,cote:side})
   }
   return
  }
  const closing=e.name.startsWith('Respiration')
  const zones=n===26&&i===1?['Fléchisseurs de hanche','Fessiers','Mollets']:['']
  for(const zone of zones)for(let s=1;s<=sets;s++)for(let side=0;side<sides;side++){
   const cote=sides===2?['Gauche','Droite'][side]:''
   const label=[zone,sets>1?'Série '+s+' / '+sets:'',cote?'Côté '+cote.toLowerCase():''].filter(Boolean).join(' · ')
   add(i,e,mode==='temps'?value:0,label,{reps:mode==='répétitions'?value:0,breathe:closing,closing,cote,measure:n===28&&i===4})
  }
 })
 if(!q.at(-1).closing)add(99,breath,60,'',{breathe:true,closing:true})
 return q
}
const variation=(s,g)=>s.blocs.map(b=>({...b,ex:s.options[g]?.[b.ex]||b.ex}))
function circuit(s,g){
 const q=[];let group=0
 for(let t=1;t<=s.tours;t++)for(const b of variation(s,g)){
  const f=B.exercices[b.ex],n=b.cotes||1,tour=s.tours>1?'Tour '+t+' / '+s.tours:''
  for(let c=0;c<n;c++){
   const cote=n===2?['Gauche','Droite'][c]:''
   q.push({group,fiche:f,name:f.nom,sec:b.duree||0,reps:b.duree?0:b.reps||f.reps||8,cote,label:[tour,cote?'Côté '+cote.toLowerCase():''].filter(Boolean).join(' · '),breathe:['ex01','ex30'].includes(b.ex)})
  }
  group++
  if(s.repos)q.push({group:group++,name:'Récupération',sec:s.repos,label:tour,rest:true})
 }
 if(q.at(-1)?.rest)q.pop()
 return q
}
let timer,run,lastSummary,renderId=0,verrouEcran
function savePoint(clear=false){
 if(!run)return
 const r=run,id=r.d.n||r.d.id,all=checkpoints()
 if(clear)delete all[id]
 else all[id]={id,gear:r.gear,i:r.i,ms:r.ms,elapsed:r.elapsed,skips:r.skips,at:Date.now()}
 ecrire(checkpointKey,all)
}
function stopTimer(){
 renderId++;$('.ecran video')?.pause();silence();clearInterval(timer);timer=null
}
function finLecteur(){document.body.classList.remove('audio');verrouEcran?.release?.().catch(()=>{});verrouEcran=null}
async function garderEcran(){try{verrouEcran=await navigator.wakeLock?.request('screen')}catch{}}
function start(n,gear='base',point=null){
 const jour=typeof n==='number'
 let d=jour?P.days[n-1]:catalogue[n],q
 gear=anciensMateriels[gear]||gear||'base'
 if(jour&&!d.exercises.length){const s=catalogue['j'+n];q=circuit(s,'base');d={...s,n,id:undefined,title:d.title}}
 else q=jour?plan(d):circuit(d,gear)
 for(const e of q)if(!e.rest)e.fiche=fiche(e)
 run={d,q,gear,i:Math.min(point?.i||0,q.length-1),skips:point?.skips||0,elapsed:point?.elapsed||0,paused:false,ref:jour?'jour:'+n:n}
 run.etapes=[...new Set(q.filter(e=>!e.rest).map(e=>e.group))]
 garderEcran();enter(point)
 if(!point)compter('seance-debut',run.ref),run.ref==='d1'&&compter('jour1-debut','',true)
}
const fmt=ms=>[Math.floor(Math.ceil(ms/1000)/60),Math.ceil(ms/1000)%60].map(v=>String(v).padStart(2,'0')).join(':')
const duree=e=>(e.sec?e.sec*1000:(e.reps||0)*TEMPO)
const dureeGroupe=(q,g)=>{
 const l=q.filter(e=>e.group===g),s=l.reduce((t,e)=>t+(e.sec||0),0)
 return s?(s>=60?Math.round(s/60)+' min':s+' s'):l[0].reps?l.length*l[0].reps+' rép.':'À ton rythme'
}
// Les anciennes démonstrations ont un fond noir ou gris : la classe adapte seulement leur habillage.
const fondNoir=f=>/^media\/\d/.test(f||'')?'noir':/^prises\/(?!flows)/.test(f||'')?'studio':''
const vignette=f=>f?`<span class="vig ${fondNoir(f.photo)}"><img src="${esc(f.photo)}" alt="" loading="lazy"></span>`:'<span class="vig repos"></span>'
function suivant(){for(let i=run.i+1;i<run.q.length;i++)if(run.q[i].group!==run.e.group&&!run.q[i].rest)return run.q[i]}
const picto={
 pos:'M12 4.5a1.8 1.8 0 1 0 0 .01M8 21l1.5-6L8 11l4-2 4 2-1.500 4L16 21',
 mvt:'M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6',
 res:'M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.500 2.500 0 1 1-2.500 2.500'}
const trait=(d,t=20)=>`<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`
function symbol(k,t=20){
 const p={time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',next:'M4 12h16m-7-7 7 7-7 7',back:'M15 5l-7 7 7 7',close:'M5 5l14 14M19 5 5 19',check:'M5 12.500l4.500 4.500L19 7.500',lock:'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',son:'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11',pause:'M9 5v14M15 5v14',play:'M7 4l13 8-13 8z',sac:'M5 8h14l1 12H4zM9 8V6a3 3 0 0 1 6 0v2',camion:'M2 6h11v10H2zM13 10h4l4 3v3h-8zM8.500 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0M19 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',retour:'M4 5v5h5M4.500 10a8 8 0 1 1-.5 4',bouclier:'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5',poubelle:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',lune:'M20 14A8 8 0 1 1 10 4a6.500 6.500 0 0 0 10 10'}
 return trait(p[k],t)
}
const R0=44,CIRC=2*Math.PI*R0
function vueSeance(r,e){
 const f=e.fiche,s=e.rest?null:r.etapes.indexOf(e.group)
 const pos=e.rest?r.etapes.indexOf(suivant()?.group):s
 const n=r.etapes.length,nom=e.rest?'Récupération':e.measure?'Mesure ta mobilité':f?.nom||e.name
 const cons=e.rest?['Relâche les épaules.','Respire tranquillement.']:f?.consignes||[e.name]
 const g=e.rest?suivant()?.fiche:f
 const sensible=!e.rest&&f?.zones.some(z=>U.zones.includes(z))
 const p=programmeDe(r.ref)
 return `<article class="player">
 <div class="haut"><button class="rond" aria-label="Quitter la séance" onclick="quit()">${symbol('back')}</button>${marque()}<button class="rond" aria-label="Voix et mode audio" onclick="voiceMenu()">${symbol('son')}</button></div>
 <div class="ecran ${fondNoir(g?.photo)}">
  ${g?`<img src="${esc(g.photo)}" alt="Démonstration : ${esc(g.nom)}">${g.video?`<video playsinline muted loop preload="auto" src="${esc(g.video)}"></video>`:''}`:''}
  <span class="pastille gauche"><i></i>${esc(p?.titre||r.d.titre||'Express')}</span><span class="pastille droite">${pos+1} / ${n}</span>
  <div class="apercu" hidden></div>
  <div class="fil"><div id="pulse"></div></div>
 </div>
 <div class="feuille">
  <div class="tete"><div><p class="sur">Exercice ${pos+1} sur ${n}</p><h2>${esc(nom)}</h2><p class="sous" id="libelle">${esc(e.label||(f?.zones||[]).join(' · '))}</p></div>
   <div class="anneau"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R0}"/><circle class="avance" cx="50" cy="50" r="${R0}" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/></svg><div><b class="clock"></b><span id="phase"></span></div></div></div>
  <ul class="consignes">${many(cons,(c,i)=>`<li><span>${trait(picto[['pos','mvt','res'][i]]||picto.mvt)}</span>${esc(c)}</li>`)}</ul>
  ${f&&!e.rest?`<div class="variantes"><button onclick="variante('facile',this)" aria-pressed="false">Plus facile</button><button onclick="variante('intense',this)" aria-pressed="false">Plus intense</button></div><p class="variante" role="status" ${sensible?'':'hidden'}>${sensible?'Zone sensible pour toi. Commence en douceur : '+esc(f.facile):''}</p>`:''}
  ${r.gear==='sans'&&f?.sans&&!e.rest?`<p class="sansmat"><b>Sans matériel.</b> ${esc(f.sans)}</p>`:''}
  ${e.measure?'<button class="btn ghost" onclick="measureNow()">Mesure ta mobilité</button>':''}
  ${!duree(e)?`<button id="count" class="btn terre" onclick="valider()">${e.tour?'Tour terminé':e.release?'Relâchement terminé':'Continuer'}</button>`:''}
  <div class="controls"><button class="rond grand" aria-label="Revenir 10 secondes en arrière" onclick="reculer()">${symbol('retour')}<small>10 s</small></button><button id="pause" class="btn" onclick="pauseRun()"></button><button class="btn ghost" onclick="skip()">${r.i===r.q.length-1?'Terminer':'Suivant'} ${symbol('next')}</button></div>
  <div class="row suite"><h3>À suivre</h3><span class="muted">${n} exercices</span></div>
  <ol class="parcours-seance">${many(r.etapes,(g,i)=>{
   const x=r.q.find(e=>e.group===g),etat=i<pos?'fait':i===pos?'encours':'verrou'
   return `<li class="${etat}" ${etat==='encours'?'aria-current="step"':''}>${vignette(x.fiche)}<em>${etat==='fait'?symbol('check',15):etat==='verrou'?symbol('lock',14):''}</em><b>${i+1}. ${esc(x.fiche?.nom||x.name)}</b><span>${dureeGroupe(r.q,g)}</span></li>`})}</ol>
  <button class="btn ghost" onclick="finirMaintenant()">J’ai terminé</button>
  <button class="link" onclick="sessionHelp()"><span>Jamais dans la douleur</span><i>→</i></button>
 </div>
 <button class="nuit" onclick="modeAudio(false)" aria-label="Quitter le mode audio"><span class="clock2"></span><b>${esc(nom)}</b><small>Mode audio · touche l’écran pour revenir</small></button></article>`
}
function variante(k,b){
 const p=$('.variante'),on=b.getAttribute('aria-pressed')==='true'
 document.querySelectorAll('.variantes button').forEach(x=>x.setAttribute('aria-pressed','false'))
 if(on){p.hidden=true;return}
 b.setAttribute('aria-pressed','true');p.hidden=false;p.textContent=run.e.fiche[k]
}
function enter(point=null){
 stopTimer()
 const r=run,e=r.q[r.i]
 if(!e){
  savePoint(true);finLecteur()
  lastSummary={ref:r.ref,skips:r.skips,elapsed:r.elapsed,gear:r.gear}
  location.replace(r.d.n?'#fin/'+r.d.n:'#bilan/'+r.d.id);return
 }
 const prec=r.e;r.e=e;r.ms=point?.ms||0;r.last=Date.now();r.bip=0;r.annonce=false
 const y=scrollY
 if(prec&&prec.group===e.group&&!e.rest&&$('.player')&&!!$('#count')===!duree(e)&&prec.name===e.name){
  $('#libelle').textContent=e.label;$('.apercu').hidden=true
 }else{
  main.innerHTML=vueSeance(r,e)
  const v=$('.ecran video')
  if(v){v.onerror=()=>v.remove();v.onloadeddata=()=>v.classList.add('prete')}
  const l=$('.parcours-seance'),c=$('.parcours-seance .encours')
  if(c)l.scrollLeft=c.offsetLeft-l.offsetLeft-20
  scrollTo({top:prec?y:0,behavior:'instant'})
 }
 savePoint();libellePause();draw();syncFilm()
 timer=setInterval(tick,100);guideMove(prec)
}
function libellePause(){if($('#pause'))$('#pause').innerHTML=symbol(run.paused?'play':'pause')+(run.paused?' Reprendre':' Pause')}
function syncFilm(){
 const v=$('.ecran video');if(!v)return
 if(run.paused||document.hidden){v.pause();return}
 v.muted=true;v.play()?.catch(()=>{})
}
function tick(){
 const r=run;if(r.paused)return
 const now=Date.now(),delta=Math.max(0,now-r.last),d=duree(r.e)
 r.last=now;r.ms+=delta;r.elapsed+=delta
 if(d&&r.ms>=d){navigator.vibrate?.(60);bip(880);r.i++;enter();return}
 const reste=d-r.ms
 if(d&&r.e.sec&&reste<=3000){const s=Math.ceil(reste/1000);if(s!==r.bip){r.bip=s;bip(520)}}
 if(r.e.reps&&!r.e.sec){const c=Math.floor(r.ms/TEMPO)+1;if(c!==r.compte){r.compte=c;if(c>1)dire(String(c))}}
 if(d&&reste<=5000&&!r.annonce&&r.q[r.i+1]?.group!==r.e.group){
  r.annonce=true;const s=suivant(),a=$('.apercu')
  if(s&&a){a.innerHTML=vignette(s.fiche)+'<span><small>Ensuite</small>'+esc(s.fiche?.nom||s.name)+'</span>';a.hidden=false}
 }
 draw();if(Math.floor(r.ms/3000)!==Math.floor((r.ms-delta)/3000))savePoint()
}
function draw(){
 const r=run,e=r.e,d=duree(e),reste=Math.max(0,d-r.ms),c=$('.clock');if(!c)return
 const txt=e.sec?(reste>=60000?fmt(reste):String(Math.ceil(reste/1000))):e.reps?Math.min(e.reps,Math.floor(r.ms/TEMPO)+1)+'/'+e.reps:'–'
 const cycle=r.ms%10000
 const ph=r.paused?'en pause':e.breathe&&e.sec?(cycle<4000?'inspire':'expire'):e.phase?e.phase.toLowerCase():e.sec?(reste>=60000?'minutes':'secondes'):e.reps?'répétitions':'à ton rythme'
 if(c.textContent!==txt)c.textContent=$('.clock2').textContent=txt
 if($('#phase').textContent!==ph)$('#phase').textContent=ph
 $('.avance').style.strokeDashoffset=d?CIRC*(1-r.ms/d):CIRC
 $('#pulse').style.width=100*(r.i+(d?r.ms/d:0))/r.q.length+'%'
}
function valider(){if(run.paused)pauseRun();run.i++;enter()}
function reculer(){
 const r=run
 if(r.ms<1500&&r.i>0&&r.q[r.i-1]){r.i--;const d=duree(r.q[r.i]);enter({ms:Math.max(0,d-10000)});return}
 r.ms=Math.max(0,r.ms-10000);r.last=Date.now();r.bip=0;r.annonce=false;$('.apercu').hidden=true;savePoint();draw()
}
function pauseRun(){
 silence();const r=run
 if(!r.paused){const x=Math.max(0,Date.now()-r.last);r.ms+=x;r.elapsed+=x}
 r.paused=!r.paused;r.last=Date.now();syncFilm();savePoint();libellePause();draw()
 if(!r.paused)garderEcran()
}
function skip(){
 const g=run.e.group;run.skips++
 while(run.q[run.i]?.group===g)run.i++
 enter()
}
function hold(){if(run&&!run.paused)pauseRun()}
function quit(){
 hold();const r=run
 popup(`<h3>On fait une pause ?</h3><p>Ta place est gardée. On reprend quand tu veux.</p><a class="btn" href="#${lienFiche(r.ref)}">Quitter et garder ma place</a><button class="btn terre" onclick="terminer()">J’ai terminé</button>`,'Continuer la séance')
 dialog.onclose=()=>{dialog.onclose=null;if(screen==='seance'&&run.paused)pauseRun()}
}
function finirMaintenant(){if(!run.paused)pauseRun();run.i=run.q.length;enter()}
function terminer(){dialog.onclose=null;dialog.close();if(!run.paused)pauseRun();run.i=run.q.length;enter()}
function sessionHelp(){hold();popup(safety())}
function measureNow(){hold();popup(measure());diff()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer)hold()})

// ---------- Voix de Léa, signaux sonores et mode audio ----------
const voixActive=()=>localStorage.getItem('mf-voice')!=='off'
let voix,son
function choisirVoix(){
 const l=(window.speechSynthesis?.getVoices()||[]).filter(v=>/^fr/i.test(v.lang))
 const pref=/audrey|aur[ée]lie|am[ée]lie|marie|denise|hortense|julie|virginie|céline|celine/i
 voix=l.find(v=>pref.test(v.name)&&/fr.FR/i.test(v.lang))||l.find(v=>/fr.FR/i.test(v.lang))||l[0]
}
if(window.speechSynthesis){choisirVoix();speechSynthesis.addEventListener?.('voiceschanged',choisirVoix)}
function dire(t){
 if(!voixActive()||!window.speechSynthesis||document.hidden)return
 const m=new SpeechSynthesisUtterance(t);m.lang='fr-FR';if(voix)m.voice=voix;m.rate=.92;m.pitch=1.03;speechSynthesis.speak(m)
}
function silence(){try{window.speechSynthesis?.cancel()}catch{}}
function bip(f){
 if(!voixActive())return
 try{
  son=son||new (window.AudioContext||webkitAudioContext)();son.resume()
  const o=son.createOscillator(),g=son.createGain(),t=son.currentTime
  o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.09,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.28)
  o.connect(g).connect(son.destination);o.start(t);o.stop(t+.3)
 }catch{}
}
function guideMove(prec){
 const e=run.e;run.compte=1;if(run.paused)return
 if(e.rest){dire('Récupération. Ensuite, '+(suivant()?.fiche?.nom||'')+'.');return}
 if(prec&&prec.group===e.group){
  if(e.cote&&e.cote!==prec.cote)dire('Change de côté. Côté '+e.cote.toLowerCase()+'.')
  else if(e.phase)dire(e.phase+'.')
  else dire('On continue.')
  return
 }
 const f=e.fiche
 dire([f?.nom||e.name,e.cote?'Côté '+e.cote.toLowerCase():'',...(run.gear==='sans'&&f?.sans?[f.sans]:f?.consignes||[]).map(x=>x.replace(/\.$/,'')),e.reps&&!e.sec?e.reps+' répétitions, lentement':''].filter(Boolean).join('. ')+'.')
}
function voiceMenu(){
 hold();const on=voixActive()
 popup(`<h3>La voix de Léa</h3><button class="link" role="switch" aria-checked="${on}" onclick="localStorage.setItem('mf-voice','${on?'off':'fr'}');voiceMenu()"><span>Voix et signaux sonores<span class="muted">Léa annonce, guide et compte</span></span><b>${on?'Activés':'Coupés'}</b></button>
 ${run?.e?`<button class="link" onclick="modeAudio(true)"><span>Mode audio seul<span class="muted">Écran noir, voix et signaux. Pratique au sol.</span></span>${symbol('lune')}</button>`:''}`)
}
function modeAudio(on){
 document.body.classList.toggle('audio',on);if(!on)return
 localStorage.setItem('mf-voice','fr');dialog.onclose=null;if(dialog.open)dialog.close();if(run.paused)pauseRun()
}
