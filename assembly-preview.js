/* In-game workbench presentation. No iframe, no combat.html navigation.
 * Parts and actions come from DungeonSim; frames from GolemAnimationDemo (Sim.step).
 */
(function(root){
  "use strict";
  const Sim=root.DungeonSim,Sprites=root.DungeonSprites,Demo=root.GolemAnimationDemo;
  const modal=document.getElementById("assemblyModal");
  const canvas=document.getElementById("assemblyActionCanvas"),ctx=canvas.getContext("2d");
  const actionSelect=document.getElementById("assemblyActionSelect");
  const wingSelect=document.getElementById("assemblyPreviewWing");
  const noteHost=document.getElementById("assemblyPartNotes");
  const moveHost=document.getElementById("assemblyMotionMeta");
  const hint=document.getElementById("assemblyActionHint");
  let bench=null,partKey="",clipKey="",clip=null,replayAt=0,lastTime=0;
  function resistanceHTML(kind,id,monster=null,state=null){
    if(!["head","body","leg"].includes(kind)||!id)return "";
    const escape=v=>String(v).replace(/[&<>"']/g,c=>({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[c]);
    const entries=Sim.getPartResistances(kind,id,monster,state)
      .filter(a=>a.percent!==0).sort((a,b)=>b.percent-a.percent);
    const rows=entries.map(a=>{
      const value=a.percent;
      const note=value>0?"受到"+a.label+"伤害减少"+value+"%":"受到"+a.label+"伤害增加"+Math.abs(value)+"%";
      return '<span class="resist-chip '+(value>0?"resist-good":"resist-bad")+
        '" title="'+escape(note+"；仅对实际命中的部件生效")+'">'+
        a.icon+escape(a.label)+" "+(value>0?"抗"+value+"%":"弱"+Math.abs(value)+"%")+"</span>";
    });
    if(!rows.length)rows.push('<span class="resist-chip resist-neutral" title="七种伤害均无额外抗性或易伤。">无特殊伤害抗性</span>');
    if(kind==="head"&&id==="janus")
      rows.push('<span class="resist-chip resist-conduct" title="直接头部攻击不会受到其他头部常见的1.7倍额外伤害。">🎯护头 · 免1.7倍</span>');
    const chill=Sim.getPartColdControlSeconds(kind,id);
    rows.push('<span class="resist-chip resist-conduct" title="这个部件被冻结后，其主动能力停用，依赖该部件的技能中断；各部件独立计时，其他部件仍可行动。">❄冻结 '+chill+'秒</span>');
    if(kind==="leg"){
      const conduction=Sim.getLegShockConductance(id);
      rows.push('<span class="resist-chip resist-conduct" title="腿接触电源后：电流按此比例传向躯干，再由躯干电抗结算伤害。金属腿可以自身不受电伤，却仍传电。">⚡导电 '+conduction+'%</span>');
    }
    return '<div class="resistance-strip" aria-label="'+(kind==="head"?"头部":kind==="body"?"躯干":"腿部")+
      '伤害抗性">'+rows.join("")+'</div>';
  }
  function updateActionClip(time){
    if(!bench)return;
    const wing=Sim.hasBuiltInWings(bench.bodyId)?"":wingSelect.value;
    const key=[bench.headId,bench.bodyId,bench.legId,wing].join("|");
    const modes=Sim.getGolemActionModes(bench.headId,bench.bodyId,bench.legId,wing);
    if(key!==partKey){
      partKey=key;
      noteHost.replaceChildren();
      for(const [kind,label,id] of [
        ["head","头部",bench.headId],["body","躯干",bench.bodyId],
        ["leg","腿部",bench.legId],["wing","翅膀",wing]
      ]){
        if(!id)continue;
        const def=kind==="head"?Sim.getHead(id):kind==="body"?Sim.getBody(id):
          kind==="leg"?Sim.getLeg(id):Sim.getWing(id);
        const row=document.createElement("div"),name=document.createElement("strong"),
          desc=document.createElement("div");
        name.textContent=label+" · "+def.name;
        desc.textContent=Sim.getPartPlayerNote(kind,id);
        desc.style.color="var(--muted)";
        row.append(name,desc);
        if(kind==="head"){
          const tip=document.createElement("div");
          tip.className="resist-caption";
          tip.textContent=id==="janus"?
            "🎯 双面魔眼头不吃常见的1.7倍头部命中倍率。范围寒冷只造成少量附带伤害。":
            "🎯 直接命中头部通常受到1.7倍伤害；范围寒冷只造成少量附带伤害。";
          row.append(tip);
        }
        if(["head","body","leg"].includes(kind)){
          const res=document.createElement("div");res.innerHTML=resistanceHTML(kind,id);
          row.append(res);
        }
        noteHost.append(row);
      }
      const prev=actionSelect.value,seen=new Set();
      actionSelect.replaceChildren();
      for(const [group,label] of [["attack","攻击"],["movement","移动"],["defense","防御／支援"]]){
        const optgroup=document.createElement("optgroup");optgroup.label=label;
        for(const ability of modes[group]){
          if(seen.has(ability.id))continue;
          seen.add(ability.id);
          const option=new Option(ability.name,ability.id);
          option.dataset.note=ability.note;
          optgroup.append(option);
        }
        if(optgroup.childElementCount)actionSelect.append(optgroup);
      }
      actionSelect.value=seen.has(prev)?prev:modes.attack[0]?.id||"walk";
      moveHost.textContent="攻击："+modes.attack.map(a=>a.name).join("、")+
        "　｜　移动："+modes.movement.map(a=>a.name).join("、")+
        (modes.defense.length?"　｜　防御／支援："+modes.defense.map(a=>a.name).join("、"):"")+
        (modes.flightCapacity?"　｜　翼部载重："+modes.flightLoad+" / "+modes.flightCapacity+
          (modes.wingLift?"（可飞；轻型更快）":"（超载无法起飞）"):"");
    }
    hint.textContent=(actionSelect.selectedOptions[0]?.dataset.note||"")+
      "　· 仅预览动作；实战受距离、地形与敌方行动影响。";
    const next=partKey+"|"+actionSelect.value;
    if(next!==clipKey){
      clipKey=next;
      clip=Demo.buildClip({
        head:bench.headId,body:bench.bodyId,leg:bench.legId,wing,action:actionSelect.value
      });
      replayAt=time;
    }
  }
  function sync(build,time,gameState=null,preferredWing=null){
    bench=build;lastTime=time||0;
    const known=gameState?.discoveredParts?.wings||[];
    const signature=known.join("|");
    if(wingSelect.dataset.available!==signature){
      const prior=wingSelect.value;
      wingSelect.replaceChildren(new Option("无外接翼",""));
      for(const wing of Sim.WINGS)if(known.includes(wing.id))
        wingSelect.append(new Option(wing.name,wing.id));
      wingSelect.value=known.includes(prior)?prior:"";
      wingSelect.dataset.available=signature;
    }
    if(preferredWing!==null)wingSelect.value=known.includes(preferredWing)?preferredWing:"";
    const builtIn=Sim.hasBuiltInWings(bench.bodyId);
    if(builtIn){wingSelect.value="";wingSelect.disabled=true;
      wingSelect.title="龙躯自带翅膀，不能再装外挂翼";}
    else{wingSelect.disabled=false;wingSelect.title="可试演已获得的翅膀；不代表已经装在魔偶上";}
    updateActionClip(lastTime);
  }
  function draw(time){
    if(!modal.classList.contains("open")||!clip)return;
    lastTime=time;
    const count=clip.frames.length;
    const elapsed=Math.max(0,time-replayAt);
    const frameNo=Math.min(count-1,Math.floor(
      (elapsed%Math.max(.03,clip.seconds+.26))/clip.dt));
    const f=clip.frames[frameNo],m=f.monster,h=f.hero,c=ctx.canvas;
    ctx.clearRect(0,0,c.width,c.height);
    ctx.fillStyle="#1a1d27";ctx.fillRect(0,0,c.width,c.height);
    const grad=ctx.createRadialGradient(230,140,12,230,140,370);
    grad.addColorStop(0,"#383342");grad.addColorStop(1,"#1a1d27");
    ctx.fillStyle=grad;ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle="#292830";ctx.fillRect(0,190,c.width,35);
    ctx.strokeStyle="#5d545f";ctx.beginPath();ctx.moveTo(0,190.5);
    ctx.lineTo(c.width,190.5);ctx.stroke();
    ctx.save();ctx.translate(-30,-23);
    const captive=h.maidenCage?.ownerId===m.id?h:null;
    const tethered=h.maidenTether?.ownerId===m.id;
    const chainOut=f.projectiles.some(p=>p.kind==="maiden_chain");
    if(m.bodyHp>0)Sprites.drawModularMonster(ctx,m.x,m.y,.63,m,f.time,
      clip.stability,{time:f.time,captive,tethered,chainOut,
        visual:f.visual,locomotion:f.locomotion});
    if(clip.showHero&&h.active&&!captive)
      Sprites.drawAdventurer(ctx,h.x,h.y,.58,h,f.time,h.facing>=0);
    for(const other of f.otherHeroes||[])
      if(other.active&&!other.ko)
        Sprites.drawAdventurer(ctx,other.x,other.y,.58,other,f.time,other.facing>=0);
    for(const p of f.projectiles){
      if(p.kind==="maiden_chain")Sprites.drawMaidenChain(ctx,m,p.x,p.y,f.time,false);
      Sprites.drawProjectile(ctx,p,f.time);
    }
    for(const fx of f.fx)Sprites.drawCombatImpact(ctx,fx);
    ctx.restore();
    ctx.fillStyle="#e8dfca";ctx.font="bold 12px Microsoft YaHei,sans-serif";
    ctx.textAlign="left";ctx.fillText((globalThis.GameI18n?.text || (text=>text))("魔偶 · "+Sim.getBody(m.bodyId).name),14,20);
    if(clip.showHero){
      ctx.textAlign="right";ctx.fillStyle="#d8dbe5";
      ctx.fillText((globalThis.GameI18n?.text || (text=>text))("冒险者生命 "+h.hp+"/"+h.maxHp),c.width-12,20);
      if(Number.isFinite(h.janusDreadRate)&&h.janusDreadRate>0&&h.janusDreadRate<1){
        ctx.fillStyle="#d4c9ff";ctx.fillText((globalThis.GameI18n?.text || (text=>text))(`对视威慑 · 动作${Math.round(h.janusDreadRate*100)}%`),c.width-12,38);
      }
    }
  }
  wingSelect.addEventListener("change",()=>{partKey="";updateActionClip(lastTime);});
  actionSelect.addEventListener("change",()=>updateActionClip(lastTime));
  document.getElementById("btnReplayAssemblyAction").addEventListener("click",()=>{replayAt=lastTime;draw(lastTime);});
  root.GolemAssemblyPreview={sync,draw,resistanceHTML,invalidate(){partKey="";}};
})(typeof window!=="undefined"?window:globalThis);
