import {getDatabase} from '@netlify/database'
import {claim,deliver,settle} from '../bells.mjs'
export const config={schedule:'* * * * *'}
async function change(db,fn){
 const client=await db.pool.connect()
 try{
  await client.query('BEGIN')
  const {rows:[{game}]}=await client.query('SELECT game FROM society_game WHERE id=1 FOR UPDATE')
  if(game.bells){
   const out=fn(game)
   await client.query('UPDATE society_game SET game=$1 WHERE id=1',[JSON.stringify(game)])
   await client.query('COMMIT')
   return out
  }
  await client.query('ROLLBACK')
 }catch(e){await client.query('ROLLBACK');throw e}
 finally{client.release()}
}
export default async function(){
 const db=getDatabase()
 const batch=await change(db,g=>({keys:g.bells.keys,jobs:claim(g,Date.now())}))
 if(batch?.jobs.length){
  const results=await deliver(batch.keys,batch.jobs)
  await change(db,g=>settle(g,results))
 }
 return new Response(null,{status:204})
}
