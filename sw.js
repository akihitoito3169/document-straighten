/* 書類まっすぐ補正：オフライン用の保存（Service Worker） */
const V='ds-v1';
const APP=['./document-straighten.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const BIG=['https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.9.0-release.1/dist/opencv.js'];

self.addEventListener('install',e=>{
 e.waitUntil((async()=>{
  const c=await caches.open(V);
  await c.addAll(APP);
  /* 大きいライブラリは、保存できなくてもインストールは成功させる */
  await Promise.allSettled(BIG.map(u=>c.add(new Request(u,{mode:'no-cors'}))));
  self.skipWaiting();
 })());
});

self.addEventListener('activate',e=>{
 e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==V)await caches.delete(k);
  await self.clients.claim();
 })());
});

self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(u.origin===location.origin){
  /* アプリ本体：ネット優先（更新がすぐ反映される）。ネットがなければ保存した版を使う */
  e.respondWith((async()=>{
   try{
    const res=await fetch(r);
    if(res.ok){const c=await caches.open(V);c.put(r,res.clone())}
    return res;
   }catch(_){
    const m=await caches.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await caches.match('./document-straighten.html'):null);
    return m||Response.error();
   }
  })());
 }else if(/(^|\.)jsdelivr\.net$|projectnaptha\.com$/.test(u.hostname)){
  /* ライブラリ・日本語データ：一度保存したらキャッシュ優先 */
  e.respondWith((async()=>{
   const m=await caches.match(r);
   if(m)return m;
   const res=await fetch(r);
   if(res.ok||res.type==='opaque'){const c=await caches.open(V);c.put(r,res.clone())}
   return res;
  })());
 }
});
