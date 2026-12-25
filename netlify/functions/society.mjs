import {getDatabase} from '@netlify/database'
import {play,hash} from '../game.mjs'
import {isAdmin} from '../initial.mjs'
import {deployedFinaleMedia} from '../finale-media.mjs'

export const config={path:'/api/:route'}
let db
export default async function handler(req){
 const headers=new Headers({'Cache-Control':'private, no-store'})
 const reply=(value,status=200)=>Response.json(value,{status,headers})
 const url=new URL(req.url),route=url.pathname.split('/').pop()
 if(req.headers.get('origin')&&req.headers.get('origin')!==url.origin)return reply({error:'Onbekende herkomst'},403)
 const film=route==='finale-video'
 const read=['state','admin','health'].includes(route)||film
 if(read?(film?!['GET','HEAD'].includes(req.method):req.method!=='GET'):req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Ongeldig verzoek'},405)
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
  // The row is locked, authenticated activation is single-use, and no new game state
  // has been written. Archive the original game and photos in the same transaction.
  if(route==='winter-start'){
   await client.query('CREATE TABLE IF NOT EXISTS society_winter_archive (id integer PRIMARY KEY, created_at timestamptz DEFAULT now(), game jsonb NOT NULL, paintings jsonb NOT NULL)')
   const saved=await client.query(`INSERT INTO society_winter_archive(id,game,paintings)
    SELECT id,game,(SELECT COALESCE(jsonb_agg(to_jsonb(p)), '[]'::jsonb) FROM society_paintings p)
    FROM society_game WHERE id=1 RETURNING created_at`)
   if(saved.rowCount!==1)throw Error('Archive unavailable')
   output.archived=saved.rows[0].created_at
  }
  if(route==='done'||route==='gallery-add'&&!output.duplicate){
   await client.query('INSERT INTO society_paintings(mission,team,photo) VALUES($1,$2,$3)',[output.mission,output.team,output.photo])
   delete output.photo
  }
  if(route==='painting'){
   const pic=await client.query('SELECT photo FROM society_paintings WHERE mission=$1 AND team=$2',[output.mission,output.team])
   output.photo=pic.rows[0]?.photo
  }
  if(!read&&route!=='painting')await client.query('UPDATE society_game SET game=$1 WHERE id=1',[JSON.stringify(game)])
  await client.query('COMMIT')
  if(film)return deployedFinaleMedia.response(req)
  return reply(output)
 }catch(e){
  if(client)await client.query('ROLLBACK').catch(()=>{})
  headers.delete('Set-Cookie')
  if(!e.http)console.error('Database',e.code||e.name)
  return reply({error:e.http?e.message:'Het archief is tijdelijk niet bereikbaar.'},e.http||503)
 }finally{client?.release()}
}
