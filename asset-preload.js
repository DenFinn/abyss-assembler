/* Download-only startup cache: do not decode every image or audio file. */
(function(root){
'use strict';
const CACHE='abyss-assembler-assets-v1';
const base=new URL('./',document.currentScript.src);
const manifest=root.AbyssAssetManifest;
const cacheKey=hash=>new URL('/__abyss_assembler_asset__/'+hash,base.origin).href;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function openPersistentCache(){
 if(!navigator.serviceWorker||!root.caches||!root.isSecureContext)return null;
 try{
  const url=new URL('asset-cache-worker.js?v='+manifest.version,base).href;
  const registration=await Promise.race([navigator.serviceWorker.register(url,{scope:base.href,updateViaCache:'none'}),pause(3500).then(()=>null)]);
  if(!registration)return null;
  // A newly installed worker claims this very page; an older worker must not
  // count as proof that the newly published resource hashes can be served.
  for(let i=0;i<15;i++){
   if(navigator.serviceWorker.controller?.scriptURL===url)return await caches.open(CACHE);
   await pause(200);
  }
 }catch(e){console.warn('Persistent game asset cache unavailable',e);}
 return null;
}
async function download({onProgress=()=>{}}={}){
 if(!['http:','https:'].includes(location.protocol))return {skipped:true,persistent:false};
 if(!manifest?.files?.length)throw Error('Missing release asset manifest');
 const files=[...manifest.files].sort((a,b)=>a[1]-b[1]),total=files.reduce((n,e)=>n+e[1],0);
 let cache=null,persistent=false,index=0,bytes=0,count=0,cacheHits=0,stopped=false;
 const active=new Map();let lastNotify=0;
 const notify=(force=false)=>{const now=performance.now();if(!force&&now-lastNotify<100)return;lastNotify=now;onProgress({bytes:Math.min(total,bytes+[...active.values()].reduce((a,b)=>a+b,0)),total,count,files:files.length,cacheHits,persistent});};
 // Show progress immediately; do not leave the screen waiting on a worker registration.
 notify(true);
 cache=await openPersistentCache();persistent=Boolean(cache);
 async function load(entry){
  const [path,size,hash]=entry,key=cacheKey(hash),url=new URL(path,base).href;
  if(cache){
   try{if(await cache.match(key)){cacheHits++;return;}}
   catch{cache=null;persistent=false;}
  }
  let last;
  for(let attempt=0;attempt<3;attempt++){
   if(stopped)throw Error('Download interrupted');
   const controller=new AbortController();let timer;
   const resetTimeout=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),20000);};
   resetTimeout();active.set(path,0);
   try{
    // Reuse normal HTTP cache even when a persistent cache is available.
    const response=await fetch(url,{cache:attempt?'reload':'force-cache',signal:controller.signal});
    if(!response.ok||response.status!==200)throw Error('HTTP '+response.status);
    let body;
    if(response.body?.getReader){
     const reader=response.body.getReader(),data=new Uint8Array(size);let received=0;
     while(true){const {done,value}=await reader.read();if(done)break;resetTimeout();
      if(received+value.byteLength>size){await reader.cancel();throw Error('Unexpected resource size');}
      data.set(value,received);received+=value.byteLength;active.set(path,received);notify();
     }
     body=data.buffer;if(received!==size)throw Error('Incomplete resource');
    }else body=await response.arrayBuffer();
    if(body.byteLength!==size)throw Error('Incomplete resource');
    if(root.crypto?.subtle){
     const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),n=>n.toString(16).padStart(2,'0')).join('');
     if(actual!==hash)throw Error('Resource checksum mismatch');
    }
    if(cache){
     try{
      const headers=new Headers({'Content-Type':response.headers.get('Content-Type')||'application/octet-stream','Content-Length':String(size),'Accept-Ranges':'bytes'});
      await cache.put(key,new Response(body,{status:200,headers}));
     }catch(e){cache=null;persistent=false;console.warn('Game asset cache write unavailable',e);}
    }
    return;
   }catch(e){last=e;}
   finally{clearTimeout(timer);active.delete(path);}
   if(attempt<2)await pause(350*(attempt+1));
  }
  throw Error(path+': '+(last?.message||last));
 }
 const failed=[];
 async function worker(){
  while(!stopped&&index<files.length){
   const item=files[index++];
   try{await load(item);bytes+=item[1];count++;notify(true);}
   catch(e){failed.push(e.message);stopped=true;}
   if(!stopped&&index<files.length)await pause(16);
  }
 }
 // Keep background preloading gentle so gameplay frames stay smooth.
 await Promise.all(Array.from({length:2},worker));
 if(failed.length)throw Error(failed.length+' assets failed: '+failed.slice(0,3).join('; '));
 return {bytes,total,count,cacheHits,persistent};
}
root.AbyssAssetPreload={download};
})(window);
