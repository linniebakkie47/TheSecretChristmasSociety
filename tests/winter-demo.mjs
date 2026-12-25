// Isolated development server. All profiles, sessions and assignments live in memory.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {play,hash} from '../netlify/game.mjs'
import {activate} from '../netlify/winter.mjs'
import {ideas} from '../app/mission-ideas.js'
const port=Number(process.env.TEST_PORT)||18632
const origin='http://127.0.0.1:'+port
let state={}
const photos=new Map()
play(state,'login',{code:'TEST'},'',new Headers(),v=>v==='TEST')
state.players=Array.from({length:15},(_,i)=>({id:i+1,name:'Test '+i,alias:'Elf '+i,teamId:1+Math.floor(i/3),photo:'',answers:['Licht','Bel','Koek'],admin:i===0,code:i?hash('TEST'+i):null}))
state.teams=['Koekjes','Sneeuw','Bellen','Sparren','Linten'].map((name,i)=>{
 const members=[1+i*3,2+i*3,3+i*3]
 return {id:i+1,name,members,confirmed:[...members],slot:i+1,organizerId:members[0]}
})
state.serial=5
state.missions=ideas.map((m,i)=>({...m,id:i+1,done:[],at:Date.now()+86400000}))
activate(state,Date.now())
createServer(async(req,res)=>{
 if(req.headers.host!=='127.0.0.1:'+port||req.headers.origin&&req.headers.origin!==origin){res.writeHead(403);return res.end()}
 if(!req.url.startsWith('/api/')){
  const path=req.url.split('?')[0]
  if(!/^\/[a-zA-Z0-9_./-]*$/.test(path)||path.includes('..'))return res.end()
  const file=path==='/'?'index.html':path.slice(1)
  try{
   res.setHeader('content-type',({js:'application/javascript',css:'text/css',html:'text/html',png:'image/png',svg:'image/svg+xml',mp4:'video/mp4',json:'application/json'})[file.split('.').pop()]||'application/octet-stream')
   return res.end(await readFile(new URL('../app/'+file,import.meta.url)))
  }catch{res.writeHead(404);return res.end()}
 }
 let body=''
 for await(const part of req)body+=part
 const g=structuredClone(state),h=new Headers()
 try{
  const result=play(g,req.url.slice(5),JSON.parse(body||'{}'),hash(req.headers.cookie?.match(/winter=([a-f0-9]+)/)?.[1]||''),h,v=>v==='TEST')
  const key=result.mission+'-'+result.team
  if(req.url==='/api/done'||req.url==='/api/gallery-add'&&!result.duplicate){photos.set(key,result.photo);delete result.photo}
  if(req.url==='/api/painting')result.photo=photos.get(key)
  state=g
  if(h.has('Set-Cookie'))res.setHeader('Set-Cookie',h.get('Set-Cookie').replace('Secure; ','').replace('session=','winter='))
  res.end(JSON.stringify(result))
 }catch(err){res.writeHead(err.http||500);res.end(JSON.stringify({error:err.message}))}
}).listen(port,'127.0.0.1')
