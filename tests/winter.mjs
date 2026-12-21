import assert from 'node:assert/strict'
import {activate,winterState,winterPlay,beforePhoto,afterPhoto,adminView} from '../netlify/winter.mjs'

const originalTime=Date.now
const at=iso=>Date.parse('2026-12-'+iso+':00+01:00')
let now=at('21T08:30')
Date.now=()=>now
const teams=Array.from({length:5},(_,i)=>{
 const members=[i*3+1,i*3+2,i*3+3]
 return {id:20+i,name:'Trio '+i,slot:i+1,members,confirmed:[...members]}
})
const players=teams.flatMap(t=>t.members.map(id=>({id,teamId:t.id,traces:['kaart','bibliotheek','hal'],alias:'Test '+id})))
const missions=Array.from({length:6},(_,i)=>({id:i+1,title:i?'Test':'Het alibi van de kerstman',body:'in de familiegroep',at:at((21+i)+'T18:00'),done:[],compass:i===4,finale:i===5}))
const g={teams,players,missions,chat:[{teamId:20,body:'Blijvend gesprek'}],notes:[{id:1,author:4,body:'Welkom'}]}
const original=structuredClone(g)
for(const change of [h=>h.teams.pop(),h=>h.missions[1].done.push(20),h=>h.missions[0].frames=[{}],h=>h.missions[0].at=now]){
 const copy=structuredClone(g)
 change(copy)
 const previous=structuredClone(copy)
 assert.throws(()=>activate(copy,now),{http:409})
 assert.deepEqual(copy,previous)
}
activate(g,now)
assert.throws(()=>activate(g,now),{http:409})
const {winter:w}=g
const [a,b]=teams
const state=t=>winterState(g,t,new Map(),{players,teams,me:players.find(p=>p.teamId===t.id),missions:structuredClone(g.missions),notes:g.notes})
const play=(t,kind,answer,room)=>winterPlay(g,t,{id:t.members[0]},'feast',{kind,answer,room})
const admin=(kind,extra={})=>winterPlay(g,a,{admin:true,id:1},'winter-admin',{kind,...extra})
const photo=(t,m)=>{beforePhoto(g,t,m);m.done.push(t.id);afterPhoto(g,m)}
const deposit=missions.find(m=>m.package==='deposit')
const execute=missions.find(m=>m.package==='execute')
assert.deepEqual(Object.values(w.roles).sort(),[0,1,2,3,4])
assert.deepEqual(Object.values(w.assignments).sort(),teams.map(t=>t.id))
for(const t of teams){
 const s=state(t)
 assert.notEqual(w.assignments[t.id],t.id)
 assert.equal(s.feast.role,null)
 assert.equal(s.feast.exchange,null)
 assert.deepEqual(s.players.map(p=>p.id),t.members)
 assert.ok(s.teams.filter(x=>x.id!==t.id).every(x=>!x.members?.length&&!x.confirmed?.length))
 assert.ok(!s.missions.some(m=>m.package))
 assert.throws(()=>beforePhoto(g,t,missions[0]),{http:409})
 assert.throws(()=>beforePhoto(g,t,deposit),{http:409})
}
assert.equal(state(a).notes[0].alias,b.name)
assert.throws(()=>winterPlay(g,a,{id:1},'winter-admin',{kind:'release'}),{http:403})
assert.throws(()=>winterPlay(g,a,{id:4},'feast',{kind:'key',answer:'ster',room:'bibliotheek'}),{http:403})
assert.throws(()=>admin('start'),{http:409})
const first=w.roles[a.id]
admin('swap',{a:a.id,b:b.id})
assert.equal(w.roles[b.id],first)
assert.throws(()=>play(a,'key','ster','hal'),{http:409})
play(a,'key',' STER ','bibliotheek')
play(a,'key','ster','bibliotheek')
assert.equal(state(a).feast.earned.length,1)
for(const room of ['kaart','kaart','hal'])play(a,'cookie','crumb',room)
assert.throws(()=>play(a,'cookie','salon'),{http:409})
play(a,'cookie','crumb','salon')
play(a,'cookie','salon')
assert.throws(()=>play(a,'candle','1234','schat'),{http:409})
play(a,'candle','3241','schat')
winterPlay(g,b,{id:4},'team-gift',{to:a.id,item:'ribbon'})
assert.throws(()=>play(a,'ribbon','lint','hal'),{http:409})
play(a,'ribbon','lint','raad')
play(a,'bell',state(b).social.phraseAnswer,'raad')
assert.equal(state(a).feast.earned.length,5)
assert.equal(state(a).feast.role.title,adminView(g).roleOptions[w.roles[a.id]].title)
assert.throws(()=>admin('swap',{a:a.id,b:b.id}),{http:409})
assert.equal(state(b).feast.role,null)
photo(a,missions[0])
play(b,'bell','stilte','raad')
play(b,'ribbon','strik','raad')
now=at('21T12:00')
w.until=now-1
assert.equal(state(b).feast.role,null)
assert.throws(()=>admin('release'),{http:409})
for(const t of teams.slice(1)){
 play(t,'key','ster','bibliotheek')
 play(t,'candle','3241','schat')
 play(t,'bell','stilte','raad')
 play(t,'ribbon','strik','raad')
 assert.equal(state(t).feast.role,null)
 for(const room of ['kaart','hal','salon'])play(t,'cookie','crumb',room)
 play(t,'cookie','salon','salon')
}
assert.equal(new Set(teams.map(t=>state(t).feast.role.title)).size,5)
assert.deepEqual(adminView(g).roleOptions.map(r=>r.menu),['borrelhapjes','een alcoholvrije kerstcocktail','klein hoofdgerecht','klein hoofdgerecht','een dessert'])
assert.equal(teams.filter(t=>state(t).feast.role.body.includes('ander klein hoofdgerecht')).length,2)
for(const t of teams){
 const r=state(t).feast.role
 assert.match(r.body,/recept met hoeveelheden/)
 assert.doesNotMatch(r.body+r.checks.join(' '),/proefporties|serveerklaar|servies geregeld|glazen/i)
 assert.equal(r.checks.length,12)
}
winterPlay(g,b,{id:4},'feast',{kind:'check',index:0,checked:true})
assert.deepEqual(state(b).feast.checked,[0])
assert.deepEqual(state(a).feast.checked,[])
assert.equal(missions[4].at,at('26T08:00'))
assert.equal(missions[5].at,at('26T10:00'))
now=at('24T11:00')
assert.throws(()=>beforePhoto(g,a,missions[3]),{http:409})
assert.ok(state(a).feast.packingReminder)
assert.ok(!state(a).missions.some(m=>m.id===4))
assert.deepEqual(missions[0].done,[a.id])
assert.equal(state(a).feast.delivered,0)
assert.equal(state(a).feast.exchange,null)
assert.throws(()=>beforePhoto(g,a,deposit),{http:409})
now=at('26T08:00')
assert.equal(new Set(teams.map(t=>state(t).missions.find(m=>m.routeCard).clue)).size,5)
now=at('26T14:00')
admin('start')
const forced=structuredClone(g)
winterPlay(forced,a,{admin:true,id:1},'winter-admin',{kind:'force'})
const emergency=winterState(forced,a,new Map(),{players,teams,me:players[0],missions:structuredClone(forced.missions),notes:g.notes})
assert.equal(emergency.feast.deposited,false)
assert.equal(emergency.feast.exchange,teams.find(t=>t.id===w.assignments[a.id]).name)
assert.equal(emergency.feast.ready,false)
for(const t of teams){
 assert.equal(state(t).feast.exchange,null)
 assert.throws(()=>beforePhoto(g,t,execute),{http:409})
 photo(t,deposit)
}
for(const t of teams){
 assert.equal(state(t).feast.exchange,teams.find(x=>x.id===w.assignments[t.id]).name)
 assert.throws(()=>beforePhoto(g,t,missions[5]),{http:409})
 photo(t,execute)
}
assert.equal(state(b).feast.ready,true)
beforePhoto(g,b,missions[5])
for(const key of ['players','teams','chat','notes'])assert.deepEqual(g[key],original[key])
assert.deepEqual(missions[0].done,[a.id])
Date.now=originalTime
console.log('Winterprogramma, voortgang, vijf unieke rollen, puzzels, ruil en finale gecontroleerd')
