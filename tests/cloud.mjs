import {createServer} from 'node:http'
import {play,hash} from '../netlify/game.mjs'
let state={};const photos=new Map()
createServer(async(req,res)=>{
 let body=''
 for await(const part of req)body+=part
 const g=structuredClone(state),h=new Headers()
 try{
  const result=play(g,req.url.slice(5),JSON.parse(body||'{}'),hash(req.headers.cookie?.split('=')[1]||''),h,v=>v==='TEST')
  const key=result.mission+'-'+result.team
  if(req.url==='/api/done'||req.url==='/api/gallery-add'&&!result.duplicate){photos.set(key,result.photo);delete result.photo}
  if(req.url==='/api/painting')result.photo=photos.get(key)
  state=g
  if(h.has('Set-Cookie'))res.setHeader('Set-Cookie',h.get('Set-Cookie').replace('Secure; ',''))
  res.end(JSON.stringify(result))
 }catch(err){res.writeHead(err.http||500);res.end()}
}).listen(18627,'127.0.0.1')
