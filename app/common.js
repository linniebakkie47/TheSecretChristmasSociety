import {playIntro} from './film.js'
import {rehearsal} from './practice.js'
import {explore} from './explore.js'
import {dashboard} from './admin.js'
let demo=null,opening=false,previewed=false
const tab=crypto.randomUUID()
const root=document.querySelector('#app')
let manage=false, previous='', generation=0
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export async function api(path,data){
 const r=await fetch('/api/'+path,data===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const res=await r.json()
 if(!r.ok)throw Object.assign(new Error(res.error||'Probeer opnieuw.'),{status:r.status})
 return res
}
export const post=(path,data={})=>demo?demo.act(path,data):api(path,data)
let timer
export function notify(msg){
 const el=document.querySelector('#status')
 el.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>el.textContent='',5500)
}
let world
function clearWorld(){world?.destroy();world=null}
function game(s,quiet){
 if(world){world.update(s,quiet);return}
 world=explore(root,s,!!demo,()=>{manage=true;refresh()},async()=>{
  if(demo){demo=null;clearWorld();refresh();return}
  try{await post('logout');generation++;login()}catch(e){notify(e.message)}
 })
}
function login(){
 clearWorld()
 manage=false;previous=''
 root.innerHTML=`<header class="hero"><img src="images/collectie/noordster.png" alt=""><h1>The Secret<br>Christmas Society</h1><div class="kicker">✦ &nbsp; Operatie Noordpool &nbsp; ✦</div></header>
 <form class="card login"><h2>Jouw uitnodiging</h2><p>Er zijn 15 verdachten en plek voor 5 teams. Zoek de twee medeplichtigen die jouw verhaal geloven.</p><label>Persoonlijke code<input required maxlength="80" name="code" autocomplete="one-time-code" spellcheck="false" autocapitalize="characters" placeholder="Jouw code"></label><p class="error" role="alert"></p><button>Open mijn dossier</button></form><button class="secondary" id="watchIntro">▷ Bekijk de introfilm · 1 minuut</button><button class="secondary practice">Probeer de oefenkamer</button>`
 root.querySelector('form').onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true
  try{await post('login',{code:f.elements.code.value.trim()});opening=true;await refresh()}catch(err){f.querySelector('.error').textContent=err.message}finally{b.disabled=false}
 }
}
root.addEventListener('click',e=>{
 if(e.target.closest('#watchIntro'))playIntro(()=>{previewed=true})
 if(e.target.closest('.practice')){
  away();clearWorld();manage=false
  demo=rehearsal(state=>{if(state===demo?.state&&!root.querySelector('dialog[open]'))refresh(true)})
  refresh()
 }
})
function away(){
 if(!demo&&previous)navigator.sendBeacon('/api/away',new Blob([JSON.stringify({tab})],{type:'application/json'}))
}
window.addEventListener('pagehide',away)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)away()
 else if(!demo&&previous)refresh(true)
})
export async function refresh(quiet=false){
 if(demo){
  generation++
  game(demo.state,quiet)
  return
 }
 const key=++generation
 try{
  const s=await post('pulse',{tab,room:manage?'beheer':world?.location()||'hal'})
  if(key!==generation)return
  const hash=JSON.stringify(s)
  if(quiet&&(hash===previous||manage))return
  if(quiet&&root.querySelector('dialog[open], details[open]')){world?.incoming(s);return}
  const scrollYBefore=window.scrollY
  previous=hash
  manage=manage&&s.me.admin
  if(!manage){
   game(s,quiet)
   if(opening){
    opening=false
    const flag='intro-v1-'+s.me.id
    let seen=false
    try{seen=!!localStorage.getItem(flag)}catch{}
    const remember=()=>{try{localStorage.setItem(flag,'1')}catch{}}
    if(previewed)remember()
    else if(!seen)playIntro(remember)
    previewed=false
   }
   return
  }
  clearWorld()
  root.innerHTML=`<div class="kicker">✦ Operatie Noordpool ✦</div><nav>${s.me.admin?'<button id="switch" class="secondary">'+(manage?'Terug naar spel':'Beheer')+'</button>':''}<button id="reload" class="secondary">Vernieuwen</button><button id="exit" class="secondary">Uitloggen</button></nav><div id="view"></div>`
  root.querySelector('#exit').onclick=async()=>{try{await post('logout');generation++;login()}catch(e){notify(e.message)}}
  root.querySelector('#reload').onclick=()=>refresh()
  if(s.me.admin)root.querySelector('#switch').onclick=()=>{manage=!manage;refresh()}
  const view=root.querySelector('#view')
  if(manage)await dashboard(view,s)

  window.scrollTo(0,quiet?scrollYBefore:0)
 }catch(e){if(e.status===401){if(!root.querySelector('.login'))login()}else notify(e.message)}
}
refresh()
setInterval(()=>{if(previous&&!demo&&!document.hidden)refresh(true)},4000)
