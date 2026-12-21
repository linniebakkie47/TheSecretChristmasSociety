import assert from 'node:assert/strict'
import {play,hash} from '../netlify/game.mjs'
const g={}
const call=(route,data,token,h=new Headers())=>play(g,route,data,token,h,c=>c==='recovery')
function login(code){
 const h=new Headers()
 call('login',{code},'',h)
 return hash(h.get('Set-Cookie').split(';')[0].split('=')[1])
}
const recovery=login('recovery')
const code='Test-Ster-123456'
call('admin-short-code',{code},recovery)
assert(!JSON.stringify(g).includes(code))
const token=login('TEST ster123456')
assert(call('admin',{},token).missions)
assert.throws(()=>call('admin-short-code',{code},token),{http:403})
assert(!JSON.stringify(call('state',{},token)).includes(g.shortLogin.verifier))
for(let i=0;i<8;i++)assert.throws(()=>login('test-ster-000000'),{http:401})
assert.throws(()=>login(code),{http:429})
assert(call('admin',{},login('recovery')).missions)
console.log('Korte login, afscherming, tijdelijke blokkade en noodcode gecontroleerd')
