(function () {
  "use strict";

  const DMap = window.DungeonMap;
  const Sim = window.DungeonSim;
  const Board=window.TrapSwitchboard;
  const Sprites = window.DungeonSprites;
  const Sfx = window.SoundFX || {};
  const SlotFX = window.SlotPresentation;

  let LOGICAL_W = 1120;
  let LOGICAL_H = 672;

  let state = Sim.enableFlatMechanics(Sim.createGameState());
  const storyPreview=new URLSearchParams(location.search).get("preview");
  const trapTestMode=new URLSearchParams(location.search).get('test')==='traps';
  const raidTestMode=new URLSearchParams(location.search).get('test')==='raids';
  const workerLabMode=trapTestMode&&new URLSearchParams(location.search).get('worker')==='1';
  let workerLab=null;
  const royalStoryPreview=storyPreview==="royal-story",goodStoryPreview=storyPreview==="good-story";
  const defeatPreview=["defeat-owner","defeat-owner-evil","defeat-stolen","defeat-destroyed"].includes(storyPreview)?storyPreview:null;
  const Save=window.DungeonSave;
  let inspectorPinned=false;
  if(state.homeLevel){
    document.getElementById('homeDispatchControls').prepend(document.getElementById('btnToggleAutoDeploy'));
    const machine=document.getElementById('homeMachinePanel');
    machine.querySelector('.dock-title').after(document.getElementById('btnSpin777').parentElement);
    document.getElementById('homeMachineDetails').append(document.getElementById('slotReels'));
    const cameraTools=document.querySelector('.cam-controls');
    document.querySelector('.viewport-top').prepend(cameraTools);
    document.querySelector('.home-status-strip').append(document.querySelector('.raid-target-legend'));
    const roomsDrawer=document.createElement('details');
    roomsDrawer.id='hudRoomsDrawer';
    roomsDrawer.className='hud-rooms-drawer';
    const roomsSummary=document.createElement('summary');
    roomsSummary.textContent='房间';
    const roomsMenu=document.createElement('div');
    roomsMenu.className='hud-rooms-menu';
    for(const id of ['homeCamEntrance','homeCamHall','homeCamBath','homeCamVault','homeCamUnit']){
      const el=document.getElementById(id);
      if(el)roomsMenu.append(el);
    }
    roomsMenu.addEventListener('click',e=>{if(e.target.closest('button'))roomsDrawer.open=false;});
    roomsDrawer.append(roomsSummary,roomsMenu);
    cameraTools.append(roomsDrawer);
    const bagBookmark=document.createElement('button');
    bagBookmark.id='btnHudBagBookmark';
    bagBookmark.type='button';
    bagBookmark.className='hud-bag-bookmark';
    bagBookmark.textContent='背包';
    document.querySelector('.shell')?.append(bagBookmark);
    // Unified subtle hover SFX across all in-game HUD buttons
    const hudRoot=document.querySelector('.shell');
    if(hudRoot){
      let lastHudHover=null;
      hudRoot.addEventListener('pointerover',ev=>{
        const ctrl=ev.target?.closest?.('.hud-bar button, .hud-bar summary, .home-status-strip button, .viewport-top button, .home-tools summary, .hud-bag-bookmark');
        if(!ctrl||ctrl.disabled||ctrl===lastHudHover)return;
        lastHudHover=ctrl;
        Sfx.menuHover?.();
      });
      hudRoot.addEventListener('pointerout',ev=>{
        if(lastHudHover&&!lastHudHover.contains(ev.relatedTarget))lastHudHover=null;
      });
    }
    const menu=document.querySelector('.game-menu-body');
    for(const id of ['btnRules','btnSaveGame','btnLoadGame','btnReset'])menu.append(document.getElementById(id));
    menu.addEventListener('click',e=>{if(e.target.closest('button'))document.getElementById('gameMenu').open=false;});
  }
  let saveReady=false,nextAutosave=Date.now()+15000,lastProgressKey='';
  let saveMenuMode='load',saveMenuRecord=null;
  // mode: "normal" | "deploy" | "command_move" | "command_attack" | "use_loot" | "place_trap" | "build_wall" | "build_gate_a" | "build_gate_b" | "build_slope" | "build_generator" | "build_facility" | "move_chest"
  let mode = "normal";
  let railDraft=[],selectedRailId=null,selectedRailLoadId=null;
  let pendingLootUid = null;
  let pendingTrapId = "t_spikes";
  let pendingTrapMode = "instant";
  let pendingSkillId = null;
  let pendingFacilityId = "ambush";
  let selectedChestId = null;
  let pendingBoulderDir = { dx: 1, dy: 0 };
  let aimingBoulder = false;
  let boulderAnchor = null;
  let selectedUnit = null;
  let ownerPresentation = null;
  function ownerRenderOptions(s,t) {
    if(!ownerPresentation || ownerPresentation.state!==s)ownerPresentation={
      state:s,x:s.bossX,y:s.bossY,lastT:t,clock:0,step:0,facing:-1,direction:'front',
      movedAt:-99,castAt:-99,spellCds:{...s.bossSpellCds},attackCd:s.bossAtkCd||0,aimCd:s.bossAimCd||0
    };
    const v=ownerPresentation;
    if(!s.paused)v.clock+=Math.max(0,Math.min(.1,t-v.lastT));
    v.lastT=t;
    const dx=s.bossX-v.x,dy=s.bossY-v.y,distance=Math.hypot(dx,dy);
    if(distance>.01&&distance<60){
      v.step=(v.step+distance/72)%1;v.movedAt=v.clock;
      if(Math.abs(dx)>.05)v.facing=dx>0?1:-1;
      v.direction=window.CharacterRuntime.ownerDirection(dx,dy,v.direction);
    }
    v.x=s.bossX;v.y=s.bossY;
    const aimed=(s.bossAimCd||0)>v.aimCd+.1;
    let cast=(s.bossAtkCd||0)>v.attackCd+.1||aimed;v.aimCd=s.bossAimCd||0;
    for(const [id,cd]of Object.entries(s.bossSpellCds||{})){
      if(cd>(v.spellCds[id]||0)+.1)cast=true;
    }
    v.attackCd=s.bossAtkCd||0;v.spellCds={...s.bossSpellCds};
    if(cast){
      v.castAt=v.clock;
      const target=(s.beams||[]).find(b=>Math.abs(b.ax-s.bossX)<1&&Math.abs(b.ay-(s.bossY-25))<3);
      if(target&&Math.abs(target.bx-s.bossX)>1)v.facing=target.bx>s.bossX?1:-1;
      if(target)v.direction=window.CharacterRuntime.ownerDirection(target.bx-s.bossX,target.by-(s.bossY-25),v.direction);
    }
    const look=s.bossCombatLook;
    if(look&&look.until>=s.time&&(aimed||distance<.05)){v.facing=look.dx>=0?1:-1;v.direction=window.CharacterRuntime.ownerDirection(look.dx,look.dy,v.direction);}
    const hit=(s.bossHitFlash||0)>0;
    const casting=v.clock-v.castAt<.64;
    const walking=v.clock-v.movedAt<.1;
    return {hit,hitChannel:s.ownerHitChannel,facing:v.facing,direction:v.direction,action:hit?"hit":casting?"cast":walking?"walk":"idle",
      actionProgress:hit?Math.max(0,1-s.bossHitFlash/.48):casting?(v.clock-v.castAt)/.64:walking?v.step:0};
  }
  let warehouseDraft=null;
  let batchReviewIndex=0;
  let batchReviewData=null;
  let patrolDraft = [];
  let patrolOwner = null;
  let selectedRoom = null;
  let archTab = "build"; // "build" | "trap"
  let archOpen = false;
  let userZoomed = false;
  let botTab = "inspect"; // "inspect" | "bag" | "log"
  let showPathPreview = false;
  const raidTargetPreview={enabled:false,level:null,key:"",markers:[]};
  function syncRaidTargetPreview(){
    const level=Sim.homeCampaignLevel(state),button=document.getElementById("btnRaidTargets");
    const available=state.homeLevel&&!state.labId&&state.phase==="prep"&&state.homeChestLessonDone;
    if(!available||raidTargetPreview.level!==level){
      raidTargetPreview.enabled=false;raidTargetPreview.key="";raidTargetPreview.markers=[];
    }
    raidTargetPreview.level=level;
    button.hidden=!available;
    button.setAttribute("aria-pressed",String(raidTargetPreview.enabled));
    button.classList.toggle("active-mode",raidTargetPreview.enabled);
    button.dataset.targetCount=raidTargetPreview.enabled?String(raidTargetPreview.markers.length):"0";
    if(!raidTargetPreview.enabled)return;
    const cell=p=>[Math.round(p.x/48),Math.round(p.y/48)];
    const key=JSON.stringify([level,state.infamy,state.map.wallsVersion,state.prepScoutReport,Sim.previewScoutMachineIntel(state),state.prepScout?.status,state.prepScout?.surveyIntel,
      state.gold>0,state.bossHp>0,cell({x:state.bossX,y:state.bossY}),state.machineHp,state.machineStolen,state.machineCarrierId,state.machineDropped,
      state.chests.map(c=>[c.id,c.looted,c.ceilingRailId,c.x,c.y]),
      state.monsters.map(m=>[m.id,m.bodyHp>0,m.awayOnRaid,m.ceilingRailId,...cell(m)]),
      state.gates.map(g=>[g.id,g.closed])]);
    if(key!==raidTargetPreview.key){
      raidTargetPreview.key=key;
      raidTargetPreview.markers=Sim.previewHomeRaidTargets(state);
      button.dataset.targetCount=String(raidTargetPreview.markers.length);
    }
  }
  function drawRaidTargetPreview(g){
    if(!raidTargetPreview.enabled||state.phase!=="prep")return;
    const targets=raidTargetPreview.markers; // reported locations are not live trackers
    window.RaidTargetArt?.draw(g,targets,Sim.previewHomeRaidEntrances(state),cam.zoom,{x:cam.x,y:cam.y,w:LOGICAL_W,h:LOGICAL_H});
  }
  let selectedFurnitureId = null, pendingFurnitureId=null;
  let raidExpanded = true;
  let openDrawerSlot = null;
  let closeUpEnabled = true;
  let spinAnimTimer = 0;
  let spinReveal = null; // { t, dur, locked:[false,false,false], lastTick }
  let toastTimer = 0;
  let selectedRaidMonsterId = null;
  const selectedRaidMonsterIds=new Set();
  let raidSelectionState=null;
  let raidRosterRenderKey="",raidTargetRenderKey="";
  let selectedRaidTargetId = "caravan";
  let endingShown = false;
  const LANGUAGE_KEY = "abyss-assembler.language";
  let gameLocale = window.GameI18n?.locale || "en";
  document.documentElement.lang=gameLocale==="en"?"en":"zh-CN";
  function tr(zh,en){return gameLocale==="en"?en:zh;}
  function selectGameLanguage(locale){
    gameLocale=locale==="en"?"en":"zh";
    document.documentElement.lang=gameLocale==="en"?"en":"zh-CN";
    document.title=tr("深渊拼装师 · 迷宫构筑 × 魔偶拼装 × SHIFT","Abyss Assembler");
    window.GameI18n?.setLocale(gameLocale);
    document.querySelector(".intro-heading span").textContent=tr("序章","Prologue");
    const labels=[["第一幕·安逸生活","Act I · A Life of Comfort"],["第二幕·洗劫离去","Act II · The Raid"],["第三幕·先祖宝贝","Act III · Ancestral Treasure"],["第四幕·首只魔偶","Act IV · The First Golem"]];
    labels.forEach(([zh,en],i)=>document.getElementById("btnIntroAct"+(i+1)).textContent=tr(zh,en));
    document.getElementById("btnIntroPrev").textContent=tr("◀ 上一幕","◀ Previous");
    document.getElementById("btnIntroStepNext").textContent=tr("下一幕 ▶","Next ▶");
    document.getElementById("btnIntroNext").textContent=tr("▶ 立即建迷宫","▶ Start Building");
  }
  const evilEndingCopy = {
    zh: {
      bedroomTitle:"⚔ 寝室前的反杀",
      bedroomBody:"皇家讨伐队终究摸到了寝室门前，却被 Aldren 和守卫魔偶硬生生顶了回去。\n折腾完这一遭，王国彻底坐不住了，连夜从各地秘密招来四名棘手人物。\n门外又响起了脚步声——最初只想守住温泉的人，这回真被逼成了传说中的“魔王”。",
      warTitle:"⚔ 永不陷落的地下城",
      warBody:"讨伐队连寝室的门把手都没摸到，就被满屋子的机关和魔偶弹了回去。\n王国实在挂不住面子，连夜从各地秘密招来四名棘手人物。\n门外又响起了脚步声——最初只想守住温泉的人，这回真被逼成了传说中的“魔王”。",
      tagline:"—— 大门再一次推开，真正的麻烦才刚开始。",
      close:"查看战局记录", restart:"再来一局", hp:"剩余"
    },
    en: {
      bedroomTitle:"⚔ Stand at the Bedchamber",
      bedroomBody:"The royal expedition finally reached the bedchamber door, only to be beaten back by Aldren and his golems.\nOut of patience, the crown secretly recruited four notorious specialists from across the realm.\nFootsteps echo outside once more—all Aldren ever wanted was a quiet soak, yet they practically crowned him Demon Lord.",
      warTitle:"⚔ The Dungeon That Never Falls",
      warBody:"The expedition never even reached the bedchamber—traps and golems sent them packing long before that.\nToo embarrassed to send regulars again, the crown secretly recruited four notorious specialists.\nFootsteps echo outside once more—all Aldren ever wanted was a quiet soak, yet they practically crowned him Demon Lord.",
      tagline:"— The gates swing open again, and the real trouble starts now.",
      close:"View Battle Record", restart:"Play Again", hp:"HP remaining"
    }
  };
  function isEvilCampaignVictory(s){
    return s.phase==="victory" && s.homeLevel && s.infamy>0 &&
      Sim.homeCampaignLevel(s)===7 && s.wave>=s.maxWaves && s.bossHp>0;
  }
  function getEvilEndingLocale(){
    return gameLocale;
  }
  function syncEndingNavigation(good){
    const hasNext=good&&endingScene===0;
    const next=document.getElementById("btnEndingPage");
    next.hidden=!good;
    next.textContent=hasNext?tr("下一幕","Next Scene"):tr("重播","Replay");
    for(const id of ["btnEndingClose","btnEndingRestart"]){
      const button=document.getElementById(id);
      button.hidden=hasNext;button.disabled=hasNext;
    }
  }
  function updateEndingPresentation(endSum,isDefeat=false){
    endingScene=0;
    const evil=!isDefeat&&isEvilCampaignVictory(state);
    endingModal.classList.toggle("evil-victory",evil);
    endingModal.classList.toggle("defeat-screen",isDefeat);
    const good=!isDefeat&&endSum.kind==="goodwill_epiphany";
    endingModal.classList.toggle("good-comic",good);
    setupDPR(endingCanvas,good?1120:isDefeat?732:640,good?320:isDefeat?290:220);
    syncEndingNavigation(good);
    document.getElementById("endingCanvas").hidden=evil;
    const ill=document.getElementById("endingIllustration");
    if(evil){
      ill.src="assets/endings/evil-victory.webp";
      ill.width=916;
      ill.height=299;
      ill.hidden=false;
    }else{
      ill.hidden=true;
    }
    for(const id of ["endingTagline","endingDivider"])
      document.getElementById(id).hidden=!evil;
    const locale=getEvilEndingLocale();
    const evilCopy=evil?evilEndingCopy[locale]:null;
    const isBedroom=endSum.kind==="bedroom_standoff";
    document.getElementById("endingTitle").textContent=evilCopy?(isBedroom?evilCopy.bedroomTitle:evilCopy.warTitle):endSum.title;
    document.getElementById("endingBody").textContent=evilCopy?(isBedroom?evilCopy.bedroomBody:evilCopy.warBody):endSum.body;
    document.getElementById("endingTagline").textContent=evilCopy?evilCopy.tagline:"";
    document.getElementById("btnEndingClose").textContent=evilCopy?evilCopy.close:"查看迷宫战局";
    document.getElementById("btnEndingRestart").textContent=evilCopy?evilCopy.restart:"再来一局";

  }

  let endingTime = 0, endingScene = 0;
  let pendingBossStrike = null; // { targetId, expiresAt }; two deliberate right clicks in prep.
  // Internal A/M points are never shown to players. Defense applies the
  // diminishing formula once to the pooled value, not once per head/body/leg.
  const defensePct=n=>Math.round(100*Math.max(0,n||0)/(40+Math.max(0,n||0)));
  const ampSummary=unit=>{
    const a=Sim.getAmpBonuses(unit);
    return ["攻击+"+a.ampAtk,
      "物理减伤约"+defensePct(a.ampArmor)+"%",
      "元素减伤约"+defensePct(a.ampMagicArmor)+"%",
      "速度+"+a.ampSpd,
      a.ampKnock?"击退冲量-"+Math.min(100,Math.round(a.ampKnock*100))+"%":"",
      a.ampCd?"技能冷却-"+Math.min(95,Math.round(a.ampCd*100))+"%":""]
      .filter(Boolean).join(" · ");
  };
  const ampImageCache=new Map();
  const ampRarityColors={common:"#b6aaa0",fine:"#83ca79",rare:"#72c9fa",epic:"#d998f7",legendary:"#ffd775"};
  function getAmpImage(id){
    if(!id||!Sim.getLootDef(id)||Sim.getLootDef(id).kind!=="amp")return null;
    if(!ampImageCache.has(id)){
      const img=new Image();
      img.src="assets/equipment-v5/"+id+".png";
      ampImageCache.set(id,img);
    }
    const img=ampImageCache.get(id);
    return img.complete&&img.naturalWidth>0?img:null;
  }
  function drawAmpIcons(ctx,unit,x,y,size=16){
    const slots=(unit?.ampSlots||[]).slice(0,3);
    if(!slots.length)return;
    const start=x-(slots.length-1)*(size+2)/2;
    ctx.save();
    for(let i=0;i<slots.length;i++){
      const def=Sim.getLootDef(slots[i].id),sx=start+i*(size+2)-size/2;
      if(!def)continue;
      ctx.fillStyle="rgba(19,28,35,.82)";ctx.strokeStyle=ampRarityColors[def.rarity]||"#c0b1a1";
      ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(sx,y,size,size,3);ctx.fill();ctx.stroke();
      const img=getAmpImage(def.id);if(img)ctx.drawImage(img,sx+1,y+1,size-2,size-2);
    }
    ctx.restore();
  }

  function worldWidth(){return state.map.cols*DMap.TILE;}
  function worldHeight(){return state.map.rows*DMap.TILE;}
  const cam = { x: worldWidth() * 0.5, y: worldHeight() * 0.5, zoom: 0.49 };
  let dragging = false;
  let wallDraft=null;
  let repairDraft=null;
  function wallLine(a,b){
    const dc=b.c-a.c,dr=b.r-a.r,horizontal=Math.abs(dc)>=Math.abs(dr),n=Math.abs(horizontal?dc:dr),cells=[];
    for(let i=0;i<=n;i++)cells.push({c:a.c+(horizontal?i*Math.sign(dc):0),r:a.r+(horizontal?0:i*Math.sign(dr))});
    return cells;
  }
  let reflectorDrag = null;
  let directedAim=null;
  function beginDirectedAim(kind,id,ability,repeat=false){
    if(!["prep","battle"].includes(state.phase))return;
    if(kind==="monster"){
      const m=state.monsters.find(m=>m.id===id&&m.bodyHp>0&&!m.awayOnRaid);
      if(!m||!Sim.directionalAbilities(state,m).some(a=>a.id===ability)){
        showToast("魔偶没有完好的对应部件",true);return;
      }
    }else if(kind!=="boss"||state.bossHp<=0)return;
    directedAim={kind,id,ability,repeat:!!repeat};mode="aim_direction";
    showToast("点击任意地面、冒险者或家具选择落点（超程自动走近）；右键取消");syncUI();
  }
  function beginFocusTarget(kind,id,cancel=false){
    if(cancel){if(mode==="command_attack"){mode="normal";syncUI();}return;}
    if(state.phase!=="battle"||selectedUnit?.kind!==kind||selectedUnit.id!==id)return;
    directedAim=null;mode="command_attack";
    showToast(tr("点击敌人或炸弹 · 右键或 Esc 取消","Click an enemy or bomb · Right-click or Esc to cancel"));syncUI();
  }
  function pickAttackHero(wx,wy){
    return (state.heroes||[]).filter(h=>h.active&&!h.ko&&!h.escaped&&h.hp>0)
      .map(h=>{
        const lift=h.railRide?34:h.conveyorLeap?22*Math.sin(Math.PI*Math.min(1,h.conveyorLeap.elapsed/h.conveyorLeap.duration)):janusVisualLift(h,state.time);
        const foot=h.y-lift,axisY=Math.max(foot-40,Math.min(foot,wy));
        const pad=Math.min(8,3/Math.max(.25,cam.zoom));
        return {h,d:Math.min(Math.hypot((h.x-wx)/(27+pad),(axisY-wy)/(18+pad)),Math.hypot(h.x-wx,h.y-wy)/30)};
      }).filter(a=>a.d<=1).sort((a,b)=>a.d-b.d)[0]?.h||null;
  }
  function pickAttackBomb(wx,wy){
    return (state.detachedBombs||[]).filter(b=>b.id&&b.timer>0&&!b.dud)
      .map(b=>({b,d:Math.min(Math.hypot(b.x-wx,b.y-wy),Math.hypot(b.x-wx,b.y-12-(b.z||0)-wy))}))
      .filter(a=>a.d<=20).sort((a,b)=>a.d-b.d)[0]?.b||null;
  }
  function pickAttackStone(wx,wy){
    return (state.boulders||[]).filter(b=>b.life>0&&!b.pitState&&!b.airborne&&!b.docked&&!b.ceilingRailId)
      .filter(b=>Math.hypot(b.x-wx,b.y-wy)<=b.radius+5)
      .sort((a,b)=>Math.hypot(a.x-wx,a.y-wy)-Math.hypot(b.x-wx,b.y-wy))[0]||null;
  }
  function drawFocusReticle(g,h){
    const u=1/Math.max(.25,cam.zoom),x=h.x,y=h.y-18;
    g.save();g.strokeStyle="#ff3b3b";g.fillStyle="#ff3b3b";g.lineWidth=1.7*u;g.setLineDash([]);
    g.beginPath();g.arc(x,y,10*u,0,Math.PI*2);g.stroke();
    g.beginPath();g.arc(x,y,1.8*u,0,Math.PI*2);g.fill();
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){g.beginPath();g.moveTo(x+dx*7*u,y+dy*7*u);g.lineTo(x+dx*14*u,y+dy*14*u);g.stroke();}
    g.restore();
  }
  let groupingDrag = false;
  let friendlyDrag=null;
  // Hit the visible model above its ground anchor, including flight.
  // Hit-test the last painted actor poses, not their simulation footprints.
  // Replay only nearby candidates into a tiny transparent canvas on a click.
  let actorPickFrame=null,actorPickCanvas=null,actorPickCtx=null;
  function recordActorPick(g,kind,id,p,paint){
    if(!actorPickFrame)return;
    actorPickFrame.actors.push({kind,id,x:p.x,y:p.y,rawTransform:g.getTransform(),transform:null,paint});
  }
  function actorPixelDistance(a,wx,wy){
    if(Math.abs(a.x-wx)>220||Math.abs(a.y-wy)>240)return Infinity;
    if(!actorPickCanvas){
      actorPickCanvas=document.createElement("canvas");actorPickCanvas.width=actorPickCanvas.height=9;
      actorPickCtx=actorPickCanvas.getContext("2d",{willReadFrequently:true});
    }
    const g=actorPickCtx,z=actorPickFrame.zoom;
    // Reset origin-clean state as well as pixels (local file images can taint).
    actorPickCanvas.width=9;
    g.save();
    try{
      g.setTransform(z,0,0,z,4.5-wx*z,4.5-wy*z);
      const t=a.transform||(a.transform=actorPickFrame.inverse.multiply(a.rawTransform));
      g.transform(t.a,t.b,t.c,t.d,t.e,t.f);
      a.paint(g,true);
      const pixels=g.getImageData(0,0,9,9).data;
      let best=Infinity;
      for(let y=0;y<9;y++)for(let x=0;x<9;x++){
        if(pixels[(y*9+x)*4+3]>=100)best=Math.min(best,Math.hypot(x-4,y-4));
      }
      return best<=3?best:Infinity;
    }catch(err){
      // A browser that forbids image readback still gets a conservative hit area.
      return Math.hypot((wx-a.x)/20,(wy-a.y+30)/38)<=1?4:Infinity;
    }finally{g.restore();}
  }
  function monsterPickScore(m,wx,wy){
    const p=seatedVisual(m.seat)||m;
    const lift=m.nativeKind?0:Sim.getMonsterFlightLift(m)*.56;
    const height=m.nativeKind?48:Math.max(26,Sprites.getModularHeadHeight(m)*.56-lift);
    const foot=p.y-lift,top=foot-height;
    const pad=Math.min(8,3/Math.max(.25,cam.zoom));
    const axisY=Math.max(top+Math.min(12,height*.3),Math.min(foot-5,wy));
    return Math.hypot((wx-p.x)/(Math.max(15,Math.min(28,(m.radius||18)))+pad),(wy-axisY)/(14+pad));
  }
  function pickVisibleActor(wx,wy,{boss=true,monsters=true,livingOnly=false}={}){
    const available=new Map(state.monsters.filter(m=>!m.awayOnRaid&&(!livingOnly||m.bodyHp>0)).map(m=>[m.id,m]));
    const bossAlive=boss&&state.homeLevel&&state.bossHp>0;
    const frame=actorPickFrame?.state===state?actorPickFrame:null;
    if(frame){
      // The camera may have changed just before the next animation frame.
      wx=frame.camX+(wx-cam.x)*cam.zoom/frame.zoom;
      wy=frame.camY+(wy-cam.y)*cam.zoom/frame.zoom;
    }
    // The label and health bar are intentionally drawn above the crowd.
    const label=frame?.bossLabel;
    if(bossAlive&&label&&((Math.abs(wx-label.x)<=42&&wy>=label.y+13&&wy<=label.y+24)||
        (Math.abs(wx-label.x)<=label.labelHalf&&wy>=label.labelTop&&wy<=label.labelBottom)))return {kind:"boss",id:"boss"};
    let winner=null,best=Infinity;
    const seen=new Set();
    for(const a of frame?.actors||[]){
      if(a.kind==="boss"?!bossAlive:!monsters||!available.has(a.id))continue;
      seen.add(a.id);
      const d=actorPixelDistance(a,wx,wy);
      // Prefer a direct pixel hit over nearby tolerance; ties follow draw order.
      if(Number.isFinite(d)&&d<=best){best=d;winner=a;}
    }
    if(winner)return winner;
    // A small feet target remains useful for moving units and low zoom.
    const pad=Math.min(8,3/Math.max(.25,cam.zoom));
    const floorHits=[];
    if(monsters)for(const m of available.values()){
      const p=seatedVisual(m.seat)||m;
      const d=seen.has(m.id)?Math.hypot(wx-p.x,wy-p.y)/(12+pad):monsterPickScore(m,wx,wy);
      if(d<=1)floorHits.push({kind:"monster",id:m.id,d});
    }
    if(bossAlive){
      const p=seatedVisual(state.bossSeat)||bathRestVisual(state)||bedRestVisual(state)||{x:state.bossX,y:state.bossY};
      const d=seen.has("boss")?Math.hypot(wx-p.x,wy-p.y)/(12+pad):Math.hypot((wx-p.x)/20,(wy-p.y+30)/38);
      if(d<=1)floorHits.push({kind:"boss",id:"boss",d});
    }
    return floorHits.sort((a,b)=>a.d-b.d)[0]||null;
  }
  function selectBossAtPointer(){
    selectedUnit=selectedUnit?.kind==="boss"?null:{kind:"boss",id:"boss"};
    selectedFurnitureId=null;
    if(selectedUnit && Sfx.select)Sfx.select();
    setBotTab("inspect");
    syncUI();
  }
  function friendlyActorPick(wx,wy,actors=friendlyActors()){
    const hit=pickVisibleActor(wx,wy,{livingOnly:true});
    return hit?actors.find(a=>a.id===hit.id)||null:null;
  }
  function friendlyActors(){
    const actors=state.monsters.filter(m=>m.bodyHp>0&&!m.awayOnRaid).map(m=>({id:m.id,kind:"monster",...(seatedVisual(m.seat)||{x:m.x,y:m.y})}));
    if(state.homeLevel&&state.bossHp>0)actors.push({id:"boss",kind:"boss",...(seatedVisual(state.bossSeat)||bathRestVisual(state)||bedRestVisual(state)||{x:state.bossX,y:state.bossY})});
    return actors;
  }
  function friendlySelectionIds(){
    if(selectedUnit?.kind==="friendly_group"){const available=new Set(friendlyActors().map(a=>a.id));return selectedUnit.ids.filter(id=>available.has(id));}
    return ["boss","monster"].includes(selectedUnit?.kind)?[selectedUnit.id]:[];
  }
  function setFriendlySelection(ids){
    const chosen=friendlyActors().filter(a=>ids.includes(a.id));
    selectedUnit=chosen.length>1?{kind:"friendly_group",id:"group",ids:chosen.map(a=>a.id)}:chosen.length?{kind:chosen[0].kind,id:chosen[0].id}:null;
    selectedFurnitureId=null;selectedRoom=null;mode="normal";
    if(Board)Board.clearSelection();boardMouseMode=null;
    setBotTab("inspect");syncUI();
  }
  function selectedGolems(){
    const ids=new Set(friendlySelectionIds());
    return state.monsters.filter(m=>ids.has(m.id)&&m.bodyHp>0&&!m.awayOnRaid);
  }
  function syncGolemGroups(){
    const bar=document.getElementById("golemGroupBar");if(!bar)return;
    const groups=Sim.golemGroups(state),selected=new Set(friendlySelectionIds());
    bar.hidden=!["prep","battle"].includes(state.phase)||!groups.length;
    const rows=groups.map(g=>{
      const members=state.monsters.filter(m=>g.ids.includes(m.id)&&m.bodyHp>0&&!m.awayOnRaid);
      const icon=members.find(m=>m.headHp>0&&m.headId)||members[0]||state.monsters.find(m=>g.ids.includes(m.id));
      return {g,members,icon,active:members.length>0&&members.length===selected.size&&members.every(m=>selected.has(m.id))};
    });
    const key=JSON.stringify(rows.map(({g,members,icon,active})=>[g.id,g.ids,members.map(m=>m.id),icon?.headId,icon?.headHp>0,icon?.bodyId,active]));
    if(bar.dataset.key===key)return;bar.dataset.key=key;bar.replaceChildren();
    for(const {g,members,icon,active} of rows){
      const b=document.createElement("button");b.type="button";b.className="golem-group-icon"+(active?" active-mode":"");
      b.title="点击选择编组 · Shift点击替换 · 右键删除";b.setAttribute("aria-label",b.title);
      b.setAttribute("aria-pressed",String(active));b.classList.toggle("unavailable",!members.length);
      const c=document.createElement("canvas");c.width=c.height=56;
      if(icon){const ctx=c.getContext("2d");Sprites.drawPartIcon(ctx,icon.headHp>0&&icon.headId?"head":"body",icon.headHp>0&&icon.headId?icon.headId:icon.bodyId,28,28,.75,0);}
      b.append(c);
      b.onclick=evt=>{
        if(evt.shiftKey){
          const r=Sim.saveGolemGroup(state,friendlySelectionIds(),g.id);showToast(r.ok?"编组已更新":r.reason,!r.ok);if(r.ok)saveProgress("更新魔偶编组");syncUI();return;
        }
        setFriendlySelection(g.ids);
      };
      b.oncontextmenu=evt=>{evt.preventDefault();if(Sim.deleteGolemGroup(state,g.id)){saveProgress("删除魔偶编组");syncUI();}};
      bar.append(b);
    }
  }
  function groupAttackTarget(wx,wy){
    if(state.phase==="battle"){
      const b=pickAttackBomb(wx,wy);if(b)return {type:"shoot_bomb",id:b.id};
      const h=pickAttackHero(wx,wy);if(h)return {type:"attack",id:h.id};
    }
    const s=pickAttackStone(wx,wy);return s?{type:"attack_stone",id:s.id}:null;
  }
  function groupTargetCommand(target){
    const r=Sim.issueFriendlyGroupOrder(state,friendlySelectionIds(),target.type,{targetId:target.id});
    showToast(r.ok?"已下达集体攻击":r.reason,!r.ok);
    if(r.ok){mode="normal";saveProgress("集体攻击");}syncUI();
  }
  function groupMoveCommand(wx,wy){
    const r=Sim.issueFriendlyGroupMove(state,friendlySelectionIds(),wx,wy);
    showToast(r.ok?"已派出 "+r.moved+" 个单位"+(r.failed?" · "+r.failed+" 个无法就位":""):r.reason,!r.ok);
    if(r.ok){mode="normal";saveProgress("集体移动");}syncUI();
  }
  function drawFriendlySelection(g){
    if(selectedUnit?.kind==="friendly_group"){
      const ids=selectedUnit.ids;
      g.save();g.lineWidth=2.5/cam.zoom;g.strokeStyle="#8fffc7";
      for(const a of friendlyActors().filter(a=>ids.includes(a.id))){
        g.beginPath();g.ellipse(a.x,a.y,26,13,0,0,Math.PI*2);g.stroke();
        const order=a.id==="boss"?state.bossOrder:state.monsters.find(m=>m.id===a.id)?.order;
        if(order&&Number.isFinite(order.x)&&Number.isFinite(order.y)&&(a.id==="boss"||["move","crawl"].includes(order.type))){
          g.globalAlpha=.65;g.strokeRect(order.x-9,order.y-9,18,18);g.globalAlpha=1;
        }
      }g.restore();
    }
    if(friendlyDrag){
      const a=friendlyDrag,b=hoverWorld;
      if(!a.plainBox||Math.hypot((b.x-a.x)*cam.zoom,(b.y-a.y)*cam.zoom)>=6){
        g.save();g.fillStyle="rgba(100,230,170,.13)";g.strokeStyle="#8fffc7";g.lineWidth=1.3/cam.zoom;
        g.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);g.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);g.restore();
      }
    }
  }

  let dragMoved = false;
  let dragButtonMask = 1;
  let dragMode = "pan";
  try { if (localStorage.getItem("abyss_drag_mode") === "box") dragMode = "box"; } catch (_) {}
  function syncDragModeButton() {
    const btn = document.getElementById("btnDragMode");
    if (!btn) return;
    btn.textContent = dragMode === "box"
      ? tr("🖱 左键拖拽：框选魔偶", "🖱 Left-Drag: Box Select")
      : tr("🖱 左键拖拽：平移视角", "🖱 Left-Drag: Pan Camera");
    btn.title = dragMode === "box"
      ? tr("当前：左键框选魔偶；Shift＋左键或中键平移视角", "Current: Left-drag box-selects; Shift+Left-drag or Middle-drag pans")
      : tr("当前：左键平移视角；Shift＋左键框选魔偶（中键随时平移）", "Current: Left-drag pans; Shift+Left-drag box-selects (Middle-drag always pans)");
  }
  document.getElementById("btnDragMode")?.addEventListener("click", () => {
    dragMode = dragMode === "box" ? "pan" : "box";
    try { localStorage.setItem("abyss_drag_mode", dragMode); } catch (_) {}
    syncDragModeButton();
    showToast(dragMode === "box"
      ? tr("已切换为左键框选魔偶（Shift＋左键或中键平移）", "Left-drag now box-selects (Shift+Left or Middle-drag to pan)")
      : tr("已切换为左键平移视角（Shift＋左键框选）", "Left-drag now pans camera (Shift+Left to box-select)"));
  });
  syncDragModeButton();
  let dragStart = { x: 0, y: 0, camX: 0, camY: 0 };
  let hoverWorld = { x: worldWidth() * 0.5, y: worldHeight() * 0.5 };
  let keysDown = new Set();
  let animTime = 0, electricAnimTime=0, waterAnimTime=0;
  let lastNow = performance.now();

  const canvas = document.getElementById("worldCanvas");
  const canvasWrap = canvas.parentElement;
  let enemyEdgeMarkers=[];
  // Separate screen-space canvas: world transforms, clipping and sprites cannot
  // displace the HUD or leave it behind when the camera moves.
  const edgeCanvas=document.createElement("canvas");
  edgeCanvas.id="enemyEdgeCanvas";edgeCanvas.setAttribute("aria-hidden","true");
  edgeCanvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;";
  canvasWrap.appendChild(edgeCanvas);
  const edgeCtx=edgeCanvas.getContext("2d");
  // Small EDITING affordance: the real battlefield controls are physical
  // levers next to 777, not an on-screen automation console.
  const switchTools=document.createElement("div");switchTools.id="mechanismGroupControls";
  switchTools.style.cssText="display:flex;flex-direction:column;gap:5px;padding:7px;border:1px solid #655341;border-radius:7px;margin:7px 0;";
  const switchHint=document.createElement("small");switchHint.style.cssText="color:#d7c7a3;line-height:1.5;";
  const switchRow=document.createElement("div");
  switchRow.style.cssText="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;";
  let boardMouseMode=null; // null | "select" | "restore" | "remove", no modifier keys needed
  let groupingDragStart=null;
  const switchMouseRow=document.createElement("div");
  switchMouseRow.style.cssText="display:flex;flex-wrap:wrap;gap:5px;";
  const switchSelectButton=document.createElement("button");switchSelectButton.textContent="▧ 点选 / 框选机关";
  const switchRestoreButton=document.createElement("button");switchRestoreButton.textContent="↺ 恢复机关自动";
  const switchRemoveButton=document.createElement("button");switchRemoveButton.textContent="✕ 拆除编组";
  const switchClearButton=document.createElement("button");switchClearButton.textContent="清除所选";
  for(const [btn,m] of [[switchSelectButton,"select"],[switchRestoreButton,"restore"],[switchRemoveButton,"remove"]]){
    btn.className="tool-btn";btn.onclick=()=>{
      boardMouseMode=boardMouseMode===m?null:m;
      mode="normal";
      if(boardMouseMode)openMechanismGroupInspector();
      syncUI();
    };
  }
  switchClearButton.className="tool-btn";
  switchClearButton.onclick=()=>{Board.clearSelection();showToast("已清空所选机关");syncUI();};
  switchMouseRow.append(switchSelectButton,switchRestoreButton,switchRemoveButton,switchClearButton);
  const beltDirectionRow=document.createElement("div");beltDirectionRow.id="selectedBeltDirections";
  beltDirectionRow.style.cssText="display:flex;flex-wrap:wrap;gap:5px;";
  const beltDirectionHint=document.createElement("small");beltDirectionHint.style.cssText="width:100%;color:#d7c7a3";
  beltDirectionRow.append(beltDirectionHint);
  const beltDirectionButtons=[];
  for(const [direction,label] of [["N","统一向上 ↑"],["E","统一向右 →"],["S","统一向下 ↓"],["W","统一向左 ←"]]){
    const button=document.createElement("button");button.textContent=label;button.dataset.beltDirection=direction;
    button.onclick=()=>{const result=Board.setSelectedMechanismDirection(state,direction);showToast(result.reason,!result.ok);if(result.ok)saveProgress("机关批量转向");syncUI();};
    beltDirectionRow.append(button);beltDirectionButtons.push(button);
  }
  for(const [enabled,label] of [[false,"统一关闭"],[true,"统一开启"]]){
    const button=document.createElement("button");button.textContent=label;button.dataset.beltEnabled=String(enabled);
    button.onclick=()=>{const result=Board.setSelectedBeltsEnabled(state,enabled);showToast(result.reason,!result.ok);if(result.ok)saveProgress("动力地板批量开关");syncUI();};
    beltDirectionRow.append(button);beltDirectionButtons.push(button);
  }
  const beltSpeedHint=document.createElement("small");beltSpeedHint.style.cssText="width:100%;color:#d7c7a3";
  beltSpeedHint.textContent="速度档位 · 正常可逆行，快速阻挡逆行";
  beltDirectionRow.append(beltSpeedHint);
  for(const [speed,label] of [["normal","正常速度"],["fast","快速"]]){
    const button=document.createElement("button");button.textContent=label;button.dataset.beltSpeed=speed;
    button.onclick=()=>{const result=Sim.setToyConveyorsSpeed(state,Board.selectedDevices(state).filter(d=>d.kind==="belt"),speed);showToast(result.reason,!result.ok);if(result.ok)saveProgress("动力地板调速");syncUI();};
    beltDirectionRow.append(button);beltDirectionButtons.push(button);
  }
  const switchButtons=[];
  for(let n=1;n<=9;n++){
    const btn=document.createElement("button");btn.className="tool-btn";
    btn.addEventListener("click",()=>{
      const operate=state.phase==="battle"||(!Board.selectionCount()&&boardMouseMode!=="remove");
      const res=operate?Board.request(state,n):boardMouseMode==="remove"?Board.remove(state,n):Board.assign(state,n);
      if(operate&&res.ok)noteSpikeLessonKey(n);
      if(!res.quiet)showToast(res.reason,!res.ok);
      if(res.ok&&!res.quiet)saveProgress(state.phase==="battle"?"机关拨杆操作":"机关组设置");
      syncUI();
    });
    switchRow.appendChild(btn);switchButtons.push(btn);
  }
  const switchCloseButton=document.createElement("button");switchCloseButton.className="tool-btn";switchCloseButton.textContent="退出机关编组";
  switchCloseButton.onclick=()=>{boardMouseMode=null;Board.clearSelection();selectedUnit=null;syncUI();};
  switchTools.append(switchHint,switchMouseRow,beltDirectionRow,switchRow,switchCloseButton);
  const switchHome=document.getElementById("archPanelTrap");
  switchHome.appendChild(switchTools);
  function openMechanismGroupInspector(){
    selectedFurnitureId=null;selectedUnit={kind:"mechanism_group",id:"group"};
    setBotTab("inspect");
  }

  const saveStatus=document.createElement("span");saveStatus.className="save-status";saveStatus.setAttribute("role","status");
  document.getElementById("btnLoadGame").after(saveStatus);
  const ctx = canvas.getContext("2d", { alpha: false });
  const unitActions=document.createElement("div");unitActions.className="unit-actions";
  const localHold=document.createElement("button");localHold.textContent="原地停止";
  const strategyButtons={};
  const strategyHelp=document.createElement("small");strategyHelp.className="strategy-help";
  for(const [key,label,help]of [["guard","原地驻守","不主动离开驻点，自动攻击射程内敌人"] ,["engage","主动迎敌","发现敌人或听到战斗声后接近，最多离驻点8格，无目标时归位"],["protect_boss","🛡 护卫 Aldren","沿道路前往 Aldren 身边，自动拦截 Aldren 附近的威胁；站位不合适仍可能被绕开"],["free","自由行动","自主游走；发现附近敌人后持续追击，战后继续活动"],["patrol","设置巡逻","点击两个地面位置设置往返路线；只追击路线附近 2 格的敌人"]]){
    const btn=document.createElement("button");btn.textContent=label;btn.title=help;strategyButtons[key]=btn;
    btn.onclick=()=>{
      if(!selectedUnit)return;
      if(key==="patrol"){
        if(mode==="command_patrol"){mode="normal";patrolDraft=[];patrolOwner=null;}
        else{mode="command_patrol";patrolDraft=[];patrolOwner=selectedUnit.id;showToast("点击巡逻起点，再点击终点；再点设置巡逻可取消");}
      }else{const r=Sim.issueMonsterOrder(state,selectedUnit.id,key);mode="normal";patrolDraft=[];showToast(r.ok?help:r.reason,!r.ok);}
      syncUI();
    };unitActions.append(btn);
  }
  const gargoyleButton=document.createElement("button");
  gargoyleButton.title="石翼能挡正面射来的箭矢：0.4秒展开，持续1.8秒，最多挡3发；冷却9秒。展开时无法开火。";
  gargoyleButton.onclick=()=>{
    const m=selectedUnit?.kind==="monster"&&state.monsters.find(x=>x.id===selectedUnit.id);
    if(!m)return;
    const tactical=m.gargoyleTactic==="cover"?"shoot":"cover";
    const res=Sim.setGargoyleTactic(state,m.id,tactical);
    showToast(res.ok?(tactical==="cover"?"已设置石翼防御；见到来弹才自动展开":"已恢复正常连弩射击"):res.reason,!res.ok);
    syncUI();
  };
  const localRepair=document.createElement("button");localRepair.textContent="修复此魔偶";
  const localRepairAll=document.createElement("button");localRepairAll.textContent="修复所有魔偶";
  function monsterRepairLabel(q,all=false){
    if(!q.ok){
      if(q.reason==="没有可修复的魔偶")return "暂无可修复魔偶";
      if(q.reason==="魔偶正在出征"||q.reason==="请等派遣结束")return "派遣中，暂不可修复";
      if(q.reason.startsWith("需要 "))return `金币不足 · ${q.cost}金`;
      return q.reason||"暂不可修复";
    }
    return `${all?"修复所有魔偶":"修复此魔偶"} · ${q.cost}金`;
  }
  const repairAllQuotes=new WeakMap(),repairAllPressQuotes=new WeakMap();
  function syncRepairAllButton(button,quote=Sim.getHomeAllMonsterRepairQuote(state)){
    if(!button)return;
    const previous=repairAllQuotes.get(button);
    if(previous?.state!==state||!Sim.sameHomeAllMonsterRepairQuote(previous.quote,quote)){
      button.textContent=monsterRepairLabel(quote,true);
      button.title=quote.reason||`修复全部${quote.count}只魔偶${button.id==="btnIntermRepairAll"?"（含其他页）":""}`;
      repairAllQuotes.set(button,{state,quote});
    }
    if(button.disabled===quote.ok)button.disabled=!quote.ok;
  }
  function repairAllDolls(event){
    const button=event.currentTarget;
    // Preserve the price visible at pointer-down even if a refresh occurs
    // while the player is holding the button. Keyboard activation uses the rendered quote.
    const presented=(event.detail>0&&repairAllPressQuotes.get(button))||repairAllQuotes.get(button);
    repairAllPressQuotes.delete(button);
    const r=Sim.repairAllHomeMonsters(state,presented?.state===state?presented.quote:null);
    syncRepairAllButton(button);
    showToast(r.ok?`已修复${r.count}只魔偶 · ${r.cost}金`:r.reason,!r.ok);
    if(r.ok)saveProgress("全部修复魔偶");syncUI();
  }
  function bindRepairAllButton(button){
    if(!button)return;
    button.addEventListener("pointerdown",e=>{
      if(e.button===0&&!button.disabled)repairAllPressQuotes.set(button,repairAllQuotes.get(button));
    });
    button.addEventListener("pointercancel",()=>repairAllPressQuotes.delete(button));
    button.addEventListener("click",repairAllDolls);
  }
  bindRepairAllButton(localRepairAll);
  localRepair.addEventListener("click",()=>{if(!selectedUnit)return;const r=Sim.repairHomeMonster(state,selectedUnit.id);showToast(r.ok?`已修满各部件 · ${r.cost}金`:r.reason,!r.ok);if(r.ok)saveProgress("修复魔偶");syncUI();});
  const localCancel=document.createElement("button");localCancel.textContent="取消选择";
  const localStore=document.createElement('button');localStore.textContent='回待命区';
  localStore.onclick=()=>{if(!selectedUnit)return;const r=Sim.storeHomeMonsters(state,[selectedUnit.id]);showToast(r.ok?'正在前往待命区':r.reason,!r.ok);if(r.ok)saveProgress('魔偶回库');syncUI();};
  const localDrop=document.createElement("button");localDrop.textContent="📦 查看携带物 / 选择丢弃";
  localDrop.title="打开携带物清单，按物品逐件丢弃；不会自动丢最重的";
  const cargoPanel=document.createElement("div");cargoPanel.className="golem-cargo-panel";cargoPanel.hidden=true;
  const cargoSummary=document.createElement("small");cargoSummary.className="golem-cargo-summary";
  const cargoRows=document.createElement("div");cargoRows.className="golem-cargo-rows";
  cargoPanel.append(cargoSummary,cargoRows);
  localDrop.onclick=()=>{
    if(selectedUnit?.kind!=="monster")return;
    cargoPanel.hidden=!cargoPanel.hidden;
    cargoRows.dataset.signature="";
    syncGolemCargoList(state.monsters.find(m=>m.id===selectedUnit.id));
  };
  function syncGolemCargoList(m){
    const owner=m?.id||"";
    if(cargoPanel.dataset.owner!==owner){
      cargoPanel.dataset.owner=owner;cargoPanel.hidden=true;cargoRows.dataset.signature="";
    }
    const items=Sim.listGolemCargo(m);
    localDrop.disabled=!m||!items.length||!["prep","battle"].includes(state.phase);
    localDrop.textContent=items.length?"📦 携带物 "+items.length+"件 · "+(cargoPanel.hidden?"查看 / 丢弃":"收起"):"📦 无携带物";
    if(!items.length){cargoPanel.hidden=true;cargoRows.dataset.signature="";cargoRows.replaceChildren();return;}
    if(cargoPanel.hidden)return;
    cargoSummary.textContent="载重 "+Sim.cargoLoad(m)+"/"+Sim.cargoCapacity(m)+" · 点击对应物品旁的「丢弃」，直接放在脚边";
    const signature=owner+"|"+items.map(it=>[it.uid,it.name,it.hp,it.weight].join(":")).join("|");
    if(cargoRows.dataset.signature===signature)return;
    cargoRows.dataset.signature=signature;cargoRows.replaceChildren();
    for(const it of items){
      const row=document.createElement("div");row.className="golem-cargo-row";
      const detail=document.createElement("span");detail.className="golem-cargo-detail";
      const name=document.createElement("b");name.textContent=it.name;
      const info=document.createElement("small");info.textContent=it.type+" · 重量 "+it.weight+(it.hp!=null?" · 耐久 "+it.hp+(it.maxHp?"/"+it.maxHp:""):"");
      detail.append(name,info);
      const btn=document.createElement("button");btn.className="danger";btn.textContent="丢弃";btn.title="将「"+it.name+"」放到脚边";
      btn.disabled=!it.uid;btn.onclick=()=>{
        if(selectedUnit?.kind!=="monster"||selectedUnit.id!==m.id)return;
        const result=Sim.dropGolemCargo(state,m.id,it.uid);
        showToast(result.reason,!result.ok);
        if(result.ok)saveProgress("主动丢弃指定携带物");
        cargoRows.dataset.signature="";syncUI();
      };
      row.append(detail,btn);cargoRows.appendChild(row);
    }
  }
  const localReturn=document.createElement("button");localReturn.textContent="📦 运回储藏室";
  localReturn.title="携带物不会在战斗结束时自动入库；只有魔偶进入储藏室才会归还";
  localReturn.onclick=()=>{if(selectedUnit?.kind!=="monster")return;const r=Sim.requestGolemCargoReturn(state,selectedUnit.id);showToast(r.reason,!r.ok);if(r.ok)saveProgress("魔偶送货指令");syncUI();};
  localHold.addEventListener("click",()=>{document.getElementById("btnUnitHold").click();});
  localCancel.addEventListener("click",()=>{selectedUnit=null;mode="normal";syncUI();});
  // Commands belong to the inspector dock, not over the tactical viewport.
  unitActions.append(localHold,localDrop,cargoPanel,localReturn,localRepair,localRepairAll,gargoyleButton,localCancel,strategyHelp);
  document.getElementById("panelInspect").after(unitActions);
  const heroInspector=window.HeroInspector.create(document.getElementById("panelInspect"));
  const compactInspector=window.UnitInspector.create({
    getState:()=>state,getSelected:()=>selectedUnit,
    refresh:()=>syncUI(),notify:(message,bad)=>showToast(message,bad),save:message=>saveProgress(message),
    aim:(...args)=>beginDirectedAim(...args),focus:beginFocusTarget,actions:unitActions,guards:strategyButtons,
    detonate:document.getElementById("btnUnitDetonate"),gargoyle:gargoyleButton
  });


  const benchCanvas = document.getElementById("benchPreview");
  const benchCtx = benchCanvas.getContext("2d");
  const leverCanvas = document.getElementById("leverCanvas");
  const leverCtx = leverCanvas.getContext("2d");
  const iconHeadCtx = document.getElementById("iconHead").getContext("2d");
  const iconBodyCtx = document.getElementById("iconBody").getContext("2d");
  const iconLegCtx = document.getElementById("iconLeg").getContext("2d");
  const raidCanvas = document.getElementById("raidCanvas");
  const raidCtx = raidCanvas.getContext("2d");
  const endingCanvas = document.getElementById("endingCanvas");
  const endingCtx = endingCanvas.getContext("2d");
  const aldrenStatueImage = new Image();
  aldrenStatueImage.src = "./assets/aldren-statue.png?v=20261126-cartoon-cutout";
  const intermModal = document.getElementById("intermissionModal");
  const intermissionRepairAll=document.getElementById("btnIntermRepairAll");
  bindRepairAllButton(intermissionRepairAll);
  function syncIntermissionRepairAll(){syncRepairAllButton(intermissionRepairAll);}
  let intermView = "dispatch";
  let intermMonPage = 0;
  let wasIntermission = false;
  const tutorialsOffKey = "abyss-assembler.tutorials-off";
  let tutorialsDisabled = false;
  try { tutorialsDisabled = localStorage.getItem(tutorialsOffKey) === "1"; } catch {}
  window.AbyssTutorialsDisabled = () => tutorialsDisabled;
  function syncTutorialToggleLabel() {
    const btn = document.getElementById("btnToggleTutorials");
    if (!btn) return;
    btn.textContent = tutorialsDisabled
      ? tr("📖 教程：关闭", "📖 Tutorials: Off")
      : tr("📖 教程：开启", "📖 Tutorials: On");
    btn.title = tr("开启或关闭全部新手教程提示", "Turn all tutorial prompts on or off");
    btn.setAttribute("aria-pressed", String(!tutorialsDisabled));
  }
  function setTutorialsDisabled(off, quiet = false) {
    tutorialsDisabled = Boolean(off);
    try { localStorage.setItem(tutorialsOffKey, tutorialsDisabled ? "1" : "0"); } catch {}
    if (tutorialsDisabled) {
      const sb = document.getElementById("spinGuideBanner"); if (sb) sb.hidden = true;
      const ab = document.getElementById("assemblyGuideBanner"); if (ab) ab.hidden = true;
      const dt = document.getElementById("intermDispatchTutorial"); if (dt) dt.hidden = true;
      if (state) state.homeSalvageLessonPending = null;
    }
    syncTutorialToggleLabel();
    if (!quiet) {
      showToast(tutorialsDisabled
        ? tr("已关闭全部教程（可在菜单中重新开启）", "All tutorials turned off (re-enable anytime in Menu)")
        : tr("已重新开启新手教程", "Tutorials turned back on"));
    }
    if (typeof syncUI === "function") syncUI();
  }
  document.getElementById("btnToggleTutorials")?.addEventListener("click", () => setTutorialsDisabled(!tutorialsDisabled));

  const dispatchTutorialKey = "abyss-assembler.dispatch-tutorial-ack";
  let dispatchTutorialAcknowledged = false;
  try { dispatchTutorialAcknowledged = localStorage.getItem(dispatchTutorialKey) === "1"; } catch {}
  document.getElementById("intermDispatchTutorialAck")?.addEventListener("click", () => {
    dispatchTutorialAcknowledged = true;
    try { localStorage.setItem(dispatchTutorialKey, "1"); } catch {}
    document.getElementById("intermDispatchTutorial").hidden = true;
  });
  function bindQuickGuide(bannerId, closeId, storageKey) {
    const banner = document.getElementById(bannerId);
    const closeBtn = document.getElementById(closeId);
    if (!banner) return;
    let ack = tutorialsDisabled;
    try { ack = ack || localStorage.getItem(storageKey) === "1"; } catch {}
    if (ack) banner.hidden = true;
    closeBtn?.addEventListener("click", () => {
      banner.hidden = true;
      try { localStorage.setItem(storageKey, "1"); } catch {}
    });
  }
  bindQuickGuide("spinGuideBanner", "spinGuideClose", "abyss-assembler.spin-guide-ack");
  const elementChartModal = document.getElementById("elementChartModal");
  document.getElementById("btnElementChart")?.addEventListener("click", () => {
    if (!elementChartModal) return;
    elementChartModal.classList.add("open");
    document.getElementById("homeTrapsGroup")?.removeAttribute("open");
  });
  document.getElementById("btnCloseElementChart")?.addEventListener("click", () => {
    elementChartModal?.classList.remove("open");
  });
  elementChartModal?.addEventListener("click", (e) => {
    if (e.target === elementChartModal) elementChartModal.classList.remove("open");
  });
  function syncReturnHomeButton() {
    const button=document.getElementById("btnNextStage");
    const pending=state.raid?.status==="running";
    const gathering=pending&&state.raid.groupGather;
    const waiting=pending&&!gathering;
    button.hidden=intermView==="shop";
    button.disabled=button.hidden||Boolean(waiting);
    button.textContent=waiting?"派遣尚未结束":gathering?"▶ 收取奖励并回家":"▶ 回家修整";
  }
  function setIntermView(view) {
    intermView = view === "shop" ? "shop" : "dispatch";
    intermModal.dataset.intermView = intermView;
    const dispatchPanel = intermModal.querySelector('[data-interm-panel="dispatch"]');
    const shopPanel = intermModal.querySelector('[data-interm-panel="shop"]');
    if (dispatchPanel) dispatchPanel.hidden = intermView !== "dispatch";
    if (shopPanel) shopPanel.hidden = intermView !== "shop";
    const shopBtn = document.getElementById("btnIntermShop");
    if (shopBtn) {
      shopBtn.setAttribute("aria-pressed", String(intermView === "shop"));
      const badge = document.getElementById("intermShopBadge");
      shopBtn.firstChild.textContent = intermView === "shop" ? "← 返回关间 " : "去购物 ";
      if (badge && intermView === "shop") badge.hidden = true;
    }
    if(state.phase==="intermission"){
      syncReturnHomeButton();
      if(intermView==="dispatch")syncIntermissionRepairAll();
    }
  }
  const confrontationModal = document.getElementById("confrontationModal");
  const endingModal = document.getElementById("endingModal");
  const introOverlay = document.getElementById("introOverlay");
  const introCanvas = document.getElementById("introCanvas");
  const introCtx = introCanvas.getContext("2d");
  let introTime = 0;
  let introAutoAdvance = true;
  const spinModal = document.getElementById("spinModal");
  const spinCloseupCanvas = document.getElementById("spinCloseupCanvas");
  const spinCloseupCtx = spinCloseupCanvas.getContext("2d");
  let lastSpinResult = null;
  const toastEl = document.getElementById("canvasToast");
  function seatedVisual(seat) {
    if(seat?.status!=="sitting")return null;
    const side=(state.map.homeFurniture||[]).some(f=>f.id===seat.chairId&&f.facing==="west");
    return {x:seat.x+(side?21:0),y:seat.y+(side?12:14),facing:side?-1:seat.facing||1,westSeat:side};
  }
  function bathRestVisual(state){
    if(state.bossRest?.kind!=='bath'||state.bossRest.phase!=='resting')return null;
    const b=Sim.getHomeBathGeometry(state);return b?{x:b.ownerX,y:b.ownerY}:null;
  }
  function bedRestVisual(state) {
    if(!state.homeLevel || state.bossRest?.phase!=="resting" || state.bossRest.kind==="bath") return null;
    const {c,r,w,facing}=DMap.getHomeBed(state.map);
    if(facing==="west")return {x:(c+w*.43)*DMap.TILE,y:r*DMap.TILE+95,bedDirection:1};
    if(facing==="east")return {x:(c+w*.57)*DMap.TILE,y:r*DMap.TILE+65,bedDirection:-1};
    return {x:(c+w/2)*DMap.TILE,y:r*DMap.TILE+81};
  }
  function drawRestingBlanket(g,bedPos) {
    g.save();
    g.fillStyle="#5a2642";g.strokeStyle="#c3a16f";g.lineWidth=4;
    if(bedPos.bedDirection){
      const west=bedPos.bedDirection===1;
      g.beginPath();g.roundRect(bedPos.x-(west?60:22),bedPos.y-32,82,64,9);g.fill();g.stroke();
      g.fillStyle="rgba(224,188,121,.75)";g.fillRect(bedPos.x+(west?13:-17),bedPos.y-24,4,48);
    }else{
      g.beginPath();g.roundRect(bedPos.x-51,bedPos.y+3,102,56,11);g.fill();g.stroke();
      g.fillStyle="rgba(224,188,121,.75)";g.fillRect(bedPos.x-39,bedPos.y+12,78,4);
    }
    g.fillStyle="#ffe6a7";g.font="bold 17px sans-serif";g.textAlign="center";
    const labelX=bedPos.x+(bedPos.bedDirection?58*bedPos.bedDirection:30),labelY=bedPos.y-(bedPos.bedDirection?37:78);
    g.fillText((globalThis.GameI18n?.text || (text=>text))("Z"),labelX,labelY);g.font="bold 13px sans-serif";
    g.fillText((globalThis.GameI18n?.text || (text=>text))("z"),labelX+13,labelY-15);
    g.restore();
  }
  function drawChairForeground(ctx, pos) {
    ctx.save();
    ctx.fillStyle = "#bb9564"; ctx.strokeStyle = "#5d4334";ctx.lineWidth = 2;
    ctx.beginPath();ctx.roundRect(pos.x - 22,pos.y + 3,44,9,3);ctx.fill();ctx.stroke();
    ctx.restore();
  }


  function drawSeatRouteFinish(g,seat,color) {
    if(!seat || !Number.isFinite(seat.x) || !Number.isFinite(seat.y))return;
    // Distinguish the final seating animation from the walkable route.
    g.save();g.strokeStyle=color;g.lineWidth=2.6;g.setLineDash([2,5]);
    g.beginPath();g.moveTo(seat.standX,seat.standY);g.lineTo(seat.x,seat.y);g.stroke();
    g.setLineDash([]);g.fillStyle="rgba(255,216,133,.18)";
    g.beginPath();g.arc(seat.x,seat.y,17,0,Math.PI*2);g.fill();g.stroke();
    g.fillStyle=color;g.font="bold 14px Microsoft YaHei,sans-serif";g.textAlign="center";
    g.fillText((globalThis.GameI18n?.text || (text=>text))("坐"),seat.x,seat.y+5);g.restore();
  }
  let lastCamHintZoomPct = -1;
  function syncCamHint(){
    const pct = Math.round(cam.zoom * 100);
    if(pct === lastCamHintZoomPct) return;
    lastCamHintZoomPct = pct;
    const el = document.getElementById("camHint");
    if(el) el.textContent = `${tr("缩放","Zoom")} ${pct}%`;
  }
  function resizeWorldCanvas() {
    cachedCanvasRect = null;
    const rect = canvasWrap.getBoundingClientRect();
    if (rect.width < 100 || rect.height < 100) return;
    const nw = Math.round(rect.width);
    const nh = Math.round(rect.height);
    if (nw === LOGICAL_W && nh === LOGICAL_H) return;
    LOGICAL_W = nw;
    LOGICAL_H = nh;
    setupDPR(canvas, LOGICAL_W, LOGICAL_H);
    if (!userZoomed) fitCameraOverview();
    else clampCamera();
  }

  function showToast(text, isWarn = false) {
    if (isWarn && Sfx.error) Sfx.error();
    toastEl.textContent = text;
    toastEl.classList.toggle("warn", Boolean(isWarn));
    toastEl.classList.add("show");
    toastTimer = 2.4;
  }

  function setupDPR(cvs, w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cvs.width = Math.round(w * dpr);
    cvs.height = Math.round(h * dpr);
    const c = cvs.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return c;
  }

  function clampCamera() {
    const hudPad = state.homeLevel && LOGICAL_W > 860;
    const minZoom = hudPad
      ? Math.min((LOGICAL_W - 60) / worldWidth(), (LOGICAL_H - 170) / worldHeight())
      : Math.min((LOGICAL_W - 4) / worldWidth(), (LOGICAL_H - 4) / worldHeight());
    cam.zoom = Math.max(minZoom, Math.min(1.5, cam.zoom));
    const halfW=LOGICAL_W/(2*cam.zoom),halfH=LOGICAL_H/(2*cam.zoom);
    const padL = hudPad ? 110 / cam.zoom : 0;
    const padR = hudPad ? (document.querySelector(".shell.inspector-open") ? 360 : 110) / cam.zoom : 0;
    const padT = hudPad ? 190 / cam.zoom : 0;
    const padB = hudPad ? 110 / cam.zoom : 0;
    const minX = halfW - padL, maxX = worldWidth() - halfW + padR;
    const minY = halfH - padT, maxY = worldHeight() - halfH + padB;
    cam.x = minX >= maxX ? (minX + maxX) * 0.5 : Math.max(minX, Math.min(maxX, cam.x));
    cam.y = minY >= maxY ? (minY + maxY) * 0.5 : Math.max(minY, Math.min(maxY, cam.y));
  }

  function fitCameraOverview() {
    const hudPad = state.homeLevel && LOGICAL_W > 860;
    cam.zoom = hudPad
      ? Math.min((LOGICAL_W - 60) / worldWidth(), (LOGICAL_H - 170) / worldHeight())
      : Math.min((LOGICAL_W - 4) / worldWidth(), (LOGICAL_H - 4) / worldHeight());
    cam.x = worldWidth() * 0.5;
    cam.y = worldHeight() * 0.5 - (hudPad ? 22 / cam.zoom : 0);
    clampCamera();
  }

  function fitTacticalCamera() {
    if(state.homeLevel){
      cam.x=9*DMap.TILE;cam.y=8*DMap.TILE;
      cam.zoom=Math.min(.8,(LOGICAL_W-12)/(19*DMap.TILE),(LOGICAL_H-12)/(15*DMap.TILE));
      userZoomed=true;clampCamera();return;
    }
    // Frame the active Wave-1 Core comfortably so corridors and monsters remain legible.
    const coreW = 19.5 * DMap.TILE;
    const coreH = 11.5 * DMap.TILE;
    cam.x = 9.8 * DMap.TILE;
    cam.y = 5.6 * DMap.TILE;
    cam.zoom = Math.min(0.9, (LOGICAL_W - 16) / coreW, (LOGICAL_H - 16) / coreH);
    userZoomed = true;
    clampCamera();
  }

  function focusActionCamera() {
    const runner = state.heroes.find(h => h.active && h.retreating);
    const target = runner || state.heroes.find(h => h.active && h.hp > 0) || state.monsters[0];
    if (target) { cam.x = target.x; cam.y = target.y; }
    else { cam.x = worldWidth() * 0.5; cam.y = worldHeight() * 0.5; }
    cam.zoom = 0.92;
    clampCamera();
  }

  let cachedCanvasRect = null;
  function invalidateCanvasRect() { cachedCanvasRect = null; }
  window.addEventListener("scroll", invalidateCanvasRect, { passive: true });
  function canvasToLogical(evt) {
    const rect = cachedCanvasRect || (cachedCanvasRect = canvas.getBoundingClientRect());
    return {
      lx: (evt.clientX - rect.left) * (LOGICAL_W / rect.width),
      ly: (evt.clientY - rect.top) * (LOGICAL_H / rect.height)
    };
  }

  function logicalToWorld(lx, ly) {
    return {
      wx: cam.x + (lx - LOGICAL_W * 0.5) / cam.zoom,
      wy: cam.y + (ly - LOGICAL_H * 0.5) / cam.zoom
    };
  }

  // Shared target for the demolition preview and click; reuse existing removal APIs.
  function demolitionTarget(wx,wy){
    if(state.phase!=="prep")return {ok:false,reason:"仅在战前准备期可拆除"};
    const {c,r}=DMap.worldToCell(wx,wy),cell=DMap.getCell(state.map,c,r);
    if(!cell)return {ok:false,reason:"超出地图范围"};
    const sameCell=o=>{const q=DMap.worldToCell(o.x,o.y);return q.c===c&&q.r===r;};
    const target=(run,label,reason)=>({ok:!reason,run,label:label||"🔨 拆除并回收材料",reason});
    const mimic=(state.chests||[]).find(ch=>ch.mimicTrapId&&Math.hypot(ch.x-wx,ch.y-wy)<32);
    const trap=(mimic&&state.traps.find(t=>t.id===mimic.mimicTrapId))||
      state.traps.find(t=>sameCell(t)&&!Sim.isPitBottomSpike(state,t))||state.traps.find(sameCell);
    if(trap)return target(()=>Sim.dismantleTrap(state,trap.id),tr("拆除机关","Remove mechanism"),trap.ceilingRailId?"请先从吊轨释放宝箱怪":null);
    const piston=(state.toyPistons||[]).find(p=>p.c===c&&p.r===r);
    if(piston)return target(()=>Sim.editToyMechanism(state,"piston",piston.id,"remove"),tr("拆除活塞","Remove piston"));
    const stone=(state.boulders||[]).find(b=>b.toy&&!b.sourceTrapId&&b.life>0&&Math.hypot(b.x-wx,b.y-wy)<=b.radius);
    if(stone)return target(()=>Sim.editToyMechanism(state,"stone",stone.id,"remove"),tr("回收圆石","Recover boulder"),stone.ceilingRailId?"请先从吊轨释放圆石":null);
    const mirror=(state.reflectors||[]).find(m=>m.hp>0&&Math.hypot(m.x-wx,m.y-wy)<=32);
    if(mirror)return target(()=>Sim.reflectorControl(state,mirror.id,"remove"),tr("拆除反射镜","Remove reflector"),mirror.ceilingRailId?"请先从吊轨释放反射镜":null);
    const gen=(state.generators||[]).find(g=>g.hp>0&&g.c===c&&g.r===r);
    if(gen)return target(()=>Sim.placeGeneratorAt(state,gen.x,gen.y),tr("拆除发电机","Remove generator"));
    if(cell.conveyor)return target(()=>Sim.editToyMechanism(state,"belt",c+","+r,"remove"),tr("拆除动力地板","Remove powered floor"));
    const door=state.gates.find(d=>!d.demolished&&wx>=d.x&&wx<d.x+d.w&&wy>=d.y&&wy<d.y+d.h);
    if(door){
      if(door.frontDoor)return target(()=>Sim.demolishFrontDoor(state));
      if(door.builtDoor)return target(()=>Sim.controlHomeDoor(state,door.id,"remove"));
      if(door.group==="A"||door.group==="B")return target(()=>Sim.placeGateAt(state,door.group,wx,wy));
    }
    const chest=(state.chests||[]).find(ch=>ch.looted&&!ch.mimicTrapId&&Math.hypot(ch.x-wx,ch.y-wy)<32);
    if(chest)return target(()=>Sim.dismantleOpenedChest(state,chest.id),tr("拆除空宝箱","Remove empty chest"));
    const wallSite=Sim.inspectWallSite(state,wx,wy,"demolish");
    if(wallSite.ok)return target(()=>Sim.toggleWallAt(state,wx,wy,"demolish"),wallSite.action==="forgotten"?"取消原址重建":wallSite.action==="furniture"?"拆除家具并回收材料":null);
    const rail=Sim.railAt(state,c,r);
    if(rail)return target(()=>Sim.removeCeilingRail(state,rail.id),tr("拆除整条吊轨","Remove entire ceiling rail"),rail.loads.length?"只能拆除空载吊轨":null);
    return {ok:false,reason:cell.wall||cell.furnitureId?wallSite.reason:tr("请点击要拆除的建筑或机关","Click a structure or mechanism to remove")};
  }

  let structureMoveSource=null;
  function structureRepairTarget(wx,wy){
    const actor=pickVisibleActor(wx,wy,{boss:false,livingOnly:true});
    if(actor?.kind==="monster"&&Sim.getHomeMonsterRepairQuote(state,actor.id).eligible)return ()=>Sim.repairHomeMonster(state,actor.id);
    const p=Sim.machinePosition(state);
    if(p&&!state.machineCarrierId&&(state.machineDropped?Math.abs(wx-p.x)<=42&&Math.abs(wy-p.y)<=80:window.EstateProps.hitsMachine(state.map,wx,wy)))
      return ()=>Sim.repair777Machine(state,"gold");
    const {c,r}=DMap.worldToCell(wx,wy),t=DMap.getCell(state.map,c,r);
    const tr=state.traps.find(a=>{const q=DMap.worldToCell(a.x,a.y);return q.c===c&&q.r===r;});
    if(tr)return ()=>Sim.repairTrap(state,tr.id);
    if(t?.furnitureId)return ()=>Sim.rebuildHomeFurniture(state,t.furnitureId);
    const ruined=(state.map.homeFurniture||[]).find(f=>!f.removed&&f.type!=="empty_chest"&&f.hp<f.maxHp&&c>=f.c&&c<f.c+f.w&&r>=f.r&&r<f.r+f.h);
    if(ruined)return ()=>Sim.rebuildHomeFurniture(state,ruined.id);
    const d=state.frontDoor;
    if(d&&!d.demolished&&wx>=d.x&&wx<d.x+d.w&&wy>=d.y&&wy<d.y+d.h)return ()=>Sim.repairFrontDoor(state);
    const door=state.gates.find(a=>a.builtDoor&&wx>=a.x&&wx<a.x+a.w&&wy>=a.y&&wy<a.y+a.h);
    if(door)return ()=>Sim.controlHomeDoor(state,door.id,"repair");
    if(t?.playerBuilt||t?.destroyedWall)return ()=>Sim.repairAllHomeWalls(state,{c,r});
    return null;
  }
  function repairAreaBounds(a,b){
    const T=DMap.TILE,first=DMap.worldToCell(a.x,a.y),last=DMap.worldToCell(b.x,b.y);
    const c0=Math.max(0,Math.min(first.c,last.c)),r0=Math.max(0,Math.min(first.r,last.r));
    const c1=Math.min(state.map.cols-1,Math.max(first.c,last.c)),r1=Math.min(state.map.rows-1,Math.max(first.r,last.r));
    return {c0,r0,c1,r1,x:c0*T,y:r0*T,w:Math.max(0,c1-c0+1)*T,h:Math.max(0,r1-r0+1)*T};
  }
  function repairAreaTargets(a,b){
    const box=repairAreaBounds(a,b),T=DMap.TILE,targets=[];
    const inside=(x,y)=>x>=box.x&&x<box.x+box.w&&y>=box.y&&y<box.y+box.h;
    const overlaps=(x,y,w,h)=>x<box.x+box.w&&x+w>box.x&&y<box.y+box.h&&y+h>box.y;
    const add=(x,y,run)=>targets.push({x,y,run});
    if(!box.w||!box.h)return targets;
    const p=Sim.machinePosition(state);
    if(p&&!state.machineCarrierId&&state.machineHp>0&&Sim.get777RepairCost(state).missing>0){
      // The machine's painted footprint can span several tiles. Repair it once.
      let hit=inside(p.x,p.y);
      if(!hit)for(let r=box.r0;r<=box.r1&&!hit;r++)for(let c=box.c0;c<=box.c1&&!hit;c++){
        const q=DMap.cellToWorld(c,r);
        hit=state.machineDropped?Math.abs(q.x-p.x)<=42&&Math.abs(q.y-p.y)<=80:window.EstateProps.hitsMachine(state.map,q.x,q.y);
      }
      if(hit)add(p.x,p.y,()=>Sim.repair777Machine(state,"gold"));
    }
    for(const t of state.traps)if(inside(t.x,t.y)&&Sim.trapRepairCost(t)!==null)add(t.x,t.y,()=>Sim.repairTrap(state,t.id));
    for(const f of state.map.homeFurniture||[])if(!f.removed&&f.type!=="empty_chest"&&f.hp<f.maxHp&&overlaps(f.c*T,f.r*T,f.w*T,f.h*T))
      add(f.c*T,f.r*T,()=>Sim.rebuildHomeFurniture(state,f.id));
    const front=state.gates.find(d=>d.frontDoor)||state.frontDoor;
    if(front&&!front.demolished&&front.hp<front.maxHp&&overlaps(front.x,front.y,front.w,front.h))
      add(front.x,front.y,()=>Sim.repairFrontDoor(state));
    for(const d of state.gates)if(d.builtDoor&&d.hp<d.maxHp&&overlaps(d.x,d.y,d.w,d.h))
      add(d.x,d.y,()=>Sim.controlHomeDoor(state,d.id,"repair"));
    for(let r=box.r0;r<=box.r1;r++)for(let c=box.c0;c<=box.c1;c++){
      const t=DMap.getCell(state.map,c,r);
      if(t&&(t.wall&&t.playerBuilt&&!t.furnitureId&&t.wallHp<t.maxWallHp||!t.wall&&t.destroyedWall))
        add(c*T,r*T,()=>Sim.repairAllHomeWalls(state,{c,r}));
    }
    for(const m of state.monsters){
      const p=seatedVisual(m.seat)||m;
      if(inside(p.x,p.y)&&Sim.getHomeMonsterRepairQuote(state,m).eligible)add(p.x,p.y,()=>Sim.repairHomeMonster(state,m.id));
    }
    // Consistent top-to-bottom, left-to-right order regardless of drag direction.
    return targets.sort((a,b)=>a.y-b.y||a.x-b.x);
  }
  function applyRepairGesture(start,end,batch){
    if(state.phase!=="prep")return;
    const beforeGold=state.gold,beforeBricks=state.bricks||0;
    const single=batch?null:structureRepairTarget(end.x,end.y);
    const targets=batch?repairAreaTargets(start,end):single?[{run:single}]:[];
    let repaired=0,skipped=0,reason="";
    for(const t of targets){
      const out=t.run();
      if(out.ok)repaired++;else{skipped++;reason=out.reason||reason;}
    }
    const gold=beforeGold-state.gold,bricks=beforeBricks-(state.bricks||0);
    if(repaired)saveProgress("修复设施及魔偶");
    if(repaired){
      showToast(tr(`已修复 ${repaired} 个目标 · ${gold}金 / ${bricks}建材${skipped?` · 跳过 ${skipped} 个`:""}`,
        `Repaired ${repaired} ${repaired===1?"target":"targets"} · ${gold}g / ${bricks} materials${skipped?` · ${skipped} skipped`:""}`));
    }else showToast(reason||tr("范围内没有需要修理的目标","No damaged repair targets in this area"),true);
    syncUI();
  }
  function isBuilderMode(m) {
    return m === "move_structure" || m === "repair_structure" || m === "demolish" || m === "build_wall" || m === "build_barricade" || m === "build_gate_a" || m === "build_gate_b" || m === "build_door_h" || m === "build_door_v" || m === "build_slope" || m === "build_generator" || m === "build_facility" || m === "move_chest" || ["build_toy_stone","build_toy_piston","build_toy_belt","build_reflector"].includes(m);
  }
  function clearCombatConstructionTool(){
    if(state.phase!=="battle")return;
    // A key/button may have selected a tool before battle started. Clear its
    // pending two-click rectangle/drag as soon as combat is underway;
    // actual construction APIs also reject such commands themselves.
    const suspended=isBuilderMode(mode)||[
      "build_room","build_road","build_warehouse","erase_warehouse",
      "place_trap","deploy"
    ].includes(mode);
    if(!suspended&&!aimingBoulder)return;
    mode="normal";warehouseDraft=null;selectedChestId=null;wallDraft=null;repairDraft=null;structureMoveSource=null;
    aimingBoulder=false;boulderAnchor=null;
  }


  function drawMimicJaw(g,p){
    const finite=(v,f=0)=>Number.isFinite(v)?v:f;
    const open=Math.max(0,Math.min(1,finite(p.open))),lift=25*open,lunge=Math.max(0,Math.min(1,finite(p.lunge)));
    g.save();
    try{
    g.translate(finite(p.dx)*lunge*14,finite(p.dy)*lunge*14);
    g.scale(1+.12*lunge,1-.08*lunge);
    const spent=p.spent&&!p.bite;
    if(p.active){
      g.fillStyle="#74533e";g.strokeStyle="#191b24";g.lineWidth=2;
      for(const side of [-1,1])for(const y of [-3,10]){g.beginPath();g.moveTo(side*16,y);g.lineTo(side*29,y+7);g.lineTo(side*30,y+13);g.lineTo(side*21,y+13);g.lineTo(side*12,y+4);g.closePath();g.fill();g.stroke();}
    }
    g.strokeStyle="#151824";g.lineWidth=2.8;
    // The dark opening is between two wooden jaws, not a separate creature.
    g.fillStyle="#24171c";g.beginPath();g.roundRect(-21,-6-lift,42,18+lift,4);g.fill();g.stroke();
    if(open>.05){
      g.fillStyle="#75343c";g.beginPath();g.ellipse(0,5-lift*.25,13,4+lift*.12,0,0,Math.PI*2);g.fill();
    }
    g.fillStyle=spent?"#4f4036":"#935722";g.beginPath();g.roundRect(-22,0,44,15,4);g.fill();g.stroke();
    g.fillStyle=spent?"#746354":"#e0ac4d";g.fillRect(-20,1,40,4);
    const lidY=-6-lift;
    g.fillStyle=spent?"#625044":"#b87433";g.beginPath();g.roundRect(-22,lidY-10,44,13,4);g.fill();g.stroke();
    g.fillStyle=spent?"#746354":"#ffd859";g.fillRect(-20,lidY-1,40,5);
    if(open>.06||p.bite){
      g.fillStyle=spent?"#baab93":"#f5e3bd";
      for(let i=0;i<5;i++){
        const x=-17+i*8.5;
        g.beginPath();g.moveTo(x-3,lidY+3);g.lineTo(x,lidY+3+Math.min(8,lift*.42));g.lineTo(x+3,lidY+3);g.closePath();g.fill();
        g.beginPath();g.moveTo(x-3,1);g.lineTo(x,-Math.min(6,lift*.32));g.lineTo(x+3,1);g.closePath();g.fill();
      }
    }
    if(p.active){for(const x of [-11,11]){g.fillStyle="#ffcf70";g.beginPath();g.ellipse(x,lidY-5,4,3,0,0,Math.PI*2);g.fill();g.fillStyle="#30202a";g.fillRect(x-1,lidY-7,2,4);}}
    }finally{g.restore();}
  }
  // Top-down floor inset. Each of nine openings has its own steel point.
  // The short travel is visual only: collision/damage switch instantly.
  const spikeDrawPose=new WeakMap();
  function drawFloorSpikes(g,tr,T,broken,unpowered,isSel){
    const raised=Sim.spikeIsLive(state,tr)&&!broken&&!unpowered;
    const target=raised?1:0;
    let pose=spikeDrawPose.get(tr);
    if(!pose){pose={from:target,to:target,at:animTime};spikeDrawPose.set(tr,pose);}
    const current=()=>pose.from+(pose.to-pose.from)*Math.min(1,Math.max(0,(animTime-pose.at)/.09));
    if(pose.to!==target){pose.from=current();pose.to=target;pose.at=animTime;}
    const rise=current();
    const size=T-16,half=size/2;
    g.save();g.translate(tr.x,tr.y);
    g.fillStyle="#343840";g.fillRect(-half,-half,size,size);
    g.strokeStyle="#20242c";g.lineWidth=2;g.strokeRect(-half,-half,size,size);
    g.strokeStyle="#74777b";g.lineWidth=1.5;g.beginPath();g.moveTo(-half+2,half-2);g.lineTo(-half+2,-half+2);g.lineTo(half-2,-half+2);g.stroke();
    const isWet=(state.wetZones||[]).some(w=>w.life>0&&Math.hypot(tr.x-w.x,tr.y-w.y)<=w.radius+12);
    // Recessed square collars and dark round sockets, in the same plane as the floor.
    for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
      const x=col*23,y=row*23;
      g.fillStyle="#62666b";g.fillRect(x-8,y-8,16,16);
      g.fillStyle=isWet?"#1d3d4f":"#23262e";g.beginPath();g.arc(x,y,6.8,0,Math.PI*2);g.fill();
      if(isWet){
        g.fillStyle="rgba(54,162,205,0.55)";g.beginPath();g.arc(x,y,5.6,0,Math.PI*2);g.fill();
        g.strokeStyle="rgba(186,240,255,0.55)";g.lineWidth=1;g.beginPath();g.arc(x,y,4.1,-2.4,-0.7);g.stroke();
      }
      g.strokeStyle="#11151c";g.lineWidth=1.5;g.beginPath();g.arc(x,y,6.8,0,Math.PI*2);g.stroke();
      if(rise>.01){
        // Faceted point seen from above, with a short projected height and
        // contact shadow anchored to its own opening, not a horizontal row of teeth.
        const tipX=x-2*rise,tipY=y-10*rise;
        g.fillStyle="rgba(0,0,0,.26)";g.beginPath();g.ellipse(x+4*rise,y+2*rise,7,4,0,0,Math.PI*2);g.fill();
        const base=6.3;
        for(const [ax,ay,bx,by,color] of [[-base,0,0,-base,"#d3d9de"],[0,-base,base,0,"#8f9ba8"],[base,0,0,base,"#556474"],[0,base,-base,0,"#aab6c0"]]){
          g.fillStyle=color;g.beginPath();g.moveTo(x+ax,y+ay);g.lineTo(x+bx,y+by);g.lineTo(tipX,tipY);g.closePath();g.fill();
        }
        g.strokeStyle="#e7edf0";g.lineWidth=.8;g.beginPath();g.moveTo(x-base,y);g.lineTo(tipX,tipY);g.stroke();
      }
    }
    if(broken){g.strokeStyle="#a66e58";g.lineWidth=2;g.beginPath();g.moveTo(-half+8,-half+12);g.lineTo(-6,-4);g.lineTo(7,5);g.lineTo(half-8,half-12);g.stroke();}
    if(unpowered&&!broken){g.fillStyle="#d6a067";g.beginPath();g.arc(half-5,-half+5,3,0,Math.PI*2);g.fill();}
    if(isSel){g.strokeStyle="#ffd859";g.lineWidth=2.5/cam.zoom;g.strokeRect(-T/2+3,-T/2+3,T-6,T-6);}
    g.restore();
  }
  // A flush two-leaf hatch. The long hinges stay at the left/right rim;
  // the free edges descend into the shaft, never over neighboring tiles.
  const pitDrawPose=new WeakMap();
  function pitTargetOpenness(tr){
    if(!tr)return 0;
    if(tr.pitStage==="open")return 1;
    const climbing=a=>{
      const pit=a?.pitState;
      if(!pit||pit.id!==tr.id||pit.phase!=="climb")return false;
      const p=1-Math.max(0,(pit.remaining||0))/.95;
      return p<0.72;
    };
    if((state.heroes||[]).some(h=>h.active&&!h.ko&&!h.escaped&&h.hp>0&&climbing(h)))return 1;
    if((state.monsters||[]).some(m=>m.bodyHp>0&&!m.awayOnRaid&&climbing(m)))return 1;
    if(state.prepScout&&climbing(state.prepScout))return 1;
    return 0;
  }
  function pitOpenness(tr){
    if(!tr)return 0;
    const target=pitTargetOpenness(tr);
    const pose=pitDrawPose.get(tr);
    if(!pose)return target;
    return pose.from+(pose.to-pose.from)*Math.min(1,Math.max(0,(animTime-pose.at)/.12));
  }
  function pitOpeningMetrics(pit, T = DMap.TILE){
    const tr=(state.traps||[]).find(t=>t.id===pit.id);
    const f=pitOpenness(tr);
    const R=T/2-9;
    const leafW=(R-1.5)*Math.cos(f*Math.PI/2)+2*f;
    const gapHalf=Math.max(0,R-leafW);
    return {tr,f,R,gapHalf,open:f>.08&&gapHalf>2};
  }
  function drawFloorPit(g,tr,T,broken,unpowered,isSel){
    const windup=tr.pitStage==="windup";
    const target=pitTargetOpenness(tr);
    let pose=pitDrawPose.get(tr);
    if(!pose){pose={from:target,to:target,at:animTime};pitDrawPose.set(tr,pose);}
    const current=()=>pose.from+(pose.to-pose.from)*Math.min(1,Math.max(0,(animTime-pose.at)/.12));
    if(pose.to!==target){pose.from=current();pose.to=target;pose.at=animTime;}
    const f=current(),floor=Sim.pitFloor(state,tr),outer=T/2-3,R=outer-6,B=R-11;
    const poly=(points,color,edge=null,width=1)=>{g.fillStyle=color;g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);g.closePath();g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke();}};
    g.save();g.translate(tr.x,tr.y);g.beginPath();g.rect(-T/2,-T/2,T,T);g.clip();
    // Low-profile stone/iron rim, inset flush with the surrounding floor.
    g.fillStyle="#2c2b2e";g.fillRect(-outer,-outer,outer*2,outer*2);
    g.strokeStyle="#202026";g.lineWidth=2;g.strokeRect(-outer,-outer,outer*2,outer*2);
    g.strokeStyle="#8b8172";g.lineWidth=1.5;g.beginPath();g.moveTo(-outer+2,outer-2);g.lineTo(-outer+2,-outer+2);g.lineTo(outer-2,-outer+2);g.stroke();
    g.fillStyle="#17171e";g.fillRect(-R,-R,R*2,R*2);
    if(f>.001){
      // Four inward-sloping shaft walls, with a recessed floor. Everything
      // below the rim is clipped to the square opening.
      g.save();g.beginPath();g.rect(-R,-R,R*2,R*2);g.clip();
      poly([[-R,-R],[R,-R],[B,-B],[-B,-B]],"#3e3b40");
      poly([[-R,-R],[-B,-B],[-B,B],[-R,R]],"#38353a");
      poly([[R,-R],[R,R],[B,B],[B,-B]],"#242329");
      poly([[-R,R],[-B,B],[B,B],[R,R]],"#211f26");
      g.strokeStyle="#26252b";g.lineWidth=1.5;
      for(let i=-1;i<=1;i++){let a=i*R*.55,b=i*B*.55;g.beginPath();g.moveTo(a,-R);g.lineTo(b,-B);g.moveTo(a,R);g.lineTo(b,B);g.stroke();}
      g.fillStyle=floor==="lava"?"#a93617":"#242229";g.fillRect(-B,-B,B*2,B*2);
      if(floor==="plain"||floor==="spikes"){
        g.strokeStyle="#34323a";g.lineWidth=1;g.beginPath();g.moveTo(-B,0);g.lineTo(B,0);g.moveTo(0,-B);g.lineTo(0,B);g.stroke();
      }
      if(floor==="lava"){
        g.save();g.beginPath();g.rect(-B,-B,B*2,B*2);g.clip();
        for(let i=0;i<3;i++){
          const y=-B+9+i*B*.72;g.strokeStyle=i===1?"#ffca5c":"#ef7130";g.lineWidth=i===1?3:2;
          g.beginPath();g.moveTo(-B,y);for(let x=-B+6;x<=B+6;x+=6)g.lineTo(x,y+Math.sin(x*.13+animTime*2+i)*3);g.stroke();
        }g.restore();
      }
      // The physical spikes remain legible under charged water.
      const drawPitSpikes=(wet=false)=>{
        for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
          const x=col*B*.65,y=row*B*.65;
          poly([[x-5,y],[x,y-5],[x-1,y-10]],wet?"#b9d9e3":"#d3d9de");
          poly([[x,y-5],[x+5,y],[x-1,y-10]],wet?"#7896ac":"#8f9ba8");
          poly([[x+5,y],[x,y+5],[x-1,y-10]],wet?"#426578":"#556474");
          poly([[x,y+5],[x-5,y],[x-1,y-10]],wet?"#8baebc":"#aab6c0");
        }
      };
      const fluid=tr.bottomFluid;
      if(fluid?.cooled>0){
        g.fillStyle="#343840";g.fillRect(-B,-B,B*2,B*2);
        for(let i=0;i<8;i++){
          const x=(Math.sin(i*17.3)*.5+.5)*B*2-B,y=(Math.cos(i*8.9)*.5+.5)*B*2-B;
          g.strokeStyle=i%2?"#51535c":"#262932";g.lineWidth=1.5;
          g.beginPath();g.moveTo(x-6,y+3);g.lineTo(x,y-2);g.lineTo(x+5,y+3);g.stroke();
        }
        g.strokeStyle="rgba(245,119,52,"+(0.16+.34*(1-fluid.cooled/8))+")";g.lineWidth=1.8;
        g.beginPath();g.moveTo(-B,-B*.2);g.lineTo(-B*.3,-4);g.lineTo(1,5);g.lineTo(B*.52,0);g.lineTo(B,B*.4);g.stroke();
      }
      if(floor==="spikes"&&!tr.waterFilled)drawPitSpikes();
      if(fluid?.ice>0){
        const fade=fluid.freezeAt==null?1:Math.min(1,Math.max(0,(state.time-fluid.freezeAt)/.45));
        g.save();g.globalAlpha*=.45+.55*fade;
        const grad=g.createLinearGradient(-B,-B,B,B);grad.addColorStop(0,"#c4ecf2");grad.addColorStop(.42,"#72bad1");grad.addColorStop(1,"#426d8c");
        g.fillStyle=grad;g.fillRect(-B,-B,B*2,B*2);
        for(let i=0;i<5;i++){
          const x=-B+i*B*.48,y=B*.65*Math.sin(i*2.4);
          g.strokeStyle=i%2?"rgba(218,248,255,.6)":"rgba(47,94,126,.55)";g.lineWidth=1.2;
          g.beginPath();g.moveTo(x,-B);g.lineTo(x+B*.22,y);g.lineTo(x+B*.5,B);g.stroke();
          g.beginPath();g.moveTo(x+B*.22,y);g.lineTo(x-B*.13,y+B*.15);g.stroke();
        }
        g.strokeStyle="#b0e2ed";g.lineWidth=1;g.strokeRect(-B+1,-B+1,B*2-2,B*2-2);
        if(fluid.charge>0){
          g.save();g.beginPath();g.rect(-B,-B,2*B,2*B);g.clip();
          window.CombatVFX?.iceCurrent(g,0,0,B*2,{electricTime:fluid.charge,electricPower:1},electricAnimTime,tr.x*.11+tr.y*.07);
          g.restore();
        }
        g.restore();
      }
      if(tr.waterFilled&&floor!=="lava"){
        const wr=B+5;
        g.fillStyle=floor==="spikes"?"rgba(36,128,176,0.36)":"rgba(36,128,176,0.54)";g.fillRect(-wr,-wr,wr*2,wr*2);
        g.fillStyle="rgba(145,228,252,0.16)";
        const sh=Math.sin(animTime*2.1)*4;
        g.fillRect(-wr+3,-wr*0.5+sh,wr*2-6,5);
        for(let k=0;k<2;k++){
          const rp=(animTime*0.95+k*0.5)%1;
          g.strokeStyle=`rgba(192,244,255,${((1-rp)*0.55).toFixed(2)})`;g.lineWidth=1.2;
          g.beginPath();g.ellipse((k-0.5)*10,(k-0.5)*6,4+rp*14,3+rp*10,0,0,Math.PI*2);g.stroke();
        }
        g.strokeStyle="rgba(176,238,255,0.52)";g.lineWidth=1.4;g.strokeRect(-wr+1,-wr+1,wr*2-2,wr*2-2);
        if(fluid?.charge>0){
          g.save();g.beginPath();g.rect(-B,-B,2*B,2*B);g.clip();
          const frame=Math.floor(electricAnimTime*12);
          for(let j=0;j<(floor==="spikes"?2:3);j++){
            const short=floor==="spikes",span=short?B*.95:2*B-6;
            const startX=short?-B+4+(j===1?B*.75:0):-B+3;
            const centerY=short?(j===0?-.28:.38)*B:0;
            let x=startX,y=centerY+Math.sin(frame*2.7+j*3.1)*B*(short?.12:.68);
            g.beginPath();g.moveTo(x,y);
            for(let i=1;i<=7;i++){x=startX+i*span/7;y=centerY+Math.sin(i*7.1+j*4.7+frame*1.9)*B*(short?.14:.66);g.lineTo(x,y);}
            g.strokeStyle="rgba(72,179,245,.40)";g.lineWidth=short?2.5:4;g.stroke();
            g.strokeStyle="#c8f4ff";g.lineWidth=short?1:1.25;g.stroke();
          }
          g.restore();
        }
        if(floor==="spikes")drawPitSpikes(true);
      }
      g.restore();
    }
    // Perspective foreshortening: a leaf becomes narrower as it rotates
    // DOWN about its hinge. Its tip remains between the hinge and the center.
    const w=(R-1.5)*Math.cos(f*Math.PI/2)+2*f,inset=7*f;
    for(const side of [-1,1]){
      const hinge=side*R,tip=side*(R-w);
      poly([[hinge,-R+1],[tip,-R+1+inset],[tip,R-1-inset],[hinge,R-1]],f>.8?"#423c39":"#625a50","#29272b",1.5);
      if(w>9){
        const mid=hinge+(tip-hinge)*.43;
        g.strokeStyle="#81776a";g.lineWidth=1.4;g.beginPath();g.moveTo(hinge+side*-2,-R+4);g.lineTo(tip,-R+4+inset);g.stroke();
        g.strokeStyle="#49433e";g.lineWidth=1.5;g.beginPath();g.moveTo(mid,-R+5+inset*.4);g.lineTo(mid,R-5-inset*.4);g.stroke();
        // Two narrow reinforcement straps stay attached to the actual leaf.
        for(const y of [-R*.48,R*.48]){g.strokeStyle="#39383b";g.lineWidth=3;g.beginPath();g.moveTo(hinge-side*3,y);g.lineTo(tip+side*2,y*(1-inset/R));g.stroke();}
      }
      // Hinge barrels aligned with the vertical rotation axis, not the top rim.
      for(const y of [-R*.57,R*.57]){g.fillStyle="#867b69";g.fillRect(hinge-2.5,y-7,5,14);g.strokeStyle="#302c2c";g.lineWidth=1;g.strokeRect(hinge-2.5,y-7,5,14);}
    }
    if(f<.02){g.strokeStyle="#29272b";g.lineWidth=2;g.beginPath();g.moveTo(0,-R+1);g.lineTo(0,R-1);g.stroke();}
    for(const x of [-outer+3,outer-3])for(const y of [-outer+3,outer-3]){g.fillStyle="#aaa092";g.beginPath();g.arc(x,y,1.8,0,Math.PI*2);g.fill();}
    if(windup&&!broken&&!unpowered){
      // Brief latch movement, with the lid still closed until it can fall.
      g.fillStyle="#cf9b57";g.fillRect(-3,-R+2,6,3);
    }
    if(broken){g.strokeStyle="#a66e58";g.lineWidth=2;g.beginPath();g.moveTo(-R+6,-R+8);g.lineTo(-9,-4);g.lineTo(7,7);g.lineTo(R-6,R-10);g.stroke();}
    if(unpowered&&!broken){g.fillStyle="#d6a067";g.beginPath();g.arc(outer-7,-outer+7,3,0,Math.PI*2);g.fill();}
    if(isSel){g.strokeStyle="#ffd859";g.lineWidth=2.5/cam.zoom;g.strokeRect(-T/2+3,-T/2+3,T-6,T-6);}
    g.restore();
  }
  // Shared with the sheep in the good ending: same partial lavender oval,
  // two orbiting lights and travelling eye ripples, scaled to the actor.
  function drawJanusHalo(g,x,y,rx,ry,t){
    g.save();g.globalAlpha=.72;g.strokeStyle="#c5b9f4";g.lineWidth=2;
    g.beginPath();g.ellipse(x,y,rx,ry,0,.35,5.6);g.stroke();
    g.fillStyle="#f1e4ff";
    for(let i=0;i<2;i++){const a=t*.8+i*Math.PI;g.beginPath();g.ellipse(x+Math.cos(a)*rx,y+Math.sin(a)*ry,2.2,2.2,0,0,Math.PI*2);g.fill();}
    g.restore();
  }
  function drawJanusRipples(g,sx,sy,tx,ty,t,count=3){
    const dx=tx-sx,dy=ty-sy,angle=Math.atan2(dy,dx);
    g.save();g.strokeStyle="rgba(190,174,246,.64)";g.lineWidth=1.5;
    for(let i=0;i<count;i++){const p=(t*.65+i/count)%1;g.beginPath();g.arc(sx+dx*p,sy+dy*p,2+p*3,angle-.9,angle+1.1);g.stroke();}
    g.restore();
  }
  function janusVisualLift(h,t){
    if(h.pitState||h.ko||(h.petrifiedUntil||0)>t)return 0;
    if(h.janusDreadRate>0&&h.janusDreadRate<1){
      const p=Math.min(1,Math.max(0,(t-(h.janusLiftAt??t))/.18));
      return (23+2*Math.sin(t*3))*p*(2-p);
    }
    return 23*Math.max(0,1-Math.pow(Math.max(0,t-(h.janusLandAt??-100))/.16,2));
  }
  // Static layers stay at viewport resolution. A small overscan only when
  // the camera can pan avoids repainting the entire map for each mouse pixel.
  const decorLayers=new Map(),tileAppearanceSnapshots=new Map(),monsterSpriteCache=new Map();
  let decorWetMap=null,heavyWetView=false;
  let lastWheelZoomAt = -1e9;
  let zoomAnim = null;
  let decorRebuiltThisFrame = false;
  function decorViewport(name){
    const map=state.map,sx=canvas.width/LOGICAL_W,sy=canvas.height/LOGICAL_H;
    const T=DMap.TILE,worldPad=state.homeLevel?T*5:T*2;
    const worldOx=-worldPad,worldOy=-worldPad;
    const worldW=map.cols*T+worldPad*2,worldH=map.rows*T+worldPad*2;
    const bakedZoom=Math.min(0.72,3072/(worldW*sx),2240/(worldH*sy));
    const fullW=Math.max(1,Math.ceil(worldW*bakedZoom*sx)),fullH=Math.max(1,Math.ceil(worldH*bakedZoom*sy));
    const activelyZooming=performance.now()-lastWheelZoomAt<200;
    const activelyDragging=Boolean(dragging&&dragMoved);
    const layer=decorLayers.get(name);
    // Home manor maps stay on a single high-res world-space surface across the
    // full zoom range so wheel zoom and camera drag never stall on offscreen rebuilds.
    const useFullWorld=Boolean(state.homeLevel);
    if(useFullWorld){
      const reusable=Boolean(layer&&layer.fullWorld&&layer.map===map&&layer.bakedZoom===bakedZoom&&layer.sx===sx&&layer.sy===sy&&layer.fullW===fullW&&layer.fullH===fullH);
      return {map,sx,sy,fullWorld:true,bakedZoom,worldOx,worldOy,worldW,worldH,fullW,fullH,margin:0,padX:0,padY:0,cx:map.cols*T*.5,cy:map.rows*T*.5,zoom:cam.zoom,layer,reusable};
    }
    const canPan=worldWidth()*cam.zoom>LOGICAL_W+8||worldHeight()*cam.zoom>LOGICAL_H+8;
    const wetCount=state.wetZones?.length||0;
    if(decorWetMap!==map){decorWetMap=map;heavyWetView=wetCount>=32;}
    else if(wetCount>=32)heavyWetView=true;
    else if(wetCount<=20)heavyWetView=false;
    const maxPadX=Math.max(24,Math.floor((4096-canvas.width)/(2*Math.max(1,sx))));
    const maxPadY=Math.max(24,Math.floor((4096-canvas.height)/(2*Math.max(1,sy))));
    const margin=canPan?Math.min(320,maxPadX,maxPadY,Math.round(Math.max(LOGICAL_W,LOGICAL_H)*0.25)):0;
    const padX=Math.ceil(margin*sx),padY=Math.ceil(margin*sy);
    const sameSurface=Boolean(layer&&!layer.fullWorld&&layer.map===map&&layer.width===canvas.width&&layer.height===canvas.height&&layer.padX===padX&&layer.padY===padY);
    const withinPad=sameSurface&&
      Math.abs(layer.cx-cam.x)*cam.zoom*sx<=Math.max(0,padX-2)&&
      Math.abs(layer.cy-cam.y)*cam.zoom*sy<=Math.max(0,padY-2);
    const reusable=sameSurface&&((layer.zoom===cam.zoom&&withinPad)||(activelyZooming&&Math.abs(layer.zoom-cam.zoom)/Math.max(0.1,layer.zoom)<0.6));
    return {map,sx,sy,fullWorld:false,margin,padX,padY,cx:reusable?layer.cx:cam.x,cy:reusable?layer.cy:cam.y,zoom:reusable?layer.zoom:cam.zoom,layer,reusable};
  }
  function drawCachedWorldDecor(g,name,key,paint,view=decorViewport(name),partial=null){
    const {map,sx,sy,margin,padX,padY,cx,cy,zoom}=view;
    let layer=view.layer;
    if(view.fullWorld){
      const bz=view.bakedZoom;
      const needsRebuild=!view.reusable||layer.key!==key;
      const canDefer=Boolean(layer&&layer.fullWorld&&layer.map===map&&layer.surface&&(performance.now()-lastWheelZoomAt<200||(dragging&&dragMoved)||decorRebuiltThisFrame));
      if(needsRebuild&&!canDefer){
        decorRebuiltThisFrame=true;
        const surface=layer?.surface||document.createElement('canvas');
        if(surface.width!==view.fullW)surface.width=view.fullW;
        if(surface.height!==view.fullH)surface.height=view.fullH;
        const p=surface.getContext('2d');
        // Repaint only the affected pixels of a compatible world backdrop.
        // Neighbours contribute cliffs, mortar, shadows and floor contact art.
        const dirty=partial?.snapshot.dirty,T=DMap.TILE;
        const patch=dirty&&view.reusable&&layer.globalKey===partial.globalKey;
        const c0=patch?dirty.c0-2:0,r0=patch?dirty.r0-2:0,c1=patch?dirty.c1+2:0,r1=patch?dirty.r1+2:0;
        const px0=Math.max(0,Math.floor((c0*T-view.worldOx)*bz*sx)),py0=Math.max(0,Math.floor((r0*T-view.worldOy)*bz*sy));
        const px1=Math.min(view.fullW,Math.ceil((c1*T-view.worldOx)*bz*sx)),py1=Math.min(view.fullH,Math.ceil((r1*T-view.worldOy)*bz*sy));
        const patchW=px1-px0,patchH=py1-py0;
        const local=patch&&patchW>0&&patchH>0&&patchW*patchH<view.fullW*view.fullH*.4;
        p.setTransform(1,0,0,1,0,0);
        if(local){
          p.save();p.beginPath();p.rect(px0,py0,patchW,patchH);p.clip();
          p.clearRect(px0,py0,patchW,patchH);
        }else p.clearRect(0,0,view.fullW,view.fullH);
        p.setTransform(bz*sx,0,0,bz*sy,-view.worldOx*bz*sx,-view.worldOy*bz*sy);
        // Include extra source tiles outside the clipped patch so overlapping
        // faces and shadows at its edges retain their original draw order.
        paint(p,0,view,local?{c0:Math.max(0,c0-2),r0:Math.max(0,r0-2),c1:Math.min(map.cols,c1+2),r1:Math.min(map.rows,r1+2)}:null);
        if(local)p.restore();
        if(partial)partial.snapshot.dirty=null;
        layer={map,key,globalKey:partial?.globalKey,surface,fullWorld:true,bakedZoom:bz,sx,sy,fullW:view.fullW,fullH:view.fullH,worldOx:view.worldOx,worldOy:view.worldOy};
        decorLayers.set(name,layer);
      }
      const viewW=LOGICAL_W/zoom,viewH=LOGICAL_H/zoom;
      const leftW=cam.x-viewW*.5,topW=cam.y-viewH*.5;
      const srcX=(leftW-layer.worldOx)*layer.bakedZoom*sx,srcY=(topW-layer.worldOy)*layer.bakedZoom*sy;
      const srcW=viewW*layer.bakedZoom*sx,srcH=viewH*layer.bakedZoom*sy;
      const sx0=Math.max(0,srcX),sy0=Math.max(0,srcY);
      const sx1=Math.min(layer.surface.width,srcX+srcW),sy1=Math.min(layer.surface.height,srcY+srcH);
      if(sx1>sx0&&sy1>sy0){
        const dx=(sx0-srcX)*(canvas.width/srcW),dy=(sy0-srcY)*(canvas.height/srcH);
        const dw=(sx1-sx0)*(canvas.width/srcW),dh=(sy1-sy0)*(canvas.height/srcH);
        g.save();g.setTransform(1,0,0,1,0,0);
        g.drawImage(layer.surface,sx0,sy0,sx1-sx0,sy1-sy0,dx,dy,dw,dh);
        g.restore();
      }
      return;
    }
    if(!view.reusable||layer.key!==key){
      const surface=layer?.surface||document.createElement('canvas');
      const w=canvas.width+padX*2,h=canvas.height+padY*2;
      if(surface.width!==w)surface.width=w;
      if(surface.height!==h)surface.height=h;
      const p=surface.getContext('2d');
      p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,w,h);
      p.setTransform(sx,0,0,sy,0,0);
      p.translate(LOGICAL_W*.5+padX/sx,LOGICAL_H*.5+padY/sy);p.scale(cam.zoom,cam.zoom);p.translate(-cam.x,-cam.y);
      paint(p,margin+2,view);
      layer={map,key,surface,fullWorld:false,cx:cam.x,cy:cam.y,zoom:cam.zoom,width:canvas.width,height:canvas.height,padX,padY};decorLayers.set(name,layer);
    }
    g.save();g.setTransform(1,0,0,1,0,0);
    if(layer.zoom===cam.zoom){
      const srcX=Math.max(0,Math.min(layer.surface.width-canvas.width,Math.round(padX-(layer.cx-cam.x)*cam.zoom*sx)));
      const srcY=Math.max(0,Math.min(layer.surface.height-canvas.height,Math.round(padY-(layer.cy-cam.y)*cam.zoom*sy)));
      g.drawImage(layer.surface,srcX,srcY,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
    }else{
      const scale=cam.zoom/layer.zoom;
      const srcW=canvas.width/scale,srcH=canvas.height/scale;
      const srcX=padX+canvas.width*0.5+(cam.x-layer.cx)*layer.zoom*sx-srcW*0.5;
      const srcY=padY+canvas.height*0.5+(cam.y-layer.cy)*layer.zoom*sy-srcH*0.5;
      const sx0=Math.max(0,srcX),sy0=Math.max(0,srcY);
      const sx1=Math.min(layer.surface.width,srcX+srcW),sy1=Math.min(layer.surface.height,srcY+srcH);
      if(sx1>sx0&&sy1>sy0){
        const dx=(sx0-srcX)*scale,dy=(sy0-srcY)*scale;
        const dw=(sx1-sx0)*scale,dh=(sy1-sy0)*scale;
        g.drawImage(layer.surface,sx0,sy0,sx1-sx0,sy1-sy0,dx,dy,dw,dh);
      }
    }
    g.restore();
  }
  function renderTileBounds(map,cx,cy,zoom,extra=0){
    const T=DMap.TILE,hw=(LOGICAL_W/2+extra)/zoom+T*2,hh=(LOGICAL_H/2+extra)/zoom+T*2;
    return {c0:Math.max(0,Math.floor((cx-hw)/T-.5)+1),c1:Math.min(map.cols,Math.ceil((cx+hw)/T-.5)),
      r0:Math.max(0,Math.floor((cy-hh)/T-.5)+1),r1:Math.min(map.rows,Math.ceil((cy+hh)/T-.5))};
  }
  // Exact primitive comparison (no hash collisions or per-frame giant strings).
  // Direct tile edits and timed frost/bridge changes still invalidate immediately.
  function tileAppearanceRevision(name,map,bounds,write,trackDirty=false){
    let snapshot=tileAppearanceSnapshots.get(name);
    if(!snapshot||snapshot.map!==map){snapshot={map,values:[],revision:0,dirty:null};tileAppearanceSnapshots.set(name,snapshot);}
    const values=snapshot.values;let i=0,changed=false,tileChanged=false;
    const take=v=>{if(values[i]!==v){values[i]=v;changed=tileChanged=true;}i++;};
    take(bounds.c0);take(bounds.c1);take(bounds.r0);take(bounds.r1);
    for(let r=bounds.r0;r<bounds.r1;r++)for(let c=bounds.c0;c<bounds.c1;c++){
      tileChanged=false;write(map.tiles[r][c],c,r,take);
      if(trackDirty&&tileChanged){
        // Accumulate until the surface is actually painted, including edits
        // during camera movement or a frame when another cache is rebuilding.
        const d=snapshot.dirty;
        if(d){d.c0=Math.min(d.c0,c);d.r0=Math.min(d.r0,r);d.c1=Math.max(d.c1,c+1);d.r1=Math.max(d.r1,r+1);}
        else snapshot.dirty={c0:c,r0:r,c1:c+1,r1:r+1};
      }
    }
    if(values.length!==i){values.length=i;changed=true;}
    if(changed)snapshot.revision++;
    return trackDirty?snapshot:snapshot.revision;
  }  // Lab-only world-aligned cache. Neighbor padding captures geometry that
  // crosses a chunk edge, while the local signature ignores unrelated HP changes.
  const worldChunkLayers=new Map();
  function drawStaticChunks(g,name,signature,paint,globalKey=''){
    const map=state.map,T=DMap.TILE,n=6,span=n*T;
    const px=Math.max(1,Math.round(span*canvas.width/LOGICAL_W*cam.zoom));
    const py=Math.max(1,Math.round(span*canvas.height/LOGICAL_H*cam.zoom));
    const stamp=[px,py,globalKey].join('|');let layer=worldChunkLayers.get(name);
    if(!layer||layer.map!==map||layer.stamp!==stamp){layer={map,stamp,tiles:new Map()};worldChunkLayers.set(name,layer);}
    const left=cam.x-LOGICAL_W/(2*cam.zoom),right=cam.x+LOGICAL_W/(2*cam.zoom);
    const top=cam.y-LOGICAL_H/(2*cam.zoom),bottom=cam.y+LOGICAL_H/(2*cam.zoom);
    const loX=Math.max(-1,Math.floor(left/span)),hiX=Math.min(Math.floor((map.cols*T+T)/span),Math.floor(right/span));
    const loY=Math.max(-1,Math.floor(top/span)),hiY=Math.min(Math.floor((map.rows*T+T)/span),Math.floor(bottom/span));
    const pad=2;
    for(let cy=loY;cy<=hiY;cy++)for(let cx=loX;cx<=hiX;cx++){
      const x=cx*span,y=cy*span,bounds={c0:Math.max(0,cx*n-2),r0:Math.max(0,cy*n-2),c1:Math.min(map.cols,(cx+1)*n+2),r1:Math.min(map.rows,(cy+1)*n+2)};
      const values=[];
      for(let r=bounds.r0;r<bounds.r1;r++)for(let c=bounds.c0;c<bounds.c1;c++)values.push(signature(map.tiles[r][c],c,r));
      const key=values.join(';'),id=cx+','+cy;let cached=layer.tiles.get(id);
      if(!cached||cached.key!==key){
        const surface=cached?.surface||document.createElement('canvas');
        surface.width=px+pad*2;surface.height=py+pad*2;const p=surface.getContext('2d');
        p.setTransform(px/span,0,0,py/span,pad-x*px/span,pad-y*py/span);
        paint(p,bounds);cached={key,surface};
      }
      layer.tiles.delete(id);layer.tiles.set(id,cached);
      g.drawImage(cached.surface,pad,pad,px,py,x,y,span,span);
    }
    while(layer.tiles.size>80)layer.tiles.delete(layer.tiles.keys().next().value);
  }
  let outerRockPattern = null;
  function getOuterRockPattern(g) {
    if (outerRockPattern) return outerRockPattern;
    const S = 384;
    const c = document.createElement("canvas");
    c.width = S; c.height = S;
    const p = c.getContext("2d");
    p.fillStyle = "#141926";
    p.fillRect(0, 0, S, S);
    // Organic faceted cavern rock slabs (irregular polygons, zero brick-grid lines)
    const poly = (pts, fill, stroke, hi) => {
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        p.beginPath();
        pts.forEach(([x, y], i) => i ? p.lineTo(x + ox, y + oy) : p.moveTo(x + ox, y + oy));
        p.closePath();
        p.fillStyle = fill; p.fill();
        if (stroke) { p.strokeStyle = stroke; p.lineWidth = 2.2; p.stroke(); }
        if (hi) {
          p.beginPath();
          p.moveTo(pts[0][0] + ox, pts[0][1] + oy);
          p.lineTo(pts[1][0] + ox, pts[1][1] + oy);
          if (pts[2]) p.lineTo(pts[2][0] + ox, pts[2][1] + oy);
          p.strokeStyle = hi; p.lineWidth = 1.6; p.stroke();
        }
      }
    };
    const rocks = [
      [[18,22],[92,8],[146,48],[118,112],[42,102],[8,62]],
      [[156,14],[248,6],[296,58],[254,118],[168,104],[138,54]],
      [[298,18],[376,28],[392,98],[334,132],[276,84]],
      [[12,126],[88,114],[138,168],[108,236],[32,222],[4,174]],
      [[148,118],[236,128],[274,186],[226,248],[146,232],[122,174]],
      [[276,138],[358,124],[396,188],[354,254],[272,238],[254,184]],
      [[24,248],[114,242],[152,296],[122,366],[36,356],[6,304]],
      [[158,256],[252,248],[296,304],[258,374],[164,362],[138,308]],
      [[296,262],[374,254],[404,318],[366,378],[288,366],[268,312]]
    ];
    const shades = ["#1a2133","#171d2d","#1d2538","#161c2b","#1c2335"];
    rocks.forEach((pts, i) => {
      poly(pts, shades[i % shades.length], "#0c101a", "rgba(155, 178, 222, 0.08)");
    });
    // Subtle mineral fissures & pebbles
    p.strokeStyle = "rgba(8, 10, 17, 0.65)";
    p.lineWidth = 1.5;
    p.beginPath();
    p.moveTo(48, 52); p.lineTo(78, 66); p.lineTo(94, 92);
    p.moveTo(208, 166); p.lineTo(234, 188); p.lineTo(216, 214);
    p.moveTo(318, 296); p.lineTo(348, 314); p.lineTo(336, 344);
    p.stroke();
    outerRockPattern = g.createPattern(c, "repeat");
    return outerRockPattern;
  }

  function drawOuterCavernSurround(g, map, T) {
    const W = map.cols * T, H = map.rows * T, pad = T * 8;
    const pat = getOuterRockPattern(g);
    g.save();
    g.fillStyle = pat || "#121724";
    // Fill 4 surrounding strips outside the playable map rectangle
    g.fillRect(-pad, -pad, W + pad * 2, pad);
    g.fillRect(-pad, H, W + pad * 2, pad);
    g.fillRect(-pad, 0, pad, H);
    g.fillRect(W, 0, pad, H);
    // Subtle dark cliff rim hugging the outer manor perimeter
    g.strokeStyle = "rgba(6, 8, 14, 0.72)";
    g.lineWidth = 10;
    g.strokeRect(-5, -5, W + 10, H + 10);
    g.strokeStyle = "rgba(110, 128, 166, 0.14)";
    g.lineWidth = 2;
    g.strokeRect(-1, -1, W + 2, H + 2);
    // Carved north entrance approach path above the manor front gate
    const fd = state.frontDoor;
    const gx = fd ? (fd.c + (fd.w || 2) * 0.5) * T : 3 * T;
    const pw = Math.max(2.4 * T, ((fd?.w || 2) + 0.6) * T);
    const px = gx - pw * 0.5;
    const pathLen = T * 4.5;
    const pathGrad = g.createLinearGradient(0, 0, 0, -pathLen);
    pathGrad.addColorStop(0, "#242b3d");
    pathGrad.addColorStop(0.55, "#1a2030");
    pathGrad.addColorStop(1, "rgba(18, 23, 36, 0)");
    g.fillStyle = pathGrad;
    g.fillRect(px, -pathLen, pw, pathLen);
    // Approach flagstones + flanking cliff walls
    g.strokeStyle = "rgba(12, 16, 26, 0.55)";
    g.lineWidth = 2;
    for (let i = 1; i <= 4; i++) {
      const yy = -i * T * 0.78;
      g.globalAlpha = Math.max(0.1, 0.75 - i * 0.16);
      g.beginPath();
      g.moveTo(px + 8, yy); g.lineTo(px + pw - 8, yy);
      g.stroke();
    }
    g.globalAlpha = 1;
    // Flanking stone gatepost pillars + warm faint torch glow
    for (const side of [-1, 1]) {
      const bx = gx + side * (pw * 0.5 + 10) - 12;
      g.fillStyle = "#2b3347";
      g.strokeStyle = "#0b0e17";
      g.lineWidth = 3;
      g.fillRect(bx, -36, 24, 34);
      g.strokeRect(bx, -36, 24, 34);
      const glow = g.createRadialGradient(bx + 12, -18, 2, bx + 12, -18, 48);
      glow.addColorStop(0, "rgba(255, 192, 96, 0.34)");
      glow.addColorStop(1, "rgba(255, 160, 64, 0)");
      g.fillStyle = glow;
      g.fillRect(bx - 36, -66, 96, 96);
    }
    g.restore();
  }

  function drawWorld() {
    decorRebuiltThisFrame = false;
    const g = ctx;
    const T = DMap.TILE;
    const map = state.map;
    const fighting = state.phase === "battle";
    const viewport=state.homeLevel?renderTileBounds(map,cam.x,cam.y,cam.zoom):{c0:0,c1:map.cols,r0:0,r1:map.rows};
    const visible=(c,r)=>c>=viewport.c0&&c<viewport.c1&&r>=viewport.r0&&r<viewport.r1;

    g.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
    const bgGrad = g.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 80, LOGICAL_W * 0.5, LOGICAL_H * 0.5, LOGICAL_W * 0.75);
    bgGrad.addColorStop(0, "#141a2b");
    bgGrad.addColorStop(1, "#090c14");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    g.save();
    g.translate(LOGICAL_W * 0.5, LOGICAL_H * 0.5);
    g.scale(cam.zoom, cam.zoom);
    g.translate(-cam.x, -cam.y);
    actorPickFrame={state,inverse:g.getTransform().inverse(),camX:cam.x,camY:cam.y,zoom:cam.zoom,actors:[],bossLabel:null};
    const useUnifiedBackdrop = Boolean(state.homeLevel && !(workerLabMode && workerLab?.chunks));
    if (state.homeLevel && !useUnifiedBackdrop) {
      const fd = state.frontDoor;
      const surroundKey = `${map.cols}x${map.rows}:${fd?.c ?? 3}:${fd?.w ?? 2}`;
      drawCachedWorldDecor(g, "outerSurround", surroundKey, p => drawOuterCavernSurround(p, map, T));
    }

    const imminentStonePaths=new Map(state.heroes.filter(h=>h.active&&!h.ko&&
      h.pendingAction?.id==="stone_path").map(h=>[
        `${h.pendingAction.c},${h.pendingAction.r}`,h.pendingAction.remaining]));
    // 1. Floor tiles with textured slate variation & special facilities
    const floorShades = ["#232a3c", "#262e42", "#202738", "#242b3e", "#283045"];
    const movingFloor=(cell,c,r)=>cell.zone==="ember"||cell.zone==="crypt"||
      (cell.zone==="spikes"&&(cell.bridgeLife>0||imminentStonePaths.has(`${c},${r}`)));
    function paintFloor(g,pass=0,extra=0,bounds=null){
    bounds=bounds||(extra?renderTileBounds(map,cam.x,cam.y,cam.zoom,extra):viewport);
    for (let r = bounds.r0; r < bounds.r1; r++) {
      for (let c = bounds.c0; c < bounds.c1; c++) {
        const cell = map.tiles[r][c];
        if (cell.wall && !cell.furnitureId && !cell.fixtureId) continue;
        if(pass&&movingFloor(cell,c,r)!==(pass===2))continue;
        const x = c * T;
        const y = r * T;
        const hash = (c * 37 + r * 53) % floorShades.length;

        // Base flagstone slab
        g.fillStyle = cell.homeColor || floorShades[hash];
        g.fillRect(x, y, T, T);
        if (cell.homeRoom && !cell.homeTerrain && (c + r) % 2 === 1) {
          g.fillStyle = "rgba(12, 8, 22, 0.08)";
          g.fillRect(x, y, T, T);
        }

        // Distinct, handcrafted natural cavern floors for South Bat Grotto & East Ancient Rift
        if(cell.homeTerrain&&cell.zone==="plain"&&!cell.road){
          const h1=((c*73856093)^(r*19349663))>>>0;
          const h2=((c*83492791)^(r*2971215073))>>>0;
          const isEast=cell.homeRoom==="east";
          const isSouth=cell.homeRoom==="south"||cell.homeRoom==="south_entry";
          const hot=cell.homeTerrain==="basalt";

          // Base regional palette: East = warm volcanic/ruin slate; South = cool damp indigo-slate cavern
          if(hot){
            g.fillStyle=(h1%3===0)?"#352b34":(h1%3===1)?"#372d36":"#332932";
          } else if(isEast){
            g.fillStyle=(h1%3===0)?"#383340":(h1%3===1)?"#3a3542":"#36313e";
          } else {
            g.fillStyle=(h1%3===0)?"#2c303e":(h1%3===1)?"#2e3241":"#2a2e3c";
          }
          g.fillRect(x,y,T+0.5,T+0.5);

          // Soft organic stone patch variation (low-contrast, never noisy)
          if(h1%5===0){
            g.fillStyle=hot?"rgba(82,58,64,.26)":isEast?"rgba(86,74,92,.22)":"rgba(68,78,104,.22)";
            g.beginPath();
            g.moveTo(x+T*.08,y+T*.44);g.lineTo(x+T*.42,y+T*.16);g.lineTo(x+T*.84,y+T*.34);
            g.lineTo(x+T*.74,y+T*.78);g.lineTo(x+T*.26,y+T*.82);g.closePath();g.fill();
          }

          // East northern ruin gallery: faint weathered ancient flagstone inlays
          if(isEast && !hot && r<=13 && (c+r)%2===0){
            g.strokeStyle="rgba(130,112,126,.16)";g.lineWidth=2;
            g.strokeRect(x+7,y+7,T-14,T-14);
            if(h2%7===0){
              g.fillStyle="rgba(164,132,96,.12)";
              g.beginPath();g.moveTo(x+T*.5,y+T*.32);g.lineTo(x+T*.64,y+T*.5);g.lineTo(x+T*.5,y+T*.68);g.lineTo(x+T*.36,y+T*.5);g.closePath();g.fill();
            }
          }

          // Basalt zone: subtle cooled volcanic cracks & warm ember underglow near lava
          if(hot){
            const nearLava=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]].some(([dc,dr])=>DMap.getCell(map,c+dc,r+dr)?.zone==="ember");
            if(nearLava){
              const glow=g.createRadialGradient(x+T*.5,y+T*.5,6,x+T*.5,y+T*.5,T*.78);
              glow.addColorStop(0,"rgba(232,102,42,.15)");glow.addColorStop(1,"rgba(232,102,42,0)");
              g.fillStyle=glow;g.fillRect(x,y,T,T);
            }
            if(h2%4===0){
              g.strokeStyle=nearLava?"rgba(176,84,48,.36)":"rgba(24,18,26,.48)";g.lineWidth=2;
              g.beginPath();g.moveTo(x+T*.14,y+T*.26+(h1%20));g.lineTo(x+T*.48,y+T*.52);g.lineTo(x+T*.82,y+T*.40+(h2%24));g.stroke();
            }
          } else if(isSouth){
            // South bat grotto: subtle damp rock seams & occasional quiet moisture sheen
            if(h2%6===0){
              g.strokeStyle="rgba(20,22,32,.46)";g.lineWidth=2;
              g.beginPath();g.moveTo(x+T*.12,y+T*.72);g.lineTo(x+T*.44,y+T*.52);g.lineTo(x+T*.76,y+T*.62);g.stroke();
            }
            if(h1%13===2){
              g.fillStyle="rgba(78,108,136,.16)";
              g.beginPath();g.ellipse(x+T*.52,y+T*.54,T*.26,T*.14,(h2%5)*0.2,0,Math.PI*2);g.fill();
            }
            // Subtle worn cavern trail from south_entry (c=7..9 and c=22..24) toward estate passages
            if(((c>=7&&c<=9)||(c>=22&&c<=24)) && r>=24 && r<=28){
              g.fillStyle="rgba(128,116,102,.10)";
              g.beginPath();g.ellipse(x+T*.5,y+T*.5,T*.38,T*.34,0,0,Math.PI*2);g.fill();
            }
          }

          // Contact shadow cast by neighboring rock walls onto cavern floor (gives immediate depth)
          const nWall=r>0&&map.tiles[r-1][c]?.wall;
          const wWall=c>0&&map.tiles[r][c-1]?.wall;
          const eWall=c+1<map.cols&&map.tiles[r][c+1]?.wall;
          if(nWall){
            const sh=g.createLinearGradient(x,y,x,y+24);
            sh.addColorStop(0,"rgba(10,9,18,.52)");sh.addColorStop(1,"rgba(10,9,18,0)");
            g.fillStyle=sh;g.fillRect(x,y,T,24);
          }
          if(wWall){
            const sh=g.createLinearGradient(x,y,x+18,y);
            sh.addColorStop(0,"rgba(10,9,18,.38)");sh.addColorStop(1,"rgba(10,9,18,0)");
            g.fillStyle=sh;g.fillRect(x,y,18,T);
          }
          if(eWall){
            const sh=g.createLinearGradient(x+T,y,x+T-16,y);
            sh.addColorStop(0,"rgba(10,9,18,.32)");sh.addColorStop(1,"rgba(10,9,18,0)");
            g.fillStyle=sh;g.fillRect(x+T-16,y,16,T);
          }
        }
        if(cell.homeRoom==="south_entry"){
          // Open southern abyssal tunnel mouth descending into mist
          const mouth=g.createLinearGradient(x,y,x,y+T);
          mouth.addColorStop(0,"rgba(32,38,50,0)");
          mouth.addColorStop(0.45,"rgba(16,20,30,.58)");
          mouth.addColorStop(1,"rgba(8,10,18,.94)");
          g.fillStyle=mouth;g.fillRect(x,y,T,T);
          g.strokeStyle="rgba(138,154,176,.32)";g.lineWidth=2.5;
          g.beginPath();g.moveTo(x+4,y+T*.42);g.lineTo(x+T-4,y+T*.42);g.moveTo(x+8,y+T*.68);g.lineTo(x+T-8,y+T*.68);g.stroke();
        }
        if(cell.homeRoom==="east_entry"){
          const mouth=g.createLinearGradient(x,y,x+T,y);
          mouth.addColorStop(0,"rgba(32,38,50,0)");
          mouth.addColorStop(0.45,"rgba(16,20,30,.58)");
          mouth.addColorStop(1,"rgba(8,10,18,.94)");
          g.fillStyle=mouth;g.fillRect(x,y,T,T);
          g.strokeStyle="rgba(138,154,176,.32)";g.lineWidth=2.5;
          g.beginPath();g.moveTo(x+T*.42,y+4);g.lineTo(x+T*.42,y+T-4);g.moveTo(x+T*.68,y+8);g.lineTo(x+T*.68,y+T-8);g.stroke();
        }
        // Subtle zone tint & floor masonry detail
        if (cell.zone === "entrance") {
          g.fillStyle = "rgba(72, 198, 142, 0.14)";
          g.fillRect(x, y, T, T);
          g.strokeStyle = "rgba(92, 224, 165, 0.25)";
          g.lineWidth = 2;
          g.strokeRect(x + 6, y + 6, T - 12, T - 12);
        } else if (cell.zone === "sanctum" && !state.homeLevel) {
          g.fillStyle = "#3a1e2e";
          g.fillRect(x, y, T, T);
          g.fillStyle = "rgba(240, 179, 75, 0.12)";
          g.fillRect(x + 8, y + 8, T - 16, T - 16);
          g.strokeStyle = "rgba(240, 179, 75, 0.35)";
          g.lineWidth = 2;
          g.strokeRect(x + 8, y + 8, T - 16, T - 16);
        } else if (cell.zone === "ambush") {
          g.fillStyle = "#221e3b";
          g.fillRect(x, y, T, T);
          g.strokeStyle = "rgba(166, 130, 255, 0.34)";
          g.lineWidth = 2;
          g.strokeRect(x + 7, y + 7, T - 14, T - 14);
          // Corner arcane sigil dots
          g.fillStyle = "rgba(182, 152, 255, 0.45)";
          for (const [dx, dy] of [[14, 14], [T - 14, 14], [14, T - 14], [T - 14, T - 14]]) {
            g.beginPath(); g.arc(x + dx, y + dy, 3, 0, Math.PI * 2); g.fill();
          }
        } else if (cell.zone === "spikes") {
          g.fillStyle = "#232939";
          g.fillRect(x, y, T, T);
          g.fillStyle = "#161b26";
          g.fillRect(x + 12, y + 12, T - 24, T - 24);
          g.strokeStyle = "#3f4a66";
          g.lineWidth = 2;
          g.strokeRect(x + 12, y + 12, T - 24, T - 24);
          // Metallic 5-point quincunx steel spikes
          const pts = [[x + 30, y + 32], [x + 66, y + 32], [x + 48, y + 50], [x + 30, y + 68], [x + 66, y + 68]];
          for (const [sx, sy] of pts) {
            g.fillStyle = "#7a8aa6";
            g.strokeStyle = "#111520";
            g.lineWidth = 1.8;
            g.beginPath();
            g.moveTo(sx, sy - 11); g.lineTo(sx + 7, sy + 6); g.lineTo(sx - 7, sy + 6); g.closePath();
            g.fill(); g.stroke();
            g.fillStyle = "#bccae0";
            g.beginPath();
            g.moveTo(sx, sy - 11); g.lineTo(sx, sy + 6); g.lineTo(sx - 7, sy + 6); g.closePath();
            g.fill();
          }
        } else if(cell.zone==="ember"&&cell.homeTerrain==="basalt"&&!cell.generatorId){
          // Organic connected lava fissure pool with cooled basalt crust & glowing currents
          const hot=(dc,dr)=>{const n=DMap.getCell(map,c+dc,r+dr);return n?.zone==="ember"&&n.homeTerrain==="basalt"&&!n.generatorId;};
          const hN=hot(0,-1),hS=hot(0,1),hW=hot(-1,0),hE=hot(1,0);
          const L=hW?0:T*.14,R=hE?T:T*.86,U=hN?0:T*.14,B=hS?T:T*.86;
          const rTL=(!hN&&!hW)?24:0,rTR=(!hN&&!hE)?24:0,rBR=(!hS&&!hE)?24:0,rBL=(!hS&&!hW)?24:0;

          // Scorched dark obsidian shore
          g.fillStyle="#2b212a";g.fillRect(x,y,T+0.5,T+0.5);
          // Cracked basalt crust rim around outer edges
          g.fillStyle="#3e2a30";
          g.beginPath();g.roundRect(x+Math.max(0,L-7),y+Math.max(0,U-7),Math.min(T,R+7)-Math.max(0,L-7),Math.min(T,B+7)-Math.max(0,U-7),[rTL+4,rTR+4,rBR+4,rBL+4]);g.fill();

          // Molten magma body
          const pulse=0.86+Math.sin(animTime*2.6+c*0.9+r*1.1)*0.14;
          g.fillStyle="#b83e1f";
          g.beginPath();g.roundRect(x+L,y+U,R-L,B-U,[rTL,rTR,rBR,rBL]);g.fill();

          g.save();g.clip();
          const mg=g.createRadialGradient(x+T*.5,y+T*.5,6,x+T*.5,y+T*.5,T*.75);
          mg.addColorStop(0,`rgba(255,164,58,${0.88*pulse})`);
          mg.addColorStop(0.55,"rgba(228,88,36,0.72)");
          mg.addColorStop(1,"rgba(148,38,24,0.4)");
          g.fillStyle=mg;g.fillRect(x,y,T,T);

          // Slowly drifting glowing magma ribbons
          const drift=Math.sin(animTime*1.3+c+r)*5;
          g.strokeStyle=`rgba(255,204,96,${0.76*pulse})`;g.lineWidth=3.2;g.lineCap="round";
          g.beginPath();g.moveTo(x-4,y+T*.38+drift);g.bezierCurveTo(x+T*.28,y+T*.18-drift,x+T*.72,y+T*.66+drift,x+T+4,y+T*.42-drift);g.stroke();

          // Floating cooled dark slag crust islands
          if((c+r)%2===0){
            g.fillStyle="rgba(64,28,32,.62)";
            g.beginPath();g.ellipse(x+T*.56,y+T*.68,T*.24,T*.11,-.2,0,Math.PI*2);g.fill();
          }
          g.restore();

          // Crisp hand-inked shore rim along non-lava edges
          g.strokeStyle="#1a121b";g.lineWidth=3;
          g.beginPath();g.roundRect(x+L,y+U,R-L,B-U,[rTL,rTR,rBR,rBL]);g.stroke();
        } else if (cell.zone === "ember") {
          g.fillStyle = "#2a1b20";
          g.fillRect(x, y, T, T);
          const pulse = 0.62 + Math.sin(animTime * 3.2 + c + r) * 0.24;
          const eg = g.createRadialGradient(x + 48, y + 48, 6, x + 48, y + 48, 44);
          eg.addColorStop(0, `rgba(255, 110, 40, ${pulse * 0.28})`);
          eg.addColorStop(1, "rgba(255, 110, 40, 0)");
          g.fillStyle = eg;
          g.fillRect(x, y, T, T);
          g.strokeStyle = `rgba(255, 118, 46, ${pulse})`;
          g.lineWidth = 3.6;
          g.lineCap = "round";
          g.beginPath();
          if ((c + r) % 2 === 0) {
            g.moveTo(x + 16, y + 20); g.lineTo(x + 44, y + 46); g.lineTo(x + 76, y + 28);
            g.moveTo(x + 44, y + 46); g.lineTo(x + 32, y + 78);
          } else {
            g.moveTo(x + 22, y + 72); g.lineTo(x + 52, y + 48); g.lineTo(x + 78, y + 66);
            g.moveTo(x + 52, y + 48); g.lineTo(x + 62, y + 18);
          }
          g.stroke();
          g.strokeStyle = `rgba(255, 214, 102, ${pulse * 0.72})`;
          g.lineWidth = 1.5;
          g.stroke();
        } else if (cell.zone === "crypt") {
          g.fillStyle = "#222938";
          g.fillRect(x, y, T, T);
          g.fillStyle = "rgba(104, 214, 198, 0.1)";
          g.fillRect(x + 4, y + 4, T - 8, T - 8);
          // Small scattered bones & soul dot
          g.strokeStyle = "#cfc7b4";
          g.lineWidth = 3;
          g.lineCap = "round";
          g.beginPath();
          g.moveTo(x + 22, y + 66); g.lineTo(x + 42, y + 74);
          g.moveTo(x + 62, y + 24); g.lineTo(x + 74, y + 36);
          g.stroke();
          g.fillStyle = "rgba(110, 240, 215, 0.45)";
          g.beginPath(); g.arc(x + 70, y + 70, 4 + Math.sin(animTime * 4 + c) * 1.2, 0, Math.PI * 2); g.fill();
        }

        // Show WHERE the caster is preparing to bridge, before it exists.
        // Players can predict which passage is about to become temporarily safe
        // and intentionally interrupt the mage or aim a rolling boulder there.
        if(cell.zone==="spikes" && imminentStonePaths.has(`${c},${r}`)){
          const remaining=imminentStonePaths.get(`${c},${r}`);
          g.save();
          g.fillStyle="rgba(123,187,224,.16)";g.fillRect(x+9,y+9,T-18,T-18);
          g.strokeStyle="#a9e5ff";g.lineWidth=3.4;
          g.setLineDash([9,6]);g.lineDashOffset=-(animTime*27);
          g.strokeRect(x+7,y+7,T-14,T-14);
          g.setLineDash([]);
          g.textAlign="center";g.font="bold 13px Microsoft YaHei,sans-serif";
          g.fillStyle="#e4f8ff";g.fillText((globalThis.GameI18n?.text || (text=>text))("岩板施法"),x+T*.5,y+27);
          g.font="bold 12px Microsoft YaHei,sans-serif";
          g.fillText((globalThis.GameI18n?.text || (text=>text))(`${Math.max(0,remaining).toFixed(1)}s`),x+T*.5,y+43);
          g.restore();
        }
        // A mage's finite stone path covers exactly one spike tile and
        // visibly erodes with SIMULATED seconds; the floor remains a trap.
        if(cell.zone==="spikes" && cell.bridgeLife>0){
          const remain=Math.max(0,Math.min(1,cell.bridgeLife/7.5));
          g.fillStyle="rgba(116,167,192,.9)";
          g.fillRect(x+8,y+8,T-16,T-16);
          g.strokeStyle="#e1f2ff";g.lineWidth=3;
          g.strokeRect(x+10,y+10,T-20,T-20);
          g.strokeStyle="rgba(55,85,122,.8)";g.lineWidth=2;
          g.beginPath();g.moveTo(x+16,y+45);g.lineTo(x+43,y+39);g.lineTo(x+68,y+60);g.stroke();
          g.fillStyle="#283e52";g.fillRect(x+12,y+T-14,T-24,5);
          g.fillStyle=remain<.28?"#ffb28a":"#c8eeff";
          g.fillRect(x+12,y+T-14,(T-24)*remain,5);
          g.fillStyle="#e2f4ff";g.font="bold 12px Microsoft YaHei,sans-serif";
          g.textAlign="center";g.fillText((globalThis.GameI18n?.text || (text=>text))(`岩板 ${Math.ceil(cell.bridgeLife)}s`),x+T*.5,y+27);
        }

        // A rolling stone leaves clearly crushed ironwork, not an invisible
        // removal. This is now harmless stone floor until rebuilt in prep.
        if (cell.crushedByBoulder && cell.zone === "plain") {
          g.fillStyle = "rgba(49,40,35,.56)";
          g.fillRect(x + 14, y + 14, T - 28, T - 28);
          g.strokeStyle = "#9d8474";g.lineWidth = 3.2;
          g.beginPath();
          g.moveTo(x+20,y+37);g.lineTo(x+36,y+53);g.lineTo(x+30,y+73);
          g.moveTo(x+69,y+21);g.lineTo(x+53,y+45);g.lineTo(x+76,y+66);
          g.stroke();
          g.fillStyle="#bc9a7d";
          for(const [dx,dy] of [[28,26],[66,47],[50,73]]){
            g.save();g.translate(x+dx,y+dy);g.rotate(.56);
            g.fillRect(-9,-2,18,4);g.restore();
          }
        }

        // Only constructed flagstones have square mortar seams.
        if(!cell.homeTerrain||cell.road){
          const isHomeTile = Boolean(cell.homeRoom);
          g.strokeStyle = isHomeTile ? "rgba(10, 8, 20, 0.34)" : "rgba(10, 13, 22, 0.45)";
          g.lineWidth = isHomeTile ? 1.5 : 2;
          g.strokeRect(x, y, T, T);
          g.strokeStyle = isHomeTile ? "rgba(255, 228, 178, 0.025)" : "rgba(255, 255, 255, 0.035)";
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(x + 2, y + T - 2); g.lineTo(x + 2, y + 2); g.lineTo(x + T - 2, y + 2);
          g.stroke();
        }
      }
    }

    }
    if(!state.homeLevel)paintFloor(g);
    else if(workerLabMode&&workerLab?.chunks){
      drawStaticChunks(g,'floor',(cell,c,r)=>[cell.wall?1:0,cell.furnitureId||'',cell.fixtureId||'',cell.zone,cell.homeColor||'',cell.homeRoom||'',cell.homeTerrain||'',cell.road?1:0,cell.generatorId||'',cell.slope||'',cell.crushedByBoulder?1:0,movingFloor(cell,c,r)?1:0].join('|'),(p,bounds)=>paintFloor(p,1,0,bounds),gameLocale);
      paintFloor(g,2);
    }else if(!useUnifiedBackdrop){
      const view=decorViewport('floor'),bounds=renderTileBounds(map,view.cx,view.cy,view.zoom,view.margin+2);
      const revision=tileAppearanceRevision('floor',map,bounds,(cell,c,r,take)=>{
        take((cell.wall?1:0)|(cell.road?2:0)|(cell.crushedByBoulder?4:0)|(movingFloor(cell,c,r)?8:0));
        take(cell.furnitureId);take(cell.fixtureId);take(cell.zone);take(cell.homeColor);take(cell.homeRoom);take(cell.homeTerrain);
        take(cell.generatorId);take(cell.slope);
      });
      const key=[map.wallsVersion,revision,gameLocale].join(';');
      drawCachedWorldDecor(g,'floor',key,p=>paintFloor(p,1,0,bounds),view);
      paintFloor(g,2);
    }

    // The OPTIONAL bath conversion is unmistakable on the actual world map.
    // Rim and surrounding stone remain walkable; the inset fluid is hostile.
    if(state.homeLevel&&map.homeBathLava){
      const b=Sim.getHomeBathGeometry(state);
      if(b){
        g.save();
        g.fillStyle="#292330";g.fillRect(b.x+8,b.y+7,b.w-16,b.h-14);
        g.strokeStyle="#8e776a";g.lineWidth=8;
        g.strokeRect(b.x+13,b.y+11,b.w-26,b.h-22);
        const hot=g.createLinearGradient(0,b.y+20,0,b.y+b.h-20);
        hot.addColorStop(0,"#9d3416");hot.addColorStop(.48,"#ff7b22");
        hot.addColorStop(1,"#4b1c19");
        g.fillStyle=hot;g.fillRect(b.x+24,b.y+20,b.w-48,b.h-40);
        g.fillStyle="rgba(255,228,130,.48)";
        for(let i=0;i<6;i++){
          const xx=b.x+30+((i*67+animTime*19)%(b.w-70));
          const yy=b.y+35+(i%3)*39+Math.sin(animTime*2+i)*5;
          g.beginPath();g.ellipse(xx,yy,18,4,.1,0,Math.PI*2);g.fill();
        }
        g.fillStyle="#fff1b7";g.font="bold 17px Microsoft YaHei,sans-serif";
        g.textAlign="center";g.fillText((globalThis.GameI18n?.text || (text=>text))("🌋 熔岩改造池"),b.ownerX,b.y-8);
        g.restore();
      }
    }
    // Show the boss aura beneath the actual visible sprite when seated or
    // lying down; collision coordinates remain on the navigable floor.
    const bossHaloPos=state.homeLevel?(seatedVisual(state.bossSeat)||bathRestVisual(state)||bedRestVisual(state)||{x:state.bossX,y:state.bossY}):{x:state.bossX,y:state.bossY};
    // The estate owner has no permanent decorative aura.
    if(!state.homeLevel){
      // Sanctum Arcane Circle & Entrance Sigil
      g.save();
      g.strokeStyle = "rgba(244, 185, 76, 0.48)";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(bossHaloPos.x, bossHaloPos.y, 96, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([10, 8]);
      g.beginPath();
      g.arc(bossHaloPos.x, bossHaloPos.y, 74, animTime * 0.4, animTime * 0.4 + Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.restore();
  
    }

    // Landmark Labels (clean, unobtrusive)
    g.save();
    g.font = "bold 17px Microsoft YaHei, sans-serif";
    g.textAlign = "left";
    g.fillStyle = "rgba(145, 245, 198, 0.72)";
    if (!state.homeLevel) g.fillText((globalThis.GameI18n?.text || (text=>text))("① 正门入口"), 1 * T + 12, 1 * T + 26);
    g.fillStyle = "rgba(255, 214, 130, 0.85)";
    g.textAlign = "center";
    if (!state.homeLevel) g.fillText((globalThis.GameI18n?.text || (text=>text))("⑫ 地下城内殿"), state.bossX, 8 * T + 28);
    g.restore();

    // 2. Wall drop shadows cast onto walkable tiles below/right
    function paintWallDropShadows(targetCtx, bnds) {
      targetCtx.save();
      targetCtx.fillStyle = "rgba(6, 9, 16, 0.44)";
      for (let r = bnds.r0; r < bnds.r1; r++) {
        for (let c = bnds.c0; c < bnds.c1; c++) {
          const cell=map.tiles[r][c];
          if(!cell.wall||cell.furnitureId||cell.fixtureId)continue;
          const x = c * T;
          const y = r * T;
          if (r + 1 < map.rows && !map.tiles[r + 1][c].wall) {
            targetCtx.fillRect(x + 8, y + T, T, 16);
          }
          if (c + 1 < map.cols && !map.tiles[r][c + 1].wall) {
            targetCtx.fillRect(x + T, y + 10, 12, T - 4);
          }
        }
      }
      targetCtx.restore();
    }
    if (!useUnifiedBackdrop) paintWallDropShadows(g, viewport);

    // 3. Torchlight & Brazier Warm Lighting Pools (under walls/entities)
    if (!drawWorld._warmGlowSprite) {
      const sc = document.createElement("canvas"); sc.width = sc.height = 128;
      const sg = sc.getContext("2d");
      const grad = sg.createRadialGradient(64, 64, 3, 64, 64, 64);
      grad.addColorStop(0, "rgba(255, 178, 84, 1)");
      grad.addColorStop(0.55, "rgba(245, 125, 52, 0.42)");
      grad.addColorStop(1, "rgba(245, 125, 52, 0)");
      sg.fillStyle = grad; sg.fillRect(0, 0, 128, 128);
      drawWorld._warmGlowSprite = sc;
    }
    const drawLightGlow = (lx, ly, rad, alpha) => {
      const flicker = 1 + Math.sin(animTime * 6.5 + lx * 0.05) * 0.06;
      const rr = rad * flicker;
      g.save();
      g.globalAlpha = alpha;
      g.drawImage(drawWorld._warmGlowSprite, lx - rr, ly - rr, rr * 2, rr * 2);
      g.restore();
    };
    drawLightGlow(DMap.ENTRANCE_WORLD.x, DMap.ENTRANCE_WORLD.y, 175, 0.20);
    if(!state.homeLevel)drawLightGlow(bossHaloPos.x, bossHaloPos.y, 240, 0.28);
    for (let r = viewport.r0; r < viewport.r1; r++) {
      for (let c = viewport.c0; c < viewport.c1; c++) {
        const cell = map.tiles[r][c];
        if (!cell.wall && cell.brazier) {
          const pos = DMap.cellToWorld(c, r);
          drawLightGlow(pos.x - 24, pos.y - 24, 185, 0.24);
        }
      }
    }

    // 4. 2.5D Oblique Masonry Walls & Continuous Subterranean Rock Strata
    // Built partitions must be composited ABOVE room carpets and inlays.
    function paintMasonryWalls(g,builtPass=false,extra=0,bounds=null){
    g.save();g.globalAlpha=1;g.globalCompositeOperation="source-over";
    const isHomeOpenApproach=(c,r)=>{
      if(!state.homeLevel)return false;
      // Northwest front courtyard approach opens outward to the subterranean road
      if((c===0&&r>=1&&r<=2)||(r===0&&c>=1&&c<=3))return "north_approach";
      // Southern cave tunnel mouths open southward into the abyss
      if(r===map.rows-1&&((c>=7&&c<=9)||(c>=22&&c<=24))&&state.unlockedWings?.includes("south"))return "south_approach";
      return false;
    };
    bounds=bounds||(extra?renderTileBounds(map,cam.x,cam.y,cam.zoom,extra):viewport);
    for (let r = bounds.r0; r < bounds.r1; r++) {
      for (let c = bounds.c0; c < bounds.c1; c++) {
        const cell = map.tiles[r][c];
        if (!cell.wall || cell.furnitureId || cell.fixtureId) continue;
        if(state.homeLevel&&Boolean(cell.playerBuilt)!==builtPass)continue;
        const x = c * T;
        const y = r * T;

        // Open visual approaches on the outer perimeter (no sealed box around entrances)
        const approach=isHomeOpenApproach(c,r);
        if(approach){
          if(approach==="north_approach"){
            // Misty exterior cavern road leading into 大门外阶
            g.fillStyle="#242736";g.fillRect(x,y,T+0.5,T+0.5);
            const fade=c===0
              ? g.createLinearGradient(x,y,x+T,y)
              : g.createLinearGradient(x,y,x,y+T);
            fade.addColorStop(0,"#0d101b");
            fade.addColorStop(0.55,"rgba(28,32,46,0.75)");
            fade.addColorStop(1,"rgba(56,60,68,0.92)");
            g.fillStyle=fade;g.fillRect(x,y,T+0.5,T+0.5);
            // Worn approach paving stones
            g.fillStyle="rgba(96,98,108,0.28)";
            g.beginPath();g.roundRect(x+14,y+18,T-28,22,5);g.roundRect(x+22,y+52,T-40,22,5);g.fill();
            // Entrance torch pillar at the corner of the open road
            if(c===0&&r===1){
              const tx=x+T-14,ty=y+18;
              const tg=g.createRadialGradient(tx,ty,4,tx,ty,76);
              tg.addColorStop(0,"rgba(255,184,84,0.45)");tg.addColorStop(1,"rgba(255,140,48,0)");
              g.fillStyle=tg;g.beginPath();g.arc(tx,ty,76,0,Math.PI*2);g.fill();
              g.fillStyle="#453c48";g.strokeStyle="#15121d";g.lineWidth=2.4;
              g.beginPath();g.arc(tx,ty,11,0,Math.PI*2);g.fill();g.stroke();
              g.fillStyle="#ff9944";g.beginPath();g.arc(tx,ty-2,6.5,0,Math.PI*2);g.fill();
              g.fillStyle="#ffe88a";g.beginPath();g.arc(tx,ty-3,3.2,0,Math.PI*2);g.fill();
            }
          } else {
            // Southern cavern tunnel opening out into deep abyssal mist
            const fade=g.createLinearGradient(x,y,x,y+T);
            fade.addColorStop(0,"#141926");
            fade.addColorStop(0.5,"#0c101b");
            fade.addColorStop(1,"#090c14");
            g.fillStyle=fade;g.fillRect(x,y,T+0.5,T+0.5);
            g.strokeStyle="rgba(116,138,164,0.16)";g.lineWidth=2;
            g.beginPath();g.moveTo(x+12,y+16);g.lineTo(x+T-12,y+16);g.stroke();
          }
          continue;
        }

        if (cell.rockWing || cell.bedrock || cell.naturalBreachWall || (state.homeLevel && (c===0||r===0||c===map.cols-1||r===map.rows-1))) {
          const isOuterEdge=state.homeLevel && (c===0||r===0||c===map.cols-1||r===map.rows-1) && !cell.rockWing;
          const isEast = cell.rockWing === "east";
          const h1 = ((c * 73856093) ^ (r * 19349663)) >>> 0;
          const h2 = ((c * 83492791) ^ (r * 2971215073)) >>> 0;

          // Check open neighbors so connected rock merges into one solid subterranean mountain mass
          const openN = r > 0 && !map.tiles[r - 1][c].wall;
          const openS = r + 1 < map.rows && !map.tiles[r + 1][c].wall;
          const openW = c > 0 && !map.tiles[r][c - 1].wall;
          const openE = c + 1 < map.cols && !map.tiles[r][c + 1].wall;
          const hasOpenNeighbor = openN || openS || openW || openE;

          // Continuous unified deep cavern rock fill (eliminates the monotonous grid of identical squares)
          if(cell.rockWing){
            g.fillStyle = isEast ? "#262838" : "#1f2232";
          } else if(isOuterEdge){
            g.fillStyle = "#111320";
          } else {
            g.fillStyle = "#1b1d2b";
          }
          g.fillRect(x, y, T + 1, T + 1);

          // Subtle large-scale geological strata bands (low contrast, non-grid)
          if(!isOuterEdge || hasOpenNeighbor){
            g.fillStyle = cell.rockWing ? (isEast ? "rgba(62,64,86,0.34)" : "rgba(48,54,76,0.34)") : "rgba(44,46,66,0.32)";
            if((h1 % 3) === 0){
              g.beginPath();
              g.moveTo(x - 6, y + 18 + (h1 % 22));
              g.lineTo(x + T * 0.55, y + 8 + (h2 % 20));
              g.lineTo(x + T + 6, y + 26 + (h1 % 18));
              g.lineTo(x + T + 6, y + T * 0.72);
              g.lineTo(x - 6, y + T * 0.64);
              g.closePath();
              g.fill();
            }
            // Sparse natural fracture lines (only on ~35% of tiles so deep rock stays calm & readable)
            if(h2 % 3 === 0){
              g.strokeStyle = "rgba(12, 13, 22, 0.55)";
              g.lineWidth = 2;
              g.beginPath();
              g.moveTo(x + 12 + (h1 % 20), y + 16 + (h2 % 18));
              g.lineTo(x + 44 + (h2 % 18), y + 48 + (h1 % 14));
              g.lineTo(x + 74 + (h1 % 14), y + 66 + (h2 % 16));
              g.stroke();
            }
          }

          // Sealed wing ore veins (only on unexcavated rockWing so players can spot diggable wings)
          if (cell.rockWing && h1 % 5 < 3) {
            g.strokeStyle = isEast ? "rgba(235, 174, 66, 0.52)" : "rgba(116, 176, 224, 0.40)";
            g.lineWidth = 2.4;
            g.beginPath();
            g.moveTo(x + 22 + (h2 % 20), y + 32 + (h1 % 18));
            g.lineTo(x + 46 + (h1 % 18), y + 44 + (h2 % 14));
            g.lineTo(x + 64 + (h2 % 12), y + 36 + (h1 % 18));
            g.stroke();
            g.fillStyle = isEast ? "#ffd46b" : "#9bd4ff";
            g.beginPath();
            g.arc(x + 46 + (h1 % 18), y + 44 + (h2 % 14), 3, 0, Math.PI * 2);
            g.fill();
          }

          // Hand-inked natural cliff rims ONLY where solid rock meets open floor
          if (openS) {
            g.fillStyle = "#2c2f42";
            g.beginPath();
            g.moveTo(x, y + T - 22);
            g.lineTo(x + T * 0.32, y + T - 26 + (h1 % 6));
            g.lineTo(x + T * 0.72, y + T - 21 - (h2 % 5));
            g.lineTo(x + T, y + T - 24);
            g.lineTo(x + T, y + T);
            g.lineTo(x, y + T);
            g.closePath();
            g.fill();
            g.strokeStyle = "#4b516d";
            g.lineWidth = 2.4;
            g.beginPath();
            g.moveTo(x, y + T - 22);
            g.lineTo(x + T * 0.32, y + T - 26 + (h1 % 6));
            g.lineTo(x + T * 0.72, y + T - 21 - (h2 % 5));
            g.lineTo(x + T, y + T - 24);
            g.stroke();
            g.strokeStyle = "#11131e";
            g.lineWidth = 3;
            g.beginPath();g.moveTo(x, y + T - 1);g.lineTo(x + T, y + T - 1);g.stroke();
          }
          if (openN) {
            g.fillStyle = "#34384f";
            g.fillRect(x, y, T, 10);
            g.strokeStyle = "#11131e";g.lineWidth = 3;
            g.beginPath();g.moveTo(x, y + 1);g.lineTo(x + T, y + 1);g.stroke();
            g.strokeStyle = "#555c7a";g.lineWidth = 2;
            g.beginPath();g.moveTo(x, y + 10);g.lineTo(x + T, y + 10);g.stroke();
          }
          if (openW) {
            g.fillStyle = "#2e3247";
            g.fillRect(x, y, 10, T);
            g.strokeStyle = "#11131e";g.lineWidth = 3;
            g.beginPath();g.moveTo(x + 1, y);g.lineTo(x + 1, y + T);g.stroke();
            g.strokeStyle = "#505775";g.lineWidth = 2;
            g.beginPath();g.moveTo(x + 10, y);g.lineTo(x + 10, y + T);g.stroke();
          }
          if (openE) {
            g.fillStyle = "#282b3e";
            g.fillRect(x + T - 10, y, 10, T);
            g.strokeStyle = "#11131e";g.lineWidth = 3;
            g.beginPath();g.moveTo(x + T - 1, y);g.lineTo(x + T - 1, y + T);g.stroke();
            g.strokeStyle = "#484e6a";g.lineWidth = 2;
            g.beginPath();g.moveTo(x + T - 10, y);g.lineTo(x + T - 10, y + T);g.stroke();
          }

          // Smooth outer-world abyss fade on the outermost ring so the map feels open, not boxed in
          if(isOuterEdge){
            if(c===0){
              const fg=g.createLinearGradient(x,y,x+T,y);
              fg.addColorStop(0,"#090c14");fg.addColorStop(0.65,"rgba(9,12,20,0.72)");fg.addColorStop(1,"rgba(9,12,20,0)");
              g.fillStyle=fg;g.fillRect(x,y,T,T);
            }
            if(c===map.cols-1){
              const fg=g.createLinearGradient(x+T,y,x,y);
              fg.addColorStop(0,"#090c14");fg.addColorStop(0.65,"rgba(9,12,20,0.72)");fg.addColorStop(1,"rgba(9,12,20,0)");
              g.fillStyle=fg;g.fillRect(x,y,T,T);
            }
            if(r===0){
              const fg=g.createLinearGradient(x,y,x,y+T);
              fg.addColorStop(0,"#090c14");fg.addColorStop(0.65,"rgba(9,12,20,0.72)");fg.addColorStop(1,"rgba(9,12,20,0)");
              g.fillStyle=fg;g.fillRect(x,y,T,T);
            }
            if(r===map.rows-1){
              const fg=g.createLinearGradient(x,y+T,x,y);
              fg.addColorStop(0,"#090c14");fg.addColorStop(0.65,"rgba(9,12,20,0.72)");fg.addColorStop(1,"rgba(9,12,20,0)");
              g.fillStyle=fg;g.fillRect(x,y,T,T);
            }
          }
          continue;
        }

        if(cell.buildMaterial==="wood"){
          // A wooden barricade must not be mistaken for a masonry wall.
          g.save();
          g.fillStyle="#211923";g.fillRect(x+3,y+6,T-6,T-12);
          for(let i=0;i<4;i++){
            const by=y+10+i*(T-20)/4;
            g.fillStyle=i%2?"#6d452f":"#8a5b38";
            g.fillRect(x+7,by,T-14,(T-22)/4);
            g.strokeStyle="#b28558";g.lineWidth=2;g.strokeRect(x+7,by,T-14,(T-22)/4);
          }
          g.strokeStyle="#b98953";g.lineWidth=7;g.beginPath();
          g.moveTo(x+13,y+15);g.lineTo(x+T-13,y+T-15);
          g.moveTo(x+T-13,y+15);g.lineTo(x+13,y+T-15);g.stroke();
          g.fillStyle="#d2b078";for(const dx of [15,T-15])for(const dy of [16,T-16]){
            g.beginPath();g.arc(x+dx,y+dy,3,0,Math.PI*2);g.fill();
          }
          g.restore();
          continue;
        }

        const southOpen = r + 1 < map.rows && !map.tiles[r + 1][c].wall;
        // All estate stone masonry uses one visual material, independent of ownership.
        const seamless = state.homeLevel || cell.fixed;
        const inset = seamless ? 0 : 5;
        const topW = T - inset * 2;
        const faceH = southOpen ? 18 : 0;
        const topH = T - faceH - (seamless ? 0 : 4);
        const wx0 = x + inset;
        const wy0 = y + (seamless ? 0 : 4);

        // Sleek chamfered wall shadow base for editable interior partitions
        if (!seamless) {
          g.fillStyle = "#141926";
          g.fillRect(x, y, T, T);
        }

        // Top stone cap
        g.fillStyle=cell.sooted?"#373538":seamless?"#2b3246":"#424f70";
        g.fillRect(wx0, wy0, topW, topH);

        // Top stone masonry mortar lines
        g.strokeStyle = seamless ? "#1c2130" : "#29324a";
        g.lineWidth = 2;
        g.strokeRect(wx0 + 1, wy0 + 1, topW - 2, topH - 2);
        g.beginPath();
        g.moveTo(wx0 + topW * 0.5, wy0); g.lineTo(wx0 + topW * 0.5, wy0 + topH * 0.5);
        g.moveTo(wx0, wy0 + topH * 0.5); g.lineTo(wx0 + topW, wy0 + topH * 0.5);
        g.stroke();

        // Thermal interaction is observable: scorched masonry darkens;
        // genuine frost coats the exposed face for its finite duration.
        if((cell.frostUntil||0)>state.time){
          g.fillStyle="rgba(170,228,255,.27)";
          g.fillRect(wx0+3,wy0+3,topW-6,topH-6);
        }
        // Subtle top bevel highlight
        g.fillStyle = seamless ? "rgba(145, 165, 210, 0.1)" : "rgba(205, 224, 255, 0.18)";
        g.fillRect(wx0 + 2, wy0 + 2, topW - 4, 4);

        // Editable interior brick brass corner rivets
        if (!seamless) {
          g.fillStyle = "rgba(232, 176, 75, 0.42)";
          g.fillRect(wx0 + 4, wy0 + 4, 4, 4);
          g.fillRect(wx0 + topW - 8, wy0 + 4, 4, 4);
        }

        // South 3/4 vertical brick facade when tile below is open
        if (southOpen) {
          g.fillStyle = seamless ? "#1c2130" : "#28324a";
          g.fillRect(wx0, wy0 + topH, topW, faceH);
          g.strokeStyle = "#121622";
          g.lineWidth = 2;
          g.strokeRect(wx0, wy0 + topH, topW, faceH);
          g.beginPath();
          g.moveTo(wx0 + topW * 0.33, wy0 + topH); g.lineTo(wx0 + topW * 0.33, wy0 + topH + faceH);
          g.moveTo(wx0 + topW * 0.67, wy0 + topH); g.lineTo(wx0 + topW * 0.67, wy0 + topH + faceH);
          g.stroke();
        }
      }
    }

    g.restore();
    }
    let masonryKey;
    function drawMasonryWalls(builtPass=false){
      if(!state.homeLevel){paintMasonryWalls(g,builtPass);return;}
      const index=builtPass?1:0;
      if(workerLabMode&&workerLab?.chunks){
        drawStaticChunks(g,'masonry'+index,t=>[t.wall?1:0,t.fixed?1:0,t.playerBuilt?1:0,t.furnitureId||'',t.fixtureId||'',t.rockWing||'',t.bedrock?1:0,t.naturalBreachWall?1:0,t.buildMaterial||'',t.sooted?1:0,(t.frostUntil||0)>state.time?1:0].join('|'),(p,bounds)=>paintMasonryWalls(p,builtPass,0,bounds),state.unlockedWings?.join(','));
        return;
      }
      // Thermal appearance and furniture footprints can change without a
      // wall-version increment. Include those in the invalidation signature.
      if(masonryKey===undefined){
        const revision=tileAppearanceRevision('masonry',map,{c0:0,c1:map.cols,r0:0,r1:map.rows},(t,c,r,take)=>{
          // Bounds and the per-cell wall flag already encode wall positions.
          // Pack independent booleans without losing any information.
          if(!t.wall){take(0);return;}
          take(1|(t.playerBuilt?2:0)|(t.bedrock?4:0)|(t.naturalBreachWall?8:0)|(t.sooted?16:0)|((t.frostUntil||0)>state.time?32:0));
          take(t.furnitureId);take(t.fixtureId);take(t.rockWing);take(t.buildMaterial);
        });
        masonryKey=[map.wallsVersion,state.unlockedWings?.join(','),revision].join(';');
      }
      const name='masonry'+index,view=decorViewport(name);
      const bounds=renderTileBounds(map,view.cx,view.cy,view.zoom,view.margin+2);
      drawCachedWorldDecor(g,name,masonryKey,p=>paintMasonryWalls(p,builtPass,0,bounds),view);
    }
    if (useUnifiedBackdrop) {
      const rooms = map.homeRooms.filter(r => !["east", "south"].includes(r.id));
      const staticRooms = rooms.filter(r => r.id !== "bath");
      const bed = DMap.getHomeBed(map);
      const fd = state.frontDoor;
      const view = decorViewport("worldBackdrop");
      const bounds = view.fullWorld ? { c0: 0, c1: map.cols, r0: 0, r1: map.rows } : renderTileBounds(map, view.cx, view.cy, view.zoom, view.margin + 2);
      const snapshot=tileAppearanceRevision("worldBackdrop",map,bounds,(t,c,r,take)=>{
        // Fixed-width per tile so changing one floor into a wall does not
        // shift the comparison of every later tile in the map.
        take((t.wall?1:0)|(t.road?2:0)|(t.crushedByBoulder?4:0)|(movingFloor(t,c,r)?8:0)|
          (t.playerBuilt?16:0)|(t.bedrock?32:0)|(t.naturalBreachWall?64:0)|(t.sooted?128:0)|
          ((t.frostUntil||0)>state.time?256:0)|(t.fixed?512:0));
        take(t.furnitureId);take(t.fixtureId);take(t.zone);take(t.homeColor);take(t.homeRoom);take(t.homeTerrain);
        take(t.generatorId);take(t.slope);take(t.rockWing);take(t.buildMaterial);
      },true);
      const globalKey=JSON.stringify([map.cols,map.rows,fd?.c??3,fd?.w??2,state.unlockedWings,
        staticRooms.map(r=>[r.id,r.c,r.r,r.w,r.h]),map.bedroomLayoutRevision||0,map.residenceRevision||0,
        bed?[bed.c,bed.r,bed.w,bed.h]:null,gameLocale]);
      const backdropKey=globalKey+":"+snapshot.revision;
      drawCachedWorldDecor(g,"worldBackdrop",backdropKey,(p,extra,v,patchBounds)=>{
        const paintBounds=patchBounds||bounds;
        drawOuterCavernSurround(p,map,T);
        paintFloor(p,1,0,paintBounds);
        paintWallDropShadows(p,paintBounds);
        paintMasonryWalls(p,false,0,paintBounds);
        window.drawHomeInterior(p,{...state,map:{...map,homeRooms:staticRooms}},cam.zoom,{skipStandingProps:true,skipHoard:true});
        paintMasonryWalls(p,true,0,paintBounds);
      },view,{snapshot,globalKey});      drawMasonryWalls(false);
    }

    // Sealed Wing Expansion Blueprint Callouts (readable across zoom levels)
    if (DMap.EXPANSION_WINGS) {
      const uiScale = Math.min(2.4, Math.max(1, 0.72 / Math.max(0.2, cam.zoom)));
      for (const wingId of ["east", "south"]) {
        if ((state.unlockedWings || []).includes(wingId)) continue;
        const wDef = (state.map.homeExpansionDefs || DMap.EXPANSION_WINGS)[wingId];
        if (!wDef) continue;
        const bp = DMap.cellToWorld(wDef.badgeCell.c, wDef.badgeCell.r);
        const canBuy = state.gold >= wDef.cost;
        g.save();
        g.translate(bp.x, bp.y);
        g.scale(uiScale, uiScale);
        g.fillStyle = "rgba(14, 17, 28, 0.92)";
        g.strokeStyle = canBuy ? "#f4b94c" : "#67759c";
        g.lineWidth = 2.4;
        g.setLineDash([7, 5]);
        g.beginPath(); g.roundRect(-144, -34, 288, 68, 10); g.fill(); g.stroke();
        g.setLineDash([]);
        g.fillStyle = canBuy ? "#ffe294" : "#d0daf2";
        g.font = "bold 15px Microsoft YaHei, sans-serif";
        g.textAlign = "center";
        g.fillText((globalThis.GameI18n?.text || (text=>text))(`⛏ 未开凿实心岩层 · ${wDef.name}`), 0, -5);
        g.fillStyle = canBuy ? "#52d697" : "#f4b94c";
        g.font = "bold 13px Microsoft YaHei, sans-serif";
        const unlockLevel=state.homeLevel?(wDef.minLevel||(wingId==="east"?3:2)):1;
        g.fillText((globalThis.GameI18n?.text || (text=>text))(state.homeLevel && Sim.homeCampaignLevel(state)<unlockLevel ? `第${unlockLevel-1}关胜利后可开凿` : `可开凿 · ${wDef.cost}金${wingId==="south"&&state.homeLevel?" · 蝠巢":""}`), 0, 19);
        g.restore();
      }
    }

    if (state.homeLevel) {
      const rooms=map.homeRooms.filter(r=>!["east","south"].includes(r.id));
      if (!useUnifiedBackdrop) {
        const staticRooms=rooms.filter(r=>r.id!=="bath");
        const bed=DMap.getHomeBed(map);
        const decorKey=`${staticRooms.length}:${map.bedroomLayoutRevision||0}:${map.residenceRevision||0}:${bed?`${bed.c},${bed.r},${bed.w},${bed.h}`:""}`;
        drawCachedWorldDecor(g,'rooms',decorKey,p=>window.drawHomeInterior(p,{...state,map:{...map,homeRooms:staticRooms}},cam.zoom,{skipStandingProps:true,skipHoard:true}));
      }
      const bathRooms=rooms.filter(r=>r.id==='bath'&&Math.abs((r.c+r.w*.5)*T-cam.x)<LOGICAL_W/(2*cam.zoom)+r.w*T*.5+T&&Math.abs((r.r+r.h*.5)*T-cam.y)<LOGICAL_H/(2*cam.zoom)+r.h*T*.5+T);
      if(bathRooms.length)window.drawHomeInterior(g,{...state,map:{...map,homeRooms:bathRooms}},cam.zoom,{skipStandingProps:true,skipHoard:true});
      window.EstateProps.drawVaultHoard(g,state);
      // One renderer for every actual buildable geothermal cell, including
      // the bath. Draw after room art so decoration cannot hide the sockets.
      for(let r=viewport.r0;r<viewport.r1;r++)for(let c=viewport.c0;c<viewport.c1;c++){
        const cell=map.tiles[r][c];
        if(cell.geothermalSite&&!cell.wall)window.EstateBuildArt.drawGeothermal(g,cell,T,animTime,mode==='build_generator');
      }
      // Reuse the same opaque brick material, above carpets, gilded borders,
      // room lights and decorative floor geometry, before damage indicators.
      if (!useUnifiedBackdrop) drawMasonryWalls(true);
      window.EstateProps.drawPlanning(g,state,T);
      // Leave the natural floor free of repeated region captions.
      // Draw on free ground only, behind actors and actual chests.
      if(state.unlockedWings.includes("south")){
        g.save();
        const roostTiles=[[19,24],[20,24],[21,24]];
        const available=(c,r)=>{const t=DMap.getCell(map,c,r);return t?.homeRoom==="south"&&!t.wall&&!t.road&&!t.generatorId&&!t.conveyor&&!t.geothermalSite;};
        const freeRoost=roostTiles.filter(([c,r])=>available(c,r));
        if(freeRoost.length){
          const cx=(20.5)*T, cy=(24.5)*T;
          const rx=19*T+6, ry=24*T+4, rw=3*T-12, rh=T-8;

          // Soft nocturnal cavern aura behind the bat roost alcove
          const roostGlow=g.createRadialGradient(cx,cy,14,cx,cy,T*1.85);
          roostGlow.addColorStop(0,"rgba(118,86,162,0.22)");
          roostGlow.addColorStop(0.6,"rgba(58,42,88,0.10)");
          roostGlow.addColorStop(1,"rgba(24,20,38,0)");
          g.fillStyle=roostGlow;g.beginPath();g.ellipse(cx,cy+8,T*1.9,T*1.15,0,0,Math.PI*2);g.fill();

          // Carved rocky roost overhang & recessed dark hollow (unified across free roost tiles)
          g.fillStyle="#120f1c";
          g.strokeStyle="#504966";
          g.lineWidth=3.2;
          g.beginPath();
          g.moveTo(rx+18,ry+rh);
          g.quadraticCurveTo(rx-4,ry+rh*.55,rx+24,ry+12);
          g.lineTo(rx+rw*.32,ry+2);
          g.lineTo(rx+rw*.52,ry+8);
          g.lineTo(rx+rw*.74,ry+1);
          g.quadraticCurveTo(rx+rw+4,ry+18,rx+rw-14,ry+rh);
          g.quadraticCurveTo(rx+rw*.5,ry+rh+10,rx+18,ry+rh);
          g.closePath();
          g.fill();g.stroke();

          // Irregular rocky eaves casting shadow into the cave mouth
          g.fillStyle="#2b263b";
          g.strokeStyle="#13101d";
          g.lineWidth=2.4;
          const eaves=[
            [[rx+10,ry+8],[rx+16,ry-4],[rx+54,ry-2],[rx+74,ry+6],[rx+66,ry+18],[rx+22,ry+18]],
            [[rx+rw*.33,ry+4],[rx+rw*.41,ry-8],[rx+rw*.60,ry-6],[rx+rw*.69,ry+5],[rx+rw*.62,ry+18],[rx+rw*.37,ry+16]],
            [[rx+rw-76,ry+6],[rx+rw-64,ry-3],[rx+rw-20,ry-1],[rx+rw-10,ry+11],[rx+rw-24,ry+19],[rx+rw-70,ry+17]]
          ];
          for(const poly of eaves){
            g.beginPath();poly.forEach((pt,idx)=>idx?g.lineTo(pt[0],pt[1]):g.moveTo(pt[0],pt[1]));g.closePath();g.fill();g.stroke();
          }
          // Subtle rim highlight along upper rock overhang
          g.strokeStyle="rgba(164,152,196,0.34)";g.lineWidth=2;
          g.beginPath();g.moveTo(rx+24,ry+4);g.lineTo(rx+rw*.35,ry-1);g.moveTo(rx+rw*.55,ry+2);g.lineTo(rx+rw-24,ry+3);g.stroke();

          // Expressive roosting bats perched under the stone eaves with subtle wing flutter & glowing eyes
          const drawRoostBat=(bx,by,scale,phase,tilt)=>{
            const flap=Math.sin(animTime*3.2+phase)*0.12;
            const blink=((animTime*0.7+phase)%4.5)>4.32;
            g.save();g.translate(bx,by);g.rotate(tilt);g.scale(scale,scale);
            // Left & right leathery scalloped wings
            for(const dir of [-1,1]){
              g.save();g.scale(dir,1);g.rotate(flap);
              g.fillStyle="#241c33";g.strokeStyle="#8b7ca8";g.lineWidth=2.2;
              g.beginPath();
              g.moveTo(0,2);
              g.quadraticCurveTo(10,-12,24,-10);
              g.lineTo(36,-18);
              g.lineTo(32,6);
              g.quadraticCurveTo(22,0,16,13);
              g.quadraticCurveTo(8,6,0,15);
              g.closePath();g.fill();g.stroke();
              // Wing bone ribs
              g.strokeStyle="rgba(156,142,188,0.45)";g.lineWidth=1.4;
              g.beginPath();g.moveTo(6,-2);g.lineTo(29,-11);g.moveTo(6,1);g.lineTo(26,4);g.stroke();
              g.restore();
            }
            // Fuzzy body & pointed ears
            g.fillStyle="#322845";g.strokeStyle="#120e1b";g.lineWidth=2;
            g.beginPath();g.ellipse(0,3,9,12,0,0,Math.PI*2);g.fill();g.stroke();
            g.beginPath();g.moveTo(-7,-4);g.lineTo(-9,-16);g.lineTo(-2,-9);g.lineTo(2,-9);g.lineTo(9,-16);g.lineTo(7,-4);g.closePath();g.fill();g.stroke();
            // Warm glowing amber eyes
            if(!blink){
              g.fillStyle="#ffd26a";
              g.beginPath();g.arc(-3.5,-2,2.1,0,Math.PI*2);g.arc(3.5,-2,2.1,0,Math.PI*2);g.fill();
            }
            g.restore();
          };
          drawRoostBat(rx+58,ry+38,0.88,0.4,-0.12);
          drawRoostBat(cx,ry+42,1.12,1.7,0);
          drawRoostBat(rx+rw-58,ry+38,0.88,3.1,0.12);

          // Floating clickable Bat Wing pickup when ready for the current level (no text plaque)
          if(Sim.isBatRoostWingReady && Sim.isBatRoostWingReady(state)){
            const fx=20.5*T;
            const bob=Math.sin(animTime*3.4)*7;
            const fy=24.85*T+bob;
            const pulse=0.78+Math.sin(animTime*4.2)*0.22;

            // Floor shadow underneath floating wing
            g.fillStyle="rgba(8,6,16,0.48)";
            g.beginPath();g.ellipse(fx,24.85*T+24,24-bob*0.4,8,0,0,Math.PI*2);g.fill();

            // Soft magical pickup halo
            const wg=g.createRadialGradient(fx,fy,6,fx,fy,46);
            wg.addColorStop(0,`rgba(218,168,255,${0.48*pulse})`);
            wg.addColorStop(0.55,`rgba(154,104,232,${0.20*pulse})`);
            wg.addColorStop(1,"rgba(154,104,232,0)");
            g.fillStyle=wg;g.beginPath();g.arc(fx,fy,46,0,Math.PI*2);g.fill();

            // Expressive hand-inked floating Bat Wing icon
            g.save();g.translate(fx,fy);g.scale(1.35,1.35);
            g.fillStyle="#9b6fd4";g.strokeStyle="#140c1f";g.lineWidth=2.2;
            g.beginPath();
            g.moveTo(-18,10);
            g.quadraticCurveTo(-12,-14,16,-12);
            g.lineTo(22,4);
            g.quadraticCurveTo(10,1,4,12);
            g.quadraticCurveTo(-6,3,-18,10);
            g.closePath();
            g.fill();g.stroke();
            // Wing highlight & membrane bone veins
            g.strokeStyle="#e5c8ff";g.lineWidth=1.5;
            g.beginPath();g.moveTo(-13,4);g.quadraticCurveTo(-3,-8,14,-7);g.moveTo(-4,3);g.lineTo(14,1);g.stroke();
            g.restore();
          }
        }
        g.restore();
      }
    }


    // Installed floor mechanisms sit ABOVE decorative carpets, room inlays
    // and road planning art, but BELOW other traps, fluids and actors.
    for(let r=viewport.r0;r<viewport.r1;r++)for(let c=viewport.c0;c<viewport.c1;c++){
      const cell=map.tiles[r][c];
      if(cell.wall||(!cell.conveyor&&!cell.slope))continue;
      const x=cell.c*T,y=cell.r*T;
        // Composable conveyor tile: a real directional force on stones, not
        // an invisible pre-scripted roll-to-hit trigger.
        if(cell.conveyor){
          const v={E:[1,0],S:[0,1],W:[-1,0],N:[0,-1]}[cell.conveyor]||[1,0];
          const beltStopped=cell.conveyorOff||cell.conveyorPowered===false;
          g.save();g.translate(x+T/2,y+T/2);
          g.rotate(Math.atan2(v[1],v[0]));
          g.fillStyle=beltStopped?"rgb(55,61,66)":"rgb(26,78,84)";
          g.strokeStyle=beltStopped?"#838d92":"#58c9bc";g.lineWidth=3;
          g.fillRect(-T*.43,-T*.38,T*.86,T*.76);
          g.strokeRect(-T*.43,-T*.38,T*.86,T*.76);
          g.fillStyle="rgba(157,244,226,.25)";
          const scroll=beltStopped?0:(animTime*(cell.conveyorSpeed==="fast"?195:109))%22;
          for(let a=-T*.32;a<T*.33;a+=22)g.fillRect(a+scroll%22,-T*.31,8,T*.62);
          g.fillStyle=beltStopped?"#a6afb2":"#bafcf0";g.textAlign="center";
          g.font="bold 19px Microsoft YaHei,sans-serif";
          g.fillText((globalThis.GameI18n?.text || (text=>text))(cell.conveyor==="AUTO"?"↔":"➜"),0,7);
          if(cell.conveyorOff){g.font="bold 12px Microsoft YaHei,sans-serif";g.fillText((globalThis.GameI18n?.text || (text=>text))("已关闭"),0,28);}
          else if(cell.conveyorPowered===false){g.font="bold 12px Microsoft YaHei,sans-serif";g.fillText((globalThis.GameI18n?.text || (text=>text))("供电不足"),0,28);}
          if(cell.conveyor==="AUTO"){
            g.font="bold 11px Microsoft YaHei,sans-serif";g.fillText((globalThis.GameI18n?.text || (text=>text))("随动"),0,-17);
          }
          g.restore();
        }
        // Directional Staircase / Slope Steps (Downhill boost for Boulders, Uphill slow for Heroes)
        if (cell.slope && DMap.SLOPE_VECTORS && DMap.SLOPE_VECTORS[cell.slope]) {
          const sv = DMap.SLOPE_VECTORS[cell.slope];
          g.save();
          g.translate(x + T * 0.5, y + T * 0.5);
          g.rotate(Math.atan2(sv.dy, sv.dx)); // +X = downhill direction
          g.fillStyle = "rgba(14, 18, 30, 0.42)";
          g.fillRect(-T * 0.42, -T * 0.36, T * 0.84, T * 0.72);
          const steps = 5;
          for (let i = 0; i < steps; i++) {
            const sx = -T * 0.40 + i * (T * 0.16);
            const shade = 74 - i * 9;
            g.fillStyle = `rgb(${shade}, ${shade + 12}, ${shade + 32})`;
            g.fillRect(sx, -T * 0.34, T * 0.145, T * 0.68);
            g.fillStyle = "rgba(255, 224, 150, 0.16)";
            g.fillRect(sx, -T * 0.34, 3, T * 0.68);
          }
          // Brass handrails
          g.fillStyle = "#b8893a";
          g.fillRect(-T * 0.42, -T * 0.38, T * 0.84, 5);
          g.fillRect(-T * 0.42, T * 0.38 - 5, T * 0.84, 5);
          // Clear downhill chevrons
          g.strokeStyle = "rgba(255, 212, 110, 0.82)";
          g.lineWidth = 2.6;
          g.lineCap = "round";
          for (let a = -12; a <= 14; a += 14) {
            g.beginPath();
            g.moveTo(a - 5, -9); g.lineTo(a + 4, 0); g.lineTo(a - 5, 9);
            g.stroke();
          }
          g.restore();
        }

    }

    // Fixed one-cell piston bases are masonry obstacles; the moving head is
    // only an animation of the same real impulse and cannot teleport stone.
    for(const p of state.toyPistons||[]){
      if(p.integrity===0||!DMap.getCell(map,p.c,p.r)?.wall)continue;
      const theta=Math.atan2(p.dirY,p.dirX);
      g.save();g.translate(p.x,p.y);g.rotate(theta);
      g.fillStyle="#313c50";g.strokeStyle="#b2b9c6";g.lineWidth=4;
      g.fillRect(-T*.43,-T*.40,T*.86,T*.8);g.strokeRect(-T*.43,-T*.40,T*.86,T*.8);
      g.fillStyle=p.windup>0?"#f9a655":"#658da5";
      g.fillRect(-13,-17,55+Math.min(1,p.extension||0)*32,34);
      g.strokeStyle="#e8ca8e";g.strokeRect(-13,-17,55+Math.min(1,p.extension||0)*32,34);
      g.fillStyle="#d7e1e7";g.fillRect(36+Math.min(1,p.extension||0)*32,-24,12,48);
      g.fillStyle="#d9eeff";g.font="bold 13px Microsoft YaHei,sans-serif";
      g.textAlign="center";g.fillText((globalThis.GameI18n?.text || (text=>text))("→"),8,5);
      g.restore();
    }
    // 5. Braziers (standing corner iron torch pillars)
    for (let r = viewport.r0; r < viewport.r1; r++) {
      for (let c = viewport.c0; c < viewport.c1; c++) {
        const cell = map.tiles[r][c];
        if (cell.wall || !cell.brazier) continue;
        const bx = c * T + 22;
        const by = r * T + 24;
        g.save();
        g.fillStyle = "rgba(8, 10, 18, 0.55)";
        g.beginPath(); g.ellipse(bx, by + 6, 13, 6, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#48526e";
        g.strokeStyle = "#141824";
        g.lineWidth = 2.4;
        g.beginPath(); g.arc(bx, by, 10, 0, Math.PI * 2); g.fill(); g.stroke();
        const fl = 6.5 + Math.sin(animTime * 11 + c * 2) * 1.6;
        g.fillStyle = "#ff7b33";
        g.beginPath(); g.arc(bx, by - 2, fl, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#ffe270";
        g.beginPath(); g.arc(bx, by - 3, fl * 0.52, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    }

    // 6. Live Maze Route Preview (dashed path from Entrance -> Sanctum)
    if (showPathPreview && state.phase === "prep") {
      const pInfo = Sim.getMazePathInfo(state);
      const pts = pInfo.activeOpen ? pInfo.activePath : pInfo.anyPath;
      if (pts && pts.length > 1) {
        g.save();
        g.strokeStyle = pInfo.activeOpen ? "rgba(104, 198, 255, 0.45)" : "rgba(244, 185, 76, 0.45)";
        g.lineWidth = 5;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.setLineDash([12, 10]);
        g.lineDashOffset = -animTime * 34;
        g.beginPath();
        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
        g.stroke();
        g.restore();
      }
    }

    // 7. Builder Mode Grid Overlay & Hover Preview
    if (isBuilderMode(mode) && state.phase === "prep") {
      g.save();
      g.strokeStyle = "rgba(130, 165, 225, 0.16)";
      g.lineWidth = 1.5;
      for (let r = 1; r < map.rows - 1; r++) {
        for (let c = 1; c < map.cols - 1; c++) {
          if (!map.tiles[r][c].fixed) {
            g.strokeRect(c * T + 2, r * T + 2, T - 4, T - 4);
          }
        }
      }
      const hc = DMap.worldToCell(hoverWorld.x, hoverWorld.y);
      const hCell = DMap.getCell(map, hc.c, hc.r);
      if (hCell && mode!=='build_door_h' && mode!=='build_door_v' && !(mode==='repair_structure'&&repairDraft)) {
        const hx = hc.c * T, hy = hc.r * T;
        const stoneSite=mode==="build_toy_stone"?Sim.inspectToyStoneSite(state,hoverWorld.x,hoverWorld.y):null;
        const pistonSite=mode==="build_toy_piston"?Sim.inspectToyPistonSite(state,hoverWorld.x,hoverWorld.y):null;
        const beltSite=mode==="build_toy_belt"?Sim.inspectToyConveyorSite(state,hoverWorld.x,hoverWorld.y):null;
        const wallMaterial=({demolish:"demolish",build_wall:"stone",build_barricade:"wood"})[mode];
        const wallSite=mode==="move_structure"?(structureMoveSource?Sim.structureMovePlan(state,structureMoveSource,hoverWorld.x,hoverWorld.y):Sim.structureMoveTarget(state,hoverWorld.x,hoverWorld.y)):mode==="demolish"?demolitionTarget(hoverWorld.x,hoverWorld.y):wallMaterial?Sim.inspectWallSite(state,hoverWorld.x,hoverWorld.y,wallMaterial):null;
        const canEdit = mode==="repair_structure"?true:wallSite?wallSite.ok:pistonSite?pistonSite.ok:beltSite?beltSite.ok:mode==="build_generator"?Boolean(hCell.geothermalSite||hCell.generatorId):stoneSite?stoneSite.ok:!hCell.fixed;
        g.strokeStyle = canEdit ? "#52d697" : "#ef665b";
        g.fillStyle = canEdit ? "rgba(82, 214, 151, 0.18)" : "rgba(239, 102, 91, 0.18)";
        g.lineWidth = 3.5;
        g.fillRect(hx + 2, hy + 2, T - 4, T - 4);
        g.strokeRect(hx + 2, hy + 2, T - 4, T - 4);

        g.fillStyle = canEdit ? "#d8ffec" : "#ffb5ae";
        g.font = "bold 15px Microsoft YaHei, sans-serif";
        g.textAlign = "center";
        let label = wallSite&&!wallSite.ok?wallSite.reason:pistonSite&&!pistonSite.ok?pistonSite.reason:beltSite&&!beltSite.ok?beltSite.reason:stoneSite&&!stoneSite.ok?stoneSite.reason:"不可编辑";
        if(stoneSite){g.beginPath();g.arc(stoneSite.stone?.x??stoneSite.p.x,stoneSite.stone?.y??stoneSite.p.y,stoneSite.stone?.radius??Sim.TOY_ROCK_RADIUS,0,Math.PI*2);g.stroke();}
        if (canEdit) {
          if(wallSite?.action==="furniture")label="拆除家具并回收材料";
          else if(mode==="demolish")label=wallSite.label;
          else if(mode==="move_structure")label=structureMoveSource?tr("点击放置","Place here"):tr("点击选择","Select object");
          else if(mode==="repair_structure")label=tr("点击 / 拖拽修理","Click / Drag to Repair");
          else if (["build_wall","build_barricade"].includes(mode)) label = mode==="build_barricade"?`🪵 木障 · ${wallSite?.brickCost??3}建材`: `🧱 石墙 · ${wallSite?.brickCost??3}建材${wallSite?.goldCost?`+${wallSite.goldCost}金`:""}`;
          else if (mode === "build_gate_a") label = "🚪 放置/切换 A闸门";
          else if (mode === "build_gate_b") label = "🚪 放置/切换 B闸门";
          else if (mode === "build_slope") label = hCell.slope ? "🪜 点击旋转下坡方向 / 拆除" : "🪜 修筑阶梯坡道 (4金·顺坡加速滚石)";
          else if(mode==="build_toy_stone")label=stoneSite?.action==="removed"?"🪨 收回圆石": (Sim.constructionStock(state,"stone")?"🪨 圆石 · 免费":"🪨 圆石（22金+6建材）");
          else if(mode==="build_toy_piston")label=Sim.constructionStock(state,"piston")?"⚙ 单格活塞 · 免费 · -2电力":"⚙ 单格活塞 · 18金+6建材 · -2电力";
          else if(mode==="build_toy_belt")label=hCell.conveyor?`⇄ 动力地板：${hCell.conveyor} · 再点转向` : (Sim.constructionStock(state,"belt")?"⇄ 动力地板 · 免费 · -1电力":"⇄ 动力地板 · 7金+3建材 · -1电力");
          else if (mode === "build_generator") {
            const hasGen = (state.generators || []).some(gen => gen.hp > 0 && gen.c === hc.c && gen.r === hc.r);
            label = hasGen ? "拆除发电机" : hCell.geothermalSite ? `地热发电机 · ${Sim.constructionStock(state,"generator")?"库存 · 免费":Sim.GENERATOR_COST+"金+10建材"} · +${Sim.GENERATOR_POWER}电力` : "仅可建在带⚡标记的地热岩面上";
          }
          else if (mode === "build_facility") {
            const fd = Sim.getFacilityDef(pendingFacilityId);
            label = fd ? `🏛 ${fd.name}` : "🏛 铺设设施";
          } else if (mode === "move_chest") {
            label = selectedChestId ? "💰 点击放置宝箱" : "💰 点击选中宝箱";
          }
        }
        g.fillText((globalThis.GameI18n?.text || (text=>text))(label), hx + T * 0.5, hy - 10);
      }
      g.restore();
    }

    // 8. Chests
    for (const ch of state.chests) {
      g.save();
      g.translate(ch.x, ch.y);
      const isChestSel = (mode === "move_chest" && selectedChestId === ch.id) || (selectedUnit?.kind === "opened_chest" && selectedUnit.id === ch.id);
      if (isChestSel) {
        g.strokeStyle = "#52d697";
        g.lineWidth = 3.5;
        g.beginPath(); g.arc(0, 0, 48, 0, Math.PI * 2); g.stroke();
      }
      window.EstateProps.contactShadow(g,"rect",-38,-7,76,36,5);
      if(ch.ceilingRailId)g.translate(0,-28);
      const pose=ch.mimicTrapId?Sim.mimicChestPose(state,ch):null;
      if(pose&&(pose.open>0||pose.lunge>0||pose.spent)){
        try{drawMimicJaw(g,pose);}catch(error){
          // A single decorative sprite must never abort the tactical canvas.
          if(window.__abyssMimicPaintFault?.message!==String(error?.message||error)){
            window.__abyssMimicPaintFault={message:String(error?.message||error),stack:String(error?.stack||error),id:ch.id};console.warn("Mimic sprite fallback",error);
          }
          g.fillStyle="#24171c";g.fillRect(-22,-20,44,34);g.fillStyle="#b87433";g.fillRect(-22,-25,44,10);g.fillRect(-22,5,44,10);g.fillStyle="#f5e3bd";for(let i=0;i<5;i++){g.fillRect(-18+i*8,-15,4,5);g.fillRect(-18+i*8,0,4,5);}
        }
        if(pose.active){const tr=state.traps.find(t=>t.id===ch.mimicTrapId);g.fillStyle="#28222a";g.fillRect(-24,20,48,5);g.fillStyle="#88c98a";g.fillRect(-24,20,48*Math.max(0,Math.min(1,(tr?.mimicHp??Sim.getTrapDef("t_mimic").maxHp)/Sim.getTrapDef("t_mimic").maxHp)),5);}
      }else{
        window.EstateProps.drawChestSprite(g,Boolean(ch.looted),false);
      }
      if(ch.mimicTrapId){
        if(selectedUnit?.kind==="trap"&&selectedUnit.id===ch.mimicTrapId){
          g.strokeStyle="#ffd859";g.lineWidth=2;g.beginPath();g.roundRect(-42,-36,84,68,6);g.stroke();
        }
        g.restore();continue;
      }

      if (!ch.looted) {
        // Estate chests are ordinary objects; tutorial guidance is drawn separately.
        if(!state.homeLevel){
          g.strokeStyle = "rgba(255, 216, 89, 0.58)";
          g.lineWidth = 2.4;
          g.beginPath(); g.arc(0, 0, 42 + Math.sin(animTime * 4) * 3, 0, Math.PI * 2); g.stroke();
        }
        g.fillStyle = "#ffe694";
        g.font = `bold ${15/Math.max(.12,cam.zoom)}px Microsoft YaHei, sans-serif`;
        g.textAlign = "center";
        g.fillText((globalThis.GameI18n?.text || (text=>text))("宝箱"), 0, -30);
      } else {
        g.fillStyle = "#9c9082";
        g.font = `bold ${15/Math.max(.12,cam.zoom)}px Microsoft YaHei, sans-serif`;
        g.textAlign = "center";
        g.fillText((globalThis.GameI18n?.text || (text=>text))("空的宝箱"), 0, -44);
      }
      g.restore();
    }

    // 9. Mechanical Gates (Group A Brass / Group B Arcane Cyan)
    if(state.phase==='prep'&&(mode==='build_door_h'||mode==='build_door_v')){
      const {c,r}=DMap.worldToCell(hoverWorld.x,hoverWorld.y),vertical=mode==='build_door_v';
      const quote=Sim.homeDoorPlacement(state,hoverWorld.x,hoverWorld.y,vertical);
      g.save();g.globalAlpha=.55;window.EstateBuildArt.drawDoor(g,{x:c*T,y:r*T,w:(vertical?1:2)*T,h:(vertical?2:1)*T,closed:true,hp:90},T);
      g.globalAlpha=1;g.strokeStyle=quote.ok?'#52d697':'#ec8a7c';g.lineWidth=3;g.strokeRect(c*T+2,r*T+2,(vertical?1:2)*T-4,(vertical?2:1)*T-4);
      g.fillStyle=quote.ok?'#d8ffec':'#ffb5ae';g.font='bold 15px Microsoft YaHei, sans-serif';g.textAlign='center';
      g.fillText((globalThis.GameI18n?.text || (text=>text))(quote.ok?`双格门 · ${vertical?'1×2':'2×1'}格 · 18金+4建材`:quote.reason),(c+(vertical?.5:1))*T,r*T-10);g.restore();
    }
    for (const gt of state.gates) {
      if(gt.frontDoor){window.drawHomeFrontDoor(g,state,cam.zoom);continue;}
      if(gt.builtDoor){window.EstateBuildArt.drawDoor(g,gt,T,selectedUnit?.id===gt.id);continue;}
      g.save();
      const isGroupA = gt.group === "A";
      const accent = isGroupA ? "#f4b94c" : "#68c6ff";
      if (gt.closed) {
        g.fillStyle = isGroupA ? "rgba(92, 56, 30, 0.92)" : "rgba(28, 54, 82, 0.92)";
        g.strokeStyle = accent;
        g.lineWidth = 3.5;
        g.fillRect(gt.x + 4, gt.y + 4, gt.w - 8, gt.h - 8);
        g.strokeRect(gt.x + 4, gt.y + 4, gt.w - 8, gt.h - 8);
        g.strokeStyle = "#e8eef7";
        g.lineWidth = 3;
        for (let gx = gt.x + 18; gx < gt.x + gt.w - 10; gx += 18) {
          g.beginPath(); g.moveTo(gx, gt.y + 8); g.lineTo(gx, gt.y + gt.h - 8); g.stroke();
        }
      } else {
        g.strokeStyle = accent;
        g.lineWidth = 2.8;
        g.setLineDash([8, 6]);
        g.strokeRect(gt.x + 6, gt.y + 6, gt.w - 12, gt.h - 12);
        g.setLineDash([]);
      }
      g.fillStyle = accent;
      g.font = "bold 15px Microsoft YaHei, sans-serif";
      g.textAlign = "center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))(`${gt.closed ? "🔒" : "🔓"}${gt.group}闸`), gt.x + gt.w * 0.5, gt.y + 20);
      g.restore();
    }

    // 10. Hero Current Intended Paths
    for (const h of state.heroes) {
      if (!h.active || h.hp <= 0 || !h.path || h.path.length === 0) continue;
      g.save();
      g.strokeStyle = h.retreating ? "rgba(255, 215, 80, 0.72)" : (h.cls === "assassin" ? "rgba(190, 130, 255, 0.42)" : "rgba(243, 181, 74, 0.35)");
      g.lineWidth = h.retreating ? 4.5 : 3;
      g.setLineDash([8, 8]);
      g.beginPath();
      g.moveTo(h.x, h.y);
      for (const wp of h.path) g.lineTo(wp.x, wp.y);
      g.stroke();
      g.restore();
    }

    // 11. Fire Zones
    const viewPad = T * 1.5;
    const vx0 = cam.x - LOGICAL_W / (2 * cam.zoom) - viewPad, vx1 = cam.x + LOGICAL_W / (2 * cam.zoom) + viewPad;
    const vy0 = cam.y - LOGICAL_H / (2 * cam.zoom) - viewPad, vy1 = cam.y + LOGICAL_H / (2 * cam.zoom) + viewPad;
    for(const fz of state.fireZones){
      const fr=(fz.radius||60)+24;
      if(fz.x+fr<vx0||fz.x-fr>vx1||fz.y+fr<vy0||fz.y-fr>vy1)continue;
      Sprites.drawCombatFireZone(g,fz,state.time);
    }
    // Fixed world-space frost warning. No prediction of an actor's future position.
    for(const h of state.heroes){
      const a=h.pendingAction;
      if(a?.id!=="frost_bolt"||!Number.isFinite(a.aimX)||!Number.isFinite(a.aimY))continue;
      const r=Sim.HERO_SKILLS.frost_bolt.radius;
      const prog=1-Math.max(0,Math.min(1,a.remaining/.7));
      if(window.CombatVFX?.frostWarning)window.CombatVFX.frostWarning(g,a.aimX,a.aimY,r,prog,animTime);
    }
    for(const f of state.healWaves||[]){
      if(!f.frost)continue;
      const alpha=Math.max(0,Math.min(1,f.life/(f.maxLife||.65)));
      if(window.CombatVFX?.frostNova)window.CombatVFX.frostNova(g,f.x,f.y,f.radius,alpha,animTime);
    }

    // Pass A: Flush floor traps (spikes, trapdoors, lava pits, shock plates) render under the water sheet
    // so unactivated floor spikes and closed trapdoors are visibly submerged when flooded.
    const isFlushTrap=(t)=>t==="t_spikes"||t==="t_trapdoor"||t==="t_lava_pit"||t==="t_shock"||t==="t_frost_bomb";
    const renderTrapEntry=(tr)=>{
      // Two whole tiles of padding retain direction arrows, labels and the
      // device's visible extent at the viewport edge.
      const cell=DMap.worldToCell(tr.x,tr.y);
      if(state.homeLevel&&!visible(cell.c,cell.r))return;
      const def = Sim.getTrapDef(tr.type);
      if (!def||tr.type==="t_mimic"||Sim.isPitBottomSpike(state,tr)) return; // The physical chest IS the mimic; never cover it with a trap tile.
      g.save();
      const unpowered = tr.powered === false;
      const broken=tr.integrity===0;
      const ball=tr.type==="t_boulder"?(state.boulders||[]).find(b=>b.sourceTrapId===tr.id&&b.life>0):null;
      const armed=!unpowered&&!broken&&!tr.spent&&(tr.type!=="t_boulder"||ball?.docked)&&(tr.manualActive||tr.cd<=0&&(!(tr.controlMode==="manual"&&tr.type!=="t_boulder")||tr.manualLatched));
      if(unpowered||broken)g.globalAlpha=.48;
      const isSel = selectedUnit && selectedUnit.kind === "trap" && selectedUnit.id === tr.id;
      if(tr.type==="t_spikes"){drawFloorSpikes(g,tr,T,broken,unpowered,isSel);g.restore();return;}
      if(tr.type==="t_trapdoor"||tr.type==="t_lava_pit"){drawFloorPit(g,tr,T,broken,unpowered,isSel);g.restore();return;}
      const col=tr.type==="t_boulder"?"#ffb86c":tr.type==="t_shock"?"#6ec4ff":"#ff9b78";
      const drawDevice=({t_shock:'drawShock',t_mimic:'drawMimic',t_faucet:'drawFaucet',t_frost_bomb:'drawFrostLauncher'})[tr.type];
      const deviceDrawn=drawDevice&&window.EstateBuildArt[drawDevice](g,tr,T,tr.type==="t_shock"?electricAnimTime:animTime,isSel,state);
      if(!deviceDrawn){
      g.fillStyle = tr.flash > 0 ? "rgba(255, 255, 255, 0.25)" : "rgba(18, 23, 38, 0.72)";
      g.strokeStyle = isSel ? "#ffd859" : (unpowered ? "#ef665b" : (armed ? col : "rgba(165, 175, 200, 0.4)"));
      g.lineWidth = isSel ? 3.5 : (armed ? 2.5 : 1.6);
      g.setLineDash(armed ? [8, 6] : [4, 6]);
      if(tr.gridModule){g.fillRect(tr.x-T/2+2,tr.y-T/2+2,T-4,T-4);g.strokeRect(tr.x-T/2+2,tr.y-T/2+2,T-4,T-4);}else{g.beginPath();g.arc(tr.x,tr.y,def.radius,0,Math.PI*2);g.fill();g.stroke();}
      g.setLineDash([]);
      }
      if(Sim.isShockTrapLive(tr)&&!deviceDrawn){
        g.fillStyle="rgba(105,198,255,.18)";g.strokeStyle="#78e5ff";g.lineWidth=2;
        if(tr.gridModule){g.fillRect(tr.x-T/2+2,tr.y-T/2+2,T-4,T-4);g.strokeRect(tr.x-T/2+2,tr.y-T/2+2,T-4,T-4);}else{g.beginPath();g.arc(tr.x,tr.y,def.radius,0,Math.PI*2);g.fill();g.stroke();}
      }
      if (tr.type === "t_boulder") {
        const dx = tr.dirX != null ? tr.dirX : 1;
        const dy = tr.dirY != null ? tr.dirY : 0;
        const tipX = tr.x + dx * 120;
        const tipY = tr.y + dy * 120;
        g.strokeStyle = armed ? "rgba(255, 184, 108, 0.78)" : "rgba(180, 175, 195, 0.35)";
        g.lineWidth = 3;
        g.setLineDash([7, 5]);
        g.beginPath(); g.moveTo(tr.x, tr.y); g.lineTo(tipX, tipY); g.stroke();
        g.setLineDash([]);
        const ang = Math.atan2(dy, dx);
        g.fillStyle = armed ? "#ffb86c" : "#8e88a3";
        g.beginPath();
        g.moveTo(tipX, tipY);
        g.lineTo(tipX - Math.cos(ang - 0.45) * 14, tipY - Math.sin(ang - 0.45) * 14);
        g.lineTo(tipX - Math.cos(ang + 0.45) * 14, tipY - Math.sin(ang + 0.45) * 14);
        g.closePath();
        g.fill();
      }

      const modeTag = "";
      if(deviceDrawn){
        if(isSel||broken||unpowered){g.fillStyle=broken?'#ffad9d':unpowered?'#e1bb87':'#f4e5ba';g.font='bold 11px Microsoft YaHei,sans-serif';g.textAlign='center';g.fillText((globalThis.GameI18n?.text || (text=>text))(broken?'损坏':unpowered?'无供电':tr.type==='t_shock'?'电极板':tr.type==='t_faucet'?'水龙头':tr.type==='t_frost_bomb'?'寒霜炸弹':'宝箱怪'),tr.x,tr.y+T*.48);}
        g.restore();return;
      }
      const labelTxt = tr.type === "t_mimic" ? (tr.spent?"🎁空箱":"🎁拟态") : tr.type === "t_boulder" ? "🪨滚石" : (tr.type === "t_shock" ? (tr.shorted?"⚡短路":"⚡电阱") :
        tr.type==="t_trapdoor" ? (tr.waterFilled?"💧蓄水翻板":"🕳翻板") :
        tr.type==="t_frost_bomb" ? "❄️寒霜炸弹" :
        tr.type==="t_faucet" ? (tr.faucetOpen?"🚰放水中":"🚰水龙头") :
        tr.type==="t_lava_pit" ? "🌋地热坑" : "🗡地刺");
      if(tr.type==="t_faucet"&&tr.faucetOpen&&tr.integrity!==0&&!state.paused&&!state.toyPreview){
        const p=(animTime*1.8)%1;
        g.save();
        g.strokeStyle=`rgba(120,220,245,${0.75*(1-p)})`;g.lineWidth=2.2;
        g.beginPath();g.ellipse(tr.x,tr.y+12,10+p*18,6+p*10,0,0,Math.PI*2);g.stroke();
        g.restore();
      }
      if(tr.type==="t_frost_bomb"&&tr.frostBomb){
        const p=1-Math.max(0,tr.frostBomb.timer/Math.max(0.01,tr.frostBomb.max||0.85));
        g.save();
        g.strokeStyle="rgba(130,228,255,0.85)";g.lineWidth=2.5;
        g.beginPath();g.arc(tr.x,tr.y,14+p*18,0,Math.PI*2);g.stroke();
        g.fillStyle="#b8f4ff";g.beginPath();g.arc(tr.x,tr.y-p*14,8+p*5,0,Math.PI*2);g.fill();
        g.restore();
      }
      g.fillStyle = broken ? "#ff8475" : (unpowered ? "#ff8b80" : (armed ? col : "#9ba4bd"));
      g.font = "bold 14px Microsoft YaHei, sans-serif";
      g.textAlign = "center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))(`${modeTag}${labelTxt}`), tr.x, tr.y + 4);
      if(broken){
        g.fillStyle="#ff8475";g.font="bold 12px Microsoft YaHei,sans-serif";
        g.fillText((globalThis.GameI18n?.text || (text=>text))("🔧损坏·需维修"),tr.x,tr.y+20);
      }else if(unpowered){
        g.fillStyle="#ff685e";g.font="bold 12px Microsoft YaHei,sans-serif";
        g.fillText((globalThis.GameI18n?.text || (text=>text))("⚡断电"),tr.x,tr.y+20);

      }else if(tr.type==="t_faucet"){
        g.fillStyle="#aeb9d6";g.font="11px Microsoft YaHei,sans-serif";
        g.fillText((globalThis.GameI18n?.text || (text=>text))(tr.faucetOpen?"手动 · 放水中":"手动 · 已关闭"),tr.x,tr.y+20);
      }else if(tr.type==="t_boulder"&&!ball?.docked){
        g.fillStyle="#e3bf87";g.font="11px Microsoft YaHei,sans-serif";
        g.fillText((globalThis.GameI18n?.text || (text=>text))(ball?.pitState?"落坑·待回收":ball?.returning?"绞盘回收中":ball?.returnBlocked?"回收受阻":ball?"石球在外":"待装填"),tr.x,tr.y+20);
      }else if(tr.controlMode==="manual"&&tr.type!=="t_boulder"){
        g.fillStyle=tr.manualActive?"#ffbd9b":tr.manualLatched?"#f3d88c":"#aeb9d6";g.font="bold 12px Microsoft YaHei,sans-serif";
        g.fillText((globalThis.GameI18n?.text || (text=>text))(tr.manualActive?"持续开启 · 危险":tr.manualLatched?"已开启 · 等待就绪":"已关闭"),tr.x,tr.y+20);
      }else if(!armed){
        g.font="11px Microsoft YaHei,sans-serif";
        g.fillText((globalThis.GameI18n?.text || (text=>text))(`${tr.cd.toFixed(1)}s · 复位中`),tr.x,tr.y+20);
      }else{
        g.fillStyle="#aeb9d6";g.font="10.5px Microsoft YaHei,sans-serif";
        g.fillText((globalThis.GameI18n?.text || (text=>text))(tr.type==="t_spikes"?"尖刺缩回":tr.controlMode==="manual"?"待命·单次发射":"完好·自动循环"),tr.x,tr.y+20);
      }
      g.restore();
    };
    for (const tr of (state.traps || [])) {
      if(isFlushTrap(tr.type))renderTrapEntry(tr);
    }

    // Rain, charged puddles and gas are drawn at their actual world-space
    // positions. The warning is observable BEFORE a later flame causes blast.
    const openShafts=(state.traps||[]).filter(t=>(t.pitStage==="open"||pitOpenness(t)>.25)&&(t.type==="t_trapdoor"||t.type==="t_lava_pit"));
    const clipShaftSurface=(shafts=openShafts)=>{
      g.save();
      if(shafts.length){
        g.beginPath();g.rect(-T,-T,(map.cols+2)*T,(map.rows+2)*T);
        for(const t of shafts)g.rect(t.x-T/2,t.y-T/2,T,T);
        g.clip("evenodd");
      }
    };
    clipShaftSurface();
    const waterView={left:cam.x-LOGICAL_W/(2*cam.zoom),right:cam.x+LOGICAL_W/(2*cam.zoom),top:cam.y-LOGICAL_H/(2*cam.zoom),bottom:cam.y+LOGICAL_H/(2*cam.zoom)};
    // Ground-only battle scars: draw below water, ice and other surface effects.
    if (state.battleScars?.length) {
      const buildFireTexture = (r, seed) => {
        // Bake once per scar into a 256x224 offscreen texture:
        // radial blast shockwave streaks + recessed crater rim + organic smoke puffs + flying charred debris.
        const reach = r * 1.95;
        const w = 256, h = 224;
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const cg = c.getContext("2d");
        const cx = w * 0.46, cy = h * 0.5;
        const sc = (w * 0.48) / reach;
        let st = (seed * 2654435761) >>> 0;
        const rnd = () => { st = (st * 1664525 + 1013904223) >>> 0; return (st >>> 8) / 16777216; };
        const puff = (px, py, rad, inner, mid, outer) => {
          const gr = cg.createRadialGradient(px, py, rad * 0.04, px, py, rad);
          gr.addColorStop(0, inner);
          gr.addColorStop(0.5, mid);
          gr.addColorStop(1, outer);
          cg.fillStyle = gr;
          cg.beginPath(); cg.arc(px, py, rad, 0, Math.PI * 2); cg.fill();
        };

        // 1. Wide shockwave soot ring (soft outer blast pressure rim)
        const ringR = r * 1.18 * sc;
        const ringG = cg.createRadialGradient(cx, cy, ringR * 0.42, cx, cy, ringR * 1.32);
        ringG.addColorStop(0, "rgba(18, 10, 14, 0.34)");
        ringG.addColorStop(0.52, "rgba(28, 14, 16, 0.24)");
        ringG.addColorStop(0.78, "rgba(42, 18, 16, 0.14)");
        ringG.addColorStop(1, "rgba(20, 10, 14, 0)");
        cg.save();
        cg.translate(cx, cy); cg.scale(1.16, 0.90);
        cg.fillStyle = ringG;
        cg.beginPath(); cg.arc(0, 0, ringR * 1.32, 0, Math.PI * 2); cg.fill();
        cg.restore();

        // 2. High-velocity radial blast streaks (18 feathered soot plumes shooting outward from epicenter)
        const streakCount = 18;
        for (let k = 0; k < streakCount; k++) {
          const a = (k / streakCount) * Math.PI * 2 + (rnd() - 0.5) * 0.26;
          const dirBoost = Math.cos(a) > 0 ? 1.28 : 0.92;
          const len = r * (0.95 + rnd() * 0.85) * dirBoost * sc;
          const width = r * (0.10 + rnd() * 0.14) * sc;
          const al = 0.18 + rnd() * 0.16;
          cg.save();
          cg.translate(cx, cy);
          cg.rotate(a);
          const sg = cg.createLinearGradient(0, 0, len, 0);
          sg.addColorStop(0, `rgba(14, 8, 12, ${(al * 1.15).toFixed(3)})`);
          sg.addColorStop(0.45, `rgba(26, 14, 16, ${(al * 0.72).toFixed(3)})`);
          sg.addColorStop(1, "rgba(20, 10, 14, 0)");
          cg.fillStyle = sg;
          cg.beginPath();
          cg.moveTo(0, -width * 0.42);
          cg.quadraticCurveTo(len * 0.45, -width * 0.82, len, 0);
          cg.quadraticCurveTo(len * 0.45, width * 0.82, 0, width * 0.42);
          cg.closePath();
          cg.fill();
          cg.restore();
        }

        // 3. Organic overlapping mid-blast smoke & warm burnt-sienna scorch puffs
        for (let k = 0; k < 16; k++) {
          const a = rnd() * Math.PI * 2;
          const dist = Math.pow(rnd(), 0.75) * r * 0.72 * sc;
          const px = cx + Math.cos(a) * dist * 1.14;
          const py = cy + Math.sin(a) * dist * 0.88;
          const rad = r * (0.22 + rnd() * 0.26) * sc;
          const warm = k % 3 === 0;
          const al = warm ? (0.14 + rnd() * 0.10) : (0.12 + rnd() * 0.12);
          puff(px, py, rad,
            warm ? `rgba(116,44,20,${al.toFixed(3)})` : `rgba(16,10,14,${al.toFixed(3)})`,
            warm ? `rgba(68,24,16,${(al * 0.42).toFixed(3)})` : `rgba(22,12,16,${(al * 0.45).toFixed(3)})`,
            "rgba(16,10,14,0)");
        }

        // 4. Recessed explosion crater core (subtle lower-right rim highlight + deep sunken dark pit)
        const pitR = r * 0.42 * sc;
        cg.save();
        cg.translate(cx, cy); cg.scale(1.12, 0.88);
        // Subtle blown-out crater lip highlight on bottom-right edge for sunken depth
        const lipG = cg.createRadialGradient(pitR * 0.18, pitR * 0.22, pitR * 0.55, 0, 0, pitR * 1.32);
        lipG.addColorStop(0, "rgba(0,0,0,0)");
        lipG.addColorStop(0.72, "rgba(218, 178, 146, 0.18)");
        lipG.addColorStop(1, "rgba(218, 178, 146, 0)");
        cg.fillStyle = lipG;
        cg.beginPath(); cg.arc(0, 0, pitR * 1.32, 0, Math.PI * 2); cg.fill();
        // Deep sunken dark charcoal pit
        const pitG = cg.createRadialGradient(-pitR * 0.12, -pitR * 0.12, pitR * 0.08, 0, 0, pitR * 1.05);
        pitG.addColorStop(0, "rgba(8, 5, 10, 0.86)");
        pitG.addColorStop(0.58, "rgba(18, 11, 16, 0.68)");
        pitG.addColorStop(0.88, "rgba(38, 22, 22, 0.28)");
        pitG.addColorStop(1, "rgba(20, 12, 16, 0)");
        cg.fillStyle = pitG;
        cg.beginPath(); cg.arc(0, 0, pitR * 1.05, 0, Math.PI * 2); cg.fill();
        cg.restore();

        // 5. Tapered organic floor fissures radiating from the sunken pit (fading naturally outward)
        const crackCount = 7;
        for (let k = 0; k < crackCount; k++) {
          const a = (k / crackCount) * Math.PI * 2 + (rnd() - 0.5) * 0.42;
          const l1 = r * (0.36 + rnd() * 0.22) * sc;
          const l2 = r * (0.72 + rnd() * 0.44) * sc;
          const a2 = a + (rnd() - 0.5) * 0.36;
          const x0 = cx + Math.cos(a) * pitR * 0.35, y0 = cy + Math.sin(a) * pitR * 0.28;
          const x1 = cx + Math.cos(a) * l1 * 1.12, y1 = cy + Math.sin(a) * l1 * 0.88;
          const x2 = cx + Math.cos(a2) * l2 * 1.16, y2 = cy + Math.sin(a2) * l2 * 0.90;
          const cgLine = cg.createLinearGradient(x0, y0, x2, y2);
          cgLine.addColorStop(0, "rgba(10, 6, 12, 0.72)");
          cgLine.addColorStop(0.6, "rgba(16, 10, 14, 0.38)");
          cgLine.addColorStop(1, "rgba(16, 10, 14, 0)");
          // Faint bevel highlight beside crack
          cg.strokeStyle = "rgba(220, 186, 158, 0.13)";
          cg.lineWidth = 2.0; cg.lineCap = "round"; cg.lineJoin = "round";
          cg.beginPath(); cg.moveTo(x0 + 1, y0 + 1.2); cg.lineTo(x1 + 1, y1 + 1.2); cg.lineTo(x2 + 1, y2 + 1.2); cg.stroke();
          cg.strokeStyle = cgLine;
          cg.lineWidth = 1.8;
          cg.beginPath(); cg.moveTo(x0, y0); cg.lineTo(x1, y1); cg.lineTo(x2, y2); cg.stroke();
        }

        // 6. Blasted debris chips, soot dust & faint warm ember flecks at epicenter
        for (let k = 0; k < 68; k++) {
          const a = rnd() * Math.PI * 2;
          const dist = Math.pow(rnd(), 0.72) * r * 1.38 * sc;
          const dirBoost = Math.cos(a) > 0 ? 1.24 : 0.92;
          const px = cx + Math.cos(a) * dist * dirBoost;
          const py = cy + Math.sin(a) * dist * 0.88;
          const grR = (0.9 + rnd() * 2.4) * sc;
          if (k < 6) {
            // Subtle warm embers inside crater pit
            const ea = rnd() * Math.PI * 2, ed = rnd() * pitR * 0.58;
            puff(cx + Math.cos(ea) * ed, cy + Math.sin(ea) * ed * 0.85, 3.6 * sc, "rgba(255,148,54,0.62)", "rgba(220,86,28,0.22)", "rgba(220,86,28,0)");
          } else {
            cg.fillStyle = k % 5 === 0
              ? `rgba(88,76,78,${(0.28 + rnd() * 0.25).toFixed(2)})`
              : `rgba(18,10,14,${(0.22 + rnd() * 0.30).toFixed(2)})`;
            cg.beginPath();
            cg.ellipse(px, py, grR * 1.3, grR * 0.75, a, 0, Math.PI * 2);
            cg.fill();
          }
        }
        const dw = reach * 2.08, dh = reach * 2.08 * (h / w);
        return { canvas: c, dw, dh, ox: -dw * 0.46, oy: -dh * 0.5 };
      };
      const scars = state.battleScars;
      const fireCache = drawWorld._fireScarCache || (drawWorld._fireScarCache = new WeakMap());
      for (let i = 0; i < scars.length; i++) {
        const s = scars[i];
        if (s._tex) delete s._tex;
        const r = s.radius || 52;
        if (s.x + r * 2.2 < waterView.left || s.x - r * 2.2 > waterView.right || s.y + r * 2.2 < waterView.top || s.y - r * 2.2 > waterView.bottom) continue;
        g.save();
        g.translate(s.x, s.y);
        g.rotate(s.angle || 0);
        if (s.kind === "fire") {
          let tex = fireCache.get(s);
          if (!tex) { tex = buildFireTexture(r, s.seed || (i + 17)); fireCache.set(s, tex); }
          g.drawImage(tex.canvas, tex.ox, tex.oy, tex.dw, tex.dh);
        } else if (s.kind === "frost") {
          g.fillStyle = "rgba(148, 218, 250, 0.20)";
          g.beginPath(); g.ellipse(0, 0, r * 0.85, r * 0.68, 0, 0, Math.PI * 2); g.fill();
          g.strokeStyle = "rgba(214, 246, 255, 0.36)";
          g.lineWidth = 1.3; g.lineCap = "round";
          g.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = k * Math.PI / 3;
            g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52);
          }
          g.stroke();
        } else if (s.kind === "arrow") {
          // Single cleanly drawn embedded arrow (spaced out rather than clumped)
          g.strokeStyle = "rgba(12, 8, 16, 0.36)"; g.lineWidth = 2.4; g.lineCap = "round";
          g.beginPath(); g.moveTo(-14, 3); g.lineTo(12, 3); g.stroke();
          // Impact chip
          g.fillStyle = "rgba(18, 12, 16, 0.62)";
          g.beginPath(); g.ellipse(12, 0, 3.2, 2.0, 0, 0, Math.PI * 2); g.fill();
          // Steel arrowhead tip
          g.fillStyle = "#9aa4b4";
          g.beginPath(); g.moveTo(13, 0); g.lineTo(7, -2.8); g.lineTo(8.5, 0); g.lineTo(7, 2.8); g.closePath(); g.fill();
          // Warm wooden shaft
          g.strokeStyle = "#b8824d"; g.lineWidth = 2.0;
          g.beginPath(); g.moveTo(-14, 0); g.lineTo(9, 0); g.stroke();
          // Split cream fletching feather
          g.fillStyle = "#e8dfd0";
          g.beginPath(); g.moveTo(-16, -4); g.lineTo(-9, -0.8); g.lineTo(-12, -0.8); g.closePath(); g.fill();
          g.beginPath(); g.moveTo(-16, 4); g.lineTo(-9, 0.8); g.lineTo(-12, 0.8); g.closePath(); g.fill();
        }
        g.restore();
      }
    }
    if(window.CombatVFX?.waterSheet&&state.wetZones?.length)window.CombatVFX.waterSheet(g,state.wetZones,waterAnimTime,state,electricAnimTime,waterView);
    else if(window.CombatVFX?.wet)for(const wet of state.wetZones||[])window.CombatVFX.wet(g,wet,waterAnimTime);
    for(const wet of state.wetZones||[])if(wet.electricTime>0&&wet.electrolysis>0&&wet.x+wet.radius+T>=waterView.left&&wet.x-wet.radius-T<=waterView.right&&wet.y+wet.radius+T>=waterView.top&&wet.y-wet.radius-T<=waterView.bottom)window.CombatVFX?.electrolysis(g,wet,waterAnimTime);
    g.restore();
    if(window.CombatVFX?.doorWaterSeepage)window.CombatVFX.doorWaterSeepage(g,state,waterAnimTime);
    if(window.CombatVFX?.waterActorRipples)window.CombatVFX.waterActorRipples(g,state,waterAnimTime);
    if(window.CombatVFX?.waterSplashes&&state.waterSplashes?.length)window.CombatVFX.waterSplashes(g,state.waterSplashes);
    // Active rolling frost bombs sit above the water surface.
    for(const tr of (state.traps||[])){
      if(tr.type==='t_frost_bomb'&&tr.frostBomb)window.EstateBuildArt.drawFrostBomb(g,tr,T);
    }
    // Raised spike tips poke cleanly above the water surface when active.
    for(const tr of (state.traps||[])){
      if(tr.type!=="t_spikes"||tr.integrity===0||tr.powered===false||!Sim.spikeIsLive(state,tr))continue;
      if(!(state.wetZones||[]).some(w=>w.life>0&&Math.hypot(tr.x-w.x,tr.y-w.y)<=w.radius+12))continue;
      const base=6.3;
      g.save();g.translate(tr.x,tr.y);
      for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
        const x=col*23,y=row*23,tipX=x-2,tipY=y-10;
        for(const [ax,ay,bx,by,color] of [[-base,0,0,-base,"#d3d9de"],[0,-base,base,0,"#8f9ba8"],[base,0,0,base,"#556474"],[0,base,-base,0,"#aab6c0"]]){
          g.fillStyle=color;g.beginPath();g.moveTo(x+ax,y+ay);g.lineTo(x+bx,y+by);g.lineTo(tipX,tipY);g.closePath();g.fill();
        }
        g.strokeStyle="#e7edf0";g.lineWidth=.8;g.beginPath();g.moveTo(x-base,y);g.lineTo(tipX,tipY);g.stroke();
      }
      g.restore();
    }

    // Only a real supporting ice sheet spans the downward-opening hatch.
    const iceHoles=(state.traps||[]).filter(t=>(t.pitStage==="open"||t.iceBroken)&&(t.type==="t_trapdoor"||t.type==="t_lava_pit")&&!Sim.iceSupportsPit(state,t));
    for(const tr of state.traps||[])if(Sim.spikeIsLive(state,tr)&&!iceHoles.some(t=>t.x===tr.x&&t.y===tr.y))iceHoles.push(tr);
    clipShaftSurface(iceHoles);
    if(window.CombatVFX?.iceSheet&&state.iceZones?.length)window.CombatVFX.iceSheet(g,state.iceZones,waterAnimTime,null,state,electricAnimTime,waterView);
    g.restore();
    for(const tr of openShafts)if(tr.iceStress>0&&Sim.iceSupportsPit(state,tr))window.CombatVFX?.iceBridgeCracks(g,tr,T);
    clipShaftSurface();
    // Raised earth remains above the water overlay; the liquid underneath survives.
    for(const b of state.floorBridges||[]){
      if(!b.waterPath||b.life<=0)continue;
      window.CombatVFX?.earthPath(g,b,DMap.TILE);
    }
    // Thick, low resin pool. Identical rendering in the developer lab.
    for(const z of state.glueZones||[]){
      if(window.GlueVisuals)window.GlueVisuals.puddle(g,z,z.x,z.y,z.radius,state.time,Sim.isPointOnIce(state,z.x,z.y,z.radius));
    }
    g.restore();
    for(const cloud of state.gasClouds||[]){
      const cr=(cloud.radius||80)+48;
      if(cloud.x+cr<waterView.left||cloud.x-cr>waterView.right||cloud.y+cr<waterView.top||cloud.y-cr>waterView.bottom)continue;
      window.CombatVFX.gas(g,cloud,state.time);
      g.save();g.globalAlpha*=Math.min(1,cloud.life/1.2);
      g.font="bold 16px Microsoft YaHei,sans-serif";
      g.textAlign="center";g.fillStyle="#ffe6ab";
      g.fillText((globalThis.GameI18n?.text || (text=>text))("⚠可燃气体 · 避火"),cloud.x,cloud.y-cloud.radius*.76-30);
      g.restore();
    }
    for(const sc of state.steamClouds||[]){
      const sr=(sc.radius||80)+24;
      if(sc.x+sr<waterView.left||sc.x-sr>waterView.right||sc.y+sr<waterView.top||sc.y-sr>waterView.bottom)continue;
      window.CombatVFX.steam(g,sc,state.time);
    }
    window.CombatVFX?.airflow?.(g,(state.airflowFx||[]).filter(f=>f.kind!=="bombBlast"));
    // Standing furniture, throne, bookshelf, and slot machine sit above floor water/ice.
    if(state.homeLevel&&window.drawHomeStandingProps){
      const rawGold=Number.isFinite(state.gold)?Math.max(0,Math.floor(state.gold)):0;
      const goldBucket=rawGold<=0?0:rawGold<200?Math.max(10,Math.round(rawGold/20)*20):rawGold<1000?Math.round(rawGold/60)*60:rawGold<4000?Math.round(rawGold/180)*180:Math.round(rawGold/350)*350;
      const furnitureKey=JSON.stringify([goldBucket,DMap.getVaultFloor(map,state.gates).surfaceKey,
        map.homeFurniture.map(f=>[f.id,f.type,f.c,f.r,f.w,f.h,f.facing,!!f.removed,!!f.charred,!!f.extinguished,f.hp<=0?0:f.hp<f.maxHp*.65?1:f.hp<f.maxHp?2:3])]);
      drawCachedWorldDecor(g,'furniture',furnitureKey,p=>window.drawHomeFurniture(p,state,T));
      window.drawHomeStandingProps(g,state,T,{skipFurniture:true});
    }

    // Pass B: Elevated traps & wall-mounted fixtures (faucets, boulder launchers, frost launchers).
    for (const tr of (state.traps || [])) {
      if(!isFlushTrap(tr.type))renderTrapEntry(tr);
    }
    if(window.CombatVFX?.furnitureFires)window.CombatVFX.furnitureFires(g,state,animTime);

    // Arcane mirror: an adjustable physical pane on a short mechanical slide.
    // No wall collision, no physical protection; arrows break it and continue.
    for(const m of state.reflectors||[]){
      if(m.hp<=0)continue;
      const chosen=selectedUnit?.kind==="reflector"&&selectedUnit.id===m.id;
      g.save();
      const ca=Math.cos(m.railAngle||0),sa=Math.sin(m.railAngle||0);
      g.strokeStyle=chosen?"#f5db92":"#5f7180";
      g.globalAlpha=.72;g.lineWidth=4;
      if(Sim.hasReflectorRail(m)){
        const lo=m.railMin??-96,hi=m.railMax??96;
        g.beginPath();g.moveTo(m.originX+ca*lo,m.originY+sa*lo);
        g.lineTo(m.originX+ca*hi,m.originY+sa*hi);g.stroke();
      }      g.globalAlpha=1;
      g.translate(m.x,m.y);g.rotate(m.angle||0);
      g.lineWidth=7;g.strokeStyle=m.hitFlash>0?"#f9c9b7":"#668ba4";
      g.beginPath();g.moveTo(-34,0);g.lineTo(34,0);g.stroke();
      g.lineWidth=3;g.strokeStyle="#cff9ff";
      g.beginPath();g.moveTo(-33,-2);g.lineTo(33,-2);g.stroke();
      g.lineWidth=2;g.strokeStyle="#e6d7a2";
      g.beginPath();g.moveTo(-27,5);g.lineTo(27,5);g.stroke();
      if(chosen){g.strokeStyle="#ffe49a";g.strokeRect(-39,-13,78,26);}
      g.rotate(-(m.angle||0));
      g.fillStyle="#bde9f9";g.font="bold 12px sans-serif";g.textAlign="center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))("◇"+m.hp+"/"+m.maxHp),0,-28);
      g.restore();
    }
    for(const beam of state.reflectedRays||[]){
      window.CombatVFX?.reflectedRay?.(g,beam,animTime);
    }

    // 12b. Arcane Generators
    for (const gen of (state.generators || [])) {
      if (gen.hp <= 0) continue;
      const out = Sim.getGeneratorPower(gen, state.map);
      const isGeo = out > 5;
      const isSel = selectedUnit && selectedUnit.kind === "generator" && selectedUnit.id === gen.id;
      g.save();
      g.translate(gen.x, gen.y);
      if (isSel) {
        g.strokeStyle = "#ffd859";
        g.lineWidth = 3;
        g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2); g.stroke();
      }
      const pulse = 0.85 + Math.sin(animTime * 4.5 + gen.c) * 0.15;
      const glow = g.createRadialGradient(0, -4, 4, 0, -4, 34 * pulse);
      glow.addColorStop(0, isGeo ? "rgba(255, 165, 70, 0.35)" : "rgba(104, 198, 255, 0.32)");
      glow.addColorStop(1, "rgba(104, 198, 255, 0)");
      g.fillStyle = glow;
      g.beginPath(); g.arc(0, -4, 36, 0, Math.PI * 2); g.fill();

      g.fillStyle = gen.hitFlash > 0 ? "#ffb4a8" : gen.shorted ? "#1d2e42" : "#2b3248";
      g.strokeStyle = gen.shorted ? "#6be3ff" : isGeo ? "#ff9b4f" : "#d8a84e";
      g.lineWidth = 3;
      g.beginPath(); g.roundRect(-22, -18, 44, 36, 8); g.fill(); g.stroke();

      g.save();
      g.translate(0, -2);
      g.rotate(gen.shorted ? 0 : animTime * (isGeo ? 3.8 : 2.3));
      g.strokeStyle = "#f4b94c";
      g.lineWidth = 3.2;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        g.beginPath();
        g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        g.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
        g.stroke();
      }
      g.restore();

      g.fillStyle = isGeo ? "#ffd46b" : "#7ee2ff";
      g.strokeStyle = "#141824";
      g.lineWidth = 2;
      g.beginPath(); g.arc(0, -2, 8.5, 0, Math.PI * 2); g.fill(); g.stroke();

      g.fillStyle = isGeo ? "#ffcf73" : "#9be4ff";
      g.font = "bold 12.5px Microsoft YaHei, sans-serif";
      g.textAlign = "center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))(gen.shorted ? "⚡短路停机" : `🔥地热+${out}⚡`), 0, -24);
      g.restore();

      drawBar(g, gen.x, gen.y + 22, 44, 5.5, gen.hp, gen.maxHp, isGeo ? "#ffaa44" : "#68c6ff", null);
    }

    // Visible physical magic barricades and steep temporary ramps.
    for (const d of (state.boulderDefenses || [])) {
      if (d.life <= 0) continue;
      g.save();
      g.translate(d.x, d.y);
      g.rotate(Math.atan2(d.dirY, d.dirX));
      g.globalAlpha = Math.min(1, d.life * 3);
      if (d.kind === "ramp") {
        g.fillStyle = "rgba(113,157,215,0.67)";
        g.strokeStyle = "#d9efff";
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(-33,-29); g.lineTo(34,0); g.lineTo(-33,29); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(-21,0); g.lineTo(20,0); g.moveTo(11,-9); g.lineTo(20,0); g.lineTo(11,9); g.stroke();
      } else {
        g.fillStyle = "rgba(121,171,235,0.42)";
        g.strokeStyle = "#a8d6ff";
        g.lineWidth = 5;
        g.beginPath(); g.moveTo(0,-42); g.lineTo(17,-27); g.lineTo(17,27); g.lineTo(0,42);
        g.lineTo(-17,27); g.lineTo(-17,-27); g.closePath(); g.fill(); g.stroke();
      }
      g.restore();
    }

    for(const b of state.detachedBombs||[]){
      if(b.timer<=0)continue;
      const lift=b.z||0,speed=Math.hypot(b.vx,b.vy)||1;
      g.save();g.fillStyle="rgba(12,9,15,.4)";
      g.beginPath();g.ellipse(b.x,b.y,Math.max(6,14-lift*.05),Math.max(3,7-lift*.025),0,0,Math.PI*2);g.fill();
      for(let i=3;i>0;i--){
        g.globalAlpha=(1-i/4)*.2;g.fillStyle=b.returned?"#a2d6ff":"#f4aa63";
        g.beginPath();g.arc(b.x-b.vx/speed*i*9,b.y-12-lift-b.vy/speed*i*9,Math.max(1,5-i),0,Math.PI*2);g.fill();
      }
      g.globalAlpha=1;g.translate(b.x,b.y-12-lift);
      if(b.slidingOnIce){
        g.save();g.strokeStyle="rgba(178,231,247,.55)";g.lineWidth=1.3;
        g.beginPath();g.moveTo(-b.vx/speed*12,7-b.vy/speed*12);g.lineTo(-b.vx/speed*30,7-b.vy/speed*30);g.stroke();g.restore();
      }
      if(b.bounceFlash>0)g.filter="brightness(1.6)";
      g.rotate(b.angle||0);
      Sprites.drawPartIcon(g,"head","bomb",0,0,.45,animTime);
      window.CombatVFX?.bombStatus(g,b,state.time);
      g.restore();
    }
    // 13. Rolling Boulders
    for (const b of (state.boulders || [])) {
      if(b.returning){
        const launcher=state.traps.find(t=>t.id===b.sourceTrapId);
        if(launcher){g.save();g.strokeStyle="#a78e65";g.lineWidth=2;g.beginPath();g.moveTo(launcher.x,launcher.y);g.lineTo(b.x,b.y);g.stroke();g.restore();}
      }
      g.save();
      const shakeX = b.windup > 0 ? Math.sin(animTime * 45) * 3 : 0;
      const shakeY = b.windup > 0 ? Math.cos(animTime * 38) * 3 : 0;
      const bx = b.x + shakeX;
      const by = b.y + shakeY;

      if((!b.toy || b.speed>110)&&!b.pitState){
        g.strokeStyle = b.toy?"rgba(92,220,211,.27)":"rgba(255, 110, 75, 0.35)";
        g.lineWidth=b.radius*1.6;
        g.beginPath();g.moveTo(bx,by);
        g.lineTo(bx+b.dirX*(b.toy?65:170),by+b.dirY*(b.toy?65:170));g.stroke();
      }

      if (b.windup <= 0 && !b.pitState) {
        for (let k = 1; k <= 3; k++) {
          g.fillStyle = `rgba(185, 165, 145, ${0.32 - k * 0.08})`;
          g.beginPath();
          g.arc(bx - b.dirX * k * 18, by - b.dirY * k * 18, b.radius * (0.85 - k * 0.14), 0, Math.PI * 2);
          g.fill();
        }
      }

      if (b.arcHeight > 0) {
        g.fillStyle = "rgba(10,14,24,0.4)";
        g.beginPath();g.ellipse(bx,by,b.radius*1.12,b.radius*.55,0,0,Math.PI*2);g.fill();
      }
      if(b.pitState){
        const pm=pitOpeningMetrics(b.pitState,T);
        if(!pm.open){g.restore();continue;}
        g.beginPath();
        g.rect(b.pitState.x-pm.gapHalf,b.pitState.y-pm.R,pm.gapHalf*2,pm.R*2);
        g.clip();
      }
      g.translate(bx, by - (b.arcHeight || 0));
      if(b.pitState){
        const p=b.pitState.phase==="fall"?Math.max(0,Math.min(1,1-(b.pitState.remaining||0)/.55)):1;
        const f=1-0.36*(p*p);
        g.translate(0,p*p*10);
        g.scale(f,f);
        g.globalAlpha=b.pitState.phase==="fall"?.92:.76;
      }
      g.rotate(b.rot);
      g.fillStyle = b.toy?"#85827c":"#7c726d";
      g.strokeStyle = "#191520";
      g.lineWidth = 3.5;
      g.beginPath(); g.arc(0, 0, b.radius, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = "#544c49";
      g.beginPath(); g.arc(5, 6, b.radius * 0.58, 0, Math.PI * 1.4); g.fill();
      g.strokeStyle = "#ada099";
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(-b.radius * 0.55, -4); g.lineTo(b.radius * 0.4, 8);
      g.moveTo(2, -b.radius * 0.6); g.lineTo(-8, b.radius * 0.5);
      g.stroke();
      g.restore();
      if(selectedUnit?.kind==="stone"&&selectedUnit.id===b.id){g.save();g.strokeStyle="#f4d38a";g.lineWidth=3;g.beginPath();g.arc(bx,by,b.radius+5,0,Math.PI*2);g.stroke();g.restore();}

      if (b.windup > 0) {
        g.fillStyle = "#ffe066";
        g.font = "bold 14px Microsoft YaHei, sans-serif";
        g.textAlign = "center";
        g.fillText((globalThis.GameI18n?.text || (text=>text))("⚠巨石松动!"), bx, by - b.radius - 10);
      }
    }

    // 14. Corpses, Boss, Monsters, Heroes
    const sortedCorpses = state.corpses.slice().sort((a, b) => (a.y + a.zOffset) - (b.y + b.zOffset));
    for (const cp of sortedCorpses) Sprites.drawCorpsePiece(g, cp, animTime);

    const ownerViewOptions=ownerRenderOptions(state,animTime);
    if(state.homeLevel){
      // Keep actor simulation on walkable ground, but anchor all character
      // visuals (shadow/health/selection/spell label) to the visible chair seat.
      // Do not shrink the entire character when switching from standing to sitting.
      const seated = seatedVisual(state.bossSeat);
      const lying = bedRestVisual(state),bathing=bathRestVisual(state);
      const bossView = seated || bathing || lying || { x:state.bossX, y:state.bossY };
      if(!seated?.westSeat){g.save();g.fillStyle='rgba(0,0,0,.4)';g.beginPath();
      g.ellipse(bossView.x,bossView.y+3,30,9,0,0,Math.PI*2);g.fill();g.restore();}
      const paintOwner=(g)=>{
        if(seated?.westSeat)CharacterRuntime.drawOwnerWestSeat(g,seated.x,seated.y,.92,animTime);
        else if(seated){
          g.save();g.translate(seated.x,seated.y);g.scale(seated.facing,1);
          Sprites.drawDemonLordCharacter(g,0,0,.92,animTime,'chair',state.bossHp/state.bossMaxHp>.35?(state.phase==='battle'?'angry':'chill'):'shock',ownerViewOptions);
          g.restore();
        }else if(bathing)Sprites.drawDemonLordCharacter(g,bathing.x,bathing.y,.92,animTime,"bath","chill");
        else if(lying){
          g.save();g.translate(lying.x,lying.y);
          if(lying.bedDirection)g.rotate(lying.bedDirection*Math.PI/2);
          Sprites.drawDemonLordCharacter(g,0,0,.92,animTime,"chair","chill",ownerViewOptions);
          g.restore();
        }else Sprites.drawDemonLordCharacter(g,bossView.x,bossView.y,.92,animTime,'idle',state.bossHp/state.bossMaxHp>.35?(state.phase==='battle'?'angry':'chill'):'shock',ownerViewOptions);
      };
      recordActorPick(g,"boss","boss",bossView,paintOwner);paintOwner(g);
      if(seated&&!seated.westSeat)drawChairForeground(g,seated);
      if(lying)drawRestingBlanket(g,lying);
    }else Sprites.drawDemonLordBoss(g,state.bossX,state.bossY,.96,animTime,state.bossHp/state.bossMaxHp,ownerViewOptions);
    const bossDisplay = state.homeLevel ? (seatedVisual(state.bossSeat) || bathRestVisual(state) || bedRestVisual(state) || {x:state.bossX,y:state.bossY}) : {x:state.bossX,y:state.bossY};    if((state.bossHitFlash||0)>0){
      const f=Math.max(0,Math.min(1,state.bossHitFlash/.48));
      window.CombatVFX?.hitRim?.(g,bossDisplay.x,bossDisplay.y-14,30+14*(1-f),36+14*(1-f),.3+.68*f,"#ff5e4d",false,animTime);
    }

    if(selectedUnit?.kind==="boss") {
      g.save();g.strokeStyle="#f4b94c";g.lineWidth=2.8;g.setLineDash([7,5]);
      // Arcane shots cross the map; show actual cast path when aiming.
      const radius=state.homeLevel&&mode==="command_boss_rally"?DMap.TILE*6:38;
      g.beginPath();g.arc(bossDisplay.x,bossDisplay.y,radius,0,Math.PI*2);g.stroke();
      g.restore();
    }
    if(state.bossRallyPulse?.life>0) {
      const rp=state.bossRallyPulse;
      const t=1-rp.life/1.7;
      window.CombatVFX?.rallyPulse?.(g,rp.x,rp.y,t,Math.min(1,rp.life));
      g.save();g.globalAlpha=Math.min(1,rp.life);
      g.fillStyle="#ffdf9e";g.font="bold 19px Microsoft YaHei,sans-serif";g.textAlign="center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))("📯 近卫集结"),rp.x,rp.y-67);g.restore();
    }
    if(state.bossOrder?.path?.length && selectedUnit?.kind==="boss"){
      g.save();g.strokeStyle="#7affb5";g.lineWidth=3;g.setLineDash([8,5]);
      g.beginPath();g.moveTo(state.bossX,state.bossY);
      for(const p of state.bossOrder.path)g.lineTo(p.x,p.y);
      g.stroke();
      // Walk only on real floor tiles; the short final indication marks
      // getting onto the seat, not an extra route through blocked furniture.
      if(state.bossSeat?.status==="walking")drawSeatRouteFinish(g,state.bossSeat,"#7affb5");
      else {const end=state.bossOrder.path.at(-1);g.strokeRect(end.x-12,end.y-12,24,24);}
      g.restore();
    }



    const monsterById = new Map(state.monsters.filter(m => m.bodyHp > 0 && !m.awayOnRaid).map(m => [m.id,m]));
    const captives = new Map(), tethered = new Set(), chainsOut = new Set();
    for (const h of state.heroes) {
      if(h.maidenCage && h.active && !h.ko) {
        const owner = monsterById.get(h.maidenCage.ownerId);
        if(owner?.bodyId==="maiden" && owner.maidenCaptiveId===h.id) captives.set(owner.id,h);
      }
      if(h.maidenTether) tethered.add(h.maidenTether.ownerId);
    }
    for (const pr of state.projectiles) {
      if(pr.kind==="maiden_chain") chainsOut.add(pr.ownerId);
    }
    function drawPetrifiedBase(g, x, y, rx, now, startedAt) {
      g.save();
      const age = Math.max(0, now - (startedAt || 0));
      const grow = Math.min(1, age / 0.22);
      const w = rx * (0.85 + 0.15 * grow);
      // Carved stone plinth under petrified statue feet
      g.fillStyle = "#4b5161";
      g.strokeStyle = "#1a1c24";
      g.lineWidth = 2.2;
      g.beginPath();
      g.ellipse(x, y + 4, w, 7.5, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = "#7e8699";
      g.beginPath();
      g.ellipse(x, y + 1.5, w * 0.88, 5.2, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#2b303c";
      g.lineWidth = 1.4;
      g.stroke();
      g.restore();
    }
    function drawPetrifiedOverlay(g, x, y, rx, ry, now, until, startedAt, showLabel, labelY) {
      const rem = Math.max(0, until - now);
      const age = Math.max(0, now - (startedAt || 0));
      g.save();
      // 1. Initial 0.45s petrifying flash wave & dust burst
      if (age < 0.45) {
        const p = age / 0.45;
        g.save();
        g.globalAlpha = (1 - p) * 0.78;
        g.strokeStyle = "#d9c2ff";
        g.lineWidth = 3.2 * (1 - p * 0.5);
        g.beginPath();
        g.ellipse(x, y - ry * 0.55, rx * (0.8 + p * 0.9), ry * (0.7 + p * 0.6), 0, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = "#e6e8f2";
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3 + p * 0.6;
          g.beginPath();
          g.arc(x + Math.cos(a) * rx * (0.7 + p * 0.7), y - ry * 0.5 - p * 18 + Math.sin(a) * 10, 2.2 * (1 - p), 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }
      // 2. Progressive jagged stone fracture cracks as petrification nears end
      const crackStage = rem < 2.2 ? 3 : rem < 5.5 ? 2 : 1;
      const drawCrack = (pts) => {
        g.strokeStyle = "#1f222c"; g.lineWidth = 2.4; g.lineCap = "round"; g.lineJoin = "round";
        g.beginPath(); g.moveTo(x + pts[0][0], y + pts[0][1]);
        for (let i = 1; i < pts.length; i++) g.lineTo(x + pts[i][0], y + pts[i][1]);
        g.stroke();
        g.strokeStyle = "rgba(225, 231, 244, 0.72)"; g.lineWidth = 1.0;
        g.beginPath(); g.moveTo(x + pts[0][0] + 1.1, y + pts[0][1] + 0.8);
        for (let i = 1; i < pts.length; i++) g.lineTo(x + pts[i][0] + 1.1, y + pts[i][1] + 0.8);
        g.stroke();
      };
      drawCrack([[-rx * 0.36, -ry * 1.15], [-rx * 0.14, -ry * 0.92], [-rx * 0.24, -ry * 0.68], [-rx * 0.04, -ry * 0.48]]);
      if (crackStage >= 2) {
        drawCrack([[rx * 0.34, -ry * 0.95], [rx * 0.12, -ry * 0.74], [rx * 0.25, -ry * 0.45], [rx * 0.06, -ry * 0.22]]);
      }
      if (crackStage >= 3) {
        drawCrack([[-rx * 0.28, -ry * 0.42], [-rx * 0.04, -ry * 0.26], [rx * 0.22, -ry * 0.12]]);
        // Falling stone crumbs in final 2.2s
        g.fillStyle = "#b8becd";
        for (let k = 0; k < 4; k++) {
          const drop = ((now * 2.4 + k * 0.25) % 1);
          g.globalAlpha = (1 - drop) * 0.85;
          g.fillRect(x + (k - 1.5) * rx * 0.42, y - ry * 0.6 + drop * (ry * 0.65), 2.5, 2.5);
        }
        g.globalAlpha = 1;
      }
      if (showLabel) {
        g.font = "bold 11px Microsoft YaHei,sans-serif";
        g.textAlign = "center";
        g.strokeStyle = "#191620"; g.lineWidth = 3;
        g.strokeText((globalThis.GameI18n?.text || (text=>text))("🪨石化 " + rem.toFixed(1) + "s"), x, labelY);
        g.fillStyle = "#eef0f8";
        g.fillText((globalThis.GameI18n?.text || (text=>text))("🪨石化 " + rem.toFixed(1) + "s"), x, labelY);
      }
      g.restore();
    }
    function stoneHitPhase(a){
      const q=a.stoneHitReaction;if(!q)return null;
      const p=(state.time-q.at)/q.duration;
      return p>=0&&p<1?{...q,p}:null;
    }
    function applyStoneHitPose(g,a){
      const q=stoneHitPhase(a);if(!q||(a.petrifiedUntil||0)>state.time||a.pitState)return;
      const pulse=Math.sin(Math.PI*Math.min(1,q.p*1.4))*Math.max(0,1-q.p);
      const brace=q.kind==="block"||q.kind==="absorb",tilt=(brace?.075:q.kind==="glance"?.16:.31)*q.strength*pulse;
      g.translate(a.x,a.y-Math.sin(q.p*Math.PI)*(brace?1:5)*q.strength);
      g.rotate(-q.nx*tilt);
      g.scale(1+Math.abs(q.ny)*tilt*.16,1-Math.abs(q.ny)*tilt*.28);
      g.translate(-a.x,-a.y);
    }
    function drawStoneHitBurst(g,a){
      const q=stoneHitPhase(a);if(!q)return;
      const block=q.kind==="block",absorb=q.kind==="absorb",fade=1-q.p;
      g.save();g.globalAlpha=fade*.85;g.lineWidth=block||absorb?3:2;
      g.strokeStyle=block?"#ffe2a0":absorb?"#9fe7ff":q.kind==="chain"?"#dbb694":"#ffd0a1";
      const x=a.x-q.nx*13,y=a.y-24-q.ny*8;
      if(block||absorb){
        const angle=Math.atan2(-q.ny,-q.nx),r=22+q.p*12;
        g.beginPath();g.arc(x,y,r,angle-1.05,angle+1.05);g.stroke();
      }else for(let k=0;k<5;k++){
        const angle=Math.atan2(q.ny,q.nx)+(k-2)*.5,r=11+q.p*25;
        g.beginPath();g.moveTo(x+Math.cos(angle)*r,y+Math.sin(angle)*r*.6);
        g.lineTo(x+Math.cos(angle)*(r+8*fade),y+Math.sin(angle)*(r+8*fade)*.6);g.stroke();
      }
      g.globalAlpha=fade*.4;g.strokeStyle="#d3b590";g.lineWidth=1.6;
      g.beginPath();g.ellipse(a.x,a.y+2,14+q.p*19,4+q.p*5,0,0,Math.PI*2);g.stroke();g.restore();
    }
    function drawFrozenOverlay(g, x, y, rx, ry, rem, isPartial, now, parts) {
      g.save();
      const drawCrystal = (cx, cy, w, h) => {
        const grad = g.createLinearGradient(cx - w, cy - h, cx + w, cy + h * 0.4);
        grad.addColorStop(0, "rgba(182, 242, 255, 0.48)");
        grad.addColorStop(0.5, "rgba(130, 222, 252, 0.34)");
        grad.addColorStop(1, "rgba(88, 188, 240, 0.46)");
        g.fillStyle = grad;
        g.strokeStyle = "rgba(232, 251, 255, 0.9)";
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(cx, cy - h);
        g.lineTo(cx + w * 0.85, cy - h * 0.45);
        g.lineTo(cx + w, cy + h * 0.15);
        g.lineTo(cx + w * 0.45, cy + h * 0.4);
        g.lineTo(cx - w * 0.55, cy + h * 0.4);
        g.lineTo(cx - w, cy + h * 0.1);
        g.lineTo(cx - w * 0.8, cy - h * 0.52);
        g.closePath();
        g.fill();
        g.stroke();
      };
      if (!isPartial) {
        const top = y - ry * 1.05, bot = y + 6, mid = (top + bot) * 0.5;
        const grad = g.createLinearGradient(x - rx, top, x + rx, bot);
        grad.addColorStop(0, "rgba(170, 238, 255, 0.34)");
        grad.addColorStop(0.45, "rgba(138, 225, 255, 0.24)");
        grad.addColorStop(1, "rgba(110, 208, 248, 0.44)");
        g.fillStyle = grad;
        g.strokeStyle = "#e8fbff";
        g.lineWidth = 2.2;
        g.lineJoin = "round";
        g.beginPath();
        g.moveTo(x - rx * 0.25, top);
        g.lineTo(x + rx * 0.42, top + 4);
        g.lineTo(x + rx * 1.02, mid - ry * 0.22);
        g.lineTo(x + rx * 0.92, bot - 4);
        g.lineTo(x + rx * 0.45, bot);
        g.lineTo(x - rx * 0.52, bot);
        g.lineTo(x - rx * 0.96, bot - 6);
        g.lineTo(x - rx * 1.0, mid - ry * 0.14);
        g.lineTo(x - rx * 0.62, top + 7);
        g.closePath();
        g.fill();
        g.stroke();
        // Diagonal glossy specular highlights
        g.strokeStyle = "rgba(255, 255, 255, 0.65)";
        g.lineWidth = 2;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(x - rx * 0.52, top + 10);
        g.lineTo(x - rx * 0.1, mid - 2);
        g.moveTo(x - rx * 0.68, mid - 4);
        g.lineTo(x - rx * 0.35, bot - 12);
        g.stroke();
        // 3 angular ice shards anchored at feet/base
        drawCrystal(x - rx * 0.72, bot - 2, 5.5, 11);
        drawCrystal(x + rx * 0.05, bot + 1, 6.5, 9);
        drawCrystal(x + rx * 0.74, bot - 2, 5.5, 12);
        // Subtle thaw crack lines as freeze nears end
        if (rem > 0 && rem < 0.7) {
          g.strokeStyle = "rgba(240, 252, 255, 0.85)";
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(x - rx * 0.35, mid - ry * 0.28);
          g.lineTo(x - rx * 0.05, mid);
          g.lineTo(x - rx * 0.22, mid + ry * 0.22);
          g.moveTo(x + rx * 0.38, mid - ry * 0.12);
          g.lineTo(x + rx * 0.12, mid + ry * 0.1);
          g.stroke();
        }
      } else {
        if ((parts?.leg || 0) > 0) {
          drawCrystal(x - rx * 0.42, y + 1, 6.5, 12);
          drawCrystal(x + rx * 0.42, y + 1, 6.5, 12);
        }
        if ((parts?.body || 0) > 0) {
          drawCrystal(x - rx * 0.62, y - ry * 0.45, 7, 12);
          drawCrystal(x + rx * 0.62, y - ry * 0.45, 7, 12);
          drawCrystal(x, y - ry * 0.45, 7.5, 10);
        }
        if ((parts?.head || 0) > 0) {
          drawCrystal(x, y - ry * 0.92, 10, 12);
          drawCrystal(x + rx * 0.25, y - ry * 1.04, 4.5, 8);
        }
      }
      g.restore();
    }
    const sortedMonsters = state.monsters.slice().sort((a, b) => a.y - b.y);
    const dragonMouths=new Map();
    function drawBattleMonster(m) {
      const isSel = selectedUnit && selectedUnit.kind === "monster" && selectedUnit.id === m.id;
      // Only the selected/idle-unit labels need full combat statistics.
      // The battle sprite itself needs just the same weight/support balance.
      const legId=m.legHp>0?m.legId:null;
      const meta = !fighting||isSel ? Sim.computeMonsterMeta(m.headHp > 0 ? m.headId : null, m.bodyId, legId, m, state.map) : null;
      const leg=meta?null:(legId?Sim.getLeg(legId):null);
      const diff=meta||!leg?0:Sim.getBody(m.bodyId).weight-leg.support;
      const stability=meta?meta.stability:!leg?"legless":diff>0?"overload":diff<0?"super":"balanced";
      const captive = captives.get(m.id);
      const mView = m.seat ? "front" : (Sim.getMonsterView ? Sim.getMonsterView(m, state.time) : "front");
      const battlePose = {time:state.time,view:mView,captive,tethered:tethered.has(m.id),chainOut:chainsOut.has(m.id),onDragonMouth:pt=>dragonMouths.set(m.id,pt)};
      if(m.stoneRide?.stage==="roll")battlePose.locomotion={speed:55,travel:m.stoneRide.worked*55,dirX:m.stoneRide.dx};
      if (state.homeLevel && m.bodyHp <= 0) {
        // Corpses remain visible only during the brief recovery window.
        // Keep a clickable marker until the player recovers the remains.
        g.save();
        if(m.nativeKind){
          g.fillStyle="rgba(12,10,16,0.34)";
          g.beginPath();g.ellipse(m.x,m.y+2,22,8,0,0,Math.PI*2);g.fill();
        }
        g.fillStyle="#d2b3a0";g.textAlign="center";g.font="bold 14px Microsoft YaHei,sans-serif";
        if(!fighting||isSel)g.fillText((globalThis.GameI18n?.text || (text=>text))("☠ 遗骸"),m.x,m.nativeKind?m.y-6:m.y-20);
        if(isSel){g.strokeStyle="#ffd478";g.lineWidth=2.5;g.setLineDash([6,5]);g.beginPath();g.arc(m.x,m.y,31,0,Math.PI*2);g.stroke();}
        g.restore();return;
      }

      if(isSel && state.homeLevel){
        g.save();g.lineWidth=3;g.strokeStyle="#78cbbb";g.setLineDash([12,8]);
        const route=mode==="command_patrol"?patrolDraft:(m.strategy==="patrol"?m.patrolRoute:[]);
        if(route&&route.length){
          g.beginPath();g.moveTo(route[0].x,route[0].y);for(const p of route)g.lineTo(p.x,p.y);
          if(mode==="command_patrol")g.lineTo(hoverWorld.x,hoverWorld.y);g.stroke();g.setLineDash([]);
          const points=mode==="command_patrol"?patrolDraft:m.patrolPoints;
          points.forEach((p,i)=>{g.fillStyle="#183331";g.beginPath();g.arc(p.x,p.y,24,0,Math.PI*2);g.fill();g.stroke();g.fillStyle="#c8fff0";g.font="bold 24px sans-serif";g.textAlign="center";g.fillText((globalThis.GameI18n?.text || (text=>text))(i?"B":"A"),p.x,p.y+8);});
        }g.restore();
      }
      if (isSel || mode === "use_loot") {
        g.save();
        g.strokeStyle = mode === "use_loot" ? "#52d697" : "#f4b94c";
        g.lineWidth = 2.8;
        g.setLineDash([7, 5]);
        const selectionSpot = seatedVisual(m.seat) || {x:m.x,y:m.y};
        g.beginPath(); g.arc(selectionSpot.x, selectionSpot.y, mode === "use_loot" ? 36 : (meta.effectiveRange || meta.b.range), 0, Math.PI * 2); g.stroke();
        // No artificial 360px crawl radius: conscious legless puppets crawl indefinitely.
        g.restore();
      }

      if (isSel) {
        g.save();
        g.strokeStyle = "#7affb5"; g.lineWidth = 3; g.setLineDash([8, 5]);
        if (m.orderPath && m.orderPath.length) {
          g.beginPath(); g.moveTo(m.x, m.y);
          for (const wp of m.orderPath) g.lineTo(wp.x, wp.y);
          g.stroke();
          if(m.seat?.status==="walking")drawSeatRouteFinish(g,m.seat,"#7affb5");
          else {const end=m.orderPath[m.orderPath.length-1];g.strokeRect(end.x-12,end.y-12,24,24);}
        }

        g.restore();
      }
      if (m.marchingToPost && m.deployPath && m.deployPath.length > 0) {
        g.save();
        g.strokeStyle = "rgba(122, 255, 181, 0.45)";
        g.lineWidth = 2.6;
        g.setLineDash([6, 5]);
        g.lineDashOffset = -animTime * 30;
        g.beginPath();
        g.moveTo(m.x, m.y);
        for (const wp of m.deployPath) g.lineTo(wp.x, wp.y);
        g.stroke();
        const destWp = m.deployPath[m.deployPath.length - 1];
        g.fillStyle = "rgba(122, 255, 181, 0.72)";
        g.beginPath(); g.arc(destWp.x, destWp.y, 7, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      // Distinct physical-action warnings: direction and remaining route are
      // visible BEFORE a target must decide whether to dodge or hide.
      const warningY = m.y - Math.max(60, Sprites.getModularHeadHeight(m) * .56 + 5);
      if(m.pendingStrike?.kind==='pounce'||m.springPounce){
        const a=m.springPounce||m.pendingStrike;
        const len=m.springPounce?.distance||108;
        window.CombatVFX?.dashTelegraph?.(g,m.x,m.y-5,a.dirX,a.dirY,len,animTime,{kind:'pounce',endRadius:17});
        if(!fighting||isSel){g.save();g.fillStyle='#d8ffdc';g.textAlign='center';g.font='bold 13px Microsoft YaHei,sans-serif';g.fillText((globalThis.GameI18n?.text || (text=>text))(m.springPounce?'🟢弹跳中':'🟢弹簧前摇'),m.x,warningY);g.restore();}
      }
      if(m.pendingStrike?.kind==="maiden_swoop"||m.maidenSwoop){
        const a=m.maidenSwoop||m.pendingStrike,len=m.maidenSwoop?.distance||175;
        window.CombatVFX?.dashTelegraph?.(g,m.x,m.y-19,a.dirX,a.dirY,len,animTime,{kind:'maiden_swoop',endRadius:22});
        if(!fighting||isSel){g.save();g.textAlign="center";g.fillStyle="#ffe6f4";g.font="bold 13px Microsoft YaHei,sans-serif";g.fillText((globalThis.GameI18n?.text || (text=>text))(m.maidenSwoop?"🛩铁处女实体俯冲":"⚠铁处女俯冲前摇"),m.x,warningY);g.restore();}
      }
      if(m.pendingStrike?.kind==="wheel"||m.wheelRush){
        const a=m.wheelRush||m.pendingStrike;
        const len=m.wheelRush?.distance||194;
        window.CombatVFX?.dashTelegraph?.(g,m.x,m.y-8,a.dirX,a.dirY,len,animTime,{kind:'wheel',endRadius:20});
        if(!fighting||isSel){g.save();g.fillStyle="#ffe0b6";g.font="bold 13px Microsoft YaHei,sans-serif";g.textAlign="center";g.fillText((globalThis.GameI18n?.text || (text=>text))(m.wheelRush?"🛞加速冲撞 · 不可转向":"🛞轮盘蓄力 · 可侧闪"),m.x,warningY);g.restore();}
      }
      if(m.spiderFlankGoal){
        const q=m.spiderFlankGoal;
        g.save();g.strokeStyle="rgba(166,222,191,.7)";g.lineWidth=2.5;g.setLineDash([5,6]);
        g.beginPath();g.moveTo(m.x,m.y-6);g.lineTo(q.x,q.y-6);g.stroke();
        g.setLineDash([]);g.fillStyle="#c7f0d7";g.font="bold 12px Microsoft YaHei,sans-serif";
        g.textAlign="center";if(!fighting||isSel)g.fillText((globalThis.GameI18n?.text || (text=>text))("🕷蛛足绕侧翼"),m.x,warningY);g.restore();
      }
      if(m.anchorVolley){
        const a=m.anchorVolley,len=Sim.getBody(m.bodyId).range,y=Sim.crossbowRailY(m);
        window.CombatVFX?.dashTelegraph?.(g,m.x+a.dirX*26,y+a.dirY*26,a.dirX,a.dirY,Math.max(10,len-26),animTime,{kind:'anchorVolley'});
        if(!fighting||isSel){g.save();g.fillStyle='#d4e2ff';g.textAlign='center';g.font='bold 13px Microsoft YaHei,sans-serif';g.fillText((globalThis.GameI18n?.text || (text=>text))('🎯三连发 · 剩余 '+a.shots),m.x,warningY);g.restore();}
      }
      if (m.salvageTarget) {
        g.save();
        g.strokeStyle = m.salvageTarget.kind === "legs" ? "rgba(95, 209, 154, 0.72)" : "rgba(115, 214, 255, 0.72)";
        g.lineWidth = 2.5;
        g.setLineDash([5, 4]);
        g.lineDashOffset = -animTime * 28;
        g.beginPath(); g.moveTo(m.x, m.y - 12); g.lineTo(m.salvageTarget.x, m.salvageTarget.y); g.stroke();
        g.restore();
      }
      if (m.assembleAnim && m.assembleAnim.timer > 0) {
        const p = Math.min(1, (1 - m.assembleAnim.timer / m.assembleAnim.max) * 1.8);
        if (p < 1) {
          const ax = m.assembleAnim.fromX + (m.x - m.assembleAnim.fromX) * p;
          const ay = m.assembleAnim.fromY + (m.y - (m.assembleAnim.kind === "head" ? 42 : m.assembleAnim.kind === "wing" ? 50 : 14) - m.assembleAnim.fromY) * p - Math.sin(p * Math.PI) * 24;
          Sprites.drawPartIcon(g, m.assembleAnim.kind === "legs" ? "leg" : m.assembleAnim.kind === "wing" ? "wing" : "head", m.assembleAnim.partId, ax, ay, 0.45, animTime);
        }
      }
      const seated = seatedVisual(m.seat);
      const monsterView = seated || { x:m.x, y:m.y };
      const mPetrified = (m.petrifiedUntil || 0) > state.time;
      const mRem = mPetrified ? m.petrifiedUntil - state.time : 0;
      const mShakeX = mPetrified && mRem < 1.2 ? Math.sin(state.time * 44) * 1.6 * (1 - mRem / 1.2) : 0;
      const mFrozenUntilRem = Math.max(0, (m.frozenUntil || 0) - state.time);
      const fp = m.frozenParts || {};
      const fpMax = Math.max(fp.head || 0, fp.body || 0, fp.leg || 0);
      const mFrozenAllParts = (m.headHp <= 0 || (fp.head || 0) > 0) && (m.bodyHp <= 0 || (fp.body || 0) > 0) && (m.legHp <= 0 || (fp.leg || 0) > 0) && fpMax > 0;
      const mFrozenFull = mFrozenUntilRem > 0 || mFrozenAllParts;
      const mFrozenAny = mFrozenFull || fpMax > 0;
      const mFrozenRem = Math.max(mFrozenUntilRem, fpMax);
      if (mFrozenFull && m.frozenPoseT == null) m.frozenPoseT = animTime;
      else if (!mFrozenFull) m.frozenPoseT = null;
      const mPoseT = mPetrified ? (m.petrifiedPoseT ?? 0) : mFrozenFull ? (m.frozenPoseT ?? animTime) : animTime;
      const mDrawPose = (mPetrified || mFrozenFull) ? { ...battlePose, time: mPoseT, locomotion: { speed: 0, travel: 0 } } : battlePose;
      if (mPetrified) drawPetrifiedBase(g, monsterView.x + mShakeX, monsterView.y, 26, state.time, m.petrifiedAt);
      const railCarrier = !seated && m.ceilingRailId ? findMonsterRailLoad(state, m) : null;
      const swingTilt = railCarrier ? Math.max(-0.24, Math.min(0.24, (railCarrier.load.swingX || 0) * 0.013)) : 0;
      g.save();
      if(!seated&&!railCarrier)applyStoneHitPose(g,m);
      if (swingTilt) {
        const pivotY = m.y - Math.min(68, Sprites.getModularHeadHeight(m) * 0.56);
        g.translate(m.x, pivotY);
        g.rotate(swingTilt);
        g.translate(-m.x, -pivotY);
      }
      if (mPetrified) {
        g.translate(mShakeX, 0);
        g.filter = "grayscale(1) saturate(0) contrast(1.06) brightness(.94) sepia(.12)";
      } else if (mFrozenFull) {
        g.filter = "saturate(0.75) brightness(1.08) hue-rotate(-8deg)";
      }
      const paintMonster=(g,picking=false)=>{
        const model=picking?{...m,noShadow:true}:m;
        const pose=picking?{...mDrawPose,onDragonMouth:null}:mDrawPose;
        if(seated){
          g.save();g.translate(seated.x,seated.y);
          if(m.nativeKind)Sprites.drawNaturalMonster(g,0,0,.68,m.nativeKind,mPoseT,"chill",m.facing);
          else Sprites.drawModularMonster(g,0,0,.56,model,mPoseT,stability,pose);
          g.restore();
        }else if(m.nativeKind)Sprites.drawNaturalMonster(g,m.x,m.y,.68,m.nativeKind,mPoseT,m.hitFlash>0&&!mPetrified?"panic":"chill",m.facing);
        else if(!picking&&!m.pendingStrike&&!m.wheelRush&&!m.maidenTether&&!m.stoneRide&&!captive&&!m.assembleAnim&&!pose.tethered&&!pose.chainOut){
          const qT=Math.round(mPoseT*16);
          const loc=pose.locomotion||m.locomotion;
          const qTravel=loc?.speed>1?Math.round((loc.travel||0)/5):0;
          const flightLift=Math.round(Sim.getMonsterFlightLift(m));
          const key=`${m.headId||''}|${m.bodyId||''}|${m.legId||''}|${m.wingId||''}|${m.headHp>0?1:0}${m.bodyHp>0?1:0}${m.legHp>0?1:0}${m.wingHp>0?1:0}|${m.facing>=0?1:-1}|${pose.view||''}|${stability}|${qT}|${qTravel}|${flightLift}|${m.hitFlash>0?1:0}|${m.gargoyleTactic||''}|${m.flightState||''}|${m.headEquip||''}|${m.bodyEquip||''}|${m.legEquip||''}|${m.crownTint||''}`;
          let entry=monsterSpriteCache.get(m.id);
          const cw=260,ch=280,sc=1.5,ox=130,oy=210;
          if(!entry||entry.key!==key){
            const surface=entry?.surface||document.createElement('canvas');
            if(surface.width!==cw)surface.width=cw;
            if(surface.height!==ch)surface.height=ch;
            const p=surface.getContext('2d');
            p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,cw,ch);
            p.setTransform(sc,0,0,sc,ox,oy);
            Sprites.drawModularMonster(p,0,0,.56,model,qT/16,stability,{...pose,onDragonMouth:null});
            entry={key,surface};
            monsterSpriteCache.delete(m.id);monsterSpriteCache.set(m.id,entry);
            while(monsterSpriteCache.size>36)monsterSpriteCache.delete(monsterSpriteCache.keys().next().value);
          }
          g.drawImage(entry.surface,m.x-ox/sc,m.y-oy/sc,cw/sc,ch/sc);
        }
        else Sprites.drawModularMonster(g,m.x,m.y,.56,model,mPoseT,stability,pose);
      };
      if(!m.awayOnRaid&&m.bodyHp>0)recordActorPick(g,"monster",m.id,monsterView,paintMonster);
      paintMonster(g);
      if(seated)drawChairForeground(g,seated);
      g.restore();
      // The gold tread is charged, not selected: Tesla coil arcs & ionized sparks
      // follow the feet instead of a dashed ground ring. No gameplay RNG is consumed.
      if(m.legId==="gold_leg"&&m.legHp>0&&((m.shockImbueUntil||0)>state.time||(m.shockImbueCharges||0)>0)){
        const footX=monsterView.x,footY=monsterView.y-Sim.getMonsterFlightLift(m)*.56;
        const mSpeed=Math.hypot(m.vx||0,m.vy||0);
        window.CombatVFX?.goldLegCharge?.(g,footX,footY,animTime,{
          timed:(m.shockImbueUntil||0)>state.time,
          charges:m.shockImbueCharges||0,
          moving:mSpeed>8,
          vx:m.vx||0,
          vy:m.vy||0,
          seed:m.x*0.037+m.y*0.019
        });
      }
      drawStoneHitBurst(g,m);
      if(m.stoneRide?.stage==="roll"){
        const footY=m.y-Sim.getMonsterFlightLift(m)*.56;
        g.save();g.strokeStyle="#efce81";g.lineWidth=2;g.beginPath();
        g.ellipse(m.x,footY+4,18+Math.sin(m.stoneRide.worked*20)*3,5,0,0,Math.PI*2);g.stroke();
        g.textAlign="center";g.font="bold 13px Microsoft YaHei,sans-serif";
        g.strokeStyle="#241d25";g.lineWidth=3;g.strokeText((globalThis.GameI18n?.text || (text=>text))("球顶踩滚"),m.x,footY-72);
        g.fillStyle="#ffe4a0";g.fillText((globalThis.GameI18n?.text || (text=>text))("球顶踩滚"),m.x,footY-72);g.restore();
      }
      if (mPetrified) {
        drawPetrifiedOverlay(g, monsterView.x + mShakeX, monsterView.y, 25, 34, state.time, m.petrifiedUntil, m.petrifiedAt, !fighting || isSel, Math.min(warningY, monsterView.y - 62));
      }
      if (mFrozenAny) {
        drawFrozenOverlay(g, monsterView.x, monsterView.y, 24, 50, mFrozenRem, !mFrozenFull, animTime, m.frozenParts);
      }
      // Keep hits visible on modular units in attack and seating poses.
      if(!m.nativeKind && m.hitFlash>0){
        const alpha=Math.min(.55,Math.max(0,m.hitFlash/.28)*.55);
        window.CombatVFX?.hitRim?.(g,monsterView.x,monsterView.y-23,27,34,alpha,"#ff7d5b",false,animTime);
      }
      if(m.nativeKind&&m.hitFlash>0){
        const a=Math.min(.58,(m.hitFlash/.28)*.58);
        window.CombatVFX?.hitRim?.(g,monsterView.x,monsterView.y-22,26,37,a,"#ff7b57",false,animTime);
      }

      if(m.nativeKind)drawBar(g,monsterView.x,monsterView.y+10,65,8,m.bodyHp,m.maxBodyHp,"#82c98d",!fighting||isSel?m.displayName:null);
      else drawThreePartBar(g,monsterView.x,monsterView.y+10,m);
      if(captive)drawBar(g,monsterView.x,monsterView.y+20,40,4,captive.hp,captive.maxHp,"#ef7989",null);
      // Golden torso defends only the physical front. Telegraph the fixed
      // facing before intercepting so a player can set up counterflanks.
      if(m.goldBrace){
        const b=m.goldBrace;
        window.CombatVFX?.frontalGuard?.(g,m.x,m.y,b.dirX??b.dir,b.dirY??0,animTime,{theme:"gold",windup:b.windup,hits:b.hits||0,maxHits:3});
        if(!fighting||isSel){g.save();g.fillStyle="#ffedba";g.textAlign="center";g.font="bold 12px Microsoft YaHei,sans-serif";g.fillText((globalThis.GameI18n?.text || (text=>text))(b.windup>0?"🛡盾阵展开":"🛡正面盾阵 "+(3-(b.hits||0))+"/3"),m.x,Math.min(warningY,m.y-72));g.restore();}
      }
      // Animated rock-wing plate shows the real 1-D facing shield lane.
      if(m.gargoyleGuard){
        const b=m.gargoyleGuard;
        window.CombatVFX?.frontalGuard?.(g,m.x,m.y,b.dirX??b.dir,b.dirY??0,animTime,{theme:"stone",windup:b.windup,hits:b.hits||0,maxHits:3});
        if(!fighting||isSel){g.save();g.font="bold 11px Microsoft YaHei,sans-serif";g.textAlign="center";g.fillStyle="#d8efff";g.fillText((globalThis.GameI18n?.text || (text=>text))(b.windup>0?"🪨展翼前摇":"🛡石翼挡箭 "+(3-b.hits)+"/3"),m.x,Math.min(warningY,m.y-64));g.restore();}
      }
      if(m.bodyId==="crossbow"&&(m.stoneCrackUntil||0)>state.time){
        g.save();g.strokeStyle="#ffb577";g.lineWidth=2.3;
        g.setLineDash([4,5]);g.beginPath();g.ellipse(m.x,m.y-16,27,33,0,0,Math.PI*2);g.stroke();
        g.setLineDash([]);g.font="bold 11px Microsoft YaHei,sans-serif";g.textAlign="center";
        g.fillStyle="#ffcf9a";if(!fighting||isSel)g.fillText((globalThis.GameI18n?.text || (text=>text))("⚠岩裂 "+(m.stoneCrackUntil-state.time).toFixed(1)+"s"),m.x,Math.min(warningY-14,m.y-77));
        g.restore();
      }
      if(m.medusaGaze){
        const gaze=m.medusaGaze;
        const target=state.heroes.find(h=>h.id===gaze.targetId);
        const tx=target?.x??m.x+gaze.facing*150,ty=(target?.y??m.y)-21;
        window.CombatVFX?.medusaGaze?.(g,m.x,m.y-38,tx,ty,animTime,{remaining:gaze.remaining,total:gaze.total||1.2});
        if(!fighting||isSel){g.save();g.fillStyle="#eed8ff";g.font="bold 12px Microsoft YaHei,sans-serif";g.textAlign="center";g.fillText((globalThis.GameI18n?.text || (text=>text))("🐍石瞳凝视 "+Math.max(0,gaze.remaining).toFixed(1)+"s"),m.x,Math.min(warningY,m.y-72));g.restore();}
      }
      if(m.goldFocus?.until>state.time){
        const owner=state.monsters.find(a=>a.id===m.goldFocus.ownerId&&a.bodyHp>0&&a.headHp>0);
        if(owner){
          window.CombatVFX?.goldFocusLink?.(g,owner.x,owner.y-47,m.x,m.y-42,animTime);
        }
      }

      if(m.battleLegSwap){
        const work=m.battleLegSwap;
        const cp=state.corpses.find(p=>p.id===work.corpseId);
        g.save();g.strokeStyle='#88f3c5';g.lineWidth=3;
        if(cp&&work.stage==='approach'){
          g.setLineDash([5,5]);g.beginPath();g.moveTo(m.x,m.y-12);g.lineTo(cp.x,cp.y);g.stroke();
        }else{
          const t=1-Math.max(0,Math.min(1,work.remaining/work.total));
          g.beginPath();g.arc(m.x,m.y,34,-Math.PI/2,-Math.PI/2+2*Math.PI*t);g.stroke();
          g.font='bold 13px Microsoft YaHei,sans-serif';g.fillStyle='#c8ffe3';g.textAlign='center';
          if(!fighting||isSel)g.fillText((globalThis.GameI18n?.text || (text=>text))('🔧 换'+({head:'头',leg:'腿',wing:'翼'}[work.slot||'leg'])+' '+work.remaining.toFixed(1)+'s'),m.x,m.y-58);
        }
        g.restore();
      }


      if(m.battlePartCarry){
        const work=m.battlePartCarry,cp=state.corpses.find(p=>p.id===work.corpseId);
        g.save();g.strokeStyle='#f5c687';g.lineWidth=2.5;
        if(cp&&work.stage==='approach'){
          g.setLineDash([4,5]);g.beginPath();g.moveTo(m.x,m.y-13);g.lineTo(cp.x,cp.y);g.stroke();
        }else{
          g.beginPath();g.arc(m.x,m.y,35,-Math.PI/2,-Math.PI/2+2*Math.PI*(1-work.remaining/.65));g.stroke();
          g.font='bold 13px Microsoft YaHei,sans-serif';g.fillStyle='#ffe0ae';g.textAlign='center';
          if(!fighting||isSel)g.fillText((globalThis.GameI18n?.text || (text=>text))('📦 拾件 '+work.remaining.toFixed(1)+'s'),m.x,m.y-63);
        }
        g.restore();
      }
      if(Sim.cargoLoad(m)>0){
        const count=(m.cargo||[]).length+(m.carriedPart?1:0),overloaded=Sim.cargoSpeedFactor(m)===0;
        const x=monsterView.x+33,y=monsterView.y-24-(m.flightLift||0);
        const u=1/Math.max(.35,cam.zoom);
        g.save();g.translate(x,y);g.scale(u,u);
        g.fillStyle="#222532";g.strokeStyle=overloaded?"#ff9685":"#e5bf79";g.lineWidth=1;
        g.beginPath();g.roundRect(-10,-8,count>9?33:26,17,4);g.fill();g.stroke();
        g.fillStyle="#b68b52";g.fillRect(-7,-4,10,9);
        g.strokeStyle="#f3d39a";g.beginPath();g.moveTo(-7,-4);g.lineTo(3,-4);g.lineTo(3,5);g.moveTo(-2,-4);g.lineTo(-2,5);g.stroke();
        g.fillStyle=overloaded?"#ff9685":"#ffdda1";g.font="bold 10px sans-serif";g.textAlign="left";g.fillText(String(count),6,4);g.restore();
      }

      if(!fighting||isSel)drawAmpIcons(g,m,monsterView.x,monsterView.y+37,15);
      if(isSel&&m.commandQueue?.length){
        g.save();g.setLineDash([5,5]);g.lineWidth=1.6;
        g.strokeStyle="rgba(155,235,205,.75)";g.beginPath();g.moveTo(m.x,m.y);
        for(const cmd of m.commandQueue)g.lineTo(cmd.x,cmd.y);
        g.stroke();g.setLineDash([]);
        m.commandQueue.forEach((cmd,i)=>{
          g.beginPath();g.arc(cmd.x,cmd.y,11,0,Math.PI*2);
          g.fillStyle="rgba(24,59,54,.9)";g.strokeStyle="#a4e6c6";g.lineWidth=1.4;g.fill();g.stroke();
          g.font="bold 12px Microsoft YaHei,sans-serif";g.fillStyle="#ffffff";g.textAlign="center";
          g.fillText((globalThis.GameI18n?.text || (text=>text))(String(i+1)),cmd.x,cmd.y+4);
        });
        g.restore();
      }
      if ((!fighting||isSel) && (m.weapon || m.skills.length > 0 || meta.brazierBoost)) {
        const gearTxt = `${m.weapon ? "⚔" : ""}${"★".repeat(m.skills.length)}${meta.brazierBoost ? "🔥" : ""}`;
        g.fillStyle = "#ffd859";
        g.font = "bold 12px Microsoft YaHei, sans-serif";
        g.textAlign = "center";
        g.fillText((globalThis.GameI18n?.text || (text=>text))(gearTxt), monsterView.x, monsterView.y + 28);
      }

      if (isSel && m.order && m.order.type !== "hold"&&!m.stoneRide) {
        g.fillStyle = m.order.type === "attack" ? "#ffad94" : "#8fffc7";
        g.font = "bold 15px Microsoft YaHei, sans-serif";
        g.textAlign = "center";
        g.fillText((globalThis.GameI18n?.text || (text=>text))(m.order.type === "move" ? (m.commandQueue?.[0]?.kind==="part"?tr("回收部件","Recover Part"):m.commandQueue?.[0]?.kind==="pickup"?tr("拾取战利品","Collect Loot"):"移动") : m.order.type==="push_stone"?"推动圆石":"指定攻击"), m.x, m.y - 54);
      } else if (m.marchingToPost && (!fighting||isSel)) {
        g.fillStyle = "#8fffc7";
        g.font = "bold 12.5px Microsoft YaHei, sans-serif";
        g.textAlign = "center";
        g.fillText((globalThis.GameI18n?.text || (text=>text))("🚶 前往驻防"), m.x, m.y - 54);
      } else if (m.ambushReady && (!fighting||isSel)) {
        g.fillStyle = "#d5b8ff";
        g.font = "bold 13px Microsoft YaHei, sans-serif";
        g.textAlign = "center";
        g.fillText((globalThis.GameI18n?.text || (text=>text))("👁 潜伏"), m.x, m.y - 54);
      }
      if ((m.crawling||m.headHp<=0) && (!fighting||isSel)) {
        g.fillStyle = m.headHp > 0 ? "#8fffc7" : "#ff9d7a";
        g.font = "bold 12.5px Microsoft YaHei, sans-serif";
        g.textAlign = "center";
        g.fillText((globalThis.GameI18n?.text || (text=>text))(m.headHp>0?"双臂慢爬 · 可持续":"失去头部 · 失能"), m.x, m.y - 52);
      }
    }

    const sortedHeroes = state.heroes.filter(h => h.active).sort((a, b) => a.y - b.y);
    function drawBattleHero(h) {
      if(captives.get(h.maidenCage?.ownerId)===h)return;
      if(h.reclaimedGolem){
        const m=royalGolemModel(h.reclaimedGolem,h),meta=Sim.computeMonsterMeta(m.headId,m.bodyId,m.legId);
        const speed=Math.hypot(h.vx||0,h.vy||0),moving=h.characterMoving||speed>3;
        const action=h.characterAction,elapsed=(h.characterTime||state.time)-(action?.at??-100);
        const strike=action?.motion==='hammer_basic'&&elapsed>=(action.contact||.48)&&elapsed<(action.contact||.48)+.39;
        if(h.meleeSwing)m.pendingStrike={kind:'melee',remaining:h.meleeSwing.remaining*.30/.48};
        const visual={attack:strike?{kind:'melee',at:state.time-(elapsed-(action.contact||.48)),dirX:h.facing||1,dirY:0}:null,hit:h.hitFlash>0?{kind:'body',at:state.time-Math.max(0,.28-h.hitFlash)}:null};
        g.save();applyStoneHitPose(g,h);if(h.ko){g.globalAlpha=.62;g.translate(h.x,h.y);g.rotate(-1.15);g.translate(-h.x,-h.y);}
        const royalView = moving && Math.abs(h.vy || 0) > Math.abs(h.vx || 0) * 1.18
          ? ((h.vy || 0) < 0 ? "back" : "front")
          : ((h.facing || 1) < 0 ? "side_left" : "side_right");
        Sprites.drawModularMonster(g,h.x,h.y,.66,m,animTime,meta.stability,{time:state.time,view:royalView,visual,locomotion:{speed:moving?Math.max(speed,40):0,travel:h.characterTravel||h.travel||animTime*65,dirX:h.facing||1}});g.restore();
        drawStoneHitBurst(g,h);
        drawBar(g,h.x,h.y+10,54,6,h.hp,h.maxHp,"#ff6b6b",null);
        if(!fighting||(selectedUnit?.id===h.id)){g.save();g.fillStyle="#efcfa1";g.font="bold 12px Microsoft YaHei,sans-serif";g.textAlign="center";g.fillText((globalThis.GameI18n?.text || (text=>text))("王国改造魔偶"),h.x,h.y-64);g.restore();}
        return;
      }
      const isSel = selectedUnit && selectedUnit.kind === "hero" && selectedUnit.id === h.id;
      const heroPit = h.pitState ? pitOpeningMetrics(h.pitState, T) : null;
      if (h.pitState && h.pitState.phase !== "climb" && !heroPit.open) return;
      if(h.bombAim&&!h.ko){
        const a=h.bombAim;g.save();g.strokeStyle=h.cls==="mage"?"rgba(255,166,93,.65)":"rgba(174,217,246,.65)";
        g.lineWidth=1.5;g.setLineDash([5,6]);g.beginPath();g.moveTo(h.x,h.y-22);g.lineTo(a.x,a.y-12);g.stroke();g.setLineDash([]);
        g.beginPath();g.ellipse(a.x,a.y,18,9,0,0,Math.PI*2);g.moveTo(a.x-7,a.y);g.lineTo(a.x+7,a.y);g.moveTo(a.x,a.y-5);g.lineTo(a.x,a.y+5);g.stroke();g.restore();
      }
      if ((isSel || h.retreating) && !h.pitState) {
        g.save();
        g.strokeStyle = h.retreating ? "#ffd24d" : "#ef665b";
        g.lineWidth = h.retreating ? 3.2 : 2.4;
        g.beginPath(); g.arc(h.x, h.y, 28, 0, Math.PI * 2); g.stroke();
        g.restore();
      }
      g.save();
      drawStoneHitBurst(g,h);
      applyStoneHitPose(g,h);
      const heroScale = 0.84;
      if (h.ko) {
        g.globalAlpha = 0.62;
        g.translate(h.x, h.y);
        if(!window.CharacterRuntime)g.rotate(0.45);
        Sprites.drawAdventurer(g, 0, 0, heroScale, h, animTime, h.facing >= 0);
        g.restore();
        g.fillStyle = "#ffb86c";
        g.font = "bold 12.5px Microsoft YaHei, sans-serif";
        g.textAlign = "center";
        if(!fighting||isSel)g.fillText((globalThis.GameI18n?.text || (text=>text))(`💫昏迷 ${h.koTimer.toFixed(1)}s`), h.x, h.y - 34);
      } else {
        const exit=Sim.getMaidenExitVisual(h,state.time);
        const hPetrified=(h.petrifiedUntil||0)>state.time;
        const hRem=hPetrified?h.petrifiedUntil-state.time:0;
        const hShakeX=hPetrified&&hRem<1.2?Math.sin(state.time*44)*1.6*(1-hRem/1.2):0;
        const hFrozenUntilRem=Math.max(0,(h.frozenUntil||0)-state.time);
        const hFrozenHands=(h.frozenLimbs?.hands||0)>0;
        const hFrozenFeet=(h.frozenLimbs?.feet||0)>0;
        const hFrozenFull=hFrozenUntilRem>0||(hFrozenHands&&hFrozenFeet);
        const hFrozenAny=hFrozenFull||hFrozenHands||hFrozenFeet;
        const hFrozenRem=Math.max(hFrozenUntilRem,h.frozenLimbs?.hands||0,h.frozenLimbs?.feet||0);
        if(hFrozenFull&&h.frozenPoseT==null)h.frozenPoseT=animTime;
        else if(!hFrozenFull)h.frozenPoseT=null;
        const hPoseT=hPetrified?(h.petrifiedPoseT??0):hFrozenFull?(h.frozenPoseT??animTime):animTime;
        if(hPetrified&&!h.pitState&&!h.maidenTether&&!exit){
          drawPetrifiedBase(g,h.x+hShakeX,h.y,21,state.time,h.petrifiedAt);
        }
        if(hPetrified){
          g.translate(hShakeX,0);
          g.filter="grayscale(1) saturate(0) contrast(1.06) brightness(.94) sepia(.12)";
        }else if(hFrozenFull){
          g.filter="saturate(0.75) brightness(1.08) hue-rotate(-8deg)";
        }
        let pitClimbVis = null;
        if(h.pitState){
          const pit=h.pitState;
          const pitHero={...h,noShadow:true,characterMoving:false,presentationWalk:false};
          if(pit.phase==="fall"){
            const p=Math.max(0,Math.min(1,1-(pit.remaining||0)/.55));
            const drop=p*p;
            const offX=Math.max(-heroPit.R*0.45,Math.min(heroPit.R*0.45,h.x-pit.x));
            const fx=pit.x+offX*(1-p*0.45);
            const fy=h.y+drop*90;
            const tilt=Math.sin(p*Math.PI*1.6)*0.18*(h.facing>=0?1:-1);
            g.beginPath();
            g.rect(pit.x-heroPit.gapHalf,pit.y-heroPit.R-92,heroPit.gapHalf*2,heroPit.R*2+92);
            g.clip();
            g.translate(fx,fy);
            g.rotate(tilt);
            g.globalAlpha=Math.max(0,1-drop*0.45)*Math.min(1,heroPit.f*2.5);
            Sprites.drawAdventurer(g,0,0,heroScale,pitHero,hPoseT,h.facing>=0);
          }else if(pit.phase==="trapped"){
            g.beginPath();
            g.rect(pit.x-heroPit.gapHalf,pit.y-heroPit.R,heroPit.gapHalf*2,heroPit.R*2);
            g.clip();
            const offX=Math.max(-heroPit.R*0.42,Math.min(heroPit.R*0.42,h.x-pit.x));
            const fx=pit.x+offX;
            const fy=pit.y+heroPit.R+34;
            g.translate(fx,fy);
            g.scale(0.90,0.90);
            g.globalAlpha=0.85*Math.min(1,heroPit.f*2);
            Sprites.drawAdventurer(g,0,0,heroScale,pitHero,hPoseT,h.facing>=0);
          }else{
            const p=1-Math.max(0,(pit.remaining||0))/.95;
            const tx=pit.target?pit.target.x:h.x,ty=pit.target?pit.target.y:h.y;
            const dx=tx-pit.x,dy=ty-pit.y,dist=Math.hypot(dx,dy)||1;
            const offX=Math.max(-heroPit.R*0.38,Math.min(heroPit.R*0.38,(pit.startX??pit.x)-pit.x));
            const rimX=pit.x+offX*0.5+(dx/dist)*(heroPit.R*0.45);
            const rimY=pit.y+(dy/dist)*(heroPit.R*0.35);
            const climbFacing=Math.abs(dx)>2?dx>=0:h.facing>=0;
            if(p<0.58){
              const hoist=p/0.58;
              const ease=1-(1-hoist)*(1-hoist);
              const sinkY=(1-ease)*78;
              const heave=Math.sin(hoist*Math.PI*3)*2.0*(1-hoist*0.5);
              g.beginPath();
              g.rect(pit.x-heroPit.gapHalf,pit.y-heroPit.R-92,heroPit.gapHalf*2,heroPit.R*2+92);
              g.clip();
              g.translate(rimX+heave,rimY+sinkY);
              g.globalAlpha=Math.min(1,heroPit.f*2.5);
              Sprites.drawAdventurer(g,0,0,heroScale,pitHero,hPoseT,climbFacing);
            }else{
              const step=(p-0.58)/0.42;
              const sm=step*step*(3-2*step);
              const vx=rimX+(tx-rimX)*sm;
              const vy=rimY+(ty-rimY)*sm;
              const hop=Math.sin(step*Math.PI)*9;
              pitClimbVis={x:vx,y:vy};
              g.save();g.fillStyle="rgba(10,8,15,.28)";g.beginPath();g.ellipse(vx,vy+2,17*(1-hop/70),5.5*(1-hop/80),0,0,Math.PI*2);g.fill();g.restore();
              Sprites.drawAdventurer(g,vx,vy-hop,heroScale,{...h,noShadow:true},hPoseT,climbFacing);
            }
          }
        }else if(h.maidenTether && monsterById.has(h.maidenTether.ownerId)){
          const owner=monsterById.get(h.maidenTether.ownerId);
          Sprites.drawTetheredHero(g,h,owner,state.time);
        }else if(exit){
          Sprites.drawReleasedHero(g,h,exit,state.time);
        }else {
          const lift=h.railRide?34:h.conveyorLeap?22*Math.sin(Math.PI*Math.min(1,h.conveyorLeap.elapsed/h.conveyorLeap.duration)):janusVisualLift(h,state.time);
          if(lift){g.save();g.fillStyle="rgba(10,8,15,.30)";g.beginPath();g.ellipse(h.x,h.y+2,18*(1-lift/130),6*(1-lift/160),0,0,Math.PI*2);g.fill();g.restore();}
          if(h.railRide){g.save();g.strokeStyle="#bfc6ce";g.lineWidth=2;g.beginPath();g.moveTo(h.x,h.y-22);g.lineTo(h.x,h.y-64);g.stroke();g.restore();}
          const heroDraw=(hPetrified||hFrozenFull)?{...h,characterMoving:false,presentationWalk:false}
            :(lift||h.janusDreadRate>0&&h.janusDreadRate<1)?{...h,noShadow:lift>0,janusWorldHalo:true,characterMoving:false,presentationWalk:false}:h;
          const haulFacing=h.carryingLoot?.machine?window.MachineHaul.facing(state,h):h.facing>=0;
          Sprites.drawAdventurer(g,h.x,h.y-lift,heroScale,heroDraw,hPoseT,haulFacing);
          if((h.glueBurnUntil||0)>state.time)window.GlueVisuals?.burningCoat(g,h.x,h.y,lift,state.time,h.glueBurnUntil);
        }
        g.restore();
        if((h.healGlowUntil||0)>state.time){
          const alpha=Math.min(1,(h.healGlowUntil-state.time)/.55);
          window.CombatVFX?.healGlow?.(g,h.x,h.y,alpha,animTime);
        }
        if(hFrozenAny&&!h.pitState&&!h.maidenTether&&!exit){
          drawFrozenOverlay(g,h.x,h.y-(h.railRide?34:0),19,40,hFrozenRem,!hFrozenFull,animTime,{leg:hFrozenFeet?h.frozenLimbs.feet:0,body:hFrozenHands?h.frozenLimbs.hands:0});
        }
        if(h.hitFlash>0){
          const alpha=Math.min(.7,Math.max(0,h.hitFlash/.28)*.7);
          window.CombatVFX?.hitRim?.(g,h.x,h.y-18,23,32,alpha,"#ff8470",false,animTime);
        }
        if((h.weakHitFlash||0)>0){
          const wa=Math.min(.9,Math.max(0,h.weakHitFlash/.35));
          const wCol=({weak_shock_break:"#6be3ff",weak_expose:"#ff637d",weak_interrupt:"#e09bff",weak_shatter:"#9ef0ff",weak_stagger:"#ffd266",weak_burn:"#ff944d"})[h.weakHitKind]||"#ffd266";
          window.CombatVFX?.hitRim?.(g,h.x,h.y-18,27+(1-wa)*5,36+(1-wa)*5,wa,wCol,true,animTime);
        }
        // 6-class readable combat telegraphs (pure visual, zero text clutter)
        if(h.cls==="assassin"&&h.characterMoving&&!(h.glueTimer>0)&&!(h.stunned>0)){
          window.CombatVFX?.assassinDashTrail?.(g,h.x,h.y,h.facing,animTime);
        }
        if(h.cls==="breaker"&&(h.pendingAction||h.meleeSwing)){
          window.CombatVFX?.breakerTelegraph?.(g,h.x+(h.facing||1)*26,h.y-2,animTime);
        }
        window.CombatVFX?.environmentCast(g,h,state.time,DMap.TILE);
        if(h.cls==="mage"&&h.pendingAction){
          const isCold=h.pendingAction.id==="frost_bolt"||h.pendingAction.id==="rain_shower";
          window.CombatVFX?.mageCastSigil?.(g,h.x,h.y+2,animTime,isCold);
        }
        if(h.cls==="cleric"&&h.pendingAction&&["heal","group_heal","ward"].includes(h.pendingAction.id)){
          const ally=h.pendingAction.targetId?state.heroes.find(a=>a.id===h.pendingAction.targetId&&a.active&&!a.ko):state.heroes.find(a=>a!==h&&a.active&&!a.ko&&a.hp<a.maxHp);
          window.CombatVFX?.clericChannel?.(g,h.x,h.y-28,ally?ally.x:h.x,ally?ally.y-20:h.y-28,animTime,!!ally);
        }
        if(h.cls==="ranger"&&h.pendingAction){
          const tx=h.pendingAction.aimX??(h.x+(h.facing||1)*160),ty=h.pendingAction.aimY??(h.y-14);
          window.CombatVFX?.rangerAim?.(g,h.x,h.y-24,tx,ty,animTime,h.pendingAction.id==="arrow_rain");
        }
        if(fighting&&h.janusDreadRate>0&&h.janusDreadRate<1){
          const t=state.time,cy=h.y-30-janusVisualLift(h,t);
          drawJanusHalo(g,h.x,cy,25,34,t);
        }
        if(hPetrified){
          drawPetrifiedOverlay(g,h.x+hShakeX,h.y,21,32,state.time,h.petrifiedUntil,h.petrifiedAt,!fighting||isSel,h.y-67);
        }
        if(h.pitState){
          if(h.pitState.phase==="trapped"&&heroPit?.open){
            const offX=Math.max(-heroPit.R*0.42,Math.min(heroPit.R*0.42,h.x-h.pitState.x));
            drawBar(g, h.pitState.x+offX, h.pitState.y+heroPit.R-5, 32, 4, h.hp, h.maxHp, "#ff6b6b", null);
            return;
          }
          if(!pitClimbVis)return;
          drawBar(g, pitClimbVis.x, pitClimbVis.y + 10, 46, 6, h.hp, h.maxHp, "#ff6b6b", null);
          return;
        }
        drawBar(g, h.x, h.y + 10, 46, 6, h.hp, h.maxHp, "#ff6b6b", null);
        if(!fighting||isSel)drawAmpIcons(g,h,h.x,h.y+22,14);
        if(h.squadIsLeader){
          g.save();g.textAlign="center";g.font="bold 15px Microsoft YaHei,sans-serif";
          g.strokeStyle="#15233b";g.lineWidth=3;g.strokeText((globalThis.GameI18n?.text || (text=>text))("★"),h.x,h.y-92);
          g.fillStyle="#ffd988";g.fillText((globalThis.GameI18n?.text || (text=>text))("★"),h.x,h.y-92);g.restore();
        }

        const wardAmount=(h.charges?.ward_charm||0)+(h.charges?.rune_scroll||0);
        if(wardAmount>0&&(!fighting||isSel)){
          g.fillStyle="#85d9ee";g.font="bold 13px Microsoft YaHei,sans-serif";g.textAlign="center";
          g.fillText((globalThis.GameI18n?.text || (text=>text))(`🛡${wardAmount}`),h.x,h.y-82);
        }
        if(h.guardReady&&(h.shieldDurability||0)>0){
          window.CombatVFX?.knightGuardArc?.(g,h.x,h.y,h.facing,animTime);
        }
        if(h.partStrike){
          const targetPiece=state.corpses.find(c=>c.id===h.partStrike.corpseId);
          if(targetPiece&&targetPiece.partId&&targetPiece.hp>0){
            g.save();g.strokeStyle="#ffad7f";g.lineWidth=2.4;g.setLineDash([5,5]);
            g.beginPath();g.moveTo(h.x,h.y-15);g.lineTo(targetPiece.x,targetPiece.y);g.stroke();
            g.setLineDash([]);g.beginPath();g.arc(targetPiece.x,targetPiece.y,21,0,Math.PI*2);g.stroke();
            g.restore();
          }
        }
        if(h.actionLabel&&(!fighting||isSel)){g.fillStyle=h.cls==="assassin"?"#c6b1ff":"#f3ca8a";g.font=`bold ${Math.round(12/Math.max(.4,cam.zoom))}px Microsoft YaHei,sans-serif`;g.textAlign="center";g.fillText((globalThis.GameI18n?.text || (text=>text))(h.actionLabel),h.x,h.y-78);}
        if(h.vaultGold>0){g.fillStyle='#b17b2b';g.strokeStyle='#ffe099';g.lineWidth=1.3;g.beginPath();g.ellipse(h.x-20,h.y-8,7,9,0,0,Math.PI*2);g.fill();g.stroke();}
        const cargo=h.carriedGroundParts||(h.carriedGroundPart?[h.carriedGroundPart]:[]);
        for(let i=0;i<cargo.length;i++){const p=cargo[i];Sprites.drawPartIcon(g,p.kind,p.id,h.x-(h.facing||1)*(18+i*15),h.y-28+i*6,.32,0);}
        if (h.retreating) {
          g.fillStyle = "#ffe066";
          g.font = "bold 13px Microsoft YaHei, sans-serif";
          g.textAlign = "center";
          g.fillText((globalThis.GameI18n?.text || (text=>text))(h.carryingLoot?.machine?"搬运摇奖机":(h.carryingLoot||h.vaultGold>0)?"💰携宝逃跑!":"撤退"), h.x, h.y - 78);
        } else if (h.stunned > 0 && (!fighting||isSel)) {
          g.fillStyle = "#ffe066";
          g.font = "bold 13px Microsoft YaHei, sans-serif";
          g.textAlign = "center";
          g.fillText((globalThis.GameI18n?.text || (text=>text))(h.shortCircuit>0?"⚡短路":h.electricLock>0?"⚡强电失能":h.weakStaggerUntil>state.time?"💥失衡":"💫晕"), h.x, h.y - 76);
        }
      }
    }

    function drawBattleProjectile(pr) {
      if(pr.kind==="maiden_chain"){
        const owner=monsterById.get(pr.ownerId);
        if(owner){const p=Sim.projectileRenderPoint(pr);Sprites.drawMaidenChain(g,owner,p.x,p.y,state.time,false);}
      }
      const owner=pr.flameSlice?monsterById.get(pr.ownerId):null,a=owner?.pendingStrike,c=a?.breathContact;
      // While a real stream is reaching an obstacle or enemy, draw one
      // connected plume below instead of piling individual slices on top.
      if(c&&c.until>=state.time&&a.breathCastId===pr.breathCastId&&!(pr.reflectionCount>0))return;
      Sprites.drawProjectile(g,pr,state.time);
    }
    // A common ground-depth queue prevents actors and bolts being painted
    // over bodies that are physically in front of them.
    const poseNow=workerLab?.active?performance.now():0;
    const displayActor=(kind,a)=>workerLab?.active?workerLab.pose(kind,a,poseNow):a;
    const actorMargin=T*3;
    const inActorView=(x,y)=>x>=waterView.left-actorMargin&&x<=waterView.right+actorMargin&&y>=waterView.top-actorMargin&&y<=waterView.bottom+actorMargin;
    const layers=[];
    for(const m of sortedMonsters){
      const p=displayActor('monsters',m);
      const isSel=selectedUnit&&selectedUnit.kind==="monster"&&selectedUnit.id===m.id;
      if(!isSel&&!inActorView(p.x,p.y)&&!m.pendingStrike&&!chainsOut.has(m.id))continue;
      layers.push({y:p.y,draw:()=>drawBattleMonster(p)});
    }
    for(const h of sortedHeroes){
      const p=displayActor('heroes',h);
      const isSel=selectedUnit&&selectedUnit.kind==="hero"&&selectedUnit.id===h.id;
      if(!isSel&&!inActorView(p.x,p.y))continue;
      layers.push({y:p.y,draw:()=>drawBattleHero(p)});
    }
    for(const pr of state.projectiles){
      if(pr.kind!=="maiden_chain"&&!inActorView(pr.x,pr.y))continue;
      layers.push({y:pr.y,draw:()=>drawBattleProjectile(pr)});
    }
    const machinePose=window.MachineHaul?.pose(state);
    if(machinePose&&!state.machineStolen)layers.push({y:machinePose.y,draw:()=>window.EstateProps.drawMachine(g,state)});
    layers.sort((a,b)=>a.y-b.y);for(const layer of layers)layer.draw();
    drawBar(g, bossDisplay.x, bossDisplay.y + 14, 82, 9, state.bossHp, state.bossMaxHp, "#ef665b", "Aldren");
    if(state.homeLevel){
      const u=1/Math.max(.12,cam.zoom);g.save();g.font=`bold ${16*u}px Microsoft YaHei, sans-serif`;
      const labelHalf=g.measureText("Aldren").width/2+3*u;g.restore();
      actorPickFrame.bossLabel={x:bossDisplay.x,y:bossDisplay.y,labelHalf,labelTop:bossDisplay.y+23+3*u,labelBottom:bossDisplay.y+23+23*u};
    }
    if(state.bossCarriedPart){const p=state.bossCarriedPart;Sprites.drawPartIcon(g,p.kind,p.id,state.bossX+15,state.bossY-28,.33,0);}

    for(const h of state.heroes){
      if(!h.maidenTether)continue;
      const owner=monsterById.get(h.maidenTether.ownerId);
      if(!owner)continue;
      Sprites.drawMaidenChain(g,owner,h.x,h.y-17,state.time,true);
    }
    for(const m of sortedMonsters){
      const a=m.pendingStrike,c=a?.breathContact;
      if(!(state.phase==="battle"||state.phase==="prep"&&m.directionalOrder?.phase==="prep"&&m.directionalOrder.active)||!a?.breathActive||!c||c.until<state.time||m.headHp<=0)continue;
      const mouth=dragonMouths.get(m.id)||Sim.dragonMuzzle(m);
      window.CombatVFX?.dragonFlame(g,mouth.x,mouth.y,c.x,c.y,state.time,m.headId==="gold_dragon_head"?23:13,.94);
    }
    Sprites.drawCombatWaves(g,state);

    // A one-second return-to-town confirmation at the REAL departure spot.
    // Both the gate exit and emergency scroll use a luminous vertical column.
    // It is visual only: no teleport, invulnerability, or extra retreat logic.
    for(const fx of (state.returnBeams||[])){
      const progress=1-fx.life/fx.max;
      const alpha=Math.max(0,Math.min(1,progress*9+.7,(1-progress)*3.7));
      const x=fx.x,y=fx.y,top=y-220;
      g.save();
      // At overview zoom the 96-unit shaft was a barely visible 18px line.
      // Enlarge only this 1s overlay, anchored to the REAL exit position.
      const visualScale=Math.min(2.6,Math.max(1,.56/Math.max(.18,cam.zoom)));
      g.translate(x,y);g.scale(visualScale,visualScale);g.translate(-x,-y);
      g.globalCompositeOperation="lighter";
      g.globalAlpha=alpha;
      const glow=g.createLinearGradient(x-48,0,x+48,0);
      glow.addColorStop(0,"rgba(61,176,255,0)");
      glow.addColorStop(.28,"rgba(116,202,255,.23)");
      glow.addColorStop(.50,"rgba(245,251,255,.93)");
      glow.addColorStop(.72,"rgba(116,202,255,.23)");
      glow.addColorStop(1,"rgba(61,176,255,0)");
      g.fillStyle=glow;g.fillRect(x-48,top,96,226);
      const core=g.createLinearGradient(x-10,0,x+10,0);
      core.addColorStop(0,"rgba(120,219,255,0)");
      core.addColorStop(.5,"rgba(255,255,249,.95)");
      core.addColorStop(1,"rgba(120,219,255,0)");
      g.fillStyle=core;g.fillRect(x-10,top+10,20,212);
      const foot=g.createRadialGradient(x,y-7,3,x,y-7,64);
      foot.addColorStop(0,"rgba(255,255,246,.83)");
      foot.addColorStop(.4,"rgba(150,224,255,.36)");
      foot.addColorStop(1,"rgba(105,193,255,0)");
      g.fillStyle=foot;g.beginPath();g.ellipse(x,y-7,66,28,0,0,Math.PI*2);g.fill();
      g.strokeStyle="#c7f5ff";g.lineWidth=3;
      g.beginPath();g.ellipse(x,y,15+34*progress,7+13*progress,0,0,Math.PI*2);g.stroke();
      g.strokeStyle="rgba(231,250,255,.86)";g.lineWidth=2;
      for(let i=0;i<4;i++){
        const sx=x+(i-1.5)*15,offset=(progress*85+i*31)%174,sy=y-16-offset;
        g.beginPath();g.moveTo(sx,sy-14);g.lineTo(sx,sy+18);g.stroke();
      }
      g.restore();
    }
    Sprites.drawCombatBeams(g,state);
    for (const pt of (state.particles || [])) {
      if(pt.x<vx0||pt.x>vx1||pt.y<vy0||pt.y>vy1)continue;
      window.CombatVFX.particle(g,pt);
    }

    // Non-text combat impacts: the contact point, physical direction, and
    // different response for a cut, metal collision, fire, and shield block.
    const impactScale=Math.min(1.75,Math.max(1,.82/Math.max(.25,cam.zoom)));
    for(const fx of state.combatFx||[]){
      if(fx.x<vx0||fx.x>vx1||fx.y<vy0||fx.y>vy1)continue;
      Sprites.drawCombatImpact(g,fx,impactScale);
    }
    for (const drop of (state.pickups || [])) {
      if(fighting){
        if(drop.gold>0){
          // Physical money remains visible during combat. The larger ring
          // appears on hover with a golem selected, where right-click recovers it.
          const hover=selectedUnit?.kind==='monster'&&Math.hypot(drop.x-hoverWorld.x,drop.y-hoverWorld.y)<30;
          g.save();g.fillStyle='#93652b';g.strokeStyle='#ffe099';g.lineWidth=1.6;
          g.beginPath();g.ellipse(drop.x,drop.y,hover?17:10,hover?12:7,0,0,Math.PI*2);g.fill();g.stroke();
          g.fillStyle='#ffe099';for(const dx of [-4,0,4]){g.beginPath();g.ellipse(drop.x+dx,drop.y-3,3,1.8,0,0,Math.PI*2);g.fill();}
          if(hover){g.font='bold 15px sans-serif';g.textAlign='center';g.fillText(drop.gold+' G',drop.x,drop.y-20);}
          g.restore();continue;
        }
        if(selectedUnit?.kind!=="monster"||!state.homeLevel||!drop.ampDrop||Math.hypot(drop.x-hoverWorld.x,drop.y-hoverWorld.y)>=30||
           state.heroes.some(h=>h.active&&!h.ko&&h.hp>0&&Math.hypot(h.x-hoverWorld.x,h.y-hoverWorld.y)<=30))continue;
        const item=drop.items.find(it=>Sim.getLootDef(it?.id||it)?.kind==="amp");
        if(!item)continue;
        g.save();g.globalAlpha=.88;g.fillStyle="#342a40";g.strokeStyle="#d6a6ff";g.lineWidth=1.5;
        g.beginPath();g.arc(drop.x,drop.y,12,0,Math.PI*2);g.fill();g.stroke();
        const img=getAmpImage(item.id||item);if(img)g.drawImage(img,drop.x-9,drop.y-9,18,18);
        g.restore();continue;
      }
      g.save();
      const radius = 27 / Math.max(.5, cam.zoom);
      g.fillStyle = "#503d20"; g.strokeStyle = "#f5d27c"; g.lineWidth = 3;
      g.beginPath(); g.arc(drop.x, drop.y, radius, 0, Math.PI * 2); g.fill(); g.stroke();
      g.font = `bold ${Math.round(17 / Math.max(.5, cam.zoom))}px Microsoft YaHei, sans-serif`;
      g.fillStyle = "#ffe6a6"; g.textAlign = "center";
      const physicalAmp=drop.ampDrop&&drop.items.find(it=>Sim.getLootDef(it?.id||it)?.kind==="amp");
      if(physicalAmp){
        const img=getAmpImage(physicalAmp.id||physicalAmp);
        if(img)g.drawImage(img,drop.x-radius*.75,drop.y-radius*.85,radius*1.5,radius*1.5);
        else{g.fillStyle="#d6a6ff";g.fillText((globalThis.GameI18n?.text || (text=>text))("✦"),drop.x,drop.y+5);}

      }else{
        g.fillText((globalThis.GameI18n?.text || (text=>text))(`${drop.gold}金`), drop.x, drop.y + 5);
        if (drop.items.length){g.fillStyle="#a5edbe";g.fillText((globalThis.GameI18n?.text || (text=>text))("+物品"),drop.x,drop.y+radius+19);}
      }
      g.restore();
    }
    for (const ld of fighting?[]:state.lootDrops) {
      g.save();
      g.globalAlpha = Math.max(0, ld.life / ld.max);
      g.fillStyle = "#ffd859";
      g.font = "bold 14px Microsoft YaHei, sans-serif";
      g.textAlign = "center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))(ld.label), ld.x, ld.y);
      g.restore();
    }
    for (const ft of state.floatTexts.filter(ft=>ft.salvageNotice)) {
      g.save();
      g.globalAlpha = Math.max(0, ft.life / ft.max);
      g.fillStyle = ft.color;
      g.font = "bold 15px Microsoft YaHei, sans-serif";
      g.textAlign = "center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))(ft.text), ft.x, ft.y);
      g.restore();
    }

    // Small part names and countdowns remain visible; hover for full durability.
    drawCorpsePartIndicators(g);
    drawFriendlySelection(g);
    drawRaidTargetPreview(g);

    if(state.homeLevel&&state.phase==="prep"){
      const sc=state.prepScout;
      window.PrepScoutArt?.drawSurvey(g,state,cam.zoom);
      if(sc&&(!["intercepted","escaped"].includes(sc.status)||sc.returnTime>0)){
        const scPit=sc.pitState?pitOpeningMetrics(sc.pitState,T):null;
        if(!sc.pitState||sc.pitState.phase==="climb"||scPit.open){
        g.save();
        if(sc.status==="scanning"&&!sc.pitState&&!(sc.scoutParalyzed>0)&&!(sc.scoutFrozen>0)){
          const p=Math.min(1,(sc.scanProgress||0)/Math.max(1,sc.scanDuration||6.5));
          g.strokeStyle="rgba(198,120,255,.55)";g.lineWidth=2.5;
          g.beginPath();g.arc(sc.x,sc.y,28+((performance.now()/22)%75),0,Math.PI*2);g.stroke();
          g.fillStyle="rgba(198,120,255,.16)";
          g.beginPath();g.arc(sc.x,sc.y,44,0,Math.PI*2);g.fill();
        }
        if(!window.PrepScoutArt?.draw(g,sc)){
          Sprites.drawAdventurer(g,sc.x,sc.y,.84,{cls:"mage",gender:"female",tier:"iron",hp:sc.hp,
            presentationWalk:sc.status!=="scanning",characterTravel:sc.travel||0},sc.animationTime||0,sc.facing>=0);
        }
        if(selectedUnit?.kind==="scout"){
          g.strokeStyle="#debcff";g.lineWidth=2;g.beginPath();g.ellipse(sc.x,sc.y+2,24,9,0,0,Math.PI*2);g.stroke();
        }
        drawBar(g,sc.x,sc.y+22,54,6,sc.hp,sc.maxHp,"#c678ff",
          sc.returnTime>0?"回城中":sc.status==="fleeing"?"💨 携情报撤退":sc.status==="scanning"?`🔮 探测 ${Math.round((sc.surveyCoverage||0)*100)}%`:`🔮 探子 ${sc.hp}/${sc.maxHp}`);
        g.restore();
        }
      }
    }
    window.CombatVFX?.airflow?.(g,(state.airflowFx||[]).filter(f=>f.kind==="bombBlast"));
    // Draw after enemy sprites so the compact reticle is visible over the target.
    if(["prep","battle"].includes(state.phase)){
      const m=selectedUnit?.kind==="monster"?state.monsters.find(m=>m.id===selectedUnit.id):null;
      const targetId=selectedUnit?.kind==="boss"?state.bossArcaneOrder?.targetStoneId:m?.directionalOrder?.targetStoneId||selectedGolems().find(a=>a.directionalOrder?.targetStoneId)?.directionalOrder?.targetStoneId;
      const stone=(mode==="command_attack"?pickAttackStone(hoverWorld.x,hoverWorld.y):null)||(state.boulders||[]).find(b=>b.id===targetId&&b.life>0);
      if(stone)drawFocusReticle(g,{x:stone.x,y:stone.y+18});
    }
    if(state.phase==="battle"){
      const focusIds=new Set();
      if(friendlySelectionIds().includes('boss')&&state.bossArcaneOrder?.targetHeroId)focusIds.add(state.bossArcaneOrder.targetHeroId);
      if(selectedUnit?.kind==="monster"||selectedUnit?.kind==="friendly_group"){
        for(const m of state.monsters)if(friendlySelectionIds().includes(m.id)&&m.order?.type==="attack")focusIds.add(m.order.targetId);
      }
      if(mode==="command_attack"){const hover=pickAttackHero(hoverWorld.x,hoverWorld.y);if(hover)focusIds.add(hover.id);}
      if(["monster","friendly_group"].includes(selectedUnit?.kind)){
        const m=selectedGolems().find(m=>m.directionalOrder?.targetBombId);
        const b=(mode==="command_attack"?pickAttackBomb(hoverWorld.x,hoverWorld.y):null)||(state.detachedBombs||[]).find(b=>b.id===m?.directionalOrder?.targetBombId&&b.timer>0);
        if(b)drawFocusReticle(g,{x:b.x,y:b.y+6-(b.z||0)});
      }
      for(const h of state.heroes)if(focusIds.has(h.id)&&h.active&&!h.ko&&!h.escaped&&h.hp>0&&!h.pitState)drawFocusReticle(g,h);
    }
    if(selectedUnit?.kind==="boss"&&state.bossArcaneOrder&&!state.bossArcaneOrder.targetHeroId&&mode!=="aim_direction"){
      const o=state.bossArcaneOrder,m={x:state.bossX,y:state.bossY,id:"boss"};
      g.save();g.strokeStyle="#d6baff";g.globalAlpha=.6;g.lineWidth=2;g.setLineDash([7,5]);
      for(const path of Sim.previewDirectedCast(state,m,"arcane",m.x+o.dx*Sim.OWNER_ARCANE_RANGE,m.y+o.dy*Sim.OWNER_ARCANE_RANGE)){
        g.beginPath();g.moveTo(m.x,m.y);for(const n of path)g.lineTo(n.x,n.y);g.stroke();
      }g.restore();
    }
    if(mode==="aim_direction"&&directedAim){
      const a=directedAim,m=a.kind==="boss"?{x:state.bossX,y:state.bossY,id:"boss"}:
        state.monsters.find(m=>m.id===a.id&&m.bodyHp>0);
      if(m){
        const paths=Sim.previewDirectedCast(state,m,a.ability,hoverWorld.x,hoverWorld.y);
        const abDef=a.kind==="monster"?Sim.directionalAbilities(state,m).find(x=>x.id===a.ability):null;
        const dist=Math.hypot(hoverWorld.x-m.x,hoverWorld.y-m.y);
        const outOfRange=abDef&&!a.repeat&&dist>(abDef.range||180);
        g.save();g.lineWidth=2.4;g.setLineDash([7,5]);
        if(abDef?.range){
          g.strokeStyle="rgba(248,220,145,0.34)";g.lineWidth=1.6;
          g.beginPath();g.arc(m.x,m.y,abDef.range,0,Math.PI*2);g.stroke();
        }
        g.lineWidth=2.4;
        g.strokeStyle=a.ability==="arcane"?"#d6baff":["medusa","janus"].includes(a.ability)?"#e0baf3":outOfRange?"#ffb86c":"#f8dc91";
        for(const path of paths){
          g.beginPath();g.moveTo(m.x,m.y);
          for(const n of path)g.lineTo(n.x,n.y);
          g.stroke();
          for(const n of path)if(n.mirror){
            g.setLineDash([]);g.fillStyle=n.physical?"#ff9c80":"#a7e9ff";
            g.beginPath();g.arc(n.x,n.y,5,0,Math.PI*2);g.fill();g.setLineDash([7,5]);
          }
        }
        g.setLineDash([]);
        g.strokeStyle=outOfRange?"#ffb86c":"#7affb5";g.lineWidth=2;
        g.beginPath();g.arc(hoverWorld.x,hoverWorld.y,11,0,Math.PI*2);g.stroke();
        g.beginPath();g.moveTo(hoverWorld.x-15,hoverWorld.y);g.lineTo(hoverWorld.x+15,hoverWorld.y);
        g.moveTo(hoverWorld.x,hoverWorld.y-15);g.lineTo(hoverWorld.x,hoverWorld.y+15);g.stroke();
        if(outOfRange){
          g.fillStyle="#ffd499";g.font="bold 12px Microsoft YaHei,sans-serif";g.textAlign="center";
          g.fillText((globalThis.GameI18n?.text || (text=>text))("超程 · 自动走近"),hoverWorld.x,hoverWorld.y-18);
        }
        g.restore();
      }
    }
    // 16. Deployment / movement / trap cursor previews
    if (mode === "deploy") {
      const ok = DMap.isPointWalkable(hoverWorld.x, hoverWorld.y, 20, state.gates, state.map);
      const rm = DMap.getRoomAt(hoverWorld.x, hoverWorld.y, state.map);
      const forbidden = !ok || (rm && (rm.kind === "entrance" || rm.kind === "sanctum"));
      const meta = Sim.computeMonsterMeta(state.bench.headId, state.bench.bodyId, state.bench.legId);
      g.save();
      g.globalAlpha = 0.78;
      g.strokeStyle = forbidden ? "#ef665b" : "#52d697";
      g.lineWidth = 2.8;
      g.beginPath(); g.arc(hoverWorld.x, hoverWorld.y, meta.b.range, 0, Math.PI * 2); g.stroke();
      const fake = {
        headId: state.bench.headId, bodyId: state.bench.bodyId, legId: state.bench.legId,
        headHp: meta.maxHeadHp, bodyHp: meta.maxBodyHp, legHp: meta.maxLegHp,
        ambushReady: Boolean(rm && (rm.kind === "vault" || rm.kind === "spikes" || rm.kind === "guard" || rm.kind === "crypt")),
        facing: -1
      };
      Sprites.drawModularMonster(g, hoverWorld.x, hoverWorld.y, 0.56, fake, animTime, meta.stability);
      g.fillStyle = forbidden ? "#ff9e94" : (fake.ambushReady ? "#ffd859" : "#b8ffdb");
      g.font = "bold 15px Microsoft YaHei, sans-serif";
      g.textAlign = "center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))(forbidden ? "✕ 不可放置" : (fake.ambushReady ? "⚡ 潜伏伏击点!" : "✓ 点击部署")), hoverWorld.x, hoverWorld.y - 58);
      g.restore();
    } else if (mode === "command_move" && selectedUnit && selectedUnit.kind === "monster") {
      const src = state.monsters.find(m => m.id === selectedUnit.id);
      if (src) {
        const path = DMap.findCellPath(src.x, src.y, hoverWorld.x, hoverWorld.y, state.gates, state.map);
        const ok = path.length && DMap.isPointWalkable(hoverWorld.x, hoverWorld.y, src.radius + 2, state.gates, state.map);
        g.save(); g.strokeStyle = ok ? "#7affb5" : "#ff947e"; g.lineWidth = 3; g.setLineDash([7, 5]);
        g.beginPath(); g.moveTo(src.x, src.y);
        for (const wp of path) g.lineTo(wp.x, wp.y);
        g.lineTo(hoverWorld.x, hoverWorld.y); g.stroke();
        g.strokeRect(hoverWorld.x - 12, hoverWorld.y - 12, 24, 24);
        g.restore();
      }
    } else if(mode==="build_furniture"&&pendingFurnitureId){
      const site=Sim.inspectFurnitureSite(state,pendingFurnitureId,hoverWorld.x,hoverWorld.y),f=site.f;
      if(f){g.save();g.globalAlpha=.65;window.EstateProps.drawFurniture(g,f,DMap.TILE);g.globalAlpha=1;
        g.fillStyle=site.ok?"rgba(82,214,151,.13)":"rgba(239,102,91,.25)";g.strokeStyle=site.ok?"#52d697":"#ef665b";g.lineWidth=3;
        g.fillRect(f.c*T,f.r*T,f.w*T,f.h*T);g.strokeRect(f.c*T,f.r*T,f.w*T,f.h*T);
        if(site.ok&&["sofa","table","meal_table","prep_counter","shelf","chair","throne","crate","barrel","workshop_cabinet","workshop_shelf"].includes(f.type)&&state.map.tiles.slice(f.r,f.r+f.h).some(row=>row.slice(f.c,f.c+f.w).some(t=>t.zone==="ember"&&!t.cooledFromLava))){g.fillStyle="#ffb36c";g.font="bold 16px sans-serif";g.textAlign="center";g.fillText(tr("岩浆将烧毁家具","Lava will burn furniture"),(f.c+f.w/2)*T,f.r*T-10);}
        g.restore();}
    } else if (mode === "place_trap") {
      const anchor=aimingBoulder&&boulderAnchor?boulderAnchor:{wx:hoverWorld.x,wy:hoverWorld.y};
      const multi=["t_spikes","t_shock"].includes(pendingTrapId);
      const plan=Sim.trapAreaPlan(state,pendingTrapId,anchor.wx,anchor.wy,multi?hoverWorld.x:anchor.wx,multi?hoverWorld.y:anchor.wy);
      g.save();g.lineWidth=2.5;
      for(const c of plan.cells){
        g.fillStyle=plan.ok?"rgba(104,198,255,.20)":"rgba(239,102,91,.18)";
        g.strokeStyle=plan.ok?"#68c6ff":"#ef665b";
        g.fillRect(c.x-T/2+2,c.y-T/2+2,T-4,T-4);g.strokeRect(c.x-T/2+2,c.y-T/2+2,T-4,T-4);
      }
      g.fillStyle=plan.ok?"#b8e6ff":"#ff9e94";g.font="bold 14px Microsoft YaHei, sans-serif";g.textAlign="center";
      const placementHint = plan.ok ? tr(
        `${plan.cells.length}格 · ${plan.cost}金${plan.power?` · ${plan.power}电力`:""}${multi?" · 拖拽铺设":""} · 右键退出`,
        `${plan.cells.length} ${plan.cells.length===1?"Tile":"Tiles"} · ${plan.cost}g${plan.power?` · ${plan.power} Power`:""}${multi?" · Drag to Place":""} · Right-click to Exit`
      ) : (globalThis.GameI18n?.text || (text=>text))(plan.reason);
      g.fillText(placementHint,hoverWorld.x,hoverWorld.y-36);
      g.restore();
    }

    if(mode==='erase_warehouse'){
      const c=DMap.worldToCell(hoverWorld.x,hoverWorld.y),room=(state.warehouses||[]).find(a=>c.c>=a.c&&c.c<a.c+a.w&&c.r>=a.r&&c.r<a.r+a.h);
      if(room){g.save();g.fillStyle='rgba(246,116,100,.2)';g.strokeStyle='#ffb49f';g.lineWidth=4/cam.zoom;g.fillRect(room.c*T,room.r*T,room.w*T,room.h*T);g.strokeRect(room.c*T,room.r*T,room.w*T,room.h*T);g.restore();}
    }
    if(wallDraft&&wallDraft.mode===mode){
      const end=DMap.worldToCell(hoverWorld.x,hoverWorld.y),material=mode==="build_barricade"?"wood":"stone";
      g.save();g.lineWidth=2.5/cam.zoom;
      for(const c of wallLine(wallDraft,end)){
        const p=DMap.cellToWorld(c.c,c.r),site=Sim.inspectWallSite(state,p.x,p.y,material),ok=site.ok&&site.action==="built";
        g.fillStyle=ok?"rgba(82,214,151,.22)":"rgba(239,102,91,.16)";g.strokeStyle=ok?"#52d697":"#ef665b";g.fillRect(c.c*T+3,c.r*T+3,T-6,T-6);g.strokeRect(c.c*T+3,c.r*T+3,T-6,T-6);
      }g.restore();
    }
    if(['build_warehouse','build_room','build_road'].includes(mode)&&warehouseDraft){
      const c=DMap.worldToCell(hoverWorld.x,hoverWorld.y),left=Math.min(c.c,warehouseDraft.c)*T,top=Math.min(c.r,warehouseDraft.r)*T,w=(Math.abs(c.c-warehouseDraft.c)+1)*T,h=(Math.abs(c.r-warehouseDraft.r)+1)*T;
      g.save();g.fillStyle='rgba(110,190,178,.2)';g.strokeStyle='#b0e0c9';g.lineWidth=3/cam.zoom;
      if(mode==='build_road'){let x=warehouseDraft.c,y=warehouseDraft.r;while(true){g.fillRect(x*T,y*T,T,T);g.strokeRect(x*T,y*T,T,T);if(x===c.c&&y===c.r)break;if(x!==c.c)x+=Math.sign(c.c-x);else y+=Math.sign(c.r-y);}}
      else {g.fillRect(left,top,w,h);g.strokeRect(left,top,w,h);if(mode==='build_room'){g.fillStyle='#e8c98a';g.fillRect(left+(Math.floor(w/T/2)-1)*T,top+h-T,2*T,T);}}
      g.restore();
    }
    if(state.homeLevel&&selectedFurnitureId){
      const f=state.map.homeFurniture.find(f=>f.id===selectedFurnitureId);
      if(f){g.save();g.strokeStyle='#e8ce86';g.lineWidth=3/cam.zoom;g.setLineDash(f.removed?[12,8]:[]);g.strokeRect(f.c*T+4,f.r*T+4,f.w*T-8,f.h*T-8);g.setLineDash([]);g.fillStyle='#f4dca5';g.font=`bold ${14/cam.zoom}px Microsoft YaHei,sans-serif`;g.textAlign='center';g.fillText((globalThis.GameI18n?.text || (text=>text))(`${f.name} · ${furnitureCondition(f)}`), (f.c+f.w/2)*T,f.r*T-12/cam.zoom);g.restore();}
    }
    if(state.homeLevel) drawHomeAmbientLighting(g, map, T);
    if(repairDraft&&mode==="repair_structure"&&state.phase==="prep"&&repairDraft.state===state){
      const box=repairAreaBounds(repairDraft,hoverWorld);
      g.save();g.fillStyle="rgba(82,214,151,.22)";g.strokeStyle="#8fffc7";g.lineWidth=3/cam.zoom;
      g.fillRect(box.x,box.y,box.w,box.h);g.strokeRect(box.x,box.y,box.w,box.h);
      g.font=`bold ${14/cam.zoom}px Microsoft YaHei,sans-serif`;g.textAlign="center";g.fillStyle="#d8ffec";
      g.fillText(tr("松开左键修理范围内目标","Release to repair targets"),box.x+box.w/2,box.y-8/cam.zoom);
      g.restore();
    }
    drawChestLesson(g);
    drawHomeTutorialTarget(g);
    // Selection is a world-space overlay, never buried under mechanism art.
    if(Board)Board.draw(g,state,{selection:selectedUnit,zoom:cam.zoom});
    g.restore();
    // Pre-baked low-res cinematic vignette in screen space (1 fast drawImage/frame).
    if (state.homeLevel) {
      if (!drawWorld._vignetteSprite) {
        const vc = document.createElement("canvas");
        vc.width = 256; vc.height = 144;
        const vg = vc.getContext("2d");
        const vgrad = vg.createRadialGradient(128, 72, 48, 128, 72, 152);
        vgrad.addColorStop(0, "rgba(8, 10, 26, 0)");
        vgrad.addColorStop(0.68, "rgba(8, 10, 26, 0.08)");
        vgrad.addColorStop(1, "rgba(5, 8, 22, 0.34)");
        vg.fillStyle = vgrad;
        vg.fillRect(0, 0, 256, 144);
        drawWorld._vignetteSprite = vc;
      }
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(drawWorld._vignetteSprite, 0, 0, canvas.width, canvas.height);
      g.restore();
    }
    // Weather covers the viewport, independent of the world's camera transform.
    if(state.weather==="rain"){
      g.save();
      g.strokeStyle="rgba(145,205,255,.24)";g.lineWidth=1.2;
      const tick=(performance.now()*0.38)%80;
      g.beginPath();
      for(let rx=-100;rx<LOGICAL_W+120;rx+=56){
        for(let ry=-80;ry<LOGICAL_H+80;ry+=72){
          const x0=rx+tick*0.5,y0=ry+tick;
          g.moveTo(x0,y0);g.lineTo(x0-10,y0+22);
        }
      }
      g.stroke();
      g.restore();
    }
    drawEnemyEdgeHUD(fighting);
  }
  function drawEnemyEdgeHUD(fighting){
    // Reset only this inexpensive transparent layer, including its clip stack.
    edgeCanvas.width=canvas.width;edgeCanvas.height=canvas.height;
    edgeCtx.setTransform(edgeCanvas.width/LOGICAL_W,0,0,edgeCanvas.height/LOGICAL_H,0,0);
    enemyEdgeMarkers=[];
    if(!window.EnemyEdgeIndicators)return;
    const sc=livePrepScout(),scout=sc?[{...sc,active:true,prepScout:true}]:[];
    enemyEdgeMarkers=EnemyEdgeIndicators.layout(fighting?state.heroes:scout,cam,LOGICAL_W,LOGICAL_H);
    EnemyEdgeIndicators.draw(edgeCtx,enemyEdgeMarkers,Sprites,LOGICAL_W,LOGICAL_H);
  }

  const spikeLessonCells=()=>[DMap.cellToWorld(3,2),DMap.cellToWorld(4,2)];
  function spikeLessonTraps(){
    return spikeLessonCells().map(p=>state.traps.find(t=>t.type==="t_spikes"&&t.integrity!==0&&!Sim.isPitBottomSpike(state,t)&&Math.hypot(t.x-p.x,t.y-p.y)<2));
  }
  function spikeLessonGroup(){
    const traps=spikeLessonTraps(),g=state.controlGroups?.[1];
    return traps.every(Boolean)&&traps.every(t=>g?.members?.some(m=>m.key==="trap:"+t.id));
  }
  function spikeLessonStage(){
    if(tutorialsDisabled||!state.homeLevel||state.phase!=="prep"||state.wave!==1||state.treasureStolen||state.homeSpikeLessonDone||
       !state.homeChestLessonDone||!state.homeMachineLessonDone||!state.homeWorkshopLessonDone||!state.homeDefenseLessonAcknowledged||!state.homeSpeedLessonDone)return "";
    if(state.homeSpikeLessonTested)return "tactics";
    if(!spikeLessonTraps().every(Boolean))return "build";
    if(!spikeLessonGroup())return "group";
    return state.homeSpikeLessonRaised?"retract":"extend";
  }
  function noteSpikeLessonKey(n){
    if(n!==1||!spikeLessonGroup()||!spikeLessonStage())return;
    const traps=spikeLessonTraps();
    if(traps.every(t=>Sim.spikeIsLive(state,t)))state.homeSpikeLessonRaised=true;
    else if(state.homeSpikeLessonRaised&&traps.every(t=>!t.manualLatched))state.homeSpikeLessonTested=true;
    saveProgress("尖刺教程");
  }
  function focusSpikeLesson(){
    const [a,b]=spikeLessonCells();
    if(spikeLessonStage()==="build")document.getElementById("homeTrapGroup").open=true;
    focusHomePoint({x:(a.x+b.x)/2,y:a.y},.85);
  }
  // Tutorial guidance is derived from the actual milestone flags, not UI visits.
  function chestExploreLessonPending(){
    return !tutorialsDisabled&&state.homeLevel&&state.phase==="prep"&&state.wave===1&&state.homeStarterChestLessonVersion===2&&state.homeChestLessonDone&&!state.homeChestExploreAcknowledged;
  }
  function homeTutorialTarget(){
    if(tutorialsDisabled||!state.homeLevel||state.phase!=="prep"||state.wave!==1||!state.homeChestLessonDone||chestExploreLessonPending()||state.treasureStolen||mode!=="normal")return null;
    const map=state.map;
    if(!state.homeMachineLessonDone){
      const p=map.machineWorld;if(!p)return null;
      const bedroom=map.homeRooms.find(r=>r.id==="bedroom");
      // Match the visible west-facing wall machine, not its floor anchor.
      const x=map.bedroomLayoutRevision>=5&&bedroom?(bedroom.c+bedroom.w)*map.tileSize-50:p.x;
      const y=p.y-(map.bedroomLayoutRevision>=5?25:50);
      return {kind:"machine",label:"移动到摇奖机",x,y,radius:78};
    }
    if(!state.homeWorkshopLessonDone){
      const b=map.workshopBench;if(!b)return null;
      return {kind:"workshop",label:"移动到拼装台",...DMap.cellToWorld(b.c,b.r),radius:56};
    }
    if(!state.homeDefenseLessonAcknowledged){
      const living=state.monsters.filter(m=>m.bodyHp>0&&!m.awayOnRaid&&!m.nativeKind);
      const m=living.find(m=>m.id===state.homeTutorialAssembledId)||living[0];
      if(!m)return null;
      return {kind:"golem",label:"定位新魔偶",x:m.x,y:m.y-24,radius:48};
    }
    return null;
  }
  function focusHomeTutorial(){
    const target=homeTutorialTarget();if(target)focusHomePoint(target,.68);
  }
  function drawHomeTutorialTarget(g){
    const stage=spikeLessonStage();
    if(stage&&stage!=="tactics"){
      const cells=spikeLessonCells(),traps=spikeLessonTraps();
      g.save();g.strokeStyle="#f5d17a";g.lineWidth=3/cam.zoom;g.setLineDash([8/cam.zoom,5/cam.zoom]);
      for(let i=0;i<cells.length;i++){if(stage==="build"&&traps[i])continue;const p=cells[i];g.fillStyle="rgba(245,209,122,.12)";g.fillRect(p.x-43,p.y-43,86,86);g.strokeRect(p.x-43,p.y-43,86,86);}
      g.restore();return;
    }
    const target=homeTutorialTarget();if(!target)return;
    const pulse=(Math.sin(animTime*4)+1)/2,r=target.radius+5*pulse;
    g.save();g.lineWidth=3/cam.zoom;g.strokeStyle="#f5d17a";
    g.globalAlpha=.72+.28*pulse;g.setLineDash([10/cam.zoom,6/cam.zoom]);
    g.beginPath();g.arc(target.x,target.y,r,0,Math.PI*2);g.stroke();g.setLineDash([]);
    const ay=target.y-r-24-6*pulse;
    g.fillStyle="#f5d17a";g.beginPath();g.moveTo(target.x-12,ay);g.lineTo(target.x+12,ay);g.lineTo(target.x,ay+16);g.closePath();g.fill();g.restore();
  }

  function drawHomeAmbientLighting(g, map, T) {
    if (!map.homeRooms || !map.homeRooms.length) return;
    // Bake the entire world's multiply + bloom lightmaps once into fixed low-res
    // world-space canvases (~768x480). Drawn directly in world coords: zero seams
    // across any DPI/zoom/pan/browser, and zero re-baking while panning or zooming.
    let layer = decorLayers.get("ambientLight");
    if (!layer || layer.map !== map || layer.wallsVersion !== map.wallsVersion) {
      let emberSig = 0;
      for (let r = 0; r < map.rows; r++) {
        const row = map.tiles[r];
        for (let c = 0; c < map.cols; c++) {
          const cell = row[c];
          if (cell.brazier || cell.zone === "ember") emberSig = (emberSig * 31 + (r * 64 + c) + (cell.brazier ? 1 : 2)) | 0;
        }
      }
      if (layer && layer.map === map) { layer.emberSig = emberSig; layer.wallsVersion = map.wallsVersion; }
      else layer = { emberSig, wallsVersion: map.wallsVersion };
    }
    const emberSig = layer.emberSig || 0;
    const worldPad = T * 14;
    const worldOx = -worldPad, worldOy = -worldPad;
    const worldW = map.cols * T + worldPad * 2, worldH = map.rows * T + worldPad * 2;
    const texScale = 0.14;
    const texW = Math.max(256, Math.round(worldW * texScale));
    const texH = Math.max(192, Math.round(worldH * texScale));
    const lightKey = `${map.cols}x${map.rows}:${map.homeRooms.length}:${map.bedroomLayoutRevision || 0}:${map.residenceRevision || 0}:${map.homeBathRepaired ? 1 : 0}:${emberSig}`;

    if (!layer.surface || layer.map !== map || layer.key !== lightKey || layer.texW !== texW || layer.texH !== texH) {
      const surface = layer?.surface || document.createElement("canvas");
      const surfaceMul = layer?.surfaceMul || document.createElement("canvas");
      if (surface.width !== texW) surface.width = texW;
      if (surface.height !== texH) surface.height = texH;
      if (surfaceMul.width !== texW) surfaceMul.width = texW;
      if (surfaceMul.height !== texH) surfaceMul.height = texH;
      const pBloom = surface.getContext("2d");
      const pMul = surfaceMul.getContext("2d");
      pBloom.setTransform(1, 0, 0, 1, 0, 0); pBloom.clearRect(0, 0, texW, texH);
      pMul.setTransform(1, 0, 0, 1, 0, 0); pMul.clearRect(0, 0, texW, texH);

      const scaleX = texW / worldW, scaleY = texH / worldH;
      // Build a source-over darkness mask (carved out by lights via destination-out)
      // instead of runtime "multiply" blending, which triggers full-screen backbuffer
      // readback stalls on D3D11/ANGLE GPUs.
      pMul.globalCompositeOperation = "source-over";
      pMul.fillStyle = "rgba(10, 14, 34, 0.42)";
      pMul.fillRect(0, 0, texW, texH);

      pMul.setTransform(scaleX, 0, 0, scaleY, -worldOx * scaleX, -worldOy * scaleY);
      pBloom.setTransform(scaleX, 0, 0, scaleY, -worldOx * scaleX, -worldOy * scaleY);

      pMul.globalCompositeOperation = "destination-out";
      for (let i = 0; i < map.homeRooms.length; i++) {
        const rm = map.homeRooms[i];
        if (rm.id === "east" || rm.id === "south") continue;
        pMul.fillStyle = rm.id === "court" ? "rgba(0, 0, 0, 0.26)" : "rgba(0, 0, 0, 0.34)";
        pMul.fillRect(rm.c * T - 14, rm.r * T - 14, rm.w * T + 28, rm.h * T + 28);
      }

      const addMulLight = (lx, ly, rad, r, gr, b, alpha = 1) => {
        const carve = Math.min(1, alpha * 0.88);
        const grad = pMul.createRadialGradient(lx, ly, rad * 0.05, lx, ly, rad);
        grad.addColorStop(0, `rgba(0,0,0,${carve.toFixed(3)})`);
        grad.addColorStop(0.52, `rgba(0,0,0,${(carve * 0.48).toFixed(3)})`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        pMul.fillStyle = grad;
        pMul.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      };

      const addBloom = (lx, ly, rad, r, gr, b, alpha) => {
        const grad = pBloom.createRadialGradient(lx, ly, rad * 0.04, lx, ly, rad);
        grad.addColorStop(0, `rgba(${r},${gr},${b},${alpha})`);
        grad.addColorStop(0.45, `rgba(${r},${gr},${b},${(alpha * 0.42).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
        pBloom.fillStyle = grad;
        pBloom.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      };

      for (let i = 0; i < map.homeRooms.length; i++) {
        const rm = map.homeRooms[i];
        if (rm.id === "east" || rm.id === "south") continue;
        const x = rm.c * T, y = rm.r * T, w = rm.w * T, h = rm.h * T;
        const rcx = x + w * 0.5, rcy = y + h * 0.5;

        // Wall sconces matching home-presentation.js positions
        if (["foyer", "lounge", "dining", "bedroom"].includes(rm.id)) {
          for (let n = 2; n < rm.h - 1; n += 3) {
            if (rm.id === "bedroom" && n === 5) continue;
            const sxPos = x + 19, syPos = y + n * T - 30;
            addMulLight(sxPos, syPos, T * 3.3, 152, 118, 62, 0.95);
            addBloom(sxPos, syPos, T * 1.85, 255, 174, 62, 0.26);
          }
        }

        // General room main light (works automatically for any room, including future rooms)
        if (rm.id === "bath") {
          addMulLight(rcx, rcy + T * 0.3, Math.max(w, h) * 0.70, 168, 100, 44, 0.96);
          addBloom(x + 2.0 * T, y + 4.4 * T, T * 3.3, 255, 112, 34, 0.24);
          addBloom(x + 8.6 * T, y + 2.4 * T, T * 3.1, 255, 122, 40, 0.22);
          if (map.homeBathRepaired) addBloom(x + 4.4 * T, y + 2.1 * T, T * 2.6, 78, 236, 226, 0.22);
        } else if (rm.id === "bedroom") {
          addMulLight(x + T * 5.4, y + T * 0.6, T * 3.7, 154, 114, 68, 0.94);
          addMulLight(x + w - 42, y + T * 7.2, T * 3.7, 156, 112, 62, 0.95);
          addMulLight(rcx, rcy, T * 4.3, 128, 102, 78, 0.80);
          addBloom(x + T * 5.4, y + T * 0.6, T * 2.0, 255, 180, 86, 0.21);
          addBloom(x + w - 42, y + T * 7.2, T * 1.9, 255, 188, 84, 0.24);
        } else if (rm.id === "gallery") {
          for (let k = 1; k < rm.h; k += 3) {
            addMulLight(x + w * 0.5, y + (k + 0.5) * T, T * 2.7, 136, 108, 74, 0.82);
          }
        } else {
          const span = Math.max(w, h);
          addMulLight(rcx, rcy, span * 0.64, 148, 116, 72, 0.92);
          addBloom(rcx, rcy, Math.min(T * 3.2, span * 0.36), 255, 192, 96, rm.id === "vault" ? 0.21 : 0.16);
        }
      }

      for (let r = 0; r < map.rows; r++) {
        const row = map.tiles[r];
        for (let c = 0; c < map.cols; c++) {
          const cell = row[c];
          if (cell.brazier && !cell.wall) {
            const bx = (c + 0.5) * T - 24, by = (r + 0.5) * T - 24;
            addMulLight(bx, by, T * 3.3, 160, 108, 48, 0.96);
            addBloom(bx, by, T * 2.0, 255, 148, 48, 0.26);
          } else if (cell.zone === "ember") {
            const ex = (c + 0.5) * T, ey = (r + 0.5) * T;
            addMulLight(ex, ey, T * 2.8, 168, 92, 36, 0.86);
            addBloom(ex, ey, T * 1.8, 255, 104, 30, 0.24);
          }
        }
      }
      layer = { map, key: lightKey, emberSig, wallsVersion: map.wallsVersion, texW, texH, surface, surfaceMul, worldOx, worldOy, worldW, worldH };
      decorLayers.set("ambientLight", layer);
    }

    const lViewW = LOGICAL_W / cam.zoom, lViewH = LOGICAL_H / cam.zoom;
    const lLeftW = cam.x - lViewW * 0.5, lTopW = cam.y - lViewH * 0.5;
    const uScale = layer.texW / layer.worldW, vScale = layer.texH / layer.worldH;
    const srcX = (lLeftW - layer.worldOx) * uScale, srcY = (lTopW - layer.worldOy) * vScale;
    const srcW = lViewW * uScale, srcH = lViewH * vScale;
    const sx0 = Math.max(0, srcX), sy0 = Math.max(0, srcY);
    const sx1 = Math.min(layer.texW, srcX + srcW), sy1 = Math.min(layer.texH, srcY + srcH);
    if (sx1 > sx0 && sy1 > sy0) {
      const dx = (sx0 - srcX) * (canvas.width / srcW), dy = (sy0 - srcY) * (canvas.height / srcH);
      const dw = (sx1 - sx0) * (canvas.width / srcW), dh = (sy1 - sy0) * (canvas.height / srcH);
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      g.drawImage(layer.surfaceMul, sx0, sy0, sx1 - sx0, sy1 - sy0, dx, dy, dw, dh);
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = 0.90 + Math.sin(animTime * 2.6) * 0.10;
      g.drawImage(layer.surface, sx0, sy0, sx1 - sx0, sy1 - sy0, dx, dy, dw, dh);
      g.restore();
    }

    // Crisp warm lantern halo around Aldren using pre-baked sprite
    if (Number.isFinite(state.bossX) && Number.isFinite(state.bossY) && drawWorld._warmGlowSprite) {
      const ar = T * 1.65;
      g.save();
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = 0.24 + Math.sin(animTime * 3.8) * 0.03;
      g.drawImage(drawWorld._warmGlowSprite, state.bossX - ar, state.bossY - 12 - ar, ar * 2, ar * 2);
      g.restore();
    }

    // Zero-GC deterministic HD-2D atmospheric dust motes & magma embers (pre-baked 16x16 sprites)
    if (!drawWorld._dustMoteSprite) {
      const makeMote = (inner, outer) => {
        const c = document.createElement("canvas"); c.width = c.height = 16;
        const cg = c.getContext("2d");
        const gr = cg.createRadialGradient(8, 8, 1, 8, 8, 8);
        gr.addColorStop(0, inner); gr.addColorStop(1, outer);
        cg.fillStyle = gr; cg.fillRect(0, 0, 16, 16);
        return c;
      };
      drawWorld._dustMoteSprite = makeMote("rgba(255, 232, 164, 0.95)", "rgba(255, 204, 110, 0)");
      drawWorld._emberSparkSprite = makeMote("rgba(255, 198, 92, 0.98)", "rgba(255, 86, 24, 0)");
    }
    const viewW = LOGICAL_W / cam.zoom, viewH = LOGICAL_H / cam.zoom;
    const minX = cam.x - viewW * 0.54, maxX = cam.x + viewW * 0.54;
    const minY = cam.y - viewH * 0.54, maxY = cam.y + viewH * 0.54;
    g.save();
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < map.homeRooms.length; i++) {
      const rm = map.homeRooms[i];
      if (rm.id === "east" || rm.id === "south" || rm.id === "court") continue;
      const rx = rm.c * T, ry = rm.r * T, rw = rm.w * T, rh = rm.h * T;
      if (rx + rw < minX || rx > maxX || ry + rh < minY || ry > maxY) continue;
      const isBath = rm.id === "bath";
      const sprite = isBath ? drawWorld._emberSparkSprite : drawWorld._dustMoteSprite;
      const count = isBath ? 8 : (rm.id === "lounge" || rm.id === "dining" ? 6 : 3);
      for (let k = 0; k < count; k++) {
        const seed = i * 37 + k * 19;
        const phase = (animTime * (isBath ? 0.24 : 0.09) + (seed % 100) * 0.01) % 1;
        const px = rx + (((seed * 73) % 90 + 5) / 100) * rw + Math.sin(animTime * (isBath ? 2.2 : 0.8) + seed) * (isBath ? 14 : 18);
        const py = isBath
          ? (ry + rh - 18 - phase * (rh - 36))
          : (ry + (((seed * 41) % 86 + 7) / 100) * rh + Math.cos(animTime * 0.7 + seed) * 14);
        const fade = Math.sin(phase * Math.PI);
        const sz = isBath ? (8 + (seed % 5)) : (7 + (seed % 6));
        g.globalAlpha = fade * (isBath ? 0.65 : 0.34);
        g.drawImage(sprite, px - sz * 0.5, py - sz * 0.5, sz, sz);
      }
    }
    g.restore();
  }

  function drawChestLesson(g){
    if(tutorialsDisabled||!state.homeLevel||state.homeChestLessonDone||state.phase!=="prep"||mode!=="normal")return;
    const p=Sim.starterChestLessonPending(state)[0];if(!p)return;
    const pulse=(Math.sin(animTime*4)+1)/2;
    g.save();g.strokeStyle="#f5d17a";g.lineWidth=3/cam.zoom;
    g.beginPath();g.arc(p.x,p.y,42+pulse*6,0,Math.PI*2);g.stroke();
    const ay=p.y-65-pulse*12;g.fillStyle="#f5d17a";g.beginPath();g.moveTo(p.x-15,ay);g.lineTo(p.x+15,ay);g.lineTo(p.x,ay+19);g.closePath();g.fill();g.restore();  }


  // Battlefield parts are visible, temporary rescue opportunities, not a
  // selectable loot inventory. Only survivors missing that part may attach it.
  function drawCorpsePartIndicators(g) {
    if(!state.homeLevel)return;
    let hovering=null,hoverDist=Infinity;
    for(const cp of state.corpses) {
      const y=cp.y-(cp.zOffset||0);
      const hoverDistance=Math.hypot(cp.x-hoverWorld.x,y-hoverWorld.y);
      if(hoverDistance<32 && hoverDistance<hoverDist) {
        hovering=cp;hoverDist=hoverDistance;
      }
      if(cp.ashed || cp.hp<=0 || !cp.partId || !["head","legs","wing"].includes(cp.kind) ||
         (Number.isFinite(cp.life) && cp.life<=0))continue;
      const def=cp.kind==="head"?Sim.getHead(cp.partId):cp.kind==="wing"?Sim.getWing(cp.partId):Sim.getLeg(cp.partId);
      if(!def)continue;
      if(state.homeSalvageLessonPending?.ids.includes(cp.id)){
        g.save();g.strokeStyle="#8fe2b6";g.lineWidth=2/Math.max(.3,cam.zoom);
        g.beginPath();g.ellipse(cp.x,y+3,23,13,0,0,Math.PI*2);g.stroke();g.restore();
      }
    }
    if(!hovering)return;
    const cp=hovering;
    const useful=!cp.ashed&&cp.partId&&cp.hp>0&&["head","legs","wing"].includes(cp.kind)&&
      (!Number.isFinite(cp.life)||cp.life>0);
    const def=useful?(cp.kind==="head"?Sim.getHead(cp.partId):cp.kind==="wing"?Sim.getWing(cp.partId):Sim.getLeg(cp.partId)):null;
    const rare=def&&((def.tag||"").includes("稀有")||Boolean(def.jackpot||def.rareGoldenDragon));
    const isNativeRemains=cp.kind==="remains"&&(cp.prologueRemains||cp.nativeRemains||cp.partId==="native");
    const lines=useful?[
      `${rare?"✦ 稀有 · ":""}${({head:"头部",legs:"腿部",wing:"翼部"}[cp.kind]||"零件")}：${def.name}`,
      `剩余耐久 ${cp.hp}`,
      "点击回收入库"
    ]:isNativeRemains?[
      tr("☠ 魔物遗骸","☠ Creature Remains"),
      tr("宅邸旧部遗骸，无法复活。","Remains of a fallen estate creature; cannot be revived."),
      ...(state.phase==="prep"?[tr("点击清理遗骸","Click to clear remains")]:[])
    ]:cp.kind==="remains"?[
      cp.partId==="bone"?"☠ 亡灵骨笼残骸 · 骨材不腐":"☠ 躯干遗骸 · 已损毁",
      "躯干不可拆装；幸存部件可独立回收",
      ...(state.phase==="prep"?[tr("点击清理遗骸","Click to clear wreckage")]:[])
    ]:["残骸失效 · 无法再安装"];
    if(state.phase==="battle"){
      if(state.heroes.some(h=>h.active&&!h.ko&&h.hp>0&&Math.hypot(h.x-hoverWorld.x,h.y-hoverWorld.y)<=30))return;
      if(isNativeRemains)lines.splice(0,lines.length,tr("☠ 魔物遗骸","☠ Creature Remains"));
      else if(cp.kind==="remains")lines.splice(0,lines.length,"损毁躯干 · 不可装配");
      else if(useful)lines.splice(2,lines.length-2,"战斗中需要派人员回收，并运回储藏室");
      else return;
    }
    const x=cp.x+24,y=cp.y-(cp.zOffset||0)-78;
    g.save();g.font="bold 12px Microsoft YaHei,sans-serif";g.textAlign="left";
    const width=Math.max(185,...lines.map(s=>g.measureText((globalThis.GameI18n?.text || (text=>text))(s)).width+20));
    const height=lines.length*21+13;
    g.fillStyle="rgba(19,25,39,.96)";g.strokeStyle=useful?"#96cfae":"#897789";g.lineWidth=1.5;
    g.beginPath();g.roundRect(x,y,width,height,8);g.fill();g.stroke();
    lines.forEach((s,i)=>{g.fillStyle=i===0?"#ffe1ac":"#d4dfec";g.fillText((globalThis.GameI18n?.text || (text=>text))(s),x+10,y+22+i*21);});
    g.restore();
  }
  function drawBar(g, x, y, w, h, val, max, color, label) {
    g.fillStyle = "#101420";
    g.fillRect(x - w * 0.5 - 1, y - 1, w + 2, h + 2);
    g.fillStyle = color;
    g.fillRect(x - w * 0.5, y, Math.max(0, w * (val / Math.max(1, max))), h);
    if (label) {
      g.fillStyle = "#fff6e5";
      g.save();
      const u=1/Math.max(.12,cam.zoom);g.font=`bold ${16*u}px Microsoft YaHei, sans-serif`;
      g.textAlign="center";g.textBaseline="top";
      const text=(globalThis.GameI18n?.text || (text=>text))(label);g.strokeStyle="#101420";g.lineWidth=3*u;g.lineJoin="round";
      g.strokeText(text,x,y+h+4*u);g.fillText(text,x,y+h+4*u);g.restore();
    }
  }

  function drawThreePartBar(g, x, y, m) {
    const w = 50, h = 5.5;
    const sw = (w - 4) / 3;
    const segs = [
      { hp: m.headHp, max: m.maxHeadHp, col: "#73d6ff" },
      { hp: m.bodyHp, max: m.maxBodyHp, col: "#52d697" },
      { hp: m.legHp,  max: m.maxLegHp,  col: "#f4b94c" }
    ];
    g.fillStyle = "#101420";
    g.fillRect(x - w * 0.5 - 1, y - 1, w + 2, h + 2);
    segs.forEach((s, i) => {
      const sx = x - w * 0.5 + i * (sw + 2);
      g.fillStyle = "#262e45";
      g.fillRect(sx, y, sw, h);
      if (s.hp > 0) {
        g.fillStyle = s.col;
        g.fillRect(sx, y, sw * (s.hp / Math.max(1, s.max)), h);
      }
    });
  }

  const SPIN_LOCK_TIMES = SlotFX.LOCK_TIMES;
  const SPIN_TOTAL_DUR = 3.0;

  function homeSpinMachineOptions() {
    const p = lastSpinResult?.presentation;
    if (!p) return {};
    const time = spinReveal ? spinReveal.t : p.lockTimes[2] + 4;
    return {
      resultParts:p.parts,
      locked:spinReveal ? spinReveal.locked : [true,true,true],
      reelStateFn:i => SlotFX.reelAt(p, i, time),
      resultEffect:time >= p.lockTimes[2] ? p.grade : null,
      effectTime:Math.max(0,time-p.lockTimes[2]),
      reducedMotion:p.reducedMotion
    };
  }

  function playSpinResultSound() {
    if (!spinReveal || spinReveal.resultSoundPlayed) return;
    spinReveal.resultSoundPlayed = true;
    if (state.homeLevel && lastSpinResult?.presentation) {
      if (Sfx.setSlotRolling) Sfx.setSlotRolling(false);
      const grade = lastSpinResult.presentation.soundGrade;
      const sound = grade === 'jackpot' ? Sfx.slotJackpot : grade === 'win' ? Sfx.slotWin : Sfx.slotEmpty;
      if (sound) sound();
    } else if (spinReveal.jackpot === 3 && Sfx.victory) Sfx.victory();
    else if (Sfx.spinComplete) Sfx.spinComplete();
  }

  function skipSpinToStop() {
    if (!spinReveal) return;
    spinReveal.locked = [true,true,true];
    spinReveal.t = spinReveal.lockTimes?.[2] || SPIN_LOCK_TIMES[2];
    playSpinResultSound();
    syncSpinModalUI();
  }

  function getSpinReelProgress(lockIdx, t) {
    const lockT = SPIN_LOCK_TIMES[lockIdx];
    const progress = Math.min(1, t / lockT);
    const speed = (8.0 + lockIdx * 1.4) * (1 - 0.28 * progress * progress);
    return t * speed + lockIdx * 1.7;
  }

  function getSpinDisplayItem(pool, lockIdx, t) {
    const pos = getSpinReelProgress(lockIdx, t);
    return pool[Math.floor(pos) % pool.length];
  }

  function drawSlotDrum(c, kind, pool, realId, lockIdx, scaleAmt) {
    c.clearRect(0, 0, 32, 32);
    if (!spinReveal || spinReveal.locked[lockIdx]) {
      let settleY = 0;
      if (spinReveal) {
        const dtLock = Math.max(0, spinReveal.t - SPIN_LOCK_TIMES[lockIdx]);
        if (dtLock < 0.26) {
          settleY = Math.sin((dtLock / 0.26) * Math.PI) * 3.8;
          c.fillStyle = "rgba(255, 224, 102, 0.28)";
          c.fillRect(0, 0, 32, 32);
        }
      }
      Sprites.drawPartIcon(c, kind, realId, 16, 17 + settleY, scaleAmt, animTime);
      return;
    }

    const pos = getSpinReelProgress(lockIdx, spinReveal.t);
    const baseIdx = Math.floor(pos);
    const frac = pos - baseIdx;
    const curItem = pool[baseIdx % pool.length];
    const nxtItem = pool[(baseIdx + 1) % pool.length];

    c.save();
    c.beginPath(); c.rect(0, 0, 32, 32); c.clip();
    Sprites.drawPartIcon(c, kind, curItem.id, 16, 17 + frac * 30, scaleAmt * 0.94, animTime);
    Sprites.drawPartIcon(c, kind, nxtItem.id, 16, 17 + (frac - 1) * 30, scaleAmt * 0.94, animTime);
    const grad = c.createLinearGradient(0, 0, 0, 32);
    grad.addColorStop(0, "rgba(10,14,24,0.55)");
    grad.addColorStop(0.25, "rgba(10,14,24,0)");
    grad.addColorStop(0.75, "rgba(10,14,24,0)");
    grad.addColorStop(1, "rgba(10,14,24,0.55)");
    c.fillStyle = grad;
    c.fillRect(0, 0, 32, 32);
    c.restore();
  }

  function drawHomeLever(pullAmt) {
    // Use the original ornate 777 Alchemy Machine art, NOT the placeholder
    // rectangular "777" box. This is the same canonical drawing used in the
    // intro and spinning close-up; enlarge its home-panel canvas to preserve
    // readable reels, brass trim, geothermal dome and exterior steel handle.
    const job = state.homeSpinJob;
    const active = Boolean(job && job.phase === "operating");
    const revealRelease = !job && spinReveal && spinReveal.t < 0.32 ? Math.pow(1 - spinReveal.t / 0.32, 2) : 0;
    const leverPull = active ? Math.sin(Math.min(1, job.elapsed / 0.75) * Math.PI * 0.5) : (revealRelease || pullAmt);
    const g = leverCtx;
    const W = 260, H = 152;
    g.clearRect(0, 0, W, H);
    g.save();
    const wall = g.createLinearGradient(0, 0, 0, H);
    wall.addColorStop(0, "#222b42");
    wall.addColorStop(0.65, "#171f34");
    wall.addColorStop(1, "#111725");
    g.fillStyle = wall;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(109, 124, 159, 0.17)";
    g.lineWidth = 1;
    for (let y = 26; y <= 112; y += 27) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }
    // Stone plinth anchors the machine physically inside the workshop.
    g.fillStyle = "#343749";
    g.fillRect(11, 137, 238, 8);
    g.fillStyle = "#6f624e";
    g.fillRect(11, 137, 238, 2);

    Sprites.drawAlchemySlotMachine(g, 17, 7, 225, 132, {
      t: animTime,
      pullAmt: leverPull,
      compact: false,
      dusty: false,
      locked: active ? [false, false, false] : [true, true, true],
      targetIds: {
        headId: state.bench.headId,
        bodyId: state.bench.bodyId,
        legId: state.bench.legId
      },
      pools: [Sim.HEADS, Sim.BODIES, Sim.LEGS],
      resultParts:active?null:state.homeLastRolls?.[state.homeLastRolls.length-1]?.parts,
      reelProgressFn: active ? (idx, t) => getSpinReelProgress(idx, job.elapsed || 0) : null,
      showPartIcons: true,
      ...(!job ? homeSpinMachineOptions() : {})
    });
    g.restore();
  }

  function royalGolemModel(q,h={}){
    const meta=Sim.computeMonsterMeta(q.headId,q.bodyId,q.legId),wing=q.wingId?Sim.getWing(q.wingId):null;
    return {...q,royalPaint:true,royalWeapon:q.royalWeapon||'royal_polehammer',x:h.x||0,y:h.y||0,headHp:meta.maxHeadHp,bodyHp:meta.maxBodyHp,legHp:meta.maxLegHp,maxHeadHp:meta.maxHeadHp,maxBodyHp:meta.maxBodyHp,maxLegHp:meta.maxLegHp,wingHp:wing?.hp||0,maxWingHp:wing?.hp||0,flightState:'ground',facing:h.facing||1,ampSlots:[],hitFlash:h.hitFlash||0,stunned:h.stunned||0};
  }
  // The inspector is an identity thumbnail, not a live combat animation.
  function inspectionGolemModel(m){
    return {headId:m.headId,bodyId:m.bodyId,legId:m.legId,wingId:m.wingId,
      headHp:m.headHp,bodyHp:m.bodyHp,legHp:m.legHp,wingHp:m.wingHp,
      maxHeadHp:m.maxHeadHp,maxBodyHp:m.maxBodyHp,maxLegHp:m.maxLegHp,maxWingHp:m.maxWingHp,
      royalPaint:m.royalPaint,royalWeapon:m.royalWeapon,weapon:m.weapon,ampSlots:m.ampSlots||[],
      facing:1,flightState:"ground",flightLift:0,stunned:0};
  }
  const portraitPose={time:0,visual:{},locomotion:{speed:0,travel:0,dirX:1,airSpeed:0},flightAmount:0,flightSpeed:0,verticalSpeed:0};
  function renderInspectionPortrait(){
    const canvas=document.getElementById("inspectPortrait"),g=canvas.getContext("2d");
    const unit=selectedUnit?.kind==="monster"?state.monsters.find(m=>m.id===selectedUnit.id):
      selectedUnit?.kind==="hero"?state.heroes.find(h=>h.id===selectedUnit.id):selectedUnit?.kind==="scout"?state.prepScout:null;
    const ownerSelected=selectedUnit?.kind==="boss";
    canvas.hidden=!unit&&!ownerSelected;g.clearRect(0,0,canvas.width,canvas.height);
    if(ownerSelected){Sprites.drawDemonLordCharacter(g,48,96,.78,0,"idle","chill",{facing:1});canvas.setAttribute("aria-label","Aldren");return;}
    if(!unit)return;
    if(selectedUnit.kind==="scout"){
      window.PrepScoutArt?.portrait(g,48,52,40);canvas.setAttribute("aria-label",tr("魔法探子","Arcane Scout"));
    }else if(unit.reclaimedGolem){
      const q=unit.reclaimedGolem,meta=Sim.computeMonsterMeta(q.headId,q.bodyId,q.legId),m=inspectionGolemModel(royalGolemModel(q));
      Sprites.drawModularMonster(g,48,96,Math.min(.7,90/Sprites.getModularHeadHeight(m)),m,0,meta.stability,portraitPose);
      canvas.setAttribute("aria-label","王国改造魔偶");
    }else if(selectedUnit.kind==="hero"){
      Sprites.drawAdventurer(g,48,96,.85,{id:unit.id,cls:unit.cls,tier:unit.tier,gender:unit.gender,look:unit.look,buildRoute:unit.buildRoute,ampSlots:unit.ampSlots,weapon:unit.weapon,x:0,y:0,facing:1,hp:unit.hp,maxHp:unit.maxHp},0,true);
      canvas.setAttribute("aria-label",Sim.HERO_TIERS[unit.tier].name+Sim.HERO_CLASSES[unit.cls].name);
    }else if(unit.nativeKind){
      Sprites.drawNaturalMonster(g,48,94,.85,unit.nativeKind,0,"chill",1);
      canvas.setAttribute("aria-label",unit.displayName);
    }else{
      const meta=Sim.computeMonsterMeta(unit.headHp>0?unit.headId:null,unit.bodyId,unit.legHp>0?unit.legId:null,unit,state.map);
      const model=inspectionGolemModel(unit);
      Sprites.drawModularMonster(g,48,96,Math.min(.7,90/Sprites.getModularHeadHeight(model)),model,0,meta.stability,portraitPose);
      canvas.setAttribute("aria-label",Sim.getBody(unit.bodyId).name);
    }
  }

  function renderBenchPreview() {
    // In home mode all five preview canvases are descendants of this
    // closed details element. Draw the current live pose on the first
    // frame after opening, but never paint an invisible preview.
    if(state.homeLevel&&!document.getElementById("homeMachineDetails").open)return;
    benchCtx.clearRect(0, 0, 64, 76);

    let headId = state.bench.headId;
    let bodyId = state.bench.bodyId;
    let legId = state.bench.legId;
    let pullAmt = 0;

    if (spinReveal) {
      const t = spinReveal.t;
      if (t < 0.22) pullAmt = (t / 0.22) * 0.24;
      else if (t < 0.60) pullAmt = 0.24 + ((t - 0.22) / 0.38) * 0.76;
      else if (t < 0.80) pullAmt = 1.0;
      else if (t < 1.18) pullAmt = 1 - (t - 0.80) / 0.38;
      else pullAmt = 0;

      const hItem = spinReveal.locked[0] ? Sim.getHead(state.bench.headId) : getSpinDisplayItem(Sim.HEADS, 0, t);
      const bItem = spinReveal.locked[1] ? Sim.getBody(state.bench.bodyId) : getSpinDisplayItem(Sim.BODIES, 1, t);
      const lItem = spinReveal.locked[2] ? Sim.getLeg(state.bench.legId) : getSpinDisplayItem(Sim.LEGS, 2, t);
      headId = hItem.id;
      bodyId = bItem.id;
      legId = lItem.id;

      document.getElementById("pickHeadName").textContent = hItem.name;
      document.getElementById("pickHeadTag").textContent = spinReveal.locked[0] ? `${hItem.tag} · 已锁定` : `${hItem.tag} · 转动中`;
      document.getElementById("pickBodyName").textContent = bItem.name;
      document.getElementById("pickBodyTag").textContent = spinReveal.locked[1] ? `${bItem.tag} · 已锁定` : `${bItem.tag} · 转动中`;
      document.getElementById("pickLegName").textContent = lItem.name;
      document.getElementById("pickLegTag").textContent = spinReveal.locked[2] ? `${lItem.tag} · 已锁定` : `${lItem.tag} · 转动中`;
    }

    const meta = Sim.computeMonsterMeta(headId, bodyId, legId);
    const fake = {
      headId, bodyId, legId,
      headHp: meta.maxHeadHp, bodyHp: meta.maxBodyHp, legHp: meta.maxLegHp,
      facing: -1
    };
    const previewY = spinReveal && !spinReveal.locked[1] ? 64 : 66;
    // The portrait over the 777 depicts the SELECTED living character, not
    // the unrelated inventory assembly blueprint. Keep all equipment, wings,
    // missing parts, damage and facing from that actual monster instance.
    const previewHome = selectedUnit?.kind==="monster" &&
      state.monsters.find(m=>m.id===selectedUnit.id&&m.bodyHp>0&&!m.awayOnRaid);
    if(previewHome?.nativeKind){
      Sprites.drawNaturalMonster(benchCtx,32,previewY,.46,previewHome.nativeKind,animTime,"chill",previewHome.facing);
    }else{
      const preview = previewHome || fake;
      const previewMeta = previewHome ? Sim.computeMonsterMeta(preview.headHp>0?preview.headId:null,
        preview.bodyId,preview.legHp>0?preview.legId:null,preview,state.map) : meta;
      const scale = Math.min(.41, (previewY - 3) / Sprites.getModularHeadHeight(preview));
      Sprites.drawModularMonster(benchCtx,32,previewY,scale,preview,animTime,previewMeta.stability);
    }
    const portrait=document.getElementById("benchPreview");
    portrait.title=previewHome?"当前选中的魔偶":"待拼装组合";
    if(state.homeLevel) drawHomeLever(pullAmt);
    else if (Sprites.drawDemonLever) Sprites.drawDemonLever(leverCtx, 104, 76, pullAmt, animTime, spinReveal, true);

    drawSlotDrum(iconHeadCtx, "head", Sim.HEADS,  state.bench.headId, 0, 0.42);
    drawSlotDrum(iconBodyCtx, "body", Sim.BODIES, state.bench.bodyId, 1, 0.34);
    drawSlotDrum(iconLegCtx,  "leg",  Sim.LEGS,   state.bench.legId,  2, 0.42);
  }

  function syncSlotReels() {
    const countMap = (arr) => {
      const m = new Map();
      for (const id of arr) m.set(id, (m.get(id) || 0) + 1);
      return m;
    };
    const activeHome = state.homeLevel && selectedUnit && selectedUnit.kind==="monster" && state.monsters.find(m=>m.id===selectedUnit.id&&m.bodyHp>0);
    // Independent assembly panel remains visible even when the original survivor is selected.
    document.getElementById('slotReels').style.display='';
    // Selected combatants cannot silently overwrite the build blueprint.
    const slots = [
      { key: "head", pool: Sim.HEADS, owned: state.inventory.heads, benchKey: "headId", nameEl: "pickHeadName", tagEl: "pickHeadTag", drawerEl: "drawerHead", rerollEl: "rerollHead" },
      { key: "body", pool: Sim.BODIES, owned: state.inventory.bodies, benchKey: "bodyId", nameEl: "pickBodyName", tagEl: "pickBodyTag", drawerEl: "drawerBody", rerollEl: "rerollBody" },
      { key: "leg",  pool: Sim.LEGS,   owned: state.inventory.legs,   benchKey: "legId",  nameEl: "pickLegName",  tagEl: "pickLegTag",  drawerEl: "drawerLeg",  rerollEl: "rerollLeg" }
    ];

    for (const s of slots) {
      const counts = countMap(s.owned);
      const curId = state.bench[s.benchKey];
      const curDef = s.pool.find(x => x.id === curId) || s.pool[0];
      const curCnt = counts.get(curId) || 0;
      document.getElementById(s.nameEl).textContent = curDef.name;
      document.getElementById(s.tagEl).textContent = `${curDef.tag} · 库存×${curCnt}`;
      document.getElementById(s.rerollEl).disabled = state.homeLevel ? true : state.gold < 10 || curCnt <= 0;
      document.getElementById(s.rerollEl).textContent=state.homeLevel?"库存":"🎲10金";

      const row = document.querySelector(`.reel-row[data-slot="${s.key}"]`);
      if (row) {row.classList.toggle("spinning", spinAnimTimer > 0);if(state.homeLevel)for(const arrow of row.querySelectorAll(".reel-arrow")){arrow.disabled=s.owned.length===0;arrow.title="在库存中挑选装配零件";}}

      const drawer = document.getElementById(s.drawerEl);
      drawer.classList.toggle("open", openDrawerSlot === s.key);
      const drawerKey=curId+"|"+state.phase+"|"+String(activeHome && activeHome.id)+"|"+[...counts].map(p=>p.join(":"));
      if (openDrawerSlot === s.key && drawer.dataset.key!==drawerKey) {
        drawer.dataset.key=drawerKey;
        drawer.replaceChildren();
        for (const item of s.pool) {
          const cnt = counts.get(item.id) || 0;
          const opt = document.createElement("button");
          opt.className = "reel-opt" + (item.id === curId ? " active" : "");
          opt.disabled = cnt <= 0;
          opt.innerHTML = `<b>${item.name} ×${cnt}</b><small>${item.tag}</small>`;
          opt.addEventListener("click", (e) => {
            e.stopPropagation();
            state.bench[s.benchKey] = item.id;
            openDrawerSlot = null;
            syncUI();
          });
          drawer.appendChild(opt);
        }
      }
    }

    // Render persistent Ready Queue for rolled 777 monsters (with 50%-discount one-click sell & star lock!)
    const qEl = document.getElementById("benchQueueStrip");
    if (qEl) {
      const q = state.benchQueue || [];
      const queueKey=JSON.stringify([q,state.activeQueueUid,state.bench]);
      if (q.length === 0) {
        qEl.style.display = "none";qEl.dataset.key="";
      } else if(qEl.dataset.key!==queueKey) {
        qEl.dataset.key=queueKey;qEl.style.display = "flex";
        qEl.replaceChildren();

        const deployAllBtn = document.createElement("button");
        deployAllBtn.className = "bench-q-pill active";
        deployAllBtn.style.cssText = "border-color:#52d697;background:#193d2e;color:#9fffe0;font-weight:700;";
        deployAllBtn.textContent = `🚀 出征(${Math.min(q.length, 12)})`;
        deployAllBtn.title = "让待命魔偶从寝室出发，主动走向迷宫各路口与门口驻防";
        deployAllBtn.addEventListener("click", () => {
          const res = Sim.autoDeployAllQueued(state);
          if (res.ok) showToast(`🚶 已派遣 ${res.count} 只魔偶从寝室走向迷宫路口！`);
          syncUI();
        });
        qEl.appendChild(deployAllBtn);

        const unkeptCount = q.filter(x => !x.keep).length;
        const sellAllMode = unkeptCount === 0;
        const sellCount = sellAllMode ? q.length : unkeptCount;
        const sellRefund = sellCount * Sim.SELL_REFUND;
        const sellBtn = document.createElement("button");
        sellBtn.className = "bench-q-pill";
        sellBtn.style.cssText = "border-color:#ef665b;background:#3b1c22;color:#ffb4ad;font-weight:700;";
        sellBtn.textContent = sellAllMode ? `♻️ 全部回收(+${sellRefund}金)` : `♻️ 五折回收(+${sellRefund}金)`;
        sellBtn.title = `按五折价格(每只 ${Sim.SELL_REFUND} 金)一键回收${sellAllMode ? "全部待命魔偶" : `未加⭐锁定的闲置魔偶 (${unkeptCount} 只)`}`;
        sellBtn.addEventListener("click", () => {
          const res = Sim.sellBenchQueueEntries(state, sellAllMode);
          if (!res.ok) showToast(res.reason, true);
          else {
            if (Sfx.removeWall) Sfx.removeWall();
            showToast(`♻️ 五折回收了 ${res.soldCount} 只魔偶，返还 +${res.goldGained} 金币！`);
          }
          syncUI();
        });
        qEl.appendChild(sellBtn);

        const shortPart = (name, len) => Array.from((name || "").replace(/^[⚙🐉]\s*/, "")).slice(0, len).join("");
        // Sort display so kept / Golden Clockwork rolls appear right at the front!
        const sorted = q.slice().sort((a, b) => (b.jackpotLevel || 0) - (a.jackpotLevel || 0) || (b.keep ? 1 : 0) - (a.keep ? 1 : 0));
        const shown = sorted.slice(0, 20);
        shown.forEach((entry, idx) => {
          const bName = shortPart(Sim.getBody(entry.bodyId).name, 3);
          const hName = shortPart(Sim.getHead(entry.headId).name, 2);
          const wrap = document.createElement("div");
          const isCur = state.activeQueueUid === entry.uid &&
                        state.bench.headId === entry.headId &&
                        state.bench.bodyId === entry.bodyId &&
                        state.bench.legId === entry.legId;
          const hasGold = entry.headId === "gold_head" || entry.bodyId === "gold_body" || entry.legId === "gold_leg";
          const allGold = entry.headId === "gold_head" && entry.bodyId === "gold_body" && entry.legId === "gold_leg";
          const hasDragon = entry.headId === "dragon_head" || entry.bodyId === "dragon_body" || entry.legId === "dragon_leg";
          wrap.className = "bench-q-pill" + (isCur ? " active" : "") + (hasGold ? " dragon" : "");
          wrap.title = `${Sim.getHead(entry.headId).name} + ${Sim.getBody(entry.bodyId).name} + ${Sim.getLeg(entry.legId).name}（点★锁定保留/解锁）`;

          const star = document.createElement("span");
          star.textContent = entry.keep ? "★" : "☆";
          star.style.cssText = `cursor:pointer;color:${entry.keep ? "#ffd24d" : "#7c88a8"};font-size:12px;margin-right:2px;`;
          star.addEventListener("click", (ev) => {
            ev.stopPropagation();
            Sim.toggleBenchQueueKeep(state, entry.uid);
            syncUI();
          });

          const txt = document.createElement("span");
          txt.textContent = allGold ? `👑黄金共鸣` : `${hasGold ? "⚙" : (hasDragon ? "🐉" : "")}${hName}·${bName}`;
          wrap.appendChild(star);
          wrap.appendChild(txt);
          wrap.addEventListener("click", () => {
            Sim.selectBenchQueueItem(state, entry.uid);
            syncUI();
          });
          qEl.appendChild(wrap);
        });

        if (sorted.length > shown.length) {
          const more = document.createElement("span");
          more.style.cssText = "font-size:10.5px;color:var(--muted);flex-shrink:0;";
          more.textContent = `+其余${sorted.length - shown.length}只`;
          qEl.appendChild(more);
        }
      }
    }
  }

  function syncBuilderTools() {
    const isPrep = state.phase === "prep";
    const dock = document.getElementById("architectDock");
    dock.classList.toggle("collapsed", !archOpen);
    const toggleBtn = document.getElementById("btnToggleArch");
    toggleBtn.textContent = archOpen ? "▼ 收起编辑栏" : "▲ 展开编辑栏";

    document.getElementById("archTabBuild").classList.toggle("active", archOpen && archTab === "build");
    document.getElementById("archTabTrap").classList.toggle("active", archOpen && archTab === "trap");
    document.getElementById("archPanelBuild").style.display = (archOpen && archTab === "build") ? "flex" : "none";
    document.getElementById("archPanelTrap").style.display = (archOpen && archTab === "trap") ? "flex" : "none";

    const hintEl = document.getElementById("archModeHint");
    if (!archOpen) {
      hintEl.textContent = isPrep ? "选择工具，在地图上布防" : "战斗中不能施工";
    } else {
      hintEl.textContent = isPrep ? "建造时扣金币；新图纸在关间购买" : "战斗中不能施工";
    }

    document.getElementById("toolWall").classList.toggle("active-mode", mode === "build_wall");
    document.getElementById("toolGateA").classList.toggle("active-mode", mode === "build_gate_a");
    document.getElementById("toolGateB").classList.toggle("active-mode", mode === "build_gate_b");
    for(const [id,m]of [["toolToyStone","build_toy_stone"],["toolToyPiston","build_toy_piston"],["toolToyBelt","build_toy_belt"]])
      document.getElementById(id).classList.toggle("active-mode",mode===m);
    for(const [id,kind] of [["toolToyStone","stone"],["toolToyPiston","piston"],["toolToyBelt","belt"]]){
      const b=document.getElementById(id),reason=Sim.mechanismBuildReason(state,kind);b.disabled=!isPrep||!!reason;b.title=reason;
    }    document.getElementById("toolGenerator").classList.toggle("active-mode", mode === "build_generator");
    document.getElementById("toolChest").classList.toggle("active-mode", mode === "move_chest");

    ["toolWall", "toolGateA", "toolGateB", "toolGenerator", "toolChest", "btnResetMaze"].forEach(id => {
      document.getElementById(id).disabled = !isPrep||(id==="toolGenerator"&&!!Sim.mechanismBuildReason(state,"generator"));
    });

    const unlocked = state.unlockedWings || [];
    const btnEast = document.getElementById("btnExpandEast");
    const btnSouth = document.getElementById("btnExpandSouth");
    if (btnEast) {
      const done = unlocked.includes("east");
      btnEast.innerHTML = done ? "✓ 东翼已开" : "⛏ 东翼 <small>(32金)</small>";
      btnEast.disabled = done || (!isPrep && state.phase !== "intermission") || state.gold < 32;
    }
    if (btnSouth) {
      const done = unlocked.includes("south");
      btnSouth.innerHTML = done ? "✓ 地窖已开" : "⛏ 地窖 <small>(26金)</small>";
      btnSouth.disabled = done || (!isPrep && state.phase !== "intermission") || state.gold < 26;
    }

    const facWrap = document.getElementById("facilityToolList");
    const facKey=JSON.stringify([isPrep,mode,pendingFacilityId]);
    if(facWrap.dataset.key===facKey)return;
    facWrap.dataset.key=facKey;facWrap.replaceChildren();
    for (const f of Sim.FACILITY_DEFS) {
      const btn = document.createElement("button");
      const active = mode === "build_facility" && pendingFacilityId === f.id;
      btn.className = "tool-btn" + (active ? " active-mode" : "");
      btn.disabled = !isPrep;
      btn.title = f.desc;
      const shortName = f.name.replace("暗室砖", "").replace("地砖", "").replace("铸造砖", "").replace("聚灵砖", "").replace("增幅", "").replace("石板", "");
      btn.innerHTML = `${shortName}${f.cost > 0 ? ` <small>${Sim.constructionStock(state,"facility_"+f.id)?`库存 ${Sim.constructionStock(state,"facility_"+f.id)} · 免费`:f.cost+"金"}</small>` : ""}`;
      btn.addEventListener("click", () => {
        if (active) mode = "normal";
        else { pendingFacilityId = f.id; mode = "build_facility"; }
        syncUI();
      });
      facWrap.appendChild(btn);
    }
  }

  let midgameBubbleLv=0,midgameBubbleTimer=null,lastShortageBubbleKey=null;
  const REACTION_HINT_COPY={
    charged_water:["带电积水可电伤其他己方魔偶，但放电者不受自身电流伤害。","Electrified water can shock other allied golems, but not the source of the current."],
    electrolysis_blast:["持续通电的积水会电解出可燃气体，遇火焰或炸弹头会引发大爆炸。","Electrified water breaks down into explosive gas that ignites on contact with fire or bomb heads."],
    bomb_head_blast:["炼金炸弹头被击毁或引燃后会在原地殉爆，敌我同伤，注意让友军散开。","A destroyed or lit Bomb Head detonates in place and hurts allies too—keep nearby golems clear."],
    steam_scald:["水与火焰或熔岩相遇会产生高温蒸汽，既会烫伤单位也会遮挡远程视线。","Water meeting fire or lava creates scalding steam that damages units and blocks ranged sightlines."]
  };
  function showMidgameBubble(text,opts={}){
    let box=document.getElementById("midgameStoryBubble");
    if(!box){
      box=document.createElement("div");
      box.id="midgameStoryBubble";
      box.style.cssText="position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:45;max-width:460px;background:rgba(20,26,43,0.94);border:1.5px solid #e8b04b;border-radius:10px;padding:10px 32px 10px 14px;color:#f4efe4;font-size:13px;line-height:1.5;box-shadow:0 8px 24px rgba(0,0,0,0.45);pointer-events:auto;";
      document.body.append(box);
    }
    const actionHtml=opts.actionLabel?`<button type="button" class="bubble-action-btn"></button>`:"";
    box.innerHTML=`<b style="color:#f4b94c">Aldren：</b><span class="bubble-text"></span>${actionHtml}<button type="button" class="bubble-close-btn" aria-label="Close" style="position:absolute;top:6px;right:8px;background:none;border:0;color:#9da8c4;cursor:pointer;font-size:15px;line-height:1;">×</button>`;
    box.querySelector(".bubble-text").textContent=text;
    const actBtn=box.querySelector(".bubble-action-btn");
    if(actBtn&&opts.onAction){actBtn.textContent=opts.actionLabel;actBtn.onclick=()=>{box.hidden=true;if(midgameBubbleTimer)clearTimeout(midgameBubbleTimer);opts.onAction();};}
    box.querySelector(".bubble-close-btn").onclick=()=>{box.hidden=true;if(midgameBubbleTimer)clearTimeout(midgameBubbleTimer);};
    box.hidden=false;
    if(midgameBubbleTimer)clearTimeout(midgameBubbleTimer);
    midgameBubbleTimer=setTimeout(()=>{if(box)box.hidden=true;},opts.duration||8000);
  }
  function flushPendingReactionHints(){
    if(!state?.homeLevel||state.labId||!state.pendingReactionHints?.length)return;
    const key=state.pendingReactionHints.shift();
    const pair=REACTION_HINT_COPY[key];
    if(!pair)return;
    showMidgameBubble(tr(pair[0],pair[1]),{
      duration:10000,
      actionLabel:tr("⚡ 元素反应","⚡ Reactions"),
      onAction:()=>{if(elementChartModal)elementChartModal.classList.add("open");}
    });
  }
  function hasCompleteStoredSet(s){
    if(!s?.homeLevel)return true;
    const has=k=>(Sim.listHomePartInstances?.(s,k)||[]).some(p=>p.hp>0);
    return has("head")&&has("body")&&has("leg");
  }
  function homePartShortageHint(s){
    if(!s?.homeLevel||s.phase!=="prep"||s.wave!==1||s.homeWorkshopLessonDone||!(s.homeDraws>0)||(s.gold||0)>=Sim.SPIN_COST||hasCompleteStoredSet(s))return null;
    const starterIds=["home_heirloom","home_south_chest","home_east_chest"];
    const unopened=starterIds.some(id=>(s.chests||[]).some(c=>c.id===id&&!c.looted&&!c.mimicTrapId));
    if(unopened){
      return {
        kind:"chests",
        text:tr("金币不足且暂未凑齐整机：宅邸外洞窟里还有未开启的宝箱，可以去找找看。","Low on gold and still short a full set: there are more unopened chests in the caverns outside the manor.")
      };
    }
    return {
      kind:"refit",
      text:tr("库存零件暂未凑齐新魔偶：可在拼装台选中已有魔偶直接替换部件。","Still short a full set for a new golem: select an existing golem at the workbench to swap in your new parts.")
    };
  }
  function syncShortageHints(){
    const hint=homePartShortageHint(state);
    for(const id of ["spinShortageHint","assemblyShortageHint"]){
      const el=document.getElementById(id);
      if(!el)continue;
      if(hint){el.querySelector("span").textContent=hint.text;el.hidden=false;}
      else el.hidden=true;
    }
    const modalOpen=document.getElementById("spinModal")?.classList.contains("open")||document.getElementById("assemblyModal")?.classList.contains("open");
    if(hint&&!modalOpen&&lastShortageBubbleKey!==hint.kind){
      lastShortageBubbleKey=hint.kind;
      showMidgameBubble(hint.text,{duration:9500});
    }else if(!hint){
      lastShortageBubbleKey=null;
    }
  }
  function maybeShowMidgameBubble(){
    if(!state.homeLevel||state.phase!=="prep"||state.labId||royalStoryPreview||goodStoryPreview||defeatPreview)return;
    const lv=Sim.homeCampaignLevel(state);
    if(midgameBubbleLv===lv)return;
    let line=null;
    if(lv===2)line=tr("这帮人跑得倒快，专门冲着宝箱来的。把门看紧点，别让他们顺手牵羊。","These folks move fast—they're gunning straight for the chests. Keep the doors tight.");
    else if(lv===4)line=state.infamy>0?tr("抢过一次商队，公会果然换了批硬茬来。他们这次是冲着我来的，卧室附近得留人。","Hit one caravan and the guild sends the heavy hitters. They're coming straight for me—leave guards near the bedroom."):tr("带重锤和元素法师来拆墙了？光堵正门不够，得往屋里多留几道防线。","Hammers and elemental mages to breach the walls? One chokepoint won't hold—layer the defenses deeper inside.");
    else if(lv===5)line=tr("下雨了。地面积水通电快、火焰不好使——正好拿电陷阱招待他们。","Rain's pouring in. Wet floors carry lightning fast and snuff out fire—perfect excuse to welcome them with shock traps.");
    else if(lv===6)line=tr("三处入口一起来人了，还是白银和白金精锐。闸门和魔偶都别扎堆，分头顶住。","All three entrances at once, and they brought silver and platinum elites. Don't bunch everything up—split the line.");
    if(line){midgameBubbleLv=lv;showMidgameBubble(line);}
  }
  function syncHomeUI() {
    if(state.phase!=="prep"&&mode==="build_furniture")mode="normal";
    document.body.classList.toggle("home-mode", Boolean(state.homeLevel));
    if (!state.homeLevel) return;
    if(state.autoStore||(state.warehouses||[]).length)Sim.retireLegacyStandby(state);
    const alive = state.monsters.filter(m => m.bodyHp > 0 && !m.awayOnRaid);
    const onRoute=alive.filter(m=>!m.machineDuty&&
      (m.order?.type==="move"||m.marchingToPost));
    const door=state.frontDoor;document.getElementById("homeDoorStatus").textContent=door.demolished?"宅邸大门已拆除 · 门洞畅通":`宅邸大门 ${door.hp}/${door.maxHp} · ${door.closed ? (door.pickProgress>0?`盗贼开锁 ${door.pickProgress.toFixed(1)}/${door.pickSeconds}秒`:"已上锁，冒险者需破门或开锁") : door.openReason==="picked"?"门锁被撬开":door.hp===0?"大门已被砸开":"已开启"}`;
    const goal = document.getElementById("homeGoal");
    const fleeingThief=state.phase==="battle"&&state.heroes.find(h=>
      h.active&&!h.ko&&h.hp>0&&h.retreating&&(h.carryingLoot||h.vaultGold>0));
    const ownerThreat=state.phase==="battle"&&state.ownerUnderAttackAt!=null&&
      state.time-state.ownerUnderAttackAt<6;
    const treasuryDecision=state.phase==="battle"&&Boolean(state.treasureChoicePending);

    const spikeStage=spikeLessonStage();
    let heading = tr("守住自己的家","Defend Your Home"), detail = "", tutorialStep = "";
    if (state.phase === "prep") {
      maybeShowMidgameBubble();
      if(!tutorialsDisabled&&!state.homeChestLessonDone){
        tutorialStep="chest";
        heading=tr("打开宝箱","Open the Chest");
        detail=tr("右键点击宝箱领取 500 金。","Right-click the chest to claim 500 gold.");
      }
      else if(chestExploreLessonPending()){
        tutorialStep="chest_explore";
        heading=tr("获得 500 金","Received 500g");
        detail=tr("宅邸外还有其他宝箱，记得找找看。","There are more chests in the caverns outside the estate. Keep an eye out!");
      }
      else if(!tutorialsDisabled&&state.wave===1&&!state.homeMachineLessonDone){
        tutorialStep="spin";
        heading=tr("摇奖","Spin");
        detail=tr("点击摇奖机，摇奖获取零件。","Click the slot machine to spin for parts.");
      }
      else if(!tutorialsDisabled&&state.wave===1&&!state.homeWorkshopLessonDone){
        tutorialStep="workshop";
        heading=tr("拼装魔偶","Assemble a Golem");
        detail=tr("集齐头、躯干和腿，在储藏室拼装台组装魔偶。","Collect a head, torso, and legs, then assemble a golem at the storage workbench.");
      }
      else if(!tutorialsDisabled&&state.wave===1&&!state.homeDefenseLessonAcknowledged){
        tutorialStep="deploy";
        heading=tr("部署魔偶","Deploy Golems");
        detail=tr("左键选中魔偶，按住 Shift 可多选魔偶，右键地面部署。","Left-click a golem to select (hold Shift for multi-select), then right-click the floor to deploy.");
      }
      else if(!tutorialsDisabled&&state.wave===1&&state.homeDefenseLessonAcknowledged&&!state.homeSpeedLessonDone&&alive.length){
        tutorialStep="speed";
        heading=tr("游戏速度","Game Speed");
        detail=tr("魔偶走得太慢？试试调节右上角的游戏速度。","Golems moving slowly? Try adjusting the game speed in the top-right bar.");
      }
      else if(spikeStage){
        tutorialStep="spike";
        const lessons={
          build:[tr("1/4 · 建造尖刺","1/4 · Build Spikes"),tr("已获两块免费铁刺。在「机关」选铁刺，放到门外两个闪光格。","You have two free spike traps. Open Traps, choose Spikes, and place them on the two glowing tiles outside the gate.")],
          group:[tr("2/4 · 机关编组","2/4 · Group Traps"),tr("Shift＋左键选中两块铁刺，再点右侧「编为1组」。","Shift-click both spikes, then choose Assign Group 1 on the right.")],
          extend:[tr("3/4 · 开启机关","3/4 · Activate"),tr("按数字键 1，让两块尖刺同时伸出。","Press 1 to extend both spikes.")],
          retract:[tr("4/4 · 关闭机关","4/4 · Deactivate"),tr("再按数字键 1，使尖刺同时缩回。","Press 1 again to retract both spikes.")],
          tactics:[tr("伏击时机","Time Your Ambush"),tr("敌人会绕开伸出的铁刺。先缩回，等敌人踩上再按 1。避开己方魔偶。","Enemies avoid exposed spikes. Retract them, wait for enemies to step on, then press 1. Keep allies clear.")]
        };[heading,detail]=lessons[spikeStage];
      }
      else if(!alive.length){
        heading=tr("再拼装一只魔偶","Assemble Another Golem");
        detail=tr("使用库存零件组装魔偶，或摇奖补充。","Use stored parts to assemble a golem, or spin for more.");
      }
      else if(!tutorialsDisabled&&Sim.homeCampaignLevel(state)===1&&state.homeSpikeLessonDone){
        tutorialStep="ready";
        heading=tr("准备迎敌","Prepare for Battle");
        detail=tr("部署魔偶，布置陷阱。准备就绪后，点击「迎敌」开始战斗。","Deploy golems and place traps. When ready, click Start Battle.");
      }
      else {heading=Sim.getHomeStageTheme(Sim.homeCampaignLevel(state)).title;
        detail="";
      }
    } else if (state.phase === "battle") {
      if(treasuryDecision){
        heading="💰 金币箱已被抢走";
        detail=tr(`损失剩余 ${state.treasuryLossGold||0} 金。战斗继续，可重玩这一批或重开游戏。`,`Lost ${state.treasuryLossGold||0}g. The battle continues; you can retry or start over.`);
      }else if(fleeingThief){
        const isTreasury=state.homeChestEconomyVersion<1&&fleeingThief.carryingLoot&&(!fleeingThief.carryingLoot.chestId||
          fleeingThief.carryingLoot.chestId==="home_heirloom");
        heading=fleeingThief.carryingLoot?.machine?"🚨 摇奖机正被搬走！":isTreasury?"🚨 冒险者正携金币箱逃走！":"🚨 冒险者正带走战利品！";
        detail=fleeingThief.carryingLoot?.machine?"拦截搬运者，夺回摇奖机。":isTreasury?
          "请定位盗宝者并拦截；携箱撤离会失去剩余金币，但不会触发坏结局。":
          fleeingThief.vaultGold>0?tr(`携带 ${fleeingThief.vaultGold} 金。击倒后派魔偶回收钱袋。`,`Carrying ${fleeingThief.vaultGold}g. Bring them down, then send a golem to recover the gold.`):"请定位盗宝者并拦截；普通战利品箱失窃不会额外扣除钱包内的金币。";
      }else if(ownerThreat){
        heading="⚠ Aldren 正在遭受攻击！";
        detail="敌人已抵达寝室附近。点击地图上的 Aldren，调动魔偶或号令近卫掩护。";
      }else{
        heading=state.paused ? tr("已暂停","Paused") : tr("防守中","Defending");
        const objectives=Sim.homeDefenseObjectives(state),protect=[];
        if(objectives.owner)protect.push("Aldren");
        if(objectives.machine)protect.push(tr("摇奖机","the slot machine"));
        if(objectives.treasure)protect.push(tr("宝物","your treasure"));
        if(protect.length){
          const targets=gameLocale==="en"?protect.length>1?protect.slice(0,-1).join(", ")+" and "+protect.at(-1):protect[0]:protect.join("、");
          detail=tr(`保护${targets}，击退冒险者。`,`Protect ${targets}. Repel the adventurers.`);
        }else detail=tr("击退冒险者。","Repel the adventurers.");
      }
    } else if (state.phase==="defeat"){
      heading=state.defeatKind==="machine_stolen"?"摇奖机被夺走":state.defeatKind==="machine_destroyed"?"💥 摇奖机彻底损毁":"💀 Aldren 死亡";
      detail="这是坏结局。可以回到本批开战前重排防线，或重新开始。";
    }else{detail="这一轮已经结束，先整理家里的魔偶与物资。";}
    if(state.phase==="prep"&&state.treasureStolen){
      heading="金币箱已经失去 · 本轮仍可继续";
      detail=`上次金币箱失窃损失 ${state.treasuryLossGold||0} 金；仅 Aldren 死亡或摇奖机被毁才是坏结局。可重玩丢钱的那一批。`;
    }
    const canRetry=Boolean(state.homeCheckpoint)&&
      (state.treasureStolen&&["battle","prep","intermission"].includes(state.phase)||
       state.phase==="prep"&&!alive.length&&state.gold<Sim.SPIN_COST);
    if(['build_warehouse','erase_warehouse','build_room','build_road'].includes(mode)){heading=({build_warehouse:'规划魔偶待命区',erase_warehouse:'撤销魔偶待命区',build_room:'建造房间',build_road:'铺设道路'})[mode];detail=mode==='erase_warehouse'?'点击已划定的待命区即可撤销；魔偶留在原地，不会消失。右键退出。':warehouseDraft?'点击另一角确认；覆盖旧待命区会替换整块旧区域。右键取消。':({build_warehouse:'框选至少 2×2 地面，每格供一只魔偶站立待命；无需建材，不存放物资。',build_room:'点击第一个角，至少4×4格；南侧留两格门洞。围墙每格3建材，缺少的每份用3金补足。',build_road:'点击起点，再点击终点；每格1金，角色优先沿道路寻路。同一格点两次可移除道路。'})[mode];}
    if(canRetry&&!state.treasureStolen){
      heading="魔偶都散架了";
      detail="可以回到上一批开战前，保留抽奖结果，重新安排防守。";
    }
    const salvageLesson=!tutorialsDisabled&&state.phase==="battle"&&state.homeSalvageLessonPending;
    if(salvageLesson){
      heading=tr("抢救魔偶部件","Recover golem parts");
      detail=tr("布防时点击回收。战斗时选中 Aldren 或魔偶，右键零件并运回储藏室。","Click parts to collect in preparation. In battle, select Aldren or a golem, right-click a part and return it to storage.");
    }
    const speedLesson=tutorialStep==="speed";
    document.getElementById("btnSpeed").classList.toggle("speed-tutorial-highlight",speedLesson);
    const nonBuildMode=!["build_warehouse","erase_warehouse","build_room","build_road"].includes(mode);
    const hideCompletedTutorial=(tutorialsDisabled&&state.phase==="prep"&&alive.length&&!canRetry&&!state.treasureStolen&&nonBuildMode)||(tutorialStep!=="ready"&&!speedLesson&&!spikeStage&&state.phase==="prep"&&state.wave===1&&state.homeChestLessonDone&&state.homeDefenseLessonAcknowledged&&state.homeMachineLessonDone&&state.homeWorkshopLessonDone&&alive.length&&!canRetry&&!state.treasureStolen&&nonBuildMode);
    goal.style.display=hideCompletedTutorial?"none":"";
    const showingTutorialBanner=Boolean(!tutorialsDisabled&&(tutorialStep||salvageLesson)&&nonBuildMode&&!canRetry&&!treasuryDecision&&!fleeingThief&&!ownerThreat);
    const copy = heading+"|"+detail+"|"+canRetry+"|"+treasuryDecision+"|"+Boolean(salvageLesson)+"|"+Boolean(showingTutorialBanner)+"|"+tutorialsDisabled+"|"+
      state.homeDraws+"|"+state.gold+"|"+onRoute.length+"|"+
      (fleeingThief?.id||"")+"|"+(state.machineHp??120)+"|"+mode+"|"+(homeTutorialTarget()?.kind||"");
    if (goal.dataset.copy!==copy) { goal.replaceChildren(); const b=document.createElement("strong");b.textContent=heading;const span=document.createElement("span");
      const rawDetail=globalThis.GameI18n?.text ? globalThis.GameI18n.text(detail) : detail;
      const rmbMatch=rawDetail.match(/(右键|Right-click|right-click)/);
      if(rmbMatch&&state.wave===1&&state.phase==="prep"){
        const parts=rawDetail.split(/(右键|Right-click|right-click)/);
        for(const p of parts){if(/^(右键|Right-click|right-click)$/.test(p)){const k=document.createElement("kbd");k.className="kbd-hint";k.textContent=p;span.append(k);}else if(p)span.append(document.createTextNode(p));}
      }else{span.textContent=detail;}
      goal.append(b,span);if(!tutorialsDisabled&&state.phase==="prep"&&!state.homeChestLessonDone&&nonBuildMode){const locate=document.createElement("button");locate.textContent="找到宝箱";locate.onclick=focusChestLesson;goal.append(locate);}
    if(chestExploreLessonPending()){
      const ack=document.createElement("button");ack.id="chestExploreAck";ack.textContent=tr("我已知晓","Got it");
      ack.onclick=()=>{state.homeChestExploreAcknowledged=true;saveProgress("开箱教程");syncUI();};goal.append(ack);
    }
    const tutorialTarget=homeTutorialTarget();
    if(tutorialTarget&&["spin","workshop","deploy"].includes(tutorialStep)){
      const locate=document.createElement("button");locate.id="homeTutorialLocate";locate.textContent=tutorialTarget.label;
      locate.onclick=focusHomeTutorial;goal.append(locate);
    }
    if(spikeStage){
      if(spikeStage!=="tactics"){
        const locate=document.createElement("button");locate.id="spikeTutorialLocate";locate.textContent=tr("前往大门","Go to gate");locate.onclick=focusSpikeLesson;goal.append(locate);
      }
      const ack=document.createElement("button");ack.id="spikeTutorialAck";ack.textContent=spikeStage==="tactics"?tr("我已知晓","Got it"):tr("跳过教学","Skip tutorial");
      ack.onclick=()=>{state.homeSpikeLessonDone=true;saveProgress("尖刺教程");syncUI();};goal.append(ack);
    }
    if(salvageLesson){
      const locate=document.createElement("button");locate.id="salvageLessonLocate";locate.textContent=tr("定位残件","Find parts");
      locate.onclick=()=>{const cp=state.corpses.find(c=>salvageLesson.ids.includes(c.id)&&c.hp>0&&!c.ashed);focusHomePoint(cp||salvageLesson,.85);};goal.append(locate);
      const store=document.createElement("button");store.textContent=tr("前往储藏室","Find storage");
      store.onclick=()=>{const r=state.map.homeRooms.find(r=>r.id==="study");if(r)focusHomePoint(DMap.cellToWorld(r.c+Math.floor(r.w/2),r.r+Math.floor(r.h/2)),.65);};goal.append(store);
      const ack=document.createElement("button");ack.id="salvageLessonAck";ack.textContent=tr("我已知晓","Got it");
      ack.onclick=()=>{state.homeSalvageLessonDone=true;state.homeSalvageLessonPending=null;saveProgress("部件回收教程");syncUI();};goal.append(ack);
    }
    if(speedLesson){
      const ack=document.createElement("button");ack.textContent="我已知晓";
      ack.onclick=()=>{state.homeSpeedLessonDone=true;saveProgress("速度教程");syncUI();};goal.append(ack);
    }
    if(fleeingThief){
      const locate=document.createElement("button");locate.textContent="🎯 定位盗宝者";
      locate.addEventListener("click",()=>focusHomePoint(fleeingThief,.68));
      goal.append(locate);
    }
    if(treasuryDecision){
      const accept=document.createElement("button");accept.id="treasuryLossAck";accept.textContent=tr("我已知晓","Got it");
      accept.addEventListener("click",()=>{
        const r=Sim.continueAfterTreasuryLoss(state);
        showToast(r.ok?"继续保卫摇奖机，金币损失不会自动恢复":r.reason,!r.ok);
        if(r.ok)saveProgress("金币箱失窃后继续");
        syncUI();
      });goal.append(accept);
      const restart=document.createElement("button");restart.textContent="重新开始";
      restart.addEventListener("click",()=>openSaveMenu("new"));goal.append(restart);
    }
    if(canRetry){
      const retry=document.createElement("button");retry.textContent="重玩这一批（还原开战前）";
      retry.addEventListener("click",retryHomeCheckpoint);goal.append(retry);
    }
    if(showingTutorialBanner){
      const skipAll=document.createElement("button");
      skipAll.id="btnSkipAllTutorials";
      skipAll.className="skip-all-tutorials-btn";
      skipAll.textContent=tr("关闭全部教程","Disable Tutorials");
      skipAll.title=tr("关闭全部新手教程提示（可随时在菜单重新开启）","Turn off all tutorial hints (re-enable anytime in Menu)");
      skipAll.onclick=()=>setTutorialsDisabled(true);
      goal.append(skipAll);
    }
    goal.dataset.copy=copy; }
    syncTutorialToggleLabel();
    // The player rulebook is maintained only in index.html.
    const campaignLevel=Sim.homeCampaignLevel(state);
    syncRaidTargetPreview();
    const firstScout=state.prepScout;
    if(state.phase==="prep"&&firstScout&&!firstScout.arrivalNotified&&["approaching","scanning","fleeing"].includes(firstScout.status)){
      firstScout.arrivalNotified=true;
      showToast(`🔮 探子出现：${Sim.homeEntryLabel(firstScout.entrySide)}`,true);
    }
    const scoutLesson=state.homeLevel&&!state.labId&&state.phase==="prep"&&campaignLevel===2&&!!firstScout;
    const scoutTargetHint=scoutLesson&&!!Sim.previewScoutMachineIntel(state)&&!state.scoutTargetLessonSeen;
    const targetButton=document.getElementById("btnRaidTargets");
    targetButton.classList.toggle("scout-tutorial-highlight",scoutTargetHint);
    if(scoutLesson&&!stagePartChoiceDue()&&!firstScout.tutorialCameraShown&&!["intercepted","escaped"].includes(firstScout.status)){
      firstScout.tutorialCameraShown=true;
      // Arrival toast and clickable edge marker already provide guidance.
      // Do not interrupt construction or override the player's camera.
    }
    document.getElementById("chipWave").innerHTML=`第 <b>${campaignLevel}/7</b> 关`;
    document.getElementById("chipBoss").innerHTML=`Aldren <b>${state.bossHp}/${state.bossMaxHp}</b>`;

    const stageTheme=Sim.getHomeStageTheme(campaignLevel);
    document.getElementById("waveSubtitle").textContent=stageTheme.title;
    document.getElementById("waveSubtitle").title=stageTheme.advice;
    const briefingBar=document.getElementById("stageBriefingBar");
    if(briefingBar){
      const sc=state.prepScout;
      const rep=state.prepScoutReport;
      const hasScoutInfo=state.homeLevel&&!state.labId&&state.phase==="prep"&&campaignLevel>=2&&(rep||(sc&&!["intercepted","escaped"].includes(sc.status)));
      const isResolved=Boolean(hasScoutInfo&&rep&&!scoutTargetHint&&(rep.status==="escaped"||rep.status==="intercepted"));
      let shouldHideResolved=false;
      if(isResolved){
        const rSig=`${campaignLevel}|${rep.status}|${rep.weakestEntry||""}|${rep.equipmentChanged||0}`;
        if(briefingBar.dataset.resolvedSig!==rSig){
          briefingBar.dataset.resolvedSig=rSig;
          briefingBar.dataset.resolvedAt=String(Date.now());
          briefingBar.classList.remove("is-fading");
          clearTimeout(briefingBar._fadeTimer);clearTimeout(briefingBar._hideTimer);
          briefingBar._fadeTimer=setTimeout(()=>{if(briefingBar.dataset.resolvedSig===rSig)briefingBar.classList.add("is-fading");},5000);
          briefingBar._hideTimer=setTimeout(()=>{if(briefingBar.dataset.resolvedSig===rSig)briefingBar.style.display="none";},6000);
        }
        const elapsed=Date.now()-(Number(briefingBar.dataset.resolvedAt)||0);
        if(elapsed>=5000)briefingBar.classList.add("is-fading");
        if(elapsed>=6000)shouldHideResolved=true;
      }else{
        clearTimeout(briefingBar._fadeTimer);clearTimeout(briefingBar._hideTimer);
        delete briefingBar.dataset.resolvedSig;
        delete briefingBar.dataset.resolvedAt;
        briefingBar.classList.remove("is-fading");
      }
      briefingBar.style.display=(hasScoutInfo&&!shouldHideResolved)?"block":"none";
      briefingBar.classList.remove("is-battle");
      if(hasScoutInfo&&!shouldHideResolved){
        const scPct=sc?Math.round((sc.surveyCoverage||0)*100):0;
        const scKey=rep?`${rep.status}:${rep.weakestEntry||""}:${rep.equipmentChanged||0}`:`${sc.status}:${sc.hp}:${Math.floor(scPct/10)}`;
        const sig=`${campaignLevel}|${scKey}|${scoutTargetHint}`;
        if(briefingBar.dataset.sig!==sig){
          briefingBar.dataset.sig=sig;
          briefingBar.replaceChildren();
          const scRow=document.createElement("div");scRow.className="stage-briefing-scout";
          scRow.style.marginTop="0";scRow.style.paddingTop="0";scRow.style.borderTop="none";
          if(rep?.status==="escaped"){
            scRow.classList.add("escaped");
            const txt=document.createElement("span");
            txt.textContent="探子已回去报告";
            if(rep.equipmentChanged>0)txt.title="敌军已根据探子情报调整部分防御装备。";
            scRow.append(txt);
            // coverage omitted for concise scout notice
            // coverage text omitted
            // scRow.append(coverage);
            if(rep.equipmentChanged>0){
            /* equipment change notice moved to tooltip */
            }
          }else if(rep?.status==="intercepted"){
            scRow.classList.add("intercepted");
            const txt=document.createElement("span");
            txt.textContent="探子已被拦截";
            scRow.append(txt);
          }else if(sc){
            const txt=document.createElement("span");
            txt.textContent=sc.status==="fleeing"
              ?"💨 探子已完成侦察，正在撤离。"
              :`🔮 探子 ${sc.hp}/${sc.maxHp} HP · 侦察 ${scPct}%`;
            const btnLoc=document.createElement("button");btnLoc.className="locate";btnLoc.textContent="👁 定位探子";
            btnLoc.onclick=()=>locateLiveScout();
            scRow.append(txt,btnLoc);
          }
          briefingBar.append(scRow);
          if(scoutTargetHint){const hint=document.createElement("div");hint.className="scout-target-tutorial";hint.textContent=tr("探子发现了摇奖机！它是高价值目标，冒险者会试图抢走它。点击「敌方目标」查看情报。","The scout has spotted the slot machine! Adventurers will try to seize this valuable prize. Click Enemy Targets to view the intel.");briefingBar.append(hint);}
        }
      }
    }
    const play=document.getElementById("btnPlayPause");
    if(state.phase==="prep") {
      const scoutBusy=Sim.prepScoutBlocksBattle(state);
      play.textContent=scoutBusy?tr("等待探子离场","Waiting for Scout"):`迎敌 · 第${campaignLevel}关`;
      play.disabled=scoutBusy||!alive.length || !state.homeChestLessonDone || Boolean(state.homeSpinJob)||stagePartChoiceDue();
      play.title=scoutBusy?tr("探子仍在场，离场后才能迎敌。","The scout must leave before battle can begin."):onRoute.length?`${onRoute.length} 只守军还在行军。现在可以迎敌，但未到位的部队可能错过第一次接敌。`:
        "防守布局已经可以开战；失败可回到开战前重新布防";
    }
    const btnSpin=document.getElementById("btnSpin777");
    btnSpin.textContent="🎰 摇奖";
    btnSpin.disabled=false;
    btnSpin.title="打开摇奖界面（不会扣金币）";
    document.getElementById("homeMachineStatus").textContent=
      (state.homeSpinJob?`${state.homeSpinJob.operatorName} · ${state.homeSpinJob.phase==="walking"?(state.homeSpinJob.approachOnly?"前往摇奖机":"赶去操作，抵达后扣款"):"操作摇臂中"}`:"")+
      ((state.machineHp??120)<(state.machineMaxHp??120)?
        ` ⚠ 机器受损 ${state.machineHp}/${state.machineMaxHp}`:"");    const machineRepair=document.getElementById("machineRepairActions");
    const repairCost=Sim.get777RepairCost(state);
    const damaged=repairCost.missing>0&&(state.machineHp??120)>0;
    machineRepair.style.display=damaged?"flex":"none";
    const repairGold=document.getElementById("btnRepair777Gold");
    const repairStone=document.getElementById("btnRepair777Stone");
    repairGold.textContent=`🔧 金币维修 · ${repairCost.gold}金`;
    repairStone.textContent=`🧱 石材维修 · ${repairCost.bricks}石`;
    repairGold.disabled=state.phase!=="prep"||state.gold<repairCost.gold;
    repairStone.disabled=state.phase!=="prep"||(state.bricks||0)<repairCost.bricks;


    const liveControlled=Sim.getControlledCount(state);
    document.getElementById("invSummary").textContent=`控制 ${liveControlled}/${state.controlCap||12}`;
    const partStatus=document.getElementById("homeComponentStatus");partStatus.style.display="block";
    partStatus.textContent=`🔧 库存：头 ${state.inventory.heads.length} · 躯 ${state.inventory.bodies.length} · 腿 ${state.inventory.legs.length} · 翼 ${(state.inventory.wings||[]).length}　｜　已摇 ${state.homeDraws} 次 · 点顶部「🔧拼装台」选择部件及出售`;
    const canAssemble=state.phase==="prep"&&liveControlled<(state.controlCap||12)&&state.inventory.heads.includes(state.bench.headId)&&state.inventory.bodies.includes(state.bench.bodyId)&&state.inventory.legs.includes(state.bench.legId);
    const assemble=document.getElementById("btnHomeAssemble");assemble.style.display="";assemble.disabled=!canAssemble;
    assemble.title=liveControlled>=(state.controlCap||12)?"控制名额已满":"从库存各选一件头、身体、腿，拼装一只魔偶";
    const selectedDoll=selectedUnit?.kind==="monster"&&state.monsters.find(m=>m.id===selectedUnit.id&&m.bodyHp>0&&!m.nativeKind);
    const builtInWing=Sim.hasBuiltInWings(selectedDoll?.bodyId);
    const wingButton=document.getElementById("btnHomeEquipWing");wingButton.style.display="";
    wingButton.disabled=state.phase!=="prep"||!selectedDoll||builtInWing||(!selectedDoll.wingId&&!(state.inventory.wings||[]).length);
    wingButton.textContent=builtInWing?"🪽 龙躯自带翼":selectedDoll?.wingId?(selectedDoll.wingHp<selectedDoll.maxWingHp?`🪽 拆下受损翼 ${selectedDoll.wingHp}/${selectedDoll.maxWingHp}`:"🪽 卸下翅膀"):`🪽 装配翅膀（库存 ${(state.inventory.wings||[]).length}）`;
    wingButton.title=builtInWing?"龙躯使用自身翅膀":"布防时可装卸翅膀；拆下后仍保留原耐久";
    const autoDispatch=document.getElementById("btnToggleAutoDeploy");autoDispatch.style.display="";autoDispatch.textContent=state.autoDeploy?"自动派遣：开":"自动派遣：关";autoDispatch.title="开启后，新魔偶会自动走到不同的防守位置";
    document.getElementById("homeDispatchAll").disabled=!["prep","battle"].includes(state.phase)||!alive.some(m=>m.legHp>0&&!m.machineDuty);
    const rooms=state.warehouses||[],capacity=rooms.reduce((n,r)=>n+r.slots.length,0),stored=alive.filter(m=>m.storageRoomId).length;
    document.getElementById('homeStoreStatus').textContent=capacity?`待命位：${stored}/${capacity} · 魔偶已到位`:'未规划待命区 · 可选设施，不影响造魔偶或存放建材';
    const standbyToggle=document.getElementById("homeAutoStore");
    standbyToggle.disabled=!rooms.length || !["prep","battle"].includes(state.phase);
    standbyToggle.textContent=state.autoStore?"新魔偶自动入待命区：开":"新魔偶自动入待命区：关";
    standbyToggle.title=rooms.length?"开启后新摇出的魔偶自动走到已划好的待命区；与自动部署互斥":"需要先从底部「家具与待命区」划出可站立区域";
    document.getElementById("homeAutoDeployQuick").setAttribute("aria-pressed",String(Boolean(state.autoDeploy)));
    document.getElementById("homeAutoDeployQuick").textContent=state.autoDeploy?"🤖 新魔偶自动部署：开":"🤖 新魔偶自动部署：关";
    document.getElementById('homeStoreAll').disabled=!rooms.length||!alive.length||!['prep','battle'].includes(state.phase);
    document.getElementById('homeStoreAll').textContent=capacity?`全员去待命区 · ${stored}/${capacity}`:'全员去待命区（先规划区域）';
    document.getElementById("homeRosterSummary").textContent=`守军名单（${alive.length}） · 点击展开`;
    document.getElementById('homeBuildWarehouse').disabled=state.phase!=='prep';
    document.getElementById('homeClearWarehouse').disabled=state.phase!=='prep'||!rooms.length;
    for(const [id,m]of [['homeBuildRoad','build_road']])document.getElementById(id).classList.toggle('active-mode',mode===m);
    document.getElementById('homeBuildWarehouse').classList.toggle('active-mode',mode==='build_warehouse');
    document.getElementById('homeClearWarehouse').classList.toggle('active-mode',mode==='erase_warehouse');
    document.getElementById('homeFurniture').classList.toggle('active-mode',mode==='build_furniture');
    document.getElementById('homeBuildWall').classList.toggle('active-mode',mode==='build_wall');
    document.getElementById('homeBuildDoorH').classList.toggle('active-mode',mode==='build_door_h');
    document.getElementById('homeBuildDoorV').classList.toggle('active-mode',mode==='build_door_v');
    for(const id of ['homeBuildWall'])document.getElementById(id).title='左键连续建造或拖拽成排，右键退出';
    document.getElementById('homeLastBatch').disabled=(!(state.homeLastRolls?.length||state.homeLastBatch?.entries?.length))||Boolean(state.homeSpinJob)||Boolean(spinReveal);
    document.getElementById('homeLastBatch').textContent=`查看上批 · ${state.homeLastRolls?.length||state.homeLastBatch?.entries?.length||0} 抽`;
    for(const [id,count]of [["btnSpin10",10],["btnSpin20",20],["btnSpin50",50]]){const button=document.getElementById(id),cost=Sim.getSpinGoldCost(state,count);button.disabled=!Sim.hasAdjacentMachineOperator(state)||state.gold<cost||Boolean(state.homeSpinJob)||Boolean(spinReveal)||!['prep','battle'].includes(state.phase)||(state.wave===1&&state.phase!=="prep");button.title=Sim.hasAdjacentMachineOperator(state)?`${count} 连摇 · ${cost?cost+"金":"免费"}${state.freeSpins>0?`（含${Math.min(count,state.freeSpins)}次赠送）`:""}`:"请先让角色站到摇奖机相邻一格";}
    document.getElementById("btnDeploy").style.display="none";
    const bossSelected=selectedUnit?.kind==="boss";
    document.getElementById("btnSelectBoss").classList.toggle("active-mode",bossSelected);
    const rallyQuick=document.getElementById("btnBossRallyQuick");
    rallyQuick.style.display=bossSelected?"":"none";
    rallyQuick.disabled=state.phase!=="battle" || (state.bossRallyCd||0)>0 ||
      Boolean(state.bossOrder?.path?.length || state.homeBossReturn || state.homeSpinJob?.operatorId==="boss");
    rallyQuick.textContent="📯 "+(state.phase!=="battle"?"迎敌后可号令":(state.bossRallyCd>0?
      `临阵号令 · 冷却 ${state.bossRallyCd.toFixed(1)}s`:"临阵号令 · 点击后选集结地"));
    rallyQuick.classList.toggle("active-mode",mode==="command_boss_rally");
    document.getElementById("unitCommandMeta").textContent=selectedUnit?.kind==="friendly_group"?"右键地面移动；右键敌人、圆石或炸弹攻击。":bossSelected ?
      (mode==="command_boss_rally"?"📯 点击靠近 Aldren 身边的地面，让附近最多3只魔偶集结；Esc取消。":
      "👑 Aldren：右键地面亲自移动（不瞬移）；使用「临阵号令」让附近魔偶改换防区。") :
      (selectedUnit?.kind==="monster"?"右键零件：缺头腿就补装；没外接翼便装翼，已有翼则搬运。":"左键单选；Shift+左键增减单位，Shift+拖框扩选；右键移动。");
    const roster=document.getElementById("homeRoster");
    const rosterKey=String(selectedUnit?.kind)+":"+friendlySelectionIds().join(",")+alive.map(m=>`${m.id}:${m.bodyHp}:${m.orderStatus}`).join("|");
    if(roster.dataset.key!==rosterKey) {
    roster.dataset.key=rosterKey;roster.replaceChildren();
    for(const m of alive) {
      const b=document.createElement("button");b.className=friendlySelectionIds().includes(m.id) ? "selected" : "";
      const name=document.createElement("strong");name.textContent=m.displayName||Sim.getBody(m.bodyId).name;
      const small=document.createElement("small");
      const r=m.nativeKind?null:Sim.getMonsterRoleInfo(m.headHp>0?m.headId:null,m.bodyId,m.legHp>0?m.legId:null,m);
      small.textContent=`${r?"["+r.label+"] · ":""}${m.nativeKind?'生命':'躯干'} ${m.bodyHp}/${m.maxBodyHp} · ${m.orderStatus || "驻守"}`;
      b.append(name,small);
      b.addEventListener("click",evt=>{if(evt.shiftKey){const ids=new Set(friendlySelectionIds());if(ids.has(m.id))ids.delete(m.id);else ids.add(m.id);setFriendlySelection([...ids]);return;}selectedUnit=selectedUnit && selectedUnit.id===m.id ? null : {kind:"monster",id:m.id};if(selectedUnit && Sfx.select)Sfx.select();selectedFurnitureId=null;mode="normal";setBotTab("inspect");syncUI();});
      roster.append(b);
    }
    if(!alive.length) roster.textContent="这里会显示你造出的魔偶。";
    }
    for(const id of ["homeBuildWall","homeBuildDoorH","homeBuildDoorV","homeBuildRoad","homeBuildWarehouse"]) document.getElementById(id).disabled=state.phase!=="prep";
    for(const [id,tool]of [["homeBuildGenerator","build_generator"],["homeToyStone","build_toy_stone"],["homeToyPiston","build_toy_piston"],["homeToyBelt","build_toy_belt"]]){
      const btn=document.getElementById(id);
      const kind=({homeBuildGenerator:"generator",homeToyStone:"stone",homeToyPiston:"piston",homeToyBelt:"belt"})[id],reason=Sim.mechanismBuildReason(state,kind);
      btn.disabled=state.phase!=="prep"||!!reason;btn.title=kind==='generator'?['仅可建在地热岩面（⚡）。',reason].filter(Boolean).join('\n'):reason;
      btn.classList.toggle("active-mode",mode===tool);
    }
    for(const [id,key] of [["homeToyStone","m_stone"],["homeToyPiston","m_piston"],["homeToyBelt","m_conveyor"],["homeReflector","m_reflector"]])document.getElementById(id).hidden=!Sim.hasMechanismBlueprint(state,key);    const stockLabel=(id,kind,name,price,suffix="")=>{
      const b=document.getElementById(id),n=Sim.constructionStock(state,kind);
      b.textContent=name+" · "+(n?`库存 ${n} · 免费`:price)+suffix;
    };
    stockLabel("homeBuildGenerator","generator","⚙ 地热发电机",Sim.GENERATOR_COST+"金+10建材",` · +${Sim.GENERATOR_POWER}电力`);
    stockLabel("homeToyStone","stone","🪨 圆石","22金+6建材");
    stockLabel("homeToyPiston","piston","⚙ 单格活塞","18金+6建材"," · -2电力");
    stockLabel("homeToyBelt","belt","➡ 动力地板","7金+3建材"," · -1电力");
    stockLabel("homeReflector","reflector","◇ 反射镜","30金+4建材");
    stockLabel("homeBuildWall","wall_stone","石墙","3建材");

    stockLabel("homeBuildRoad","road","🛤 铺路","1金/格",Sim.constructionStock(state,"road")?"（按格）":"");
    document.getElementById("homeDemolish").disabled=state.phase!=="prep";
    for(const [id,tool] of [["homeMoveStructure","move_structure"],["homeRepairStructure","repair_structure"]]){const b=document.getElementById(id);b.disabled=state.phase!=="prep";b.classList.toggle("active-mode",mode===tool);}
    const wallRepair=Sim.getHomeWallRepairSummary(state),repairWalls=document.getElementById("homeRepairWalls");
    repairWalls.textContent=`修复全部墙体（${wallRepair.count}格） · ${wallRepair.bricks}建材 / ${wallRepair.gold}金`+(wallRepair.blocked?` · ${wallRepair.blocked}格待腾空`:"");
    repairWalls.disabled=state.phase!=="prep"||!wallRepair.count||!wallRepair.affordable;
    repairWalls.title="修复受损及被摧毁的墙体。";


    document.getElementById("homeDemolish").classList.toggle("active-mode",mode==="demolish");
    {const b=document.getElementById("homeReflector"),reason=Sim.mechanismBuildReason(state,"reflector");b.disabled=state.phase!=="prep"||!!reason;b.title=reason;}
    document.getElementById("homeReflector").classList.toggle("active-mode",mode==="build_reflector");
    for(const [id,trap] of [["homeSpikes","t_spikes"],["homeShock","t_shock"],["homeMimic","t_mimic"],["homeTrapdoor","t_trapdoor"],["homeFrostBomb","t_frost_bomb"],["homeFaucet","t_faucet"]]) {
      const def=Sim.getTrapDef(trap),b=document.getElementById(id);
      if(!b||!def)continue;
      const learned=(state.unlockedTraps||[]).includes(trap);
      const noPower=!["t_spikes","t_trapdoor","t_faucet"].includes(trap)&&Sim.getPowerUsed(state)+(def.power??1)>Sim.getPowerMax(state);
      b.hidden=!learned;
      const stock=Sim.constructionStock(state,trap);
      b.disabled=state.phase!=="prep"||!learned||(!(mode==="place_trap"&&pendingTrapId===trap)&&(state.gold<Sim.constructionCost(state,trap,def.cost)||noPower));
      b.classList.toggle("active-mode",mode==="place_trap"&&pendingTrapId===trap);
      const label=({t_spikes:"🗡 铁刺",t_shock:"⚡ 电陷阱",t_mimic:"宝箱怪",t_trapdoor:"翻板陷坑",t_frost_bomb:"❄️ 寒霜炸弹",t_faucet:"🚰 水龙头",t_lava_pit:"熔岩陷坑"})[trap];
      b.textContent=`${label} · ${stock?`库存 ${stock} · 免费`:`${def.cost}金`}${def.power?` · -${def.power}电力`:""}${noPower?"（供电不足）":""}`;
      const triggerTip=({
        t_spikes:"可手动开关或 Shift 编为 1–9 组伸缩。",
        t_shock:"需手动开关或 Shift 编为 1–9 组放电。",
        t_mimic:"伪装宝箱，敌人靠近自动伏击。",
        t_trapdoor:"踩踏自动翻开，也可手动开关或编为 1–9 组。",
        t_frost_bomb:"默认自动发射，可切手动或编为 1–9 组。",
        t_faucet:"可手动开关或 Shift 编为 1–9 组放水。"
      })[trap];
      // A newline lets the translator resolve each catalog entry and keeps
      // the trap's damage description separate from activation instructions.
      b.title=triggerTip?`${def.desc}\n${triggerTip}`:def.desc;
    }
    document.getElementById("homeCollect").textContent=state.phase==='battle'?"派魔偶回收钱袋":`收取钱袋${state.pickups.length ? ` (${state.pickups.length})` : ""}`;
    document.getElementById("homeCollect").disabled=state.phase==='battle'||!state.pickups.length;
    for(const [id,wing]of [["homeExpandEast","east"],["homeExpandSouth","south"]]){const b=document.getElementById(id),w=state.map.homeExpansionDefs[wing],min=w.minLevel||(wing==="east"?3:2);b.textContent=state.unlockedWings.includes(wing)?"已开凿":Sim.homeCampaignLevel(state)<min?`${wing==="east"?"东翼岩窟":"地下岩层"} · 第${min-1}关后解锁`:`${wing==="east"?"开凿东翼":"开凿地下层"} · ${w.cost}金`;b.disabled=Sim.homeCampaignLevel(state)<min||state.phase!=="prep"||state.unlockedWings.includes(wing)||state.gold<w.cost;}

    if(selectedUnit?.kind==="closed_chest"){
      const ch=state.chests.find(c=>c.id===selectedUnit.id&&!c.looted);
      if(ch){const panel=document.getElementById("panelInspect");const key=`closed:${ch.id}:${state.phase}`;if(panel.dataset.homeKey!==key){panel.dataset.homeKey=key;document.getElementById("selTitle").textContent="宝箱";panel.replaceChildren();const tip=document.createElement("p");tip.textContent="右键打开宝箱";panel.append(tip);if(state.phase==="prep"){const b=document.createElement("button");b.textContent="搬运宝箱";b.onclick=()=>beginChestCarry(ch);panel.append(b);}}}
    }
    if(selectedUnit && selectedUnit.kind==="opened_chest"){
      const ch=(state.chests||[]).find(c=>c.id===selectedUnit.id&&c.looted&&!c.mimicTrapId);
      const inspector=document.getElementById("panelInspect"),inspectorKey=`chest:${selectedUnit.id}:${state.phase}:${ch?1:0}`;
      if(ch&&inspector.dataset.homeKey!==inspectorKey){
        inspector.dataset.homeKey=inspectorKey;
        document.getElementById("selTitle").textContent="空的宝箱";
        inspector.replaceChildren();
        const btn=document.createElement("button");
        btn.textContent="拆除 · 回收 1 建材";
        btn.disabled=state.phase!=="prep";
        btn.onclick=()=>{
          const r=Sim.dismantleOpenedChest(state,ch.id);
          showToast(r.ok?"已回收 1 建材":r.reason,!r.ok);
          if(r.ok){selectedUnit=null;saveProgress("拆除空宝箱");}
          syncUI();
        };
        inspector.append(btn);
      }
    }
    if(selectedUnit && selectedUnit.kind==="rock"){
      const inspector=document.getElementById("panelInspect"),inspectorKey=`${selectedUnit.id}:${state.phase}:${Sim.homeCampaignLevel(state)}:${state.gold}:${state.unlockedWings.join(",")}`;
      if(inspector.dataset.homeKey!==inspectorKey){inspector.dataset.homeKey=inspectorKey;
      const w=state.map.homeExpansionDefs[selectedUnit.id],panel=document.getElementById("panelInspect");document.getElementById("selTitle").textContent=w.name;panel.replaceChildren();
      const text=document.createElement("p");text.textContent=`回收 ${w.brickReward} 建材${w.id==="south"?" · 解锁蝠巢":""}。`;
      const button=document.createElement("button"),min=w.minLevel||(selectedUnit.id==="east"?3:2);button.textContent=Sim.homeCampaignLevel(state)<min?`第${min-1}关胜利后可开凿`:`开凿 · ${w.cost}金`;button.disabled=Sim.homeCampaignLevel(state)<min||state.phase!=="prep"||state.gold<w.cost||state.unlockedWings.includes(w.id);button.onclick=()=>handleExcavateWing(w.id);panel.append(text,button);
      }
    }
    if(selectedUnit?.kind==='built_door'){
      const door=state.gates.find(d=>d.builtDoor&&d.id===selectedUnit.id),panel=document.getElementById('panelInspect');
      if(door){
        const key=`built-door:${door.id}`;
        if(panel.dataset.homeKey!==key){
          panel.dataset.homeKey=key;document.getElementById('selTitle').textContent='双扇密闭门';panel.replaceChildren();
          const text=document.createElement('p');text.className='built-door-status';panel.append(text);
          for(const [action,label]of [['toggle',door.closed?'打开门':'关闭门'],['repair',`修复 · ${Math.ceil((door.maxHp-door.hp)/15)}金`],['remove','拆门 · 回收2建材']]){
            const button=document.createElement('button');button.dataset.doorAction=action;button.textContent=label;
            button.onclick=()=>{const result=Sim.controlHomeDoor(state,door.id,action);showToast(result.reason,!result.ok);if(result.ok&&action==='remove')selectedUnit=null;syncUI();};panel.append(button);
          }
        }
        panel.querySelector('.built-door-status').textContent=`${door.vertical?'1×2':'2×1'}格 · 耐久 ${door.hp}/${door.maxHp} · ${door.hp<=0?'已破坏':door.closed?'关闭，阻挡通行':'打开，允许通行'}`;
        for(const button of panel.querySelectorAll('[data-door-action]')){
          const action=button.dataset.doorAction;
          button.disabled=action==='toggle'?door.hp<=0:state.phase!=='prep'||action==='repair'&&door.hp===door.maxHp;
          if(action==='toggle')button.textContent=door.closed?'打开门':'关闭门';
          if(action==='repair')button.textContent=`修复 · ${Math.ceil((door.maxHp-door.hp)/15)}金`;
        }
      }else selectedUnit=null;
    }
    if(selectedUnit && selectedUnit.kind==="door"){
      const inspector=document.getElementById("panelInspect"),inspectorKey=`${state.frontDoor.closed}:${state.frontDoor.openReason}:${state.phase}:${state.doorOperation?.actorId||""}:${state.doorOperation?.action||""}`;
      if(inspector.dataset.homeKey!==inspectorKey){inspector.dataset.homeKey=inspectorKey;
      const panel=document.getElementById("panelInspect"),door=state.frontDoor;document.getElementById("selTitle").textContent="宅邸大门";panel.replaceChildren();
      const text=document.createElement("p");text.className="door-overview";text.textContent=`耐久 ${door.hp}/${door.maxHp} · ${door.closed?"已上锁":door.openReason==="picked"?"被撬开":door.hp===0?"已破坏":"已开启"}`;
      const open=document.createElement("button");open.textContent=door.closed?"打开大门":"关门上锁";open.disabled=state.phase!=="prep"||door.hp===0||door.openReason==="picked";open.onclick=()=>{const r=door.closed?Sim.openFrontDoor(state):Sim.closeFrontDoor(state);showToast(r.ok?"大门状态已更新":r.reason,!r.ok);syncUI();};
      const repair=document.createElement("button");repair.textContent="修门并上锁 · 8金";repair.disabled=state.phase!=="prep"||door.demolished;repair.onclick=()=>{const r=Sim.repairFrontDoor(state);showToast(r.ok?"大门已修复并上锁":r.reason,!r.ok);syncUI();};
      const remove=document.createElement('button');remove.id='btnDemolishFrontDoor';remove.textContent='拆除宅邸大门 · 回收2建材';remove.disabled=state.phase!=='prep'||door.demolished;
      remove.onclick=()=>{const result=Sim.demolishFrontDoor(state);showToast(result.reason,!result.ok);if(result.ok){selectedUnit=null;saveProgress('拆除宅邸大门');}syncUI();};
      if(door.demolished){text.textContent='宅邸大门已拆除，可在施工菜单重新建造双格门。';open.disabled=true;}
      panel.append(text,open,repair,remove);
      if(state.phase==="battle"&&!door.demolished){
        if(!state.doorOperation){
          const selector=document.createElement("select");
          selector.className="door-operator-select";
          const actors=[...state.monsters.filter(m=>m.bodyHp>0&&!m.awayOnRaid&&m.legHp>0&&!m.machineDuty)
              .sort((a,b)=>Math.hypot(a.x-door.x-door.w/2,a.y-door.y)-Math.hypot(b.x-door.x-door.w/2,b.y-door.y))
              .map(m=>({id:m.id,name:"魔偶 · "+m.bodyId+" ("+m.id+")"})),
              ...(state.bossHp>0?[{id:"boss",name:"👑 Aldren"}]:[])];
          for(const a of actors){const option=document.createElement("option");
            option.value=a.id;option.textContent=a.name;selector.append(option);}
          if(actors.length){
            const assign=document.createElement("button");assign.textContent=door.closed?"派人开门":"派人关门";
            assign.disabled=door.hp<=0||door.openReason==="picked";
            assign.onclick=()=>{const r=Sim.issueFrontDoorOperation(state,selector.value);
              showToast(r.reason,!r.ok);if(r.ok)saveProgress("战斗大门操作");syncUI();};
            panel.append(selector,assign);
          }
        }else{
          const cancel=document.createElement("button");cancel.textContent="撤销大门操作";
          cancel.onclick=()=>{const r=Sim.cancelFrontDoorOperation(state);showToast(r.reason,!r.ok);syncUI();};
          panel.append(cancel);
        }
      }
      const live=document.createElement("p");live.className="door-live-status";panel.append(live);

      }
    }
    if(selectedUnit?.kind==="door"){
      const d=state.frontDoor,job=state.doorOperation;
      const summary=document.querySelector("#panelInspect .door-overview");
      if(summary)summary.textContent=`耐久 ${d.hp}/${d.maxHp} · ${d.closed?"已上锁":d.openReason==="picked"?"被撬开":d.hp===0?"已破坏":"已开启"}`;
      const line=inspectorStatus=>{if(!inspectorStatus)return;inspectorStatus.hidden=!job&&!(d.controlCd>0);inspectorStatus.textContent=
        job?(job.status==="blocked"?"🚧 门洞有人，必须移开后才能关门":
          job.status==="working"?"🚪 操作进度 "+Math.round(job.progress/job.required*100)+"%":
          job.status==="interrupted"?"⚠ 操作受击或眩晕，中断等待恢复":"🚶 操作员正赶往大门"):
        (d.controlCd>0?"门轴冷却 "+d.controlCd.toFixed(1)+" 秒":"");};
      line(document.querySelector("#panelInspect .door-live-status"));
    }
    function renderFurnitureBuildMenu(){
      const menu=document.getElementById('homeFurnitureMenu');
      if(!menu)return;
      const key=`catalog:${state.map.wallsVersion}:${state.bricks}:${state.phase}:${mode}:${pendingFurnitureId}:${gameLocale}`;
      if(menu.dataset.homeKey===key)return;
      menu.dataset.homeKey=key;menu.replaceChildren();
      const head=document.createElement('div');head.className='furniture-menu-head';
      const tip=document.createElement('span');tip.textContent=tr("建材 ","Materials ")+(state.bricks||0);head.append(tip);
      if(mode==="build_furniture"){const help=document.createElement('small');help.textContent=tr("左键连续建造 · 右键退出","Left-click to build repeatedly · Right-click to exit");head.append(help);}
      menu.append(head);
      const note=document.createElement('div');note.className='furniture-purpose-note';
      note.textContent=tr("家具可阻挡敌人、供角色落座休整，木质家具可被引燃，也维系着宅邸原貌。","Furniture blocks enemies, lets units sit or rest, and preserves the manor's homey layout. Wooden pieces can catch fire.");
      menu.append(note);
      const list=document.createElement('div');list.className='home-furniture-build-grid';
      for(const f of Sim.homeFurnitureCatalog(state)){
        const button=document.createElement('button');button.className='furniture-build-card';button.dataset.furnitureType=f.id;
        button.disabled=state.phase!=="prep"||(state.bricks||0)<f.buildCost;
        button.classList.toggle('active-mode',mode==="build_furniture"&&pendingFurnitureId===f.id);
        const icon=document.createElement('canvas');icon.width=112;icon.height=78;icon.setAttribute('aria-hidden','true');
        const ctx=icon.getContext('2d'),scale=Math.min(96/(f.w*DMap.TILE),60/(f.h*DMap.TILE+55));
        ctx.translate(56-f.w*DMap.TILE*scale/2,39-f.h*DMap.TILE*scale/2+6);ctx.scale(scale,scale);
        window.EstateProps.drawFurniture(ctx,{...f,c:0,r:0,hp:f.maxHp,removed:false},DMap.TILE);
        const name=document.createElement('strong');name.textContent=f.name;
        const cost=document.createElement('small');cost.textContent=tr(f.buildCost+" 建材",f.buildCost+" materials")+" · "+f.w+"×"+f.h;
        button.append(icon,name,cost);button.onclick=()=>{pendingFurnitureId=f.id;mode="build_furniture";const grp=document.getElementById("homeFurnitureGroup");if(grp)grp.open=false;Board?.clearSelection();boardMouseMode=null;syncUI();};list.append(button);
      }
      menu.append(list);
      const all=Sim.getHomeFurnitureRepairSummary(state),repair=document.createElement('button');repair.className='furniture-repair-all';
      repair.textContent=tr("修复全部家具 · "+all.cost+" 建材","Repair all furniture · "+all.cost+" materials");
      repair.disabled=state.phase!=="prep"||!all.count||(state.bricks||0)<all.cost;
      if(all.blocked){const note=document.createElement("small");note.textContent=tr("原址被占用："+all.blocked+"件","Blocked furniture sites: "+all.blocked);menu.append(note);}
      repair.onclick=()=>{const r=Sim.repairAllHomeFurniture(state);showToast(r.ok?(r.blocked?tr("已修复 "+r.count+" 件；"+r.blocked+" 件原址被占用","Repaired "+r.count+"; "+r.blocked+" blocked"):tr("家具已修复","Furniture repaired")):r.reason,!r.ok);if(r.ok)saveProgress("修复全部家具");syncUI();};menu.append(repair);
    }
    syncDragModeButton();
    const toolsEl=document.getElementById("homeTools");
    if(toolsEl){
      const earlyOnboarding=state.phase==="prep"&&state.wave===1&&!state.homeWorkshopLessonDone&&!state.homeSpikeLessonDone;
      toolsEl.classList.toggle("onboarding-muted",earlyOnboarding);
    }
    renderFurnitureBuildMenu();
    syncShortageHints();
    flushPendingReactionHints();
    if(selectedFurnitureId) {
      const f=state.map.homeFurniture.find(f=>f.id===selectedFurnitureId);
      const panel=document.getElementById('panelInspect'),key=`f:${selectedFurnitureId}:${state.phase}:${state.map.wallsVersion}:${state.bricks}:${f&&f.hp}`;
      if(f&&panel.dataset.homeKey!==key){
        panel.dataset.homeKey=key;document.getElementById('selTitle').textContent=f.type==="empty_chest"?"空的宝箱":`${f.name} · ${furnitureCondition(f)}`;panel.replaceChildren();
        if(f.type==="empty_chest"){
          if(!f.removed){const btn=document.createElement("button");btn.textContent="拆除 · 回收 1 建材";btn.disabled=state.phase!=="prep";btn.onclick=()=>{const r=Sim.dismantleHomeFurniture(state,f.id);showToast(r.ok?"已回收 1 建材":r.reason,!r.ok);if(r.ok){selectedFurnitureId=null;saveProgress("拆除空宝箱");}syncUI();};panel.append(btn);}
        }else{
        if(!f.removed){const text=document.createElement('p');text.textContent=`耐久 ${f.hp}/${f.maxHp}`;panel.append(text);}
        if(!f.removed){
          const button=document.createElement('button');button.textContent=`${f.hp<=0?'清理残骸':'拆除'} · 回收 ${Sim.furnitureRefund(f)} 建材`;button.disabled=state.phase!=='prep';
          button.onclick=()=>{const r=Sim.dismantleHomeFurniture(state,f.id);showToast(r.ok?`已回收 ${r.refund} 建材`:r.reason,!r.ok);if(r.ok)saveProgress('拆除家具');syncUI();};panel.append(button);
        }
        if(!f.removed&&(!f.burning||f.hp<=0)&&f.hp<f.maxHp){
          const cost=Sim.furnitureBuildCost(f),button=document.createElement('button');button.textContent=`${f.hp<=0?"原址重建":"修复"} · ${cost} 建材`;button.disabled=state.phase!=='prep'||(state.bricks||0)<cost;
          button.onclick=()=>{const r=Sim.rebuildHomeFurniture(state,f.id);showToast(r.ok?`${f.name}已恢复完好`:r.reason,!r.ok);if(r.ok)saveProgress('重建家具');syncUI();};panel.append(button);
        }
        const all=Sim.getHomeFurnitureRepairSummary(state),repairAll=document.createElement('button');
        repairAll.id='btnRepairAllFurniture';
        repairAll.textContent=`修复全部家具 · ${all.cost} 建材`;
        repairAll.disabled=state.phase!=='prep'||all.count===0||(state.bricks||0)<all.cost;
        if(all.blocked){const note=document.createElement("small");note.textContent=tr("原址被占用："+all.blocked+"件","Blocked furniture sites: "+all.blocked);panel.append(note);}
        repairAll.onclick=()=>{const r=Sim.repairAllHomeFurniture(state);showToast(r.ok?(r.blocked?tr("已修复 "+r.count+" 件；"+r.blocked+" 件原址被占用","Repaired "+r.count+"; "+r.blocked+" blocked"):`已修复 ${r.count} 件家具，消耗 ${r.cost} 建材`):r.reason,!r.ok);if(r.ok)saveProgress('修复全部家具');syncUI();};
        panel.append(repairAll);
        }
      }
    }
    document.getElementById("btnBannerRestart").textContent=state.homeCheckpoint ? "保留布局，重试这一批" : "重新开始";
    if(state.phase==="defeat")
      document.getElementById("endText").textContent=
        state.defeatKind==="machine_stolen"?"坏结局：摇奖机被夺走。":state.defeatKind==="machine_destroyed"?"坏结局：摇奖机彻底损毁。":
        "坏结局：Aldren 死亡。";
    if(state.phase==="intermission") {
      intermModal.classList.toggle("raid-expanded",raidExpanded);
      document.getElementById("intermTitle").textContent=`第 ${Sim.homeCampaignLevel(state)-1} 关胜利`;
      syncReturnHomeButton();
    }
  }

  function syncUI() {
    state._cachedBossAimSelecting=(mode==="aim_direction"&&directedAim?.kind==="boss"||mode==="command_attack"&&selectedUnit?.kind==="boss");
    document.body.dataset.gamePhase=state.phase;
    document.body.dataset.gamePaused=String(["prep","battle"].includes(state.phase)&&state.paused);
    clearCombatConstructionTool();
    if(Board){
      const groups=Board.ensure(state);
      const inBattle=state.phase==="battle";
      const groupInspector=selectedUnit?.kind==="mechanism_group",count=Board.selectionCount();
      const selectedDevices=Board.selectedDevices(state),belts=selectedDevices.filter(d=>d.kind==="belt");
      const beltCount=belts.length,pistonCount=selectedDevices.filter(d=>d.kind==="piston").length;
      const lookup=new Map(Board.devices(state).map(d=>[Board.keyOf(d),d]));
      beltDirectionRow.style.display=!inBattle&&(beltCount||pistonCount)?"flex":"none";
      beltDirectionHint.textContent="统一调整方向与开关";
      beltSpeedHint.hidden=!beltCount;
      for(const button of beltDirectionButtons){
        button.hidden=(button.dataset.beltEnabled!==undefined||button.dataset.beltSpeed!==undefined)&&!beltCount;
        button.disabled=state.phase!=="prep";
        if(button.dataset.beltSpeed)button.classList.toggle("active-mode",!!beltCount&&belts.every(d=>(d.obj.conveyorSpeed||"normal")===button.dataset.beltSpeed));
      }
      switchHint.textContent=inBattle?"1–9 · 切换 A/B 或发射":
        boardMouseMode==="restore"?"点击地图上的未编组机关，恢复自动触发。":
        boardMouseMode==="remove"?"点击要拆除的编组。":
        count?"已选 "+count+" 个机关 · 选择组号":"Shift 选择机关 · 1–9 切换";
      switchCloseButton.hidden=!groupInspector;
      switchTools.style.display=state.homeLevel&&["prep","intermission","battle"].includes(state.phase)?"flex":"none";
      switchMouseRow.style.display=inBattle?"none":"flex";
      for(const [btn,m]of [[switchSelectButton,"select"],[switchRestoreButton,"restore"],[switchRemoveButton,"remove"]]){
        btn.classList.toggle("active-mode",boardMouseMode===m);
      }
      switchButtons.forEach((btn,i)=>{
        const n=i+1,g=groups[n];
        btn.dataset.groupNumber=String(n);
        const info=Board.groupInfo(state,n,lookup),operate=inBattle||(!count&&boardMouseMode!=="remove");
        const label=info?(info.pulseOnly?n+" · "+info.ready+"/"+info.pulseCount:n+" · "+(info.phase?"B":"A")+(info.pending?" …":"")):"— "+n+" —";
        btn.textContent=operate?label:boardMouseMode==="remove"?"拆除"+n+"组":"编为"+n+"组"+(g?" ("+g.members.length+")":"");
        btn.disabled=operate?!info?.count||state.phase==="intermission"||(inBattle&&state.paused):boardMouseMode==="remove"?!g:!count;
        btn.classList.toggle("active-mode",!!(operate&&info&&(info.pulseOnly?info.ready:info.phase)));
        btn.title=operate&&info?"下次："+info.next:boardMouseMode==="remove"?"点击拆除第"+n+"组":"点击把已选机关编入第"+n+"组";
      });
    }
    const wDef = Sim.WAVES[state.wave - 1];
    const pUsed = Sim.getPowerUsed(state);
    const pMax = Sim.getPowerMax(state);
    document.getElementById("chipWave").innerHTML = `波次 <b>${state.wave}/${state.maxWaves}</b>`;
    document.getElementById("chipBoss").innerHTML = `Aldren <b>${state.bossHp}/${state.bossMaxHp}</b>`;
    document.getElementById("chipGold").innerHTML = `金币 <b>${trapTestMode?'∞':state.gold}</b>`;
    document.getElementById("homeJackpotPool").innerHTML=`👑 三金累积奖池 <b>${Sim.getJackpotPool(state)}金币</b><small>每次付费+7金 · 三金全部领取 · 中奖重置12金</small>`;
    document.getElementById("chipBricks").innerHTML = `建材 <b>${trapTestMode?'∞':state.bricks || 0}</b>`;

    const pChip = document.getElementById("chipPower");
    pChip.innerHTML = `供电 <b>${pUsed}/${pMax}</b>`;
    pChip.title=pUsed>pMax?`实际运行 ${Sim.getPowerRunning(state)} / ${pMax}；需求 ${pUsed}，部分设施停机`:"电力需求 / 总供电量";
    pChip.style.color = pUsed > pMax ? "#ff857d" : "";
    document.getElementById("chipDefenders").innerHTML = `守军 <b>${state.monsters.filter(m => m.bodyHp > 0 && !m.awayOnRaid).length}</b>`;
    const infChip = document.getElementById("chipInfamy");
    infChip.innerHTML = `🏴 恶名 <b>${state.infamy || 0}</b>`;
    infChip.classList.toggle("infamy-hot", (state.infamy || 0) > 0);
    const trapPowerEl = document.getElementById("trapPowerNote");
    if (trapPowerEl) {
      trapPowerEl.textContent = pUsed > pMax ? `⚡ 部分停机 · 运行 ${Sim.getPowerRunning(state)}/${pMax}` : `⚡ 供电 ${pUsed}/${pMax}`;
      trapPowerEl.style.color = pUsed > pMax ? "#ff857d" : "";
    }

    const sndBtn = document.getElementById("btnSound");
    if (sndBtn && Sfx.isMuted) sndBtn.textContent = Sfx.isMuted() ? "🔇 静音" : "🔊 声音";

    const pInfo = Sim.getMazePathInfo(state);
    document.getElementById("mazeRouteBadge").textContent = pInfo.activeOpen
      ? `🧭 当前最短路 ${pInfo.activeLength} 格`
      : `🧭 闸门已截断 (绕行 ${pInfo.anyLength} 格)`;
    document.getElementById("camHint").textContent = `缩放 ${Math.round(cam.zoom * 100)}%`;
    document.getElementById("bagCount").textContent = String(state.lootBag.length+(state.bossHealingPotions||0));
    if (wDef) document.getElementById("waveSubtitle").textContent = `${wDef.title}：${wDef.subtitle}`;

    const prepPause=document.getElementById("btnPrepPause");
    prepPause.hidden=state.phase!=="prep";prepPause.style.display=state.phase==="prep"?"":"none";
    prepPause.textContent=state.paused?"▶":"⏸";
    prepPause.title=state.paused?"继续布防 · 空格":"暂停布防 · 空格";
    prepPause.setAttribute("aria-label",state.paused?"继续布防":"暂停布防");
    prepPause.classList.toggle("active-mode",state.phase==="prep"&&state.paused);
    const playBtn = document.getElementById("btnPlayPause");
    if (state.phase === "prep") { playBtn.textContent = "▶ 开始抵御"; playBtn.disabled = false; }
    else if (state.phase === "battle") { playBtn.textContent = state.paused ? "▶ 继续战斗" : "⏸ 暂停"; playBtn.disabled = false; playBtn.title=state.paused?"恢复战斗":"暂停战斗，可继续下达指令"; }
    else if (state.phase === "intermission") { playBtn.textContent = "🛠 关间休整中"; playBtn.disabled = true; }
    else { playBtn.textContent = "本局已结束"; playBtn.disabled = true; }

    const speedSelect=document.getElementById("btnSpeed");
    const speedValue=String([0.5,1,2,5].includes(state.speedMult)?state.speedMult:1);
    if(speedSelect.value!==speedValue)speedSelect.value=speedValue;
    document.getElementById("btnTogglePath").classList.toggle("active-mode", showPathPreview);

    const commanded = selectedUnit && selectedUnit.kind === "monster" && state.monsters.find(m => m.id === selectedUnit.id && m.bodyHp > 0 && !m.awayOnRaid);
    const groupSelected=selectedUnit?.kind==="friendly_group";
    for (const [id, commandMode] of [["btnUnitMove", "command_move"], ["btnUnitAttack", "command_attack"], ["btnUnitHold", null]]) {
      const btn = document.getElementById(id);
      btn.disabled = (!commanded&&!groupSelected) || !["prep", "battle"].includes(state.phase);
      btn.classList.toggle("active-mode", commandMode ? mode === commandMode : Boolean(commanded && commanded.order && commanded.order.type === "hold"));
    }
    const detonateBtn=document.getElementById("btnUnitDetonate");
    detonateBtn.style.display=commanded?.headId==="bomb"?"block":"none";
    detonateBtn.disabled=!Sim.canReleaseBombHead(state,commanded);
    detonateBtn.textContent="💣 分离炸弹头";

    const flightBtn=document.getElementById("btnUnitToggleFlight");
    if(flightBtn){
      const hasWing=Boolean(commanded&&((commanded.wingHp>0&&commanded.wingId)||["dragon_body","gold_dragon_body"].includes(commanded.bodyId)));
      flightBtn.style.display=hasWing?"block":"none";
      flightBtn.disabled=!hasWing||!["prep","battle"].includes(state.phase);
      flightBtn.textContent=commanded?.manualGround?"⬆ 恢复翼部升空":"⬇ 手动落地";
    }
    const skillBox=document.getElementById("unitSkillButtons");
    if(skillBox){
      const abilities=commanded&&["prep","battle"].includes(state.phase)?Sim.directionalAbilities(state,commanded):[];
      skillBox.style.display=abilities.length?"flex":"none";
      const skSig=commanded?`${commanded.id}:${state.phase}:${mode}:${pendingSkillId||""}:${abilities.map(a=>a.id).join(",")}`:"";
      if(skillBox.dataset.sig!==skSig){
        skillBox.dataset.sig=skSig;
        skillBox.replaceChildren();
        for(const ab of abilities){
          const b=document.createElement("button");
          b.type="button";b.className="shift-btn";b.style.fontSize="12px";b.style.padding="4px 8px";
          b.classList.toggle("active-mode",mode==="command_skill"&&pendingSkillId===ab.id);
          b.textContent=ab.name;
          b.title=ab.selfBuff?`点击立刻为魔偶开启【${ab.name}】`:`点击后，可点击任意位置、冒险者或家具释放【${ab.name}】`;
          b.onclick=()=>{
            if(ab.selfBuff){
              const r=Sim.castMonsterSkillAtHero(state,commanded.id,ab.id,null);
              showToast(r.reason||"已开启",!r.ok);
              syncUI();
              return;
            }
            pendingSkillId=ab.id;
            mode="command_skill";
            showToast(`请点击任意位置、冒险者或家具释放【${ab.name}】`);
            syncUI();
          };
          skillBox.append(b);
        }
      }
    }


    const load=commanded?Sim.cargoLoad(commanded):0;
    syncGolemCargoList(commanded);
    localReturn.disabled=!commanded||!load||!["prep","battle"].includes(state.phase);
    localReturn.textContent=commanded&&load?"📦 送货至储藏室 · "+load+"/"+Sim.cargoCapacity(commanded):"📦 运回储藏室";
    const ruleSelector=document.getElementById("monsterTargetRule");
    ruleSelector.disabled=!commanded||!["prep","battle"].includes(state.phase)||
      (state.phase==="battle"&&!state.paused);
    ruleSelector.value=commanded&&["nearest","focus_slow","backline"].includes(commanded.targetRule)?
      commanded.targetRule:"nearest";
    document.getElementById("unitCommandMeta").textContent = !commanded ? "左键选择魔偶，再右键地面移动或敌人攻击" :
      (mode === "command_move" ? "点击地面指定目的地 · Esc 取消" : mode === "command_attack" ? "点击敌人、圆石或炸弹 · Esc 取消" :
      `${Sim.getBody(commanded.bodyId).name}：${commanded.orderStatus || "驻守"} · 📦载重${load}/${Sim.cargoCapacity(commanded)}${Sim.cargoSpeedFactor(commanded)===0?" · 超重无法移动":""}`);

    const btnGateShift = document.getElementById("btnGateShift");
    btnGateShift.disabled = state.gateShiftCd > 0 || state.gates.length === 0;
    document.getElementById("gateShiftMeta").textContent = state.gateShiftCd > 0
      ? `冷却 ${state.gateShiftCd.toFixed(1)}s`
      : (state.gatePhase === 1 ? "当前 B开 / A关" : "当前 A开 / B关");

    document.getElementById("invSummary").textContent =
      `库存 ${state.inventory.heads.length}/${state.inventory.bodies.length}/${state.inventory.legs.length}`;

    syncSlotReels();
    syncAssemblyModal();

    const activeSelection=selectedUnit?.kind==="monster"&&
      state.monsters.find(m=>m.id===selectedUnit.id&&m.bodyHp>0&&!m.awayOnRaid);
    const source=activeSelection||state.bench;
    const meta=Sim.computeMonsterMeta(activeSelection&&source.headHp<=0?null:source.headId,
      source.bodyId,activeSelection&&source.legHp<=0?null:source.legId,activeSelection||null,state.map);
    const stb = document.getElementById("benchStability");
    // Depleted inventory and destroyed legs are legitimate partial builds.
    // computeMonsterMeta represents a missing part as null; a UI tooltip
    // must never dereference it or freeze every HUD/button update.
    const incompleteBuild=!meta.b||!meta.l;
    if(activeSelection?.nativeKind){stb.innerHTML='<span class="badge ok">现役 · 原生魔物</span>';}
    else if(incompleteBuild){
      stb.textContent=activeSelection?"部件已损毁 · 需要修补或换装":"缺少躯干或腿部 · 请从库存选件";
    }
    else if (meta.isGoldResonance) {
      stb.innerHTML = `<span class="badge dragon">👑 黄金共鸣 (3/3)</span>`;
    } else if (meta.goldParts === 2) {
      stb.innerHTML = `<span class="badge heavy">⚙ 黄金半共鸣 (2/3)</span>`;
    } else if (meta.springCrushed) {
      stb.innerHTML = `<span class="badge over">⚠ 压垮弹簧</span>`;
    } else if (meta.spiderWeighted) {
      stb.innerHTML = `<span class="badge over">⚠ 重甲拖累</span>`;
    } else if (meta.stableTurret) {
      stb.innerHTML = `<span class="badge heavy">🎯 稳固炮台</span>`;
    } else if (meta.stability === "overload") {
      stb.innerHTML = `<span class="badge over">超载 · 重量${meta.b.weight} / 承重${meta.l.support}</span>`;
    } else if (meta.stability === "super") {
      stb.innerHTML = `<span class="badge heavy">承重充足 · 重量${meta.b.weight} / 承重${meta.l.support}</span>`;
    } else {
      stb.innerHTML = `<span class="badge ok">承重平衡 · 重量${meta.b.weight} / 承重${meta.l.support}</span>`;
    }

    if(activeSelection&&!activeSelection.nativeKind)stb.insertAdjacentHTML("afterbegin",'<small style="font-size:10px;color:#a6efff">当前选中 · </small>');
    if(!activeSelection)stb.insertAdjacentHTML("afterbegin",'<small style="font-size:10px;color:#e4c694">待拼装 · </small>');
    document.getElementById("benchStats").innerHTML = [
      `<span class="mini-pill">攻 <b>${meta.atk}</b></span>`,
      `<span class="mini-pill">智 <b>${meta.intStat}</b></span>`,
      `<span class="mini-pill">体格 <b>${meta.strStat}</b></span>`,
      `<span class="mini-pill">速 <b>${meta.spd}</b></span>`
    ].join("");
    const synEl = document.getElementById("benchSynergy");
    const shortBodyTag = {
      ogre: "武技 · 可扑倒",
      maiden: "铁链拽回逃兵",
      crossbow: "超稳高射速",
      slime: "弹跳击退 · 缓慢再生",
      goblin: "双瓶投胶 · 控路 · 怕火",
      bone: "轻盈骨爪近战 · 怕火",
      dragon_body: "狮鹫羽躯",
      gold_body: "重3黄金发条甲"
    }[meta.b?.id] || "";
    synEl.parentElement.title = `${meta.limbNote||""}\n${meta.b?.desc||""}`;
    if(incompleteBuild){
      synEl.textContent="先凑齐头、躯干与腿部，再确认拼装";
    }else if (meta.isGoldenDragon) {
      synEl.innerHTML = `<span style="color:#ffd18c">${meta.maxHeadHp+meta.maxBodyHp+meta.maxLegHp}HP · 攻${meta.atk} · 开场${meta.baseShield||0}盾</span>`;
    }else if (meta.isGoldResonance) {
      synEl.innerHTML = `<span style="color:#ffe694">${meta.maxHeadHp+meta.maxBodyHp+meta.maxLegHp}HP · 攻${meta.atk} · 开场${meta.baseShield||0}盾 · 工坊回馈</span>`;
    } else if (meta.baseShield > 0) {
      synEl.innerHTML = `<span style="color:#ffe694">开场${meta.baseShield}盾 · ${shortBodyTag}</span>`;
    } else if (meta.springCrushed) {
      synEl.innerHTML = `<span style="color:#ff9c91">速-45% · 弹簧压垮 · 地刺仍伤躯干</span>`;
    } else if (meta.spiderWeighted) {
      synEl.innerHTML = `<span style="color:#ff9c91">速-30% · 失免刺</span>`;
    } else if (meta.fragileOverload) {
      synEl.innerHTML = `<span style="color:#ff9c91">重击 · 砸腿伤+30%</span>`;
    } else if (meta.stableTurret) {
      synEl.innerHTML = `<span style="color:#72d6ff">攻速 +15% · ${shortBodyTag}</span>`;
    } else {
      synEl.textContent = shortBodyTag;
    }

    const hasAll = state.inventory.heads.includes(state.bench.headId) &&
                   state.inventory.bodies.includes(state.bench.bodyId) &&
                   state.inventory.legs.includes(state.bench.legId);

    const emptyPreview=state.homeLevel&&!activeSelection&&!spinReveal&&
      !state.inventory.heads.length&&!state.inventory.bodies.length&&!state.inventory.legs.length;
    document.querySelector(".bench-top").classList.toggle("empty-preview",emptyPreview);
    if(incompleteBuild)document.getElementById("benchStats").textContent="";
    if(emptyPreview){stb.textContent="还没有可拼装的零件";document.getElementById("benchStats").textContent="";synEl.textContent="序章魔偶已经在场；摇奖机出现三个相同图案可获得一件零件。";}
    const spinCost = Sim.SPIN_COST;
    const btnSpin = document.getElementById("btnSpin777");
    btnSpin.textContent = state.freeSpins > 0 ? `🎰 免费(${state.freeSpins})` : `🎰 摇×1 (${spinCost}金)`;
    btnSpin.title=state.freeSpins>0?`剩余 ${state.freeSpins} 次赠送摇奖，优先使用`:`摇奖一次 · ${spinCost}金`;
    btnSpin.disabled = state.freeSpins <= 0 && state.gold < spinCost;

    for (const count of [10,20,50]) {
      const btn=document.getElementById("btnSpin"+count),cost=Sim.getSpinGoldCost(state,count);
      if(btn){btn.disabled=state.gold<cost;btn.title=`${count}连抽 · ${cost?cost+"金":"免费"}${state.freeSpins>0?`（含${Math.min(count,state.freeSpins)}次赠送）`:""}`;}
    }

    const btnDep = document.getElementById("btnDeploy");
    btnDep.disabled = !hasAll;
    btnDep.classList.toggle("active-mode", mode === "deploy");
    btnDep.textContent = mode === "deploy" ? "点空地放置" : "📌 手动";
    const autoBtn = document.getElementById("btnToggleAutoDeploy");
    if (autoBtn) {
      autoBtn.classList.toggle("active", Boolean(state.autoDeploy));
      autoBtn.textContent = state.autoDeploy ? "🤖 自动: 开" : "🤖 自动: 关";
    }
    const cuBtn = document.getElementById("btnToggleCloseUp");
    if (cuBtn) {
      cuBtn.classList.toggle("active", closeUpEnabled);
      cuBtn.textContent = closeUpEnabled ? "🎬 特写: 开" : "🎬 特写: 关";
    }
    canvas.classList.toggle("placing", mode !== "normal"&&mode!=="command_attack");
    canvas.classList.toggle("attack-targeting", mode==="command_attack");

    const banner = document.getElementById("endBanner");
    if (state.phase === "victory") {
      const endSum = Sim.getEndingSummary(state);
      banner.className = "banner-overlay show win";
      const evilCopy=isEvilCampaignVictory(state)?evilEndingCopy[getEvilEndingLocale()]:null;
      const evilTitle=evilCopy?(endSum.kind==="bedroom_standoff"?evilCopy.bedroomTitle:evilCopy.warTitle):endSum.title;
      document.getElementById("endText").textContent = evilCopy && getEvilEndingLocale()==="en"
        ? `${evilTitle} (Aldren: ${state.bossHp} HP remaining)`
        : `${evilTitle}（Aldren 剩余 ${state.bossHp} HP）`;
      if (!endingShown) {
        endingShown = true;
        endingTime = 0;
        updateEndingPresentation(endSum);
        endingModal.classList.add("open");
      }
    } else if (state.phase === "defeat") {
      const defSum = Sim.getDefeatSummary(state);
      banner.className = "banner-overlay show lose";
      document.getElementById("endText").textContent = defSum.title;
      if (!endingShown) {
        endingShown = true;
        endingTime = 0;
        updateEndingPresentation(defSum, true);
        endingModal.classList.add("open");
      }
    } else {
      banner.className = "banner-overlay";
    }

    syncBuilderTools();
    syncTraps();
    syncBag();
    syncInspector();
    syncGolemGroups();
    syncLogs();
    syncIntermission();
    syncStagePartChoice();
    syncConfrontation();
    syncHomeUI();
    syncInspectorDrawer();
    if(state.homeLevel&&spinModal.classList.contains('open'))syncSpinModalUI();
  }

  function syncInspectorDrawer(){
    if(!state.homeLevel)return;
    const shell=document.querySelector(".shell");
    if(!shell)return;
    const hasSelection=Boolean(selectedUnit||selectedFurnitureId||Board?.hasSelection?.());
    const open=hasSelection||inspectorPinned;
    shell.classList.toggle("inspector-open",open);
    const bm=document.getElementById("btnHudBagBookmark");
    const bagTab=document.getElementById("tabBag");
    if(bm&&bagTab){
      const raw=(bagTab.textContent||"").replace(/^[^\p{L}\p{N}]+/u,"").trim();
      bm.textContent=raw||"背包";
      bm.classList.toggle("active",open&&botTab==="bag");
    }
    const dock=document.getElementById("unitDock");
    if(dock&&!document.getElementById("btnCloseInspector")){
      const tabRow=dock.querySelector(".inspector-main-tabs");
      if(tabRow){
        const closeBtn=document.createElement("button");
        closeBtn.id="btnCloseInspector";
        closeBtn.type="button";
        closeBtn.className="inspector-close-btn";
        closeBtn.textContent="×";
        closeBtn.title="关闭面板";
        closeBtn.setAttribute("aria-label","关闭面板");
        closeBtn.onclick=()=>{
          inspectorPinned=false;
          selectedUnit=null;
          selectedFurnitureId=null;
          Board?.clearSelection?.();
          syncUI();
        };
        tabRow.append(closeBtn);
      }
    }
    const btn=document.getElementById("btnExpandMap");
    if(btn){
      btn.classList.toggle("active-mode",!open);
      btn.textContent=open?"◧ 隐藏侧栏":"◧ 显示侧栏";
    }
  }

  let royalDialogueStart=0,royalDialogueRender=0;
  const peaceDialogue=[
    ["","#d9d3bc","（冒险者们停在大门外，没人拔武器。Aldren 探出头来看了一眼。）"],
    ["Aldren","#f4b94c","“今天怎么不往里冲了？”"],
    ["冒险者团长","#ef665b","“别提了。连着七趟，弟兄们全靠回城符弹回镇上，连件像样的东西都没摸着。”"],
    ["Aldren","#f4b94c","“本来就没什么宝藏！那是我的存款，还有你们第一次闯进来砸坏的温泉。”"],
    ["冒险者团长","#ef665b","“可外头传得有鼻子有眼，说这地下城的财宝隔阵子就会自己冒出来……”"],
    ["Aldren","#f4b94c","“是我自己攒的！那些大块头也不是吃人的怪物，是我用老转盘拼出来看门的魔偶。”"],
    ["年轻冒险者","#52d697","“等等，看门的？那它们力气这么大，平时也会搬砖干活吗？”"],
    ["Aldren","#f4b94c","“会啊，搬石头、修墙、劈柴，以前家里就指望它们。”"],
    ["年轻冒险者","#52d697","“那你干嘛不租给镇上？北边修水渠正缺搬石头的，工钱可比刷副本稳多了。”"],
    ["冒险者团长","#ef665b","“喂，你小子被它们电回医院两回了，倒帮他说起话来了？”"],
    ["年轻冒险者","#52d697","“那不是咱们先撬人家门嘛。再说回城符一亮就回去了，也没真伤着谁。”"],
    ["","#d9d3bc","（团长哼了一声，把剑插回鞘里。）"],
    ["Aldren","#f4b94c","“要是接了镇上的活，你们以后就不来砸我门了？”"],
    ["冒险者团长","#ef665b","“先把水渠修明白再说。真能干活，公会第一个撤了这儿的探索委托。”"]
  ];
  function syncConfrontation() {
    const isConf = state.phase === "confrontation";
    confrontationModal.classList.toggle("open", isConf);
    const declineBtn=document.getElementById("btnDeclinePeace");
    declineBtn.style.display="none";
    if (!isConf) {document.getElementById("confrontationBody")?.querySelector("[data-reclaimed-dialogue],[data-peace-dialogue]")?.remove();document.getElementById("btnConfirmConfrontation").disabled=false;return;}

    const titleEl = document.getElementById("confrontationTitle");
    const bodyEl = document.getElementById("confrontationBody");
    const btnEl = document.getElementById("btnConfirmConfrontation");
    const line = (who, color, text) =>
      `<div style="width:100%;box-sizing:border-box;background:#141a2b;border-left:3px solid ${color};padding:8px 10px;border-radius:6px;"><b>${who}：</b>${text}</div>`;

    if(state.confrontationKind==="peace_delegation"){
      titleEl.textContent="大门外的对话";
      const dialogue=peaceDialogue;      const stage=Math.min(dialogue.length-1,state.peaceDialogueStage||0),last=stage===dialogue.length-1;
      declineBtn.style.display=last?"":"none";
      btnEl.textContent=last?"出去看看":"继续";btnEl.disabled=false;
      if(bodyEl.dataset.peaceStage===String(stage)&&bodyEl.querySelector("[data-peace-dialogue]"))return;
      bodyEl.dataset.peaceStage=String(stage);
      bodyEl.innerHTML='<div data-peace-dialogue><canvas id="peaceDialogueCanvas" width="520" height="245" style="display:block;width:100%;height:auto;background:#211b2b;border-radius:6px;"></canvas></div><div style="min-height:104px;display:flex;align-items:center;">'+(dialogue[stage][0]?line(...dialogue[stage]):'<div style="width:100%;box-sizing:border-box;color:var(--muted);padding:8px 10px">'+dialogue[stage][2]+'</div>')+'</div>';
      const castSpecs=[
        {id:"peace-escort-one",cls:"ranger",tier:"iron",gender:"female"},
        {id:"peace-escort-two",cls:"ranger",tier:"bronze",gender:"male",appearanceVariant:"B"},
        {id:"peace-captain",cls:"knight",tier:"silver",gender:"male",appearanceVariant:"A",speakerName:"冒险者团长"},
        {id:"peace-young",cls:"cleric",tier:"bronze",gender:"female",speakerName:"年轻冒险者"}
      ];
      const cr=window.CharacterRuntime;
      if(cr){for(const h of castSpecs){const a=cr.actor(h);if(a)cr.preload(a);}}
      const castReady=()=>{
        if(!cr)return true;
        return castSpecs.every(h=>{
          const a=cr.actor(h);if(!a)return true;
          const files=[a.reference?.file,a.clips?.walk?.sheet?a.sheets?.[a.clips.walk.sheet]?.file:null].filter(Boolean);
          return files.every(f=>{const im=cr.images.get(f);return cr.failures.has(f)||Boolean(im?.complete&&im.naturalWidth);});
        });
      };
      const generation=++royalDialogueRender,mountAt=performance.now();
      let start=mountAt;
      const paint=()=>{
        if(generation!==royalDialogueRender||state.phase!=="confrontation"||state.confrontationKind!=="peace_delegation"||(state.peaceDialogueStage||0)!==stage)return;
        const cv=document.getElementById("peaceDialogueCanvas");if(!cv)return;
        const now=performance.now();
        if(stage===0&&now-mountAt<1200&&!castReady())start=now;
        const ctx=cv.getContext("2d"),t=(now-start)/1000;
        const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
        ctx.fillStyle="#30283c";ctx.fillRect(0,0,520,245);
        ctx.fillStyle="#43384d";for(let row=0;row<5;row++)for(let c=-1;c<8;c++)ctx.fillRect(c*80+(row%2)*40+2,row*32+2,76,28);
        ctx.fillStyle="#1b1925";ctx.beginPath();ctx.roundRect(20,28,108,166,[52,52,0,0]);ctx.fill();ctx.strokeStyle="#786579";ctx.lineWidth=5;ctx.stroke();
        ctx.fillStyle="#514653";ctx.fillRect(0,194,520,51);ctx.strokeStyle="#766275";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,194);ctx.lineTo(520,194);ctx.stroke();
        const p=stage===0?smooth(t/1.45):1,youngStep=stage<6?0:stage===6?smooth(t/.85):1;
        const moving=stage===0&&t<1.45;
        const speaker=dialogue[stage][0],speakPulse=t<.65?Math.sin((t/.65)*Math.PI):0;
        const cast=[
          {...castSpecs[0],x:458+(1-p)*140,y:201,scale:.78},
          {...castSpecs[1],x:408+(1-p)*155,y:206,scale:.81},
          {...castSpecs[2],x:342+(1-p)*235,y:218,scale:.90},
          {...castSpecs[3],x:422+(1-p)*195-155*youngStep,y:223,scale:.85}
        ];
        const peekP=stage===0?smooth((t-1.25)/.85):1;
        const stepOut=stage===1?smooth(t/.85):1;
        const aldrenVisible=stage>0||peekP>0;
        const ax=stage===0?68+38*peekP:stage===1?106+42*stepOut:148;
        const ay=stage===0?204:stage===1?204+14*stepOut:218;
        const aScale=stage===0?.92:stage===1?.92+.08*stepOut:1;
        const aWalking=stage===1&&t<.85;
        const aPose=aWalking?"walk":"idle";
        const actors=[];
        for(const h of cast){
          const walking=moving||(h.id==="peace-young"&&stage===6&&t<.85);
          const facingRight=h.id==="peace-young"&&stage===10;
          const isSpeaking=!walking&&h.speakerName&&speaker===h.speakerName;
          const sheatheP=h.id==="peace-captain"&&stage===11&&t<.65?Math.sin((t/.65)*Math.PI):0;
          const lift=isSpeaking?-2.2*speakPulse:sheatheP*2.4;
          const lean=isSpeaking?(facingRight?.022:-.022)*speakPulse:sheatheP*.03;
          actors.push({y:h.y,draw:()=>{
            ctx.save();
            if(lift||lean){ctx.translate(h.x,h.y+lift);ctx.rotate(lean);}else{ctx.translate(h.x,h.y);}
            Sprites.drawAdventurer(ctx,0,0,h.scale,{...h,ko:false,hp:100,maxHp:100,presentationWalk:walking,characterMoving:walking,characterTravel:moving?235*p:155*youngStep},t,facingRight);
            if(sheatheP>.08){
              ctx.strokeStyle=`rgba(255,232,168,${.75*sheatheP})`;ctx.lineWidth=2;
              ctx.beginPath();ctx.arc(-8,-34,12,-Math.PI*.75,-Math.PI*.15);ctx.stroke();
            }
            ctx.restore();
          }});
        }
        if(aldrenVisible){
          const aSpeaking=stage>1&&speaker==="Aldren";
          const indignant=stage===3||stage===5;
          const aLift=aSpeaking?-(indignant?3.2:2.2)*speakPulse:0;
          const aLean=stage===0?.09*peekP:aSpeaking?(indignant?.035:.02)*speakPulse:0;
          const aAlpha=stage===0?Math.min(1,peekP*1.4):1;
          const aShadowAlpha=stage===0?aAlpha:1;
          const aProg=aWalking?(t/.64)%1:(t/1.1)%1;
          actors.push({y:ay,draw:()=>{
            if(aShadowAlpha>0){
              ctx.save();ctx.fillStyle=`rgba(10,8,15,${.34*aShadowAlpha})`;
              ctx.beginPath();ctx.ellipse(ax,ay+2,20*aScale,6.5*aScale,0,0,Math.PI*2);ctx.fill();ctx.restore();
            }
            ctx.save();
            ctx.globalAlpha*=aAlpha;
            ctx.translate(ax,ay+aLift);
            if(aLean)ctx.rotate(aLean);
            Sprites.drawDemonLordCharacter(ctx,0,0,aScale,t,aPose,"chill",{facing:1,direction:"right",actionProgress:aProg});
            ctx.restore();
            if(stage===0){
              ctx.save();
              ctx.beginPath();ctx.roundRect(20,28,108,166,[52,52,0,0]);ctx.clip();
              const grad=ctx.createLinearGradient(20,0,92,0);
              grad.addColorStop(0,"#1b1925");grad.addColorStop(.55,"rgba(27,25,37,0.85)");grad.addColorStop(1,"rgba(27,25,37,0)");
              ctx.fillStyle=grad;ctx.fillRect(20,28,72,166);
              ctx.restore();
            }
          }});
        }
        actors.sort((a,b)=>a.y-b.y);
        for(const actor of actors)actor.draw();
        requestAnimationFrame(paint);
      };requestAnimationFrame(paint);
    } else if (state.confrontationKind === "low_infamy_pardon") {
      titleEl.textContent = "寝室前的对峙";
      bodyEl.innerHTML = [
        line("冒险者领队", "#ef665b", "“总算堵到正主了！你的那些铁疙瘩把我弹回镇上两回，今天可得算个总账！”"),
        line("Aldren", "#f4b94c", "“先冲进来砸我家温泉的是你们。我一步门都没出，不就摇了几个家伙看门吗？”"),
        line("冒险者领队", "#ef665b", "“还嘴硬！” <span style='color:var(--muted);font-size:12px;'>（反手拽过年轻冒险者）</span> “瞧瞧这孩子，刚入行就被你家机关电麻了！”"),
        line("年轻冒险者", "#52d697", "“其实还好……回城符弹得挺快的。再说那些魔偶力气真大，拉去镇上修水渠肯定好使。”"),
        line("冒险者领队", "#ef665b", "“镇上哪敢用地下城的造物？再说他肯干吗？”"),
        line("Aldren", "#f4b94c", "“只要你们别再来拆我家，给钱就干。”")
      ].join("");
      btnEl.textContent = "……试一试吧";
    } else if(state.confrontationKind==="war_declaration"){
      titleEl.textContent="大门外的最后通牒";
      const stage=state.royalDialogueStage||0;
      if(bodyEl.dataset.royalStage===String(stage)&&bodyEl.querySelector('[data-reclaimed-dialogue]'))return;
      bodyEl.dataset.royalStage=String(stage);
      bodyEl.innerHTML='<div data-reclaimed-dialogue><canvas id="reclaimedDialoguePortrait" width="520" height="245" style="display:block;width:100%;height:auto;background:#211b2b;border-radius:6px;"></canvas></div><div style="min-height:48px">'+ (stage===0?line("讨伐团长","#ef665b","“Aldren！看看这个，眼熟吗？”"):stage===1?'':stage===2?line("Aldren","#f4b94c","“这是……我的魔偶？你怎么得到它的？把它还给我！”"):line("讨伐团长","#ef665b","“它可不属于你，王国在上面做了升级。”"))+'</div>';
      btnEl.textContent=stage===3?'开战':'继续';btnEl.disabled=stage===1;
      royalDialogueStart=performance.now();const generation=++royalDialogueRender;
      const paint=()=>{
        if(generation!==royalDialogueRender)return;
        if(state.phase!=='confrontation'||state.confrontationKind!=='war_declaration'||(state.royalDialogueStage||0)!==stage)return;
        const cv=document.getElementById('reclaimedDialoguePortrait'),q=state.heroes.find(h=>h.reclaimedGolem)?.reclaimedGolem;
        if(!cv||!q)return;
        const ctx=cv.getContext('2d'),t=(performance.now()-royalDialogueStart)/1000;
        ctx.clearRect(0,0,520,245);ctx.fillStyle='#30283c';ctx.fillRect(0,0,520,245);
        ctx.fillStyle='#43384d';for(let row=0;row<5;row++)for(let c=-1;c<8;c++){ctx.fillRect(c*80+(row%2)*40+2,row*32+2,76,28);}
        ctx.fillStyle='#514653';ctx.fillRect(0,191,520,54);ctx.strokeStyle='#766275';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,191);ctx.lineTo(520,191);ctx.stroke();
        const captain=state.heroes.find(h=>h.royalCommander)||state.heroes.find(h=>h.cls==='knight')||state.heroes[0];
        // Cast the escorts from the real final-wave roster, never invent extra combatants.
        const escortPool=state.heroes.filter(h=>h!==captain&&!h.reclaimedGolem);
        const left=escortPool.find(h=>h.cls==='knight'||h.cls==='breaker')||escortPool[0];
        const right=escortPool.find(h=>h!==left&&['ranger','mage','cleric'].includes(h.cls))||escortPool.find(h=>h!==left);
        const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
        const progress=(start,duration)=>stage===0?0:stage===1?smooth((t-start)/duration):1;
        const stepping=(start,duration)=>stage===1&&t>=start&&t<start+duration;
        const shown=stage>0,advance=progress(.78,1.85),clearing=progress(.08,.70);
        const cast=[
          {h:left,x:115-67*clearing,y:193,scale:1.03,dir:-1,travel:67*clearing,walking:stepping(.08,.70)},
          {h:right,x:355+105*progress(.16,.62),y:191,scale:1.03,dir:1,travel:105*progress(.16,.62),walking:stepping(.16,.62)},
          {h:captain,x:221-100*progress(.12,.65),y:222,scale:1.18,dir:-1,travel:100*progress(.12,.65),walking:stepping(.12,.65)}
        ];
        // Two depth lanes: escorts clear the foreground, then the construct rolls/walks in.
        for(const c of cast){if(!c.h)continue;const golemX=stage===1?665-370*advance:295;const facing=c.walking?c.dir>0:c.h===captain?(stage===1||stage===2):stage===0?c.x<260:c.x<golemX;Sprites.drawAdventurer(ctx,c.x,c.y,c.scale,{...c.h,hp:c.h.maxHp||100,ko:false,presentationWalk:c.walking,characterMoving:c.walking,characterTravel:c.travel,characterAction:null,meleeSwing:null,hitFlash:0},t,facing);}
        if(shown&&(stage>1||t>=.78)){
          const m=royalGolemModel(q,{facing:-1}),meta=Sim.computeMonsterMeta(m.headId,m.bodyId,m.legId),scale=Math.min(1.20,164/Sprites.getModularHeadHeight(m));
          const x=stage===1?665-370*advance:295;
          Sprites.drawModularMonster(ctx,x,224,scale,m,t,meta.stability,{time:t,locomotion:{speed:stepping(.78,1.85)?70:0,travel:370*advance,dirX:-1}});
        }
        if(stage===1&&t>=3.10)btnEl.disabled=false;
        requestAnimationFrame(paint);
      };requestAnimationFrame(paint);
    } else {
      titleEl.textContent = "寝室前的对峙";
      bodyEl.innerHTML = [
        line("讨伐团长", "#ef665b", "“外头商队和货栈的事，是你派魔偶干的吧？公会和王室这次是动真格的了。”"),
        line("Aldren", "#f4b94c", "“先摸进我家抢钱的是你们。我不出去抢点回来，早被你们搬空了。”"),
        line("讨伐团长", "#ef665b", "“账算不清了。既然你打算当真魔王，今天就按魔王的规矩办。”"),
        line("Aldren", "#f4b94c", "“行，那就打。”")
      ].join("");
      btnEl.textContent = "开战";
    }
  }

  function syncTraps() {
    const el = document.getElementById("trapList");
    if (!el) return;
    const powerUsed = Sim.getPowerUsed(state);
    const powerMax = Sim.getPowerMax(state);
    const canBuild = ["prep", "intermission"].includes(state.phase);
    const key=JSON.stringify([state.homeLevel,Sim.homeCampaignLevel(state),state.unlockedTraps,mode,pendingTrapId,powerUsed,powerMax,canBuild,state.gold,state.recoveredConstruction]);
    if(el.dataset.key===key)return;
    el.dataset.key=key;el.replaceChildren();
    for (const tr of Sim.TRAPS) {
      if(tr.id==="t_boulder")continue;
      const unlocked = (state.unlockedTraps || []).includes(tr.id);
      if(state.homeLevel&&!unlocked)continue;
       const isPicking = mode === "place_trap" && pendingTrapId === tr.id;
      const tPow = tr.power ?? 1;
      const stock=Sim.constructionStock(state,tr.id);
      const powerFull = !["t_spikes","t_trapdoor"].includes(tr.id)&&powerUsed + tPow > powerMax;
      const card = document.createElement("div");
      card.className = "trap-mini-card" + (isPicking ? " selected" : "");
      card.title = ({t_spikes:"可安装在翻板坑底。",t_shock:"持续电伤与麻痹；手动接通时短暂强电失能，同一目标4秒内不可重复电控。",t_mimic:"伪装宝箱并伏击敌人。",t_trapdoor:"普通坠落15%；熔岩持续灼烧；坑底尖刺额外25%。",t_lava_pit:"使目标坠入熔岩。"})[tr.id]||tr.name;
      card.innerHTML = `<b>${tr.name} <small style="color:#8ad4ff">${tPow?`-${tPow}电力`:""}</small></b><small style="display:block;color:#eacb8f;">${stock?`库存 ${stock} · 免费放置`:`自行建造 · ${tr.cost}金/套`}</small>`;
      const btn = document.createElement("button");
      if (!unlocked) {
        btn.textContent = state.homeLevel ? (Sim.homeCampaignLevel(state)<tr.unlockStage?
          `第${tr.unlockStage}关设计图上架`:"请到关间商店购图") : `第${tr.unlockStage}关解锁`;
        btn.disabled = true;
      } else if (!canBuild) {
        btn.textContent = "迎敌中无法施工";
        btn.disabled = true;
      } else if (isPicking) {
        btn.textContent = "放置中(Esc)";
        btn.className = "active-mode";
        btn.addEventListener("click", () => { mode = "normal"; syncUI(); });
      } else {
        btn.textContent = powerFull ? "供电不足" : stock?"放置 · 免费":`建造 · ${tr.cost}金`;
        btn.disabled = state.gold < Sim.constructionCost(state,tr.id,tr.cost) || powerFull;
        btn.addEventListener("click", () => {
          selectedUnit=null;Board?.clearSelection();boardMouseMode=null;
          pendingTrapId = tr.id;
          mode = "place_trap";
          syncUI();
        });
      }
      card.appendChild(btn);
      el.appendChild(card);
    }
  }


  const MERCHANT_PORTRAITS = {
    idle: "assets/shop-icons/merchant-portrait-v2.webp",
    chuckle: "assets/shop-icons/merchant-portrait-chuckle.webp",
    coins: "assets/shop-icons/merchant-portrait-coins.webp",
    scroll: "assets/shop-icons/merchant-portrait-scroll.webp"
  };
  let merchantPoseTimer = 0, merchantPoseCycle = 0;
  function setMerchantPose(pose = "idle", revertMs = 0) {
    const img = document.querySelector("#demonMerchantPanel .merchant-portrait");
    if (!img) return;
    const src = MERCHANT_PORTRAITS[pose] || MERCHANT_PORTRAITS.idle;
    if (img.getAttribute("src") !== src) img.setAttribute("src", src);
    clearTimeout(merchantPoseTimer);
    if (revertMs > 0 && pose !== "idle") {
      merchantPoseTimer = setTimeout(() => {
        if (img.getAttribute("src") !== MERCHANT_PORTRAITS.idle) img.setAttribute("src", MERCHANT_PORTRAITS.idle);
      }, revertMs);
    }
  }
  document.querySelector("#demonMerchantPanel .merchant-portrait-panel")?.addEventListener("click", () => {
    const order = ["chuckle", "coins", "scroll", "idle"];
    const next = order[merchantPoseCycle++ % order.length];
    setMerchantPose(next, next === "idle" ? 0 : 2800);
  });

  function syncMerchantMaterials(){
    for(const row of document.querySelectorAll("[data-material-sale],[data-material-buy]")){
      const buying=Boolean(row.dataset.materialBuy),kind=row.dataset.materialBuy||row.dataset.materialSale;
      const stock=Math.max(0,state.bricks||0),price=(buying?Sim.HOME_MATERIAL_BUY_PRICE:Sim.HOME_MATERIAL_SALE_PRICE)[kind];
      const limit=buying?Math.min(Math.floor(Math.max(0,state.gold)/price),Number.MAX_SAFE_INTEGER-stock):stock;
      const input=row.querySelector("input"),maxButton=row.querySelector("[data-material-max]"),action=row.querySelector("[data-material-sell],[data-material-purchase]");
      const blocked=state.phase!=="intermission"||state.raid?.status==="running"||limit===0;
      const stockLabel=row.querySelector("[data-material-stock]");if(stockLabel)stockLabel.textContent=`×${stock}`;
      input.max=String(limit);input.disabled=blocked;maxButton.disabled=blocked;
      if(Number(input.value)>limit&&limit>0&&document.activeElement!==input)input.value=String(limit);
      if(!limit&&document.activeElement!==input)input.value="0";
      if(limit&&input.value==="0"&&document.activeElement!==input)input.value="1";
      const n=Number(input.value),valid=Number.isSafeInteger(n)&&n>0&&n<=limit;
      action.disabled=blocked||!valid;
      action.textContent=buying?(valid?tr(`购买 · ${n*price}金`,`Buy · ${n*price}g`):tr("购买","Buy")):(valid?tr(`出售 · +${n*price}金`,`Sell · +${n*price}g`):tr("出售","Sell"));
      input.oninput=syncMerchantMaterials;
      maxButton.onclick=()=>{input.value=String(limit);syncMerchantMaterials();};
      action.onclick=()=>{
        const result=buying?Sim.buyHomeMaterial(state,kind,Number(input.value)):Sim.sellHomeMaterial(state,kind,Number(input.value));
        showToast(result.ok?(buying?tr(`购买成功 · +${result.count}建材`,`Purchased · +${result.count} materials`):tr(`出售成功 · +${result.goldGained}金`,`Sold · +${result.goldGained}g`)):result.reason,!result.ok);
        if(result.ok){setMerchantPose("coins",2400);saveProgress(buying?"购买建材":"出售建材");}
        syncUI();
      };
    }
  }
  function syncDemonMerchant() {
    const list = document.getElementById("demonMerchantList");
    if (!list) return;
    syncMerchantMaterials();
    const offers = Sim.getDemonMerchantOffers(state);
    const refresh=document.getElementById("btnMerchantRefresh");
    if(refresh){
      refresh.disabled=state.gold<Sim.MERCHANT_REFRESH_COST;
      refresh.title=refresh.disabled?"刷新需要50金币":`支付50金币，换上${Sim.MERCHANT_OFFER_COUNT}件新商品`;
      refresh.onclick=()=>{
        const res=Sim.refreshDemonMerchant(state);
        showToast(res.ok?"花费50金币，商人已换货":res.reason,!res.ok);
        if(res.ok){setMerchantPose("scroll",2400);saveProgress("魔族商人刷新");}
        syncUI();
      };
    }
    const signature = `${Sim.homeCampaignLevel(state)}:${state.gold}:${offers.map(o => `${o.id}/${o.remaining}/${o.owned}`).join("|")}`;
    if (list.dataset.signature === signature) return; // Keep purchase buttons stable under frequent HUD refreshes.
    list.dataset.signature = signature;
    list.replaceChildren();
    for (const offer of offers) {
      const card = document.createElement("div");
      card.className = "merchant-item";
      const icon=document.createElement("div");icon.className="merchant-icon";
      icon.dataset.product=offer.productId;
      if(offer.kind==="wing"){
        // Use the very same rotor rendering as the assembly and reel UI.
        const c=document.createElement("canvas");c.width=c.height=256;
        Sprites.drawPartIcon(c.getContext("2d"),"wing",offer.wingId,128,146,1.8,0);
        c.setAttribute("aria-hidden","true");icon.append(c);
      }else{
        const img=document.createElement("img");
        img.src=offer.kind==="amp"?"assets/equipment-v5/"+offer.ampId+".png":"assets/shop-icons/"+offer.productId+".svg?v=2";
        img.alt="";img.width=96;img.height=96;icon.append(img);
      }
      if(offer.kind==="amp")card.style.borderLeft="3px solid "+(ampRarityColors[offer.rarity]||"#bbb");
      const title = document.createElement("strong");
      title.textContent = offer.name.replace(/^[^\p{L}\p{N}]+\s*/u,"");
      const desc = document.createElement("small");
      desc.textContent = offer.desc;
      card.title = `${title.textContent}\n${offer.desc}`;
      const button = document.createElement("button");
      const soldOut = offer.remaining <= 0;
      button.textContent = soldOut ? "已售空 · 刷新补货" : `购买 · ${offer.price} 金${offer.stock > 1 ? `（余${offer.remaining}）` : ""}`;
      button.disabled = soldOut || state.gold < offer.price;
      button.title = !soldOut && state.gold < offer.price ? `还差 ${offer.price - state.gold} 金` : offer.desc;
      button.addEventListener("click", () => {
        const res = Sim.buyFromDemonMerchant(state, offer.id);
        showToast(res.ok ? `已购买：${res.name}` : res.reason, !res.ok);
        if (res.ok) {
          setMerchantPose(offer.kind === "blueprint" ? "scroll" : "chuckle", 2400);
          saveProgress("魔族商人购买");
        }
        syncUI();
      });
      const info=document.createElement("div");info.className="merchant-copy";info.append(title,desc);
      const product=document.createElement("div");product.className="merchant-product";product.append(icon,info);
      card.append(product,button);
      list.appendChild(card);
    }
  }

  // A selection forecast is cached and spread over UI frames. It is not
  // a pre-roll of the real raid; changing selection never changes real RNG.
  let raidRiskKey="",raidRiskJob=null;
  const raidRiskCache=new Map();
  let selectedRaidTactic = "balanced", raidFocusPickMode = false, raidHoverTargetId = null;
  function setRaidFocusPickMode(on) {
    raidFocusPickMode = !!on;
    if (!raidFocusPickMode) raidHoverTargetId = null;
    document.getElementById("raidCanvas")?.classList.toggle("raid-targeting", raidFocusPickMode);
  }
  function raidCombatCommandsAvailable(){
    const r=state.raid;
    if(state.phase!=="intermission"||!r?.groupRaid||r.status!=="running")return false;
    const frames=r.outcome?.frames||[],last=frames.at(-1)?.t||0;
    const q=Math.min(1,Math.max(0,(r.t||0)/Math.max(.001,r.outcome?.duration||1)))*last;
    // The raid is a journal-driven simulation: the travel phase can already
    // contain ranged contact. Reveal only once real combat has started.
    return (r.outcome?.events||[]).some(e=>e.t<=q&&["aim","attack","guardAttack","guardDamage","gateAttack","breathStart","ballistaAim","ballistaFire"].includes(e.type))||frames.some(f=>f.t<=q&&(f.phase==="fight"||f.phase==="gate"||f.actors?.some(a=>a.action==="fight"||a.action==="gate")));
  }
  function syncRaidTacticButtons() {
    const runningRaid=raidCombatCommandsAvailable();
    const bar=document.getElementById("raidTacticBar");
    if(bar.hidden===runningRaid)bar.hidden=!runningRaid;
    if(!runningRaid&&raidFocusPickMode)setRaidFocusPickMode(false);
    const active = runningRaid ? (state.raid.tactic || "balanced") : selectedRaidTactic;
    document.querySelectorAll("#raidTacticBar [data-raid-tactic]").forEach(btn => {
      const cmd = btn.dataset.raidTactic;
      btn.classList.toggle("active", cmd === active);
      if (cmd === "retreat") {
        btn.disabled = !runningRaid || active === "retreat";
      } else {
        btn.disabled = !runningRaid || active === "retreat";
      }
    });
  }
  function updateRaidRisk(living,dispatchBusy,ap){
    const panel=document.getElementById("raidRisk"),status=document.getElementById("raidRiskStatus");
    if(!panel||!status)return;
    const team=[...selectedRaidMonsterIds].map(id=>living.find(m=>m.id===id)).filter(m=>m&&!m.awayOnRaid&&!m.ceilingRailId&&m.legHp>0);
    panel.hidden=dispatchBusy||!team.length||ap<1;
    if(panel.hidden){raidRiskKey="";raidRiskJob=null;return;}
    const teamSig=team.map(m=>[
      m.id,m.headId,m.bodyId,m.legId,m.wingId,m.headHp,m.bodyHp,m.legHp,m.wingHp,m.maxHeadHp,m.maxBodyHp,m.maxLegHp,m.maxWingHp,m.shield,m.level,m.weapon,m.ampSlots,m.cargo,m.flightState,m.frenzyTimer,m.nativeKind,m.slimeRegenCarry,m.carriedPart
    ]);
    const keyFor=tid=>JSON.stringify([tid,selectedRaidTactic,Sim.raidGuardCount(state,tid),state.raidWins?.treasury||0,teamSig]);
    const key=keyFor(selectedRaidTargetId);
    function paint(r){
      const fullTip=`成功机会：${r.successLabel} · 损失风险：${r.lossLabel}`;
      status.title=fullTip;
      status.innerHTML=`<span class="risk-badge win">胜率：${r.successLabel}</span><span class="risk-badge loss">${r.lossLabel}</span>`;
      status.className="raid-risk-status"+(r.lossTone==="danger"||r.successLabel==="很低"?" risk-danger":r.lossTone==="caution"||r.successLabel==="低"?" risk-caution":r.successLabel==="高"?" risk-good":"");
    }
    function prewarmOthers(activeKey){
      const others=Sim.RAID_TARGETS.map(t=>t.id).filter(id=>id!==selectedRaidTargetId&&!raidRiskCache.has(keyFor(id)));
      if(!others.length)return;
      let idx=0,warmJob=null,warmKey="";
      function warmStep(){
        if(raidRiskKey!==activeKey||state.phase!=="intermission"||state.raid?.status==="running"||Sim.getExpeditionAP(state)<1)return;
        if(!warmJob){
          while(idx<others.length&&raidRiskCache.has(keyFor(others[idx])))idx++;
          if(idx>=others.length)return;
          const tid=others[idx++];warmKey=keyFor(tid);
          warmJob=Sim.createRaidRiskEstimator(state,tid,team,32,{tactic:selectedRaidTactic});
          if(!warmJob){setTimeout(warmStep,0);return;}
        }
        const t0=performance.now();
        do{warmJob.step();}while(warmJob.done<warmJob.total&&performance.now()-t0<8);
        if(warmJob.done>=warmJob.total){
          raidRiskCache.set(warmKey,warmJob.result());
          if(raidRiskCache.size>24)raidRiskCache.delete(raidRiskCache.keys().next().value);
          warmJob=null;
        }
        setTimeout(warmStep,0);
      }
      setTimeout(warmStep,16);
    }
    if(key===raidRiskKey){
      const cached=raidRiskCache.get(key);if(cached)paint(cached);
      return;
    }
    raidRiskKey=key;raidRiskJob=null;
    const cached=raidRiskCache.get(key);
    if(cached){paint(cached);prewarmOthers(key);return;}
    const job=Sim.createRaidRiskEstimator(state,selectedRaidTargetId,team,32,{tactic:selectedRaidTactic});
    if(!job)return;raidRiskJob=job;
    // Run an immediate 14ms burst so most forecasts finish synchronously in one frame!
    const t0=performance.now();
    do{job.step();}while(job.done<job.total&&performance.now()-t0<14);
    if(job.done>=job.total){
      const result=job.result();raidRiskCache.set(key,result);
      if(raidRiskCache.size>24)raidRiskCache.delete(raidRiskCache.keys().next().value);
      paint(result);prewarmOthers(key);return;
    }
    if(job.done>=8)paint(job.result());
    else{status.className="raid-risk-status";status.textContent="正在评估劫掠风险…";}
    function chunk(){
      if(raidRiskJob!==job||raidRiskKey!==key||state.phase!=="intermission"||state.raid?.status==="running"||Sim.getExpeditionAP(state)<1)return;
      const start=performance.now();
      do{job.step();}while(job.done<job.total&&performance.now()-start<14);
      if(job.done<job.total){
        if(job.done>=8)paint(job.result());
        setTimeout(chunk,0);return;
      }
      const result=job.result();raidRiskCache.set(key,result);
      if(raidRiskCache.size>24)raidRiskCache.delete(raidRiskCache.keys().next().value);
      if(raidRiskJob===job&&raidRiskKey===key){paint(result);prewarmOthers(key);}
    }
    setTimeout(chunk,0);
  }

  function stagePartChoiceDue(){
    const pc=state.pendingPartChoice;
    return !!(state.homeLevel&&!state.labId&&!trapTestMode&&state.phase==="prep"&&pc&&!pc.claimed&&pc.options?.length);
  }
  function paintStagePartIcon(canvas,opt){
    // Render the existing modular sprite onto a transparent surface, crop its
    // actual bounds, then fit the entire part inside the reward illustration.
    const tmp=document.createElement("canvas");tmp.width=tmp.height=400;
    const c=tmp.getContext("2d",{willReadFrequently:true});
    Sprites.drawPartIcon(c,opt.kind||({heads:"head",bodies:"body",legs:"leg"}[opt.slot]),opt.id,200,200,1.5,0);
    const px=c.getImageData(0,0,400,400).data;
    let x0=400,y0=400,x1=-1,y1=-1;
    for(let y=0;y<400;y++)for(let x=0;x<400;x++)if(px[(y*400+x)*4+3]>12){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
    const g=canvas.getContext("2d");g.clearRect(0,0,canvas.width,canvas.height);
    if(x1<x0)return;
    const w=x1-x0+1,h=y1-y0+1,scale=Math.min((canvas.width-24)/w,(canvas.height-24)/h,1.5);
    g.drawImage(tmp,x0,y0,w,h,(canvas.width-w*scale)/2,(canvas.height-h*scale)/2,w*scale,h*scale);
  }
  function syncStagePartChoice(){
    const modal=document.getElementById("stagePartChoiceModal"),grid=document.getElementById("stagePartChoiceGrid");
    const show=stagePartChoiceDue()&&!document.getElementById("startupLanguage").classList.contains("open")&&!introOverlay.classList.contains("open");
    const wasOpen=modal.classList.contains("open");
    modal.classList.toggle("open",show);
    if(!show){grid.dataset.sig="";return;}
    if(!wasOpen)keysDown.clear();
    const pc=state.pendingPartChoice;
    const sig=JSON.stringify([pc.level,pc.options]);
    if(grid.dataset.sig===sig)return;
    grid.dataset.sig=sig;grid.replaceChildren();
    pc.options.forEach((opt,idx)=>{
      const def=opt.slot==="heads"?Sim.getHead(opt.id):opt.slot==="bodies"?Sim.getBody(opt.id):Sim.getLeg(opt.id);
      const card=document.createElement("button");card.type="button";card.className="part-choice-card";
      const top=document.createElement("div");top.className="part-choice-top";
      const slot=document.createElement("span");slot.className="part-choice-slot";slot.textContent=opt.slotLabel||({heads:"头部",bodies:"躯干",legs:"腿部"}[opt.slot]);top.append(slot);
      const art=document.createElement("canvas");art.width=240;art.height=144;art.className="stage-reward-art";art.setAttribute("aria-hidden","true");
      const name=document.createElement("strong");name.className="part-choice-name";name.textContent=def.name||opt.name;
      const stats=document.createElement("div");stats.className="stage-reward-stats";
      const stat=(label,value)=>{const row=document.createElement("span"),caption=document.createElement("span");caption.textContent=label;row.append(caption,document.createTextNode(" "+value));stats.append(row);};
      stat("耐久",def.hp);
      if(opt.slot==="bodies")stat("重量",def.weight);
      if(opt.slot==="legs")stat("承重",def.support);
      const desc=document.createElement("div");desc.className="part-choice-role";desc.textContent=def.desc||opt.role||"";
      if(opt.id==="janus")desc.title=Sim.getPartPlayerNote("head",opt.id);
      const choose=document.createElement("span");choose.className="stage-reward-select";choose.textContent="领取部件";
      card.append(top,art,name,stats,desc,choose);
      card.onclick=()=>{
        if(!stagePartChoiceDue()||state.pendingPartChoice!==pc)return;
        const res=Sim.claimStagePartChoice(state,idx);
        if(res.ok){showToast("🎁 已将【"+res.chosen.name+"】收入库存");saveProgress("领取关间部件");syncUI();}
      };
      grid.append(card);paintStagePartIcon(art,opt);
    });
    if(!wasOpen)grid.querySelector("button")?.focus({preventScroll:true});
  }
  function syncIntermission() {
    const isInterm = state.phase === "intermission";
    intermModal.classList.toggle("open", isInterm);
    document.body.classList.toggle("intermission-open", isInterm);
    if (isInterm && !wasIntermission) {
      intermMonPage = 0;
      setIntermView("dispatch");
    }
    wasIntermission = isInterm;
    if (!isInterm) {raidRiskKey="";raidRiskJob=null;raidRosterRenderKey="";raidTargetRenderKey="";return;}
    syncIntermissionRepairAll();
    syncDemonMerchant();

    document.getElementById("intermGold").innerHTML = `<i class="interm-ico ico-gold" aria-hidden="true"></i><b>${state.gold}</b>`;
    const ap=Sim.getExpeditionAP(state),dispatchBusy=state.raid?.status==="running",dispatchLocked=dispatchBusy||ap===0;
    const apChip=document.getElementById("intermDispatchStatus");
    apChip.textContent=dispatchBusy?"派遣中":ap===0?"本次派遣已完成":"本关可派遣一次";
    apChip.classList.toggle("ap-exhausted",ap===0&&!dispatchBusy);
    const matEl=document.getElementById("intermMaterials");
    matEl.innerHTML=`<i class="interm-ico ico-bricks" aria-hidden="true"></i><b>${state.bricks||0}</b>`;
    matEl.title="建材";
    const infamyEl = document.getElementById("intermInfamy");
    if (infamyEl) {
      const inf = state.infamy || 0;
      infamyEl.innerHTML = `<i class="interm-ico ico-infamy" aria-hidden="true"></i><span>恶名</span><b>${inf}</b>`;
      infamyEl.classList.toggle("infamy-hot", inf >= 3);
    }
    const nextStage = Sim.homeCampaignLevel(state);
    const clearedStage = nextStage-1;
    document.getElementById("intermDispatchTutorial").hidden=tutorialsDisabled||dispatchTutorialAcknowledged;
    const newOffers=Sim.getDemonMerchantOffers(state).filter(o=>o.minLevel===nextStage && !o.owned && o.remaining>0);
    const shopBadge = document.getElementById("intermShopBadge");
    if (shopBadge) shopBadge.hidden = intermView === "shop" || newOffers.length === 0;
    document.getElementById("intermTitle").textContent = `第 ${clearedStage} 关胜利`;
    syncReturnHomeButton();

    const monList = document.getElementById("intermMonsterList");
    const living = state.monsters.filter(m => m.bodyHp > 0);
    const eligible=living.filter(m=>!m.awayOnRaid&&m.legHp>0);
    if(raidSelectionState!==state){raidSelectionState=state;raidRosterRenderKey="";raidTargetRenderKey="";selectedRaidMonsterIds.clear();if(eligible[0])selectedRaidMonsterIds.add(eligible[0].id);}
    for(const id of selectedRaidMonsterIds)if(!living.some(m=>m.id===id&&m.legHp>0&&(dispatchBusy||!m.awayOnRaid)))selectedRaidMonsterIds.delete(id);
    const toggleRaid=m=>{if(dispatchLocked||m.awayOnRaid||m.legHp<=0)return;selectedRaidMonsterId=m.id;if(selectedRaidMonsterIds.has(m.id))selectedRaidMonsterIds.delete(m.id);else selectedRaidMonsterIds.add(m.id);syncIntermission();};
    const selectAll=document.getElementById("raidSelectAll"),clearSelection=document.getElementById("raidClearSelection");
    selectAll.disabled=dispatchLocked||!eligible.some(m=>!selectedRaidMonsterIds.has(m.id));
    selectAll.onclick=()=>{if(dispatchLocked)return;eligible.forEach(m=>selectedRaidMonsterIds.add(m.id));syncIntermission();};
    clearSelection.disabled=dispatchLocked||!selectedRaidMonsterIds.size;
    clearSelection.onclick=()=>{if(dispatchLocked)return;selectedRaidMonsterIds.clear();syncIntermission();};
    if (!living.some(m => m.id === selectedRaidMonsterId)) {
      selectedRaidMonsterId = living[0] ? living[0].id : null;
    }
    document.getElementById("raidSelectedCount").textContent=selectedRaidMonsterIds.size+"/"+eligible.length;
    const pageSize = 3;
    const totalPages = Math.max(1, Math.ceil(living.length / pageSize));
    intermMonPage = Math.max(0, Math.min(intermMonPage, totalPages - 1));
    const pager = document.getElementById("intermMonsterPager");
    if (pager) {
      pager.hidden = totalPages <= 1;
      const lbl = document.getElementById("intermMonPageLabel");
      if (lbl) lbl.textContent = `${intermMonPage + 1}/${totalPages}`;
      const prevBtn = document.getElementById("btnIntermMonPrev");
      const nextBtn = document.getElementById("btnIntermMonNext");
      if (prevBtn) prevBtn.disabled = intermMonPage <= 0;
      if (nextBtn) nextBtn.disabled = intermMonPage >= totalPages - 1;
    }
    // Keep the actual controls mounted during periodic HUD refreshes.
    const slice = living.slice(intermMonPage * pageSize, (intermMonPage + 1) * pageSize);
    const rosterKey=JSON.stringify([intermMonPage,dispatchBusy,dispatchLocked,slice.map(m=>[Sim.getHomeMonsterRepairQuote(state,m),m.id,m.headId,m.bodyId,m.legId,m.wingId,m.headHp,m.maxHeadHp,m.bodyHp,m.maxBodyHp,m.legHp,m.maxLegHp,m.wingHp,m.maxWingHp,m.awayOnRaid,m.ampSlots,m.weapon,m.cargo,Sim.raidProfile(m).air,Sim.raidProfile(m).ranged,Sim.raidProfile(m).meta.stability,selectedRaidMonsterIds.has(m.id)])]);
    if(raidRosterRenderKey!==rosterKey){
    raidRosterRenderKey=rosterKey;monList.replaceChildren();
    if (living.length === 0) {
      monList.innerHTML = `<div style="font-size:12.5px;color:var(--muted);padding:10px 4px;">暂无可出征魔偶，可先回家拼装。</div>`;
    } else {
      for (const m of slice) {
        const sel = selectedRaidMonsterIds.has(m.id);
        const card = document.createElement("div");
        card.className = "interm-mon-card" + (sel ? " selected" : "");
        const info = document.createElement("div");
        info.className = "interm-mon-info";
        const rp=Sim.raidProfile(m);
        const hpPct=Math.max(0,Math.min(100,Math.round(100*m.bodyHp/Math.max(1,m.maxBodyHp))));
        const hpClass=hpPct<=35?"low":hpPct<100?"mid":"full";
        info.innerHTML = `<div class="interm-mon-row"><b>${Sim.getBody(m.bodyId).name}</b><span class="interm-mon-tags"><span class="mon-tag">${rp.air?"飞行":"地面"}</span><span class="mon-tag">${rp.ranged?"远程":"近战"}</span>${rp.meta.stability==="overload"?'<span class="mon-tag warn">超重</span>':""}<span class="mon-hp ${hpClass}" title="HP ${m.bodyHp}/${m.maxBodyHp}">${m.bodyHp}/${m.maxBodyHp}</span></span></div>`;
        const btns = document.createElement("div");
        btns.className = "interm-mon-btns";
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mon-pick-btn" + (sel ? " is-selected" : "");
        b.textContent = m.awayOnRaid ? "出征中" : (sel ? "✓" : "");
        b.setAttribute("aria-pressed",String(sel));
        b.setAttribute("aria-label",m.awayOnRaid?"出征中":sel?"取消选择":"选择");
        b.title=m.awayOnRaid?"出征中":sel?"取消选择":"选择";
        b.disabled = dispatchLocked||m.legHp<=0||m.awayOnRaid;
        b.addEventListener("click", (e) => { e.stopPropagation(); toggleRaid(m); });
        btns.appendChild(b);
        const repair=Sim.getHomeMonsterRepairQuote(state,m);
        if (repair.damaged) {
          const heal=document.createElement("button");
          heal.type = "button";
          heal.className="interm-mon-repair";
          heal.textContent=monsterRepairLabel(repair);
          heal.disabled=!repair.ok||dispatchBusy;
          heal.title=repair.reason||"修满各部件耐久";
          heal.addEventListener("click",(e)=>{
            e.stopPropagation();
            const result=Sim.repairHomeMonster(state,m.id);
            if(!result.ok)showToast(result.reason,true);
            else {showToast(`已修满各部件 · ${result.cost}金`);saveProgress("关间修复魔偶");}
            syncIntermission();
          });
          btns.appendChild(heal);
        }
        card.addEventListener("click", () => {
          toggleRaid(m);
        });
        card.append(info, btns);
        monList.appendChild(card);
      }
    }

    }
    const tgtList = document.getElementById("intermTargetList");
    const targetKey=JSON.stringify([dispatchLocked,selectedRaidTargetId,state.infamy,Sim.RAID_TARGETS.map(t=>[t.id,Sim.raidGuardCount(state,t.id)])]);
    if(raidTargetRenderKey!==targetKey){
    raidTargetRenderKey=targetKey;tgtList.replaceChildren();
    for (const t of Sim.RAID_TARGETS) {
      const sel = t.id === selectedRaidTargetId;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "interm-target-card" + (sel ? " selected" : "");
      card.disabled = dispatchLocked;
      card.setAttribute("aria-pressed",String(sel));
      const guards=Sim.raidGuardCount(state,t.id);
      const spec=t.id==="treasury"?"重弩塔":t.id==="outpost"?"雇佣兵":"";
      card.title=`${t.name} · 守军 ${guards}人${spec?" · "+spec:""} · 恶名 +${t.infamy}`;
      card.innerHTML = `<span class="interm-target-head"><b>${t.name}</b><span class="interm-target-reward"><i class="interm-ico ico-gold sm" aria-hidden="true"></i><span>${t.baseGold}</span></span></span><span class="interm-target-meta"><span class="target-stat" title="守军 ${guards}人"><i class="interm-ico ico-defenders sm" aria-hidden="true"></i><span>${guards}</span></span>${spec?`<span class="target-spec">${spec}</span>`:""}<span class="interm-target-infamy" title="${state.infamy===0?"敌军将追击 Aldren":"恶名 +"+t.infamy}"><i class="interm-ico ico-infamy sm" aria-hidden="true"></i>+${t.infamy}</span></span>`;
      card.addEventListener("click", () => { selectedRaidTargetId = t.id; syncIntermission(); });
      tgtList.appendChild(card);
    }

    }
    const startRaidBtn = document.getElementById("btnStartRaid");
    startRaidBtn.disabled=!selectedRaidMonsterIds.size||dispatchBusy||ap<1;
    const target=Sim.RAID_TARGETS.find(t=>t.id===selectedRaidTargetId)||Sim.RAID_TARGETS[0];
    startRaidBtn.innerHTML=`<i class="interm-ico ico-raid btn-ico" aria-hidden="true"></i><span>${selectedRaidMonsterIds.size}只出征 · ${target.name}</span>`;
    updateRaidRisk(living,dispatchBusy,ap);
    const gatherTeam=living.filter(m=>selectedRaidMonsterIds.has(m.id)&&!m.awayOnRaid&&m.legHp>0),gatherLabel=document.getElementById("gatherEstimate");
    if(gatherLabel){
      let materials="—",gold="—",gems="—",detail="";
      if(gatherTeam.length){
        const lo=Sim.previewGather(gatherTeam,()=>1),hi=Sim.previewGather(gatherTeam,()=>0),gem=hi.ores.find(o=>o.id==="gem"),normalHigh=hi.gold-(gem?gem.price*gem.count:0);
        materials=String(lo.stone+lo.wood);gold=lo.gold===normalHigh?String(lo.gold):lo.gold+"–"+normalHigh;
        gems=gem?Math.round(lo.gemChance*100)+"%":"0%";detail=gem?"1–3颗 · "+gem.price+"金/颗":"";
      }
      const sig=JSON.stringify([materials,gold,gems,detail]);
      if(gatherLabel.dataset.sig!==sig){
        gatherLabel.dataset.sig=sig;
        for(const [id,txt] of [["gatherMaterials",materials],["gatherGold",gold],["gatherGems",gems],["gatherGemDetail",detail]])document.getElementById(id).textContent=txt;
      }
    }    const gatherBtn=document.getElementById("btnGatherStone");
    gatherBtn.innerHTML=`<i class="interm-ico ico-gather btn-ico" aria-hidden="true"></i><span>派出 ${gatherTeam.length} 只采集</span>`;
    gatherBtn.disabled=!gatherTeam.length||dispatchBusy||ap<1;
    gatherBtn.title=dispatchBusy?"派遣中":ap===0?"本次派遣已完成":"采集建材、矿物";
    startRaidBtn.title=dispatchBusy?"派遣中":ap===0?"本次派遣已完成":"出发劫掠";
    syncRaidTacticButtons();
  }

  let bagRenderedState=null,bagRenderKey="",bagCategory="all";
  const bagCategories=[["all","全部"],["equip","装备"],["skill","武技"],["magic","魔法"],["consume","消耗品"]];
  const bagKind=d=>d.kind==="amp"||d.kind==="weapon"?"equip":d.kind==="magic_book"?"magic":d.kind==="skill"?"skill":"consume";
  function shortLootDescription(d){
    if(d.kind==="amp")return d.desc.split("；卖出")[0].replace(/（[^）]*）/g,"").replace("元素伤害减免约","元素减伤 ").replace("物理伤害减免约","物理减伤 ").replace("，不抵抗电击","").replace("技能冷却缩短","技能冷却 -");
    if(d.kind==="weapon")return d.desc.replace(/（出售[^）]*）/g,"").replace(/^(武器|防具|装备)：/,"");
    return ({s_shield:"护盾为躯干耐久上限15%（至少10）· 冷却7秒",s_cleave:"范围劈砍 ×1.3 · 冷却5.5秒",s_frenzy:"附近魔偶接敌 · 群体攻速提升",s_nova:`Aldren · 伤害${d.damage} · 击退`,c_regen:"分配给魔偶携带 · 现存部件各恢复30%"})[d.id]||d.desc;  }
  function syncBag() {
    const el=document.getElementById("lootList"),nav=document.getElementById("bagCategories");
    const selMon=selectedUnit?.kind==="monster"?state.monsters.find(m=>m.id===selectedUnit.id&&m.bodyHp>0):null;
    const groups=new Map();
    for(const item of state.lootBag){
      const def=Sim.getLootDef(item.id);if(!def)continue;
      if(!groups.has(item.id))groups.set(item.id,{def,items:[]});
      groups.get(item.id).items.push(item);
    }
    const potions=state.bossHealingPotions||0;
    const canDrink=["prep","battle"].includes(state.phase)&&state.bossHp>0&&state.bossHp<state.bossMaxHp;
    const rows=[...groups.values()].map(g=>{
      const {def}=g;
      const check=def.id==="c_regen"?(!["prep","intermission"].includes(state.phase)?{ok:false,reason:"只能在战前或关间分配修复剂"}:selMon?Sim.canTransferRepairKit(state,selMon):null):selMon&&def.kind==="skill"?Sim.canMonsterLearnSkill(selMon,def.id):null;
      let blocked=check&&!check.ok,reason=check?.reason||"",status="";
      if(blocked)status=reason.includes("已学会")?"已学会":reason.includes("槽已满")?"槽已满":reason.includes("智慧")?"智慧不足":reason.includes("体格")?"体格不足":def.id==="c_regen"?"不可分配":"条件不足";
      if(def.kind==="magic_book"&&(state.bossSpells||[]).includes(def.id)){blocked=true;status="已学会";reason="Aldren 已学会";}
      if(selMon&&bagKind(def)==="equip"&&(selMon.ampSlots||[]).length+(selMon.weapon?1:0)>=3&&!(def.kind==="weapon"&&selMon.weapon)){blocked=true;status="槽已满";reason="先卸下一件装备";}
      return {...g,category:bagKind(def),blocked:!!blocked,status,reason};
    });
    const ranks=["common","fine","rare","epic","legendary"],order=["equip","skill","magic","consume"];
    rows.sort((a,b)=>order.indexOf(a.category)-order.indexOf(b.category)||Number(a.blocked)-Number(b.blocked)||ranks.indexOf(b.def.rarity)-ranks.indexOf(a.def.rarity)||a.def.id.localeCompare(b.def.id));
    const key=JSON.stringify([bagCategory,state.lootBag,potions,canDrink,mode==="use_loot"?pendingLootUid:null,selMon?.id,rows.map(g=>[g.def.id,g.blocked,g.status,g.reason])]);
    if(bagRenderedState===state&&bagRenderKey===key)return;
    // A held pointer or open quantity select must survive combat HUD updates.
    if(el.contains(document.activeElement)&&document.activeElement.tagName==="SELECT"&&bagRenderedState===state&&el.dataset.category===bagCategory)return;
    if(el.dataset.pointerHeld==="1"&&bagRenderedState===state)return;
    bagRenderedState=state;bagRenderKey=key;el.dataset.category=bagCategory;
    nav.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.category===bagCategory)));
    el.replaceChildren();
    const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
    const append=(name,desc,count,category,icon,title)=>{
      const card=make("div","loot-card bag-stack");card.dataset.kind=category;card.title=title;
      const art=make("div","bag-art");
      if(icon){const img=make("img");img.src=icon;img.alt="";art.append(img);}
      else {art.textContent=category==="skill"?"📕":category==="magic"?"📘":category==="consume"?"🧪":"⚔";}
      const copy=make("div","bag-copy"),head=make("div","bag-name");
      head.append(make("b","",name));if(count>1)head.append(make("span","bag-quantity","×"+count));
      copy.append(head,make("small","",desc));
      const actions=make("div","bag-actions");card.append(art,copy,actions);el.append(card);
      return {card,actions};
    };
    if(potions&&(bagCategory==="all"||bagCategory==="consume")){
      const {actions}=append("应急血药","Aldren · 恢复20生命",potions,"consume",null,"Aldren 专用：恢复20点生命");
      const use=make("button","primary","使用");use.disabled=!canDrink;use.title=canDrink?"给 Aldren 恢复生命":"仅在布防或战斗中，Aldren 受伤且存活时可用";
      use.onclick=()=>{const r=Sim.useBossHealingPotion(state);showToast(r.ok?"恢复 "+r.healed+" HP":r.reason,!r.ok);if(r.ok)saveProgress("使用应急血药");syncUI();};actions.append(use);
    }
    for(const g of rows){
      if(bagCategory!=="all"&&g.category!==bagCategory)continue;
      const {def,items}=g,name=def.name.replace(/^【[^】]+】/,"").replace(/^[^\p{L}\p{N}]+\s*/u,"");
      const selected=mode==="use_loot"&&items.some(i=>i.uid===pendingLootUid);
      const {card,actions}=append(name,shortLootDescription(def),items.length,g.category,def.kind==="amp"?"assets/equipment-v5/"+def.id+".png":null,def.desc+(g.reason?"\n"+g.reason:""));
      card.dataset.itemId=def.id;card.classList.toggle("selected",selected);
      if(def.kind==="amp")card.style.borderLeft="3px solid "+(ampRarityColors[def.rarity]||"#bbb");
      const label=def.id==="c_regen"?"分配":def.kind==="magic_book"?"研习":def.kind==="skill"?"学习":g.category==="equip"?"装备":"使用";
      const use=make("button",def.kind==="magic_book"&&!g.blocked?"primary":"",selected?"取消选取":g.status||label);
      use.disabled=!selected&&g.blocked;use.title=g.reason||def.desc;
      use.onclick=()=>{
        if(selected){mode="normal";pendingLootUid=null;syncUI();return;}
        const item=state.lootBag.find(i=>i.id===def.id);if(!item)return;
        if(def.kind!=="magic_book"&&!selMon){mode="use_loot";pendingLootUid=item.uid;syncUI();return;}
        const r=def.kind==="magic_book"?Sim.applyLootToDemonLord(state,item.uid):Sim.applyLootToMonster(state,item.uid,selMon.id);
        showToast(r.ok?"已"+label+" "+name:r.reason,!r.ok);
        if(r.ok)saveProgress("背包"+label);syncUI();
      };
      actions.append(use);
      const sellRow=make("div","bag-sell-row"),sell=make("button","bag-sell"),val=def.sellValue??10;
      let qty=null;
      const update=()=>{const n=qty?Number(qty.value):1;sell.textContent="卖 "+(val*n)+"金";sell.title="出售 "+n+" 件，获得 "+(val*n)+" 金币";};
      if(items.length>1){
        qty=make("select","bag-sell-qty");qty.setAttribute("aria-label",name+"出售数量");qty.title="出售数量";
        for(let i=1;i<=items.length;i++){const opt=make("option","",i===items.length?"全部("+i+")":String(i));opt.value=String(i);qty.append(opt);}
        qty.onchange=update;sellRow.append(qty);
      }
      update();sell.onclick=()=>{
        const n=qty?Number(qty.value):1,r=Sim.sellLootStack(state,def.id,n);
        if(r.ok){
          if(pendingLootUid&&!state.lootBag.some(i=>i.uid===pendingLootUid)){mode="normal";pendingLootUid=null;}
          if(Sfx.removeWall)Sfx.removeWall();saveProgress("出售道具");
        }
        showToast(r.ok?"售出 "+n+" 件 · +"+r.goldGained+" 金":r.reason,!r.ok);syncUI();
      };
      sellRow.append(sell);actions.append(sellRow);
    }
    if(!el.children.length)el.append(make("div","bag-empty","暂无物品"));
  }
  {
    const nav=document.getElementById("bagCategories"),el=document.getElementById("lootList");
    for(const [id,label] of bagCategories){const b=document.createElement("button");b.type="button";b.textContent=label;b.dataset.category=id;b.setAttribute("aria-pressed",String(id===bagCategory));b.onclick=()=>{bagCategory=id;syncUI();};nav.append(b);}
    el.addEventListener("pointerdown",e=>{if(e.target.closest("button"))el.dataset.pointerHeld="1";},true);
    const release=()=>{el.dataset.pointerHeld="0";};
    window.addEventListener("pointerup",()=>setTimeout(release,0),true);
    window.addEventListener("pointercancel",release,true);window.addEventListener("blur",release);
    el.addEventListener("click",release,true);
  }
  function renderUnitEffectStatus(kind,unit){
    const effects=Sim.getUnitEffects(state,kind,unit);
    const escape=s=>String(s).replace(/[&<>"']/g,c=>({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[c]);
    const rows=effects.map(e=>{
      const tooltip=escape(e.detail),name=escape(e.name);
      const timer=e.remain?'<span class="num"> '+e.remain.toFixed(1)+'s</span>':"";
      return '<span class="effect-pill '+e.type+'" title="'+tooltip+'">'+name+timer+'</span>';
    });
    return '<div class="unit-effects"><strong>当前增益／减益</strong>'+
      (rows.length?'<div class="effect-grid">'+rows.join("")+'</div>':
      '<div class="effect-info">无持续性的增益或减益</div>')+
      (rows.length?'<div class="effect-info">悬停状态可查看具体效果与解除条件。</div>':"")+
      '</div>';
  }

  let lastInspectorMarkup="",ownerInspectorPage="overview";
  function updateInspectorMarkup(host,owner,html){
    if(host.dataset.markupOwner!==owner){host.dataset.markupOwner=owner;lastInspectorMarkup=html;host.innerHTML=html;return;}
    if(lastInspectorMarkup===html)return;
    lastInspectorMarkup=html;
    const template=document.createElement("template");template.innerHTML=html;
    const identity=n=>n.nodeType===1?(n.tagName+":"+(n.id||n.getAttribute("data-reflect")||"")):String(n.nodeType);
    function patch(parent,next){
      const wanted=[...next.childNodes];
      for(let i=0;i<wanted.length;i++){
        const fresh=wanted[i];let old=parent.childNodes[i];
        if(!old){parent.append(fresh.cloneNode(true));continue;}
        if(identity(old)!==identity(fresh)){
          const match=[...parent.childNodes].slice(i+1).find(n=>identity(n)===identity(fresh));
          if(match&&fresh.nodeType===1&&(fresh.id||fresh.hasAttribute("data-reflect"))){parent.insertBefore(match,old);old=match;}
          else {parent.insertBefore(fresh.cloneNode(true),old);continue;}
        }
        if(old.nodeType===3||old.nodeType===8){if(old.nodeValue!==fresh.nodeValue)old.nodeValue=fresh.nodeValue;continue;}
        if(old.nodeType!==1)continue;
        for(const a of [...old.attributes])if(!fresh.hasAttribute(a.name))old.removeAttribute(a.name);
        for(const a of [...fresh.attributes])if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
        if(old.tagName==="INPUT"&&old.value!==fresh.value)old.value=fresh.value;
        patch(old,fresh);
      }
      while(parent.childNodes.length>wanted.length)parent.lastChild.remove();
    }
    patch(host,template.content);
  }
  function syncInspector() {
    if(selectedUnit?.kind!=="boss")ownerInspectorPage="overview";
    const body = document.getElementById("panelInspect");
    const title = document.getElementById("selTitle");
    if(selectedUnit?.kind!=="monster"||!state.monsters.some(m=>m.id===selectedUnit.id&&m.bodyHp<=0))delete body.dataset.deadKey;
    const markupOwner=selectedUnit&&["scout","reflector","bath","boss","trap","generator"].includes(selectedUnit.kind)?selectedUnit.kind+":"+selectedUnit.id:"";
    if(body.dataset.markupOwner!==markupOwner)body.dataset.markupOwner="";
    if(selectedUnit?.kind==="mechanism_group"){
      title.textContent="机关编组";
      if(switchTools.parentNode!==body){body.replaceChildren(switchTools);body.dataset.homeKey="mechanism_group";}
      return;
    }
    if(switchTools.parentNode!==switchHome){switchHome.append(switchTools);body.dataset.homeKey="";}
    if(selectedUnit?.kind==="friendly_group"){
      const ids=friendlyActors().filter(a=>selectedUnit.ids.includes(a.id)).map(a=>a.id);
      if(ids.length>1){
        selectedUnit.ids=ids;title.textContent="已选 "+ids.length+" 个己方单位";
        const key="friendly:"+ids.join(",");
        const members=selectedGolems().filter(m=>!m.nativeKind);
        const existing=Sim.golemGroups(state).find(g=>g.ids.length===members.length&&members.every(m=>g.ids.includes(m.id)));
        const uiKey=key+":"+(existing?.id||"new");
        if(body.dataset.homeKey!==uiKey){
          body.dataset.homeKey=uiKey;body.replaceChildren();
          const hint=document.createElement("p");hint.textContent="右键地面移动；右键敌人、圆石或炸弹攻击。";body.append(hint);
          const release=document.createElement("button");release.type="button";release.id="btnGroupDetonate";release.className="danger";release.textContent="💣 分离炸弹头";
          release.onclick=()=>{const r=Sim.issueFriendlyGroupOrder(state,friendlySelectionIds(),"detonate");showToast(r.ok?"💣 炸弹头已分离":r.reason,!r.ok);if(r.ok)saveProgress("炸弹头引信");syncUI();};
          body.append(release);
          if(members.length>=2){
            const b=document.createElement("button");b.type="button";b.textContent=existing?"删除魔偶编组":"创建魔偶编组";
            b.onclick=()=>{
              if(existing){Sim.deleteGolemGroup(state,existing.id);saveProgress("删除魔偶编组");}
              else{const r=Sim.saveGolemGroup(state,friendlySelectionIds());showToast(r.ok?"编组已创建":r.reason,!r.ok);if(r.ok)saveProgress("创建魔偶编组");}
              syncUI();
            };body.append(b);
          }
        }
        const release=body.querySelector("#btnGroupDetonate");
        if(release){release.hidden=!members.some(m=>m.headId==="bomb");release.style.display=release.hidden?"none":"";release.disabled=!members.some(m=>Sim.canReleaseBombHead(state,m));}
        return;
      }
      selectedUnit=ids.length?{kind:ids[0]==="boss"?"boss":"monster",id:ids[0]}:null;
    }
    // These panels belong to syncHomeUI. Preserve their buttons across HUD
    // refreshes so a pointer down/up pair always reaches the same element.
    if(state.homeLevel && (selectedFurnitureId || selectedUnit && ["door","built_door","rock","furniture_catalog","closed_chest","opened_chest"].includes(selectedUnit.kind)))return;
    if(["stone","piston","belt"].includes(selectedUnit?.kind)){
      const {kind,id}=selectedUnit;
      const stone=kind==="stone"?(state.boulders||[]).find(b=>b.id===id&&b.life>0):null;
      const dev=kind!=="stone"?Board?.devices(state).find(d=>d.kind===kind&&(kind==="belt"?d.c+","+d.r:d.id)===id):null;
      if(!stone&&!dev){selectedUnit=null;body.dataset.homeKey="";body.replaceChildren();title.textContent="未选中单位";return;}
      const dir=dev?.obj.direction||dev?.obj.conveyor,canEdit=state.phase==="prep";
      const motion=stone?"当前速度 "+((stone.speed||0)/DMap.TILE).toFixed(1)+" 格/秒"+
        (!stone.airborne&&!stone.pitState&&!stone.ceilingRailId&&Math.hypot(stone.conveyorAccelerationX||0,stone.conveyorAccelerationY||0)>0?
          (stone.speed>=Sim.TOY_ROCK_MAX_SPEED-.5?" · 最高速":(stone.vx||0)*(stone.conveyorAccelerationX||0)+(stone.vy||0)*(stone.conveyorAccelerationY||0)<0?" · 地板反向制动":" · 动力地板推动"):""):null;
      const key=["mechanism",kind,id,dir,state.phase,dev?.obj.powered,dev?.obj.conveyorPowered,dev?.obj.conveyorOff,dev?.obj.conveyorSpeed,dev?.obj.controlMode,dev?.obj.manualLatched].join(":");
      if(body.dataset.homeKey===key){const live=body.querySelector("[data-stone-motion]");if(live&&motion)live.textContent=motion;return;}
      body.dataset.homeKey=key;
      title.textContent=kind==="stone"?"圆石":kind==="piston"?"活塞":"动力地板";
      body.replaceChildren();
      const info=document.createElement("p");
      info.textContent=kind==="stone"?"直径两格，可由魔偶或活塞推动。":
        "方向："+({E:"右 →",S:"下 ↓",W:"左 ←",N:"上 ↑",AUTO:"自动"}[dir]||dir)+
        (dev.obj.conveyorOff?" · 已关闭":(dev.obj.powered===false||dev.obj.conveyorPowered===false)?" · 供电不足":"");
      body.append(info);
      if(kind==="belt"){
        const speedInfo=document.createElement("p");speedInfo.textContent=dev.obj.conveyorSpeed==="fast"?"快速档 · 阻挡冒险者逆行":"正常档 · 冒险者可逆向跑过";body.append(speedInfo);
        for(const [speed,label] of [["normal","正常速度"],["fast","快速"]]){
          const b=document.createElement("button");b.textContent=label;b.disabled=!canEdit;b.classList.toggle("active-mode",(dev.obj.conveyorSpeed||"normal")===speed);
          b.onclick=()=>{const r=Sim.setToyConveyorsSpeed(state,[dev],speed);showToast(r.reason,!r.ok);if(r.ok)saveProgress("动力地板调速");syncUI();};body.append(b);
        }
      }
      if(stone){const live=document.createElement("p");live.dataset.stoneMotion="";live.textContent=motion;body.append(live);}
      const add=(label,disabled,fn)=>{const b=document.createElement("button");b.textContent=label;b.disabled=disabled;b.onclick=fn;body.append(b);};
      const edit=action=>{const r=Sim.editToyMechanism(state,kind,id,action);showToast(r.ok?(action==="remove"?(r.recovered?"已回收至库存":"已拆除损毁机关"):"已转向"):r.reason,!r.ok);
        if(r.ok){if(action==="remove"){selectedUnit=null;Board?.clearSelection();}saveProgress("机关"+(action==="remove"?"拆除":"转向"));}syncUI();};
      if(dev){
        add("顺时针转向 ↻",!canEdit,()=>edit("rotate"));
        add(kind==="belt"?"反转方向":"伸出 / 收回",!["prep","battle"].includes(state.phase),()=>{const r=Board.direct(state,dev);showToast(r.reason,!r.ok);if(r.ok)saveProgress("机关操作");syncUI();});
        if(kind==="piston"&&!Board?.groupFor(state,dev)){
          const isManual=dev.obj.controlMode==="manual";
          add(isManual?"切换自动":"切换手动",!["prep","battle"].includes(state.phase),()=>{
            dev.obj.controlMode=isManual?"auto":"manual";
            if(isManual){dev.obj.manualLatched=false;dev.obj.manualPending=false;}
            saveProgress("机关操作");syncUI();
          });
        }
      }
      add("拆除 · 收入库存",!canEdit,()=>edit("remove"));
      return;
    }
    body.dataset.homeKey="";

    if(selectedUnit?.kind==="reflector"){
      const mirror=(state.reflectors||[]).find(m=>m.id===selectedUnit.id&&m.hp>0);
      if(!mirror){selectedUnit=null;return;}
      title.textContent="◇ 魔导反射镜";
      const phaseAllowed=["prep","battle"].includes(state.phase),rail=Sim.hasReflectorRail(mirror);
      updateInspectorMarkup(body,markupOwner,`<p>耐久 ${mirror.hp}/${mirror.maxHp} · 角度 ${Math.round(mirror.angle*180/Math.PI)}°。魔法与凝视可多次反射；箭矢一击击碎镜面，不挡箭。</p>
      <label for="mirrorAngle">镜面角度</label>
      <input id="mirrorAngle" type="range" min="0" max="359" step="1" value="${Math.round(mirror.angle*180/Math.PI)%360}" ${phaseAllowed?"":"disabled"}>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin:5px 0">
      <button data-reflect="ccw" ${phaseAllowed?"":"disabled"}>↶15°</button>
      <button data-reflect="cw" ${phaseAllowed?"":"disabled"}>↷15°</button>
      </div><div>镜座：${!rail?"固定":mirror.railPowered===false?"断电":mirror.railMode==="auto"?"自动往复":mirror.railMode==="manual"?"手动滑动":"静止"}</div>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin:5px 0">
      ${rail?`<button data-reflect="left" ${phaseAllowed?"":"disabled"}>◁滑动</button>
      <button data-reflect="right" ${phaseAllowed?"":"disabled"}>滑动▷</button>
      <button data-reflect="auto" ${phaseAllowed?"":"disabled"}>↔自动往复</button>
      <button data-reflect="stop" ${phaseAllowed?"":"disabled"}>■停止</button>
      <button data-reflect="rail" ${state.phase==="prep"?"":"disabled"}>改变滑轨方向</button>`:
      `<button data-reflect="install_rail" ${state.phase==="prep"&&state.gold>=Sim.constructionCost(state,"rail",Sim.REFLECTOR_RAIL_COST)&&!Sim.mechanismMaterialReason(state,"rail")?"":"disabled"}>安装滑轨 · ${Sim.constructionStock(state,"rail")?`库存 ${Sim.constructionStock(state,"rail")} · 免费`:"8金+3建材"} · -1电力</button>`}
      <button data-reflect="remove" ${state.phase==="prep"?"":"disabled"}>拆除 · 收入库存</button>
      </div>`);      for(const b of body.querySelectorAll("[data-reflect]"))b.onclick=()=>{
        const r=Sim.reflectorControl(state,mirror.id,b.dataset.reflect);
        showToast(r.ok?"镜架已调整":r.reason,!r.ok);
        if(r.ok)saveProgress("控制反射镜");
        syncUI();
      };
      body.querySelector("#mirrorAngle").oninput=evt=>{
        Sim.reflectorControl(state,mirror.id,"angle",Number(evt.target.value));
        // Avoid rerendering the slider during a drag.
      };
      body.querySelector("#mirrorAngle").onchange=()=>{saveProgress("调整镜面角度");syncUI();};
      return;
    }
    if(selectedUnit?.kind==='bath'){
      const b=Sim.getHomeBathGeometry(state);
      if(!b){selectedUnit=null;return;}
      title.textContent=b.lava?'🌋 地热熔岩房':'♨ 温泉浴池';
      const standard=Sim.BATH_LAVA_COST,restore=Sim.BATH_RESTORE_COST;
      const cost=b.lava?restore:standard;
      const canAlter=state.phase==='prep'&&b.repaired&&
        state.bricks>=cost.bricks&&state.gold>=cost.gold;
      updateInspectorMarkup(body,markupOwner,`<p>${b.lava?
        '每0.7秒造成火焰伤害，不区分敌我。':
        b.repaired?'布防时每秒恢复6点生命。':'温泉损坏。'}</p>
        <button id="btnBathAction" ${state.phase!=='prep'||b.lava||(!b.repaired&&state.bricks<4)?'disabled':''}>${b.repaired?'让 Aldren 泡澡':'修复温泉 · 4建材'}</button>
        <button id="btnBathConvert" ${canAlter?'':'disabled'}>${b.lava?'♨ 恢复温泉':'🌋 改造熔岩房'} · ${cost.bricks}建材+${cost.gold}金</button>`);
      document.getElementById('btnBathAction').onclick=()=>{
        const r=b.repaired?Sim.requestBossBath(state):Sim.repairHomeBath(state);
        showToast(r.reason,!r.ok);if(r.ok)saveProgress(b.repaired?'Aldren 泡澡':'修复温泉');syncUI();
      };
      document.getElementById('btnBathConvert').onclick=()=>{
        const r=Sim.convertHomeBath(state,!b.lava);
        showToast(r.reason,!r.ok);if(r.ok&&r.changed)saveProgress('改造温泉房');syncUI();
      };
      return;
    }    if (selectedUnit && selectedUnit.kind === "boss") {
      const cd=state.bossRallyCd||0;
      const working=state.homeSpinJob?.operatorId==="boss";
      const moving=Boolean(state.bossOrder?.path?.length || state.homeBossReturn);
      const autoMoving=!!state.bossOrder?.autoCombat;
      const resting=state.bossRest;
      const waiting=resting?.kind==='bath'?(resting.phase==='walking'?'前往温泉':resting.finished?'泡澡 · 满血':'泡澡中'):working?"摇奖中":state.bossSeat?(state.bossSeat.status==="sitting"?"坐着":"前往座位"):resting?(resting.phase==="walking"?"前往床铺":resting.finished?"休息 · 满血":"休息中"):moving?"移动中":"待命";
      const canAim=["prep","battle"].includes(state.phase)&&state.bossHp>0&&!moving&&!working&&!resting&&!state.bossSeat&&state.doorOperation?.actorId!=="boss";
      const firing=state.bossArcaneOrder;
      const stance=state.bossCombatStance||"guard",canCommand=[ "prep","battle"].includes(state.phase)&&state.bossHp>0&&(!moving||autoMoving)&&!working&&!resting&&!state.bossSeat&&state.doorOperation?.actorId!=="boss";
      const spellEffects={
        s_frenzy:def=>`${def.radius}格内魔偶攻击间隔−32% · ${def.duration}秒`,
        s_nova:def=>`${def.radius}格 · ${def.damage}点钝击魔法伤害 · 击退`
      };
      const learnedSpells=[...new Set(state.bossSpells||[])].map(id=>Sim.getLootDef(id)).filter(def=>def?.kind==="magic_book");
      const learnedSpellMarkup=learnedSpells.length?`
        <div id="bossLearnedSpells" style="margin-top:12px;border-top:1px solid var(--line,#35405b);padding-top:8px">
          <div style="color:#e7d5ff;font-weight:bold">已学魔法 <small style="color:var(--muted);font-weight:normal">· 主动释放</small></div>
          ${learnedSpells.map(def=>{
            const remaining=state.bossSpellCds?.[def.id]||0;
            return `<div data-spell-id="${def.id}" style="margin-top:7px">
              <button id="bossCast_${def.id}" style="width:100%;display:flex;justify-content:space-between;gap:6px;align-items:center" class="primary" ${!canAim||state.phase!=="battle"||state.paused||remaining>0?"disabled":""}><b>${def.name.replace("【魔法书】","")}</b><small>${remaining>0?"剩余 "+Math.ceil(remaining)+"秒":def.cd+"秒冷却"}</small></button>
              <small style="color:var(--muted)">${spellEffects[def.id]?.(def)||def.desc}</small>
            </div>`;
          }).join("")}
        </div>`:"";

      title.textContent="👑 Aldren";
      const ownerPageTabs=[["overview","概览"],["combat","战斗"],["spells","魔法"]].map(([id,label])=>`<button type="button" data-owner-page="${id}" aria-pressed="${ownerInspectorPage===id}">${label}</button>`).join("");
      updateInspectorMarkup(body,markupOwner,`
        <div class="owner-sheet"><nav class="unit-sheet-tabs" aria-label="Aldren">${ownerPageTabs}</nav><div class="owner-sheet-content" data-page="${ownerInspectorPage}">
        <section class="owner-page" ${ownerInspectorPage!=="overview"?"hidden":""}>
        <div class="owner-health"><div class="hero-health-line"><b>生命 ${state.bossHp} / ${state.bossMaxHp}</b><span class="hero-state">${waiting}</span></div><div class="hero-health-track"><i style="width:${Math.max(0,Math.min(100,state.bossHp/Math.max(1,state.bossMaxHp)*100))}%"></i></div></div>
        <div class="inspector-cargo-row"><span>携带零件</span><b>${state.bossCarriedPart?1:0} / 1</b></div>
        ${state.bossCarriedPart?'<button id="btnOwnerCargoReturn" class="inspector-cargo-return">📦 运回储藏室</button>':""}
        <div class="inspector-section-label">休息</div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px">
          <button id="btnBossRest" ${state.phase!=="prep" || state.bossHp<=0 || working || resting&&resting.kind!=="bath"?"disabled":""}>🛏 ${resting?.kind==="bath"?"到床上休息":resting?(resting.phase==="walking"?"前往床铺":resting.finished?"已满血":"休息中"):"躺到床上"}</button>
          <small style="color:var(--muted)">布防时免费回血 · 每秒6点</small>
        </div>
        </section>
        <section class="owner-page" ${ownerInspectorPage!=="combat"?"hidden":""}>
        <div class="inspector-section-label">攻击</div>
        <article class="unit-combat-card"><div class="unit-combat-heading"><strong>秘法弹</strong></div><p>可自动攻击、指定目标或定向持续攻击。</p></article>
        <div class="inspector-section-label">主动能力</div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:8px">
          <button id="btnBossRally" class="primary" ${state.phase!=="battle" || cd>0 || moving || working || state.bossHp<=0?"disabled":""}>📯 号令集结${cd>0?" ("+cd.toFixed(1)+"s)":""}</button>
          <small style="color:var(--muted)">最多3只 · 6格 · 18秒冷却</small>
        </div>
        </section>
        <section class="owner-page" ${ownerInspectorPage!=="spells"?"hidden":""}>
        ${learnedSpellMarkup||'<p class="unit-empty">尚未学习魔法。</p>'}</section></div>
        <div class="owner-combat-controls">
          <div class="unit-stance-row owner-stance-row">
            <button id="btnBossGuard" class="${stance==="guard"?"active-mode":""}" ${!canCommand?"disabled":""} title="不主动离开驻点，自动攻击射程内敌人">原地驻守</button>
            <button id="btnBossEngage" class="${stance==="engage"?"active-mode":""}" ${!canCommand?"disabled":""} title="发现敌人或听到战斗声后接近，最多离驻点8格，无目标时归位">主动迎敌</button>
          </div>
          <div class="unit-compact-combat owner-compact-combat">
            <span class="owner-arcane-label">🔮 秘法弹</span>
            <button id="btnBossFocusTarget" class="${firing?.targetHeroId?"active-mode":""}" title="指定攻击目标" ${!canCommand||state.phase!=="battle"?"disabled":""}>指定目标</button>
            <button id="btnBossArcaneRepeat" class="${firing&&!firing.targetHeroId?"active-mode":""}" title="持续攻击 · 选方向" ${!canCommand?"disabled":""}>定向</button>
            <button id="btnBossArcaneStop" title="停止手动攻击" ${!firing?"disabled":""}>停止</button>
          </div>
          <small class="unit-order-status">${firing?.targetHeroId?"正在攻击指定目标":firing?(state.phase==="prep"?"持续试射中":"持续射击中"):state.bossCombatStatus||(stance==="engage"?"主动迎敌 · 警戒":"原地驻守")}</small>
        </div></div>`);
      for(const tab of body.querySelectorAll("[data-owner-page]"))tab.onclick=()=>{ownerInspectorPage=tab.dataset.ownerPage;syncInspector();const content=body.querySelector(".owner-sheet-content");if(content)content.scrollTop=0;};
      const ownerCargoReturn=document.getElementById("btnOwnerCargoReturn");
      if(ownerCargoReturn)ownerCargoReturn.onclick=()=>{const r=Sim.requestOwnerCargoReturn(state);showToast(r.reason,!r.ok);if(r.ok)saveProgress("Aldren 运回储藏室");syncUI();};
      for(const def of learnedSpells){
        const btn=document.getElementById("bossCast_"+def.id);
        if(btn)btn.onclick=()=>{const r=Sim.castOwnerSpell(state,def.id);showToast(r.reason,!r.ok);if(r.ok)saveProgress("Aldren 施法");syncUI();};
      }
      for(const [id,stance] of [["btnBossGuard","guard"],["btnBossEngage","engage"]]){
        document.getElementById(id).onclick=()=>{const r=Sim.setOwnerCombatStance(state,stance);showToast(r.reason,!r.ok);if(r.ok){directedAim=null;mode="normal";saveProgress("Aldren 战斗姿态");}syncUI();};
      }
      document.getElementById("btnBossArcaneRepeat").onclick=()=>beginDirectedAim("boss","boss","arcane",true);
      document.getElementById("btnBossFocusTarget").onclick=()=>beginFocusTarget("boss","boss");
      document.getElementById("btnBossArcaneStop").onclick=()=>{Sim.cancelOwnerArcaneOrder(state);if(mode==="command_attack"||mode==="aim_direction"&&directedAim?.kind==="boss"){directedAim=null;mode="normal";}syncUI();};
      document.getElementById("btnBossRally").onclick=()=>{
        toggleBossRallyMode();
      };
      document.getElementById("btnBossRest").onclick=()=>{
        const result=Sim.requestBossRest(state);
        showToast(result.reason,!result.ok);
        syncUI();
      };

      return;
    }

    if (selectedUnit && selectedUnit.kind === "monster") {
      const m = state.monsters.find(x => x.id === selectedUnit.id);
      if (m) {
        if(state.homeLevel && m.bodyHp<=0){
          const deadKey=`dead:${m.id}:${state.phase}:${state.bricks}`;
          title.textContent=m.nativeKind==='slime'?tr('史莱姆 · 已死亡','Slime · Dead'):`💀 ${m.displayName||Sim.getBody(m.bodyId).name} · 已死亡`;
          if(body.dataset.deadKey===deadKey&&body.querySelector('#btnClearDeadUnit'))return;
          body.dataset.deadKey=deadKey;
          body.dataset.markupOwner='';body.dataset.homeKey='';
          body.replaceChildren();
          const note=document.createElement("div");
          note.textContent=m.nativeKind?"原生魔物已死亡，无法通过修补复活。":
            tr("躯干已毁，死亡魔偶无法复活。幸存散件可以独立回收。","The torso is destroyed. This golem cannot be revived. Surviving parts can be recovered separately.");
          const button=document.createElement("button");
          button.id='btnClearDeadUnit';
          button.textContent=m.nativeKind?tr('清理遗骸','Clear Remains'):'🧹 收殓遗骸 · +1普通建材';
          button.disabled=state.phase!=="prep";
          button.title=button.disabled?"战斗结束进入布防阶段才能清理":tr("清理躯干不会销毁幸存散件","Clearing the torso leaves surviving parts intact");
          button.onclick=()=>{
            const r=Sim.clearDeadHomeMonster(state,m.id);
            showToast(r.ok?`遗骸已清理${r.materials?"，回收1建材":""}`:r.reason,!r.ok);
            if(r.ok){selectedUnit=null;saveProgress("收殓魔偶遗骸");}
            syncUI();
          };
          const warning=document.createElement("small");
          warning.style.cssText="display:block;color:#ffca87;margin:5px 0";
          warning.textContent=tr("清理躯干不会销毁幸存散件。","Clearing the torso leaves surviving parts intact.");
          body.append(note);if(!m.nativeKind)body.append(warning);body.append(button);return;
        }
        title.textContent=m.displayName||Sim.getBody(m.bodyId).name;
        compactInspector.render(state,m);
        return;
      }
    }

    if(selectedUnit?.kind==="scout"&&state.prepScout){
      const sc=state.prepScout;
      title.textContent=tr("魔法探子","Arcane Scout");
      const status=sc.scoutDrink?tr("饮用治疗药水","Drinking healing potion"):sc.bolt?tr("施放法弹","Casting bolt"):({approaching:tr("前往探查","Approaching"),scanning:tr("结构探查","Surveying"),fleeing:tr("携情报撤退","Retreating with intel"),intercepted:tr("已被打回城","Defeated"),escaped:tr("已回城","Returned")})[sc.status];
      updateInspectorMarkup(body,markupOwner,`<div class="hero-sheet scout-sheet">
        <div class="hero-health"><div class="hero-health-line"><b>${tr("生命","HP")} ${Math.ceil(sc.hp)} / ${sc.maxHp}</b><span class="hero-state">${status}</span></div>
        <div class="hero-health-track"><i style="width:${Math.max(0,sc.hp/sc.maxHp*100)}%"></i></div></div>
        <section class="hero-abilities"><h3>${tr("法术","Spells")}</h3><ul>
        <li><b>${tr("结构探查","Structure Survey")}</b><span>${tr("引导15秒，范围3格；遮挡会遗漏","15s channel · 3-tile range · walls block survey")}${sc.status==="scanning"?` · ${Math.round((sc.surveyCoverage||0)*100)}%`:''}</span></li>
        <li><b>${tr("微光法弹","Glimmer Bolt")}</b><span>${tr("6伤害 · 间隔2.4秒 · 射程2.7格","6 damage · 2.4s cooldown · 2.7 tiles")}</span></li></ul></section>
        <section class="hero-abilities"><h3>${tr("装备","Equipment")} · ${(sc.ampSlots||[]).length}/3</h3><ul>${(sc.ampSlots||[]).map(slot=>Sim.getLootDef(slot.id||slot)).filter(Boolean).map(d=>`<li><b>${d.name}</b><span>${shortLootDescription(d)}</span></li>`).join("")||`<li>${tr("无额外装备","No additional equipment")}</li>`}</ul></section>
        <section class="hero-abilities"><h3>${tr("消耗品","Consumables")}</h3><ul><li><b>${tr("治疗药水","Healing Potion")} ×${sc.charges?.health_potion||0}</b><span>${tr("恢复20%最大生命","Restores 20% max HP")}</span></li></ul></section>
        <p class="hero-loot">${tr("携带：探查法杖、聚能晶石","Carrying: survey staff, focusing crystal")}</p>
      </div>`);return;
    }
    if (selectedUnit?.kind === "hero") {
      const h=state.heroes.find(x=>x.id===selectedUnit.id);
      if(h){
        title.textContent=`${Sim.HERO_TIERS[h.tier]?.name||""}${Sim.HERO_CLASSES[h.cls]?.name||"冒险者"}${h.squadIsLeader?" · 队长":""}`;
        heroInspector.render(state,h,{ampSummary:ampSummary(h)});
        return;
      }
    }

    if (selectedUnit && selectedUnit.kind === "trap") {
      const trap = state.traps.find(x => x.id === selectedUnit.id);
      if (trap) {
        const tDef = Sim.getTrapDef(trap.type);
        if(trap.type==="t_faucet"){
          const broken=trap.integrity===0,canEdit=["prep","intermission"].includes(state.phase),cost=Sim.trapRepairCost(trap);
          const pausedFlow=state.paused||state.toyPreview;
          const canResume=state.phase==="prep"&&state.paused&&!state.toyPreview&&!state.treasureChoicePending;
          const sharedFloor=Sim.pitAt(state,trap.x,trap.y)||state.traps.find(t=>t.type==="t_spikes"&&Math.hypot(t.x-trap.x,t.y-trap.y)<1);
          const faucetGroupId=Board?.groupFor(state,{kind:"trap",id:trap.id});
          title.textContent="🚰 水龙头";
          updateInspectorMarkup(body,markupOwner,`
            <div>状态：<b>${broken?"已损毁":trap.faucetOpen?(pausedFlow?"已打开 · 暂停放水":"放水中"):"已关闭"}</b>${faucetGroupId?` · ${(globalThis.GameI18n?.text||(v=>v))("机关组")} ${faucetGroupId}`:""}</div>
            <div>耐久 ${Sim.trapDurability(trap).hp}/${Sim.trapDurability(trap).max}</div>
            <div style="font-size:11.5px;color:var(--muted)">${tDef.desc}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button id="btnFaucetToggle" aria-pressed="${!!trap.faucetOpen}" ${broken||!["prep","battle"].includes(state.phase)?"disabled":""}>${trap.faucetOpen?"关闭水龙头":canResume?"打开并恢复游戏":"打开水龙头"}</button>
              ${trap.faucetOpen&&canResume?`<button id="btnFaucetResume" class="primary">恢复游戏 · 放水</button>`:""}
              ${cost!==null?`<button id="btnFaucetRepair" ${!canEdit||state.gold<cost?"disabled":""}>修复 · ${cost}金</button>`:""}
              ${sharedFloor?`<button id="btnFaucetSelectFloor">${gameLocale==="en"?(sharedFloor.type==="t_spikes"?"Select Floor Spikes":"Select Trapdoor"):(sharedFloor.type==="t_spikes"?"选择尖刺":"选择翻板陷坑")}</button>`:""}
              <button id="btnFaucetRemove" ${canEdit?"":"disabled"}>拆除 · 收入库存</button>
            </div>`);
          const floorSelect=document.getElementById("btnFaucetSelectFloor");if(floorSelect)floorSelect.onclick=()=>{Board?.clearSelection();selectedUnit={kind:"trap",id:sharedFloor.id};syncUI();};
          document.getElementById("btnFaucetToggle").onclick=()=>{
            // Only a clearly labelled preparation action resumes simulation.
            // Battle pauses and mandatory tutorials retain their protection.
            const resume=!trap.faucetOpen&&canResume;
            if(resume)toggleTacticalPause();
            const r=Sim.toggleFaucet(state,trap.id);
            if(!r.ok&&resume&&!state.paused)toggleTacticalPause();
            showToast(r.reason,!r.ok);if(r.ok)saveProgress("水龙头开关");syncUI();
          };
          const resume=document.getElementById("btnFaucetResume");if(resume)resume.onclick=()=>{if(state.paused)toggleTacticalPause();if(!state.paused)saveProgress("水龙头开关");};
          const repair=document.getElementById("btnFaucetRepair");if(repair)repair.onclick=()=>{const r=Sim.repairTrap(state,trap.id);showToast(r.reason||"已修复",!r.ok);if(r.ok)saveProgress("修复水龙头");syncUI();};
          document.getElementById("btnFaucetRemove").onclick=()=>{const r=Sim.dismantleTrap(state,trap.id);if(r.ok){selectedUnit=null;saveProgress("拆除水龙头");}else showToast(r.reason,true);syncUI();};
          return;
        }
        const broken=trap.integrity===0;
        const ball=trap.type==="t_boulder"?(state.boulders||[]).find(b=>b.sourceTrapId===trap.id&&b.life>0):null;
        const needsReload=trap.type==="t_boulder"&&!ball?.docked&&!broken;
        const isMimic=trap.type==="t_mimic";
        const repairCost=Sim.trapRepairCost(trap),needsRepair=repairCost!==null;
        const allRepair=Sim.trapRepairPlan(state);
        const canEditTrap = state.phase === "prep" || state.phase === "intermission";
        const trapEditDisabled = canEditTrap ? "" : "disabled";
        const groupId=Board?.groupFor(state,{kind:"trap",id:trap.id});
        const isShock=trap.type==="t_shock",shockOn=isShock&&Sim.shockSwitchOn(trap),shockLive=isShock&&Sim.isShockTrapLive(trap);
        const isFrost=trap.type==="t_frost_bomb",frostReady=isFrost&&!groupId&&!broken&&trap.powered!==false&&!trap.frostBomb&&!(trap.cd>0)&&["prep","battle"].includes(state.phase);
        const statusTxt=broken?"<span style='color:#ff8475'>已损毁</span>":trap.type==="t_mimic"?(trap.mimicAwake?"怪物形态":"宝箱形态"):trap.spent?"<span style='color:#d6a68f'>已触发 · 战后复位</span>":
          isShock?(shockOn?(shockLive?"<span style='color:#93e7ff'>放电中</span>":"<span style='color:#ef665b'>供电不足</span>"):"已关闭"):
          trap.powered===false?"<span style='color:#ef665b'>供电不足</span>":
          isFrost&&trap.frostBomb?"发射中":
          trap.controlMode==="manual"&&trap.type!=="t_boulder"&&!isFrost?(trap.manualActive?"<span style='color:#ffb58e'>持续开启</span>":trap.manualLatched?"开启指令·等待就绪":"已关闭"):
          needsReload?(ball?.pitState?"石球落坑":ball?.returning?"绞盘回收中":ball?.returnBlocked?"回收受阻":ball?"石球在外":"待装填"):
          trap.cd<=0?"<span style='color:#52d697'>待命</span>":
          `冷却中 ${trap.cd.toFixed(1)}s`;
        const controlTxt=isFrost?(trap.controlMode==="manual"?"手动触发·单次发射":"自动触发"):trap.type==="t_spikes"?"手动伸缩":trap.type==="t_mimic"?`生命 ${trap.integrity===0?0:trap.mimicHp??tDef.maxHp}/${tDef.maxHp}`:trap.controlMode==="manual"?(trap.type==="t_boulder"?"手动触发·单次发射":"手动保持开关"):"自动触发";
        const isPit=["t_trapdoor","t_lava_pit"].includes(trap.type),bottom=isPit?Sim.pitSpikes(state,trap):null,floor=isPit?Sim.pitFloor(state,trap):null;
        const sharedFaucet=state.traps.find(t=>t.type==="t_faucet"&&DMap.worldToCell(t.x,t.y).c===DMap.worldToCell(trap.x,trap.y).c&&DMap.worldToCell(t.x,t.y).r===DMap.worldToCell(trap.x,trap.y).r);
        const bottomRepair=Sim.trapRepairCost(bottom),door=state.frontDoor,onDoor=door&&!door.demolished&&trap.x>=door.x&&trap.x<=door.x+door.w&&trap.y>=door.y&&trap.y<=door.y+door.h;
        title.textContent = isPit?({plain:"翻板陷坑",lava:"翻板陷坑 · 熔岩",spikes:"翻板陷坑 · 尖刺"})[floor]:tDef?tDef.name:"迷宫陷阱";
        const triggerHint=isMimic?tr("无需手动，敌人靠近宝箱后自动伏击。","Triggers automatically when an enemy approaches."):
          trap.type==="t_spikes"?(groupId?tr(`已编入机关组 ${groupId}，按数字键 ${groupId} 切换伸缩。`,`Assigned to Group ${groupId}. Press ${groupId} to toggle.`):tr("Shift 选中后可编为 1–9 组，按数字键随时手动伸缩。","Shift-select to assign Group 1–9 and toggle with number keys.")):
          isShock?(groupId?tr(`已编入机关组 ${groupId}，按数字键 ${groupId} 开关放电。`,`Assigned to Group ${groupId}. Press ${groupId} to toggle.`):tr("点击下方开关手动通电，或 Shift 选中编为 1–9 组统一控制。","Toggle power below, or Shift-select to assign Group 1–9.")):
          isFrost?tr("可自动感应发射，也可切换手动或编组后按 1–9 键发射。","Fires automatically, or switch to manual / assign Group 1–9."):
          trap.controlMode==="manual"?tr("已设为手动模式，按对应 1–9 组键触发。","Manual mode: press its assigned 1–9 group key to trigger."):
          tr("默认自动触发；布防期 Shift 选中可编为 1–9 组改手动。","Triggers automatically. Shift-select in prep to assign Group 1–9.");
        const isPitManualToggle=isPit&&!groupId&&!broken&&["prep","battle"].includes(state.phase);
        const pitIsOpen=isPit&&(trap.manualLatched===true||trap.pitStage==="open"||trap.pitStage==="windup");
        const isSpikeToggle=trap.type==="t_spikes"&&!groupId&&!broken&&["prep","battle"].includes(state.phase);
        const spikeIsOpen=trap.type==="t_spikes"&&trap.manualLatched===true;
        updateInspectorMarkup(body,markupOwner,`
          <div>状态：<b>${statusTxt}</b>${isShock?(groupId?` · ${(globalThis.GameI18n?.text|| (v=>v))("机关组")} ${groupId}`:""):` · <b>${controlTxt}</b>`}</div>
          ${trap.type==='t_mimic'?'':`<div>耐久 ${Sim.trapDurability(trap).hp}/${Sim.trapDurability(trap).max}</div>`}
          <div style="font-size:11.5px;color:var(--muted);">${tDef ? tDef.desc : ""}</div>
          <div class="trap-trigger-hint">${triggerHint}</div>

          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:2px;">
            ${isShock?`<button id="btnShockToggle" class="${shockOn?"":"primary"}" aria-pressed="${shockOn}" ${broken||trap.spent||!["prep","battle"].includes(state.phase)?"disabled":""}>${shockOn?"关闭电陷阱":"打开电陷阱"}</button>`:""}
            ${isSpikeToggle?`<button id="btnSpikeToggle" class="${spikeIsOpen?"":"primary"}" aria-pressed="${spikeIsOpen}" ${trap.powered===false?"disabled":""}>${spikeIsOpen?"收回铁刺":"伸出铁刺"}</button>`:""}
            ${isPitManualToggle?`<button id="btnPitToggle" class="${pitIsOpen?"":"primary"}" aria-pressed="${pitIsOpen}" ${!pitIsOpen&&trap.powered===false?"disabled":""}>${pitIsOpen?"关闭翻板":"打开翻板"}</button><button id="btnPitMode">${trap.controlMode==="manual"?"切换自动":"切换手动"}</button>`:""}
            ${isFrost?(groupId?`<small>机关组 ${groupId}</small>`:`<button id="btnFrostFire" class="primary" ${frostReady?"":"disabled"}>发射炸弹</button><button id="btnFrostMode" ${!["prep","battle"].includes(state.phase)?"disabled":""}>${trap.controlMode==="manual"?"切换自动":"切换手动"}</button>`):""}
            ${trap.type === "t_boulder" ? `<button id="btnTrRot" style="padding:3px 7px;font-size:11px;" ${trapEditDisabled}>↻ 顺时针转方向</button>` : ""}
            ${needsReload ? `<button id="btnTrReload" style="padding:3px 7px;font-size:11px;" ${trapEditDisabled}>搬回／装填石球${ball?.pitState?"(8金)":!ball?"(12金)":"(免费)"}</button>` : ""}
            ${needsRepair ? `<button id="btnTrRepair" class="primary" style="padding:3px 7px;font-size:11px;" ${state.gold < repairCost || !canEditTrap ? "disabled" : ""}>${isMimic?"治疗":"🔧 维修损坏机关"}(${repairCost}金)</button>` : ""}
            ${canEditTrap?`<button id="btnTrRepairAll" style="padding:3px 7px;font-size:11px;" ${!allRepair.count||!allRepair.affordable?"disabled":""} title="包含受伤但存活的宝箱怪治疗">修复全部陷阱${allRepair.count?`(${allRepair.cost}金)`:""}</button>`:""}
            ${bottomRepair!==null?`<button id="btnPitSpikeRepair" ${!canEditTrap||state.gold<bottomRepair?"disabled":""}>修复坑底尖刺(${bottomRepair}金)</button>`:""}
            ${onDoor?`<button id="btnTrSelectDoor">选择大门</button>`:""}
            ${sharedFaucet?`<button id="btnTrSelectFaucet">${gameLocale==="en"?"Select Faucet":"选择水龙头"}</button>`:""}
            ${bottom?`<button id="btnPitSpikeDel" style="padding:3px 7px;font-size:11px;" ${trapEditDisabled}>拆除坑底尖刺</button>`:""}
            <button id="btnTrDel" class="danger" style="padding:3px 7px;font-size:11px;" ${trapEditDisabled}>🔨 拆除 · 收入库存</button>
          </div>
        `);
        const shockToggle=document.getElementById("btnShockToggle");if(shockToggle)shockToggle.onclick=()=>{const r=Sim.setShockSwitch(state,trap.id,!Sim.shockSwitchOn(trap));if(!r.ok)showToast(r.reason,true);else saveProgress("机关操作");syncUI();};
        const spikeToggle=document.getElementById("btnSpikeToggle");if(spikeToggle)spikeToggle.onclick=()=>{Sim.setSpikeSwitch(state,trap,!trap.manualLatched);saveProgress("机关操作");syncUI();};
        const pitToggle=document.getElementById("btnPitToggle");if(pitToggle)pitToggle.onclick=()=>{const r=Sim.setTrapdoorSwitch(state,trap.id,!(trap.manualLatched===true||trap.pitStage==="open"||trap.pitStage==="windup"));if(!r.ok)showToast(r.reason,true);else saveProgress("机关操作");syncUI();};
        const pitMode=document.getElementById("btnPitMode");if(pitMode)pitMode.onclick=()=>{trap.controlMode=trap.controlMode==="manual"?"auto":"manual";trap.manualLatched=false;trap.manualPulse=false;trap.manualActive=false;if(trap.pitStage==="windup")trap.flash=0;if(trap.pitStage==="open"||trap.pitStage==="windup"){trap.pitStage=null;trap.pitTimer=0;}saveProgress("机关操作");syncUI();};
        const frostFire=document.getElementById("btnFrostFire");if(frostFire)frostFire.onclick=()=>{const r=Sim.fireFrostBomb(state,trap.id);showToast(r.reason,!r.ok);if(r.ok)saveProgress("寒霜炸弹已发射");syncUI();};
        const frostMode=document.getElementById("btnFrostMode");if(frostMode)frostMode.onclick=()=>{trap.controlMode=trap.controlMode==="manual"?"auto":"manual";trap.manualLatched=false;trap.manualPulse=false;trap.manualActive=false;saveProgress("机关操作");syncUI();};
        const reloadBtn=document.getElementById("btnTrReload");
        if(reloadBtn)reloadBtn.onclick=()=>{const res=Sim.repairTrap(state,trap.id);showToast(res.reason||"已装填",!res.ok);syncUI();};
        const repBtn = document.getElementById("btnTrRepair");
        if (repBtn) {
          repBtn.onclick=() => {
            const res = Sim.repairTrap(state, trap.id);
            if (!res.ok) showToast(res.reason, true);
            else {showToast(isMimic?"宝箱怪已恢复全部生命":"🔧 机械已修复，可在冷却结束后反复发动！");saveProgress(isMimic?"治疗宝箱怪":"维修机关");}
            syncUI();
          };
        }
        const allBtn=document.getElementById("btnTrRepairAll");if(allBtn)allBtn.onclick=()=>{const r=Sim.repairAllTraps(state);showToast(r.ok?`已修复 ${r.count} 个陷阱 · ${r.cost}金`:r.reason,!r.ok);if(r.ok)saveProgress("修复全部陷阱");syncUI();};
        const bottomRep=document.getElementById("btnPitSpikeRepair");if(bottomRep)bottomRep.onclick=()=>{const r=Sim.repairTrap(state,bottom.id);showToast(r.ok?"坑底尖刺已修复":r.reason,!r.ok);if(r.ok)saveProgress("修复坑底尖刺");syncUI();};
        const selectFaucet=document.getElementById("btnTrSelectFaucet");if(selectFaucet)selectFaucet.onclick=()=>{Board?.clearSelection();selectedUnit={kind:"trap",id:sharedFaucet.id};syncUI();};
        const selectDoor=document.getElementById("btnTrSelectDoor");if(selectDoor)selectDoor.onclick=()=>{Board?.clearSelection();selectedUnit={kind:"door",id:door.id};syncUI();};
        const rotBtn = document.getElementById("btnTrRot");
        if (rotBtn) {
          rotBtn.onclick=() => {
            const dx = trap.dirX != null ? trap.dirX : 1;
            const dy = trap.dirY != null ? trap.dirY : 0;
            Sim.setTrapConfig(state, trap.id, { dirX: -dy, dirY: dx });
            syncUI();
          };
        }
        const bottomDel=document.getElementById("btnPitSpikeDel");if(bottomDel)bottomDel.onclick=()=>{const r=Sim.dismantleTrap(state,bottom.id);showToast(r.ok?"已回收坑底尖刺":r.reason,!r.ok);if(r.ok)saveProgress("拆除坑底尖刺");syncUI();};
        document.getElementById("btnTrDel").onclick=() => {
          const res = Sim.dismantleTrap(state, trap.id);
          if (!res.ok) showToast(res.reason || "当前不能拆除", true);
          else {selectedUnit = null;showToast(res.recovered?"已回收至库存":"已清除损毁机关");saveProgress("拆除陷阱");}
          syncUI();
        };
        return;
      }
    }
    if (selectedUnit && selectedUnit.kind === "generator") {
      const gen = (state.generators || []).find(x => x.id === selectedUnit.id && x.hp > 0);
      if (gen) {
        const out = Sim.getGeneratorPower(gen, state.map);
        const isGeo = out > 5;
        title.textContent = `⚙ 地热发电机`;
        updateInspectorMarkup(body,markupOwner,`
          <div>耐久 <b>${gen.hp}/${gen.maxHp}</b> · 当前供电：<b style="color:${isGeo ? "#ffd859" : "#68c6ff"}">+${out}⚡${isGeo ? "" : ""}</b></div>
          <div style="font-size:11.5px;color:var(--muted);">进水时该发电机停止供电，干燥后恢复。</div>
          ${state.phase === "prep" ? `<div><button id="btnGenDel" class="danger" style="padding:3px 8px;font-size:11px;">🔧 拆除 · 收入库存</button></div>` : ""}
        `);
        const delBtn = document.getElementById("btnGenDel");
        if (delBtn) {
          delBtn.onclick=() => {
            const res = Sim.placeGeneratorAt(state, gen.x, gen.y);
            if (res.ok) {
              selectedUnit = null;
              if (Sfx.removeWall) Sfx.removeWall();
              showToast("⚙ 发电机已回收至库存");saveProgress("拆除发电机");
            }
            syncUI();
          };
        }
        return;
      }
    }

    // Home regions have their own descriptions. Never fall through to legacy dungeon tutorials.
    if(state.homeLevel){
      title.textContent=selectedRoom?.name||"未选中";
      body.textContent=selectedRoom?.desc||"";
      return;
    }
    const bossSpList = (state.bossSpells || []).map(sid => {
      const sd = Sim.getLootDef(sid);
      return sd ? sd.name.replace("【魔法书】", "") : sid;
    });
    const bossSpTxt = bossSpList.length > 0 ? `🔮 Aldren 已习魔法：<b>${bossSpList.join(" · ")}</b>` : "🔮 Aldren 的秘法：暂未研习（可在【战利品】将魔法书交给 Aldren 或高价卖出）";
    const rm = selectedRoom || DMap.getRoomAt(9 * DMap.TILE + 48, 5 * DMap.TILE + 48, state.map);
    title.textContent = rm ? rm.name : "迷宫石墙";
    body.innerHTML = rm
      ? `<div>${rm.desc}</div><div style="font-size:11.5px;color:#d6b8ff;">${bossSpTxt}</div><div style="color:var(--muted)">坐标 (${rm.c},${rm.r})${rm.brazier ? " · 🕯 含增幅火炬柱(攻击间隔缩短12%)" : ""} · 滚轮缩放，拖动地图平移。</div>`
      : `<div>厚重的石砌城墙。使用【🧱 筑墙/拆墙】工具可点击内部石墙拆除或修建新弯道！</div><div style="font-size:11.5px;color:#d6b8ff;">${bossSpTxt}</div>`;
  }

  function syncLogs() {
    if(botTab!=="log")return;
    const el=document.getElementById("panelLog");
    const lossEntries=Object.entries(state.waveLossCauses||{}).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
    const lossKey=lossEntries.map(([k,n])=>`${k}:${n}`).join(",");
    const logKey=`${state.phase}|${state.logs.length}|${state.logs[0]?.t ?? ""}|${state.logs[0]?.text ?? ""}|${lossKey}|${gameLocale}`;
    if(el.dataset.logKey===logKey)return;
    el.dataset.logKey=logKey;
    el.replaceChildren();
    if(lossEntries.length){
      const card=document.createElement("div");card.className="loss-cause-summary";
      const label=document.createElement("b");label.textContent=tr("本波魔偶损毁归因：","Golem losses this wave: ");
      const detail=document.createElement("span");
      detail.textContent=lossEntries.map(([k,n])=>`${tr(k,k)} ×${n}`).join(" · ");
      card.append(label,detail);
      el.appendChild(card);
    }
    // Gameplay information, not a scrolling damage meter. The complete source
    // log is retained for tests/debugging, but battle UI shows actionable intel.
    const intel=/发现|识破|侦察|警报|通报|撬|破门|砸开|拆掉|破坏|破解|撤退|营救|救援|宝箱|盗走|陷阱|滚石|岩板|断电|闸门|断腿|断头|坠落|伏击|埋伏|换件|号令|集火|目标|战术|护卫 Aldren|成功|阵亡|重伤|失能|终局|对峙/;
    const items=state.phase==="battle"?state.logs.filter(item=>intel.test(item.text)):state.logs;
    for(const item of items.slice(0,12)){
      const div=document.createElement("div");div.className="log-item";
      div.textContent=`[${item.t}s] ${item.text}`;el.appendChild(div);
    }
    if(!items.length){
      const hint=document.createElement("div");hint.className="log-item";
      hint.textContent="暂无重要情报；攻击、格挡与受伤请直接看战场。";
      el.appendChild(hint);
    }
  }

  function setArchTab(tab) {
    if (archOpen && archTab === tab) {
      archOpen = false;
    } else {
      archTab = tab;
      archOpen = true;
    }
    syncBuilderTools();
    requestAnimationFrame(resizeWorldCanvas);
  }
  function setBotTab(tab) {
    botTab = tab;
    document.getElementById("tabInspect").classList.toggle("active", tab === "inspect");
    document.getElementById("tabBag").classList.toggle("active", tab === "bag");
    document.getElementById("tabLog").classList.toggle("active", tab === "log");
    document.getElementById("panelInspect").style.display = tab === "inspect" ? "flex" : "none";
    document.getElementById("panelBag").style.display = tab === "bag" ? "flex" : "none";
    document.getElementById("panelLog").style.display = tab === "log" ? "flex" : "none";
    if (tab === "log") syncLogs();
  }

  document.getElementById("archTabBuild").addEventListener("click", () => setArchTab("build"));
  document.getElementById("archTabTrap").addEventListener("click", () => setArchTab("trap"));
  document.getElementById("btnToggleArch").addEventListener("click", () => {
    archOpen = !archOpen;
    syncBuilderTools();
    requestAnimationFrame(resizeWorldCanvas);
  });
  document.getElementById("tabInspect").addEventListener("click", () => { setBotTab("inspect"); syncInspectorDrawer(); });
  document.getElementById("tabBag").addEventListener("click", () => { inspectorPinned = true; setBotTab("bag"); syncInspectorDrawer(); });
  document.getElementById("tabLog").addEventListener("click", () => setBotTab("log"));
  document.getElementById("btnHudBagBookmark")?.addEventListener("click", () => {
    const shell = document.querySelector(".shell");
    const isBagOpen = shell?.classList.contains("inspector-open") && botTab === "bag";
    if (isBagOpen) {
      inspectorPinned = false;
      if (!selectedUnit && !selectedFurnitureId && !Board?.hasSelection?.()) {
        syncInspectorDrawer();
      } else {
        setBotTab("inspect");
        syncInspectorDrawer();
      }
    } else {
      inspectorPinned = true;
      setBotTab("bag");
      syncInspectorDrawer();
    }
    if (Sfx.select) Sfx.select();
  });

  document.getElementById("toolWall").addEventListener("click", () => { mode = mode === "build_wall" ? "normal" : "build_wall"; syncUI(); });
  document.getElementById("toolGateA").addEventListener("click", () => { mode = mode === "build_gate_a" ? "normal" : "build_gate_a"; syncUI(); });
  document.getElementById("toolGateB").addEventListener("click", () => { mode = mode === "build_gate_b" ? "normal" : "build_gate_b"; syncUI(); });
  document.getElementById("toolGenerator").addEventListener("click", () => {
    mode = mode === "build_generator" ? "normal" : "build_generator";
    if (mode === "build_generator") showToast(`点击带⚡标记的地热岩面建造发电机（${Sim.GENERATOR_COST}金+10建材、+${Sim.GENERATOR_POWER}电力）`);
    syncUI();
  });
  document.getElementById("toolChest").addEventListener("click", () => {
    mode = mode === "move_chest" ? "normal" : "move_chest";
    selectedChestId = null;
    if (mode === "move_chest") showToast("请先点击地图上的宝箱，再点目标空地放置");
    syncUI();
  });

  const toyTools=[
    ["homeToyStone","toolToyStone","build_toy_stone"],
    ["homeToyPiston","toolToyPiston","build_toy_piston"],
    ["homeToyBelt","toolToyBelt","build_toy_belt"]
  ];
  for(const [homeId,dockId,toolMode]of toyTools){
    const act=()=>{
      selectedUnit=null;mode=mode===toolMode?"normal":toolMode;
      if(state.toyPreview&&mode!=="normal")Sim.toggleToyPreview(state);
      if(mode==="build_toy_belt")showToast("点击地板调整方向");
      else if(mode==="build_toy_piston")showToast("点击放置活塞");
      else if(mode==="build_toy_stone")showToast("点击放置圆石");
      syncUI();
    };
    for(const id of [homeId,dockId])document.getElementById(id).addEventListener("click",act);
  }

  function handleExcavateWing(wingId) {
    const res = Sim.excavateWing(state, wingId);
    if (!res.ok) showToast(res.reason, true);
    else {
      if (Sfx.buildWall) Sfx.buildWall();
      if (Sfx.deploy) Sfx.deploy();
      showToast(`⛏ 扩建【${res.wing.name}】成功！+${res.wing.brickReward}建材、新宝箱${res.foundWing?"，发现蝠巢侧室！另得蝠翼×1":""}${res.foundBook?"，发现《铁壁硬化》武技书×1（见战利品背包）":""}`);
      // Expansion changes terrain, not the player's camera selection.
    }
    syncUI();
  }
  document.getElementById("btnExpandEast").addEventListener("click", () => handleExcavateWing("east"));
  document.getElementById("btnExpandSouth").addEventListener("click", () => handleExcavateWing("south"));
  document.getElementById("btnIntermExpandEast").addEventListener("click", () => handleExcavateWing("east"));
  document.getElementById("btnIntermExpandSouth").addEventListener("click", () => handleExcavateWing("south"));

  document.getElementById("btnResetMaze").addEventListener("click", () => {
    const res = Sim.resetDungeonLayout(state);
    if (res.ok) showToast("已恢复推荐九曲迷宫布局！");
    else showToast(res.reason || "仅准备期可重置", true);
    syncUI();
  });

  document.querySelectorAll(".dir-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      pendingBoulderDir = { dx: Number(btn.dataset.dx), dy: Number(btn.dataset.dy) };
      document.querySelectorAll(".dir-btn").forEach(b => b.classList.toggle("active", b === btn));
    });
  });

  // Custom Slot Reels interaction
  document.querySelectorAll(".reel-arrow").forEach((btn) => {
    btn.addEventListener("click", () => {
      const slot = btn.dataset.slot;
      const dir = Number(btn.dataset.dir);
      const map = {
        head: [Sim.HEADS, state.inventory.heads, "headId"],
        body: [Sim.BODIES, state.inventory.bodies, "bodyId"],
        leg:  [Sim.LEGS, state.inventory.legs, "legId"]
      };
      const [pool, inv, benchKey] = map[slot];
      const available = pool.filter(x => inv.includes(x.id));
      if (available.length === 0) return;
      const curIdx = available.findIndex(x => x.id === state.bench[benchKey]);
      const nxtIdx = (curIdx === -1 ? 0 : (curIdx + dir + available.length) % available.length);
      state.bench[benchKey] = available[nxtIdx].id;
      openDrawerSlot = null;
      syncUI();
    });
  });

  [
    ["pickHeadBtn", "head"],
    ["pickBodyBtn", "body"],
    ["pickLegBtn", "leg"]
  ].forEach(([btnId, slotKey]) => {
    document.getElementById(btnId).addEventListener("click", (e) => {
      e.stopPropagation();
      openDrawerSlot = openDrawerSlot === slotKey ? null : slotKey;
      syncSlotReels();
    });
  });
  window.addEventListener("click", () => {
    if (openDrawerSlot) { openDrawerSlot = null; syncSlotReels(); }
  });

  function toggleBossRallyMode() {
    if(selectedUnit?.kind!=="boss")return;
    if(mode==="command_boss_rally"){mode="normal";showToast("已取消号令集结");}
    else if(state.phase==="battle" && (state.bossRallyCd||0)===0 &&
      !state.bossOrder?.path?.length && !state.homeBossReturn &&
      state.homeSpinJob?.operatorId!=="boss") {
      mode="command_boss_rally";
      showToast("📯 点击号角范围内的地面，让附近最多3只魔偶集结。Esc取消。");
    } else showToast("Aldren 尚无法吹响号角：需在战斗中站稳且冷却结束",true);
    syncUI();
  }
  document.getElementById("btnBossRallyQuick").addEventListener("click",toggleBossRallyMode);

  function groundRecoveryTarget(wx,wy){
    return (state.corpses||[]).filter(cp=>["head","legs","wing"].includes(cp.kind)&&cp.partId&&cp.hp>0&&!cp.ashed)
      .map(cp=>({cp,d:Math.min(Math.hypot(cp.x-wx,cp.y-wy),Math.hypot(cp.x-wx,cp.y-(cp.zOffset||0)-wy))}))
      .filter(a=>a.d<=24).sort((a,b)=>a.d-b.d)[0]?.cp||null;
  }
  function groundWreckageTarget(wx,wy){
    return (state.corpses||[]).filter(cp=>cp.kind==="remains")
      .map(cp=>({cp,d:Math.min(Math.hypot(cp.x-wx,cp.y-wy),Math.hypot(cp.x-wx,cp.y-(cp.zOffset||0)-wy))}))
      .filter(a=>a.d<=32).sort((a,b)=>a.d-b.d)[0]?.cp||null;
  }
  function collectLoosePart(cp){
    const r=Sim.collectGroundPart(state,cp.id);showToast(r.reason,!r.ok);
    if(r.ok)saveProgress("回收地面零件");syncUI();
  }
  function commandSelectedAt(wx, wy, attackOnly = false) {
    if(selectedUnit?.kind==='boss'&&state.phase==='battle'){
      const target=pickAttackHero(wx,wy);
      if(target){
        const r=Sim.setOwnerArcaneTarget(state,target.id);
        showToast(r.reason,!r.ok);if(r.ok){mode='normal';saveProgress('指定攻击目标');}syncUI();return;
      }
    }
    if(state.homeLevel&&!attackOnly&&["boss","monster"].includes(selectedUnit?.kind)){
      const carrier=selectedUnit.kind==="boss"?"boss":selectedUnit.id;
      const wreck=state.monsters.find(m=>m.id!==carrier&&!m.nativeKind&&!m.awayOnRaid&&(m.bodyHp<=0||m.headHp<=0)&&Math.hypot(m.x-wx,m.y-wy)<=29);
      if(wreck){const r=Sim.requestFrameRecovery(state,carrier,wreck.id);showToast(r.reason,!r.ok);if(r.ok)saveProgress("运回失能魔偶");syncUI();return;}
    }
    if(state.homeLevel&&!attackOnly&&selectedUnit?.kind==="boss"){
      const cp=groundRecoveryTarget(wx,wy);
      if(cp){if(state.phase==="prep"){collectLoosePart(cp);return;}
        const r=Sim.requestOwnerPartRecovery(state,cp.id);showToast(r.reason,!r.ok);if(r.ok)saveProgress("Aldren 回收零件");syncUI();return;}
    }
    if(selectedUnit?.kind==="friendly_group"){
      const target=groupAttackTarget(wx,wy);
      if(target){groupTargetCommand(target);return;}
      if(attackOnly){showToast("请选择敌人、圆石或炸弹",true);return;}
      groupMoveCommand(wx,wy);return;
    }
    // No friendly-fire attack buttons or part-selection UI. Only the Lord may
    // deliberately hit an ally, and only outside combat. First right-click
    // asks for confirmation; a second on the same living ally is required.
    if(state.homeLevel && selectedUnit?.kind==="boss" && !attackOnly && state.phase!=="prep")pendingBossStrike=null;
    if(state.homeLevel && selectedUnit?.kind==="boss" && !attackOnly && state.phase==="prep"){
      const ally=state.monsters.find(m=>m.bodyHp>0&&!m.awayOnRaid&&
        Math.hypot((seatedVisual(m.seat)?.x??m.x)-wx,
                   (seatedVisual(m.seat)?.y??m.y)-wy)<=32);
      if(ally){
        const now=performance.now();
        if(pendingBossStrike?.targetId!==ally.id || now>pendingBossStrike.expiresAt){
          pendingBossStrike={targetId:ally.id,expiresAt:now+4000};
          showToast("⚠ 这是己方魔偶。4秒内再次右键同一只，才会真的攻击；点别处取消");
          return;
        }
        pendingBossStrike=null;
        const result=Sim.strikeFriendlyMonster(state,"boss",ally.id);
        showToast(result.reason,!result.ok);
        if(result.ok)saveProgress("Aldren 攻击己方魔偶");
        syncUI();return;
      }
      pendingBossStrike=null;
    }

    // Right-click the gate with a selected commander to physically operate it.
    if(state.homeLevel&&state.phase==="battle"&&!attackOnly&&
       ["boss","monster"].includes(selectedUnit?.kind)){
      const d=state.frontDoor;
      if(d&&!d.demolished&&wx>=d.x-12&&wx<=d.x+d.w+12&&wy>=d.y-12&&wy<=d.y+d.h+12){
        const r=Sim.issueFrontDoorOperation(state,selectedUnit.kind==="boss"?"boss":selectedUnit.id);
        showToast(r.reason,!r.ok);if(r.ok)saveProgress("战斗大门指令");syncUI();return;
      }
    }

    const targetedCell=state.homeLevel&&!attackOnly?DMap.worldToCell(wx,wy):null;
    const targetTile=targetedCell?DMap.getCell(state.map,targetedCell.c,targetedCell.r):null;
    if(state.homeLevel&&!attackOnly&&selectedUnit?.kind==='boss'&&Sim.hitsHomeBath(state,wx,wy)){
      const r=Sim.requestBossBath(state);showToast(r.reason,!r.ok);if(r.ok)saveProgress('Aldren 泡澡');syncUI();return;
    }
    if(targetTile?.fixtureId==="bed" && selectedUnit?.kind==="boss"){
      const r=Sim.requestBossRest(state);
      showToast(r.reason,!r.ok);if(r.ok)mode="normal";syncUI();return;
    }
    const f = state.homeLevel && !attackOnly ? state.map.homeFurniture.find(f=>!f.removed&&wx>=f.c*DMap.TILE&&wx<(f.c+f.w)*DMap.TILE&&wy>=f.r*DMap.TILE&&wy<(f.r+f.h)*DMap.TILE&&["chair","throne","sofa"].includes(f.type)) : null;
    if(f && selectedUnit && ["boss","monster"].includes(selectedUnit.kind)){
      const r=Sim.issueSeatOrder(state,selectedUnit.kind==="boss"?"boss":selectedUnit.id,f.id);
      showToast(r.reason,!r.ok);if(r.ok)mode="normal";syncUI();return;
    }
    if(selectedUnit?.kind==="boss"){
      if(attackOnly){
        const stone=pickAttackStone(wx,wy);
        if(stone){const r=Sim.setOwnerArcaneOrder(state,stone.x,stone.y);if(r.ok){state.bossArcaneOrder.targetStoneId=stone.id;mode="normal";}showToast(r.ok?"已指定攻击圆石":r.reason,!r.ok);syncUI();return;}
        const h=pickAttackHero(wx,wy);
        if(!h){showToast("请选择一名仍在战斗的勇者",true);return;}
        const r=Sim.setOwnerArcaneTarget(state,h.id);
        showToast(r.reason,!r.ok);if(r.ok){mode="normal";saveProgress("指定攻击目标");}syncUI();return;
      }
      const res=Sim.issueBossMove(state,wx,wy);
      showToast(res.reason,!res.ok);syncUI();return;
    }
    if (!selectedUnit || selectedUnit.kind !== "monster") { showToast("请先左键选中一只魔偶", true); return; }
    if(!attackOnly){
      const stone=(state.boulders||[]).find(b=>b.toy&&!b.sourceTrapId&&!b.pitState&&!b.airborne&&b.life>0&&Math.hypot(b.x-wx,b.y-wy)<=b.radius+5);
      if(stone){const r=Sim.issueStonePush(state,selectedUnit.id,stone.id);showToast(r.reason,!r.ok);syncUI();return;}
    }
    const bomb=state.phase==="battle"?pickAttackBomb(wx,wy):null;
    if(bomb){
      const r=Sim.issueMonsterOrder(state,selectedUnit.id,"shoot_bomb",{targetId:bomb.id});
      showToast(r.reason,!r.ok);if(r.ok){mode="normal";saveProgress("已瞄准炸弹");}syncUI();return;
    }
    const target = pickAttackHero(wx,wy);
    const stone=attackOnly&&!target?pickAttackStone(wx,wy):null;
    if(stone){const r=Sim.issueMonsterOrder(state,selectedUnit.id,"attack_stone",{targetId:stone.id});showToast(r.reason,!r.ok);if(r.ok)mode="normal";syncUI();return;}
    if (attackOnly && !target) { showToast("请选择敌人、圆石或炸弹", true); return; }
    const cell = DMap.worldToCell(wx, wy);
    const tile = DMap.getCell(state.map,cell.c,cell.r);
    const point = tile && !tile.wall ? DMap.cellToWorld(cell.c,cell.r) : { x: wx, y: wy };
    const res = Sim.issueMonsterOrder(state, selectedUnit.id, target ? "attack" : "move", target ? { targetId: target.id } : point);
    if (res.ok) { mode = "normal"; showToast(target ? "已指定攻击目标" : tr("已下达移动指令","Move ordered")); }
    else showToast(res.reason, true);
    syncUI();
  }

  function findMonsterRailLoad(s, m) {
    if (!m?.ceilingRailId) return null;
    for (const rail of Sim.ceilingRails(s)) {
      if (rail.id !== m.ceilingRailId) continue;
      const load = rail.loads.find(l => l.kind === "monster" && l.objectId === m.id);
      if (load) return { rail, load };
    }
    return null;
  }

  function drawCeilingRailHoists(g, s, t) {
    const rails = Sim.ceilingRails(s);
    if (!rails.length) return;
    const riders = new Map();
    for (const h of s.heroes || []) {
      if (h.active && !h.ko && h.hp > 0 && h.railRide) riders.set(h.railRide.loadId, h);
    }
    g.save();
    for (const rail of rails) {
      for (const l of rail.loads) {
        const o = Sim.railObject(s, l);
        if (!o) continue;
        const p = Sim.railPoint(rail, l.pos);
        const sx = l.swingX || 0, sy = l.swingY || 0;
        const ax = p.x + sx;
        const crownLift = l.kind === "stone" ? (o.arcHeight||0) + (o.radius || 22) * 0.85
          : l.kind === "monster" ? Math.min(68, Sprites.getModularHeadHeight(o) * 0.56)
          : l.kind === "mimic" ? 50 : 34;
        const ay = p.y + sy - crownLift;
        const powered = l.powered !== false && !rail.powerOff;
        const isSelLoad = l.id === selectedRailLoadId && mode === "rail_control";

        // Motorized overhead trolley carriage
        g.fillStyle = powered ? "#5a5e68" : "#704b42";
        g.strokeStyle = isSelLoad ? "#f4d18c" : powered ? "#aab5bb" : "#b77c68";
        g.lineWidth = 2.6;
        g.beginPath(); g.roundRect(p.x - 14, p.y - 30, 28, 18, 4); g.fill(); g.stroke();
        g.fillStyle = powered ? "#7ef3ff" : "#5e362c";
        g.beginPath(); g.arc(p.x, p.y - 21, 3.2, 0, Math.PI * 2); g.fill();

        // Suspension cable connecting carriage to the magnetic emitter
        const capY = ay - 4;
        g.lineCap = "round";
        g.strokeStyle = "#191620"; g.lineWidth = 4.6;
        g.beginPath(); g.moveTo(p.x, p.y - 12); g.lineTo(ax, capY - 4); g.stroke();
        g.strokeStyle = powered ? "#b8c6d1" : "#876e66"; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(p.x, p.y - 12); g.lineTo(ax, capY - 4); g.stroke();

        // Symbolic arcane mag-emitter cap (compact bell + tiny side rings)
        g.fillStyle = powered ? "#4e5c6b" : "#5c4a45";
        g.strokeStyle = "#191620"; g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(ax - 10, capY + 1); g.lineTo(ax - 7, capY - 6);
        g.lineTo(ax + 7, capY - 6); g.lineTo(ax + 10, capY + 1);
        g.closePath(); g.fill(); g.stroke();
        g.fillStyle = "#d99b44";
        g.fillRect(ax - 8, capY - 2, 16, 3);
        for (const side of [-1, 1]) {
          g.strokeStyle = "#d99b44"; g.lineWidth = 1.8;
          g.beginPath(); g.arc(ax + side * 11, capY - 2, 2.3, 0, Math.PI * 2); g.stroke();
        }
        if (powered) {
          const pulse = 0.72 + Math.sin(t * 5.2) * 0.25;
          g.strokeStyle = `rgba(126, 243, 255, ${(0.82 * pulse).toFixed(2)})`;
          g.lineWidth = 2.2;
          g.beginPath(); g.arc(ax, capY + 4, 12, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
          g.strokeStyle = `rgba(255, 226, 148, ${(0.65 * pulse).toFixed(2)})`;
          g.lineWidth = 1.4;
          g.beginPath(); g.arc(ax, capY + 4, 8.5, Math.PI * 1.18, Math.PI * 1.82); g.stroke();
        }

        // Subtle traction tether for adventurers actively riding this carrier
        const rider = riders.get(l.id);
        if (rider) {
          g.strokeStyle = powered ? "rgba(191, 225, 244, 0.75)" : "rgba(183, 124, 104, 0.6)";
          g.lineWidth = 1.8; g.setLineDash([4, 3]);
          g.beginPath(); g.moveTo(ax, capY + 2); g.lineTo(rider.x, rider.y - 38); g.stroke();
          g.setLineDash([]);
        }
      }
    }
    g.restore();
  }


  canvas.addEventListener("contextmenu", (evt) => {
    evt.preventDefault();
    if(workerLab?.active){
      const {lx,ly}=canvasToLogical(evt),{wx,wy}=logicalToWorld(lx,ly);
      const faucet=state.traps.find(t=>t.type==='t_faucet'&&Math.hypot(t.x-wx,t.y-wy)<32);
      if(faucet)workerLab.command('faucet',faucet.id);
      else if(selectedUnit?.kind==='boss')workerLab.command('ownerMove',wx,wy);
      else if(selectedUnit?.kind==='monster'){
        const target=pickAttackHero(wx,wy),cell=DMap.worldToCell(wx,wy),tile=DMap.getCell(state.map,cell.c,cell.r);
        workerLab.command('monster',selectedUnit.id,target?'attack':'move',target?{targetId:target.id}:tile&&!tile.wall?DMap.cellToWorld(cell.c,cell.r):{x:wx,y:wy});
      }
      return;
    }
    if(mode==="build_furniture"){mode="normal";syncUI();return;}
    if(mode==='normal'&&selectedUnit?.kind==='monster'&&state.monsters.some(m=>m.id===selectedUnit.id&&m.bodyHp<=0)){
      showToast(tr('该单位已死亡，布防阶段可在右侧清理遗骸','This unit is dead. Clear its remains in the Unit panel during preparation.'),true);syncUI();return;
    }
    if(mode!=="normal"){
      wallDraft=null;repairDraft=null;pendingBossStrike=null;
      mode="normal";structureMoveSource=null;selectedChestId=null;warehouseDraft=null;patrolDraft=[];patrolOwner=null;aimingBoulder=false;boulderAnchor=null;syncUI();return;
    }
    if(selectedUnit?.kind==='boss'&&state.phase==='battle'){
      const {lx,ly}=canvasToLogical(evt),{wx,wy}=logicalToWorld(lx,ly);
      if(pickAttackHero(wx,wy)){commandSelectedAt(wx,wy,true);return;}
    }
    if(selectedUnit?.kind==="friendly_group"){
      const {lx,ly}=canvasToLogical(evt),{wx,wy}=logicalToWorld(lx,ly);
      const target=groupAttackTarget(wx,wy);if(target){groupTargetCommand(target);return;}
    }
    if(state.homeLevel&&["prep","battle"].includes(state.phase)){
      const {lx,ly}=canvasToLogical(evt),{wx,wy}=logicalToWorld(lx,ly),cp=groundRecoveryTarget(wx,wy);
      if(["boss","monster"].includes(selectedUnit?.kind)&&!(state.phase==="battle"&&pickAttackHero(wx,wy))){
        const carrier=selectedUnit.kind==="boss"?"boss":selectedUnit.id;
        const wreck=state.monsters.find(m=>m.id!==carrier&&!m.nativeKind&&!m.awayOnRaid&&(m.bodyHp<=0||m.headHp<=0)&&Math.hypot(m.x-wx,m.y-wy)<=24);
        if(wreck&&!cp){commandSelectedAt(wx,wy);return;}
      }
      if(cp&&!(state.phase==="battle"&&(pickAttackHero(wx,wy)||pickAttackBomb(wx,wy)))){
        if(state.phase==="prep"){collectLoosePart(cp);return;}
        if(selectedUnit?.kind==="boss"){commandSelectedAt(wx,wy);return;}
        if(selectedUnit?.kind==="monster"){
          const r=Sim.queueMonsterCommand(state,selectedUnit.id,"part",{x:cp.x,y:cp.y,targetId:cp.id});
          showToast(r.ok?(r.cancelled?"已撤销这条右键指令":"已下达回收指令"):r.reason,!r.ok);if(r.ok)saveProgress("回收零件指令");syncUI();return;
        }
        if(selectedUnit?.kind==="friendly_group"){
          const m=selectedGolems().filter(m=>Sim.canCarryGroundPart(m,cp)).sort((a,b)=>Math.hypot(a.x-cp.x,a.y-cp.y)-Math.hypot(b.x-cp.x,b.y-cp.y))[0];
          if(m){const r=Sim.queueMonsterCommand(state,m.id,"part",{x:cp.x,y:cp.y,targetId:cp.id});showToast(r.ok?"已下达回收指令":r.reason,!r.ok);if(r.ok)saveProgress("回收零件指令");syncUI();return;}
        }
        showToast("战斗中需要派人员回收，并运回储藏室",true);return;
      }
    }
    if(state.homeLevel){
      const {lx,ly}=canvasToLogical(evt),{wx,wy}=logicalToWorld(lx,ly);
      const chest=state.chests.find(ch=>!ch.mimicTrapId&&Math.hypot(ch.x-wx,ch.y-wy)<48);
      if(chest){
        if(!chest.looted){const r=Sim.openHomeChest(state,chest.id);if(!r.ok){showToast(r.reason,true);return;}const rewards=[];if(r.gold)rewards.push(`${r.gold}金`);if(r.itemName)rewards.push(r.itemName);showToast(rewards.length?`获得 ${rewards.join(" + ")}`:"宝箱已打开");saveProgress("开启宝箱");}
        selectedUnit={kind:"opened_chest",id:chest.id};selectedFurnitureId=null;setBotTab("inspect");syncUI();if(!chestExploreLessonPending())revealFurnitureInspector();return;
      }
      const f=(state.map.homeFurniture||[]).find(f=>f.type==="empty_chest"&&!f.removed&&wx>=f.c*DMap.TILE&&wx<(f.c+f.w)*DMap.TILE&&wy>=f.r*DMap.TILE&&wy<(f.r+f.h)*DMap.TILE);
      if(f){selectedUnit=null;selectedFurnitureId=f.id;setBotTab("inspect");syncUI();revealFurnitureInspector();return;}
    }
    if(selectedUnit?.kind==="friendly_group"){
      const {lx,ly}=canvasToLogical(evt),{wx,wy}=logicalToWorld(lx,ly);
      groupMoveCommand(wx,wy);return;
    }
    if(selectedUnit?.kind==="monster"&&!evt.altKey&&!evt.shiftKey&&!evt.ctrlKey){
      const {lx,ly}=canvasToLogical(evt),{wx,wy}=logicalToWorld(lx,ly);
      const stone=(state.boulders||[]).find(b=>b.toy&&!b.sourceTrapId&&!b.pitState&&!b.airborne&&b.life>0&&Math.hypot(b.x-wx,b.y-wy)<=b.radius+5);
      if(stone){const r=Sim.issueStonePush(state,selectedUnit.id,stone.id);showToast(r.reason,!r.ok);syncUI();return;}
    }
    // A selected golem receives movement orders even when the destination is a trap.
    // Deselect it (or use the assigned number key) to operate mechanisms.
    if(Board&&state.homeLevel&&(evt.altKey||selectedUnit?.kind!=="monster")){
      const {lx,ly}=canvasToLogical(evt),{wx,wy}=logicalToWorld(lx,ly);
      const device=Board.pick(state,wx,wy);
      if(device){const r=evt.altKey?Board.restoreAuto(state,device):Board.direct(state,device);showToast(r.reason,!r.ok);syncUI();return;}
    }
    if(!selectedUnit||!["monster","boss"].includes(selectedUnit.kind))return;
    const { lx, ly } = canvasToLogical(evt);
    const { wx, wy } = logicalToWorld(lx, ly);
    if(state.homeLevel&&selectedUnit?.kind==="monster"&&!evt.ctrlKey){
      if(state.phase==="battle"&&pickAttackBomb(wx,wy)){commandSelectedAt(wx,wy,true);return;}
      const ampPickup=(state.pickups||[]).find(p=>Math.hypot(p.x-wx,p.y-wy)<30&&(p.gold>0||p.ampDrop&&
        (p.items||[]).some(it=>Sim.getLootDef(it.id||it)?.kind==="amp")));
      const corpse=state.corpses.find(cp=>["head","legs","wing"].includes(cp.kind)&&cp.partId&&cp.hp>0&&!cp.ashed&&Math.hypot(cp.x-wx,cp.y-wy)<29);
      const target=pickAttackHero(wx,wy);
      const tile=DMap.getCell(state.map,DMap.worldToCell(wx,wy).c,DMap.worldToCell(wx,wy).r);
      const point=tile&&!tile.wall?DMap.cellToWorld(DMap.worldToCell(wx,wy).c,DMap.worldToCell(wx,wy).r):{x:wx,y:wy};
      const kind=state.phase==="battle"&&target?"attack":ampPickup?"pickup":corpse?"part":target?"attack":"move";
      const obj=kind==="attack"?target:kind==="pickup"?ampPickup:kind==="part"?corpse:point;
      if(kind==="move"||kind==="attack"){commandSelectedAt(wx,wy);return;}
      const res=Sim.queueMonsterCommand(state,selectedUnit.id,kind,{x:obj.x,y:obj.y,targetId:kind==="move"?null:obj.id});
      showToast(!res.ok?res.reason:res.cancelled?"已撤销这条右键指令":kind==="part"?"已下令：缺件则补装，否则携带（再次右键撤销）":"已加入右键指令队列（再次右键撤销）",!res.ok);
      if(res.ok)saveProgress("右键指令队列");
      syncUI();return;
    }
    commandSelectedAt(wx, wy);
  });

  // Shift is a tactical multi-select modifier, not browser text selection.
  // Keep normal text selection/editing available and never cancel the game click.
  document.addEventListener("mousedown",evt=>{
    if(evt.button!==0||!evt.shiftKey||!["prep","battle"].includes(state.phase))return;
    if(evt.target?.closest?.("input,textarea,select")||evt.target?.isContentEditable)return;
    evt.preventDefault();
    window.getSelection()?.removeAllRanges();
  },true);

  canvas.addEventListener("mousedown", (evt) => {
    cachedCanvasRect = canvas.getBoundingClientRect();
    if (evt.button === 1) {
      repairDraft=null;
      const { lx, ly } = canvasToLogical(evt);
      dragging = true;
      dragMoved = false;
      dragButtonMask = 4;
      dragStart = { x: lx, y: ly, camX: cam.x, camY: cam.y };
      canvas.classList.add("dragging");
      evt.preventDefault();
      return;
    }
    if (evt.button !== 0) return;
    const { lx, ly } = canvasToLogical(evt);
    if(workerLab?.active){dragging=true;dragMoved=false;dragStart={x:lx,y:ly,camX:cam.x,camY:cam.y};canvas.classList.add('dragging');return;}
    if(mode==="repair_structure"){
      cancelCameraDrag();
      if(state.phase==="prep"){
        const p=logicalToWorld(lx,ly);
        repairDraft={x:p.wx,y:p.wy,lx,ly,state};
        hoverWorld={x:p.wx,y:p.wy};
      }
      evt.preventDefault();return;
    }
    if(!evt.shiftKey){
      const marker=window.EnemyEdgeIndicators?.hit(enemyEdgeMarkers,lx,ly);
      if(marker&&locateEnemyEdge(marker)){evt.preventDefault();return;}
    }
    if((mode==="place_trap"||["build_wall","build_barricade"].includes(mode))&&evt.shiftKey){mode="normal";aimingBoulder=false;boulderAnchor=null;wallDraft=null;}
    if(state.phase==="prep"&&["build_wall","build_barricade"].includes(mode)){
      const p=logicalToWorld(lx,ly);wallDraft={...DMap.worldToCell(p.wx,p.wy),lx,ly,mode};evt.preventDefault();return;
    }
    if(Board&&state.homeLevel&&state.phase==="prep"&&boardMouseMode==="restore"){
      const p=logicalToWorld(lx,ly),device=Board.pick(state,p.wx,p.wy);
      const result=Board.restoreAuto(state,device);
      showToast(result.reason,!result.ok);if(result.ok)saveProgress("机关恢复自动");
      syncUI();evt.preventDefault();return;
    }
    if(Board&&state.homeLevel&&state.phase==="prep"&&boardMouseMode==="select"){
      const p=logicalToWorld(lx,ly);
      groupingDrag=true;groupingDragStart={x:lx,y:ly};
      Board.beginBox(p.wx,p.wy,true);evt.preventDefault();return;
    }
    if(mode==="normal"&&state.homeLevel&&["prep","battle"].includes(state.phase)&&!evt.shiftKey){
      const p=logicalToWorld(lx,ly);
      const m=(state.reflectors||[]).find(m=>m.hp>0&&Math.hypot(m.x-p.wx,m.y-p.wy)<30);
      if(m){
        reflectorDrag={id:m.id,x:lx,y:ly,moved:false};
        Board?.clearSelection();
        selectedUnit={kind:"reflector",id:m.id};
        evt.preventDefault();return;
      }
    }
    const tDef = mode === "place_trap" ? Sim.getTrapDef(pendingTrapId) : null;
    if(Board&&state.homeLevel&&mode==="normal"&&evt.shiftKey&&evt.ctrlKey){
      const {wx,wy}=logicalToWorld(lx,ly);
      groupingDrag=true;groupingDragStart={x:lx,y:ly};Board.beginBox(wx,wy,true);evt.preventDefault();return;
    }
    if(mode==="build_toy_belt"&&evt.shiftKey){mode="normal";Board?.clearSelection();selectedUnit=null;}
    if(mode==="normal"&&["prep","battle"].includes(state.phase)&&((dragMode==="pan"&&evt.shiftKey)||(dragMode==="box"&&!evt.shiftKey))){
      const {wx,wy}=logicalToWorld(lx,ly);
      const device=Board&&state.homeLevel&&state.phase==="prep"?Board.pick(state,wx,wy):null;
      const actor=!!friendlyActorPick(wx,wy);      // Starting on a mechanism (without a unit in front of it) selects
      // mechanisms; empty-space rectangles resolve by their actual contents.
      friendlyDrag={x:wx,y:wy,lx,ly,ids:[...friendlySelectionIds()],
        plainBox:dragMode==="box"&&!evt.shiftKey,
        preferDevices:!!device&&!actor||selectedUnit?.kind==="mechanism_group"&&!actor,
        preferActors:actor};
      hoverWorld={x:wx,y:wy};evt.preventDefault();return;
    }
    if(tDef){
      aimingBoulder=true;boulderAnchor=logicalToWorld(lx,ly);evt.preventDefault();return;
    }
    dragging = true;
    dragMoved = false;
    dragButtonMask = 1;
    dragStart = { x: lx, y: ly, camX: cam.x, camY: cam.y };
    canvas.classList.add("dragging");
  });

  window.addEventListener("mousemove", (evt) => {
    const { lx, ly } = canvasToLogical(evt);
    const wPos = logicalToWorld(lx, ly);
    hoverWorld = { x: wPos.wx, y: wPos.wy };
    if(repairDraft){
      if(!(evt.buttons&1)||mode!=="repair_structure"||state.phase!=="prep"||repairDraft.state!==state)repairDraft=null;
      return;
    }
    if(friendlyDrag)return;
    if(groupingDrag&&Board)Board.moveBox(wPos.wx,wPos.wy);
    if(reflectorDrag){
      if(Math.hypot(lx-reflectorDrag.x,ly-reflectorDrag.y)>5)reflectorDrag.moved=true;
      if(reflectorDrag.moved)Sim.setReflectorSlide(state,reflectorDrag.id,wPos.wx,wPos.wy);
      return;
    }
    if (dragging) {
      // A release outside the iframe may not deliver mouseup to the game.
      if(!(evt.buttons&dragButtonMask)){cancelCameraDrag();return;}
      const dx = lx - dragStart.x;
      const dy = ly - dragStart.y;
      if (Math.hypot(dx, dy) > 5) dragMoved = true;
      if (dragMoved) {
        zoomAnim = null;
        cam.x = dragStart.camX - dx / cam.zoom;
        cam.y = dragStart.camY - dy / cam.zoom;
        clampCamera();
      }
    }
  });

  window.addEventListener("mouseup", (evt) => {
    if (evt.button !== 0 && !(evt.button === 1 && dragging)) return;
    if (evt.button === 1 && dragging) {
      dragging = false;
      dragMoved = false;
      dragButtonMask = 1;
      canvas.classList.remove("dragging");
      return;
    }
    const { lx, ly } = canvasToLogical(evt);
    const { wx, wy } = logicalToWorld(lx, ly);
    if(workerLab?.active){
      if(!dragging)return;dragging=false;canvas.classList.remove('dragging');
      if(dragMoved)return;
      const rect=canvas.getBoundingClientRect();if(evt.clientX<rect.left||evt.clientX>rect.right||evt.clientY<rect.top||evt.clientY>rect.bottom)return;
      const hit=pickVisibleActor(wx,wy,{livingOnly:true});const hero=state.heroes.find(h=>h.active&&Math.hypot(h.x-wx,h.y-wy)<34);
      selectedUnit=hit?{kind:hit.kind,id:hit.id}:hero?{kind:'hero',id:hero.id}:null;syncUI();return;
    }
    if(repairDraft){
      const start=repairDraft;repairDraft=null;
      if(mode!=="repair_structure"||state.phase!=="prep"||start.state!==state)return;
      const rect=canvas.getBoundingClientRect();
      if(evt.clientX<rect.left||evt.clientX>rect.right||evt.clientY<rect.top||evt.clientY>rect.bottom)return;
      applyRepairGesture(start,{x:wx,y:wy},Math.hypot(lx-start.lx,ly-start.ly)>5);
      return;
    }
    if(wallDraft){
      const start=wallDraft;wallDraft=null;
      if(mode!==start.mode||state.phase!=="prep")return;
      const end=DMap.worldToCell(wx,wy),material=mode==="build_barricade"?"wood":"stone";
      const cells=wallLine(start,end),batch=cells.length>1&&Math.hypot(lx-start.lx,ly-start.ly)>5;
      let built=0,removed=0,skipped=0,reason="";
      for(const c of batch?cells:[start]){
        const p=DMap.cellToWorld(c.c,c.r),site=Sim.inspectWallSite(state,p.x,p.y,material);
        if(!site.ok||site.action!=="built"){skipped++;reason=site.reason||"已有墙体或家具";continue;}
        const res=Sim.toggleWallAt(state,p.x,p.y,material);
        if(!res.ok){skipped++;reason=res.reason;continue;}
        if(res.action==="built")built++;else removed++;
      }
      if(built&&Sfx.buildWall)Sfx.buildWall();if(removed&&Sfx.removeWall)Sfx.removeWall();
      if(built||removed)saveProgress("墙体施工");
      if(batch)showToast(`已建造 ${built} 格墙体${skipped?` · 跳过 ${skipped} 格`:""}`,!built);
      else if(!built&&!removed)showToast(reason,true);
      syncUI();return;
    }
    if(friendlyDrag){
      const start=friendlyDrag;friendlyDrag=null;
      const small=Math.hypot(lx-start.lx,ly-start.ly)<7;
      if(start.plainBox&&small){
        dragging=true;dragMoved=false;
      }else{
      // Shift-click toggles membership; a drag starts a fresh unit selection.
      const ids=new Set(small?start.ids:[]),actors=friendlyActors();
      const inside=a=>a.x>=Math.min(start.x,wx)&&a.x<=Math.max(start.x,wx)&&a.y>=Math.min(start.y,wy)&&a.y<=Math.max(start.y,wy);
      const actorHit=small?friendlyActorPick(wx,wy,actors):null;      const actorHits=small?(actorHit?[actorHit]:[]):actors.filter(inside);
      const canGroup=Board&&state.homeLevel&&state.phase==="prep";
      const deviceHit=canGroup&&small?Board.pick(state,wx,wy):null;
      const deviceHits=canGroup&&!small?Board.devices(state).filter(inside):[];
      if(canGroup&&(deviceHit||deviceHits.length)&&
         (!actorHits.length||start.preferDevices&&!start.preferActors)){
        if(!["mechanism_group","trap","piston","belt"].includes(selectedUnit?.kind))Board.clearSelection();
        if(small)Board.select(state,deviceHit,{add:true,toggle:true});
        else Board.selectBox(state,start.x,start.y,wx,wy,true);
        openMechanismGroupInspector();syncUI();return;
      }
      if(small&&actorHit){if(ids.has(actorHit.id))ids.delete(actorHit.id);else ids.add(actorHit.id);}
      else for(const a of actorHits)ids.add(a.id);
      if(actorHits.length||!small&&["boss","monster","friendly_group"].includes(selectedUnit?.kind))setFriendlySelection([...ids]);
      return;
      }
    }
    if(reflectorDrag){
      if(reflectorDrag.moved)Sim.setReflectorSlide(state,reflectorDrag.id,wx,wy);
      reflectorDrag=null;setBotTab("inspect");syncUI();return;
    }
    if (aimingBoulder && boulderAnchor) {
      const anchor = boulderAnchor;
      aimingBoulder = false;
      boulderAnchor = null;
      if(mode!=="place_trap")return;
      const multi=["t_spikes","t_shock"].includes(pendingTrapId);
      const res=Sim.placeTrapArea(state,pendingTrapId,anchor.wx,anchor.wy,multi?wx:anchor.wx,multi?wy:anchor.wy,{mode:pendingTrapMode});
      if(res.ok){
        // Keep the selected trap tool active for repeated clicks or drags.
        selectedUnit=null;
        if(Sfx.deploy)Sfx.deploy();
        showToast(`已安装 ${res.traps.length} 格机关 · ${res.cost?res.cost+"金":"免费"} · ${res.power}电力`);saveProgress("布置陷阱");
      }else showToast(res.reason,true);
      syncUI();return;
    }

    if(groupingDrag&&Board){
      groupingDrag=false;
      const small=groupingDragStart&&Math.hypot(lx-groupingDragStart.x,ly-groupingDragStart.y)<7;
      groupingDragStart=null;
      const count=Board.finishBox(state,wx,wy);
      if(small&&boardMouseMode==="select"){
        const d=Board.pick(state,wx,wy);
        if(d)Board.select(state,d,{add:true});
      }
      openMechanismGroupInspector();
      showToast(Board.selectionCount()?"已选 "+Board.selectionCount()+" 个机关，点击右侧「编为N组」按钮":"未选中机关");
      syncUI();return;
    }
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove("dragging");
    if (dragMoved) return;


    const rect = canvas.getBoundingClientRect();
    if(Board&&state.homeLevel&&mode==="normal"&&evt.ctrlKey){
      const d=Board.pick(state,wx,wy);
      if(d){Board.select(state,d,{add:true,toggle:true});openMechanismGroupInspector();showToast("已选 "+Board.selectionCount()+" 个机关，点击右侧编组按钮");syncUI();return;}
    }
    if (evt.clientX < rect.left || evt.clientX > rect.right || evt.clientY < rect.top || evt.clientY > rect.bottom) return;
    if(selectedUnit?.kind==="mechanism_group"){Board.clearSelection();selectedUnit=null;boardMouseMode=null;}
    else if(Board&&["trap","piston","belt"].includes(selectedUnit?.kind))Board.clearSelection();
    if(selectedUnit?.kind==="friendly_group"&&!["command_move","command_attack"].includes(mode))selectedUnit=null;
    if(mode==="aim_direction"){
      if(!directedAim){mode="normal";return;}
      const a=directedAim,r=a.kind==="boss"?(a.repeat?Sim.setOwnerArcaneOrder(state,wx,wy):Sim.castOwnerArcane(state,wx,wy)):Sim.setDirectionalOrder(state,a.id,a.ability,wx,wy,a.repeat);
      showToast(r.reason,!r.ok);
      if(r.ok){directedAim=null;mode="normal";if(a.kind==="monster"||a.repeat)saveProgress("记住技能方向");}
      syncUI();return;
    }
    if(mode==="command_patrol"){
      if(!selectedUnit || selectedUnit.id!==patrolOwner){mode="normal";patrolDraft=[];return;}
      const c=DMap.worldToCell(wx,wy),p=DMap.cellToWorld(c.c,c.r);
      if(!DMap.isPointWalkable(p.x,p.y,24,state.gates,state.map)){showToast("请选择可通行的地面",true);return;}
      if(!patrolDraft.length){patrolDraft=[p];showToast("起点已标记，再点击巡逻终点");}
      else{
        const r=Sim.issueMonsterOrder(state,selectedUnit.id,"patrol",{points:[patrolDraft[0],p]});
        showToast(r.ok?"沿两点间道路往返，接敌后返回路线":r.reason,!r.ok);
        if(r.ok){mode="normal";patrolDraft=[];patrolOwner=null;}
      }syncUI();return;
    }
    if(mode==='erase_warehouse'){
      const c=DMap.worldToCell(wx,wy),result=Sim.removeWarehouseRoom(state,c.c,c.r);
      if(result.ok){if(!(state.warehouses||[]).length)mode='normal';saveProgress('撤销待命区');showToast('已撤销待命区，原有魔偶就地驻守；现在可重新划定');}
      else showToast(result.reason,true);
      syncUI();return;
    }
    if(['build_warehouse','build_room','build_road'].includes(mode)){
      const c=DMap.worldToCell(wx,wy);
      if(!warehouseDraft){warehouseDraft=c;syncUI();return;}
      const r=({build_warehouse:Sim.createWarehouseRoom,build_room:Sim.buildHomeRoom,build_road:Sim.paintHomeRoad})[mode](state,warehouseDraft.c,warehouseDraft.r,c.c,c.r);
      if(r.ok){warehouseDraft=null;mode='normal';saveProgress('场景施工');showToast(r.room?`${r.room.name}已规划 · ${r.room.slots.length} 个待命位${r.replaced?'（已覆盖旧区域，原魔偶就地驻守）':''}`:(r.removed?'已移除道路':`道路已铺设 · ${r.cost} 金`));}else showToast(r.reason,true);
      syncUI();return;
    }
    if(mode==="command_boss_rally") {
      const res=Sim.issueBossRally(state,wx,wy);
      if(res.ok)mode="normal";
      showToast(res.reason,!res.ok);
      syncUI();
      return;
    }
    const normalActorHit=mode==="normal"?pickVisibleActor(wx,wy):null;
    const livingActorHit=normalActorHit?.kind==="boss"||normalActorHit?.kind==="monster"&&state.monsters.some(m=>m.id===normalActorHit.id&&m.bodyHp>0);
    if(state.homeLevel&&mode==="normal"&&["prep","battle"].includes(state.phase)){
      const cp=groundRecoveryTarget(wx,wy);
      const actor=livingActorHit||state.phase==="battle"&&pickAttackHero(wx,wy);
      if(cp&&!actor){collectLoosePart(cp);return;}
      const wreck=groundWreckageTarget(wx,wy);
      if(wreck&&!actor&&state.phase==="prep"){
        const r=Sim.clearGroundWreckage(state,wreck.id);
        const isNative=wreck.prologueRemains||wreck.nativeRemains||wreck.partId==="native";
        showToast(r.ok?(isNative?tr("遗骸已清理","Remains cleared"):tr(r.materials?"遗骸已清理，回收1建材":"遗骸已清理",r.materials?"Wreckage cleared · +1 Material":"Wreckage cleared")):r.reason,!r.ok);
        if(r.ok){if(selectedUnit?.id===wreck.sourceMonsterId)selectedUnit=null;saveProgress(isNative?"清理魔物遗骸":"收殓魔偶遗骸");}
        syncUI();return;
      }
    }
    if(mode==="move_structure"){
      if(!structureMoveSource){
        let hit=Sim.structureMoveTarget(state,wx,wy);
        if(!state.machineDropped&&!state.machineCarrierId&&!state.machineStolen&&window.EstateProps.hitsMachine(state.map,wx,wy))hit={ok:true,kind:"machine"};
        if(hit.ok){structureMoveSource=hit;showToast(tr("点击目标位置放置","Click destination to place"));}
        else showToast(hit.reason,true);
      }else{
        const out=Sim.moveHomeStructure(state,structureMoveSource,wx,wy);
        if(out.ok){structureMoveSource=null;saveProgress("移动设施");}else showToast(out.reason,true);
      }
      syncUI();return;
    }
    if(mode==="demolish"){
      const hit=demolitionTarget(wx,wy),res=hit.ok?hit.run():hit;
      if(!res.ok)showToast(res.reason||tr("当前不能拆除","Cannot remove this object"),true);
      else{
        selectedUnit=null;selectedFurnitureId=null;Board?.clearSelection();boardMouseMode=null;
        if(res.action==="forgotten")showToast(res.reason);
        if(Sfx.removeWall)Sfx.removeWall();
        saveProgress("拆除建筑或机关");
      }
      // Keep the tool active, including after an invalid click.
      syncUI();return;
    }
    // Hidden battle loot must never swallow a character/command click.
    const pickup = state.phase==="battle"||livingActorHit?null:(state.pickups || []).find(p => Math.hypot(p.x-wx,p.y-wy) <= 33 / Math.max(.5,cam.zoom));
    if (pickup) {
      const r=Sim.collectPickup(state,pickup.id);
      if(!r.ok)showToast(r.reason,true);
      else{if(Sfx.coin)Sfx.coin();showToast(`收取 ${r.gold} 金${r.items.length ? "与物品" : ""}`);}
      syncUI();return;
    }

    if (mode === "command_skill" && selectedUnit?.kind === "monster" && pendingSkillId) {
      const hero = state.heroes.find(h => h.active && !h.ko && h.hp > 0 && Math.hypot(h.x - wx, h.y - wy) <= 38);
      const res = hero
        ? Sim.castMonsterSkillAtHero(state, selectedUnit.id, pendingSkillId, hero.id)
        : Sim.setDirectionalOrder(state, selectedUnit.id, pendingSkillId, wx, wy, false);
      showToast(res.reason || "已下达技能指令", !res.ok);
      if (res.ok) { mode = "normal"; pendingSkillId = null; }
      syncUI();
      return;
    }

    if (mode === "command_move" || mode === "command_attack") {
      commandSelectedAt(wx, wy, mode === "command_attack");
      return;
    }

    if(mode==="build_reflector"){
      const r=Sim.placeReflectorAt(state,wx,wy);
      showToast(r.ok?"◇ 反射镜已装好 · 点镜架旋转/沿滑轨移动":r.reason,!r.ok);
      if(r.ok){selectedUnit={kind:"reflector",id:r.reflector.id};mode="normal";setBotTab("inspect");saveProgress("搭建魔导镜");}
      syncUI();return;
    }
    if (["build_wall","build_barricade"].includes(mode)) {
      const res = Sim.toggleWallAt(state, wx, wy, mode==="build_barricade"?"wood":"stone");
      if (!res.ok) showToast(res.reason, true);
      else if (res.action === "built" && Sfx.buildWall) Sfx.buildWall();
      else if (res.action === "removed" && Sfx.removeWall) Sfx.removeWall();
      if(res.ok)saveProgress("墙体施工");
      syncUI();
      return;
    }
    if (mode === "build_gate_a" || mode === "build_gate_b") {
      const grp = mode === "build_gate_a" ? "A" : "B";
      const res = Sim.placeGateAt(state, grp, wx, wy);
      if (!res.ok) showToast(res.reason, true);
      else {
        if (Sfx.gateShift) Sfx.gateShift();
        showToast(res.action === "removed" ? `已拆除 ${grp} 组闸门` : `已放置 ${grp} 组机械闸门！`);
      }
      syncUI();
      return;
    }
    if(mode==='build_door_h'||mode==='build_door_v'){
      const res=Sim.buildHomeDoor(state,wx,wy,mode==='build_door_v');
      showToast(res.ok?'已建造双格门，点击门可开关':res.reason,!res.ok);syncUI();return;
    }
    if(["build_toy_stone","build_toy_piston","build_toy_belt"].includes(mode)){
      const action=({build_toy_stone:Sim.placeToyStoneAt,build_toy_piston:Sim.placeToyPistonAt,
        build_toy_belt:Sim.placeToyConveyorAt})[mode];      const res=action(state,wx,wy);
      if(!res.ok)showToast(res.reason,true);
      else showToast(mode==="build_toy_stone"?(res.action==="removed"?"圆石已收回":"已放置石球"):
        mode==="build_toy_piston"?(res.action==="removed"?"活塞已拆除":`活塞方向：${res.piston.direction}`):
        `动力方向：${res.direction||"已拆除"}`);
      if(res.ok){        if(res.action==="removed"){selectedUnit=null;Board?.clearSelection();}
        else{
          const kind=mode==="build_toy_stone"?"stone":mode==="build_toy_piston"?"piston":"belt";
          selectedFurnitureId=null;selectedUnit={kind,id:kind==="stone"?res.stone.id:kind==="piston"?res.piston.id:res.c+","+res.r};
          if(kind!=="stone"){const d=Board?.devices(state).find(d=>d.kind===kind&&(kind==="belt"?d.c+","+d.r:d.id)===selectedUnit.id);if(d)Board.select(state,d);}
          else Board?.clearSelection();
          setBotTab("inspect");if(kind!=="belt")mode="normal";
        }
        saveProgress("机关施工");
      }
      syncUI();return;
    }
    if (mode === "build_generator") {
      const res = Sim.placeGeneratorAt(state, wx, wy);
      if (!res.ok) showToast(res.reason, true);
      else if (res.action === "removed") {
        if (Sfx.removeWall) Sfx.removeWall();
        showToast("⚙ 发电机已回收至库存");saveProgress("拆除发电机");
      } else {
        if (Sfx.buildWall) Sfx.buildWall();
        selectedUnit = { kind: "generator", id: res.generator.id };
        showToast(`⚙ 地热发电机架设完成 (+${res.output}⚡)！`);saveProgress("建造发电机");
      }
      syncUI();
      return;
    }
    if (mode === "build_facility") {
      const res = Sim.paintTileAt(state, pendingFacilityId, wx, wy);
      if (!res.ok) showToast(res.reason, true);
      else if (Sfx.buildWall) Sfx.buildWall();
      syncUI();
      return;
    }
    if (mode === "move_chest") {
      if (!selectedChestId) {
        const hitChest = state.chests.find(ch => !ch.looted && !ch.mimicTrapId && Math.hypot(ch.x - wx, ch.y - wy) <= 42);
        if (hitChest) {
          beginChestCarry(hitChest);
        } else {
          showToast("请先点击一座未开启的宝箱", true);
        }
      } else {
        const res = Sim.moveChestTo(state, selectedChestId, wx, wy);
        if (res.ok) {
          selectedChestId = null;
          if(state.homeLevel)mode="normal";
          showToast("宝箱已放好");
          if(state.homeLevel)saveProgress('搬箱完成');
        } else {
          showToast(res.reason, true);
        }
      }
      syncUI();
      return;
    }

    if (mode === "deploy") {
      const res = Sim.deployBenchMonster(state, wx, wy);
      if (res.ok) {
        selectedUnit = { kind: "monster", id: res.monster.id };
        mode = "normal";
        if (Sfx.deploy) Sfx.deploy();
        showToast("✨ 魔偶已显化入阵！");
      } else {
        state.logs.unshift({ t: state.time.toFixed(1), text: `布置失败：${res.reason}` });
        showToast(res.reason, true);
      }
      syncUI();
      return;
    }

    if(mode==="build_furniture"){
      const res=Sim.placeHomeFurniture(state,pendingFurnitureId,wx,wy);
      showToast(res.ok?tr("家具已建造","Furniture built"):res.reason,!res.ok);
      if(res.ok){if(Sfx.deploy)Sfx.deploy();saveProgress("建造家具");}
      syncUI();return;
    }
    if (mode === "place_trap") {
      const res = Sim.placeTrap(state, pendingTrapId, wx, wy, { mode: pendingTrapMode, dirX: pendingBoulderDir.dx, dirY: pendingBoulderDir.dy });
      if (res.ok) {
        selectedUnit=null;
        if (Sfx.deploy) Sfx.deploy();
        showToast("⚡ 陷阱部署成功！");saveProgress("布置陷阱");
      } else {
        state.logs.unshift({ t: state.time.toFixed(1), text: `陷阱部署失败：${res.reason}` });
        showToast(res.reason, true);
      }
      syncUI();
      return;
    }

    // Actors are selectable even when they overlap furniture, the 777, or traps.
    // On a crowded map their real hit area takes precedence over scenery.
    const actorHit=mode==="normal"?normalActorHit:pickVisibleActor(wx,wy,{boss:false});
    if(actorHit?.kind==="boss"){selectBossAtPointer();return;}
    const hitMon=actorHit?.kind==="monster"?state.monsters.find(m=>m.id===actorHit.id):null;    if (hitMon) {
      if (selectedUnit && selectedUnit.kind === "monster" && selectedUnit.id === hitMon.id && mode === "normal") { selectedUnit = null; syncUI(); return; }
      selectedFurnitureId = null;selectedRoom=null;
      selectedUnit = { kind: "monster", id: hitMon.id };
      if (Sfx.select) Sfx.select();
      setBotTab("inspect");
      if (mode === "use_loot" && pendingLootUid) {
        const res = Sim.applyLootToMonster(state, pendingLootUid, hitMon.id);
        if (!res.ok) showToast(res.reason, true);
        else {showToast(res.carried!=null?"修复剂已分配":"📦 战利品已使用！");saveProgress("分配或使用道具");}
        mode = "normal";
        pendingLootUid = null;

      }
      syncUI();
      return;
    }

    const sc=state.phase==="prep"&&state.prepScout;
    if(sc&&!['intercepted','escaped'].includes(sc.status)&&Math.abs(sc.x-wx)<=30&&wy>=sc.y-65&&wy<=sc.y+30){
      selectedFurnitureId=null;Board?.clearSelection();selectedUnit={kind:"scout",id:sc.id};
      if(Sfx.select)Sfx.select();setBotTab("inspect");syncUI();return;
    }
    const hitHero = state.heroes.find(h => h.active && Math.hypot(h.x - wx, h.y - wy) <= 28);
    if (hitHero) {
      selectedUnit = { kind: "hero", id: hitHero.id };
      if (Sfx.select) Sfx.select();
      setBotTab("inspect");
      syncUI();
      return;
    }

    if(Board&&state.homeLevel&&mode==="normal"){
      const mimic=state.chests.find(ch=>ch.mimicTrapId&&Math.hypot(ch.x-wx,ch.y-wy)<32);
      if(mimic){Board.clearSelection();selectedFurnitureId=null;selectedUnit={kind:"trap",id:mimic.mimicTrapId};setBotTab("inspect");syncUI();return;}
      // Inspection is not limited to working, groupable mechanisms.
      const trapHit=state.traps.find(t=>!Sim.isPitBottomSpike(state,t)&&Math.abs(t.x-wx)<=39&&Math.abs(t.y-wy)<=39);
      const device=Board.pick(state,wx,wy);
      const stone=(state.boulders||[]).find(b=>b.toy&&!b.sourceTrapId&&b.life>0&&!b.pitState&&Math.hypot(b.x-wx,b.y-wy)<=b.radius);
      if(stone){Board.clearSelection();selectedFurnitureId=null;selectedUnit={kind:"stone",id:stone.id};setBotTab("inspect");syncUI();return;}
      if(trapHit){if(device?.kind==="trap"&&device.id===trapHit.id)Board.select(state,device);else Board.clearSelection();selectedFurnitureId=null;selectedUnit={kind:"trap",id:trapHit.id};setBotTab("inspect");syncUI();return;}
      if(device){Board.select(state,device);selectedFurnitureId=null;selectedUnit={kind:device.kind,id:device.kind==="belt"?device.c+","+device.r:device.id};
        setBotTab("inspect");syncUI();return;}
    }
    if(state.homeLevel && mode==="normal"){
      if(Sim.hitsHomeBath(state,wx,wy)){selectedUnit={kind:'bath',id:'home_bath'};selectedFurnitureId=null;setBotTab('inspect');syncUI();revealFurnitureInspector();return;}
      if(!state.machineDropped&&!state.machineCarrierId&&!state.machineStolen&&window.EstateProps.hitsMachine(state.map,wx,wy)){openHomeSpinModal(true);return;}
      if(window.EstateProps.hitsWorkshop(state.map,wx,wy)){
        openAssemblyModal(true);return;
      }
      if(Sim.isBatRoostWingReady && Sim.isBatRoostWingReady(state) && Math.hypot(wx-20.5*DMap.TILE,wy-24.85*DMap.TILE)<=56){
        const r=Sim.claimBatRoostWing(state);
        if(r.ok){
          if(Sfx.chest)Sfx.chest();
          showToast("🦇 获得【蝠翼组件】×1，已入拼装台");
          saveProgress("领取蝠翼");
          syncUI();
        }
        return;
      }
      const chest=state.chests.find(ch=>!ch.looted&&!ch.mimicTrapId&&Math.hypot(ch.x-wx,ch.y-wy)<48);
      if(chest){
        selectedUnit={kind:"closed_chest",id:chest.id};selectedFurnitureId=null;setBotTab("inspect");syncUI();revealFurnitureInspector();return;
      }
      const openedChest=state.chests.find(ch=>ch.looted&&!ch.mimicTrapId&&Math.hypot(ch.x-wx,ch.y-wy)<48);
      if(openedChest){
        selectedUnit={kind:"opened_chest",id:openedChest.id};
        selectedFurnitureId=null;
        setBotTab("inspect");
        syncUI();
        revealFurnitureInspector();
        return;
      }
    }
    if (state.homeLevel) {
      const seatedMon=state.monsters.find(m=>m.bodyHp>0 && m.seat?.status==="sitting" && Math.hypot(wx-seatedVisual(m.seat).x,wy-seatedVisual(m.seat).y)<=38);
      if(seatedMon){selectedUnit={kind:"monster",id:seatedMon.id};selectedFurnitureId=null;setBotTab("inspect");syncUI();return;}
      const furniture = state.map.homeFurniture.find(f => !f.removed && (
        wx >= f.c*DMap.TILE && wx < (f.c+f.w)*DMap.TILE && wy >= f.r*DMap.TILE && wy < (f.r+f.h)*DMap.TILE ||
        f.type==="shelf" && window.EstateProps.hitsShelf(f,DMap.TILE,wx,wy)));
      if (furniture) { selectedFurnitureId = furniture.id; selectedUnit = null; setBotTab("inspect"); syncUI(); revealFurnitureInspector(); return; }
    }
    const hitGate = state.gates.find(gt => wx >= gt.x + 8 && wx <= gt.x + gt.w - 8 && wy >= gt.y + 8 && wy <= gt.y + gt.h - 8);
    if (hitGate) {
      if(hitGate.builtDoor){selectedUnit={kind:'built_door',id:hitGate.id};selectedFurnitureId=null;setBotTab('inspect');syncUI();return;}
      if(hitGate.frontDoor){selectedUnit={kind:"door",id:hitGate.id};selectedFurnitureId=null;setBotTab("inspect");syncUI();return;}
      const res = Sim.toggleGateShift(state);
      if (!res.ok) showToast(res.reason, true);
      else showToast(state.gatePhase === 1 ? "⚙ 闸门 SHIFT：B组开 / A组关" : "⚙ 闸门 SHIFT：A组开 / B组关");
      syncUI();
      return;
    }

    const mirror=(state.reflectors||[]).find(m=>m.hp>0&&Math.hypot(m.x-wx,m.y-wy)<=32);
    if(mirror){selectedUnit={kind:"reflector",id:mirror.id};setBotTab("inspect");syncUI();return;}
    const hitTrap = state.traps.find(tr => !Sim.isPitBottomSpike(state,tr)&&Math.hypot(tr.x - wx, tr.y - wy) <= 32);
    if (hitTrap) {
      selectedUnit = { kind: "trap", id: hitTrap.id };
      setBotTab("inspect");
      syncUI();
      return;
    }

    const hitGen = (state.generators || []).find(gen => gen.hp > 0 && Math.hypot(gen.x - wx, gen.y - wy) <= 30);
    if (hitGen) {
      selectedUnit = { kind: "generator", id: hitGen.id };
      setBotTab("inspect");
      syncUI();
      return;
    }

    const hitCell = DMap.worldToCell(wx, wy);
    const clickedCell = DMap.getCell(state.map, hitCell.c, hitCell.r);
    if (clickedCell && clickedCell.rockWing && (state.phase === "prep" || state.phase === "intermission")) {
      if(state.homeLevel){selectedUnit={kind:"rock",id:clickedCell.rockWing};selectedFurnitureId=null;setBotTab("inspect");syncUI();return;}
      const wDef = (state.map.homeExpansionDefs || DMap.EXPANSION_WINGS)[clickedCell.rockWing];
      if (wDef && state.gold >= wDef.cost) {
        handleExcavateWing(clickedCell.rockWing);
        return;
      }
    }

    selectedFurnitureId = null;
    selectedUnit = null;
    selectedRoom = DMap.getRoomAt(wx, wy, state.map);
    setBotTab("inspect");
    syncUI();
  });

  canvas.addEventListener("wheel", (evt) => {
    evt.preventDefault();
    lastWheelZoomAt = performance.now();
    const { lx, ly } = canvasToLogical(evt);
    const factor = evt.deltaY < 0 ? 1.14 : 0.88;
    const minZoom = Math.min((LOGICAL_W - 4) / worldWidth(), (LOGICAL_H - 4) / worldHeight());
    const baseZoom = zoomAnim ? zoomAnim.target : cam.zoom;
    const target = Math.max(minZoom, Math.min(1.5, baseZoom * factor));
    userZoomed = target > minZoom + 0.01;
    // Apply a small immediate step for crisp responsiveness and smoothly damp the rest.
    const before = logicalToWorld(lx, ly);
    const immediate = cam.zoom + (target - cam.zoom) * 0.35;
    cam.zoom = immediate;
    cam.x = before.wx - (lx - LOGICAL_W * 0.5) / cam.zoom;
    cam.y = before.wy - (ly - LOGICAL_H * 0.5) / cam.zoom;
    clampCamera();
    zoomAnim = Math.abs(target - cam.zoom) > 0.001 ? { target, lx, ly } : null;
    syncCamHint();
  }, { passive: false });

  document.getElementById("btnCamFit").addEventListener("click", () => { zoomAnim = null; userZoomed = false; fitCameraOverview(); syncUI(); });
  document.getElementById("btnZoomIn").addEventListener("click", () => { zoomAnim = null; userZoomed = true; cam.zoom *= 1.18; clampCamera(); syncUI(); });
  document.getElementById("btnZoomOut").addEventListener("click", () => { zoomAnim = null; userZoomed = true; cam.zoom *= 0.85; clampCamera(); syncUI(); });
  document.getElementById("btnTogglePath").addEventListener("click", () => { showPathPreview = !showPathPreview; syncUI(); });
  document.getElementById("btnRaidTargets").addEventListener("click",()=>{
    raidTargetPreview.enabled=!raidTargetPreview.enabled;
    if(state.phase==="prep"&&Sim.homeCampaignLevel(state)===2&&Sim.previewScoutMachineIntel(state)&&raidTargetPreview.enabled){state.scoutTargetLessonSeen=true;saveProgress("敌方目标教程");}
    raidTargetPreview.key="";
    syncUI();
  });
  document.getElementById("btnExpandMap").addEventListener("click", () => {
    if (state.homeLevel) {
      const shell = document.querySelector(".shell");
      const open = shell?.classList.contains("inspector-open");
      if (open) {
        inspectorPinned = false;
        selectedUnit = null;
        selectedFurnitureId = null;
        Board?.clearSelection?.();
      } else {
        inspectorPinned = true;
      }
      syncInspectorDrawer();
      return;
    }
    const shell = document.querySelector(".shell");
    const expanded = shell.classList.toggle("expanded-map");
    const btn = document.getElementById("btnExpandMap");
    btn.classList.toggle("active-mode", expanded);
    btn.textContent = expanded ? "◧ 显示侧栏" : "◧ 隐藏侧栏";
    requestAnimationFrame(resizeWorldCanvas);
  });

  function triggerStartOrConfrontation() {
    mode = "normal";
    if (state.phase === "prep" && archOpen && archTab === "build") {
      archOpen = false;
      requestAnimationFrame(resizeWorldCanvas);
    }
    const phaseBeforeStart = state.phase;
    const started = Sim.startBattle(state);
    if (phaseBeforeStart === "prep" && state.phase === "battle" && Sfx.alarm) Sfx.alarm();
    if (started && !started.ok) showToast(started.reason, true);
    syncUI();
  }

  function toggleTacticalPause(){
    if(workerLab?.active){workerLab.togglePause();return;}
    if(!["prep","battle"].includes(state.phase))return;
    state.paused=!state.paused;syncUI();
  }
  document.getElementById("btnPrepPause").addEventListener("click",toggleTacticalPause);
  document.getElementById("btnPlayPause").addEventListener("click",()=>{if(state.phase==="battle")toggleTacticalPause();else if(state.phase==="prep")triggerStartOrConfrontation();});

  document.getElementById("btnDeclinePeace").addEventListener("click",()=>{
    if(state.phase!=="confrontation"||state.confrontationKind!=="peace_delegation")return;
    Sim.confirmConfrontation(state,false);syncUI();
  });  document.getElementById("btnConfirmConfrontation").addEventListener("click", () => {
    const war=state.confrontationKind==="war_declaration";
    if(state.confrontationKind==="peace_delegation"&&(state.peaceDialogueStage||0)<peaceDialogue.length-1){state.peaceDialogueStage=(state.peaceDialogueStage||0)+1;syncConfrontation();return;}
    if(war&&(state.royalDialogueStage||0)<3){state.royalDialogueStage=(state.royalDialogueStage||0)+1;syncConfrontation();return;}
    confrontationModal.classList.remove("open");
    Sim.confirmConfrontation(state);
    if(war&&state.phase==="battle"&&Sfx.alarm)Sfx.alarm();
    if(royalStoryPreview&&state.phase==="battle")state.paused=true;
    syncUI();
  });

  document.getElementById("btnEndingPage").addEventListener("click",()=>{
    if(!endingModal.classList.contains("open")||state.phase!=="victory"||Sim.getEndingSummary(state).kind!=="goodwill_epiphany")return;
    endingScene=endingScene===0?1:0;endingTime=0;
    drawEndingCanvas();
    syncEndingNavigation(true);
  });
  const endingCanExit=()=>!(state.phase==="victory"&&Sim.getEndingSummary(state).kind==="goodwill_epiphany"&&endingScene===0);
  document.getElementById("btnEndingClose").addEventListener("click",()=>{if(endingCanExit())endingModal.classList.remove("open");});
  document.getElementById("btnEndingRestart").addEventListener("click",()=>{if(endingCanExit())openSaveMenu('new');});
  document.getElementById("btnSpeed").addEventListener("change", (event) => {
    const speed=Number(event.currentTarget.value);
    // Native select retains focus and consumes arrow/space camera shortcuts.
    // A committed speed selection returns keyboard control to gameplay.
    event.currentTarget.blur();
    if([0.5,1,2,5].includes(speed)){
      if(workerLab?.active){workerLab.speed(speed);return;}
      state.speedMult=speed;
      if(state.homeLevel&&state.phase==="prep"&&state.wave===1&&state.homeDefenseLessonAcknowledged&&!state.homeSpeedLessonDone){state.homeSpeedLessonDone=true;saveProgress("速度教程");}
    }
    syncUI();
  });

  function furnitureCondition(f){return f.removed?'已拆除':f.hp<=0?'残骸':f.burning?'燃烧中':f.hp>=f.maxHp?'完好':'破损';}
  function revealFurnitureInspector(){document.getElementById('panelInspect').closest('section').scrollIntoView({block:'nearest'});}
  function openFurnitureCatalog(){const grp=document.getElementById('homeFurnitureGroup');if(grp){grp.open=true;syncUI();}}
  document.getElementById('homeFurnitureGroup')?.addEventListener('toggle',e=>{if(e.currentTarget.open)syncUI();});
  function livePrepScout(){
    const sc=state.phase==="prep"&&state.prepScout;
    return sc&&sc.hp>0&&!["intercepted","escaped"].includes(sc.status)&&Number.isFinite(sc.x)&&Number.isFinite(sc.y)?sc:null;
  }
  function locateLiveScout(){
    const sc=livePrepScout();if(!sc)return false;
    enemyEdgeMarkers=[];
    focusHomePoint(sc,.75);return true;
  }
  function locateEnemyEdge(marker){
    if(marker.hero.prepScout)return locateLiveScout();
    if(state.phase!=="battle")return false;
    const ids=new Set(marker.memberIds||[marker.hero.id]);
    const live=state.heroes.filter(h=>ids.has(h.id)&&h.active&&!h.ko&&!h.escaped&&h.hp>0&&!h.maidenCage);
    if(!live.length)return false;
    const xs=live.map(h=>h.x),ys=live.map(h=>h.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const zoom=Math.min(Math.max(cam.zoom,.65),LOGICAL_W/(maxX-minX+160),LOGICAL_H/(maxY-minY+160));
    enemyEdgeMarkers=[];
    focusHomePoint({x:(minX+maxX)/2,y:(minY+maxY)/2},zoom);return true;
  }
  function focusHomePoint(point,zoom=.65){cam.x=point.x;cam.y=point.y;cam.zoom=zoom;userZoomed=true;clampCamera();syncUI();}
  function focusChestLesson(){
    if(!state.homeLevel||state.homeChestLessonDone)return;
    const p=Sim.starterChestLessonPending(state)[0];
    if(p)focusHomePoint(p);
  }
  function beginChestCarry(chest){
    if(state.phase!=="prep"){
      showToast("迎敌期间不能即时搬运宝箱，先守住这一批",true);return;
    }
    if (Sfx.chest) Sfx.chest();
    selectedChestId=chest.id;selectedUnit=null;selectedFurnitureId=null;mode="move_chest";
    showToast("点击地面放下宝箱");
    syncUI();
  }
  document.getElementById("homeCamEntrance").onclick=()=>focusHomePoint(DMap.cellToWorld(4,5));
  document.getElementById("homeCamHall").onclick=()=>focusHomePoint(DMap.cellToWorld(8,13),.55);
  document.getElementById("homeCamVault").onclick=()=>focusHomePoint(DMap.cellToWorld(state.map.treasureGoal.c,state.map.treasureGoal.r));
  document.getElementById("homeCamBath").onclick=()=>focusHomePoint(DMap.cellToWorld(23,4));
  document.getElementById("btnSelectBoss").addEventListener("click",()=>{
    selectedUnit={kind:"boss",id:"boss"};
    selectedFurnitureId=null;mode="normal";
    if(Sfx.select)Sfx.select();
    setBotTab("inspect");
    focusHomePoint(seatedVisual(state.bossSeat)||bathRestVisual(state)||bedRestVisual(state)||{x:state.bossX,y:state.bossY});
    syncUI();
  });
    document.getElementById("homeCamUnit").onclick=()=>focusHomePoint(state.machineDropped||state.map.machineWorld);
  for(const [id,wing]of [["homeExpandEast","east"],["homeExpandSouth","south"]])document.getElementById(id).onclick=()=>handleExcavateWing(wing);

  for(const [id,tool] of [["homeMoveStructure","move_structure"],["homeRepairStructure","repair_structure"]]){
    const b=document.getElementById(id);b.textContent=tool==="move_structure"?tr("移动","Move"):tr("修理","Repair");
    b.onclick=()=>{if(state.phase!=="prep")return;selectedUnit=null;selectedFurnitureId=null;Board?.clearSelection();boardMouseMode=null;wallDraft=null;repairDraft=null;warehouseDraft=null;structureMoveSource=null;aimingBoulder=false;boulderAnchor=null;mode=mode===tool?"normal":tool;if(mode==="repair_structure")showToast(tr("点击或拖拽框选维修设施与魔偶","Click or drag to repair structures and golems"));syncUI();};
  }
  document.getElementById("homeDemolish").onclick=()=>{selectedUnit=null;selectedFurnitureId=null;Board?.clearSelection();boardMouseMode=null;wallDraft=null;warehouseDraft=null;aimingBoulder=false;boulderAnchor=null;mode=mode==="demolish"?"normal":"demolish";syncUI();};
  document.getElementById("homeRepairWalls").addEventListener("click",()=>{
    const r=Sim.repairAllHomeWalls(state);if(r.ok){mode="normal";saveProgress("修复全部墙体");}
    showToast(r.ok?`已修复${r.count}格墙体 · ${r.bricks}建材 / ${r.gold}金`+(r.blocked?` · ${r.blocked}格待腾空`:""):r.reason,!r.ok);syncUI();
  });
  document.getElementById("homeBuildGenerator").onclick=()=>{
    selectedUnit=null;selectedFurnitureId=null;Board?.clearSelection();boardMouseMode=null;wallDraft=null;warehouseDraft=null;structureMoveSource=null;
    mode=mode==="build_generator"?"normal":"build_generator";
    // Choosing a tool never chooses the location for the player.
    if(mode==="build_generator"&&!state.map.tiles.some(row=>row.some(t=>t.geothermalSite&&!t.wall)))showToast("开凿地下层或东翼岩窟后可发现天然熔岩裂隙");
    syncUI();
  };
  document.getElementById("homeBuildWall").addEventListener("click",()=>{selectedUnit=null;Board?.clearSelection();boardMouseMode=null;wallDraft=null;mode=mode==="build_wall"?"normal":"build_wall";syncUI();});
  for(const [id,tool]of [['homeBuildDoorH','build_door_h'],['homeBuildDoorV','build_door_v']])document.getElementById(id).onclick=()=>{selectedUnit=null;Board?.clearSelection();boardMouseMode=null;mode=mode===tool?'normal':tool;syncUI();};

  document.getElementById("homeReflector").addEventListener("click",()=>{
    selectedUnit=null;mode=mode==="build_reflector"?"normal":"build_reflector";
    showToast(mode==="build_reflector"?"点击空地安放反射镜":"已取消安装镜架");
    syncUI();
  });
  for(const [id,toolMode] of [['homeBuildRoad','build_road']])document.getElementById(id).onclick=()=>{mode=mode===toolMode?'normal':toolMode;warehouseDraft=null;selectedUnit=null;syncUI();};
  document.getElementById('homeBuildWarehouse').onclick=()=>{mode=mode==='build_warehouse'?'normal':'build_warehouse';warehouseDraft=null;selectedUnit=null;syncUI();};
  document.getElementById('homeClearWarehouse').onclick=()=>{mode=mode==='erase_warehouse'?'normal':'erase_warehouse';warehouseDraft=null;selectedUnit=null;syncUI();};
  document.getElementById("homeAutoDeployQuick").onclick=()=>document.getElementById("btnToggleAutoDeploy").click();
  document.querySelectorAll("#homeTools .home-tool-menu button").forEach(b=>b.addEventListener("click",()=>{b.closest("details").open=false;}));
  document.addEventListener("pointerdown",e=>{if(e.button!==0)return;for(const d of document.querySelectorAll("#homeTools details[open]"))if(!d.contains(e.target))d.open=false;});
  document.getElementById('homeAutoStore').onclick=()=>{
    if(!(state.warehouses||[]).length){mode='build_warehouse';warehouseDraft=null;selectedUnit=null;showToast('先框选一块魔偶待命区；这不是材料仓库');syncUI();return;}
    state.autoStore=!state.autoStore;if(state.autoStore)state.autoDeploy=false;saveProgress('回库设置');syncUI();
  };
  document.getElementById('homeStoreAll').onclick=()=>{const r=Sim.storeHomeMonsters(state);showToast(r.ok?`${r.count} 只正在前往待命区${r.remaining?`，${r.remaining} 只没有空位或无法移动`:''}`:r.reason,!r.ok);if(r.ok)saveProgress('全部回库');syncUI();};
  for(const [id,trap] of [["homeSpikes","t_spikes"],["homeShock","t_shock"],["homeMimic","t_mimic"],["homeTrapdoor","t_trapdoor"],["homeFrostBomb","t_frost_bomb"],["homeFaucet","t_faucet"]]) document.getElementById(id)?.addEventListener("click",()=>{selectedUnit=null;Board?.clearSelection();boardMouseMode=null;const wasActive=mode==="place_trap"&&pendingTrapId===trap;pendingTrapId=trap;pendingTrapMode="instant";mode=wasActive?"normal":"place_trap";syncUI();});
  document.getElementById("homeCollect").addEventListener("click",()=>{const r=Sim.collectAllPickups(state);if(r.gold>0&&Sfx.coin)Sfx.coin();showToast(`收取 ${r.gold} 金与地面物品`);syncUI();});
  document.getElementById("homeRaidToggle").addEventListener("click",()=>{raidExpanded=!raidExpanded;syncUI();});

  document.getElementById("btnUnitMove").addEventListener("click", () => { mode = "command_move"; syncUI(); });
  document.getElementById("btnUnitAttack").addEventListener("click", () => { mode = "command_attack"; syncUI(); });
  document.getElementById("btnUnitHold").addEventListener("click", () => {
    if(selectedUnit?.kind==="friendly_group"){
      const r=Sim.issueFriendlyGroupOrder(state,friendlySelectionIds(),"hold");mode="normal";showToast(r.ok?"已下达集体驻守":r.reason,!r.ok);syncUI();return;
    }
    if (!selectedUnit || selectedUnit.kind !== "monster") return;
    const res = Sim.issueMonsterOrder(state, selectedUnit.id, "hold");
    mode = "normal";
    showToast(res.ok ? "原地驻守，不主动追击，自动攻击射程内敌人" : res.reason, !res.ok);
    syncUI();
  });
  document.getElementById("btnUnitToggleFlight")?.addEventListener("click",()=>{
    if(!selectedUnit||selectedUnit.kind!=="monster")return;
    const m=state.monsters.find(x=>x.id===selectedUnit.id);
    if(!m)return;
    const r=Sim.setMonsterManualGround(state,m.id,!m.manualGround);
    showToast(r.ok?(r.manualGround?"⬇ 魔偶正在降落地面":"⬆ 魔偶已恢复翼部升空"):r.reason,!r.ok);
    syncUI();
  });
  document.getElementById("btnUnitDetonate").addEventListener("click",()=>{
    if(!["monster","friendly_group"].includes(selectedUnit?.kind))return;
    const r=Sim.issueFriendlyGroupOrder(state,friendlySelectionIds(),"detonate");
    showToast(r.ok?"💣 炸弹头已分离":r.reason,!r.ok);
    if(r.ok)saveProgress("炸弹头引信");
    syncUI();
  });

  document.getElementById("monsterTargetRule").addEventListener("change",event=>{
    if(!selectedUnit||selectedUnit.kind!=="monster")return;
    const r=Sim.setMonsterTargetRule(state,selectedUnit.id,event.target.value);
    showToast(r.ok?"已设自动索敌：必须看见且接近得了目标；不会隔墙攻击":r.reason,!r.ok);
    if(r.ok)saveProgress("调整魔偶自动索敌");
    syncUI();
  });

  document.getElementById("btnGateShift").addEventListener("click", () => {
    const res = Sim.toggleGateShift(state);
    if (!res.ok) showToast(res.reason, true);
    else showToast(state.gatePhase === 1 ? "⚙ 闸门 SHIFT：B组开 / A组关" : "⚙ 闸门 SHIFT：A组开 / B组关");
    syncUI();
  });

  document.getElementById("intermHead").addEventListener("change", (e) => { state.bench.headId = e.target.value; syncUI(); });
  document.getElementById("intermBody").addEventListener("change", (e) => { state.bench.bodyId = e.target.value; syncUI(); });
  document.getElementById("intermLeg").addEventListener("change",  (e) => { state.bench.legId = e.target.value;  syncUI(); });
  document.getElementById("btnIntermSpin").addEventListener("click", () => { Sim.spin777(state); syncUI(); });
  document.getElementById("btnIntermRecruit").addEventListener("click", () => {
    const candidates = [
      { x: 7 * DMap.TILE + 48, y: 5 * DMap.TILE + 48 },
      { x: 9 * DMap.TILE + 48, y: 5 * DMap.TILE + 48 },
      { x: 6 * DMap.TILE + 48, y: 7 * DMap.TILE + 48 },
      { x: 13 * DMap.TILE + 48, y: 5 * DMap.TILE + 48 },
      { x: 15 * DMap.TILE + 48, y: 8 * DMap.TILE + 48 }
    ];
    let placed = false;
    for (const pt of candidates) {
      const res = Sim.deployBenchMonster(state, pt.x + (Math.random() - 0.5) * 18, pt.y + (Math.random() - 0.5) * 18);
      if (res.ok) { selectedRaidMonsterId = res.monster.id; placed = true; break; }
    }
    if (!placed) state.logs.unshift({ t: state.time.toFixed(1), text: "中庭较挤，请先进入布防期在迷宫空地放置。" });
    syncUI();
  });
  document.getElementById("btnDissolveSlot").addEventListener("click", () => {
    Sim.dissolveBenchTrio(state);
    syncUI();
  });
  function revealDispatchCinema() {
    if (intermView !== "dispatch") setIntermView("dispatch");
    if(state.raid?.status==="running"){
      const skip=document.getElementById("cinemaSkip");
      skip.hidden=false;skip.disabled=false;
      intermModal.querySelector(".interm-view-dispatch").scrollTop=0;
    }
  }
  document.getElementById("btnIntermShop")?.addEventListener("click", () => {
    setIntermView(intermView === "shop" ? "dispatch" : "shop");
    if (intermView === "shop") setMerchantPose("idle", 0);
  });
  document.getElementById("btnIntermMonPrev")?.addEventListener("click", () => {
    intermMonPage = Math.max(0, intermMonPage - 1);
    syncIntermission();
  });
  document.getElementById("btnIntermMonNext")?.addEventListener("click", () => {
    intermMonPage += 1;
    syncIntermission();
  });
  document.getElementById("btnGatherStone").addEventListener("click",()=>{
    const result=Sim.startExpedition(state,"gather",[...selectedRaidMonsterIds]);
    if(!result.ok)showToast(result.reason,true);
    else saveProgress("关间派遣："+result.task.name);
    syncUI();
    if(result.ok)revealDispatchCinema();
  });
  document.getElementById("btnStartRaid").addEventListener("click", () => {
    selectedRaidTactic="balanced";
    const res = Sim.startTownRaid(state, selectedRaidTargetId, [...selectedRaidMonsterIds], { tactic: selectedRaidTactic });
    if(!res.ok)showToast(res.reason,true);
    else saveProgress("关间劫掠");
    syncUI();
    if(res.ok)revealDispatchCinema();
  });
  document.querySelectorAll("#raidTacticBar [data-raid-tactic]").forEach(btn => {
    btn.addEventListener("click", () => {
      const cmd = btn.dataset.raidTactic;
      if (raidCombatCommandsAvailable()) {
        if (cmd === "focus_fire") {
          if (raidFocusPickMode) {
            setRaidFocusPickMode(false);
            return;
          }
          const res = Sim.issueRaidCommand(state, "focus_fire");
          if (!res.ok) { showToast(res.reason, true); return; }
          setRaidFocusPickMode(true);
          showToast("🎯 请在上方战场点击要集火的敌人或设施（右键取消）");
          syncRaidTacticButtons();
          return;
        }
        setRaidFocusPickMode(false);
        const res = Sim.issueRaidCommand(state, cmd);
        if (!res.ok) showToast(res.reason, true);
        else if (!res.unchanged) {
          const msg = cmd === "retreat" ? "💨 已下令：立即撤退！" : cmd === "harass" ? "🏹 已切换：远程骚扰" : "⚖ 已切换：稳推";
          showToast(msg);
          syncRaidTacticButtons();
        }
      }
    });
  });
  document.getElementById("cinemaSkip")?.addEventListener("click",()=>{
    if(!state.raid)return;
    if(state.raid.status==="running"){
      Sim.skipDispatch(state);
      if(state.raid.status==="running")return;
      saveProgress("跳过派遣动画");
    }
    syncUI();
    intermissionCinema.showResult(state);
  });
  document.getElementById("btnNextStage").addEventListener("click", () => {
    if(intermView!=="dispatch"||state.phase!=="intermission")return;
    if(state.raid?.status==="running"&&!state.raid.groupGather)return;
    const result=Sim.finishIntermission(state);
    if(!result.ok){syncReturnHomeButton();return;}
    intermissionCinema.stopAudio();
    mode = "normal";
    saveProgress("回家修整");
    syncUI();
  });
  const raidCanvasEl = document.getElementById("raidCanvas");
  const intermissionCinema=window.IntermissionCinema.create({canvas:raidCanvasEl,Sim,Sprites});
  function raidCanvasCoords(e) {
    const rect = raidCanvasEl.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (raidCanvasEl.width / Math.max(1, rect.width)),
      y: (e.clientY - rect.top) * (raidCanvasEl.height / Math.max(1, rect.height))
    };
  }
  raidCanvasEl?.addEventListener("mousemove", e => {
    if (!raidFocusPickMode) return;
    const pt = raidCanvasCoords(e);
    raidHoverTargetId = intermissionCinema.pickRaidTarget(pt.x, pt.y)?.id || null;
  });
  raidCanvasEl?.addEventListener("mouseleave", () => {
    raidHoverTargetId = null;
  });
  raidCanvasEl?.addEventListener("click", e => {
    if (!raidFocusPickMode || !raidCombatCommandsAvailable()) return;
    const pt = raidCanvasCoords(e);
    const hit = intermissionCinema.pickRaidTarget(pt.x, pt.y);
    if (!hit) return;
    const res = Sim.issueRaidCommand(state, "focus_fire", { focusGuardId: hit.id });
    setRaidFocusPickMode(false);
    if (res.ok) {
      showToast("🎯 集火锁定：" + hit.label);
      syncRaidTacticButtons();
    }
  });
  raidCanvasEl?.addEventListener("contextmenu", e => {
    if (!raidFocusPickMode) return;
    e.preventDefault();
    setRaidFocusPickMode(false);
  });
  function drawRaidCanvas() {
    syncRaidTacticButtons();
    intermissionCinema.draw(state,{hoverGuardId:raidFocusPickMode?raidHoverTargetId:null});
  }

  function drawEndingCanvas() {
    if(isEvilCampaignVictory(state))return;
    const W = 640, H = 220, g = endingCtx;
    const t = endingTime;
    if (state.phase === "defeat") {
      const W2 = 732, H2 = 290;
      g.clearRect(0, 0, W2, H2);
      g.fillStyle = "#090b12";
      g.fillRect(0, 0, W2, H2);
      const defKind = state.defeatKind || "owner_dead";

      const drawManorHall = (px, py, pw, ph, opts = {}) => {
        const floorY = py + (opts.floorOffset ?? 198);
        const wallH = floorY - 52 - py;
        const wpGrad = g.createLinearGradient(px, py, px, floorY - 52);
        wpGrad.addColorStop(0, opts.dim ? "#351520" : "#4d1e2b");
        wpGrad.addColorStop(1, opts.dim ? "#261018" : "#3b1722");
        g.fillStyle = wpGrad;
        g.fillRect(px, py, pw, Math.max(0, wallH));

        g.strokeStyle = opts.dim ? "rgba(218, 170, 95, 0.12)" : "rgba(218, 170, 95, 0.19)";
        g.lineWidth = 1.2;
        for (let dy = py + 16; dy < floorY - 56; dy += 26) {
          for (let dx = px + 18; dx < px + pw - 10; dx += 28) {
            g.beginPath();
            g.moveTo(dx, dy - 7); g.lineTo(dx + 6, dy); g.lineTo(dx, dy + 7); g.lineTo(dx - 6, dy);
            g.closePath(); g.stroke();
          }
        }
        g.strokeStyle = "rgba(28, 10, 16, 0.28)";
        g.lineWidth = 1;
        for (let sx = px + 56; sx < px + pw - 20; sx += 56) {
          g.beginPath(); g.moveTo(sx, py); g.lineTo(sx, floorY - 52); g.stroke();
        }

        // Stone wainscot & molding rail
        g.fillStyle = "#2b2a3b";
        g.fillRect(px, floorY - 52, pw, 52);
        g.fillStyle = "#524c66";
        g.fillRect(px, floorY - 57, pw, 6);
        g.strokeStyle = "#191724"; g.lineWidth = 1.5;
        for (let wx = px + 10; wx < px + pw - 60; wx += 54) {
          g.strokeRect(wx, floorY - 45, 42, 36);
        }

        // Peeling wallpaper exposing scarred masonry + soot
        if (opts.tear) {
          const wpX = px + opts.tear.x, wpY = py + opts.tear.y;
          const tearPoly = [
            [wpX + 26, wpY + 14], [wpX + 94, wpY + 8], [wpX + 110, wpY + 50],
            [wpX + 88, wpY + 84], [wpX + 34, wpY + 80], [wpX + 14, wpY + 44]
          ];
          g.save();
          g.beginPath();
          tearPoly.forEach(([tx, ty], i) => i === 0 ? g.moveTo(tx, ty) : g.lineTo(tx, ty));
          g.closePath();
          g.fillStyle = "#2b3143"; g.fill();
          g.save(); g.clip();
          g.strokeStyle = "#181c29"; g.lineWidth = 1.6;
          for (let by = wpY + 6; by < wpY + 92; by += 16) {
            const bOff = ((Math.floor(by / 16) % 2) * 14);
            for (let bx = wpX + 4 + bOff; bx < wpX + 120; bx += 28) g.strokeRect(bx, by, 28, 16);
          }
          const sootG = g.createRadialGradient(wpX + 62, wpY + 46, 2, wpX + 62, wpY + 46, 30);
          sootG.addColorStop(0, "rgba(12, 10, 14, 0.56)");
          sootG.addColorStop(1, "rgba(12, 10, 14, 0)");
          g.fillStyle = sootG;
          g.fillRect(wpX + 18, wpY + 12, 90, 70);
          g.restore();
          g.beginPath();
          tearPoly.forEach(([tx, ty], i) => i === 0 ? g.moveTo(tx, ty) : g.lineTo(tx, ty));
          g.closePath();
          g.strokeStyle = "#1c1016"; g.lineWidth = 1.8; g.stroke();
          g.fillStyle = "#c9b897"; g.strokeStyle = "#2b1d1c"; g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(wpX + 34, wpY + 80); g.quadraticCurveTo(wpX + 50, wpY + 97, wpX + 74, wpY + 93); g.lineTo(wpX + 88, wpY + 84); g.closePath();
          g.fill(); g.stroke();
          g.restore();
        }

        // Askew demon-crest banner
        if (opts.bannerX !== undefined) {
          const banX = px + opts.bannerX, banY = py + 32;
          g.save();
          g.fillStyle = "#d9a238"; g.strokeStyle = "#191520"; g.lineWidth = 1.5;
          g.beginPath(); g.arc(banX, banY - 12, 3, 0, Math.PI * 2); g.fill(); g.stroke();
          g.strokeStyle = "#cbb68a"; g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(banX - 15, banY + 2); g.lineTo(banX, banY - 12); g.lineTo(banX + 16, banY - 2); g.stroke();
          g.translate(banX, banY);
          g.rotate(0.13);
          g.fillStyle = "#d9a238"; g.strokeStyle = "#191520"; g.lineWidth = 1.5;
          g.fillRect(-20, -3, 40, 5); g.strokeRect(-20, -3, 40, 5);
          g.fillStyle = "#8a1e33"; g.strokeStyle = "#1b1016"; g.lineWidth = 1.7;
          g.beginPath();
          g.moveTo(-16, 2); g.lineTo(16, 2); g.lineTo(16, 60); g.lineTo(3, 46); g.lineTo(-1, 56); g.lineTo(-16, 62);
          g.closePath(); g.fill(); g.stroke();
          g.strokeStyle = "#f4b94c"; g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(-12, 5); g.lineTo(-12, 53); g.moveTo(12, 5); g.lineTo(12, 51); g.stroke();
          g.fillStyle = "#ffe078"; g.strokeStyle = "#7a5112"; g.lineWidth = 1.1;
          g.beginPath(); g.moveTo(0, 15); g.lineTo(8, 26); g.lineTo(0, 37); g.lineTo(-8, 26); g.closePath(); g.fill(); g.stroke();
          g.restore();
        }

        // Wall torch sconces
        for (const [txOff, tyOff] of (opts.torches || [])) {
          const trX = px + txOff, trY = py + tyOff;
          g.fillStyle = "#48516e"; g.fillRect(trX - 3, trY, 6, 17);
          const tg = g.createRadialGradient(trX, trY - 4, 2, trX, trY - 4, opts.dim ? 24 : 34);
          tg.addColorStop(0, opts.dim ? "rgba(255, 178, 82, 0.24)" : "rgba(255, 198, 92, 0.36)");
          tg.addColorStop(1, "rgba(255, 140, 40, 0)");
          g.fillStyle = tg;
          g.beginPath(); g.arc(trX, trY - 4, 34, 0, Math.PI * 2); g.fill();
          g.fillStyle = opts.dim ? "#d97624" : "#ff8c28";
          g.beginPath(); g.arc(trX, trY - 3, (opts.dim ? 3.8 : 4.8) + Math.sin(t * 13 + txOff) * 0.8, 0, Math.PI * 2); g.fill();
        }

        // Archway on right (underground staircase exit OR bedchamber door)
        if (opts.arch) {
          const archW = 92, archH = 148;
          const archX = px + pw - archW - 24, archY = floorY - archH;
          const archCx = archX + archW * 0.5;
          g.fillStyle = "#464e66"; g.strokeStyle = "#141724"; g.lineWidth = 2.4;
          g.beginPath(); g.roundRect(archX - 10, archY - 10, archW + 20, archH + 10, [(archW + 20) * 0.5, (archW + 20) * 0.5, 0, 0]); g.fill(); g.stroke();
          g.save();
          g.beginPath(); g.roundRect(archX, archY, archW, archH, [archW * 0.5, archW * 0.5, 0, 0]); g.clip();
          if (opts.arch === "exit") {
            const tunG = g.createLinearGradient(archX, archY, archX, floorY);
            tunG.addColorStop(0, "#0b0e17"); tunG.addColorStop(0.55, "#151a28"); tunG.addColorStop(1, "#232a3d");
            g.fillStyle = tunG; g.fillRect(archX, archY, archW, archH);
            for (let step = 1; step <= 3; step++) {
              const inset = step * 11, topOff = step * 18;
              g.strokeStyle = step === 3 ? "#131724" : "#2e354a"; g.lineWidth = 2;
              g.beginPath();
              g.roundRect(archX + inset, archY + topOff, archW - inset * 2, archH - topOff - step * 14, [(archW - inset * 2) * 0.5, (archW - inset * 2) * 0.5, 0, 0]);
              g.stroke();
            }
            for (let st = 0; st < 6; st++) {
              const stW = archW - st * 10, stX = archCx - stW * 0.5, stY = floorY - (st + 1) * 9;
              g.fillStyle = st % 2 === 0 ? "#2b3246" : "#222839";
              g.strokeStyle = "#111420"; g.lineWidth = 1.4;
              g.fillRect(stX, stY, stW, 9); g.strokeRect(stX, stY, stW, 9);
            }
          } else {
            // Bedchamber interior + ajar oak door
            const bedG = g.createLinearGradient(archX, archY, archX, floorY);
            bedG.addColorStop(0, "#120c1a"); bedG.addColorStop(1, "#24162d");
            g.fillStyle = bedG; g.fillRect(archX, archY, archW, archH);
            g.fillStyle = "rgba(180, 120, 210, 0.10)";
            g.beginPath(); g.ellipse(archCx, floorY - 34, 28, 18, 0, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#4d2f1e"; g.strokeStyle = "#161216"; g.lineWidth = 2;
            g.beginPath(); g.roundRect(archX + archW - 30, archY + 8, 30, archH - 8, [16, 0, 0, 0]); g.fill(); g.stroke();
            g.fillStyle = "#7a8499";
            g.fillRect(archX + archW - 30, archY + 52, 30, 5);
            g.fillRect(archX + archW - 30, archY + 104, 30, 5);
            g.fillStyle = "#d9a238"; g.beginPath(); g.arc(archX + archW - 22, archY + 78, 3.2, 0, Math.PI * 2); g.fill();
          }
          g.restore();
          g.strokeStyle = "#1a1f2e"; g.lineWidth = 2;
          g.beginPath(); g.roundRect(archX, archY, archW, archH, [archW * 0.5, archW * 0.5, 0, 0]); g.stroke();
        }

        // Slate flagstone floor
        g.fillStyle = "#3a4158";
        g.fillRect(px, floorY, pw, ph - (floorY - py));
        g.fillStyle = "#525b78";
        g.fillRect(px, floorY, pw, 5);
        g.strokeStyle = "#232838"; g.lineWidth = 1.7;
        for (let row = 0; row < 3; row++) {
          const ry = floorY + 24 + row * 26;
          g.beginPath(); g.moveTo(px, ry); g.lineTo(px + pw, ry); g.stroke();
          for (let col = (row % 2) * 28; col < pw; col += 56) {
            g.beginPath(); g.moveTo(px + col, ry - 24); g.lineTo(px + col - 10, ry); g.stroke();
          }
        }
        return floorY;
      };

      const drawEmptyPlinth = (cx, floorY) => {
        g.save();
        g.fillStyle = "rgba(18, 20, 32, 0.45)";
        g.beginPath(); g.ellipse(cx, floorY + 12, 42, 9, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#2a3042"; g.strokeStyle = "#171b28"; g.lineWidth = 1.8;
        g.beginPath(); g.roundRect(cx - 34, floorY + 2, 68, 13, 3); g.fill(); g.stroke();
        g.strokeStyle = "rgba(170, 180, 210, 0.25)"; g.lineWidth = 1.2;
        g.setLineDash([4, 4]);
        g.strokeRect(cx - 26, floorY - 4, 52, 8);
        g.setLineDash([]);
        g.restore();
      };

      if (defKind === "machine_stolen") {
        drawComicPanel(g, 8, 8, 716, 274, (px, py, pw, ph) => {
          const floorY = drawManorHall(px, py, pw, ph, {
            torches: [[76, 102], [460, 102]],
            bannerX: 280,
            arch: "exit",
            floorOffset: 196
          });
          drawEmptyPlinth(px + 206, floorY);

          // Dropped gold coins trail
          for (const [cx, cy] of [[256, 18], [304, 24], [358, 16], [412, 22], [472, 15]]) {
            g.fillStyle = "#ffd84d"; g.strokeStyle = "#8a5c12"; g.lineWidth = 1.2;
            g.beginPath(); g.ellipse(px + cx, floorY + cy, 4, 2.5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          }

          // Angry-chasing Aldren from prologue facing right toward the thieves
          const drewChase = globalThis.CharacterRuntime?.drawIntroOwnerChase?.(g, px + 136, floorY + 26, 0.92, t, true);
          if (!drewChase) {
            Sprites.drawDemonLordCharacter(g, px + 136, floorY + 24, 1.04, t, "idle", "sad", { facing: 1 });
          }

          // Two adventurers hauling the canonical 3D stepped slot machine on two wooden poles
          const travel = (t * 22) % 62;
          const kx = px + 318 + travel;
          const bx = px + 462 + travel;
          const haulY = floorY + 24;
          const bob = Math.sin(t * 7) * 1.6;
          for (let i = 0; i < 3; i++) {
            const dx = kx - 22 - i * 18 - ((t * 16) % 12);
            const alpha = Math.max(0.1, 0.34 - i * 0.09);
            g.fillStyle = `rgba(205, 198, 214, ${alpha})`;
            g.beginPath(); g.arc(dx, floorY + 22 - i * 2, 6 + i * 2, 0, Math.PI * 2); g.fill();
          }
          Sprites.drawAdventurer(g, kx, haulY, 0.94, { cls: "knight", tier: "bronze", gender: "male", ko: false, presentationWalk: true }, t, true);
          Sprites.drawAdventurer(g, bx, haulY, 0.94, { cls: "breaker", tier: "iron", gender: "male", ko: false, presentationWalk: true }, t, true);

          if (window.EstateProps?.drawHauledMachine) {
            const haulState = {
              heroes: [{ id: "a", x: -50, y: 0 }, { id: "b", x: 50, y: 0 }],
              machineCarrierId: "a",
              machineHelperId: "b",
              machineHp: 120,
              machineMaxHp: 120
            };
            g.save();
            g.translate((kx + bx) * 0.5, haulY);
            g.scale(1.42, 1.42);
            window.EstateProps.drawHauledMachine(g, haulState, {
              x: 0,
              y: 0,
              offset: -50 + bob,
              angle: Math.sin(t * 3.5) * 0.025,
              carried: true,
              up: 1,
              bob
            });
            g.restore();
          } else {
            g.save();
            g.translate((kx + bx) * 0.5, floorY - 36 - Math.abs(bob));
            g.rotate(-0.06 + Math.sin(t * 7) * 0.025);
            Sprites.drawAlchemySlotMachine(g, -36, -44, 72, 88, { compact: true, t });
            g.restore();
          }
        }, "#d9a04c");
      } else if (defKind === "machine_destroyed") {
        drawComicPanel(g, 8, 8, 716, 274, (px, py, pw, ph) => {
          const floorY = drawManorHall(px, py, pw, ph, {
            dim: true,
            tear: { x: 256, y: 26 },
            torches: [[112, 102], [588, 102]],
            floorOffset: 196
          });
          // Floor scorch & cracked flagstones under wreckage
          const scG = g.createRadialGradient(px + 448, floorY + 22, 10, px + 448, floorY + 22, 96);
          scG.addColorStop(0, "rgba(12, 10, 14, 0.62)");
          scG.addColorStop(1, "rgba(12, 10, 14, 0)");
          g.fillStyle = scG;
          g.beginPath(); g.ellipse(px + 448, floorY + 22, 96, 26, 0, 0, Math.PI * 2); g.fill();

          // Aldren sitting/kneeling slumped on the floor crying
          const ax = px + 194 + Math.sin(t * 14) * 0.6;
          const ay = floorY + 26;
          const drewCry = globalThis.CharacterRuntime?.drawOwner?.(g, ax, ay, 1.15, "down_exhausted", 0.64, 1);
          if (!drewCry) {
            Sprites.drawDemonLordCharacter(g, ax, ay - 2, 1.04, t, "idle", "sad", { facing: 1 });
          }
          // Subtle gloom lines above head
          g.strokeStyle = "rgba(110, 140, 210, 0.45)";
          g.lineWidth = 1.4;
          for (let i = 0; i < 3; i++) {
            const gx = ax - 10 + i * 10;
            g.beginPath(); g.moveTo(gx, ay - 62); g.lineTo(gx, ay - 52); g.stroke();
          }
          // Animated falling teardrops & tiny floor splashes
          for (let i = 0; i < 4; i++) {
            const dropP = (t * 1.15 + i * 0.25) % 1;
            const side = i % 2 === 0 ? -4 : 6;
            const tx = ax + 8 + side;
            const ty = ay - 30 + dropP * 28;
            if (dropP < 0.82) {
              g.fillStyle = "#7fd4ff";
              g.beginPath();
              g.moveTo(tx, ty - 4);
              g.quadraticCurveTo(tx + 3, ty + 1, tx, ty + 3);
              g.quadraticCurveTo(tx - 3, ty + 1, tx, ty - 4);
              g.fill();
              g.fillStyle = "#d8f4ff";
              g.beginPath(); g.arc(tx - 0.5, ty, 0.9, 0, Math.PI * 2); g.fill();
            } else {
              const sp = (dropP - 0.82) / 0.18;
              g.strokeStyle = `rgba(127, 212, 255, ${1 - sp})`;
              g.lineWidth = 1.2;
              g.beginPath(); g.ellipse(tx, ay - 1, 2 + sp * 6, 1 + sp * 2, 0, 0, Math.PI * 2); g.stroke();
            }
          }

          // Tipped 3D stepped portable slot machine on its side
          if (window.EstateProps?.drawPortableMachine) {
            g.save();
            g.translate(px + 448, floorY + 24);
            g.scale(1.35, 1.35);
            window.EstateProps.drawPortableMachine(g, {}, { x: 0, y: 0, offset: -27, angle: -0.78, carried: false });
            g.strokeStyle = "#19131c"; g.lineWidth = 1.8;
            g.beginPath();
            g.moveTo(-22, -32); g.lineTo(-8, -18); g.lineTo(-14, -6);
            g.moveTo(10, -34); g.lineTo(2, -16);
            g.stroke();
            g.restore();
          } else {
            g.save();
            g.translate(px + 448, floorY - 22);
            g.rotate(-0.19);
            Sprites.drawAlchemySlotMachine(g, -46, -56, 92, 112, { compact: true, dusty: true, t: 0 });
            g.restore();
          }

          // Scattered gears, coiled spring & coins
          for (const [gx, gy, r] of [[374, 24, 9], [516, 26, 8], [418, 34, 6]]) {
            g.save();
            g.translate(px + gx, floorY + gy);
            g.fillStyle = "#b88438"; g.strokeStyle = "#2b1d12"; g.lineWidth = 1.4;
            g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.stroke();
            g.fillStyle = "#232838"; g.beginPath(); g.arc(0, 0, r * 0.42, 0, Math.PI * 2); g.fill();
            g.restore();
          }
          g.strokeStyle = "#94a0b8"; g.lineWidth = 2;
          g.beginPath();
          for (let s = 0; s < 5; s++) {
            const sx = px + 486 + s * 6, sy = floorY + 24 + (s % 2 === 0 ? -4 : 4);
            if (s === 0) g.moveTo(sx, sy); else g.lineTo(sx, sy);
          }
          g.stroke();

          // Rising smoke plumes & dying embers
          for (let i = 0; i < 5; i++) {
            const rise = (t * 24 + i * 20) % 92;
            const sx = px + 442 + Math.sin(t * 2.4 + i) * 14 + (i - 2) * 9;
            const sy = floorY - 28 - rise;
            g.fillStyle = `rgba(176, 182, 202, ${Math.max(0, 0.42 - rise / 210)})`;
            g.beginPath(); g.arc(sx, sy, 8 + rise * 0.13, 0, Math.PI * 2); g.fill();
          }
          for (let i = 0; i < 4; i++) {
            const rise = (t * 34 + i * 26) % 70;
            g.fillStyle = `rgba(255, 148, 62, ${Math.max(0, 0.85 - rise / 75)})`;
            g.beginPath(); g.arc(px + 428 + i * 14 + Math.sin(t * 5 + i) * 5, floorY - 10 - rise, 2, 0, Math.PI * 2); g.fill();
          }
        }, "#d96b52");
      } else if ((state.infamy || 0) > 0) {
        drawComicPanel(g, 8, 8, 716, 274, (px, py, pw, ph) => {
          const floorY = drawManorHall(px, py, pw, ph, {
            dim: true,
            tear: { x: 164, y: 24 },
            bannerX: 392,
            torches: [[88, 102], [534, 102]],
            arch: "bedchamber",
            floorOffset: 196
          });

          // Cracked flagstones around planted banner spear
          const spX = px + 474, spFloorY = floorY + 26;
          g.strokeStyle = "#11131d"; g.lineWidth = 2;
          g.beginPath();
          g.moveTo(spX, spFloorY); g.lineTo(spX - 18, spFloorY + 6);
          g.moveTo(spX, spFloorY); g.lineTo(spX + 16, spFloorY + 8);
          g.moveTo(spX, spFloorY); g.lineTo(spX - 6, spFloorY + 12);
          g.stroke();

          // Real in-game Aldren collapse animation
          const collapseP = Math.min(1, 0.55 + t * 0.45);
          const drewOwner = globalThis.CharacterRuntime?.drawOwner?.(g, px + 216, floorY + 26, 1.15, "down_back", collapseP, 1);
          if (!drewOwner) {
            g.save();
            g.translate(px + 216, floorY + 20); g.rotate(-1.38);
            Sprites.drawDemonLordCharacter(g, 0, 0, 1.02, t, "idle", "sad", { facing: 1 });
            g.restore();
          }

          // Crumpled bounty parchment scroll with red wax seal & scattered gold coins
          g.save();
          g.translate(px + 332, floorY + 28);
          g.rotate(0.16);
          g.fillStyle = "rgba(10, 12, 18, 0.35)";
          g.beginPath(); g.roundRect(-24, -12, 52, 30, 3); g.fill();
          g.fillStyle = "#f2e3c2"; g.strokeStyle = "#4d3826"; g.lineWidth = 1.5;
          g.beginPath(); g.roundRect(-26, -15, 52, 30, 3); g.fill(); g.stroke();
          g.strokeStyle = "rgba(92, 68, 46, 0.45)"; g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(-16, -6); g.lineTo(14, -6); g.moveTo(-16, 1); g.lineTo(10, 1); g.stroke();
          g.fillStyle = "#b8342e"; g.strokeStyle = "#5c1614"; g.lineWidth = 1.1;
          g.beginPath(); g.arc(13, 8, 5, 0, Math.PI * 2); g.fill(); g.stroke();
          g.restore();
          for (const [cx, cy] of [[282, 30], [296, 36], [378, 32]]) {
            g.fillStyle = "#ffd84d"; g.strokeStyle = "#8a5c12"; g.lineWidth = 1.2;
            g.beginPath(); g.ellipse(px + cx, floorY + cy, 4, 2.5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          }

          // Royal / Guild bounty banner spear planted in the floor
          g.save();
          g.fillStyle = "rgba(10, 12, 18, 0.35)";
          g.beginPath(); g.ellipse(spX + 18, spFloorY + 4, 24, 5, 0, 0, Math.PI * 2); g.fill();
          g.strokeStyle = "#cfd8e8"; g.lineWidth = 3.6;
          g.beginPath(); g.moveTo(spX, spFloorY); g.lineTo(spX, py + 58); g.stroke();
          g.fillStyle = "#e4ebf5"; g.strokeStyle = "#2b3244"; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(spX, py + 42); g.lineTo(spX + 7, py + 60); g.lineTo(spX - 7, py + 60); g.closePath(); g.fill(); g.stroke();
          g.strokeStyle = "#ffd24d"; g.lineWidth = 4;
          g.beginPath(); g.moveTo(spX - 12, py + 68); g.lineTo(spX + 12, py + 68); g.stroke();
          const wave = Math.sin(t * 2.8) * 3.5;
          g.fillStyle = "#a82a2a"; g.strokeStyle = "#2b1014"; g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(spX, py + 72);
          g.quadraticCurveTo(spX + 34, py + 70 + wave * 0.5, spX + 68, py + 82 + wave);
          g.lineTo(spX + 54, py + 94 + wave * 0.7);
          g.lineTo(spX + 66, py + 108 + wave);
          g.quadraticCurveTo(spX + 32, py + 102 + wave * 0.4, spX, py + 112);
          g.closePath(); g.fill(); g.stroke();
          // Golden crown emblem on banner
          g.fillStyle = "#ffd452";
          g.beginPath();
          g.moveTo(spX + 18, py + 98 + wave * 0.25);
          g.lineTo(spX + 16, py + 86 + wave * 0.25);
          g.lineTo(spX + 22, py + 91 + wave * 0.25);
          g.lineTo(spX + 26, py + 84 + wave * 0.25);
          g.lineTo(spX + 30, py + 91 + wave * 0.25);
          g.lineTo(spX + 36, py + 86 + wave * 0.25);
          g.lineTo(spX + 34, py + 98 + wave * 0.25);
          g.closePath(); g.fill();
          g.restore();

          // Drifting embers
          for (let i = 0; i < 6; i++) {
            const rise = (t * 22 + i * 32) % 160;
            g.fillStyle = `rgba(255, 160, 72, ${Math.max(0, 0.75 - rise / 180)})`;
            g.beginPath(); g.arc(px + 545 + i * 18 + Math.sin(t * 3 + i) * 7, floorY + 12 - rise, 1.8, 0, Math.PI * 2); g.fill();
          }
        }, "#c85a53");
      } else {
        // 2-panel comic split: Left ransacked manor hall + Right actual game broken hot spring
        drawComicPanel(g, 8, 8, 434, 274, (px, py, pw, ph) => {
          const floorY = drawManorHall(px, py, pw, ph, {
            dim: true,
            tear: { x: 162, y: 22 },
            bannerX: 356,
            torches: [[66, 102]],
            floorOffset: 196
          });
          drawEmptyPlinth(px + 230, floorY);

          // Overturned empty wooden treasure chest + scattered pottery shards
          g.save();
          g.translate(px + 346, floorY + 24);
          g.rotate(-0.22);
          g.fillStyle = "#5c3b24"; g.strokeStyle = "#191218"; g.lineWidth = 1.8;
          g.beginPath(); g.roundRect(-24, -14, 48, 28, 4); g.fill(); g.stroke();
          g.fillStyle = "#1d1522"; g.fillRect(-19, -9, 38, 12);
          g.fillStyle = "#b58640"; g.fillRect(-24, 2, 48, 4);
          g.restore();
          for (const [sx, sy, sw] of [[296, 30, 8], [392, 32, 7], [322, 36, 5]]) {
            g.fillStyle = "#8c5c4b"; g.strokeStyle = "#1d1418"; g.lineWidth = 1.1;
            g.beginPath(); g.moveTo(px + sx, floorY + sy); g.lineTo(px + sx + sw, floorY + sy - 4); g.lineTo(px + sx + sw - 2, floorY + sy + 4); g.closePath(); g.fill(); g.stroke();
          }

          // Aldren slumped/dazed on the floor
          const drewOwner = globalThis.CharacterRuntime?.drawOwner?.(g, px + 114, floorY + 26, 1.10, "down_exhausted", Math.min(1, 0.55 + t * 0.45), 1);
          if (!drewOwner) {
            Sprites.drawDemonLordCharacter(g, px + 114, floorY + 24, 1.02, t, "idle", "sad", { facing: 1 });
          }
          // Subtle dizzy stars orbiting above Aldren's head
          for (let i = 0; i < 3; i++) {
            const ang = t * 2.6 + i * ((Math.PI * 2) / 3);
            const sx = px + 114 + Math.cos(ang) * 18;
            const sy = floorY - 38 + Math.sin(ang) * 5;
            g.fillStyle = "#ffe078";
            g.beginPath(); g.arc(sx, sy, 2.2, 0, Math.PI * 2); g.fill();
          }
        }, "#9a82ab");

        // Right panel: empty ransacked vault chamber matching EstateProps.drawVault
        drawComicPanel(g, 450, 8, 274, 274, (px, py, pw, ph) => {
          const vFloorY = py + 178;
          const vWall = g.createLinearGradient(px, py, px, vFloorY);
          vWall.addColorStop(0, "#191d29");
          vWall.addColorStop(1, "#252a38");
          g.fillStyle = vWall;
          g.fillRect(px, py, pw, vFloorY - py);

          // Stone masonry blocks & gold-trimmed vault wall border
          g.strokeStyle = "rgba(196, 181, 151, 0.12)"; g.lineWidth = 1.4;
          for (let ry = py + 14; ry < vFloorY; ry += 24) {
            const off = (Math.floor((ry - py) / 24) % 2) * 20;
            for (let rx = px - 10 + off; rx < px + pw; rx += 40) g.strokeRect(rx, ry, 40, 24);
          }
          g.strokeStyle = "#9f875d"; g.lineWidth = 2.4;
          g.strokeRect(px + 10, py + 10, pw - 20, ph - 20);

          // Hanging torn crimson-and-gold vault tapestry
          g.strokeStyle = "#d0ad68"; g.lineWidth = 4;
          g.beginPath(); g.moveTo(px + 86, py + 32); g.lineTo(px + 188, py + 32); g.stroke();
          g.fillStyle = "#6a3046"; g.strokeStyle = "#b38f60"; g.lineWidth = 2;
          g.beginPath();
          g.moveTo(px + 94, py + 34); g.lineTo(px + 180, py + 34); g.lineTo(px + 176, py + 94);
          g.lineTo(px + 150, py + 82); g.lineTo(px + 140, py + 108); g.lineTo(px + 124, py + 86); g.lineTo(px + 98, py + 96);
          g.closePath(); g.fill(); g.stroke();

          // Empty wooden/gold shelves on left & right walls
          for (const sx of [px + 20, px + pw - 74]) {
            g.fillStyle = "#342834"; g.strokeStyle = "#9f875d"; g.lineWidth = 1.6;
            g.fillRect(sx, py + 62, 54, 88); g.strokeRect(sx, py + 62, 54, 88);
            g.strokeStyle = "#c0a06a"; g.lineWidth = 2;
            for (const sy of [py + 90, py + 120]) {
              g.beginPath(); g.moveTo(sx + 3, sy); g.lineTo(sx + 51, sy); g.stroke();
            }
          }

          // Marble-slate tiled vault floor + gold-rimmed diamond inlay
          const mFloor = g.createLinearGradient(px, vFloorY, px + pw, py + ph);
          mFloor.addColorStop(0, "#38414c"); mFloor.addColorStop(0.5, "#555361"); mFloor.addColorStop(1, "#292e3d");
          g.fillStyle = mFloor;
          g.fillRect(px, vFloorY, pw, ph - (vFloorY - py));
          g.fillStyle = "#7a7682"; g.fillRect(px, vFloorY, pw, 4);
          const vcx = px + pw * 0.5, vcy = vFloorY + 46;
          g.save();
          g.translate(vcx, vcy);
          g.scale(1.5, 0.52);
          g.rotate(Math.PI / 4);
          g.fillStyle = "#514652"; g.strokeStyle = "#c0a06a"; g.lineWidth = 3.5;
          g.fillRect(-38, -38, 76, 76); g.strokeRect(-38, -38, 76, 76);
          g.restore();

          // Center empty velvet crown display pedestal (no crown, no hoard)
          g.fillStyle = "rgba(10, 12, 18, 0.35)";
          g.beginPath(); g.roundRect(vcx - 28, vcy - 18, 56, 36, 5); g.fill();
          g.fillStyle = "#202632"; g.strokeStyle = "#11151d"; g.lineWidth = 1.6;
          g.beginPath(); g.roundRect(vcx - 28, vcy - 22, 56, 36, 5); g.fill(); g.stroke();
          g.fillStyle = "#723d50"; g.strokeStyle = "#cfac69"; g.lineWidth = 1.8;
          g.beginPath(); g.roundRect(vcx - 22, vcy - 19, 44, 24, 4); g.fill(); g.stroke();

          // 2 stray forgotten coins & drifting dust motes in dim overhead light shaft
          for (const [cx, cy] of [[vcx - 48, vcy + 20], [vcx + 52, vcy + 14]]) {
            g.fillStyle = "#ffd84d"; g.strokeStyle = "#8a5c12"; g.lineWidth = 1.1;
            g.beginPath(); g.ellipse(cx, cy, 3.6, 2.2, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          }
          const shaft = g.createLinearGradient(vcx, py, vcx, vcy + 10);
          shaft.addColorStop(0, "rgba(215, 225, 250, 0.09)");
          shaft.addColorStop(1, "rgba(215, 225, 250, 0)");
          g.fillStyle = shaft;
          g.beginPath();
          g.moveTo(vcx - 24, py); g.lineTo(vcx + 24, py); g.lineTo(vcx + 64, vcy + 20); g.lineTo(vcx - 64, vcy + 20);
          g.closePath(); g.fill();
          for (let i = 0; i < 4; i++) {
            const mx = vcx - 28 + i * 18 + Math.sin(t * 1.4 + i) * 5;
            const my = py + 55 + ((t * 9 + i * 38) % 130);
            g.fillStyle = "rgba(235, 226, 200, 0.28)";
            g.beginPath(); g.arc(mx, my, 1.4, 0, Math.PI * 2); g.fill();
          }
        }, "#8c7a62");
      }
      return;
    }
    g.clearRect(0, 0, W, H);
    const endSum = Sim.getEndingSummary(state);

    if (endSum.kind === "infamy_war") {
      const flash = Math.sin(t * 7.3) > 0.96 ? 0.22 : 0;
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#101424");
      sky.addColorStop(1, "#242136");
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      if (flash > 0) {
        g.fillStyle = `rgba(210, 225, 255, ${flash})`;
        g.fillRect(0, 0, W, H);
      }

      g.fillStyle = "#222533";
      g.fillRect(0, 174, W, 46);

      g.fillStyle = "#171c2b";
      g.strokeStyle = "#5c688a";
      g.lineWidth = 2.5;
      g.beginPath(); g.roundRect(18, 86, 74, 88, [36, 36, 0, 0]); g.fill(); g.stroke();
      Sprites.drawDemonLordBoss(g, 118, 172, 0.72, animTime, 1);
      Sprites.drawModularMonster(g, 185, 172, 0.72, {
        headId: "orc", bodyId: "ogre", legId: "brute_leg",
        headHp: 8, bodyHp: 20, legHp: 11, facing: 1
      }, animTime, "ok");

      for (let i = 0; i < 4; i++) {
        const hx = 340 + ((i * 75 - t * 28) % 290 + 290) % 290;
        Sprites.drawAdventurer(g, hx, 172, 0.68, {
          cls: i % 2 === 0 ? "knight" : "mage",
          tier: i === 0 ? "platinum" : "silver",
          gender: i % 2 === 0 ? "male" : "female",
          ko: false, presentationWalk:true
        }, animTime, false);
      }

      g.fillStyle = "#ffb8b1";
      g.font = "bold 13px Microsoft YaHei, sans-serif";
      g.textAlign = "center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))("⚡ 迷宫大门外，新的讨伐队脚步声又在夜色里响了起来……"), W * 0.5, 28);
      return;
    }

    // The owner actually met the guild after raiding the town. A successful
    // defense leaves an unresolved confrontation, not an instant celebration
    // in town. Render this as a distinct ending with no imaginary fourth wave.
    if(endSum.kind==="bedroom_standoff"){
      const sky=g.createLinearGradient(0,0,0,H);
      sky.addColorStop(0,"#131727");sky.addColorStop(1,"#44313b");
      g.fillStyle=sky;g.fillRect(0,0,W,H);
      g.fillStyle="#302837";g.fillRect(0,144,W,76);
      g.strokeStyle="#665265";g.lineWidth=1.4;
      for(let x=0;x<W;x+=60){g.beginPath();g.moveTo(x,144);g.lineTo(x-18,H);g.stroke();}
      g.fillStyle="#1d1c2c";g.strokeStyle="#99806b";g.lineWidth=3;
      g.beginPath();g.roundRect(240,55,160,94,[64,64,0,0]);g.fill();g.stroke();
      g.strokeStyle="#6e5b52";g.beginPath();g.moveTo(318,67);g.lineTo(318,145);g.stroke();
      g.fillStyle="#facb87";g.globalAlpha=.25+.12*Math.sin(t*2.4);
      g.beginPath();g.ellipse(318,100,84,33,0,0,Math.PI*2);g.fill();
      g.globalAlpha=1;
      Sprites.drawDemonLordBoss(g,130,170,.68,animTime,1);
      Sprites.drawModularMonster(g,202,172,.60,{
        headId:"orc",bodyId:"maiden",legId:"brute_leg",
        headHp:8,bodyHp:24,legHp:11,facing:1
      },animTime,"ok");
      Sprites.drawAdventurer(g,455+Math.sin(t*.85)*4,171,.69,{
        cls:"knight",tier:"silver",gender:"male",ko:false
      },animTime,false);
      Sprites.drawAdventurer(g,523+Math.sin(t*.85+.7)*3,173,.59,{
        cls:"cleric",tier:"bronze",gender:"female",ko:false
      },animTime,false);
      // The divide never becomes a victorious charge or a handshake.
      g.strokeStyle="#d4aa83";g.lineWidth=2;
      g.setLineDash([6,6]);g.beginPath();g.moveTo(322,120);g.lineTo(322,177);g.stroke();g.setLineDash([]);
      g.fillStyle="rgba(15,18,29,.76)";g.fillRect(0,0,W,35);
      g.fillStyle="#ffe3b8";g.font="bold 13px Microsoft YaHei, sans-serif";g.textAlign="center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))(t<5?"公会找到了派魔偶劫掠城镇的 Aldren。":"这一仗守住了宅邸，却没能让争执消失。"),W/2,22);
      return;
    }

    // No raids and no bedroom encounter: defending well is not a moral
    // punishment, and must not accidentally display the reconciliation town.
    if(endSum.kind==="open_door"){
      const sky=g.createLinearGradient(0,0,0,H);
      sky.addColorStop(0,"#476c91");sky.addColorStop(.68,"#b8cdd3");
      sky.addColorStop(1,"#f3d6a4");
      g.fillStyle=sky;g.fillRect(0,0,W,H);
      g.fillStyle="#465465";g.fillRect(0,145,W,75);
      g.fillStyle="#485061";g.strokeStyle="#788293";g.lineWidth=3;
      g.beginPath();g.roundRect(33,88,140,91,[28,28,0,0]);g.fill();g.stroke();
      g.fillStyle="#262d3d";g.beginPath();g.roundRect(64,110,63,69,[27,27,0,0]);g.fill();
      g.fillStyle="#6b4f49";g.save();g.translate(65,113);
      g.rotate(-.16-Math.sin(t*1.1)*.025);g.fillRect(0,0,52,66);g.restore();
      g.fillStyle="#f5e2ba";g.beginPath();g.arc(556,49,19,0,Math.PI*2);g.fill();
      for(const [x,y] of [[410,133],[440,125],[479,136]]){
        g.fillStyle="#66717a";g.fillRect(x,y,35,25);
        g.fillStyle="#53616b";g.beginPath();g.moveTo(x-5,y);g.lineTo(x+17,y-19);
        g.lineTo(x+40,y);g.fill();
      }
      Sprites.drawDemonLordCharacter(g,211+Math.sin(t*.75)*5,174,.65,animTime,"idle","chill",{facing:1});
      g.strokeStyle="#debd80";g.lineWidth=2;g.setLineDash([5,7]);
      g.beginPath();g.moveTo(252,177);g.bezierCurveTo(322,189,382,176,480,160);g.stroke();
      g.setLineDash([]);
      g.fillStyle="rgba(16,27,40,.73)";g.fillRect(0,0,W,35);
      g.fillStyle="#fff0ce";g.font="bold 13px Microsoft YaHei, sans-serif";g.textAlign="center";
      g.fillText((globalThis.GameI18n?.text || (text=>text))(t<5?"冒险者都退走了，宅邸终于安静下来。":"Aldren 守住了家。下一次是否主动开口，仍由他决定。"),W/2,22);
      return;
    }

    // The good epilogue uses the same clipped, ink-bordered comic panels as the prologue.
    // Two pages only: everyday work, then the monument. No separate electricity sequence.
    const page=endingScene,u=t;
    const W2=1120,H2=320;
    g.fillStyle="#090b12";g.fillRect(0,0,W2,H2);
    const rect=(x,y,w,h,c,edge)=>{g.fillStyle=c;g.fillRect(x,y,w,h);if(edge){g.strokeStyle=edge;g.lineWidth=1.7;g.strokeRect(x,y,w,h);}};
    const oval=(x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();};
    const path=(points,c,edge=null,lw=2)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(c){g.closePath();g.fillStyle=c;g.fill();}if(edge){g.strokeStyle=edge;g.lineWidth=lw;g.stroke();}};
    const ink="#3e3740";
    const sky=(w,h,dusk=false)=>{
      const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,dusk?"#54677d":"#83a9b4");q.addColorStop(1,dusk?"#e2b998":"#e1dbb1");rect(0,0,w,h,q);
      oval(w*.83,35,19,19,dusk?"#f6cc8c":"#f7e2a9");
      path([[0,h*.53],[w*.18,h*.22],[w*.39,h*.48],[w*.62,h*.25],[w,h*.53],[w,h],[0,h]],dusk?"#888b84":"#7d9a8d");
      path([[0,h*.64],[w*.24,h*.42],[w*.55,h*.6],[w*.78,h*.43],[w,h*.58],[w,h],[0,h]],dusk?"#9a9a83":"#9ba477");
    };
    const house=(x,y,w,h,roof="#99615a",lit=false)=>{
      rect(x,y-h,w,h,"#cfb89a",ink);
      path([[x-7,y-h],[x+w*.5,y-h-28],[x+w+7,y-h]],roof,ink);
      for(let k=0;k<3;k++){const xx=x+7+k*(w-28)/2;rect(xx,y-h+12,13,22,lit?"#fce2a3":"#667681",ink);path([[xx+6.5,y-h+12],[xx+6.5,y-h+34]],null,"#79614f",1.4);}
      rect(x+w*.5-10,y-27,20,27,"#75594b",ink);
      path([[x+2,y-h+3],[x+w-2,y-h+3]],null,"#ead1ab",1.2);
    };
    const tree=(x,y,s=1)=>{rect(x-4*s,y-42*s,8*s,42*s,"#75513d");oval(x,y-54*s,23*s,24*s,"#4d7051");oval(x-15*s,y-45*s,15*s,18*s,"#769363");oval(x+13*s,y-65*s,15*s,18*s,"#8da16a");};
    const lamp=(x,y)=>{rect(x-2.5,y-74,5,74,"#4c4855");path([[x,y-74],[x+14,y-74],[x+14,y-64]],null,"#4c4855",3);const q=g.createRadialGradient(x+14,y-55,1,x+14,y-55,27);q.addColorStop(0,"rgba(255,218,132,.68)");q.addColorStop(1,"rgba(255,218,132,0)");rect(x-14,y-83,56,56,q);path([[x+7,y-64],[x+21,y-64],[x+24,y-48],[x+4,y-48]],"#ffdf9b",ink,1.6);};
    const crate=(x,y,w=28,h=21)=>{rect(x,y,w,h,"#bb925f",ink);path([[x+3,y+3],[x+w-3,y+h-3],[x+w-3,y+3],[x+3,y+h-3]],null,"#846442",1.6);};
    // Civilian silhouettes, not recoloured adventurers: cloth, aprons, caps,
    // baskets and ordinary shoes. Both feet share the same alternating gait.
    const person=(x,y,s,walk=false,right=true,id="resident",speed=18,style=null)=>{
      const female=id.endsWith("f"),child=id.includes("child"),elder=id.includes("elder");
      const seed=[...id].reduce((n,c)=>n+c.charCodeAt(0),0);
      const cloth=style?.cloth||["#8c6554","#6b8581","#8b7895","#b28c60","#797f59"][seed%5];
      const hair=style?.hair||(elder?"#bcb3a7":["#5c4035","#3c3337","#9b704a"][seed%3]);
      const skin=style?.skin||["#d6ad89","#bd8f70","#e3c0a0"][seed%3],edge="#392d32";
      const front=style?.front===true,shieldFace=front&&style?.shieldFace===true;
      const phase=u*speed/6,step=walk?Math.sin(phase)*8:0;
      g.save();g.translate(x,y);g.scale(s*(style?.width||1)*(front?1:right?1:-1),s);
      oval(0,1,19,4,"rgba(49,38,38,.23)");
      g.translate(0,walk?-Math.abs(Math.sin(phase))*1.2:0);
      // Back leg, front leg: matching stride and ground contact, never a combat pose.
      for(const side of [-1,1]){
        const hip=side*6,foot=front?hip+step*.10:hip+step*side,lift=walk?Math.max(0,Math.cos(phase)*side)*4:0;
        const stride=front?step*side*.65:0;
        path([[hip,-23],[front?hip+step*.06:hip+step*side*.45,-11+stride*.5],[foot,-4-lift+stride]],null,edge,9);
        path([[hip,-23],[front?hip+step*.06:hip+step*side*.45,-11+stride*.5],[foot,-4-lift+stride]],null,"#62534c",6);
        oval(foot+(front?0:2),-3-lift+stride,front?4.8:6,front?3.8:3.2,edge);
      }
      // Linen shirt or simple tunic, with a belted waist and optional apron.
      const hem=style?.hem??(female?8:18),wide=style?.skirt??(female?19:12);
      path([[-12,-55],[9,-55],[15,-43],[13,-25],[wide,-hem],[-wide,-hem],[-14,-42]],cloth,edge,2.1);
      if(style?.vest){path([[-11,-53],[-3,-47],[-4,-30],[-12,-28]],style.vest,edge,1.2);path([[7,-53],[12,-49],[12,-30],[3,-29],[3,-46]],style.vest,edge,1.2);}
      path([[-11,-30],[12,-30]],null,style?.belt||"#604b3e",3);
      if(style?style.apron:(female||id.includes("worker")))path([[-7,-29],[9,-29],[13,-10],[-11,-10]],style?.apron||"#d3c3a3",edge,1.3);
      if(style?.trim)path([[-wide+3,-hem-3],[wide-3,-hem-3]],null,style.trim,2.2);
      if(!shieldFace){
        path([[-12,-49],[-16+step*.28,-36],[-12+step*.65,-25]],null,edge,9);
        path([[-12,-49],[-16+step*.28,-36],[-12+step*.65,-25]],null,cloth,6);
        oval(-12+step*.65,-24,3.6,4,skin);
      }
      path([[10,-48],[15-step*.30,-35],[12-step*.65,-25]],null,edge,9);
      path([[10,-48],[15-step*.30,-35],[12-step*.65,-25]],null,cloth,6);
      oval(12-step*.65,-24,3.7,4,skin);
      rect(-5,-60,10,9,skin,edge);
      oval(0,-67,13,15,edge);oval(1,-67,11.4,13.2,skin);
      path([[-12,-69],[-12,-78],[-6,-83],[8,-81],[13,-75],[10,-69],[5,-76],[-3,-72],[-9,-66]],hair,edge,1.6);
      if(style?.hairShape==="bun"){oval(-13,-74,7,7,edge);oval(-13,-74,5.5,5.5,hair);}
      else if(style?.hairShape==="braid"){path([[-12,-71],[-16,-59],[-12,-48],[-16,-41],[-10,-43],[-7,-56],[-8,-70]],hair,edge,1.3);}
      else if(!style&&female)path([[-13,-72],[-17,-51],[-10,-50],[-8,-69]],hair,edge,1.4);
      if(elder||style?.beard){path([[-8,-60],[1,-50],[8,-62]],style?.beard||"#c7b9aa",edge,1.3);}
      if(style?.hood){path([[-15,-65],[-16,-77],[-8,-87],[7,-87],[15,-77],[12,-73],[4,-78],[-8,-75],[-10,-62]],style.hood,edge,1.8);}
      else if(style?.hat||(!style&&!child&&(seed%3===0||id.includes("worker"))))path([[-13,-76],[-8,-85],[6,-86],[14,-77],[19,-75],[-13,-74]],style?.hat||"#a18a67",edge,1.8);
      if(front){
        // Anatomical right is screen-left, toward Medusa.
        oval(-5,-68,1.4,1.5,edge);oval(5,-68,1.4,1.5,edge);
        path([[0,-66],[-1,-62],[1,-62]],null,edge,1);
        path([[-2,-58],[2,-58]],null,"#785149",1.1);
        if(shieldFace){
          const bob=Math.sin(phase)*.7;
          path([[-12,-49],[-20,-44+bob],[-15,-64+bob]],null,edge,9);
          path([[-12,-49],[-20,-44+bob],[-15,-64+bob]],null,cloth,6);
          path([[-17,-63+bob],[-19,-73+bob],[-16,-77+bob],[-13,-76+bob],[-10,-70+bob],[-11,-63+bob],[-13,-60+bob]],skin,edge,1.5);
          path([[-16,-72+bob],[-14,-66+bob]],null,"#a77c61",.8);
        }
      }else{
        oval(5,-68,1.4,1.5,edge);path([[10,-66],[12,-62],[8,-62]],null,edge,1);
        path([[5,-58],[8,-58]],null,"#785149",1.1);
      }
      if(style?.basket||(!style&&(id.includes("merchant")||id.includes("basket")))){
        const bx=18-step*.35;path([[bx-8,-24],[bx-7,-12],[bx+9,-12],[bx+10,-24]],"#a77d4e",edge,1.5);g.beginPath();g.arc(bx+1,-23,7,Math.PI,0);g.strokeStyle=edge;g.lineWidth=1.8;g.stroke();
      }
      g.restore();
    };    const golem=(x,y,s,headId,bodyId,legId,dir=1,speed=0,extra={},battle={})=>{
      const m={headId,bodyId,legId,headHp:100,bodyHp:100,legHp:100,facing:dir,...extra};
      const meta=Sim.computeMonsterMeta(headId,bodyId,legId);
      Sprites.drawModularMonster(g,x,y,s,m,animTime,meta.stability,{time:animTime,locomotion:{speed,travel:u*Math.abs(speed),dirX:dir},...battle});
    };
    const panel=(x,y,w,h,fn)=>drawComicPanel(g,x,y,w,h,()=>{g.save();g.translate(x,y);fn(w,h);g.restore();});
    const caption=page===0?"后来，魔偶们在外面的世界找到了自己的用处。地下城也终于恢复了往日的安宁，Aldren 过上了他一直向往的生活。":"多年以后，为了纪念 Aldren 给人们生活带来的改变，城镇居民在广场上为他立了一座雕像。";
    const body=document.getElementById("endingBody");if(body.textContent!==caption)body.textContent=caption;
    // Navigation is updated on scene transitions, not during each animation frame.
    if(page===0){
      // Full-height comic panel: Janus shepherds two directions at once.
      panel(8,8,424,304,(w,h)=>{
        sky(w,h);
        path([[0,155],[73,138],[156,151],[242,136],[327,149],[w,137],[w,h],[0,h]],"#8ca268");
        path([[0,223],[100,203],[190,222],[300,207],[w,223],[w,h],[0,h]],"#98ac71");
        house(16,155,70,43,"#9b735d");tree(388,157,.8);tree(40,198,.58);
        // Continuous pen: a rear rail joins the right-side fence the sheep tries to jump.
        for(let i=0;i<7;i++){const x=12+i*50;for(const yy of [165,180])rect(x,yy,50,5,"#a5875d",ink);rect(x,153,5,41,"#ad9067",ink);}
        for(const yy of [165,180])rect(362,yy,5,5,"#a5875d",ink);rect(362,153,6,43,"#ad9067",ink);
        for(let i=0;i<27;i++){const x=(i*97+39)%w,y=202+(i*41)%95;path([[x-3,y],[x,y-6],[x+3,y]],null,i%3?"#718653":"#d4cf92",1.5);}
        const sheep=(x,y,s,dir,phase,air=0,run=0,lookBack=false,slow=false,graze=false)=>{
          // Footprint stays on the grass while the body jumps; all four legs
          // use the same local action clock, including the slowed airborne pose.
          oval(x,y+2,23*s*(1-air/130),5*s*(1-air/160),"rgba(49,48,36,.22)");
          g.save();g.translate(x,y-air);g.scale(s*dir,s);
          const wool="#e9dfc7",shade="#c0b7a0",outline="#514747",skin="#615859";
          const leg=(lx,back)=>{
            const a=phase+(back?Math.PI:0),stride=run*Math.sin(a)*9;
            const lift=air>1?8+3*Math.cos(a):run*Math.max(0,Math.cos(a))*5;
            const knee=lx+stride*.55+(air>1?(back?-6:6):0);
            path([[lx,-22],[knee,-12-lift*.45],[lx+stride,-3-lift]],null,outline,5.6);
            path([[lx,-22],[knee,-12-lift*.45],[lx+stride,-3-lift]],null,skin,3.3);
            oval(lx+stride+1,-3-lift,3.7,2.3,"#413c40");
          };
          leg(-13,true);leg(14,false);
          // Outline the fleece as a single rounded silhouette, not a stack of circles.
          g.beginPath();g.moveTo(-25,-25);g.bezierCurveTo(-34,-31,-26,-40,-20,-40);
          g.bezierCurveTo(-24,-51,-10,-53,-5,-47);g.bezierCurveTo(1,-57,16,-53,17,-45);
          g.bezierCurveTo(29,-48,35,-38,27,-30);g.bezierCurveTo(35,-23,25,-15,16,-17);
          g.bezierCurveTo(13,-9,0,-10,-5,-16);g.bezierCurveTo(-17,-9,-27,-16,-25,-25);
          g.closePath();g.fillStyle=wool;g.fill();g.lineWidth=2;g.strokeStyle=outline;g.stroke();
          oval(-12,-23,10,6,shade);oval(6,-21,8,5,"#d6cdb7");
          leg(-16,false);leg(11,true);
          const hx=lookBack?-22:23,hy=graze?-20:-36;
          g.save();g.translate(hx,hy);if(lookBack)g.scale(-1,1);
          path([[-5,-4],[-15,-12],[-16,-4],[-6,3]],skin,outline,1.5);
          path([[3,-5],[13,-11],[14,-5],[5,2]],skin,outline,1.5);
          g.beginPath();g.ellipse(3,3,10,13,.20,0,Math.PI*2);g.fillStyle=skin;g.fill();g.strokeStyle=outline;g.lineWidth=1.8;g.stroke();
          oval(6,10,5,4,"#877574");oval(6,1,2.6,2.8,"#eee4d5");oval(7,1,1.25,1.8,"#332c34");oval(9,10,1.2,1.1,"#44383c");
          oval(-2,-8,7,4,wool);g.restore();g.restore();
          if(slow)drawJanusHalo(g,x,y-air-29*s,31*s,35*s,u);
        };
        // Run toward the right-hand fence. An unimpeded leap would clear it;
        // the gaze slows the motion in midair, so the sheep loses its forward
        // momentum and lands on the INSIDE of the enclosure.
        const c=u%12;
        const runner=(()=>{
          if(c<.7)return {x:235,y:253,air:0,phase:0,run:0,dir:1,back:false,slow:false};
          if(c<1.7){const q=c-.7;return {x:235+58*q,y:253,air:0,phase:q*14,run:1,dir:1,back:false,slow:false};}
          if(c<1.9){const q=c-1.7;return {x:293+105*q,y:253,air:49*Math.sin(q/.95*Math.PI),phase:14+q*13,run:1,dir:1,back:true,slow:false};}
          if(c<6.9){
            const q=(c-1.9)/5,local=.2+.75*q;
            return {x:314+23*q,y:253,air:49*Math.sin(local/.95*Math.PI),phase:14+local*13,run:1,dir:1,back:true,slow:true};
          }
          if(c<7.8)return {x:337,y:253,air:0,phase:26.35,run:0,dir:1,back:true,slow:false};
          if(c<11.5){const q=(c-7.8)/3.7;return {x:337-102*q,y:253,air:0,phase:q*24,run:.58,dir:-1,back:false,slow:false};}
          return {x:235,y:253,air:0,phase:0,run:0,dir:1,back:false,slow:false};
        })();        sheep(69,218,.62,1,u*.7,0,0,false,false,true);
        sheep(107,259,.75,-1,u*.6,0,0,false,false,true);
        sheep(218,211,.58,1,u*.7,0,0,false,false,true);
        person(37,274,.86,false,true,"shepherdf");
        // Original Janus head, with a robust but distinctly non-golden working frame.
        // Match the adult-to-golem height ratio in the town-square epilogue.
        const shepherdScale=.74;
        golem(177,268,shepherdScale,"janus","slime","brute_leg",1,0);
        if(runner.slow)drawJanusRipples(g,177+18*shepherdScale/1.06,268-95*shepherdScale/1.06,runner.x-17,runner.y-runner.air-35,u);
        sheep(runner.x,runner.y,.92,runner.dir,runner.phase,runner.air,runner.run,runner.back,runner.slow,false);
        // Two rails in perspective, connecting to the rear fence. The
        // sheep's rightmost extent stays inside this visible boundary.
        const posts=[[365,193],[377,244],[390,294]];
        for(const offset of [17,32]){
          for(let i=0;i<posts.length-1;i++){const [ax,ay]=posts[i],[bx,by]=posts[i+1];
            path([[ax,ay-offset-2],[bx,by-offset-2],[bx,by-offset+3],[ax,ay-offset+3]],"#b4966a",ink,1.5);}
        }
        for(const [fx,fy] of posts)rect(fx-3,fy-43,7,44,"#9d7e56",ink);
      });
      // Continuous lumber line: each batch enters, waits for the axes, splits,
      // passes through the powered planer, and exits as boards. The station
      // and the material use the SAME batch clock; nothing respawns on the block.
      panel(442,165,330,147,(pw,ph)=>{
        g.save();g.scale(pw/306,ph/175);const w=306,h=175;
        const wall=g.createLinearGradient(0,0,0,h);wall.addColorStop(0,"#514d56");wall.addColorStop(1,"#87776c");rect(0,0,w,h,wall);
        for(let r=0;r<4;r++)for(let x=-34;x<w;x+=45)rect(x+(r%2)*22,6+r*29,42,26,r%2?"#756c6e":"#6b656b","#4e484f");
        rect(0,132,w,43,"#a28e77");path([[0,132],[w,132]],null,"#4e484f",2);
        // Overhead electric cable, lamp, and drive motor behind the line.
        path([[22,52],[22,17],[279,17],[279,38]],null,"#302c35",3);
        const glow=g.createRadialGradient(279,44,1,279,44,42);glow.addColorStop(0,"rgba(255,222,136,.55)");glow.addColorStop(1,"rgba(255,222,136,0)");rect(237,2,69,84,glow);oval(279,44,10,6,"#ffe4a0");
        rect(228,48,50,60,"#686570",ink);rect(235,56,36,42,"#45454e",ink);
        oval(253,77,15,15,"#b99768");oval(253,77,11,11,"#514b52");
        g.save();g.translate(253,77);g.rotate(u*4.7);for(let i=0;i<4;i++){g.rotate(Math.PI/2);rect(-2,-10,4,10,"#d2b17b");}g.restore();oval(253,77,3,3,"#d8b67c");
        path([[238,77],[210,77],[210,62],[185,62]],null,"#3e3740",7);
        path([[238,77],[210,77],[210,62],[185,62]],null,"#b08a59",3);
        const period=3.4,stopAt=1.4,resumeAt=2.4,cutAt=1.95,cutX=110,machineX=190,pitch=128;
        const cycle=Math.floor(u/period),local=u-cycle*period,hitAge=local-cutAt;
        // Draw the worker first, on the far side of the belt, directly
        // behind the log. The near edge of the conveyor occludes his feet.
        const lift=Math.max(0,Math.min(1,(local-stopAt)/.35));
        const fall=Math.max(0,Math.min(1,(local-1.75)/.20));
        const retract=Math.max(0,Math.min(1,(local-cutAt)/.40));
        // The machinery uses a stretched layout, but actors must keep their native aspect ratio.
        const actorAspect=(ph/175)/(pw/306);
        g.save();g.translate(cutX,123);g.scale(actorAspect,1);
        golem(0,0,.65,"orc","ogre","brute_leg",1,0,{},{visual:{},workChop:{targetX:0,targetY:99-123,lift,fall,retract}});
        g.restore();
        // One uninterrupted powered bed, including the reinforced cutting station.
        rect(-5,114,316,15,"#45444b",ink);
        // One physical transport coordinate: the belt, rollers and every
        // batch stop together during the complete lift/strike/retract cycle.
        const speed=pitch/(period-(resumeAt-stopAt));
        const movingSeconds=Math.min(local,stopAt)+Math.max(0,local-resumeAt);
        const travel=cycle*pitch+movingSeconds*speed;
        const beltOffset=travel%19;
        for(let i=-1;i<18;i++){const x=i*19+beltOffset;path([[x,116],[x+7,126]],null,"#9b9289",2);}
        for(const x of [10,80,138,224,293]){oval(x,122,6,6,"#a89b8c");oval(x,122,2,2,"#51474a");const a=travel/6;path([[x-4*Math.cos(a),122-4*Math.sin(a)],[x+4*Math.cos(a),122+4*Math.sin(a)]],null,"#51474a",1.2);rect(x-3,130,6,19,"#51484a");}        rect(92,112,36,5,"#a89781",ink);
        // Rear of the planer housing; the foreground cover is drawn after
        // the timber so that pieces visibly disappear INTO the machine.
        rect(164,40,53,74,"#737780",ink);rect(170,76,42,38,"#35373e",ink);
        const timber=(cx,y,ww,hh,half=false)=>{
          rect(cx-ww/2,y-hh,ww,hh,"#a77447",ink);
          path([[cx-ww/2+3,y-hh+2],[cx+ww/2-3,y-hh+2]],null,"#d6aa75",1.2);
          if(half){rect(cx-ww/2+1,y-hh+1,ww-2,2,"#e1bd88");path([[cx-ww/2+2,y-hh+1],[cx-ww/2+2,y-1]],null,"#dfbb86",1.3);}
          else oval(cx-ww/2+3,y-hh/2,3.5,hh*.43,"#d5ad75");
        };
        const board=(cx,y)=>{rect(cx-16,y-5,32,5,"#dab47c",ink);path([[cx-13,y-3],[cx+13,y-3]],null,"#a7794d",.8);};
        // A 32-pixel log is split LENGTHWISE into two 32-pixel half-logs.
        // The planer shaves their rounded faces, never changes their length.
        // All batches are indexed by their place on the same physical belt.
        const batches=Array.from({length:5},(_,i)=>cycle+i-2).map(id=>({
          id,x:cutX+travel-id*pitch-stopAt*speed,
          split:id<cycle||(id===cycle&&local>=cutAt)
        }));
        g.save();g.beginPath();g.rect(-20,80,184,36);g.rect(217,80,115,36);g.clip();
        for(const b of batches){
          if(b.x<-25||b.x>335)continue;
          if(!b.split)timber(b.x,114,32,15);
          else if(b.x<machineX){
            const gap=b.id===cycle?Math.min(2,Math.max(0,hitAge)*12):2;
            timber(b.x,114,32,7,true);timber(b.x,107-gap,32,7,true);
          }else{board(b.x,114);board(b.x,108);}
        }
        g.restore();        // Saw inside a guarded, electrically powered planer.
        rect(164,40,53,41,"#85858a",ink);rect(170,45,41,26,"#43474e",ink);
        const processing=batches.some(b=>b.split&&Math.abs(b.x-machineX)<25)&& (local<stopAt||local>=resumeAt);
        g.save();g.translate(190,59);g.rotate(u*10);
        const teeth=Array.from({length:24},(_,i)=>{const a=i*Math.PI/12,rr=i%2?8:11;return [Math.cos(a)*rr,Math.sin(a)*rr];});
        path(teeth,"#b9babc","#514d54",1);oval(0,0,2.5,2.5,"#6b6770");g.restore();
        rect(164,81,7,35,"#797983",ink);rect(210,81,7,35,"#797983",ink);
        if(processing)for(let k=0;k<3;k++){const p=(u*3+k/3)%1;rect(205+p*11,104-p*12,2,2,"#e4bf81");}
        // Wood chips are painted in front of the log at the shared impact.
        if(hitAge>=0&&hitAge<.38)for(let k=0;k<7;k++){const a=-2.7+k*.43,dist=hitAge*65;rect(cutX+Math.cos(a)*dist,99+Math.sin(a)*dist+hitAge*hitAge*42,2.5,2,"#e3bd83");}
        // Adult worker in the foreground, using the same undistorted proportions as the square.
        g.save();g.translate(271,158);g.scale(actorAspect,1);
        person(0,0,.84,false,false,"worker");g.restore();
        g.restore();
      });      // Second column, upper panel: air freight over a river and a landing pier.
      panel(442,8,330,147,(w,h)=>{
        sky(w,h);path([[0,107],[105,89],[w,111],[w,h],[0,h]],"#668d92");
        path([[0,115],[109,103],[228,119],[w,110]],null,"#b2cfcb",2);
        path([[0,96],[55,85],[91,94],[78,h],[0,h]],"#84946e");path([[w-70,97],[w-29,88],[w,93],[w,h],[w-79,h]],"#84946e");
        // Carry several parcels on a braced cargo pallet. The ropes attach
        // to the actual torso transform, even when the flying dragon tilts.
        const x=63+(u*19)%(w-126),y=77+Math.sin(u*1.8)*3;
        rect(248,113,77,12,"#a88862",ink);for(const px of [254,310])rect(px,125,6,17,"#705c49",ink);
        crate(284,95,23,18);
        let anchors=null;
        golem(x,y,.53,"dragon_head","dragon_body","dragon_leg",1,38,{flightState:"air",flightAltitude:8},{flightAmount:1,flightSpeed:55,flightDir:1,onTorsoAnchors:p=>{anchors=p;}});
        if(anchors){
          const ax=anchors.reduce((s,p)=>s+p.x,0)/3,ay=anchors.reduce((s,p)=>s+p.y,0)/3;
          const cx=ax-8+Math.sin(u*1.8)*2,cy=Math.min(112,ay+65);
          // Three load-bearing ropes, not a floating outline: two outer
          // corners and the center of the top crate bundle.
          const dest=[[cx-31,cy+16],[cx,cy-5],[cx+31,cy+16]];
          for(let i=0;i<3;i++){
            const a=anchors[i],d=dest[i];
            path([[a.x,a.y],[d[0],d[1]]],null,"#4d3a31",2.7);
            path([[a.x,a.y],[d[0],d[1]]],null,"#c5a77d",1.3);
            oval(a.x,a.y,2.7,2.7,"#d2ad73");
          }
          crate(cx-31,cy,22,16);crate(cx-8,cy,23,16);crate(cx+16,cy,15,16);
          crate(cx-20,cy-17,24,17);crate(cx+5,cy-17,24,17);
          rect(cx-33,cy+16,66,4,"#806044",ink);
          for(const [dx,dy] of dest)oval(dx,dy,2.3,2.3,"#584334");
        }      });
      // Gate: the doorway stays completely open. Render actors in foot-y
      // order and keep both guards on separate side platforms.
      panel(782,8,330,304,(w,h)=>{
        sky(w,h,true);rect(0,105,w,127,"#a2988b",ink);
        for(let row=0;row<5;row++)for(let x=-28;x<w;x+=39)rect(x+(row%2)*19,107+row*25,36,22,"#b3a497","#8e817b");
        for(let x=3;x<w;x+=42)rect(x,88,26,21,"#a2988b",ink);
        g.beginPath();g.roundRect(98,106,134,144,[65,65,0,0]);g.fillStyle="#525163";g.fill();g.strokeStyle=ink;g.lineWidth=3;g.stroke();
        g.save();g.beginPath();g.roundRect(110,118,110,133,[54,54,0,0]);g.clip();
        rect(110,118,110,133,"#777886");house(122,240,83,81,"#8c6967",true);g.restore();
        rect(0,240,w,h-240,"#a99a87");
        path([[120,240],[210,240],[246,h],[85,h]],"#c6b7a3");
        for(let i=0;i<7;i++)path([[i*58-20,241],[i*62-30,h]],null,"#8e8478",1);
        lamp(25,249);lamp(302,249);
        // Footpaths: residents enter and leave through the gate, never through
        // the sentries' positions; the left sentry is off the road.
        const q=(u*.105)%1,r=(u*.105+.46)%1;
        const actors=[
          // Sentries are only modestly taller than residents at the same depth.
          {y:238,draw:()=>golem(57,238,.43,"medusa_head","goblin","spider",1,0)},
          {y:253,draw:()=>golem(277,253,.48,"cyclops","crossbow","gold_leg",-1,0)},
          {y:245+q*46,draw:()=>person(140-18*q,245+q*46,.58+.20*q,true,true,"basketf",17,{front:true,shieldFace:true,basket:true,hairShape:"braid",apron:"#d3c3a3"})},
          {y:291-r*46,draw:()=>person(185+8*r,291-r*46,.78-.20*r,true,true,"citizen",17)}
        ];
        actors.sort((a,b)=>a.y-b.y);for(const a of actors)a.draw();
      });    }else{
      // Full-width splash panel: a quiet square with Aldren's monument at its center.
      panel(8,8,1104,304,(w,h)=>{
        sky(w,h,true);
        const ground=222;
        // A varied town frontage: each building has a different silhouette,
        // construction and street-level function, in the existing ink style.
        const beam="#66504b",glass="#f5dca0";
        const win=(x,y,ww=15,hh=23)=>{rect(x,y,ww,hh,glass,ink);path([[x+ww/2,y],[x+ww/2,y+hh]],null,"#92785c",1.2);path([[x,y+hh*.5],[x+ww,y+hh*.5]],null,"#92785c",1.2);};
        const arch=(x,y,ww,hh,fill)=>{g.beginPath();g.moveTo(x,y+hh);g.lineTo(x,y+ww*.5);g.quadraticCurveTo(x,y,x+ww*.5,y);g.quadraticCurveTo(x+ww,y,x+ww,y+ww*.5);g.lineTo(x+ww,y+hh);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=ink;g.lineWidth=1.7;g.stroke();};
        // Leftmost half-timbered residence, upper floor overhang and chimney.
        rect(12,126,114,96,"#ccb69a",ink);rect(5,85,129,45,"#e0c6a1",ink);
        path([[-2,86],[65,42],[142,86]],"#8f5754",ink);rect(102,45,13,25,"#997c73",ink);
        for(const xx of [12,65,128])rect(xx-2,86,5,43,beam);
        path([[13,87],[64,127],[128,87]],null,beam,4);rect(5,125,129,5,beam);
        win(23,95,18,22);win(91,95,18,22);win(21,151,23,30);win(88,151,22,30);
        arch(52,178,30,44,"#725448");
        // Low market shop, cloth awning, goods in display window and hanging sign.
        rect(143,153,105,69,"#c6ae88",ink);
        path([[136,154],[148,127],[239,127],[256,154]],"#657c86",ink);
        rect(154,165,54,38,"#65574e",ink);rect(158,169,46,26,"#dbb880",ink);
        for(let i=0;i<3;i++)crate(159+i*14,183,12,12);
        rect(217,177,20,45,"#755545",ink);
        for(let i=0;i<7;i++){const xx=140+i*16;path([[xx,158],[xx+16,158],[xx+19,173],[xx+3,173]],i%2?"#e6d6b6":"#aa6660",ink,1);}
        path([[239,142],[256,142],[256,154]],null,beam,2.5);rect(245,154,23,16,"#ac885d",ink);
        path([[251,162],[262,162]],null,"#e8cc98",2);
        // Narrow stepped-gable townhouse with a bay window.
        path([[265,222],[265,102],[277,102],[277,89],[289,89],[289,75],[325,75],[325,89],[337,89],[337,102],[349,102],[349,222]],"#bba496",ink);
        path([[263,102],[277,102],[277,89],[289,89],[289,75],[325,75],[325,89],[337,89],[337,102],[351,102]],null,"#795c62",5);
        win(299,112,17,25);rect(276,153,62,36,"#8e7367",ink);for(let k=0;k<3;k++)win(282+k*18,157,13,24);
        path([[271,151],[307,140],[343,151]],"#736978",ink);arch(295,192,25,30,"#76594f");
        // Right side: stone workshop with tall arched windows, chimney, and
        // a loading door, instead of another copy of the residential facade.
        rect(754,143,127,79,"#a5a0a0",ink);
        for(let y=147;y<222;y+=19)path([[755,y],[880,y]],null,"#89838a",1);
        path([[746,143],[770,110],[865,110],[888,143]],"#667584",ink);
        rect(858,82,14,39,"#887d7c",ink);
        arch(766,161,24,37,glass);path([[778,163],[778,198]],null,"#88765f",1.4);
        arch(800,170,39,52,"#64584f");path([[819,179],[819,222]],null,"#998472",1.4);
        rect(847,164,23,29,glass,ink);
        rect(762,145,112,8,"#787982",ink);
        // Tall narrow inn, projecting upper story and curved roof.
        rect(897,111,97,111,"#d1bc98",ink);rect(889,81,113,44,"#b99c83",ink);
        path([[883,82],[895,67],[910,58],[946,48],[980,58],[996,67],[1008,82]],"#89666e",ink);
        rect(895,83,5,42,beam);rect(991,83,5,42,beam);rect(889,122,113,5,beam);
        win(908,91,18,22);win(962,91,18,22);win(910,144,17,24);win(965,144,17,24);
        arch(933,181,28,41,"#765646");path([[982,132],[1003,132],[1003,149]],null,beam,2.5);oval(1003,157,12,11,"#bb9667");path([[998,152],[1008,152],[1006,162],[1000,162]],null,ink,1.3);
        // Small end house: stone lower floor, asymmetric roof and shutters.
        rect(1015,152,89,70,"#b7a99a",ink);
        path([[1007,152],[1039,119],[1108,142],[1108,152]],"#9c785d",ink);
        rect(1025,167,19,24,glass,ink);rect(1019,166,5,26,"#6f8478",ink);rect(1045,166,5,26,"#6f8478",ink);
        rect(1067,181,23,41,"#786052",ink);
        tree(374,ground,.95);tree(722,ground,1.04);
        lamp(112,251);lamp(984,250);        rect(0,222,w,82,"#b9aa97");for(let row=0;row<5;row++)path([[0,224+row*16],[w,224+row*16]],null,"#a29587",1.2);
        for(let x=-80;x<w+100;x+=86)path([[w/2+(x-w/2)*.78,222],[x,304]],null,"#a29587",1.1);
        const sx=w/2;
        // A single oval raised memorial garden encloses the monument, not
        // two isolated flower patches. The rim leaves a clear pedestrian lane.
        const bedY=260,bedRX=147,bedRY=25;
        oval(sx,bedY+8,bedRX+4,bedRY+3,"rgba(64,51,47,.18)");
        oval(sx,bedY+5,bedRX,bedRY,"#8b8175");
        oval(sx,bedY,bedRX,bedRY,"#d1c3a9");
        oval(sx,bedY,bedRX-8,bedRY-6,"#687b4c");
        oval(sx,bedY-1,bedRX-15,bedRY-10,"#7e9256");
        // Stone edging joints along the front half of the raised bed.
        for(let j=0;j<=10;j++){const a=j*Math.PI/10;const xx=sx+Math.cos(a)*bedRX,yy=bedY+Math.sin(a)*bedRY;path([[xx,yy],[sx+Math.cos(a)*(bedRX-8),bedY+Math.sin(a)*(bedRY-6)]],null,"#9c9080",1.1);}
        const blossom=(x,y,i)=>{
          const c=["#d9a4ae","#e6c36d","#ede1c2","#b985b5","#ca7f70"][i%5],h=9+(i*7)%8;
          path([[x,y],[x-1,y-h]],null,"#4b6d43",1.7);
          oval(x-3,y-4,4,2,"#8ba663");oval(x+3,y-6,3,1.8,"#698952");
          for(let k=0;k<5;k++){const a=k*Math.PI*2/5;oval(x-1+Math.cos(a)*2.7,y-h+Math.sin(a)*2.7,2.4,2.3,c);}
          oval(x-1,y-h,1.7,1.7,"#b98f49");
        };
        // Rear planting behind the statue, following the garden's ellipse.
        for(let i=0;i<23;i++){const a=Math.PI+(i+.5)*Math.PI/23;blossom(sx+Math.cos(a)*127,bedY+Math.sin(a)*14,i);}
        // The approved illustration retains its own stone pedestal.
        const statueH=252,statueBottom=267;
        if(aldrenStatueImage.complete&&aldrenStatueImage.naturalWidth>0){
          const statueW=statueH*aldrenStatueImage.naturalWidth/aldrenStatueImage.naturalHeight;
          oval(sx,statueBottom+1,statueW*.51,6,"rgba(65,53,55,.23)");
          g.drawImage(aldrenStatueImage,sx-statueW/2,statueBottom-statueH,statueW,statueH);
        }
        // Front and side flowers stay below the emblem and clear of the
        // figure; leave the center of the pedestal visible.
        for(let i=0;i<29;i++){
          const a=(i+.5)*Math.PI/29,xx=sx+Math.cos(a)*128,yy=bedY+Math.sin(a)*15;
          if(Math.abs(xx-sx)<79)continue;
          blossom(xx,yy,i+2);
        }
        for(const side of [-1,1])for(let i=0;i<7;i++){const xx=sx+side*(83+i*8),yy=270-(i%3)*3;blossom(xx,yy,i+3);}
        // Keep both working golems in the outer lanes, well clear of the
        // stationary visitors and the pedestrian lane on the right.
        const lp=u*.24,rp=u*.30;
        const lx=127-62*Math.cos(lp),ld=Math.sin(lp)>=0?1:-1;
        golem(lx,278,.85,"orc","gold_body","brute_leg",ld,29*Math.abs(Math.sin(lp)));
        crate(lx+(ld>0?16:-48),221,32,25);
        const rx=1010+35*Math.cos(rp),rd=Math.sin(rp)>=0?-1:1;
        golem(rx,283,.74,"janus","goblin","wheel",rd,35*Math.abs(Math.sin(rp)));        // Individually cast townsfolk: clothing silhouettes and palettes are
        // explicit, so no two adjacent residents accidentally share a sprite.
        person(303,278,.94,false,true,"observerf",18,{cloth:"#a2594f",hair:"#68452d",hairShape:"braid",hem:5,skirt:22,trim:"#dbb47d",width:1.02});
        person(347,284,.63,false,true,"observer-child",18,{cloth:"#c69c42",hair:"#a9743e",vest:"#77543d",hem:16,width:.88});
        person(386,282,.83,false,true,"elder",18,{cloth:"#6d695c",hair:"#c5bdb1",beard:"#c5bdb1",hood:"#77716c",hem:10,width:.92});
        person(727,275,.98,false,false,"worker",18,{cloth:"#82969b",hair:"#47362e",vest:"#715347",hat:"#92765b",apron:"#9d8e71",width:1.2});
        person(773,285,.67,false,false,"childf",18,{cloth:"#9276a4",hair:"#a46942",hairShape:"bun",hem:9,skirt:17,trim:"#cbb5d7",width:.87});
        person(819,280,.88,false,false,"basketf",18,{cloth:"#547963",hair:"#382e31",hood:"#d0bda1",hem:6,skirt:23,apron:"#b9c5aa",basket:true,width:1.05});
        person(886+17*Math.cos(u*.48),299,.82,Math.abs(Math.sin(u*.48))>.12,Math.sin(u*.48)<0,"visitorf",8,{cloth:"#4c688e",hair:"#ba8d59",hairShape:"braid",hem:8,skirt:18,vest:"#d3b9a0",trim:"#9db5cc",width:.91});
        // The square remains alive; the monument itself never moves.
      });
    }
  }
  document.getElementById("rerollHead").addEventListener("click", () => {
    if(state.homeLevel){const m=selectedUnit&&state.monsters.find(m=>m.id===selectedUnit.id);const donor=state.monsters.find(a=>m&&!a.nativeKind&&a.id!==m.id&&a.bodyHp>0);if(m&&donor){const r=Sim.swapHomePart(state,m.id,"head",donor.id);showToast(r.ok?"两只魔偶已互换部件":r.reason,!r.ok);}syncUI();return;}
    const res = Sim.rerollBenchSlot(state, "head");
    if (!res.ok) showToast(res.reason, true);
    syncUI();
  });
  document.getElementById("rerollBody").addEventListener("click", () => {
    if(state.homeLevel){const m=selectedUnit&&state.monsters.find(m=>m.id===selectedUnit.id);const donor=state.monsters.find(a=>m&&!a.nativeKind&&a.id!==m.id&&a.bodyHp>0);if(m&&donor){const r=Sim.swapHomePart(state,m.id,"body",donor.id);showToast(r.ok?"两只魔偶已互换部件":r.reason,!r.ok);}syncUI();return;}
    const res = Sim.rerollBenchSlot(state, "body");
    if (!res.ok) showToast(res.reason, true);
    syncUI();
  });
  document.getElementById("rerollLeg").addEventListener("click", () => {
    if(state.homeLevel){const m=selectedUnit&&state.monsters.find(m=>m.id===selectedUnit.id);const donor=state.monsters.find(a=>m&&!a.nativeKind&&a.id!==m.id&&a.bodyHp>0);if(m&&donor){const r=Sim.swapHomePart(state,m.id,"leg",donor.id);showToast(r.ok?"两只魔偶已互换部件":r.reason,!r.ok);}syncUI();return;}
    const res = Sim.rerollBenchSlot(state, "leg");
    if (!res.ok) showToast(res.reason, true);
    syncUI();
  });

  function drawSlotMachineStage(g, ox, oy, W, H, t, spinT, lockTimes, lockedFlags, targetIds, meta, labelText) {
    g.save();
    g.translate(ox, oy);

    // Workshop backdrop glow
    const bgGrad = g.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#121728");
    bgGrad.addColorStop(1, "#1d243b");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, W, H);

    // Subtle stone bricks
    g.strokeStyle = "rgba(56, 70, 108, 0.35)";
    g.lineWidth = 1.5;
    for (let by = 18; by < H - 40; by += 42) {
      const shift = (Math.floor(by / 42) % 2) * 32;
      for (let bx = -32 + shift; bx < W; bx += 64) {
        g.strokeRect(bx, by, 64, 42);
      }
    }

    // Floor platform
    g.fillStyle = "#232b42";
    g.fillRect(0, H - 46, W, 46);
    g.strokeStyle = "#48567d";
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, H - 46); g.lineTo(W, H - 46); g.stroke();

    // Alchemy Conduit Pipe connecting machine -> welding pedestal
    const allLocked = lockedFlags[0] && lockedFlags[1] && lockedFlags[2];
    const pipeFlow = spinT < lockTimes[2] ? 0.85 : 0.45;
    g.strokeStyle = "#3a4563";
    g.lineWidth = 12;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(192, H - 56);
    g.lineTo(510, H - 56);
    g.stroke();
    g.strokeStyle = allLocked ? `rgba(255, 214, 96, ${pipeFlow})` : `rgba(110, 214, 255, ${0.45 + Math.sin(t * 10) * 0.3})`;
    g.lineWidth = 5;
    g.setLineDash([12, 8]);
    g.lineDashOffset = -t * 70;
    g.stroke();
    g.setLineDash([]);

    // Low stone plinth + Geothermal Magma Power Conduit plugged into left side of 777 machine
    const mx = 18, my = 38, mw = 232, mh = H - 82;
    g.strokeStyle = "#3a4563"; g.lineWidth = 10; g.lineCap = "round";
    g.beginPath(); g.moveTo(0, my + mh * 0.72); g.lineTo(mx + 8, my + mh * 0.72); g.stroke();
    g.strokeStyle = "rgba(255, 168, 76, 0.85)"; g.lineWidth = 4; g.setLineDash([8, 6]); g.lineDashOffset = -t * 55;
    g.stroke();
    g.setLineDash([]);

    g.fillStyle = "#2b3248"; g.strokeStyle = "#141824"; g.lineWidth = 2;
    g.fillRect(mx + 4, my + mh - 2, mw * 0.78 - 8, 12);
    g.strokeRect(mx + 4, my + mh - 2, mw * 0.78 - 8, 12);

    // ONLY Gold Coin catalyst sliding cleanly into the lower-right front brass coin slot (at Demon Lord waist height!)
    if (spinT < 0.62) {
      const dropP = Math.min(1, spinT / 0.55);
      const slotX = mx + mw * 0.78 * 0.80;
      const slotY = my + mh * 0.82;
      const cx = slotX + (1 - dropP) * 28;
      const cy = slotY - (1 - dropP) * 14;
      g.save();
      g.globalAlpha = 1 - Math.max(0, (dropP - 0.7) / 0.3);
      g.fillStyle = "#ffd84d";
      g.strokeStyle = "#8a5c12";
      g.lineWidth = 1.8;
      g.beginPath(); g.arc(cx, cy, 7.5, 0, Math.PI * 2); g.fill(); g.stroke();
      g.restore();
    }

    const pullAmt = spinT < 0.22 ? (spinT / 0.22) * 0.25 :
                    (spinT < 0.56 ? 0.25 + ((spinT - 0.22) / 0.34) * 0.75 :
                    (spinT < 0.76 ? 1.0 :
                    (spinT < 1.15 ? 1 - (spinT - 0.76) / 0.39 : 0)));

    Sprites.drawAlchemySlotMachine(g, mx, my, mw, mh, {
      t,
      pullAmt:state.homeLevel?0:pullAmt,
      compact: false,
      locked: lockedFlags,
      targetIds,
      pools: [Sim.HEADS, Sim.BODIES, Sim.LEGS],
      reelProgressFn: (idx) => getSpinReelProgress(idx, spinT)
    });

    if(!state.homeLevel){
    // The home machine uses its actual map operator, without a duplicate lord.
    const lGeom = Sprites.getAlchemyLeverGeom(mx, my, mw, mh, pullAmt, false);
    const dlX = 282;
    const dlY = H - 46;
    const dlScale = 1.44;
    const gripLocal = {
      x: (dlX - lGeom.knobX) / dlScale,
      y: (lGeom.knobY - dlY) / dlScale
    };
    const lordPose = spinT < 1.12 ? "pull" : (allLocked ? "cheer" : "idle");

    g.save();
    g.fillStyle = "rgba(0,0,0,0.42)";
    g.beginPath(); g.ellipse(dlX, H - 42, 36, 8, 0, 0, Math.PI * 2); g.fill();
    g.save();
    g.translate(dlX, dlY);
    g.scale(allLocked ? dlScale : -dlScale, dlScale); // turns proudly toward golem after reveal!
    Sprites.drawDemonLordCharacter(
      g, 0, 0, 1, t,
      lordPose,
      allLocked ? "chill" : "angry",
      { pullAmt, gripLocal }
    );
    g.restore();
    g.restore();

    }
    // --- RIGHT: ALCHEMY WELDING PEDESTAL & MONSTER CLOSE-UP SPOTLIGHT ---
    const pedX = W - 124;
    const pedY = H - 46;

    const cone = g.createLinearGradient(pedX, 8, pedX, pedY);
    cone.addColorStop(0, allLocked ? "rgba(255, 224, 120, 0.24)" : "rgba(104, 198, 255, 0.16)");
    cone.addColorStop(1, "rgba(104, 198, 255, 0)");
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(pedX - 30, 0); g.lineTo(pedX + 30, 0);
    g.lineTo(pedX + 106, pedY); g.lineTo(pedX - 106, pedY);
    g.closePath();
    g.fill();

    g.fillStyle = "#2b334d";
    g.strokeStyle = allLocked ? "#f4b94c" : "#68c6ff";
    g.lineWidth = 2.8;
    g.beginPath(); g.ellipse(pedX, pedY, 74, 18, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.strokeStyle = "rgba(255, 224, 130, 0.45)";
    g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(pedX, pedY, 52, 11, 0, 0, Math.PI * 2); g.stroke();

    if (!allLocked) {
      for (let s = 0; s < 12; s++) {
        const sa = t * 5.2 + s * (Math.PI * 2 / 12);
        const sr = 28 + Math.sin(t * 7 + s) * 14;
        g.fillStyle = s % 2 === 0 ? "#7ee2ff" : "#ffe066";
        g.beginPath();
        g.arc(pedX + Math.cos(sa) * sr, pedY - 62 + Math.sin(sa) * (sr * 0.48), 3.2, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      const revealDt = Math.max(0, spinT - lockTimes[2]);
      const pop = revealDt < 0.35 ? Math.sin((revealDt / 0.35) * Math.PI * 0.5) * 1.12 : 1.0;
      if (revealDt < 0.38) {
        const flashA = 1 - revealDt / 0.38;
        g.fillStyle = `rgba(255, 240, 180, ${flashA * 0.65})`;
        g.beginPath(); g.arc(pedX, pedY - 68, 86 * (1 - flashA * 0.4), 0, Math.PI * 2); g.fill();
      }
      const fakeMon = {
        headId: targetIds.headId,
        bodyId: targetIds.bodyId,
        legId: targetIds.legId,
        headHp: meta.maxHeadHp,
        bodyHp: meta.maxBodyHp,
        legHp: meta.maxLegHp,
        facing: -1
      };
      const fit = (pedY - 4 - (labelText ? 43 : 8)) / Sprites.getModularHeadHeight(fakeMon);
      const revealScale = Math.min(1.18, fit / 1.12) * pop;
      Sprites.drawModularMonster(g, pedX, pedY - 4, revealScale, fakeMon, t, meta.stability);

      if (labelText) {
        g.fillStyle = "rgba(14, 18, 30, 0.88)";
        g.strokeStyle = meta.isGoldResonance ? "#ffd24d" : "#4b5a82";
        g.lineWidth = 1.6;
        g.beginPath(); g.roundRect(pedX - 118, 12, 236, 26, 99); g.fill(); g.stroke();
        g.fillStyle = meta.isGoldResonance ? "#ffe478" : "#eef4ff";
        g.font = "bold 12px Microsoft YaHei, sans-serif";
        g.textAlign = "center";
        g.fillText((globalThis.GameI18n?.text || (text=>text))(labelText), pedX, 29);
      }
    }

    g.restore();
  }

  // The draw review shows awarded cards, not dispatch/roster controls.
  function openBatchReview() {
    const rolls = state.homeLastRolls || [];
    const stored = state.homeLastBatch?.entries || [];
    if (!rolls.length && !stored.length) return;
    let wholeIndex = 0;
    const outcomes = rolls.length ? rolls.map(o => {
      const whole = o.wholePrize || o.symbol === "整机大奖" || o.tier === "whole";
      const entry = whole ? o.entry || stored[wholeIndex++] || null : null;
      return {...o, entry, wholePrize:whole, tier:o.tier || (whole ? "whole" : "normal")};
    }) : stored.map(entry => ({kind:"parts", tier:"whole", wholePrize:true, entry}));
    lastSpinResult = {count:outcomes.length, outcomes,
      lastParts:rolls[rolls.length - 1]?.parts || [],
      entry:stored[0] || outcomes.find(o => o.entry)?.entry || {...state.bench}};
    spinReveal = null; spinAnimTimer = 0;
    spinModal.classList.add("open"); syncSpinModalUI();
  }
  document.getElementById("homeLastBatch").onclick = openBatchReview;
  function openHomeSpinModal(fromModel=false){
    if(!state.homeLevel){triggerSpin777(1);return;}
    if(state.homeSpinJob?.approachOnly){showToast("角色正在前往摇奖机");return;}
    if(!state.homeSpinJob&&!spinReveal&&!Sim.hasAdjacentMachineOperator(state)&&["prep","battle"].includes(state.phase)){
      const approach=Sim.requestMachineApproach(state);
      if(!approach.ok||approach.pending){showToast(approach.reason,!approach.ok);syncUI();return;}
    }
    if(!state.homeSpinJob&&!spinReveal&&!lastSpinResult?.outcomes?.length&&(state.homeLastRolls?.length||state.homeLastBatch?.entries?.length)){
      openBatchReview();
    }else{
      if(!state.homeSpinJob&&!spinReveal&&!lastSpinResult?.outcomes?.length)lastSpinResult=null;
      spinModal.classList.add("open");syncSpinModalUI();
    }
    drawSpinCloseup();syncUI();
  }

  function hitCloseupLever(e){
    const r=spinCloseupCanvas.getBoundingClientRect();
    if(!r.width||!r.height)return false;
    const x=(e.clientX-r.left)*600/r.width,y=(e.clientY-r.top)*192/r.height;
    const {x:mx,y:my,w:mw,h:mh}=HOME_SLOT_STAGE_RECT;
    const g=Sprites.getAlchemyLeverGeom(mx,my,mw,mh,0,false,true);
    const dx=g.knobX-g.pivX,dy=g.knobY-g.pivY;
    const t=Math.max(0,Math.min(1,((x-g.pivX)*dx+(y-g.pivY)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(x-g.pivX-t*dx,y-g.pivY-t*dy)<=15;
  }
  spinCloseupCanvas.addEventListener("pointermove",e=>{
    spinCloseupCanvas.style.cursor=state.homeLevel&&!document.getElementById("btnRepeatSpin1").disabled&&hitCloseupLever(e)?"pointer":"default";
  });
  spinCloseupCanvas.addEventListener("pointerleave",()=>{spinCloseupCanvas.style.cursor="default";});
  spinCloseupCanvas.addEventListener("click",e=>{
    if(state.homeLevel&&!document.getElementById("btnRepeatSpin1").disabled&&hitCloseupLever(e))repeatHomeSpinFromModal(1);
  });
  // Continue operating the physical 777 without dismissing/reopening the
  // result window. Queue ONE job at a time and charge only on completion.
  function repeatHomeSpinFromModal(count) {
    if(!state.homeLevel || !spinModal.classList.contains("open"))return;
    if(state.homeSpinJob || state.homeSpinResult){
      showToast(tr("摇奖机正在运转，请稍候","Slot machine is running, please wait"),true);return;
    }
    if(spinReveal && !spinReveal.locked.every(Boolean)){
      showToast("请先看完或跳过这一轮转轮动画",true);return;
    }
    // Closing the previous reveal is necessary for the normal async machine
    // pipeline to deliver the next batch; the modal itself stays open.
    finishSpinRevealNow(true);
    const res=Sim.requestAdjacentHomeSpin(state,count);
    if(!res.ok&&res.reason==="摇奖机无法到达")spinModal.classList.remove("open");
    showToast(res.reason,!res.ok);
    syncSpinModalUI();
    syncUI();
  }
  for(const count of [1,10,20,50]){
    document.getElementById("btnRepeatSpin"+count).addEventListener("click",()=>repeatHomeSpinFromModal(count));
  }


  function renderHomePityMeters() {
    const host = document.getElementById("homeSpinPityMeters");
    if (!host) return;
    const entries = [
      { cls: "golden_dragon", label: "日冕龙部件保底", cur: state.homeRarePity?.golden_dragon || 0, max: Sim.HOME_RARE_PITY.golden_dragon }
    ];
    const sig = entries.map(e => `${e.cur}/${e.max}`).join("|");
    if (host.dataset.sig === sig && host.childElementCount === entries.length) return;
    host.dataset.sig = sig;
    host.replaceChildren();
    for (const e of entries) {
      const pct = Math.max(0, Math.min(100, (e.cur / Math.max(1, e.max)) * 100));
      const remaining = e.max - e.cur;
      const near = e.cur > 0 && (remaining <= 1 || (e.max >= 10 && remaining <= 3) || pct >= 80);
      const chip = document.createElement("div");
      chip.className = `pity-meter-chip ${e.cls}${near ? " near" : ""}`;
      const top = document.createElement("div");
      top.className = "pity-meter-top";
      const lbl = document.createElement("span");
      lbl.textContent = e.label;
      const val = document.createElement("span");
      val.textContent = `${e.cur}/${e.max}`;
      top.append(lbl, val);
      const track = document.createElement("div");
      track.className = "pity-meter-track";
      const fill = document.createElement("div");
      fill.className = "pity-meter-fill";
      fill.style.width = `${pct.toFixed(1)}%`;
      track.append(fill);
      chip.append(top, track);
      host.append(chip);
    }
  }

  function syncSpinModalUI() {
    if (!spinModal.classList.contains("open")) return;
    const titleEl = document.getElementById("spinModalTitle");
    const meterEl = document.getElementById("spinModalMeter");
    const goldEl = document.getElementById("spinModalGold");
    const headEl = document.getElementById("spinRevealHeadline");
    const descEl = document.getElementById("spinRevealDesc");
    const btnSell = document.getElementById("btnSpinModalSell");
    const btnDep = document.getElementById("btnSpinModalDeploy");
    const btnClose = document.getElementById("btnSpinModalClose");

    meterEl.textContent = state.homeLevel ? `👑 奖池 ${Sim.getJackpotPool(state)}金` : `炉温共鸣 ${Math.min(100, state.jackpotMeter || 0)}% · 👑 奖池 ${Sim.getJackpotPool(state)}金`;
    meterEl.style.display='';
    if (goldEl) {
      goldEl.style.display = state.homeLevel ? "" : "none";
      if (state.homeLevel) goldEl.textContent = `🪙 持有 ${state.gold}金`;
    }
    const isSpinning = Boolean(spinReveal && !spinReveal.locked.every(Boolean));
    const waiting = Boolean(state.homeLevel && state.homeSpinJob);
    const reviewing = state.homeLevel && !isSpinning && !waiting && Boolean(lastSpinResult?.outcomes?.length);
    const batchBox = document.getElementById("homeBatchReview");
    const showHomeTray = Boolean(state.homeLevel && (reviewing || waiting || isSpinning));
    batchBox.style.display = showHomeTray ? "flex" : "none";
    if (reviewing) {
      window.SpinRewardUI.render(lastSpinResult, Sim, Sprites);
    } else if (waiting) {
      const cnt = state.homeSpinJob?.count || 1;
      const st = state.homeSpinJob.phase === "walking"
        ? `${state.homeSpinJob.operatorName} 正在前往摇奖机 · 本批 ${cnt} 抽`
        : `${state.homeSpinJob.operatorName} 正在拉动摇杆 · 本批 ${cnt} 抽`;
      window.SpinRewardUI.renderPending(cnt, st);
    } else if (isSpinning) {
      const cnt = lastSpinResult?.count || spinReveal?.batchCount || 1;
      window.SpinRewardUI.renderPending(cnt, `转轮高速运转中 · 本批 ${cnt} 抽`);
    }

    const mood = waiting ? "waiting" : isSpinning ? "spinning" : (lastSpinResult?.presentation?.grade || "idle");
    spinModal.dataset.spinMood = mood;

    const repeatRow=document.getElementById("homeSpinAgain");
    repeatRow.style.display=state.homeLevel?"flex":"none";
    document.getElementById("btnSpinModalOpenAssembly").style.display=state.homeLevel?"":"none";
    if(state.homeLevel){
      const allowed=["prep","battle"].includes(state.phase) && !(state.wave===1&&state.phase!=="prep") && (state.machineHp??120)>0&&!state.machineCarrierId&&!state.machineDropped&&!state.machineStolen;
      const adjacent=Sim.hasAdjacentMachineOperator(state);
      const free=Math.max(0,Math.floor(state.freeSpins||0));
      document.getElementById("homeSpinGiftNote").textContent=free>0?`赠送 ${free} 次免费摇奖 · 连摇自动抵扣`:"";
      for(const count of [1,10,20,50]){
        const btn=document.getElementById("btnRepeatSpin"+count);
        const price=Sim.getSpinGoldCost(state,count);
        btn.textContent=(count===1?(lastSpinResult?.outcomes?.length?"再摇 1 次":"摇奖 1 次"):`连摇 ${count} 次`)+` · ${price===0?"免费":price+"金"}`;
        btn.disabled=!allowed || !adjacent || waiting || isSpinning || Boolean(state.homeSpinResult) || state.gold<price;
        btn.title=!allowed?"本关当前阶段不能继续摇奖":waiting?"摇奖机正在运转":isSpinning?"请先看完或跳过本轮转轮":!adjacent?"请先让角色站到摇奖机相邻一格":state.gold<price?`金币不足：需要${price}金，现有${state.gold}金`:`${price===0?"本次免费":`消耗 ${price} 金币`}${free>0?`（含 ${Math.min(count,free)} 次赠送摇奖）`:""}，操作角色留在机器旁`;
      }
      renderHomePityMeters();
      document.getElementById("homeSpinAgainNote").textContent =
        (!adjacent&&!waiting&&!isSpinning?"请先让角色站到摇奖机相邻一格。 ":"")+"基础概率：" + [["普通部件","normal"],["黄金部件","gold"],["日冕龙部件","golden_dragon"],["整机大奖","whole"]].filter(([,key])=>Sim.HOME_SPIN_CHANCES[key]>0).map(([label,key]) => label+" "+Number((Sim.HOME_SPIN_CHANCES[key]*100).toFixed(2))+"%").join(" · ");
    }
    if(waiting){
      titleEl.textContent="🎰 摇奖机 · 摇奖中";
      headEl.textContent=`${state.homeSpinJob.operatorName} · ${state.homeSpinJob.phase==="walking"?"正在赶到机器旁":"正在摇动机械摇杆"}`;
      descEl.textContent=state.paused?
        "已暂停，继续游戏后摇奖流程才会推进；不会重复扣费。":
        "摇奖完成后会自动展示新结果，操作角色留在机器旁。";
      btnSell.style.display="none";btnDep.style.display="none";
      btnClose.textContent="关闭窗口（摇奖继续）";
      return;
    }
    if (isSpinning) {
      titleEl.textContent = "🎰 摇奖机 · 摇奖中";
      headEl.textContent = "投入金币触媒，三个零件图案窗口高速旋转中……";
      descEl.textContent = "提示：点击空白处或按 Space 可跳过转轮动画；普通结果仅入零件库存";
      btnSell.style.display = "none";
      btnDep.style.display = "none";
      btnClose.textContent = "跳过等待";
      return;
    }

    const r = lastSpinResult;
    const entry = (r && r.entry) || { headId: state.bench.headId, bodyId: state.bench.bodyId, legId: state.bench.legId };
    const hDef = Sim.getHead(entry.headId);
    const bDef = Sim.getBody(entry.bodyId);
    const lDef = Sim.getLeg(entry.legId);
    const meta = Sim.computeMonsterMeta(entry.headId, entry.bodyId, entry.legId);

    if (r && r.count > 1) {
      titleEl.textContent = `🎰 ${r.count} 连抽炼金汇总 · 最佳魔偶特写`;
      headEl.textContent = `👑 最佳：${hDef.name} + ${bDef.name} + ${lDef.name}`;
      descEl.textContent = `共获 ${r.count} 组魔偶（含 ${r.goldPartRolls || 0} 组含金组件${r.tripleJackpots > 0 ? `、${r.tripleJackpots} 次黄金共鸣` : ""}，附赠 +${r.bonusGold || 0}金币）`;
      btnSell.style.display = "none";
      btnDep.style.display = "inline-block";
      btnClose.textContent = "收入待命栏";
      if(state.homeLevel){
        titleEl.textContent=`摇奖机 · ${r.count} 连摇完成`;headEl.textContent=`已造出 ${r.monsters?r.monsters.length:r.count} 只魔偶`;
        descEl.textContent=state.autoDeploy?`花费 ${r.goldSpent} 金，正在走向分散驻点`:`花费 ${r.goldSpent} 金，魔偶在机器附近待命`;
        btnDep.textContent="派遣这批魔偶";btnDep.style.display=['prep','battle'].includes(state.phase)?"inline-block":"none";btnClose.textContent="回到地下城";
      }
    } else {
      if (meta.isGoldResonance) {
        titleEl.textContent = "👑 先祖黄金共鸣！！";
        headEl.textContent = `三金对齐：${hDef.name} + ${bDef.name} + ${lDef.name}`;
        descEl.textContent = `👑 领取累积奖池 +${r?.jackpotAwarded || r?.bonusGold || 0}金币 · 奖池重置为${Sim.JACKPOT_BASE}金 · 刷新闸门冷却！`;
      } else if (r && r.resonanceKind === "mech_synergy") {
        titleEl.textContent = "⚙ 纯机械同调 · 缝合完成";
        headEl.textContent = `${hDef.name} + ${bDef.name} + ${lDef.name}（回收 +${Sim.RESONANCE_GOLD.mech_synergy} 金币机械零件）`;
        descEl.textContent = meta.limbNote;
      } else if (r && r.resonanceKind === "arcane_synergy") {
        titleEl.textContent = "✨ 有机魔导同调 · 缝合完成";
        headEl.textContent = `${hDef.name} + ${bDef.name} + ${lDef.name}（附赠 +${Sim.RESONANCE_GOLD.arcane_synergy} 金币余烬）`;
        descEl.textContent = meta.limbNote;
      } else {
        titleEl.textContent = "🎰 摇奖机 炼成完成 · 魔偶登场！";
        headEl.textContent = `${hDef.name} + ${bDef.name} + ${lDef.name}（攻${meta.atk} · 血${meta.maxHeadHp + meta.maxBodyHp + meta.maxLegHp} · 速${meta.spd}）`;
        descEl.textContent = meta.limbNote;
      }
      const inQueue = (state.benchQueue || []).some(q => q.uid === entry.uid);
      btnSell.style.display = inQueue ? "inline-block" : "none";
      btnSell.textContent = `♻️ 五折回收 (+${Sim.SELL_REFUND}金)`;
      btnDep.style.display = inQueue && state.phase !== "intermission" ? "inline-block" : "none";
      btnClose.textContent = state.homeLevel ? "回到家里，安排防守" : (state.autoDeploy ? "自动出征 / 收下" : "收入待命栏");
    }
    if(state.homeLevel && r?.outcomes){
      const last = r.presentation?.outcome || r.outcomes[r.outcomes.length - 1];
      const partCount = r.outcomes.filter(o => o.award).length;
      const wholeCount = r.outcomes.filter(o => o.wholePrize || o.tier === "whole").length;
      titleEl.textContent = wholeCount ? "👑 整机大奖" : "🎰 摇奖结果";
      headEl.textContent = r.count > 1 ?
        `本批 ${r.count} 抽 · ${partCount} 件部件 · ${wholeCount} 个整机` :
        last.kind === "empty" ? "本次未中奖" :
        last.wholePrize ? "👑 获得高级整机" : "获得：" + (
          last.award?.type === "head" ? Sim.getHead(last.award.id).name :
          last.award?.type === "body" ? Sim.getBody(last.award.id).name :
          last.award?.type === "leg" ? Sim.getLeg(last.award.id).name :
          last.award?.type === "wing" ? Sim.getWing(last.award.id).name : "奖励");
      const queuedWhole = r.outcomes.some(o => o.storedWholeParts || ((o.wholePrize || o.tier === "whole") && o.monster === null));
      descEl.textContent = queuedWhole ?
        "控制名额已满，整机部件已存入仓库" :
        (partCount > 0 ? "部件已自动收入仓库" : "");
      btnSell.style.display = "none";
      btnDep.style.display = "none";
      btnClose.textContent = "返回宅邸";
      return;
    }
    if(state.homeLevel){
      titleEl.textContent = "🎰 摇奖机";
      headEl.textContent = "";
      descEl.textContent = "";
      btnSell.style.display = "none";
      btnDep.style.display = "none";
      btnClose.textContent = "返回宅邸";
    }
  }

  const HOME_SLOT_STAGE_RECT = { x: 112, y: 12, w: 406, h: 244 };

  function drawHomeSpinBackdrop(g, W, H, t, mood, reducedMotion) {
    const floorY = H + 20;
    const wainscotY = H - 42;
    const flicker = reducedMotion ? 1 : (0.94 + Math.sin(t * 4.2) * 0.04 + Math.cos(t * 7.1) * 0.02);

    // 1. Aldren's Cozy Plum-Burgundy Bedchamber Wall (natural close-up, no staged symmetry)
    const bg = g.createLinearGradient(0, 0, 0, wainscotY);
    bg.addColorStop(0, "#241731");
    bg.addColorStop(0.6, "#342044");
    bg.addColorStop(1, "#3f264b");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, wainscotY);

    // Subtle vertical damask wallpaper stripes
    g.save();
    for (let x = 0; x < W; x += 26) {
      g.fillStyle = (Math.floor(x / 26) % 2 === 0) ? "rgba(255, 224, 178, 0.024)" : "rgba(14, 8, 22, 0.075)";
      g.fillRect(x, 0, 13, wainscotY);
    }

    // 2. Warm Carved Oak Wainscoting along lower wall + brass chair rail
    const wainGrad = g.createLinearGradient(0, wainscotY, 0, floorY);
    wainGrad.addColorStop(0, "#503122");
    wainGrad.addColorStop(1, "#382117");
    g.fillStyle = wainGrad;
    g.fillRect(0, wainscotY, W, floorY - wainscotY);
    g.strokeStyle = "rgba(24, 12, 8, 0.45)";
    g.lineWidth = 1.5;
    for (let px = -14; px < W; px += 76) {
      g.strokeRect(px, wainscotY + 10, 62, floorY - wainscotY - 18);
    }
    g.fillStyle = "#6e4931";
    g.fillRect(0, wainscotY - 4, W, 6);
    g.fillStyle = "rgba(232, 180, 96, 0.45)";
    g.fillRect(0, wainscotY - 4, W, 1.5);

    // 3. Soft Asymmetric Wall Lantern Sconce on the right wall (fits any room if player moves the machine)
    const sx = W - 64, sy = 44;
    const sg = g.createRadialGradient(sx, sy + 24, 4, sx, sy + 24, 96 * flicker);
    sg.addColorStop(0, "rgba(255, 214, 128, 0.42)");
    sg.addColorStop(0.5, "rgba(228, 134, 72, 0.15)");
    sg.addColorStop(1, "rgba(180, 70, 90, 0)");
    g.fillStyle = sg; g.beginPath(); g.arc(sx, sy + 24, 96 * flicker, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2b1c26"; g.strokeStyle = "#8c6132"; g.lineWidth = 2.2;
    g.beginPath(); g.roundRect(sx - 14, sy, 28, 44, [14, 14, 3, 3]); g.fill(); g.stroke();
    const lg = g.createRadialGradient(sx, sy + 20, 2, sx, sy + 20, 20);
    lg.addColorStop(0, "rgba(255, 232, 160, 0.92)");
    lg.addColorStop(0.7, "rgba(224, 122, 76, 0.65)");
    lg.addColorStop(1, "rgba(120, 44, 52, 0.35)");
    g.fillStyle = lg; g.beginPath(); g.roundRect(sx - 12, sy + 2, 24, 40, [12, 12, 2, 2]); g.fill();
    g.strokeStyle = "#3a221d"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx, sy + 44); g.moveTo(sx - 14, sy + 22); g.lineTo(sx + 14, sy + 22); g.stroke();

    // 5. Mood-tinted warm spotlight behind the big 777 machine
    const spotCx = HOME_SLOT_STAGE_RECT.x + HOME_SLOT_STAGE_RECT.w * 0.39;
    const spotCy = H * 0.48;
    const spot = g.createRadialGradient(spotCx, spotCy, 22, spotCx, spotCy, W * 0.48);
    if (mood === "jackpot") {
      spot.addColorStop(0, "rgba(255, 214, 96, 0.45)");
      spot.addColorStop(0.55, "rgba(232, 148, 52, 0.16)");
      spot.addColorStop(1, "rgba(44, 24, 52, 0)");
    } else if (mood === "win") {
      spot.addColorStop(0, "rgba(120, 236, 208, 0.28)");
      spot.addColorStop(0.55, "rgba(232, 178, 86, 0.12)");
      spot.addColorStop(1, "rgba(44, 24, 52, 0)");
    } else if (mood === "spinning") {
      spot.addColorStop(0, "rgba(255, 198, 96, 0.32)");
      spot.addColorStop(0.55, "rgba(212, 124, 68, 0.12)");
      spot.addColorStop(1, "rgba(44, 24, 52, 0)");
    } else {
      spot.addColorStop(0, "rgba(246, 194, 108, 0.20)");
      spot.addColorStop(0.6, "rgba(180, 102, 64, 0.07)");
      spot.addColorStop(1, "rgba(44, 24, 52, 0)");
    }
    g.fillStyle = spot;
    g.fillRect(0, 0, W, floorY);

    // 6. Warm Oak Bedroom Floorboards + subtle rug edge beneath the machine
    const floorGrad = g.createLinearGradient(0, floorY, 0, H);
    floorGrad.addColorStop(0, "#4e3021");
    floorGrad.addColorStop(1, "#2f1b13");
    g.fillStyle = floorGrad;
    g.fillRect(0, floorY, W, H - floorY);
    g.fillStyle = "rgba(232, 180, 96, 0.42)";
    g.fillRect(0, floorY, W, 1.5);

    // Soft cozy vignette focusing eyes on the spinning reels
    const vig = g.createRadialGradient(W * 0.5, H * 0.5, W * 0.28, W * 0.5, H * 0.5, W * 0.68);
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(14, 8, 18, 0.42)");
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);

    // Floating warm candle dust / celebration sparks
    if (!reducedMotion) {
      const sparkCount = mood === "jackpot" ? 26 : (mood === "win" || mood === "spinning" ? 16 : 8);
      for (let i = 0; i < sparkCount; i++) {
        const seed = i * 73.13 + 11.7;
        const speed = mood === "jackpot" ? 34 : (mood === "spinning" ? 28 : 16);
        const px = ((seed * 37.9 + Math.sin(t * 1.1 + i) * 18) % (W - 24) + (W - 24)) % (W - 24) + 12;
        const py = H - 20 - (((t * speed + seed * 19.3) % (H - 28)));
        const alpha = Math.sin(((H - 20 - py) / (H - 28)) * Math.PI) * (mood === "jackpot" ? 0.85 : 0.55);
        const radius = mood === "jackpot" ? (1.4 + (i % 3) * 0.7) : (1.1 + (i % 2) * 0.6);
        g.fillStyle = mood === "jackpot"
          ? `rgba(255, 224, 118, ${alpha})`
          : mood === "win"
            ? `rgba(132, 244, 222, ${alpha})`
            : `rgba(255, 206, 128, ${alpha})`;
        g.beginPath();
        g.arc(px, py, radius, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  }

  function drawSpinCloseup() {
    if (!spinModal.classList.contains("open")) return;
    const W = 600, H = 192;
    spinCloseupCtx.clearRect(0, 0, W, H);
    const r = lastSpinResult;
    const entry = (r && r.entry) || { headId: state.bench.headId, bodyId: state.bench.bodyId, legId: state.bench.legId };
    const meta = Sim.computeMonsterMeta(entry.headId, entry.bodyId, entry.legId);
    const spinT = spinReveal ? spinReveal.t : SPIN_TOTAL_DUR;
    const lockedFlags = spinReveal ? spinReveal.locked : [true, true, true];
    if(state.homeLevel){
      const g=spinCloseupCtx;
      const reducedMotion = Boolean(r?.presentation?.reducedMotion);
      const { x: mx, y: my, w: mw, h: mh } = HOME_SLOT_STAGE_RECT;
      if(state.homeSpinJob){
        const job=state.homeSpinJob;
        const pulling = job.phase === "operating";
        const downPull = pulling ? Math.sin(Math.min(1, job.elapsed / 0.75) * Math.PI * 0.5) : 0;
        const prevParts = r?.lastParts?.length === 3 ? r.lastParts : null;
        drawHomeSpinBackdrop(g, W, H, animTime, pulling ? "spinning" : "waiting", reducedMotion);
        Sprites.drawAlchemySlotMachine(g, mx, my, mw, mh, {
          t:animTime,
          pullAmt:downPull,
          compact:false,dusty:false,frontView:true,
          locked:[true,true,true],
          targetIds:{headId:state.bench.headId,bodyId:state.bench.bodyId,legId:state.bench.legId},
          resultParts:prevParts,
          pools:[Sim.HEADS,Sim.BODIES,Sim.LEGS],
          showPartIcons:true
        });

        return;
      }
      const m=lastSpinResult&&lastSpinResult.reviewUnitId&&state.monsters.find(m=>m.id===lastSpinResult.reviewUnitId);
      if(r?.outcomes?.length&&r.lastParts?.length===3){
        const opts = homeSpinMachineOptions();
        const isRolling = Boolean(spinReveal && !spinReveal.locked.every(Boolean));
        const mood = isRolling ? "spinning" : (opts.resultEffect || "waiting");
        // Lever was pulled down during homeSpinJob; now release it smoothly back up (1 -> 0) as reels launch!
        const revealPull = spinReveal && spinReveal.t < 0.32 ? Math.pow(1 - spinReveal.t / 0.32, 2) : 0;
        drawHomeSpinBackdrop(g, W, H, animTime, mood, reducedMotion);
        Sprites.drawAlchemySlotMachine(g, mx, my, mw, mh, {
          t:animTime,
          pullAmt:revealPull,
          compact:false,dusty:false,frontView:true,locked:[true,true,true],
          resultParts:r.lastParts,showPartIcons:true,pools:[Sim.HEADS,Sim.BODIES,Sim.LEGS],
          ...opts
        });
        return;
      }

      drawHomeSpinBackdrop(g,W,H,animTime,"idle",reducedMotion);
      Sprites.drawAlchemySlotMachine(g,mx,my,mw,mh,{
        t:animTime,pullAmt:0,compact:false,dusty:false,frontView:true,locked:[true,true,true],
        targetIds:{headId:state.bench.headId,bodyId:state.bench.bodyId,legId:state.bench.legId},
        pools:[Sim.HEADS,Sim.BODIES,Sim.LEGS],showPartIcons:true
      });
      return;
    }
    const hName = Sim.getHead(entry.headId).name.replace(/^[⚙🐉]\s*/, "");
    const bName = Sim.getBody(entry.bodyId).name.replace(/^[⚙🐉]\s*/, "");
    const label = meta.isGoldResonance ? `👑 黄金共鸣 · 攻${meta.atk}` : `${hName} · ${bName} · 攻${meta.atk}`;
    drawSlotMachineStage(spinCloseupCtx, 0, 0, W, H, animTime, spinT, SPIN_LOCK_TIMES, lockedFlags, entry, meta, label);
  }

  function finishSpinRevealNow(skipAutoDeploy = false) {
    if (spinReveal) {
      playSpinResultSound();
      const wasBatchSingle = (spinReveal.batchCount || 1) === 1;
      spinReveal = null;
      spinAnimTimer = 0;
      if (!state.homeLevel && !skipAutoDeploy && wasBatchSingle && state.autoDeploy && (state.phase === "prep" || state.phase === "battle")) {
        const depRes = Sim.autoDeployAllQueued(state);
        if (depRes.ok) {
          showToast(`🚶 魔偶已从寝室出发，主动前往路口/门口驻防！`);
        }
      }
      syncUI();
    }
  }

  function closeSpinModal(skipAutoDeploy = false) {
    if (!spinModal.classList.contains("open")) return;
    finishSpinRevealNow(skipAutoDeploy);
    spinModal.classList.remove("open");
    syncUI();
  }

  document.getElementById("btnSpinModalOpenAssembly").addEventListener("click",()=>{
    closeSpinModal(false);openAssemblyModal();
  });
  document.getElementById("btnSpinModalClose").addEventListener("click", () => {
    if (spinReveal && !spinReveal.locked.every(Boolean)) {
      skipSpinToStop();
      return;
    }
    closeSpinModal(false);
  });
  document.getElementById("btnSpinModalDeploy").addEventListener("click", () => {
    finishSpinRevealNow(true);
    const res = state.homeLevel?Sim.autoDispatchHomeMonsters(state,(lastSpinResult.monsters||[lastSpinResult.monster]).filter(Boolean).map(m=>m.id)):Sim.autoDeployAllQueued(state);
    if (res.ok) showToast(`已派遣 ${res.count} 只魔偶`);
    spinModal.classList.remove("open");
    syncUI();
  });
  document.getElementById("btnSpinModalSell").addEventListener("click", () => {
    const uid = lastSpinResult && lastSpinResult.entry && lastSpinResult.entry.uid;
    finishSpinRevealNow(true);
    if (uid) {
      const res = Sim.sellSingleBenchQueueItem(state, uid);
      if (res.ok) {
        if (Sfx.removeWall) Sfx.removeWall();
        showToast(`♻️ 五折回收魔偶，返还 +${res.goldGained} 金币！`);
      }
    }
    spinModal.classList.remove("open");
    syncUI();
  });
  spinModal.addEventListener("click", (e) => {
    if (e.target === spinModal) {
      if (spinReveal && !spinReveal.locked.every(Boolean)) {
        skipSpinToStop();
      } else {
        closeSpinModal(false);
      }
    }
  });

  function triggerSpin777(count = 1) {
    if(state.homeLevel){
      if(spinReveal){showToast("请等待这次炼成结束",true);return;}
      const r=Sim.requestAdjacentHomeSpin(state,count);showToast(r.reason,!r.ok);
      if(r.ok&&closeUpEnabled){spinModal.classList.add('open');syncSpinModalUI();}
      syncUI();return;
    }
    presentSpinResult(Sim.spin777Batch(state,count));
  }
  function presentSpinResult(res){
    if (res.ok && state.homeLevel) {
      lastSpinResult={...res,entry:res.entry||{...state.bench}};
      const items=[...Sim.HEADS.map(p=>({type:'head',id:p.id})),...Sim.BODIES.map(p=>({type:'body',id:p.id})),
        ...Sim.LEGS.map(p=>({type:'leg',id:p.id})),...Sim.WINGS.map(p=>({type:'wing',id:p.id}))];
      lastSpinResult.presentation=SlotFX.create(res,items,window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const lockTimes=lastSpinResult.presentation.lockTimes;
      batchReviewIndex=0;
      batchReviewData=res.monsters?.length?state.homeLastBatch:null;
      spinAnimTimer=SPIN_TOTAL_DUR;
      spinReveal={t:0,dur:lockTimes[2]+.25,lockTimes,locked:[false,false,false],lastTick:-1,jackpot:res.jackpotLevel||0,batchCount:res.count||1};
      if(Sfx.setSlotRolling)Sfx.setSlotRolling(true);
      if(res.monster){
        selectedUnit={kind:"monster",id:res.monster.id};selectedFurnitureId=null;
        // The reward popup already identifies the golem. Keep the current view.
      }
      if(closeUpEnabled){spinModal.classList.add("open");syncSpinModalUI();}
      showToast(res.count>1?`🎰 ${res.count} 连摇 · 转轮滚动中…`:"🎰 摇杆已拉下 · 转轮滚动中…");
      syncUI();return;
    }
    if (res.ok) {
      lastSpinResult = res;
      spinAnimTimer = SPIN_TOTAL_DUR;
      spinReveal = {
        t: 0,
        dur: SPIN_TOTAL_DUR,
        locked: [false, false, false],
        lastTick: -1,
        jackpot: res.jackpotLevel || 0,
        batchCount: res.count
      };
      if (res.count > 1) {
        spinReveal.locked = [true, true, true];
        spinReveal.t = SPIN_LOCK_TIMES[2];
      }
      if (Sfx.leverPull) Sfx.leverPull();
      if (closeUpEnabled) {
        spinModal.classList.add("open");
        syncSpinModalUI();
        drawSpinCloseup();
      } else {
        showToast(res.count > 1 ? `🎰 完成 ${res.count} 连抽炼金！` : "🎰 摇杆已拉下！");
      }
    } else {
      if(state.homeLevel&&res.reason==="摇奖机无法到达")spinModal.classList.remove("open");
      showToast(res.reason, true);
    }
    syncUI();
  }
  document.getElementById("btnSpin777").addEventListener("click", () => state.homeLevel?openHomeSpinModal():triggerSpin777(1));
  document.getElementById("btnSpin10").addEventListener("click", () => triggerSpin777(10));
  document.getElementById("btnSpin20").addEventListener("click", () => triggerSpin777(20));
  document.getElementById("btnSpin50").addEventListener("click", () => triggerSpin777(50));
  leverCanvas.addEventListener("click", () => state.homeLevel?openHomeSpinModal():triggerSpin777(1));
  document.getElementById("btnToggleCloseUp").addEventListener("click", () => {
    closeUpEnabled = !closeUpEnabled;
    showToast(closeUpEnabled ? "🎬 抽卡特写镜头已开启" : "🎬 已切为侧栏摇臂反馈");
    syncUI();
  });
  document.getElementById("btnSound").addEventListener("click", () => {
    if (Sfx.toggleMute) Sfx.toggleMute();
    syncUI();
  });
  for (const [id, label, getter, setter] of [
    ["musicVolume", "musicVolumeText", "getMusicVolume", "setMusicVolume"],
    ["sfxVolume", "sfxVolumeText", "getSfxVolume", "setSfxVolume"]
  ]) {
    const slider = document.getElementById(id), display = document.getElementById(label);
    if (!slider || !display || !Sfx[getter] || !Sfx[setter]) continue;
    slider.value = String(Math.round(Sfx[getter]() * 100));
    display.textContent = slider.value + "%";
    slider.addEventListener("input", () => {
      Sfx[setter](Number(slider.value) / 100);
      display.textContent = slider.value + "%";
    });
  }

  const assemblyUI=window.GolemWorkbench.create({
    getState:()=>state,
    notify:(message,bad)=>showToast(message,bad),
    saved:(message,monster)=>{if(monster)selectedUnit={kind:"monster",id:monster.id};saveProgress(message);syncUI();},
    getTime:()=>animTime
  });
  const assemblyCommitButton=document.getElementById("btnAssemblyBuild");
  const originalAssemblyCommit=assemblyCommitButton.onclick;
  let assemblyFeedback=null;
  const assemblySelectionKey=()=>JSON.stringify([state.phase,window.GolemAssemblyDrag.target(),Object.values(window.GolemAssemblyDrag.selection()).map(p=>p?.uid||null)]);
  assemblyCommitButton.onclick=function(e){
    const drag=window.GolemAssemblyDrag,originalAnnounce=drag.announce;
    const target=drag.target(),before=Sim.getControlledCount(state);
    let failure="";
    drag.announce=function(message,bad,...args){if(bad)failure=message;return originalAnnounce.call(this,message,bad,...args);};
    try{originalAssemblyCommit.call(this,e);}
    catch(err){console.error("Assembly commit failed",err);failure=err?.message||"改装失败，请重新选择零件";}
    finally{drag.announce=originalAnnounce;}
    const success=!failure&&(target?!drag.dirty():Sim.getControlledCount(state)>before);
    assemblyFeedback={key:assemblySelectionKey(),text:success?(target?"修改完成 · 旧部件已返仓":"组装完成"):failure||"未完成，请检查所选零件",success};
    syncAssemblyModal();
  };
  function openAssemblyModal(fromModel=false){
    assemblyFeedback=null;assemblyUI.open();
  }
  function closeAssemblyModal(){assemblyFeedback=null;assemblyUI.close();}
  function syncAssemblyModal(){
    assemblyUI.sync();
    if(!document.getElementById("assemblyModal").classList.contains("open")){assemblyFeedback=null;return;}
    const drag=window.GolemAssemblyDrag,note=document.getElementById("assemblyCommitNote");
    const refit=Boolean(drag.target());
    if(assemblyFeedback&&assemblyFeedback.key!==assemblySelectionKey())assemblyFeedback=null;
    note.style.color=assemblyFeedback?(assemblyFeedback.success?"#318257":"#a63d33"):"";
    if(assemblyFeedback)note.textContent=assemblyFeedback.text;
    else if(state.phase!=="prep")note.textContent="只能在布防期修改";
    else if(refit&&!drag.dirty())note.textContent="当前无待确认的修改";
    else if(refit)note.textContent="改装不占用新名额 · 旧部件返仓";
    else if(Sim.getControlledCount(state)>=(state.controlCap||12))note.textContent="控制名额已满，可改装现有魔偶";
    assemblyCommitButton.title=assemblyCommitButton.disabled?note.textContent:"确认当前装配";
  }

  document.getElementById("btnHomeAssemble").addEventListener("click",()=>{
    const r=Sim.assembleHomeMonster(state);
    showToast(r.ok?"🔧 魔偶拼装完成":r.reason,!r.ok);
    if(r.ok){selectedUnit={kind:"monster",id:r.monster.id};saveProgress("自由拼装魔偶");}
    syncUI();
  });
  document.getElementById("btnHomeEquipWing").addEventListener("click",()=>{
    const m=selectedUnit?.kind==="monster"&&state.monsters.find(m=>m.id===selectedUnit.id&&m.bodyHp>0);
    const r=m?Sim.equipHomeWing(state,m.id,m.wingId?null:(state.inventory.wings||[])[0]):{ok:false,reason:"先选择一只魔偶"};
    showToast(r.ok?(r.wingId?"🪽 已安装翅膀":"已取下翅膀，归还库存"):r.reason,!r.ok);
    if(r.ok)saveProgress("装配翅膀");
    syncUI();
  });
  document.getElementById("btnDeploy").addEventListener("click", () => {
    mode = mode === "deploy" ? "normal" : "deploy";
    syncUI();
  });
  document.getElementById("btnToggleAutoDeploy").addEventListener("click", () => {
    state.autoDeploy = !state.autoDeploy;
    if(state.autoDeploy)state.autoStore=false;
    if(state.homeLevel){showToast(state.autoDeploy?"新魔偶将自动走向不同的防守位置":"新魔偶将在机器附近待命");saveProgress('派遣设置');syncUI();return;}
    if (state.autoDeploy && (state.benchQueue || []).length > 0 && state.phase !== "intermission") {
      const res = Sim.autoDeployAllQueued(state);
      if (res.ok) showToast(`🤖 自动上阵已开启！已派出 ${res.count} 只魔偶从寝室出征！`);
    } else {
      showToast(state.autoDeploy ? "🤖 自动上阵已开启：摇出后将从寝室自动前往路口" : "🤖 自动上阵已关闭：摇出怪物暂存待命栏");
    }
    syncUI();
  });
  document.getElementById("homeDispatchAll").addEventListener("click",()=>{
    const r=Sim.autoDeployAllQueued(state);showToast(r.ok?`已派遣 ${r.count} 只魔偶，正在走向不同驻点`:r.reason||"没有可派遣的魔偶",!r.ok);if(r.ok)saveProgress('批量派遣');syncUI();
  });

  const INTRO_ACTS = [
    { start: 0, dur: 6.2 },
    { start: 6.2, dur: 6.6 },
    { start: 12.8, dur: 5.8 },
    { start: 18.6, dur: 8.0 }
  ];

  function getIntroActIdx(t) {
    if (t < INTRO_ACTS[1].start) return 1;
    if (t < INTRO_ACTS[2].start) return 2;
    if (t < INTRO_ACTS[3].start) return 3;
    return 4;
  }

  function jumpIntroAct(actNum, pauseAuto = true) {
    const idx = Math.max(1, Math.min(4, actNum));
    introTime = INTRO_ACTS[idx - 1].start + 0.04;
    if (pauseAuto) introAutoAdvance = false;
    drawIntroCutscene();
  }

  function drawLoungingDemon(g, x, y, t, mood = "chill") {
    // Cozy lounging Demon Lord silhouette on sofa / peeking from rubble (NOT his battle obsidian throne!)
    g.save();
    g.translate(x, y);
    const bob = mood === "chill" ? Math.sin(t * 2.2) * 1.4 : Math.sin(t * 9) * 1.5;
    g.translate(0, bob);

    // Warm burgundy bathrobe / lounge cloak
    g.fillStyle = "#7a1f36";
    g.strokeStyle = "#191620";
    g.lineWidth = 2.4;
    g.beginPath();
    g.roundRect(-20, -34, 40, 36, [12, 12, 6, 6]);
    g.fill(); g.stroke();
    // Gold trim sash
    g.fillStyle = "#f4b94c";
    g.fillRect(-17, -18, 34, 5);

    // Horns + head
    g.fillStyle = "#4d1b2c";
    g.beginPath(); g.roundRect(-14, -56, 28, 24, 9); g.fill(); g.stroke();
    g.fillStyle = "#f3b54a";
    g.beginPath(); g.moveTo(-10, -54); g.lineTo(-24, -74); g.lineTo(-3, -55); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(10, -54); g.lineTo(24, -74); g.lineTo(3, -55); g.closePath(); g.fill(); g.stroke();

    // Eyes
    g.fillStyle = mood === "angry" ? "#ff5e57" : "#ffe270";
    if (mood === "chill") {
      // Half-lidded relaxed eyes
      g.fillRect(-9, -45, 6, 2.5);
      g.fillRect(3, -45, 6, 2.5);
    } else {
      g.beginPath(); g.arc(-6, -44, 3.0, 0, Math.PI * 2); g.arc(6, -44, 3.0, 0, Math.PI * 2); g.fill();
    }

    if (mood === "chill") {
      // Holding a steaming teacup
      g.fillStyle = "#fff4dc";
      g.strokeStyle = "#191620";
      g.lineWidth = 1.8;
      g.fillRect(16, -24, 11, 9);
      g.strokeRect(16, -24, 11, 9);
      g.strokeStyle = "rgba(255, 255, 255, 0.55)";
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(21, -27);
      g.quadraticCurveTo(18 + Math.sin(t * 4) * 3, -36, 23, -44);
      g.stroke();
    }
    g.restore();
  }

  function drawComicPanel(g, x, y, w, h, drawFn, borderColor = "#e8c882") {
    g.save();
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.clip();
    drawFn(x, y, w, h);
    g.restore();

    g.save();
    g.strokeStyle = "#0b0d14";
    g.lineWidth = 5;
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.stroke();
    g.strokeStyle = borderColor;
    g.lineWidth = 1.6;
    g.stroke();
    g.restore();
  }

  function drawLavaHotSpringScene(g, px, py, pw, ph, t, underAttack = false, strayHitP = 1) {
    const compact = ph < 200;
    const isBroken = underAttack && strayHitP >= 0.44;

    // Warm dark-slate subterranean bathhouse cavern wall
    const bg = g.createLinearGradient(px, py, px, py + ph);
    bg.addColorStop(0, isBroken ? "#16121c" : "#1c1828");
    bg.addColorStop(0.7, isBroken ? "#231a21" : "#2b2130");
    bg.addColorStop(1, "#331a18");
    g.fillStyle = bg;
    g.fillRect(px, py, pw, ph);

    // Subtle stone wall blocks along upper wall
    g.strokeStyle = "rgba(74, 84, 118, 0.28)";
    g.lineWidth = 1.4;
    const brickH = compact ? 20 : 28;
    for (let by = py + 10; by < py + ph * 0.62; by += brickH) {
      const sh = (Math.floor((by - py) / brickH) % 2) * 24;
      for (let bx = px - 24 + sh; bx < px + pw; bx += 48) {
        g.strokeRect(bx, by, 48, brickH);
      }
    }

    // Coordinates anchored cleanly to panel height (works in both Act 1 314px and Act 2 152px!)
    const floorY = py + (compact ? Math.round(ph * 0.56) : Math.round(ph * 0.60));
    const chasmTopY = py + ph - (compact ? 28 : 54);

    // Subterranean Geothermal Magma Fissure deep below thick stone terrace (geothermal heat source, NOT an open stove!)
    const lavaGrad = g.createLinearGradient(px, chasmTopY - 12, px, py + ph);
    lavaGrad.addColorStop(0, "#591d12");
    lavaGrad.addColorStop(0.45, "#cf3f16");
    lavaGrad.addColorStop(1, "#ff8b28");
    g.fillStyle = lavaGrad;
    g.fillRect(px, chasmTopY, pw, py + ph - chasmTopY);
    g.fillStyle = "rgba(255, 198, 84, 0.55)";
    for (let i = 0; i < 4; i++) {
      const lx = px + ((i * 82 + t * 14) % (pw + 30)) - 15;
      const ly = chasmTopY + (compact ? 12 : 24) + (i % 2) * (compact ? 6 : 12);
      g.beginPath(); g.ellipse(lx, ly, 24, compact ? 3 : 4.5, 0, 0, Math.PI * 2); g.fill();
    }

    // Thick Carved Stone Foundation & Arch Under-Support separating the Bathhouse Floor from the Magma Rift
    g.fillStyle = "#25293a";
    g.strokeStyle = "#11131d";
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(px, floorY);
    g.lineTo(px + pw, floorY);
    g.lineTo(px + pw, py + ph);
    g.lineTo(px + pw * 0.66, py + ph);
    // Curved heat-vent stone arch over the deep magma vein on the left
    g.quadraticCurveTo(px + pw * 0.36, chasmTopY - (compact ? 10 : 22), px + 14, py + ph);
    g.lineTo(px, py + ph);
    g.closePath();
    g.fill();
    g.stroke();

    // Solid Stone Terrace Floor leading cleanly from Right-Side Castle Doorway & Steps to the Pool!
    g.fillStyle = "#353c54";
    g.strokeStyle = "#141724";
    g.lineWidth = 2;
    g.fillRect(px, floorY, pw, compact ? 14 : 22);
    g.strokeRect(px, floorY, pw, compact ? 14 : 22);

    // Connecting Arched Castle Doorway & Stone Steps on the Right Wall (clearly connected to dungeon corridors!)
    const doorW = compact ? 44 : 64;
    const doorH = compact ? 52 : 96;
    const doorX = px + pw - doorW - (compact ? 10 : 16);
    const doorY = floorY - doorH;
    g.fillStyle = "#121521";
    g.strokeStyle = "#626d91";
    g.lineWidth = 2.6;
    g.beginPath(); g.roundRect(doorX, doorY, doorW, doorH, [doorW * 0.5, doorW * 0.5, 0, 0]); g.fill(); g.stroke();
    // Warm hallway light spilling through the open doorway
    if (!isBroken) {
      const hg = g.createLinearGradient(doorX, doorY, doorX + doorW, floorY);
      hg.addColorStop(0, "rgba(255, 200, 110, 0.20)");
      hg.addColorStop(1, "rgba(255, 160, 80, 0.04)");
      g.fillStyle = hg;
      g.fill();
    }
    // Two wide stone steps stepping down from doorway onto the bathhouse promenade
    for (let st = 0; st < 2; st++) {
      const sw = (compact ? 42 : 66) + st * 14;
      const sx = doorX - 10 - st * 14;
      const sy = floorY - (2 - st) * (compact ? 4 : 6);
      g.fillStyle = "#48516e"; g.strokeStyle = "#151824"; g.lineWidth = 1.8;
      g.fillRect(sx, sy, sw, compact ? 5 : 7);
      g.strokeRect(sx, sy, sw, compact ? 5 : 7);
    }

    // Warm Hanging Paper Lantern on Wall beside Path
    const lanX = doorX - (compact ? 16 : 24);
    const lanY = doorY + (compact ? 10 : 22);
    if (!isBroken) {
      const lg = g.createRadialGradient(lanX, lanY + 6, 2, lanX, lanY + 6, compact ? 22 : 38);
      lg.addColorStop(0, "rgba(255, 215, 115, 0.42)");
      lg.addColorStop(1, "rgba(255, 160, 60, 0)");
      g.fillStyle = lg;
      g.beginPath(); g.arc(lanX, lanY + 6, compact ? 22 : 38, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#f4b94c"; g.strokeStyle = "#191520"; g.lineWidth = 1.6;
      g.beginPath(); g.roundRect(lanX - 6, lanY, 12, compact ? 11 : 16, 4); g.fill(); g.stroke();
    }

    // Recessed Stone Onsen Pool built INTO the terrace (NOT floating on stilts over lava!)
    const poolX = px + (compact ? 20 : 24);
    const poolW = Math.max(120, doorX - poolX - (compact ? 22 : 34));
    const poolY = floorY - (compact ? 20 : 34);
    const poolH = compact ? 34 : 58;

    // Carved natural boulder rim & recessed stone curb
    g.fillStyle = isBroken ? "#383540" : "#555f7d";
    g.strokeStyle = "#151824";
    g.lineWidth = 2.6;
    g.beginPath(); g.roundRect(poolX, poolY, poolW, poolH, 12); g.fill(); g.stroke();
    // Inner recessed lip highlight
    g.strokeStyle = isBroken ? "#474452" : "#7784ab";
    g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(poolX + 5, poolY + 4, poolW - 10, poolH - 9, 9); g.stroke();

    // Stone Hot-Spring Water Spout pouring clear turquoise water on back-left rim
    const spX = poolX + (compact ? 20 : 28);
    g.fillStyle = "#48516e"; g.strokeStyle = "#151824"; g.lineWidth = 2;
    g.fillRect(spX - 9, poolY - (compact ? 14 : 24), 18, compact ? 18 : 28);
    g.strokeRect(spX - 9, poolY - (compact ? 14 : 24), 18, compact ? 18 : 28);
    g.fillStyle = "#7a5b3e";
    g.fillRect(spX - 3, poolY - (compact ? 5 : 9), 18, compact ? 4 : 6);
    g.strokeRect(spX - 3, poolY - (compact ? 5 : 9), 18, compact ? 4 : 6);

    if (!isBroken) {
      // Clear turquoise mineral hot-spring water recessed inside stone pool
      const wg = g.createLinearGradient(0, poolY + 6, 0, poolY + poolH - 8);
      wg.addColorStop(0, "#66e2d8");
      wg.addColorStop(1, "#2a8b9c");
      g.fillStyle = wg;
      g.beginPath(); g.roundRect(poolX + 8, poolY + 7, poolW - 16, poolH - 14, 8); g.fill();

      // Pouring clear water stream from bamboo spout
      g.fillStyle = "rgba(166, 250, 245, 0.78)";
      g.fillRect(spX + 11, poolY - (compact ? 2 : 4), 4, compact ? 12 : 18);

      // Only the slime bathes in the prologue; the owner uses the repaired estate bath.
      const slimeScale = compact ? 0.56 : 0.70;
      Sprites.drawNaturalMonster(
        g,
        poolX + poolW * 0.56,
        poolY + poolH - (compact ? 6 : 12) + Math.sin(t * 3) * 1.6,
        slimeScale,
        "slime",
        t,
        underAttack ? "panic" : "bath",
        underAttack ? 1 : -1
      );

      // Water surface sheen clipping lower body + ripple rings + wooden bucket beside steps
      g.fillStyle = "rgba(92, 224, 218, 0.65)";
      g.fillRect(poolX + 11, poolY + poolH * 0.48, poolW - 22, poolH * 0.36);
      g.strokeStyle = "rgba(226, 255, 252, 0.75)";
      g.lineWidth = 1.6;
      g.beginPath(); g.ellipse(poolX + poolW * 0.56, poolY + poolH * 0.52, 18, 3.5, 0, 0, Math.PI * 2); g.stroke();

      // Folded spare towel & wooden bath bucket resting on stone walkway by steps
      g.fillStyle = "#b07d4f"; g.strokeStyle = "#191520"; g.lineWidth = 1.5;
      g.fillRect(poolX + poolW + 8, floorY - 12, 13, 11); g.strokeRect(poolX + poolW + 8, floorY - 12, 13, 11);
      g.fillStyle = "#f4efe4";
      g.beginPath(); g.roundRect(doorX - 18, floorY - 7, 14, 6, 2); g.fill(); g.stroke();

      // Gentle rising steam curls
      g.strokeStyle = "rgba(240, 252, 255, 0.36)";
      g.lineWidth = 2.2;
      for (let s = 0; s < 5; s++) {
        const sx = poolX + 26 + s * ((poolW - 52) / 4);
        const sy = poolY - 2 - ((t * 20 + s * 13) % 38);
        g.beginPath();
        g.moveTo(sx, sy);
        g.quadraticCurveTo(sx + Math.sin(t * 3 + s) * 8, sy - 9, sx, sy - 20);
        g.stroke();
      }

      // Incoming blazing fireball BEFORE impact (pool is STILL intact until it hits!)
      if (underAttack) {
        const fProg = Math.min(1, strayHitP / 0.44);
        const fx = px + pw - 14 - fProg * (px + pw - 14 - (poolX + poolW * 0.52));
        const fy = py + 12 + fProg * ((poolY + poolH * 0.40) - (py + 12));
        g.strokeStyle = "rgba(255, 120, 40, 0.75)"; g.lineWidth = 6;
        g.beginPath(); g.moveTo(fx + 26, fy - 18); g.lineTo(fx, fy); g.stroke();
        g.fillStyle = "#ffaa33"; g.beginPath(); g.arc(fx, fy, 8.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#fff5b0"; g.beginPath(); g.arc(fx, fy, 4, 0, Math.PI * 2); g.fill();
      }
    } else {
      const expP = Math.min(1, (strayHitP - 0.44) / 0.56);

      // Drained & cracked stone pool + breach where pool water pours straight down onto magma fissure!
      g.fillStyle = "#1e222e";
      g.beginPath(); g.roundRect(poolX + 8, poolY + 7, poolW - 16, poolH - 14, 8); g.fill();
      g.strokeStyle = "#0e1017"; g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(poolX + 22, poolY + 10); g.lineTo(poolX + 58, poolY + 24); g.lineTo(poolX + 44, poolY + poolH - 8);
      g.moveTo(poolX + poolW - 26, poolY + 9); g.lineTo(poolX + poolW - 62, poolY + poolH - 9);
      g.stroke();

      // Cracked jagged breach in stone floor + slender waterfall plunging ALL the way into the bright orange magma below!
      const breachX = poolX + poolW * 0.35;
      const lavaContactY = py + ph - (compact ? 9 : 18);
      const wfAlpha = Math.max(0.32, 1 - expP * 0.45);

      // Jagged crack opening through the stone terrace slab so you clearly see the path down to lava
      g.fillStyle = "#12131c";
      g.beginPath();
      g.moveTo(breachX - 10, poolY + poolH - 8);
      g.lineTo(breachX + 10, poolY + poolH - 8);
      g.lineTo(breachX + 15, floorY + (compact ? 15 : 23));
      g.lineTo(breachX - 14, floorY + (compact ? 15 : 23));
      g.closePath();
      g.fill();

      // Cascading turquoise-white waterfall stream hitting the bright magma surface!
      const wfGrad = g.createLinearGradient(breachX, poolY + poolH - 6, breachX, lavaContactY);
      wfGrad.addColorStop(0, `rgba(94, 224, 220, ${wfAlpha})`);
      wfGrad.addColorStop(0.68, `rgba(170, 245, 245, ${wfAlpha * 0.92})`);
      wfGrad.addColorStop(1, `rgba(255, 250, 238, ${wfAlpha * 0.95})`);
      g.fillStyle = wfGrad;
      g.beginPath();
      g.moveTo(breachX - 5, poolY + poolH - 6);
      g.lineTo(breachX + 5, poolY + poolH - 6);
      g.lineTo(breachX + 9, lavaContactY);
      g.lineTo(breachX - 9, lavaContactY);
      g.closePath();
      g.fill();

      // Sizzling boil ring & splash droplets right ON the glowing orange magma surface!
      g.fillStyle = "rgba(255, 248, 220, 0.85)";
      g.beginPath(); g.ellipse(breachX, lavaContactY, 18 + Math.sin(t * 18) * 3, 4.5, 0, 0, Math.PI * 2); g.fill();
      for (let sp = 0; sp < 5; sp++) {
        const spPhase = ((t * 2.8 + sp * 0.21) % 1);
        const sx = breachX + (sp - 2) * (10 + spPhase * 8);
        const sy = lavaContactY - Math.sin(spPhase * Math.PI) * (compact ? 14 : 22);
        g.fillStyle = sp % 2 === 0 ? "#e8fcff" : "#ffd685";
        g.beginPath(); g.arc(sx, sy, 2.2 * (1 - spPhase * 0.4), 0, Math.PI * 2); g.fill();
      }

      // Diffusing volumetric radial-gradient steam erupting FROM the magma surface and spreading wide!
      for (let st = 0; st < 11; st++) {
        const puffPhase = ((expP * 1.15 + t * 0.55 + st * 0.091) % 1);
        const spreadDir = (st % 2 === 0 ? 1 : -1) * (0.25 + (st % 5) * 0.22);
        const sx = breachX + spreadDir * puffPhase * (compact ? 118 : 148) + Math.sin(t * 2.5 + st) * 6;
        const sy = lavaContactY - Math.pow(puffPhase, 0.72) * (compact ? 58 : 88);
        const sr = (compact ? 14 : 20) + puffPhase * (compact ? 30 : 44);
        const sa = Math.sin(puffPhase * Math.PI) * (compact ? 0.46 : 0.42);
        const sg = g.createRadialGradient(sx, sy, 1, sx, sy, sr);
        // Warm orange-tinted steam near magma base fading to soft white vapor higher up!
        if (puffPhase < 0.38) {
          sg.addColorStop(0, `rgba(255, 232, 205, ${sa * 1.15})`);
          sg.addColorStop(0.55, `rgba(255, 210, 175, ${sa * 0.55})`);
        } else {
          sg.addColorStop(0, `rgba(244, 250, 255, ${sa})`);
          sg.addColorStop(0.55, `rgba(220, 235, 248, ${sa * 0.45})`);
        }
        sg.addColorStop(1, "rgba(220, 235, 248, 0)");
        g.fillStyle = sg;
        g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
      }

      // Fallen rubble stones along doorway & poolside
      g.fillStyle = "#484e63"; g.strokeStyle = "#141724"; g.lineWidth = 1.6;
      g.beginPath(); g.arc(doorX + 10, floorY - 5, 7, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(poolX + poolW * 0.56, poolY + poolH * 0.55, 6, 0, Math.PI * 2); g.fill(); g.stroke();

      // Bath slime blasted FLYING upward-left (alive, NOT vanished or killed!)
      if (expP < 0.95) {
        const fx = poolX + poolW * 0.56 - expP * 115;
        const fy = poolY + poolH * 0.45 - Math.sin(expP * Math.PI) * (compact ? 58 : 95) + expP * 20;
        g.save();
        g.translate(fx, fy);
        g.rotate(-expP * 4.2);
        Sprites.drawNaturalMonster(g, 0, 0, compact ? 0.56 : 0.68, "slime", t, "panic", 1);
        g.restore();
      }

      // Impact explosion blooming right when strayHitP crosses 0.44 -> 1.0!
      if (expP < 0.65) {
        const fProg = expP / 0.65;
        const br = 18 + fProg * (compact ? 42 : 64);
        g.fillStyle = `rgba(255, 118, 42, ${0.78 * (1 - fProg)})`;
        g.beginPath(); g.arc(poolX + poolW * 0.52, poolY + poolH * 0.4, br, 0, Math.PI * 2); g.fill();
        g.fillStyle = `rgba(255, 240, 180, ${0.85 * (1 - fProg)})`;
        g.beginPath(); g.arc(poolX + poolW * 0.52, poolY + poolH * 0.4, br * 0.45, 0, Math.PI * 2); g.fill();
      }
    }
  }

  function drawCozyParlorScene(g, px, py, pw, ph, t, underAttack = false, strayHitP = 1, postHitSec = 5) {
    const compact = ph < 200;
    const isBroken = underAttack && strayHitP >= 0.44;

    // Separate Warm Mahogany & Burgundy Living Quarters!
    const wallGrad = g.createLinearGradient(px, py, px, py + ph * 0.72);
    wallGrad.addColorStop(0, isBroken ? "#1e141c" : "#3a202c");
    wallGrad.addColorStop(1, isBroken ? "#2b1c22" : "#59303d");
    g.fillStyle = wallGrad;
    g.fillRect(px, py, pw, ph);

    // Wainscoting
    const floorY = py + ph * 0.74;
    const wainH = compact ? 28 : 54;
    g.fillStyle = isBroken ? "#211618" : "#3d241b";
    g.fillRect(px, floorY - wainH, pw, wainH);
    g.strokeStyle = isBroken ? "#362321" : "#6b432b";
    g.lineWidth = 1.6;
    for (let wx = px + 14; wx < px + pw - 20; wx += 58) {
      g.strokeRect(wx, floorY - wainH + 5, 44, wainH - 10);
    }

    // Arched Stained-Glass Corridor Alcove Window (backlit warm mosaic glass when intact -> shattered glass shards & dark brick corridor after blast; ZERO blue cones!)
    const winX = px + pw * 0.72;
    const winH = compact ? 42 : 76;
    const winY = py + (compact ? 14 : 24);
    g.save();
    g.beginPath(); g.roundRect(winX - 20, winY, 40, winH, [20, 20, 4, 4]);
    g.clip();
    // Dim stone corridor recess behind the stained-glass window
    const recessG = g.createLinearGradient(winX, winY, winX, winY + winH);
    recessG.addColorStop(0, isBroken ? "#10131e" : "#2e2228");
    recessG.addColorStop(1, isBroken ? "#1a1e2c" : "#4a3028");
    g.fillStyle = recessG;
    g.fillRect(winX - 20, winY, 40, winH);

    if (!isBroken) {
      // Warm backlit amber & crimson diamond stained-glass mosaic + lead mullions!
      const sg = g.createRadialGradient(winX, winY + winH * 0.45, 2, winX, winY + winH * 0.45, winH * 0.65);
      sg.addColorStop(0, "rgba(255, 208, 118, 0.85)");
      sg.addColorStop(0.65, "rgba(204, 98, 78, 0.68)");
      sg.addColorStop(1, "rgba(96, 48, 72, 0.75)");
      g.fillStyle = sg;
      g.fillRect(winX - 20, winY, 40, winH);
      g.strokeStyle = "#2b1b1e"; g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(winX, winY); g.lineTo(winX, winY + winH);
      g.moveTo(winX - 20, winY + winH * 0.5); g.lineTo(winX + 20, winY + winH * 0.5);
      // Diamond lead glass pattern
      g.moveTo(winX, winY + 8); g.lineTo(winX + 16, winY + winH * 0.5); g.lineTo(winX, winY + winH - 6); g.lineTo(winX - 16, winY + winH * 0.5); g.closePath();
      g.stroke();
    } else {
      // Dark stone corridor visible through blown-out glass + jagged translucent stained-glass shard teeth!
      g.strokeStyle = "#252b3d"; g.lineWidth = 1.4;
      for (let by = winY + 12; by < winY + winH; by += 14) {
        g.beginPath(); g.moveTo(winX - 20, by); g.lineTo(winX + 20, by); g.stroke();
      }
      g.fillStyle = "rgba(232, 168, 120, 0.36)";
      g.strokeStyle = "rgba(255, 224, 190, 0.65)";
      g.lineWidth = 1.2;
      const shards = [
        [winX - 20, winY + 4, winX - 7, winY + 14, winX - 20, winY + 22],
        [winX + 20, winY + 6, winX + 6, winY + 18, winX + 20, winY + 28],
        [winX - 20, winY + winH - 2, winX - 5, winY + winH - 15, winX + 4, winY + winH - 2],
        [winX + 20, winY + winH - 2, winX + 7, winY + winH - 13, winX + 1, winY + winH - 2],
        [winX - 10, winY, winX - 2, winY + 12, winX + 9, winY]
      ];
      for (const [x1, y1, x2, y2, x3, y3] of shards) {
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); g.fill(); g.stroke();
      }
      g.strokeStyle = "#4a4352"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(winX, winY); g.lineTo(winX - 3, winY + 12); g.moveTo(winX - 20, winY + winH * 0.52); g.lineTo(winX - 9, winY + winH * 0.55); g.stroke();
    }
    g.restore();
    // Stone window frame outline
    g.strokeStyle = isBroken ? "#4a4352" : "#78532c";
    g.lineWidth = 2.8;
    g.beginPath(); g.roundRect(winX - 20, winY, 40, winH, [20, 20, 4, 4]); g.stroke();
    if (!isBroken) {
      // Soft warm stained-glass glow cone
      g.fillStyle = "rgba(255, 196, 128, 0.08)";
      g.beginPath(); g.moveTo(winX - 18, winY + winH); g.lineTo(winX + 18, winY + winH); g.lineTo(winX + 52, floorY + 8); g.lineTo(winX - 10, floorY + 8); g.closePath(); g.fill();
    }

    // Warm Brick Fireplace on left (roaring fire when intact -> glowing charcoal embers & faint smoke after blast!)
    const fpX = px + 22;
    const fpW = compact ? 48 : 66;
    const fpH = compact ? 52 : 88;
    g.fillStyle = isBroken ? "#292028" : "#45333f";
    g.strokeStyle = "#171117"; g.lineWidth = 2;
    g.fillRect(fpX, floorY - fpH, fpW, fpH);
    g.strokeRect(fpX, floorY - fpH, fpW, fpH);
    g.fillStyle = "#5c3b28"; g.fillRect(fpX - 5, floorY - fpH - 5, fpW + 10, compact ? 6 : 9);
    g.fillStyle = "#151016";
    g.beginPath(); g.roundRect(fpX + 10, floorY - fpH * 0.64, fpW - 20, fpH * 0.64, [14, 14, 0, 0]); g.fill();
    if (!isBroken) {
      const fh = (compact ? 11 : 16) + Math.sin(t * 14) * 3;
      g.fillStyle = "#ff7828"; g.beginPath(); g.ellipse(fpX + fpW * 0.5, floorY - 8, 10, fh * 0.55, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffe078"; g.beginPath(); g.ellipse(fpX + fpW * 0.5, floorY - 7, 5, fh * 0.34, 0, 0, Math.PI * 2); g.fill();
    } else {
      // Glowing bed of hot charcoal embers & soft smoke wisps inside ruined hearth
      const hg = g.createRadialGradient(fpX + fpW * 0.5, floorY - 4, 2, fpX + fpW * 0.5, floorY - 4, fpW * 0.38);
      hg.addColorStop(0, "rgba(255, 96, 36, 0.32)");
      hg.addColorStop(1, "rgba(255, 60, 20, 0)");
      g.fillStyle = hg;
      g.beginPath(); g.arc(fpX + fpW * 0.5, floorY - 6, fpW * 0.38, Math.PI, 0); g.fill();

      for (let em = 0; em < 5; em++) {
        const ex = fpX + 14 + em * ((fpW - 28) / 4);
        const ey = floorY - 3 - (em % 2) * 2;
        const pulse = 0.55 + Math.sin(t * 5 + em * 1.9) * 0.35;
        g.fillStyle = "#2b1c1c";
        g.beginPath(); g.ellipse(ex, ey, 4.5, 2.8, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = `rgba(255, ${105 + em * 18}, 35, ${pulse})`;
        g.beginPath(); g.arc(ex, ey - 0.5, 2.2, 0, Math.PI * 2); g.fill();
      }
      // Faint smoke curl rising from smoldering embers
      g.strokeStyle = "rgba(185, 190, 205, 0.24)"; g.lineWidth = 1.6;
      const smY = floorY - 12 - ((t * 14) % 18);
      g.beginPath();
      g.moveTo(fpX + fpW * 0.5, smY);
      g.quadraticCurveTo(fpX + fpW * 0.5 + Math.sin(t * 3) * 4, smY - 7, fpX + fpW * 0.5, smY - 14);
      g.stroke();
    }

    // Hardwood floor & plush rug
    g.fillStyle = isBroken ? "#291e1b" : "#543628";
    g.fillRect(px, floorY, pw, ph - (floorY - py));
    g.fillStyle = isBroken ? "#471922" : "#8f2235";
    g.fillRect(px + 28, floorY + 6, pw - 56, compact ? 22 : 36);
    g.strokeStyle = isBroken ? "#75592b" : "#f4b94c";
    g.lineWidth = 1.6;
    g.strokeRect(px + 33, floorY + 9, pw - 66, compact ? 16 : 28);

    // Chandelier
    const chY = compact ? 18 : 34;
    if (!isBroken) {
      const sw = Math.sin(t * 2.0) * 2;
      g.strokeStyle = "#d9a544"; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(px + pw * 0.48, py); g.lineTo(px + pw * 0.48 + sw, py + chY); g.stroke();
      g.fillStyle = "#b8822e"; g.fillRect(px + pw * 0.48 - 26 + sw, py + chY, 52, 5);
      for (const cx of [-18, 0, 18]) {
        g.fillStyle = "#ffae42"; g.beginPath(); g.arc(px + pw * 0.48 + sw + cx, py + chY - 5, 2.6, 0, Math.PI * 2); g.fill();
      }
    } else {
      // Damped pendulum swing right after stray impact: rocks left/right with decaying amplitude until it stops!
      const swAng = postHitSec > 3.6
        ? 0.04
        : 0.04 + Math.exp(-1.15 * postHitSec) * 0.58 * Math.cos(postHitSec * 7.8);
      g.save();
      g.translate(px + pw * 0.48, py);
      g.rotate(swAng);
      g.strokeStyle = "#9c7026"; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, chY + 4); g.stroke();
      g.fillStyle = "#7a531a"; g.fillRect(-22, chY + 4, 44, 5);
      for (const cx of [-16, 0, 16]) {
        g.fillStyle = "#4d351a"; g.fillRect(cx - 1.5, chY - 2, 3, 6);
      }
      g.restore();
    }

    // Plush Crimson-Gold Sofa + Lounging Demon Lord / Servants BEFORE impact -> Wrecked AFTER impact!
    const sofaX = px + pw * 0.50;
    const sofaY = floorY + 6;
    const sc = compact ? 0.66 : 1.0;
    if (!isBroken) {
      g.save();
      g.translate(sofaX, sofaY);
      g.scale(sc, sc);
      g.fillStyle = "#7d1c31"; g.strokeStyle = "#e8b44c"; g.lineWidth = 2.2;
      g.beginPath(); g.roundRect(-66, -62, 132, 48, [12, 12, 6, 6]); g.fill(); g.stroke();
      g.fillStyle = "#96243d";
      g.beginPath(); g.roundRect(-72, -38, 20, 38, 7); g.fill(); g.stroke();
      g.beginPath(); g.roundRect(52, -38, 20, 38, 7); g.fill(); g.stroke();
      g.beginPath(); g.roundRect(-56, -26, 112, 26, 6); g.fill(); g.stroke();
      // Demon Lord lounging calmly in Act 1, or shocked right before stray bolt hits in Act 2!
      Sprites.drawDemonLordCharacter(g, -4, -12, 0.80, t, underAttack ? "shock" : "sofa", underAttack ? "angry" : "chill");
      g.restore();

      const mSc = compact ? 0.44 : 0.62;
      const mMood = underAttack ? "panic" : "chill";
      Sprites.drawNaturalMonster(g, px + (compact ? 64 : 76), floorY + (compact ? 14 : 18), mSc, "goblin", t, mMood, 1);
      Sprites.drawNaturalMonster(g, px + pw - (compact ? 42 : 52), floorY + (compact ? 12 : 16), mSc, "skeleton", t, mMood, -1);

      // Incoming stray arcane fireball arcing from window toward the parlor center BEFORE impact!
      if (underAttack) {
        const fProg = Math.min(1, strayHitP / 0.44);
        const fx = (winX + 8) - fProg * ((winX + 8) - sofaX);
        const fy = (winY + 12) + fProg * ((sofaY - 22) - (winY + 12));
        g.strokeStyle = "rgba(255, 115, 45, 0.78)"; g.lineWidth = 5.5;
        g.beginPath(); g.moveTo(fx + 22, fy - 14); g.lineTo(fx, fy); g.stroke();
        g.fillStyle = "#ff9d3b"; g.beginPath(); g.arc(fx, fy, 8, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#fff4b0"; g.beginPath(); g.arc(fx, fy, 3.8, 0, Math.PI * 2); g.fill();
      }
    } else {
      const expP = Math.min(1, (strayHitP - 0.44) / 0.56);

      // Overturned sofa AFTER impact!
      g.save();
      g.translate(sofaX, sofaY - 8 * sc);
      g.scale(sc, sc);
      g.rotate(-0.24);
      g.fillStyle = "#591524"; g.strokeStyle = "#191520"; g.lineWidth = 2.2;
      g.beginPath(); g.roundRect(-58, -18, 116, 34, 8); g.fill(); g.stroke();
      g.restore();

      // Demon Lord & BOTH parlor servants blasted FLYING through the air (alive & sent tumbling, never vanished or killed!)
      const mSc = compact ? 0.44 : 0.60;
      const flyArc = Math.sin(Math.min(1, expP) * Math.PI);

      // Left servant launched left-upward
      if (expP < 0.96) {
        const lx = px + (compact ? 64 : 76) - expP * 92;
        const ly = floorY + 14 - flyArc * (compact ? 58 : 92);
        g.save();
        g.translate(lx, ly);
        g.rotate(-expP * 4.5);
        Sprites.drawNaturalMonster(g, 0, 0, mSc, "goblin", t, "panic", 1);
        g.restore();
      }
      // Right servant launched right-upward
      if (expP < 0.96) {
        const rx = px + pw - (compact ? 42 : 52) + expP * 84;
        const ry = floorY + 12 - flyArc * (compact ? 62 : 96);
        g.save();
        g.translate(rx, ry);
        g.rotate(expP * 4.2);
        Sprites.drawNaturalMonster(g, 0, 0, mSc, "skeleton", t, "panic", -1);
        g.restore();
      }
      // Demon Lord himself blasted tumbling up-right off the sofa (NOT vanishing into thin air!)
      if (expP < 0.96) {
        const dx = sofaX + expP * 115;
        const dy = sofaY - 12 - flyArc * (compact ? 68 : 108);
        g.save();
        g.translate(dx, dy);
        g.rotate(expP * 3.6);
        Sprites.drawDemonLordCharacter(g, 0, 0, sc * 0.78, t, "shock", "angry");
        g.restore();
      }

      if (expP < 0.65) {
        const fProg = expP / 0.65;
        const br = 18 + fProg * (compact ? 44 : 68);
        g.fillStyle = `rgba(255, 118, 42, ${0.78 * (1 - fProg)})`;
        g.beginPath(); g.arc(sofaX, sofaY - 18, br, 0, Math.PI * 2); g.fill();
        g.fillStyle = `rgba(255, 240, 180, ${0.85 * (1 - fProg)})`;
        g.beginPath(); g.arc(sofaX, sofaY - 18, br * 0.45, 0, Math.PI * 2); g.fill();
      }
    }
  }

  function drawLuxuryDiningScene(g, px, py, pw, ph, t, sceneTime) {
    // Asymmetric Banquet Dining Hall & Wine Cellar Kitchen (Left Hearth + Right Feast Table — distinct from Bedroom!)
    const floorY = py + ph * 0.67;
    const bg = g.createLinearGradient(px, py, px, floorY);
    bg.addColorStop(0, "#1d2428");
    bg.addColorStop(1, "#2a3536");
    g.fillStyle = bg;
    g.fillRect(px, py, pw, floorY - py);

    // Timber wall beams & recessed stone masonry arch on the left for the Roast Kitchen & Wine Rack
    g.fillStyle = "#3b2419";
    g.fillRect(px, py, pw, 12);
    g.fillRect(px + 126, py, 10, floorY - py);

    // Left Zone: Full Stone Masonry Chimney & Carved Banquet Hearth (replaces cryptic box & red/green dots)
    const fpL = px + 16, fpW = 92;
    // Masonry chimney breast rising cleanly up to ceiling beam
    g.fillStyle = "#323542"; g.strokeStyle = "#171822"; g.lineWidth = 2;
    g.fillRect(fpL + 10, py + 12, fpW - 20, floorY - py - 68);
    g.strokeRect(fpL + 10, py + 12, fpW - 20, floorY - py - 68);
    // Subtle brick courses on chimney breast
    g.strokeStyle = "rgba(20, 22, 30, 0.55)"; g.lineWidth = 1.2;
    for (let row = 0; row < 6; row++) {
      const by = py + 24 + row * 16;
      if (by >= floorY - 62) break;
      g.beginPath(); g.moveTo(fpL + 10, by); g.lineTo(fpL + fpW - 10, by); g.stroke();
    }
    // Gold-framed Royal Demon Crest Oil Painting mounted above mantel
    g.fillStyle = "#4d1424"; g.strokeStyle = "#e2ad42"; g.lineWidth = 2.4;
    g.fillRect(fpL + 22, py + 26, fpW - 44, 52);
    g.strokeRect(fpL + 22, py + 26, fpW - 44, 52);
    g.strokeStyle = "#7a5318"; g.lineWidth = 1.2;
    g.strokeRect(fpL + 26, py + 30, fpW - 52, 44);
    // Painted crest inside frame (golden crown + diamond sigil)
    const emCx = fpL + fpW * 0.5, emCy = py + 52;
    g.fillStyle = "#f4b94c";
    g.beginPath(); g.moveTo(emCx, emCy - 12); g.lineTo(emCx + 9, emCy + 2); g.lineTo(emCx, emCy + 14); g.lineTo(emCx - 9, emCy + 2); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(emCx - 8, emCy - 12); g.lineTo(emCx - 12, emCy - 19); g.lineTo(emCx - 3, emCy - 14); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(emCx + 8, emCy - 12); g.lineTo(emCx + 12, emCy - 19); g.lineTo(emCx + 3, emCy - 14); g.closePath(); g.fill();

    // Stone firebox surround + beveled wooden mantel shelf + brass mantel pitchers
    g.fillStyle = "#3c3e4d"; g.strokeStyle = "#161720"; g.lineWidth = 2;
    g.fillRect(fpL, floorY - 58, fpW, 58); g.strokeRect(fpL, floorY - 58, fpW, 58);
    // Stone block courses around firebox
    g.fillStyle = "#4a4d5e";
    g.fillRect(fpL + 4, floorY - 52, 16, 14); g.fillRect(fpL + fpW - 20, floorY - 52, 16, 14);
    g.fillRect(fpL + 4, floorY - 34, 14, 16); g.fillRect(fpL + fpW - 18, floorY - 34, 14, 16);
    // Oak mantel shelf + two tiny brass pitchers/candlesticks
    g.fillStyle = "#613a24"; g.strokeStyle = "#191215"; g.lineWidth = 1.8;
    g.beginPath(); g.roundRect(fpL - 5, floorY - 64, fpW + 10, 9, 3); g.fill(); g.stroke();
    g.fillStyle = "#d9a238"; g.fillRect(fpL + 8, floorY - 73, 6, 9); g.fillRect(fpL + fpW - 14, floorY - 73, 6, 9);
    g.fillStyle = "#ffbe55"; g.beginPath(); g.arc(fpL + 11, floorY - 76, 2.5, 0, Math.PI * 2); g.arc(fpL + fpW - 11, floorY - 76, 2.5, 0, Math.PI * 2); g.fill();

    // Recessed dark stone firebox + keystone arch + logs + lively fire & warm hearth glow
    const fbX = fpL + 18, fbW = fpW - 36;
    g.fillStyle = "#151116";
    g.beginPath(); g.roundRect(fbX, floorY - 44, fbW, 44, [18, 18, 0, 0]); g.fill();
    g.strokeStyle = "#565a6e"; g.lineWidth = 2;
    g.stroke();
    // Warm radial hearth light onto floor & wall
    const hg = g.createRadialGradient(fpL + fpW * 0.5, floorY - 10, 4, fpL + fpW * 0.5, floorY - 10, 52);
    hg.addColorStop(0, "rgba(255, 145, 52, 0.36)");
    hg.addColorStop(1, "rgba(255, 110, 30, 0)");
    g.fillStyle = hg; g.beginPath(); g.arc(fpL + fpW * 0.5, floorY - 10, 52, 0, Math.PI * 2); g.fill();
    // Stacked firewood logs + iron grate
    g.fillStyle = "#4d2a1b"; g.strokeStyle = "#1c1012"; g.lineWidth = 1.2;
    g.beginPath(); g.roundRect(fbX + 9, floorY - 9, fbW - 18, 6, 3); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(fbX + 13, floorY - 13, fbW - 26, 5, 2.5); g.fill(); g.stroke();
    // Multi-tongue roaring hearth flames
    for (let fl = -1; fl <= 1; fl++) {
      const fx = fpL + fpW * 0.5 + fl * 9;
      const fh = 15 + Math.sin(t * 13 + fl * 2.1) * 3.5;
      g.fillStyle = fl === 0 ? "#ff6d1f" : "#ff9436";
      g.beginPath();
      g.moveTo(fx - 7, floorY - 8);
      g.quadraticCurveTo(fx - 4, floorY - 8 - fh, fx, floorY - 10 - fh);
      g.quadraticCurveTo(fx + 5, floorY - 8 - fh * 0.85, fx + 7, floorY - 8);
      g.closePath(); g.fill();
      g.fillStyle = "#ffe680";
      g.beginPath();
      g.moveTo(fx - 3.5, floorY - 8);
      g.quadraticCurveTo(fx, floorY - 8 - fh * 0.62, fx + 3.5, floorY - 8);
      g.closePath(); g.fill();
    }

    // Checkered Kitchen/Banquet Slate-Stone Tile Floor (NO identical red rectangle carpet!)
    g.fillStyle = "#2b303e";
    g.fillRect(px, floorY, pw, ph - (floorY - py));
    const ts = 28;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < Math.ceil(pw / ts) + 1; c++) {
        if ((r + c) % 2 === 0) {
          g.fillStyle = "#383f52";
          g.fillRect(px + c * ts - (r * 8), floorY + r * ts, ts, ts);
        }
      }
    }
    g.strokeStyle = "#181c26"; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(px, floorY); g.lineTo(px + pw, floorY); g.stroke();

    // Warm Hanging Brass Candelabra offset over the right-side Banquet Table
    const chX = px + pw * 0.67;
    const sw = Math.sin(t * 1.8) * 1.6;
    g.strokeStyle = "#d9a238"; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(chX, py); g.lineTo(chX + sw, py + 34); g.stroke();
    g.fillStyle = "#c98e32"; g.strokeStyle = "#191520"; g.lineWidth = 1.6;
    g.beginPath(); g.roundRect(chX - 42 + sw, py + 34, 84, 7, 3); g.fill(); g.stroke();
    for (const ox of [-32, -16, 0, 16, 32]) {
      g.fillStyle = "#fff4dc"; g.fillRect(chX + sw + ox - 2, py + 23, 4, 11);
      const cg = g.createRadialGradient(chX + sw + ox, py + 19, 1, chX + sw + ox, py + 19, 13);
      cg.addColorStop(0, "rgba(255, 224, 120, 0.55)");
      cg.addColorStop(1, "rgba(255, 160, 60, 0)");
      g.fillStyle = cg; g.beginPath(); g.arc(chX + sw + ox, py + 19, 13, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffae42"; g.beginPath(); g.arc(chX + sw + ox, py + 19, 2.6, 0, Math.PI * 2); g.fill();
    }

    // Right Zone: Banquet Table anchored toward right edge + Demon Lord feasting on right side!
    const tblX = px + pw * 0.68;
    const tblY = floorY + 20;
    const dlChairX = tblX + 16;
    // Tall velvet chair + happy Demon Lord dining!
    g.fillStyle = "#7a1d32"; g.strokeStyle = "#e8b44c"; g.lineWidth = 2.2;
    g.beginPath(); g.roundRect(dlChairX - 24, tblY - 88, 48, 62, [14, 14, 4, 4]); g.fill(); g.stroke();
    const dining=CharacterRuntime.diningState(sceneTime);
    CharacterRuntime.drawIntroEating(g,dlChairX,tblY-22,sceneTime);
    // Every dish rests on this shared line inside the tabletop, rather than
    // mixing its back edge with the front row of plates.
    const mealBaseY=tblY-20;
    const rpX=tblX-12,rpY=mealBaseY;
    const waitX=px+114+(rpX-30-(px+114))*dining.approach;

    // A shared ground-plane reference: the chef walks in FRONT of the near legs.
    // Match the table height to the generated chef's natural serving pose.
    const tblW = 194;
    const tblL = tblX - 104;
    const tableFootY=tblY+8,chefFootY=tableFootY+8;
    for(const lx of [tblL+10,tblL+tblW-22]){
      g.fillStyle="rgba(13,15,23,.24)";g.beginPath();g.ellipse(lx+5,tableFootY,7,2.8,0,0,Math.PI*2);g.fill();
      g.fillStyle="#4d2b1d";g.strokeStyle="#191316";g.lineWidth=2;
      g.fillRect(lx,tblY-14,10,tableFootY-(tblY-14));g.strokeRect(lx,tblY-14,10,tableFootY-(tblY-14));
    }
    g.fillStyle = "#f2ebe0"; g.strokeStyle = "#191520"; g.lineWidth = 2.2;
    g.beginPath(); g.roundRect(tblL, tblY - 30, tblW, 22, 6); g.fill(); g.stroke();
    g.fillStyle = "#f4b94c";
    g.fillRect(tblL + 4, tblY - 13, tblW - 8, 3.5);

    // The table starts without this dish. The generated waiter deposits the
    // very same painted meal before the owner begins his eating cycle.
    if(dining.served){
      // Finish lowering the released platter from the waiter's hands onto
      // the shared table line, without a one-frame position jump.
      const settle=Math.min(1,Math.max(0,(sceneTime-2.30)/.22));
      CharacterRuntime.drawIntroServedMeal(g,rpX,rpY+(chefFootY-(452-286)*.22-rpY)*(1-settle)*(1-settle));
    }

    // Cake board rests on the same table line as the plates.
    g.save();g.translate(0,mealBaseY-(tblY-29.5));
    g.fillStyle = "#d9a238"; g.fillRect(tblL + 20, tblY - 32, 30, 2.5);
    g.fillStyle = "#f7b2c4"; g.strokeStyle = "#6e293d"; g.lineWidth = 1.4;
    g.fillRect(tblL + 22, tblY - 42, 26, 10); g.strokeRect(tblL + 22, tblY - 42, 26, 10);
    g.fillStyle = "#fff5f7"; g.fillRect(tblL + 26, tblY - 50, 18, 8); g.strokeRect(tblL + 26, tblY - 50, 18, 8);
    g.fillStyle = "#ff476c"; g.beginPath(); g.arc(tblL + 35, tblY - 52, 2.6, 0, Math.PI * 2); g.fill();
    g.restore();
    // Ruby Crystal Wine Carafe (round decanter + slender neck) & Golden Chalices
    g.fillStyle = "#7a1a38"; g.strokeStyle = "#26121b"; g.lineWidth = 1.4;
    g.beginPath(); g.arc(tblL + 136, tblY - 37, 7, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillRect(tblL + 133.5, tblY - 51, 5, 9); g.strokeRect(tblL + 133.5, tblY - 51, 5, 9);
    g.fillStyle = "#f4b94c";
    g.beginPath(); g.arc(tblL + 136, tblY - 52, 2.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffd24d"; g.strokeStyle = "#7a5112"; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(tblL + 150, tblY - 43); g.lineTo(tblL + 160, tblY - 43); g.lineTo(tblL + 155, tblY - 34); g.closePath(); g.fill(); g.stroke();
    g.fillRect(tblL + 154, tblY - 34, 2, 4); g.fillRect(tblL + 151, tblY - 31, 8, 2);

    CharacterRuntime.drawIntroFeastSides(g,tblL+65,mealBaseY);

    // Waiter stands on the near side: the table must not hide his body or
    // the hands that carry/release the meal.
    CharacterRuntime.drawIntroServing(g,waitX,chefFootY,sceneTime);

  }

  function drawLuxuryBedroomScene(g, px, py, pw, ph, t) {
    // Split-Level Cozy Alcove Bedroom: Left Reading Study (bookshelf + round rug well clear of right dais) + Open Center Steps + Right Sleeping Dais
    const lowFloorY = py + ph * 0.77;
    const daisY = py + ph * 0.62;
    const splitX = px + pw * 0.43; // ~142px wide left alcove so rug never spills onto right dais!

    // Deep plum-indigo arched bedchamber wall
    const bg = g.createLinearGradient(px, py, px, lowFloorY);
    bg.addColorStop(0, "#231932");
    bg.addColorStop(1, "#352142");
    g.fillStyle = bg;
    g.fillRect(px, py, pw, lowFloorY - py);

    // Timber arched stone ceiling ribs framing the upper alcove
    g.strokeStyle = "#191426"; g.lineWidth = 14;
    g.beginPath(); g.moveTo(px, py + 44); g.quadraticCurveTo(px + pw * 0.5, py - 12, px + pw, py + 44); g.stroke();
    g.strokeStyle = "#594338"; g.lineWidth = 4;
    g.stroke();

    // Warm Stained-Glass Wall Lantern Sconce above Left Reading Shelf (NO blue triangles!)
    const alX = px + 56, alY = py + 50;
    g.fillStyle = "#2b1c26"; g.strokeStyle = "#78532c"; g.lineWidth = 2.6;
    g.beginPath(); g.roundRect(alX - 18, alY, 36, 54, [18, 18, 4, 4]); g.fill(); g.stroke();
    const ag = g.createRadialGradient(alX, alY + 25, 2, alX, alY + 25, 32);
    ag.addColorStop(0, "rgba(255, 214, 128, 0.85)");
    ag.addColorStop(0.6, "rgba(218, 106, 82, 0.45)");
    ag.addColorStop(1, "rgba(180, 70, 90, 0)");
    g.fillStyle = ag; g.beginPath(); g.arc(alX, alY + 25, 32, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#2b1b1e"; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(alX, alY); g.lineTo(alX, alY + 54); g.moveTo(alX - 18, alY + 27); g.lineTo(alX + 18, alY + 27); g.stroke();

    // Rich Carved Oak Bookcase in Left Corner (ends cleanly at px+94, leaving open corridor before stairs!)
    const bkL = px + 14, bkW = 80, bkH = 100, bkTop = lowFloorY - bkH;
    g.fillStyle = "#523220"; g.strokeStyle = "#191316"; g.lineWidth = 2;
    g.fillRect(bkL, bkTop, bkW, bkH); g.strokeRect(bkL, bkTop, bkW, bkH);
    // Crown molding pediment + stacked books & glowing candle on top of bookcase
    g.fillStyle = "#663f28";
    g.beginPath(); g.roundRect(bkL - 4, bkTop - 7, bkW + 8, 9, 2); g.fill(); g.stroke();
    g.fillStyle = "#4d7aa8"; g.fillRect(bkL + 10, bkTop - 12, 22, 5); g.strokeRect(bkL + 10, bkTop - 12, 22, 5);
    g.fillStyle = "#a8324a"; g.fillRect(bkL + 12, bkTop - 17, 18, 5); g.strokeRect(bkL + 12, bkTop - 17, 18, 5);
    g.fillStyle = "#f2e7d0"; g.fillRect(bkL + 56, bkTop - 16, 5, 9);
    g.fillStyle = "#ffbe55"; g.beginPath(); g.arc(bkL + 58.5, bkTop - 19, 2.5, 0, Math.PI * 2); g.fill();

    // Detailed Varied Tomes inside the 3 Shelves (mixed widths/heights, gold bands, leaning book, horizontal stack)
    const shelfBookPal = ["#9e2b42", "#c98e32", "#3a6e99", "#3f7d58", "#7a3e8f", "#6e4630", "#b84f32"];
    for (let s = 0; s < 3; s++) {
      const sy = bkTop + 9 + s * 29;
      const sH = 22;
      g.fillStyle = "#24150e"; g.fillRect(bkL + 6, sy, bkW - 12, sH);
      // Shelf plank edge highlight
      g.fillStyle = "#694129"; g.fillRect(bkL + 5, sy + sH, bkW - 10, 4);
      let bx = bkL + 8;
      const spec = s === 0
        ? [{ w: 7, h: 19 }, { w: 6, h: 16 }, { w: 8, h: 20 }, { w: 6, h: 18 }, { w: 7, h: 15 }, { lean: true, w: 6, h: 18 }]
        : s === 1
        ? [{ w: 6, h: 18 }, { w: 8, h: 20 }, { w: 5, h: 15 }, { stack: true, w: 20 }, { w: 7, h: 19 }, { w: 7, h: 17 }]
        : [{ w: 8, h: 20 }, { w: 6, h: 17 }, { w: 7, h: 19 }, { w: 6, h: 15 }, { w: 8, h: 18 }, { lean: true, w: 6, h: 17 }];
      spec.forEach((b, bi) => {
        const col = shelfBookPal[(s * 3 + bi) % shelfBookPal.length];
        if (b.stack) {
          g.fillStyle = col; g.fillRect(bx + 2, sy + sH - 5, b.w, 5);
          g.fillStyle = "#d9a238"; g.fillRect(bx + 4, sy + sH - 9, b.w - 4, 4);
          bx += b.w + 4;
        } else if (b.lean) {
          g.save();
          g.translate(bx + 7, sy + sH);
          g.rotate(-0.24);
          g.fillStyle = col; g.fillRect(0, -b.h, b.w, b.h);
          g.fillStyle = "#f4c868"; g.fillRect(1, -b.h + 3, b.w - 2, 2);
          g.restore();
          bx += b.w + 4;
        } else {
          g.fillStyle = col; g.fillRect(bx, sy + sH - b.h, b.w, b.h);
          g.strokeStyle = "#171112"; g.lineWidth = 1; g.strokeRect(bx, sy + sH - b.h, b.w, b.h);
          // Gold spine bands
          g.fillStyle = "#f0be59";
          g.fillRect(bx + 1, sy + sH - b.h + 3, b.w - 2, 1.8);
          if (b.h >= 17) g.fillRect(bx + 1, sy + sH - 4, b.w - 2, 1.6);
          bx += b.w + 1;
        }
      });
    }

    // Lower-Left Dark Slate Study Floor + Clear Open Corridor Steps Up to Right Wooden Dais (NO stairs blocking bookcase!)
    g.fillStyle = "#312936";
    g.fillRect(px, lowFloorY, pw, ph - (lowFloorY - py));
    // Raised timber sleeping dais occupying Right 57% (splitX = px + pw * 0.43)
    g.fillStyle = "#5c3926"; g.strokeStyle = "#191316"; g.lineWidth = 2.2;
    g.fillRect(splitX, daisY, px + pw - splitX, ph - (daisY - py));
    g.strokeRect(splitX, daisY, px + pw - splitX, ph - (daisY - py));
    // Two clean wooden steps in the OPEN gap between bookcase (px+94) and dais (splitX = ~px+142)
    g.fillStyle = "#6e4630";
    g.fillRect(splitX - 28, daisY + 22, 28, lowFloorY - daisY - 22); g.strokeRect(splitX - 28, daisY + 22, 28, lowFloorY - daisY - 22);
    g.fillRect(splitX - 14, daisY + 11, 14, lowFloorY - daisY - 11); g.strokeRect(splitX - 14, daisY + 11, 14, lowFloorY - daisY - 11);
    // Small carved stair newel post & top rail at dais edge so the step architecture reads unmistakably
    g.fillStyle = "#7a4c32"; g.strokeStyle = "#191316"; g.lineWidth = 1.6;
    g.fillRect(splitX - 3, daisY - 16, 6, 18); g.strokeRect(splitX - 3, daisY - 16, 6, 18);
    g.fillStyle = "#f4b94c"; g.beginPath(); g.arc(splitX, daisY - 18, 3.2, 0, Math.PI * 2); g.fill();

    // Round Braided Wool Rug strictly centered inside Lower-Left Study Nook (x=px+54, rx=32 -> edge px+86, NEVER touches right dais!)
    g.fillStyle = "#7a233d"; g.strokeStyle = "#f4b94c"; g.lineWidth = 2;
    g.beginPath(); g.ellipse(px + 54, lowFloorY + 26, 32, 11, 0, 0, Math.PI * 2); g.fill(); g.stroke();

    // Warm Bedside Plush Runner Carpet on the Raised Wooden Dais in front of the bed
    g.fillStyle = "#6b1d33"; g.strokeStyle = "#e8b44c"; g.lineWidth = 1.6;
    g.beginPath(); g.roundRect(splitX + 20, daisY + 14, px + pw - splitX - 36, 22, 5); g.fill(); g.stroke();

    // Plush Canopy Bed tucked snugly on the Raised Right Dais!
    const bedX = splitX + (px + pw - splitX) * 0.44;
    const bedY = daisY + 6;
    g.fillStyle = "#4d2b1d"; g.strokeStyle = "#191316"; g.lineWidth = 2;
    g.fillRect(bedX - 64, bedY - 126, 8, 126); g.strokeRect(bedX - 64, bedY - 126, 8, 126);
    g.fillRect(bedX + 56, bedY - 126, 8, 126); g.strokeRect(bedX + 56, bedY - 126, 8, 126);
    g.fillStyle = "#7d1c31"; g.strokeStyle = "#f4b94c"; g.lineWidth = 2;
    g.beginPath(); g.roundRect(bedX - 70, bedY - 136, 140, 15, 5); g.fill(); g.stroke();
    // Draped velvet curtains
    g.fillStyle = "#691629"; g.strokeStyle = "#191216"; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(bedX - 58, bedY - 121); g.quadraticCurveTo(bedX - 44, bedY - 80, bedX - 58, bedY - 40); g.lineTo(bedX - 58, bedY - 121); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(bedX + 58, bedY - 121); g.quadraticCurveTo(bedX + 44, bedY - 80, bedX + 58, bedY - 40); g.lineTo(bedX + 58, bedY - 121); g.fill(); g.stroke();
    // Fluffy mattress, pillows & comforter
    g.fillStyle = "#f7f1e6"; g.strokeStyle = "#191520"; g.lineWidth = 1.8;
    g.beginPath(); g.roundRect(bedX - 56, bedY - 42, 112, 24, 6); g.fill(); g.stroke();
    g.fillStyle = "#ffffff"; g.strokeStyle = "#b8b0a2"; g.lineWidth = 1.4;
    g.beginPath(); g.roundRect(bedX - 48, bedY - 52, 34, 14, 5); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(bedX - 8, bedY - 52, 34, 14, 5); g.fill(); g.stroke();
    g.fillStyle = "#8f2235"; g.strokeStyle = "#f4b94c"; g.lineWidth = 1.8;
    g.beginPath(); g.roundRect(bedX - 24, bedY - 40, 84, 25, 5); g.fill(); g.stroke();
    g.fillStyle = "#5c3422"; g.strokeStyle = "#191316"; g.lineWidth = 1.8;
    g.fillRect(bedX - 60, bedY - 20, 120, 20); g.strokeRect(bedX - 60, bedY - 20, 120, 20);

    // Solid Wooden Bedside Nightstand + Brass Stem Lamp on far right of dais (no floating shade!)
    const nsX = px + pw - 22, nsY = daisY + 4;
    g.fillStyle = "#613a24"; g.strokeStyle = "#191316"; g.lineWidth = 1.6;
    g.fillRect(nsX - 11, nsY - 22, 22, 22); g.strokeRect(nsX - 11, nsY - 22, 22, 22);
    g.fillStyle = "#f4b94c"; g.beginPath(); g.arc(nsX, nsY - 12, 1.8, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#c98e32"; g.fillRect(nsX - 1.5, nsY - 31, 3, 9);
    const lg = g.createRadialGradient(nsX, nsY - 37, 2, nsX, nsY - 37, 24);
    lg.addColorStop(0, "rgba(255, 220, 120, 0.5)"); lg.addColorStop(1, "rgba(255, 160, 60, 0)");
    g.fillStyle = lg; g.beginPath(); g.arc(nsX, nsY - 37, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#f4b94c"; g.strokeStyle = "#191520"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(nsX - 8, nsY - 31); g.lineTo(nsX + 8, nsY - 31); g.lineTo(nsX + 5, nsY - 41); g.lineTo(nsX - 5, nsY - 41); g.closePath(); g.fill(); g.stroke();

    // Natural single-species servants: skeleton butler on Left Round Rug + winged imp attendant on Right Raised Dais!
    Sprites.drawNaturalMonster(g, px + 54, lowFloorY + 26, 0.56, "skeleton", t, "chill", 1);
    Sprites.drawNaturalMonster(g, splitX + 36, daisY + 48 + Math.sin(t * 2.5) * 1.4, 0.56, "imp", t, "chill", 1);
  }

  function drawIntroCutscene() {
    const W = 732, H = 330, g = introCtx;
    const t = animTime;
    g.clearRect(0, 0, W, H);
    // Dark comic page gutter background
    g.fillStyle = "#090b12";
    g.fillRect(0, 0, W, H);

    const capEl = document.getElementById("introCaption");
    const actButtons = [1, 2, 3, 4].map(i => document.getElementById(`btnIntroAct${i}`));
    const actIdx = getIntroActIdx(introTime);
    actButtons.forEach((btn, i) => { if (btn) btn.classList.toggle("active", actIdx === i + 1); });

    const actStart = INTRO_ACTS[actIdx - 1].start;
    const lt = Math.max(0, introTime - actStart);
    const prevBtn = document.getElementById("btnIntroPrev");
    const nextStepBtn = document.getElementById("btnIntroStepNext");
    if (prevBtn) prevBtn.disabled = actIdx === 1;
    if (nextStepBtn) nextStepBtn.disabled = actIdx === 4;

    if (actIdx === 1) {
      capEl.textContent = tr("曾经，Aldren 在地下城深处拥有一座舒适的宅邸，和魔物仆从们过着神仙般的日子……","Once, deep within the dungeon, Aldren lived a life of comfort in his manor, surrounded by his monster servants…");
      // Comic Split: Show DIFFERENT comfortable rooms of his sprawling palace (Dining Hall & Royal Bedroom)
      drawComicPanel(g, 8, 8, 376, 314, (px, py, pw, ph) => drawLuxuryDiningScene(g, px, py, pw, ph, t, lt));
      drawComicPanel(g, 394, 8, 330, 314, (px, py, pw, ph) => drawLuxuryBedroomScene(g, px, py, pw, ph, t));
    } else if (actIdx === 2) {
      const strayP = Math.min(1, lt / 1.55);

      // Top-Left Comic Panel: Intact pool BEFORE impact -> fireball streaks in -> explodes & ruins at strayP=0.44!
      drawComicPanel(g, 8, 8, 346, 152, (px, py, pw, ph) => {
        drawLavaHotSpringScene(g, px, py, pw, ph, t, true, strayP);
      }, strayP >= 0.44 ? "#ef665b" : "#f4b94c");

      // Bottom-Left Comic Panel: Intact parlor BEFORE impact -> stray bolt hits & damps swinging chandelier!
      const postHitSec = Math.max(0, lt - 1.55 * 0.44);
      drawComicPanel(g, 8, 168, 346, 154, (px, py, pw, ph) => {
        drawCozyParlorScene(g, px, py, pw, ph, t, true, strayP, postHitSec);
      }, strayP >= 0.44 ? "#ef665b" : "#f4b94c");

      // Right Tall Comic Panel: Dungeon Entrance Foyer — peeling wallpaper, archway to moonlit night, looted chest & departing raiders!
      drawComicPanel(g, 364, 8, 360, 314, (px, py, pw, ph) => {
        const floorY = py + 222;

        // 1. Entire Upper Foyer Wall Covered in Ornate Burgundy Damask Wallpaper!
        const wallH = floorY - 60 - py;
        const wpGrad = g.createLinearGradient(px, py, px, floorY - 60);
        wpGrad.addColorStop(0, "#4d1e2b");
        wpGrad.addColorStop(1, "#3b1722");
        g.fillStyle = wpGrad;
        g.fillRect(px, py, pw, wallH);

        // Subtle damask diamond wallpaper motif seamlessly across the WHOLE wall
        g.strokeStyle = "rgba(218, 170, 95, 0.19)";
        g.lineWidth = 1.2;
        for (let dy = py + 16; dy < floorY - 66; dy += 26) {
          for (let dx = px + 18; dx < px + pw - 10; dx += 28) {
            g.beginPath();
            g.moveTo(dx, dy - 7); g.lineTo(dx + 6, dy); g.lineTo(dx, dy + 7); g.lineTo(dx - 6, dy);
            g.closePath(); g.stroke();
          }
        }
        // Subtle vertical wallpaper seam lines
        g.strokeStyle = "rgba(28, 10, 16, 0.28)";
        g.lineWidth = 1;
        for (let sx = px + 56; sx < px + pw - 20; sx += 56) {
          g.beginPath(); g.moveTo(sx, py); g.lineTo(sx, floorY - 60); g.stroke();
        }

        // Lower stone wainscot & molding rail separating wallpapered wall from slate floor
        g.fillStyle = "#2b2a3b";
        g.fillRect(px, floorY - 56, pw, 56);
        g.fillStyle = "#524c66";
        g.fillRect(px, floorY - 61, pw, 6);
        g.strokeStyle = "#191724"; g.lineWidth = 1.6;
        for (let wx = px + 10; wx < px + pw - 110; wx += 54) {
          g.strokeRect(wx, floorY - 48, 42, 38);
        }

        // 2. Jagged Peeling Patch of Hallway Wallpaper Exposing Scarred Stone Masonry Beneath (NO weird outlined circle!)
        const wpX = px + 26, wpY = py + 28;
        const tearPoly = [
          [wpX + 38, wpY + 24],
          [wpX + 108, wpY + 18],
          [wpX + 124, wpY + 62],
          [wpX + 102, wpY + 98],
          [wpX + 46, wpY + 94],
          [wpX + 26, wpY + 56]
        ];
        g.save();
        g.beginPath();
        tearPoly.forEach(([tx, ty], i) => i === 0 ? g.moveTo(tx, ty) : g.lineTo(tx, ty));
        g.closePath();
        g.fillStyle = "#2b3143";
        g.fill();
        g.save();
        g.clip();
        g.strokeStyle = "#181c29"; g.lineWidth = 1.8;
        for (let by = wpY + 14; by < wpY + 106; by += 18) {
          const bOff = ((Math.floor(by / 18) % 2) * 16);
          for (let bx = wpX + 12 + bOff; bx < wpX + 136; bx += 32) {
            g.strokeRect(bx, by, 32, 18);
          }
        }
        // Soft diffused radial scorch soot (never stroked!)
        const sootG = g.createRadialGradient(wpX + 76, wpY + 56, 2, wpX + 76, wpY + 56, 32);
        sootG.addColorStop(0, "rgba(12, 10, 14, 0.52)");
        sootG.addColorStop(1, "rgba(12, 10, 14, 0)");
        g.fillStyle = sootG;
        g.fillRect(wpX + 30, wpY + 20, 96, 76);
        g.restore();

        // Crisp dark outline strictly around the jagged tear polygon
        g.beginPath();
        tearPoly.forEach(([tx, ty], i) => i === 0 ? g.moveTo(tx, ty) : g.lineTo(tx, ty));
        g.closePath();
        g.strokeStyle = "#1c1016"; g.lineWidth = 2.0;
        g.stroke();

        // Curled peeling wallpaper flaps hanging off the edges (pale tan paper backing + drop shadow!)
        g.fillStyle = "rgba(0, 0, 0, 0.36)";
        g.beginPath();
        g.moveTo(wpX + 46, wpY + 94); g.quadraticCurveTo(wpX + 64, wpY + 116, wpX + 90, wpY + 112); g.lineTo(wpX + 102, wpY + 98); g.closePath(); g.fill();
        g.fillStyle = "#c9b897"; g.strokeStyle = "#2b1d1c"; g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(wpX + 46, wpY + 94); g.quadraticCurveTo(wpX + 62, wpY + 112, wpX + 86, wpY + 108); g.lineTo(wpX + 102, wpY + 98); g.closePath();
        g.fill(); g.stroke();
        g.beginPath();
        g.moveTo(wpX + 108, wpY + 18); g.lineTo(wpX + 124, wpY + 62); g.quadraticCurveTo(wpX + 137, wpY + 42, wpX + 125, wpY + 14); g.closePath();
        g.fill(); g.stroke();
        g.restore();

        // 3. Ornate Hanging Demon Crest Banner (with brass peg, cord, gold trim & horned emblem!) + Wall Torch beside Entrance
        const banX = px + 206, banY = py + 34;
        g.save();
        // Wall mounting nail & hanging cord
        g.fillStyle = "#d9a238"; g.strokeStyle = "#191520"; g.lineWidth = 1.6;
        g.beginPath(); g.arc(banX, banY - 12, 3, 0, Math.PI * 2); g.fill(); g.stroke();
        g.strokeStyle = "#cbb68a"; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(banX - 16, banY + 2); g.lineTo(banX, banY - 12); g.lineTo(banX + 18, banY - 2); g.stroke();

        g.translate(banX, banY);
        g.rotate(0.14); // askew from shockwave
        // Brass rod with finial tips
        g.fillStyle = "#d9a238"; g.strokeStyle = "#191520"; g.lineWidth = 1.6;
        g.fillRect(-22, -3, 44, 5); g.strokeRect(-22, -3, 44, 5);
        g.beginPath(); g.arc(-23, -0.5, 3, 0, Math.PI * 2); g.arc(23, -0.5, 3, 0, Math.PI * 2); g.fill(); g.stroke();
        // Crimson banner cloth with swallowtail & battle tear
        g.fillStyle = "#8a1e33"; g.strokeStyle = "#1b1016"; g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(-18, 2); g.lineTo(18, 2); g.lineTo(18, 66); g.lineTo(4, 50); g.lineTo(0, 62); g.lineTo(-18, 68);
        g.closePath(); g.fill(); g.stroke();
        // Gold border trim
        g.strokeStyle = "#f4b94c"; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(-14, 5); g.lineTo(-14, 58); g.moveTo(14, 5); g.lineTo(14, 56); g.stroke();
        // Golden Demon Horn Emblem in center of banner
        g.fillStyle = "#ffe078"; g.strokeStyle = "#7a5112"; g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(0, 16); g.lineTo(9, 28); g.lineTo(0, 40); g.lineTo(-9, 28);
        g.closePath(); g.fill(); g.stroke();
        g.beginPath();
        g.moveTo(-7, 22); g.lineTo(-11, 12); g.lineTo(-3, 18);
        g.moveTo(7, 22); g.lineTo(11, 12); g.lineTo(3, 18);
        g.fill();
        g.restore();

        // Flickering wall torch sconce
        const trX = px + 240, trY = py + 116;
        g.fillStyle = "#48516e"; g.fillRect(trX - 3, trY, 6, 18);
        const tg = g.createRadialGradient(trX, trY - 4, 2, trX, trY - 4, 34);
        tg.addColorStop(0, "rgba(255, 198, 92, 0.36)");
        tg.addColorStop(1, "rgba(255, 140, 40, 0)");
        g.fillStyle = tg;
        g.beginPath(); g.arc(trX, trY - 4, 34, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#ff8c28"; g.beginPath(); g.arc(trX, trY - 3, 5 + Math.sin(t * 14), 0, Math.PI * 2); g.fill();

        // 4. Dungeon Exit Archway on Right revealing Receding Underground Stone Staircase Corridor (NO open sky, NO moon!)
        const archW = 90, archH = 152;
        const archX = px + pw - archW - 14, archY = floorY - archH;
        const archCx = archX + archW * 0.5;
        // Carved outer stone arch blocks
        g.fillStyle = "#464e66"; g.strokeStyle = "#141724"; g.lineWidth = 2.4;
        g.beginPath(); g.roundRect(archX - 10, archY - 10, archW + 20, archH + 10, [(archW + 20) * 0.5, (archW + 20) * 0.5, 0, 0]); g.fill(); g.stroke();

        // Receding stone dungeon corridor & ascending staircase inside archway
        g.save();
        g.beginPath(); g.roundRect(archX, archY, archW, archH, [archW * 0.5, archW * 0.5, 0, 0]); g.clip();
        const tunG = g.createLinearGradient(archX, archY, archX, floorY);
        tunG.addColorStop(0, "#0b0e17");
        tunG.addColorStop(0.55, "#151a28");
        tunG.addColorStop(1, "#232a3d");
        g.fillStyle = tunG;
        g.fillRect(archX, archY, archW, archH);

        // Receding perspective tunnel ribs (shows underground stone passage going deeper/upward)
        for (let step = 1; step <= 3; step++) {
          const inset = step * 11;
          const topOff = step * 18;
          g.strokeStyle = step === 3 ? "#131724" : "#2e354a";
          g.lineWidth = 2.2;
          g.beginPath();
          g.roundRect(archX + inset, archY + topOff, archW - inset * 2, archH - topOff - step * 14, [(archW - inset * 2) * 0.5, (archW - inset * 2) * 0.5, 0, 0]);
          g.stroke();
        }
        // Distant tiny sconce glow halfway up the stone exit corridor
        g.fillStyle = "rgba(255, 164, 72, 0.25)";
        g.beginPath(); g.arc(archX + 24, archY + 64, 14, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#ff9c3b";
        g.beginPath(); g.arc(archX + 24, archY + 64, 2.4, 0, Math.PI * 2); g.fill();

        // Ascending stone staircase steps climbing up into the dark underground tunnel
        for (let st = 0; st < 6; st++) {
          const stW = archW - st * 10;
          const stX = archCx - stW * 0.5;
          const stY = floorY - (st + 1) * 9;
          g.fillStyle = st % 2 === 0 ? "#2b3246" : "#222839";
          g.strokeStyle = "#111420"; g.lineWidth = 1.4;
          g.fillRect(stX, stY, stW, 9);
          g.strokeRect(stX, stY, stW, 9);
        }
        g.restore();
        g.strokeStyle = "#1a1f2e"; g.lineWidth = 2;
        g.beginPath(); g.roundRect(archX, archY, archW, archH, [archW * 0.5, archW * 0.5, 0, 0]); g.stroke();

        // 5. Crisp Contrasting Slate Flagstone Corridor Floor!
        g.fillStyle = "#3a4158";
        g.fillRect(px, floorY, pw, ph - (floorY - py));
        g.fillStyle = "#525b78";
        g.fillRect(px, floorY, pw, 5);
        g.strokeStyle = "#232838"; g.lineWidth = 1.8;
        for (let row = 0; row < 3; row++) {
          const ry = floorY + 26 + row * 28;
          g.beginPath(); g.moveTo(px, ry); g.lineTo(px + pw, ry); g.stroke();
          for (let col = (row % 2) * 28; col < pw; col += 56) {
            g.beginPath(); g.moveTo(px + col, ry - 26); g.lineTo(px + col - 10, ry); g.stroke();
          }
        }

        // Smashed Heavy Oak Door Leaf blown off its hinges beside entrance
        g.save();
        g.translate(archX - 18, floorY - 2);
        g.rotate(-0.34);
        g.fillStyle = "#4d2f1e"; g.strokeStyle = "#161216"; g.lineWidth = 2.2;
        g.beginPath(); g.roundRect(-14, -56, 28, 58, [12, 12, 2, 2]); g.fill(); g.stroke();
        g.fillStyle = "#7a8499";
        g.fillRect(-14, -40, 28, 5); g.fillRect(-14, -18, 28, 5);
        g.restore();

        // 6. Departing Adventurers HAULING loot into the archway tunnel & climbing OUT until gone!
        for (const [cx, cy] of [[126, 6], [150, 12], [182, 8]]) {
          g.fillStyle = "#ffd84d"; g.strokeStyle = "#8a5c12"; g.lineWidth = 1.2;
          g.beginPath(); g.ellipse(px + cx, floorY + cy, 3.6, 2.4, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        }

        const portalX = archCx;
        const travelDist = lt * 72;
        const looters = [
          { ox: 122, cls: "knight", tier: "silver", gd: "male", loot: "chest" },
          { ox: 170, cls: "mage",   tier: "bronze", gd: "female", loot: "sack" },
          { ox: 218, cls: "ranger", tier: "bronze", gd: "female", loot: "leader_chest" }
        ];
        // Draw back-to-front so climbers further up the stairs sit cleanly behind newcomers!
        for (let li = looters.length - 1; li >= 0; li--) {
          const it = looters[li];
          const rawX = px + it.ox + travelDist;
          const inPortal = rawX >= portalX;
          const depthP = inPortal ? (rawX - portalX) / 145 : 0;
          if (depthP >= 1.0) continue; // completely walked away out of the dungeon!

          const ax = inPortal ? (portalX + Math.sin(depthP * 1.4) * 3) : rawX;
          const ay = inPortal ? (floorY + 2 - depthP * 52) : (floorY + 2);
          const sc = 0.72 * (1 - depthP * 0.46);
          const alpha = depthP > 0.52 ? Math.max(0, 1 - (depthP - 0.52) / 0.48) : 1;
          const bob = Math.abs(Math.sin(t * 7 + it.ox * 0.1)) * 2.4 * (sc / 0.72);

          g.save();
          if (inPortal) {
            g.beginPath();
            g.roundRect(archX, archY, archW, archH, [archW * 0.5, archW * 0.5, 0, 0]);
            g.clip();
          }
          g.globalAlpha = alpha;

          // Back-carried loot drawn BEFORE adventurer so her hat & face stay 100% unobstructed!
          if (it.loot === "sack") {
            g.save();
            g.translate(ax, ay - bob);
            g.scale(sc / 0.72, sc / 0.72);
            const sx = -15, sy = -24;
            g.fillStyle = "#b88a44"; g.strokeStyle = "#191316"; g.lineWidth = 1.8;
            g.beginPath(); g.ellipse(sx, sy, 12, 15, -0.25, 0, Math.PI * 2); g.fill(); g.stroke();
            g.fillStyle = "#d9a238";
            g.beginPath(); g.roundRect(sx + 3, sy - 14, 6, 4, 1); g.fill(); g.stroke();
            g.fillStyle = "#f5ebd6"; g.strokeStyle = "#5c3f1c"; g.lineWidth = 1.3;
            g.beginPath(); g.roundRect(sx - 7, sy - 20, 5, 13, 2); g.fill(); g.stroke();
            g.fillStyle = "#ffe066"; g.strokeStyle = "#8a5c12";
            g.beginPath(); g.moveTo(sx - 13, sy - 13); g.lineTo(sx - 5, sy - 13); g.lineTo(sx - 9, sy - 6); g.closePath(); g.fill(); g.stroke();
            g.restore();
          }

          if(it.loot === "chest")CharacterRuntime.drawIntroCarry(g,ax,ay,sc,lt,lt<1.25);
          else if(it.loot === "leader_chest")CharacterRuntime.drawIntroLeader(g,ax,ay,sc,lt);
          else Sprites.drawAdventurer(g, ax, ay, sc*(65/62), { cls: it.cls, tier: it.tier, gender: it.gd, ko: false, presentationWalk:true }, t * 1.4, true);

          if(it.loot === "sack"){
            g.save();g.translate(ax,ay-bob);g.scale(sc/.72,sc/.72);
            g.strokeStyle='#38291f';g.lineWidth=4;g.beginPath();g.moveTo(-9,-43);g.quadraticCurveTo(2,-39,7,-22);g.stroke();
            g.strokeStyle='#bc955a';g.lineWidth=2;g.stroke();g.restore();
          }
          g.restore();
        }

        // The dropped second box stays in the foyer after the looter leaves.
        if(lt>=1.25){
          const fall=Math.min(1,(lt-1.25)/.48);
          const startX=px+122+1.25*72+8;
          const boxX=startX+fall*20;
          const boxY=floorY-32+fall*fall*66-(fall>=1?Math.abs(Math.sin(Math.min(1,(lt-1.73)/.35)*Math.PI))*5:0);
          g.fillStyle="rgba(0,0,0,.3)";g.beginPath();g.ellipse(boxX,floorY+43,18,5,0,0,Math.PI*2);g.fill();
          CharacterRuntime.drawIntroDroppedChest(g,boxX,boxY,.72,fall<1?fall*.5:0);
          if(lt>1.73&&lt<2.15){
            const impact=(lt-1.73)/.42;
            g.strokeStyle=`rgba(255,222,140,${1-impact})`;g.lineWidth=2;
            for(const sign of [-1,1]){g.beginPath();g.moveTo(boxX+sign*19,floorY+34);g.lineTo(boxX+sign*(25+impact*14),floorY+24-impact*6);g.stroke();}
          }
        }

        // 7. Foreground: Looted Overturned Empty Treasure Chest + Stone Rubble + Furious Demon Lord (NO duplicate parlor sofa!)
        // Fallen carved masonry rubble chunks behind Demon Lord
        g.fillStyle = "#4c546e"; g.strokeStyle = "#151824"; g.lineWidth = 2;
        g.beginPath(); g.roundRect(px + 28, floorY + 14, 34, 22, 4); g.fill(); g.stroke();
        g.beginPath(); g.roundRect(px + 118, floorY + 24, 26, 16, 4); g.fill(); g.stroke();

        // Ransacked, emptied & overturned wooden-brass treasure chest beside Demon Lord
        g.save();
        g.translate(px + 54, floorY + 46);
        g.rotate(-0.28);
        g.fillStyle = "#694123"; g.strokeStyle = "#191416"; g.lineWidth = 2.2;
        g.beginPath(); g.roundRect(-22, -14, 44, 26, 4); g.fill(); g.stroke();
        g.fillStyle = "#261a14";
        g.fillRect(-18, -11, 36, 9); // open dark emptied interior
        g.strokeStyle = "#d9a238"; g.lineWidth = 2;
        g.strokeRect(-20, -12, 40, 22);
        g.restore();

        // Whole-body generated angry running, then planted two-fist shaking.
        const chaseRaw = Math.min(1, Math.max(0, (lt - 0.55) / 2.15));
        const chaseEase = 1 - Math.pow(1 - chaseRaw, 2);
        const startDx = px + 92, endDx = archX - 28;
        const startDy = floorY + 54, endDy = floorY + 14;
        const dlX = startDx + (endDx - startDx) * chaseEase;
        const dlY = startDy + (endDy - startDy) * chaseEase;

        // Running dust puffs while chasing, screeching dust right when halting at doorway
        if (chaseRaw > 0.05 && chaseRaw < 1) {
          for (let dp = 0; dp < 3; dp++) {
            const pOff = ((lt * 3 + dp * 0.33) % 1);
            g.fillStyle = `rgba(195, 202, 222, ${(1 - pOff) * 0.42})`;
            g.beginPath(); g.arc(dlX - 16 - pOff * 22, dlY - 4 - pOff * 6, 4 + pOff * 5, 0, Math.PI * 2); g.fill();
          }
        }
        g.fillStyle = "rgba(0, 0, 0, 0.38)";
        g.beginPath(); g.ellipse(dlX, dlY + 2, 22, 6, 0, 0, Math.PI * 2); g.fill();
        const isChasing=chaseRaw>0&&chaseRaw<1;
        const chasePoseTime=isChasing?lt-.55:chaseRaw>=1?lt-2.70:lt;
        CharacterRuntime.drawIntroOwnerChase(g,dlX,dlY,0.90-chaseEase*.10,chasePoseTime,isChasing);
      });

      capEl.textContent = tr("直到讨伐队杀进地下城——四处乱轰的流弹直接炸毁了岩浆温泉与起居厅，仆从被打散，冒险者抱着宝箱与搜刮来的宝物，匆忙逃向大门！","Then a raiding party stormed the dungeon. Stray attacks wrecked the lava spa and parlor, scattered the servants, and the adventurers fled with their loot!");
    } else if (actIdx === 3) {
      capEl.textContent = tr("书柜后面藏着暗室——祖父那台怪脾气的投币造物机竟然完好无损。","Behind the bookcase sits a hidden room—his grandfather's eccentric coin-fed contraption survived without a scratch.");

      const pullRaw = Math.max(0, Math.min(1, (lt - 0.45) / 1.10));
      const pullEase = 1 - Math.pow(1 - pullRaw, 2);
      const clothDone = lt > 1.55;
      const plugRaw = Math.max(0, Math.min(1, (lt - 1.25) / 1.00));
      const plugEase = 1 - Math.pow(1 - plugRaw, 2);
      const isPowered = lt >= 2.25;

      // Panel A (Left Main 456x314): Wrecked bedroom wall -> tall oak bookcase matching recess size swung/fallen off the hidden wall recess!
      drawComicPanel(g, 8, 8, 456, 314, (px, py, pw, ph) => {
        const floorY = py + 244;
        const wallBg = g.createLinearGradient(px, py, px, floorY);
        wallBg.addColorStop(0, "#1d152a");
        wallBg.addColorStop(1, "#2d1d38");
        g.fillStyle = wallBg;
        g.fillRect(px, py, pw, floorY - py);

        // Cracked plaster & soot marks on the bedroom wall after the raid
        g.strokeStyle = "#120c1c"; g.lineWidth = 2;
        g.beginPath();
        g.moveTo(px + 34, py + 26); g.lineTo(px + 54, py + 62); g.lineTo(px + 42, py + 94);
        g.moveTo(px + 230, py + 20); g.lineTo(px + 248, py + 44);
        g.stroke();

        // Dark slate floor
        g.fillStyle = "#2b2533";
        g.fillRect(px, floorY, pw, ph - (floorY - py));
        g.strokeStyle = "#483f54"; g.lineWidth = 2;
        g.beginPath(); g.moveTo(px, floorY); g.lineTo(px + pw, floorY); g.stroke();

        // Hidden Secret Wall Niche (92 x 104) sized 1:1 with the bedroom oak bookcase that concealed it!
        const nicheW = 92, nicheH = 104;
        const nicheX = px + 324, nicheY = floorY - nicheH;
        g.fillStyle = "#3a3548"; g.strokeStyle = "#14111c"; g.lineWidth = 2.2;
        g.beginPath();
        g.roundRect(nicheX - 6, nicheY - 6, nicheW + 12, nicheH + 6, [7, 7, 0, 0]);
        g.fill(); g.stroke();

        g.fillStyle = "#101422"; g.strokeStyle = "#6e552e"; g.lineWidth = 2.0;
        g.beginPath();
        g.roundRect(nicheX, nicheY, nicheW, nicheH, [4, 4, 0, 0]);
        g.fill(); g.stroke();

        // Recessed masonry lines inside cavity
        g.strokeStyle = "rgba(62, 72, 102, 0.28)"; g.lineWidth = 1.1;
        for (let by = nicheY + 16; by < floorY - 6; by += 16) {
          g.beginPath(); g.moveTo(nicheX + 3, by); g.lineTo(nicheX + nicheW - 3, by); g.stroke();
        }

        // Cobwebs ONLY in outer upper corner of the secret stone cavity
        g.strokeStyle = "rgba(210, 218, 236, 0.36)"; g.lineWidth = 1.0;
        for (let r = 7; r <= 21; r += 7) {
          g.beginPath(); g.arc(nicheX + 4, nicheY + 4, r, 0, Math.PI * 0.5); g.stroke();
        }
        g.beginPath();
        g.moveTo(nicheX + 4, nicheY + 4); g.lineTo(nicheX + 24, nicheY + 8);
        g.moveTo(nicheX + 4, nicheY + 4); g.lineTo(nicheX + 18, nicheY + 20);
        g.stroke();

        // Subtle dim dusty shaft revealing the hidden cavity (unpowered in Panel A)
        const cone = g.createLinearGradient(nicheX + nicheW * 0.5, py, nicheX + nicheW * 0.5, floorY);
        cone.addColorStop(0, "rgba(255, 224, 130, 0.14)");
        cone.addColorStop(1, "rgba(255, 200, 90, 0)");
        g.fillStyle = cone;
        g.beginPath();
        g.moveTo(nicheX + 14, py); g.lineTo(nicheX + nicheW - 14, py);
        g.lineTo(nicheX + nicheW + 8, floorY); g.lineTo(nicheX - 8, floorY);
        g.closePath(); g.fill();

        // Carved Oak Bookcase (92 x 104 — exact 1:1 bedroom scale matching the wall niche!) toppled leftward
        const bkW = 92, bkH = 104;
        g.save();
        g.translate(px + 206, floorY + 10);
        g.rotate(-1.02); // compact bedroom scale, cleanly above floor & clear of Demon Lord!
        g.fillStyle = "#45291a"; g.strokeStyle = "#191316"; g.lineWidth = 2.0;
        g.fillRect(0, -bkH, bkW, bkH); g.strokeRect(0, -bkH, bkW, bkH);
        g.fillStyle = "#663f28";
        g.fillRect(-4, -bkH - 7, bkW + 8, 9); g.strokeRect(-4, -bkH - 7, bkW + 8, 9);
        const shelfPals = ["#9e2b42", "#c98e32", "#3a6e99", "#3f7d58", "#7a3e8f"];
        for (let s = 0; s < 3; s++) {
          const sy = -bkH + 10 + s * 31;
          g.fillStyle = "#24150e"; g.fillRect(7, sy, bkW - 14, 22);
          g.fillStyle = "#694129"; g.fillRect(6, sy + 22, bkW - 12, 3.5);
          for (let b = 0; b < 6; b++) {
            const bx = 10 + b * 11 + (s % 2) * 2;
            if (b === 3 && s === 1) continue;
            const bh = 15 + ((s + b) % 3) * 3;
            g.fillStyle = shelfPals[(s * 2 + b) % shelfPals.length];
            g.fillRect(bx, sy + 22 - bh, 8, bh);
            g.strokeStyle = "#171112"; g.lineWidth = 0.9;
            g.strokeRect(bx, sy + 22 - bh, 8, bh);
            g.fillStyle = "#f0be59";
            g.fillRect(bx + 1, sy + 22 - bh + 2.5, 6, 1.5);
          }
        }
        g.restore();

        // Heavy broken iron pivot hinges connecting wall niche edge to fallen bookcase
        g.fillStyle = "#6e768f"; g.strokeStyle = "#141620"; g.lineWidth = 1.5;
        g.fillRect(nicheX - 11, floorY - 15, 13, 7); g.strokeRect(nicheX - 11, floorY - 15, 13, 7);
        g.fillRect(nicheX - 10, nicheY + 16, 12, 7); g.strokeRect(nicheX - 10, nicheY + 16, 12, 7);

        // Real 3/4 hardcover & open books spilled onto the floor (with visible cream pages & bindings!)
        // 1) Open book with fanned white pages & crimson cover
        const obX = px + 88, obY = floorY + 26;
        g.fillStyle = "#8a2238"; g.strokeStyle = "#171112"; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(obX - 18, obY + 4); g.lineTo(obX, obY + 7); g.lineTo(obX + 18, obY + 3); g.lineTo(obX + 15, obY - 7); g.lineTo(obX, obY - 4); g.lineTo(obX - 15, obY - 6); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = "#f5eedc";
        g.beginPath(); g.moveTo(obX - 15, obY + 2); g.quadraticCurveTo(obX - 7, obY - 1, obX, obY + 4); g.lineTo(obX, obY - 5); g.quadraticCurveTo(obX - 7, obY - 9, obX - 13, obY - 6); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(obX + 15, obY + 1); g.quadraticCurveTo(obX + 7, obY - 2, obX, obY + 4); g.lineTo(obX, obY - 5); g.quadraticCurveTo(obX + 7, obY - 9, obX + 13, obY - 6); g.closePath(); g.fill(); g.stroke();
        // 2) Closed 3/4 blue hardcover tome with thick cream page edge & gold spine
        for (const [bx, by, topCol, sideCol] of [
          [px + 134, floorY + 18, "#3a6e99", "#244766"],
          [px + 164, floorY + 32, "#b87f28", "#785116"]
        ]) {
          // Cream page block front/side
          g.fillStyle = "#f2ead6"; g.strokeStyle = "#171112"; g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(bx - 12, by); g.lineTo(bx + 8, by + 3); g.lineTo(bx + 15, by - 3); g.lineTo(bx + 15, by - 9); g.lineTo(bx - 12, by - 6); g.closePath(); g.fill(); g.stroke();
          // Hardcover top board
          g.fillStyle = topCol;
          g.beginPath(); g.moveTo(bx - 13, by - 5); g.lineTo(bx + 8, by - 2); g.lineTo(bx + 16, by - 8); g.lineTo(bx - 5, by - 11); g.closePath(); g.fill(); g.stroke();
          // Spine gold stripe
          g.fillStyle = sideCol;
          g.beginPath(); g.moveTo(bx - 13, by - 5); g.lineTo(bx - 12, by); g.lineTo(bx + 8, by + 3); g.lineTo(bx + 8, by - 2); g.closePath(); g.fill(); g.stroke();
        }

        // Canonical 777 Alchemy Machine snug inside the hidden recess — ALWAYS UNPOWERED/DARK in Panel A!
        const mx = nicheX + 6, my = floorY - 96, mw = 84, mh = 96;
        g.strokeStyle = "#3a4563"; g.lineWidth = 5; g.lineCap = "round";
        g.beginPath(); g.moveTo(mx - 8, floorY); g.lineTo(mx - 8, my + mh * 0.72); g.lineTo(mx + 2, my + mh * 0.72); g.stroke();

        Sprites.drawAlchemySlotMachine(g, mx, my, mw, mh, {
          t,
          pullAmt: 0,
          compact: false,
          dusty: true,
          locked: [true, true, true]
        });

        // Demon Lord standing beside the niche, pulling the dust tarpaulin off!
        const dlScale = 0.86;
        const dlX = nicheX - 30 - pullEase * 14;
        const dlY = floorY + 10;
        const grabX = (1 - pullEase) * (mx - 2) + pullEase * (nicheX - 54);
        const grabY = floorY - 26 - Math.sin(pullEase * Math.PI) * 22;

        if (!clothDone) {
          const topX = (1 - pullEase) * (mx + mw * 0.39) + pullEase * (grabX + 14);
          const topY = (1 - pullEase) * (my + 2) + pullEase * (grabY - 24);
          const rightTopX = (1 - pullEase) * (mx + mw * 0.78 + 3) + pullEase * (grabX + 30);
          const rightTopY = (1 - pullEase) * (my + mh * 0.14) + pullEase * (grabY - 16);
          const leverTentX = (1 - pullEase) * (mx + mw * 0.94) + pullEase * (grabX + 35);
          const leverTentY = (1 - pullEase) * (my + mh * 0.42) + pullEase * (grabY - 4);
          const rightBotX = (1 - pullEase) * (mx + mw * 0.80 + 3) + pullEase * (grabX + 28);
          const rightBotY = (1 - pullEase) * (floorY + 2) + pullEase * (grabY + 10);
          const leftTopX = (1 - pullEase) * (mx - 4) + pullEase * (grabX - 4);
          const leftTopY = (1 - pullEase) * (my + mh * 0.14 + 3) + pullEase * (grabY - 12);

          g.save();
          g.globalAlpha = pullEase > 0.82 ? Math.max(0, 1 - (pullEase - 0.82) / 0.18) : 1;
          g.fillStyle = "#7a736a";
          g.strokeStyle = "#1c1821";
          g.lineWidth = 2.0;
          g.beginPath();
          g.moveTo(grabX, grabY);
          g.quadraticCurveTo(leftTopX, (grabY + leftTopY) * 0.5, leftTopX, leftTopY);
          g.quadraticCurveTo(topX - 12, topY - 3, topX, topY);
          g.quadraticCurveTo(topX + 14, topY - 2, rightTopX, rightTopY);
          g.quadraticCurveTo(leverTentX + 3, (rightTopY + leverTentY) * 0.5, leverTentX, leverTentY);
          g.quadraticCurveTo(rightBotX + 2, (leverTentY + rightBotY) * 0.5, rightBotX, rightBotY);
          g.quadraticCurveTo((grabX + rightBotX) * 0.5, rightBotY - 4, grabX, grabY);
          g.closePath();
          g.fill();
          g.stroke();

          g.strokeStyle = "#524c45"; g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(topX - 5, topY + 7);
          g.quadraticCurveTo((topX + grabX) * 0.52, (topY + grabY) * 0.56, grabX + 8, grabY - 3);
          g.moveTo(topX + 7, topY + 8);
          g.quadraticCurveTo(rightBotX - 15, (topY + rightBotY) * 0.58, rightBotX - 10, rightBotY - 5);
          g.stroke();
          g.restore();
        } else {
          // Wrinkled pulled-off dust cloth heap lying on floor beside Demon Lord
          const cx = nicheX - 80, cy = floorY + 24;
          g.fillStyle = "#756e65"; g.strokeStyle = "#1c1821"; g.lineWidth = 1.8;
          g.beginPath();
          g.moveTo(cx - 20, cy + 4);
          g.quadraticCurveTo(cx - 12, cy - 8, cx - 2, cy - 5);
          g.quadraticCurveTo(cx + 8, cy - 10, cx + 19, cy + 2);
          g.quadraticCurveTo(cx + 10, cy + 8, cx - 20, cy + 4);
          g.closePath(); g.fill(); g.stroke();
          g.strokeStyle = "#524c45"; g.lineWidth = 1.3;
          g.beginPath(); g.moveTo(cx - 8, cy - 2); g.quadraticCurveTo(cx, cy + 3, cx + 10, cy - 1); g.stroke();
        }

        // Dust motes swirling off the yanked tarpaulin
        if (pullRaw > 0.05 && lt < 2.0) {
          const dp = Math.min(1, (lt - 0.45) / 1.55);
          for (let d = 0; d < 6; d++) {
            const dx = mx + 8 + d * 10 - dp * 44;
            const dy = my + 20 + (d % 3) * 20 - dp * 20;
            g.fillStyle = `rgba(212, 216, 228, ${(1 - dp) * 0.44})`;
            g.beginPath(); g.arc(dx, dy, 4 + dp * 6, 0, Math.PI * 2); g.fill();
          }
        }

        if (!clothDone) {
          const gripLocal = {
            x: (grabX - dlX) / dlScale,
            y: (grabY - dlY) / dlScale
          };
          Sprites.drawDemonLordCharacter(g, dlX, dlY, dlScale, t, "pull", "angry", {
            pullAmt: Math.max(0.08, pullEase),
            facing: 1,
            gripLocal
          });
        } else {
          Sprites.drawDemonLordCharacter(g, dlX, dlY, dlScale, t, "story_idle", "chill", { facing: 1 });
        }
      });

      // Panel B (Top-Right Close-Up 250x152): Manga close-up — armored cable directly attached to back of brass plug, hand gripping from above to plug it in!
      drawComicPanel(g, 474, 8, 250, 152, (px, py, pw, ph) => {
        g.fillStyle = "#151a2b";
        g.fillRect(px, py, pw, ph);

        // Subtle manga motion lines
        g.strokeStyle = "rgba(255, 198, 110, 0.12)"; g.lineWidth = 1.8;
        for (let i = 0; i < 6; i++) {
          g.beginPath(); g.moveTo(px + 8, py + 18 + i * 24); g.lineTo(px + 128, py + 14 + i * 24); g.stroke();
        }

        // Macro close-up of the 777 Machine's lower-left cabinet corner & brass trim
        const cabX = px + 150, cabY = py + 12, cabW = pw - 142, cabH = ph - 26;
        g.fillStyle = "#351922"; g.strokeStyle = "#24151a"; g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(cabX - 12, cabY + 10); g.lineTo(cabX + 4, cabY); g.lineTo(cabX + 4, cabY + cabH); g.lineTo(cabX - 12, cabY + cabH - 6);
        g.closePath(); g.fill(); g.stroke();

        const cabG = g.createLinearGradient(cabX, cabY, cabX, cabY + cabH);
        cabG.addColorStop(0, isPowered ? "#5e1f2d" : "#451b24");
        cabG.addColorStop(1, isPowered ? "#421d26" : "#2e141a");
        g.fillStyle = cabG;
        g.strokeStyle = "#24151a"; g.lineWidth = 2.6;
        g.beginPath(); g.roundRect(cabX, cabY, cabW, cabH, 4); g.fill(); g.stroke();
        g.strokeStyle = isPowered ? "#d2a45c" : "#8e7142"; g.lineWidth = 2.0;
        g.beginPath(); g.roundRect(cabX + 6, cabY + 6, cabW - 12, cabH - 12, 3); g.stroke();
        // Horizontal iron base plinth strip along bottom edge
        g.fillStyle = "#3e3941"; g.strokeStyle = "#1b151a"; g.lineWidth = 2.0;
        g.fillRect(cabX - 2, cabY + cabH, cabW + 4, 10);
        g.strokeRect(cabX - 2, cabY + cabH, cabW + 4, 10);

        // Heavy Brass Geothermal Power Socket mounted on left side of cabinet
        const sockX = cabX - 12, sockY = py + 92;
        g.fillStyle = "#c98e32"; g.strokeStyle = "#191520"; g.lineWidth = 2.2;
        g.beginPath(); g.roundRect(sockX - 8, sockY - 22, 22, 44, 5); g.fill(); g.stroke();
        g.fillStyle = "#111521";
        g.beginPath(); g.roundRect(sockX - 6, sockY - 12, 12, 24, 3); g.fill();
        g.fillStyle = isPowered ? "#ffe875" : "#6b7896";
        g.fillRect(sockX - 2, sockY - 7, 5, 4);
        g.fillRect(sockX - 2, sockY + 3, 5, 4);

        // Plug moving cleanly rightward into socket (`plugTipX` -> `sockX - 1`)
        const plugTipX = (1 - plugEase) * (px + 84) + plugEase * (sockX - 1);
        const plugBackX = plugTipX - 32;
        const bootBackX = plugBackX - 14;

        // 1. Thick Armored Geothermal Cable entering DIRECTLY into the rear rubber boot of the plug!
        g.strokeStyle = "#2d364d"; g.lineWidth = 13; g.lineCap = "round";
        g.beginPath();
        g.moveTo(px - 6, sockY + 14);
        g.quadraticCurveTo(bootBackX - 28, sockY + 12, bootBackX + 4, sockY);
        g.stroke();
        g.strokeStyle = isPowered ? "rgba(255, 174, 72, 0.94)" : "rgba(110, 175, 235, 0.42)";
        g.lineWidth = 5; g.setLineDash([8, 6]); g.lineDashOffset = -t * (isPowered ? 58 : 18);
        g.stroke(); g.setLineDash([]);

        // 2. Rubber strain-relief collar physically joining cable to back of brass plug
        g.fillStyle = "#262d3d"; g.strokeStyle = "#141722"; g.lineWidth = 2.0;
        g.beginPath();
        g.moveTo(bootBackX, sockY - 6);
        g.lineTo(plugBackX + 2, sockY - 10);
        g.lineTo(plugBackX + 2, sockY + 10);
        g.lineTo(bootBackX, sockY + 6);
        g.closePath();
        g.fill(); g.stroke();

        // 3. Two metal contact blades + heavy brass plug housing
        g.fillStyle = "#e8e2d5"; g.strokeStyle = "#191520"; g.lineWidth = 1.4;
        g.fillRect(plugTipX - 2, sockY - 8, 9, 5); g.strokeRect(plugTipX - 2, sockY - 8, 9, 5);
        g.fillRect(plugTipX - 2, sockY + 3, 9, 5); g.strokeRect(plugTipX - 2, sockY + 3, 9, 5);

        g.fillStyle = "#d9a238"; g.strokeStyle = "#191520"; g.lineWidth = 2.2;
        g.beginPath(); g.roundRect(plugBackX, sockY - 14, 32, 28, 4); g.fill(); g.stroke();
        g.strokeStyle = "#8a5c12"; g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(plugBackX + 8, sockY - 10); g.lineTo(plugBackX + 8, sockY + 10);
        g.moveTo(plugBackX + 15, sockY - 10); g.lineTo(plugBackX + 15, sockY + 10);
        g.stroke();

        // 4. Demon Lord's arm & hand gripping the plug from ABOVE (so rear cable connection stays 100% clear & visible!)
        const handX = plugBackX + 14;
        const handY = sockY - 14;
        g.strokeStyle = "#191620"; g.lineWidth = 22; g.lineCap = "round";
        g.beginPath(); g.moveTo(handX - 38, py - 8); g.lineTo(handX - 8, handY - 14); g.stroke();
        g.strokeStyle = "#70324c"; g.lineWidth = 17;
        g.stroke();
        // Gold cuff
        g.save();
        g.translate(handX - 8, handY - 14);
        g.rotate(0.55);
        g.fillStyle = "#f4b94c"; g.strokeStyle = "#191620"; g.lineWidth = 2.0;
        g.beginPath(); g.roundRect(-11, -5, 22, 10, 3); g.fill(); g.stroke();
        g.restore();
        // Bare pink hand and fingers, matching the owner's skin (no glove).
        g.fillStyle = "#f4a3b6"; g.strokeStyle = "#191620"; g.lineWidth = 2.0;
        g.beginPath(); g.roundRect(handX - 13, handY - 10, 26, 17, 6); g.fill(); g.stroke();
        for (const fx of [-6, 1, 8]) {
          g.beginPath(); g.roundRect(handX + fx - 3, handY + 2, 6, 9, 2); g.fill(); g.stroke();
        }

        // Crisp electric snap burst right when plug seats into socket
        if (isPowered && lt < 2.9) {
          const bAlpha = Math.max(0, 1 - (lt - 2.25) / 0.65);
          g.strokeStyle = `rgba(255, 232, 110, ${bAlpha})`;
          g.lineWidth = 2.6; g.lineCap = "round";
          for (const ang of [-2.4, -1.7, 1.7, 2.4]) {
            g.beginPath();
            g.moveTo(sockX - 2 + Math.cos(ang) * 14, sockY + Math.sin(ang) * 14);
            g.lineTo(sockX - 2 + Math.cos(ang) * 26, sockY + Math.sin(ang) * 26);
            g.stroke();
          }
        }
      }, isPowered ? "#ffae48" : "#e8c882");

      // Panel C (Bottom-Right Close-Up 250x154): Macro close-up matching exact in-game 777 glowing parts (dome core, 7 marquee bulbs, 3 lock jewels, 7-7-7 windows)!
      drawComicPanel(g, 474, 168, 250, 154, (px, py, pw, ph) => {
        const bg = g.createLinearGradient(px, py, px, py + ph);
        bg.addColorStop(0, isPowered ? "#16223b" : "#101320");
        bg.addColorStop(1, isPowered ? "#212b48" : "#171a29");
        g.fillStyle = bg;
        g.fillRect(px, py, pw, ph);

        // Soft ambient glow behind dome once powered (matches in-game cyan/gold reactor dome, NO fake external stick lines!)
        if (isPowered) {
          const glow = g.createRadialGradient(px + 125, py + 48, 4, px + 125, py + 48, 92);
          glow.addColorStop(0, "rgba(110, 214, 255, 0.34)");
          glow.addColorStop(0.55, "rgba(255, 218, 110, 0.16)");
          glow.addColorStop(1, "rgba(255, 218, 110, 0)");
          g.fillStyle = glow;
          g.fillRect(px, py, pw, ph);
        }

        // Exact canonical 777 Alchemy Machine zoomed onto its upper dome, marquee bulbs, 3 jewels & 777 windows
        Sprites.drawAlchemySlotMachine(g, px + 16, py + 24, 280, 250, {
          t,
          pullAmt: 0,
          compact: false,
          dusty: !isPowered,
          locked: [true, true, true]
        });

        // Subtle power-on bloom centered cleanly inside the glass dome right when power kicks in
        if (isPowered && lt < 2.75) {
          const flashA = Math.max(0, 1 - (lt - 2.25) / 0.50);
          const fg = g.createRadialGradient(px + 125, py + 48, 2, px + 125, py + 48, 46);
          fg.addColorStop(0, `rgba(255, 248, 200, ${flashA * 0.72})`);
          fg.addColorStop(1, "rgba(110, 214, 255, 0)");
          g.fillStyle = fg;
          g.beginPath(); g.arc(px + 125, py + 48, 46, 0, Math.PI * 2); g.fill();
        }
      }, isPowered ? "#72d6ff" : "#e8c882");
    } else {
      capEl.textContent = tr("Aldren 拉下摇杆，第一只魔偶就此诞生！","Aldren pulled the lever. His first golem was born!");

      const starterTrio = Sim.HOME_PROLOGUE_GOLEM;
      const starterMeta = Sim.computeMonsterMeta(starterTrio.headId, starterTrio.bodyId, starterTrio.legId);

      // Top-Left Close-Up Panel: Waist-height view — Geothermal Conduit powering Side Gauge + Coin sliding into Front Coin Slot!
      drawComicPanel(g, 8, 8, 214, 152, (px, py, pw, ph) => {
        g.fillStyle = "#171c2e";
        g.fillRect(px, py, pw, ph);

        // Waist-height lower cabinet edge (burgundy + brass trim + iron base) occupying right two-thirds
        const cabX = px + 48, cabY = py + 24, cabW = pw - 56, cabH = ph - 38;
        const cabG = g.createLinearGradient(cabX, cabY, cabX, cabY + cabH);
        cabG.addColorStop(0, "#5e1f2d");
        cabG.addColorStop(1, "#421d26");
        g.fillStyle = cabG; g.strokeStyle = "#24151a"; g.lineWidth = 2.6;
        g.beginPath(); g.roundRect(cabX, cabY, cabW, cabH, 4); g.fill(); g.stroke();
        g.strokeStyle = "#d2a45c"; g.lineWidth = 2;
        g.beginPath(); g.roundRect(cabX + 6, cabY + 6, cabW - 12, cabH - 12, 3); g.stroke();
        // Horizontal iron base plinth strip
        g.fillStyle = "#3e3941"; g.strokeStyle = "#1b151a"; g.lineWidth = 2.0;
        g.fillRect(cabX - 2, cabY + cabH, cabW + 4, 10);
        g.strokeRect(cabX - 2, cabY + cabH, cabW + 4, 10);

        // Geothermal Power Conduit plugging straight into Side Energy Intake & Vertical Glass Gauge Bar!
        g.strokeStyle = "#34405c"; g.lineWidth = 12; g.lineCap = "round";
        g.beginPath(); g.moveTo(px, py + 96); g.lineTo(cabX + 6, py + 96); g.stroke();
        const surge = 0.65 + Math.sin(t * 9) * 0.3;
        g.strokeStyle = `rgba(255, 166, 72, ${surge})`; g.lineWidth = 5; g.setLineDash([8, 6]); g.lineDashOffset = -t * 60;
        g.stroke(); g.setLineDash([]);

        // Vertical Glass Energy Boiler Tube on left front panel filling up with glowing geothermal plasma
        const gx = cabX + 20, gy = cabY + 20, gw = 20, gh = cabH - 40;
        g.fillStyle = "#141e30"; g.strokeStyle = "#8a682e"; g.lineWidth = 2;
        g.beginPath(); g.roundRect(gx, gy, gw, gh, 5); g.fill(); g.stroke();
        const fillH = gh * (0.68 + Math.sin(t * 5) * 0.12);
        const pg = g.createLinearGradient(gx, gy + gh - fillH, gx, gy + gh);
        pg.addColorStop(0, "#72d6ff");
        pg.addColorStop(1, "#ff9638");
        g.fillStyle = pg;
        g.beginPath(); g.roundRect(gx + 3, gy + gh - fillH + 2, gw - 6, fillH - 4, 3); g.fill();

        // Waist-height Front Brass Coin-Slot Escutcheon Plate on Right Front Panel!
        const plateX = cabX + 64, plateY = cabY + 22, plateW = 54, plateH = 68;
        const csGrad = g.createLinearGradient(plateX, plateY, plateX, plateY + plateH);
        csGrad.addColorStop(0, "#c89b54");
        csGrad.addColorStop(1, "#9a6d2e");
        g.fillStyle = csGrad; g.strokeStyle = "#24151a"; g.lineWidth = 2.2;
        g.beginPath(); g.roundRect(plateX, plateY, plateW, plateH, 4); g.fill(); g.stroke();
        g.fillStyle = "#ffe875";
        g.beginPath(); g.arc(plateX + 12, plateY + plateH * 0.5, 4, 0, Math.PI * 2); g.fill();
        // Vertical dark coin insertion slit
        g.fillStyle = "#120d0a";
        g.fillRect(plateX + plateW * 0.52, plateY + 12, 8, plateH - 24);

        // ONLY Gleaming Gold Coin sliding smoothly from right into the front coin slit (Demon Lord height!)
        const insP = ((lt * 0.9) % 1);
        const cx = plateX + plateW * 0.56 + (1 - insP) * 44;
        const cy = plateY + plateH * 0.50;
        g.save();
        g.globalAlpha = 1 - Math.max(0, (insP - 0.78) / 0.22);
        g.fillStyle = "#ffd84d"; g.strokeStyle = "#8a5c12"; g.lineWidth = 2.2;
        g.beginPath(); g.ellipse(cx, cy, 10 - insP * 4, 13, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();

        if (insP > 0.76) {
          g.fillStyle = "#ffe875";
          g.beginPath(); g.arc(plateX + plateW * 0.56 - 8, cy - 12, 2.5, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(plateX + plateW * 0.56 - 8, cy + 12, 2.5, 0, Math.PI * 2); g.fill();
        }
      });

      // Bottom-Left Close-Up Panel: Tight waist-up comic shot of Demon Lord right beside the 777 machine lever!
      drawComicPanel(g, 8, 168, 214, 154, (px, py, pw, ph) => {
        g.fillStyle = "#1a1829";
        g.fillRect(px, py, pw, ph);
        // Dramatic comic speed lines
        g.strokeStyle = "rgba(255, 224, 130, 0.16)"; g.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          g.beginPath(); g.moveTo(px + 10, py + 24 + i * 22); g.lineTo(px + pw - 10, py + 12 + i * 22); g.stroke();
        }
        const pullP = lt < 0.72 ? (lt / 0.72) : Math.max(0, 1 - Math.max(0, lt - 1.2) / 0.45);
        // Draw right edge of the canonical 777 machine + its real exterior lever on the left side of this panel
        const subX = px - 134, subY = py - 14, subW = 216, subH = 178;
        Sprites.drawAlchemySlotMachine(g, subX, subY, subW, subH, {
          t,
          pullAmt: pullP,
          compact: false,
          locked: [false, false, false]
        });
        const lg = Sprites.getAlchemyLeverGeom(subX, subY, subW, subH, pullP, false);
        const dlX = px + 132;
        const dlY = py + 162;
        const dlScale = 1.56;
        const gripLocal = {
          x: (dlX - lg.knobX) / dlScale,
          y: (lg.knobY - dlY) / dlScale
        };
        g.save();
        g.translate(dlX, dlY);
        g.scale(-dlScale, dlScale);
        Sprites.drawDemonLordCharacter(g, 0, 0, 1, t, "pull", "angry", { pullAmt: pullP, gripLocal });
        g.restore();
      }, "#ffd24d");

      // Right Main Splash Panel: Dedicated Act 4 comic climax (Machine locking starter parts -> Crooked Golem awakening!)
      drawComicPanel(g, 232, 8, 492, 314, (px, py, pw, ph) => {
        const bg = g.createLinearGradient(px, py, px, py + ph);
        bg.addColorStop(0, "#121728");
        bg.addColorStop(1, "#1e253d");
        g.fillStyle = bg;
        g.fillRect(px, py, pw, ph);

        // Floor
        g.fillStyle = "#262d44";
        g.fillRect(px, py + 258, pw, ph - 258);
        g.strokeStyle = "#48567d"; g.lineWidth = 2;
        g.beginPath(); g.moveTo(px, py + 258); g.lineTo(px + pw, py + 258); g.stroke();

        const demoLocks = [lt >= 1.0, lt >= 1.6, lt >= 2.2];
        const allReady = demoLocks[0] && demoLocks[1] && demoLocks[2];
        const machPull = lt < 0.72 ? (lt / 0.72) : Math.max(0, 1 - Math.max(0, lt - 1.2) / 0.45);

        // Thick glowing alchemy forge chute from machine hatch -> floor summoning sigil
        g.strokeStyle = "#3a4563"; g.lineWidth = 14; g.lineCap = "round";
        g.beginPath(); g.moveTo(px + 130, py + 236); g.lineTo(px + 372, py + 252); g.stroke();
        g.strokeStyle = allReady ? "rgba(255, 214, 96, 0.75)" : `rgba(110, 214, 255, ${0.45 + Math.sin(t * 10) * 0.3})`;
        g.lineWidth = 6; g.setLineDash([14, 9]); g.lineDashOffset = -t * 85;
        g.stroke();
        g.setLineDash([]);

        // Geothermal mana power conduit feeding left side of 777 machine in Act 4 climax
        g.strokeStyle = "#3a4563"; g.lineWidth = 10; g.lineCap = "round";
        g.beginPath(); g.moveTo(px, py + 216); g.lineTo(px + 30, py + 216); g.stroke();
        g.strokeStyle = "rgba(255, 168, 76, 0.85)"; g.lineWidth = 4; g.setLineDash([8, 6]); g.lineDashOffset = -t * 65;
        g.stroke(); g.setLineDash([]);

        // Left: Large Front-Close-Up 777 Alchemy Machine (no extra tiny Demon Lord!)
        Sprites.drawAlchemySlotMachine(g, px + 24, py + 44, 224, 214, {
          t,
          pullAmt: machPull,
          compact: false,
          locked: demoLocks,
          targetIds: starterTrio,
          pools: [Sim.HEADS, Sim.BODIES, Sim.LEGS],
          reelProgressFn: (idx) => getSpinReelProgress(idx, lt)
        });

        // Steam & forge sparks rising from machine top when running
        if (!allReady) {
          for (let sp = 0; sp < 4; sp++) {
            const pLife = ((t * 1.4 + sp * 0.25) % 1);
            g.fillStyle = `rgba(210, 232, 255, ${(1 - pLife) * 0.32})`;
            g.beginPath(); g.arc(px + 92 + sp * 18, py + 34 - pLife * 26, 6 + pLife * 8, 0, Math.PI * 2); g.fill();
          }
        }

        // Right: Awakening Spotlight Pedestal for the Crooked Starter Golem
        const pedX = px + 374, pedY = py + 258;
        const beam = g.createLinearGradient(pedX, py, pedX, pedY);
        beam.addColorStop(0, allReady ? "rgba(255, 224, 120, 0.30)" : "rgba(104, 198, 255, 0.16)");
        beam.addColorStop(1, "rgba(104, 198, 255, 0)");
        g.fillStyle = beam;
        g.beginPath(); g.moveTo(pedX - 36, py); g.lineTo(pedX + 36, py); g.lineTo(pedX + 104, pedY); g.lineTo(pedX - 104, pedY); g.closePath(); g.fill();

        g.fillStyle = "#2b334d"; g.strokeStyle = allReady ? "#ffd24d" : "#68c6ff"; g.lineWidth = 3;
        g.beginPath(); g.ellipse(pedX, pedY, 72, 17, 0, 0, Math.PI * 2); g.fill(); g.stroke();

        if (!allReady) {
          for (let s = 0; s < 10; s++) {
            const sa = t * 5.2 + s * (Math.PI * 2 / 10);
            const sr = 26 + Math.sin(t * 7 + s) * 12;
            g.fillStyle = s % 2 === 0 ? "#7ee2ff" : "#ffe066";
            g.beginPath(); g.arc(pedX + Math.cos(sa) * sr, pedY - 64 + Math.sin(sa) * (sr * 0.48), 3.4, 0, Math.PI * 2); g.fill();
          }
        } else {
          const popDt = Math.max(0, lt - 2.2);
          const pop = popDt < 0.35 ? Math.sin((popDt / 0.35) * Math.PI * 0.5) * 1.14 : 1.0;
          if (popDt < 0.42) {
            const fa = 1 - popDt / 0.42;
            g.fillStyle = `rgba(255, 240, 180, ${fa * 0.65})`;
            g.beginPath(); g.arc(pedX, pedY - 68, 86 * (1 - fa * 0.35), 0, Math.PI * 2); g.fill();
          }
          Sprites.drawModularMonster(g, pedX, pedY - 4, 1.30 * pop, {
            headId: starterTrio.headId, bodyId: starterTrio.bodyId, legId: starterTrio.legId,
            headHp: starterMeta.maxHeadHp, bodyHp: starterMeta.maxBodyHp, legHp: starterMeta.maxLegHp, facing: -1
          }, t, starterMeta.stability);
        }
      }, "#f4b94c");
    }
  }

  document.getElementById("btnIntroAct1").addEventListener("click", () => jumpIntroAct(1));
  document.getElementById("btnIntroAct2").addEventListener("click", () => jumpIntroAct(2));
  document.getElementById("btnIntroAct3").addEventListener("click", () => jumpIntroAct(3));
  document.getElementById("btnIntroAct4").addEventListener("click", () => jumpIntroAct(4));
  document.getElementById("btnIntroPrev").addEventListener("click", () => jumpIntroAct(getIntroActIdx(introTime) - 1));
  document.getElementById("btnIntroStepNext").addEventListener("click", () => jumpIntroAct(getIntroActIdx(introTime) + 1));

  function closeIntro() {
    if (document.getElementById("startupLanguage").classList.contains("open") || !introOverlay.classList.contains("open")) return;
    introOverlay.classList.remove("open");
    if(!saveReady){saveReady=true;lastProgressKey=progressKey();saveProgress('新游戏');}
    if (Sfx.deploy) Sfx.deploy();
    if(state.homeLevel&&state.phase==="prep")focusChestLesson();else if(!state.homeLevel)showToast("先召唤魔偶，再安排防守。");
  }
  document.getElementById("btnIntroNext").addEventListener("click", closeIntro);
  document.getElementById("btnReplayIntro").addEventListener("click", () => {
    modal.classList.remove("open");
    introTime = 0;
    introAutoAdvance = true;
    introOverlay.classList.add("open");
  });

  function resetGame() {
    if(trapTestMode&&window.TrapTestSession){window.TrapTestSession.load();return;}
    state = Sim.enableFlatMechanics(Sim.createGameState());
    if(Board)Board.clearSelection();
    mode = "normal";
    aimingBoulder = false;
    boulderAnchor = null;
    pendingLootUid = null;
    selectedChestId = null;
    selectedUnit = null;
    selectedRoom = null;
    selectedFurnitureId = null;
    raidExpanded = true;
    endingShown = false;
    lastSpinResult = null;
    spinReveal = null;
    spinAnimTimer = 0;
    spinModal.classList.remove("open");
    endingModal.classList.remove("open");
    confrontationModal.classList.remove("open");
    fitTacticalCamera();
    syncUI();
  }
  function progressKey(){return `${state.wave}:${state.phase}:${state.homeEncounter||0}:${state.stageEncounter||0}`;}
  function saveProgress(reason='手动保存',notify=false){
    if(trapTestMode){const ok=window.TrapTestSession?.save()??false;if(notify)showToast(ok?'测试布置已独立保存': '测试存档保存失败，请检查浏览器存储权限',!ok);return ok;}
    if(raidTestMode||royalStoryPreview||goodStoryPreview||defeatPreview){if(notify)showToast("剧情预览不保存进度");return false;}
    if(!saveReady){if(notify)showToast('请先进入游戏',true);return false;}
    let r;try{Sim.syncDiscoveredParts(state);r=Save.write(window.localStorage,state,reason);}catch{r={ok:false,reason:'浏览器未允许保存本地进度'};}
    saveStatus.classList.toggle('failed',!r.ok);
    saveStatus.textContent=r.ok?`已保存 ${new Date(r.record.savedAt).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}`:'保存失败';
    saveStatus.title=r.ok?`${reason} · 当前浏览器本地存档`:r.reason;
    if(notify||!r.ok)showToast(r.ok?'进度已保存到当前浏览器':r.reason,!r.ok);
    nextAutosave=Date.now()+15000;return r.ok;
  }
  function readProgress(){if(trapTestMode||raidTestMode||royalStoryPreview||goodStoryPreview||defeatPreview)return {ok:false,reason:"测试／预览不读取存档"};try{return Save.read(window.localStorage);}catch{return {ok:false,reason:'浏览器未允许读取本地存档'};}}
  function openSaveMenu(intent='load',startup=false){
    keysDown.clear();const found=readProgress();saveMenuRecord=found.ok?found.record:null;saveMenuMode=intent;
    const menu=document.getElementById('saveMenu');menu.classList.add('open');
    document.getElementById('saveMenuTitle').textContent=intent==='new'?tr('重新开始？','Start over?'):startup?tr('发现本地存档','Saved game found'):tr('读取进度','Load game');
    document.getElementById('saveMenuNote').textContent=tr('存档保存在当前浏览器中。通关会自动保存；战斗进度读取后先暂停。','Your progress is stored in this browser. Progress saves automatically after each level; loaded battles start paused.');
    const detail=document.getElementById('saveMenuDetail');
    detail.textContent=intent==='new'?'重新开始会覆盖当前浏览器中的存档。':found.ok?`${Save.describe(found.record)}。保存于 ${new Date(found.record.savedAt).toLocaleString('zh-CN')}。${found.fromBackup?'主存档不可用，将恢复上一次备份。':''}${startup?'':'读取会回到保存时刻。'}`:found.reason;
    if(gameLocale==="en"){
      if(intent==="new")detail.textContent="Starting over will replace the save in this browser.";
      else if(found.ok){
        const s=found.record.state,level=Sim.homeCampaignLevel(s);
        const phase={prep:"Preparation",battle:"Battle (paused on load)",intermission:"Intermission",confrontation:"Confrontation",victory:"Victory",defeat:"Defeat"}[s.phase]||s.phase;
        detail.textContent=`Level ${level}${s.homeLevel?"/7":""} · ${phase} · ${s.gold} gold. Saved ${new Date(found.record.savedAt).toLocaleString("en-US")}. ${found.fromBackup?"Recovering the previous backup. ":""}${startup?"":"Loading returns to the saved moment."}`;
      }else detail.textContent="No readable save was found.";
    }
    document.getElementById('btnContinueSave').hidden=intent==='new'||!found.ok;
    document.getElementById('btnSaveMenuNew').textContent=intent==='new'?tr('确认重新开始','Confirm restart'):tr('重新开始','Start over');
    document.getElementById('btnContinueSave').textContent=tr('继续游戏','Continue');
    document.getElementById('btnSaveMenuCancel').hidden=startup;
    document.getElementById('btnSaveMenuCancel').textContent=saveReady?tr('返回游戏','Return to game'):tr('返回序章','Return to prologue');
  }
  document.getElementById('btnSaveGame').onclick=()=>saveProgress('手动保存',true);
  document.getElementById('btnLoadGame').onclick=()=>openSaveMenu();
  document.getElementById('btnSaveMenuCancel').onclick=()=>document.getElementById('saveMenu').classList.remove('open');
  document.getElementById('btnContinueSave').onclick=()=>{
    if(!saveMenuRecord)return;
    try{
      state=Save.restore(saveMenuRecord,Sim);if(Board)Board.clearSelection();saveReady=true;lastProgressKey=progressKey();nextAutosave=Date.now()+15000;
      mode='normal';selectedUnit=null;selectedFurnitureId=null;selectedChestId=null;selectedRoom=null;patrolDraft=[];patrolOwner=null;
      aimingBoulder=false;boulderAnchor=null;pendingLootUid=null;openDrawerSlot=null;raidExpanded=true;endingShown=false;spinReveal=null;spinAnimTimer=0;lastSpinResult=null;
      if(document.getElementById('assemblyModal').classList.contains('open'))closeAssemblyModal();
      keysDown.clear();for(const id of ['saveMenu','introOverlay','spinModal','intermissionModal','endingModal','confrontationModal','rulesModal'])document.getElementById(id).classList.remove('open');
      fitTacticalCamera();if(state.phase==="prep")focusChestLesson();syncUI();saveStatus.textContent='已读取存档';saveStatus.classList.remove('failed');
      showToast(state.phase==='battle'?'已读取进度，战斗已暂停，可先检查部署':'已读取进度');
    }catch{showToast('存档无法恢复，当前游戏未被覆盖',true);}
  };
  document.getElementById('btnSaveMenuNew').onclick=()=>{
    if(saveMenuMode!=='new'){openSaveMenu('new');return;}
    document.getElementById('saveMenu').classList.remove('open');introOverlay.classList.remove('open');saveReady=true;resetGame();
    lastProgressKey=progressKey();saveProgress('新游戏',true);
  };
  document.getElementById("btnReset").addEventListener("click",()=>openSaveMenu('new'));
  window.addEventListener('pagehide',()=>{if(saveReady&&!document.getElementById('saveMenu').classList.contains('open')&&state.phase!=='defeat')saveProgress('离开前自动保存');});
  function retryHomeCheckpoint(){
    if(state.homeLevel && state.homeCheckpoint){
      state=Sim.enableFlatMechanics(JSON.parse(JSON.stringify(state.homeCheckpoint)));
      if(Board)Board.clearSelection();
      mode="normal";selectedUnit=null;selectedFurnitureId=null;
      fitTacticalCamera();syncUI();saveProgress("重玩这一批");
    }
    else resetGame();
  }
  document.getElementById("btnBannerRestart").addEventListener("click",retryHomeCheckpoint);  for(const [id,payment] of [["btnRepair777Gold","gold"],["btnRepair777Stone","bricks"]]){
    document.getElementById(id).addEventListener("click",()=>{
      const result=Sim.repair777Machine(state,payment);
      showToast(result.ok?"摇奖机已修理完好":result.reason,!result.ok);
      if(result.ok)saveProgress("维修摇奖机");
      syncUI();
    });
  }


  const modal = document.getElementById("rulesModal");
  function openRulesModal() {
    const coreImg = document.getElementById("rulesCoreChart");
    if (coreImg) {
      const isEn = (globalThis.GameI18n?.lang || document.documentElement.lang || "").startsWith("en");
      coreImg.src = isEn ? "./assets/ui/howto-core-en.webp" : "./assets/ui/howto-core-zh.webp";
    }
    modal.classList.add("open");
  }
  document.getElementById("btnRules").addEventListener("click", openRulesModal);
  document.getElementById("btnHudHelp")?.addEventListener("click", openRulesModal);
  document.getElementById("btnCloseRules").addEventListener("click", () => modal.classList.remove("open"));
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("open"); });

  window.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    // If the speed dropdown still has focus after a cancelled or unchanged selection,
    // camera and pause keys belong to gameplay, not the native select.
    if(e.target?.id==="btnSpeed"&&(/^Arrow(Up|Down|Left|Right)$/.test(e.code)||e.code==="Space")){
      e.target.blur();e.preventDefault();
    }else if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) return;
    if(workerLab?.active){
      if(/^Arrow(Up|Down|Left|Right)$/.test(e.code)){keysDown.add(e.code);e.preventDefault();}
      else if(e.code==='Space'){e.preventDefault();if(!e.repeat)workerLab.togglePause();}
      else if(/^[1-9]$/.test(e.key)){e.preventDefault();if(!e.repeat)workerLab.command('board',Number(e.key));}
      return;
    }
    if(document.getElementById('gameMenu').open){if(e.code==='Escape'){e.preventDefault();document.getElementById('gameMenu').open=false;}return;}
    if(document.getElementById("startupLanguage").classList.contains("open")){
      const gate=document.getElementById("titleGate");
      if(gate&&!gate.hidden&&!gate.classList.contains("is-leaving")){
        if(!["Shift","Control","Alt","Meta"].includes(e.key)){e.preventDefault();dismissTitleGate();}
        return;
      }
      if(e.code==="Escape"&&titleEl("titleMain").hidden){e.preventDefault();showTitlePage("Main");}
      return;
    }
    if(document.getElementById('saveMenu').classList.contains('open')){if(e.code==='Escape'&&!document.getElementById('btnSaveMenuCancel').hidden)document.getElementById('btnSaveMenuCancel').click();return;}
    if (introOverlay.classList.contains("open")) {
      if (e.code === "Space" || e.code === "Escape") {
        e.preventDefault();
        closeIntro();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        jumpIntroAct(getIntroActIdx(introTime) + 1);
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        jumpIntroAct(getIntroActIdx(introTime) - 1);
      }
      return;
    }
    if(document.getElementById("stagePartChoiceModal").classList.contains("open")){
      if(["Escape","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)){keysDown.delete(e.code);e.preventDefault();}
      return;
    }
    if(document.getElementById("assemblyModal").classList.contains("open")){
      if(e.code==="Escape"){e.preventDefault();closeAssemblyModal();}
      return;
    }
    if (spinModal.classList.contains("open")) {
      if (e.code === "Space" || e.code === "Escape") {
        e.preventDefault();
        if (spinReveal && !spinReveal.locked.every(Boolean)) {
          skipSpinToStop();
        } else {
          closeSpinModal(false);
        }
      }
      return;
    }
    const modalOpen = modal.classList.contains("open") || intermModal.classList.contains("open") || confrontationModal.classList.contains("open") || endingModal.classList.contains("open");
    if(!modalOpen&&["prep","battle"].includes(state.phase)&&/^Arrow(Up|Down|Left|Right)$/.test(e.code)){
      keysDown.add(e.code);e.preventDefault();return;
    }
    if(Board&&state.homeLevel&&!modalOpen&&["prep","battle"].includes(state.phase)&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&/^(Digit|Numpad)[1-9]$/.test(e.code)&&/^[1-9]$/.test(e.key)){
      e.preventDefault();
      if(e.repeat)return;
      const n=Number(e.key),r=Board.request(state,n);
      if(r.ok)noteSpikeLessonKey(n);
      if(!r.quiet)showToast(r.reason,!r.ok);
      if(r.ok&&!r.quiet)saveProgress("机关拨杆操作");
      syncUI();return;
    }
    if (e.code === "Escape") {
      if(mode==="aim_direction"||mode==="command_attack"){directedAim=null;mode="normal";syncUI();return;}
      if (modal.classList.contains("open")) modal.classList.remove("open");
      else if (openDrawerSlot) { openDrawerSlot = null; syncSlotReels(); }
      else { wallDraft=null;repairDraft=null;if(selectedUnit?.kind==="mechanism_group"){Board.clearSelection();boardMouseMode=null;} inspectorPinned = false; selectedUnit = null; selectedFurnitureId = null; warehouseDraft=null; mode = "normal"; aimingBoulder = false; boulderAnchor = null; pendingLootUid = null; selectedChestId = null; syncUI(); }
    } else if (e.code === "Space" && !modalOpen) {
      e.preventDefault();
      if(!e.repeat)toggleTacticalPause();
    }
  });
  window.addEventListener("keyup", (e) => keysDown.delete(e.code));
  function cancelCameraDrag(){dragging=false;dragMoved=false;canvas.classList.remove("dragging");}
  function releaseCameraInput(){keysDown.clear();repairDraft=null;cancelCameraDrag();}
  // Browser/iframe focus loss can suppress keyup and mouseup events.
  window.addEventListener("blur",releaseCameraInput);
  window.addEventListener("pointercancel",releaseCameraInput);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)releaseCameraInput();});

  setupDPR(benchCanvas, 64, 76);
  setupDPR(leverCanvas, 260, 152);
  setupDPR(introCanvas, 732, 330);
  setupDPR(spinCloseupCanvas, 600, 192);
  setupDPR(document.getElementById("iconHead"), 32, 32);
  setupDPR(document.getElementById("iconBody"), 32, 32);
  setupDPR(document.getElementById("iconLeg"), 32, 32);
  setupDPR(raidCanvas, 1120, 320);
  setupDPR(endingCanvas, 640, 220);
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => resizeWorldCanvas()).observe(canvasWrap);
  }
  window.addEventListener("resize", resizeWorldCanvas);
  resizeWorldCanvas();
  fitTacticalCamera();
  syncUI();
  const startupLanguage=document.getElementById("startupLanguage");
  const titleEl=id=>document.getElementById(id);
  function showTitlePage(page){
    for(const name of ["Main","Settings","Language","Confirm"])titleEl("title"+name).hidden=name!==page;
    if(page==="Main")refreshTitleMenu();
    if(page==="Settings")refreshTitleAudio();
  }
  function refreshTitleAudio(){
    for(const [id,getter] of [["Music","getMusicVolume"],["Sfx","getSfxVolume"]]){
      const value=Math.round((Sfx[getter]?.()??0)*100);
      titleEl("title"+id+"Volume").value=value;
      titleEl("title"+id+"Value").textContent=value+"%";
    }
    const muted=!!Sfx.isMuted?.();
    titleEl("btnTitleMute").textContent=muted?tr("取消静音","Unmute"):tr("静音","Mute");
    const quickMute=titleEl("btnTitleQuickMute");
    if(quickMute){
      quickMute.classList.toggle("is-muted",muted);
      quickMute.setAttribute("aria-pressed",String(muted));
      quickMute.setAttribute("aria-label",muted?tr("取消静音","Unmute"):tr("静音","Mute"));
      quickMute.title=muted?tr("取消静音","Unmute"):tr("静音","Mute");
      const wave=quickMute.querySelector(".mute-wave"),slash=quickMute.querySelector(".mute-slash");
      if(wave)wave.hidden=muted;
      if(slash)slash.hidden=!muted;
    }
  }
  function refreshTitleMenu(){
    const found=readProgress();
    const hasSave=!!found.ok;
    titleEl("startupLanguageTitle").replaceChildren();
    const heading=titleEl("startupLanguageTitle");
    heading.append(tr("深渊","ABYSS")+" ");
    const suffix=document.createElement("span");suffix.textContent=tr("拼装者","ASSEMBLER");heading.append(suffix);
    const labels={
      btnTitleStartLabel:hasSave?["开始新游戏","New Game"]:["开始游戏","Start Game"],
      btnTitleContinueLabel:["继续游戏","Continue"],
      btnTitleSettingsLabel:["设置","Settings"],
      btnTitleLanguageLabel:["中文","EN"],
      titleSettingsHeading:["设置","Settings"],titleMusicLabel:["背景音乐","Music"],titleSfxLabel:["音效","Sound Effects"],
      titleLanguageHeading:["语言","Language"],btnTitleSettingsBack:["返回","Back"],btnTitleLanguageBack:["返回","Back"],titleConfirmHeading:["开始新游戏？","Start a new game?"],
      titleConfirmCopy:["新游戏将覆盖之前的存档。","Starting a new game will replace your existing save."],
      btnTitleConfirm:["开始新游戏","Start New Game"],btnTitleCancel:["取消","Cancel"]
    };
    for(const [id,pair] of Object.entries(labels)){
      const el=titleEl(id);
      if(el)el.textContent=tr(...pair);
    }
    titleEl("titleMain").classList.toggle("has-save",hasSave);
    titleEl("btnTitleStart").classList.toggle("primary",!hasSave);
    titleEl("btnTitleContinue").classList.toggle("primary",hasSave);
    titleEl("btnLanguageEn").classList.toggle("preferred",gameLocale==="en");
    titleEl("btnLanguageZh").classList.toggle("preferred",gameLocale==="zh");
    titleEl("btnLanguageEn").setAttribute("aria-pressed",String(gameLocale==="en"));
    titleEl("btnLanguageZh").setAttribute("aria-pressed",String(gameLocale==="zh"));
    titleEl("btnTitleContinue").disabled=!hasSave;
    const badge=titleEl("titleContinueBadge");
    if(badge){
      badge.textContent=hasSave
        ? tr("第 "+Sim.homeCampaignLevel(found.record.state)+" 关","Level "+Sim.homeCampaignLevel(found.record.state))
        : "";
    }
    titleEl("titleSaveInfo").textContent=hasSave
      ? ""
      : found.empty?tr("暂无本地存档","No local save yet"):tr("没有可读取的存档","No readable save");
    refreshTitleAudio();
  }
  const titleGate=titleEl("titleGate");
  let titleGateReady=false,titleGateDismissed=false,titleGateRetry=false;
  let lastHeroWarmKey="",lastHeroWarmAt=-Infinity,lastRecruitWarmKey="";
  // Predict only the next stage using the same progression fields as victory.
  // Current guild reports can change the cast; refresh the prediction during
  // the battle, without spawning units or modifying campaign state.
  function nextRecruitDraft(s){
    if(!s||!["prep","battle","intermission"].includes(s.phase))return null;
    if(s.phase==="intermission")return {...s};
    if(s.homeLevel){
      const level=Sim.homeCampaignLevel(s);if(level>=7)return null;
      const next=level+1;
      return {...s,wave:next<=3?1:next<=5?2:3,homeEncounter:next<=3?next:3,stageEncounter:next<=3?undefined:next<=5?next-3:next-5};
    }
    if(s.wave>=s.maxWaves)return null;
    return {...s,wave:s.wave+1};
  }
  function warmNextRecruitment(s,priority=false){
    const draft=nextRecruitDraft(s);if(!draft)return Promise.resolve([]);
    return window.IntermissionCinema?.warmRecruitment?.(Sim.previewGuildRecruitment(draft),{priority})||Promise.resolve([]);
  }
  function hideTitleGateNow(){
    if(!titleGate||titleGateDismissed)return;
    titleGateDismissed=true;
    titleGate.classList.remove("is-leaving");
    titleGate.hidden=true;
  }
  function dismissTitleGate(){
    if(!titleGate||titleGateDismissed)return;
    if(!titleGateReady){if(titleGateRetry)location.reload();return;}
    titleGateDismissed=true;
    window.getSelection?.()?.removeAllRanges?.();
    Sfx.syncMusic?.("title",false);
    Sfx.unlock?.();
    const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if(reduced){titleGate.hidden=true;return;}
    titleGate.classList.add("is-leaving");
    setTimeout(()=>{titleGate.hidden=true;},350);
  }
  if(titleGate){
    const gatePrompt=titleEl("titleGatePrompt");
    const gateSub=titleEl("titleGateSub");
    const gateProgress=titleEl("titleGateProgress");
    const gateFill=titleEl("titleGateFill");
    const gateStatus=titleEl("titleGateStatus");
    let doneCount=0,ownerReady=false,gateTimedOut=false,assetsReady=false,assetResult=null;
    const setGatePct=pct=>{
      const v=Math.max(0,Math.min(100,pct))+"%";
      if(gateFill)gateFill.style.width=v;
      titleGate.style.setProperty("--gate-pct",v);
    };
    const markGateReady=()=>{
      if(titleGateReady||!ownerReady||!assetsReady||(!gateTimedOut&&doneCount<3))return;
      if(titleGateRetry){
        titleGateRetry=false;
        if(gatePrompt)gatePrompt.textContent=gameLocale==='zh'?'点击任意位置或按任意键进入':'Click anywhere or press any key to enter';
        if(gateSub)gateSub.textContent=gameLocale==='zh'?'人物资源已就绪':'Character assets ready';
      }
      titleGateReady=true;
      titleGate.classList.remove("is-error");
      titleGate.classList.add("is-ready");
      if(gateSub)gateSub.textContent=assetResult?.skipped?tr('人物资源已就绪','Character assets ready'):assetResult?.persistent?tr('游戏素材已缓存','Game assets cached'):tr('游戏素材已下载','Game assets downloaded');
      setGatePct(100);
      if(gateProgress)gateProgress.hidden=true;
      if(gatePrompt)gatePrompt.hidden=false;
      if(gateSub)gateSub.hidden=false;
    };
    const advanceGate=()=>{
      doneCount++;
      markGateReady();
    };
    const showDownloadProgress=p=>{
      const pct=p.total?Math.floor(p.bytes/p.total*100):0;
      setGatePct(pct);
      const mb=n=>(n/1048576).toFixed(1);
      if(gateStatus)gateStatus.textContent=tr('加载中','Loading')+' · '+pct+'% · '+mb(p.bytes)+' / '+mb(p.total)+' MB';
    };
    if(gateStatus&&!window.AbyssAssetBootResult)gateStatus.textContent=tr('正在准备下载…','Preparing download…');
    Promise.resolve().then(()=>window.AbyssAssetBootResult||window.AbyssAssetPreload?.download({onProgress:showDownloadProgress})||Promise.reject(Error('Asset loader missing'))).then(result=>{
      assetResult=result;assetsReady=true;
      setGatePct(100);
      if(gateStatus)gateStatus.textContent=tr('正在准备游戏…','Preparing game…');
      markGateReady();
      if(gateTimedOut&&!ownerReady)showAssetRetry();
    }).catch(error=>{
      console.warn('Startup asset download failed',error);titleGateRetry=true;
      titleGate.classList.add("is-error");
      if(gateStatus)gateStatus.textContent=tr('部分素材下载失败','Some assets failed to download');
      if(gatePrompt){gatePrompt.hidden=false;gatePrompt.textContent=tr('点击重试下载','Click to retry download');}
      if(gateSub){gateSub.hidden=false;gateSub.textContent=tr('已缓存的素材无需重新下载','Cached assets will be reused');}
    });
    const coverImg=document.querySelector("#startupLanguage .title-art-img");
    if(!coverImg||(coverImg.complete&&coverImg.naturalWidth>0)){
      advanceGate();
    }else{
      const onImgDone=()=>{coverImg.removeEventListener("load",onImgDone);coverImg.removeEventListener("error",onImgDone);advanceGate();};
      coverImg.addEventListener("load",onImgDone);
      coverImg.addEventListener("error",onImgDone);
    }
    const audioWait=Sfx.preloadTrack?Sfx.preloadTrack("title"):Promise.resolve(true);
    Promise.resolve(audioWait).then(advanceGate,advanceGate);
    const cr=window.CharacterRuntime;
    const saved=readProgress();
    const cast=[...(state.heroes||[]),...(saved.ok?saved.record.state.heroes||[]:[])];
    // Download/decode the current cast and the next recruitment film before
    // leaving the startup gate; continue queued warming after the time limit.
    const recruitSource=saved.ok?saved.record.state:state;
    Promise.all([cr?.ready?.(),cr?.warmHeroes?.(cast),warmNextRecruitment(recruitSource,true),window.IntermissionCinema?.ready]).then(advanceGate,advanceGate);
    if(saved.ok)warmNextRecruitment(state);
    // Optional decoding may time out; the complete asset download may not.
    const showAssetRetry=()=>{
      if(titleGateReady||titleGateRetry||!assetsReady)return;
      titleGateRetry=true;
      titleGate.classList.add("is-error");
      if(gatePrompt){gatePrompt.hidden=false;gatePrompt.textContent=gameLocale==='zh'?'人物资源尚未就绪，点击重试加载':'Character assets not ready. Click to retry loading.';}
      if(gateSub){gateSub.hidden=false;gateSub.textContent=gameLocale==='zh'?'也可继续等待资源下载':'Or continue waiting for the download.';}
    };
    Promise.resolve(cr?.ownerReady?.()).then(ok=>{
      ownerReady=Boolean(ok);
      if(ownerReady&&(gateTimedOut||doneCount>=3))markGateReady();
      else if(!ownerReady)showAssetRetry();
    },showAssetRetry);
    setTimeout(()=>{gateTimedOut=true;if(ownerReady)markGateReady();else showAssetRetry();},15000);
    titleGate.addEventListener("pointerdown",e=>{e.preventDefault();dismissTitleGate();});
    titleGate.addEventListener("click",()=>dismissTitleGate());
  }
  function beginTitleGame(){
    hideTitleGateNow();
    keysDown.clear();introTime=0;introAutoAdvance=true;
    startupLanguage.classList.remove("open");
    introOverlay.classList.add("open");
  }
  selectGameLanguage(gameLocale);
  refreshTitleMenu();
  delete document.documentElement.dataset.titleLocalePending;
  titleEl("btnTitleStart").onclick=()=>readProgress().ok?showTitlePage("Confirm"):beginTitleGame();
  titleEl("btnTitleConfirm").onclick=beginTitleGame;
  titleEl("btnTitleCancel").onclick=()=>showTitlePage("Main");
  titleEl("btnTitleContinue").onclick=()=>{
    hideTitleGateNow();
    const found=readProgress();if(!found.ok){refreshTitleMenu();return;}
    saveMenuRecord=found.record;
    titleEl("btnContinueSave").click();
    if(saveReady)startupLanguage.classList.remove("open");
  };
  titleEl("btnTitleSettings").onclick=()=>showTitlePage("Settings");
  titleEl("btnTitleLanguage").onclick=()=>showTitlePage("Language");
  titleEl("btnTitleSettingsBack").onclick=()=>showTitlePage("Main");
  titleEl("btnTitleLanguageBack").onclick=()=>showTitlePage("Main");
  for(const [id,locale] of [["btnLanguageEn","en"],["btnLanguageZh","zh"]]){
    titleEl(id).onclick=()=>{selectGameLanguage(locale);refreshTitleMenu();showTitlePage("Main");};
  }
  titleEl("btnGameLanguage").onclick=()=>{
    selectGameLanguage(gameLocale==="en"?"zh":"en");
    refreshTitleMenu();
    syncUI();
    window.GameI18n?.flush();
  };
  for(const [id,base] of [["Music","musicVolume"],["Sfx","sfxVolume"]]){
    titleEl("title"+id+"Volume").oninput=event=>{
      const slider=titleEl(base);slider.value=event.currentTarget.value;
      slider.dispatchEvent(new Event("input",{bubbles:true}));refreshTitleAudio();
    };
  }
  titleEl("btnTitleMute").onclick=()=>{titleEl("btnSound").click();refreshTitleAudio();};
  titleEl("btnTitleQuickMute").onclick=()=>{titleEl("btnSound").click();refreshTitleAudio();};
  {
    const confirmIds=new Set(["btnTitleStart","btnTitleContinue","btnTitleConfirm"]);
    const isGateVisible=()=>{const g=titleEl("titleGate");return !!(g&&!g.hidden);};
    let lastHoverBtn=null,lastClickAt=-1000;
    const playTitleHover=btn=>{
      if(!btn||btn.disabled||isGateVisible()||!startupLanguage.classList.contains("open"))return;
      if(btn===lastHoverBtn)return;
      lastHoverBtn=btn;
      if(performance.now()-lastClickAt<180)return;
      Sfx.menuHover?.();
    };
    startupLanguage.addEventListener("pointerover",event=>{
      const btn=event.target?.closest?.("button");
      if(btn&&startupLanguage.contains(btn))playTitleHover(btn);
    });
    startupLanguage.addEventListener("pointerout",event=>{
      if(lastHoverBtn&&!lastHoverBtn.contains(event.relatedTarget))lastHoverBtn=null;
    });
    startupLanguage.addEventListener("focusin",event=>{
      const btn=event.target?.closest?.("button");
      if(btn&&btn.matches(":focus-visible")&&startupLanguage.contains(btn))playTitleHover(btn);
    });
    startupLanguage.addEventListener("click",event=>{
      const btn=event.target?.closest?.("button");
      if(!btn||btn.disabled||isGateVisible()||!startupLanguage.contains(btn))return;
      lastClickAt=performance.now();
      lastHoverBtn=null;
      if(confirmIds.has(btn.id))Sfx.menuConfirm?.();
      else Sfx.menuClick?.();
    },true);
  }

  let uiTimer = 0;
  let lastFrameFault="";
  let frameStage="update";
  function reportFrameFault(error,stage){
      const message=String(error?.stack||error),key=stage+": "+String(error?.message||error);
      if(["prep","battle"].includes(state.phase))state.paused=true;
      if(lastFrameFault!==key){
        lastFrameFault=key;console.error("Abyss frame failure",error);
        window.__abyssFrameFault={message,stage,time:state.time,phase:state.phase,carrier:state.machineCarrierId,heroes:state.heroes.map(h=>({id:h.id,cls:h.cls,x:h.x,y:h.y,retreating:h.retreating,action:h.actionLabel,stunned:h.stunned,route:h.homeRoute?.length}))};
        try{syncUI();}catch(uiError){console.error(uiError);}
      }
      let notice=document.getElementById("runtimeFaultNotice");
      if(!notice){notice=document.createElement("div");notice.id="runtimeFaultNotice";notice.style.cssText="position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#38252a;color:#ffe2d5;padding:10px 14px;border:1px solid #a45d5a;border-radius:6px;max-width:85vw";document.body.append(notice);}
      notice.textContent="游戏运行异常，已保护性暂停："+key+"（可按 F12 查看控制台）";
  }
  function frame(now){
    requestAnimationFrame(frame);
    let failed=false;
    frameStage="update";
    try{workerLab?.frame(now);frameTick(now);}catch(error){failed=true;reportFrameFault(error,frameStage);}
    // A simulation/HUD/preview fault must not stop the tactical viewport.
    try{
      frameStage="map-render";
      ctx.setTransform(canvas.width/LOGICAL_W,0,0,canvas.height/LOGICAL_H,0,0);
      drawWorld();
    }catch(error){
      failed=true;
      reportFrameFault(error,frameStage);
      // Clear unbalanced save/clip state left behind by the failed painter.
      canvas.width=canvas.width;
      ctx.setTransform(canvas.width/LOGICAL_W,0,0,canvas.height/LOGICAL_H,0,0);
    }
    if(!failed&&lastFrameFault&&!state.paused){lastFrameFault="";document.getElementById("runtimeFaultNotice")?.remove();}
  }
  let lastInspectorUpdate=-Infinity,lastInspectorState=null,lastInspectorKey='';
  function frameTick(now) {
    const elapsed=Math.max(0,(now-lastNow)/1000),dt=Math.min(0.05,elapsed);
    lastNow = now;
    if(now-lastHeroWarmAt>=1000){
      lastHeroWarmAt=now;
      const cr=window.CharacterRuntime,cast=state.heroes||[];
      const key=cast.map(h=>cr?.actor(h)?.id||"").sort().join("|");
      if(key!==lastHeroWarmKey){lastHeroWarmKey=key;cr?.warmHeroes?.(cast);}
      const draft=nextRecruitDraft(state);
      if(draft){
        const recruitKey=JSON.stringify([state.phase==="intermission",Sim.homeCampaignLevel(draft),draft.infamy,draft.guildIntel?.reports,draft.raidSalvage]);
        if(recruitKey!==lastRecruitWarmKey){lastRecruitWarmKey=recruitKey;warmNextRecruitment(state);}
      }else lastRecruitWarmKey="";
    }
    const runningVisual=!state.paused||!["prep","battle"].includes(state.phase);
    if(runningVisual)animTime += dt;
    // Pure ambience uses elapsed display time, never speedMult. Bound resume
    // jumps after a background tab, without slowing effects during normal lag.
    const ambientDt=Math.min(.25,elapsed);
    if(runningVisual)waterAnimTime+=ambientDt;
    electricAnimTime+=ambientDt;
    if (introOverlay.classList.contains("open") && !startupLanguage.classList.contains("open")) {
      if (introAutoAdvance) {
        introTime += dt;
      } else {
        // Loop Act 3 animation continuously when selected manually; keep other acts alive at their end
        const curAct = getIntroActIdx(introTime);
        const curStart = INTRO_ACTS[curAct - 1].start;
        if (curAct === 3) {
          introTime = curStart + ((introTime - curStart + dt) % 4.8);
        } else {
          const nextBoundary = curAct < 4 ? INTRO_ACTS[curAct].start - 0.05 : curStart + 20;
          introTime = Math.min(nextBoundary, introTime + dt);
        }
      }
      drawIntroCutscene();
    }
    if (endingModal.classList.contains("open")) endingTime += dt;

    if (toastTimer > 0) {
      toastTimer = Math.max(0, toastTimer - dt);
      if (toastTimer === 0) toastEl.classList.remove("show");
    }
    if (spinAnimTimer > 0) {
      spinAnimTimer = Math.max(0, spinAnimTimer - dt);
      if (spinAnimTimer === 0) syncSlotReels();
    }
    if (spinReveal) {
      spinReveal.t += dt;
      const tickBucket = Math.floor(spinReveal.t / 0.13);
      if (tickBucket !== spinReveal.lastTick && !spinReveal.locked.every(Boolean)) {
        spinReveal.lastTick = tickBucket;
        if (!state.homeLevel && Sfx.reelTick) Sfx.reelTick();
      }
      let newlyLocked = false;
      for (let i = 0; i < 3; i++) {
        if (!spinReveal.locked[i] && spinReveal.t >= (spinReveal.lockTimes || SPIN_LOCK_TIMES)[i]) {
          spinReveal.locked[i] = true;
          newlyLocked = true;
          if (!state.homeLevel && Sfx.reelLock) Sfx.reelLock(i);
        }
      }
      if (newlyLocked) {
        if(spinReveal.locked.every(Boolean))playSpinResultSound();
        syncSpinModalUI();
      }
      if (spinReveal.t >= spinReveal.dur && !spinModal.classList.contains("open")) {
        finishSpinRevealNow(false);
      }
    }

    if (zoomAnim) {
      const { lx, ly, target } = zoomAnim;
      const before = logicalToWorld(lx, ly);
      const alpha = 1 - Math.exp(-Math.min(0.05, elapsed) * 20);
      const nextZ = cam.zoom + (target - cam.zoom) * alpha;
      if (Math.abs(target - nextZ) <= 0.0015) {
        cam.zoom = target;
        zoomAnim = null;
      } else {
        cam.zoom = nextZ;
      }
      cam.x = before.wx - (lx - LOGICAL_W * 0.5) / cam.zoom;
      cam.y = before.wy - (ly - LOGICAL_H * 0.5) / cam.zoom;
      clampCamera();
      syncCamHint();
    }
    const panSpd = (540 / cam.zoom) * dt;
    if (keysDown.has("ArrowUp"))    { cam.y -= panSpd; clampCamera(); }
    if (keysDown.has("ArrowDown"))  { cam.y += panSpd; clampCamera(); }
    if (keysDown.has("ArrowLeft"))  { cam.x -= panSpd; clampCamera(); }
    if (keysDown.has("ArrowRight")) { cam.x += panSpd; clampCamera(); }

    const prevPhase = state.phase;
    const prevPaused = state.paused;
    const prevRaidStatus = state.raid ? state.raid.status : null;
    if(!startupLanguage.classList.contains('open')&&!document.getElementById('saveMenu').classList.contains('open')&&!stagePartChoiceDue()){
      frameStage="simulation";
      if(trapTestMode&&!workerLab?.active)window.TrapTestMode.refill(state);
      state._cachedSalvageLessonEnabled=!trapTestMode&&!state.labId&&!state.tacticsLab&&!state.toyPreview;
      const priorSalvage=state.homeSalvageLessonPending;
      if(!workerLab?.active)Sim.step(state, dt);
      if(state.phase==="battle"&&state.homeSalvageLessonPending&&!priorSalvage){
        // Optional lesson: no forced pause or camera jump.
        syncUI();
      }
      if(trapTestMode)window.TrapTestSession?.autosave();
      frameStage="mechanism-control";
      if(Board&&!state.paused&&!workerLab?.active)Board.step(state,dt*(state.speedMult||1));
      frameStage="update";
      if(state.controlNotice){showToast(state.controlNotice,true);delete state.controlNotice;}
    }
    if (Sfx.syncMusic) {
      const endingKind = state.phase === "victory" && endingModal.classList.contains("open")
        ? (isEvilCampaignVictory(state) ? "evil_campaign_victory" : Sim.getEndingSummary(state).kind) : null;
      Sfx.syncMusic(startupLanguage.classList.contains("open")?(titleGateDismissed?"title":"loading"):state.phase, state.paused, endingKind);
    }
    if(state.homeSpinResult){const result=state.homeSpinResult;state.homeSpinResult=null;if(result.approachOnly){if(result.ok&&["prep","battle"].includes(state.phase))openHomeSpinModal();else if(!result.ok)showToast(result.reason,true);}else presentSpinResult(result);}
    if(Sfx.setSlotRolling)Sfx.setSlotRolling(Boolean(state.homeLevel && (
      (state.homeSpinJob?.phase === "operating" && !state.paused && !document.getElementById("saveMenu").classList.contains("open")) ||
      (spinReveal && !spinReveal.locked.every(Boolean))
    )));
    if(saveReady&&!document.getElementById('saveMenu').classList.contains('open')){
      const key=progressKey();
      if(key!==lastProgressKey){lastProgressKey=key;if(state.phase!=='defeat')saveProgress(state.phase==='intermission'||state.phase==='victory'?'通关自动保存':'阶段自动保存');}
      else if(state._cachedControlSavePending&&!state.controlJob&&!state.controlQueue?.length){delete state._cachedControlSavePending;saveProgress('机关拨杆操作');}
      else if(Date.now()>=nextAutosave&&['prep','intermission'].includes(state.phase))saveProgress('定期自动保存');
    }

    if(state._cachedSalvageDepositCount>0){
      const count=state._cachedSalvageDepositCount;delete state._cachedSalvageDepositCount;
      showToast(tr("📦 已入库 "+count+" 件携带物","📦 Stored "+count+" carried item"+(count===1?"":"s")));
    }
    if (state.sfxEvents && state.sfxEvents.length > 0) {
      // Existing simulation events are batched below to prevent overlapping voices.
      const seen = new Set();
      for (const ev of state.sfxEvents) {
        if (!seen.has(ev) && Sfx[ev]) {
          seen.add(ev);
          Sfx[ev]();
        }
      }
      state.sfxEvents.length = 0;
    }

    // The HUD cadence uses capped simulation time. Keep this financial control
    // current on each visible frame without rebuilding the rest of the dispatch UI.
    if(state.phase==="intermission"&&intermView==="dispatch")syncIntermissionRepairAll();

    uiTimer += dt;
    const raidChanged = (state.raid ? state.raid.status : null) !== prevRaidStatus;
    const activeDrag = dragging && dragMoved;
    const activeZoom = performance.now() - lastWheelZoomAt < 200;
    if ((!activeDrag && !activeZoom && uiTimer >= 0.22) || prevPhase !== state.phase || prevPaused !== state.paused || raidChanged) {
      uiTimer = 0;
      // Automatic safety pauses (treasury theft, boss danger, story choices)
      // must refresh the HUD once, even though the battle phase has not changed.
      if(!state.paused||prevPhase!==state.phase||prevPaused!==state.paused||
         state.phase==="intermission"||state.phase==="prep")syncUI();
    }

    frameStage="inspector";
    // DOM measurements and static readouts do not need display-frame cadence.
    // A selection, mode or phase change still refreshes immediately.
    const inspectorKey=[selectedUnit?.kind,selectedUnit?.id,botTab,mode,state.phase,state.paused,window.GameI18n?.locale].join('|');
    if(!activeDrag&&!activeZoom&&(lastInspectorState!==state||lastInspectorKey!==inspectorKey||now-lastInspectorUpdate>=180)){
    lastInspectorState=state;lastInspectorKey=inspectorKey;lastInspectorUpdate=now;
    const actionUnit=state.homeLevel && selectedUnit && selectedUnit.kind==="monster" && state.monsters.find(m=>m.id===selectedUnit.id && m.bodyHp>0);
    unitActions.classList.toggle("show",Boolean(actionUnit) && botTab==="inspect");
    gargoyleButton.style.display=actionUnit?.bodyId==="crossbow"?"":"none";
    if(actionUnit?.bodyId==="crossbow"){
      gargoyleButton.textContent=actionUnit.gargoyleTactic==="cover"?"🎯收回石翼 · 开弩":"🛡石翼护线 · 收弩";
      gargoyleButton.disabled=state.phase!=="prep"&&!(state.phase==="battle"&&state.paused);
    }
    if(actionUnit) {
      const activeStrategy=actionUnit.strategy==="hold"?"guard":actionUnit.strategy||"guard";
      for(const [key,btn]of Object.entries(strategyButtons)){btn.classList.toggle("active-mode",key==="patrol"&&mode==="command_patrol" || activeStrategy===key);btn.disabled=!["prep","battle"].includes(state.phase);}
      strategyHelp.textContent=mode==="command_patrol"?(patrolDraft.length?"② 点击终点 · 再点设置巡逻取消":"① 点击巡逻起点 · 再点设置巡逻取消"):`${actionUnit.strategy==="engage"?"主动迎敌：发现敌人或听到战斗声后接近，无目标时归位":actionUnit.strategy==="free"?"指定攻击目标":actionUnit.strategy==="patrol"?"巡逻：沿路线接敌，战后回线":"原地驻守：不主动离位"} · 右键地面可重新部署`;
      const repair=Sim.getHomeMonsterRepairQuote(state,actionUnit);
      localRepair.style.display=state.phase==="prep"&&repair.damaged?"":"none";
      localRepair.textContent=monsterRepairLabel(repair);localRepair.disabled=!repair.ok;localRepair.title=repair.reason||"修满各部件耐久";
      const all=Sim.getHomeAllMonsterRepairQuote(state);
      localRepairAll.style.display=state.phase==="prep"&&!actionUnit.nativeKind&&all.count?"":"none";
      syncRepairAllButton(localRepairAll,all);

      // The command panel has a fixed place in the right inspector.
      unitActions.style.left="";
      unitActions.style.top="";
    }
    compactInspector.frame(actionUnit,botTab);
    renderInspectionPortrait();
    }
    renderBenchPreview();
    window.GolemAssemblyPreview.draw(animTime);
    window.GolemAssemblyDrag.draw(animTime);
    if (spinModal.classList.contains("open")) drawSpinCloseup();
    if (state.phase === "intermission") drawRaidCanvas();
    if (endingModal.classList.contains("open")) drawEndingCanvas();
  }
  function installTrapTestMode(){
    const test=window.TrapTestMode;
    const bar=document.createElement('section');bar.id='trapTestToolbar';
    bar.style.cssText='position:sticky;top:0;z-index:10;padding:10px 14px;background:#302538;border-bottom:2px solid #ccad70;display:flex;align-items:center;gap:9px;flex-wrap:wrap;color:#fff0d6';
    bar.innerHTML='<strong>陷阱自由测试</strong><label>关卡 <select id="trapTestLevel" aria-label="测试关卡">'+Array.from({length:7},(_,i)=>'<option value="'+(i+1)+'">第 '+(i+1)+' 关</option>').join('')+'</select></label>'+
      '<label>路线 <select id="trapTestRoute" aria-label="测试路线"><option value="0">善人线 · 无恶名</option><option value="2">恶人线 · 恶名2</option><option value="5">恶人线 · 恶名5</option><option value="8">王国军 · 恶名8</option></select></label>'+
      '<button type="button" id="trapTestLoad">载入关卡（清空布置）</button><button type="button" id="trapTestReplay">重试本次布防</button><button type="button" id="trapTestParts">领取全部部件</button><button type="button" id="trapTestSave">保存测试</button>'+
      '<small id="trapTestSaveStatus" role="status">自动保存</small><a href="./index.html" style="color:#ffe1a5">返回正式游戏</a>';
    bar.style.flex='0 0 auto';document.querySelector('.shell').prepend(bar);
    const level=bar.querySelector('#trapTestLevel'),route=bar.querySelector('#trapTestRoute');
    let snapshot=null,lastAutosave=0,allowAutosave=true;
    function persist(force=false){
      if(workerLabMode||!allowAutosave)return false;
      if(!force&&Date.now()-lastAutosave<2000)return;
      lastAutosave=Date.now();let result;
      try{result=test.save(window.localStorage,state,snapshot);}catch{result={ok:false,reason:'浏览器存储不可用'};}
      const status=bar.querySelector('#trapTestSaveStatus');
      status.textContent=result.ok?'已保存 '+new Date().toLocaleTimeString('zh-CN',{hour12:false}):result.reason||'保存失败';
      status.style.color=result.ok?'#bad2ad':'#ffb49b';return result.ok;
    }
    function show(next){
      state=Sim.retireCoronaSetBonuses(Sim.retirePoisonGasTrap(next));saveReady=false;mode='normal';selectedUnit=null;selectedChestId=null;selectedFurnitureId=null;selectedRoom=null;endingShown=false;
      level.value=String(Sim.homeCampaignLevel(state));
      const value=String(state.infamy||0);
      if(![...route.options].some(o=>o.value===value)){const option=document.createElement('option');option.value=value;option.textContent='恶名'+value+'（测试存档）';route.append(option);}
      route.value=value;
      if(Board)Board.clearSelection();
      startupLanguage.classList.remove('open');introOverlay.classList.remove('open');
      for(const modal of document.querySelectorAll('.modal.open,.modal-backdrop.open'))modal.classList.remove('open');
      document.getElementById('saveMenu').classList.remove('open');
      document.getElementById('endingModal')?.classList.remove('open');
      keysDown.clear();fitCameraOverview();syncUI();
    }
    function load(){snapshot=null;allowAutosave=true;show(test.create(level.value,route.value));persist(true);}
    bar.querySelector('#trapTestLoad').onclick=load;
    bar.querySelector('#trapTestReplay').onclick=()=>{
      if(!snapshot){showToast('先布置并开始迎敌，之后可恢复开战前的布防');return;}
      show(JSON.parse(snapshot));persist(true);showToast('已恢复开战前的魔偶、机关和敌人，可以调整后再次迎敌');
    };
    bar.querySelector('#trapTestParts').onclick=()=>{test.parts(state);syncUI();persist(true);showToast('每种头、身体、腿和翅膀各领取一件，可重复领取');};
    bar.querySelector('#trapTestSave').onclick=()=>{const ok=persist(true);showToast(ok?'测试布置已保存，刷新后会恢复':'测试布置保存失败',!ok);};
    const start=Sim.startBattle;
    Sim.startBattle=function(s,...args){
      let before=null;
      if(s.trapTestMode&&s.phase==='prep'){
        const {homeCheckpoint,...copy}=s;before=JSON.stringify(copy);
      }
      const result=start.call(this,s,...args);
      if(before&&result?.ok!==false&&['battle','confrontation'].includes(s.phase)){snapshot=before;persist(true);}
      return result;
    };
    window.TrapTestSession={load,save:()=>persist(true),autosave:()=>persist(false),get state(){return state;},get hasSnapshot(){return snapshot!==null;}};
    window.addEventListener('pagehide',()=>persist(true));
    document.addEventListener('visibilitychange',()=>{if(document.hidden)persist(true);});
    let restored;try{restored=workerLabMode?{ok:false,empty:true}:test.restore(window.localStorage);}catch{restored={ok:false};}
    if(restored.ok){
      snapshot=restored.snapshot;show(restored.state);bar.querySelector('#trapTestSaveStatus').textContent='已恢复上次测试';lastAutosave=Date.now();
    }else if(restored.reason&&!restored.empty){
      // Never silently overwrite an unreadable existing experiment on boot.
      allowAutosave=false;show(test.create(level.value,route.value));
      bar.querySelector('#trapTestSaveStatus').textContent='测试存档读取失败，尚未覆盖；载入关卡可开始新测试';
    }else load();
    if(workerLabMode){
      const files=['battle-state-delta-20261201.js','battle-pose-buffer-20261201.js','battle-worker-client-20261201.js'];
      const loadScript=name=>new Promise((resolve,reject)=>{const el=document.createElement('script');el.src='../experiments/'+name;el.onload=resolve;el.onerror=()=>reject(Error(name));document.head.append(el);});
      files.reduce((p,n)=>p.then(()=>loadScript(n)),Promise.resolve()).then(()=>{
        workerLab=window.installWorkerBattleLab({bar,state:()=>state,onStart:()=>{mode='normal';selectedUnit=null;keysDown.clear();Board?.clearSelection();},
          notice:n=>showToast(n,true),onRefresh:()=>syncUI(),onStop:next=>{state=next;saveReady=false;syncUI();},strategy:key=>{if(selectedUnit?.kind==='monster')workerLab.command('monster',selectedUnit.id,key);}});
        window.WorkerBattleLab=workerLab;
        bar.querySelector('#trapTestSaveStatus').textContent='Worker 实验，不写存档';
        for(const event of ['click','change','pointerdown','mousedown','contextmenu']){
          document.addEventListener(event,e=>{
            if(!workerLab.active||workerLab.panel.contains(e.target)||canvas.contains(e.target))return;
            if(e.target.closest?.('#btnSpeed,#btnPlayPause,#btnPrepPause,.cam-controls'))return;
            e.preventDefault();e.stopImmediatePropagation();
          },true);
        }
      }).catch(e=>{bar.querySelector('#trapTestSaveStatus').textContent='Worker 实验加载失败：'+e.message;});
    }
  }
  if(raidTestMode){
    const params=new URLSearchParams(location.search);
    const n=Math.max(1,Math.min(6,Math.floor(Number(params.get('stage'))||1)));
    const presets={progressive:'逐步升级目标',peaceful:'善人 · 无劫掠',caravan:'持续劫掠商队',treasury:'持续劫掠金库',manual:'手动配置'};
    const explicit=params.get('history');
    const preset=Object.hasOwn(presets,explicit)?explicit:(!explicit&&['infamy',...Sim.RAID_TARGETS.map(t=>t.id)].some(k=>params.has(k))?'manual':'progressive');
    const initial=window.RaidTestMode.history(Sim,n,preset,{infamy:params.get('infamy'),wins:Object.fromEntries(Sim.RAID_TARGETS.map(t=>[t.id,params.get(t.id)]))});
    state=window.RaidTestMode.create(Sim,n,initial.infamy,initial.wins);saveReady=false;
    dispatchTutorialAcknowledged=true;hideTitleGateNow();
    startupLanguage.classList.remove('open');introOverlay.classList.remove('open');
    document.getElementById('saveMenu').classList.remove('open');
    const bar=document.createElement('div');bar.id='raidTestToolbar';bar.style.cssText='display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap;padding:5px 10px;background:#211b2b;color:#f3dfbc;border:1px solid #806d83;font-size:13px;flex:0 0 auto';
    bar.innerHTML='<b>劫掠测试 · 不保存</b><label>已通关 <select id="raidTestStage">'+Array.from({length:6},(_,i)=>'<option value="'+(i+1)+'">第 '+(i+1)+' 关</option>').join('')+'</select></label><label>历史 <select id="raidTestHistory">'+Object.entries(presets).map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')+'</select></label><label>恶名 <input id="raidTestInfamy" type="number" min="0" max="20" style="width:45px"></label>'+Sim.RAID_TARGETS.map((t,i)=>'<label>'+['商队','货栈','金库'][i]+' <input aria-label="'+t.name+'历史成功次数" id="raidTestWin-'+t.id+'" type="number" min="0" style="width:40px"><small id="raidTestGuard-'+t.id+'"></small></label>').join('')+'<button id="raidTestLoad" type="button">载入 / 重试</button><span>'+Sim.getControlledCount(state)+'/'+state.controlCap+' 只</span><a href="./index.html" style="color:#ffe1a5">正式游戏</a>';
    const card=intermModal.querySelector('.intermission-card');card.insertBefore(bar,card.firstChild);
    const stageInput=bar.querySelector('#raidTestStage'),historyInput=bar.querySelector('#raidTestHistory'),infamyInput=bar.querySelector('#raidTestInfamy');
    const winInput=id=>bar.querySelector('#raidTestWin-'+id);
    stageInput.value=String(n);historyInput.value=preset;
    let shown=initial;
    function updateRaidTestHistory(fromInitial=false){
      const manual=historyInput.value==='manual';
      shown=fromInitial?initial:window.RaidTestMode.history(Sim,stageInput.value,historyInput.value,{infamy:infamyInput.value,wins:Object.fromEntries(Sim.RAID_TARGETS.map(t=>[t.id,winInput(t.id).value]))});
      infamyInput.value=String(shown.infamy);infamyInput.disabled=!manual;
      for(const t of Sim.RAID_TARGETS){
        const input=winInput(t.id);input.value=String(shown.wins[t.id]);input.disabled=!manual;
        input.max=String(shown.stage-1-Sim.RAID_TARGETS.filter(other=>other.id!==t.id).reduce((a,other)=>a+shown.wins[other.id],0));
        bar.querySelector('#raidTestGuard-'+t.id).textContent='→'+shown.guardCounts[t.id]+'守军';
      }
    }
    updateRaidTestHistory(true);
    stageInput.onchange=()=>updateRaidTestHistory();
    historyInput.onchange=()=>updateRaidTestHistory();
    infamyInput.onchange=()=>updateRaidTestHistory();
    for(const t of Sim.RAID_TARGETS)winInput(t.id).onchange=()=>updateRaidTestHistory();
    bar.querySelector('#raidTestLoad').onclick=()=>{
      updateRaidTestHistory();const q=new URLSearchParams(location.search);
      q.set('test','raids');q.set('stage',String(shown.stage));q.set('history',historyInput.value);
      for(const k of ['infamy',...Sim.RAID_TARGETS.map(t=>t.id)])q.delete(k);
      if(historyInput.value==='manual'){q.set('infamy',String(shown.infamy));for(const t of Sim.RAID_TARGETS)q.set(t.id,String(shown.wins[t.id]));}
      location.search=q.toString();
    };
    const back=document.getElementById('btnNextStage');back.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();location.reload();},true);back.textContent='重试本关';
    fitTacticalCamera();syncUI();
    selectedRaidMonsterIds.clear();state.monsters.forEach(m=>selectedRaidMonsterIds.add(m.id));syncIntermission();
    window.RaidTestSession={get state(){return state;}};
  } else if(trapTestMode){
    installTrapTestMode();
  } else if(goodStoryPreview){
    state.wave=3;state.stageEncounter=2;state.stageEncounterTotal=2;state.infamy=0;state.heroes=[];state.phase="battle";state.paused=false;
    Sim.step(state,.05);
    if(new URLSearchParams(location.search).get("ending")==="1")Sim.confirmConfrontation(state);
    startupLanguage.classList.remove("open");introOverlay.classList.remove("open");document.getElementById("saveMenu").classList.remove("open");
    fitTacticalCamera();syncUI();
    const bar=document.createElement("div");bar.style.cssText="position:fixed;top:8px;left:8px;z-index:2147483647;display:flex;gap:8px;align-items:center;background:#211b2b;border:1px solid #806d83;padding:7px 10px;color:#f3dfbc;font-size:13px";
    bar.innerHTML='<span>善人线剧情预览 · 不影响存档</span><button type="button">重播</button>';document.body.append(bar);bar.querySelector("button").onclick=()=>location.reload();
  } else if(royalStoryPreview){
    // Real stage-7 simulation and the production dialogue; never use player saves.
    const params=new URLSearchParams(location.search),k=params.get("part")||"head";
    const samples={head:{headId:"gold_head"},body:{bodyId:"gold_body"},leg:{legId:"gold_leg"},wing:{wingId:"bat_wings"},full:{headId:"gold_head",bodyId:"gold_body",legId:"gold_leg"}};
    state.wave=3;state.stageEncounter=2;state.phase="intermission";state.infamy=8;
    state.raidSalvage=[{parts:samples[k]||samples.head,targetId:"treasury",value:500}];
    Sim.finishIntermission(state);state.homeChestLessonDone=true;
    if(!state.monsters.some(m=>m.bodyHp>0))state.monsters.push(Sim.createMonster("orc","ogre","brute_leg",state.bossX,state.bossY,"preview-defender",state.map));
    startupLanguage.classList.remove("open");introOverlay.classList.remove("open");document.getElementById("saveMenu").classList.remove("open");
    fitTacticalCamera();Sim.startBattle(state);syncUI();
    const bar=document.createElement("div");bar.style.cssText="position:fixed;top:8px;left:8px;z-index:2147483647;display:flex;gap:8px;align-items:center;background:#211b2b;border:1px solid #806d83;padding:7px 10px;border-radius:7px;color:#f3dfbc;font-size:13px";
    bar.innerHTML='<span>最终关剧情预览 · 不影响存档</span><button type="button" id="royalPreviewReplay">重播</button><a style="color:#e5bd81" href="../artifacts/golem-body-study/royal.html">返回魔偶检查台</a>';document.body.append(bar);document.getElementById("royalPreviewReplay").onclick=()=>location.reload();
  } else if(defeatPreview){
    state.phase="defeat";state.paused=true;
    state.infamy=defeatPreview==="defeat-owner-evil"?2:0;
    state.defeatKind=defeatPreview==="defeat-stolen"?"machine_stolen":defeatPreview==="defeat-destroyed"?"machine_destroyed":"owner_dead";
    startupLanguage.classList.remove("open");introOverlay.classList.remove("open");document.getElementById("saveMenu").classList.remove("open");
    fitTacticalCamera();syncUI();
    const bar=document.createElement("div");bar.style.cssText="position:fixed;top:8px;left:8px;z-index:2147483647;display:flex;gap:8px;align-items:center;background:#211b2b;border:1px solid #806d83;padding:7px 10px;border-radius:7px;color:#f3dfbc;font-size:13px";
    bar.innerHTML='<span>坏结局预览 · 不影响存档</span><button type="button">重播</button>';document.body.append(bar);bar.querySelector("button").onclick=()=>location.reload();
  }
  requestAnimationFrame(frame);
}());
