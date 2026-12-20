
'use strict';
const rev='wildcrew-mobile-v2',mediaCache=rev+'-media';
const base=self.registration.scope;
const root=new URL(base);
const full=new URL('lite/',base).href;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim();
 for(const key of await caches.keys())if(/^wildcrew-mobile-v\d+-media$/.test(key)&&key!==mediaCache)await caches.delete(key)
})()));
function requestOK(r){return r.ok&&!r.redirected}
async function loadMedia(request){
 let cache;
 try{
  cache=await caches.open(mediaCache);
  const saved=await cache.match(request);
  if(saved)return saved
 }catch{}
 let response;
 for(let n=0;n<2;n++){
  try{
   response=await fetch(request);
   if(response.ok||response.status<500)break
  }catch(e){if(n===1)throw e}
 }
 if(cache&&requestOK(response)&&/^(image|audio)\//.test(response.headers.get('content-type')||'')){
  try{await cache.put(request,response.clone())}catch{}
 }
 return response
}
async function savedTrip(){
 try{
  const keys=(await caches.keys()).filter(k=>/^wildcrew-mobile-v\d+-complete$/.test(k)).reverse();
  for(const k of keys){
   const item=await (await caches.open(k)).match(full);
   if(item)return item
  }
 }catch{}
}
async function openGame(request){
 const online=fetch(request).catch(()=>null);
 const backup=await savedTrip();
 if(!backup)return await online||Response.error();
 const fresh=await Promise.race([online,new Promise(res=>setTimeout(()=>res(null),3200))]);
 if(fresh&&fresh.ok)return fresh;
 return backup
}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==root.origin||url.search||req.headers.has('range'))return;
 if(req.mode==='navigate'&&[root.pathname,root.pathname+'index.html',root.pathname+'lite/'].includes(url.pathname)){
  event.respondWith(openGame(req));
 }else if(url.pathname.startsWith(root.pathname+'assets/')&&/\.(webp|jpg|svg|mp3)$/.test(url.pathname)){
  event.respondWith(loadMedia(req))
 }
})

