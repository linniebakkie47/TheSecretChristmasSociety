// De Noordpoolmeter telt alleen vrijgegeven, gewone teammissies.
// De teller en de noemer komen altijd uit dezelfde verzameling. Hier wordt niets opgeslagen.
export const isPackingList=m=>m.id===4&&m.title==='Paklijst · herinnering voor missie 3'
const ordinary=m=>!m.package&&!m.routeCard&&!m.compass&&!m.finale&&!isPackingList(m)&&(m.scope??'all')==='all'

export function meter(g,now=Date.now()){
 const set=g.missions.filter(m=>m.at<=now&&ordinary(m))
 return {total:set.length,done:id=>set.filter(m=>m.done.includes(id)).length}
}
