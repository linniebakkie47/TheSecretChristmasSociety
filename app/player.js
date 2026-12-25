import {starCard} from './northstar.js'
import {renderMissionBody} from './mission-text.js'
import {post, refresh, esc, notify} from './common.js'

function avatar(p) {
  return p.photo ? `<img class="avatar" alt="" src="${esc(p.photo)}">` :
    '<span class="avatar" aria-hidden="true">🎄</span>'
}

const errorBox = '<p class="error" role="alert"></p>'

function profile(me,questions) {
  const [story = '', song = '', snack = ''] = me.answers || []
  return `<form class="player-form card" id="profile">
    <div class="kicker">✦ Lid van het genootschap ✦</div>
    <p>De Noordster is in drie stukken gebroken. Pas als jullie haar samen herstellen, kan het feest beginnen. Vul je dossier in en zoek de verrekijker in de Kaartenkamer.</p>
    <div class="portraitRow">
      <div id="cameoPhoto">${avatar(me)}</div>
      <div><label class="choosePhoto">Kies een foto<input type="file" name="photo" accept="image/*"></label>
      <button type="button" id="no-photo">Gebruik de kerstboom</button></div>
    </div>
    <p class="muted" id="photoState" role="status">${me.photo?'Je huidige foto blijft bewaard.':'Een foto is optioneel.'}</p>
    <label>Je schuilnaam<input name="alias" required minlength="2" maxlength="60" placeholder="Bijvoorbeeld Baron van de Kerstkrans" value="${esc(me.alias || '')}"></label>
    <label>${esc(questions[0])}<textarea name="story" rows="3" maxlength="300" required ${questions[0]==='Wat is je favoriete kerstmoment?'?'placeholder="Als iedereen nog in pyjama aan het kerstontbijt zit…"':''}>${esc(story)}</textarea></label>
    <p class="muted">Tijdens de geheime teamfase zien andere teams je portret en je schuilnaam niet.</p>
    <h3>Alleen voor jou</h3>
    <label>${esc(questions[1])}<input name="song" required maxlength="160" value="${esc(song)}"></label>
    <label>${esc(questions[2])}<input name="snack" required maxlength="160" value="${esc(snack)}"></label>
    <div class="saveDossier">${errorBox}<button type="submit">Bewaar mijn profiel</button></div>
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
    <p>${free&&online.length===1?'':free?'Tik op een portret om een teamlid uit te nodigen.':team?.members.length===3?'Alle plekken in je team zijn gereserveerd.':'Er ligt een uitnodiging voor je klaar.'}</p>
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
    ${ready ? '' : `${joined ? `<p>${team.members.length<3?'Kies nog één online teamlid.':'Even wachten op de anderen.'}</p>` : '<button data-player-action="confirm">Ik doe mee!</button>'}
      ${joined&&team.slot?'':`<button class="secondary" data-player-action="${joined?'leave':'decline'}">${!joined?'Nee, bedankt':team.organizerId===s.me.id?'Teamvoorstel intrekken':'Team verlaten'}</button>`}${errorBox}`}
  </section>`
}

export {room,teamView,profile,missions}

function missions(list, team, finaleMedia=null) {
  return `<h2>Jullie missies</h2>${list.length ? list.map(m => {
    const time = new Date(m.at).toLocaleString('nl-NL', {dateStyle:'long', timeStyle:'short'})
    return `<section class="card">
      <p class="muted">${time}</p><h3>${esc(m.title)}</h3>
      <p>${renderMissionBody(m.body)}</p>
      ${m.clue?'<article class="story opened">'+esc(m.clue)+'</article><button data-act="council">Wissel kaartjes uit in de Raadzaal</button>':''}
      ${m.waiting?`<p>${m.contribution?'Bewaar eerst jullie bijdrage via Menu & muziek.':m.finale?'Eerst moeten alle vijf teams de verwisselde opdrachten uitvoeren.':m.trade?'Geef een ander team een attribuut.':'Vind de vijf voorwerpen om jullie speurwerk in te lijsten.'}</p><button data-act="${m.contribution?'contributions':m.finale?'feast-package':m.trade?'council':'feast'}">Ga verder</button>`:m.finale?starCard(m,team,finaleMedia):''}
      ${m.waiting||m.finale&&!m.repaired?'':m.done.includes(team.id) ? `<strong>Voltooid door jullie team</strong><button class="secondary" data-act="gallery">Bekijk de kerstgalerij</button>${m.reward&&!m.clue?`<article class="story opened"><b>✦ Alleen voor jullie team</b>\n${esc(m.reward)}</article>`:''}` :
        `<button data-act="frame-${m.id}">📷 Foto maken en afronden</button>${errorBox}`}
    </section>`
  }).join('') : '<p class="card">De volgende missie is nog geheim. Houd je post in de gaten!</p>'}`
}

// Sommige mobiele browsers voegen bij JPEG-export opnieuw een EXIF-segment toe.
export function cleanJPEG(url){
 const prefix='data:image/jpeg;base64,'
 if(!url.startsWith(prefix))throw Error('JPEG')
 const bytes=atob(url.slice(prefix.length))
 let out=bytes.slice(0,2),i=2
 while(i+4<=bytes.length&&bytes.charCodeAt(i)===255){
  const marker=bytes.charCodeAt(i+1)
  if(marker===218||marker===217)break
  const size=bytes.charCodeAt(i+2)*256+bytes.charCodeAt(i+3)
  if(size<2||i+2+size>bytes.length)throw Error('JPEG')
  if(marker!==225&&marker!==254)out+=bytes.slice(i,i+2+size)
  i+=2+size
 }
 return prefix+btoa(out+bytes.slice(i))
}

export async function compress(file) {
  const img = new Image()
  const url=URL.createObjectURL(file)
  try {
    img.src=url
    await img.decode()
    const canvas = document.createElement('canvas')
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    for(const [width,quality] of [[420,.82],[360,.72],[288,.65],[192,.6]]){
      canvas.width = canvas.height = Math.min(side,width)
      const context=canvas.getContext('2d')
      context.fillStyle='#153729'
      context.fillRect(0,0,canvas.width,canvas.height)
      context.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,canvas.width,canvas.height)
      const jpg=cleanJPEG(canvas.toDataURL('image/jpeg',quality))
      if(jpg.length<160000)return jpg
    }
    throw Error('size')
  } finally { URL.revokeObjectURL(url) }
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

export function bindPlayer(s,onFirstSave) {
  const form = document.querySelector('#profile')
  if (form) {
  const fields = form.elements
  let photo = s.me.photo || ''
  const error = form.querySelector('.error')
  const save = form.querySelector('[type=submit]')
  const reset = form.querySelector('#no-photo')
  const status=form.querySelector('#photoState')
  function preview(value) {
    photo = value
    form.querySelector('#cameoPhoto').innerHTML = avatar({photo})
    status.textContent=value?'Je foto staat klaar. Bewaar je profiel om hem te gebruiken.':'De kerstboom wordt je portret.'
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
    status.textContent='Je foto wordt passend gemaakt…'
    try {
      preview(await compress(file))
    } catch {
      fields.photo.value = ''
      status.textContent = 'Deze foto kon niet worden geopend. Kies een andere foto of gebruik de kerstboom.'
    } finally { save.disabled = reset.disabled = fields.photo.disabled = false }
  }
  form.onsubmit = async e => {
    e.preventDefault()
    if(save.disabled)return
    const alias=fields.alias.value.trim()
    const answers = [fields.story, fields.song, fields.snack].map(f => f.value.trim())
    if(alias.length<2||answers.includes('')){
      error.textContent=alias.length<2?'Vul minstens twee tekens in voor je schuilnaam.':'Vul alle drie de antwoorden in.'
      return
    }
    error.textContent=''
    save.textContent='Bezig met bewaren…'
    const controls=[...form.elements]
    controls.forEach(c=>c.disabled=true)
    try{
      await post('profile',{alias,photo,answers,questions:s.questions})
      Object.assign(s.me,{alias,photo,answers})
      if(onFirstSave){onFirstSave();return}
      form.closest('dialog').close()
      notify('Je dossier is bewaard.')
      await refresh()
    }catch(err){
      error.textContent=err.message||'Bewaren lukt nu niet. Probeer het opnieuw.'
    }finally{
      controls.forEach(c=>c.disabled=false)
      save.textContent='Bewaar mijn profiel'
    }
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
