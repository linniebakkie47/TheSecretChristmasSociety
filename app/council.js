import {post,refresh,esc,notify} from './common.js'
import {compress} from './player.js'

const animals=['Rendier','Bosuil','Poolvos','IJsbeer','Peperkoekman']
const hats=['monocle','kerstmuts','kroon']
const fur=['#b57746','#875635','#d7662b','#fcf0d7','#ba672f']
const mirror=path=>path+'<g transform="translate(100 0) scale(-1 1)">'+path+'</g>'
const faces=[
 mirror('<path d="M37 45Q14 44 14 29Q33 28 37 45"/><path d="M40 38L29 20L30 9M30 22L20 18L17 11" fill="none" stroke="#f8d48d" stroke-width="4"/>')+'<ellipse cx="50" cy="56" rx="24" ry="29"/><ellipse fill="#ffdfa6" cx="50" cy="69" rx="17" ry="13"/>',
 '<path d="M20 22L39 32Q50 29 61 32L80 22L78 62Q50 103 22 62Z"/>'+mirror('<circle cx="37" cy="54" r="16" fill="#eac690"/><circle cx="37" cy="54" r="11" fill="#ffdd78"/>'),
 '<path d="M16 19L40 34H60L84 19L79 48L85 59L50 84L15 59L21 48Z"/>'+mirror('<path d="M22 30L34 38L24 45Z" fill="#491c14"/><path d="M16 59Q39 53 50 72V84Z" fill="#fff1cd"/>'),
 mirror('<circle cx="27" cy="39" r="11"/><circle cx="27" cy="39" r="6" fill="#e4b390"/>')+'<circle cx="50" cy="56" r="29"/><ellipse cx="50" cy="69" rx="16" ry="13" fill="#e1c591"/>',
 '<circle cx="50" cy="55" r="32"/><circle cx="50" cy="55" r="29" stroke="#fff1cd" stroke-width="3" stroke-dasharray="4 2" fill="none"/>'+mirror('<circle cx="31" cy="61" r="4" fill="#cf2030"/>')
]
const accessories=[
 '<circle cx="63" cy="54" r="10" stroke="#ffdc71" fill="#fff3" stroke-width="2"/><path d="M72 59Q85 81 70 87" stroke="#ffdc71" fill="none"/>',
 '<path d="M22 37Q51 -14 84 32Q71 24 74 34Z" fill="#ae2330"/><path d="M24 39Q47 27 75 37" stroke="#fff2d6" stroke-width="9"/><circle cx="85" cy="32" r="7" fill="#fff2d6"/>',
 '<path d="M31 36L25 13L40 22L50 8L60 22L75 13L69 36Z" fill="#f3bd56" stroke="#ffe8aa" stroke-width="2"/><path d="M50 17L55 24L50 31L45 24Z" fill="#882736"/>'
]
function crest(i){
 const a=i%5,h=Math.floor(i/5)
 return `<svg viewBox="0 0 100 100" aria-hidden="true" style="background:${['#174738','#621e2b','#163047'][h]}">
 <path fill="#fbe09b" d="M9 49l2 5 5 2-5 2-2 5-2-5-5-2 5-2zm79-18 2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>
 <path fill="#43232a" d="M12 100Q50 54 88 100Z"/><g fill="${fur[a]}">${faces[a]}</g>
 ${mirror('<circle cx="37" cy="54" r="4.3" fill="#28150e"/><circle cx="38" cy="53" r="1.5" fill="#fff"/>')}
 ${a===4?'<path d="M37 66Q50 79 63 66" fill="none" stroke="white" stroke-width="3"/>':a===1?'<path d="M44 62H56L50 71Z" fill="#eca230"/>':'<ellipse cx="50" cy="68" rx="7" ry="5" fill="'+(a===0?'#ab1725':'#261916')+'"/>'}
 ${accessories[h]}<path d="M50 86L35 80V94L50 89L65 94V80Z" fill="#c33832" stroke="#efb760"/><circle cx="50" cy="87" r="4" fill="#f6ca7e"/></svg>`
}

export function portrait(team){
 const i=Number.isInteger(team?.portrait)&&team.portrait>=0&&team.portrait<15?team.portrait:0
 const photo=team?.photo?.startsWith('data:image/jpeg;base64,')?team.photo:''
 return '<span class="councilPortrait">'+(photo?'<img alt="" src="'+esc(photo)+'">':crest(i))+'</span>'
}

export const items={
 key:'🔑 Gouden sleutel',cookie:'🍪 Peperkoekster',candle:'🕯️ Eeuwige kaars',ribbon:'🎀 Rood lint',
 bell:'🔔 Kerstbel',compass:'🧭 Winterkompas',pine:'🌲 Dennenappel',snow:'❄️ IJskristal',feather:'🪶 Veer',gift:'🎁 Cadeau'
}
const count=(t,k)=>t.items?.[k]||0
const stock=t=>Object.keys(items).filter(k=>count(t,k)>0).map(k=>items[k]+' × '+count(t,k)).join(' · ')||'Nog geen attributen'
const progressText=(done,total)=>total?done+' van '+total+' missies voltooid':'Nog geen missies vrijgegeven'
const bar=(done,total)=>'<span class="meterBar" aria-hidden="true"><span style="width:'+(total?Math.min(100,100*done/total):0)+'%"></span></span>'
function teamMeter(t){
 const done=t.done||0,total=t.total||0
 return '<span class="northMeter" role="img" aria-label="Noordpoolmeter · '+progressText(done,total)+'">'+bar(done,total)+'<span class="meterCount">'+(total?done+'/'+total:'Nog geen missies')+'</span></span>'
}
function groupMeter(s){
 const teams=s.social?.teams||[]
 const done=teams.reduce((n,t)=>n+(t.done||0),0),total=teams.reduce((n,t)=>n+(t.total||0),0)
 const role=total?'role="progressbar" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+done+'" aria-valuetext="'+progressText(done,total)+'" aria-label="Noordpoolmeter van alle teams samen"':
  'role="img" aria-label="Noordpoolmeter van alle teams samen · '+progressText(0,0)+'"'
 return '<div class="northMeter groupMeter" '+role+'><span class="meterCount">Noordpoolmeter · '+(total?'Samen '+done+'/'+total:'Nog geen missies')+'</span>'+bar(done,total)+'</div>'
}
function banner(t){
 return `<span class="crestMeter">${portrait(t)}${teamMeter(t)}</span><span><strong>${esc(t.name)}</strong>
 <small class="${t.online?'present':''}">${t.online?'● Aanwezig':'○ Afwezig'}</small>
 ${t.motto?'<em>“'+esc(t.motto)+'”</em>':''}</span>`
}
const own=s=>s.social?.teams.find(t=>t.id===s.me.teamId)
const date=at=>new Date(at).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})

export function updateCouncil(s){
 const root=document.querySelector('#council')
 if(root?.closest('dialog')?.open)root.update?.(s)
}
export function council(show,s,action,open,mode){
 const me=own(s)
 if(!me)return show('De Raadzaal','<p>Je hebt een bevestigd team nodig om de Raadzaal te betreden.</p>'+action('people','Naar mijn team'))
 const back=action('council','Terug naar de Raadzaal')
 const section=(title,body)=>{
  show(title,'<div id="council">'+body+'</div>')
  return document.querySelector('#council')
 }
 if(mode.startsWith('meet-')){
  const target=s.social.teams.find(t=>t.id===Number(mode.slice(5)))
  if(target)return conversation(section,s,target,back,action)
 }
 if(mode==='portrait')return edit(section,me,back,open)
 const root=section('De Raadzaal',`
 <p>Kies een team voor een privégesprek of stuur een kerstcadeautje. Jullie schrijven namens het team. Houd jullie namen geheim.</p>
 <div class="allTeams"></div>
 <div class="deliveries"></div>
 <div class="delegates"></div>
 <button class="secondary" data-act="portrait">Wijzig jullie teamportret</button>
 ${action('feast','Het receptenboek')}${action('team','Naar onze teamkamer')}`)
 let latest=s,prev='',prevMeter='',lastGift=''
 const parcels=root.querySelector('.deliveries')
 const parcelKey='raadzaal-cadeau-'+s.me.id+'-'+me.id
 let seen=0
 try{seen=Number(localStorage.getItem(parcelKey)||0)}catch{}
 const unpack=()=>{
  const pending=latest.social.messages.filter(m=>m.item&&m.to===me.id&&m.at>seen)
  const gift=pending[0]
  if(!gift){parcels.innerHTML='';return}
  const giver=latest.social.teams.find(t=>t.id===gift.from)?.name||'de Raad'
  parcels.innerHTML='<button class="parcelSeal">🎁 Pak uit · Van '+esc(giver)+'</button>'
  parcels.querySelector('button').onclick=()=>{
   seen=gift.at
   try{localStorage.setItem(parcelKey,String(seen))}catch{}
   parcels.innerHTML='<div class="parcelReveal scs-brief"><div>✦</div><h3>'+esc(items[gift.item])+'</h3><p>'+esc(gift.body||'Een verrassing van '+giver+'!')+'</p><p>Toegevoegd aan jullie verzameling.</p><button>'+(pending.length>1?'Volgend cadeau':'Verder')+'</button></div>'
   parcels.querySelector('button').onclick=unpack
  }
 }

 const list=root.querySelector('.delegates')
 root.update=state=>{
  if(own(state)?.id!==me.id)return
  latest=state
  const newest=state.social.messages.filter(m=>m.item&&m.to===me.id).at(-1)
  if(newest&&newest.at!==lastGift){lastGift=newest.at;unpack()}
  const together=groupMeter(state)
  if(prevMeter!==together)root.querySelector('.allTeams').innerHTML=prevMeter=together
  const html=state.social.teams.map(t=>{
   const self=t.id===me.id
   const last=state.social.messages.filter(m=>m.from===t.id||m.to===t.id).at(-1)
   return `<button class="delegate" data-delegate="${t.id}">
    ${banner(t)}<small class="delegateStatus">${self?'Jullie team · Bekijk de vitrinekast':last?(last.from===t.id?'✉ Ontvangen':'Verstuurd')+' · '+date(last.at):'Schrijf een brief of geef een cadeau'}</small>
   </button>`
  }).join('')
  if(prev!==html){
   const focus=document.activeElement?.dataset.delegate
   list.innerHTML=prev=html
   if(focus)list.querySelector('[data-delegate="'+focus+'"]')?.focus({preventScroll:true})
  }
 }
 list.onclick=e=>{
  const id=Number(e.target.closest('[data-delegate]')?.dataset.delegate)
  const t=latest.social.teams.find(x=>x.id===id)
  if(t)conversation(section,latest,t,back,action)
 }
 root.update(s)
}
function conversation(section,s,t,back,action){
 const mine=own(s)
 const self=mine.id===t.id
 const half=s.social.answerForId===t.id?s.social.phraseAnswer:s.social.partnerId===t.id?mine.phrase:''
 const root=section(t.name,`<div class="delegate"></div><p class="treasury"></p>
 ${half?'<p class="muted">Jullie halve kerstspreuk · '+esc(half)+'</p>':''}
 ${self?action('portrait','Wijzig teamportret en motto')+action('book','Naar het missieboek'):`
 <p class="muted">Alleen jullie twee teams en de beheerder kunnen dit gesprek lezen.</p>
 <div class="whispers" role="log" aria-live="polite"></div>
 <form><label>Jullie brief<textarea name="letter" rows="2" maxlength="600" placeholder="Schrijf namens jullie team…"></textarea></label>
 <label>Bijsluiten<select name="gift"></select></label>
 <p class="muted">Geef een extra exemplaar of deel een rood lint. Een cadeau verhuist naar de vitrinekast van het andere team.</p>
 <small role="alert"></small><button>Brief versturen</button></form>`}
 ${back}`)
 const f=root.querySelector('form')
 const box=root.querySelector('.whispers')
 let old='',options='',head=''
 root.update=state=>{
  const sender=own(state),team=state.social?.teams.find(x=>x.id===t.id)
  if(!team||sender?.id!==mine.id)return
  const title=banner(team)
  if(title!==head)root.querySelector('.delegate').innerHTML=head=title
  root.querySelector('.treasury').textContent='Vitrinekast · '+stock(team)
  if(self)return
  const messages=state.social.messages.filter(m=>m.from===t.id&&m.to===sender.id||m.to===t.id&&m.from===sender.id)
  const key=messages.length+'-'+messages.at(-1)?.at
  if(old!==key){
   const atEnd=box.scrollTop+box.clientHeight>=box.scrollHeight-30
   box.innerHTML=messages.map(m=>`<article class="${m.from===sender.id?'ours':''}"><small>${m.from===sender.id?'Jullie':esc(team.name)} · ${date(m.at)}</small>
    ${m.item?'<strong>🎁 '+esc(items[m.item]||'Cadeau')+'</strong>':''}<p>${esc(m.body||'')}</p></article>`).join('')||'<p>Nog geen brieven. Wie stuurt de eerste?</p>'
   if(atEnd||!old)box.scrollTop=box.scrollHeight
   old=key
  }
  const eligible=Object.keys(items).filter(k=>count(sender,k)>(k==='ribbon'&&!state.social.receivedRibbon?0:1))
  const html='<option value="">Alleen een brief</option>'+eligible.map(k=>'<option value="'+k+'">'+items[k]+' ('+count(sender,k)+')</option>').join('')
  if(options!==html){
   const field=f.elements.gift,last=field.value
   field.innerHTML=options=html
   if(eligible.includes(last))field.value=last
   else if(last)f.querySelector('[role=alert]').textContent='De voorraad is veranderd. Kies opnieuw.'
   field.onchange()
  }
 }
 if(f){
  const button=f.querySelector('button'),error=f.querySelector('[role=alert]')
  const {gift,letter}=f.elements
  gift.onchange=()=>{
   button.textContent=gift.value?'Cadeau versturen':'Brief versturen'
   letter.required=!gift.value
  }
  f.onsubmit=async e=>{
   e.preventDefault()
   if(button.disabled)return
   const item=gift.value,body=letter.value.trim()
   if(!item&&!body){error.textContent='Schrijf eerst een bericht.';return}
   if(item&&!confirm(items[item]+' geven aan '+t.name+'?'))return
   button.disabled=letter.disabled=gift.disabled=true
   error.textContent=''
   try{
    await post(item?'team-gift':'team-dm',{from:mine.id,to:t.id,body,item})
    f.reset()
    gift.onchange()
    notify(item?'Cadeau verzonden!':'Brief verzonden!')
    await refresh(true)
    box.scrollTop=box.scrollHeight
   }catch(err){error.textContent=err.message}
   finally{button.disabled=letter.disabled=gift.disabled=false}
  }
 }
 root.update(s)
}
function edit(section,team,back,open){
 const root=section('Jullie teamportret',`<form>
  <div class="crestPreview">${portrait(team)}</div>
  <p>Alle teams zien dit portret en jullie motto. Kies een wapen of fotografeer een voorwerp. Houd gezichten en namen geheim.</p>
  <div class="crestChoices">${Array.from({length:15},(_,i)=>`<button type="button" aria-label="${animals[i%5]} met ${hats[Math.floor(i/5)]}" data-crest="${i}">${portrait({portrait:i})}</button>`).join('')}</div>
  <label>Of kies een foto<input type="file" accept="image/*" name="picture"></label>
  <label>Teammotto<input maxlength="90" value="${esc(team.motto||'')}" name="motto"></label>
  <small role="alert"></small><button type="submit">Teamportret bewaren</button>
 </form>${back}`)
 const f=root.querySelector('form'),file=f.elements.picture
 const submit=f.querySelector('[type=submit]'),error=f.querySelector('[role=alert]')
 const choices=f.querySelectorAll('[data-crest]')
 let image=team.photo||'',index=team.portrait??0
 function preview(){
  root.querySelector('.crestPreview').innerHTML=portrait({portrait:index,photo:image})
  for(const b of choices)b.setAttribute('aria-pressed',String(!image&&Number(b.dataset.crest)===index))
 }
 function lock(value){
  submit.disabled=file.disabled=f.elements.motto.disabled=value
  for(const b of choices)b.disabled=value
 }
 choices.forEach(b=>b.onclick=()=>{
  index=Number(b.dataset.crest)
  file.value=image=error.textContent=''
  preview()
 })
 preview()
 file.onchange=async()=>{
  if(!file.files[0])return
  lock(true)
  error.textContent=''
  try{image=await compress(file.files[0]);preview()}
  catch{file.value='';error.textContent='Deze foto lukt niet. Kies een andere afbeelding.'}
  finally{lock(false)}
 }
 f.onsubmit=async e=>{
  e.preventDefault()
  if(submit.disabled)return
  lock(true)
  try{
   await post('team-portrait',{from:team.id,portrait:index,photo:image,motto:f.elements.motto.value.trim()})
   await refresh(true)
   if(root.isConnected&&root.closest('dialog')?.open)open('council')
   notify('Jullie teamportret is bewaard.')
  }catch(err){error.textContent=err.message}finally{lock(false)}
 }
}

export function delegates(s){
 return groupMeter(s)+(s.social?.teams||[]).map((t,i)=>{
  const coat=['#802037','#10544a','#413971','#834e1e','#264f78'][i]
  const hasMail=s.social.messages.some(m=>m.from===t.id&&m.to===s.me.teamId)
  return `<button class="hot envoy" data-u="${.01+i*.12}" data-v=".54" data-act="meet-${t.id}" aria-label="${esc(t.name)} · ${t.online?'Online':'Offline'} · Noordpoolmeter ${progressText(t.done||0,t.total||0)}">
  <svg class="cloak" viewBox="0 0 100 146" aria-hidden="true">
   <ellipse cx="50" cy="139" rx="49" ry="6" fill="#100905" opacity=".7"/>
   <path d="M22 135v-15h20v18H15q0-5 7-6M78 135v-15H58v18h27q0-5-7-6" fill="#211614" stroke="#be8e46"/>
   <path d="M20 50Q11 4 50 2Q89 4 80 50L99 126Q50 143 1 126Z" fill="${coat}" stroke="#d7a555" stroke-width="2"/>
   <path d="M33 59L15 124L42 130L50 64L58 130L85 124L67 59" fill="#000" opacity=".32"/>
   <path d="M16 53Q50 82 84 53" stroke="#f6e1ba" stroke-width="8" fill="none"/>
   <path d="M50 68V130M4 121Q50 137 96 121" fill="none" stroke="#f6bd60" stroke-width="2"/>
   <path d="M50 60l7 10-7 11-7-11Z" fill="#ffdb7e"/>
  </svg>${portrait(t)}<b>${esc(t.name)}<small class="${t.online?'present':''}">${t.online?'● Online':'○ Offline'}${t.id===s.me.teamId?' · Jullie':hasMail?' · ✉':''}</small>${teamMeter(t)}</b></button>`
 }).join('')
}
