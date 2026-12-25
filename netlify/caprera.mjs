import {timingSafeEqual} from 'node:crypto'
import deploymentConfig from './caprera-config.mjs'

// The physical puzzle is independent of every team mission and the Noordpoolmeter.
// The shared answer and final riddle are runtime secrets, never part of static assets.
export const checkpointAt=Date.parse('2026-12-26T12:20:00+01:00')
const needed=5
const check=(ok,message,http=400)=>{if(!ok)throw Object.assign(Error(message),{http})}
export function resolveCapreraConfig(config=deploymentConfig,env=process.env){
 const code=env.CAPRERA_CODE??config.code
 const rawRiddle=env.CAPRERA_RIDDLE??config.riddle
 const riddle=typeof rawRiddle==='string'?rawRiddle.trim():''
 let hints=[]
 try{
  const values=env.CAPRERA_HINTS===undefined?config.hints:JSON.parse(env.CAPRERA_HINTS)
  if(Array.isArray(values)&&values.length===2&&values.every(x=>typeof x==='string'&&x.trim()&&x.length<=300))hints=values.map(x=>x.trim())
 }catch{}
 return typeof code==='string'&&/^\d{5}$/.test(code)&&riddle&&riddle.length<=600?{code,riddle,hints}:null
}
function fullTeam(g,t){
 return !!t&&t.slot&&Array.isArray(t.members)&&Array.isArray(t.confirmed)&&t.members.length===3&&
  t.confirmed.length===3&&new Set(t.confirmed).size===3&&t.confirmed.every(id=>t.members.includes(id)&&g.players.some(p=>p.id===id&&p.teamId===t.id))
}
function fullTeams(g){return g.teams.filter(t=>fullTeam(g,t))}
function acceptedIds(g){return new Set(g.caprera?.accepted||[])}
function complete(g){
 const teams=fullTeams(g)
 return teams.length===needed&&new Set(teams.map(t=>t.id)).size===needed&&new Set(teams.flatMap(t=>t.confirmed)).size===15
}
function allAccepted(g){
 const accepted=acceptedIds(g)
 return complete(g)&&fullTeams(g).every(t=>accepted.has(t.id))
}
export function capreraView(g,team,now){
 if(!g.winter)return null
 const config=resolveCapreraConfig(),open=!!config&&now>=checkpointAt
 if(!open)return {open:false,count:0,total:needed,accepted:false,eligible:false,unlocked:false}
 const accepted=acceptedIds(g),unlocked=!!g.caprera?.unlockedAt
 const view={
  open:true,count:unlocked?needed:fullTeams(g).filter(t=>accepted.has(t.id)).length,total:needed,
  accepted:!!team&&accepted.has(team.id),eligible:fullTeam(g,team)===true,unlocked
 }
 if(unlocked){view.riddle=config.riddle;view.hints=config.hints}
 return view
}
export function submitCaprera(g,team,me,d,now){
 const config=resolveCapreraConfig()
 check(g.winter&&config&&now>=checkpointAt,'Deze gezamenlijke opdracht is nog niet geopend.',409)
 check(fullTeam(g,team)&&team.confirmed.includes(me.id),'Je hebt een volledig bevestigd team van drie nodig.',403)
 check(complete(g),'Wacht totdat alle vijf teams compleet zijn.',409)
 const gate=g.caprera??={accepted:[],attempts:{}}
 const accepted=acceptedIds(g)
 // Repeat clicks and other members of an accepted trio cannot add extra votes.
 if(accepted.has(team.id)||gate.unlockedAt)return {ok:true,caprera:capreraView(g,team,now)}
 check(typeof d.code==='string'&&/^\d{5}$/.test(d.code.trim()),'Vul de vijfcijferige code in.')
 const attempts=gate.attempts??={}, recent=(attempts[team.id]||[]).filter(at=>at>now-60000)
 if(recent.length>=10)return {ok:false,error:'Te veel pogingen. Wacht een minuut en controleer de fysieke puzzel.',caprera:capreraView(g,team,now)}
 if(!timingSafeEqual(Buffer.from(d.code.trim()),Buffer.from(config.code))){
  // Commit a failed attempt without storing the guessed code or throwing away the transaction.
  attempts[team.id]=[...recent,now]
  return {ok:false,error:'Deze code klopt nog niet. Kijk nog eens goed naar jullie puzzel.',caprera:capreraView(g,team,now)}
 }
 delete attempts[team.id]
 accepted.add(team.id)
 gate.accepted=[...accepted]
 // game.mjs is called while the database's game row is locked on every POST.
 // The final accepting request is the only one that records the shared unlock.
 if(allAccepted(g)&&!gate.unlockedAt)gate.unlockedAt=now
 return {ok:true,caprera:capreraView(g,team,now)}
}
