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
