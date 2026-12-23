import {cleanJPEG} from './player.js'
import {esc,post,refresh,api,notify} from './common.js'
import {ideas} from './mission-ideas.js'

const tips=[
 'Speel jullie alibi na. Wie kijkt het meest verdacht met een poedersuikersnor?',
 'Fotografeer één mysterieus ingrediënt als kerstcadeau. Laat het gerecht nog even geheim.',
 'Maak de hoes van jullie kerstalbum. Een pollepel is een prima microfoon.',
 'Maak een raadselachtige close-up van jullie tafelbijdrage met een kerstlichtje erbij.',
 'Wijs als een levend kompas naar het noorden. Houd kaartstukken, adres en schermen buiten beeld.',
 'Leg jullie drie handen als stralen rond de herstelde Noordster. Maak er een feestelijk teamportret van.'
]
const frame='<div class="gilt"><img alt="Missiefoto"><span aria-hidden="true">❦</span></div>'
async function jpeg(file){
 let img,url
 try{
  try{img=await createImageBitmap(file)}
  catch{
   img=new Image()
   url=URL.createObjectURL(file)
   img.src=url
   await img.decode()
  }
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height
  const c=document.createElement('canvas')
  for(const [side,quality] of [[1100,.84],[1100,.68],[900,.62],[720,.55],[540,.5]]){
   const scale=Math.min(1,side/Math.max(w,h))
   c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale))
   c.getContext('2d').drawImage(img,0,0,c.width,c.height)
   const src=cleanJPEG(c.toDataURL('image/jpeg',quality))
   if(src.length<700000)return src
  }
  throw Error()
 }finally{
  img?.close?.()
  if(url)URL.revokeObjectURL(url)
 }
}

export function frameMission(show,m,team,state){
 const tip=m.recipe?'Fotografeer jullie ingepakte kerstpakket en het aparte cadeautje thuis onder jullie eigen boom. Houd de inhoud en gezichten geheim. Deze foto rondt missie 3 af.':m.package==='deposit'?'Maak op locatie een foto van jullie pakketten onder de gezamenlijke kerstboom. Deze foto telt voor de cadeauwissel.':state.masked?'Maak een kerstige detailfoto. Houd gezichten, namen, cadeau-inhoud en geheime aanwijzingen buiten beeld.':tips[ideas.findIndex(i=>i.title===m.title)]||'Breng jullie missie in beeld met iets kerstigs. Houd geheime aanwijzingen buiten beeld.'
 show('Jullie kerstportret',`<form id="portrait">
 <div class="kicker">${esc(team.name)}</div><h3>${esc(m.title)}</h3><p>${tip}</p>
 <p>Met de knop hieronder deel je de foto en titel definitief met alle spelers en rond je de missie voor je hele team af. Vraag toestemming aan iedereen in beeld.</p>
 <label>Maak of kies een foto<input name="picture" type="file" accept="image/*" required></label>
 <div class="portraitPreview"  hidden>${frame}</div>
 <label>Naam van het schilderij (optioneel)<input name="caption" maxlength="75" placeholder="Een klein kerstwonder"></label>
 <p role="alert"></p><button type="submit" disabled>Foto delen en missie afronden</button>
 <button type="button" class="secondary" data-act="book">Terug naar het missieboek</button></form>`)
 const f=document.querySelector('#portrait'),b=f.querySelector('button[type=submit]'),error=f.querySelector('[role=alert]'),preview=f.querySelector('.portraitPreview')
 let photo='',seq=0
 f.elements.picture.onchange=e=>prepare(e.target.files[0])
 async function prepare(file){
  const id=++seq
  preview.hidden=true;b.disabled=true;photo='';error.textContent=''
  if(!file)return
  b.textContent='Foto voorbereiden…'
  try{
   const src=await jpeg(await file)
   if(id!==seq)return
   photo=src;f.elements.picture.required=false;preview.querySelector('img').src=src;preview.hidden=false;b.disabled=false
   b.scrollIntoView?.({block:'nearest'})
  }catch{if(id===seq)error.textContent='Deze foto kan niet worden geopend. Kies een andere foto of een schermafbeelding.'}
  finally{if(id===seq)b.textContent='Foto delen en missie afronden'}
 }
 f.onsubmit=async e=>{
  e.preventDefault()
  if(!photo||b.disabled)return
  b.textContent='Foto wordt ingelijst…'
  b.disabled=true;f.elements.picture.disabled=true;error.textContent=''
  try{
   await post('done',{id:m.id,photo,caption:f.elements.caption.value.trim()})
   await refresh()
   document.dispatchEvent(new CustomEvent('mission-complete',{detail:m.id}))
  }catch(err){
   b.textContent='Opnieuw delen en afronden'
   error.textContent=err.status?err.message:'Het opslaan is niet bevestigd. Controleer je verbinding en probeer opnieuw.'
   b.disabled=false;f.elements.picture.disabled=false
  }
 }
}

export function freePhoto(show,state,perform){
 show('Een nieuw schilderij',`<form id="freePortrait" class="card">
 <div class="kicker">✦ De vrije kerstgalerij ✦</div><h3>Deel een kerstherinnering</h3>
 <p>Voeg op elk moment een foto toe. Iedereen in het genootschap kan deze zien. Dit verandert geen teammissie of score. Vraag toestemming aan iedereen die herkenbaar in beeld is. Houd geheime aanwijzingen, teamindelingen, adressen en screenshots buiten beeld.</p>
 <label>Maak of kies een foto<input name="picture" type="file" accept="image/*" required></label>
 <div class="portraitPreview" hidden>${frame}</div>
 <label>Titel van je schilderij (optioneel)<input name="caption" maxlength="75" placeholder="Een moment om te bewaren"></label>
 <p role="alert" aria-live="polite"></p><button type="submit" disabled>Foto delen in de galerij</button>
 <button type="button" class="secondary" data-act="gallery">Terug naar de kerstgalerij</button></form>`)
 const f=document.querySelector('#freePortrait'),b=f.querySelector('button[type=submit]'),error=f.querySelector('[role=alert]'),preview=f.querySelector('.portraitPreview')
 let photo='',seq=0,key=''
 f.elements.picture.onchange=async e=>{
  const file=e.target.files[0],id=++seq
  preview.hidden=true;b.disabled=true;photo='';error.textContent='';f.elements.picture.required=true
  if(!file)return
  b.textContent='Foto voorbereiden…'
  try{
   const src=await jpeg(file)
   if(id!==seq||!f.isConnected)return
   key=crypto.randomUUID();photo=src;f.elements.picture.required=false;preview.querySelector('img').src=src;preview.hidden=false;b.disabled=false
   b.scrollIntoView?.({block:'nearest'})
  }catch{if(id===seq)error.textContent='Deze foto kan niet worden geopend. Kies een andere foto of een schermafbeelding.'}
  finally{if(id===seq)b.textContent='Foto delen in de galerij'}
 }
 f.onsubmit=async e=>{
  e.preventDefault();if(!photo||b.disabled)return
  b.disabled=true;f.elements.picture.disabled=true;f.elements.caption.disabled=true;b.textContent='Foto wordt ingelijst…';error.textContent=''
  try{await post('gallery-add',{photo,key,caption:f.elements.caption.value.trim()})}
  catch(err){error.textContent=err.status?err.message:'Het opslaan is niet bevestigd. Probeer opnieuw.';b.disabled=false;f.elements.picture.disabled=false;f.elements.caption.disabled=false;b.textContent='Opnieuw delen';return}
  if(!f.isConnected||!f.closest('dialog')?.open)return
  notify('Je kerstfoto hangt in de galerij!')
  try{const next=await api('state');if(f.isConnected&&f.closest('dialog')?.open)perform('gallery',next)}
  catch{b.textContent='Foto gedeeld ✓';error.textContent='Je foto is bewaard. Open de galerij en tik op Vernieuwen.'}
 }
}

export function gallery(show,state,focus){
 const teams=state.teams.filter(t=>t.complete||t.confirmed?.length===3)
 const works=[...state.missions.flatMap(m=>(m.frames||[]).map(f=>({...f,id:m.id,title:m.title,name:teams.find(t=>t.id===f.team)?.name||'Team'}))),...(state.freeGallery||[]).map(f=>({...f,free:true,title:'Vrije kerstfoto'}))].sort((a,b)=>b.at-a.at)
 const wanted=works.findIndex(w=>'photo-'+w.id+'-'+w.team===focus)
 if(wanted>0)works.unshift(...works.splice(wanted,1))
 show('De kerstgalerij',`<section class="salonWall">
 <div class="kicker">✦ &nbsp; Het genootschap &nbsp; ✦</div>
 <h3>${works.length===1?'Eén meesterwerk':works.length+' meesterwerken'}</h3>
 <p>Hier hangen de missiefoto’s én kerstherinneringen van alle leden.</p>
 <button class="addGalleryPhoto" data-act="gallery-add">＋ Voeg een foto toe</button>
 <div class="galleryTabs"><button aria-pressed="true" data-filter="0">Alle foto’s</button>
 ${teams.map(t=>`<button aria-pressed="false" data-filter="${t.id}">${esc(t.name)} · ${state.missions.filter(m=>m.done.includes(t.id)).length}/${state.missions.length}</button>`).join('')}</div>
 <div class="paintings"></div>
 <button id="refreshGallery" class="secondary">Galerij vernieuwen</button>
 <button data-act="arcade" class="secondary">🎮 Naar de Speelkamer</button>
 <button data-act="book">Naar het missieboek</button></section>`)
 const wall=document.querySelector('.paintings')
 document.querySelector('#refreshGallery').onclick=async()=>{
  try{
   const next=await api('state')
   if(wall.isConnected&&wall.closest('dialog').open)gallery(show,next)
  }catch(err){notify(err.message)}
 }
 const tabs=document.querySelectorAll('.galleryTabs button')
 let filter=0,observer
 function paint(){
  const group=works.filter(w=>!filter||w.team===filter)
  wall.innerHTML=group.map((w,i)=>`<figure>
   <button class="canvasButton" aria-label="Vergroot ${esc(w.caption||w.title)}">${frame}</button>
   <figcaption><strong>${esc(w.caption||w.title)}</strong><small>${esc(w.name)}${w.caption?' · '+esc(w.title):''}</small></figcaption></figure>`).join('')||'<p class="vacant">✧<br>Hier is nog plaats voor een schilderij. Voeg zelf een kerstfoto toe!</p>'
  observer?.disconnect()
  observer=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
    const button=entry.target
    observer.unobserve(button)
    button.load()
   }
  },{rootMargin:'180px'})
  wall.querySelectorAll('button').forEach((button,i)=>{
   const w=group[i],image=button.querySelector('img')
   image.alt='Foto van '+w.name+' voor '+w.title
   button.load=async()=>{
    try{
     const {photo}=await post('painting',{id:w.id,team:w.free?0:w.team})
     if(!photo)throw Error()
     image.src=photo
     button.onclick=()=>{
      const zoom=document.createElement('dialog')
      zoom.className='artZoom'
      zoom.innerHTML='<button autofocus>Sluiten ×</button>'
      zoom.append(image.cloneNode(),button.nextElementSibling.cloneNode(true))
      document.body.append(zoom)
      zoom.querySelector('button').onclick=()=>zoom.close()
      zoom.onclose=()=>zoom.remove()
      zoom.showModal()
     }
     if(focus&&i===0&&wanted>=0&&button.isConnected&&button.closest("dialog").open){focus=null;button.click()}
    }catch{image.alt='Tik om opnieuw te laden';button.onclick=button.load}
   }
   observer.observe(button)
  })
 }
 tabs.forEach(b=>b.onclick=()=>{
  filter=Number(b.dataset.filter)
  tabs.forEach(t=>t.setAttribute('aria-pressed',String(t===b)))
  paint()
 })
 paint()
}
