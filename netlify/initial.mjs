import {verify} from 'node:crypto'
// Only the public verification key ships. The signing key was discarded.
const key="-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEABrMGLMC/qeW+7qIZj8Q36g8lJ3SkjUULXmX4NScgD5k=\n-----END PUBLIC KEY-----\n"
export function isAdmin(code){
 return /^[A-Za-z0-9_-]{86}$/.test(code)&&verify(null,Buffer.from('bakkie.space/society/admin/v1'),key,Buffer.from(code,'base64url'))
}
