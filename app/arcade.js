const games=[
 {id:'vault',icon:'🔐',title:'Kraak de Noordpoolkluis',intro:'Ontcijfer de geheime code. Elke poging geeft je nieuwe aanwijzingen.'},
 {id:'memory',icon:'🧠',title:'Kerstmemory',intro:'Zoek de acht kerstparen in zo weinig mogelijk beurten.'},
 {id:'snow',icon:'❄️',title:'Sneeuwballenalarm',intro:'Vang de sneeuwballen, maar laat de kerstballen heel!'},
 {id:'quiz',icon:'🕵️',title:'De geheime kerstquiz',intro:'Vijf verrassende kerstvragen en raadsels. Hoeveel weet jij?'},
 {id:'lights',icon:'💡',title:'Kerstlichtjesketting',intro:'Onthoud de steeds langere reeks lichtjes. Kun jij ze foutloos herhalen?'},
 {id:'slide',icon:'🎁',title:'Pakjesroute',intro:'Schuif de acht pakjes op volgorde met zo weinig mogelijk zetten.'},
 {id:'duel',icon:'🦌',title:'Rendierduel',intro:'Versla de elf bij drie-op-een-rij. Denk twee zetten vooruit!'}
]
const symbols=[
 ['🎄','kerstboom'],['🔔','bel'],['⭐','ster'],['🎁','cadeau'],
 ['🧦','kerstsok'],['🕯️','kaars'],['🦌','rendier'],['🍪','koekje']
]
export const quiz=[
 {q:'Vier elfen pakken in vier minuten samen vier cadeaus in. Hoeveel pakken acht elfen in acht minuten in?',a:['8 cadeaus','12 cadeaus','16 cadeaus'],correct:2,why:'Elke elf maakt één cadeau per vier minuten. Acht elfen werken twee keer vier minuten: 16 cadeaus.'},
 {q:'Welke rebus vormt een kerstwoord? 🎁 + 📄',a:['Cadeaupapier','Kerstbrief','Pakjesavond'],correct:0,why:'Een cadeau en een vel papier vormen samen cadeaupapier.'},
 {q:'Een elf heeft vijf linkerkerstsokken en vijf rechterkerstsokken in een zak. Hoeveel moet hij er blind pakken om zeker van één linker én één rechter te zijn?',a:['2 sokken','5 sokken','6 sokken'],correct:2,why:'De eerste vijf kunnen allemaal dezelfde kant zijn. De zesde is dan zeker van de andere kant.'},
 {q:'Welke van deze woorden lees je voor- én achterstevoren precies hetzelfde?',a:['Kerstster','Rendier','Lepel'],correct:2,why:'L-E-P-E-L blijft L-E-P-E-L. Handig om de chocolademelk mee te roeren!'},
 {q:'De kerstman ziet drie rendieren vóór één rendier en drie rendieren achter één rendier. Wat is het kleinste mogelijke aantal rendieren?',a:['4 rendieren','6 rendieren','7 rendieren'],correct:0,why:'Zet vier rendieren achter elkaar. Het eerste heeft er drie achter zich, het laatste heeft er drie voor zich.'}
]

export function shuffled(list,random=Math.random){
 const result=[...list]
 for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
 return result
}
export function vaultHint(secret,guess){
 let exact=0,elsewhere=0
 const remainingSecret=[],remainingGuess=[]
 secret.forEach((v,i)=>{if(v===guess[i])exact++;else{remainingSecret.push(v);remainingGuess.push(guess[i])}})
 remainingGuess.forEach(v=>{const i=remainingSecret.indexOf(v);if(i!==-1){elsewhere++;remainingSecret.splice(i,1)}})
 return {exact,elsewhere}
}
export const vaultScore=(attempts,solved,best=0)=>solved?Math.max(30,100-(attempts-1)*10):Math.min(25,Math.max(0,best*5))
export const memoryDeck=(random=Math.random)=>shuffled([...symbols.map((_,i)=>i),...symbols.map((_,i)=>i)],random)
export const memoryScore=moves=>Math.max(10,Math.min(100,100-(moves-8)*4))
export const snowRounds=12
export const snowScore=(hits,mistakes)=>Math.min(100,Math.max(0,Math.round((hits-mistakes*.5)/snowRounds*100)))
export const quizScore=correct=>Math.round(correct/quiz.length*100)
export const lightsRounds=6
export const lightsScore=done=>Math.round(Math.max(0,Math.min(lightsRounds,done))/lightsRounds*100)
export const slideSolved=b=>b.every((v,i)=>v===(i+1)%9)
export const slideNeighbors=i=>[i-3,i+3,i%3?i-1:-1,i%3<2?i+1:-1].filter(n=>n>=0&&n<9)
export function slideMove(board,index){
 const empty=board.indexOf(0)
 if(!slideNeighbors(empty).includes(index))return null
 const next=[...board];[next[empty],next[index]]=[next[index],next[empty]];return next
}
export function slideScramble(random=Math.random){
 let board=[1,2,3,4,5,6,7,8,0],old=-1
 // Start from the solved state and make legal moves: every puzzle is solvable.
 const path=[]
 for(let i=0;i<20||slideSolved(board);i++){
  const empty=board.indexOf(0),options=slideNeighbors(empty).filter(x=>x!==old)
  const next=options[Math.floor(random()*options.length)]
  path.push(empty);board=slideMove(board,next);old=empty
 }
 return {board,solution:path.reverse()}
}
export const slideScore=(moves,solved)=>solved?Math.max(20,Math.min(100,110-moves*2)):0
const winningLines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
export function duelWinner(board){
 for(const [a,b,c] of winningLines)if(board[a]&&board[a]===board[b]&&board[a]===board[c])return board[a]
 return board.every(Boolean)?'draw':null
}
export function elfMove(board,random=Math.random){
 const empty=board.map((v,i)=>v?null:i).filter(i=>i!==null)
 if(!empty.length||duelWinner(board))return null
 const winning=player=>empty.find(i=>{const next=[...board];next[i]=player;return duelWinner(next)===player})
 const win=winning('elf'),block=winning('reindeer')
 if(win!==undefined)return win
 if(block!==undefined)return block
 if(empty.includes(4)&&random()<.65)return 4
 return empty[Math.floor(random()*empty.length)]
}
export const duelScore=result=>result==='reindeer'?100:result==='draw'?60:20


const clampScore=n=>Number.isFinite(n)?Math.min(100,Math.max(0,Math.round(n))):0
const records=(state,id)=>state.arcade?.[id]||{}
const textRecord=r=>r.completed?'✓ Gespeeld · record '+clampScore(r.score)+'/100':'Nog niet gespeeld'
const button=(txt,attr='')=>`<button type="button" ${attr}>${txt}</button>`
const section=(html)=>`<section class="scs-arcade">${html}</section>`
function element(){return document.querySelector('#inside .scs-arcade')}
function go(perform,id){perform(id)}
function set(el,selector,content){const target=el.querySelector(selector);if(target)target.textContent=content}
function base(show,state,game,perform,html){
 show('De Speelkamer',section(`
 <div class="arcade-top"><button data-arc-back class="secondary" type="button">‹ Alle spellen</button><span class="arcade-badge">✦ Bonusspel</span></div>
 <header class="arcade-hero small-hero"><span aria-hidden="true">${game.icon}</span><div><h3>${game.title}</h3><p>${game.intro}</p></div></header>
 <p class="arcade-record">${textRecord(records(state,game.id))}</p>
 ${html}`))
 const el=element()
 if(el)el.querySelector('[data-arc-back]').onclick=()=>go(perform,'arcade')
 return el
}

function endRound({el,state,game,perform,score,summary}){
 if(!el?.isConnected)return
 score=clampScore(score)
 const zone=el.querySelector('.arcade-play')
 if(!zone)return
 zone.innerHTML=`<section class="arcade-result"><div class="arcade-medal" aria-hidden="true">✦</div><h3>Ronde voltooid!</h3><div class="arcade-score">${score}<small> / 100</small></div><p></p><p class="arcade-save" role="status">Je score wordt opgeslagen…</p><button class="secondary" type="button" data-arc-retry hidden>Opnieuw opslaan</button><button type="button" data-arc-again>Speel nog een keer</button><button type="button" class="secondary" data-arc-menu>Terug naar de Speelkamer</button></section>`
 zone.querySelector('p').textContent=summary
 const retry=zone.querySelector('[data-arc-retry]')
 const again=zone.querySelector('[data-arc-again]'),menu=zone.querySelector('[data-arc-menu]')
 let saving=false,saved=false
 again.onclick=()=>go(perform,'arcade-'+game.id)
 menu.onclick=()=>go(perform,'arcade')
 const back=el.querySelector('[data-arc-back]')
 async function save(){
  if(saving||saved)return
  saving=true;again.disabled=true;menu.disabled=true;back.disabled=true;retry.hidden=true
  set(zone,'.arcade-save','Je score wordt opgeslagen…')
  try{
   const {post}=await import('./common.js')
   const response=await post('arcade-score',{game:game.id,score})
   if(!response?.arcade)throw Error('Geen bevestiging van het archief')
   state.arcade=response.arcade;saved=true
   if(el.isConnected){
    const best=clampScore(records(state,game.id).score)
    set(el,'.arcade-record',textRecord(records(state,game.id)))
    set(zone,'.arcade-save','✓ Opgeslagen! Jouw record: '+best+'/100.')
   }
  }catch{
   if(el.isConnected){
    set(zone,'.arcade-save','Opslaan is niet bevestigd. Controleer je internet en probeer het opnieuw.')
    retry.hidden=false
   }
  }finally{saving=false;again.disabled=false;menu.disabled=false;back.disabled=false}
 }
 retry.onclick=save
 save()
}

function vault(show,state,game,perform){
 const secret=Array.from({length:4},()=>Math.floor(Math.random()*6))
 const guess=[],history=[]
 let best=0
 const el=base(show,state,game,perform,`<div class="arcade-play">
 <p class="arcade-instructions">Kies vier symbolen. Een symbool mag vaker voorkomen. Je hebt acht pogingen.</p>
 <div class="vault-legend"><span>🟢 Op de juiste plek</span><span>🟡 Wel in de code, op een andere plek</span></div>
 <div class="vault-guess" aria-label="Jouw code"></div>
 <div class="vault-symbols">${symbols.slice(0,6).map(([icon,name],i)=>button(icon,`data-symbol="${i}" aria-label="${name}"`)).join('')}</div>
 <div class="arcade-row"><button type="button" class="secondary" data-undo>Wis laatste</button><button type="button" data-check>Probeer code</button></div>
 <p class="arcade-live" role="status">Poging 1 van 8</p><ol class="vault-history" aria-label="Eerdere pogingen"></ol>
 </div>`)
 if(!el)return
 const b=el.querySelector('[data-check]'),undo=el.querySelector('[data-undo]'),choices=[...el.querySelectorAll('[data-symbol]')]
 function paint(){
  el.querySelector('.vault-guess').innerHTML=Array.from({length:4},(_,i)=>`<span aria-label="${guess[i]===undefined?'Leeg':symbols[guess[i]][1]}">${guess[i]===undefined?'·':symbols[guess[i]][0]}</span>`).join('')
  b.disabled=guess.length!==4;undo.disabled=guess.length===0;choices.forEach(x=>x.disabled=guess.length===4)
 }
 choices.forEach(btn=>btn.onclick=()=>{if(guess.length<4){guess.push(+btn.dataset.symbol);paint()}})
 undo.onclick=()=>{guess.pop();paint()}
 b.onclick=()=>{
  if(guess.length!==4||history.length>=8)return
  const hint=vaultHint(secret,guess)
  best=Math.max(best,hint.exact+hint.elsewhere)
  history.push([...guess])
  const row=document.createElement('li')
  const combination=document.createElement('span')
  combination.textContent=guess.map(x=>symbols[x][0]).join(' ')
  combination.setAttribute('aria-label',guess.map(x=>symbols[x][1]).join(', '))
  const feedback=document.createElement('small');feedback.textContent=`🟢 ${hint.exact} op juiste plek · 🟡 ${hint.elsewhere} elders`
  row.append(combination,feedback);el.querySelector('.vault-history').prepend(row)
  if(hint.exact===4||history.length===8){
   endRound({el,state,game,perform,score:vaultScore(history.length,hint.exact===4,best),summary:hint.exact===4?`De kluis is open! Je kraakte de code in ${history.length} ${history.length===1?'poging':'pogingen'}.`:`De kluis blijft dicht. De code was ${secret.map(x=>symbols[x][0]).join(' ')}. Durf jij het nog eens?`})
  }else{
   set(el,'.arcade-live',`Poging ${history.length+1} van 8. Vorige poging: ${hint.exact} op juiste plek, ${hint.elsewhere} elders.`)
   guess.length=0;paint()
   choices[0].focus()
  }
 }
 paint()
}
function memory(show,state,game,perform){
 const deck=memoryDeck(),matched=new Set()
 let first=null,second=null,moves=0,locked=false
 const el=base(show,state,game,perform,`<div class="arcade-play">
 <p class="arcade-instructions">Draai telkens twee kaarten om. Zijn ze hetzelfde? Dan blijven ze open.</p>
 <p class="arcade-live" role="status">0 van 8 paren · 0 beurten</p>
 <div class="memory-grid">${deck.map((_,i)=>button('✦',`data-memory="${i}" aria-label="Kaart ${i+1}, gesloten"`)).join('')}</div>
 </div>`)
 if(!el)return
 const cards=[...el.querySelectorAll('[data-memory]')]
 function paint(){
  cards.forEach((card,i)=>{
   const open=matched.has(i)||i===first||i===second
   const complete=matched.has(i)
   const [icon,name]=symbols[deck[i]]
   card.textContent=open?icon:'✦'
   card.dataset.open=String(open);card.dataset.matched=String(complete)
   card.setAttribute('aria-label',`Kaart ${i+1}, ${open?name:'gesloten'}${complete?', gevonden paar':''}`)
   card.disabled=complete
  })
  set(el,'.arcade-live',`${matched.size/2} van 8 paren · ${moves} ${moves===1?'beurt':'beurten'}`)
 }
 cards.forEach((card,i)=>card.onclick=()=>{
  if(locked||matched.has(i)||i===first)return
  if(first===null){first=i;paint();return}
  second=i;moves++;locked=true;paint()
  if(deck[first]===deck[second]){
   matched.add(first);matched.add(second);first=second=null;locked=false;paint()
   if(matched.size===16){endRound({el,state,game,perform,score:memoryScore(moves),summary:`Alle acht paren gevonden in ${moves} beurten!`});return}
   const next=cards.find(x=>!x.disabled);next?.focus()
  }else{
   setTimeout(()=>{
    if(!el.isConnected||!el.closest('dialog')?.open)return
    first=second=null;locked=false;paint()
   },850)
  }
 })
 paint()
}
function snow(show,state,game,perform){
 const el=base(show,state,game,perform,`<div class="arcade-play">
 <p class="arcade-instructions">In twaalf rondes verschijnt er steeds een sneeuwbal en een kerstbal. Tik de sneeuwbal aan voordat hij verdwijnt. Minder handig met tikken? Gebruik de cijfers 1–9 op je toetsenbord.</p>
 <button type="button" data-start>Start de sneeuwstorm</button>
 <p class="arcade-live" role="status">Klaar voor de start!</p>
 <div class="snow-grid" hidden>${Array.from({length:9},(_,i)=>button(`<span aria-hidden="true">·</span><small>${i+1}</small>`,`data-snow="${i}" aria-label="Veld ${i+1}, leeg"`)).join('')}</div>
 </div>`)
 if(!el)return
 const grid=el.querySelector('.snow-grid'),start=el.querySelector('[data-start]'),cards=[...grid.querySelectorAll('button')]
 let round=0,hits=0,mistakes=0,snowAt=-1,baubleAt=-1,hit=false,broke=false,running=false,timer,previous=-1
 function active(){return el.isConnected&&el.closest('dialog')?.open}
 function paint(){
  cards.forEach((card,i)=>{
   const target=i===snowAt&&!hit,bauble=i===baubleAt&&!broke
   card.dataset.snowKind=target?'target':bauble?'bauble':'empty'
   card.querySelector('span').textContent=target?'❄️':bauble?'🔴':'·'
   card.setAttribute('aria-label',`Veld ${i+1}, ${target?'sneeuwbal':bauble?'kerstbal':'leeg'}`)
  })
 }
 function stop(){
  running=false;clearTimeout(timer)
  el.removeEventListener('keydown',keys)
 }
 function advance(){
  if(!active()){stop();return}
  if(round===snowRounds){
   stop()
   endRound({el,state,game,perform,score:snowScore(hits,mistakes),summary:`Je ving ${hits} van de twaalf sneeuwballen${mistakes?' en liet '+mistakes+' kerstballen sneuvelen':''}!`})
   return
  }
  round++;hit=broke=false
  const free=Array.from({length:9},(_,i)=>i).filter(i=>i!==previous)
  snowAt=free[Math.floor(Math.random()*free.length)];previous=snowAt
  const other=Array.from({length:9},(_,i)=>i).filter(i=>i!==snowAt)
  baubleAt=other[Math.floor(Math.random()*other.length)]
  set(el,'.arcade-live',`Ronde ${round} van ${snowRounds} · ${hits} gevangen · ${mistakes} kerstballen`)
  paint();timer=setTimeout(advance,1550)
 }
 function click(i){
  if(!running||!active())return
  if(i===snowAt&&!hit){hits++;hit=true}
  else if(i===baubleAt&&!broke){mistakes++;broke=true}
  else return
  set(el,'.arcade-live',`Ronde ${round} van ${snowRounds} · ${hits} gevangen · ${mistakes} kerstballen`)
  paint()
 }
 function keys(e){if(!/^[1-9]$/.test(e.key))return;e.preventDefault();click(+e.key-1)}
 cards.forEach((card,i)=>card.onclick=()=>click(i))
 start.onclick=()=>{
  if(running)return
  running=true;start.hidden=true;grid.hidden=false
  el.addEventListener('keydown',keys);cards[0].focus()
  advance()
 }
}
function quizGame(show,state,game,perform){
 let index=0,correct=0,answered=false
 const el=base(show,state,game,perform,'<div class="arcade-play"><p class="arcade-live" role="status"></p><h4 class="quiz-question"></h4><div class="quiz-options"></div><p class="quiz-feedback" role="status"></p><button type="button" data-next hidden>Volgende vraag ›</button></div>')
 if(!el)return
 const next=el.querySelector('[data-next]'),options=el.querySelector('.quiz-options'),feedback=el.querySelector('.quiz-feedback')
 function paint(){
  answered=false
  const question=quiz[index]
  set(el,'.arcade-live',`Vraag ${index+1} van ${quiz.length}`)
  set(el,'.quiz-question',question.q)
  feedback.textContent='';feedback.removeAttribute('data-good')
  options.replaceChildren()
  question.a.forEach((answer,i)=>{
   const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=answer
   b.onclick=()=>{
    if(answered)return
    answered=true;const good=i===question.correct;if(good)correct++
    [...options.children].forEach((btn,j)=>{btn.disabled=true;btn.dataset.answer=j===question.correct?'correct':j===i?'wrong':'no'})
    feedback.textContent=(good?'Goed geraden! ':'Bijna! ')+question.why;feedback.dataset.good=good?'yes':'no'
    next.hidden=false;next.textContent=index===quiz.length-1?'Bekijk mijn score':'Volgende vraag ›';next.focus()
   }
   options.append(b)
  })
  next.hidden=true
 }
 next.onclick=()=>{
  if(!answered)return
  index++
  if(index===quiz.length){endRound({el,state,game,perform,score:quizScore(correct),summary:`Je wist ${correct} van de vijf vragen goed. ${correct===5?'Een echte kerstexpert!':'Nog een ronde?'}`})}
  else{paint();options.firstElementChild?.focus()}
 }
 paint()
}

function lightsGame(show,state,game,perform){
 const colors=[['🔴','rood'],['🟡','geel'],['🔵','blauw'],['🟢','groen']]
 let sequence=[],round=0,index=0,phase='ready',generation=0
 const el=base(show,state,game,perform,`<div class="arcade-play">
 <p class="arcade-instructions">Bekijk de lichtjes en herhaal de reeks in dezelfde volgorde. Na iedere goede ronde komt er één lichtje bij.</p>
 <p class="arcade-live" role="status">Klaar voor zes rondes?</p>
 <div class="lights-grid">${colors.map(([icon,name],i)=>button(icon,`data-light="${i}" aria-label="Lichtje ${name}" disabled`)).join('')}</div>
 <button type="button" data-light-start>Start de lichtjesketting</button>
 </div>`)
 if(!el)return
 const cards=[...el.querySelectorAll('[data-light]')],start=el.querySelector('[data-light-start]')
 function visible(){return el.isConnected&&el.closest('dialog')?.open}
 function showSequence(){
  phase='watch';index=0
  cards.forEach(c=>{c.disabled=true;c.dataset.flash='false'})
  const token=++generation
  let step=0
  const tick=()=>{
   if(!visible()||token!==generation)return
   if(step===sequence.length){
    phase='input';cards.forEach(c=>c.disabled=false)
    set(el,'.arcade-live',`Ronde ${round+1} van ${lightsRounds} · Herhaal ${sequence.length} lichtjes`)
    return
   }
   const i=sequence[step++];cards[i].dataset.flash='true'
   set(el,'.arcade-live',`Onthoud lichtje ${step}: ${colors[i][1]}`)
   setTimeout(()=>{
    if(!visible()||token!==generation)return
    cards[i].dataset.flash='false';setTimeout(tick,250)
   },650)
  }
  set(el,'.arcade-live','Kijk naar de reeks…')
  setTimeout(tick,450)
 }
 function next(){
  sequence.push(Math.floor(Math.random()*4));showSequence()
 }
 start.onclick=()=>{
  if(phase!=='ready')return
  start.hidden=true;sequence=[Math.floor(Math.random()*4)];next()
 }
 cards.forEach((card,i)=>card.onclick=()=>{
  if(phase!=='input'||!visible())return
  if(i!==sequence[index]){
   phase='done';generation++;endRound({el,state,game,perform,score:lightsScore(round),summary:`Je onthield ${round} van de zes reeksen. De lichtjes wachten op je volgende poging!`});return
  }
  index++
  set(el,'.arcade-live',`Goed! ${index}/${sequence.length} lichtjes`)
  if(index===sequence.length){
   phase='between';cards.forEach(c=>c.disabled=true);round++
   if(round===lightsRounds){endRound({el,state,game,perform,score:100,summary:'Alle zes lichtjeskettingen foutloos onthouden!'});return}
   setTimeout(()=>{if(visible()&&phase==='between')next()},700)
  }
 })
}
function slideGame(show,state,game,perform){
 const scramble=slideScramble(),icons=['','🎄','🔔','⭐','🎁','🧦','🕯️','🦌','🍪']
 let board=scramble.board,moves=0,finished=false
 const el=base(show,state,game,perform,`<div class="arcade-play">
 <p class="arcade-instructions">Tik een pakje naast het lege vak om het te verschuiven. Zet 1 t/m 8 op volgorde, met het lege vak rechtsonder.</p>
 <p class="arcade-live" role="status">0 zetten</p>
 <div class="slide-grid">${board.map((_,i)=>button('',`data-slide="${i}"`)).join('')}</div>
 <button type="button" class="secondary" data-slide-end>Ronde afsluiten</button>
 </div>`)
 if(!el)return
 const cards=[...el.querySelectorAll('[data-slide]')]
 function paint(){
  const blank=board.indexOf(0)
  cards.forEach((card,i)=>{
   const v=board[i];card.dataset.empty=String(!v)
   card.innerHTML=v?`<span aria-hidden="true">${icons[v]}</span><strong>${v}</strong>`:'·'
   card.setAttribute('aria-label',v?'Pakje '+v:'Leeg vak')
   card.disabled=!slideNeighbors(blank).includes(i)
  })
  set(el,'.arcade-live',`${moves} zetten`)
 }
 function finish(solved){
  if(finished)return
  finished=true;endRound({el,state,game,perform,score:slideScore(moves,solved),summary:solved?`Alle pakjes staan goed in ${moves} zetten!`:'Ronde afgesloten. Probeer gerust een nieuwe pakjesroute!'})
 }
 cards.forEach((card,i)=>card.onclick=()=>{
  if(finished)return
  const next=slideMove(board,i);if(!next)return
  board=next;moves++;paint();if(slideSolved(board))finish(true)
 })
 el.querySelector('[data-slide-end]').onclick=()=>finish(false)
 paint()
}
function duelGame(show,state,game,perform){
 let board=Array(9).fill(null),finished=false
 const el=base(show,state,game,perform,`<div class="arcade-play">
 <p class="arcade-instructions">Jij bent het rendier 🦌. De elf 🎅 speelt tegen je. Maak drie op een rij: horizontaal, verticaal of diagonaal.</p>
 <p class="arcade-live" role="status">Jij begint!</p>
 <div class="duel-grid">${board.map((_,i)=>button('·',`data-duel="${i}" aria-label="Vak ${i+1}, leeg"`)).join('')}</div>
 </div>`)
 if(!el)return
 const cards=[...el.querySelectorAll('[data-duel]')]
 function paint(){
  cards.forEach((card,i)=>{
   const value=board[i];card.dataset.duelPiece=value||'empty'
   card.textContent=value==='reindeer'?'🦌':value==='elf'?'🎅':'·'
   card.setAttribute('aria-label',`Vak ${i+1}, ${value==='reindeer'?'rendier':value==='elf'?'elf':'leeg'}`)
   card.disabled=!!value||finished
  })
 }
 function stop(result){
  if(!result)return false
  finished=true;paint()
  endRound({el,state,game,perform,score:duelScore(result),summary:result==='reindeer'?'Je hebt de elf verslagen!':result==='draw'?'Gelijkspel! Jullie zijn aan elkaar gewaagd.':'De elf wint deze ronde. Tijd voor revanche!'})
  return true
 }
 cards.forEach((card,i)=>card.onclick=()=>{
  if(finished||board[i])return
  board[i]='reindeer';if(stop(duelWinner(board)))return
  const response=elfMove(board);if(response!==null)board[response]='elf'
  if(stop(duelWinner(board)))return
  paint();set(el,'.arcade-live','De elf heeft gespeeld. Jij bent weer aan de beurt!')
 })
 paint()
}

export function arcade(show,state,action,perform,id='arcade'){
 const game=games.find(g=>id==='arcade-'+g.id)
 if(game)return ({vault,memory,snow,quiz:quizGame,lights:lightsGame,slide:slideGame,duel:duelGame})[game.id](show,state,game,perform)
 const completed=games.filter(g=>records(state,g.id).completed).length
 show('De Speelkamer',section(`<header class="arcade-hero"><span aria-hidden="true">🎄</span><div><div class="kicker">✦ Extra spelplezier ✦</div><h3>Jouw geheime speelkamer</h3><p>${games.length} kerstspellen, helemaal voor jou. Speel wanneer je wilt en verbeter je eigen record.</p></div></header>
 <div class="arcade-progress"><strong>${completed} van ${games.length} afgerond</strong><progress value="${completed}" max="${games.length}" aria-label="Afgeronde bonusspellen"></progress><small>Deze bonusspellen tellen niet mee voor je teammissies.</small></div>
 <div class="arcade-games">${games.map(g=>`<article class="arcade-game"><span class="arcade-icon" aria-hidden="true">${g.icon}</span><div><h4>${g.title}</h4><p>${g.intro}</p><small>${textRecord(records(state,g.id))}</small></div><button type="button" data-arc-game="${g.id}">${records(state,g.id).completed?'Speel opnieuw':'Speel'} ›</button></article>`).join('')}</div>`))
 const el=element()
 el?.querySelectorAll('[data-arc-game]').forEach(b=>b.onclick=()=>go(perform,'arcade-'+b.dataset.arcGame))
}
