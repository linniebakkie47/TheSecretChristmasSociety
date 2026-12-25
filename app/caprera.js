import {post} from './common.js'

const revealedHints=new WeakMap()
function syncHints(el,status){
 const hints=status?.unlocked&&Array.isArray(status.hints)?status.hints.slice(0,2):[]
 const shown=Math.min(revealedHints.get(el)||0,hints.length),button=el.querySelector('#caprera-hint-button')
 if(!hints.length)revealedHints.delete(el)
 for(let i=0;i<2;i++){
  const hint=el.querySelector('#caprera-hint-'+(i+1))
  hint.hidden=i>=shown
  hint.textContent=i<shown?String(hints[i]):''
 }
 button.hidden=shown>=hints.length
 button.textContent='Toon hint '+(shown+1)
 button.onclick=()=>{
  if(shown<hints.length){
   revealedHints.set(el,shown+1)
   syncHints(el,status)
  }
 }
}

export function syncCaprera(status){
 const el=document.querySelector('#caprera')
 if(!el)return
 const ready=!!status?.open,unlocked=!!status?.unlocked,accepted=!!status?.accepted
 const count=Math.max(0,Math.min(5,Number(status?.count)||0))
 const set=(selector,text)=>{el.querySelector(selector).textContent=text}
 el.querySelector('.caprera-counter').hidden=!ready
 el.querySelector('#caprera-closed').hidden=ready
 el.querySelector('#caprera-locked').hidden=!ready||unlocked
 el.querySelector('#caprera-form').hidden=!ready||unlocked||accepted||!status?.eligible
 el.querySelector('#caprera-wait').hidden=!ready||unlocked||!accepted
 el.querySelector('#caprera-team').hidden=!ready||unlocked||accepted||!!status?.eligible
 el.querySelector('#caprera-riddle').hidden=!ready||!unlocked
 set('#caprera-count',count+' van 5 teams klaar')
 el.querySelectorAll('.caprera-stars span').forEach((span,i)=>{span.textContent=i<count?'★':'☆';span.classList.toggle('filled',i<count)})
 // The puzzle text only arrives from the server at the communal unlock.
 set('#caprera-riddle-text',unlocked?String(status?.riddle||''):'')
 syncHints(el,status)
 if(unlocked||accepted)set('#caprera-error','')
}
export function caprera(show,state){
 show('De gezamenlijke code',`<section class="card caprera" id="caprera">
 <div class="kicker">✦ Tweede Kerstdag · Samen verder ✦</div>
 <h3>Vijf teams, één code</h3>
 <div class="caprera-counter" hidden>
  <div class="caprera-stars" aria-hidden="true"><span>☆</span><span>☆</span><span>☆</span><span>☆</span><span>☆</span></div>
  <p id="caprera-count" role="status">0 van 5 teams klaar</p>
 </div>
 <div id="caprera-closed"><p>Deze gezamenlijke opdracht opent pas op de afgesproken plek. Houd het missieboek in de gaten.</p></div>
 <div id="caprera-locked" hidden>
  <p>Los samen de fysieke puzzel op. Laat vervolgens één teamlid de gezamenlijke code invullen. Pas wanneer alle vijf teams de juiste code hebben, verschijnt het laatste raadsel.</p>
  <form id="caprera-form" hidden>
   <label>Jullie code<input id="caprera-code" type="text" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" autocomplete="off" spellcheck="false" placeholder="•••••" required></label>
   <button type="submit">Verzegel onze code 🔐</button>
   <p class="error" id="caprera-error" role="alert"></p>
  </form>
  <p id="caprera-wait" hidden><b>✓ Jullie team is klaar!</b> Wacht op de andere teams. Het scherm wordt automatisch vernieuwd.</p>
  <p id="caprera-team" hidden>Vorm eerst een volledig bevestigd team van drie.</p>
 </div>
 <article id="caprera-riddle" class="story opened" hidden>
  <div class="kicker">✦ De vijf zegels zijn verbroken ✦</div>
  <h3>Het laatste raadsel</h3>
  <p id="caprera-riddle-text"></p>
  <p>Zoek de gevonden naam op Maps. Overleg met elkaar en laat jullie gevonden locatie aan de Raad zien.</p>
  <div class="caprera-hints" aria-live="polite">
   <p id="caprera-hint-1" class="caprera-hint" hidden></p>
   <p id="caprera-hint-2" class="caprera-hint" hidden></p>
  </div>
  <button type="button" class="secondary" id="caprera-hint-button" hidden>Toon hint 1</button>
 </article>
 <button type="button" class="secondary" data-act="book">Terug naar het missieboek</button>
 </section>`)
 syncCaprera(state.caprera)
 const form=document.querySelector('#caprera-form')
 form.onsubmit=async e=>{
  e.preventDefault()
  const b=form.querySelector('button'),input=form.querySelector('input'),error=form.querySelector('#caprera-error')
  if(b.disabled)return
  b.disabled=true;error.textContent=''
  try{
   const result=await post('caprera-code',{code:input.value.trim()})
   if(!result.caprera)throw Error('Geen bevestiging van het archief.')
   state.caprera=result.caprera
   if(form.isConnected){
    syncCaprera(result.caprera)
    if(!result.ok)error.textContent=result.error||'Deze code klopt nog niet.'
    if(result.ok)input.value=''
   }
  }catch(err){
   if(form.isConnected)error.textContent=err.message||'Niet opgeslagen. Probeer opnieuw.'
  }finally{b.disabled=false}
 }
}
