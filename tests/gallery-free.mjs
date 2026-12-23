import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {play} from '../netlify/game.mjs'
const g={};play(g,'login',{code:'TEST'},'',new Headers(),v=>v==='TEST')
const token=g.sessions[0].key,call=(route,d={})=>play(g,route,d,token,new Headers(),()=>false)
const jpg=(await readFile(new URL('./game.py',import.meta.url),'utf8')).match(/photo = '(data:image\/jpeg;base64,[^']+)'/)[1]
const raw=atob(jpg.split(',')[1]);const mobile='data:image/jpeg;base64,'+btoa(raw.slice(0,2)+'\xff\xe1\x00\x08Exif\0\0'+raw.slice(2))
const button={scrollIntoView(){}},alert={},image={},preview={querySelector:()=>image}
const form={isConnected:true,closest:()=>({open:true}),elements:{picture:{},caption:{value:'Winter vrij'}},querySelector:k=>k.startsWith('button')?button:k.includes('alert')?alert:preview}
globalThis.document={querySelector:()=>form,createElement:()=>({getContext:()=>({drawImage(){}}),toDataURL:()=>mobile})}
globalThis.createImageBitmap=async()=>({width:1024,height:768,close(){}})
globalThis.galleryTest=call
const src=(await readFile(new URL('../app/gallery.js',import.meta.url),'utf8')).replace(/^import .*$/gm,'')
const clean=(await readFile(new URL('../app/player.js',import.meta.url),'utf8')).split('export function cleanJPEG')[1].split('export async function compress')[0]
const code='const esc=String,post=globalThis.galleryTest,api=async()=>post("state"),notify=()=>{},refresh=async()=>{};function cleanJPEG'+clean+src
const {freePhoto}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
let shown='';let fresh
freePhoto((title,html)=>{shown=html},call('state'),(route,state)=>{assert.equal(route,'gallery');fresh=state})
assert.match(shown,/geen teammissie of score/)
await form.elements.picture.onchange({target:{files:[{}]}})
assert.equal(button.disabled,false)
assert(!atob(image.src.split(',')[1]).includes('Exif'))
await form.onsubmit({preventDefault(){}})
assert.equal(fresh.freeGallery.length,1);assert.equal(fresh.freeGallery[0].caption,'Winter vrij');assert.equal(g.missions.length,0)
assert.deepEqual(call('painting',{id:fresh.freeGallery[0].id,team:0}),{mission:-1,team:0})
console.log('Vrije fotoupload: mobiele foto met EXIF → preview → opslaan → galerij, geen teammissie voltooid.')
