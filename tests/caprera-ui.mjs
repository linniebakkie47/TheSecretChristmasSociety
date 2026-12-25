// Test the exact interactive Caprera page with real game routes and a minimal DOM harness.
// No browser packages, production data, or network access are needed.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {play} from '../netlify/game.mjs'
import {activate} from '../netlify/winter.mjs'
import {ideas} from '../app/mission-ideas.js'
import {checkpointAt} from '../netlify/caprera.mjs'

const testRiddle='Testvraag <denkbeeldig> voor iedereen.',testCode='12345',testHints=['Hint één <veilig>','Hint twee']
const previousNow=Date.now,previousCode=process.env.CAPRERA_CODE,previousRiddle=process.env.CAPRERA_RIDDLE,previousHints=process.env.CAPRERA_HINTS
let at=checkpointAt-24*3600000
Date.now=()=>at
process.env.CAPRERA_CODE=testCode;process.env.CAPRERA_RIDDLE=testRiddle;process.env.CAPRERA_HINTS=JSON.stringify(testHints)
const g={},h=()=>new Headers()
try{
 play(g,'login',{code:'TEST'},'',h(),x=>x==='TEST')
 g.players=Array.from({length:15},(_,i)=>({id:i+1,name:'Test '+i,alias:'Elf '+i,teamId:1+Math.floor(i/3),photo:'',answers:[],admin:i===0}))
 g.teams=Array.from({length:5},(_,i)=>{const members=[1+i*3,2+i*3,3+i*3];return {id:i+1,name:'Testteam '+i,members,confirmed:[...members],slot:i+1}})
 g.missions=ideas.map((m,i)=>({...m,id:i+1,done:[],at:Date.now()+86400000}))
 activate(g,Date.now())
 g.sessions=Array.from({length:15},(_,i)=>({id:i+1,key:'session-'+(i+1),until:checkpointAt+86400000}))
 const action=(route,data={},uid=1)=>play(g,route,data,'session-'+uid,h(),()=>false)
 let current=()=>action('state')
 const require=createRequire(import.meta.url)
 const realDom=(()=>{try{return require('linkedom').parseHTML('<html><body><main id="inside"></main></body></html>').document}catch{return null}})()
 let html='',elements=new Map(),stars=[]
 const element=()=>({hidden:false,disabled:false,value:'',textContent:'',isConnected:true,classList:{toggle(){}}})
 const find=key=>{const target=realDom?realDom.querySelector(key):elements.get(key);assert(target,'Missing rendered element '+key);return target}
 const show=(_,markup)=>{
  html=markup
  if(realDom){realDom.querySelector('#inside').innerHTML=markup;return}
  elements=new Map();stars=Array.from({length:5},element)
  for(const id of markup.matchAll(/id="([^"]+)"/g))elements.set('#'+id[1],element())
  assert(markup.includes('class="caprera-counter"'))
  elements.set('.caprera-counter',element())
  const root=find('#caprera'),form=find('#caprera-form')
  root.querySelector=find;root.querySelectorAll=key=>{assert.equal(key,'.caprera-stars span');return stars}
  const submit=element(),input=find('#caprera-code')
  form.querySelector=key=>key==='button'?submit:key==='input'?input:find(key)
 }
 globalThis.document=realDom||{querySelector:key=>find(key)}
 globalThis.testCaprera=(route,data)=>Promise.resolve(action(route,data))
 const source=(await readFile(new URL('../app/caprera.js',import.meta.url),'utf8')).replace("import {post} from './common.js'","const post=globalThis.testCaprera")
 const {caprera,syncCaprera}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
 const state=current()
 caprera(show,state)
 assert(!html.includes(testRiddle));assert(!html.includes(testHints[0]));assert(!html.includes(testCode))
 assert.equal(find('#caprera-form').hidden,true)
 assert.equal(find('#caprera-riddle').hidden,true)
 assert.equal(find('#caprera-riddle-text').textContent,'')
 assert.equal(find('#caprera-hint-button').hidden,true)
 assert.equal(find('#caprera-hint-1').textContent,'')
 at=checkpointAt;state.caprera=current().caprera;syncCaprera(state.caprera)
 assert.equal(find('#caprera-form').hidden,false)
 const submit=async code=>{find('#caprera-code').value=code;await find('#caprera-form').onsubmit({preventDefault(){}})}
 await submit('00000')
 assert.match(find('#caprera-error').textContent,/klopt nog niet/)
 assert.equal(find('#caprera-count').textContent,'0 van 5 teams klaar')
 await submit(testCode)
 assert.equal(find('#caprera-form').hidden,true)
 assert.equal(find('#caprera-wait').hidden,false)
 assert.equal(find('#caprera-count').textContent,'1 van 5 teams klaar')
 for(const uid of [4,7,10])action('caprera-code',{code:testCode},uid)
 state.caprera=current().caprera;syncCaprera(state.caprera)
 assert.equal(find('#caprera-count').textContent,'4 van 5 teams klaar')
 assert.equal(find('#caprera-riddle').hidden,true)
 assert.equal(find('#caprera-riddle-text').textContent,'')
 assert.equal(find('#caprera-hint-button').hidden,true)
 assert.equal(find('#caprera-hint-1').textContent,'')
 action('caprera-code',{code:testCode},13)
 state.caprera=current().caprera;syncCaprera(state.caprera)
 assert.equal(find('#caprera-count').textContent,'5 van 5 teams klaar')
 assert.equal(find('#caprera-riddle').hidden,false)
 assert.equal(find('#caprera-riddle-text').textContent,testRiddle)
 if(realDom)assert.equal(find('#caprera-riddle-text').querySelector('denkbeeldig'),null)
 assert.equal(find('#caprera-wait').hidden,true)
 assert.equal(find('#caprera-hint-button').hidden,false)
 assert.equal(find('#caprera-hint-button').textContent,'Toon hint 1')
 assert.equal(find('#caprera-hint-1').hidden,true)
 assert.equal(find('#caprera-hint-1').textContent,'')
 assert.equal(find('#caprera-hint-2').textContent,'')
 find('#caprera-hint-button').onclick()
 assert.equal(find('#caprera-hint-1').hidden,false)
 assert.equal(find('#caprera-hint-1').textContent,testHints[0])
 if(realDom)assert.equal(find('#caprera-hint-1').querySelector('veilig'),null)
 assert.equal(find('#caprera-hint-2').hidden,true)
 assert.equal(find('#caprera-hint-button').textContent,'Toon hint 2')
 state.caprera=current().caprera;syncCaprera(state.caprera)
 assert.equal(find('#caprera-hint-1').hidden,false)
 assert.equal(find('#caprera-hint-2').hidden,true)
 find('#caprera-hint-button').onclick()
 assert.equal(find('#caprera-hint-2').hidden,false)
 assert.equal(find('#caprera-hint-2').textContent,testHints[1])
 assert.equal(find('#caprera-hint-button').hidden,true)
 assert.match(html,/Zoek de gevonden naam op Maps/)
 // Reopening via menu is the same page rendering, with persisted unlocked view.
 caprera(show,current())
 assert.equal(find('#caprera-riddle').hidden,false)
 assert.equal(find('#caprera-riddle-text').textContent,testRiddle)
 const explore=await readFile(new URL('../app/explore.js',import.meta.url),'utf8')
 assert.match(explore,/if\(id==='caprera'\)return caprera\(show,state\)/)
 assert.match(explore,/first\.dataset\.act='caprera'/)
 assert.match(explore,/first\.textContent=capreraLabel\(\)\+' ›'/)
 assert.match(explore,/if\(q\('#caprera'\)&&sheet\.open\)syncCaprera\(state\.caprera\)/)
 assert.match(explore,/case 'menu':[^\n]+action\('caprera',capreraLabel\(\)\)/)
 assert.match(explore,/action\('caprera',capreraLabel\(\)\)[:][^\n]+feastCard/)
 console.log('Caprera UI ('+(realDom?'parsed DOM':'minimal DOM')+'): lock, wrong code, form accepted, live count 1/5→4/5→5/5, final riddle and menu reopening verified in DOM harness.')
}finally{
 Date.now=previousNow
 if(previousCode===undefined)delete process.env.CAPRERA_CODE;else process.env.CAPRERA_CODE=previousCode
 if(previousRiddle===undefined)delete process.env.CAPRERA_RIDDLE;else process.env.CAPRERA_RIDDLE=previousRiddle
 if(previousHints===undefined)delete process.env.CAPRERA_HINTS;else process.env.CAPRERA_HINTS=previousHints
}
