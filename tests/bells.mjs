import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {generateVAPIDKeys,generateRequestDetails} from 'web-push'
import {play,hash} from '../netlify/game.mjs'
import {claim,settle} from '../netlify/bells.mjs'
const g={},tokens=[]
function run(i,route,data={}){
 const h=new Headers()
 const out=play(g,route,data,tokens[i]||'',h,x=>x==='test-admin')
 if(route==='login')tokens[i]=hash(h.get('Set-Cookie').split(';')[0].split('=')[1])
 return out
}
for(let i=0;i<4;i++){
 run(i,'login',{code:i?run(0,'add',{name:'Test '+i}).code:'test-admin'})
 run(i,'pulse',{tab:'a'})
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/fiction-'+i,keys:{auth:randomBytes(16).toString('base64url'),p256dh:generateVAPIDKeys().publicKey}}
 assert.throws(()=>run(i,'subscribe',{sub:{...sub,endpoint:'https://example.com'}}))
 run(i,'subscribe',{sub})
}
const now=Date.now()
const accept=jobs=>settle(g,jobs.map(j=>({event:j.event,id:j.device.id,status:201})))
const welcome=claim(g,Date.now())
assert.equal(welcome.length,4)
for(const j of welcome){
 const req=await generateRequestDetails(j.device.sub,j.payload,{vapidDetails:{subject:'https://bakkie.space/',...g.bells.keys}})
 assert.ok(req.body.length>0&&req.headers.Authorization)
}
accept(welcome)
run(0,'team',{members:[2,3],name:'Spar'})
assert.deepEqual(claim(g,Date.now()).map(j=>j.device.uid),[2,3])
run(1,'confirm');run(2,'confirm')
const message={title:'Geheim',body:'Alleen voor jou',scope:'player',target:2,at:now+60000}
assert.throws(()=>run(1,'announcement',message))
const {id}=run(0,'announcement',message)
assert.ok(!run(1,'state').activities.some(e=>e.id===id))
assert.equal(claim(g,now+30000).length,0)
const jobs=claim(g,now+61000)
assert.deepEqual(jobs.map(j=>j.device.uid),[2])
assert.equal(claim(g,now+62000).length,0)
accept(jobs)
run(0,'cancel-announcement',{id:run(0,'announcement',{...message,at:now+300000}).id})
run(0,'announcement',{...message,scope:'team',target:1,at:now})
assert.ok(!JSON.stringify(run(3,'state')).includes('Alleen voor jou'))
assert.ok(JSON.stringify(run(2,'state')).includes('Alleen voor jou'))
assert.deepEqual(claim(g,Date.now()).map(j=>j.device.uid),[1,2,3])
run(3,'unsubscribe')
run(0,'announcement',{...message,scope:'all',at:now})
const all=claim(g,Date.now())
assert.equal(all.length,3)
settle(g,all.map(({device,event})=>({id:device.id,event,status:410})))
assert.equal(g.bells.devices.length,0)
assert.ok(!JSON.stringify(run(0,'admin')).includes(g.bells.keys.privateKey))
console.log('Push payload, klok, annulering, privé, teams, iedereen, deduplicatie en afmelden geslaagd')
