// DOM integration test with test-only linkedom, without browser/device or live data.
// Install locally: npm install --no-save linkedom. The import override supports isolated CI.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
const {parseHTML}=createRequire(import.meta.url)('linkedom')
import {play} from '../netlify/game.mjs'
const {document}=parseHTML('<html><body><dialog open><div id="inside"></div></dialog></body></html>');globalThis.document=document
document.querySelector('dialog').open=true
const g={};play(g,'login',{code:'TEST'},'',new Headers(),v=>v==='TEST')
const token=g.sessions[0].key
globalThis.testScore=(route,data)=>Promise.resolve(play(g,route,data,token,new Headers(),()=>false))
const src=(await readFile(new URL('../app/arcade.js',import.meta.url),'utf8')).replace("const {post}=await import('./common.js')","const post=globalThis.testScore")
const {arcade,memoryDeck,slideScramble,slideScore}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const state={arcade:{}},inside=document.querySelector('#inside'),show=(title,html)=>{inside.innerHTML=html},action=()=>'',perform=id=>arcade(show,state,action,perform,id)
const select=q=>inside.querySelector(q),click=q=>{const el=select(q);assert(el,q);el.onclick()}
const settle=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve()}
const oldRandom=Math.random;Math.random=()=>.1
perform('arcade');assert.equal(inside.querySelectorAll('.arcade-game').length,7)
click('[data-arc-game=quiz]');for(const i of [2,0,2,2,0]){inside.querySelectorAll('.quiz-options button')[i].onclick();click('[data-next]')}
await settle();assert.equal(state.arcade.quiz.score,100);assert.match(select('.arcade-save').textContent,/Opgeslagen/)
click('[data-arc-menu]');assert.match(select('.arcade-progress').textContent,/1 van 7 afgerond/)
click('[data-arc-game=vault]');for(let i=0;i<4;i++)click('[data-symbol="0"]');click('[data-check]');await settle();assert.equal(state.arcade.vault.score,100)
click('[data-arc-menu]');click('[data-arc-game=memory]');const deck=memoryDeck(()=>.1)
for(let v=0;v<8;v++)for(const i of deck.map((x,i)=>x===v?i:-1).filter(i=>i>=0))click(`[data-memory="${i}"]`)
await settle();assert.equal(state.arcade.memory.score,100)
click('[data-arc-menu]');click('[data-arc-game=snow]');const timers=[],actualSet=globalThis.setTimeout,actualClear=globalThis.clearTimeout
globalThis.setTimeout=fn=>(timers.push(fn),timers.length);globalThis.clearTimeout=()=>{}
try{click('[data-start]');for(let i=0;i<12;i++){click('[data-snow-kind=target]');timers.shift()()}await settle();assert.equal(state.arcade.snow.score,100)}finally{globalThis.setTimeout=actualSet;globalThis.clearTimeout=actualClear;Math.random=oldRandom}
click('[data-arc-menu]');assert.match(select('.arcade-progress').textContent,/4 van 7 afgerond/)
// Replayable new rounds exercise the real game handlers and score API.
Math.random=()=>.1
click('[data-arc-game=lights]');const lightTimers=[]
globalThis.setTimeout=fn=>(lightTimers.push(fn),lightTimers.length);globalThis.clearTimeout=()=>{}
try{
 click('[data-light-start]')
 for(let size=2;size<=7;size++){
  while(lightTimers.length)lightTimers.shift()()
  for(let n=0;n<size;n++)click('[data-light="0"]')
 }
 await settle();assert.equal(state.arcade.lights.score,100)
}finally{globalThis.setTimeout=actualSet;globalThis.clearTimeout=actualClear}
click('[data-arc-menu]');click('[data-arc-game=slide]')
const {solution}=slideScramble(()=>.1)
for(const index of solution)click(`[data-slide="${index}"]`)
await settle();assert.equal(state.arcade.slide.score,slideScore(solution.length,true))
click('[data-arc-menu]');click('[data-arc-game=duel]')
while(select('[data-duel][data-duel-piece=empty]')){
 const empty=select('[data-duel][data-duel-piece=empty]')
 empty.onclick()
}
await settle();assert(state.arcade.duel.completed)
Math.random=oldRandom
click('[data-arc-menu]');assert.match(select('.arcade-progress').textContent,/7 van 7 afgerond/)
assert.deepEqual(play(g,'state',{},token,new Headers(),()=>false).arcade,state.arcade)
assert.equal(g.missions.length,0);console.log('Arcade DOM: seven full rounds, immediate records, persisted personal progress, no mission changes.')
