// Kleine wandelroutes aan weerszijden van het midden van een panorama.
export const helpers=['Pip','Mispel']
export function elf(i){
 const name=helpers[i],coat=i?'#b43838':'#237959',shadow=i?'#541628':'#063b30',hat=i?'#2a7255':'#b5303d'
 const leg=(id)=>`<g class="elfLeg ${id}">
  <path d="M37 78v20" stroke="#f4dcaa" stroke-width="8"/>
  <path d="M33 87h8m-8 6h8" stroke="#a72c38" stroke-width="3"/>
  <path d="M32 96h10q5 6 11 1c1 10-13 9-21 7Z" fill="#42201a" stroke="#d69450" stroke-width="1.3"/>
 </g>`
 return `<button class="walker" data-u="${i?.564:.436}" data-v="${i?.684:.71}" data-act="elf-${i}" aria-label="Vraag kerstelf ${name} om een hint">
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
