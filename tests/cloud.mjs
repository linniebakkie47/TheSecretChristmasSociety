import {createServer} from 'node:http'
import {play,hash} from '../netlify/game.mjs'
let state={}
createServer(async(req,res)=>{
 let body=''
 for await(const part of req)body+=part
 const g=structuredClone(state),h=new Headers()
 try{
  const result=play(g,req.url.slice(5),JSON.parse(body||'{}'),hash(req.headers.cookie?.split('=')[1]||''),h,v=>v==='TEST')
  state=g
  if(h.has('Set-Cookie'))res.setHeader('Set-Cookie',h.get('Set-Cookie').replace('Secure; ',''))
  res.end(JSON.stringify(result))
 }catch(err){res.writeHead(err.http||500);res.end()}
}).listen(18627,'127.0.0.1')
