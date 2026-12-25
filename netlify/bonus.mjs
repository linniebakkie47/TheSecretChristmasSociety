// The two bonus features are independent from the team missions. Free photos use
// negative IDs and team=0 in the existing paintings table; all mission IDs are positive.
const kinds=new Set(['vault','memory','snow','quiz','lights','slide','duel'])
const check=(ok,message='Controleer de ingevulde gegevens.',http=400)=>{if(!ok)throw Object.assign(Error(message),{http})}
const photoPrefix='data:image/jpeg;base64,'
export const arcadeView=(g,uid)=>g.arcade?.[uid]||{}
export function saveArcade(g,uid,d){
 check(kinds.has(d.game)&&Number.isInteger(d.score)&&d.score>=0&&d.score<=100,'Ongeldige score.')
 g.arcade??={};const own=g.arcade[uid]??={}
 const old=own[d.game]
 own[d.game]={completed:true,score:Math.max(old?.score??0,d.score),attempts:(old?.attempts??0)+1}
 return {arcade:own}
}
export function galleryView(g,uid){
 const masked=!!g.winter&&!g.missions.find(m=>m.finale)?.repaired
 return (g.freeGallery||[]).map(({id,author,team,caption,at})=>{
  const p=g.players.find(x=>x.id===author),group=g.teams.find(x=>x.id===team)
  const name=masked?'Het genootschap':p?.alias||group?.name||'Het genootschap'
  return {id,team:masked?0:team,caption,at,name,own:author===uid}
 })
}
export function addGallery(g,me,team,d,now){
 check(typeof d.key==='string'&&/^[a-f0-9-]{36}$/i.test(d.key),'Kies opnieuw een foto.')
 const old=g.freeGallery?.find(x=>x.author===me.id&&x.key===d.key)
 if(old)return {mission:old.id,team:0,duplicate:true}
 check(typeof d.caption==='string'&&d.caption.length<=75&&!d.caption.includes('\0'),'Kies een kortere titel.')
 const photo=d.photo
 check(typeof photo==='string'&&photo.length<=700000&&photo.startsWith(photoPrefix)&&/^[A-Za-z0-9+/]+={0,2}$/.test(photo.slice(photoPrefix.length)),'Kies een geldige foto.')
 const raw=Buffer.from(photo.slice(photoPrefix.length),'base64')
 check(raw.length>100&&raw.subarray(0,3).toString('hex')==='ffd8ff'&&raw.subarray(-2).toString('hex')==='ffd9'&&!raw.includes('Exif'), 'Kies een geldige foto zonder locatiegegevens.')
 g.freeGallery??=[]
 const id=-(Math.max(g.freeGallerySeq||0,...g.freeGallery.map(p=>-p.id),0)+1)
 check(Number.isSafeInteger(id)&&id>=-2147483648,'De kerstgalerij is vol.',409)
 g.freeGallerySeq=-id
 g.freeGallery.push({id,author:me.id,team:team?.id??0,key:d.key,caption:d.caption.trim(),at:now})
 return {mission:id,team:0,photo}
}
export function galleryPainting(g,d){
 check(Number.isInteger(d.id)&&d.id<0&&d.team===0&&g.freeGallery?.some(p=>p.id===d.id),'Foto niet gevonden.',404)
 return {mission:d.id,team:0}
}
