const music=new Audio('media/noordster.m4a')
music.loop=true
music.volume=.24
let wanted=false,finish=null
const dialog=document.createElement('dialog')
dialog.id='intro'
dialog.innerHTML='<button class="secondary" aria-label="Film sluiten">Sluiten ×</button><video controls playsinline preload="none" aria-label="Introfilm Operatie Noordpool" src="media/operatie-noordpool.mp4"></video>'
document.body.append(dialog)
const movie=dialog.querySelector('video')
export function soundtrack(on){
 wanted=on
 if(!on||document.hidden||dialog.open)music.pause()
 else music.play().catch(()=>{})
}
function sync(){soundtrack(wanted)}
dialog.querySelector('button').onclick=()=>dialog.close()
dialog.onclose=()=>{movie.pause();finish?.();finish=null;sync()}
movie.onended=()=>dialog.close()
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)movie.pause()
 sync()
})
const replay=document.createElement('button')
replay.textContent='▷ Start de film met geluid'
replay.hidden=true
dialog.prepend(replay)
function start(){
 replay.hidden=true
 movie.play().catch(()=>{if(dialog.open)replay.hidden=false})
}
replay.onclick=start
movie.onplaying=()=>{replay.hidden=true}
movie.onerror=()=>{replay.textContent='Film niet geladen · opnieuw proberen';replay.hidden=false}
export function playIntro(onClose,scope=false){
 const src=scope?'media/verrekijker.mp4':'media/operatie-noordpool.mp4'
 if(movie.getAttribute('src')!==src)movie.src=src
 movie.setAttribute('aria-label',scope?'Door de verrekijker · De breuk':'Introfilm Operatie Noordpool')
 replay.textContent='▷ Start de film met geluid'
 finish=typeof onClose==='function'?onClose:null
 music.pause()
 dialog.showModal()
 movie.currentTime=0
 start()
}
