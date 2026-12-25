import {council,updateCouncil,portrait,delegates} from './council.js'
import {feast,feastSpot,feastCard} from './feast.js'
import {contributions,cookbook} from './contribution.js'
import {elf,helpers,workshop,animateWorkshop} from './elves.js'
import {openingMission,guestbook,renderNotes} from './guestbook.js'
import {settings,board} from './bell.js'
import {starCard,repair,finaleFilm} from './northstar.js'
import {gallery,frameMission,freePhoto} from './gallery.js'
import {arcade} from './arcade.js'
import {caprera,syncCaprera} from './caprera.js'
import {councilVault} from './council-vault.js'
import {inbox,sealed,openMail,renderChat,chatRoom} from './post.js'
import {playIntro,soundtrack} from './film.js'
import {panorama} from './panorama.js'
import {room,teamView,profile,missions,bindPlayer,invite} from './player.js'
import {esc,notify,post} from './common.js'

const rooms={
 speelkamer:['Speelkamer',.5,[[.5,.51,'arcade','Kies een spel'],[.82,.48,'hal','Ontvangsthal'],[.17,.48,'salon','Salon']]],
 raad:['Raadzaal',.25,[[.25,.285,'roster','Teampost & cadeaus'],[.63,.48,'salon','Salon'],[.84,.5,'book','Missieboek']]],
 team:['Teamkamer',.5,[[.5,.67,'chat','Teamgesprek'],[.95,.48,'salon','Salon'],[.72,.46,'gallery','Kerstgalerij'],[.5,.5,'fire'],[.5,.35,'book','Missieboek']]],
 hal:['Ontvangsthal',.417,[
  [.50,.40,'salon','Naar de salon'],[.50,.65,'post','Brievenbus'],[.925,.475,'bibliotheek','Bibliotheek'],[.038,.55,'kaart','Kaartenkamer'],[.275,.58,'board','Activiteitenbord'],[.24,.4,'profile','Dossier'],[.60,.51,'gallery','Kerstgalerij'],[.69,.55,'speelkamer','Speelkamer'],[.78,.41,'beheer','Werkkamer']]],
 salon:['Salon',.50,[[.94,.45,'bibliotheek','Bibliotheek'],[.50,.72,'people','Gastenboek'],[.065,.48,'hal','Ontvangsthal'],[.50,.55,'fire']]],
 bibliotheek:['Bibliotheek',.50,[[.5,.686,'book','Missieboek'],[.227,.5,'kaart','Kaartenkamer'],[.92,.47,'salon','Salon'],[.38,.575,'profile','Dossier'],[.5,.54,'fire']]],
 kaart:['Kaartenkamer',.50,[[.50,.69,'map','Landkaart'],[.52,.40,'scope','Verrekijker'],[.94,.45,'schat','Schatkamer'],[.07,.5,'bibliotheek','Bibliotheek']]],
 schat:['Schatkamer',.5,[[.5,.50,'chest','Open de kist'],[.94,.50,'hal','Ontvangsthal'],[.37,.46,'inventory','Verzameling'],[.64,.52,'kaart','Kaartenkamer']]],
 beheer:['Geheime werkkamer',.5,[[.5,.68,'control','Commandocentrum'],[.94,.45,'hal','Ontvangsthal'],[.29,.5,'profile','Dossier']]]
}
const stars={hal:[.11,.34],bibliotheek:[.72,.48],kaart:[.78,.41]}
const roomImage=id=>'images/kamers/'+(id==='raad'?'salon':id)+(id==='speelkamer'?'.svg':'.png')
const img=name=>'images/collectie/'+name+'.png'
const picture=name=>`<img class="illustration" src="${img(name)}" alt="">`
const action=(id,label)=>`<button data-act="${id}">${label}</button>`
let audio
function chime(bell=false,notes=null){
 try{
  audio??=new AudioContext()
  audio.resume()
  for(const [i,hz] of (notes||(bell?[1318,1976,2637,1760,2637]:[660,988,1320])).entries()){
   const t=audio.currentTime+i*.09,g=audio.createGain(),o=audio.createOscillator()
   o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.043,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.72)
   o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.75)
  }
 }catch{}
}

export function explore(root,state,manage,exit){
 let joined=false,unread=false,lastMail='',asked=null
 let traceSound=true
 let current='hal',sound=false,team,online,canAdd,prevCount=0
 const key='noordster-v1-'+state.me.id
 const found=new Set(state.me.traces||[])
 function saveTrace(room){
  post('trace',{room}).catch(()=>notify('Lichtspoor nog niet gesynchroniseerd. Open het spel opnieuw met internet.'))
 }
 try{
  for(const id of JSON.parse(localStorage.getItem(key)||'[]')){
   if(Object.hasOwn(stars,id)&&!found.has(id)){found.add(id);saveTrace(id)}
  }
 }catch{}
 root.innerHTML=`<section class="world">
  <div class="scene" role="region" aria-label="Rondkijken met vegen of pijltjestoetsen"><canvas aria-hidden="true"></canvas><div class="veil"></div>${elf(0)}${elf(1)}${workshop}<div class="objects"></div></div>
  <div class="top"><button class="disc" data-act="menu" aria-label="Menu">☰</button><div><small>Operatie Noordpool</small><h1></h1></div><button class="disc" data-act="sound" aria-label="Geluid aanzetten" aria-pressed="false">♪</button></div>
  <button class="rotate prev" aria-label="Kijk links" data-act="left">‹</button><button class="rotate next" aria-label="Kijk rechts" data-act="right">›</button>
  <div class="foot"><button id="taskOne" data-act="book"></button><p class="guide" aria-live="polite"></p><div class="tools"></div></div>
 </section>
 <dialog id="sheet" aria-labelledby="sheetTitle"><div class="sheethead"><h2 id="sheetTitle"></h2><button class="secondary" aria-label="Sluiten" data-act="close">×</button></div><div id="inside"></div></dialog>
 <dialog id="inviteDialog" aria-labelledby="guestName"></dialog>`
 const q=sel=>root.querySelector(sel),stage=q('.scene'),sheet=q('#sheet'),inside=q('#inside')
 sheet.addEventListener('close',()=>{const v=q('.finaleMovie video');if(v){v.pause();soundtrack(sound)}})
 const turn={value:.5}, pano=panorama(stage,turn)
 const stopWorkshop=animateWorkshop(stage,pano,()=>current==='raad'?'salon':current)
 const guide=txt=>q('.guide').textContent=txt
 const postKey='post-v1-'+state.me.id
 let seen=localStorage.getItem(postKey),postMark=''
 const free=p=>p.id!==state.me.id&&canAdd&&!p.teamId
 const tool=(id,image,title)=>`<button data-act="${id}"><img src="${id==='profile'&&state.me.photo?esc(state.me.photo):img(image)}" alt="">${title}</button>`
 function place(){
  const spots=rooms[current][2].filter(x=>x[2]!=='beheer'||state.me.admin)
  let html=spots.map(([u,v,id,label])=>
   id==='post'?`<button class="hot mailbox ${unread?'new':''}" data-u="${u}" data-v="${v}" data-act="post"><img src="images/brievenbus.png" alt=""><b>Brievenbus</b></button>`:
   id==='fire'?`<span class="fire" data-u="${u}" data-v="${v}"></span>`:
   `<button class="hot" data-u="${u}" data-v="${v}" data-act="${id}"><span class="spark" aria-hidden="true">✦</span><b>${label}</b></button>`).join('')
  if(stars[current]&&!found.has(current)){
   const [u,v]=stars[current]
   html+=`<button class="hot star" data-u="${u}" data-v="${v}" data-act="star" aria-label="Lichtspoor verzamelen"><span class="spark">✧</span></button>`
  }
  if(current==='raad')html+=delegates(state)+(state.caprera?councilVault(state.caprera):'')
  if(current==='salon'&&state.feast)html+='<button class="hot" data-u=".58" data-v=".48" data-act="council"><span class="spark">♛</span><b>Raadzaal</b></button>'
  html+=feastSpot(current,state)
  if(current==='team'&&state.feast)html+='<button class="hot" data-u=".425" data-v=".44" data-act="portrait">'+portrait(state.social.teams.find(t=>t.id===team.id))+'<b>Teamportret</b></button>'
  if(!state.masked&&current!=='team'&&current!=='beheer'){
   const guests=online.filter(p=>p.id!==state.me.id&&p.room===current)
   const slots=[0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7]
   guests.forEach((p,i)=>{
    const u=.5+slots[i]*.068
    const v=current==='salon'?.34:.27
    html+=`<button class="hot person" data-u="${u}" data-v="${v}" data-act="guest-${p.id}" aria-label="${esc(p.alias)} ${free(p)?'uitnodigen':'bekijken'}"><img src="${esc(p.photo||img('icoon-profiel'))}" alt=""><b>${esc(p.alias)}</b></button>`
   })
  }
  q('.objects').innerHTML=html
  pano.render()
 }
 function paint(){
  for(const id of state.me.traces||[])found.add(id)
  team=state.teams.find(t=>t.id===state.me.teamId)
  online=state.players.filter(p=>p.online)
  canAdd=!team||(team.members.length<3&&team.confirmed.includes(state.me.id))
  const pending=team&&!team.confirmed.includes(state.me.id)
  joined=!!team&&!pending
  if(!pending)asked=null
  if(current==='team'&&!joined)return enter('hal')
  const mail=state.letters.filter(m=>!m.read)
  const signal=mail.map(m=>m.id).join(',')
  if(sound&&signal&&signal!==lastMail&&mail.some(m=>!lastMail.split(',').includes(String(m.id))))chime(true)
  lastMail=signal
  postMark=JSON.stringify([team?.id,team?.confirmed.length,team?.confirmed.length===3?state.missions.map(m=>[m.id,m.at]):[]])
  q('.tools').innerHTML=tool('routes','noordster','Kamers')+tool('profile','icoon-profiel','Profiel')+(state.feast?tool('council','icoon-team','Raadzaal'):tool('people','icoon-team',pending?'Uitnodiging!':online.length+' online'))+tool('post','icoon-berichten','Post')+tool('inventory','icoon-inventaris',found.size+'/3 sporen')
  if(state.feast){
   const last=state.social.messages.filter(m=>m.to===team.id).at(-1)?.at||0
   let read=0
   try{read=Number(localStorage.getItem('raadpost-'+state.me.id)||0)}catch{}
   q('.tools [data-act=council]').classList.toggle('new',last>read)
  }
  const first=q('#taskOne')
  const trio=team?.confirmed.length===3
  first.hidden=current!=='hal'||(trio&&found.size===3)
  first.dataset.act=trio?'inventory':'book'
  first.textContent=trio?'Missie 2 · Lichtsporen · '+found.size+'/3 ›':'Missie 1 · Vorm je team · '+(team?.confirmed.length||1)+'/3 ›'
  if(state.feast&&current==='hal'){
   first.hidden=false
   first.dataset.act='book'
   first.textContent=state.feast.exchange&&!state.feast.executed?'🎁 De grote verwisseling ›':state.feast.role?'Missieboek · Jullie geheime taak ›':'Receptenboek · '+state.feast.earned.length+'/5 ›'
  }
  if(current==='hal'&&state.caprera?.open&&(!state.caprera.unlocked||!state.feast?.exchange)){
   first.hidden=false
   first.dataset.act='caprera'
   first.textContent=capreraLabel()+' ›'
  }
  if(current==='speelkamer'){first.hidden=false;first.dataset.act='arcade';first.textContent='🎮 Kies een bonusspel ›'}
  unread=!!mail.length||!!team&&postMark!==seen
  const postButton=q('.tools [data-act=post]')
  postButton.classList.toggle('new',unread)
  postButton.setAttribute('aria-label',unread?'Post · nieuwe berichten':'Post')
  q('h1').textContent=current==='team'?team.name:rooms[current][0]
  guide(pending?'Je bent uitgenodigd! Tik op Uitnodiging.':({
   raad:'Veeg langs de vijf teams · Tik op een mantel om te praten',
   team:'Tik op de tafel om je team te schrijven.',
   speelkamer:'Welkom in de Speelkamer! Kies een spel aan de tafel.',
   hal:unread?'Nieuwe post! Tik op de brievenbus.':'Veeg om rond te kijken · Tik op een lichtje',
   bibliotheek:'Zoek het open boek bij de haard.',
   salon:state.feast?'Bezoek de Raadzaal om een ander team te spreken.':online.some(p=>p.room==='salon'&&p.id!==state.me.id)?'Tik op een portret · Veeg voor meer gasten':'Nog niemand anders bij het haardvuur.',
   kaart:'Kijk door de verrekijker of bekijk de kaart.',
   schat:'Drie lichtsporen openen de kist.',
   beheer:'Tik op het bureau voor het beheer.'
  })[current])
  if(current!=='team'&&team?.confirmed.length===3&&prevCount<3)guide('Team compleet! Zoek het boek in de bibliotheek.')
  prevCount=team?.confirmed.length||0
  place()
  if(pending&&asked!==team.id&&!root.querySelector('dialog[open]')){
   asked=team.id
   perform('people')
  }
 }
 function enter(id){
  if(id==='raad'&&!state.feast)return
  if(id==='team'&&!joined)return
  if(id==='beheer'&&!state.me.admin)return
  sheet.close();current=id;turn.value=rooms[id][1]
  stage.classList.remove('enter');void stage.offsetWidth;stage.classList.add('enter')
  stage.classList.toggle('conclave',id==='raad')
  pano.load(roomImage(id));paint()
 }
 function show(title,html){
  q('#sheetTitle').textContent=title
  inside.innerHTML=html;bindPlayer(state)
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
 }
 const list=()=>Object.entries(rooms).filter(([id])=>id==='raad'?false:id==='team'?joined:id!=='beheer'||state.me.admin).map(([id,[label]])=>`<button class="route" data-act="${id}" aria-current="${id===current}"><img src="${roomImage(id)}" alt="">${id==="team"?"Team · "+esc(team.name):label}</button>`).join('')
 const verses=[
  'Ik heb een mond van hout, maar spreek geen woord.',
  'Drie vonken openen mijn gouden slot.',
  'Lees onder mijn deksel hoe de Noordster weer één wordt.'
 ]
 const tune=()=>chime(false,[[659,831,988],[831,988,1319,1661],[659,831,988,1319,1661,1976,2637]][found.size-1])
 function traceCard(){
  return '<section class="card"><div class="kicker">Missie 2 · '+(found.size===3?'✓ Geslaagd':found.size+'/3 gevonden')+'</div><h3>De drie lichtsporen</h3>'+
   '<p>Een geheime boodschap is in drie regels uiteengevallen. Veeg door de kamers en tik op de fonkelende ✧. Je kunt zelf al beginnen terwijl je team zich vormt.</p>'+
   action('inventory',found.size===3?'Lees de geheime boodschap':'Bekijk je aanwijzingen')+'</section>'
 }
 function inventory(fresh=false){
  const done=found.size===3
  const lines=verses.map((line,i)=>i<found.size?
   '<p class="'+(fresh&&i===found.size-1?'newVerse':'')+'">'+line+'</p>':
   '<p class="lockedVerse" aria-label="Regel nog verborgen">✧ · · · · · ✧</p>').join('')
  const hints=Object.keys(stars).map((id,i)=>found.has(id)?'':
   action(id,['Hal · Bij de kerstboom','Bibliotheek · Tussen de boeken','Kaartenkamer · Op de wandkaart'][i])).join('')
  const burst=fresh?'<div class="traceBurst" aria-hidden="true">✦'+Array.from({length:12},(_,i)=>'<i style="--ray:'+i*30+'deg">✧</i>').join('')+'</div>':''
  show(done?'Missie 2 geslaagd!':fresh?'Lichtspoor gevonden!':'Missie 2 · De drie lichtsporen',
   burst+'<div class="kicker">De geheime boodschap · '+found.size+'/3</div><article class="story traceLetter">'+lines+'</article>'+
   (done?action('schat','Naar de Schatkamer'):'<p>Veeg langs de muren en tik op de fonkelende ✧.</p>'+hints)+
   '<button class="secondary" data-act="traceSound">'+(traceSound?'Spoorgeluid uitzetten':'Spoorgeluid aanzetten')+'</button>'+
   (found.size?action('melody','♫ Luister naar je lichtspoor'):'')+action('book','Terug naar het missieboek'))
 }
 const capreraLabel=()=>state.caprera?.unlocked?'✦ Het laatste raadsel':state.caprera?.open?'🔐 Gezamenlijke code · '+state.caprera.count+'/5 teams':'🔐 Gezamenlijke code'
 const winterMenu=()=>state.feast?action('council','De Raadzaal')+action('feast','De vijf voorwerpen')+action('cookbook','Het gezamenlijke receptenboek')+action('contributions','Menu & muziek'):''
 function perform(id,fresh){
  if(id!=='finale-film'&&q('.finaleMovie video')){q('.finaleMovie video').pause();soundtrack(sound)}
  if(fresh?.me){state=fresh;paint()}
  if(id==='council'&&state.social){
   try{localStorage.setItem('raadpost-'+state.me.id,String(state.social.messages.at(-1)?.at||0))}catch{}
   q('.tools [data-act=council]')?.classList.remove('new')
  }
  if(id==='council'&&state.feast)return enter('raad')
  if(id==='roster'||id.startsWith('meet-')||id==='council'||id==='portrait')return council(show,state,action,perform,id)
  if(id==='cookbook'||id==='banquet')return cookbook(show,state.contribution,action,id==='banquet')
  if(id==='contributions')return contributions(show,state,action,perform)
  if(id==='feast'||id.startsWith('feast-'))return feast(show,state,action,perform,current,id)

  if(id==='sound'){
   sound=!sound;traceSound=sound;const b=q('[data-act=sound]')
   b.setAttribute('aria-pressed',String(sound));b.setAttribute('aria-label',sound?'Geluid uitzetten':'Geluid aanzetten');b.textContent=sound?'♫':'♪'
   soundtrack(sound);notify(sound?'Kerstmuziek aan':'Kerstmuziek uit')
  }
  if(id==='traceSound'){traceSound=!traceSound;inventory();return}
  if(id==='melody')return tune()
  if(sound&&id!=='star')chime(id==='post'||id==='sound'&&unread)
  if(id==='cookie')return show('Kruimel de koerier','<p class="story">Ik bezorg alle kerstgroeten. En voor de duidelijkheid, die kruimels lagen er al toen ik binnenkwam.</p>'+action('greetings','Schrijf een kerstgroet'))
  if(id.startsWith('elf-')){
   const name=helpers[Number(id.slice(4))]
   const [hint,route,label]=!state.me.alias?['Ik heb mijn naam ooit op mijn muts geborduurd. Achterstevoren. Hoe mogen we jou noemen?','profile','Mijn dossier']:
    team&&!joined?['Er kraakt een envelop in mijn zak. Iemand wil jou in het team!','people','Bekijk de uitnodiging']:
    team?.confirmed.length!==3?['Ik heb mijn teamgenoten opgespoord met een spoor van koekkruimels. Het gastenboek is een stuk sneller!','people','Vind je teamleden']:
    unread?['Mijn belletje rinkelt. Volgens mij ligt er post voor jou klaar!','post','Open de brievenbus']:
    name==='Pip'&&found.size<3?['Ik zag een lichtje tussen de boeken. Heb jij alle drie de lichtsporen al gevonden?','inventory','Bekijk de lichtsporen']:
    ['Zullen we kijken wat de andere speurders hebben uitgespookt?','board','Activiteitenbord']
   show('Kerstelf '+name,'<p class="story">'+hint+'</p>'+action(route,label))
   return
  }
  if(id==='bell')return settings(show,state)
  if(id==='board')return board(show,state)
  if(id.startsWith('notice-')){
   const item=state.activities?.find(e=>e.id===id.slice(7))
   if(item)show(item.title,'<p class="story opened">'+esc(item.body)+'</p>'+action('board','Activiteitenbord'))
   return
  }
  if(id.startsWith('photo-'))return gallery(show,state,id)
  if(id==='caprera')return caprera(show,state)
  if(id==='gallery')return gallery(show,state)
  if(id==='gallery-add')return freePhoto(show,state,perform)
  if(id==='arcade'||id.startsWith('arcade-'))return arcade(show,state,action,perform,id)
  if(id==='finale-film'){
   const m=state.missions.find(x=>x.finale&&x.repaired)
   if(m&&state.finaleMedia){soundtrack(false);finaleFilm(show,m,state.finaleMedia)}
   return
  }
  if(id.startsWith('repair-')){
   const m=state.missions.find(m=>m.id===Number(id.slice(7)))
   if(m?.finale&&joined) m.repaired?celebrate(m):repair(show,m)
   return
  }
  if(id.startsWith('frame-')){
   const m=state.missions.find(m=>m.id===Number(id.slice(6)))
   if(m&&joined&&!m.waiting&&team.confirmed.length===3)frameMission(show,m,team,state)
   return
  }
  if(id.startsWith('mail-')){
   const m=state.letters.find(m=>m.id===Number(id.slice(5)))
   if(m)openMail(show,m,action,paint)
   else perform('post')
   return
  }
  if(Object.hasOwn(rooms,id))return enter(id)
  if(id.startsWith('guest-')){
   const p=online.find(p=>p.id===Number(id.slice(6)))
   if(!p)return
   if(free(p))invite(state,p.id)
   else show(p.alias,'<p>'+esc(p.blunder||'Deze speler heeft nog geen antwoord gedeeld.')+'</p>'+action('people','Bekijk de teams'))
   return
  }
  switch(id){
   case 'close':sheet.close();break
   case 'left':case 'right':pano.move(id==='left'?-.108:.108);break
   case 'intro':sheet.close();playIntro();break
   case 'post':
    seen=postMark
    localStorage.setItem(postKey,seen)
    show('Mijn post',inbox(state,team,joined,action))
    paint()
    break
   case 'chat':if(joined)chatRoom(show,state,team);else perform('board');break
   case 'menu':show('Het genootschap',winterMenu()+action('board','Activiteitenbord')+action('bell','🔔 Kerstbel en installatie')+action('intro','▷ Introfilm · 1 minuut')+action('routes','Alle kamers')+action('gallery','De kerstgalerij')+action('speelkamer','🎮 Naar de Speelkamer')+action('arcade','Alle bonusspellen')+(state.caprera?action('caprera',capreraLabel()):'')+(joined?action('team','Teamkamer · '+esc(team.name)):'')+action('people','Gastenboek en mijn team')+action('profile','Mijn dossier')+action('book','Missies')+(state.me.admin?action('control','Beheer'):'')+action('exit','Uitloggen'));break
   case 'exit':exit();break
   case 'control':if(state.me.admin)manage();break
   case 'routes':show('Kies een kamer',winterMenu()+action('gallery','✦ De kerstgalerij')+(state.caprera?action('caprera',capreraLabel()):'')+list()+'<h3>In deze kamer</h3>'+rooms[current][2].filter(x=>x[3]&&!rooms[x[2]]).map(x=>action(x[2],x[3])).join(''));break
   case 'profile':show('Mijn dossier',profile(state.me,state.questions));break
   case 'greetings':guestbook(show,state);break
   case 'people':
    if(state.masked&&team)return show('Ons team',teamView(state,team)+action('chat','Teamgesprek')+action('portrait','Teamportret wijzigen')+action('council','Naar de Raadzaal')+action('greetings','Gastenboek'))
    show('Gastenboek',action('greetings','✎ Lees en schrijf kerstgroeten · '+(state.notes?.length||0))+(team?teamView(state,team):'')+(joined?action('team','Teamkamer · '+esc(team.name)):'')+room(state,team,rooms)+action('salon','Ga naar de salon'));break
   case 'letter':sealed(show,'Het genootschap',()=>perform('welcome'));break
   case 'welcome':show('Een brief voor jou',picture('open-brief')+`<div class="story">Beste ${esc(state.me.alias||state.me.name)},<br><br>De Noordster is in drie stukken gebroken. De oude legende zegt dat ze pas weer straalt als vijf teams iets voor elkaar doen. Pas als we de Noordster samen herstellen, kan het feest beginnen. Kijk door de verrekijker in de Kaartenkamer om te zien wat er vannacht gebeurde.<br><br>Zoek twee teamleden in de kamers. Het open boek in de bibliotheek vertelt jullie wat er op het programma staat.<br><br>Volg de lichtsporen bij de boom, de boeken en de wandkaart. De schatkist wacht.</div>`+action('salon','Naar de salon'));break
   case 'book':{
    const archive=openingMission(state,team)+traceCard()
    const scheduled=state.missions.filter(m=>!m.package&&!m.recipe).sort((a,b)=>Number(!!b.routeCard||!!b.finale)-Number(!!a.routeCard||!!a.finale)||b.at-a.at)
    show('Het missieboek',state.feast?
     '<p>📷 Sluit elke missie af met één kerstfoto per team. Zo groeit de kerstgalerij bij elke opdracht!</p>'+action('gallery','Bekijk de kerstgalerij')+action('speelkamer','🎮 Speelkamer · 7 bonusspelletjes')+(state.caprera?action('caprera',capreraLabel()):'')+feastCard(state)+action('contributions','Menu & muziek')+action('council','De Raadzaal')+missions(scheduled,team,state.finaleMedia)+'<details><summary>Teamvorming en lichtsporen · '+found.size+'/3</summary>'+archive+'</details>':
     archive+(team?.confirmed.length===3?missions(scheduled,team,state.finaleMedia):''))
    break
   }
   case 'map':show('De geheime kaart',picture('kaart')+'<p>Volg de gouden ster. De eindbestemming blijft nog geheim.</p>'+list());break
   case 'scope':
    sheet.close()
    playIntro(()=>show('De nacht van de breuk',
     '<p class="story">De Noordster brak in drie stukken. Eén voor één doofden de kerstlichtjes. Alleen als alle vijf teams de ster samen herstellen, kan het feest beginnen.</p><p>Voer de komende dagen de missies uit en deel jullie aanwijzingen. Zoek op Tweede Kerstdag samen de drie stukken op de geheime locatie.</p><p>Zoek rechts van de verrekijker een lichtspoor bij de wandkaart.</p>'+
     action('book',team?.confirmed.length===3?'Open het missieboek':'Missie 1 · Vorm je team')+action('close','Zoek het lichtspoor')+action('scope','▷ Kijk nog eens')),true)
    break
   case 'star':
    if(!Object.hasOwn(stars,current)||found.has(current))return
    found.add(current)
    if(traceSound)tune()
    try{localStorage.setItem(key,JSON.stringify([...found]))}catch{}
    saveTrace(current)
    paint()
    inventory(true)
    break
   case 'inventory':inventory();break
   case 'chest':show(found.size===3?'De kist gaat open':'De kist zit op slot',picture(found.size===3?'kist-open':'kist-dicht')+(found.size===3?'<p>Een gravure in het deksel! Richt de langste punt naar het noorden. Lees de drie zegels vanaf de bovenkant met de klok mee. Onthoud dit voor de finale.</p>'+action('salon','Terug naar de salon'):action('inventory','Zoek de ontbrekende lichtsporen')));break
  }
 }
 function celebrate(m){
  if(!m||!team)return
  if(sound)chime(true)
  const names=state.teams.map(t=>'<p><b>'+esc(t.name)+'</b><br>'+esc((t.members||[]).map(id=>state.players.find(p=>p.id===id)?.alias).filter(Boolean).join(' · '))+'</p>').join('')
  show('Het licht is terug',(state.social?'<div class="starJoin" aria-hidden="true"><i></i><i></i><i></i></div><h3>De maskers mogen af!</h3>'+(state.contribution?.banquet?action('banquet','✦ Open de bladzijde van de Hoge Raad'):'')+names:'')+starCard({...m,repaired:true},team,state.finaleMedia)+action('frame-'+m.id,'Maak jullie teamportret')+action('book','Missieboek'))
 }
 const lit=e=>celebrate(state.missions.find(m=>m.id===e.detail))
 document.addEventListener('star-lit',lit)
 function reveal(e){
  const m=state.missions.find(m=>m.id===e.detail)
  if(!m)return
  if(m.package)return perform('feast-package')
  show('Missie geslaagd!',picture(m.reward?'uitnodiging':'noordster')+(m.reward?'<article class="story opened"><b>Alleen voor '+esc(team.name)+'</b>\n'+esc(m.reward)+'</article>':'<p>'+esc(m.title)+' is afgerond.</p>')+action('gallery','Bewonder jullie schilderij')+action('book','Terug naar het missieboek')+action('chat','Overleg met je team'))
 }
 document.addEventListener('mission-complete',reveal)
 const clicked=e=>{const b=e.target.closest('[data-act]');if(b)perform(b.dataset.act)}
 const keys=e=>{if(!root.querySelector('dialog[open]')&&['ArrowLeft','ArrowRight'].includes(e.key))perform(e.key==='ArrowLeft'?'left':'right')}
 root.addEventListener('click',clicked);window.addEventListener('keydown',keys)
 enter('hal')
 return {
  open:perform,
  location:()=>current,
  incoming(s){
   if(s.me.teamId!==state.me.teamId&&!q('#profile')){
    sheet.close()
    q('#inviteDialog').close()
    state=s
    paint()
    notify(team?'Je team is nu '+team.name+'.':'Je bent nu zonder team.')
    return
   }
   if(state.masked&&!s.masked&&s.social){
    state=s;paint()
    if(!q('#portrait')&&!q('#profile'))celebrate(s.missions.find(m=>m.finale&&m.repaired))
    return
   }
   if(s.social){
    const changed=JSON.stringify([s.feast,s.missions])!==JSON.stringify([state.feast,state.missions])
    const panel=q('.feastPanel')?.dataset.feastView
    if(changed&&sheet.open&&(panel==='feast-package'||panel==='feast'||q('.feastCard'))){
     const y=sheet.scrollTop
     state=s;paint();perform(panel||'book');sheet.scrollTop=y
     return
    }
    state.social=s.social
    state.contribution=s.contribution
    state.missions=s.missions
    state.feast=s.feast
    state.masked=s.masked
    if(q('#council')&&sheet.open)updateCouncil(s)
   }
   const capreraUnlocked=!state.caprera?.unlocked&&s.caprera?.unlocked
   state.caprera=s.caprera||null
   state.finaleMedia=s.finaleMedia||null
   if(current==='raad')place()
   if(q('#caprera')&&sheet.open)syncCaprera(state.caprera)
   for(const button of inside.querySelectorAll('[data-act=caprera]'))button.textContent=capreraLabel()
   if(!(q('#caprera')&&sheet.open)&&capreraUnlocked)notify('✦ Het laatste raadsel is open! Ga naar de gezamenlijke code.')
   state.freeGallery=s.freeGallery||[]
   state.arcade=s.arcade||{}
   if(q('#notes')){state.notes=s.notes;renderNotes(s)}
   if((q('.openingTask')||q('.gathering'))&&!q('#inviteDialog').open){
    const changed=JSON.stringify([s.teams,s.players,s.missions])!==JSON.stringify([state.teams,state.players,state.missions])
    if(changed){
     const view=q('.openingTask')?'book':'people',scroll=sheet.scrollTop
     state=s;paint();perform(view);sheet.scrollTop=scroll
    }
   }
   if(q('#bulletin')&&state.activities?.[0]?.id!==s.activities?.[0]?.id){
    state=s
    board(show,state)
   }
   if(q('#repair')||q('[data-act^="repair-"]')){
    const m=s.missions.find(x=>x.repaired&&!state.missions.find(y=>y.id===x.id)?.repaired)
    if(m){state=s;celebrate(m)}
   }
   if(s.me.teamId===state.me.teamId)renderChat(s.chat)
   else if(q('#conversation'))sheet.close()
  },
  update(s,quiet){
   const lit=quiet&&joined&&s.missions.find(x=>x.repaired&&state.missions.some(y=>y.id===x.id&&!y.repaired))
   const capreraUnlocked=!state.caprera?.unlocked&&s.caprera?.unlocked
   state=s
   if(!quiet)sheet.close()
   paint()
   if(lit)celebrate(lit)
   else if(quiet&&capreraUnlocked&&!sheet.open)perform('caprera')
  },
  destroy(){stopWorkshop();document.removeEventListener("star-lit",lit);document.removeEventListener("mission-complete",reveal);soundtrack(false);root.removeEventListener('click',clicked);window.removeEventListener('keydown',keys);pano.destroy()}
 }
}
