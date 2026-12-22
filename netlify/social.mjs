import {event} from './bells.mjs'
import {meter} from './meter.mjs'

const halves=[
 ['Wanneer de laatste sneeuwvlok valt…','wordt de stilste kerstbel wakker'],
 ['Waar een rendier zijn gewei verliest…','groeit een bos van zilveren takken'],
 ['Wanneer de maan haar muts vergeet…','breit de winter haar een sjaal'],
 ['Waar de laatste kaars nog brandt…','danst een schaduw op de muur'],
 ['Als de klok twaalf keer slaat…','zingt de sneeuwpop uit volle borst']
]
const initial={key:0,cookie:0,candle:0,ribbon:2,bell:0,compass:1,pine:1,snow:1,feather:1,gift:1}
const extras=['compass','pine','snow','feather','gift']
const groups=g=>g.teams.filter(t=>t.slot&&t.confirmed.length===3).sort((a,b)=>a.slot-b.slot)
const index=t=>(t.slot-1)%halves.length

function check(ok,status=400,message='Controleer je invoer.'){
 if(!ok)throw Object.assign(new Error(message),{http:status})
}
function clean(s,max){
 check(typeof s==='string'&&s.length<=max&&!s.includes('\0'))
 return s.trim()
}
export function store(g,id){
 const social=g.social??={teams:{},messages:[]}
 if(!social.teams[id]){
  const team=g.teams.find(t=>t.id===id)
  check(team?.slot,409,'Dit team is nog niet compleet.')
  const items={...initial}
  items[extras[index(team)]]+=2
  social.teams[id]={items,receivedRibbon:false,portrait:index(team),photo:'',motto:''}
 }
 return social.teams[id]
}

const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
export function validPhrase(g,team,answer){
 return !!team?.slot&&typeof answer==='string'&&answer.length<=240&&
  ['stilte',normalize(halves[index(team)][1]),normalize(halves[index(team)].join(' '))].includes(normalize(answer))
}

export function socialAdmin(g){
 return {messages:g.social?.messages??[]}
}

export function socialView(g,team,online){
 const list=groups(g)
 const i=list.findIndex(t=>t.id===team?.id)
 const mine=i>=0?list[i]:null
 const partner=mine&&list.length>1?list[(i+1)%list.length]:null
 const progress=mine?meter(g):null
 const requester=partner?list[(i+list.length-1)%list.length]:null
 return {
  teams:list.map(t=>{
   const {portrait,photo,motto,items}=store(g,t.id)
   return {id:t.id,name:t.name,portrait,photo,motto,items,
    online:t.confirmed.some(uid=>online.has(uid)),
    ...(progress?{done:progress.done(t.id),total:progress.total}:{}),
    ...(t===mine?{phrase:halves[index(t)][0]}:{})}
  }),
  messages:mine?socialAdmin(g).messages.filter(m=>m.from===mine.id||m.to===mine.id):[],
  receivedRibbon:mine?store(g,mine.id).receivedRibbon:false,
  partnerId:partner?.id??null,answerForId:requester?.id??null,
  phraseAnswer:requester?halves[index(requester)][1]:''
 }
}

function portrait(d){
 check(Number.isInteger(d.portrait)&&d.portrait>=0&&d.portrait<15)
 const motto=clean(d.motto??'',90),photo=clean(d.photo??'',280000)
 if(photo){
  check(/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/.test(photo))
  const raw=Buffer.from(photo.split(',')[1],'base64')
  check(raw.subarray(0,3).toString('hex')==='ffd8ff'&&raw.subarray(-2).toString('hex')==='ffd9'&&!raw.includes('Exif\0\0'),400,'Kies je teamfoto opnieuw.')
 }
 return {motto,photo,portrait:d.portrait}
}

export function socialPlay(g,team,uid,route,d,admin){
 const grant=route==='admin-gift'
 const list=groups(g)
 const own=list.find(t=>t.id===team?.id&&t.confirmed.includes(uid))
 if(grant)check(admin,403)
 else{
  check(own,403,'Alleen voor bevestigde teams.')
  check(d.from===undefined||d.from===own.id,409,'Je team is veranderd. Open de Raadzaal opnieuw.')
 }
 if(route==='team-portrait'){
  const patch=portrait(d)
  Object.assign(store(g,own.id),patch)
  return {ok:true}
 }
 const target=list.find(t=>t.id===d.to)
 check(target&&(grant||target!==own),409,'Kies een ander volledig team.')
 const gift=grant||route==='team-gift'
 check(gift||route==='team-dm')
 const body=grant?'Een geschenk van de Raad.':clean(d.body??'',600)
 check(gift||body)
 const message={from:grant?null:own.id,to:target.id,at:Date.now(),body}
 if(gift){
  check(typeof d.item==='string'&&Object.hasOwn(initial,d.item))
  const dest=store(g,target.id)
  if(!grant){
   const source=store(g,own.id)
   const keep=d.item==='ribbon'&&!source.receivedRibbon?0:1
   check(source.items[d.item]>keep,409,'Geen extra exemplaar meer. Kies een ander attribuut.')
   source.items[d.item]--
  }
  dest.items[d.item]++
  if(d.item==='ribbon')dest.receivedRibbon=true
  message.item=d.item
 }
 g.social??={teams:{},messages:[]}
 g.social.messages.push(message)
 event(g,gift?'Een cadeau in de Raadzaal':'Geheime teampost',grant?'De Raad heeft jullie een cadeau gestuurd.':'Er is post van '+own.name+'.','council',{scope:'team',target:target.id})
 return {ok:true}
}
