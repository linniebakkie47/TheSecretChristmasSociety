// Mission text is supplied by Beheer. Only standalone Spotify playlist URLs
// become links; every other character remains escaped as plain text.
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))

function spotifyPlaylist(line) {
  const value = line.trim()
  if (!/^https:\/\/open\.spotify\.com\/playlist\/[A-Za-z0-9]{22}(?:\?[^\s<>"']*)?$/.test(value)) return null
  try {
    const parsed = new URL(value)
    if (parsed.origin !== 'https://open.spotify.com' || parsed.username || parsed.password || parsed.hash) return null
    return value
  } catch { return null }
}

export function renderMissionBody(body) {
  return String(body ?? '').split(/\r?\n/).map(line => {
    const url = spotifyPlaylist(line)
    return url ? `<a class="spotify-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">♫ Open de gezamenlijke Spotify-playlist</a>` : escapeHtml(line)
  }).join('<br>')
}
