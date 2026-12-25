import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {play} from '../netlify/game.mjs'
import {activate} from '../netlify/winter.mjs'
import {ideas} from '../app/mission-ideas.js'
import {createFinaleMedia,maxFinaleBytes} from '../netlify/finale-media.mjs'
// Synthetic MP4-shaped bytes, not any uploaded or protected media.
const fixture=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypisom'),Buffer.alloc(740,42)])
const synthetic={videoBase64:fixture.toString('base64'),trackUrl:'https://open.spotify.com/track/AAAAAAAAAAAAAAAAAAAAAA',trackTitle:'Test <lied>'}
const media=createFinaleMedia(synthetic),blank=createFinaleMedia({videoBase64:''})
const previous=Date.now,at=Date.parse('2026-12-25T10:00:00+01:00')
let now=at;Date.now=()=>now
try{
 const g={},h=()=>new Headers()
 play(g,'login',{code:'TEST'},'',h(),x=>x==='TEST',media)
 g.players=Array.from({length:15},(_,i)=>({id:i+1,name:'Test '+i,alias:'Elf '+i,teamId:1+Math.floor(i/3),photo:'',answers:[],admin:i===0}))
 g.teams=Array.from({length:5},(_,i)=>{const members=[1+i*3,2+i*3,3+i*3];return {id:i+1,name:'Testteam '+i,members,confirmed:[...members],slot:i+1}})
 g.missions=ideas.map((m,i)=>({...m,id:i+1,done:[],at:now+86400000}))
 activate(g,now)
 g.sessions=Array.from({length:15},(_,i)=>({id:i+1,key:'session-'+(i+1),until:at+86400000*2}))
 const final=g.missions.find(x=>x.finale);final.seal='111222333'
 const run=(route,data={},uid=1)=>play(g,route,data,'session-'+uid,h(),()=>false,media)
 const state=(uid=1)=>run('state',{},uid)
 const locked=()=>{
  const s=state()
  assert(!('finaleMedia' in s));assert(!JSON.stringify(s).includes(synthetic.trackUrl))
  assert.throws(()=>run('finale-video'),{http:404})
 }
 locked()
 now=Date.parse('2026-12-26T14:00:00+01:00')
 locked()
 g.caprera={accepted:g.teams.map(t=>t.id),unlockedAt:now}
 locked()
 assert.throws(()=>run('repair',{id:final.id,seal:final.seal}),{http:409})
 g.winter.exchangeOpen=true
 g.missions.find(x=>x.package==='deposit').done=g.teams.map(t=>t.id)
 g.missions.find(x=>x.package==='execute').done=g.teams.map(t=>t.id)
 locked()
 assert.throws(()=>run('repair',{id:final.id,seal:'000000000'}),{http:400})
 locked()
 run('repair',{id:final.id,seal:final.seal})
 assert.equal(final.repaired,true)
 const afterRepair=JSON.stringify([g.players,g.teams,g.missions,g.winter,g.social,g.notes,g.letters,g.chat,g.arcade,g.freeGallery,g.caprera])
 for(let uid=1;uid<=15;uid++){
  assert.deepEqual(run('finale-video',{},uid),{ok:true})
  assert.deepEqual(state(uid).finaleMedia,{videoUrl:'/api/finale-video',trackUrl:synthetic.trackUrl,trackTitle:synthetic.trackTitle})
  assert(!JSON.stringify(state(uid)).includes(synthetic.videoBase64))
 }
 assert.throws(()=>run('finale-video',{},99),{http:401})
 assert.equal(JSON.stringify([g.players,g.teams,g.missions,g.winter,g.social,g.notes,g.letters,g.chat,g.arcade,g.freeGallery,g.caprera]),afterRepair)
 assert.equal(blank.view(g,now),null)
 const invalid=createFinaleMedia({videoBase64:Buffer.alloc(maxFinaleBytes+1).toString('base64')})
 assert.equal(invalid.view(g,now),null)
 const req=(range,method='GET')=>new Request('https://test.invalid/api/finale-video',{method,headers:range?{range}:{}})
 const verify=async(range,expected,start,end,method='GET')=>{
  const response=media.response(req(range,method))
  assert.equal(response.status,expected)
  assert.match(response.headers.get('Cache-Control'),/private, no-store/)
  if(expected===416){assert.equal(response.headers.get('Content-Range'),'bytes */'+fixture.length);return}
  assert.equal(response.headers.get('Content-Type'),'video/mp4')
  assert.equal(response.headers.get('Accept-Ranges'),'bytes')
  assert.equal(+response.headers.get('Content-Length'),end-start+1)
  if(expected===206)assert.equal(response.headers.get('Content-Range'),`bytes ${start}-${end}/${fixture.length}`)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),method==='HEAD'?Buffer.alloc(0):fixture.subarray(start,end+1))
 }
 await verify(undefined,200,0,fixture.length-1)
 await verify('bytes=0-1',206,0,1)
 await verify('bytes=7-',206,7,fixture.length-1)
 await verify('bytes=-16',206,fixture.length-16,fixture.length-1)
 await verify('bytes=10-999999',206,10,fixture.length-1)
 await verify('bytes=0-1',206,0,1,'HEAD')
 await verify('bytes=9999-',416)
 await verify('bytes=5-2',416)
 await verify('bytes=0-1,4-5',416)
 await verify(undefined,200,0,fixture.length-1,'HEAD')
 const mediaHandler=await readFile(new URL('../netlify/functions/society.mjs',import.meta.url),'utf8')
 assert.match(mediaHandler,/if\(film\)return deployedFinaleMedia\.response\(req\)/)
 assert(mediaHandler.indexOf('output=play(')<mediaHandler.indexOf('if(film)return deployedFinaleMedia.response'))
 const source=(await readFile(new URL('../app/northstar.js',import.meta.url),'utf8')).replace(/^import .*$/m,'const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")')
 const {starCard,finaleFilm}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
 const info=state().finaleMedia,t=g.teams[0]
 assert.doesNotMatch(starCard({...final,repaired:false},t,info),/Bekijk de finalefilm|open\.spotify/)
 const card=starCard(final,t,info)
 assert.match(card,/Bekijk de finalefilm/);assert.match(card,/Speel het slotnummer/);assert.match(card,/Test &lt;lied&gt;/)
 assert.match(card,/De Noordster straalt weer!/);assert.match(card,/teamportretten ingelijst/)
 assert.equal(finaleFilm(()=>assert.fail('Locked player opened'),{...final,repaired:false},info),false)
 const require=createRequire(import.meta.url)
 let parseHTML
 try{parseHTML=require('linkedom').parseHTML}catch{}
 let html='',played=false
 if(parseHTML){
  globalThis.document=parseHTML('<main id="inside"></main>').document
  const show=(_,markup)=>{html=markup;document.querySelector('#inside').innerHTML=markup;document.querySelector('video').play=()=>{played=true;return Promise.resolve()}}
  assert(finaleFilm(show,final,info))
  const video=document.querySelector('video')
  assert.equal(video.getAttribute('src'),'/api/finale-video')
  for(const attr of ['controls','playsinline','muted'])assert(video.hasAttribute(attr))
  assert.equal(document.querySelector('a').getAttribute('href'),synthetic.trackUrl)
  assert.equal(document.querySelector('a').getAttribute('target'),'_blank')
  assert(played)
  delete globalThis.document
 }else{
  globalThis.document={querySelector:()=>null}
  assert(finaleFilm((_,markup)=>{html=markup},final,info))
  assert.match(html,/video controls playsinline muted/);assert.match(html,/href="https:\/\/open\.spotify/)
  delete globalThis.document
 }
 const explore=await readFile(new URL('../app/explore.js',import.meta.url),'utf8')
 assert.match(explore,/if\(id==='finale-film'\)/)
 assert.match(explore,/starCard\(\{\.\.\.m,repaired:true\},team,state\.finaleMedia\)/)
 assert.match(explore,/missions\(scheduled,team,state\.finaleMedia\)/)
 console.log('Finale media: real repair gate, all 15 authenticated players, no early leak or data changes, GET/HEAD byte ranges, separate Spotify, and native mobile media UI verified.')
}finally{Date.now=previous}
