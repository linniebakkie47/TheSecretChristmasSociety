import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {councilVault} from '../app/council-vault.js'
import {play} from '../netlify/game.mjs'
const markup=(n,open=true,unlocked=false)=>councilVault({open,count:n,unlocked,riddle:'SHOULD NOT APPEAR',hints:['Secret']})
for(const [n,open,unlocked,expected] of [[4,false,false,0],[0,true,false,0],[3,true,false,3],[5,true,true,5],[99,true,false,5]]){
 const html=markup(n,open,unlocked),locks=html.match(/class="vault-lock vault-lock-/g)||[]
 assert.equal(locks.length,5)
 assert.equal((html.match(/vault-lock-open"/g)||[]).length,expected)
 assert.match(html,new RegExp(expected+'/5 sloten open'))
 assert.match(html,/data-act="caprera"/)
 assert.doesNotMatch(html,/SHOULD NOT APPEAR|Secret/)
}
assert.match(markup(5,true,true),/De kluis is open/)
assert.doesNotMatch(markup(4),/De kluis is open/)
const source=await readFile(new URL('../app/explore.js',import.meta.url),'utf8')
assert.match(source,/speelkamer:\['Speelkamer'/)
assert.match(source,/\[\.69,\.55,'speelkamer','Speelkamer'\]/)
assert.match(source,/Object\.entries\(rooms\)/)
assert.match(source,/if\(current==='raad'\)html\+=delegates\(state\)\+\(state\.caprera\?councilVault/)
assert.match(source,/if\(current==='raad'\)place\(\)/)
assert.match(source,/if\(current==='speelkamer'\)\{first\.hidden=false;first\.dataset\.act='arcade'/)
const panorama=await readFile(new URL('../app/images/kamers/speelkamer.svg',import.meta.url),'utf8')
assert.match(panorama,/<svg .*width="2048" height="1024"/)
assert.match(panorama,/SPEELKAMER/)
const g={};play(g,'login',{code:'TEST'},'',new Headers(),v=>v==='TEST')
const token=g.sessions[0].key
const state=play(g,'pulse',{tab:'synthetic-tab',room:'speelkamer'},token,new Headers(),()=>false)
assert.equal(state.players[0].room,'speelkamer')
assert.deepEqual(state.arcade,{})
console.log('Council vault: zero to five safe aggregate locks, no secret text, entry route and new room pulse accepted.')
