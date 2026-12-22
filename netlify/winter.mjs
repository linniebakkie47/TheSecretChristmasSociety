import {randomInt} from 'node:crypto'
import {event} from './bells.mjs'
import {roles} from './roles.mjs'
import {isPackingList} from './meter.mjs'
import {store,validPhrase,socialView,socialAdmin,socialPlay} from './social.mjs'
import {contributionView,saveContribution} from './contribution.mjs'

const date=(day,hour)=>Date.parse('2026-12-'+day+'T'+String(hour).padStart(2,'0')+':00:00+01:00')
const check=(ok,message='Deze stap is nog niet beschikbaar.',http=409)=>{
 if(!ok)throw Object.assign(Error(message),{http})
}
function shuffle(values){
 const a=[...values]
 for(let i=a.length-1;i>0;i--){
  const j=randomInt(i+1)
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
const ids=g=>g.teams.map(t=>t.id)
const mission=(g,key)=>g.missions.find(m=>m.package===key)
const count=(g,key)=>mission(g,key).done.length
const swapped=g=>g.winter.exchangeOpen&&(count(g,'deposit')===5||g.winter.forced)
const ready=g=>count(g,'execute')===5
function released(g,id){
 return g.winter.progress[id].earned.length===5
}
export function activate(g,now){
 check(!g.winter,'De kersteditie is al actief.')
 check(g.teams.length===5&&g.teams.every(t=>t.confirmed.length===3&&t.slot)&&new Set(g.teams.flatMap(t=>t.confirmed)).size===15,'Controleer eerst de vijf bestaande teams.')
 const m=id=>g.missions.find(v=>v.id===id)
 check(g.missions.length===6&&m(1)?.title==='Het alibi van de kerstman'&&m(5)?.compass&&m(6)?.finale&&!m(6).repaired&&
  g.missions.every(x=>!x.done.length&&!x.frames?.length)&&m(1).at>now,'Het programma is inmiddels veranderd. Activering afgebroken.')
 const order=shuffle(ids(g)),jobs=shuffle([0,1,2,3,4])
 const w=g.winter={roles:{},progress:{},assignments:{},exchangeOpen:false,forced:false}
 order.forEach((id,i)=>{
  w.roles[id]=jobs[i]
  w.progress[id]={earned:[],checked:[],crumbs:[]}
  w.assignments[id]=order[(i+1)%5]
  store(g,id)
 })
 function plan(id,title,body,at,extra={}){
  const task=m(id)||{id,done:[]}
  if(!m(id))g.missions.push(task)
  Object.assign(task,{title,body,at,...extra})
  if(!extra.package)event(g,id===2?'De menukaart is geopend':'Het missieboek is geopend',id===2?'Open het receptenboek en controleer de boodschappenlijst.':title,'book',{source:'mission-'+id,at})
 }
 plan(1,'Het verdwenen receptenboek','Zoek samen vijf voorwerpen in de kamers. Tik op elk voorwerp en los het raadsel op. Het receptenboek wijst de weg en bewaart jullie vondsten. Bij de vijfde vondst verschijnt jullie geheime opdracht. Pak thuis de spullen, het recept, de instructies en de houdbare ingrediënten in. Bewaar verse ingrediënten gekoeld. Pak één grappig cadeau apart in. Zet op elk pakje alleen jullie teamnaam. Deel één foto van de pakjes onder jullie eigen kerstboom. Dan is missie 3 voltooid!',now,{rewards:[],recipe:true})
 plan(2,'De menukaart met geheugenverlies','Gebruik alleen jullie eigen geheime opdracht uit het receptenboek. Nog verzegeld? Zoek de vijf voorwerpen in de kamers. Geef jullie bijdrage een schuilnaam. Stuur de naam zonder klinkers via de Raadzaal naar een ander team en laat hen raden. Vul schuilnaam, ingrediënten en allergenen in bij Menu & muziek. Fotografeer één mysterieus ingrediënt voor de kerstgalerij.',date(21,12))
 plan(3,'Radio Rendier','Kies drie nummers met artiest. Eén om binnen te komen, één om vals mee te zingen en één waarop de boom zelf danst. Lever ze in via Menu & muziek. Maak een kerstige albumhoes zonder herkenbare gezichten.',date(23,16))
 plan(4,'Paklijst · herinnering voor missie 3','Controleer de labels, het recept, de instructies en het aparte cadeau. Vergeet de gekoelde ingrediënten niet bij vertrek. De thuisfoto hoort bij Het verdwenen receptenboek en hoeft maar één keer.',date(24,11))
 m(2).contribution='dish'
 m(3).contribution='songs'
 plan(5,'De vijf verscheurde kerstkaarten','Kruimel heeft het adres versnipperd! Los jullie kaart op en stuur de letter en uitkomst via de Raadzaal naar alle vier andere teams. Leg A tot en met E op volgorde en controleer samen de bestemming. Fotografeer jullie reisuitrusting met iets kerstigs, zonder adres in beeld. Om 10.00 uur volgt de reisbevestiging. Vertrek om 11.00 uur.',date(26,8),{compass:false,routeCard:true,rewards:[
 'A · Naam, eerste helft. Neem de beginletters van Hert, Engel, Tak. Dan een spatie en wat een kaars verspreidt naast warmte (5 letters).',
 'B · Naam, tweede helft. Ik heb een dak, ramen en deuren. Plak mijn vier letters direct achter de laatste letter van A.',
 'C · Straat. Lees AMME achterstevoren en plak er het laatste woord van «op weg» aan vast.',
 'D · Huisnummer en postcodecijfers. Verdubbel 11. Schrijf daarna het jaar 2000 plus zes keer zeven.',
 'E · Postcodeletters en plaats. Neem de initialen van Nacht en Vrede. Combineer daarna wat er tussen je tenen zit na een strandwandeling met het laatste woord van «en zo voort».'
 ]})
 m(6).at=date(26,10)
 event(g,'De reisbevestiging is er','Open het missieboek voor het adres.','book',{source:'mission-6',at:m(6).at})
 m(6).body+=' Leg jullie pakketten onder de boom. De Raad opent de verwisseling op locatie. Wacht met het cadeau tot na de bewijsfoto. De finale opent zodra alle vijf de opdrachten zijn uitgevoerd.'
 plan(7,'De geheime kersthandel','Geef een ander team een dubbel attribuut. Vraag in de Raadzaal om een voorwerp terug en maak een feestelijke foto van jullie ruil, zonder gesprekken of namen te tonen.',date(22,10),{trade:true})
 plan(8,'Onder de kerstboom','Op locatie leggen jullie alles onder de gezamenlijke kerstboom. Maak daar een nieuwe foto voor de cadeauwissel. Zet gekoelde ingrediënten met jullie teamnaam in de koelkast. Vermeld dit in het recept.',date(26,11),{package:'deposit'})
 plan(9,'De grote verwisseling','Bereid met de ontvangen ingrediënten het recept in de keuken en voer de bijbehorende opdracht uit. Maak een bewijsfoto van het resultaat en open pas daarna het aparte cadeautje.',date(26,11),{package:'execute'})
 plan(10,'De laatste reisbrief','Loop jullie paklijst in het receptenboek na. Neem op Tweede Kerstdag alle fysieke spullen uit de missies mee. Denk aan de pakketten, het aparte cadeau, alle ingrediënten, het recept, de allergenenkaart, de gebruiksaanwijzing en jullie teamattributen. Houd gekoelde producten koel. Digitale vondsten blijven in de app. Deel een foto van jullie ingepakte bagage. Morgen om 11.00 uur vertrekken jullie. Morgen om 08.00 uur krijgt elk team één van vijf gescheurde kerstkaarten. Spreek alvast af wie meekijkt in de Raadzaal.',date(25,17))
 return {ok:true}
}
export function adminView(g){
 if(!g.winter)return {}
 const progress=Object.fromEntries(ids(g).map(id=>[id,{...g.winter.progress[id],released:released(g,id)}]))
 const {contributions,...w}=g.winter
 return {teams:g.teams,roleOptions:roles,social:socialAdmin(g),winter:{...w,progress,deliveries:mission(g,'deposit').done,executions:mission(g,'execute').done}}
}
function exchangeAlert(g){
 for(const t of g.teams)event(g,'De grote verwisseling','Kijk onder de boom in je receptenboek. Jullie opdracht ligt klaar!','feast-package',{scope:'team',target:t.id,source:'exchange-'+t.id})
}
export function winterPlay(g,team,me,route,d){
 const w=g.winter
 check(w)
 if(route==='winter-admin'){
  check(me.admin,'Alleen voor beheer.',403)
  const {kind,a,b}=d
  if(kind==='swap'){
   check(a!==b&&ids(g).includes(a)&&ids(g).includes(b)&&!released(g,a)&&!released(g,b),'Een onthulde taak kan niet meer wisselen.')
   ;[w.roles[a],w.roles[b]]=[w.roles[b],w.roles[a]]
  }else if(kind==='start'){
   check(!w.exchangeOpen&&Date.now()>=date(26,'09'),'De Raad kan de boom op 26 december vanaf 09.00 uur openen.')
   w.exchangeOpen=true
   for(const kind of ['deposit','execute'])mission(g,kind).at=Date.now()
   event(g,'De boom is geopend','Leg de pakketten onder de boom en deel een foto.','feast-package')
  }else if(kind==='force'){
   check(w.exchangeOpen&&!swapped(g))
   w.forced=true;exchangeAlert(g)
  }else check(false)
  return {ok:true}
 }
 if(route==='admin-gift'||route.startsWith('team-'))return socialPlay(g,team,me.id,route,d,me.admin)
 check(team?.confirmed.length===3&&team.confirmed.includes(me.id),'Je hebt een volledig team nodig.',403)
 if(route==='contribution')return saveContribution(g,team,d)
 const id=team.id,p=w.progress[id],bag=store(g,id)
 const {kind,room,index,checked}=d
 if(kind==='check'){
  check(released(g,id)&&Number.isInteger(index)&&roles[w.roles[id]].checks[index]&&typeof checked==='boolean')
  p.checked=p.checked.filter(i=>i!==index)
  if(checked)p.checked.push(index)
  return {ok:true}
 }
 if(p.earned.includes(kind))return {ok:true}
 const answer=typeof d.answer==='string'?d.answer.trim().toLowerCase():''
 if(kind==='cookie'&&answer==='crumb'){
  check(['hal','salon','kaart'].includes(room))
  if(!p.crumbs.includes(room))p.crumbs.push(room)
  return {ok:true}
 }
 const valid=kind==='cookie'&&p.crumbs.length===3&&answer==='salon'||
  kind==='key'&&room==='bibliotheek'&&answer==='ster'||
  kind==='candle'&&room==='schat'&&answer==='3241'||
  kind==='ribbon'&&room==='raad'&&(bag.receivedRibbon||answer==='strik')||
  kind==='bell'&&room==='raad'&&validPhrase(g,team,answer)
 check(valid,'Nog niet goed. Lees de aanwijzingen nog eens.')
 p.earned.push(kind)
 if(kind!=='ribbon'||!bag.receivedRibbon)bag.items[kind]++
 if(p.earned.length===5)event(g,'Het receptenboek is open','Lees samen jullie geheime opdracht.','feast-role',{scope:'team',target:id})
 return {ok:true}
}
export function winterState(g,team,online,s){
 if(!g.winter)return s
 const w=g.winter,id=team?.id,full=team?.confirmed.length===3
 const final=g.missions.find(m=>m.finale)
 const secret=!final.repaired
 if(secret){
  s.activities=s.activities?.filter(e=>e.action!=='people')
  s.players=s.players.filter(p=>p.id===s.me.id||team?.members.includes(p.id))
  s.teams=g.teams.map(t=>t.id===id?t:{id:t.id,name:t.name,members:[],confirmed:[],complete:t.confirmed.length===3})
  s.notes=s.notes.map(n=>({id:n.id,body:n.body,at:n.at,author:n.author===s.me.id?n.author:null,alias:g.teams.find(t=>t.members.includes(n.author))?.name||'Het Genootschap'}))
 }
 s.masked=secret
 s.social=socialView(g,team,online)
 if(!full)return s
 const p=w.progress[id]
 s.contribution=contributionView(g,team)
 s.feast={...p,role:released(g,id)?roles[w.roles[id]]:null,delivered:count(g,'deposit'),executedCount:count(g,'execute'),
  deposited:mission(g,'deposit').done.includes(id),executed:mission(g,'execute').done.includes(id),ready:ready(g),
  exchange:swapped(g)?g.teams.find(t=>t.id===w.assignments[id]).name:null}
 const reminder=s.missions.find(isReminder)
 if(reminder)s.feast.packingReminder=reminder.body
 s.missions=s.missions.filter(m=>!isReminder(m))
 s.missions=s.missions.filter(m=>!m.package||w.exchangeOpen&&(m.package==='deposit'||swapped(g)))
 for(const m of s.missions){
  if(m.routeCard)m.clue=g.missions.find(x=>x.id===m.id).rewards[team.slot-1]
  if(m.finale&&!ready(g))m.waiting=true
  if(m.contribution&&!s.contribution.own[m.contribution])m.waiting=true
  if(m.recipe&&p.earned.length<5)m.waiting=true
  if(m.trade&&!g.social.messages.some(x=>x.from===id&&x.item))m.waiting=true
 }
 return s
}
const isReminder=m=>isPackingList(m)&&!m.done.length
export function beforePhoto(g,t,m){
 if(!g.winter)return
 check(!isReminder(m),'Gebruik de thuisfoto van Het verdwenen receptenboek.')
 if(m.package)check(g.winter.exchangeOpen&&(m.package==='deposit'||swapped(g)))
 if(m.contribution)check(g.winter.contributions?.[t.id]?.[m.contribution],'Bewaar eerst jullie bijdrage in Menu & muziek.')
 if(m.recipe)check(g.winter.progress[t.id].earned.length===5,'Vind eerst de vijf voorwerpen.')
 if(m.trade)check(g.social.messages.some(x=>x.from===t.id&&x.item),'Geef eerst een attribuut weg.')
 if(m.finale)check(ready(g),'Wacht op de vijf bewijsfoto’s.')
}
export function afterPhoto(g,m){
 if(!g.winter)return
 if(m.package==='deposit'&&count(g,'deposit')===5&&!g.winter.forced)exchangeAlert(g)
 if(m.package==='execute'&&ready(g))event(g,'De zoektocht begint','Vind de drie stukken van de Noordster.','book')
}
