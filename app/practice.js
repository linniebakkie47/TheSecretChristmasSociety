const actors=[
 ['Agent Spar','Ik gaf de plastic kerstboom water.','profiel'],
 ['Kapitein Krans','Ik verstopte de cadeaus zo goed dat we ze met Pasen vonden.','toegang'],
 ['Oma Glitter','Ik heb per ongeluk de kat ingepakt.','hint'],
 ['DJ Dennentak','Ik zong de tweede stem. Er was geen tweede stem.','navigatie'],
 ['Baron Bonbon','De chocola moest getest worden. Alle 48 stukjes.','onderzoek'],
 ['Agent Sneeuw'],['Professor Piek']
]
export function rehearsal(redraw){
 const players=actors.map(([alias,blunder,icon],i)=>({id:i+1,alias,blunder,online:!!icon,photo:icon?'images/collectie/icoon-'+icon+'.png':''}))
 const state={players,me:{...players[0],answers:[players[0].blunder,'Jingle Bells','Kerstkrans']},teams:[],missions:[{id:1,title:'Het waterdichte alibi',body:'Bedenk samen één verklaring voor de verdwenen kerstkransjes. Gebruik de woorden sneeuwschuiver, gourmetstel en oma.',at:Date.now(),done:[]}]}
 return {state,act(path,data){
  if(path==='team'){
   const id=data.members[0]
   if(!state.teams.length){state.teams.push({name:data.name,id:1,members:[1],confirmed:[1]});state.me.teamId=players[0].teamId=1}
   const team=state.teams[0]
   team.members.push(id);players[id-1].teamId=1
   setTimeout(()=>{if(state.teams[0]===team){team.confirmed.push(id);redraw(state)}},1600)
  }
  if(path==='profile'){Object.assign(state.me,data);Object.assign(players[0],data,{blunder:data.answers[0]})}
  if(path==='leave'){state.teams=[];state.me.teamId=null;players.forEach(p=>p.teamId=null)}
  if(path==='done')state.missions[0].done=[1]
  return {}
 }}
}
