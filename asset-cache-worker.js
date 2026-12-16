/* Content-addressed cache for static release assets only. Never cache HTML,
   scripts, saves, API requests, or unrelated pages. */
'use strict';
const version=new URL(self.location.href).searchParams.get('v')||'';
importScripts('./asset-manifest.js?v='+encodeURIComponent(version));
const CACHE='abyss-assembler-assets-v1';
const base=new URL('./',self.location.href);
const files=new Map(self.AbyssAssetManifest.files.map(([path,size,hash])=>[new URL(path,base).pathname,{size,hash}]));
const cacheKey=hash=>new URL('/__abyss_assembler_asset__/'+hash,base.origin).href;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==base.origin||req.cache==='reload'||req.cache==='no-store')return;
 const file=files.get(url.pathname);if(!file)return;
 event.respondWith((async()=>{
  let hit;
  try{hit=await (await caches.open(CACHE)).match(cacheKey(file.hash));}catch{}
  if(!hit)return fetch(req);
  const range=req.headers.get('Range');if(!range)return hit;
  // Native audio/video elements may request byte ranges. Slice the complete
  // local response rather than silently sending another network request.
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match||(!match[1]&&!match[2]))return fetch(req);
  const size=file.size;
  let start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
  let end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
  if(start>=size||start>end||!Number.isSafeInteger(start)||!Number.isSafeInteger(end))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  const body=(await hit.blob()).slice(start,end+1);
  const headers=new Headers(hit.headers);
  headers.set('Content-Length',String(body.size));headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);headers.set('Accept-Ranges','bytes');
  return new Response(body,{status:206,headers});
 })());
});
