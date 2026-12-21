import {contributionView,saveContribution} from '../netlify/contribution.mjs'
import assert from 'node:assert/strict'
const teams=Array.from({length:5},(_,i)=>({id:i+10,confirmed:[3*i+1,3*i+2,3*i+3]}))
const original=structuredClone(teams)
const [submitter,other,menu,,music]=teams
const g={teams,winter:{roles:{10:0,11:1,12:2,13:3,14:4},progress:{},until:Date.now()+100000}}
const view=t=>contributionView(g,t)
const save=d=>saveContribution(g,submitter,{version:0,from:10,...d})
const dish={alias:'Sneeuw',ingredients:'Water',allergens:'Geen bekende allergenen'}
const songs=['A','B','C'].map(title=>({title,artist:'DJ Test'}))
assert.equal(view(null),null)
assert.throws(()=>saveContribution(g,null,{}),{http:403})
assert.throws(()=>save({...dish,kind:'dish',from:11}),{http:409})
assert.throws(()=>save({...dish,kind:'dish',allergens:''}),{http:400})
assert.throws(()=>save({kind:'songs',songs:songs.slice(1)}),{http:400})
assert.throws(()=>save({kind:'songs',songs:songs.map(()=>songs[0])}),{http:400})
save({kind:'dish',...dish,name:'Hidden'})
save({kind:'songs',songs:songs.map(s=>({...s,teamId:10}))})
assert.deepEqual(view(menu),{own:{},dishes:[dish]})
assert.deepEqual(view(music),{own:{},dishes:[dish]})
g.winter.progress[12]={earned:['a','b','c','d','e']}
assert.deepEqual(view(menu),{own:{},dishes:[dish]})
assert.deepEqual(view(music),{own:{},dishes:[dish]})
g.winter.until=0
assert.deepEqual(view(music),{own:{},dishes:[dish]})
g.winter.progress[14]={earned:['a','b','c','d','e']}
assert.deepEqual(view(music),{own:{},dishes:[dish],songs})
assert.deepEqual(view(other),{own:{},dishes:[dish]})
assert.throws(()=>save({kind:'dish',...dish}),{http:409})
save({kind:'dish',...dish,version:1,alias:'Gewijzigd'})
assert.equal(view(menu).dishes[0].alias,'Gewijzigd')
assert.deepEqual(view(submitter).own.songs,songs)
assert.deepEqual(g.teams,original)
console.log('Anonieme gerecht- en muziekinzendingen, roltoegang en gelijktijdige bewerking getest')

g.missions=[{finale:true,repaired:false}]
for(const t of teams){
 assert.equal(view(t).dishes.length,1)
 assert.equal('banquet' in view(t),false)
}
save({kind:'dish',...dish,version:2,method:'Meng alles',duration:'5 min'})
assert.deepEqual(view(other).dishes,[{...dish,method:'Meng alles',duration:'5 min'}])
save({kind:'dish',...dish,version:3})
assert.equal(view(other).dishes[0].method,'Meng alles')
assert.throws(()=>save({kind:'dish',...dish,version:4,method:'x'.repeat(3001)}),{http:400})
g.missions[0].repaired=true
for(const t of teams)assert.match(view(t).banquet,/winter-BBQ/)
console.log('Recepten voor vijf teams, bestaande inhoud en verzegelde bladzijde gecontroleerd')
