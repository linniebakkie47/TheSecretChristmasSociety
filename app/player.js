import {starCard} from './northstar.js'
import {post, refresh, esc, notify} from './common.js'

const blunders = [
  'Ik heb de kerstboom water gegeven. Hij is van plastic.',
  'Ik verstopte de cadeaus zo goed dat we ze met Pasen vonden.',
  'Ik zong de tweede stem. Er was geen tweede stem.',
  'Ik heb de gourmetplaat ingepakt en het cadeau op tafel aangesloten.'
]

function avatar(p) {
  return p.photo ? `<img class="avatar" alt="" src="${esc(p.photo)}">` :
    '<span class="avatar" aria-hidden="true">🎄</span>'
}

const errorBox = '<p class="error" role="alert"></p>'

function profile(me,questions) {
  const [story = '', song = '', snack = ''] = me.answers || []
  return `<form class="player-form card" id="profile">
    <h2>Jouw geheime identiteit</h2>
    <p>Andere spelers zien je schuilnaam, foto en je antwoord op de eerste vraag. Verzin gerust iets!</p>
    <label>Schuilnaam<input name="alias" required minlength="2" maxlength="24" placeholder="Baron Von Kerstkrans" value="${esc(me.alias || '')}"></label>
    <div id="portrait">${avatar(me)}</div>
    <label>Maak of kies een foto (optioneel)<input type="file" name="photo" accept="image/*"></label>
    <button class="secondary" type="button" id="no-photo">Gebruik de kerstboom</button>
    <label ${questions[0]==='Jouw kerstblunder'?'':'hidden'}>Kies een blunder<select id="stories">
      <option value="">Ik schrijf er zelf een</option>
      ${blunders.map(b => `<option>${esc(b)}</option>`).join('')}
    </select></label>
    <label>${esc(questions[0])}<textarea name="story" rows="3" maxlength="160" required>${esc(story)}</textarea></label>
    <label>${esc(questions[1])}<input name="song" required maxlength="60" value="${esc(song)}"></label>
    <label>${esc(questions[2])}<input name="snack" required maxlength="60" value="${esc(snack)}"></label>
    ${errorBox}<button>Bewaar mijn profiel</button>
  </form>`
}

const img = name => 'images/collectie/'+name+'.png'
function room(s,team,rooms){
  const online=s.players.filter(p=>p.online)
  const offline=s.players.filter(p=>!p.online)
  const free=!team || (team.members.length<3 && team.confirmed.includes(s.me.id))
  const portraits=online.map(p=>{
    const self=p.id===s.me.id
    const available=!self && free && !p.teamId
    const tag=self?'Jij':p.teamId?(team?.id===p.teamId?'Bij jou':'Bezet'):available?'Uitnodigen':'Online'
    const picture=p.photo||img(['icoon-profiel','icoon-toegang','icoon-hint','icoon-navigatie','icoon-onderzoek'][p.id%5])
    return `<button class="guest" data-guest="${p.id}" ${available?'':'disabled'}>
      <span class="cameo"><img src="${esc(picture)}" alt=""></span>
      <strong>${esc(p.alias)}</strong><small>${esc(rooms[p.room]?.[0]||'Privéruimte')}</small><small>${tag}</small></button>`
  }).join('')
  return `<section class="hall">
    <div class="mantel"><img src="${img('noordster')}" alt=""><div class="kicker">✦ Het genootschap ✦</div><h1>Wie is waar?</h1></div>
    <div class="gathering"><p class="live"><i></i> ${online.length} online · ${s.players.length} ${s.players.length===1?'lid':'leden'}</p>
    ${s.me.admin&&online.length===1&&free?'<button data-act="control">Spelers toevoegen en codes maken</button>':''}
    <p>${free&&online.length===1?'':free?'Tik op een portret om een medeplichtige te vragen.':team?.members.length===3?'Alle plekken in je team zijn gereserveerd.':'Er ligt een uitnodiging voor je klaar.'}</p>
    <div class="portraits">${portraits}</div>
    ${online.length===1 && free?'<p class="muted">Je bent de eerste bij het haardvuur. Zodra iemand inlogt, verschijnt hier een portret.</p>':''}
    ${offline.length?`<div class="absent"><small>Offline</small><p>${offline.map(p=>esc(p.alias)).join(' · ')}</p></div>`:''}</div></section>
`
}

function teamView(s, team) {
  const ready = team.confirmed.length === 3
  const joined = team.confirmed.includes(s.me.id)
  return `<section class="card">
    <img class="seal" src="${img(ready?'kist-open':joined?'uitnodiging':'open-brief')}" alt="">
    <h2>${joined?esc(team.name):'Wil je meedoen met '+esc(team.name)+'?'}</h2>
    <p>${ready ? 'Team compleet!' : 'Teamvoorstel · ' + team.confirmed.length + ' van 3 akkoord'}</p>
    ${team.members.map(id => {
      const p = s.players.find(p => p.id === id) || s.me
      return `<p class="row">${p.online?avatar(p):''} <strong>${esc(p.alias)}</strong> ${team.confirmed.includes(id) ? 'Akkoord' : 'Nog geen reactie'}</p>`
    }).join('')}
    ${ready ? '' : `${joined ? `<p>${team.members.length<3?'Kies nog één online medeplichtige.':'Even wachten op de anderen.'}</p>` : '<button data-player-action="confirm">Ik doe mee!</button>'}
      <button class="secondary" data-player-action="${joined?'leave':'decline'}">${!joined?'Nee, bedankt':team.organizerId===s.me.id?'Teamvoorstel intrekken':'Team verlaten'}</button>${errorBox}`}
  </section>`
}

export {room,teamView,profile,missions}

function missions(list, team) {
  return `<h2>Jullie missies</h2>${list.length ? list.map(m => {
    const time = new Date(m.at).toLocaleString('nl-NL', {dateStyle:'long', timeStyle:'short'})
    return `<section class="card">
      <p class="muted">${time}</p><h3>${esc(m.title)}</h3>
      <p>${esc(m.body).replaceAll('\n','<br>')}</p>
      ${m.finale?starCard(m,team):''}
      ${m.finale&&!m.repaired?'':m.done.includes(team.id) ? `<strong>Voltooid door jullie team</strong><button class="secondary" data-act="gallery">Bekijk de kerstgalerij</button>${m.reward?`<article class="story opened"><b>✦ Alleen voor jullie team</b>\n${esc(m.reward)}</article>`:''}` :
        `<button data-act="frame-${m.id}">📷 Foto maken en afronden</button>${errorBox}`}
    </section>`
  }).join('') : '<p class="card">De eerste missie is nog geheim. Kom later terug!</p>'}`
}

async function compress(file) {
  const img = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const side = Math.min(img.width, img.height)
    canvas.width = canvas.height = Math.min(side, 480)
    canvas.getContext('2d').drawImage(img, (img.width-side)/2, (img.height-side)/2,
      side, side, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.8)
  } finally { img.close() }
}

async function submit(button, error, action, data) {
  button.disabled = true
  error.textContent = ''
  try {
    if (action !== 'refresh') await post(action, data)
    await refresh()
    if(action==='done')document.dispatchEvent(new CustomEvent('mission-complete',{detail:data.id}))
  } catch (e) {
    error.textContent = e.message
  } finally { button.disabled = false }
}

export function bindPlayer(s) {
  const form = document.querySelector('#profile')
  if (form) {
  const fields = form.elements
  let photo = s.me.photo || ''
  const error = form.querySelector('.error')
  const save = form.querySelector('button:not([type])')
  const reset = form.querySelector('#no-photo')
  function preview(value) {
    photo = value
    form.querySelector('#portrait').innerHTML = avatar({photo})
  }
  reset.onclick = () => {
    fields.photo.value = ''
    error.textContent = ''
    preview('')
  }
  fields.photo.onchange = async () => {
    const file = fields.photo.files[0]
    if (!file) return
    save.disabled = reset.disabled = fields.photo.disabled = true
    error.textContent = ''
    try {
      preview(await compress(file))
    } catch {
      fields.photo.value = ''
      error.textContent = 'Deze foto kon niet worden geopend. Kies een andere foto of gebruik de kerstboom.'
    } finally { save.disabled = reset.disabled = fields.photo.disabled = false }
  }
  fields.stories.onchange = () => {
    fields.story.value = fields.stories.value
    fields.story.focus()
  }
  form.onsubmit = e => {
    e.preventDefault()
    const answers = [fields.story, fields.song, fields.snack].map(f => f.value.trim())
    if (answers.includes('')) {
      error.textContent = 'Vul alle kerstvragen in.'
      return
    }
    submit(save, error, 'profile', {alias:fields.alias.value.trim(), photo, answers,questions:s.questions})
  }
  }

  document.querySelectorAll('#inside [data-guest]:enabled').forEach(button=>button.onclick=()=>{
    invite(s,Number(button.dataset.guest))
  })
  bindTeamButtons()
}
export function invite(s,id){
    const dialog=document.querySelector('#inviteDialog')
    const p=s.players.find(x=>x.id===id)
    const team=s.teams.find(x=>x.id===s.me.teamId)
    dialog.innerHTML=`<form><img class="seal" src="${img('uitnodiging')}" alt="">
      <h2 id="guestName">${esc(p.alias)}</h2>
      <p>${p.blunder?'“'+esc(p.blunder)+'”':'Deze agent heeft nog geen antwoord gedeeld.'}</p>
      ${team?`<p>Laatste plek in ${esc(team.name)}</p>`:'<label>Jullie teamnaam<input name="teamName" maxlength="30" required value="De Scheve Pieken"></label>'}
      ${errorBox}<button>Verstuur uitnodiging</button><button type="button" class="secondary">Annuleren</button></form>`
    dialog.querySelector('.secondary').onclick=()=>dialog.close()
    dialog.querySelector('form').onsubmit=async e=>{
      e.preventDefault()
      const f=e.currentTarget,send=f.querySelector('button')
      send.disabled=true
      try{
        await post('team',{name:team?.name||f.elements.teamName.value.trim(),members:[p.id]})
        dialog.close();notify('Uitnodiging voor '+p.alias+' verstuurd.');await refresh()
      }catch(err){f.querySelector('.error').textContent=err.message;send.disabled=false}
    }
    dialog.showModal()
}
function bindTeamButtons(){
  document.querySelectorAll('[data-player-action]').forEach(button => {
    button.onclick = () => {
      const {playerAction, id} = button.dataset
      if (playerAction === 'done' && !confirm('Deze missie afronden voor het hele team?')) return
      if (playerAction === 'leave' && !confirm(button.textContent+'?')) return
      const error = button.closest('.card')?.querySelector('.error') || button.nextElementSibling
      submit(button, error, playerAction, id ? {id:Number(id)} : {})
    }
  })
}
