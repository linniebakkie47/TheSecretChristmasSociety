import {deployedFinaleMedia} from './finale-media.mjs'
import {capreraView,submitCaprera} from './caprera.mjs'
import {arcadeView,saveArcade,galleryView,addGallery,galleryPainting} from './bonus.mjs'
import {activate,adminView,winterState,winterPlay,beforePhoto,afterPhoto} from './winter.mjs'
import {bells,event,feed,subscribe} from './bells.mjs'
import {createHash,randomBytes,randomInt,scryptSync,timingSafeEqual} from 'node:crypto'
export const hash=s=>createHash('sha256').update(s).digest('hex')
function check(ok,status=400,message='Controleer de ingevulde gegevens.'){
 if(!ok)throw Object.assign(new Error(message),{http:status})
}
function str(v,max,empty=false){
 check(typeof v==='string'&&v.length<=max&&!v.includes('\0')&&(empty||v.trim()))
 return v.trim()
}
const normalize=s=>s.toLowerCase().replace(/[ -]/g,'')
const format=/^[a-z]{7,20}[0-9]{6}$/
const derive=(value,salt)=>scryptSync(value,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})
const player=(id,name,code)=>({id,name,code,admin:id===1,teamId:null,alias:'',answers:[],photo:''})
function manageTeams(g,d,bell){
 const {players,teams}=g
 const name=str(d.name,80,true)
 check(!name||teams.length<5,409,'Er zijn al vijf teams. Gebruik een bestaand team.')
 check(!name||!teams.some(t=>t.name.toLowerCase()===name.toLowerCase()),409,'Die teamnaam bestaat al.')
 const next=teams.map(t=>({...t,members:[...t.members],confirmed:[...t.confirmed]}))
 const fresh={id:g.serial+1,name,organizerId:null,members:[],confirmed:[]}
 if(name)next.push(fresh)
 check(Array.isArray(d.moves)&&d.moves.length<=15&&(name||d.moves.length))
 const changes=new Map()
 for(const move of d.moves){
  const p=players.find(p=>p.id===move?.id)
  check(p&&!changes.has(p))
  const old=next.find(t=>t.id===p.teamId)
  check(p.teamId===move.from&&!!old?.confirmed.includes(p.id)===move.confirmed,409,'De indeling is veranderd. Vernieuw het overzicht.')
  const dest=move.to==='new'&&name?fresh:next.find(t=>t.id===move.to&&t!==fresh)
  check((move.to===null||dest)&&dest!==old)
  if(old){
   old.members=old.members.filter(id=>id!==p.id)
   old.confirmed=old.confirmed.filter(id=>id!==p.id)
   if(old.organizerId===p.id)old.organizerId=null
  }
  if(dest){dest.members.push(p.id);dest.confirmed.push(p.id)}
  changes.set(p,dest?.id??null)
 }
 for(const t of next){
  check(t.members.length<=3,409,'Een team mag maximaal drie spelers hebben, inclusief uitnodigingen.')
  if(!t.slot&&t.confirmed.length===3)t.slot=1+next.filter(x=>x.slot).length
 }
 if(name)g.serial=fresh.id
 g.teams=next
 for(const [p,id] of changes){
  p.teamId=id
  bell.events=bell.events.filter(e=>e.source!=='invite-'+p.id)
 }
 return {ok:true}
}
export function play(g,route,d,token,headers,isAdmin,finaleMedia=deployedFinaleMedia){
 const now=Date.now()
 if(!g.players){
  Object.assign(g,{players:[player(1,'Beheer',null)],sessions:[],tabs:[],teams:[],serial:0,
   missions:[],letters:[],chat:[],questions:['Wat is je favoriete kerstmoment?','Welk kerstnummer zing jij luidkeels mee?','Welke lekkernij red jij als eerste uit de sneeuw?']})
 }
 const {players,teams,questions,letters,missions,chat}=g
 g.sessions=g.sessions.filter(s=>s.until>now)
 g.tabs=g.tabs.filter(t=>t.time>now-20000&&g.sessions.some(s=>s.key===t.key))
 if(route==='login'){
  const value=str(d.code,100),code=hash(value.toUpperCase())
  const recovery=isAdmin(value)
  let p=recovery?players[0]:players.find(p=>!p.admin&&p.code===code)
  if(!p&&g.shortLogin&&format.test(normalize(value))){
   const {salt,verifier}=g.shortLogin
   const failures=(g.shortFailures||[]).filter(at=>at>now-300000)
   check(failures.length<8,429,'Te veel pogingen. Wacht vijf minuten of gebruik de noodcode.')
   if(timingSafeEqual(derive(normalize(value),salt),Buffer.from(verifier,'hex'))){
    p=players[0]
    g.shortFailures=[]
   }else g.shortFailures=[...failures,now]
  }
  check(p,401,'Deze code is niet geldig.')
  const sid=randomBytes(32).toString('hex')
  g.sessions=g.sessions.filter(s=>s.key!==token)
  g.sessions.push({id:p.id,key:hash(sid),recovery,until:now+2592000000})
  headers.set('Set-Cookie','session='+sid+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000')
  return {ok:true}
 }
 const uid=g.sessions.find(s=>s.key===token)?.id, me=players.find(p=>p.id===uid)
 check(me,401,'Log opnieuw in.')
 const team=teams.find(t=>t.id===me.teamId),joined=team?.confirmed.includes(uid)
 const member=joined?team.id:null
 const bell=bells(g)
 if(route==='subscribe'){
  check(subscribe(g,d.sub,token,uid),400,'Deze browser ondersteunt de kerstbel nog niet.')
  event(g,'De kerstbel staat aan','Tik om het activiteitenbord te openen.','board',{scope:'player',target:uid,hidden:true})
  return {ok:true}
 }
 if(route==='unsubscribe'||route==='logout'){
  bell.devices=bell.devices.filter(x=>x.token!==token)
  if(route==='unsubscribe')return {ok:true}
  g.sessions=g.sessions.filter(s=>s.key!==token)
  headers.set('Set-Cookie','session=; Secure; HttpOnly; Path=/; Max-Age=0')
  return {ok:true}
 }
 if(route==='pulse'||route==='away'){
  const tab=str(d.tab,64),room=d.room??'salon'
  g.tabs=g.tabs.filter(t=>t.key!==token||t.tab!==tab)
  if(route==='away')return {ok:true}
  check(['hal','salon','bibliotheek','kaart','schat','team','beheer','raad','speelkamer'].includes(room))
  g.tabs.push({tab,key:token,id:uid,time:now,room:['beheer','team'].includes(room)?'privé':room})
 }
 const online=new Map(g.tabs.map(t=>[t.id,t.room]))
 const visible=l=>l.at<=now&&(l.scope==='all'||(l.scope==='team'?member:uid)===l.target)
 const mail=all=>letters.filter(l=>all||visible(l)).map(({read,...l})=>({...l,read:read.includes(uid)})).sort((a,b)=>b.at-a.at)
 const program=()=>missions.slice().sort((a,b)=>a.at-b.at)
 if(route==='state'||route==='pulse'){
  const {code,...self}=me
  const finaleFilm=finaleMedia.view(g,now)
  return winterState(g,joined?team:null,online,{...(finaleFilm?{finaleMedia:finaleFilm}:{}),caprera:capreraView(g,joined?team:null,now),arcade:arcadeView(g,uid),freeGallery:galleryView(g,uid),notes:g.notes||[],activities:feed(g,uid),pushKey:bell.keys.publicKey,subscribed:bell.devices.some(d=>d.token===token),me:self,questions,teams,letters:mail(false),chat:chat.filter(m=>m.teamId===member),
   players:players.map(p=>{
    const row={id:p.id,alias:p.alias||p.name,online:p.id===uid||online.has(p.id)}
    if(row.online)Object.assign(row,{room:online.get(p.id)||'hal',photo:p.photo,teamId:p.teamId,blunder:p.answers[0]||''})
    return row
   }),missions:program().filter(m=>m.at<=now).map(({rewards,seal,...m})=>{
    if(member&&m.done.includes(member)&&rewards?.[team.slot-1])m.reward=rewards[team.slot-1]
    return m
   })})
 }
 if(route==='finale-video'){
  check(finaleMedia.authorize(g,now),404,'De finalefilm is nog niet beschikbaar.')
  return {ok:true}
 }
 if(route==='caprera-code')return submitCaprera(g,joined?team:null,me,d,now)
 if(route==='arcade-score')return saveArcade(g,uid,d)
 if(route==='gallery-add')return addGallery(g,me,joined?team:null,d,now)
 if(route==='winter-start'){
  check(me.admin,403)
  const progress=()=>JSON.stringify([g.teams,g.players,g.chat,g.notes,g.letters,g.missions.filter(m=>m.id<=6).map(m=>[m.id,m.done,m.frames,m.repaired])])
  const original=progress()
  const output=activate(g,now)
  check(original===progress(),409,'De bestaande voortgang is gewijzigd. Activering afgebroken.')
  return output
 }
 if(['feast','contribution','winter-admin','team-dm','team-gift','team-portrait','admin-gift'].includes(route))
  return winterPlay(g,joined?team:null,me,route,d)
 if(route==='trace'){
  check(['hal','bibliotheek','kaart'].includes(d.room),400,'Onbekend lichtspoor.')
  me.traces??=[]
  if(!me.traces.includes(d.room))me.traces.push(d.room)
 }else if(route==='guestbook'){
  const body=str(d.body,400)
  g.notes??=[]
  g.noteSeq=(g.noteSeq||0)+1
  g.notes.unshift({id:g.noteSeq,author:uid,alias:g.winter?team?.name||"Genootschap":me.alias||me.name,body,at:now})
 }else if(route==='remove-note'){
  const note=g.notes?.find(n=>n.id===d.id)
  check(note&&(me.admin||note.author===uid),403,'Je kunt alleen eigen groeten verwijderen.')
  g.notes=g.notes.filter(n=>n!==note)
 }else if(route==='read'){
  const l=letters.find(l=>l.id===d.id&&visible(l))
  check(l,404)
  if(!l.read.includes(uid))l.read.push(uid)
 }else if(route==='chat'){
  check(joined,403)
  check(d.teamId===undefined||d.teamId===member,409,'Je team is veranderd. Open je teamkamer opnieuw.')
  event(g,'Bericht in de teamkamer','Een teamgenoot heeft iets geschreven.','chat',{scope:'team',target:member,except:uid})
  chat.push({id:chat.length+1,alias:me.alias||me.name,teamId:member,body:str(d.body,1000),at:now})
 }else if(route==='profile'){
  check(!d.questions||JSON.stringify(d.questions)===JSON.stringify(questions),409,'Vragen gewijzigd. Open je profiel opnieuw.')
  check(typeof d.alias==='string'&&d.alias.trim().length>=2&&d.alias.trim().length<=60,400,'Kies een schuilnaam van 2 tot 60 tekens.')
  check(Array.isArray(d.answers)&&d.answers.length===3&&d.answers.every(a=>typeof a==='string'&&a.trim()&&a.length<=1000),400,'Vul alle drie de antwoorden in.')
  check(!d.photo||typeof d.photo==='string'&&d.photo.length<=280000,413,'Je foto is nog te groot. Probeer een andere foto.')
  const photo=str(d.photo||'',280000,true)
  if(photo){
   check(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo),400,'Kies opnieuw een foto of gebruik de kerstboom.')
   const raw=Buffer.from(photo.split(',')[1],'base64')
   check(raw.subarray(0,3).toString('hex')==='ffd8ff'&&raw.subarray(-2).toString('hex')==='ffd9'&&!raw.includes('Exif\0\0'),400,'Kies je foto opnieuw zodat we de locatiegegevens kunnen verwijderen.')
  }
  Object.assign(me,{alias:str(d.alias,60),photo,answers:d.answers.map(x=>str(x,1000))})
 }else if(route==='team'){
  const ids=d.members
  check(Array.isArray(ids)&&[1,2].includes(ids.length)&&new Set(ids).size===ids.length&&!ids.includes(uid))
  check(team||teams.length<5,409,'Er zijn al vijf teams. Vraag de beheerder om een plek.')
  const group=team||{id:++g.serial,name:str(d.name,80),organizerId:uid,members:[uid],confirmed:[uid]}
  check(group.confirmed.includes(uid)&&group.members.length+ids.length<=3,409)
  for(const id of ids){
   const p=players.find(p=>p.id===id)
   check(p&&!p.teamId&&online.has(id),409,'Deze speler is bezet of offline.')
   event(g,'Teamuitnodiging','Wil je meedoen met '+group.name+'?','people',{scope:'player',target:id,source:'invite-'+id})
   p.teamId=group.id
   group.members.push(id)
  }
  if(!team){teams.push(group);me.teamId=group.id}
 }else if(route==='confirm'){
  check(team)
  bell.events=bell.events.filter(e=>e.source!=='invite-'+uid)
  if(!joined)team.confirmed.push(uid)
  if(!team.slot&&team.confirmed.length===3)team.slot=1+teams.filter(t=>t.slot).length
 }else if(route==='leave'||route==='decline'){
  check(team&&(!team.slot||!joined)&&(route!=='decline'||!joined),409)
  const expired=uid===team.organizerId?team.members:[uid]
  bell.events=bell.events.filter(e=>!expired.some(id=>e.source==='invite-'+id))
  if(uid===team.organizerId){
   for(const p of players)if(p.teamId===team.id)p.teamId=null
   g.teams=teams.filter(t=>t!==team)
  }else{
   me.teamId=null
   for(const key of ['members','confirmed'])team[key]=team[key].filter(id=>id!==uid)
  }
 }else if(route==='painting'){
  if(Number.isInteger(d.id)&&d.id<0)return galleryPainting(g,d)
  const m=missions.find(m=>m.id===d.id&&m.at<=now)
  check(m?.frames?.some(f=>f.team===d.team),404)
  return {mission:m.id,team:d.team}
 }else if(route==='repair'){
  check(team?.slot&&team.confirmed.length===3,403)
  const m=missions.find(m=>m.id===d.id&&m.at<=now&&m.finale)
  check(m,404)
  beforePhoto(g,team,m)
  if(!m.repaired){
   check(m.seal===d.seal,400,'De zegels passen nog niet. Begin bovenaan en lees met de klok mee.')
   m.repaired=true
   event(g,'De Noordster straalt weer!','Drie stukken, één licht. Maak nu jullie teamportret.','book')
  }
 }else if(route==='done'){
  check(team?.slot&&team.confirmed.length===3)
  const m=missions.find(m=>m.id===d.id&&m.at<=now)
  check(m,404)
  beforePhoto(g,team,m)
  check(!m.finale||m.repaired,409,'Herstel eerst samen de Noordster.')
  check(!m.done.includes(member),409,'Een teamgenoot heeft deze missie al ingelijst.')
  const photo=str(d.photo,700000)
  check(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(photo))
  const raw=Buffer.from(photo.split(',')[1],'base64')
  check(raw.length>100&&raw.subarray(0,3).toString('hex')==='ffd8ff'&&raw.subarray(-2).toString('hex')==='ffd9'&&!raw.includes('Exif'),400,'Kies een geldige foto.')
  const caption=str(d.caption??'',75,true)
  m.frames??=[]
  m.frames.push({team:member,caption,at:now})
  m.done.push(member)
  afterPhoto(g,m)
  event(g,team.name+' heeft een missie voltooid!',m.title+' · Bekijk het schilderij in de kerstgalerij.','photo-'+m.id+'-'+member,{except:uid})
  if(m.compass)event(g,'Een kaartstuk gevonden',team.name+' heeft een deel van het kompas ontcijferd.','book',{except:uid})
  return {mission:m.id,team:member,photo}
 }else{
  check(me.admin,403)
  if(route==='admin-team')return manageTeams(g,d,bell)
  if(route==='admin-short-code'){
   check(g.sessions.some(s=>s.key===token&&s.recovery===true),403)
   const value=normalize(str(d.code,40))
   check(format.test(value))
   const salt=randomBytes(16).toString('hex')
   g.shortLogin={salt,verifier:derive(value,salt).toString('hex')}
   g.shortFailures=[]
   return {ok:true}
  }
  if(route==='announcement'){
   check(d.scope==='all'||d.scope==='player'&&players.some(p=>p.id===d.target)||d.scope==='team'&&teams.some(t=>t.id===d.target&&t.slot))
   check(Number.isSafeInteger(d.at)&&d.at>0&&d.at<8640000000000000)
   const ev=event(g,str(d.title,75),str(d.body,240),'board',{scope:d.scope,target:d.scope==='all'?null:d.target,at:Math.max(now,d.at),manual:true})
   return {id:ev.id}
  }
  if(route==='cancel-announcement'){
   check(bell.events.some(e=>e.manual&&e.id===d.id&&e.at>now),409,'Dit bericht is al vrijgegeven.')
   bell.events=bell.events.filter(e=>e.id!==d.id)
   return {ok:true}
  }
  if(route==='admin')return {...adminView(g),bellRun:bell.lastRun,devices:bell.devices.length,announcements:bell.events.filter(e=>e.manual).map(({queue,lease,...e})=>e),players:players.map(({id,name,alias,teamId})=>({id,name,alias,teamId})),missions:program(),questions,letters:mail(true),chat}
  if(route==='add'||route==='reset'){
   const code=randomBytes(8).toString('hex').toUpperCase()
   if(route==='add'){
    check(players.length<15,409)
    players.push(player(players.length+1,str(d.name,80),hash(code)))
   }else{
    const p=players.find(p=>p.id===d.id)
    check(p&&p!==me)
    bell.devices=bell.devices.filter(x=>x.uid!==p.id)
    p.code=hash(code)
    g.sessions=g.sessions.filter(s=>s.id!==p.id)
   }
   return {code}
  }
  if(route==='questions'){
   check(Array.isArray(d.questions)&&d.questions.length===3)
   g.questions=d.questions.map((v,i)=>{
    const label=str(v,250)
    if(label!==questions[i])for(const p of players)if(p.answers.length)p.answers[i]=''
    return label
   })
  }else if(route==='mission'||route==='letter'){
   const list=route==='mission'?missions:letters
   check(Number.isSafeInteger(d.at)&&d.at>0)
   let item=list.find(x=>x.id===d.id)
   if(d.id==null){item={id:list.length+1};list.push(item)}
   check(item)
   Object.assign(item,{title:str(d.title,150),body:str(d.body,10000),at:d.at})
   if(route==='mission'){
    if(d.compass===true)item.compass=true
    item.done??=[]
    if(d.finale===true&&!item.finale){
     check(!item.done.length,409,'Deze missie is al gespeeld.')
     item.finale=true
     item.seal=String(randomInt(100000000,1000000000))
     item.repaired=false
    }
    if(d.rewards!==undefined){
     check(Array.isArray(d.rewards)&&d.rewards.length===5)
     item.rewards=d.rewards.map(x=>str(x,2000,true))
    }
   }else{
    check(d.scope==='all'||d.scope==='player'&&players.some(p=>p.id===d.target)||d.scope==='team'&&teams.some(t=>t.id===d.target))
    Object.assign(item,{scope:d.scope,target:d.scope==='all'?null:d.target,read:[]})
   }
   const source=route+'-'+item.id
   const old=bell.events.find(e=>e.source===source)
   if(!old||old.at!==item.at||item.at>now){
    if(route==='letter')event(g,'Nieuwe kerstpost','Een verzegelde brief ligt voor je klaar.','mail-'+item.id,{source,at:item.at,scope:item.scope,target:item.target})
    else event(g,'Het missieboek is geopend',item.title,'book',{source,at:item.at})
   }
   return {id:item.id,ok:true}
  }else check(false,404)
 }
 return {ok:true}
}
