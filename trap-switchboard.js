(function(root){
"use strict";
// Compact, physical estate control board. No logic editor or teleporting props.
const D=root.DungeonMap, Sim=root.DungeonSim, selected=new Set();
let box=null;
const digits=Array.from({length:9},(_,i)=>i+1);
function ensure(s){if(!s.controlGroups||typeof s.controlGroups!=="object")s.controlGroups={};return s.controlGroups;}
function keyOf(d){return d.kind==="belt"?"belt:"+d.c+","+d.r:d.kind+":"+d.id;}
function devices(s){
 const out=[];
 for(const t of s.traps||[])if(t.integrity!==0&&t.type!=="t_mimic"&&!Sim.isPitBottomSpike(s,t))out.push({kind:"trap",id:t.id,x:t.x,y:t.y,obj:t});
 for(const p of s.toyPistons||[])if(p.integrity!==0&&D.getCell(s.map,p.c,p.r)?.wall)out.push({kind:"piston",id:p.id,x:p.x,y:p.y,obj:p});
 for(let r=0;r<s.map.rows;r++)for(let c=0;c<s.map.cols;c++){
   const t=s.map.tiles[r][c];
   if(t.conveyor){const pos=D.cellToWorld(c,r);out.push({kind:"belt",c,r,x:pos.x,y:pos.y,obj:t});}
 }
 return out;
}
function findDevice(s,key){return devices(s).find(d=>keyOf(d)===key);}
function pick(s,x,y){return devices(s).filter(d=>d.kind==="belt"||d.kind==="piston"?Math.abs(d.x-x)<D.TILE/2&&Math.abs(d.y-y)<D.TILE/2:Math.hypot(d.x-x,d.y-y)<41).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]||null;}
function snapshot(d){
 if(d.kind==="belt")return d.obj.conveyor;
 if(d.kind==="piston")return Boolean(d.obj.manualLatched);
  if(d.kind==="trap"&&d.obj.type==="t_faucet")return Boolean(d.obj.faucetOpen);
  return d.kind==="trap"&&!["t_boulder","t_frost_bomb"].includes(d.obj.type) ? Boolean(d.obj.manualLatched) : false;
}
function invertDir(x){return {E:"W",W:"E",N:"S",S:"N"}[x]||x;}
function resetDevice(d){if(!d)return;if(d.kind==="trap"){d.obj.controlMode=d.obj.type==="t_spikes"?"manual":"auto";d.obj.manualPulse=false;d.obj.manualLatched=false;d.obj.manualActive=false;d.obj.shockBurstPending=false;d.obj.spikeExtended=0;d.obj.spikeContacts={};d.obj.pitStage=null;d.obj.pitTimer=0;}
 if(d.kind==="piston"){d.obj.controlMode="auto";d.obj.manualLatched=false;d.obj.manualPending=false;d.obj.windup=0;d.obj.extension=0;d.obj.extensionLeft=0;}}
function assign(s,n){
 const groups=ensure(s),keys=[...selected].filter(k=>findDevice(s,k));
 if(!Number.isInteger(n)||n<1||n>9)return {ok:false,reason:"只支持 1–9 号开关"};
 if(!["prep","intermission"].includes(s.phase))return {ok:false,reason:"只能在布防期编组；战斗中可随时拨动"};
 if(!keys.length)return {ok:false,reason:"请先点击「点选／框选机关」，在地图上选择目标"};
 for(const [id,g] of Object.entries(groups)){
   if(g.members.some(m=>keys.includes(m.key)))cancelGroupCommands(s,Number(id));
   g.members=g.members.filter(m=>!keys.includes(m.key));
 }
 if(groups[n])for(const m of groups[n].members)if(!keys.includes(m.key))resetDevice(findDevice(s,m.key));
 for(const [id,g]of Object.entries(groups))if(!g.members.length)delete groups[id];
 const members=keys.map(k=>{const d=findDevice(s,k);return {key:k,baseline:snapshot(d),...(d.kind==="belt"?{mode:d.obj.conveyorGroupMode==="power"?"power":"reverse",baselineOff:!!d.obj.conveyorOff}:{})};});
 cancelGroupCommands(s,n);
 groups[n]={phase:0,members};
  for(const m of members){const d=findDevice(s,m.key);if(d.kind==="trap"){d.obj.controlMode="manual";d.obj.manualPulse=false;d.obj.manualLatched=!["t_boulder","t_frost_bomb"].includes(d.obj.type)&&Boolean(m.baseline);}
 if(d.kind==="piston"){
   // Installing a group must never physically retract an already extended
   // piston or erase a pending windup. That posture IS its saved baseline.
   d.obj.controlMode="manual";
 }}
 return {ok:true,reason:"已设第 "+n+" 组，共 "+members.length+" 个机关；已改为手动联控"};
}
function remove(s,n){
 if(!["prep","intermission"].includes(s.phase))return {ok:false,reason:"战斗中不能拆除编组"};
 const groups=ensure(s),g=groups[n];if(!g)return {ok:false,reason:"此组不存在"};
 cancelGroupCommands(s,n);
 for(const m of g.members)resetDevice(findDevice(s,m.key));delete groups[n];
 return {ok:true,reason:"已撤下第 "+n+" 号拨杆"};
}
function clearSelection(){selected.clear();box=null;}
function restoreAuto(s,d){
 if(s.phase!=="prep"&&s.phase!=="intermission")return {ok:false,reason:"只能布防时恢复自动触发"};
 if(!d)return {ok:false,reason:"没有机关"};
 const assigned=Object.values(ensure(s)).some(g=>g.members.some(m=>m.key===keyOf(d)));
 if(assigned)return {ok:false,reason:"先在编组界面拆除该组或将机关移出编组"};
 if(d.kind==="trap"&&d.obj.type==="t_spikes")return {ok:false,reason:"尖刺仅支持手动伸缩"};
 resetDevice(d);return {ok:true,reason:"已恢复自动触发"};
}
function select(s,d,opt={}){
 if(!d){if(!opt.add)selected.clear();return;}
 const k=keyOf(d);
 if(!opt.add)selected.clear();
 if(opt.toggle&&selected.has(k))selected.delete(k);else selected.add(k);
}
function selectBox(s,x0,y0,x1,y1,add=false){
 if(!add)selected.clear();
 const a=Math.min(x0,x1),b=Math.max(x0,x1),c=Math.min(y0,y1),d=Math.max(y0,y1);
 for(const dev of devices(s))if(dev.x>=a&&dev.x<=b&&dev.y>=c&&dev.y<=d)selected.add(keyOf(dev));
}
function beginBox(x,y,add){box={x0:x,y0:y,x1:x,y1:y,add};}
function moveBox(x,y){if(box){box.x1=x;box.y1=y;}}
function finishBox(s,x,y){if(!box)return 0;moveBox(x,y);selectBox(s,box.x0,box.y0,box.x1,box.y1,box.add);box=null;return selected.size;}
// Retained as a compatibility no-op for old callers; no wall-panel hit area.
function leverHit(){return 0;}
// A powered piston must finish its real stroke and briefly hold it before
// a queued reversal can take effect. Unpowered/broken devices never block a group.
const motorWaits=new WeakMap();
function waits(s){let m=motorWaits.get(s);if(!m){m=new Map();motorWaits.set(s,m);}return m;}
function clearWait(s,n){waits(s).delete(n);}
function advanceWait(s,n,dt){waits(s).set(n,(waits(s).get(n)||0)+dt);}
function groupMotorBusy(s,n){
 if((waits(s).get(n)||0)>=1.6)return false;
 const g=ensure(s)[n];if(!g)return false;
 return g.members.some(m=>{
   if(m.key.startsWith("trap:")){
     const t=(s.traps||[]).find(t=>"trap:"+t.id===m.key);
     // A closing command must not cancel the physical opening windup.
     // Cooldown alone does not hold the group; it is normal for a trap.
     return s.phase==="battle"&&t&&t.powered!==false&&t.integrity!==0&&
       t.controlMode==="manual"&&t.manualLatched&&
       (t.type==="t_trapdoor"||t.type==="t_lava_pit")&&t.pitStage==="windup";
   }
   if(!m.key.startsWith("piston:"))return false;
   const p=(s.toyPistons||[]).find(p=>"piston:"+p.id===m.key);
   return p&&p.integrity!==0&&p.powered!==false&&D.getCell(s.map,p.c,p.r)?.wall&&
     p.controlMode==="manual"&&p.manualLatched&&
     (p.manualPending||p.windup>0||(p.cooldown||0)>.50);
 });
}
function cancelGroupCommands(s,n){
 s.controlQueue=(s.controlQueue||[]).filter(id=>id!==n);
 if(s.controlJob?.n===n)s.controlJob=null;
 clearWait(s,n);
}
function pulseDevice(d){return d?.kind==="trap"&&["t_frost_bomb","t_boulder"].includes(d.obj.type);}
function pulseReady(s,d){
 const t=d.obj;
 if(t.powered===false||t.integrity===0||t.cd>0||t.manualPulse)return false;
 if(t.type==="t_frost_bomb")return !t.frostBomb;
 return s.phase==="battle"&&(!t.stoneUid||(s.boulders||[]).some(b=>b.id===t.stoneUid&&b.docked&&b.life>0));
}
function groupInfo(s,n,lookup=new Map(devices(s).map(d=>[keyOf(d),d]))){
 const g=ensure(s)[n];if(!g)return null;
 const members=g.members.map(m=>({m,d:lookup.get(m.key)})).filter(x=>x.d),latched=members.filter(x=>!pulseDevice(x.d)),pulses=members.filter(x=>pulseDevice(x.d));
 const actions=new Set();
 for(const {m,d} of latched){
   const next=g.phase?Boolean(m.baseline):!Boolean(m.baseline);
   if(d.kind==="belt")actions.add(m.mode==="power"?(g.phase?m.baselineOff:!m.baselineOff)?"停止":"运行":"反向");
   else if(d.kind==="piston"||d.obj.type==="t_spikes")actions.add(next?"伸出":"收回");
   else if(["t_trapdoor","t_lava_pit"].includes(d.obj.type))actions.add(next?"开坑":"关坑");
   else if(d.obj.type==="t_faucet")actions.add(next?"开水":"关水");
   else actions.add(next?"开启":"关闭");
 }
 if(pulses.length)actions.add("发射就绪机关");
 return {phase:g.phase?1:0,count:members.length,pulseOnly:!latched.length&&pulses.length>0,ready:pulses.filter(x=>pulseReady(s,x.d)).length,pulseCount:pulses.length,pending:(s.controlQueue||[]).includes(n),next:[...actions].join(" · ")};
}
function request(s,n){
 const g=ensure(s)[n],info=groupInfo(s,n);
 if(!s.homeLevel||!g||!info?.count)return {ok:false,reason:"第 "+n+" 组未安装拨杆"};
 if(!["prep","battle"].includes(s.phase))return {ok:false,reason:"当前无法操纵机关"};
 if(s.phase==="battle"&&s.paused)return {ok:false,reason:"战斗已暂停，继续战斗后才能操作机关"};
 // Old actor jobs are obsolete. A key never orders Aldren or a golem to move.
 s.controlJob=null;s.controlQueue=s.controlQueue||[];
 if(info.pulseOnly&&!info.ready)return {ok:false,reason:"发射机关尚未就绪"};
 if(info.pending)return {ok:true,quiet:true};
 if(!info.pulseOnly&&groupMotorBusy(s,n)){
   clearWait(s,n);s.controlQueue.push(n);return {ok:true,quiet:true};
 }
 clearWait(s,n);apply(s,n);return {ok:true,quiet:true};
}
function notify(s,changed){
 if(s.phase!=="battle"||!changed.length)return;
 // One linked command is ONE audible event, not N instant suspicion stacks.
 for(const h of s.heroes||[]){
   if(!h.active||h.ko||h.hp<=0)continue;
   const nearby=[];
   for(const d of changed){
     const dist=Math.hypot(h.x-d.x,h.y-d.y);
     if(dist>320)continue;
     const seen=dist<=250&&D.hasLineOfSight(h.x,h.y,d.x,d.y,s.gates,s.map);
     if(seen||dist<=185)nearby.push({d,dist,seen});
   }
   if(!nearby.length)continue;
   const prev=h.switchSoundAt??-1e9,gap=s.time-prev;
   const stale=Math.max(0,gap-12)*.12;
   h.switchAlert=Math.min(5,Math.max(0,(h.switchAlert||0)-stale)+(gap<=12?1.3:.8));
   h.switchSoundAt=s.time;
   h.switchCautionUntil=Math.max(h.switchCautionUntil||0,s.time+(h.switchAlert>=2?3:1));
   for(const {d,seen} of nearby){
     if(!seen)continue; // Hearing through a wall does not reveal a mechanism's tile.
     const pos=D.worldToCell(d.x,d.y),key=pos.c+","+pos.r;
     h.knownHazards=h.knownHazards||{};
     if(!h.knownHazards[key]||h.knownHazards[key]==="past_site"){
       h.knownHazards[key]="trap:mechanism";
       h.hazardIntelVersion=(h.hazardIntelVersion||0)+1;
       h.homeWaypointGoal=null;h.homeChaseKey=null;h.breachRepath=0;
     }
   }
   if(h.switchAlert>=2&&(h.switchNoticeAt==null||s.time-h.switchNoticeAt>4)){
     h.switchNoticeAt=s.time;h.switchPauseUntil=Math.max(h.switchPauseUntil||0,s.time+.65);
     if(s.floatTexts)s.floatTexts.push({x:h.x,y:h.y-45,text:"⚠ 机械声响，提高警戒",color:"#ffcf86",life:1.2,max:1.2});
   }
 }
}
function apply(s,n){
 const g=ensure(s)[n];if(!g)return;
 const info=groupInfo(s,n);if(!info?.count)return;
 if(!info.pulseOnly)g.phase=g.phase?0:1;
 const changed=[];
 for(const m of g.members){
  const d=findDevice(s,m.key);if(!d)continue;
  if(d.kind==="belt"){
    if(m.mode==="power"){d.obj.conveyorOff=g.phase?!Boolean(m.baselineOff):Boolean(m.baselineOff);}
    else {const desired=g.phase?invertDir(m.baseline):m.baseline;if(desired&&d.obj.conveyor)d.obj.conveyor=desired;}
  }
  if(d.kind==="piston"){
    d.obj.controlMode="manual";
    const on=g.phase?!Boolean(m.baseline):Boolean(m.baseline);
    if(on!==!!d.obj.manualLatched){
      d.obj.manualLatched=on;
      if(on){
        d.obj.manualPending=(d.obj.cooldown||0)>0&&!(d.obj.windup>0);
        if(!(d.obj.windup>0)&&!d.obj.manualPending){d.obj.windup=.22;d.obj.cooldown=.85;}
      }else{d.obj.manualPending=false;d.obj.windup=0;d.obj.extension=0;d.obj.extensionLeft=0;}
    }
  }
   if(d.kind==="trap"){
     d.obj.controlMode="manual";
      if(pulseDevice(d)){
        if(!pulseReady(s,d))continue;
        if(d.obj.type==="t_frost_bomb"){if(!Sim.fireFrostBomb(s,d.id).ok)continue;}
        else d.obj.manualPulse=true;
      }else{
       const on=g.phase?!Boolean(m.baseline):Boolean(m.baseline);
       if(d.obj.type==="t_shock")Sim.setShockSwitch(s,d.id,on);
       else if(["t_trapdoor","t_lava_pit"].includes(d.obj.type))Sim.setTrapdoorSwitch(s,d.id,on);
       else if(d.obj.type==="t_faucet")Sim.setFaucetSwitch(s,d.id,on);
       else {d.obj.manualLatched=on;d.obj.manualPulse=false;
         if(d.obj.type==="t_spikes")Sim.setSpikeSwitch(s,d.obj,on);}

     }
   }
  changed.push(d);
 }
 if(changed.some(d=>d.kind==="belt"&&g.members.find(m=>m.key===keyOf(d))?.mode==="power"))Sim.refreshTrapPowerStatus(s);
 notify(s,changed);
 if(changed.length&&s.sfxEvents)s.sfxEvents.push("leverPull");
 if(!s.toyPreview)s._cachedControlSavePending=true;
 if(s.logs&&changed.length)s.logs.unshift({t:(s.time||0).toFixed(1),text:info.pulseOnly?"机关组 "+n+" · 发射":"机关组 "+n+" · "+(g.phase?"B":"A")});
}
function step(s,dt){
 if(!s.homeLevel)return;
 s.controlJob=null;
 if(!["prep","battle"].includes(s.phase)){s.controlQueue=[];motorWaits.delete(s);return;}
 if(s.paused)return;
 s.controlQueue=[...new Set((s.controlQueue||[]).filter(n=>ensure(s)[n]?.members.length))];
 for(const n of [...s.controlQueue]){
   advanceWait(s,n,dt);
   if(groupMotorBusy(s,n))continue;
   s.controlQueue=s.controlQueue.filter(id=>id!==n);clearWait(s,n);apply(s,n);
 }
}
function direct(s,d){
 if(!d)return {ok:false,reason:"这里不是电控机关"};
 if(!["prep","battle"].includes(s.phase))return {ok:false,reason:"当前无法操纵机关"};
 if(Object.values(ensure(s)).some(g=>g.members.some(m=>m.key===keyOf(d))))return {ok:false,reason:"已编组，请使用对应编号开关"};
 let out;
 if(d.kind==="belt"){out=Sim.switchToyConveyorAt(s,d.x,d.y);}
 else if(d.kind==="piston"){
   d.obj.controlMode="manual";d.obj.manualLatched=!d.obj.manualLatched;
   if(d.obj.manualLatched){
     d.obj.manualPending=(d.obj.cooldown||0)>0&&!(d.obj.windup>0);
     if(!(d.obj.windup>0)&&!d.obj.manualPending){d.obj.windup=.22;d.obj.cooldown=.85;}
   }else {d.obj.manualPending=false;d.obj.windup=0;d.obj.extension=0;d.obj.extensionLeft=0;}
   out={ok:true};
  }else{
    if(d.obj.type==="t_mimic")return {ok:false,reason:"宝箱怪只能开箱触发"};
     if(d.obj.type==="t_frost_bomb"){
       out=Sim.fireFrostBomb(s,d.id);if(!out.ok)return out;
     }else if(d.obj.type==="t_boulder"){
       if(d.obj.cd>0||d.obj.powered===false||d.obj.integrity===0)return {ok:false,reason:"滚石冷却、损坏或断电"};      if(d.obj.stoneUid&&!s.boulders.some(b=>b.id===d.obj.stoneUid&&b.docked&&b.life>0))return {ok:false,reason:"石球尚未回收装填"};
      d.obj.manualPulse=s.phase==="battle";
    }else{
      if(d.obj.integrity===0)return {ok:false,reason:"机关已损坏"};
      if(Object.values(ensure(s)).some(g=>g.members.some(m=>m.key===keyOf(d))))return {ok:false,reason:"已编组，请使用对应编号开关"};
      if(d.obj.type==="t_shock"){out=Sim.setShockSwitch(s,d.id,!Sim.shockSwitchOn(d.obj));if(!out.ok)return out;}
      else if(["t_trapdoor","t_lava_pit"].includes(d.obj.type)){
        const opening=d.obj.manualLatched||d.obj.pitStage==="open"||d.obj.pitStage==="windup";
        out=Sim.setTrapdoorSwitch(s,d.id,!opening);if(!out.ok)return out;
      }
      else{d.obj.controlMode="manual";d.obj.manualLatched=!d.obj.manualLatched;d.obj.manualPulse=false;if(d.obj.type==="t_spikes")Sim.setSpikeSwitch(s,d.obj,d.obj.manualLatched);}
    }
    out={ok:true};
  }
 if(out.ok)notify(s,[d]);
 return {ok:out.ok,reason:out.ok?"已直接遥控机关":out.reason};
}
function draw(g,s,{selection,zoom=1}={}){
 if(!s.homeLevel)return;
 const groups=ensure(s),T=D.TILE,scale=Math.max(.1,zoom);
 const selectedDevice=d=>selected.has(keyOf(d))&&(selection===undefined||selection?.kind==="mechanism_group"||(selection?.kind===d.kind&&selection.id===(d.kind==="belt"?d.c+","+d.r:d.id)));
 for(const d of devices(s)){
   const k=keyOf(d),group=Object.entries(groups).find(([,v])=>v.members.some(m=>m.key===k)),chosen=selectedDevice(d);
   if(!chosen&&!group)continue;
   g.save();g.globalAlpha=1;
   // All groupable objects use the same solid gold selection outline.
   // Draw around their tile footprint, not an inner ring hidden by the sprite.
   g.strokeStyle=chosen?"#ffd859":"#8adbf5";g.lineWidth=(chosen?2.5:1.2)/scale;
   g.setLineDash(chosen?[]:[6/scale,5/scale]);
   const half=T/2-3;
   g.strokeRect(d.x-half,d.y-half,half*2,half*2);
   g.setLineDash([]);
   if(group){g.font="bold "+Math.max(13,11/scale)+"px sans-serif";g.fillStyle="#ffedb3";g.textAlign="center";g.textBaseline="bottom";g.fillText((globalThis.GameI18n?.text || (text=>text))(group[0]),d.x,d.y-half-2);}
   g.restore();
 } if(box){
   const x=Math.min(box.x0,box.x1),y=Math.min(box.y0,box.y1),w=Math.abs(box.x1-box.x0),h=Math.abs(box.y1-box.y0);
   g.save();g.fillStyle="rgba(115,211,255,.14)";g.strokeStyle="#8adbff";g.lineWidth=2;
   g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h);g.restore();
 }
}
function panelText(s){return selected.size+" 个机关已选 · "+Object.keys(ensure(s)).length+"/9 组";}
function selectionCount(){return selected.size;}
function selectedDevices(s){return devices(s).filter(d=>selected.has(keyOf(d)));}
function groupFor(s,d){return Object.keys(ensure(s)).find(n=>ensure(s)[n].members.some(m=>m.key===keyOf(d)))||null;}
function setSelectedBeltDirection(s,direction){
 if(s.phase!=="prep")return {ok:false,reason:"只能布防时批量调整动力地板方向"};
 if(!["N","E","S","W"].includes(direction))return {ok:false,reason:"请选择上、右、下或左方向"};
 const belts=selectedDevices(s).filter(d=>d.kind==="belt");
 if(!belts.length)return {ok:false,reason:"请先用 Shift 点选或框选动力地板"};
 for(const d of belts){const out=Sim.editToyMechanism(s,"belt",d.c+","+d.r,"direction",{direction});if(!out.ok)return out;}
 return {ok:true,count:belts.length,reason:"已统一调整 "+belts.length+" 格动力地板方向"};
}
function setSelectedBeltsEnabled(s,enabled){
 const belts=selectedDevices(s).filter(d=>d.kind==="belt"),out=Sim.setToyConveyorsEnabled(s,belts,enabled);
 if(out.ok)for(const d of belts)for(const g of Object.values(ensure(s)))for(const m of g.members)if(m.key===keyOf(d)&&m.mode==="power")m.baselineOff=g.phase?enabled:!enabled;
 return out;
}
function setSelectedBeltMode(s,mode){
 if(s.phase!=="prep"||!["reverse","power"].includes(mode))return {ok:false,reason:"只能布防时设置切换方式"};
 const belts=selectedDevices(s).filter(d=>d.kind==="belt");
 if(!belts.length)return {ok:false,reason:"请先选择动力地板"};
 for(const d of belts){
   d.obj.conveyorGroupMode=mode;
   for(const g of Object.values(ensure(s)))for(const m of g.members)if(m.key===keyOf(d)){
     m.mode=mode;m.baseline=mode==="reverse"&&g.phase?invertDir(d.obj.conveyor):d.obj.conveyor;
     m.baselineOff=g.phase?!d.obj.conveyorOff:!!d.obj.conveyorOff;
   }
 }
 return {ok:true,reason:"已设置动力地板切换方式"};
}
function setSelectedMechanismDirection(s,direction){
 if(s.phase!=="prep")return {ok:false,reason:"只能布防时批量调整方向"};
 if(!["N","E","S","W"].includes(direction))return {ok:false,reason:"请选择上、右、下或左方向"};
 const targets=selectedDevices(s).filter(d=>d.kind==="belt"||d.kind==="piston");
 if(!targets.length)return {ok:false,reason:"请先用 Shift 选中活塞或动力地板"};
 for(const d of targets){const out=Sim.editToyMechanism(s,d.kind,d.kind==="belt"?d.c+","+d.r:d.id,"direction",{direction});if(!out.ok)return out;}
 return {ok:true,count:targets.length,reason:"已统一调整 "+targets.length+" 个机关方向"};
}
return root.TrapSwitchboard={ensure,pick,keyOf,select,clearSelection,restoreAuto,selectBox,beginBox,moveBox,finishBox,assign,remove,request,step,direct,draw,leverHit,panelText,selectionCount,selectedDevices,setSelectedBeltDirection,setSelectedMechanismDirection,setSelectedBeltsEnabled,setSelectedBeltMode,groupInfo,groupFor,devices};
})(globalThis);
