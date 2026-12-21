self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',e=>{
 let item={}
 try{item=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(item.title||'De kerstbel',{
  body:item.body||'Er is nieuws in het genootschap.',tag:item.tag,
  icon:'/icons/star-192.png',data:{action:item.action||'board'}
 }))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const action=e.notification.data?.action||'board'
 e.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window'})
  const tab=windows.find(c=>new URL(c.url).pathname==='/')
  if(tab){await tab.focus();tab.postMessage({action});return}
  await self.clients.openWindow('/?open='+encodeURIComponent(action))
 })())
})
