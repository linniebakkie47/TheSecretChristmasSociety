import {winterAdmin} from './winter-admin.js'
import {printStar} from './northstar.js'
import {ideas} from './mission-ideas.js'
import {api,post,esc,notify} from './common.js'

function localTime(at){
 const d=new Date(at)
 return new Date(at-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
export async function dashboard(view,s,invite=null,tab='people'){
 const admin=await api('admin')
 const {players,missions,questions,letters,chat,announcements,devices,bellRun}=admin
 if(admin.teams)s={...s,teams:admin.teams}
 const local=['localhost','127.0.0.1'].includes(location.hostname)
 const teams=s.teams.filter(t=>t.confirmed.length===3)
 const conversations=[...s.teams]
 for(const m of chat)if(!conversations.some(t=>t.id===m.teamId))conversations.push({id:m.teamId,name:'Archief · team '+m.teamId})
 const targets=[['all','Alle spelers'],...teams.map(t=>['team:'+t.id,'Team · '+t.name]),
   ...players.map(p=>['player:'+p.id,'Speler · '+p.name])]
 const recipient=l=>targets.find(([key])=>key===(l.scope==='all'?'all':l.scope+':'+l.target))?.[1] || 'Onbekende ontvanger'
 const date=at=>new Date(at).toLocaleString('nl-NL',{dateStyle:'medium',timeStyle:'short'})
 const zone=esc(Intl.DateTimeFormat().resolvedOptions().timeZone)
 function editor(kind){
  const letter=kind==='letter'
  return `<form id="${kind}"><h3>Nieuwe ${letter?'brief':'missie'}</h3>
   ${letter?`<label>Voor wie?<select name="recipient" required><option value="">Kies ontvanger</option>
   ${targets.map(([key,name])=>`<option value="${key}">${esc(name)}</option>`).join('')}</select></label>`:''}
   <label>Titel<input name="heading" required maxlength="150"></label>
   <label>${letter?'Brieftekst':'Opdracht'}<textarea name="body" required rows="6" maxlength="10000"></textarea></label>
   <label>${letter?'Bezorging':'Startmoment'} (${zone})<input name="moment" type="datetime-local" required value="${localTime(Date.now()+3600000)}"></label>
   ${letter?'':`<details class="prizes"><summary>Geheim na afronding · per team</summary>
   <p>Teams krijgen een vast nummer zodra ze compleet zijn. Vul per team de taak, het afgesproken thema of een aanwijzing in. Leeg laten kan ook.</p>
   <label>Coördinaten verdelen (optioneel, bijvoorbeeld 52.12345, 4.12345)<input autocomplete="off" name="coords" placeholder="Breedtegraad, lengtegraad"></label>
   <button type="button" class="secondary" data-split>Verdeel over vijf kaartstukken</button>
   ${Array.from({length:5},(_,i)=>`<label>${i+1} · ${esc(teams.find(t=>t.slot===i+1)?.name||'Nog onbekend')}<textarea name="prize" rows="3" maxlength="2000"></textarea></label>`).join('')}</details>`}
   <button type="button" class="secondary" data-preview>Voorbeeld bekijken</button>
   <article class="card" hidden></article>
   <button type="submit">${letter?'Brief':'Missie'} opslaan</button>
   <button type="reset" class="secondary">Formulier wissen</button></form>`
 }
 const open=key=>tab===key?'open':''
 const names=id=>players.find(p=>p.id===id)?.name
 const released=missions.filter(m=>m.at<=Date.now())
 view.innerHTML=`
 <h1>Commandocentrum</h1>
 <p class="muted">Bewaar één formulier tegelijk. Bij opslaan of vernieuwen vervallen andere niet-opgeslagen wijzigingen.</p>
 <p>${players.length} van 15 spelers · ${s.teams.filter(t=>t.confirmed.length===3).length} van 5 teams compleet</p>
 <details ${open('people')}><summary>Spelers en codes</summary>
 ${invite?`<div class="invite"><h3>Code voor ${esc(invite.name)}</h3><code>${esc(invite.code)}</code>
 <p>Bewaar deze code nu. Hij wordt maar één keer getoond.</p>
 <textarea readonly aria-label="Uitnodiging">Beste ${esc(invite.name)}, je bent uitgenodigd voor Operatie Noordpool. Meld je bij The Secret Christmas Society met je persoonlijke code ${esc(invite.code)}. Houd deze geheim. ${local?'Deze testcode werkt alleen op deze computer.':'Open https://bakkie.space/ in Safari of Chrome. Volg de installatiehulp en zet de kerstbel aan.'}</textarea>
 <button id="copy">Kopieer uitnodiging</button>${navigator.share?'<button id="share" class="secondary">Delen via…</button>':''}</div>`:''}
 ${players.length<15?`<form id="add"><label>Naam nieuwe speler<input name="person" required maxlength="80" autocomplete="off"></label><button>Voeg toe en maak code</button></form>`:''}
 <p class="muted">${local?'Lokale testcodes werken alleen op deze computer.':'Deel iedere uitnodiging privé met de juiste speler.'}</p>
 ${players.map(p=>`<hr><div class="row"><strong>${esc(p.name)}<br><small>${esc(p.alias||'Nog geen profiel')}</small></strong>${p.id===s.me.id?'<span>Jij · beheer</span>':`<button class="secondary" data-reset="${p.id}">Nieuwe code</button>`}</div>`).join('')}
 </details>
 <div id="winterAdmin"></div>
 <details id="teamEditor" ${open('teams')}><summary>Teams maken en indelen</summary>${roster(players,s.teams)}</details>
 <details><summary>Teamvoortgang</summary>
 ${s.teams.map(t=>`<h3>${esc(t.name)}</h3><p>${esc(t.members.map(names).join(' · '))}</p><p>${t.confirmed.length}/3 akkoord · ${released.filter(m=>m.done.includes(t.id)).length}/${released.length} missies voltooid</p>
 ${released.map(m=>`<p>${m.done.includes(t.id)?'✓ Klaar':'○ Open'} · ${esc(m.title)}</p>`).join('')}<hr>`).join('')||'<p>Er zijn nog geen trio’s voorgesteld.</p>'}
 <p>Vrije spelers · ${esc(players.filter(p=>!p.teamId).map(p=>p.name).join(', ')||'Geen')}</p></details>
 <details ${open('questions')}><summary>Kerstvragen</summary>
 <p>Alle spelers kunnen het eerste antwoord bij het portret zien. Antwoorden twee en drie blijven privé. Wijzig je een vraag, dan worden alle antwoorden op die vraag gewist.</p>
 <form id="questions">${questions.map((v,i)=>`<label>Vraag ${i+1} · ${i?'privé':'openbaar binnen de groep'}<textarea required name="question" maxlength="250">${esc(v)}</textarea></label>`).join('')}
 <button>Vragen bewaren</button></form></details>
 ${announcements?`<details ${open('bell')}><summary>🔔 Kerstbel · pushmeldingen</summary>
 <p>${devices} aangemelde apparaten · ${bellRun?'Laatste controle '+date(bellRun):'Eerste controle volgt nog'}</p>
 <p>Nieuwe missies, post, uitnodigingen, teamberichten, foto’s en het herstel van de ster geven automatisch een seintje. Een eigen bericht verschijnt ook op het activiteitenbord van de ontvangers. Zet geen codes of verrassingen op het vergrendelscherm.</p>
 <form id="announcement">
 <label>Voor wie?<select name="recipient" required><option value="">Kies ontvanger</option>
 ${targets.map(([key,name])=>`<option value="${key}">${esc(name)}</option>`).join('')}</select></label>
 <label>Titel<input name="heading" required maxlength="75"></label>
 <label>Melding<textarea name="body" rows="3" maxlength="240" required></textarea></label>
 <label>Moment (${zone})<input type="datetime-local" name="moment" value="${localTime(Date.now()+3600000)}"></label>
 <button type="submit">Inplannen</button><button type="submit" class="secondary" value="now">Nu versturen</button></form>
 <p class="muted">De kerstbel controleert elke minuut. Geaccepteerd betekent dat de pushdienst het bericht heeft aangenomen. Toestemming en telefooninstellingen bepalen of het verschijnt.</p>
 ${announcements.sort((a,b)=>b.at-a.at).map(a=>`<hr><strong>${esc(a.title)}</strong><p>${esc(a.body)}</p><p>${esc(recipient(a))} · ${date(a.at)}</p>
 ${a.at>Date.now()?`<button class="secondary" data-cancel="${a.id}">Planning annuleren</button>`:a.finished?`<p>Op het bord · ${a.accepted} geaccepteerd · ${a.failed} mislukt</p>`:'Wordt verwerkt'}`).join('')}</details>`:'<p>Pushmeldingen beheer je op bakkie.space.</p>'}
 <details ${open('letters')}><summary>Brievenbus</summary>
 <p>Je kunt een brief sturen aan iedereen, één speler of een compleet team. Een tijd in het verleden bezorgt de brief meteen. Een wijziging zet de leesstatus terug.</p>
 ${letters.map(l=>`<hr><b>${esc(l.title)}</b><p>${esc(recipient(l))} · ${date(l.at)} · ${l.at>Date.now()?'Gepland':'Bezorgd'}</p>
 <button class="secondary" data-letter="${l.id}">Brief bekijken of bewerken</button>`).join('')}
 ${editor('letter')}</details>
 <details><summary>Teamgesprekken</summary>
 <p>Gebruik Vernieuwen voor nieuwe berichten.</p>
 ${conversations.map(t=>{
   const messages=chat.filter(m=>m.teamId===t.id).sort((a,b)=>a.at-b.at)
   return `<details><summary>${esc(t.name)} · ${messages.length}</summary>
   ${messages.map(m=>`<p><b>${esc(m.alias)}</b> · ${date(m.at)}<br>${esc(m.body).replaceAll('\n','<br>')}</p>`).join('')||'Nog geen berichten.'}</details>`
 }).join('')||'<p>Nog geen gesprekken.</p>'}</details>
 <details ${open('program')}><summary>Missieprogramma</summary>
 <p>Een tijd in het verleden opent de missie meteen voor alle complete teams.</p>
 ${missions.map(m=>`<hr><b>${esc(m.title)}</b><p>${date(m.at)} · ${m.at<=Date.now()?'Vrijgegeven':'Gepland'}</p><button class="secondary" data-edit="${m.id}">Bewerken</button>${m.finale?`<button data-print="${m.id}">Noordster afdrukken</button><p>${m.repaired?'De Noordster straalt.':'Nog te herstellen'}</p>`:''}`).join('')}
 ${admin.winter?'<p>De geheime taken en het startsein voor de kerstboom staan bij Receptenboek en kerstpakketten. De finale wacht op vijf bewijsfoto’s. Druk de Noordster vooraf af en verstop de drie stukken op locatie.</p>':`<h3>Zes ideeën voor Operatie Noordpool</h3>
 <p>Open een voorbeeld om het aan te passen. Pas na opslaan staat de missie op het programma. Pas de vijf taken en het eetthema aan in de eerste missie. Verdeel bij de kompasmissie de coördinaten. Sla de finale op en druk daarna de Noordster af. Verstop de drie stukken en bedenk voor elk zoekteam een vindhint. De teams 4 en 5 zorgen voor de montage en de muziek.</p>`}
 ${(admin.winter?[]:ideas).map((m,i)=>`<button class="secondary" data-idea="${i}">${date(m.at)} · ${esc(m.title)}</button>`).join('')}
 ${editor('mission')}</details>`
 function run(el,fn){return async e=>{
  e.preventDefault();if(el.disabled)return;el.disabled=true
  try{await fn(e)}catch(err){notify(err.message)}finally{el.disabled=false}
 }}
 const q=sel=>view.querySelector(sel)
 view.querySelectorAll('[data-print]').forEach(b=>b.onclick=()=>printStar(missions.find(m=>m.id===Number(b.dataset.print)).seal))
 const announcement=q('#announcement')
 if(announcement)announcement.onsubmit=run(announcement.querySelector('button'),async e=>{
  const f=announcement.elements
  const [scope,id]=f.recipient.value.split(':')
  const now=e.submitter?.value==='now'
  const at=now?Date.now():new Date(f.moment.value).getTime()
  if(!now&&!(at>Date.now()))return notify('Kies een tijd in de toekomst.')
  const title=f.heading.value.trim(),body=f.body.value.trim()
  if(!confirm((now?'Nu versturen':'Inplannen voor '+date(at))+' · '+f.recipient.selectedOptions[0].textContent+'?\n'+title+'\n'+body))return
  await post('announcement',{scope,target:id?Number(id):null,at,title,body})
  await dashboard(view,s,null,'bell')
  notify(now?'Melding klaargezet':'Melding ingepland')
 })
 view.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=run(b,async()=>{
  if(!confirm('Geplande melding annuleren?'))return
  await post('cancel-announcement',{id:b.dataset.cancel})
  await dashboard(view,s,null,'bell')
 }))
 const add=q('#add')
 winterAdmin(q('#winterAdmin'),admin,async()=>{
  await dashboard(view,s,null,'winter')
  const box=q('#winterAdmin')
  if(box.querySelector('details'))box.querySelector('details').open=true
  box.scrollIntoView({block:'start'})
 })
 bindRoster(q('#roster'),players,s.teams,run,async()=>{
  const updated=await api('state')
  await dashboard(view,updated,null,'teams')
  q('#teamEditor').scrollIntoView({block:'start'})
  notify('Teamindeling bewaard.')
 })

 if(add)add.onsubmit=run(add.querySelector('button'),async()=>{
  const name=add.elements.person.value.trim()
  const {code}=await post('add',{name})
  await dashboard(view,s,{name,code})
 })
 view.querySelectorAll('[data-reset]').forEach(b=>b.onclick=run(b,async()=>{
  const id=Number(b.dataset.reset),name=names(id)
  if(!confirm('De oude code van '+name+' ongeldig maken en deze speler uitloggen?'))return
  const {code}=await post('reset',{id})
  await dashboard(view,s,{name,code})
 }))
 if(invite){
  const area=q('.invite textarea')
  q('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(area.value);notify('Uitnodiging gekopieerd')}catch{area.select();notify('Kopieer de geselecteerde tekst.')}}
  if(q('#share'))q('#share').onclick=()=>navigator.share({text:area.value}).catch(e=>{if(e.name!=='AbortError')notify(e.message)})
  q('.invite').scrollIntoView({block:'center'})
 }
 const questionnaire=q('#questions')
 questionnaire.onsubmit=run(questionnaire.querySelector('button'),async()=>{
  const next=new FormData(questionnaire).getAll('question').map(v=>v.trim())
  const changed=next.flatMap((v,i)=>v===questions[i]?[]:[i+1])
  if(!changed.length)return notify('Geen wijzigingen')
  if(!confirm('Alle eerdere antwoorden wissen voor de gewijzigde vragen ('+changed.join(', ')+') en de vragen opslaan?'))return
  await post('questions',{questions:next})
  questions.splice(0,questions.length,...next)
  notify('Kerstvragen opgeslagen')
 })
 function bindEditor(kind,items,selector,tabName){
  const f=q('#'+kind), fields=f.elements, preview=f.querySelector('article')
  const letter=kind==='letter', heading=f.querySelector('h3'), initial=heading.textContent
  let editing,dirty=false,compass=false,finale=false
  const prizes=[...f.querySelectorAll('[name=prize]')]
  if(!letter)f.querySelector('[data-split]').onclick=()=>{
   const values=fields.coords.value.trim().split(/[,; ]+/)
   if(values.length!==2||values.some((v,i)=>!/^[-+]?\d+\.\d{4,}$/.test(v)||Math.abs(Number(v))>(i?180:90)))return notify('Gebruik twee getallen met een punt en minstens vier decimalen.')
   if(prizes.some(p=>p.value)&&!confirm('Alle vijf onthullingen door kaartstukken vervangen?'))return
   const line=values.join(', ')
   prizes.forEach((p,i)=>p.value='Kaartstuk '+'ABCDE'[i]+' · «'+line.slice(Math.floor(line.length*i/5),Math.floor(line.length*(i+1)/5))+'»')
   fields.coords.value='';dirty=true;preview.hidden=true
  }
  function show(){
   const audience=letter?fields.recipient.selectedOptions[0].textContent:'Alle complete teams'
   preview.innerHTML=`<small>Voorbeeld · ${esc(audience)} · ${date(new Date(fields.moment.value))}</small>
    <h3>${esc(fields.heading.value)}</h3><p>${esc(fields.body.value).replaceAll('\n','<br>')}</p>`
   preview.hidden=false
  }
  f.querySelector('[data-preview]').onclick=()=>{if(f.reportValidity())show()}
  f.oninput=()=>{dirty=true;preview.hidden=true}
  function load(item){
   if(dirty&&!confirm('Huidige wijzigingen in dit formulier weggooien?'))return
   editing=item.id
   if(!letter){
    finale=!!item.finale
    compass=!!item.compass
    fields.coords.value=''
    prizes.forEach((p,i)=>p.value=item.rewards?.[i]||'')
    f.querySelector('.prizes').open=compass||prizes.some(p=>p.value)
   }
   fields.heading.value=item.title
   fields.body.value=item.body
   fields.moment.value=localTime(item.at)
   if(letter)fields.recipient.value=item.scope==='all'?'all':item.scope+':'+item.target
   heading.textContent=editing?(letter?'Brief bewerken':'Missie bewerken'):initial+' uit voorbeeld'
   dirty=false
   show()
   f.scrollIntoView({block:'start'})
  }
  view.querySelectorAll('['+selector+']').forEach(b=>b.onclick=()=>load(items.find(x=>x.id===Number(b.getAttribute(selector)))))
  if(!letter)view.querySelectorAll('[data-idea]').forEach(b=>b.onclick=()=>load(ideas[Number(b.dataset.idea)]))
  f.onreset=()=>{finale=false;compass=false;editing=undefined;heading.textContent=initial;preview.hidden=true;dirty=false}
  f.onsubmit=run(f.querySelector('[type=submit]'),async()=>{
   const data={id:editing,title:fields.heading.value.trim(),body:fields.body.value.trim(),at:new Date(fields.moment.value).getTime()}
   if(letter){
    const [scope,id]=fields.recipient.value.split(':')
    data.scope=scope
    data.target=id?Number(id):null
   }
   if(!letter){
    data.compass=compass
    data.finale=finale
    data.rewards=prizes.map(p=>p.value.trim())
    if(fields.coords.value)return notify('Verdeel eerst de coördinaten en wis daarna het invoerveld.')
    if(compass&&data.rewards.some(v=>!v))return notify('Vul voor elk team een kaartstuk in.')
   }
   if(data.at<=Date.now()&&!confirm(letter?'Deze brief nu bezorgen?':'Deze missie nu vrijgeven voor alle complete teams?'))return
   await post(kind,data)
   await dashboard(view,s,null,tabName)
   notify(letter?'Brief opgeslagen':'Programma opgeslagen')
  })
 }
 bindEditor('mission',missions,'data-edit','program')
 bindEditor('letter',letters,'data-letter','letters')
}

function roster(players,groups){
 const options=groups.map(t=>[String(t.id),t.name])
 if(groups.length<5)options.push(['new','＋ Nieuw team'])
 return `<form id="roster">
 <p>Je kunt ook offline spelers indelen. Je keuze geldt direct, zonder uitnodiging. Een open uitnodiging telt mee voor de drie plekken.</p>
 ${groups.length<5?'<label>Nieuw team maken<input name="teamName" maxlength="80" placeholder="Bijvoorbeeld De Sneeuwuilen"></label>':''}
 <div id="teamCounts" aria-live="polite"></div>
 <p class="muted">Kies per speler een team. Wil je twee spelers ruilen? Wijzig beide keuzes en bewaar ze samen.</p>
 ${players.map(p=>{
  const team=groups.find(t=>t.id===p.teamId)
  const pending=team&&!team.confirmed.includes(p.id)
  return `<label class="rosterRow"><span>${esc(p.name)}${p.alias?'<small>'+esc(p.alias)+'</small>':''}${pending?'<small>Uitgenodigd</small>':''}</span>
   <select data-member="${p.id}"><option value="">Geen team</option>${options.map(([id,n])=>`<option value="${id}" ${String(p.teamId)===id?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`
 }).join('')}
 <p class="muted">Teamgesprekken, foto's en missies blijven bij het team. Nieuwe teamleden zien ook eerdere berichten.</p>
 <p class="error" role="alert"></p><button>Teamindeling bewaren</button></form>`
}

function bindRoster(form,players,groups,run,refresh){
 const name=form.elements.teamName
 const fields=[...form.querySelectorAll('[data-member]')]
 const error=form.querySelector('.error')
 const button=form.querySelector('button')
 const label=id=>id==='new'?name.value.trim()||'Nieuw team':groups.find(t=>t.id===Number(id))?.name||'Geen team'
 function preview(){
  const ids=groups.map(t=>String(t.id))
  const title=name?.value.trim()||''
  if(name){
   for(const f of fields)f.querySelector('[value=new]').textContent='＋ '+label('new')
   if(title||fields.some(f=>f.value==='new'))ids.push('new')
  }
  let problem=''
  form.querySelector('#teamCounts').innerHTML=ids.map(id=>{
   const count=fields.filter(f=>f.value===id).length
   if(count>3)problem=label(id)+' heeft te veel spelers. Kies maximaal drie.'
   return '<p>'+esc(label(id))+' · '+count+'/3</p>'
  }).join('')
  if(!title&&ids.includes('new'))problem='Vul bovenaan een naam voor het nieuwe team in.'
  error.textContent=problem
  button.disabled=!!problem
 }
 form.oninput=preview
 preview()
 form.onsubmit=run(button,async()=>{
  const title=name?.value.trim()||''
  const lines=title?['Nieuw team · '+title]:[]
  const moves=[]
  for(const field of fields){
   const p=players.find(p=>p.id===Number(field.dataset.member))
   const from=p.teamId??null,to=field.value==='new'?'new':Number(field.value)||null
   if(from===to)continue
   const confirmed=!!groups.find(t=>t.id===from)?.confirmed.includes(p.id)
   moves.push({id:p.id,from,to,confirmed})
   lines.push(p.name+' · '+label(from)+' → '+label(to))
  }
  if(!lines.length)return notify('Er zijn geen wijzigingen.')
  if(!confirm(lines.join('\n')+'\n\nDirect toepassen? Nieuwe teamleden kunnen eerdere teamberichten lezen.'))return
  try{
   await post('admin-team',{name:title,moves})
  }catch(e){error.textContent=e.message;return}
  await refresh()
 })
}
