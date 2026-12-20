// Kleine wandelroutes aan weerszijden van het midden van een panorama.
export const helpers=['Pip','Mispel']
export function elf(i){
 const name=helpers[i],coat=i?'#b43838':'#237959',shadow=i?'#541628':'#063b30',hat=i?'#2a7255':'#b5303d'
 const leg=(id)=>`<g class="elfLeg ${id}">
  <path d="M37 78v20" stroke="#f4dcaa" stroke-width="8"/>
  <path d="M33 87h8m-8 6h8" stroke="#a72c38" stroke-width="3"/>
  <path d="M32 96h10q5 6 11 1c1 10-13 9-21 7Z" fill="#42201a" stroke="#d69450" stroke-width="1.3"/>
 </g>`
 return `<button class="walker" hidden data-act="elf-${i}" aria-label="Vraag kerstelf ${name} om een hint">
 <svg viewBox="0 0 84 112" aria-hidden="true">
 <defs>
 <linearGradient id="coat${i}"><stop stop-color="${shadow}"/><stop offset=".62" stop-color="${coat}"/><stop offset="1" stop-color="${shadow}"/></linearGradient>
 <radialGradient id="face${i}" cx=".63" cy=".35"><stop stop-color="${i?'#efb17f':'#ffe6b6'}"/><stop offset="1" stop-color="${i?'#995737':'#da8455'}"/></radialGradient>
 <radialGradient id="glow${i}"><stop stop-color="#fff6bb"/><stop offset=".3" stop-color="#ffbf3a" stop-opacity=".8"/><stop offset="1" stop-color="#ff981a" stop-opacity="0"/></radialGradient>
 </defs>
 <ellipse cx="39" cy="105" rx="28" ry="5" fill="#0c0705" opacity=".55"/>
 ${leg('rear')}${leg('near')}
 <g class="elfCoat">
 <path d="M44 62q12 9 19-1" fill="none" stroke="${coat}" stroke-width="9" stroke-linecap="round"/>
 <path d="M62 65q3 7 9 0l-2-8-7 1Z" fill="#b33334"/>
 <g class="elfLamp">
 <circle cx="67" cy="78" r="20" fill="url(#glow${i})"/>
 <path d="M63 73q4-14 8 0M61 73h12l-2 12h-8Z" stroke="#62360f" stroke-width="2" fill="#ffe687"/>
 <path d="M60 73h14l-7-6Z" fill="#ae6a27"/>
 </g>
 <path d="M29 56q-5 12-10 29l13-1 6 6 6-6 13 1-7-29Z" fill="url(#coat${i})" stroke="#d7a752" stroke-width="1.5"/>
 <path d="M24 74q15 4 29-1" stroke="#392416" stroke-width="6" fill="none"/>
 <rect x="39" y="72" width="9" height="7" stroke="#f8c56d" fill="none" stroke-width="2"/>
 <g class="elfArm"><path d="M30 63q-6 9-13 10" stroke="${coat}" fill="none" stroke-width="10" stroke-linecap="round"/><circle cx="15" cy="74" r="6" fill="#9e2335"/><path d="M18 67l5 10" stroke="#ffe6aa" stroke-width="4"/></g>
 <path d="M23 52L35 67l6-8 6 7 7-14" fill="#ffdfa1"/>
 <circle cx="41" cy="66" r="2.7" fill="#ffcd56"/>
 <circle cx="39" cy="40" r="20" fill="#552715"/>
 <path d="M29 44Q15 35 10 36q5 17 20 15M54 43l15-9q-2 15-15 17" fill="#df9468" stroke="#814632"/>
 <ellipse cx="42" cy="43" rx="16" ry="15" fill="url(#face${i})"/>
 <path d="M24 43q10 3 12-10 4 7 21 3L43 24l-19 6Z" fill="#673219"/>
 <g fill="#29110a"><ellipse cx="40" cy="43" rx="2" ry="3"/><ellipse cx="53" cy="42" rx="2" ry="3"/></g>
 <ellipse cx="35" cy="49" rx="4" ry="2.5" fill="#d45741" opacity=".7"/>
 <path d="M42 50q5 5 10-1" stroke="#8b332c" stroke-width="1.6" stroke-linecap="round" fill="none"/>
 <g class="elfCap">
 <path d="M20 33Q17 14 6 19C22-4 42 7 59 32Z" fill="${hat}" stroke="#db9750" stroke-width="1.3"/>
 <path d="M22 22q3-10 14-10" stroke="#fff1bc" opacity=".42" stroke-width="3" fill="none"/>
 <circle cx="8" cy="19" r="5" fill="#ffcf60"/>
 <path d="M21 34Q39 27 58 33" stroke="#ffe6ad" stroke-width="8" stroke-linecap="round" fill="none"/>
 </g></g></svg></button>`
}

export const workshop=`<button hidden class="walker cookie" data-act="cookie" aria-label="Kruimel de peperkoekkoerier">
<svg viewBox="0 0 84 112" aria-hidden="true">
 <defs><radialGradient id="spice"><stop stop-color="#df9c50"/><stop offset="1" stop-color="#a44c1f"/></radialGradient></defs>
 <ellipse cx="41" cy="104" rx="33" ry="5" fill="#180a04" opacity=".48"/>
 <g stroke-linecap="round" fill="none">
 ${['rear','near'].map(c=>`<g class="elfLeg ${c}"><path d="M37 74v22l8 1" stroke="#af5722" stroke-width="16"/><path d="M31 89l4-3 5 3 4-3" stroke="#fff1d2" stroke-width="3"/></g>`).join('')}
 <g class="elfCoat">
 <path d="M39 54l23 10" stroke="#b96325" stroke-width="15"/>
 <rect x="22" y="41" width="36" height="43" rx="15" fill="url(#spice)" stroke="#783312"/>
 <g class="elfArm"><path d="M31 60L12 73" stroke="#b86024" stroke-width="16"/><path d="M16 63l5 2-1 6 5 2" stroke="#fff6d3" stroke-width="3"/></g>
 <circle cx="42" cy="29" r="24" fill="url(#spice)" stroke="#81300c" stroke-width="2"/>
 <circle cx="42" cy="29" r="20" stroke="#fff3cd" stroke-width="2.5" stroke-dasharray="2 3"/>
 <g fill="#36170c"><circle cx="39" cy="25" r="3"/><circle cx="54" cy="25" r="3"/></g>
 <path d="M37 35Q46 45 55 34" stroke="white" stroke-width="3"/>
 <path d="M24 46l15 7-14 8Zm31 0-16 7 15 8Z" fill="#b61929"/>
 <circle cx="40" cy="53" r="5" fill="#e1b758"/>
 <circle cx="44" cy="66" r="4" fill="#275335"/><circle cx="44" cy="77" r="4" fill="#9c1521"/>
 <g transform="rotate(-12 65 54)"><rect x="50" y="44" width="30" height="19" fill="#fff0bd" stroke="#703311"/>
 <path d="M50 44l15 12 15-12" stroke="#703311"/><circle cx="65" cy="55" r="4" fill="#98172b"/></g>
 </g></g></svg></button>
 <svg hidden class="parcel" viewBox="0 0 36 36" aria-hidden="true">
 <path d="M18 11C-6-4 18 0 18 11C18 0 42-4 18 11" fill="none" stroke="#ffda77" stroke-width="3"/>
 <rect x="4" y="12" width="28" height="22" rx="2" fill="#a61829" stroke="#ffd679"/>
 <path d="M3 11H33V17H3Z" fill="#da3b3a" stroke="#602015"/><path d="M15 10h6v24h-6Z" fill="#ffda77"/></svg>`

// Feet and apparent height in a 560 × 280 projection of each room.
// A foreground desk hides ankles along the middle of the far walkway.
const paths={
 salon:[[202,181,19],[235,181,20],[278,181,20],[327,181,20],[363,182,21]],
 bibliotheek:[[91,187,26],[135,180,22],[198,180,20],[280,180,20],[397,178,21],[467,186,25]],
 team:[[195,174,20],[245,170,18],[290,170,18],[352,173,20],[380,178,21]],
 kaart:[[134,175,21],[211,170,19],[285,175,20],[351,172,19],[422,179,22]],
 schat:[[24,201,30],[87,190,27],[151,188,23],[184,171,20]],
 beheer:[[85,194,26],[134,186,22],[167,177,20]]
}
const stairs=[[0,183,173,23],[1,197,174,23],[2,213,175,23],[4,213,175,23],[5.6,182,175,23],[8,184,139,19],[10.4,195,103,14],[11.3,198,100,14],[13.7,184,139,19],[16,183,173,23]]
const runner=[[0,115,180,21],[1,176,178,21],[3,283,175,20],[5,399,178,21],[6,462,180,22]]
function sample(path,t){
 let i=1
 while(i<path.length-1&&path[i][0]<t)i++
 const [a,x,y,h]=path[i-1],[b,u,v,z]=path[i]
 const f=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return {x:x+(u-x)*f,y:y+(v-y)*f,h:h+(z-h)*f,dir:Math.sign(u-x),still:u===x&&y===v}
}
function route(room,t,i){
 if(room==='hal'){
  const p=sample(stairs,t)
  if(t>5.6){
   const step=(175-p.y)/6
   p.y=175-6*(Math.floor(step)+Math.min(1,(step%1)*1.6))
   p.y-=Math.sin(step*Math.PI*2)**2*1.1
  }
  if(i){
   // Walk from the right staircase to meet Pip in the clear strip behind the table.
   p.x=560-p.x-Math.max(0,Math.min(1,t/2,(5.6-t)/1.6))*93
   p.dir=t<=4?-1:t<5.6?1:-p.dir
  }
  return p
 }
 const path=paths[room]
 const points=path.map(([x,y,h],k)=>[k*6/(path.length-1),x,y,h])
 const pos=t<3?t:t<5?3:t<11?(11-t)*.5:0
 const p=sample(points,i?6-pos*.74:pos*.74)
 p.dir=(i?-1:1)*(t>=5&&t<11?-1:1)
 p.still=t>=3&&t<5||t>=11
 if(room==='schat'&&i)p.x=560-p.x
 if(room==='beheer'&&i)p.x=560-p.x
 return p
}
export function animateWorkshop(stage,pano,room){
 const [pip,mis,crumb]=stage.querySelectorAll('.walker'),gift=stage.querySelector('.parcel')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let elapsed=0,prev=0,id,lastRoom
 function loop(now){
  id=requestAnimationFrame(loop)
  if(now-prev<32)return
  const dt=Math.min(.09,(now-prev)/1000)
  prev=now
  if(document.hidden||document.querySelector('dialog[open]'))return
  const name=room()
  if(name!==lastRoom){elapsed=1.35;lastRoom=name}
  if(!reduce.matches&&!stage.querySelector('.walker:active,.walker:focus-visible'))elapsed+=dt
  const t=reduce.matches?2:elapsed%16
  const {w,h,point}=pano.camera()
  const start=name==='hal'?2.35:3.3
  const toss=!reduce.matches&&t>=start-.32&&t<start+1.54
  function move(node,p){
   const a=point(p.x,p.y),top=point(p.x,p.y-p.h)
   const size=Math.max(32,Math.min(h*.15,a.y-top.y))
   node.hidden=a.behind||a.x< -size||a.x>w+size
   if(node.hidden)return null
   const dir=p.dir||1
   node.style.transform=`translate3d(${a.x-42}px,${a.y-105}px,0) scale(${dir*size/105},${size/105})`
   node.classList.toggle('rest',p.still)
   node.classList.toggle('catching',toss&&node!==crumb)
   const edge={schat:[176,387,155],beheer:[160,396,159],bibliotheek:[179,390,168],team:[196,370,167],salon:[218,344,184],kaart:[200,380,174]}[name]
   const clip=edge&&p.x>edge[0]&&p.x<edge[1]?Math.max(0,(p.y-edge[2])/p.h*105+7):0
   node.style.clipPath=clip?'inset(0 0 '+clip+'px 0)':''
   return {x:a.x+dir*size*.24,y:a.y-size*.5,size}
  }
  const left=move(pip,route(name,t,0)),right=move(mis,route(name,t,1))
  const f=Math.min(1,Math.max(0,(t-start)/1.18))
  gift.toggleAttribute('hidden',!(toss&&left&&right))
  if(toss&&left&&right){
   const x=right.x+(left.x-right.x)*f
   const y=right.y+(left.y-right.y)*f-Math.min(h*.145,Math.abs(left.x-right.x)*.58+30)*4*f*(1-f)
   gift.style.transform=`translate3d(${x-18}px,${y-18}px,0) rotate(${360*f}deg) scale(${(left.size+right.size)/185})`
  }
  if(t>6&&t<12&&!reduce.matches){
   const p=name==='hal'?sample(runner,t-6):route(name,(t-6)*.5,0)
   if(name!=='hal'){
    const path=paths[name]
    p.x=path[0][0]+(path.at(-1)[0]-path[0][0])*(t-6)/6
   }
   if(name==='schat'||name==='beheer'){
    p.x=120+320*(t-6)/6
    p.y=165;p.h=26
   }
   crumb.style.opacity=Math.min(1,(t-6)*4,(12-t)*4)
   p.h*=.88;p.still=false
   move(crumb,p)
  }else crumb.hidden=true
 }
 id=requestAnimationFrame(loop)
 return ()=>cancelAnimationFrame(id)
}
