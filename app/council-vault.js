// Display only the aggregate progress already authorized by the server.
export function councilVault(status){
 const count=status?.open?Math.max(0,Math.min(5,Math.trunc(Number(status.count)||0))):0
 const open=!!status?.open&&!!status?.unlocked
 const locks=[[24,40],[156,40],[18,106],[162,106],[90,145]].map(([x,y],i)=>{
  const done=i<count
  return `<g transform="translate(${x} ${y})" class="vault-lock ${done?'vault-lock-open':'vault-lock-closed'}">
   <circle r="17" fill="#16251d" stroke="${done?'#a4e7a9':'#c5a368'}" stroke-width="1.5"/>
   <path d="${done?'M-6 -3V-10a6 6 0 0 1 12 0':'M-6 -3V-9a6 6 0 0 1 12 0V-3'}" fill="none" stroke="${done?'#b4efb6':'#f6d590'}" stroke-width="3" stroke-linecap="round"/>
   <rect x="-9" y="-3" width="18" height="13" rx="3" fill="${done?'#447b4d':'#ba8950'}" stroke="${done?'#cbf3cb':'#ffe1a0'}"/>
   <circle cy="2" r="2" fill="#15241d"/><path d="M0 3v3" stroke="#15241d" stroke-width="1.5"/>
  </g>`
 }).join('')
 return `<button type="button" class="councilVault" data-act="caprera" aria-label="Gezamenlijke kluis · ${count} van 5 sloten open">
  <svg viewBox="0 0 180 170" aria-hidden="true" focusable="false">
   <defs>
    <linearGradient id="cv-case" x2="1" y2="1"><stop stop-color="#63543b"/><stop offset=".35" stop-color="#c5a368"/><stop offset=".52" stop-color="#604e39"/><stop offset="1" stop-color="#26342b"/></linearGradient>
    <radialGradient id="cv-door"><stop stop-color="#5a725b"/><stop offset=".65" stop-color="#30493b"/><stop offset="1" stop-color="#13231c"/></radialGradient>
    <radialGradient id="cv-dial"><stop stop-color="#ffe4a8"/><stop offset=".56" stop-color="#bd945c"/><stop offset="1" stop-color="#5b452c"/></radialGradient>
   </defs>
   <rect x="21" y="12" width="138" height="141" rx="15" fill="#171c17" stroke="#e9c987" stroke-width="2"/>
   <rect x="27" y="18" width="126" height="129" rx="10" fill="url(#cv-case)" stroke="#151b15" stroke-width="2"/>
   <rect x="37" y="24" width="106" height="117" rx="8" fill="#0b1711" stroke="#e4bc75" stroke-width="2"/>
   <rect x="43" y="30" width="94" height="105" rx="6" fill="url(#cv-door)" stroke="#c5a368"/>
   <path d="M48 38v91m84 -91v91" stroke="#93a67e" opacity=".35"/>
   <rect x="36" y="40" width="12" height="19" rx="3" fill="#b08b58" stroke="#f4d396"/><rect x="36" y="105" width="12" height="19" rx="3" fill="#b08b58" stroke="#f4d396"/>
   <circle cx="90" cy="82" r="30" fill="#151e17" stroke="${open?'#b3edbb':'#e6c17e'}" stroke-width="3"/>
   <circle cx="90" cy="82" r="23" fill="url(#cv-dial)" stroke="#f7db9e"/>
   <circle cx="90" cy="82" r="16" stroke="#493a25" stroke-dasharray="2 3" fill="#8a693e"/>
   <circle cx="90" cy="82" r="7" fill="#332b1b" stroke="#f6dd9e"/>
   <path d="M90 60v44M68 82h44M74 66l32 32M106 66L74 98" stroke="#f2d394" stroke-width="3" stroke-linecap="round"/>
   <circle cx="90" cy="82" r="5" fill="#f3dba1" stroke="#332b1b"/>
   <path d="M119 69v25" stroke="#d3ae74" stroke-width="6" stroke-linecap="round"/>
   ${locks}
  </svg>
  <span class="councilVault-title">${open?'De kluis is open':'De vijfslotige kluis'}</span>
  <small>${count}/5 sloten open</small>
 </button>`
}
