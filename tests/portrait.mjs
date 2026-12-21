import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {play} from '../netlify/game.mjs'
import {activate} from '../netlify/winter.mjs'
import {ideas} from '../app/mission-ideas.js'
const read=name=>readFile(new URL('../'+name,import.meta.url),'utf8')
const g={}
play(g,'login',{code:'TEST'},'',new Headers(),v=>v==='TEST')
g.players=Array.from({length:15},(_,i)=>({id:i+1,teamId:1+Math.floor(i/3),answers:[]}))
g.teams=Array.from({length:5},(_,i)=>{
 const members=[1+i*3,2+i*3,3+i*3]
 return {id:i+1,name:'Test',members,confirmed:[...members],slot:i+1}
})
g.missions=ideas.map((m,i)=>({...m,id:i+1,done:[],at:Date.now()+86400000}))
activate(g,Date.now())
g.winter.progress[1].earned=['cookie','bell','key','candle','ribbon']
const jpg=(await read('tests/game.py')).match(/photo = '(data:image\/jpeg;base64,[^']+)'/)[1]
const raw=atob(jpg.split(',')[1])
const mobile='data:image/jpeg;base64,'+btoa(raw.slice(0,2)+'\xff\xe1\x00\x08Exif\0\0'+raw.slice(2))
const button={},alert={},preview={querySelector:()=>({})}
const form={elements:{picture:{},caption:{value:'Winter'}},querySelector:k=>k.startsWith('button')?button:k.includes('alert')?alert:preview}
let success=false
globalThis.document={querySelector:()=>form,createElement:()=>({getContext:()=>({drawImage(){}}),toDataURL:()=>mobile}),dispatchEvent:e=>{success=e.detail===1}}
globalThis.createImageBitmap=async()=>({width:1024,height:768,close(){}})
globalThis.confirm=()=>true
globalThis.sendPhoto=(route,data)=>play(g,route,data,g.sessions[0].key,new Headers())
const src=(await read('app/gallery.js')).replace(/^import .*$/gm,'')
const clean=(await read('app/player.js')).split('export function cleanJPEG')[1].split('export async function compress')[0]
const code='const esc=String,post=globalThis.sendPhoto,refresh=async()=>{};function cleanJPEG'+clean+src
const {frameMission}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
frameMission(()=>{},g.missions[0],g.teams[0],{feast:{},masked:true})
await form.elements.picture.onchange({target:{files:[{}]}})
assert.equal(button.disabled,false)
await form.onsubmit({preventDefault(){}})
assert.equal(success,true,alert.textContent)
assert.deepEqual(g.missions[0].done,[1])
assert.equal(g.missions[0].frames.length,1)
console.log('Receptenboek · mobiele JPEG met EXIF → formulier → team voltooid en één galerijvermelding')
