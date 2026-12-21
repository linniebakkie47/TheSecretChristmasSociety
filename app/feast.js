import {api,post,esc,notify} from './common.js'

const items={key:'Gouden sleutel',cookie:'Peperkoekster',candle:'Eeuwige kaars',ribbon:'Verzegeld lint',bell:'Zilveren kerstbel'}
const symbols={key:'🔑',cookie:'🍪',candle:'🕯️',ribbon:'🎀',bell:'🔔'}
const crumbs={
 hal:['Ontvangsthal','De portier zag een koekje met een boek. “Kruimel liep door de hal. Hij bleef hier niet.”'],
 salon:['Salon','Het gastenboek ruikt naar kaneel. Iemand schreef met glazuur “Ik bleef bij de open haard in de kamer met het gastenboek.”'],
 kaart:['Kaartenkamer','Kruimel beweert dat hij bij de verrekijker zat. Maar een elf heeft de deur de hele nacht bewaakt. Geen koekje gezien!']
}
const spots={
 hal:[.365,.454,'cookie','Kruimelspoor'],salon:[.425,.42,'cookie','Kruimelspoor'],kaart:[.454,.53,'cookie','Kruimelspoor'],
 bibliotheek:[.558,.42,'key','Vijf boeken'],schat:[.556,.355,'candle','Geheime lade']
}
export function feastSpot(room,state){
 const f=state.feast
 if(!f)return ''
 const here=room==='raad'?[[.19,.34,'ribbon','Rood lint'],[.31,.34,'bell','Zilveren bel']]:spots[room]?[spots[room]]:[]
 return here.filter(([u,v,k])=>!f.earned.includes(k)).map(([u,v,k,label])=>
  `<button class="hot relic" data-u="${u}" data-v="${v}" data-act="feast-${k}"><span class="spark" aria-hidden="true">${symbols[k]}</span><b>${label}${k==='cookie'&&f.crumbs.includes(room)?' ✓':''}</b></button>`).join('')
}
function seals(f){
 return '<div class="feastSeals">'+Object.keys(items).map(k=>`<span class="${f.earned.includes(k)?'won':''}" aria-label="${items[k]} ${f.earned.includes(k)?'verdiend':'ontbreekt'}">${symbols[k]}</span>`).join('')+'</div>'
}
function homePhoto(s){
 const m=s.missions?.find(x=>x.recipe)
 if(!m||m.waiting||!s.feast.role)return ''
 return m.done.includes(s.me.teamId)?'<p>✓ Missie 3 afgerond</p><button data-act="gallery">Bekijk jullie thuisfoto</button>':
  '<p>Pak thuis alles in en leg de pakjes onder jullie eigen kerstboom.</p><button data-act="frame-'+m.id+'">📷 Thuisfoto delen en missie 3 afronden</button>'
}
export function feastCard(state){
 const f=state.feast
 if(!f)return ''
 return `<section class="card feastCard"><div class="kicker">Missie 3 · Receptenboek · ${f.earned.length}/5</div>
 <h3>Het verdwenen receptenboek</h3><p>${f.role?'Jullie opdracht is ontzegeld.':'Veeg rond in de kamers en tik op de voorwerpen. Los samen de raadsels op om jullie geheime opdracht te openen.'}</p>${seals(f)}
 ${f.role?'<button data-act="feast-role">Lees jullie geheime opdracht</button>':'<p>Elke vondst telt voor jullie hele team.</p>'}
 <button data-act="cookbook">📖 Samen koken · Het receptenboek</button>
 ${homePhoto(state)}
 ${f.packingReminder?'<p>'+esc(f.packingReminder)+'</p>':''}
 <button class="secondary" data-act="feast">${f.earned.length===5?'✓ Bekijk de vijf voorwerpen':'Speur samen verder'}</button>
 ${f.role?'<button class="secondary" data-act="feast-package">Thuis inpakken & inleveren op locatie</button>':''}</section>`
}
function packagePage(s,action){
 const f=s.feast
 const photo=(kind,title)=>{
  const m=s.missions.find(x=>x.package===kind)
  return m?action('frame-'+m.id,title):'<p>De Raad opent de foto-opdracht op locatie.</p>'
 }
 const delivered=s.missions.some(m=>m.package==='deposit')
 return `<h3>Missie 3 · Het verdwenen receptenboek</h3>
 <p>Leg de ingepakte spullen en het aparte cadeau onder jullie eigen boom. Eén teamfoto van de pakjes in de galerij rondt de missie af.</p>
 ${homePhoto(s)||action('feast','Vind eerst de vijf voorwerpen')}
 <h3>Tweede Kerstdag · Alles mee</h3>
 <p>Neem alle fysieke onderdelen uit jullie missies mee, inclusief de pakjes, ingrediënten, recept, allergenenkaart, instructies en teamattributen. De digitale vondsten blijven in de app.</p>
 ${f.role?action('feast-role','Open jullie paklijst'):''}
 ${!delivered?'<p>De Raad opent de cadeauwissel op locatie. Jullie kunnen gewoon doorgaan met de dagmissies.</p>'+action('book','Naar het missieboek'):`<h3>Bij de gezamenlijke boom</h3><p>Leg alle pakketten met alleen jullie eigen teamnaam onder de kerstboom. Zet gekoelde ingrediënten met jullie teamnaam in de koelkast. Stop het recept met een verwijzing naar de koelkast in het pakket.</p>
 <div class="kicker">${f.delivered}/5 teams hebben geleverd</div>
 ${!f.deposited?photo('deposit','Maak de inleverfoto op locatie'):'<p>✓ Jullie pakketten liggen klaar.</p>'}
 ${!f.exchange?'<p>Wacht op de verwisseling en kijk dan hier opnieuw.</p>':
 '<article class="story">Pak alle pakketten van <strong>'+esc(f.exchange)+'</strong>. Lees het recept, bereid de bijdrage in de keuken en voer de opdracht uit. Bewaar het aparte cadeautje tot na jullie bewijsfoto.</article>'+
 (f.executed?'<p>✓ Bewijsfoto ingelijst! Pak jullie verrassing uit.</p>':photo('execute','Deel jullie bewijsfoto'))}
 <p>${f.executedCount}/5 opdrachten uitgevoerd. ${f.ready?'Tijd om de Noordster te herstellen!':'Alle vijf teams zijn nodig voor de finale.'}</p>
 ${action('book','Naar het missieboek')}`}
 `
}
export function feast(show,state,action,open,current,id){
 const f=state.feast
 if(!f)return
 const kind=id.slice(6)
 const back=action('feast','Terug naar het receptenboek')
 const nextCrumb=Object.keys(crumbs).find(r=>!f.crumbs.includes(r))||'salon'
 const trails={cookie:[nextCrumb,'Kruimelspoor · '+crumbs[nextCrumb][0]],key:['bibliotheek','Zoek tussen de boeken'],candle:['schat','Zoek bij de lade in de Schatkamer'],ribbon:['council','Links boven de teams in de Raadzaal'],bell:['council','Rechts boven de teams in de Raadzaal']}
 const missing=k=>!f.earned.includes(k)
 const social=state.social
 const name=id=>esc(social?.teams.find(t=>t.id===id)?.name||'een ander team')
 const mine=social?.teams.find(t=>t.id===state.me.teamId)
 const panel=(title,body)=>show(title,'<div class="feastPanel" data-feast-view="'+esc(id)+'">'+body+'</div>')
 if(kind==='package')return panel('Jullie kerstpakket',packagePage(state,action)+back)
 if(kind==='role'&&f.role){
  panel(f.role.title,`<div class="kicker">Alleen voor jullie team</div>
   <article class="story">${esc(f.role.body)}</article>
   <p>Suggestie voor het grappige cadeau · houd het klein, bijvoorbeeld € 15 per team.</p>
   <h3>Onze checklist en paklijst</h3>
   ${f.role.checks.map((text,i)=>`<label class="feastCheck"><input type="checkbox" data-check="${i}" ${f.checked.includes(i)?'checked':''}>${esc(text)}</label>`).join('')}
   ${homePhoto(state)}
   ${action('contributions','Menu & muziek')+action('chat','Overleg met je team')+action('feast-package','Thuisfoto en cadeauwissel')+back}`)
  for(const box of document.querySelectorAll('.feastCheck input'))box.onchange=async()=>{
   box.disabled=true
   const index=Number(box.dataset.check)
   try{
    await post('feast',{kind:'check',index,checked:box.checked})
    f.checked=f.checked.filter(i=>i!==index)
    if(box.checked)f.checked.push(index)
   }catch(e){box.checked=!box.checked;notify(e.message)}
   finally{box.disabled=false}
  }
  return
 }
 if(!Object.hasOwn(items,kind)||!missing(kind)){
  panel('Het verdwenen receptenboek',`<p>Kruimel ontkent alles. Toch vinden we overal glazuur tussen de lege bladzijden. Tik op een aanwijzing om naar de juiste kamer te gaan. Veeg daar rond en tik op het glimmende voorwerp. Alleen opgeloste raadsels tellen mee. De losse linten in de vitrinekast zijn om te ruilen.</p>
   ${action('cookbook','Blader door de recepten van alle teams')}
   ${seals(f)}${f.role?action('feast-role','Open jullie geheime opdracht'):''}
   ${Object.keys(items).map(k=>missing(k)?action(trails[k][0],symbols[k]+' '+items[k]+' · '+trails[k][1]):'<p>✓ '+items[k]+'</p>').join('')}
   ${social?.phraseAnswer?'<article class="story">Geef deze halve spreuk door aan '+name(social.answerForId)+'<br>“'+esc(social.phraseAnswer)+'”</article>'+action('council','Open de Raadzaal'):''}
   ${action('book','Terug naar het missieboek')}`)
  return
 }
 const form=(label,answer='')=>`<form id="feastPuzzle">${answer?'<input type="hidden" name="solution" value="'+answer+'">':'<label>'+label+'<input name="solution" maxlength="240" required autocomplete="off"></label>'}<p class="error" role="alert"></p><button>${answer?label:'Controleer het antwoord'}</button></form>`
 let text=''
 if(kind==='key')text=current!=='bibliotheek'?'<p>Vind de vijf boeken met het sleutelsymbool in de bibliotheek. Veeg om rond te kijken.</p>'+action('bibliotheek','Naar de bibliotheek'):
  '<p>Lees het begin van iedere rug. Eén titel hoort bij de zomer. Welke hemelse vorm blijft over?</p><ol class="story"><li>Sneeuw zonder winter</li><li>Twaalf verdwenen rendieren</li><li>Een elf te veel</li><li>Rendieren op glad ijs</li><li>Naar het strand in juli</li></ol>'+form('Het woord van vier letters')
 if(kind==='candle')text=current!=='schat'?'<p>In de Schatkamer glimt een kaars bij een geheime lade. Veeg langs de muren om haar te vinden.</p>'+action('schat','Naar de Schatkamer'):
  '<p>Tel op de lade eerst wat klinkt, dan wat brandt, dan wat wijst en als laatste wat over de sneeuw glijdt.</p><div class="feastDrawer" role="img" aria-label="Kompas, bel, kaars, kompas. Bel, slee, kompas. Kaars, kompas, bel.">🧭 🔔 🕯️ 🧭<br>🔔 🛷 🧭<br>🕯️ 🧭 🔔</div>'+form('Vier cijfers voor de lade')
 if(kind==='cookie'){
  text='<p>Zoek drie koekjes in de kamers. In welke kamer koos Kruimel zijn schuilplaats?</p>'
  for(const [room,[title,statement]] of Object.entries(crumbs)){
   text+=f.crumbs.includes(room)?'<p><strong>'+title+'</strong> · '+statement+'</p>':current===room?form('Onderzoek het koekje in de '+title,'crumb'):action(room,'Zoek in de '+title)
  }
  if(f.crumbs.length===3)text+=form('Waar bleef Kruimel?')
 }
 if(kind==='ribbon')text=(social?.receivedRibbon?form('Verzegel het ontvangen lint','lint'):'<p>Geef via de Raadzaal een lint aan '+name(social?.answerForId)+'. Vraag '+name(social?.partnerId)+' om een lint met een ander zegel. Tik daarna opnieuw op het lint in deze kamer.</p>')+
  action('council','Open de Raadzaal')+'<details><summary>Niemand aanwezig? Los het noodraadsel op</summary><p>Ik heb twee lussen en twee staarten. Trek aan één staart en ik verdwijn. Wat ben ik?</p>'+form('Het antwoord')+'</details>'
 if(kind==='bell')text='<p>Maak deze spreuk af met de hulp van '+name(social?.partnerId)+'.</p><article class="story">'+esc(mine?.phrase||'')+'</article>'+action('council','Open de Raadzaal')+
  '<details><summary>Niemand aanwezig? Open de noodspreuk</summary><p>Zodra je mijn naam hardop zegt, verbreek je mij. Vul mijn naam in.</p></details>'+form('Ontbrekende helft of antwoord op de noodspreuk')
 panel(items[kind],text+back)
 for(const el of document.querySelectorAll('.feastPanel form'))el.onsubmit=async e=>{
  e.preventDefault()
  const b=el.querySelector('button')
  if(b.disabled)return
  b.disabled=true
  try{
   await post('feast',{kind,room:current,answer:el.elements.solution.value.trim()})
   const updated=await api('state')
   if(!el.isConnected||!el.closest('dialog')?.open)return
   if(updated.feast.earned.includes(kind)){
    notify(items[kind]+' verdiend!')
    open(updated.feast.earned.length===5&&updated.feast.role?'feast-role':'feast',updated)
   }else open(id,updated)
  }catch(err){el.querySelector('.error').textContent=err.message}
  finally{b.disabled=false}
 }
}
