function requireValid(value,http=400,message='Vul alle velden van dit onderdeel in.'){
 if(!value)throw Object.assign(new Error(message),{http})
}
function field(value,max){
 requireValid(typeof value==='string'&&value.trim()&&value.length<=max&&!value.includes('\0'))
 return value.trim()
}
function active(g,team){
 return !!team&&g.teams.some(t=>t.id===team.id&&t.confirmed.length===3)
}
export function contributionView(g,team){
 const w=g.winter
 if(!w||!active(g,team))return null
 const entries=w.contributions||{}
 const all=g.teams.filter(t=>t.confirmed.length===3).map(t=>entries[t.id]).filter(Boolean)
 // Only recipe fields cross team boundaries. Keep ownership and versions private.
 const dishes=all.filter(e=>e.dish).map(({dish})=>{
  const {alias,ingredients,allergens,method,duration}=dish
  return {alias,ingredients,allergens,...(method?{method}:{}),...(duration?{duration}:{})}
 }).sort((a,b)=>a.alias.localeCompare(b.alias,'nl'))
 const result={own:entries[team.id]||{},dishes}
 if(g.missions?.find(m=>m.finale)?.repaired===true){
  result.banquet='Pak je jas en kom naar buiten! De Hoge Raad heeft een winter-BBQ voor jullie geregeld. Wij zorgen voor de barbecue en het vlees. Samen met jullie geheime recepten is het feestmaal compleet. Laat de Noordster maar stralen!'
 }
 if(w.roles?.[team.id]===4&&w.progress?.[team.id]?.earned?.length===5){
  result.songs=all.flatMap(e=>e.songs||[]).sort((a,b)=>a.title.localeCompare(b.title,'nl'))
 }
 return result
}
export function saveContribution(g,team,d){
 requireValid(g.winter&&active(g,team),403,'Vorm eerst een compleet team.')
 requireValid(team.id===d.from,409,'Jullie team is veranderd. Open het overzicht opnieuw.')
 const kind=d.kind
 requireValid(kind==='dish'||kind==='songs')
 const previous=g.winter.contributions?.[team.id]||{}
 const version=kind+'Version'
 requireValid((previous[version]||0)===d.version,409,'Een teamgenoot heeft dit net gewijzigd. Open het overzicht opnieuw om de laatste versie te lezen.')
 let content
 if(kind==='dish'){
  content={alias:field(d.alias,80),ingredients:field(d.ingredients,800),allergens:field(d.allergens,350)}
  for(const [key,max] of [['method',3000],['duration',60]]){
   const value=d[key]===undefined?previous.dish?.[key]:d[key]
   if(value!=null&&value!=='')content[key]=field(value,max)
  }
 }else{
  requireValid(Array.isArray(d.songs)&&d.songs.length===3)
  content=d.songs.map(s=>({title:field(s?.title,120),artist:field(s?.artist,120)}))
  requireValid(new Set(content.map(s=>JSON.stringify(s).toLowerCase())).size===3,400,'Kies drie verschillende nummers.')
 }
 g.winter.contributions??={}
 g.winter.contributions[team.id]={...previous,[kind]:content,[version]:d.version+1}
 return {ok:true}
}
