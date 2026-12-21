import {esc,post,notify,api} from './common.js'

const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone
const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
const supported='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window
const reg='serviceWorker' in navigator?navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).catch(()=>null):Promise.resolve(null)
let promptInstall
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e})
export function installHelp(){
 const ios='<details '+(apple?'open':'')+'><summary>iPhone en iPad</summary><ol><li>Open bakkie.space in Safari (iOS 16.4 of hoger).</li><li>Tik op Delen, eventueel via de drie puntjes. Kies ‘Zet op beginscherm’.</li><li>Zet ‘Open als webapp’ aan als je die optie ziet en tik op Voeg toe.</li></ol></details>'
 const android='<details '+(!apple?'open':'')+'><summary>Android</summary><ol><li>Open bakkie.space in Chrome.</li><li>Tik op ⋮ en kies ‘Toevoegen aan startscherm’ of ‘App installeren’.</li><li>Kies Installeren en bevestig.</li></ol></details>'
 return standalone?'<p>✦ Je hebt de app vanaf het beginscherm geopend.</p>':
 `<div class="installGuide"><h3>De Noordster op je telefoon</h3><p>Bewaar je persoonlijke code. Open de link buiten WhatsApp in je eigen browser.</p>${apple?ios+android:android+ios}
 <p>Open het sterretje op je beginscherm. Log in en kies ☰ → Kerstbel → Kerstbel aanzetten. Tik op Sta toe.</p>
 <button type="button" class="secondary" data-install hidden>App installeren</button></div>`
}
export function bindInstall(){
 const b=document.querySelector('[data-install]')
 if(!b)return
 b.hidden=!promptInstall
 b.onclick=async()=>{if(promptInstall){await promptInstall.prompt();promptInstall=null;b.hidden=true}}
}
window.addEventListener('beforeinstallprompt',()=>queueMicrotask(bindInstall))
export function settings(show,state){
 const enabled=state.subscribed&&supported&&Notification.permission==='granted'
 const hint=!state.pushKey?'De kerstbel werkt op bakkie.space.':apple&&!standalone?'Open de geïnstalleerde webapp om de kerstbel aan te zetten.':!supported?'Deze browser ondersteunt geen pushmeldingen. Gebruik het activiteitenbord.':Notification.permission==='denied'?'Meldingen zijn geblokkeerd. Sta ze toe in de instellingen van je telefoon of browser en open de app opnieuw.':''
 show('🔔 Kerstbel',`<p>Ontvang een seintje over nieuwe missies, schilderijen, post, uitnodigingen en teamnieuws. De kerstbel is vrijwillig. Je kunt altijd het activiteitenbord lezen.</p>
 ${hint?'<p>'+hint+'</p>':'<button id="toggleBell">'+(enabled?'Kerstbel uitzetten':'Kerstbel aanzetten')+'</button>'}
 <p id="bellStatus" role="status">${enabled?'De kerstbel staat aan op dit apparaat.':''}</p>
 <button class="secondary" data-act="board">Activiteitenbord</button>${installHelp()}`)
 bindInstall()
 const b=document.querySelector('#toggleBell'),status=document.querySelector('#bellStatus')
 if(!b)return
 b.onclick=async()=>{
  b.disabled=true
  try{
   if(!enabled&&await Notification.requestPermission()!=='granted')throw Error('Geen toestemming. Je kunt het activiteitenbord blijven gebruiken.')
   const registration=await reg
   if(!registration)throw Error('Open de app opnieuw en probeer het nog eens.')
   const manager=registration.pushManager
   let sub=await manager.getSubscription()
   if(enabled){
    await post('unsubscribe')
    if(sub)await sub.unsubscribe()
   }else{
    if(!sub)sub=await manager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(state.pushKey.replaceAll("-","+").replaceAll("_","/")+"="),c=>c.charCodeAt(0))})
    await post('subscribe',{sub:sub.toJSON()})
   }
   state.subscribed=!enabled
   settings(show,state)
   document.querySelector('#bellStatus').textContent=enabled?'De kerstbel staat uit.':'Kerstbel aan! Je krijgt binnen enkele minuten een proefmelding.'
  }catch(err){b.disabled=false;status.textContent=err.message}
 }
}
export function board(show,state){
 const events=state.activities??state.missions.flatMap(m=>[{title:m.title,body:'Missie vrijgegeven',at:m.at,action:'book'},...(m.frames||[]).map(f=>({title:state.teams.find(t=>t.id===f.team)?.name||'Team',body:'Nieuw schilderij · '+m.title,at:f.at,action:'photo-'+m.id+'-'+f.team}))]).sort((a,b)=>b.at-a.at)
 show('Activiteitenbord',`<div id="bulletin"><div class="kicker">✦ Nieuws van het genootschap ✦</div>
 <button data-act="bell" class="secondary">🔔 Kerstbel en installatie</button>
 ${state.teams.some(t=>t.slot)?`<details><summary>Teamstand · ${state.missions.length} missies vrijgegeven</summary>${state.teams.filter(t=>t.slot).map(t=>`<p>${esc(t.name)} · ${state.missions.filter(m=>m.done.includes(t.id)).length}/${state.missions.length} afgerond</p>`).join('')}<button class="secondary" data-act="gallery">Bekijk alle schilderijen</button></details>`:''}
 ${events.map(e=>`<button class="notice" data-act="${esc(e.action==='board'?'notice-'+e.id:e.action)}">
 <small>${new Date(e.at).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small>
 <strong>${esc(e.title)}</strong><span>${esc(e.body)}</span></button>`).join('')||'<p>De eerste berichten verschijnen hier zodra het avontuur begint.</p>'}
 <button class="secondary" id="boardReload">Vernieuwen</button></div>`)
 document.querySelector('#boardReload').onclick=async()=>{
  try{const fresh=await api('state');if(document.querySelector('#bulletin')){Object.assign(state,fresh);board(show,state)}}catch(err){notify(err.message)}
 }
}
