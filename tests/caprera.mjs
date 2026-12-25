import assert from 'node:assert/strict'
import {play} from '../netlify/game.mjs'
import {activate} from '../netlify/winter.mjs'
import {ideas} from '../app/mission-ideas.js'
import {checkpointAt,resolveCapreraConfig} from '../netlify/caprera.mjs'

const secret='12345',riddle='Synthetische test: welk verzonnen pand bestaat niet?',hints=['Testhint één','Testhint twee']
assert.equal(resolveCapreraConfig({code:'',riddle:'',hints:[]},{}),null)
assert.deepEqual(resolveCapreraConfig({code:secret,riddle,hints},{}),{code:secret,riddle,hints})
assert.deepEqual(resolveCapreraConfig({code:secret,riddle,hints},{CAPRERA_CODE:'54321',CAPRERA_RIDDLE:'Andere testvraag',CAPRERA_HINTS:'[]'}),{code:'54321',riddle:'Andere testvraag',hints:[]})
const oldNow=Date.now,oldCode=process.env.CAPRERA_CODE,oldRiddle=process.env.CAPRERA_RIDDLE,oldHints=process.env.CAPRERA_HINTS
let at=checkpointAt-24*3600000
Date.now=()=>at
process.env.CAPRERA_CODE=secret
process.env.CAPRERA_RIDDLE=riddle
process.env.CAPRERA_HINTS=JSON.stringify(hints)
const g={},headers=()=>new Headers()
try{
 play(g,'login',{code:'TEST'},'',headers(),v=>v==='TEST')
 g.players=Array.from({length:15},(_,i)=>({id:i+1,name:'Testspeler '+i,alias:'Elf '+i,teamId:1+Math.floor(i/3),photo:'',answers:[],admin:i===0}))
 g.teams=Array.from({length:5},(_,i)=>{
  const members=[1+i*3,2+i*3,3+i*3]
  return {id:i+1,name:'Testteam '+i,members,confirmed:[...members],slot:i+1}
 })
 g.missions=ideas.map((m,i)=>({...m,id:i+1,done:[],at:Date.now()+86400000}))
 activate(g,Date.now())
 g.sessions=Array.from({length:15},(_,i)=>({id:i+1,key:'token-'+(i+1),until:checkpointAt+24*3600000}))
 const action=(route,data={},uid=1)=>play(g,route,data,'token-'+uid,headers(),()=>false)
 const checkPrivate=(uid=1)=>{
  const state=action('state',{},uid)
  assert(!('riddle' in state.caprera));assert(!('hints' in state.caprera));assert(!JSON.stringify(state).includes(hints[0]));assert(!('code' in state.caprera));assert(!JSON.stringify(state).includes(riddle));assert(!JSON.stringify(state.caprera).includes(secret))
  return state.caprera
 }
 g.arcade={1:{vault:{completed:true,score:75,attempts:1}}}
 g.freeGallery=[{id:-1,author:1,team:1,at,caption:'Testfoto',key:'test'}]
 g.notes=[{id:1,author:1,body:'Testgroet',at,alias:'Elf'}]
 g.missions[0].done=[1]
 g.missions[0].frames=[{team:1,caption:'Teamfoto',at}]
 const stable=()=>JSON.stringify([g.players,g.teams,g.missions,g.winter,g.social,g.arcade,g.freeGallery,g.notes,g.sessions,g.letters,g.chat])
 const before=stable()
 assert.equal(checkPrivate().open,false)
 assert.throws(()=>action('caprera-code',{code:secret}),{http:409})
 assert(!g.caprera)
 // Exactly 12:20 Amsterdam time, not an earlier release or a client-side date.
 at=checkpointAt-1;assert.equal(checkPrivate().open,false)
 at=checkpointAt;assert.equal(checkPrivate().open,true)
 assert.equal(checkPrivate().count,0)
 assert.throws(()=>action('caprera-code',{code:secret},99),{http:401})
 assert.throws(()=>action('caprera-code',{code:12345}),{http:400})
 assert.equal(action('caprera-code',{code:'00000'}).ok,false)
 assert.deepEqual(g.caprera,{accepted:[],attempts:{1:[at]}})
 assert.equal(checkPrivate().count,0)
 // A temporarily incomplete team cannot accept a code; no hidden early reveal.
 g.teams[4].confirmed.pop()
 assert.throws(()=>action('caprera-code',{code:secret},13),{http:403})
 assert.throws(()=>action('caprera-code',{code:secret},1),{http:409})
 g.teams[4].confirmed.push(15)
 assert.equal(action('caprera-code',{code:secret},1).caprera.count,1)
 assert.equal(action('caprera-code',{code:secret},2).caprera.count,1)
 assert.equal(action('caprera-code',{code:secret},3).caprera.count,1)
 for(const [index,uid] of [4,7,10].entries()){
  assert.equal(action('caprera-code',{code:secret},uid).caprera.count,index+2)
  for(const id of [1,4,7,10,13])assert.equal(checkPrivate(id).unlocked,false)
 }
 assert.equal(checkPrivate(13).count,4)
 assert(!checkPrivate(13).accepted)
 const final=action('caprera-code',{code:secret},13)
 assert.equal(final.caprera.count,5)
 assert.equal(final.caprera.riddle,riddle);assert.deepEqual(final.caprera.hints,hints)
 assert.equal(g.caprera.unlockedAt,at)
 for(let uid=1;uid<=15;uid++){
  const view=action('state',{},uid).caprera
  assert.equal(view.unlocked,true);assert.equal(view.riddle,riddle);assert.deepEqual(view.hints,hints);assert.equal(view.count,5);assert.equal(view.accepted,true)
 }
 assert.equal(action('caprera-code',{code:secret},15).caprera.count,5)
 assert.equal(g.caprera.accepted.length,5)
 assert.equal(stable(),before,'existing sessions, player data, missions, photos, notes and scores unchanged')
 // Hints are optional, malformed input fails closed without blocking the riddle.
 process.env.CAPRERA_HINTS='not json'
 assert.deepEqual(action('state').caprera.hints,[])
 process.env.CAPRERA_HINTS=JSON.stringify(hints)
 // Missing runtime configuration fails closed (even if stored progress exists).
 delete process.env.CAPRERA_CODE
 assert.equal(checkPrivate().open,false)
 assert.throws(()=>action('caprera-code',{code:secret}),{http:409})
 process.env.CAPRERA_CODE=secret
 // Test rate limit on an isolated fresh checkpoint, then correct after cooldown.
 delete g.caprera
 for(let i=0;i<10;i++)assert.equal(action('caprera-code',{code:'00000'}).ok,false)
 assert.match(action('caprera-code',{code:secret}).error,/Wacht een minuut/)
 at+=60001
 assert.equal(action('caprera-code',{code:secret}).ok,true)
 assert.equal(checkPrivate().count,1)
 console.log('Caprera: server gate/time, private riddle, authenticated teams, wrong-code rate limit, idempotency, all 15 players and preserved prior state passed.')
}finally{
 Date.now=oldNow
 if(oldCode===undefined)delete process.env.CAPRERA_CODE;else process.env.CAPRERA_CODE=oldCode
 if(oldRiddle===undefined)delete process.env.CAPRERA_RIDDLE;else process.env.CAPRERA_RIDDLE=oldRiddle
 if(oldHints===undefined)delete process.env.CAPRERA_HINTS;else process.env.CAPRERA_HINTS=oldHints
}
