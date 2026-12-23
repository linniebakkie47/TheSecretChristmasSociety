import assert from 'node:assert/strict'
import {renderMissionBody} from '../app/mission-text.js'

const url = 'https://open.spotify.com/playlist/0123456789ABCDEFGHIJKL?si=demo&pt=fake-token&utm_source=copy-link'
const result = renderMissionBody(`Ieder teamlid kiest thuis één nummer.\n${url}\nMaak een foto.`)
assert.match(result, /href="https:\/\/open\.spotify\.com\/playlist\/0123456789ABCDEFGHIJKL\?si=demo&amp;pt=fake-token&amp;utm_source=copy-link"/)
assert.match(result, /target="_blank" rel="noopener noreferrer"/)
assert.match(result, /Open de gezamenlijke Spotify-playlist/)
assert.match(result, /^Ieder teamlid kiest thuis één nummer\.<br>/)
assert.match(result, /<br>Maak een foto\.$/)
assert.equal(renderMissionBody('<script>&"\'\nVeilig'), '&lt;script&gt;&amp;&quot;&#39;<br>Veilig')
for (const unsafe of ['javascript:alert(1)', 'http://open.spotify.com/playlist/0123456789ABCDEFGHIJKL', 'https://open.spotify.com.evil.example/playlist/0123456789ABCDEFGHIJKL', 'https://open.spotify.com/playlist/0123456789ABCDEFGHIJKL?x=" onclick="alert(1)', 'https://open.spotify.com@evil.example/playlist/0123456789ABCDEFGHIJKL', 'https://open.spotify.com/track/0123456789ABCDEFGHIJKL']) {
  assert.doesNotMatch(renderMissionBody(unsafe), /<a\b/)
}
console.log('Spotify playlist links, HTML escaping, and unsafe URL rejection verified')
