(function(root){
  'use strict';
  const KEY='abyss-assembler.language', catalog=Object.create(null), patterns=[];
  const missing=new Set(), cache=new Map(), originals=new WeakMap();
  let locale='en', observer=null;
  try{locale=localStorage.getItem(KEY)==='zh'?'zh':'en';}catch{}
  const override=typeof location!=='undefined'&&new URLSearchParams(location.search).get('lang');
  if(override==='zh'||override==='en')locale=override;
  const han=/[\u3400-\u9fff]/;
  function add(entries){
    for(const [source,target] of Object.entries(entries)){
      catalog[source]=target;
      if(/\{\{\d+\}\}/.test(source)){
        const slots=[];
        const numeric=/^(?:\{\{0\}\}(?:金|金币|秒|格|件|只|次|抽|建材|电力|秒冷却)|(?:智|攻|体格|速|轻|中|重|稳|脆|高)\{\{0\}\})$/.test(source);
        const tokens=source.split(/(\{\{\d+\}\})/);
        const escaped=tokens.map((s,index)=>{
          if(/^\{\{\d+\}\}$/.test(s)){
            slots.push(s);
            const left=tokens[index-1]||'',right=tokens[index+1]||'';
            const stat=/(?:攻|智|速|轻|中|重|稳|脆|体格|攻击|智力|速度|耐久|护盾|金币|建材|电力|生命|伤害|库存|冷却|射程|载重上限|载重|承重|重量|负重|半径|恶名|善意|第)\s*[+−\-]?$/.test(left);
            const unit=/^\s*(?:金币|金|秒|格|件|只|次|抽|电力|建材|点|%|s\b)/.test(right);
            return numeric||stat||unit?'([+\\-−]?(?:\\d[\\d.,/×%+\\-−\\s]*|∞))':'(.*?)';
          }
          return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
        }).join('');
        patterns.push({regex:new RegExp('^'+escaped+'$','s'),slots,target,weight:source.replace(/\{\{\d+\}\}/g,'').length});
      }
    }
    patterns.sort((a,b)=>b.weight-a.weight);cache.clear();
  }
  function english(source,depth=0){
    if(typeof source!=='string')return source;
    if(Object.prototype.hasOwnProperty.call(catalog,source))return catalog[source];
    // Dialogue and other standalone labels append a full-width colon to the catalog key.
    // Translate the label without changing its stored source, so locale switching stays reversible.
    const label=source.match(/^([^：:\r\n]+)：$/);
    if(label){
      const name=label[1];
      if(Object.prototype.hasOwnProperty.call(catalog,name))return catalog[name]+': ';
      if(/^[A-Za-z][A-Za-z0-9 .'-]*$/.test(name))return name+': ';
    }
    if(!han.test(source))return source;
    // Ore lists are composed at runtime (including on canvas, outside DOM translation).
    // Translate each named quantity, not the entire variable-length list as a single key.
    if(/^(?:铜矿|银矿|金矿|宝石)×\d+(?:[、，,　\s]+(?:铜矿|银矿|金矿|宝石)×\d+)*$/.test(source)){
      return [...source.matchAll(/(铜矿|银矿|金矿|宝石)×(\d+)/g)].map(m=>(catalog[m[1]]||m[1])+' ×'+m[2]).join(' · ');
    }

    // Settlement journals have optional minerals, adjusted proceeds and an event.
    // Parse the named fields before generic templates with adjacent placeholders.
    const gather=source.match(/^(?:(\d+)只魔偶)?采集归来！建材 \+(\d+) · (.*?)(?:（实际入账 \+(\d+) 金）)?(?: · 【(奇遇|意外)·([^】]+)】(.*?))?。$/s);
    if(gather){
      const [,team,materials,reward,net,kind,title,detail]=gather;
      const sold=reward.match(/^(.*?)，出售 \+(\d+) 金$/);
      const rewardText=sold?english(sold[1],depth+1)+', sold for +'+sold[2]+'g':english(reward,depth+1);
      const out=(team?team+' golems returned from gathering':'Gathering complete')+'! Materials +'+materials+' · '+rewardText+(net?' (Net received +'+net+'g)':'')+(kind?' · '+english(kind,depth+1)+': '+english(title,depth+1)+' — '+english(detail,depth+1):'')+'.';
      if(!han.test(out))return out;
    }
    if(cache.has(source))return cache.get(source);
    const trimmed=source.trim();
    if(trimmed!==source){const result=source.replace(trimmed,english(trimmed,depth+1));cache.set(source,result);return result;}
    if(depth<5){
      for(const p of patterns){const m=source.match(p.regex);if(m){
        const values=Object.fromEntries(p.slots.map((s,i)=>[s,english(m[i+1],depth+1)]));
        const result=p.target.replace(/\{\{\d+\}\}/g,s=>values[s]??s);cache.set(source,result);return result;
      }}
      // Display-only compositions: icons, list separators, and numeric stat suffixes.
      const icon=source.match(/^([^\p{L}\p{N}\u3400-\u9fff]+)([\s\S]+)$/u);
      if(icon){const rest=english(icon[2],depth+1);if(rest!==icon[2])return icon[1]+(/\s$/.test(icon[1])||!/^\w/.test(rest)?'':' ')+rest;}
      const chunks=source.split(/(\s*[·｜|\n]\s*)/);
      if(chunks.length>1){const result=chunks.map((s,i)=>i%2?s:english(s,depth+1)).join('');if(result!==source){cache.set(source,result);return result;}}
      const sentences=source.split(/(?<=[。！？])\s*/u).filter(Boolean);
      if(sentences.length>1){const result=sentences.map(s=>english(s,depth+1));if(result.every(s=>!han.test(s)))return result.join(' ');}
      const list=source.split('、');
      if(list.length>1){const result=list.map(s=>english(s,depth+1));if(result.every(s=>!han.test(s)))return result.join(', ');}
      const ranked=source.match(/^(黑铁|青铜|白银|白金)(.+)$/);
      if(ranked){const name=english(ranked[2],depth+1);if(!han.test(name))return catalog[ranked[1]]+' '+name;}
      const number=source.match(/^(.*?)(\s*[：:]?\s*[+\-]?\d[\d.,/%×\s+\-]*(?:金|金币|秒|格|件|只|份|抽|次|建材|电力)?)$/);
      if(number&&catalog[number[1]]){const result=catalog[number[1]]+english(number[2],depth+1);cache.set(source,result);return result;}
    }
    missing.add(source);cache.set(source,source);return source;
  }
  function text(source){return locale==='en'?english(source):source;}
  const attrs=['title','aria-label','placeholder','alt','label'];
  function render(node){
    if(node.nodeType===3){
      if(node.parentElement?.closest('script,style,[data-no-localize],textarea,input,[contenteditable="true"]'))return;
      const current=node.data, old=originals.get(node);
      const source=old&&current===old.output?old.source:current;
      const output=text(source);originals.set(node,{source,output});if(output!==current)node.data=output;
    }else if(node.nodeType===1){
      if(node.matches('script,style,[data-no-localize]'))return;
      // Text-only options derive their value from their label. Freeze that value
      // before changing the display language, so controls keep their semantics.
      if(node.tagName==='OPTION'&&!node.hasAttribute('value'))node.setAttribute('value',node.textContent.trim().replace(/\s+/g,' '));
      let record=originals.get(node)||{};
      for(const attr of attrs){if(!node.hasAttribute(attr))continue;
        const current=node.getAttribute(attr),old=record[attr];
        const source=old&&old.output===current?old.source:current,output=text(source);
        record[attr]={source,output};if(output!==current)node.setAttribute(attr,output);
      }
      originals.set(node,record);
      for(const child of node.childNodes)render(child);
    }
  }
  function flush(){if(typeof document!=='undefined')render(document.documentElement);}
  function setLocale(value,{persist=true}={}){
    locale=value==='zh'?'zh':'en';cache.clear();missing.clear();
    if(typeof document!=='undefined')document.documentElement.lang=locale==='zh'?'zh-CN':'en';
    if(persist&&!override)try{localStorage.setItem(KEY,locale);}catch{}
    flush();
  }
  function start(){
    flush();observer=new MutationObserver(records=>{
      const nodes=new Set();for(const r of records){
        if(r.type==='childList')for(const n of r.addedNodes)nodes.add(n);else nodes.add(r.target);
      }
      for(const n of nodes)if(n.isConnected)render(n);
    });
    observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
  }
  const api={text,add,setLocale,flush,get locale(){return locale;},missing:()=>[...missing].sort()};
  root.GameI18n=api;
  if(typeof module!=='undefined')module.exports=api;
  if(typeof document!=='undefined'){
    document.documentElement.lang=locale==='zh'?'zh-CN':'en';
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
  }
})(typeof window==='undefined'?globalThis:window);
