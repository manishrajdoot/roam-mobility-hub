const CACHE='roam-shell-v1'
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE)
    const response=await fetch('/',{cache:'reload'})
    const html=await response.clone().text()
    await cache.put('/',response)
    const assets=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]).filter(p=>p.startsWith('/')||p.startsWith('./'))
    const urls=[...assets,'/manifest.webmanifest','/icons/roam-192.png','/icons/roam-512.png','/icons/roam.svg'].map(p=>new URL(p,self.location.origin+'/').href)
    await cache.addAll([...new Set(urls)])
    await self.skipWaiting()
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('roam-shell-')&&key!==CACHE)await caches.delete(key);await self.clients.claim()})())
})
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return
  if(event.request.mode==='navigate'){
    event.respondWith((async()=>{
      try{
        const response=await fetch(event.request)
        if(response.ok&&url.pathname==='/'){const cache=await caches.open(CACHE);await cache.put('/',response.clone())}
        return response
      }catch{return caches.match('/')}
    })())
    return
  }
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE)
    const cached=await cache.match(event.request)
    if(cached)return cached
    const response=await fetch(event.request)
    if(response.ok)await cache.put(event.request,response.clone())
    return response
  })())
})
