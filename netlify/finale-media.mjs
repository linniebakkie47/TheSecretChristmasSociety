import deploymentConfig from './finale-media-config.mjs'

// Netlify buffers synchronous responses (6 MB); keep the private binary comfortably
// below that limit, including binary encoding overhead. No static URL or storage.
export const maxFinaleBytes=3_500_000
const validTrack=url=>typeof url==='string'&&/^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]{22}$/.test(url)
function readConfig(config){
 const base64=config?.videoBase64
 if(typeof base64!=='string'||!base64||base64.length%4!==0||base64.length>Math.ceil(maxFinaleBytes/3)*4)return null
 const first=Buffer.from(base64.slice(0,32),'base64')
 if(first.length<12||first.toString('ascii',4,8)!=='ftyp')return null
 const length=base64.length/4*3-(base64.endsWith('==')?2:base64.endsWith('=')?1:0)
 if(length>maxFinaleBytes||length<12)return null
 const music=validTrack(config.trackUrl)?{
  trackUrl:config.trackUrl,trackTitle:typeof config.trackTitle==='string'?config.trackTitle.slice(0,120):''
 }:{}
 return {base64,length,info:{videoUrl:'/api/finale-video',...music}}
}
export function createFinaleMedia(config=deploymentConfig){
 const media=readConfig(config)
 let bytes
 function visible(g,now){
  // Do not infer completion from a photo, Caprera code, role, or client state.
  return !!media&&!!g.winter&&g.missions.some(m=>m.finale&&m.repaired===true&&m.at<=now)
 }
 return {
  view(g,now){return visible(g,now)?{...media.info}:null},
  authorize(g,now){return visible(g,now)},
  // The caller MUST have authenticated the session and authorized the actual
  // restored Noordster before asking this method for a response.
  response(req){
   if(!media)return new Response(null,{status:404,headers:{'Cache-Control':'private, no-store'}})
   bytes??=Buffer.from(media.base64,'base64')
   if(bytes.length!==media.length)return new Response(null,{status:404,headers:{'Cache-Control':'private, no-store'}})
   const size=bytes.length,headers=new Headers({
    'Content-Type':'video/mp4','Accept-Ranges':'bytes','Cache-Control':'private, no-store, max-age=0',
    'X-Content-Type-Options':'nosniff','Content-Disposition':'inline'
   })
   const range=req.headers.get('Range')
   let start=0,end=size-1,status=200
   if(range){
    const fail=()=>new Response(null,{status:416,headers:new Headers([...headers,['Content-Range','bytes */'+size]])})
    const match=/^bytes=(\d*)-(\d*)$/.exec(range.trim())
    if(!match||(!match[1]&&!match[2]))return fail()
    if(!match[1]){
     const suffix=Number(match[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return fail()
     start=Math.max(0,size-suffix)
    }else{
     start=Number(match[1]);end=match[2]?Number(match[2]):size-1
     if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||start>end)return fail()
     end=Math.min(end,size-1)
    }
    status=206;headers.set('Content-Range',`bytes ${start}-${end}/${size}`)
   }
   headers.set('Content-Length',String(end-start+1))
   return new Response(req.method==='HEAD'?null:bytes.subarray(start,end+1),{status,headers})
  }
 }
}
export const deployedFinaleMedia=createFinaleMedia()
