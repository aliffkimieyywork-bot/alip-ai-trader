const CACHE_NAME="alip-terminal-shell-v1";
const SHELL=["./","./index.html","./style.css","./app.js","./manifest.json"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 event.respondWith(caches.match(request).then(cached=>{
  const fresh=fetch(request).then(response=>{
   if(response&&response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}
   return response;
  }).catch(()=>cached);
  return cached||fresh;
 }));
});
self.addEventListener("push",event=>{
 let data={title:"ALIP AI TRADER",body:"New market update available."};
 try{if(event.data)data={...data,...event.data.json()};}catch(e){if(event.data)data.body=event.data.text();}
 event.waitUntil(self.registration.showNotification(data.title,{body:data.body,icon:"./icon-192.png",badge:"./icon-192.png",tag:"alip-market-update"}));
});
self.addEventListener("notificationclick",event=>{event.notification.close();event.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(clients=>{for(const client of clients){if("focus"in client)return client.focus();}if(self.clients.openWindow)return self.clients.openWindow("./");}));});
