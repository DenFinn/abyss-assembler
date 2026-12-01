(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.MachineHaul=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const clamp=v=>Math.max(0,Math.min(1,v));
  const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
  function pair(s){
    const a=s.heroes.find(h=>h.id===s.machineCarrierId),b=s.heroes.find(h=>h.id===s.machineHelperId);
    return a&&b?[a,b]:null;
  }
  // Sample only simulation time: pause, saves and different frame rates agree.
  function pose(s){
    const ab=pair(s),t=s.time||0;
    if(ab){
      const [a,b]=ab,p=s.machineHaul,age=p?Math.max(0,t-p.at):1;
      const up=smooth(age/.72),moving=ab.some(h=>h.characterMoving||Math.hypot(h.vx||0,h.vy||0)>3);
      const phase=((a.characterTravel||0)+(b.characterTravel||0))*.045;
      const bob=moving?Math.sin(phase)*1.25:0;
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,offset:-50+bob+(1-up)*(p?.from?.offset!=null?p.from.offset+50:10),
        angle:(p?.from?.angle||0)*(1-up)+(moving?Math.sin(phase*.5)*.025:0)*up,carried:true,up,bob};
    }
    const d=s.machineDropped;if(!d)return null;
    const age=d.at==null?2:Math.max(0,t-d.at),fall=clamp(age/.42),ease=fall*fall;
    const side=d.side||1,landed=age>=.42,settle=Math.max(0,age-.42);
    const bounce=landed&&settle<.58?Math.sin(settle/.58*Math.PI*3)*Math.exp(-settle*7):0;
    return {x:d.x,y:d.y,offset:(d.offset??-50)*(1-ease)-27*ease-Math.abs(bounce)*5,
      angle:(d.angle||0)*(1-ease)+side*1.48*ease-side*bounce*.12,carried:false,age,impact:landed?clamp(1-settle/.48):0};
  }
  function facing(s,h){
    const ab=pair(s);if(!ab)return h.facing>=0;
    const other=ab.find(a=>a.id!==h.id);
    return Math.abs(other.x-h.x)>2?other.x>h.x:h.id===s.machineCarrierId;
  }
  return {pair,pose,facing};
});
