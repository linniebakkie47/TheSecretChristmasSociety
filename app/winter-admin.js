import {post,esc,notify} from './common.js'
import {items} from './council.js'

const date=value=>new Date(value).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam',dateStyle:'medium',timeStyle:'short'})
const options=groups=>'<option value="">Kies een team</option>'+groups.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')
const count=values=>values?.length??0

export function winterAdmin(container,admin,refresh){
 const {winter:w,teams=[],roleOptions=[],social}=admin
 if(!w){container.hidden=true;return}
 container.hidden=false
 const groups=teams.filter(t=>t.slot&&t.confirmed.length===3)
 const name=id=>id==null?'De Raad':teams.find(t=>t.id===Number(id))?.name||'Team '+id
 const progress=id=>w.progress?.[id]||{}
 const role=id=>roleOptions[w.roles?.[id]]
 const released=id=>progress(id).released||Date.now()>=w.until
 const choices=groups.filter(t=>!released(t.id))
 const delivered=w.deliveries||[],executed=w.executions||[]
 const messages=social?.messages||[]
 const assignments=w.assignments||{}
 const exchanged=w.forced||delivered.length===5
 const text=groups.map(({id,name:n})=>{
  const p=progress(id),r=role(id)
  return `<hr><strong>${esc(n)}</strong>
   <p>Receptenboek · ${count(p.earned)}/5 onderdelen · ${count(p.crumbs)}/3 ontmoetingen met Kruimel</p>
   <p>${released(id)?'Opdracht vrijgegeven':'Nog geheim'} · ${count(p.checked)}/${r?.checks?.length??'–'} taken afgevinkt</p>
   <p>${delivered.includes(id)?'✓ Pakket onder de boom':'○ Nog in te leveren'} · ${executed.includes(id)?'✓ Uitgevoerd':'○ Nog uit te voeren'}</p>`
 }).join('')
 container.innerHTML=`
 <details><summary>Receptenboek en kerstpakketten</summary>
 <p class="muted">Teamopdrachten en gesprekken blijven verborgen totdat je ze hieronder openklapt. Vernieuw voor de actuele stand.</p>
 ${text||'<p>Zodra een team compleet is, verschijnt het hier.</p>'}
 <details><summary>Geheime taakverdeling bekijken</summary>
 ${groups.map(({id,name:n})=>{
  const r=role(id)
  return `<h3>${esc(n)}</h3><p>${esc(r?.title||'Nog niet verdeeld')}</p>
   ${r?`<details><summary>Opdracht en checklist</summary><p style="white-space:pre-line">${esc(r.body)}</p>
    ${r.checks.map((label,i)=>'<p>'+(progress(id).checked?.includes(i)?'✓ ':'○ ')+esc(label)+'</p>').join('')}</details>`:''}
   ${assignments[id]!=null?'<p>Pakt het cadeau van '+esc(name(assignments[id]))+'</p>':''}`
 }).join('')}
 ${choices.length>1?`<form data-command="swap">
  <p>Alleen teams die hun opdracht nog niet hebben ontvangen kunnen ruilen.</p>
  <label>Eerste team<select name="a" required>${options(choices)}</select></label>
  <label>Tweede team<select name="b" required>${options(choices)}</select></label>
  <button>Opdrachten omwisselen</button></form>`:''}
 </details>
 ${choices.length?`<p>Automatische vrijgave · ${date(w.until)} (Nederlandse tijd)</p>
 <button data-command="release">Geef alle opdrachten nu vrij</button>`:''}
 <h3>Een team helpen</h3>
 <form data-command="gift">
  <label>Ontvanger<select name="recipient" required>${options(groups)}</select></label>
  <label>Attribuut<select name="item" required>${Object.entries(items).map(([k,label])=>`<option value="${k}">${esc(label)}</option>`).join('')}</select></label>
  <button>Geef namens de Raad</button>
 </form>
 <h3>Op locatie</h3>
 <p>${delivered.length}/5 pakketten onder de boom · ${executed.length}/5 opdrachten uitgevoerd</p>
 ${!w.exchangeOpen?'<p>Start dit pas op locatie. Teams kunnen dan pakketten inleveren.</p><button data-command="start">Inleveren starten</button>':
 exchanged?'<p>De verwisseling is gestart. Na vijf uitvoeringen komt de finale vrij.</p>':
 '<p>De cadeauverwisseling start vanzelf zodra alle vijf pakketten onder de boom liggen.</p><button class="secondary" data-command="force">Noodoptie · cadeaus nu verdelen</button>'}
 <details><summary>Privégesprekken en cadeaus bekijken (${messages.length})</summary>
 ${[...messages].reverse().map(m=>`<hr><strong>${esc(name(m.from))} → ${esc(name(m.to))}</strong>
 <p>${date(m.at)}</p>${m.item?'<p>🎁 '+esc(items[m.item]||'Cadeau')+'</p>':''}<p style="white-space:pre-wrap">${esc(m.body||'')}</p>`).join('')||'<p>Nog geen berichten.</p>'}
 </details>
 </details>`
 let busy=false
 for(const el of container.querySelectorAll('[data-command]')){
  const kind=el.dataset.command
  const error=document.createElement('p')
  error.className='error'
  error.setAttribute('role','alert')
  el.after(error)
  const button=el.elements?el.querySelector('button'):el
  el.addEventListener(el.elements?'submit':'click',async e=>{
   e.preventDefault()
   if(busy)return
   error.textContent=''
   let question={
    release:'Alle teams nu hun geheime opdracht geven? Je kunt deze daarna niet meer omwisselen.',
    start:'Zijn de teams op locatie? Inleveren van kerstpakketten nu starten?',
    force:'Zijn alle vijf de pakketten fysiek aanwezig? De verdeling nu onthullen, ook al ontbreken er inleverbevestigingen?'
   }[kind]
   let data={kind}
   if(kind==='gift'){
    data={to:Number(el.elements.recipient.value),item:el.elements.item.value}
    question=items[data.item]+' aan '+name(data.to)+' geven?'
   }
   if(kind==='swap'){
    data.a=Number(el.elements.a.value)
    data.b=Number(el.elements.b.value)
    if(data.a===data.b){error.textContent='Kies twee verschillende teams.';return}
    question='Geheime opdrachten van '+name(data.a)+' en '+name(data.b)+' ruilen?'
   }
   if(!confirm(question))return
   busy=button.disabled=true
   try{
    await post(kind==='gift'?'admin-gift':'winter-admin',data)
    button.disabled=true
    notify(kind==='gift'?'Cadeau gegeven.':'Wijziging bewaard.')
   }catch(err){
    error.textContent=err.message
    busy=button.disabled=false
    return
   }
   try{await refresh()}catch{error.textContent='Wijziging bewaard. Vernieuw het overzicht.'}
  })
 }
}
