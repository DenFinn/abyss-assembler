(function(root){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const damageChannels=['slash','pierce','blunt','fire','cold','shock','poison'];
  // Presentation clocks only. This module never advances combat or escape rules.
  function sample(clip,time,options={}){
    const duration=options.duration??clip.duration;
    if(!(duration>0)||!Number.isFinite(time))throw Error('Invalid motion clock');
    const loop=options.loop??clip.loop??false;
    const local=loop?((time%duration)+duration)%duration:clamp(time,0,duration);
    const progress=local/duration;
    let index;
    const contact=options.contact??clip.contact;
    if(contact!=null&&clip.contactFrame!=null){
      if(!(contact>0&&contact<duration))throw Error('Contact must lie inside duration');
      const c=clip.contactFrame;
      index=local<contact?Math.floor(local/contact*c):c+Math.floor((local-contact)/(duration-contact)*(clip.frames.length-c));
    }else index=Math.floor(progress*clip.frames.length);
    index=clamp(index,0,clip.frames.length-1);
    return {index,frame:clip.frames[index],progress,local,done:!loop&&time>=duration,
      phase:clip.phases?.find(p=>progress>=p.from&&progress<p.to)?.name||(progress===1?'完成':'播放')};
  }
  function crossed(clip,from,to,options={}){
    if(to<from)return [];
    const duration=options.duration??clip.duration;
    return (clip.events||[]).filter(e=>e.at*duration>from&&e.at*duration<=to);
  }
  const api={sample,crossed,damageChannels};
  root.CharacterMotionClock=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
