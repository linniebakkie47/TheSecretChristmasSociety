import {api,post,esc,notify} from './common.js'

function localTime(at){
 const d=new Date(at)
 return new Date(at-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
export async function dashboard(view,s,invite=null,tab='people'){
 const {players,missions}=await api('admin')
 const open=key=>tab===key?'open':''
 const names=id=>players.find(p=>p.id===id)?.name
 const released=missions.filter(m=>m.at<=Date.now())
 view.innerHTML=`
 <h1>Commandocentrum</h1>
 <p>${players.length} van 15 spelers · ${s.teams.filter(t=>t.confirmed.length===3).length} van 5 teams compleet</p>
 <details ${open('people')}><summary>Spelers en codes</summary>
 ${invite?`<div class="invite"><h3>Code voor ${esc(invite.name)}</h3><code>${esc(invite.code)}</code>
 <p>Bewaar deze code nu. Hij wordt maar één keer getoond.</p>
 <textarea readonly aria-label="Uitnodiging">Beste ${esc(invite.name)}, je wordt verdacht van een kerstblunder. Meld je bij The Secret Christmas Society met je persoonlijke code ${esc(invite.code)}. Houd deze geheim. We testen nu alleen op Linda’s Mac.</textarea>
 <button id="copy">Kopieer uitnodiging</button>${navigator.share?'<button id="share" class="secondary">Delen via…</button>':''}</div>`:''}
 ${players.length<15?`<form id="add"><label>Naam nieuwe speler<input name="person" required maxlength="80" autocomplete="off"></label><button>Voeg toe en maak code</button></form>`:''}
 <p class="muted">Alleen lokaal. Een uitnodiging delen opent geen toegang vanaf een andere telefoon.</p>
 ${players.map(p=>`<hr><div class="row"><strong>${esc(p.name)}<br><small>${esc(p.alias||'Nog geen profiel')}</small></strong>${p.id===s.me.id?'<span>Jij · beheer</span>':`<button class="secondary" data-reset="${p.id}">Nieuwe code</button>`}</div>`).join('')}
 </details>
 <details><summary>Teamvoortgang</summary>
 ${s.teams.map(t=>`<h3>${esc(t.name)}</h3><p>${esc(t.members.map(names).join(' · '))}</p><p>${t.confirmed.length}/3 akkoord · ${released.filter(m=>m.done.includes(t.id)).length}/${released.length} missies voltooid</p>
 ${released.map(m=>`<p>${m.done.includes(t.id)?'✓ Klaar':'○ Open'} · ${esc(m.title)}</p>`).join('')}<hr>`).join('')||'<p>Er zijn nog geen trio’s voorgesteld.</p>'}
 <p>Vrije spelers · ${esc(players.filter(p=>!p.teamId).map(p=>p.name).join(', ')||'Geen')}</p></details>
 <details ${open('program')}><summary>Missieprogramma</summary>
 <p>Vrijgave volgens de klok van je Mac (${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}). Een tijd in het verleden opent de missie meteen voor alle complete teams.</p>
 ${missions.map(m=>`<hr><b>${esc(m.title)}</b><p>${new Date(m.at).toLocaleString('nl-NL')} · ${m.at<=Date.now()?'Vrijgegeven':'Gepland'}</p><button class="secondary" data-edit="${m.id}">Bewerken</button>`).join('')}
 <form id="mission"><h3>Nieuwe missie</h3><label>Titel<input name="heading" required maxlength="150"></label>
 <label>Opdracht<textarea name="body" required rows="5" maxlength="10000"></textarea></label>
 <label>Startmoment<input name="moment" type="datetime-local" required value="${localTime(Date.now()+3600000)}"></label>
 <button>Missie opslaan</button><button type="reset" class="secondary">Formulier wissen</button></form></details>`
 function run(el,fn){return async e=>{
  e.preventDefault();if(el.disabled)return;el.disabled=true
  try{await fn()}catch(err){notify(err.message)}finally{el.disabled=false}
 }}
 const q=sel=>view.querySelector(sel)
 const add=q('#add')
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
 const f=q('#mission'),fields=f.elements
 let editing
 view.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{
  const m=missions.find(x=>x.id===Number(b.dataset.edit))
  editing=m.id;fields.heading.value=m.title;fields.body.value=m.body;fields.moment.value=localTime(m.at)
  f.querySelector('h3').textContent='Missie bewerken';fields.heading.focus()
 })
 f.onreset=()=>{editing=undefined;f.querySelector('h3').textContent='Nieuwe missie'}
 f.onsubmit=run(f.querySelector('button'),async()=>{
  await post('mission',{id:editing,title:fields.heading.value,body:fields.body.value,at:new Date(fields.moment.value).getTime()})
  await dashboard(view,s,null,'program');notify('Programma opgeslagen')
 })
}
