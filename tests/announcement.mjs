import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

// Exercise the actual submit handler without a live push endpoint.
const source=readFileSync(new URL('../app/admin.js',import.meta.url),'utf8')
const button={disabled:false}, calls=[], later='2099-12-24T18:00'
const form={querySelector:()=>button,elements:{
 recipient:{value:'team:2',selectedOptions:[{textContent:'Testteam'}]},
 heading:{value:'Test'},body:{value:'Kerstgroet'},moment:{value:later}
}}
const view={querySelector:()=>form,querySelectorAll:()=>[]}
runInNewContext(source.slice(source.indexOf(' function run(el,fn)'),source.indexOf(' const add=q(')),{
 view,confirm:()=>true,post:(route,data)=>calls.push({route,data}),s:{},
 dashboard:()=>{},date:String,notify:msg=>assert.match(msg,/^Melding (klaargezet|ingepland)$/)
})
for(const value of ['now','']){
 const start=Date.now()
 await form.onsubmit({preventDefault(){},submitter:{value}})
 const {route,data}=calls.at(-1)
 assert.equal(route,'announcement')
 assert.equal(data.target,2)
 assert.equal(data.scope,'team')
 if(value)assert.ok(data.at>=start&&data.at<=Date.now())
 else assert.equal(data.at,new Date(later).getTime())
 assert.equal(button.disabled,false)
}
assert.equal(calls.length,2)
