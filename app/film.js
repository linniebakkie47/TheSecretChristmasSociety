const music=new Audio('media/noordster.m4a')
music.loop=true
music.volume=.24
let wanted=false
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
dialog.onclose=()=>{movie.pause();sync()}
movie.onended=()=>dialog.close()
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)movie.pause()
 sync()
})
export function playIntro(){
 music.pause()
 dialog.showModal()
 movie.currentTime=0
 movie.play().catch(()=>{})
}
