import {api,post,esc} from './common.js'

function collections(data){
 if(data.dishes)return `<section class="card"><h3>De menukaart · ${data.dishes.length}/5</h3>
 ${data.dishes.map(d=>`<hr><h4>${esc(d.alias)}</h4><p>Ingrediënten · ${esc(d.ingredients)}</p><p>Allergenen · ${esc(d.allergens)}</p>`).join('')}
 <p>Neem deze informatie over op de menubordjes. Controleer op locatie of alle ingrediënten nog kloppen.</p></section>`
 if(data.songs)return `<section class="card"><h3>Radio Rendier · ${data.songs.length}/15</h3>
 <ol>${data.songs.map(s=>`<li>${esc(s.title)} — ${esc(s.artist)}</li>`).join('')}</ol>
 <p>Maak van de inzendingen één gezamenlijke afspeellijst.</p></section>`
 return ''
}

export function contributions(show,state,action,open){
 const data=state.contribution
 if(!data)return show('Onze bijdragen','<p>Beschikbaar voor complete teams zodra het programma geopend is.</p>'+action('book','Naar het missieboek'))
 const {own}=data
 const input=(label,name,length,value='',multi=false)=>`<label>${label}${multi?
  `<textarea required name="${name}" maxlength="${length}" rows="3">${esc(value)}</textarea>`:
  `<input required name="${name}" maxlength="${length}" value="${esc(value)}">`}</label>`
 const save=label=>`<p class="error" role="alert"></p><p role="status"></p><button type="submit">${label}</button>`
 show('Onze bijdragen',`<p>Eén inzending per team. Vul de onderdelen apart in en bewaar ze elk met de eigen knop. Laat namen van spelers en teams weg.</p>
 <div id="contributions">${collections(data)}
 <form class="card" data-kind="dish">
 <h3>Het geheime menu ${own.dish?'✓':''}</h3>
 <p>${state.feast?.role?'Jullie bijdrage voor 15 personen is '+esc(state.feast.role.menu)+'. '+(state.feast.role.menu==='klein hoofdgerecht'?'Houd het bescheiden, er komt ook een tweede hoofdgerecht.':'Jullie hoeven geen hoofdgerecht te maken.'):'Wacht met boodschappen tot jullie geheime taak bekend is.'} Alleen het menuteam ontvangt deze gegevens.</p>
 ${input('Schuilnaam van jullie bijdrage','alias',80,own.dish?.alias)}
 ${input('Alle ingrediënten','ingredients',800,own.dish?.ingredients,true)}
 ${input('Allergenen en mogelijke sporen','allergens',350,own.dish?.allergens,true)}
 <small>Vermeld alleen informatie over jullie bijdrage. Pak de ingrediënten en het recept in voor het andere team. Zij koken op locatie. Keuken en servies zijn aanwezig.</small>
 ${save('Deel met het menuteam')}</form>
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
