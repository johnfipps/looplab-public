// Scoped to /listen/ only. Keep the classroom app and its cache independent.
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).catch(async()=>{
  const cache=await caches.open('sound-check-v1');
  return await cache.match(e.request,{ignoreSearch:true})||Response.error();
 }));
});
