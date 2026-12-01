/* A fixed-height unit dock. Parts, equipment and status are explicit pages. */
(function(root){
"use strict";
const Sim=root.DungeonSim,Spr=root.DungeonSprites,$=id=>document.getElementById(id);
const slots=["head","body","leg","wing"],labels=["头部","躯干","腿部","翅膀"];
const getDef=(k,id)=>id?(k==="head"?Sim.getHead:k==="body"?Sim.getBody:k==="leg"?Sim.getLeg:Sim.getWing)(id):null;
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
root.UnitInspector={create({getState,getSelected,refresh,notify,save,aim,focus,actions,guards,detonate,gargoyle}){
  const panel=$("panelInspect"),dock=panel.closest("section"),tabs=dock.querySelector(".tab-head");
  dock.id="unitDock";
  const tabRow=make("div","inspector-main-tabs");tabRow.append($("tabInspect"),$("tabBag"));tabs.prepend(tabRow);
  $("tabInspect").textContent="单位";$("tabLog").hidden=true;
  $("btnOpenAssembly").before($("btnSpin777"));
  let page="parts",slot=1,itemIndex=0,owner="",signature="",sheet=null,current=null;
  // Combat HP/status changes may invalidate this page during a physical click.
  // Keep the clicked control mounted until its click is delivered, then resume.
  let heldControl=null;
  panel.addEventListener("pointerdown",e=>{const b=e.target.closest("#unitSheetContent button");if(b&&!b.disabled)heldControl=b;},true);
  function releaseHeld(){heldControl=null;}
  window.addEventListener("pointerup",()=>{const old=heldControl;setTimeout(()=>{if(heldControl===old)releaseHeld();},0);},true);
  window.addEventListener("pointercancel",releaseHeld,true);window.addEventListener("blur",releaseHeld);
  panel.addEventListener("click",releaseHeld,true);
  const fire=make("div","unit-fire"),selectRow=make("div","unit-fire-select-row"),type=make("select"),start=make("button"),stop=make("button"),last=make("button"),status=make("div","unit-order-status");
  type.id="unitFireAbility";type.setAttribute("aria-label","持续攻击方式");
  start.id="btnUnitContinuous";start.textContent="持续攻击 · 选方向";
  stop.id="btnUnitStopContinuous";stop.textContent="停止";
  last.id="btnUnitRepeatDirection";last.textContent="↻ 上次";last.title="沿上次方向继续持续攻击";
  selectRow.append(type,last);
  const fireButtons=make("div","unit-fire-buttons");fireButtons.append(start,stop);
  fire.append(selectRow,fireButtons);
  const flight=make("div","unit-flight"),flightLine=make("div","unit-flight-line"),flightState=make("span","unit-flight-state"),flightLoad=make("span","unit-flight-load");
  flight.id="unitFlightControls";flightLine.append(make("strong","","飞行姿态"),flightState,flightLoad);
  const flightButtons=make("div","unit-flight-buttons"),stances=[["auto","自动","按战斗情况自动起降"],["hover","保持飞行","无目标时也保持悬空；失去飞行能力时自动降落"],["ground","强制降落","保持地面作战，禁止自动升空"]];
  for(const [id,label,tip] of stances){
    const b=make("button","",label);b.type="button";b.dataset.flightStance=id;b.title=tip;
    b.onclick=()=>{const m=chosen();if(m)feedback(Sim.setMonsterFlightStance(getState(),m.id,id),"飞行姿态已设置");};
    flightButtons.append(b);
  }
  flight.append(flightLine,flightButtons);flight.hidden=true;
  const focusRow=make("div","unit-fire unit-fire-buttons"),focusButton=make("button","","指定攻击目标"),focusStop=make("button","","停止");
  focusButton.id="btnUnitFocusTarget";focusStop.id="btnUnitStopFocus";
  focusRow.append(focusButton,focusStop);
  focusButton.onclick=()=>{const m=chosen();if(m)focus("monster",m.id);};
  focusStop.onclick=()=>{const m=chosen();if(m){focus("monster",m.id,true);feedback(Sim.cancelDirectionalOrder(getState(),m.id),"已取消目标锁定");}};
  const stanceRow=make("div","unit-stance-row");
  stanceRow.append(guards.guard,guards.engage);
  const combatRow=make("div","unit-compact-combat");
  combatRow.append(type,focusButton,start,last,stop);
  const actionItems=[stanceRow,flight,combatRow];
  if(gargoyle){gargoyle.id="btnUnitGargoyle";actionItems.push(gargoyle);}
  if(detonate)actionItems.push(detonate);
  actionItems.push(status);
  actions.replaceChildren(...actionItems);
  guards.protect_boss.textContent="护卫 Aldren";
  focusButton.title="指定攻击目标";stop.title="停止手动攻击";
  const paging=make("div","dock-page-controls"),prev=make("button","","‹ 上一页"),pos=make("span"),next=make("button","","下一页 ›");paging.append(prev,pos,next);actions.before(paging);let legacyPage=0,legacyKey="",legacyPages=[],legacyRows=[],legacySize="",legacyVisiblePage=-1;
  prev.onclick=()=>{legacyPage--;paginate();};next.onclick=()=>{legacyPage++;paginate();};
  const chosen=()=>{const x=getSelected();return x?.kind==="monster"?getState().monsters.find(m=>m.id===x.id&&m.bodyHp>0):null;};
  function feedback(r,message){notify(r.ok?message:r.reason,!r.ok);if(r.ok)save(message);refresh();}
  const updateFireLabel=()=>{const m=chosen(),list=Sim.directionalAbilities(getState(),m),a=list.find(x=>x.id===type.value);const verb=a?.selfBuff?"释放":a?.once?"施放":"定向";start.textContent=list.length===1&&a?`${verb} · ${a.name}`:verb;start.title=a?.selfBuff?"释放技能":a?.once?"释放技能 · 选方向":"持续攻击 · 选方向";start.setAttribute("aria-label",start.title);last.textContent="↻";last.hidden=!a||!!a.once||!m?.lastDirectionalAim;};
  type.onchange=updateFireLabel;
  start.onclick=()=>{const s=getState(),m=chosen(),a=Sim.directionalAbilities(s,m).find(a=>a.id===type.value);if(!m||!a)return;if(a.selfBuff){const r=Sim.castMonsterSkillAtHero(s,m.id,a.id,null);feedback(r,r.reason||"释放技能");}else aim("monster",m.id,type.value,!a.once);};
  stop.onclick=()=>{const m=chosen();if(m){focus("monster",m.id,true);feedback(Sim.cancelDirectionalOrder(getState(),m.id),"已停止手动攻击");}};
  last.onclick=()=>{const m=chosen(),a=m?.lastDirectionalAim;if(a)feedback(Sim.setDirectionalOrder(getState(),m.id,type.value,m.x+a.dx*100,m.y+a.dy*100,true),"沿上次方向持续攻击");};
  function build(){
    sheet=make("div","unit-sheet");const nav=make("nav","unit-sheet-tabs");nav.setAttribute("aria-label","魔偶资料");
    for(const [id,label]of [["parts","概览"],["combat","战斗"],["items","装备"]]){
      const b=make("button","",label);b.dataset.unitPage=id;b.onclick=()=>{page=id;itemIndex=0;signature="";render(getState(),chosen());};nav.append(b);
    }
    const content=make("div","unit-sheet-content");content.id="unitSheetContent";sheet.append(nav,content);panel.replaceChildren(sheet);
  }
  function cargoOverview(s,m){
    const content=$("unitSheetContent"),load=Sim.cargoLoad(m),capacity=Sim.cargoCapacity(m);
    const row=make("div","inspector-cargo-row");row.append(make("span","","携带载重"),make("b","",load+" / "+capacity));
    row.classList.toggle("cargo-full",load>=capacity);content.append(row);
    if(Sim.listGolemCargo(m).length){const button=make("button","inspector-cargo-return","送回储藏室");button.disabled=!["prep","battle"].includes(s.phase);button.onclick=()=>feedback(Sim.requestGolemCargoReturn(getState(),m.id),"已安排归还携带物");content.append(button);}
  }
  function nativeRows(s,m){
    const content=$("unitSheetContent"),header=make("div","unit-part-heading");
    const pic=make("canvas");pic.width=64;pic.height=56;pic.setAttribute("aria-hidden","true");
    Spr.drawNaturalMonster(pic.getContext("2d"),32,48,.42,m.nativeKind,0,"chill",1);
    const meta=make("div","unit-part-meta"),title=make("div","unit-part-title-row");
    const hp=Math.ceil(m.bodyHp),max=m.maxBodyHp,pct=max>0?Math.max(0,Math.min(100,m.bodyHp/max*100)):0;
    title.append(make("strong","","生命"),make("span","unit-part-hp-num",hp+" / "+max));
    const bar=make("div","unit-hp-track"),fill=make("i");fill.style.width=pct+"%";
    if(pct<45)fill.className="low";else if(pct<80)fill.className="mid";
    bar.append(fill);meta.append(title,bar);header.append(meta);content.append(header);if(m.nativeKind==="slime")cargoOverview(s,m);
    const resist=make("div","unit-resistances");
    for(const r of Sim.getPartResistances("body",m.bodyId,m,s)){
      const chip=make("div",r.percent<0?"weak":r.percent>0?"resistant":"neutral");
      chip.append(make("span","",r.icon+" "+r.label),make("b","",r.percent<0?"弱 "+Math.abs(r.percent)+"%":r.percent>=100?"免疫":r.percent>0?"抗 "+r.percent+"%":"—"));
      resist.append(chip);
    }
    content.append(make("div","inspector-section-label","伤害抗性"),resist);

    const features=Sim.getMonsterPartFeatures(s,m);
    if(features.length)content.append(make("div","inspector-section-label","被动能力"));
    for(const row of features){
      const card=make("article","unit-combat-card"),heading=make("div","unit-combat-heading");
      heading.append(make("strong","",row.name));card.append(heading,make("div","unit-combat-stats",row.stats));
      if(row.effect)card.append(make("p","",row.effect));content.append(card);
    }
  }
  function partRows(s,m){
    const content=$("unitSheetContent"),overview=make("div","unit-part-overview");
    slots.forEach((k,i)=>{
      const maxVal=m["max"+k[0].toUpperCase()+k.slice(1)+"Hp"]||0;
      const curVal=Math.ceil(m[k+"Hp"]||0);
      const b=make("button","unit-part-tab"),name=make("span","",labels[i]),hp=make("b","",k==="wing"&&Sim.hasBuiltInWings(m.bodyId)?"内置":m[k+"Id"]?curVal+"/"+maxVal:"未装");
      const meter=make("span","unit-part-mini-hp"),fill=make("i");const pct=maxVal?Math.max(0,Math.min(100,curVal/maxVal*100)):0;
      fill.style.width=pct+"%";if(pct<45)fill.className="low";else if(pct<80)fill.className="mid";meter.append(fill);
      meter.hidden=!maxVal;b.setAttribute("aria-pressed",String(slot===i));b.append(name,hp,meter);b.classList.toggle("part-damaged",Boolean(m[k+"Id"]&&curVal<maxVal*.5));
      b.onclick=()=>{slot=i;signature="";render(s,m);};overview.append(b);
    });content.append(make("div","inspector-section-label","部件"),overview);
    const k=slots[slot],id=m[k+"Id"],def=getDef(k,id),builtIn=k==="wing"&&Sim.hasBuiltInWings(m.bodyId);
    const header=make("div","unit-part-heading"),pic=make("canvas");pic.width=64;pic.height=56;pic.setAttribute("aria-hidden","true");
    if(id)Spr.drawPartIcon(pic.getContext("2d"),k,id,32,35,.38,0);else root.WorkbenchArt.drawSocket(pic.getContext("2d"),k,52);
    const meta=make("div","unit-part-meta");
    const hp=Math.ceil(m[k+"Hp"]||0),max=m["max"+k[0].toUpperCase()+k.slice(1)+"Hp"]||0;
    const titleRow=make("div","unit-part-title-row");
    titleRow.append(make("strong","",builtIn?"龙躯内置翅膀":def?.name||labels[slot]+"未装配"));
    if(id&&!builtIn)titleRow.append(make("span","unit-part-hp-num",hp+" / "+max));
    meta.append(titleRow);
    if(id&&!builtIn){
      const pct=max>0?Math.max(0,Math.min(100,hp/max*100)):0;
      const bar=make("div","unit-hp-track"),fill=make("i");fill.style.width=pct+"%";
      if(pct<45)fill.className="low";else if(pct<80)fill.className="mid";
      bar.append(fill);meta.append(bar);
    }
    const flags=[];
    if(m.frozenParts?.[k]>0)flags.push("冻结 "+m.frozenParts[k].toFixed(1)+"秒");
    if(id&&!builtIn&&hp<=0)flags.push("已损毁");
    if(flags.length)meta.append(make("small","unit-caution",flags.join(" · ")));
    header.append(pic,meta);content.append(header);cargoOverview(s,m);
    if(id&&!builtIn){
      const resist=make("div","unit-resistances");
      for(const r of Sim.getPartResistances(k,id,m,s)){
        const chip=make("div",r.percent<0?"weak":r.percent>0?"resistant":"neutral");
        chip.append(make("span","",r.icon+" "+r.label),make("b","",r.percent<0?"弱 "+Math.abs(r.percent)+"%":r.percent>=100?"免疫":r.percent>0?"抗 "+r.percent+"%":"—"));
        resist.append(chip);
      }
      if(k==="leg")resist.append(make("div","conduct","⚡ 向躯干导电 "+Sim.getLegShockConductance(id)+"%"));
      content.append(make("div","inspector-section-label","伤害抗性"),resist);
      const features=Sim.getMonsterPartFeatures(s,m).filter(r=>r.slot===k);
      if(features.length){
        const traits=make("div","unit-part-features");traits.append(make("div","unit-combat-group","被动能力"));
        for(const row of features){
          const card=make("article","unit-combat-card"+(row.blocked?" is-blocked":""));
          const heading=make("div","unit-combat-heading");heading.append(make("strong","",row.name));
          if(row.blocked)heading.append(make("small","unit-caution",row.blocked));
          card.append(heading,make("div","unit-combat-stats",row.stats));if(row.effect)card.append(make("p","",row.effect));traits.append(card);
        }
        content.append(traits);
      }
    }else content.append(make("p","unit-empty",builtIn?"与躯干共用耐久。":"在拼装台装上此部件。"));
    if(m.nativeKind)return; // Living native creatures are not repairable golems.
    const quote=Sim.getHomeMonsterRepairQuote(s,m),all=Sim.getHomeAllMonsterRepairQuote(s);
    if(quote.cost>0||all.cost>0){
      const repair=make("div","unit-repair"),button=make("button","",`修复此魔偶 · ${quote.cost}金`);
      button.id="btnInspectorRepair";
      button.disabled=!quote.ok;button.title=quote.reason||"修满此魔偶各部件耐久";
      button.onclick=()=>{const r=Sim.repairHomeMonster(getState(),m.id);feedback(r,`已修满 · ${r.cost}金`);};
      repair.append(button);
      if(all.cost>0&&(quote.cost<=0||all.count>1)){
        const allButton=make("button","",`修复所有魔偶 · ${all.cost}金`);
        allButton.id="btnInspectorRepairAll";
        allButton.disabled=!all.ok;allButton.title=all.reason||`修满全部${all.count}只可修复魔偶`;
        allButton.onclick=()=>{const r=Sim.repairAllHomeMonsters(getState());feedback(r,`已修复${r.count}只魔偶 · ${r.cost}金`);};
        repair.append(allButton);
      }
      content.append(repair);
    }
  }
  function combatPage(s,m,rows){
    const content=$("unitSheetContent");
    content.append(make("div","unit-combat-note",m.nativeKind?"攻击伤害（已计入装备，未扣敌方抗性）":"基础伤害（已计入组合及装备，未扣敌方抗性）"));
    const labels={head:"头部",body:m.nativeKind?"攻击":"躯干",leg:"腿部",wing:"飞行",skill:"武技"};
    for(const k of ["body","head","leg","wing","skill"]){
      const group=rows.filter(r=>r.slot===k);if(!group.length)continue;
      content.append(make("div","unit-combat-group",labels[k]));
      for(const row of group){
        const card=make("article","unit-combat-card"+(row.blocked?" is-blocked":""));
        const heading=make("div","unit-combat-heading");
        heading.append(make("strong","",row.name));
        if(row.blocked)heading.append(make("small","unit-caution",row.blocked));
        card.append(heading,make("div","unit-combat-stats",row.stats));
        if(row.effect)card.append(make("p","",row.effect));
        content.append(card);
      }
    }
  }
  function itemPage(s,m){
    const content=$("unitSheetContent"),items=[],skills=[];
    for(const it of m.ampSlots||[]){const d=Sim.getLootDef(it.id);if(d)items.push({name:d.name,desc:d.desc,image:"assets/equipment-v5/"+d.id+".png",remove:()=>Sim.unequipAmpFromMonster(getState(),m.id,it.uid)});}
    if(m.weapon){const id=m.weapon,d=Sim.getLootDef(id);if(d)items.push({name:d.name,desc:d.desc,remove:()=>Sim.unequipWeaponFromMonster(getState(),m.id,id)});}
    for(const sid of m.skills||[]){const d=Sim.getLootDef(sid);if(d)skills.push({name:d.name,desc:d.desc,sid});}
    if(!m.nativeKind){
      const card=make("article","unit-item-card unit-equipment-row"),head=make("div","unit-item-card-head"),title=make("strong","unit-item-card-title","应急修复剂 ×"+(m.repairKits?.length||0));
      const use=make("button","","使用"),give=make("button","","分配"),back=make("button","","退回");
      const quote=Sim.canUseRepairKit(s,m),transfer=Sim.canTransferRepairKit(s,m),entry=s.lootBag.find(x=>x.id==="c_regen");
      use.disabled=!quote.ok;use.title=quote.reason||"立即使用一瓶随身修复剂";
      give.disabled=!transfer.ok||!entry;give.title=transfer.reason||"从背包分配一瓶";
      back.disabled=!transfer.ok||!m.repairKits?.length;back.title=transfer.reason||"退回一瓶至背包";
      use.onclick=()=>feedback(Sim.useCarriedRepairKit(getState(),m.id),"已使用修复剂");
      give.onclick=()=>{const item=getState().lootBag.find(x=>x.id==="c_regen");if(item)feedback(Sim.applyLootToMonster(getState(),item.uid,m.id),"已分配修复剂");};
      back.onclick=()=>feedback(Sim.returnRepairKit(getState(),m.id),"修复剂已退回背包");
      head.append(title,use,give,back);card.append(head);
      const line=make("div","unit-item-card-head"),label=make("span","","自动使用"),select=make("select");
      select.id="unitAutoRepairThreshold";select.setAttribute("aria-label","自动使用修复剂耐久阈值");
      for(const n of Sim.AUTO_REPAIR_THRESHOLDS)select.append(new Option(n?"任一部件低于 "+n+"%":"关闭",String(n)));
      select.value=String(Sim.getAutoRepairThreshold(m));
      select.onchange=()=>{feedback(Sim.setAutoRepairThreshold(getState(),m.id,Number(select.value)),"自动修复设置已保存");};
      line.append(label,select);card.append(line);content.append(card);
    }
    content.append(make("div","unit-item-summary","道具 "+items.length+" / 3"));
    function appendCard(it,emptyLabel){
      const card=make("article","unit-item-card unit-equipment-row");
      if(!it){card.classList.add("unit-equipment-empty");card.append(make("span","",emptyLabel));content.append(card);return;}
      const head=make("div","unit-item-card-head");
      if(it.image){const img=make("img");img.src=it.image;img.alt="";head.append(img);}
      const titleBox=make("div","unit-item-card-title");
      titleBox.append(make("strong","",it.name));
      if(it.sid){const cd=make("span","unit-item-cd");cd.dataset.skillCd=it.sid;titleBox.append(cd);}
      head.append(titleBox);
      if(it.remove){const b=make("button","","卸回背包");b.onclick=()=>feedback(it.remove(),"道具已卸回背包");head.append(b);}
      card.append(head,make("p","",it.desc||""));content.append(card);
    }
    for(let i=0;i<Math.max(3,items.length);i++)appendCard(items[i],"空道具槽");
    content.append(make("div","unit-item-summary","武技 "+skills.length+" / "+m.maxSkills));
    for(let i=0;i<Math.max(m.maxSkills,skills.length);i++)appendCard(skills[i],"空武技槽");
    if(Sim.listGolemCargo(m).length)cargoRows(s,m);
    updateSkillCooldowns(m);
  }
  function updateSkillCooldowns(m){
    for(const e of sheet.querySelectorAll("[data-skill-cd]")){
      const cd=m.skillCds?.[e.dataset.skillCd]||0;
      const label=cd>0?"冷却 "+cd.toFixed(1)+" 秒":"武技就绪";
      if(e.textContent!==label)e.textContent=label;
    }
  }
  function statusSummary(s,m,effects){
    if(!effects.length&&!(m.headHp<=0&&!m.nativeKind))return;
    const box=make("div","unit-status-box unit-inline-status");
    for(const effect of effects){const pill=make("span","effect-pill "+effect.type,effect.name+(effect.remain?" "+effect.remain.toFixed(1)+"秒":""));pill.title=effect.detail;box.append(pill);}
    if(m.headHp<=0&&!m.nativeKind)box.append(make("span","unit-caution","失去头部 · 失能"));
    $("unitSheetContent").append(box);
  }
  function cargoRows(s,m){
    const content=$("unitSheetContent");
    const cargo=Sim.listGolemCargo(m);content.append(make("div","unit-item-summary","携带物 · "+cargo.length+" 件"));
    if(!cargo.length){content.append(make("p","unit-empty",m.nativeKind?"当前没有携带物。":"当前没有携带零件或宝箱。"));return;}
    const returnButton=make("button","","送回储藏室");returnButton.disabled=!["prep","battle"].includes(s.phase);returnButton.onclick=()=>feedback(Sim.requestGolemCargoReturn(getState(),m.id),"已安排归还携带物");content.append(returnButton);
    itemIndex=Math.max(0,Math.min(cargo.length-1,itemIndex));const it=cargo[itemIndex],card=make("article","unit-item-card");
    card.append(make("strong","",it.name),make("p","",it.type+" · 重量 "+it.weight));
    const drop=make("button","","放在脚边");drop.onclick=()=>feedback(Sim.dropGolemCargo(s,m.id,it.uid),"携带物已放下");card.append(drop);content.append(card);
    const nav=make("div","unit-item-pager"),a=make("button","","‹ 上一项"),b=make("button","","下一项 ›");
    a.disabled=itemIndex===0;b.disabled=itemIndex===cargo.length-1;
    a.onclick=()=>{itemIndex--;signature="";render(s,m);};b.onclick=()=>{itemIndex++;signature="";render(s,m);};
    nav.append(a,make("span","",(itemIndex+1)+" / "+cargo.length),b);content.append(nav);
  }
  function render(s,m){
    if(!m)return false;current=m;
    if(owner!==m.id){owner=m.id;page="parts";slot=1;itemIndex=0;signature="";}
    if(!panel.querySelector(".unit-sheet")){build();signature="";}
    const firstTab=sheet.querySelector('[data-unit-page="parts"]');
    firstTab.textContent="概览";
    sheet.querySelector("nav").setAttribute("aria-label",m.nativeKind?"原生魔物资料":"魔偶资料");
    const combatRows=page==="combat"?Sim.getMonsterCombatInfo(s,m):null;
    const partFeatures=page==="parts"?Sim.getMonsterPartFeatures(s,m):null;
    const baseKey=JSON.stringify(m.nativeKind&&page==="parts"?[m.id,page,Math.ceil(m.bodyHp),m.maxBodyHp,partFeatures,Sim.cargoLoad(m),Sim.cargoCapacity(m)]:page==="combat"?[m.id,page,combatRows]:page==="items"?[m.id,page,m.ampSlots,m.weapon,m.skills,m.maxSkills,m.repairKits,Sim.getAutoRepairThreshold(m),s.phase,m.awayOnRaid,Sim.canUseRepairKit(s,m).ok,s.lootBag.filter(x=>x.id==="c_regen").length]:[m.id,page,slot,itemIndex,s.phase,s.gold,s.wave,s.homeEncounter,s.stageEncounter,Sim.getHomeMonsterRepairQuote(s,m),Sim.getHomeAllMonsterRepairQuote(s),slots.map(k=>[m[k+"Id"],Math.ceil(m[k+"Hp"]||0),m["max"+k[0].toUpperCase()+k.slice(1)+"Hp"]]),m.ampSlots,m.weapon,m.skills,Math.ceil(m.stunned||0),m.frozenParts,m.headlessTimeLeft,Sim.listGolemCargo(m),m.stoneCrackUntil>s.time,partFeatures]);
    const effects=page==="parts"?Sim.getUnitEffects(s,"monster",m):[];
    const key=baseKey+"|"+JSON.stringify(page==="parts"?[effects,Sim.cargoLoad(m),Sim.cargoCapacity(m),Sim.listGolemCargo(m)]:page==="items"?Sim.listGolemCargo(m):null);
    if(signature===key){if(page==="items")updateSkillCooldowns(m);return true;}
    if(heldControl?.isConnected&&sheet.contains(heldControl))return true;
    signature=key;
    sheet.querySelectorAll("[data-unit-page]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.unitPage===page)));
    const content=$("unitSheetContent");content.classList.toggle("unit-equipment-list",page==="items");content.classList.toggle("unit-combat-list",page==="combat"||page==="parts");
    const oldScroll=content.dataset.page===page?content.scrollTop:0;content.dataset.page=page;content.replaceChildren();
    if(page==="parts"){statusSummary(s,m,effects);if(m.nativeKind)nativeRows(s,m);else partRows(s,m);}
    else if(page==="combat")combatPage(s,m,combatRows);
    else itemPage(s,m);
    content.scrollTop=oldScroll;
    return true;
  }
  function paginate(){
    const tab=$("panelBag").style.display!=="none"?"bag":"inspect",selected=getSelected(),box=tab==="bag"?$("lootList"):panel;
    const native=box===panel&&box.querySelector(".unit-sheet,.hero-sheet,.owner-sheet");if(native){paging.hidden=true;legacyKey="";return;}
    const key=tab+":"+(selected?.id||"")+":"+(tab==="bag"?box.dataset.category||"all":""),changed=key!==legacyKey;
    if(changed){legacyPage=0;legacyKey=key;}
    const rows=[...box.children],size=box.clientWidth+":"+box.clientHeight;
    const reflow=changed||size!==legacySize||rows.length!==legacyRows.length||rows.some((e,i)=>e!==legacyRows[i]);
    if(reflow){
      legacyRows=rows;legacySize=size;
      rows.forEach(e=>e.removeAttribute("data-dock-hidden"));
      const usable=box.clientHeight-2;legacyPages=[];let batch=[],height=0;
      for(const e of rows){if(getComputedStyle(e).display==="none")continue;const h=e.getBoundingClientRect().height+6;if(batch.length&&height+h>usable){legacyPages.push(batch);batch=[];height=0;}batch.push(e);height+=h;}
      if(batch.length)legacyPages.push(batch);
    }
    legacyPage=Math.max(0,Math.min(legacyPage,legacyPages.length-1));
    if(reflow||legacyPage!==legacyVisiblePage){
      legacyVisiblePage=legacyPage;
      const visible=legacyPages[legacyPage]||[];rows.forEach(e=>e.toggleAttribute("data-dock-hidden",!visible.includes(e)));
      paging.hidden=legacyPages.length<=1;pos.textContent=(legacyPage+1)+" / "+legacyPages.length;prev.disabled=legacyPage===0;next.disabled=legacyPage>=legacyPages.length-1;
    }
  }
  function frame(m,tab){
    const s=getState();if(!s.homeLevel)return;
    dock.classList.toggle("has-monster",Boolean(m));
    const f=m?Sim.getMonsterFlightStatus(s,m):null;
    flight.hidden=!f?.equipped;
    if(f?.equipped){
      const label=f.reason&&f.stance==="hover"?"无法飞行："+f.reason:f.state==="falling"?"坠落中":f.state==="landing"?"降落中":f.state==="air"?"悬空":f.landing&&f.stance==="hover"?"落地恢复中":f.reason||"地面";
      if(flightState.dataset.source!==label){flightState.dataset.source=label;flightState.textContent=label;}
      flightState.classList.toggle("flight-warning",!!f.reason&&f.stance!=="ground");
      const loadText=f.load+" / "+f.capacity;
      if(flightLoad.textContent!==loadText)flightLoad.textContent=loadText;
      flightLoad.title="飞行重量 / 载重上限";
      for(const b of flightButtons.children){
        b.setAttribute("aria-pressed",String(f.stance===b.dataset.flightStance));
        b.disabled=m.awayOnRaid||!["prep","battle"].includes(s.phase);
      }
    }
    const abilities=Sim.directionalAbilities(s,m),key=abilities.map(a=>a.id+":"+a.name).join("|");
    if(type.dataset.abilities!==key){const old=type.value;type.dataset.abilities=key;type.replaceChildren();abilities.forEach(a=>type.append(new Option(a.name,a.id)));if(abilities.some(a=>a.id===old))type.value=old;}
    stanceRow.hidden=!m;combatRow.hidden=!m;
    focusButton.disabled=!m||m.awayOnRaid||!!m.ceilingRailId||s.phase!=="battle";
    focusButton.textContent="指定目标";focusButton.title=m?.order?.type==="attack"?"更换攻击目标":"指定攻击目标";focusButton.setAttribute("aria-label",focusButton.title);
    focusButton.classList.toggle("active-mode",m?.order?.type==="attack");
    type.hidden=abilities.length<=1;start.hidden=!abilities.length;
    start.disabled=!m||!abilities.length||!["prep","battle"].includes(s.phase);
    const hasManual=Boolean(m?.directionalOrder||m?.order?.type==="attack");
    stop.hidden=!hasManual;
    stop.disabled=!hasManual;
    start.classList.toggle("active-mode",!!m?.directionalOrder);
    updateFireLabel();
    if(m&&m.directionalOrder){
      status.hidden=false;
      status.textContent=(m.directionalOrder.repeat?"持续中 · ":"执行中 · ")+(abilities.find(a=>a.id===m.directionalOrder.ability)?.name||"")+(s.phase==="prep"?"（布防）":m.directionalOrder.repeat?"（会误伤友军）":"");
      status.classList.add("is-firing");
    }else if(m&&m.order?.type==="attack"){
      status.hidden=false;
      status.textContent=m.orderStatus||"锁定目标中";
      status.title=status.textContent;
      status.classList.remove("is-firing");
    }else{
      status.hidden=true;
      status.textContent="";
      status.classList.remove("is-firing");
    }
    if(tab==="inspect"&&m)render(s,m);
    paginate();
  }
  return {render,frame};
}};
})(window);
