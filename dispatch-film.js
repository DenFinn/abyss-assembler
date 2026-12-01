/* A longer film made only from the actual dispatch journal. Damage, rewards,
   AP and permanent deaths remain owned by the simulator. */
(function(root){
'use strict';
const cache=new WeakMap(),clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,k)=>a+(b-a)*k;
function build(r){
 if(r.groupGather){const end=r.duration||21;return {duration:end+2,complete:r.status!=='running',kind:'gather',length:1120,segments:[{type:'walk',from:0,to:4},{type:'work',from:4,to:15},{type:'return',from:15,to:end},{type:'done',from:end,to:end+2}]};}
 if(r.groupRaid){const o=r.outcome;return {duration:o.duration,complete:r.status!=="running",segments:[{type:"attack",from:0,to:o.duration}],length:1800};}
 const key=(r.frames?.length||0)+':'+r.status;
 if(cache.get(r)?.key===key)return cache.get(r);
 const segments=[],frames=r.frames||[],initial=r.actor?.bodyHp??frames[0]?.hp??1;
 let at=0,x=['logging','quarry','gather'].includes(r.kind)?-80:110,hp=initial,enemy=r.enemyMaxHp||0,guard=0,guardDown=false;
 function add(type,seconds,to=x,extra={}){const s={type,from:at,to:at+seconds,x0:x,x1:to,hp,enemy,guard,...extra};segments.push(s);at+=seconds;x=to;return s;}
 if(r.kind==='gather'){
  const tree=790,rock=1336;
  add('walk',3.5,720,{workKind:'logging',workSite:tree});
  const chop=add('work',4,720,{workKind:'logging',workSite:tree});chop.workEnd=chop.to;
  add('gather',1.25,720,{workKind:'logging',workSite:tree,workEnd:chop.to});
  add('walk',2.6,1240,{workKind:'quarry',workSite:rock,treeEnd:chop.to});
  const mine=add('work',4,1240,{workKind:'quarry',workSite:rock,treeEnd:chop.to});mine.workEnd=mine.to;
  add('gather',1.25,1240,{workKind:'quarry',workSite:rock,workEnd:mine.to,treeEnd:chop.to});
  add('return',6,-80,{workKind:'quarry',workSite:rock,workEnd:mine.to,treeEnd:chop.to});
  if(r.status!=='running')add('done',2,-80,{workKind:'quarry',workSite:rock,workEnd:mine.to,treeEnd:chop.to});
 }else if(r.kind!=='raid'){
  // Logging stops at the first accessible tree, rather than passing an
  // entire row of equivalent trees to reach an arbitrary distant target.
  const resource=['logging','quarry'].includes(r.kind),stop=resource?720:1600,home=resource?-80:110;
  add('walk',resource?3.5:7,stop);add('work',5,stop);if(resource)add('gather',1.25,stop);add('return',resource?4:8,home);
  if(r.status!=='running')add('done',2,home);
 }else{
  add('walk',6.5,1080);guard=1;
  for(let i=1;i<frames.length;i++){
   const f=frames[i],before=frames[i-1];
   const attack=f.enemyHp<before.enemyHp,counter=f.hp<before.hp;
   if(!attack&&!counter)continue;
   if(guardDown){guard++;add('walk',4.5,1080+(guard-1)*940);guardDown=false;}
   if(attack){const s=add('attack',1.7,x,{enemyAfter:f.enemyHp});enemy=f.enemyHp;s.guard=guard;guardDown=true;}
   if(counter){
    if(guardDown&&f.hp>0){guard++;add('walk',4.5,1080+(guard-1)*940);guardDown=false;}
    add(f.hp<=0?'death':'counter',f.hp<=0?2.4:1.4,x,{hpAfter:f.hp});hp=f.hp;
    if(f.hp<=0)break;
   }
  }
  if(r.status==='victory'){add('walk',2.5,x+350);add('loot',1.5);add('return',Math.max(8,x/300),110);add('done',2);}
 }
 const length=Math.max(2300,...segments.map(s=>s.x1+450));
 const work=segments.find(s=>s.type==='work');
 const film={key,segments,length,duration:at,complete:r.status!=='running',kind:r.kind,initial,workSite:work?work.x1+(r.kind==='quarry'?96:70):null,workEnd:work?.to??12};cache.set(r,film);return film;
}
function sample(r,time){
 const film=build(r),t=Math.max(0,time);
 const s=film.segments.find(s=>t<s.to)||film.segments.at(-1),local=t-s.from,p=clamp(local/(s.to-s.from));
 return {...s,x:mix(s.x0,s.x1,p),local,p,length:film.length,duration:film.duration,workSite:s.workSite??film.workSite,workEnd:s.workEnd??film.workEnd,
  hp:local>=.5?(s.hpAfter??s.hp):s.hp,enemy:local>=.5?(s.enemyAfter??s.enemy):s.enemy,
  guardX:s.x1+72,attackAt:s.type==='attack'?s.from+.5:-99,hitAt:['counter','death'].includes(s.type)?s.from+.5:-99,
  enemyFlight:s.type==='attack'?clamp((local-.5)/.9):0,
  deathFlight:s.type==='death'?clamp((local-.5)/1.2):0,
  walking:['walk','return'].includes(s.type),returning:s.type==='return',finished:film.complete&&t>=film.duration};
}
// Arrival order is derived from the immutable dispatch roster, not selection order.
const gatherCache=new WeakMap();
function gatherPlan(r){
 if(gatherCache.has(r))return gatherCache.get(r);
 const team=r.actors||[r.actor].filter(Boolean),end=r.duration||21,turn=end-6;
 const sites=[190,475,760],jobs=['logging','quarry','ore'];
 const sorted=team.map((m,i)=>({m,i,speed:Math.max(1,m.gatherSpeed??root.DungeonSim?.raidProfile(m)?.spd??80)}))
  .sort((a,b)=>b.speed-a.speed||a.i-b.i);
 const fastest=sorted[0]?.speed||1,stages={};
 const plans=sorted.map(({m,i,speed},rank)=>{
  // Cinematic compression keeps very slow builds watchable, retaining their speed ordering.
  const v=125+140*speed/fastest,start=-55-(rank%5)*20;
  const jobsFor=team.length===1?[0,1,2]:team.length===2?(rank===0?[0]:[1,2]):rank<3?[rank]:[];
  let x=start,t=0;const stops=[];
  for(const j of jobsFor){
   const arrive=t+(sites[j]-x)/v;
   const finish=j===jobsFor.at(-1)?turn-.7:Math.min(turn-.7,arrive+2.65);
   stops.push({job:jobs[j],x:sites[j],arrive,finish});stages[jobs[j]]={start:arrive,end:finish};
   x=sites[j];t=finish;
  }
  return {m,i,rank,v,start,stops,returnX:stops.length?x:Math.min(start+v*turn,1240+rank%5*32)};
 });
 const plan={plans,stages,turn,end};gatherCache.set(r,plan);return plan;
}
function gatherActors(r,t){
 const {plans,turn,end}=gatherPlan(r),count=plans.length;
 return plans.map(p=>{
  const {m,rank,v,start,stops,returnX}=p;
  let x=start,job='search',moving=true,work=false,returning=t>=turn,liftFactor=1;
  if(returning){
   const back=Math.max(v,(returnX+110+rank%5*20)/(end-turn));
   x=returnX-back*(t-turn);liftFactor=clamp((t-turn)/.6);
  }else if(!stops.length){
   x=start+v*t; // Continue beyond the right edge; never hold in a visible staging slot.
   liftFactor=clamp(t/.7);
  }else{
   let fromX=start,fromT=0;
   for(const stop of stops){
    job=stop.job;
    if(t<stop.arrive){x=fromX+v*(t-fromT);liftFactor=clamp((t-fromT)/.6)*clamp((stop.arrive-t)/.6);break;}
    x=stop.x;
    if(t<stop.finish){work=true;moving=false;liftFactor=0;break;}
    fromX=x;fromT=stop.finish;moving=false;liftFactor=0;
    if(stop!==stops.at(-1)){moving=true;continue;}
   }
  }
  const lift=m.gatherAir&&moving?(68+rank%3*12)*liftFactor:0;
  return {id:m.id,job,x,moving,work,returning,lift,air:lift>0,lane:stops.length?0:((rank%4)-1)*12,visible:t<end&&x>-110&&x<1230,scale:count>7?.55:count>4?.66:.8};
 });
}
// Cues use the same immutable journal and film clock as the visible action.
// No simulation, random draw, settlement, or reward is triggered by audio.
const audioCache=new WeakMap();
function audioCues(r){
 const signature=(r.outcome?.events?.length||r.frames?.length||0)+':'+r.status;
 if(audioCache.get(r)?.signature===signature)return audioCache.get(r).cues;
 const cues=[],add=(t,name)=>{if(Number.isFinite(t)&&t>=0&&name)cues.push({t,name});};
 const swing=channel=>channel==='pierce'?'bowShot':channel==='fire'?'fireball':channel==='shock'?'magicCast':channel==='slash'?'swordSwing':'heavySwing';
 const impact=channel=>channel==='pierce'?'arrowHit':channel==='shock'?'lightning':'fleshHit';
 if(r.groupGather){
  for(const [job,stage] of Object.entries(gatherPlan(r).stages)){
   const name=job==='logging'?'chop':job==='ore'?'gemStrike':'mine';
   for(let t=Math.ceil((stage.start-.28)/.7)*.7+.28;t<stage.end;t+=.7)if(t>=stage.start)add(t,name);
  }
 }else if(r.groupRaid&&r.outcome?.events){
  const o=r.outcome,end=o.frames.at(-1)?.t||1,scale=o.duration/end;
  const actors=r.actors||[];
  const actor=e=>actors.find(m=>m.id===e.actor)||o.results?.find(z=>z.initial?.id===e.actor)?.initial;
  const material=e=>{const m=actor(e);if(!m)return 'metalHit';const S=root.DungeonSim;const part=e.part||'body';const def=part==='head'?S?.getHead(m.headId):part==='leg'?S?.getLeg(m.legId):S?.getBody(m.bodyId);return def?.stoneShell||m.bodyId==='bone'?'stoneHit':def?.mechanical?'metalHit':'fleshHit';};
  for(const e of o.events){
   const t=e.t*scale;
   switch(e.type){
    case 'breathStart': add(t,'dragonBreath');break;
    case 'attack': if(!e.breath){add(t,swing(e.channel));add(t+.09,impact(e.channel));}break;
    case 'guardAttack':add(t,swing(e.channel));break;
    case 'guardDamage':if(e.applied>0&&!['fire','poison'].includes(e.channel))add(t+.08,e.channel==='shock'?'lightning':material(e));break;
    case 'guardDown':add(t,'heroDown');break;
    case 'death':add(t,root.DungeonSim?.getBody(actor(e)?.bodyId)?.mechanical?'mechanicalDown':'monsterDown');break;
    case 'gateAttack':add(t,'stoneHit');break;
    case 'gateDown':add(t,'gateBreak');break;
    case 'heal':add(t,'heal');break;
    case 'pickup':case 'take':add(t,'coin');break;
   }
  }
 }else{
  for(const s of build(r).segments){
   if(s.type==='work'){const name=(s.workKind||r.kind)==='logging'?'chop':'mine';for(let t=s.from+.28;t<s.to;t+=.7)add(t,name);}
   if(s.type==='attack'){add(s.from+.5,'swordSwing');add(s.from+.59,'fleshHit');}
   if(s.type==='counter'||s.type==='death'){add(s.from+.5,'metalHit');if(s.type==='death')add(s.from+.6,'monsterDown');}
  }
 }
 cues.sort((a,b)=>a.t-b.t);audioCache.set(r,{signature,cues});return cues;
}
root.DispatchFilm={build,sample,gatherActors,gatherPlan,audioCues};
})(window);
