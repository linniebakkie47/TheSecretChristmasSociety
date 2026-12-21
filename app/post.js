import {esc,post,refresh} from './common.js'

const stamp=at=>new Date(at).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
export function inbox(state,team,joined,action){
 const pending=team&&!joined
 const mail=state.letters.map(m=>`<button class="mailitem ${m.read?'secondary':'unread'}" data-act="mail-${m.id}">
 <img src="images/collectie/${m.read?'open-brief':'uitnodiging'}.png" alt="">
 <span>${esc(m.title)}<small>${m.read?'Gelezen':'Nieuw'} · ${stamp(m.at)}</small></span></button>`).join('')
 return action('book',team?.confirmed.length===3?'✓ Missie 1 · Team compleet':'Missie 1 · Vorm je team')+(team?action('people',pending?'Wil je meedoen met '+esc(team.name)+'?':esc(team.name)+' · '+team.confirmed.length+' van 3 akkoord'):'')+
 (joined?action('team','Naar jullie teamkamer'):'')+mail+
 action('letter','De brief van het genootschap')+
 (team?.confirmed.length===3?state.missions.map(m=>action('book',esc(m.title)+(m.done.includes(team.id)?' · Klaar':''))).join(''):'')+
 action('intro','Bekijk de introfilm')
}
export function sealed(show,title,open){
 show(title,`<button class="wax" aria-label="Verbreek het lakzegel"><img src="images/collectie/uitnodiging.png" alt=""></button><p class="presswax">Tik op het lakzegel om de brief te openen.</p><p role="alert"></p>`)
 const b=document.querySelector('#inside .wax')
 b.onclick=async()=>{
  b.disabled=true
  try{await open()}catch(e){b.disabled=false;b.parentNode.querySelector('[role=alert]').textContent=e.message}
 }
}
export function openMail(show,m,action,repaint){
 sealed(show,m.title,async()=>{
  if(!m.read){await post('read',{id:m.id});m.read=true;repaint()}
  show(m.title,`<article class="story opened">${esc(m.body)}</article>`+action('post','Terug naar de brievenbus'))
 })
}
export function renderChat(messages){
 const box=document.querySelector('#conversation')
 if(!box||box.dataset.last===String(messages.at(-1)?.id||0))return
 const bottom=box.scrollTop+box.clientHeight>=box.scrollHeight-30
 box.innerHTML=messages.map(m=>`<article><small>${esc(m.alias)} · ${stamp(m.at)}</small><p>${esc(m.body)}</p></article>`).join('')||'<p>Schrijf het eerste bericht aan je team.</p>'
 box.dataset.last=messages.at(-1)?.id||0
 if(bottom)box.scrollTop=box.scrollHeight
}
export function chatRoom(show,state,team){
 show(team.name,`${state.feast?'<button data-act="portrait">Wijzig jullie teamportret</button><button data-act="feast">Receptenboek</button><button data-act="council">De Raadzaal</button>':''}<p class="muted">Je team en de beheerder kunnen deze berichten lezen. Ze worden bewaard.</p>
 <div id="conversation" role="log" aria-live="polite"></div>
 <form id="sendChat"><label>Bericht aan je team<textarea required maxlength="1000" rows="2" name="body"></textarea></label><p class="error" role="alert"></p><button>Plaats bericht</button></form>`)
 renderChat(state.chat)
 const f=document.querySelector('#sendChat')
 f.onsubmit=async e=>{
  e.preventDefault()
  const b=f.querySelector('button'),body=f.elements.body.value.trim()
  if(!body||b.disabled)return
  b.disabled=true
  try{
   await post('chat',{body,teamId:team.id})
   f.reset();f.querySelector('.error').textContent=''
   await refresh(true)
   const log=document.querySelector('#conversation')
   if(log)log.scrollTop=log.scrollHeight
  }catch(err){f.querySelector('.error').textContent=err.message}finally{b.disabled=false}
 }
}
