/* Production startup: the asset downloader owns the network until it finishes.
   Only then start the game scripts and their image/audio decoders. */
(function(){
'use strict';
const gate=document.getElementById('titleGate'),status=document.getElementById('titleGateStatus');
const fill=document.getElementById('titleGateFill'),prompt=document.getElementById('titleGatePrompt');
const sub=document.getElementById('titleGateSub');
const tr=(zh,en)=>document.documentElement.lang.startsWith('zh')?zh:en;
let failed=false,busy=false;
const scripts=[...document.querySelectorAll('script[data-abyss-src]')];
const images=[...document.querySelectorAll('img[data-abyss-src]')];
function setPct(pct){
 const v=Math.max(0,Math.min(100,pct))+'%';
 fill.style.width=v;
 gate.style.setProperty('--gate-pct',v);
}
function progress(p){
 const pct=p.total?Math.floor(p.bytes/p.total*100):0;
 setPct(pct);
 const mb=n=>(n/1048576).toFixed(1);
 status.textContent=tr('加载中','Loading')+' · '+pct+'% · '+mb(p.bytes)+' / '+mb(p.total)+' MB';
}
function retry(e){
 if(!failed)return;
 e.preventDefault();location.reload();
}
gate.addEventListener('click',retry);
async function start(){
 if(busy)return;busy=true;
 try{
  setPct(0);status.textContent=tr('正在准备下载…','Preparing download…');
  const result=await window.AbyssAssetPreload.download({onProgress:progress});
  window.AbyssAssetBootResult=result;
  setPct(100);status.textContent=tr('正在准备游戏…','Preparing game…');
  // After the cache is populated, the browser can decode media on demand.
  for(const image of images)image.src=image.dataset.abyssSrc;
  // Async=false preserves classic script execution order while allowing
  // browsers to fetch the small JS files concurrently.
  const jobs=scripts.map(node=>new Promise((resolve,reject)=>{
   const s=document.createElement('script');
   s.async=false;s.src=node.dataset.abyssSrc;
   s.onload=resolve;s.onerror=()=>reject(Error('Script unavailable: '+s.src));
   node.replaceWith(s);
  }));
  await Promise.all(jobs);
  gate.removeEventListener('click',retry);
 }catch(error){
  console.warn('Game startup failed',error);failed=true;
  gate.classList.add('is-error');
  status.textContent=tr('加载失败','Loading failed');
  prompt.hidden=false;prompt.textContent=tr('点击重试','Click to retry');
  sub.hidden=false;sub.textContent=tr('已缓存的素材无需重新下载','Cached assets will be reused');
 }
}
start();
})();
