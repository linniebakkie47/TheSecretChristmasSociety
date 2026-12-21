import {post,esc,api} from './common.js'

export function openingMission(s,team){
 const count=team?.confirmed.length??1
 const ready=count===3
 const invited=team&&!team.confirmed.includes(s.me.id)
 const message=ready?'Drie speurders, één team! In jullie teamkamer kunnen jullie overleggen.':invited?'Je hebt een uitnodiging van '+esc(team.name)+'. Kies of je mee wilt doen.':team?.members.length===3?'Alle uitnodigingen zijn verstuurd. Jullie team is compleet zodra iedereen bevestigt.':team?'Nodig nog een online speler uit. Alle drie de teamleden moeten akkoord zijn.':'Zoek twee teamleden. Tik op een online portret in het gastenboek, verzin een teamnaam en nodig de ander uit. Nog niemand online? Schrijf alvast een kerstgroet.'
 return `<section class="card openingTask"><div class="kicker">Missie 1 · ${ready?'Geslaagd':'Nu beschikbaar'}</div>
 <p class="story">De komende dagen heeft elk van de vijf teams een taak. Deel jullie aanwijzingen en vind op Tweede Kerstdag samen de drie stukken van de Noordster. Pas als ze weer heel is, kan het feest beginnen.</p>
 <h3>Vind je twee teamleden</h3>
 <p>${message}</p><p><strong>${count} van 3 bevestigd</strong>${team?' · '+esc(team.name):''}</p>
 <button data-act="${ready?'team':'people'}">${ready?'Naar onze teamkamer':invited?'Bekijk de uitnodiging':'Open het gastenboek'}</button>
 ${!ready?'<button class="secondary" data-act="greetings">Schrijf een kerstgroet</button>':''}
 <p>Wat gebeurde er vannacht? Zoek de gouden vonk bij de verrekijker in de Kaartenkamer.</p>
 <button class="secondary" data-act="kaart">Naar de Kaartenkamer</button>
 ${!ready&&!s.subscribed?'<button class="secondary" data-act="bell">🔔 Kerstbel en installatie</button>':''}</section>`
}

export function guestbook(show,s){
 show('Kerstgroeten',`<form id="guestNote"><label>Schrijf in het gastenboek<textarea required maxlength="400" rows="3" placeholder="Een kerstgroet van ons team…"></textarea></label>
 <small>${s.masked?'Je schrijft namens je team. Gebruik geen persoonsnamen.':'Alle spelers kunnen je groet zien.'}</small>
 <p class="error" role="alert"></p><button>Plaats mijn groet</button></form>
 <button class="secondary" data-act="people">Terug naar de spelers</button><section id="notes" aria-live="polite"></section>`)
 const form=document.querySelector('#guestNote'),input=form.querySelector('textarea'),error=form.querySelector('.error')
 const button=form.querySelector('button')
 form.onsubmit=async e=>{
  e.preventDefault()
  const body=input.value.trim()
  if(!body){error.textContent='Schrijf eerst een groet.';return}
  button.disabled=input.disabled=true
  try{
   await post('guestbook',{body})
   input.value='';error.textContent=''
   const fresh=await api('state')
   s.notes=fresh.notes
   if(form.isConnected)renderNotes(s)
  }catch(err){error.textContent=err.message}finally{button.disabled=input.disabled=false}
 }
 renderNotes(s)
}

export function renderNotes(s){
 const box=document.querySelector('#notes')
 if(!box)return
 const notes=s.notes||[]
 const version=notes.map(n=>n.id).join(',')
 if(box.dataset.version===version)return
 box.dataset.version=version
 box.innerHTML=notes.map(n=>`<article><strong>${esc(n.alias)}</strong><small>${new Date(n.at).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small>
 <p>${esc(n.body)}</p>${s.me.admin||n.author===s.me.id?`<button class="secondary" data-remove="${n.id}">Groet verwijderen</button>`:''}</article>`).join('')||'<p>Schrijf de eerste groet in het gastenboek.</p>'
 box.querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{
  if(!confirm('Deze groet voor iedereen verwijderen?'))return
  b.disabled=true
  try{
   const id=Number(b.dataset.remove)
   await post('remove-note',{id})
   s.notes=notes.filter(n=>n.id!==id)
   if(b.isConnected)renderNotes(s)
  }catch(err){b.disabled=false;const error=document.querySelector('#guestNote .error');if(error)error.textContent=err.message}
 })
}
