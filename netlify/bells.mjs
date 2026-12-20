import {generateVAPIDKeys,sendNotification} from 'web-push'
import {randomUUID} from 'node:crypto'

export function bells(game){
 return game.bells??={keys:generateVAPIDKeys(),devices:[],events:[],lastRun:0}
}
export function event(g,title,body,action,options={}){
 const b=bells(g)
 const item={id:randomUUID(),title,body,action,at:Date.now(),scope:'all',...options}
 if(item.source)b.events=b.events.filter(e=>e.source!==item.source)
 b.events.push(item)
 return item
}
export function allowed(g,e,uid){
 if(e.scope==='player')return e.target===uid
 if(e.scope==='team')return !!g.teams.find(t=>t.id===e.target)?.confirmed.includes(uid)
 return e.scope==='all'
}
export function feed(g,uid){
 return bells(g).events.filter(e=>e.at<=Date.now()&&allowed(g,e,uid)&&!e.hidden)
  .sort((a,b)=>b.at-a.at).slice(0,100).map(({id,at,title,body,action})=>({id,at,title,body,action}))
}
export function subscribe(g,sub,token,uid){
 const b=bells(g)
 let url
 try{url=new URL(sub.endpoint)}catch{return false}
 const host=url.hostname
 if(url.protocol!=='https:'||url.port||url.username||url.password||url.href.length>3000||
   !(host==='fcm.googleapis.com'||host==='updates.push.services.mozilla.com'||host==='web.push.apple.com'||host.endsWith('.push.apple.com')||host.endsWith('.notify.windows.com')))return false
 const valid=(s,n)=>typeof s==='string'&&/^[\w-]{15,100}$/.test(s)&&Buffer.from(s,'base64url').length===n
 if(!valid(sub.keys?.auth,16)||!valid(sub.keys?.p256dh,65))return false
 b.devices=b.devices.filter(d=>d.sub.endpoint!==url.href&&d.token!==token)
 b.devices.push({id:randomUUID(),uid,token,since:Date.now(),sub:{endpoint:url.href,keys:{auth:sub.keys.auth,p256dh:sub.keys.p256dh}}})
 return true
}
export function claim(g,now){
 const b=bells(g),jobs=[]
 b.lastRun=now
 b.devices=b.devices.filter(d=>g.sessions.some(s=>s.key===d.token&&s.id===d.uid&&s.until>now))
 for(const e of b.events){
  if(e.at>now||e.finished)continue
  if(!e.queue){
   e.queue=b.devices.filter(d=>d.since<=e.at&&d.uid!==e.except&&allowed(g,e,d.uid)).map(d=>d.id)
   e.accepted=0;e.failed=0
  }
  if(e.lease>now)continue
  e.queue=e.queue.filter(id=>b.devices.some(d=>d.id===id&&allowed(g,e,d.uid)))
  if(!e.queue.length){e.finished=now;continue}
  e.lease=now+120000
  e.tries=(e.tries||0)+1
  for(const id of e.queue){
   const device=b.devices.find(d=>d.id===id)
   const {title,body,action}=e
   jobs.push({device,event:e.id,payload:JSON.stringify({title,body,action,tag:e.id})})
  }
  if(jobs.length>=30)break
 }
 return jobs
}
export function settle(g,results){
 const b=bells(g)
 for(const {event,id,status} of results){
  const e=b.events.find(x=>x.id===event)
  if(!e?.queue?.includes(id))continue
  e.lease=0
  if(status===410||status===404)b.devices=b.devices.filter(d=>d.id!==id)
  if(status>=200&&status<300)e.accepted++
  else if((status===0||status===429||status>=500)&&e.tries<4)continue
  else e.failed++
  e.queue=e.queue.filter(x=>x!==id)
  if(!e.queue.length)e.finished=Date.now()
 }
}
export async function deliver(keys,jobs){
 return Promise.all(jobs.map(async({device,event,payload})=>{
  let status
  try{
   const r=await sendNotification(device.sub,payload,{TTL:3600,timeout:6000,vapidDetails:{subject:'https://bakkie.space/',...keys}})
   status=r.statusCode
  }catch(err){status=err.statusCode||0}
  return {event,id:device.id,status}
 }))
}
