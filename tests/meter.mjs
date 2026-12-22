// Alleen fictieve teams en missies in het geheugen.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {socialView} from '../netlify/social.mjs'
import {activate,winterState} from '../netlify/winter.mjs'

const now=Date.now(),past=now-1000,future=now+86400000
const teams=Array.from({length:5},(_,i)=>({id:11+i,slot:i+1,name:'Fictief '+i,members:[3*i+1,3*i+2,3*i+3],confirmed:[3*i+1,3*i+2,3*i+3]}))
const all=teams.map(t=>t.id)
const task=(id,done=[],extra={})=>({id,title:'Geheime titel '+id,body:'Geheime tekst',at:past,done,...extra})
const view=(missions,t=teams[0],list=teams)=>{
 const g={teams:list,missions},copy=structuredClone(missions)
 const result=socialView(g,t,new Map()).teams
 assert.deepEqual(g.missions,copy)
 return result
}
const score=list=>list.map(t=>[t.done,t.total])
const every=(done,total)=>teams.map(()=>[done,total])

assert.deepEqual(score(view([])),every(0,0))
assert.deepEqual(score(view([task(1,all,{at:future})])),every(0,0))
assert.deepEqual(score(view([task(1,[11]),task(2),task(3)])),[[1,3],[0,3],[0,3],[0,3],[0,3]])
assert.deepEqual(score(view([task(1,all),task(2,all),task(3,all)])),every(3,3))
assert.deepEqual(score(view([task(1,[11,11,11]),task(2)]))[0],[1,2])

// Andere onderdelen tellen nooit mee, ook niet als ze zijn vrijgegeven en voltooid.
const reminder={title:'Paklijst · herinnering voor missie 3'}
const irrelevant=[task(4,all,reminder),task(5,all,{routeCard:true}),task(6,all,{finale:true}),task(8,all,{package:'deposit'}),
 task(9,all,{package:'execute'}),task(20,all,{compass:true}),task(21,all,{scope:'player',target:1}),task(22,all,{scope:'team',target:11}),task(23,all,{at:future})]
for(const m of irrelevant)assert.deepEqual(score(view([task(1,[12]),m])),[[0,1],[1,1],[0,1],[0,1],[0,1]],'missie '+m.id)
assert.deepEqual(score(view(irrelevant)),every(0,0))

// Elk team ziet dezelfde stand. Zonder bevestigd trio is er geen stand.
const mixed=[task(1,[11,13]),task(2,[13]),...irrelevant]
for(const t of teams)assert.deepEqual(score(view(mixed,t)),score(view(mixed)))
assert.ok(view(mixed,null).every(t=>!('done' in t)&&!('total' in t)))
const partial=teams.map((t,i)=>i===4?{...t,slot:undefined,confirmed:t.confirmed.slice(1)}:t)
assert.equal(view(mixed,partial[0],partial).length,4)
assert.ok(view(mixed,partial[4],partial).every(t=>!('total' in t)))

const allowed=['id','name','portrait','photo','motto','items','online','done','total']
for(const t of view(mixed)){
 const extra=Object.keys(t).filter(k=>!allowed.includes(k))
 assert.deepEqual(extra,t.id===11?['phrase']:[])
}
assert.doesNotMatch(JSON.stringify(view(mixed)),/Geheime|members|confirmed|answers|role|"at"/)

// Het echte winterprogramma, met een fictieve klok na elke geplande vrijgave.
const real=Date.now
try{
 let clock=Date.parse('2026-12-21T08:30:00+01:00')
 Date.now=()=>clock
 const g={teams:structuredClone(teams),players:[],chat:[],notes:[],missions:Array.from({length:6},(_,i)=>({id:i+1,title:i?'Test':'Het alibi van de kerstman',body:'',at:clock+3600000*(i+1),done:[],compass:i===4,finale:i===5}))}
 activate(g,clock)
 const count=()=>{
  const s=winterState(g,g.teams[0],new Map(),{me:{id:1},players:[],teams:g.teams,notes:[],missions:structuredClone(g.missions)})
  return score(s.social.teams)[0]
 }
 assert.deepEqual(count(),[0,1])
 clock=Date.parse('2026-12-27T12:00:00+01:00')
 for(const m of g.missions)m.done.push(11)
 // Missies 1, 2, 3, 7 en 10. Niet 4 (paklijst), 5 (route), 6 (finale), 8 en 9 (locatie).
 assert.deepEqual(count(),[5,5])
}finally{Date.now=real}

const code=await readFile(new URL('../app/council.js',import.meta.url),'utf8')
const {delegates}=await import('data:text/javascript;base64,'+Buffer.from('const esc=String;\n'+code.replace(/^import .*$/gm,'')).toString('base64'))
const room=missions=>delegates({me:{teamId:11},social:{teams:view(missions),messages:[]}})
const empty=room([])
assert.equal(empty.match(/Nog geen missies</g).length,6) // vijf teams en de groepsmeter
assert.match(empty,/alle teams samen · Nog geen missies vrijgegeven/)
assert.doesNotMatch(empty,/NaN|undefined|progressbar/)
const some=room([task(1,[11]),task(2),task(3)])
assert.match(some,/role="progressbar" aria-valuemin="0" aria-valuemax="15" aria-valuenow="1"/)
assert.match(some,/Fictief 0 · Offline · Noordpoolmeter 1 van 3 missies voltooid/)
assert.match(some,/>1\/3</)
assert.match(room([task(1,all)]),/Samen 5\/5/)
console.log('Noordpoolmeter · vrijgave, uitsluitingen, gelijke noemer, privacy en weergave gecontroleerd')
