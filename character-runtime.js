(function(root){
'use strict';
const data=root.CharacterRuntimeData,clock=root.CharacterMotionClock;
const base=typeof document!=='undefined'?document.currentScript.src:'';
const images=new Map(),bitmaps=new Map(),bitmapPending=new Set(),failures=new Set(),missing=new Set();
const actors=new Map(data.expansion.map(a=>[a.id,a]));
const owner=data.baseline.find(a=>a.id==='owner');
function promoteBitmap(file,im){
 if(typeof root.createImageBitmap!=='function'||bitmaps.has(file)||bitmapPending.has(file))return;
 bitmapPending.add(file);
 root.createImageBitmap(im).then(bmp=>{bitmaps.set(file,bmp);bitmapPending.delete(file);},()=>{bitmapPending.delete(file);});
}
function image(file){
 const bmp=bitmaps.get(file);
 if(bmp)return bmp;
 if(!images.has(file)&&typeof root.Image==='function'){
  const im=new root.Image();im.onerror=()=>failures.add(file);
  im.onload=()=>{if(im.naturalWidth)promoteBitmap(file,im);};
  if(file===root.AldrenDirectionalData?.directions?.front?.file||file===owner.reference.file)im.fetchPriority='high';
  im.src=new URL(file,base).href;images.set(file,im);
 }
 const im=images.get(file);
 if(im?.complete&&im.naturalWidth){promoteBitmap(file,im);return im;}
 return null;
}
// Warm the exact upcoming identities, not all 96 adventurer variants.
const warmTasks=new Map(),warmQueue=[];let warming=0;
function waitImage(file){
 image(file);const im=images.get(file);if(!im)return Promise.resolve(false);
 const loaded=im.complete?Promise.resolve():new Promise(resolve=>{
  const done=()=>{im.removeEventListener('load',done);im.removeEventListener('error',done);resolve();};
  im.addEventListener('load',done);im.addEventListener('error',done);if(im.complete)done();
 });
 return loaded.then(async()=>{if(!im.naturalWidth)return false;try{await im.decode?.();}catch{}return Boolean(im.naturalWidth);});
}
function pumpWarm(){
 while(warming<3&&warmQueue.length){
  const {file,resolve}=warmQueue.shift();warming++;
  waitImage(file).then(resolve,()=>resolve(false)).finally(()=>{warming--;pumpWarm();});
 }
}
function warmFile(file,priority=false){
 if(!file)return Promise.resolve(false);
 if(!warmTasks.has(file)){warmTasks.set(file,new Promise(resolve=>{const task={file,resolve};if(priority)warmQueue.unshift(task);else warmQueue.push(task);}));pumpWarm();}
 else if(priority){const i=warmQueue.findIndex(q=>q.file===file);if(i>=0)warmQueue.unshift(warmQueue.splice(i,1)[0]);}
 return warmTasks.get(file);
}
function warmHeroes(heroes,{priority=false,cinema=false}={}){
 const cast=[...new Set((heroes||[]).filter(h=>h&&!h.reclaimedGolem).map(actor).filter(Boolean))];
 const motionFiles=cast.flatMap(a=>{
  const ids=cinema?['idle','walk','sword_strike','dagger_basic','hammer_basic','staff_melee','bow_shot','holy_bolt']:['idle','walk'];
  return ids.flatMap(id=>{const c=a.clips[id];if(!c)return [];return [a.sheets[c.sheet]?.file,...Object.values(c.poseOverrides||{}).map(o=>a.sheets[o.sheet||c.sheet]?.file)].filter(Boolean);});
 });
 const files=[...new Set([...motionFiles,...cast.map(a=>a.reference.file)])];
 // Prioritize the visible recruitment cast ahead of background prefetches.
 const tasks=(priority?[...files].reverse():files).map(file=>warmFile(file,priority));
 return Promise.all(tasks);
}
function variant(h){return h.appearanceVariant==='B'?'B':'A';}
function actor(h){return actors.get(`${h.cls}_${h.gender||'female'}_${variant(h).toLowerCase()}_${h.tier||'iron'}`);}
const basic={knight:'sword_strike',assassin:'dagger_basic',breaker:'hammer_basic',mage:'staff_melee',ranger:'bow_shot',cleric:'holy_bolt'};
function meleeContact(h){return h.meleeSwing.shieldBash ? .55 : h.cls==='breaker' ? .48 : h.cls==='assassin' ? .18 : .27;}
// Bound reactions are presentation-only attempts: no skill use, damage, root
// motion or escape roll. Sampling is deterministic for pause and bench scrubbing.
function restraint(h,t){
 t=h.characterTime??t??0;
 const aerial=Number.isFinite(h.airGrabStruggle);
 if(h.ko||h.hp<=0||h.petrifiedUntil>t||(!h.maidenCage&&!h.maidenTether&&!aerial))return null;
 const elapsed=aerial?Math.max(0,h.airGrabStruggle):h.maidenCage?Math.max(0,h.maidenCage.elapsed||0):h.maidenTether.startedAt!=null?Math.max(0,t-h.maidenTether.startedAt):Math.max(0,1.25-(h.maidenTether.life??1.25));
 const cycle=elapsed%1.12,phase=cycle<.36?'brace':cycle<.78?'push':'recoil';
 const a=actor(h),preferred=phase==='recoil'?'hit_blunt':phase==='brace'?(h.cls==='knight'?'shield_guard':'hit_blunt'):
   ({knight:'shield_bash',assassin:'dagger_basic',mage:'staff_melee',cleric:'holy_bolt',breaker:'hammer_basic',ranger:'bow_melee'})[h.cls];
 const motion=a?.clips[preferred]?preferred:a?.clips[basic[h.cls]]?basic[h.cls]:a?.clips.walk?'walk':'idle';
 const c=a?.clips[motion],local=phase==='brace'?cycle/.36:phase==='push'?(cycle-.36)/.42:(cycle-.78)/.34;
 const poseTime=c?(phase==='recoil'&&motion==='hit_blunt'?local*c.duration:
   motion==='walk'?(.1+local*.16)*c.duration:(.12+local*.78)*(c.contact||c.duration*.62)):0;
 const effort=Math.min(1,elapsed/.12)*(.55+.45*Math.max(0,Math.min(1,(h.hp??1)/(h.maxHp||1))));
 return {id:motion,time:poseTime,phase,elapsed,effort,lean:Math.sin(elapsed*13)*.085*effort,
   recoil:Math.sin(elapsed*19)*1.1*effort,knock:Math.sin(elapsed*17)*Math.pow(Math.max(0,Math.sin(elapsed*5.6)),2)*effort};
}
function selectRaw(h,t){
 t=h.characterTime??t;
 if(h.ko){
  if(h.koTimer<=1.8)return {id:'return_snap',time:Math.max(0,1.8-h.koTimer),duration:1.8};
  return {id:h.characterDown||'down_back',time:Math.max(0,6-h.koTimer)};
 }
 if(h.maidenCage||h.maidenTether||Number.isFinite(h.airGrabStruggle)){
  const bound=restraint(h,t);if(!bound)return {id:'idle',time:0};
  if(h.hitFlash>0)return {id:'hit_'+(h.characterHitChannel||'blunt'),time:Math.max(0,.28-h.hitFlash),duration:.28,bound};
  return {id:bound.id,time:bound.time,bound};
 }
 if(h.pitState)return {id:'idle',time:0};
 if(h.hitFlash>0)return {id:'hit_'+(h.characterHitChannel||'blunt'),time:Math.max(0,.28-h.hitFlash),duration:.28};
 if(h.stunned>0||h.petrifiedUntil>t)return {id:'idle',time:0};
 if(h.carryingLoot?.machine)return {id:h.characterMoving||h.presentationWalk?'walk':'idle',time:(h.characterTravel||0)/70};
 if(h.characterRecoverAt!=null&&t-h.characterRecoverAt<.8)return {id:'recover',time:Math.max(0,t-h.characterRecoverAt),duration:.8};
 const action=h.pendingAction;
 if(action){const def=root.DungeonSim?.HERO_SKILLS?.[action.id],duration=action.presentationDuration??def?.cast??.8;return {id:root.CharacterActionCatalog.skills[action.id]?.motion||action.id||basic[h.cls]||'idle',time:Math.max(0,duration-action.remaining),contact:duration};}
 for(const [key,id,duration] of [['floorProbe','floor_probe',.95],['ropeRescue','rope_rescue',1.25],['maidenRescue','dismantle',1]])if(h[key])return {id,time:Math.max(0,duration-h[key].remaining),contact:duration};
 if(h.meleeSwing)return {id:h.meleeSwing.shieldBash?'shield_bash':h.cls==='ranger'?'bow_melee':basic[h.cls],time:Math.max(0,meleeContact(h)-h.meleeSwing.remaining),contact:meleeContact(h)};
 if(h.trapDisarm)return {id:'bow_shot',time:Math.max(0,.65-h.trapDisarm.remaining),contact:.65};
 if(h.actionLabel==='护卫靠拢')return {id:'shield_escort',time:(h.characterTravel||0)/70,loop:true};
 const e=h.characterAction;
 if(e&&(!e.requiresCompletion||e.completed)){
  const id=e.motion||root.CharacterActionCatalog.skills[e.skill]?.motion||e.skill||basic[h.cls]||'idle',c=actor(h)?.clips[id];
  const duration=c?e.contact+Math.max(.12,c.duration-(c.contact||c.duration*.45)):1.4;
  if(t-e.at+(e.released?e.contact:0)<duration)return {id,time:Math.max(0,t-e.at+(e.released?e.contact:0)),contact:e.contact};
 }
 if(h.guardReady||h.guardWindup>0){const hold=(actor(h)?.clips.shield_guard?.duration||1.3)*.65;return {id:'shield_guard',time:hold*(h.guardReady?1:Math.max(0,Math.min(1,h.guardWindup/.4)))};}
 if(h.characterMoving||h.presentationWalk)return {id:'walk',time:h.characterTravel!=null?h.characterTravel/70:t};
 return {id:'idle',time:0};
}
// A partially migrated save or a new action may omit presentation metadata.
// Normalize at the shared selector so every consumer gets a usable pose.
function select(h,t){
 const s=selectRaw(h,Number.isFinite(t)?t:0);
 const id=typeof s.id==='string'&&s.id?s.id:basic[h.cls]||'idle';
 return {...s,id,time:Number.isFinite(s.time)?Math.max(0,s.time):0};
}
function frame(a,c,time,options={}){
 const timing={};if(options.duration>0)timing.duration=options.duration;
 else if(options.contact>0&&c.contactFrame!=null)timing.duration=options.contact+Math.max(.12,c.duration-(c.contact||c.duration*.45));
 if(options.loop!=null)timing.loop=options.loop;
 const duration=timing.duration||c.duration;
 if(options.contact>0&&options.contact<duration)timing.contact=options.contact;
 // The iron female assassin's original 12-frame gait changes view direction
 // and returns to the idle stance mid-cycle. Use only the continuous profile
 // sequence, with a complete normalized cycle in either requested direction.
 const gait=a.id==='assassin_female_a_iron'&&c===a.clips.walk;
 const clip=gait?{...c,frames:[3,4,5,6,7,8,9,10]}:c;
 const sample=clock.sample(clip,time,timing),o=clip.poseOverrides?.[sample.index],sheet=a.sheets[o?.sheet||clip.sheet];
 const index=o?.frame??sample.frame;
 // Normalize the inconsistent source direction before world-facing mirroring.
 const sourceMirror=a.id==='assassin_female_a_iron'&&(o?.sheet||c.sheet)==='core'&&((index>=3&&index<=10)||(index>=13&&index<=22));
 return {sheet,f:sheet.frames[index],progress:sample.progress,sourceMirror};
}
const maskedFrames=new WeakMap();
function getMaskedFrame(im,f){
 if(typeof root.document?.createElement!=='function')return null;
 let byFrame=maskedFrames.get(im);
 if(!byFrame){byFrame=new WeakMap();maskedFrames.set(im,byFrame);}
 let cached=byFrame.get(f);
 if(cached)return cached;
 const [sx,sy,sw,sh]=f.rect;
 const c=root.document.createElement('canvas');
 c.width=Math.max(1,Math.ceil(sw));c.height=Math.max(1,Math.ceil(sh));
 const p=c.getContext('2d');if(!p)return null;
 p.beginPath();
 for(const polygon of f.sourceMask){polygon.forEach(([px,py],i)=>{i?p.lineTo(px,py):p.moveTo(px,py);});p.closePath();}
 p.clip();
 p.drawImage(im,sx,sy,sw,sh,0,0,sw,sh);
 byFrame.set(f,c);
 return c;
}
function paint(g,a,c,time,x,y,z,mirror,options={}){
 const q=c?frame(a,c,time,options):{f:a.reference,sheet:{file:a.reference.file},progress:0};
 const im=image(q.sheet.file);if(!im)return false;
 const f=q.f,k=f.unitsPerPixel*z,ret=c?.procedural==='return-field',p=q.progress;
 g.save();g.translate(x,y);if(mirror)g.scale(-1,1);
 if(ret&&p>.38){g.save();g.strokeStyle='#76dcff';g.globalAlpha*=Math.min(1,(p-.38)/.2)*Math.min(1,(1-p)/.09);g.lineWidth=2*z;g.beginPath();g.ellipse(7*z,-z,42*z,9*z,0,0,Math.PI*2);g.stroke();g.beginPath();g.ellipse(7*z,-z,34*z,6*z,0,0,Math.PI*2);g.stroke();g.restore();}
 if(ret)g.globalAlpha*=Math.max(0,Math.min(1,(.94-p)/.24));
 if(q.sourceMirror)g.scale(-1,1);
 const masked=f.sourceMask?getMaskedFrame(im,f):null;
 if(masked){g.drawImage(masked,-f.anchor[0]*k,-f.anchor[1]*k,f.rect[2]*k,f.rect[3]*k);}
 else{
  if(f.sourceMask){g.beginPath();for(const polygon of f.sourceMask){polygon.forEach(([px,py],i)=>{const xx=(px-f.anchor[0])*k,yy=(py-f.anchor[1])*k;i?g.lineTo(xx,yy):g.moveTo(xx,yy);});g.closePath();}g.clip();}
  g.drawImage(im,...f.rect,-f.anchor[0]*k,-f.anchor[1]*k,f.rect[2]*k,f.rect[3]*k);
 }
 g.restore();
 if(ret&&p>.73&&p<1){g.save();g.fillStyle='#a2ebff';g.globalAlpha*=Math.sin((p-.73)/.27*Math.PI);for(let i=0;i<12;i++){const angle=i*Math.PI*2/12,up=(p-.73)*160*z;g.beginPath();g.arc(x+7*z+Math.cos(angle)*28*z,y-up*(.5+i/15)-5*z,1.2*z,0,Math.PI*2);g.fill();}g.restore();}
 return true;
}
// Missing motions keep this exact identity's static art, with modest physical
// recoil/lean. Simulation effects, bindings and world movement stay outside.
function drawHero(g,x,y,z,h,t,right){
 const a=actor(h);if(!a)return false;
 const refB=a.reference?.bounds,refH=refB?(refB[3]-refB[1])*a.reference.unitsPerPixel:90;
 let heightFix=refH>0&&refH<88?Math.min(1.08,88/refH):1;
 if(a.identity==='knight_male_a'||a.identity==='breaker_male_a')heightFix=Math.max(heightFix,1.05);
 z*=heightFix;
 const s=select(h,t),c=a.clips[s.id];
 const idle=a.clips.idle;
 const motionImage=c&&image(frame(a,c,s.time,s).sheet.file);
 const idleImage=idle&&image(frame(a,idle,0).sheet.file);
 const refImage=image(a.reference.file);
 // A failed or slow request must not turn a live hero into a detached shadow.
 // The caller already has a procedural fallback for unknown identities.
 if(!motionImage&&!idleImage&&!refImage&&typeof root.Image==='function')return false;
 g.save();
 const carrying=!h.ko&&Boolean(h.carryingLoot?.machine);
 const ox=carrying?(right?-5*z:5*z):0;
 if(s.bound){g.translate(x,y);g.translate(s.bound.recoil*z,0);g.rotate(s.bound.lean*(right?1:-1));x=0;y=0;}
 else if(ox){g.translate(x+ox,y);g.rotate(right?-.055:.055);x=0;y=0;}
 const readyIm=motionImage||idleImage||refImage;
 g.save();if(!h.noShadow&&readyIm){g.fillStyle='rgba(10,8,15,.38)';g.beginPath();
  if(h.ko&&!c)g.ellipse(x,y+3*z,34*z,10*z,0,0,Math.PI*2);
  else g.ellipse(x,y+2,24*z,8*z,0,0,Math.PI*2);
  g.fill();}
 if(!h.janusWorldHalo&&h.janusDreadRate>0&&h.janusDreadRate<1){g.strokeStyle='#bcb2ff';g.lineWidth=2;g.beginPath();g.ellipse(x,y-19*z,23*z,35*z,0,0,Math.PI*2);g.stroke();}g.restore();
 if(c&&paint(g,a,c,s.time,x,y,z,right,s)){g.restore();return true;}
 if(!c)missing.add(a.id+':'+s.id);
 if(idleImage&&(c&&!h.ko||!refImage)&&paint(g,a,idle,0,x,y,z,right)){g.restore();return true;}
 g.save();
 if(h.ko){
  g.translate(x,y-3*z);g.scale(1,.78);g.rotate(right?1.48:-1.48);
 }else{
  g.translate(x,y);let angle=0;
  if(s.id.startsWith('hit_'))angle=Math.sin(Math.min(1,s.time/.28)*Math.PI)*.16*(right?-1:1);
  else if(!['walk','idle','shield_guard'].includes(s.id))angle=Math.sin(Math.min(1,s.time/.8)*Math.PI)*.12*(right?1:-1);
  g.rotate(angle);
 }
 const ok=paint(g,a,null,0,0,h.ko?26*z:s.id==='walk'?-Math.abs(Math.sin(s.time*6))*1.5*z:0,z,right);
 if(!ok){g.fillStyle='#c7bbc9';g.font=`${14*z}px sans-serif`;g.textAlign='center';g.fillText((globalThis.GameI18n?.text || (text=>text))(failures.has(a.reference.file)?'?':'…'),0,-25*z);}
 g.restore();g.restore();return true;
}
function ownerDirection(dx,dy,previous='front'){
 if(Math.hypot(dx,dy)<.05)return previous;
 return Math.abs(dy)>Math.abs(dx)?(dy<0?'back':'front'):(dx>0?'right':'left');
}
function drawOwnerDirectional(g,x,y,z,action,progress,direction){
 const atlas=root.AldrenDirectionalData;if(!atlas)return false;
 const sheet=atlas.directions[direction==='left'?'right':direction];if(!sheet)return false;
 const clip=action==='cast'||action==='attack'?'attack':action==='hit'||action.startsWith('hit_')?'hit':action==='alert'?'idle':action;
 const sequence=atlas.clips[clip];if(!sequence)return false;
 const im=image(sheet.file);if(!im)return false;
 const p=Math.max(0,Math.min(1,progress||0));
 // The .64s production cast releases at .32s, matching its contact phase.
 const index=clip==='attack'?[0,.22,.5,.76,.94].filter(at=>p>=at).length-1:Math.min(sequence.length-1,Math.floor(p*sequence.length));
 const f=sheet.frames[sequence[index]],k=f.unitsPerPixel*z;
 g.save();g.translate(x,y);if(direction==='left')g.scale(-1,1);
 g.drawImage(im,...f.rect,-f.anchor[0]*k,-f.anchor[1]*k,f.rect[2]*k,f.rect[3]*k);
 g.restore();return true;
}
function drawOwner(g,x,y,z,action,progress,facing,direction='front'){
 if(drawOwnerDirectional(g,x,y,z,action,progress,direction))return true;
 const id=action==='cast'||action==='attack'?'attack':action==='hit'?'hit_blunt':action==='alert'?'idle':action;
 const c=owner.clips[id];
 if(c&&paint(g,owner,c,Math.max(0,Math.min(1,progress))*c.duration,x,y,z,facing>0))return true;
 // Keep the current identity visible even if the requested direction is still loading.
 if(paint(g,owner,null,0,x,y,z,facing>0))return true;
 for(const dir of ['front',facing<0?'left':'right','back']){
  if(drawOwnerDirectional(g,x,y,z,'idle',0,dir))return true;
 }
 return false;
}
// Story poses are assembled from the same clean child design. No retired
// adult body, casting sleeve, additive sparkle, or per-pose identity swap.
function drawOwnerScene(g,x,y,z,t,pose,opts={}) {
 const im=image(owner.reference.file);if(!im)return drawOwner(g,x,y,z,'idle',0,opts.facing??-1);
 const seated=pose==='sofa'||pose==='chair',pull=pose==='pull';
 const k=owner.reference.unitsPerPixel;
 const mirror=opts.facing>0?-1:1;
 g.save();g.translate(x,y);g.scale(z*mirror,z);
 const polygon=(points,fill)=>{g.beginPath();points.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle='#241c29';g.lineWidth=1.6;g.stroke();};
 // Cape supplies the cloth behind the separated sleeves.
 polygon([[-8,-47],[16,-47],[30,-5],[23,0],[12,-10],[-13,-10],[-22,-3],[-25,-8]],'#54263d');
 const source=(points)=>{g.save();g.beginPath();points.forEach(([a,b],i)=>{const xx=(a-251)*k,yy=(b-844)*k;i?g.lineTo(xx,yy):g.moveTo(xx,yy);});g.closePath();g.clip();g.drawImage(im,70,0,525,854,-181*k,-844*k,525*k,854*k);g.restore();};
 // Boots and central coat, isolated from the original hanging arms.
 if(!seated)source([[219,415],[355,415],[362,507],[341,561],[452,704],[452,850],[123,850],[128,745],[191,637],[218,557],[205,495]]);
 else {
  polygon([[-7,-25],[8,-25],[17,-15],[10,-7],[-2,-13],[-12,-14]],'#30232e');
  polygon([[-12,-16],[-1,-14],[0,-2],[-16,-2]],'#40303d');
  polygon([[7,-15],[17,-15],[22,-3],[7,-3]],'#40303d');
  source([[215,410],[357,410],[360,508],[404,619],[179,619],[210,530]]);
 }
 const arm=(sx,sy,hx,hy,side)=>{
  const ex=sx+(hx-sx)*.48+side*2,ey=sy+(hy-sy)*.53+2;
  g.lineCap='round';g.lineJoin='round';
  const line=(color,width)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(sx,sy);g.lineTo(ex,ey);g.lineTo(hx,hy);g.stroke();};
  line('#241c29',11);line('#70324b',8);
  const a=Math.atan2(hy-ey,hx-ex);
  g.save();g.translate(hx,hy);g.rotate(a-Math.PI/2);
  g.fillStyle='#e8b452';g.fillRect(-4.5,-5,9,3);
  // The bare hand is sampled from this same reference, without a glove.
  g.drawImage(im,107,566,85,80,-4.7,-4.4,9.4,8.8);g.restore();
 };
 // Grip coordinates arrive in world-facing local space. Transform once so
 // mirroring the gaze does not detach the hand from the cloth/lever.
 const grip=pull&&opts.gripLocal?{x:opts.gripLocal.x*mirror,y:opts.gripLocal.y}:null;
 const leftGrip=grip&&grip.x<0?grip:null,rightGrip=grip&&grip.x>=0?grip:null;
 arm(-6,-41,leftGrip?leftGrip.x:seated?-16:-11,leftGrip?leftGrip.y:seated?-26:-23,-1);
 arm(14,-41,rightGrip?rightGrip.x:seated?23:18,rightGrip?rightGrip.y:seated?-35:-23,1);
 // Head, collar and shoulders remain one unmodified piece of the clean art.
 source([[137,0],[480,0],[480,352],[439,405],[372,446],[312,416],[220,437],[155,406],[137,349]]);
 if(pose==='sofa'){
  g.fillStyle='#f3e7d2';g.strokeStyle='#241c29';g.lineWidth=1.2;g.beginPath();g.roundRect(19,-42,8,7,2);g.fill();g.stroke();
  g.beginPath();g.arc(28,-38,2,-Math.PI/2,Math.PI/2);g.stroke();
 }
 g.restore();return true;
}
// Generated as whole-body carrying cels: hands, armor and treasure stay
// painted together. Fixed foot baseline, registered torso anchors, 4-step loop.
const carryFile='assets/characters/prologue-v1/knight-carry-walk.png';
const carryAnchors=[207,188,180,160];
const carryUnitsPerPixel=90/410;
function drawIntroCarry(g,x,y,z,t,twoBoxes){
 const im=image(carryFile);if(!im)return true;
 const frame=Math.floor(Math.max(0,t)/.17)%4,row=twoBoxes?0:1,k=carryUnitsPerPixel*z;
 g.save();g.translate(x,y);
 contactShadow(g,0,0,24*z,7*z);
 g.drawImage(im,frame*384,row*512,384,512,-carryAnchors[frame]*k,-470*k,384*k,512*k);
 g.restore();return true;
}
function drawIntroDroppedChest(g,x,y,z,angle=0){
 const im=image(carryFile);if(!im)return true;
 // z is the carrier's scene scale, just as in drawIntroCarry. Keep one
 // source-pixel scale through release, flight and rest on the floor.
 const k=carryUnitsPerPixel*z;
 g.save();g.translate(x,y);g.rotate(angle);
 g.drawImage(im,211,182,126,81,-63*k,-40.5*k,126*k,81*k);
 g.restore();return true;
}
image(carryFile);
const leaderFile='assets/characters/prologue-v1/leader-carry-walk.png';
const feastFile='assets/characters/prologue-v1/feast-side-dishes.png';
function contactShadow(g,x,y,rx,ry){
 g.save();g.fillStyle='rgba(10,8,15,.38)';g.beginPath();g.ellipse(x,y+1,rx,ry,0,0,Math.PI*2);g.fill();g.restore();
}
function drawIntroLeader(g,x,y,z,t){
 const im=image(leaderFile);if(!im)return true;
 const f=Math.floor(Math.max(0,t)/.17)%4,k=(90/423)*z,anchors=[204,195,183,176];
 contactShadow(g,x,y,24*z,7*z);
 g.drawImage(im,f*384,0,384,1024,x-anchors[f]*k,y-730*k,384*k,1024*k);return true;
}
function drawIntroFeastSides(g,x,y){
 const im=image(feastFile);if(!im)return true;
 for(const [f,dx,base,width] of [[0,0,644,32],[1,65,645,32],[2,106,657,32]]){
  const k=width/500;g.drawImage(im,f*512,350,512,320,x+dx-256*k,y-(base-350)*k,512*k,320*k);
 }return true;
}
image(leaderFile);image(feastFile);
const angryChaseFile='assets/characters/prologue-v1/owner-angry-chase.png';
const chaseRegistration=[
 {x:[238,226,237,225],feet:[473,460,472,466]},
 {x:[220,209,218,207],feet:[483,483,483,483]}
];
function drawIntroOwnerChase(g,x,y,z,t,running){
 const im=image(angryChaseFile);if(!im)return true;
 const row=running?0:1,f=Math.floor(Math.max(0,t)/(running?.13:.16))%4;
 const k=(78/451)*z,r=chaseRegistration[row];
 // Each cel is a complete drawing: no procedural arms or magic overlay.
 g.drawImage(im,f*384,row*512,384,512,x-r.x[f]*k,y-r.feet[f]*k,384*k,512*k);return true;
}
image(angryChaseFile);
const eatingFile='assets/characters/prologue-v1/owner-eating.png';
const servingFile='assets/characters/prologue-v1/goblin-chef-serving.png';
const servedMealFile='assets/characters/prologue-v1/goblin-chef-platter.png';
// Timing is shared by the waiter, deposited meal and diner. Pause/act replay
// always samples the same sequence; eating starts only after the plate lands.
function diningState(t){
 t=Math.max(0,t);
 const arrival=1.65,placed=2.30;
 return {approach:Math.min(1,t/arrival),served:t>=placed,
  waiterFrame:t<arrival?Math.floor(t/.16)%4:t<1.88?4:t<2.10?5:t<placed?6:7,
  eatingFrame:t<placed?0:Math.floor((t-placed)/.24)%8};
}
function drawIntroEating(g,x,y,t){
 const im=image(eatingFile);if(!im)return true;
 const f=diningState(t).eatingFrame,k=.15;
 g.drawImage(im,(f%4)*384,Math.floor(f/4)*512,384,512,-250*k+x,-481*k+y,384*k,512*k);return true;
}
function drawIntroServing(g,x,y,t){
 const im=image(servingFile);if(!im)return true;
 const f=diningState(t).waiterFrame,k=.22;
 contactShadow(g,x,y-.5,13,3.5);
 // Complete generated chef cels, with consistent foot anchors.
 g.drawImage(im,(f%4)*384,Math.floor(f/4)*512,384,512,x-177*k,y-(f<4?448:452)*k,384*k,512*k);return true;
}
function drawIntroServedMeal(g,x,y){
 const im=image(servedMealFile);if(!im)return true;
 // Exact generated platter extracted from the release cel.
 g.drawImage(im,x-66*.22,y-72*.22,132*.22,72*.22);return true;
}
image(eatingFile);image(servingFile);image(servedMealFile);
const westSeatFile='assets/characters/dungeon-owner/owner-sit-west-static-v3.png';
function drawOwnerWestSeat(g,x,y,z,t){
 const im=image(westSeatFile);if(!im)return drawOwner(g,x,y,z,'idle',0,-1,'left');
 // Static generated trial sprite, matched to the existing seated height.
 const k=.121*z;
 g.drawImage(im,0,0,383,626,x-260*k,y-621*k,383*k,626*k);return true;
}
image(westSeatFile);
const bathFile='assets/characters/dungeon-owner/bath-v1/owner-bath.png';
function drawOwnerBath(g,x,y,z,t){
 const im=image(bathFile);if(!im)return drawOwner(g,x,y,z,'idle',0,-1);
 const k=.065*z;g.save();g.translate(x,y+Math.sin(t*1.7)*.65*z);
 g.drawImage(im,0,0,1536,1024,-768*k,-936*k,1536*k,1024*k);g.restore();return true;
}
function ownerFiles(){return [...new Set([...(Object.values(root.AldrenDirectionalData?.directions||{}).map(s=>s.file)),owner.reference.file])];}
function ownerAvailable(){return ownerFiles().some(f=>Boolean(image(f)));}
function ownerReady(){return Promise.any(ownerFiles().map(f=>waitImage(f).then(ok=>{if(!ok)throw Error('Owner image unavailable: '+f);return true;}))).catch(()=>false);}
root.CharacterRuntime={data,actor,variant,restraint,select,frame,paint,drawHero,ownerDirection,drawOwnerDirectional,drawOwner,drawOwnerScene,drawOwnerWestSeat,drawOwnerBath,drawIntroCarry,drawIntroDroppedChest,drawIntroLeader,drawIntroFeastSides,drawIntroOwnerChase,diningState,drawIntroEating,drawIntroServing,drawIntroServedMeal,images,failures,missing,warmHeroes,ownerAvailable,ownerReady,preload(a){image(a.reference.file);for(const s of Object.values(a.sheets))image(s.file);},ready:async function(){await Promise.all([...images.keys()].map(waitImage));}};
for(const sheet of Object.values(root.AldrenDirectionalData?.directions||{}))image(sheet.file);
image(bathFile);image(owner.reference.file);for(const s of Object.values(owner.sheets))image(s.file);
})(typeof window!=='undefined'?window:globalThis);
