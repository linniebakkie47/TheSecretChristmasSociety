import {api,post,esc} from './common.js'

function collections(data){
 if(data.songs)return `<section class="card"><h3>Radio Rendier · ${data.songs.length}/15</h3>
 <ol>${data.songs.map(s=>`<li>${esc(s.title)} — ${esc(s.artist)}</li>`).join('')}</ol>
 <p>Maak van de inzendingen één gezamenlijke afspeellijst.</p></section>`
 return ''
}

export function contributions(show,state,action,open){
 const data=state.contribution
 if(!data)return show('Onze bijdragen','<p>Beschikbaar voor complete teams zodra het programma geopend is.</p>'+action('book','Naar het missieboek'))
 const {own}=data
 const input=(label,name,length,value='',multi=false,optional=false)=>`<label>${label}${multi?
  `<textarea ${optional?'':'required'} name="${name}" maxlength="${length}" rows="3">${esc(value)}</textarea>`:
  `<input ${optional?'':'required'} name="${name}" maxlength="${length}" value="${esc(value)}">`}</label>`
 const save=label=>`<p class="error" role="alert"></p><p role="status"></p><button type="submit">${label}</button>`
 show('Onze bijdragen',action('cookbook','Bekijk het gezamenlijke receptenboek')+`<p>Eén inzending per team. Vul de onderdelen apart in en bewaar ze elk met de eigen knop. Laat namen van spelers en teams weg.</p>
 <div id="contributions">${collections(data)}
 <form class="card" data-kind="dish">
 <h3>Het geheime menu ${own.dish?'✓':''}</h3>
 <p>${state.feast?.role?'Jullie bijdrage voor 15 personen is '+esc(state.feast.role.menu)+'. '+(state.feast.role.menu==='klein hoofdgerecht'?'Houd het bescheiden, er komt ook een tweede hoofdgerecht.':'Jullie hoeven geen hoofdgerecht te maken.'):'Wacht met boodschappen tot jullie geheime taak bekend is.'} Alle teams kunnen dit recept lezen. Alleen jullie team kan het wijzigen. Laat namen weg.</p>
 ${input('Schuilnaam van jullie bijdrage','alias',80,own.dish?.alias)}
 ${input('Alle ingrediënten','ingredients',800,own.dish?.ingredients,true)}
 ${input('Bereidingstijd (optioneel)','duration',60,own.dish?.duration,false,true)}
 ${input('Bereidingswijze (optioneel)','method',3000,own.dish?.method,true,true)}
 ${input('Allergenen en mogelijke sporen','allergens',350,own.dish?.allergens,true)}
 <small>Vermeld alleen informatie over jullie bijdrage. Pak de ingrediënten en het recept in voor het andere team. Zij koken op locatie. Keuken en servies zijn aanwezig.</small>
 ${save('Bewaar in het gezamenlijke receptenboek')}</form>
 <form class="card" data-kind="songs"><h3>Radio Rendier ${own.songs?'✓':''}</h3>
 <p>Iedereen kiest één nummer. Alleen het muziekteam ontvangt de drie nummers.</p>
 ${['Binnenkomen','Vals meezingen','Dansen'].map((topic,i)=>`<h4>${i+1} · ${topic}</h4>
 ${input('Titel '+(i+1),'title'+i,120,own.songs?.[i].title)}
 ${input('Artiest '+(i+1),'artist'+i,120,own.songs?.[i].artist)}`).join('')}
 ${save('Deel met het muziekteam')}</form></div>`+action('book','Terug naar het missieboek'))
 for(const form of document.querySelectorAll('#contributions form')){
  const kind=form.dataset.kind
  let version=own[kind+'Version']||0
  form.onsubmit=async e=>{
   e.preventDefault()
   const button=form.querySelector('button'),error=form.querySelector('[role=alert]'),status=form.querySelector('[role=status]')
   if(button.disabled)return
   const fields=new FormData(form)
   const payload=kind==='dish'?Object.fromEntries(fields):{songs:[0,1,2].map(i=>({title:fields.get('title'+i),artist:fields.get('artist'+i)}))}
   error.textContent=status.textContent=''
   for(const c of form.elements)c.disabled=true
   try{
    await post('contribution',{from:state.me.teamId,kind,version,...payload})
    version++
    form.querySelector('h3').textContent=(kind==='dish'?'Het geheime menu':'Radio Rendier')+' ✓'
    status.textContent='Bewaard en anoniem gedeeld.'
    // Keep unsaved input in the other form untouched.
    const latest=await api('state').catch(()=>null)
    if(latest?.me.teamId===state.me.teamId&&latest.contribution){
     state.contribution=latest.contribution
     const section=form.parentNode?.querySelector('section')
     if(section)section.outerHTML=collections(latest.contribution)
    }
   }catch(err){error.textContent=err.message}
   finally{for(const c of form.elements)c.disabled=false}
  }
 }
}

export function cookbook(show,data,action,openSeal=false){
 if(!data)return show('Het receptenboek','<p>Dit boek is voor de vijf teams.</p>')
 const pages=data.dishes||[]
 const secret=data.banquet
 const recipes=pages.map((d,i)=>`<details class="folio">
 <summary><small>Bladzijde ${i+1} · Geheime keuken</small>${esc(d.alias)}</summary>
 <p><b>Bereidingstijd</b> · ${esc(d.duration||'Nog onbekend')}</p>
 <h4>Ingrediënten</h4><p>${esc(d.ingredients)}</p>
 <h4>Zo maak je het</h4><p>${esc(d.method||'De makers hebben de bereidingswijze nog niet toegevoegd.')}</p>
 <h4>Allergenen en mogelijke sporen</h4><p>${esc(d.allergens)}</p></details>`).join('')
 const seal=`<article class="councilSeal">
 <div aria-hidden="true" class="waxStar">✦</div>
 <small>VI · DE HOGE RAAD</small>
 <h3>Het geheime banket</h3>
 ${secret?`<details ${openSeal?'open':''}><summary>✦ Verbreek het lakzegel</summary><p>${esc(secret)}</p></details>`:
 `<p>Beste leden, zelfs de hongerigste kerstelf gaat straks voldaan naar huis. De Raad zorgt voor een extra feestmaal. Houd jullie eigen bijdrage dus bescheiden.</p>
 <p>🔒 Deze bladzijde opent pas als de drie stukken van de Noordster weer één zijn.</p><small data-countdown></small>`}
 </article>`
 show('Het gezamenlijke receptenboek',`<div class="cookbook">
 <p class="kicker">${pages.length} van 5 recepten · anoniem</p>
 ${openSeal?seal:''}
 ${recipes||'<p>De eerste bladzijde wacht op een geheim recept.</p>'}
 ${openSeal?'':seal}
 ${action('contributions',data.own.dish?'Bewerk jullie eigen recept':'Voeg jullie recept toe')}
 ${action('feast','Naar de vijf voorwerpen')}${action('book','Naar het missieboek')}</div>`)
 const clock=document.querySelector('[data-countdown]')
 if(!clock)return
 function tick(){
  if(!clock.isConnected||!clock.closest('dialog')?.open)return
  const mins=Math.ceil((Date.parse('2026-12-26T00:00:00+01:00')-Date.now())/60000)
  clock.textContent=mins>0?'Tot Tweede Kerstdag · '+Math.floor(mins/1440)+' d '+Math.floor(mins%1440/60)+' u '+mins%60+' min':'Het is tijd om de Noordster te herstellen.'
  if(mins>0)setTimeout(tick,30000)
 }
 tick()
}
