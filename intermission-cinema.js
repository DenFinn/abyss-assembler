/* The cinema is presentation only: dispatch outcomes and recruits come from Sim. */
(function(root){
'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
/* Keep the whole small battlefield on screen. Forts need at most one
 * short establishing pan between the approach and the inner yard.
 * Follow the middle of the actual squad, not its fastest/recovery actor.
 * The two framing thresholds are deliberately far apart (hysteresis);
 * local dives, kiting, changes of target and focus handoffs cannot drag
 * the camera back and forth. Compute a causal track from the journal so
 * replay/scrubbing and a recalculated command suffix have the same shot. */
const raidCameraTracks=new WeakMap();
const RAID_PAN_SECONDS=4;
function raidCamera(outcome,target,q,viewWidth=1120){
 const frames=outcome?.frames;
 if(!frames?.length)return 0;
 const width=Math.max(1,viewWidth),lootX=outcome.lootX??(target==='caravan'?440:960);
 const pan=Math.max(0,100+lootX+320-width);
 if(!pan)return 0;
 let cached=raidCameraTracks.get(frames);
 if(!cached||cached.width!==width||cached.pan!==pan||cached.count!==frames.length||cached.last!==frames.at(-1)){
  const shots=[{t:frames[0].t,from:0,to:0}];
  const at=(s,t)=>s.from+(s.to-s.from)*ease((t-s.t)/RAID_PAN_SECONDS);
  const rightAt=width*.60,leftAt=Math.min(rightAt-90,pan+width*.16);
  let shot=shots[0];
  for(const f of frames){
   const pos=(Array.isArray(f.actors)?f.actors.filter(a=>!a.carriedBy&&(a.hp==null||a.hp>0)).map(a=>a.x):(f.alive!==0?[f.x]:[]))
    .filter(Number.isFinite).map(x=>100+x).sort((a,b)=>a-b);
   if(!pos.length)continue; // Keep the last composition when the sortie ends.
   const mid=(pos[(pos.length-1)>>1]+pos[pos.length>>1])*.5,front=pos.at(-1);
   let dest=shot.to;
   // An isolated fast flyer does not count as squad progress. An advanced
   // squad may pan early if its front is about to leave the visible edge.
   if(dest===0&&(mid>=rightAt||(front>=width-58&&mid>=width*.45)))dest=pan;
   else if(dest===pan&&mid<=leftAt)dest=0;
   if(dest!==shot.to){
    shot={t:f.t,from:at(shot,f.t),to:dest};
    shots.push(shot);
   }
  }
  cached={width,pan,count:frames.length,last:frames.at(-1),shots,at};
  raidCameraTracks.set(frames,cached);
 }
 const shots=cached.shots;
 let lo=0,hi=shots.length;
 while(lo+1<hi){const m=(lo+hi)>>1;if(shots[m].t<=q)lo=m;else hi=m;}
 return cached.at(shots[lo],q);
}

const names={knight:'骑士',breaker:'破墙手',cleric:'牧师',ranger:'游侠',mage:'法师',assassin:'刺客'};
const ranks={iron:'黑铁',bronze:'青铜',silver:'白银',platinum:'白金'};
const classEn={knight:'Knight',breaker:'Breacher',cleric:'Cleric',ranger:'Ranger',mage:'Mage',assassin:'Assassin'};
const rankEn={iron:'Iron',bronze:'Bronze',silver:'Silver',platinum:'Platinum'};
const rankOrder={iron:1,bronze:2,silver:3,platinum:4};
function rosterGroups(roster){
 const groups=new Map();
 for(const h of roster){const key=h.reclaimedGolem?'golem':h.tier+':'+h.cls;if(!groups.has(key))groups.set(key,{key,member:h,count:0});groups.get(key).count++;}
 return [...groups.values()].sort((a,b)=>b.count-a.count||(rankOrder[b.member.tier]||0)-(rankOrder[a.member.tier]||0));
}
function representativeRoster(roster,lead,limit=7){
 const chosen=lead?[lead]:[],seen=new Set(chosen.map(h=>h.reclaimedGolem?'golem':h.cls));
 for(const {member:h} of rosterGroups(roster)){const k=h.reclaimedGolem?'golem':h.cls;if(!seen.has(k)&&chosen.length<limit){chosen.push(h);seen.add(k);}}
 return chosen;
}
const assetBase=new URL('assets/intermission/v3/',document.currentScript.src),art={},failures=[];
const ready=Promise.all([root.InvestitureMotion.ready,...['king','kingBody','kingArm','witnesses','guildBoard','bountyBoard','captainBoard'].map(name=>new Promise(resolve=>{
 const im=new Image();art[name]=im;im.onload=resolve;im.onerror=()=>{failures.push(name);resolve();};im.src=new URL(({king:'../investiture-v6/spade-king.png',kingBody:'../investiture-v6/spade-king-body-v9.png',kingArm:'../investiture-v6/spade-king-arm-v9.png',throne:'../investiture-v6/royal-throne-v11.png',witnesses:'../investiture-v6/royal-witnesses-grounded-v13.png',guildBoard:'../guild-boards-v15/guild.png',bountyBoard:'../guild-boards-v15/bounty.png',captainBoard:'../guild-boards-v15/captain.png'}[name]||name+'.png'),assetBase).href;
}))]);

// The ceremony also renders a silver cleric herald whose identity may not
// occur in the actual roster. Share this exact warm path with the title gate.
function warmRecruitment(plan,{priority=false}={}){
 if(!plan)return Promise.resolve([]);
 const cast=[...plan.roster];
 if(plan.authority==='crown')for(const gender of ['female','male'])cast.push({cls:'cleric',tier:'silver',gender,appearanceVariant:'A'});
 return root.CharacterRuntime?.warmHeroes?.(cast,{priority,cinema:true})||Promise.resolve([]);
}

 function create({canvas,Sim,Sprites}){
 const g=canvas.getContext('2d'),W=1120,H=320,Y=264;
 const caption=document.getElementById('cinemaCaption'),title=document.getElementById('raidStageTitle');
 const recruitButton=document.getElementById('cinemaRecruit'),dispatchButton=document.getElementById('cinemaDispatch'),skipButton=document.getElementById('cinemaSkip');
 let owner=null,key='',plan=null,start=0,mode='recruit',lastRaid=null,finishedAt=null,replayStart=0,lastCaption='',filmStart=0,lastResult=null,liveRaidTargets=[],lastHoverGuardId=null;
 let recruitWarmPending=false,recruitWarmGeneration=0,recruitWarmJustFinished=false;
 function drawTargetReticle(cx,cy,radius,pulse,color='#ff3b3b',dashed=false){
  const r=radius+Math.sin(pulse*6)*2;
  g.save();
  g.strokeStyle=color;g.lineWidth=2.4;
  if(dashed)g.setLineDash([5,4]);
  g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.stroke();
  g.setLineDash([]);
  const tick=Math.max(6,r*0.42);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   g.beginPath();g.moveTo(cx+dx*(r-tick*0.5),cy+dy*(r-tick*0.5));g.lineTo(cx+dx*(r+tick*0.6),cy+dy*(r+tick*0.6));g.stroke();
  }
  g.fillStyle=color;g.beginPath();g.arc(cx,cy,2.6,0,Math.PI*2);g.fill();
  g.restore();
 }
 function pickRaidTarget(canvasX,canvasY){
  let best=null,bestScore=Infinity;
  for(const item of liveRaidTargets){
   const dx=canvasX-item.x,dy=canvasY-item.y;
   if(Math.abs(dx)<=item.rx&&Math.abs(dy)<=item.ry){
    const score=(dx/item.rx)*(dx/item.rx)+(dy/item.ry)*(dy/item.ry);
    if(score<bestScore){bestScore=score;best=item;}
   }
  }
  return best;
 }
 const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)');
 let audioRaid=null,audioMode='',audioAt=-1;
 function stopAudio(){
  if(audioRaid!==null){root.SoundFX?.stopDispatch?.();audioRaid=null;audioMode='';audioAt=-1;}
 }
 function dispatchAudio(r,t,playMode){
  if(!r||!playMode||root.document.hidden){stopAudio();return;}
  if(audioRaid!==r||audioMode!==playMode||t<audioAt){
   stopAudio();audioRaid=r;audioMode=playMode;audioAt=t<.3?-.001:t;
  }
  // A seek, skipped film, or long background frame must not play a backlog.
  if(t-audioAt>.5){root.SoundFX?.stopDispatch?.();audioAt=t;return;}
  if(t>audioAt){
   const seen=new Set();
   for(const e of root.DispatchFilm.audioCues(r))if(e.t>audioAt&&e.t<=t&&!seen.has(e.name)){
    seen.add(e.name);root.SoundFX?.playDispatch?.(e.name);
   }
   audioAt=t;
  }
 }
 if(recruitButton)recruitButton.onclick=()=>{stopAudio();mode='recruit';start=performance.now()/1000;};
 if(dispatchButton)dispatchButton.onclick=()=>{if(lastRaid){stopAudio();mode='replay';replayStart=performance.now()/1000;}};
 // The game owns settlement; showResult is called after a successful skip.

 function line(x,y,a,b,color='#bfa078',width=3){g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();}
 function say(s){
  if(lastCaption!==s){
   if(caption)caption.textContent=s;
   canvas.setAttribute('aria-label',s);
   lastCaption=s;
  }
 }
 function backdrop(name,camera=0,target='caravan',length=3200,authority='captain',time=0){
  root.CinemaWorld.draw(g,{kind:name,camera,target,length,authority,time});
 }
 function prop(index,x,y,height,options={}){root.CinemaWorld.prop(g,index,x,y,height,options);}
 function shadow(x,y,w=24,alpha=.32){g.fillStyle=`rgba(18,14,24,${alpha})`;g.beginPath();g.ellipse(x,y,w,Math.max(2.5,w*.26),0,0,Math.PI*2);g.fill();}
 function dustPuff(x,y,p,color='rgba(218,204,178,0.55)',scale=1){
  if(p<0||p>1)return;
  g.save();g.globalAlpha=(1-p)*.65;g.fillStyle=color;
  for(let i=0;i<4;i++){
   const dx=(i-1.5)*11*scale+p*(i-1.5)*22*scale;
   const dy=-p*16*scale-Math.abs(i-1.5)*3;
   const r=(5+p*8)*scale;
   g.beginPath();g.arc(x+dx,y+dy,r,0,Math.PI*2);g.fill();
  }
  g.restore();
 }
 function walkDust(x,t,dir=1){
  const p=(t*2.4)%1;
  if(p<.55)dustPuff(x-dir*14,Y-2,p/.55,'rgba(210,196,170,0.42)',.65);
 }
 function sparkBurst(x,y,p,color='#ffe4a0',ring=true){
  if(p<0||p>1)return;
  g.save();
  if(ring){
   g.globalAlpha=(1-p)*.75;g.strokeStyle=color;g.lineWidth=3*(1-p)+1;
   g.beginPath();g.arc(x,y,10+p*38,0,Math.PI*2);g.stroke();
  }
  g.globalAlpha=1-p;
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5+(i%2)*.18,r0=8+p*22,r1=18+p*54;
   line(x+Math.cos(a)*r0,y+Math.sin(a)*r0*.85,x+Math.cos(a)*r1,y+Math.sin(a)*r1*.85,color,2.6);
  }
  g.restore();
 }
 function slashArc(x,y,p,right=true,color='#fff0c4'){
  if(p<0||p>1)return;
  g.save();g.translate(x,y);if(!right)g.scale(-1,1);
  g.globalAlpha=(1-p)*.9;g.strokeStyle=color;g.lineWidth=7*(1-p)+2;g.lineCap='round';
  g.beginPath();g.arc(-10,0,42,-1.15+p*.4,.65+p*.3);g.stroke();
  g.restore();
 }
 function woodChips(x,y,p){
  if(p<0||p>1)return;
  g.save();g.globalAlpha=1-p*.85;
  for(let i=0;i<7;i++){
   const vx=(-28-i*14)*(i%2?1:-.6),vy=-65-(i%3)*24;
   const px=x+vx*p,py=y+vy*p+110*p*p;
   g.save();g.translate(px,py);g.rotate(p*9+i);
   g.fillStyle=i%3===0?'#5f8752':'#d4ae72';
   g.fillRect(-4,-2,8,4);
   g.restore();
  }
  g.restore();
 }
 function rockShards(x,y,p){
  if(p<0||p>1)return;
  g.save();g.globalAlpha=1-p*.85;
  for(let i=0;i<8;i++){
   const vx=(-36+i*12)*1.5,vy=-75-(i%3)*26;
   const px=x+vx*p,py=Math.min(Y-5,y+vy*p+135*p*p);
   g.save();g.translate(px,py);g.rotate(p*8+i*1.3);
   g.fillStyle=i%2?'#8c97a3':'#b8c2c9';
   g.beginPath();g.moveTo(-5,-2);g.lineTo(2,-5);g.lineTo(6,2);g.lineTo(-2,5);g.closePath();g.fill();
   g.restore();
  }
  g.restore();
 }
 function coinBurst(x,y,p){
  if(p<0||p>1)return;
  g.save();
  // Golden light rays
  const rayA=Math.sin(p*Math.PI)*.42;
  const rg=g.createRadialGradient(x,y-18,4,x,y-18,75);
  rg.addColorStop(0,`rgba(255,232,120,${rayA})`);rg.addColorStop(1,'rgba(255,210,80,0)');
  g.fillStyle=rg;g.beginPath();g.arc(x,y-18,75,0,Math.PI*2);g.fill();
  // Arcing coins
  g.globalAlpha=1-p*.6;
  for(let i=0;i<9;i++){
   const vx=(i-4)*20,vy=-95-(i%3)*22;
   const px=x+vx*p,py=y-22+vy*p+145*p*p;
   g.fillStyle='#ffd85e';g.strokeStyle='#8d5b1a';g.lineWidth=1.4;
   g.beginPath();g.ellipse(px,py,5,4+Math.cos(p*14+i)*1.5,0,0,Math.PI*2);g.fill();g.stroke();
  }
  g.restore();
 }
 function hpBar(x,y,hp,maxHp,color='#52d697'){
  if(!maxHp||maxHp<=0)return;
  const w=52,h=6,ratio=clamp(hp/maxHp);
  g.save();
  g.fillStyle='rgba(12,16,24,0.78)';g.fillRect(x-w/2-1,y-1,w+2,h+2);
  g.fillStyle=ratio<.32?'#ef665b':color;g.fillRect(x-w/2,y,w*ratio,h);
  g.strokeStyle='rgba(235,214,170,0.45)';g.lineWidth=1;g.strokeRect(x-w/2-1,y-1,w+2,h+2);
  g.restore();
 }
 function tree(x,scale=1,fall=0,notch=0,felled=false){prop(0,x,Y,222*scale,{angle:fall,notch,felled});}
 function stone(x,broken=false,cracks=0,gather=0){
  if(!broken){prop(1,x,Y,90,{cracks});return;}
  // Individual pieces rest on one common ground plane. No rotated shadows.
  const pieces=[[-34,23],[5,32],[39,22],[-10,17]];
  for(let i=0;i<pieces.length;i++){
   if(i>0&&gather>=i*.22)continue;
   const [dx,h]=pieces[i],py=Y+(i%2)*3;
   shadow(x+dx,py+1,h*.64,.25);
   prop(1,x+dx,py,h,{withShadow:false});
  }
 }
 function hero(h,x,y,t,{walk=false,angle=0,scale=1.12,right=true,hit=false,attack=-99,groundY=Y,motion=null,shadowOn=true,travel=null,struggle=null}={}){
  const lift=Math.max(0,groundY-y),shScale=Math.max(.35,1-lift/175);
  if(shadowOn)shadow(x,groundY+2,24*scale*shScale,.36*shScale);
  g.save();g.translate(x,y);g.rotate(angle);
  Sprites.drawAdventurer(g,0,0,scale,{...h,hp:100,ko:false,noShadow:true,hitFlash:hit?.2:0,characterHitChannel:'blunt',characterTime:t,airGrabStruggle:struggle??undefined,meleeSwing:!motion&&t>=attack&&t-attack<.6?{remaining:Math.max(0,.27-(t-attack))}:null,characterAction:motion&&t>=attack&&t-attack<.85?{motion,at:attack,contact:.35}:null,presentationWalk:walk,characterTravel:walk?(travel??t*72):0},t,right);
  g.restore();
 }
 function actor(m,x,y,t,{walk=false,attack=-99,hit=-99,angle=0,right=true,scale=1.15,breath=false,charge=0,breathActive=false,breathPitch=0,onMouth=null,flightAmount,flightSpeed,verticalSpeed,flightDir,attackKind='melee',groundY=Y,cageOpen,chainOut=false}={}){
  if(!m)return;
  const lift=Math.max(0,groundY-y),shScale=Math.max(.35,1-lift/175);
  shadow(x,groundY+2,28*shScale*scale/1.15,.38*shScale);
  const f={...m,noShadow:true,facing:right?1:-1,bodyHp:Math.max(1,m.bodyHp),awayOnRaid:false,pendingStrike:breathActive?{kind:'dragon_breath',breathActive:true,remaining:0}:charge>0?{kind:'dragon_breath',remaining:charge,windup:.5}:attack>t&&attack-t<.6?{kind:attackKind==='chain'?'chain':'melee',remaining:attack-t}:null};
  g.save();g.translate(x,y);g.rotate(angle);
  if(f.nativeKind){g.rotate(t-attack<.4?Math.sin((t-attack)*8)*.3:0);Sprites.drawNaturalMonster(g,0,0,scale,f.nativeKind,t,'chill',f.facing);}
  else Sprites.drawModularMonster(g,0,0,scale,f,t,Sim.computeMonsterMeta(f.headId,f.bodyId,f.legId,f).stability,
   {time:t,breathPitch,flightAmount,flightSpeed,verticalSpeed,flightDir,cageOpen,chainOut,onDragonMouth:onMouth?pt=>onMouth({x:x+pt.x*Math.cos(angle)-pt.y*Math.sin(angle),y:y+pt.x*Math.sin(angle)+pt.y*Math.cos(angle)}):null,visual:{attack:attack<=t&&!breath?{at:attack,kind:attackKind,dirX:f.facing,dirY:0}:null,head:breath&&attack<=t?{at:attack,kind:'breath'}:null,hit:hit<=t?{at:hit,kind:'body'}:null},locomotion:{speed:walk?100:0,travel:walk?t*80:0,dirX:f.facing}});
  g.restore();
 }
 function board(authority,t){
  if(authority==='crown')return;
  const im=art[({guild:'guildBoard',bounty:'bountyBoard',captain:'captainBoard'})[authority]||'captainBoard'];
  if(im?.naturalWidth)g.drawImage(im,82,42,264,198);
 }
 function drawRecruitLineup(roster,lead,t){
  const members=representativeRoster(roster,lead);
  const spacing=Math.min(135,860/Math.max(1,members.length)),x0=560-(members.length-1)*spacing/2;
  members.forEach((h,i)=>{
   const x=x0+i*spacing;
   if(h.reclaimedGolem){const q=h.reclaimedGolem,meta=Sim.computeMonsterMeta(q.headId,q.bodyId,q.legId),wing=q.wingId?Sim.getWing(q.wingId):null;
    actor({...q,headHp:meta.maxHeadHp,bodyHp:meta.maxBodyHp,legHp:meta.maxLegHp,wingHp:wing?.hp||0,flightState:'ground',ampSlots:[]},x,Y,t,{scale:.92});
   }else hero(h,x,Y,t,{scale:1.03,right:true});
  });
 }
 function recruitment(t){
  const a=plan.authority,royal=a==='crown';
  backdrop(royal?'royal':'guild',0,'caravan',3200,a,t);
  board(a,t);
  const roster=plan.roster,changed=plan.changes[0];
  const lead=roster.find(h=>h.royalCommander)||roster.find(h=>h.squadRole==='captain')||roster.find(h=>h.cls==='knight')||roster[0]||{cls:'knight',tier:'bronze'};
  const humans=roster.filter(h=>!h.reclaimedGolem);
  const join=(changed&&humans.find(h=>h!==lead&&h.cls===changed.to&&h.squadId===changed.squadId))||representativeRoster(humans,lead)[1]||humans.find(h=>h!==lead);
  if(t>=(royal?root.RoyalCeremony.duration:13)){drawRecruitLineup(roster,lead,t);return;}
  if(royal){
   // The king stands before the throne at screen right. Witnesses stand
   // behind the knight's walking lane on the left, facing the ceremony.
   if(art.witnesses.naturalWidth){
    const h=108,w=h*art.witnesses.naturalWidth/art.witnesses.naturalHeight,x=120,feet=264;
    // Source row 595 is the boot contact plane; the painted shadow extends
    // another 25 source pixels below it. No duplicate detached oval.
    g.drawImage(art.witnesses,x,feet-h*595/620,w,h);
   }
   const ceremony=root.RoyalCeremony.draw(g,{Sprites,kingImage:art.king,kingBody:art.kingBody,kingArm:art.kingArm,lead,clerk:join||lead,t});
   const captions={announce:'王室宣读征召令，任命讨伐队长。',approach:'队长卸下兵器，空手上前候命。',kneel:'队长面向国王，右膝跪地，双手安放在膝前。',right:'国王以礼仪剑轻触队长的右肩。',lift:'国王抬剑离开肩部，准备另一侧的授封。',left:'礼仪剑轻触左肩，完成册封仪式。',withdraw:'国王收回礼仪剑，队长保持跪姿。',rise:'礼毕，队长起身。',commission:'侍从递交委任状：率领讨伐队，制止劫掠。',leave:`第 ${plan.level} 关 · 队长领命离殿，带领 ${roster.filter(h=>!h.reclaimedGolem).length} 名冒险者${roster.some(h=>h.reclaimedGolem)?"与改造魔偶":""}出发。`};
   say(captions[ceremony.stage]);return;
  }
  const recruit=join||lead;
  const DOOR_X=938,DOOR_Y=236;
  // Helper: draw an adventurer entering from the guild archway or exiting out through it!
  function guildMember(h,standX,enterAt,exitAt,{holdPaper=false,salute=false}={}){
   let x=standX,y=Y,scale=1.12,alpha=1,walk=false,right=true,travel=0;
   if(enterAt!=null){
    if(t<enterAt)return;
    const stepIn=ease((t-enterAt)/.55);
    const walkIn=ease((t-enterAt-.45)/2.0);
    if(t<enterAt+.55){
     x=DOOR_X;y=DOOR_Y+(Y-DOOR_Y)*stepIn;scale=.78+stepIn*.34;alpha=stepIn;walk=true;right=false;travel=Math.abs(y-DOOR_Y);
    }else if(walkIn<1){
     x=DOOR_X+(standX-DOOR_X)*walkIn;y=Y;walk=true;right=false;travel=Math.abs(Y-DOOR_Y)+Math.abs(x-DOOR_X);
    }else{
     x=standX;y=Y;right=standX<520;
    }
   }
   if(t>=exitAt){
    const dist=Math.max(120,Math.abs(DOOR_X-standX));
    const walkDur=dist/230;
    const walkOut=ease((t-exitAt)/walkDur);
    if(walkOut<1){
     x=standX+(DOOR_X-standX)*walkOut;y=Y;walk=true;right=true;travel=Math.abs(x-standX);
    }else{
     const stepOut=ease((t-exitAt-walkDur)/.65);
     if(stepOut>=1)return;
     x=DOOR_X;y=Y-(Y-DOOR_Y)*stepOut;scale=1.12-stepOut*.34;alpha=1-stepOut;walk=true;right=true;travel=Math.abs(DOOR_X-standX)+Math.abs(Y-y);
    }
   }
   if(walk&&alpha>.5)walkDust(x,t,right?1:-1);
   g.save();g.globalAlpha*=alpha;
   hero(h,x,y,t,{right,walk,scale,travel,groundY:y,attack:salute&&t>8.1&&t<8.7?8.1:-99});
   if(holdPaper&&t<exitAt)prop(a==='guild'||a==='bounty'?6:4,x+16,y-40,26);
   g.restore();
  }
  // Captain waits at the counter, then leads the party out through the doorway arch
  guildMember(lead,425,null,9.2,{holdPaper:true,salute:a==='guild'});
  // Primary recruit enters through the doorway arch, meets captain, then exits through the arch
  guildMember(recruit,585,1.8,9.65);
  // Additional squad members enter through the doorway arch and exit single-file out the door
  const extras=representativeRoster(humans,lead).filter(h=>h!==lead&&h!==join&&h.cls!==join?.cls).slice(0,3);
  for(let i=0;i<extras.length;i++){
   guildMember(extras[i],695+i*88,4.0+i*.95,10.05+i*.42);
  }
  const stage=t<2.4?0:t<5.5?1:t<9?2:3;
  const theme=Sim.getHomeStageTheme?Sim.getHomeStageTheme(plan.level):null;
  const entrances=Sim.getActiveHomeEntrances?Sim.getActiveHomeEntrances(plan.level):['front'];
  const entryText=Sim.homeEntryLabel?entrances.map(Sim.homeEntryLabel).join('、'):'正门';
  const issue=a==='captain'?'公会张贴调查委托，队长摊开上一关的战报。':a==='bounty'?'城镇挂出悬赏，队长接下制止劫掠的委托。':'恶名惊动公会：招募有实战经验的高阶冒险者。';
  const dispatchLine=theme?.guildDispatch||(changed?`${changed.reason}：队长招募${names[changed.to]}补足队伍。`:'队长核对战报，拟定本次进军方案。');
  const recruitLine=changed?`${changed.reason}：队长招募${names[changed.to]}补足队伍。`:`${ranks[recruit.tier]||''}${names[recruit.cls]||'队员'}应募，与队长会合。`;
  const lines=[issue,dispatchLine,recruitLine,`第 ${plan.level} 关 · ${roster.filter(h=>!h.reclaimedGolem).length} 名冒险者${roster.some(h=>h.reclaimedGolem)?'与改造魔偶':''}整队出发，目标锁定${entryText}${plan.level>=2?'（先遣魔法探子已出发）':''}。`];
  say(lines[stage]);
 }
 function legacyGroupRaid(r,t){
  const o=r.outcome,frames=o.frames,done=t>=o.duration;
  const q=done?frames.at(-1).t:Math.min(1,t/o.duration)*frames.at(-1).t;
  let i=0;while(i+1<frames.length&&frames[i+1].t<=q)i++;
  const f=frames[i],n=frames[Math.min(i+1,frames.length-1)],k=f.leaderId===n.leaderId?clamp((q-f.t)/Math.max(.001,n.t-f.t)):0;
  const x=100+f.x+(n.x-f.x)*k,ret=f.phase==='return',air=f.air&&(f.phase==='march'||f.phase==='gate'||ret),camera=raidCamera(o,r.targetId,q,W);
  root.CinemaWorld.draw(g,{kind:'raid',camera,target:r.targetId,time:t,gateOpen:f.gate<=0});
  g.save();g.translate(-camera,0);
  const vault=r.targetId==='caravan'?540:1060;
  if(f.secured===0&&f.x>=vault-420)prop(3,vault+66,Y-4,48);
  // Representative guard only, with the count of actual remaining enemies.
  const guard=o.guards.find(h=>f.nearbyGuards.includes(h.id));
  if(guard&&!done&&!ret){
   const gx=Math.max(x+94,Math.min(vault+48,x+176));
   hero(guard,gx,Y,t,{right:false,scale:.9,attack:f.damageEvents!==n.damageEvents?t-.15:-99});
  }
  const lead=r.actors.find(m=>m.id===f.leaderId)||r.actors[0];
  if(f.alive>0&&!done){
   const m={...lead,headHp:f.headHp,bodyHp:f.hp,legHp:f.legHp,wingHp:f.wingHp,
     flightState:air?'air':'ground',flightLift:air?20:0};
   const nearWall=r.targetId!=='caravan'&&Math.abs(x-500)<120;
   const y=Y-(air?(nearWall?128:92):0);
   actor(m,x,y,t,{right:!ret,scale:.72,walk:!air&&Math.abs(n.x-f.x)>1,attack:f.damageEvents!==n.damageEvents?t-.12:-99});
   if(ret&&f.secured>0){
    g.save();g.translate(x+(ret?16:-16),y-38);g.fillStyle='#ab814b';g.strokeStyle='#563c2b';g.lineWidth=2;
    g.beginPath();g.moveTo(-7,-12);g.quadraticCurveTo(-16,-2,-12,8);g.quadraticCurveTo(0,14,12,8);g.quadraticCurveTo(16,-2,7,-12);g.closePath();g.fill();g.stroke();
    line(-7,-10,7,-10,'#d4b477',3);g.restore();
   }
   hpBar(x,Math.max(50,y-88),f.hp,lead.maxBodyHp,'#52d697');
   if(!ret&&guard&&f.damageEvents!==n.damageEvents)sparkBurst(x+62,y-44,(t*3)%1,'#ffd999',false);
  }
  g.restore();
  g.save();g.fillStyle='rgba(24,22,28,.82)';g.fillRect(12,12,302,32);g.fillRect(W-290,12,278,32);
  g.fillStyle='#f4e5c5';g.font='bold 17px sans-serif';g.textBaseline='middle';
  g.fillText((globalThis.GameI18n?.text || (text=>text))('出征 '+r.actors.length+'只 · '+(f.alive+f.escaped)+'只尚存'),22,28);
  g.fillText((globalThis.GameI18n?.text || (text=>text))('守军 '+f.enemies+'/'+o.guardCount+' · 金币 '+f.secured),W-280,28);
  if(done){
   g.fillStyle='rgba(25,22,29,.9)';g.fillRect(250,92,620,108);g.textAlign='center';
   g.fillStyle=o.gold?'#e8c579':'#dca8a2';g.font='bold 30px sans-serif';g.fillText((globalThis.GameI18n?.text || (text=>text))(o.gold?'劫掠归来 · +'+o.gold+' 金币':'劫掠失败'),560,117);
   g.fillStyle='#f2e3cc';g.font='19px sans-serif';
   const escaped=o.results.filter(x=>x.escaped).length,dead=o.results.filter(x=>x.dead).length,lost=o.results.filter(x=>x.stranded).length;
   g.fillText((globalThis.GameI18n?.text || (text=>text))('归来 '+escaped+'只 · 战死 '+dead+'只 · 未归 '+lost+'只 · 守军倒下 '+o.guardDead+'人'),560,158);
  }
  g.restore();
  say(done?r.summary:ret?(f.secured>0?'夺取财物后撤离。':'魔偶撤退。'):f.phase==='vault'?'前方魔偶接近财物，迎战守备人员。':f.phase==='gate'?(air?'飞行突袭，越过防御设施。':'地面队伍攻打城门。'):'魔偶队伍接近目标。');
 }
 function groupRaid(r,t){
  liveRaidTargets=[];
  const o=r.outcome;
  if(!o.events||!o.frames[0]?.actors)return legacyGroupRaid(r,t);  // Fixed framing for the entire sortie (including completion and replay).
  // Base it on the dispatched roster, not future events that tactics may change.
  const canClawCarry=r.actors.some(m=>m.legId==='gold_dragon_leg'&&m.legHp>0&&m.headHp>0&&Sim.getMonsterFlightStance(m)!=='ground'&&
   (Sim.hasBuiltInWings(m.bodyId)||m.wingHp>0)&&Sim.getFlightCapacity(m.bodyId,m.wingId)-Sim.getFlightLoad(m.bodyId,m.legId)>=.8-1e-7);
  const zoom=canClawCarry?.78:1,viewWidth=W/zoom,viewTop=H-H/zoom;

  const frames=o.frames,done=t>=o.duration,q=done?frames.at(-1).t:Math.min(1,t/o.duration)*frames.at(-1).t;
  let i=0;while(i+1<frames.length&&frames[i+1].t<=q)i++;
  const f=frames[i],n=frames[Math.min(i+1,frames.length-1)],k=clamp((q-f.t)/Math.max(.001,n.t-f.t));
  const interp=a=>{const b=n.actors.find(z=>z.id===a.id);return b? a.x+(b.x-a.x)*k:a.x;};
  const leader=f.actors.find(a=>a.id===f.leaderId),leaderX=100+(leader?interp(leader):f.x);
  const camera=raidCamera(o,r.targetId,q,viewWidth);
  const rate=Math.max(.01,frames.at(-1).t/o.duration),age=e=>(q-e.t)/rate;
  const nearbyEvents=o.events.filter(e=>(e.type==='ballistaFire'&&e.t<=q&&q<=e.impact)||(e.t>=q-1.05*rate&&e.t<=q+.36*rate)),recent=(type,id)=>nearbyEvents.filter(e=>e.type===type&&e.t<=q&&(e.actor===id||e.guard===id)).at(-1);
  const gx=h=>100+(f.guardPositions?.[h.id]!=null?f.guardPositions[h.id]+((n.guardPositions?.[h.id]??f.guardPositions[h.id])-f.guardPositions[h.id])*k:h.x),gy=h=>h.ballista?Y-(h.platformHeight||185):(f.guardElevated?.[h.id]??h.elevated)?Y-(r.targetId==='treasury'?109:88):Y+(h.fy||0)*.23;
   // Authoritative per-frame aura state; old recorded sorties retain a position-based fallback.
   const buffsAt=h=>f.guardBuffs?(f.guardBuffs[h.id]||[]):[...new Set(o.guards.filter(a=>a.altar&&f.guardIds.includes(a.id)&&Math.abs((f.guardPositions?.[h.id]??h.x)-(f.guardPositions?.[a.id]??a.x))<=a.auraRadius&&(a.altarKind==='heal'?!h.ballista:a.altarKind==='defense'?a.id!==h.id:!h.ballista&&!h.altar)).map(a=>a.altarKind))];
  const ay=(a,ax)=>{
   const following=n.actors.find(z=>z.id===a.id);
   if(Number.isFinite(a.lift)&&Number.isFinite(following?.lift))return Y-(a.lift+(following.lift-a.lift)*k);
   if(Number.isFinite(a.lift))return Y-a.lift;
   if(a.fallUntil>q)return Y-((a.fallUntil-q)/.75)*((r.targetId!=='caravan'&&Math.abs(ax-500)<120)?128:92);
   if(a.air){
    const b=n.actors.find(z=>z.id===a.id),fallback=r.targetId!=='caravan'&&Math.abs(ax-500)<120?128:92;
    const lift=a.lift??(a.dive?16:fallback),next=b?.air?(b.lift??(b.dive?16:fallback)):lift;
    return Y-(lift+(next-lift)*k);
   }
   return Y;
  };
  const actorAt=id=>f.actors.find(a=>a.id===id);
  // The same cast start/end journal drives mouth pose and the continuous
  // flame. Seeking or replaying never creates a second attack.
  const activeBreath=id=>{
   const e=o.events.findLast(e=>e.actor===id&&e.t<=q&&(e.type==='breathStart'||e.type==='breathEnd'));
   return e?.type==='breathStart'&&q<e.end?e:null;
  };
  function purse(px,py,size=1){
   g.save();g.translate(px,py);g.scale(size,size);g.fillStyle='#b3874f';g.strokeStyle='#563c2b';g.lineWidth=2;
   g.beginPath();g.moveTo(-7,-12);g.quadraticCurveTo(-16,-2,-12,8);g.quadraticCurveTo(0,14,12,8);g.quadraticCurveTo(16,-2,7,-12);g.closePath();g.fill();g.stroke();line(-7,-10,7,-10,'#e4c18a',3);g.restore();
  }
  g.save();g.translate(0,-viewTop*zoom);g.scale(zoom,zoom);
  root.CinemaWorld.draw(g,{kind:'raid',camera,target:r.targetId,time:t,gateOpen:f.gate<=0,gateHp:f.gate,innerGateHp:f.innerGate,facilities:o.facilities,viewWidth,viewTop});
  g.save();g.translate(-camera,0);
  const vault=100+(o.lootX??(r.targetId==='caravan'?440:960));
   for(const fire of f.firePatches||[]){
    const px=100+fire.x;if(px+fire.radius<camera||px-fire.radius>camera+viewWidth)continue;
    const alpha=clamp((fire.until-q)/.6);
    g.save();g.globalAlpha=.65*alpha;g.fillStyle='rgba(250,107,40,.32)';g.beginPath();g.ellipse(px,Y+2,fire.radius,9,0,0,Math.PI*2);g.fill();
    for(let j=0;j<5;j++){const xx=px+(j-2)*fire.radius*.38;const yy=Y-5-Math.sin(t*12+j*2)*3;g.fillStyle=j%2?'#ffab4e':'#ff7033';g.beginPath();g.moveTo(xx-4,Y);g.quadraticCurveTo(xx-8,yy-6,xx+2,yy-14);g.quadraticCurveTo(xx+9,yy-2,xx+5,Y);g.closePath();g.fill();}
    g.restore();
   }
   for(const ice of f.icePatches||[]){
    const px=100+ice.x;if(px+ice.radius<camera||px-ice.radius>camera+viewWidth)continue;
    g.save();g.globalAlpha=.63*clamp((ice.until-q)/8);g.fillStyle='#a4dce9';g.strokeStyle='#e1fbff';g.lineWidth=1.5;
    g.beginPath();g.ellipse(px,Y+2,ice.radius,11,0,0,Math.PI*2);g.fill();g.stroke();
    for(let j=0;j<4;j++){const xx=px+(j-1.5)*19;line(xx-8,Y+4,xx+5,Y-4,'#e1fbff',1);}
    g.restore();
   }
  if(o.facilities)for(const facility of o.facilities){
   const hp=facility.id==='outer'?f.gate:f.innerGate;
   if(!(hp>0))continue;
   const px=100+facility.x,py=facility.id==='outer'?Y-72:Y-87;
   if(px<camera-60||px>camera+viewWidth+60)continue;
   hpBar(px,py,hp,facility.maxHp,'#d5b373');
  }
  if(f.vaultGold>0&&vault-camera<viewWidth+70)prop(3,vault,Y-4,48);
  // Guards occupy fixed world positions, including the outbound AND inbound
  // journey. The defeated remain on the same platform or ground plane.
  const batteries=o.guards.filter(h=>h.ballista);
  for(const battery of batteries){
   const px=gx(battery),height=battery.platformHeight||185,roof=Y-height,live=f.guardIds.includes(battery.id);
   g.save();g.strokeStyle='#414653';g.lineWidth=3;g.fillStyle='#777e88';g.fillRect(px-36,roof,72,height);g.strokeRect(px-36,roof,72,height);
   for(let j=1;j<height/18;j++){const yy=Y-j*18;line(px-33,yy,px+33,yy,'#515863',1.3);for(let dx=-18+(j%2)*15;dx<31;dx+=28)line(px+dx,yy,px+dx,yy+18,'#515863',1);}
   g.fillStyle='#a5aab0';g.fillRect(px-41,roof-8,82,10);g.strokeRect(px-41,roof-8,82,10);
   for(const yy of [roof+43,roof+109]){g.fillStyle='#343944';g.fillRect(px-5,yy,10,22);g.strokeRect(px-5,yy,10,22);}
   const last=o.events.findLast(e=>e.guard===battery.id&&e.t<=q&&['ballistaAim','ballistaFire','ballistaCancel'].includes(e.type));
   const aiming=live&&last?.type==='ballistaAim'&&q<last.release,shooting=live&&last?.type==='ballistaFire'&&q-last.t<.35;
   const target=aiming?actorAt(last.actor):null,tx=target?100+interp(target):last?.to!=null?100+last.to:px-200,ty=target?ay(target,tx)-30:last?.lift!=null?Y-last.lift-30:roof-80;
   const side=tx<px?-1:1,angle=Math.atan2(ty-(roof-19),Math.max(1,Math.abs(tx-px))),pull=aiming?clamp((q-last.t)/(last.release-last.t)):0;
   // The operator is articulated separately from the weapon and never moves off the roof.
   // Hand placement follows the stock/crank rather than reusing a handheld bow clip.
   const reload=live&&last?.type==='ballistaFire'&&!shooting&&q-last.t<2.2;
   const crank=reload?Math.sin((q-last.t)*9):0,recoil=shooting?Math.sin(Math.min(1,(q-last.t)/.35)*Math.PI)*4:0;
   const ox=px-side*(23+recoil),oy=roof-1;
   const poly=(pts,fill)=>{g.fillStyle=fill;g.strokeStyle='#302a32';g.lineWidth=1.8;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();g.stroke();};
   const joint=(x,y,r,fill)=>{g.fillStyle=fill;g.strokeStyle='#302a32';g.lineWidth=1.4;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.stroke();};
   g.save();g.translate(ox,oy);g.scale(side,1);
   if(!live)g.rotate(1.35);
   // Boots, bent legs, leather coat, shoulder plates and helmet.
   line(-5,-12,-8,-2,'#302a32',6);line(5,-12,8,-2,'#302a32',6);
   line(-10,-1,-3,-1,'#635047',5);line(4,-1,12,-1,'#635047',5);
   poly([[-9,-29],[8,-29],[11,-12],[4,-9],[-10,-12]],'#766447');
   poly([[-10,-29],[-2,-32],[4,-24],[-10,-23]],'#a5a5a8');
   poly([[-10,-14],[10,-14],[10,-11],[-10,-11]],'#433936');
   joint(0,-37,8,'#d7b49a');poly([[-9,-37],[-8,-44],[0,-48],[8,-44],[10,-37],[3,-37],[2,-40],[-5,-38]],'#7d8d96');
   line(-5,-44,3,-46,'#c1c8c8',1.5);joint(4,-36,1.2,'#302a32');
   if(live){
    const hx=(aiming?15+8*pull:reload?10+5*crank:16),hy=aiming?-20-5*pull:reload?-14+4*crank:-21;
    line(5,-26,9,-20,'#302a32',7);line(5,-26,9,-20,'#a5a5a8',4);
    line(9,-20,hx,hy,'#302a32',6);line(9,-20,hx,hy,'#927956',3);joint(hx,hy,3,'#d7b49a');
    const bx=(reload?12-5*crank:22),by=reload?-20-4*crank:-26;
    line(-4,-26,4,-30,'#302a32',7);line(-4,-26,4,-30,'#818d95',4);line(4,-30,bx,by,'#302a32',6);line(4,-30,bx,by,'#927956',3);joint(bx,by,3,'#d7b49a');
   }
   g.restore();
   g.fillStyle='#514239';g.fillRect(px-8,roof-19,16,19);g.strokeRect(px-8,roof-19,16,19);
   g.translate(px,roof-19);g.scale(side,1);g.rotate(angle);if(!live)g.rotate(.4);
   g.fillStyle=live?'#936b48':'#5c5048';g.strokeStyle='#302a2c';g.lineWidth=2.5;g.fillRect(-28,-5,56,10);g.strokeRect(-28,-5,56,10);
   g.beginPath();g.moveTo(12,-31);g.quadraticCurveTo(31,-16,20,0);g.quadraticCurveTo(31,16,12,31);g.strokeStyle=live?'#c4a16d':'#675e59';g.lineWidth=5;g.stroke();
   g.beginPath();g.moveTo(12,-31);g.lineTo(-6-17*pull,0);g.lineTo(12,31);g.strokeStyle='#dfd0ae';g.lineWidth=1.8;g.stroke();
   if(aiming){line(-24,0,37,0,'#e2c6a2',3);g.fillStyle='#d3dce1';g.beginPath();g.moveTo(44,0);g.lineTo(32,-5);g.lineTo(32,5);g.closePath();g.fill();}
   if(shooting){g.strokeStyle='#ffdf9a';g.lineWidth=2;g.beginPath();g.arc(27,0,9,0,Math.PI*2);g.stroke();}
   g.restore();
   const batteryHp=f.ballistaHps?.[battery.id]??f.ballistaHp;
     if(live&&buffsAt(battery).includes('defense')){
     g.save();g.fillStyle='#5fb3ff';g.strokeStyle='#142235';g.lineWidth=1.5;g.beginPath();g.moveTo(px-6,roof-72);g.lineTo(px+6,roof-72);g.lineTo(px+6,roof-65);g.lineTo(px,roof-59);g.lineTo(px-6,roof-65);g.closePath();g.fill();g.stroke();g.restore();
    }
   if(live&&px-camera>-60&&px-camera<viewWidth+60)liveRaidTargets.push({id:battery.id,x:px-camera,y:roof-15,rx:48,ry:72,isBallista:true,label:'重弩塔'});
    if(live&&batteryHp!=null)hpBar(px,Math.max(12,roof-55),batteryHp,battery.maxHp,'#d5b373');
   if(aiming){g.save();g.strokeStyle='rgba(255,187,114,.62)';g.lineWidth=1.5;g.setLineDash([7,6]);g.beginPath();g.moveTo(px,roof-19);g.lineTo(tx,ty);g.stroke();g.setLineDash([]);g.restore();}
  }
  const altars=o.guards.filter(h=>h.altar);

  const drawBuffBadges=(cx,cy,buffs)=>{
   if(!buffs.length)return;
   g.save();
   const startX=cx-((buffs.length-1)*12)/2;
   for(let bi=0;bi<buffs.length;bi++){
    const bk=buffs[bi],bx=startX+bi*12;
    if(bk==='defense'){
     g.fillStyle='#5fb3ff';g.strokeStyle='#142235';g.lineWidth=1.5;
     g.beginPath();g.moveTo(bx-4.5,cy-4.5);g.lineTo(bx+4.5,cy-4.5);g.lineTo(bx+4.5,cy+0.5);g.lineTo(bx,cy+5);g.lineTo(bx-4.5,cy+0.5);g.closePath();g.fill();g.stroke();
    }else if(bk==='attack'){
     g.fillStyle='#ff6b57';g.strokeStyle='#2b1212';g.lineWidth=1.5;
     g.beginPath();g.moveTo(bx,cy-5);g.lineTo(bx+4.5,cy+1);g.lineTo(bx+1.6,cy+1);g.lineTo(bx+1.6,cy+4.5);g.lineTo(bx-1.6,cy+4.5);g.lineTo(bx-1.6,cy+1);g.lineTo(bx-4.5,cy+1);g.closePath();g.fill();g.stroke();
    }else{
     g.fillStyle='#54d98c';g.strokeStyle='#10281a';g.lineWidth=1.5;
     g.beginPath();g.moveTo(bx-1.6,cy-4.5);g.lineTo(bx+1.6,cy-4.5);g.lineTo(bx+1.6,cy-1.6);g.lineTo(bx+4.5,cy-1.6);g.lineTo(bx+4.5,cy+1.6);g.lineTo(bx+1.6,cy+1.6);g.lineTo(bx+1.6,cy+4.5);g.lineTo(bx-1.6,cy+4.5);g.lineTo(bx-1.6,cy+1.6);g.lineTo(bx-4.5,cy+1.6);g.lineTo(bx-4.5,cy-1.6);g.lineTo(bx-1.6,cy-1.6);g.closePath();g.fill();g.stroke();
    }
   }
   g.restore();
  };
  const altarPal={
   heal:{main:'#54d98c',fill:'rgba(84,217,140,.11)',stroke:'rgba(84,217,140,.38)',label:'治疗祭坛'},
   defense:{main:'#5fb3ff',fill:'rgba(95,179,255,.11)',stroke:'rgba(95,179,255,.38)',label:'防御祭坛'},
   attack:{main:'#ff6b57',fill:'rgba(255,107,87,.11)',stroke:'rgba(255,107,87,.38)',label:'攻击祭坛'}
  };
  for(const a of altars){
   const px=gx(a),live=f.guardIds.includes(a.id),pal=altarPal[a.altarKind]||altarPal.heal;
   if(px-camera<-a.auraRadius-40||px-camera>viewWidth+a.auraRadius+40)continue;
   if(live){
    g.save();
    g.fillStyle=pal.fill;g.strokeStyle=pal.stroke;g.lineWidth=1.4;
    g.setLineDash([5,4]);g.beginPath();g.ellipse(px,Y+2,a.auraRadius,12,0,0,Math.PI*2);g.fill();g.stroke();
    g.setLineDash([]);
    // Compact stone shrine pedestal + floating crystal
    g.fillStyle='#5c616d';g.strokeStyle='#23262e';g.lineWidth=2;
    g.beginPath();g.moveTo(px-15,Y);g.lineTo(px-11,Y-24);g.lineTo(px+11,Y-24);g.lineTo(px+15,Y);g.closePath();g.fill();g.stroke();
    g.fillStyle='#7b8190';g.fillRect(px-14,Y-28,28,5);g.strokeRect(px-14,Y-28,28,5);
    const bob=Math.sin(t*4+px*.02)*3;
    g.fillStyle=pal.main;g.strokeStyle='#1b1e26';g.lineWidth=1.6;
    g.beginPath();g.moveTo(px,Y-52+bob);g.lineTo(px+9,Y-41+bob);g.lineTo(px,Y-31+bob);g.lineTo(px-9,Y-41+bob);g.closePath();g.fill();g.stroke();
    const pulse=o.events.filter(e=>e.type==='altarPulse'&&e.altar===a.id&&e.t<=q&&age(e)<0.65).at(-1);
    if(pulse){
     const pr=age(pulse)/0.65;
     g.globalAlpha=1-pr;g.strokeStyle=pal.main;g.lineWidth=2.5;
     g.beginPath();g.arc(px,Y-41+bob,10+pr*26,0,Math.PI*2);g.stroke();
    }
    g.restore();
    const ahp=f.altarHps?.[a.id]??a.maxHp;
    hpBar(px,Y-66,ahp,a.maxHp,pal.main);
     drawBuffBadges(px,Y-76,buffsAt(a));
    if(px-camera>-60&&px-camera<viewWidth+60)liveRaidTargets.push({id:a.id,x:px-camera,y:Y-30,rx:32,ry:46,isAltar:true,label:pal.label});
   }else{
    g.save();g.fillStyle='#4a4d57';g.strokeStyle='#24262e';g.lineWidth=1.6;
    g.beginPath();g.moveTo(px-14,Y);g.lineTo(px-8,Y-11);g.lineTo(px+4,Y-8);g.lineTo(px+13,Y);g.closePath();g.fill();g.stroke();
    g.restore();
   }
  }
  const guards=o.guards.filter(h=>!h.ballista&&!h.altar&&gx(h)>camera-90&&gx(h)<camera+viewWidth+90);
  for(const h of guards){
   const down=o.events.find(e=>e.type==='guardDown'&&e.guard===h.id&&e.t<=q),live=f.guardIds.includes(h.id);
   if(!live&&!down)continue;
   // Sky-captured defenders follow the recorded claw position; after release
   // the same journal drives a separate accelerating fall down to the actual plane.
   const sky=f.guardAir?.[h.id];
   if(live&&sky){
    const nextSky=n.guardAir?.[h.id],owner=sky.owner&&actorAt(sky.owner);
    const lift=sky.lift+((nextSky?.lift??(sky.phase==='fall'?sky.landingLift:sky.lift))-sky.lift)*k;
    const laneOffset=owner?(Math.max(0,r.actors.findIndex(m=>m.id===owner.id))%3)*6:0;
    const px=gx(h),py=Y-lift+laneOffset,held=sky.phase==='held';
    const caught=held&&o.events.findLast(e=>e.type==='airGrabCatch'&&e.guard===h.id&&e.actor===sky.owner&&e.t<=q);
    const struggle=held?Math.max(0,q-(caught?.t??q)):null;
    const swing=held?Math.sin(q*12)*(.12+.13*(1-(sky.grip??1))):Math.sin(q*9)*.45+.45;
    hero(h,px,py,t,{scale:.66,right:owner?owner.dir>0:((n.guardPositions?.[h.id]??h.x)>=(f.guardPositions?.[h.id]??h.x)),walk:!held,struggle,travel:q*160,angle:swing,groundY:Y-(sky.landingLift||0)});
    if(held){g.save();g.strokeStyle='rgba(245,211,166,.72)';g.lineWidth=1.5;for(const d of [-1,1]){g.beginPath();g.arc(px+d*17,py-21,8,d<0?2.3:-.8,d<0?3.65:.55);g.stroke();}g.restore();}
    continue;
   }
   const shot=nearbyEvents.filter(e=>(e.type==='guardAttack'||e.type==='guardFireball')&&e.guard===h.id&&age(e)>=-.35&&age(e)<.45).sort((a,b)=>Math.abs(age(a))-Math.abs(age(b)))[0],incoming=nearbyEvents.filter(e=>e.type==='attack'&&e.targets?.includes(h.id)&&e.t<=q).at(-1);
   const px=gx(h),float=(f.guardFloating?.[h.id]||0)>q,py=gy(h)-(float?24+3*Math.sin(t*3+h.x):0),target=shot?actorAt(shot.actor):null,walking=live&&Math.abs((n.guardPositions?.[h.id]??h.x)-(f.guardPositions?.[h.id]??h.x))>.5,dir=target?100+target.x>px:walking?(n.guardPositions?.[h.id]??h.x)>(f.guardPositions?.[h.id]??h.x):f.guardFacings?.[h.id]!=null?f.guardFacings[h.id]>0:leader?leaderX>px:false;
   if(!live){
    const right=down.dir!=null?down.dir>0:dir,fall=clamp(age(down)/.38);
    // Keep the body on its actual defeat plane. Freeze the pose after
    // falling, with a horizontal shadow and no fading/despawn.
    const angle=(right?-1:1)*Math.PI/2*fall;
    if(fall>=.999)shadow(px+(right?-20:20),py+2,29,.28);
    hero(h,px,py-5*fall,0,{scale:.66,right,angle,groundY:py,shadowOn:fall<.999});
    continue;
   }
   const rangeMotion=h.cls==='ranger'?'bow_shot':h.cls==='mage'?'ember_cast':h.cls==='cleric'?'holy_bolt':null;
   const motion=rangeMotion&&root.CharacterRuntime?.actor(h)?.clips?.[rangeMotion]?rangeMotion:null;
   liveRaidTargets.push({id:h.id,x:px-camera,y:py-34,rx:28,ry:44,isBallista:false,label:(ranks[h.tier]||'')+(names[h.cls]||h.cls)});
   const petrified=(f.guardPetrified?.[h.id]||0)>q;
    if(f.guardCaged?.[h.id]){
     const owner=actorAt(f.guardCaged[h.id]);if(owner&&Math.abs(owner.x-(px-100))<=20)continue;
     if(owner){g.save();g.setLineDash([3,3]);line(100+interp(owner),ay(owner,100+interp(owner))-38,px,py-28,'#c0c6d1',3);g.restore();}
    }
    if(float){shadow(px,gy(h)+2,20,.27);g.save();g.strokeStyle='#c7c0ff';g.lineWidth=1.5;g.beginPath();g.ellipse(px,py+5,22,7,0,0,Math.PI*2);g.stroke();g.restore();}
    g.save();if(petrified)g.filter='grayscale(1) contrast(.85) brightness(1.12)';
    hero(h,px,py,petrified?0:t,{scale:.66,right:f.guardBraces?.[h.id]?f.guardBraces[h.id].dir>0:dir,groundY:py,walk:!petrified&&walking&&!f.guardCaged?.[h.id],hit:!petrified&&!!incoming&&age(incoming)<.28,attack:!petrified&&shot?t-Math.max(0,age(shot)+.35):-99,motion});
    g.restore();
     const brace=f.guardBraces?.[h.id],blocked=recent('guardShieldBlock',h.id);
     if(!petrified&&(brace||blocked&&age(blocked)<.28)){
      const dir=brace?.dir??blocked.dir,sx=px+dir*15,sy=py-27;
      g.save();g.strokeStyle=blocked&&age(blocked)<.28?'#e0f5ff':'#88b6cd';g.lineWidth=blocked&&age(blocked)<.28?3:1.7;
      g.beginPath();g.ellipse(sx,sy,8,18,0,0,Math.PI*2);g.stroke();g.restore();
     }
    if(petrified){g.save();g.strokeStyle='#c5c6d8';g.lineWidth=1.3;g.beginPath();g.ellipse(px,py-24,24,32,0,0,Math.PI*2);g.stroke();g.restore();}
   if(h.special||h.royalSkill){g.save();g.fillStyle='#d6ab63';g.strokeStyle='#493c31';g.lineWidth=1.4;g.beginPath();g.moveTo(px,py-72);g.lineTo(px+5,py-67);g.lineTo(px,py-62);g.lineTo(px-5,py-67);g.closePath();g.fill();g.stroke();g.restore();}
     const royalCast=f.guardRoyalCasts?.[h.id];
     if(royalCast&&!petrified){
      g.save();g.strokeStyle=royalCast==='fireball'?'#f8ac65':royalCast==='group_heal'?'#98e5b0':royalCast==='tether_arrow'?'#a7e6d8':'#b7d7f4';g.lineWidth=2;
      g.beginPath();g.arc(px,py-32,24+2*Math.sin(t*12),-.8,Math.PI+.8);g.stroke();g.restore();
     }
    drawBuffBadges(px,py-68-((h.special||h.royalSkill)?11:0),buffsAt(h));
  }
   // The warning stays at the real aimed ground point, not on a moving actor.
   for(const aim of Object.values(f.guardRoyalFireballAim||{})){
    const px=100+aim.x;g.save();g.fillStyle='rgba(237,104,51,.15)';g.strokeStyle='#ffc17a';g.lineWidth=1.8;g.setLineDash([5,4]);
    g.beginPath();g.ellipse(px,Y-2,aim.radius,10,0,0,Math.PI*2);g.fill();g.stroke();g.restore();
   }
  // Render all actual teammates in the stable battlefield composition.
  // Focus changes still affect combat/captions but never steer the camera.
  const order=new Map(r.actors.map((m,i)=>[m.id,i]));
  const lane=a=>((order.get(a.id)||0)%3)*6;
  const mouths=new Map();
  const flameTarget=(a,e)=>{
   const h=o.guards.find(z=>z.id===e.guard);if(!h)return null;
   const b=n.actors.find(z=>z.id===a.id),from=a.flameX??h.x,to=b?.flameX??from;
   return {x:100+from+(to-from)*k,y:gy(h)-13,h};
  };
  const shown=f.actors.filter(a=>100+interp(a)>=camera-90&&100+interp(a)<=camera+viewWidth+90)
   .slice().sort((a,b)=>lane(a)-lane(b)||(order.get(a.id)||0)-(order.get(b.id)||0));
  for(const a of shown){
   if(done)break;
   const base=r.actors.find(m=>m.id===a.id);if(!base)continue;
   const carrier=a.carriedBy?f.actors.find(z=>z.id===a.carriedBy):null;
    const px=carrier?100+interp(carrier)+(carrier.dir>0?-19:19):100+interp(a),py=carrier?ay(carrier,100+interp(carrier))+lane(carrier)-48:ay(a,px)+lane(a),fall=a.fallUntil>q;
   const isDragon=['dragon_body','gold_dragon_body'].includes(base.bodyId);
   const hasFlightPose=isDragon||['bat_wings','rotor_wings'].includes(base.wingId);
   const height=Math.max(0,Y+lane(a)-py),amount=clamp(height/55);
   const next=n.actors.find(z=>z.id===a.id);
   const speed=Number.isFinite(a.flightSpeed)?a.flightSpeed+( (next?.flightSpeed??a.flightSpeed)-a.flightSpeed)*k:0;
   const vertical=(a.verticalSpeed??0)+((next?.verticalSpeed??a.verticalSpeed??0)-(a.verticalSpeed??0))*k;
   // The raid already projected altitude into py. Do not lift a second time
   // inside the character renderer, but keep the flight pose and wing beat.
   const m={...base,headHp:a.headHp,bodyHp:Math.max(1,a.hp),legHp:a.legHp,wingHp:a.wingHp,goldBrace:a.brace==='gold'?{windup:0,active:1,dir:a.dir,hits:0}:null,gargoyleGuard:a.brace==='stone'?{windup:0,active:1,dir:a.dir,hits:0}:null,flightState:fall?'falling':a.air||hasFlightPose&&height>1?(a.dive?'dive':'air'):'ground',flightLift:hasFlightPose?0:a.air?20:0,fallTimeLeft:0};
   const strike=recent('attack',a.id)||recent('gateAttack',a.id),aim=recent('aim',a.id),hit=nearbyEvents.filter(e=>e.type==='guardAttack'&&e.actor===a.id&&e.hit&&e.t<=q).at(-1);
   const chainAim=aim?.skill==='chain'&&q<aim.impact?aim:null,chainWind=chainAim&&q<chainAim.release;
   const captiveId=base.bodyId==='maiden'?Object.keys(f.guardCaged||{}).find(id=>f.guardCaged[id]===a.id):null;
   const captured=captiveId&&o.events.findLast(e=>e.type==='capture'&&e.actor===a.id&&e.guard===captiveId&&e.t<=q);
   const closed=captured&&o.events.findLast(e=>e.type==='cageClose'&&e.actor===a.id&&e.guard===captiveId&&e.t>=captured.t&&e.t<=q);
   const cageOpen=captiveId?(closed?1-clamp((q-closed.t)/.26):1):undefined;
   const plume=a.grab?null:activeBreath(a.id),target=plume&&flameTarget(a,plume);
   const angle=carrier?(carrier.dir>0?-.65:.65):fall?(1-(a.fallUntil-q)/.75)*a.dir*.85:a.grab&&!a.grab.rotor?(a.grab.phase==='climb'?-.14:.20)*a.dir:0;
   const pitch=target&&a.air?clamp(Math.atan2(target.y-(py-83),Math.max(16,Math.abs(target.x-px)))-.12,.12,1.04):0;
   actor(m,px,py,t,{right:a.dir>0,scale:.72,groundY:Y+lane(a),walk:!carrier&&!a.air&&!fall&&a.moving,angle,breath:!!plume,breathActive:!!plume&&a.headHp>0&&!fall,breathPitch:pitch,flightAmount:hasFlightPose?amount:undefined,flightSpeed:speed,flightDir:a.flightDir??a.dir,verticalSpeed:vertical,attackKind:chainAim||strike?.skill==='chain'?'chain':strike?.channel==='pierce'&&base.bodyId==='crossbow'?'shot':strike?.channel==='pierce'&&base.bodyId==='goblin'?'throw':'melee',cageOpen,chainOut:!!chainAim&&!chainWind,onMouth:pt=>mouths.set(a.id,pt),charge:!a.grab&&aim?.breath&&aim.release>q?Math.max(.01,aim.release-q):0,attack:a.grab?-99:chainWind?t+(chainAim.release-q)/rate:strike&&strike.skill!=='crush'&&age(strike)<.55?t-age(strike):-99,hit:hit&&age(hit)<.36?t-age(hit):-99});
   if(a.brace){const sx=px+a.dir*23;g.save();g.strokeStyle=a.brace==='gold'?'#f5d77b':'#b9c7d8';g.lineWidth=3;g.beginPath();g.ellipse(sx,py-39,10,26,0,0,Math.PI*2);g.stroke();g.restore();}
    if(a.royalSlowUntil>q&&!a.air){g.save();g.strokeStyle='#a8e5ce';g.lineWidth=1.8;g.setLineDash([3,2]);g.beginPath();g.ellipse(px,py-7,20,7,0,0,Math.PI*2);g.stroke();g.restore();}
    if(a.loot)purse(px+(a.dir>0?-17:17),py-38,.9);
    for(const [j,piece] of (a.salvage||[]).entries()){
     root.DungeonSprites?.drawPartIcon(g,piece.kind,piece.id,px-a.dir*(20+j*12),py-15-j*9,.27,0);
    }
   // Each number is a stable roster identity, not a level or a new unit.
   // Show a separate health bar for every visible golem. A focus change
   // cannot make one golem appear to regain another golem's HP.
   const barY=Math.max(viewTop+50/zoom,py-116)+(order.get(a.id)%3)*10;
   hpBar(px,barY,a.hp,base.maxBodyHp,'#52d697');
   g.save();g.font='bold 11px sans-serif';g.textAlign='center';g.fillStyle='#241d20';g.fillRect(px-35,barY-2,12,10);
   g.fillStyle='#f7e4be';g.fillText((globalThis.GameI18n?.text || (text=>text))(String((order.get(a.id)||0)+1)),px-29,barY+7);g.restore();
   const healed=recent('heal',a.id);
   if(healed&&age(healed)<.6){g.save();g.fillStyle='#8ee5af';g.font='bold 13px sans-serif';g.textAlign='center';g.fillText((globalThis.GameI18n?.text || (text=>text))('+'+healed.amount),px,barY-8-age(healed)*15);g.restore();}

  }
  for(const e of o.events){
   if(e.type!=="partDetach"||e.t>q||100+e.x<camera-35||100+e.x>camera+viewWidth+35)continue;
   const fall=clamp((q-e.t)/.45),px=100+e.x+Math.sin(fall*Math.PI)*12;
   const py=Y-9-(1-fall*fall)*28;
   g.save();g.globalAlpha=.88;shadow(px,Y+2,9,.24);
   root.DungeonSprites?.drawPartIcon(g,e.kind,e.partId,px,py,.40,0);g.restore();
  }
  for(const p of f.drops){
   const fall=clamp((q-p.ready+.75)/.75),py=Y-9-(1-fall*fall)*86;
   shadow(100+p.x,Y+1,12,.27);
   purse(100+p.x+Math.sin(fall*Math.PI)*22,py,.9);
  }
  for(const a of shown){
   const e=activeBreath(a.id);if(!e||a.headHp<=0||a.hp<=0||a.fallUntil>q)continue;
   const target=flameTarget(a,e),mouth=mouths.get(a.id);if(!target||!mouth)continue;
   const {x:tx,y:ty,h}=target,{x:sx,y:sy}=mouth;
   const p=clamp((q-e.t)/.23),fade=clamp((e.end-q)/.18),gold=r.actors.find(m=>m.id===a.id)?.headId==='gold_dragon_head';
   root.CombatVFX?.dragonFlame(g,sx,sy,sx+(tx-sx)*p,sy+(ty-sy)*p,t,gold?23:13,Math.min(1,fade+.2));
   if(p>.95){
    for(let j=0;j<5;j++){
     const x=tx+(j-2)*e.radius*.17, y=gy(h)-9+Math.sin(t*11+j)*4;
     root.CombatVFX?.disk(g,x,y,12+Math.sin(t*17+j)*3,'#ef6327',.52,true);
    }
   }
  }
  // Exact attack events: projectiles originate at the stationary shooter
  // and fly towards the recorded target; misses visibly pass the flyer.
  for(const e of nearbyEvents){
   if(e.type==='aim'&&e.skill==='chain'&&Number.isFinite(e.impact)){
     if(q<e.release||q>=e.impact||!actorAt(e.actor))continue;
     const p=clamp((q-e.release)/Math.max(.001,e.impact-e.release)),sx=100+e.x,sy=Y-(e.lift??(e.air?92:0))-45,tx=100+e.to,h=o.guards.find(z=>z.id===e.guard),ty=h?gy(h)-42:Y-44;
     g.save();g.setLineDash([4,3]);line(sx,sy,sx+(tx-sx)*p,sy+(ty-sy)*p,'#dce3ec',3);g.restore();
    }else if(e.type==='ballistaFire'){
    if(q<e.t||q>e.impact)continue;
    const p=clamp((q-e.t)/(e.impact-e.t)),sx=100+e.from,sy=Y-(batteries.find(h=>h.id===e.guard)?.platformHeight||185)-19,tx=100+e.to,ty=Y-e.lift-30;
    const xx=sx+(tx-sx)*p,yy=sy+(ty-sy)*p,angle=Math.atan2(ty-sy,tx-sx);
    g.save();g.translate(xx,yy);g.rotate(angle);line(-32,0,12,0,'#352c30',5);line(-32,-1,12,-1,'#bd9c70',2);g.fillStyle='#d9e1e5';g.beginPath();g.moveTo(20,0);g.lineTo(7,-6);g.lineTo(7,6);g.closePath();g.fill();g.restore();
   }else if(e.type==='ballistaImpact'){
    const p=age(e)/.38;if(e.hit&&p>=0&&p<1)sparkBurst(100+e.to,Y-e.lift-30,p,'#ffdf91',true);
   }else if(e.type==='petrify'||e.type==='janus'){
     const p=age(e)/.85;if(p<0||p>1)continue;
     const target=o.guards.find(h=>h.id===e.guard),source=actorAt(e.actor);if(!target)continue;
     const sx=100+e.x,sy=(source?ay(source,sx):Y)-55,tx=gx(target),ty=gy(target)-46;
     g.save();g.globalAlpha=1-p;line(sx,sy,tx,ty,'#dcc3fa',3);sparkBurst(tx,ty,p,'#d9c6ee',false);g.restore();
    }else if(e.type==='airGrabImpact'){
     const p=age(e)/.5;if(p>=0&&p<=1){const px=100+e.x,py=Y-(e.lift||0);dustPuff(px,py,p,'rgba(216,197,171,.72)',e.applied>0?1.1:.55);if(e.applied>0)sparkBurst(px,py-15,p,'#e5c398',false);}
    }else if(e.type==='guardFireball'){
     const caster=o.guards.find(h=>h.id===e.guard),elapsed=age(e),px=100+e.to;
     if(elapsed>=-.30&&elapsed<0&&caster){
      const p=clamp((elapsed+.30)/.30),sx=100+e.from,sy=gy(caster)-38,xx=sx+(px-sx)*p,yy=sy+(Y-16-sy)*p-Math.sin(p*Math.PI)*16;
      g.save();g.fillStyle='#ff9046';g.beginPath();g.arc(xx,yy,8,0,Math.PI*2);g.fill();g.fillStyle='#ffe2a0';g.beginPath();g.arc(xx,yy,4,0,Math.PI*2);g.fill();g.restore();
     }else if(elapsed>=0&&elapsed<.55){
      const p=elapsed/.55;g.save();g.globalAlpha=1-p;g.fillStyle='rgba(247,126,54,.28)';g.strokeStyle='#ffb56c';g.lineWidth=2.4;
      g.beginPath();g.ellipse(px,Y-10,Math.max(3,e.radius*Math.min(1,.25+p*2)),10+14*p,0,0,Math.PI*2);g.fill();g.stroke();g.restore();
      for(const u of e.targets||[])sparkBurst(100+u.x,Y-(u.lift||0)-32,p,'#ffbc70',false);
     }
    }else if(e.type==='guardGroupHeal'){
     const p=age(e)/.75;if(p<0||p>1)continue;
     for(const h of e.healed||[]){
      const target=o.guards.find(z=>z.id===h.id);if(!target)continue;
      const px=gx(target),py=gy(target)-37;
      g.save();g.globalAlpha=1-p;g.strokeStyle='#89e3a3';g.lineWidth=2;g.beginPath();g.arc(px,py,12+20*p,0,Math.PI*2);g.stroke();
      g.fillStyle='#9aefb6';g.font='bold 13px sans-serif';g.textAlign='center';g.fillText('+'+Math.round(h.amount*10)/10,px,py-16-16*p);g.restore();
     }
    }else if(e.type==='guardAttack'){
    const h=o.guards.find(z=>z.id===e.guard);if(!h)continue;
    const px=gx(h),py=gy(h)-38,tx=100+e.to,ty=Y-(e.lift??(e.dive?16:e.air?(r.targetId!=='caravan'&&Math.abs(tx-500)<120?128:92):0))-37;
    const ranged=['ranger','mage','cleric'].includes(h.cls);
    if(ranged&&age(e)>=-.35&&age(e)<=.10){
     const p=clamp((age(e)+.35)/.35),xx=px+(tx-px)*p,yy=py+(ty-py)*p-Math.sin(p*Math.PI)*19+(e.hit?0:p*28);
     if(h.cls==='ranger'){const ang=Math.atan2(ty-py,tx-px);g.save();g.translate(xx,yy);g.rotate(ang);line(-14,0,6,0,e.skill==='tether_arrow'?'#99e6cf':'#d9c39c',2);g.fillStyle=e.skill==='tether_arrow'?'#99e6cf':'#b7c5ca';g.beginPath();g.moveTo(8,0);g.lineTo(1,-4);g.lineTo(1,4);g.fill();g.restore();}
     else{g.fillStyle=h.cls==='mage'?'#ff925f':'#b5d6a0';g.beginPath();g.arc(xx,yy,5,0,Math.PI*2);g.fill();}
    }
    if(!ranged&&age(e)>=0&&age(e)<.38)slashArc(tx,ty,age(e)/.38,tx>px,e.skill==='shield_bash'?'#bad8f5':'#ffb89e');
    if(e.hit&&age(e)>=0&&age(e)<.42)sparkBurst(tx,ty,age(e)/.42,e.skill==='shield_bash'?'#bad8f5':e.skill==='tether_arrow'?'#99e6cf':'#ffb48e',true);
   }else if(e.type==='attack'||e.type==='gateAttack'){
    const p=age(e)/.48;if(p<0||p>1)continue;
    const tx=100+e.to,ax=100+e.x,h=e.guard?o.guards.find(z=>z.id===e.guard):null,ty=h?gy(h)-42:Y-44;
    if(e.skill==='screech'){
     const sy=Y-(e.lift??(e.air?92:0))-45,dir=tx>=ax?1:-1;
     g.save();g.strokeStyle='#ffe18c';g.lineWidth=2;g.globalAlpha=1-p;
     for(let j=0;j<3;j++){const r=18+(p+j*.18)*95;g.beginPath();g.arc(ax,sy,r,dir>0?-.65:Math.PI-.65,dir>0?.65:Math.PI+.65);g.stroke();}
     g.restore();
    }else if(e.channel==='shock'){
     const sy=Y-(e.lift??(e.air?92:0))-45;
     g.save();g.strokeStyle='#a7e8ff';g.lineWidth=2;g.globalAlpha=1-p;g.beginPath();g.moveTo(ax,sy);
     for(let j=1;j<=7;j++){const f=j/7;g.lineTo(ax+(tx-ax)*f,sy+(ty-sy)*f+(j===7?0:(j%2?7:-7)));}
     g.stroke();g.restore();
    }else if(e.breath){
     // Each event is a real damage pulse. The plume itself is rendered once
     // from the cast journal, not once per damage event.
     if(e.pulse){
      for(const id of e.targets||[]){const victim=o.guards.find(z=>z.id===id);if(victim)sparkBurst(gx(victim),gy(victim)-30,p,'#ffb44f',false);}
      continue;
     }
     // Compatibility for older raid journals without a continuous cast.
     const source=actorAt(e.actor),sy=(source?ay(source,ax):Y-(e.air?92:0))-48;
     const sx=ax+(tx>=ax?20:-20);
     root.CombatVFX?.dragonFlame(g,sx,sy,sx+(tx-sx)*clamp(p*2.3),sy+(ty-sy)*clamp(p*2.3),t,17,1-p);
    }else if(e.skill==='chain'){
     const sy=Y-(e.lift??(e.air?92:0))-45,reach=1-p*.7;
     g.save();g.globalAlpha=1-p;g.setLineDash([4,3]);line(ax,sy,ax+(tx-ax)*reach,sy+(ty-sy)*reach,'#dce3ec',3);g.restore();
    }else if(e.channel==='fire'||e.channel==='pierce'){
     const sy=Y-(e.lift??(e.dive?16:e.air?92:0))-45;
     const xx=ax+(tx-ax)*p,yy=sy+(ty-sy)*p;
     g.fillStyle=e.channel==='fire'?'#ffbe65':'#d5e5ea';g.beginPath();g.ellipse(xx,yy,e.channel==='fire'?18:9,4,0,0,Math.PI*2);g.fill();
    }else if(e.type==='gateAttack'){
     slashArc(tx,ty,p,tx>=ax,'#ffeaa8');
     if(p>.25)rockShards(tx,Y-28,clamp((p-.25)/.75));
    }else slashArc(tx,ty,p,tx>=ax,'#ffeaa8');
    if(p>.4)sparkBurst(tx,ty,(p-.4)/.6,'#ffe496',false);
   }else if(e.type==='pickup'||e.type==='take'){
    const p=age(e)/.65;if(p>=0&&p<=1){g.fillStyle='#ffdf87';g.font='bold 16px sans-serif';g.textAlign='center';g.fillText((globalThis.GameI18n?.text || (text=>text))('+'+e.gold),100+e.x,Y-65-22*p);g.textAlign='start';}
   }
  }
  if(!done){
   const drawId=(id,color,dashed)=>{
    if(!id||!f.guardIds.includes(id)||f.guardAir?.[id])return;
    const h=o.guards.find(z=>z.id===id);if(!h)return;
    drawTargetReticle(gx(h),h.ballista?Y-(h.platformHeight||185)-18:h.altar?Y-30:gy(h)-36,h.ballista?34:h.altar?26:24,t,color,dashed);
   };
   drawId(f.focusGuardId,'#ff3b3b',false);
   if(lastHoverGuardId&&lastHoverGuardId!==f.focusGuardId)drawId(lastHoverGuardId,'#ff7f7f',true);
  }
  g.restore();g.restore();
  if(zoom!==1)liveRaidTargets=liveRaidTargets.map(it=>({...it,x:it.x*zoom,y:(it.y-viewTop)*zoom,rx:it.rx*zoom,ry:it.ry*zoom}));
  g.save();g.fillStyle='rgba(24,22,28,.82)';const towerXs=batteries.map(h=>(gx(h)-camera)*zoom); const avoid=(preferred,width,other)=>{const candidates=[preferred,12,W-width-12,...towerXs.flatMap(x=>[x+55,x-55-width])].filter(x=>x>=12&&x+width<=W-12&&towerXs.every(t=>t+52<x||t-52>x+width)&&(!other||x+width+8<=other[0]||x>=other[0]+other[1]+8));return candidates.sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred))[0];};const leftHud=avoid(12,302)??12,rightHud=avoid(W-290,278,[leftHud,302])??W-290; g.fillRect(leftHud,12,302,32);g.fillRect(rightHud,12,278,32);
  g.fillStyle='#f4e5c5';g.font='bold 17px sans-serif';g.textBaseline='middle';
  g.fillText((globalThis.GameI18n?.text || (text=>text))('出征 '+r.actors.length+'只 · '+(f.alive+f.escaped)+'只尚存'),leftHud+10,28);
  g.fillText((globalThis.GameI18n?.text || (text=>text))('守军 '+f.enemies+'/'+o.guardCount+' · 金币 '+f.secured),rightHud+10,28);
  const tacticLabels={balanced:'⚖ 稳推',harass:'🏹 远程骚扰',focus_fire:'🎯 优先集火',retreat:'💨 紧急撤退'};
  const activeTactic=f.tactic||r.tactic||'balanced';
  const tacticText=tacticLabels[activeTactic]||'⚖ 稳推';
  g.fillStyle=activeTactic==='retreat'?'rgba(145,42,42,.88)':activeTactic==='focus_fire'?'rgba(130,86,28,.88)':activeTactic==='harass'?'rgba(38,88,108,.88)':'rgba(24,22,28,.82)';
  g.fillRect(W/2-74,12,148,30);
  g.fillStyle='#ffe8b8';g.font='bold 14px sans-serif';g.textAlign='center';
  g.fillText((globalThis.GameI18n?.text || (text=>text))(tacticText),W/2,27);g.textAlign='start';
  if(done){
   g.fillStyle='rgba(25,22,29,.9)';g.fillRect(250,92,620,108);g.textAlign='center';
   const escaped=o.results.filter(x=>x.escaped).length,dead=o.results.filter(x=>x.dead).length,lost=o.results.filter(x=>x.stranded).length;
   const bannerTitle=o.gold?'劫掠归来 · +'+o.gold+' 金币':(o.orderedRetreat&&dead===0&&lost===0?'战术撤退 · 全员生还':'劫掠失败');
   g.fillStyle=o.gold?'#e8c579':(o.orderedRetreat&&dead===0&&lost===0?'#9ad4b5':'#dca8a2');g.font='bold 30px sans-serif';g.fillText((globalThis.GameI18n?.text || (text=>text))(bannerTitle),560,117);
   g.fillStyle='#f2e3cc';g.font='19px sans-serif';
   g.fillText((globalThis.GameI18n?.text || (text=>text))('归来 '+escaped+'只 · 战死 '+dead+'只 · 未归 '+lost+'只 · 守军倒下 '+o.guardDead+'人'),560,158);
  }
  g.restore();
  const tacticHint=activeTactic==='retreat'?'已下令全员撤退！':activeTactic==='focus_fire'?'【优先集火】':activeTactic==='harass'?'【远程骚扰】':'';
  say(done?r.summary:(tacticHint?tacticHint+' ':'')+(f.phase==='fall'?'魔偶被击落，携带的财物掉落。':f.actors.some(a=>a.grab?.phase==='climb')?'龙爪抓住守军并升空，守军正在挣扎。':Object.values(f.guardAir||{}).some(a=>a.phase==='fall')?'守军从空中坠落。':f.actors.some(a=>a.passenger)?'魔偶分别运送财物与受损同伴。':f.phase==='recover'?'其他魔偶前往拾取掉落的财物。':f.phase==='return'?(f.secured>0?'携带财物撤退，仍需经过守军火力。':'魔偶撤退。'):f.phase==='fight'||f.phase==='vault'?(leader?.air?'空中远程攻击或俯冲，清除守军。':'魔偶与守军交战。'):f.phase==='gate'?(r.targetId==='treasury'&&f.gate<=0&&f.innerGate>0?'地面魔偶攻打内侧铁栅，承受守军射击。':'地面魔偶攻打城门。'):leader?.air?'飞行魔偶越过防御，守军远程射击。':'魔偶队伍接近目标。'));
 }
 function gatherTeam(r,t){
  const team=r.actors||[r.actor].filter(Boolean),end=r.duration||21,states=root.DispatchFilm.gatherActors(r,t);
  const active=job=>states.find(a=>a.job===job&&a.work),done=t>=end&&r.status!=='running';
  const stages=root.DispatchFilm.gatherPlan(r).stages;
  const treeEnd=stages.logging?.end??14.3,rockEnd=stages.quarry?.end??14.3,oreEnd=stages.ore?.end??14.3;
  const progress=job=>clamp((t-(stages[job]?.start??0))/Math.max(.01,(stages[job]?.end??14.3)-(stages[job]?.start??0)));
  const chopped=t>=treeEnd,broken=t>=rockEnd,mined=t>=oreEnd;
  const cycle=t%.7,impact=cycle>=.28&&cycle<.7,wp=(cycle-.28)/.42;
  backdrop('forest',0,'gather',1600,'captain',t);
  g.save();
  // One continuous clearing: tree, ordinary stone and mineral vein.
  if(chopped){g.save();g.translate(245,Y);g.fillStyle='#6e4934';g.strokeStyle='#211c27';g.lineWidth=2.4;g.beginPath();g.moveTo(-19,0);g.lineTo(-13,-49);g.lineTo(13,-49);g.lineTo(19,0);g.closePath();g.fill();g.stroke();g.fillStyle='#d7b57c';g.beginPath();g.ellipse(0,-49,13,4,0,0,Math.PI*2);g.fill();g.stroke();g.restore();
   if(t<treeEnd+.85)tree(245,.84,Math.pow(clamp((t-treeEnd)/.72),2)*1.25,1,true);
   else if(t<15)prop(2,272,Y,34);
  }else tree(245,.84,active('logging')&&impact?Math.sin(wp*Math.PI)*.035:0,active('logging')?progress('logging'):0);
  stone(530,broken,active('quarry')?progress('quarry'):0,broken?clamp((t-rockEnd)/1.1):0);
  // Mineral colors are taken from the real return manifest; no fake gem reward.
  const ores=r.harvest?.ores||[],rare=ores.at(-1),palette={copper:['#c88757','#f1b17b'],silver:['#a5b7c4','#e3f0f5'],gold:['#d9ab42','#ffe49a'],gem:['#5a91ac','#9de4de']};
  function crystal(x,y,h,colors){g.save();g.translate(x,y);g.fillStyle=colors[0];g.strokeStyle='#30303b';g.lineWidth=1.7;g.beginPath();g.moveTo(-h*.28,0);g.lineTo(-h*.32,-h*.58);g.lineTo(0,-h);g.lineTo(h*.32,-h*.65);g.lineTo(h*.26,0);g.closePath();g.fill();g.stroke();g.fillStyle=colors[1];g.beginPath();g.moveTo(0,-h);g.lineTo(h*.1,-h*.58);g.lineTo(0,-h*.12);g.lineTo(-h*.16,-h*.59);g.closePath();g.fill();g.restore();}
  if(!mined){prop(1,815,Y,75,{cracks:active('ore')?progress('ore'):0});
   if(rare){const c=palette[rare.id]||palette.copper;crystal(797,Y-20,32,c);crystal(823,Y-27,39,c);crystal(840,Y-11,24,c);}
  }else if(t<15){prop(1,815,Y,27);if(rare)crystal(833,Y,24,palette[rare.id]||palette.copper);}
  if(impact){if(active('logging'))woodChips(225,Y-44,wp);if(active('quarry'))rockShards(510,Y-36,wp);if(active('ore')){rockShards(795,Y-34,wp);sparkBurst(800,Y-40,wp,rare?palette[rare.id][1]:'#d8d2c1',false);}}
  // Every dispatched actor is rendered from its own immutable snapshot.
  for(const a of states.filter(a=>a.visible).sort((a,b)=>b.lift-a.lift||a.lane-b.lane)){
   const base=team.find(m=>m.id===a.id);if(!base)continue;
   const m={...base,flightState:a.air?'air':'ground',flightLift:0};
   const isBat=base.wingId==='bat_wings',isRotor=base.wingId==='rotor_wings';
   const y=Y-a.lift+a.lane-(a.air?Math.sin(t*4+a.x*.02)*(isRotor?.6:isBat?1.8:3)*clamp(a.lift/30):0);
   if(a.moving&&!a.air)walkDust(a.x,t,a.returning?-1:1);
   actor(m,a.x,y,t,{scale:a.scale,walk:a.moving&&!a.air,right:!a.returning,flightAmount:clamp(a.lift/55),flightSpeed:a.air?95:0,flightDir:a.returning?-1:1,groundY:Y+a.lane,attack:a.work?t-cycle+.28:-99});
   if(a.returning){const idx=states.indexOf(a);prop(idx%2?1:2,a.x+5,y-65,24,{withShadow:false});if(idx===2&&rare)crystal(a.x+19,y-44,17,palette[rare.id]||palette.copper);}
  }
  g.restore();
  const ev=r.gatherEvent;
  if(ev&&t>=8.5&&!done){
   g.save();
   g.fillStyle=ev.kind==='bonus'?'rgba(42,58,34,.88)':'rgba(88,48,26,.88)';
   g.fillRect(W/2-190,14,380,32);
   g.strokeStyle=ev.kind==='bonus'?'#d9b45a':'#e3945b';g.lineWidth=1.5;g.strokeRect(W/2-190,14,380,32);
   g.fillStyle=ev.kind==='bonus'?'#ffe8a3':'#ffd1a8';g.font='bold 15px sans-serif';g.textAlign='center';g.textBaseline='middle';
   g.fillText((globalThis.GameI18n?.text || (text=>text))((ev.kind==='bonus'?'✨ 奇遇：':'⚠ 意外：')+ev.title),W/2,30);
   g.restore();
  }
  if(done){
   const totalBricks=r.finalBricks??((r.carriedStone||0)+(r.carriedWood||0));
   const totalGold=r.finalGold??(r.carriedGold||0);
   g.save();g.fillStyle='rgba(25,22,29,.9)';g.fillRect(220,84,680,ev?158:138);g.fillStyle='#e8c579';g.font='bold 26px sans-serif';g.textAlign='center';g.fillText((globalThis.GameI18n?.text || (text=>text))(team.length+'只魔偶采集归来'),560,121);g.fillStyle='#f2e3cc';g.font='20px sans-serif';g.fillText((globalThis.GameI18n?.text || (text=>text))('建材 +'+totalBricks+'　金币 +'+totalGold),560,159);g.font='16px sans-serif';g.fillText((globalThis.GameI18n?.text || (text=>text))(ores.map(o=>o.name+'×'+o.count).join('　')||'未发现贵重矿物'),560,191);
   if(ev){g.fillStyle=ev.kind==='bonus'?'#b7e49e':'#f0b384';g.font='14px sans-serif';g.fillText((globalThis.GameI18n?.text || (text=>text))((ev.kind==='bonus'?'✨ 奇遇：':'⚠ 意外：')+ev.detail),560,222);}
   g.restore();
  }
  say(done?r.summary:(ev&&t>=8.5&&t<15?(ev.kind==='bonus'?'✨ 途中奇遇：':'⚠ 途中意外：')+ev.detail:t<4?'魔偶队伍前往林地。':t<15?'采集建材和矿物。':team.length+'只魔偶携带物资返回宅邸。'));
 }
 function dispatch(r,t){
  if(r.groupGather){gatherTeam(r,t);return;}
  if(r.groupRaid){groupRaid(r,t);return;}
  const f=root.DispatchFilm.sample(r,t),m=r.actor||owner.monsters.find(x=>x.id===r.monsterId);
  const combined=r.kind==='gather';
  if(combined)r={...r,kind:f.workKind||'logging'};
  const x=f.x,target=f.workSite??1670,working=f.type==='work',cycle=f.local%.7,workEnd=f.workEnd??12;
  // Micro camera-shake on combat hits, chops, mining strikes, and falling tree impact
  let shakeX=0,shakeY=0;
  const hitImpact=(f.type==='attack'||f.type==='counter'||f.type==='death')&&f.local>=.48&&f.local<.74;
  const workImpact=working&&(r.kind==='logging'||r.kind==='quarry')&&cycle>=.28&&cycle<.45;
  const treeLand=r.kind==='logging'&&['gather','return','done'].includes(f.type)&&t>=workEnd+.68&&t<workEnd+1.05;
  if(hitImpact||workImpact||treeLand){
   const amp=treeLand?6:hitImpact?5.5:3.2;
   shakeX=Math.sin(t*72)*amp;shakeY=Math.cos(t*58)*amp*.65;
  }
  const camera=Math.max(0,Math.min(f.length-W+180,f.x-350));
  backdrop(combined?'forest':r.kind==='logging'?'forest':r.kind==='quarry'?'quarry':'town',camera-shakeX,r.targetId,f.length-350,'captain',t);
  g.save();g.translate(-camera+shakeX,shakeY);
  let attackAt=f.attackAt;
  if(working&&r.kind!=='scout')attackAt=t-cycle+(cycle>=.28?.28:-.42);

  // In a combined outing, both sites are on the same continuous forest road.
  if(combined&&r.kind==='logging')stone(1336,false,0,0);
  if(combined&&r.kind==='quarry'){
   g.save();g.translate(790,Y);g.fillStyle='#6e4934';g.strokeStyle='#211c27';g.lineWidth=2.4;
   g.beginPath();g.moveTo(-19,0);g.lineTo(-13,-49);g.lineTo(13,-49);g.lineTo(19,0);g.closePath();g.fill();g.stroke();
   g.fillStyle='#d7b57c';g.beginPath();g.ellipse(0,-49,13,4,0,0,Math.PI*2);g.fill();g.stroke();g.restore();
  }
  // Target props (tree / quarry boulder / masonry wall / scout notice)
  if(r.kind==='logging'){
   const done=['gather','return','done'].includes(f.type);
   let fall=0;
   if(done){
    const fp=clamp((t-workEnd)/.72);
    // Accelerating fall + subtle landing bounce
    fall=fp<1?fp*fp*1.25:1.25-Math.sin(clamp((t-workEnd-.72)/.28)*Math.PI)*.025;
   }else if(working){
    fall=cycle>=.28&&cycle<.52?Math.sin((cycle-.28)/.24*Math.PI)*.055:0;
   }
   const notch=done?1:working?clamp(f.p):0;
   if(done){
    // The stump stays rooted; the cut upper trunk falls independently.
    g.save();g.translate(target,Y);
    g.fillStyle='rgba(24,28,22,.28)';g.beginPath();g.ellipse(0,1,23,5,0,0,Math.PI*2);g.fill();
    g.fillStyle='#6e4934';g.strokeStyle='#211c27';g.lineWidth=2.4;
    g.beginPath();g.moveTo(-19,0);g.lineTo(-13,-49);g.lineTo(13,-49);g.lineTo(19,0);g.closePath();g.fill();g.stroke();
    g.fillStyle='#d7b57c';g.beginPath();g.ellipse(0,-49,13,4,0,0,Math.PI*2);g.fill();g.stroke();
    g.restore();
   }
   if(!done||t<workEnd+.95)tree(target,1,fall,notch,done);
   else if(f.type==='gather')prop(2,target+34,Y,31);
   if(done&&t>=workEnd+.65&&t<workEnd+1.6)dustPuff(target+75,Y-4,(t-workEnd-.65)/.95,'rgba(210,198,166,0.72)',1.55);
  }else if(r.kind==='quarry'){
   const broken=['gather','return','done'].includes(f.type);
   const gather=f.type==='gather'?clamp((f.local-.35)/.85):broken?1:0;
   stone(target,broken,working?clamp(f.p):0,gather);
   if(broken&&t>=workEnd&&t<workEnd+.75){
    dustPuff(target,Y-12,(t-workEnd)/.75,'rgba(195,198,204,0.75)',1.1);
    rockShards(target,Y-24,(t-workEnd)/.75);
   }
  }else if(r.kind==='work'){
   prop(5,target,Y,76);
  }else if(r.kind==='scout'&&working){
   prop(4,x+32,Y-35,31);
  }

  // Raid guard + combat choreography
  if(r.kind==='raid'&&['walk','attack','counter','death'].includes(f.type)&&!(f.type==='walk'&&f.x1>f.x0&&f.enemy<=0)){
   const guard={cls:r.targetId==='treasury'?'knight':f.guard%2?'breaker':'knight',tier:r.targetId==='treasury'?'silver':'bronze',gender:'male'};
   const flight=f.enemyFlight,recoil=f.type==='attack'&&f.local>.5?Math.sin(Math.min(1,(f.local-.5)/.35)*Math.PI)*14:0;
   const gx=f.guardX+recoil+flight*235,gy=Y-Math.sin(flight*Math.PI)*108;
   if(flight<1){
    hero(guard,gx,gy,t,{right:false,angle:flight*3.3,hit:f.type==='attack'&&f.local>.5&&f.local<.78,attack:['counter','death'].includes(f.type)?f.from+.2:-99});
    if(flight>.02&&flight<.7)dustPuff(f.guardX+20,Y-4,flight/.7,'rgba(220,198,172,0.55)',.95);
   }
   if(f.type==='counter'||f.type==='death'){
    const q=f.local-.48;
    if(q>=0&&q<.42){
     slashArc(x+18,Y-56,q/.42,false,'#ffb89e');
     sparkBurst(x+22,Y-56,q/.42,'#ff9d7e',true);
    }
   }
   if(f.type==='attack'&&f.local>=.48){
    const q=(f.local-.48)/.44;
    slashArc(f.guardX-24,Y-54,q,true,'#ffeaa8');
    sparkBurst(f.guardX-15,Y-55,q,'#ffe496',true);
   }
  }

  // Chop / quarry impact VFX
  if(working&&r.kind!=='scout'&&cycle>=.28){
   const wp=(cycle-.28)/.42;
   if(r.kind==='logging'){
    woodChips(target-16,Y-44,wp);
    sparkBurst(target-18,Y-46,wp,'#f0d494',false);
   }else if(r.kind==='quarry'){
    rockShards(target-20,Y-36,wp);
    sparkBurst(target-22,Y-38,wp,'#d8ecff',true);
   }else{
    sparkBurst(target-20,Y-42,wp,'#e2d4b0',false);
   }
  }

  // Walking dust under golem
  if(f.walking)walkDust(x,t,f.returning?-1:1);

  // Golem actor
  const recoil=['counter','death'].includes(f.type)?Math.sin(Math.min(1,Math.max(0,f.local-.5)/.35)*Math.PI)*18:0;
  const kick=f.deathFlight||0;
  if(kick<1){
   const ax=x-recoil-kick*265,ay=Y-Math.sin(kick*Math.PI)*115;
   actor(m,ax,ay,t,{walk:f.walking,attack:attackAt,hit:f.hitAt,angle:-kick*3.8,right:!f.returning});
   if(f.type==='raid'||r.kind==='raid'){
    if(f.type!=='death')hpBar(ax,ay-108,f.hp,m?.maxBodyHp||100,'#52d697');
   }
  }

  // Loot climax & carried cargo on return
  if(f.type==='loot'){
   prop(3,x+52,Y,48,{open:f.p>.28});
   if(f.p>.22)coinBurst(x+52,Y-16,clamp((f.p-.22)/.78));
  }
  if(f.returning){
   const bob=Math.sin(t*11)*2.5;
   if(combined){prop(2,x-17,Y-86+bob,27,{withShadow:false});prop(1,x+14,Y-86+bob,27,{withShadow:false});}
   else prop(r.kind==='logging'?2:r.kind==='quarry'?1:r.kind==='scout'?4:3,x,Y-86+bob,30,{withShadow:false});
  }
  g.restore();

  const place=f.x<600?(r.kind==='logging'?'林间小路':r.kind==='quarry'?'山间小路':'宅邸外'):f.x<1800?'郊外道路':f.x<3000?'城镇外围':'目的地';
  const lineText=f.type==='death'?'守卫反击，魔偶被撞飞，没能回来。':f.type==='attack'?`第 ${Math.max(1,f.guard)} 处拦截：魔偶击退沿途守军，继续推进。`:f.type==='counter'?`第 ${Math.max(1,f.guard)} 处拦截：守卫反击，魔偶受伤。`:f.type==='work'?r.kind==='logging'?'抵达林地，砍伐路边的第一棵树。':r.kind==='quarry'?'抵达采石点，击碎路边的岩石。':r.kind==='scout'?'在城镇外观察路线，记录情报。':'在城镇工地搬运石料、砌墙务工。':f.type==='gather'?(r.kind==='quarry'?'岩石碎裂，魔偶收集石料。':'树木倒下，魔偶收集木材。'):f.type==='loot'?'抵达目标，收取本次战利品。':f.type==='return'?'沿来路返回宅邸，带回本次所得。':f.type==='done'?r.summary:`${place}：魔偶沿道路前进${r.kind==='raid'?'，寻找前往目标的路线':'，前往作业地点'}。`;
  if(combined&&f.type==='gather')say(r.kind==='logging'?`建材 +${r.carriedWood}`:`建材 +${r.carriedStone} · ${(r.harvest?.ores||[]).map(o=>o.name+'×'+o.count).join('、')||'未发现贵重矿物'}`);
  else if(combined&&f.type==='return')say(`带着建材 ${(r.carriedStone||0)+(r.carriedWood||0)} 和矿物返回宅邸。`);
  else say(lineText);
  return f;
 }
 function draw(state,options={}){
  const now=options.now??performance.now()/1000;
  lastHoverGuardId=options?.hoverGuardId||null;
  if(!state.raid?.groupRaid||state.raid.status!=='running')liveRaidTargets=[];
  const signature=JSON.stringify([Sim.homeCampaignLevel(state),state.infamy,state.guildIntel?.reports,state.raidSalvage]);
  if(owner!==state||key!==signature){
   owner=state;key=signature;plan=Sim.previewGuildRecruitment(state);start=now;if(!state.raid)mode='recruit';
   const generation=++recruitWarmGeneration;
   recruitWarmPending=Boolean(root.CharacterRuntime?.warmHeroes);
   recruitWarmJustFinished=false;
   const warming=warmRecruitment(plan,{priority:true});
   const warmed=()=>{if(generation===recruitWarmGeneration){recruitWarmPending=false;recruitWarmJustFinished=true;}};
   Promise.resolve(warming).then(warmed,warmed);
   const counts={};for(const h of plan.roster){const n=(ranks[h.tier]||'')+(names[h.cls]||h.cls);counts[n]=(counts[n]||0)+1;}
   const planTitle=document.getElementById('cinemaPlanTitle');
   const planText=document.getElementById('cinemaPlanText');
   const theme=Sim.getHomeStageTheme?Sim.getHomeStageTheme(plan.level):null;
   const entrances=Sim.getActiveHomeEntrances?Sim.getActiveHomeEntrances(plan.level):['front'];
   if(planTitle)planTitle.textContent=theme?`${theme.title} · ${plan.roster.length} 人 · ${entrances.length} 入口`:`第 ${plan.level} 关招募 · ${plan.roster.length} 人 · ${plan.changes.length} 名专长调整`;
   const adaptNote=plan.changes.length?' 战报调整：'+plan.changes.map(c=>`${c.reason}（${names[c.from]}→${names[c.to]}）`).join('；')+'。':'';
   if(planText)planText.textContent=(theme?.guildDispatch||'保留原定分工。')+adaptNote+' 阵容：'+Object.entries(counts).map(([k,n])=>`${k} ×${n}`).join('、')+'。';
  }
  const r=state.raid;
  const rosterStrip=document.getElementById('cinemaRosterPreview');
  if(rosterStrip&&(rosterStrip.dataset.signature!==signature||!rosterStrip.children.length)){
   rosterStrip.dataset.signature=signature;rosterStrip.replaceChildren();
   const groups=rosterGroups(plan.roster),humanCount=plan.roster.filter(h=>!h.reclaimedGolem).length;
   const add=(zh,en,cls)=>{const e=document.createElement('span');e.className=cls;e.textContent=zh;e.dataset.rosterChinese=zh;e.dataset.rosterEnglish=en;rosterStrip.append(e);};
   add('下关阵容 · '+humanCount+' 人','Next stage · '+humanCount+' adventurers','cinema-roster-heading');
   for(const {member:h,count} of groups){
    const zh=h.reclaimedGolem?'改造魔偶':(ranks[h.tier]||'')+(names[h.cls]||h.cls);
    const en=h.reclaimedGolem?'Rebuilt Golem':(rankEn[h.tier]||h.tier)+' '+(classEn[h.cls]||h.cls);
    add(zh+' ×'+count,en+' ×'+count,'cinema-roster-member');
   }
  }
  if(rosterStrip){
   const isEnglish=document.documentElement.lang==='en';
   for(const e of rosterStrip.children){
    const text=isEnglish?e.dataset.rosterEnglish:e.dataset.rosterChinese;
    if(e.textContent!==text)e.textContent=text;
   }
  }
  if(r!==lastRaid){lastRaid=r;finishedAt=null;filmStart=now;if(r)mode='dispatch';}
  if(r?.status==='running'){mode='dispatch';finishedAt=null;}
  else if(r&&finishedAt===null)finishedAt=now;
  // Completed group dispatches must not fall back to wall time and replay their tail.
  if(r&&r.status!=='running'){
   if(mode==='dispatch'&&(r.groupRaid||r.groupGather)){mode='result';start=now;}
   else if(mode==='dispatch'&&now-filmStart>root.DispatchFilm.build(r).duration+2){mode='recruit';start=now;}
   else if(mode==='replay'&&now-replayStart>=root.DispatchFilm.build(r).duration){mode='result';start=now;}
  }  if(skipButton){
   const canSkip=!!r&&(r.status==='running'||mode==='dispatch'||mode==='replay');
   skipButton.disabled=!canSkip;
   skipButton.hidden=!canSkip;
  }
  if(dispatchButton){dispatchButton.disabled=!r||r.status==='running';dispatchButton.setAttribute('aria-pressed',String(mode!=='recruit'));}
  if(recruitButton){recruitButton.disabled=r?.status==='running';recruitButton.setAttribute('aria-pressed',String(mode==='recruit'));}
  if(title){
   const authLabel=plan?.authority==='crown'?'王室动向':plan?.authority==='guild'?'公会精锐集结':plan?.authority==='bounty'?'城镇悬赏动向':'公会动向';
   title.textContent=mode==='recruit'?`关间纪事 · ${authLabel}`:mode==='replay'?'关间纪事 · 派遣回放':'关间纪事 · 派遣实况';
  }
  const resultText=document.getElementById('raidStatusText');
  if(resultText)resultText.textContent=r?(mode==='recruit'||mode==='result'?r.summary:'行程动画 · 可跳过动画，或继续关间操作。'):'公会仅根据返回战报调整专长；招募阵容会用于下一关。';
  const detail=document.getElementById('raidResultDetails'),rows=document.getElementById('raidResultRows');
  if(detail&&rows){
   const visible=!!(r?.groupRaid&&r.status!=='running'&&mode==='result');
   detail.hidden=!visible;
   if(visible&&lastResult!==r){
    lastResult=r;rows.replaceChildren();
    for(const [i,z] of r.outcome.results.entries()){
     const row=document.createElement('div'),m=z.initial,after=z.final;
     // Keep dictionary labels in separate text nodes so the live translator
     // can resolve them individually and switch an existing report's locale.
     const name=document.createElement('span');
     name.textContent=m.displayName||Sim.getBody(m.bodyId).name;
     if(m.displayName&&!m.nativeKind)name.setAttribute('data-no-localize','');
     row.append((i+1)+'. ',name,' · ',z.dead?'战死':z.stranded?'未归':z.damaged?'受损归来':'完好归来');
     let separator=' · ';
     for(const [key,label] of [['head','头'],['body','躯干'],['leg','腿'],['wing','翅膀']]){
      if((m[key+'Hp']||0)<=(after[key+'Hp']||0))continue;
      row.append(separator,label,' '+m[key+'Hp']+'→'+(after[key+'Hp']||0));
      separator=' / ';
     }
     if(z.loot)row.append(' · ','+'+z.loot+'金');
     rows.appendChild(row);
    }
   }
  }
  g.clearRect(0,0,W,H);
  if(options.kind==='recruit'){stopAudio();recruitment(options.time??0);}
  else if(options.kind==='dispatch'&&r){
   const elapsed=options.time??0;
   dispatchAudio(r,elapsed,options.audio&&elapsed<root.DispatchFilm.build(r).duration?'preview':'');
   dispatch(r,elapsed);
  }
   else if(mode==='recruit'){
    stopAudio();
    if(recruitWarmJustFinished){start=now;recruitWarmJustFinished=false;}
     // Do not time out into the procedural legacy models while art is loading.
     if(recruitWarmPending){
     start=now;
     backdrop(plan.authority==='crown'?'royal':'guild',0,'caravan',3200,plan.authority,0);
     board(plan.authority,0);
     // A cold or unusually slow connection gets the scene's establishing
     // shot, not a loading overlay or a legacy character that changes skin.
    }else recruitment(reduced?.matches?(plan.authority==='crown'?root.RoyalCeremony.duration:13):Math.min(plan.authority==='crown'?root.RoyalCeremony.duration:13,now-start));
   }
  else if(r){
   const film=root.DispatchFilm.build(r);
   const liveGroupDispatch=(r.groupRaid||r.groupGather)&&r.status==='running'&&mode==='dispatch';
   const elapsed=mode==='result'?film.duration:mode==='replay'?Math.max(0,Math.min(film.duration,now-replayStart)):liveGroupDispatch?Math.min(film.duration,r.t):Math.min(film.duration,now-filmStart);
   dispatchAudio(r,elapsed,mode!=='result'&&elapsed<film.duration?mode:'');
   dispatch(r,elapsed);
  }else stopAudio();
 }
 function showResult(state){
  if(!state.raid||state.raid.status==='running')return;
  stopAudio();lastRaid=state.raid;mode='result';finishedAt=performance.now()/1000;
  draw(state);
 }
 return {draw,showResult,stopAudio,pickRaidTarget};
}
root.IntermissionCinema={create,ready,art,warmRecruitment,raidCamera,get failures(){return [...failures,...root.InvestitureMotion.failures];},kingHeight:116};
})(window);
