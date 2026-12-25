import {post,refresh,esc} from './common.js'

const roles=[
 'Zoek het stuk met de langste punt. Breng het naar de feesttafel.',
 'Zoek het stuk met de muzieknoot. Breng het naar de feesttafel.',
 'Zoek het stuk met de kerstboom. Breng het naar de feesttafel.',
 'Maak een ereplek tussen de kerstlichtjes. Leg de drie stukken aan elkaar met de langste punt omhoog en plak ze op de achterkant vast.',
 'Lees vanaf de bovenkant met de klok mee. Voer de drie zegels in en start het slotnummer zodra de Noordster straalt.'
]
const finaleVideoOk=media=>media?.videoUrl==='/api/finale-video'
const musicLink=media=>typeof media?.trackUrl==='string'&&/^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]{22}$/.test(media.trackUrl)?
 `<a class="finaleSpotify" href="${esc(media.trackUrl)}" target="_blank" rel="noopener noreferrer">♫ Speel het slotnummer <span>${esc(media.trackTitle||'Open in Spotify')}</span></a>`:''
export function finaleActions(media){
 if(!finaleVideoOk(media))return ''
 return `<section class="finaleActions"><div class="kicker">✦ Het genootschap viert kerst ✦</div><button type="button" class="finalePlay" data-act="finale-film">▷ Bekijk de finalefilm</button>${musicLink(media)}</section>`
}
export function finaleFilm(show,m,media){
 if(!m?.repaired||!finaleVideoOk(media))return false
 show('De finalefilm',`<section class="finaleMovie"><h3>De Noordster straalt</h3>
  <p>Vijf teams. Eén avontuur. Kijk samen terug op jullie kerstmissie.</p>
  <video controls playsinline muted preload="metadata" aria-label="De finalefilm van Operatie Noordpool" src="${esc(media.videoUrl)}"></video>
  <p class="muted" role="status">Tik op afspelen wanneer jullie klaar zijn.</p>
  ${musicLink(media)}
  <p class="muted">De film is stil. Zet het slotnummer eventueel op een tweede toestel of speaker, zodat de film en muziek tegelijk kunnen spelen.</p>
  <button type="button" class="secondary" data-act="repair-${m.id}">Terug naar de Noordster</button>
 </section>`)
 const movie=document.querySelector('.finaleMovie video')
 if(movie){
  const hint=movie.parentElement.querySelector('[role=status]')
  movie.onplaying=()=>{hint.textContent='Veel kijkplezier!'}
  movie.onerror=()=>{hint.textContent='Film niet geladen. Ga terug en probeer opnieuw.'}
  movie.play().catch(()=>{})
 }
 return true
}
export function starCard(m,team,media=null){
 const restored=m.repaired
 return `<section class="starcard">
 <img class="${restored?'lit':''}" src="images/collectie/noordster.png" alt="">
 <h3>${restored?'De Noordster straalt weer!':'Vijf teams · één Noordster'}</h3>
 ${restored?`<p>Drie stukken, één licht. De zoekers vonden de stukken, de bouwers voegden ze samen en de muzikanten brachten het licht terug. Geef de ster haar ereplek en hef het glas!</p><p>${m.done.length} van 5 teamportretten ingelijst</p>${finaleActions(media)}`:
 `<p><b>${esc(team.name)} · team ${team.slot}</b></p><p>${roles[team.slot-1]}</p>
 <details><summary>Alle rollen en het slotritueel</summary><ol>${roles.map(r=>'<li>'+r+'</li>').join('')}</ol>
 <p>Iedereen telt samen af. Eén telefoon is genoeg om het licht terug te brengen.</p></details>
 <button data-act="repair-${m.id}">De drie zegels invoeren</button>`}</section>`
}
export function repair(show,m){
 show('Herstel de Noordster',`<form id="repair" data-id="${m.id}"><p>Leg de stukken aan elkaar. Begin bij de langste punt en lees de cijfers met de klok mee.</p>
 <div class="seals">${['Boven','Rechts','Links'].map(name=>`<label>${name}<input required inputmode="numeric" pattern="[0-9]{3}" maxlength="3" placeholder="···"></label>`).join('')}</div>
 <p role="alert"></p><button>Laat de Noordster stralen</button></form>`)
 const f=document.querySelector('#repair')
 f.onsubmit=async e=>{
  e.preventDefault()
  const b=f.querySelector('button')
  b.disabled=true
  try{
   await post('repair',{id:m.id,seal:[...f.querySelectorAll('input')].map(i=>i.value).join('')})
   await refresh()
   document.dispatchEvent(new CustomEvent('star-lit',{detail:m.id}))
  }catch(err){b.disabled=false;f.querySelector('[role=alert]').textContent=err.message}
 }
}

export function printStar(seal){
 if(!/^[0-9]{9}$/.test(seal))return
 const pt=i=>{
  const angle=i*Math.PI/8,r=i%2?108:i===0?292:238
  return [300+r*Math.sin(angle),300-r*Math.cos(angle)]
 }
 const outline=Array.from({length:16},(_,i)=>pt(i).join(',')).join(' ')
 const cuts=[3,9,13].map(i=>`<path d="M300 300 L${pt(i).join(' ')}" stroke="#48270e" stroke-width="2" stroke-dasharray="6 4"/>`).join('')
 const page=document.createElement('section')
 page.id='starPrint'
 page.innerHTML=`<h1>Operatie Noordpool</h1>
 <p>Knip langs de omtrek en de drie stippellijnen. Verstop de stukken apart. Laat drie teams elk een eigen aanwijzing vinden. Houd plakband klaar.</p>
 <svg viewBox="0 0 600 555" xmlns="http://www.w3.org/2000/svg">
 <polygon points="${outline}" stroke="#42290a" stroke-width="3" fill="#ffe2a1"/>
 ${cuts}
 <g text-anchor="middle" fill="#321b0d" font-size="26" font-weight="bold">
 <text x="300" y="152">N</text><text x="300" y="238">${seal.slice(0,3)}</text>
 <text x="359" y="317">♫</text><text x="357" y="345">${seal.slice(3,6)}</text>
 <path fill="#123d2e" d="M235 278l-13 18h6l-12 15h38l-12-15h6Z"/><text x="240" y="340">${seal.slice(6)}</text></g></svg>
 <p>Bewaar dit strookje zelf. De juiste volgorde is ${seal.match(/.../g).join(' · ')}.</p>`
 document.body.append(page)
 window.addEventListener('afterprint',()=>page.remove(),{once:true})
 window.print()
}
