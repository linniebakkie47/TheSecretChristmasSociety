import {ideas} from './mission-ideas.js'
const actors=[
 ['Agent Spar','Ik gaf de plastic kerstboom water.','profiel'],
 ['Kapitein Krans','Ik verstopte de cadeaus zo goed dat we ze met Pasen vonden.','toegang'],
 ['Oma Glitter','Ik heb per ongeluk de kat ingepakt.','hint'],
 ['DJ Dennentak','Ik zong de tweede stem. Er was geen tweede stem.','navigatie'],
 ['Baron Bonbon','De chocola moest getest worden. Alle 48 stukjes.','onderzoek'],
 ['Agent Sneeuw'],['Professor Piek']
]
export function rehearsal(redraw){
 const players=actors.map(([alias,blunder,icon],i)=>({id:i+1,room:['hal','salon','salon','kaart','bibliotheek'][i],alias,blunder,online:!!icon,photo:icon?'images/collectie/icoon-'+icon+'.png':''}))
 const state={players,me:{...players[0],answers:[players[0].blunder,'Jingle Bells','Kerstkrans']},teams:[],questions:['Jouw kerstblunder','Welk kerstnummer zing jij luidkeels mee?','Welke lekkernij red jij als eerste uit de sneeuw?'],
 missions:ideas.map((m,i)=>({...m,id:i+1,done:[]})),chat:[],
 letters:[{id:1,title:'Een verdachte kruimel',body:'Iemand liet een spoor van poedersuiker achter. Zoek Kapitein Krans en Oma Glitter in de salon. Nodig ze uit, open het missieboek en verzin samen een alibi!',at:Date.now(),read:false}]}
 return {state,act(path,data){
  if(path==='read')state.letters.find(m=>m.id===data.id).read=true
  if(path==='chat')state.chat.push({id:state.chat.length+1,teamId:1,alias:state.me.alias,body:data.body,at:Date.now()})
  if(path==='team'){
   const id=data.members[0]
   if(!state.teams.length){state.teams.push({name:data.name,organizerId:1,id:1,members:[1],confirmed:[1]});state.me.teamId=players[0].teamId=1}
   const team=state.teams[0]
   team.members.push(id);players[id-1].teamId=1
   setTimeout(()=>{if(state.teams[0]===team){team.confirmed.push(id);redraw(state)}},1600)
  }
  if(path==='profile'){Object.assign(state.me,data);Object.assign(players[0],data,{blunder:data.answers[0]})}
  if(path==='leave'){state.teams=[];state.chat=[];state.me.teamId=null;players.forEach(p=>p.teamId=null)}
  if(path==='painting')return {photo:state.missions.find(m=>m.id===data.id).painting}
  if(path==='done'){
   const m=state.missions.find(m=>m.id===data.id)
   m.painting=data.photo
   m.frames=[{team:1,caption:data.caption,at:Date.now()}]
   m.done=[1]
   m.reward=m.compass?'Kaartstuk A · «52.» (oefenvoorbeeld)':m.rewards?.[0]
  }
  return {}
 }}
}
