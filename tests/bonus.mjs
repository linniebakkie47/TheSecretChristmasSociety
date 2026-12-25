import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {play} from '../netlify/game.mjs'
import {activate} from '../netlify/winter.mjs'
import {ideas} from '../app/mission-ideas.js'
import {randomUUID} from 'node:crypto'
const g={};const hdr=()=>new Headers()
play(g,'login',{code:'TEST'},'',hdr(),v=>v==='TEST')
g.players=Array.from({length:15},(_,i)=>({id:i+1,name:'Test '+i,alias:'Elf '+i,teamId:1+Math.floor(i/3),photo:'',answers:[],admin:i===0}))
g.teams=Array.from({length:5},(_,i)=>{const members=[1+i*3,2+i*3,3+i*3];return {id:i+1,name:'Team '+i,members,confirmed:[...members],slot:i+1}})
g.missions=ideas.map((m,i)=>({...m,id:i+1,done:[],at:Date.now()+86400000}))
activate(g,Date.now())
const token=g.sessions[0].key
g.sessions.push({id:4,key:'other',until:Date.now()+10000})
const action=(route,d={},t=token)=>play(g,route,d,t,hdr(),()=>false)
const before=JSON.stringify([g.teams,g.missions,g.winter,g.players,g.social])
for(const kind of ['vault','memory','snow','quiz','lights','slide','duel']){
 assert.equal(action('state').arcade[kind],undefined)
 assert.deepEqual(action('arcade-score',{game:kind,score:70}).arcade[kind],{completed:true,score:70,attempts:1})
 assert.deepEqual(action('arcade-score',{game:kind,score:10}).arcade[kind],{completed:true,score:70,attempts:2})
}
assert.deepEqual(action('state',{},'other').arcade,{})
for(const score of [-1,101,NaN,'100'])assert.throws(()=>action('arcade-score',{game:'vault',score}),{http:400})
assert.throws(()=>action('arcade-score',{game:'__proto__',score:100}),{http:400})
assert.throws(()=>action('arcade-score',{game:'quiz',score:100},'bogus'),{http:401})
const jpg=(await readFile(new URL('./game.py',import.meta.url),'utf8')).match(/photo = '(data:image\/jpeg;base64,[^']+)'/)[1]
const key=randomUUID()
const first=action('gallery-add',{photo:jpg,caption:'Lichtjes',key})
assert.equal(first.mission,-1);assert.equal(first.team,0);assert.equal(first.photo,jpg)
assert.deepEqual(action('gallery-add',{photo:jpg,caption:'Lichtjes',key}),{mission:-1,team:0,duplicate:true})
const next=action('gallery-add',{photo:jpg,caption:'Nog eentje',key:randomUUID()},'other')
assert.equal(next.mission,-2)
const own=action('state').freeGallery
assert.deepEqual(own.map(p=>[p.id,p.name,p.own]),[[-1,'Het genootschap',true],[-2,'Het genootschap',false]])
assert.equal(own[0].team,0,'masked gallery does not reveal team assignments');assert(!('author' in own[0]));assert(!('key' in own[0]));assert(!('photo' in own[0]))
assert.equal(action('state',{},'other').freeGallery[0].own,false)
assert.deepEqual(action('painting',{id:-2,team:0}),{mission:-2,team:0})
assert.throws(()=>action('painting',{id:-3,team:0}),{http:404})
assert.throws(()=>action('painting',{id:-1,team:1}),{http:404})
assert.throws(()=>action('gallery-add',{photo:'invalid',caption:'',key:randomUUID()}),{http:400})
const raw=atob(jpg.split(',')[1]);const exif='data:image/jpeg;base64,'+btoa(raw.slice(0,2)+'\xff\xe1\x00\x08Exif\0\0'+raw.slice(2))
assert.throws(()=>action('gallery-add',{photo:exif,caption:'',key:randomUUID()}),{http:400})
assert.throws(()=>action('gallery-add',{photo:jpg,caption:'',key:randomUUID()},'bogus'),{http:401})
assert.equal(JSON.stringify([g.teams,g.missions,g.winter,g.players,g.social]),before,'existing data unchanged')
// No full team is needed for either bonus feature.
g.players[3].teamId=null
g.teams[1].confirmed=g.teams[1].confirmed.filter(id=>id!==4)
assert.equal(action('gallery-add',{photo:jpg,caption:'Solo',key:randomUUID()},'other').mission,-3)
assert.equal(action('arcade-score',{game:'quiz',score:100},'other').arcade.quiz.score,100)
console.log('Bonussen · persoonlijke scores, replay, vrije foto’s, privacy, idempotentie en ongewijzigde teamgegevens')
