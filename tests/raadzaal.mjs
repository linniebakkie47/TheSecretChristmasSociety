import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
async function renderer(file){
 const code=await readFile(new URL('../app/'+file+'.js',import.meta.url),'utf8')
 return import('data:text/javascript;base64,'+Buffer.from('const esc=String;\n'+code.replace(/^import .*$/gm,'')).toString('base64'))
}
const {delegates}=await renderer('council')
const {feastSpot,feastCard,feast}=await renderer('feast')
const teams=Array.from({length:5},(_,i)=>({id:i+1,name:'Team '+i,online:i===1,portrait:i}))
const s={me:{teamId:1},social:{teams,messages:[]},feast:{earned:[],crumbs:[],role:null}}
const room=delegates(s)
for(const t of teams)assert.ok(room.includes('data-act="meet-'+t.id+'"'))
assert.match(room,/Online/)
assert.match(room,/Offline/)
assert.doesNotMatch(feastCard(s),/hoofdgere|12.00|Golden Table/)
let book=''
feast((title,html)=>{book=html},s,id=>'['+id+']',null,'hal','feast')
for(const id of ['hal','bibliotheek','schat','council'])assert.ok(book.includes('['+id+']'))
for(const [k,r] of Object.entries({key:'bibliotheek',cookie:'salon',candle:'schat',ribbon:'raad',bell:'raad'})){
 assert.ok(feastSpot(r,s).includes('feast-'+k))
 s.feast.earned.push(k)
 assert.ok(!feastSpot(r,s).includes('feast-'+k))
}
console.log('Vijf teamfiguren, kamerlinks en vindbare voorwerpen gecontroleerd')
s.feast.role={}
s.missions=[{id:1,recipe:true,done:[]}]
const packageText=()=>{
 let text=''
 feast((title,html)=>{text=html},s,id=>'['+id+']',null,'hal','feast-package')
 return text
}
assert.match(packageText(),/frame-1/)
assert.doesNotMatch(packageText(),/inleverfoto op locatie/)
s.missions[0].done.push(1)
assert.match(packageText(),/Missie 3 afgerond/)
s.missions.push({id:8,package:'deposit'})
assert.match(packageText(),/frame-8/)
const {frameMission}=await renderer('gallery')
const form={elements:{picture:{}},querySelector:()=>({})}
globalThis.document={querySelector:()=>form}
for(const m of s.missions){
 let text=''
 frameMission((title,html)=>{text=html},m,teams[0],s)
 assert.match(text,m.recipe?/eigen boom/:/gezamenlijke kerstboom/)
 assert.equal(typeof form.onsubmit,'function')
}
delete globalThis.document
console.log('Fotovenster thuis en op locatie apart gecontroleerd')

const {cookbook}=await renderer('contribution')
globalThis.document={querySelector:()=>null}
const data={own:{},dishes:[{alias:'Kerstkip',ingredients:'Kip',allergens:'Onbekend'}]}
let page=''
const render=()=>cookbook((title,html)=>{page=html},data,id=>id,true)
render()
assert.match(page,/Kerstkip/)
assert.match(page,/pas als de drie stukken/)
assert.doesNotMatch(page,/undefined|Verbreek het lakzegel/)
data.banquet='Onthulling geslaagd'
render()
assert.match(page,/Onthulling geslaagd/)
delete globalThis.document
