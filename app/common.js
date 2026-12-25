import {installHelp,bindInstall} from './bell.js'
import {playIntro} from './film.js'
import {explore} from './explore.js'
import {dashboard} from './admin.js'
import {profile,bindPlayer} from './player.js'
const tab=crypto.randomUUID()
const root=document.querySelector('#app')
let manage=false, previous='', generation=0
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export async function api(path,data){
 const r=await fetch('/api/'+path,data===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout?.(25000)})
 const res=await r.json().catch(()=>{throw Object.assign(Error('De server reageert niet goed. Probeer het opnieuw.'),{status:r.status})})
 if(!r.ok)throw Object.assign(new Error(res.error||'Probeer opnieuw.'),{status:r.status})
 return res
}
export const post=(path,data={})=>api(path,data)
let timer
export function notify(msg){
 const el=document.querySelector('#status')
 el.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>el.textContent='',5500)
}
let world,onboarding=false
let destination=new URLSearchParams(location.search).get('open')
if(destination)history.replaceState(null,'','/')
async function follow(){
 if(!world||!destination||document.querySelector('dialog[open]'))return
 const target=destination
 destination=null
 if(/^(board|book|people|chat|council|caprera|speelkamer|arcade|feast|feast-role|feast-package|mail-\d+|photo-\d+-\d+)$/.test(target))world.open(target)
}
navigator.serviceWorker?.addEventListener('message',async e=>{
 if(!e.data?.action)return
 destination=e.data.action
 if(manage){notify('Je hebt nieuws. Ga terug naar het spel om het te bekijken.');return}
 if(world){
  if(document.querySelector('dialog[open]')){
   notify('Sluit het open venster om je melding te bekijken.')
   return
  }
  await refresh(true);follow()
 }
})
document.addEventListener('close',async()=>{
 if(destination&&world&&!document.querySelector('dialog[open]')){
  await refresh(true)
  follow()
 }
},true)
function clearWorld(){world?.destroy();world=null}
function game(s,quiet){
 if(world){world.update(s,quiet);return}
 world=explore(root,s,()=>{manage=true;refresh()},async()=>{
  try{await post('logout');generation++;login()}catch(e){notify(e.message)}
 })
}
function login(){
 clearWorld()
 onboarding=false;manage=false;previous=''
 root.innerHTML=`<header class="hero"><img src="images/collectie/noordster.png" alt=""><h1>The Secret<br>Christmas Society</h1><div class="kicker">✦ &nbsp; Operatie Noordpool &nbsp; ✦</div></header>
 <form class="card login"><h2>Jouw uitnodiging</h2><p>Vijftien spelers, vijf teams. Herstellen jullie samen de Noordster voordat het feest begint?</p><label>Persoonlijke code<input required maxlength="100" name="code" autocomplete="one-time-code" spellcheck="false" autocapitalize="none" placeholder="Jouw code"></label><p class="error" role="alert"></p><button>Inloggen</button></form><section class="card">${installHelp()}</section>`
 bindInstall()
 root.querySelector('form').onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true
  try{await post('login',{code:f.elements.code.value.trim()});await refresh()}catch(err){f.querySelector('.error').textContent=err.message}finally{b.disabled=false}
 }
}
function firstProfile(s){
 onboarding=true
 window.scrollTo(0,0)
 root.innerHTML=`<h1>Mijn dossier</h1>${profile(s.me,s.questions)}<button id="leaveProfile" class="secondary">Uitloggen</button>`
 const exit=root.querySelector('#leaveProfile')
 exit.onclick=async()=>{
  if(root.querySelector('[type=submit]').disabled)return
  try{await post('logout');generation++;login()}catch(e){notify(e.message)}
 }
 bindPlayer(s,()=>{
  window.scrollTo(0,0)
  root.innerHTML=`<header class="hero"><img src="images/collectie/noordster.png" alt=""><div class="kicker">✦ Dossier bewaard ✦</div><h1>Operatie Noordpool</h1></header>
   <section class="card"><h2>Welkom, ${esc(s.me.alias)}!</h2><p>De Noordster is in drie stukken gebroken. Ontdek in de film waarom we jou nodig hebben om het kerstfeest te redden.</p>
   <button id="watchIntro">▷ Bekijk de introfilm · 1 minuut</button>
   <button class="secondary" id="skipIntro">Ga direct naar missie 1</button></section>`
  const proceed=async()=>{
   if(!onboarding)return
   onboarding=false
   await refresh()
   if(!world){onboarding=!!root.querySelector('#watchIntro');return}
   if(!document.querySelector('dialog[open]'))world.open('book')
  }
  root.querySelector('#watchIntro').onclick=()=>playIntro(proceed)
  root.querySelector('#skipIntro').onclick=proceed
 })
}
function away(){
 if(previous)navigator.sendBeacon('/api/away',new Blob([JSON.stringify({tab})],{type:'application/json'}))
}
window.addEventListener('pagehide',away)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)away()
 else if(previous)refresh(true)
})
export async function refresh(quiet=false){
 if(quiet&&onboarding)return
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
   // The saved alias belongs to the player, even on a different device.
   if(!world&&!s.me.alias){firstProfile(s);return}
   game(s,quiet)
   follow()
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
setInterval(()=>{if(previous&&!document.hidden)refresh(true)},4000)
