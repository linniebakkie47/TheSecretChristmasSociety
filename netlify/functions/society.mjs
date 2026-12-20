import {getDatabase} from '@netlify/database'
import {play,hash} from '../game.mjs'
import {isAdmin} from '../initial.mjs'

export const config={path:'/api/:route'}
let db
export default async function handler(req){
 const headers=new Headers({'Cache-Control':'private, no-store'})
 const reply=(value,status=200)=>Response.json(value,{status,headers})
 const url=new URL(req.url),route=url.pathname.split('/').pop()
 if(req.headers.get('origin')&&req.headers.get('origin')!==url.origin)return reply({error:'Onbekende herkomst'},403)
 const read=['state','admin','health'].includes(route)
 if(read?req.method!=='GET':req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Ongeldig verzoek'},405)
 const token=hash(req.headers.get('cookie')?.match(/(?:^|; *)session=([a-f0-9]{64})/)?.[1]||'')
 if(!read&&Number(req.headers.get('content-length'))>850000)return reply({error:'Te groot'},413)
 const data=read?{}:await req.json().catch(()=>null)
 if(!data||typeof data!=='object')return reply({error:'Ongeldige invoer'},400)
 let client
 try{
  db??=getDatabase()
  client=await db.pool.connect()
  if(route==='health'){
   const result=await client.query('SELECT id FROM society_game WHERE id=1')
   return reply({ready:result.rowCount===1})
  }
  await client.query('BEGIN')
  const result=await client.query('SELECT game FROM society_game WHERE id=1'+(read||route==='painting'?'':' FOR UPDATE'))
  const game=result.rows[0].game
  let output
  try{
   output=play(game,route,data,token,headers,isAdmin)
  }catch(err){
   if(route!=='login'||err.http!==401||!game.shortFailures)throw err
   await client.query('UPDATE society_game SET game=$1 WHERE id=1',[JSON.stringify(game)])
   await client.query('COMMIT')
   return reply({error:err.message},401)
  }
  if(route==='done'){
   await client.query('INSERT INTO society_paintings(mission,team,photo) VALUES($1,$2,$3)',[output.mission,output.team,output.photo])
   delete output.photo
  }
  if(route==='painting'){
   const pic=await client.query('SELECT photo FROM society_paintings WHERE mission=$1 AND team=$2',[output.mission,output.team])
   output.photo=pic.rows[0]?.photo
  }
  if(!read&&route!=='painting')await client.query('UPDATE society_game SET game=$1 WHERE id=1',[JSON.stringify(game)])
  await client.query('COMMIT')
  return reply(output)
 }catch(e){
  if(client)await client.query('ROLLBACK').catch(()=>{})
  headers.delete('Set-Cookie')
  if(!e.http)console.error('Database',e.code||e.name)
  return reply({error:e.http?e.message:'Het archief is tijdelijk niet bereikbaar.'},e.http||503)
 }finally{client?.release()}
}
