import {playIntro,soundtrack} from './film.js'
import {panorama} from './panorama.js'
import {room,teamView,profile,missions,bindPlayer,invite} from './player.js'
import {esc,notify} from './common.js'

const rooms={
 hal:['Ontvangsthal',.5,[
  [.50,.40,'salon','Naar de salon'],[.50,.706,'letter','De brief'],[.925,.475,'bibliotheek','Bibliotheek'],[.038,.55,'kaart','Kaartenkamer'],[.32,.42,'profile','Dossier'],[.715,.435,'beheer','Werkkamer']]],
 salon:['Salon',.50,[[.94,.45,'bibliotheek','Bibliotheek'],[.50,.72,'people','Gastenboek'],[.065,.48,'hal','Ontvangsthal'],[.50,.55,'fire']]],
 bibliotheek:['Bibliotheek',.50,[[.5,.686,'book','Missieboek'],[.227,.5,'kaart','Kaartenkamer'],[.92,.47,'salon','Salon'],[.38,.575,'profile','Dossier'],[.5,.54,'fire']]],
 kaart:['Kaartenkamer',.50,[[.50,.69,'map','Landkaart'],[.52,.40,'scope','Telescoop'],[.94,.45,'schat','Schatkamer'],[.07,.5,'bibliotheek','Bibliotheek']]],
 schat:['Schatkamer',.5,[[.5,.50,'chest','Open de kist'],[.94,.50,'hal','Ontvangsthal'],[.37,.46,'inventory','Verzameling'],[.64,.52,'kaart','Kaartenkamer']]],
 beheer:['Geheime werkkamer',.5,[[.5,.68,'control','Commandocentrum'],[.94,.45,'hal','Ontvangsthal'],[.29,.5,'profile','Dossier']]]
}
const stars={hal:[.11,.34],bibliotheek:[.72,.48],kaart:[.78,.41]}
const img=name=>'images/collectie/'+name+'.png'
const picture=name=>`<img class="illustration" src="${img(name)}" alt="">`
const action=(id,label)=>`<button data-act="${id}">${label}</button>`
let audio
function chime(){
 try{
  audio??=new AudioContext()
  audio.resume()
  for(const [i,hz] of [660,988,1320].entries()){
   const t=audio.currentTime+i*.09,g=audio.createGain(),o=audio.createOscillator()
   o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.043,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.72)
   o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.75)
  }
 }catch{}
}

export function explore(root,state,practice,manage,exit){
 let current='hal',sound=false,team,online,canAdd,prevCount=0
 const key='noordster-v1-'+state.me.id
 const found=new Set()
 if(!practice){
  try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))if(Object.hasOwn(stars,id))found.add(id)}
  catch{notify('Sterren blijven alleen bewaard zolang de kamer open is.')}
 }
 root.innerHTML=`<section class="world">
  <div class="scene" role="region" aria-label="Rondkijken met vegen of pijltjestoetsen"><canvas aria-hidden="true"></canvas><div class="veil"></div><div class="objects"></div></div>
  <div class="top"><button class="disc" data-act="menu" aria-label="Menu">☰</button><div><small>${practice?'Oefenkamer':'Operatie Noordpool'}</small><h1></h1></div><button class="disc" data-act="sound" aria-label="Geluid aanzetten" aria-pressed="false">♪</button></div>
  <button class="rotate prev" aria-label="Kijk links" data-act="left">‹</button><button class="rotate next" aria-label="Kijk rechts" data-act="right">›</button>
  <div class="foot"><p class="guide" aria-live="polite"></p><div class="tools"></div></div>
 </section>
 <dialog id="sheet" aria-labelledby="sheetTitle"><div class="sheethead"><h2 id="sheetTitle"></h2><button class="secondary" aria-label="Sluiten" data-act="close">×</button></div><div id="inside"></div></dialog>
 <dialog id="inviteDialog" aria-labelledby="guestName"></dialog>`
 const q=sel=>root.querySelector(sel),stage=q('.scene'),sheet=q('#sheet'),inside=q('#inside')
 const turn={value:.5}, pano=panorama(stage,turn)
 const guide=txt=>q('.guide').textContent=txt
 sheet.addEventListener('close',()=>{if(practice)paint()})
 q('#inviteDialog').addEventListener('close',()=>{if(practice&&!sheet.open)paint()})
 const postKey='post-v1-'+state.me.id
 let seen=practice?'':localStorage.getItem(postKey),postMark=''
 const free=p=>p.id!==state.me.id&&canAdd&&!p.teamId
 const tool=(id,image,title)=>`<button data-act="${id}"><img src="${img(image)}" alt="">${title}</button>`
 function place(){
  const spots=rooms[current][2].filter(x=>x[2]!=='beheer'||state.me.admin)
  let html=spots.map(([u,v,id,label])=>id==='fire'?`<span class="fire" data-u="${u}" data-v="${v}"></span>`:
   `<button class="hot" data-u="${u}" data-v="${v}" data-act="${id}"><span class="spark" aria-hidden="true">✦</span><b>${label}</b></button>`).join('')
  if(stars[current]&&!found.has(current)){
   const [u,v]=stars[current]
   html+=`<button class="hot star" data-u="${u}" data-v="${v}" data-act="star" aria-label="Verborgen ster oppakken"><span class="spark">✧</span></button>`
  }
  if(current==='salon'){
   const guests=online.filter(p=>p.id!==state.me.id)
   const slots=[0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7]
   guests.forEach((p,i)=>{
    const u=.5+slots[i]*.068
    const v=i%3===0 ? .36 : .335
    html+=`<button class="hot person" data-u="${u}" data-v="${v}" data-act="guest-${p.id}" aria-label="${esc(p.alias)} ${free(p)?'uitnodigen':'bekijken'}"><img src="${esc(p.photo||img('icoon-profiel'))}" alt=""><b>${esc(p.alias)}</b></button>`
   })
  }
  q('.objects').innerHTML=html
  pano.render()
 }
 function paint(){
  team=state.teams.find(t=>t.id===state.me.teamId)
  online=state.players.filter(p=>p.online)
  canAdd=!team||(team.members.length<3&&team.confirmed.includes(state.me.id))
  const pending=team&&!team.confirmed.includes(state.me.id)
  postMark=JSON.stringify([team?.id,team?.confirmed.length,team?.confirmed.length===3?state.missions.map(m=>[m.id,m.at]):[]])
  q('.tools').innerHTML=tool('routes','noordster','Kamers')+tool('profile','icoon-profiel','Profiel')+tool('people','icoon-team',pending?'Uitnodiging!':online.length+' online')+tool('post','icoon-berichten','Post')+tool('inventory','icoon-inventaris',found.size+'/3 sterren')
  q('[data-act=post]').classList.toggle('new',postMark!==seen)
  q('h1').textContent=rooms[current][0]
  guide(pending?'Je bent uitgenodigd! Tik op Uitnodiging.':({
   hal:'Veeg om rond te kijken · Tik op een lichtje',
   bibliotheek:'Zoek het open boek bij de haard.',
   salon:online.length>1?'Tik op een portret · Veeg voor meer gasten':'Nog niemand anders bij het haardvuur.',
   kaart:'Kijk door de telescoop of bekijk de kaart.',
   schat:'Drie verborgen sterren openen de kist.',
   beheer:'Tik op het bureau voor het beheer.'
  })[current])
  if(team?.confirmed.length===3&&prevCount<3)guide('Team compleet! Zoek het boek in de bibliotheek.')
  prevCount=team?.confirmed.length||0
  place()
 }
 function enter(id){
  if(id==='beheer'&&!state.me.admin)return
  sheet.close();current=id;turn.value=rooms[id][1]
  stage.classList.remove('enter');void stage.offsetWidth;stage.classList.add('enter')
  pano.load('images/kamers/'+id+'.png');paint()
 }
 function show(title,html){
  q('#sheetTitle').textContent=title
  inside.innerHTML=html;bindPlayer(state)
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
 }
 const list=()=>Object.entries(rooms).filter(([id])=>id!=='beheer'||state.me.admin).map(([id,[label]])=>`<button class="route" data-act="${id}" aria-current="${id===current}"><img src="images/kamers/${id}.png" alt="">${label}</button>`).join('')
 const inventory=()=>show('Sterrenjacht · '+found.size+'/3',picture('artefact')+'<p>Zoek drie kleine sterren zonder naam. Veeg langs de muren en tik op de fonkeling.</p>'+Object.keys(stars).map((id,i)=>action(id,(found.has(id)?'★ ':'☆ ')+['Bij de kerstboom','Tussen de boeken','Op de wandkaart'][i])).join('')+action('schat','Ga naar de schatkist'))
 function perform(id){
  if(id==='sound'){
   sound=!sound;const b=q('[data-act=sound]')
   b.setAttribute('aria-pressed',String(sound));b.setAttribute('aria-label',sound?'Geluid uitzetten':'Geluid aanzetten');b.textContent=sound?'♫':'♪'
   soundtrack(sound);notify(sound?'Kerstmuziek aan':'Kerstmuziek uit')
  }
  if(sound)chime()
  if(Object.hasOwn(rooms,id))return enter(id)
  if(id.startsWith('guest-')){
   const p=online.find(p=>p.id===Number(id.slice(6)))
   if(!p)return
   if(free(p))invite(state,p.id)
   else show(p.alias,'<p>'+esc(p.blunder||'De blunder is nog geheim.')+'</p>'+action('people','Bekijk de teams'))
   return
  }
  switch(id){
   case 'close':sheet.close();break
   case 'left':case 'right':pano.move(id==='left'?-.108:.108);break
   case 'intro':sheet.close();playIntro();break
   case 'post':
    seen=postMark
    if(!practice)localStorage.setItem(postKey,seen)
    q('[data-act=post]').classList.remove('new')
    show('Mijn post',picture('open-brief')+
      (team?action('people',team.confirmed.includes(state.me.id)?esc(team.name)+' · '+team.confirmed.length+' van 3 akkoord':'Uitnodiging voor '+esc(team.name)):'')+
      (team?.confirmed.length===3?state.missions.map(m=>action('book',esc(m.title)+(m.done.includes(team.id)?' · Klaar':''))).join(''):'')+
      action('letter','De brief van het genootschap')+action('intro','Bekijk de introfilm')+
      '<p class="muted">Teamuitnodigingen en vrijgegeven missies verschijnen hier zodra je de app opent. Er worden geen berichten naar je telefoon verstuurd.</p>')
    break
   case 'menu':show('Het genootschap',action('intro','▷ Introfilm · 1 minuut')+action('routes','Alle kamers')+action('people','Spelers en mijn team')+action('profile','Mijn dossier')+action('book','Missies')+(state.me.admin?action('control','Beheer')+'<button class="practice">Probeer de oefenkamer</button>':'')+action('exit',practice?'Oefenkamer sluiten':'Uitloggen'));break
   case 'exit':exit();break
   case 'control':if(state.me.admin)manage();break
   case 'routes':show('Kies een kamer',list()+'<h3>In deze kamer</h3>'+rooms[current][2].filter(x=>x[3]&&!rooms[x[2]]).map(x=>action(x[2],x[3])).join(''));break
   case 'profile':show('Mijn dossier',profile(state.me));break
   case 'people':show('Gastenboek',(team?teamView(state,team):'')+room(state,team)+action('salon','Ga naar de salon'));break
   case 'letter':show('Een brief voor jou',picture('open-brief')+`<div class="story">Beste ${esc(state.me.alias||state.me.name)},<br><br>De Noordster is in drie stukken gebroken. Zoek twee medeplichtigen in de salon. Het open boek in de bibliotheek vertelt jullie wat er op het programma staat.<br><br>Volg de sterren bij de boom, de boeken en de wandkaart. De schatkist wacht.</div>`+action('salon','Naar de salon'));break
   case 'book':show('Het missieboek',team?.confirmed.length===3?missions(state.missions,team):picture('icoon-slot')+'<p>Het boek gaat open als drie spelers hun team hebben bevestigd.</p>'+action('people','Vind je teamgenoten'));break
   case 'map':show('De geheime kaart',picture('kaart')+'<p>Volg de gouden ster. De eindbestemming blijft nog geheim.</p>'+list());break
   case 'scope':show('Door de telescoop',picture('overwinning')+'<p>De Noordster wijst naar een kaart aan de muur. Zoek rechts van de telescoop.</p>');break
   case 'star':found.add(current);if(!practice){try{localStorage.setItem(key,JSON.stringify([...found]))}catch{notify('Je sterren konden niet worden bewaard.')}}paint();guide(found.size===3?'Alle sterren gevonden! Ga naar de schatkamer.':'Ster gevonden! '+found.size+' van 3 in je tas.');break
   case 'inventory':inventory();break
   case 'chest':show(found.size===3?'De Noordster is hersteld':'De kist zit op slot',picture(found.size===3?'kist-open':'kist-dicht')+(found.size===3?'<p>Jij bent nu Sterrenbewaarder. Geef je teamgenoten een geheime groet en laat ze raden wat die betekent.</p>'+action('salon','Terug naar de salon'):action('inventory','Zoek de ontbrekende sterren')));break
  }
 }
 const clicked=e=>{const b=e.target.closest('[data-act]');if(b)perform(b.dataset.act)}
 const keys=e=>{if(!root.querySelector('dialog[open]')&&['ArrowLeft','ArrowRight'].includes(e.key))perform(e.key==='ArrowLeft'?'left':'right')}
 root.addEventListener('click',clicked);window.addEventListener('keydown',keys)
 enter('hal')
 return {
  update(s,quiet){
   state=s
   if(!quiet)sheet.close()
   paint()
  },
  destroy(){soundtrack(false);root.removeEventListener('click',clicked);window.removeEventListener('keydown',keys);pano.destroy()}
 }
}
