(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.DungeonSave=api;
}(typeof window!=='undefined'?window:this,function(){
  'use strict';
  const KEY='abyss777.progress.v1',BACKUP=KEY+'.backup',VERSION=1,CONTENT='estate5-magma';
  const phases=['prep','battle','intermission','confrontation','victory','defeat'];
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  function validState(s){
    if(!s||!phases.includes(s.phase)||!Number.isInteger(s.wave)||s.wave<1||s.wave>3||!finite(s.gold)||s.gold<0||!finite(s.bossHp)||!finite(s.bossX)||!finite(s.bossY))return false;
    const m=s.map;
    if(!m||![48,49].includes(m.cols)||![30,31].includes(m.rows)||!m.home||!Array.isArray(m.tiles)||m.tiles.length!==m.rows||m.tiles.some(row=>!Array.isArray(row)||row.length!==m.cols||row.some(c=>!c||typeof c.wall!=='boolean')))return false;
    for(const key of ['monsters','heroes','gates','chests','traps','lootBag','unlockedWings','unlockedTraps','pickups'])if(!Array.isArray(s[key]))return false;
    if(!s.inventory||!['heads','bodies','legs'].every(k=>Array.isArray(s.inventory[k]))||!s.bench)return false;
    for(const a of [...s.monsters,...s.heroes])if(!a||typeof a.id!=='string'||!finite(a.x)||!finite(a.y))return false;
    for(const a of s.monsters)if(typeof a.bodyId!=='string'||!finite(a.bodyHp)||!finite(a.legHp)||!finite(a.headHp))return false;
    if(!s.gates.some(g=>g&&g.frontDoor&&finite(g.hp))&&
       !(s.frontDoorDemolished===true&&s.frontDoor?.demolished===true&&s.frontDoor.closed===false&&s.frontDoor.hp===0))return false;
    return true;
  }
  function parse(text){
    try{const r=JSON.parse(text);return r&&r.version===VERSION&&r.content===CONTENT&&finite(r.savedAt)&&validState(r.state)?r:null;}catch{return null;}
  }
  function read(storage){
    try{
      const primary=storage.getItem(KEY),backup=storage.getItem(BACKUP),r=parse(primary);
      if(r)return {ok:true,record:r,fromBackup:false};
      const b=parse(backup);if(b)return {ok:true,record:b,fromBackup:true};
      return {ok:false,empty:!primary&&!backup,reason:primary||backup?'存档损坏或版本不兼容，未能读取':'还没有本地存档'};
    }catch{return {ok:false,reason:'浏览器未允许读取本地存档'};}
  }
  function write(storage,state,reason='手动保存',now=Date.now()){
    if(!state.homeLevel||!validState(state))return {ok:false,reason:'当前进度无法保存'};
    if(state.phase==='defeat')return {ok:false,reason:'战败不会覆盖存档，可读取之前的进度'};
    try{
      // Rebuild map caches after loading. Keep gameplay state, task paths and
      // the retry checkpoint; never serialize UI, DOM objects or functions.
      let saved=state;
      const snap=state._cachedToyPreview;
      if(state.toyPreview&&snap){
        saved={...state,toyPreview:false,bossX:snap.bossX,bossY:snap.bossY,bossConveyorMomentum:snap.bossConveyorMomentum,bossMechanismImpulse:snap.bossMechanismImpulse};
        for(const [key,rows] of Object.entries(snap.rows))
          saved[key]=(state[key]||[]).map(a=>({...a,...rows.find(o=>o.id===a.id)?.fields}));
        saved.toyPistons=(saved.toyPistons||[]).map(p=>({...p,extension:0,extensionLeft:0,strokeFraction:0,windup:0,cooldown:0,manualPending:!!p.manualLatched}));
      }
      const data=JSON.stringify({version:VERSION,content:CONTENT,savedAt:now,reason,state:saved},(key,value)=>key.startsWith('_cached')?undefined:value);
      const old=storage.getItem(KEY);if(parse(old))storage.setItem(BACKUP,old);
      storage.setItem(KEY,data);
      return {ok:true,record:{savedAt:now,reason,wave:state.wave,phase:state.phase}};
    }catch{return {ok:false,reason:'保存失败：浏览器存储不可用或空间不足'};}
  }
  function restore(record,Sim){
    if(!record||record.version!==VERSION||record.content!==CONTENT||!validState(record.state))throw new Error('存档损坏或版本不兼容');
    const hydrate=(raw,checkpoint=false)=>{
      const s=Object.assign(Sim.createGameState(),JSON.parse(JSON.stringify(raw)));
      // Old versions locked battle on the first salvage lesson. Unlock those saves only.
      if(s.homeSalvageLessonPending){
        s.homeSalvageLessonPending.nonBlocking=true;
        s.homeSalvageLessonDone=true;
        if(s.phase!=="battle")s.homeSalvageLessonPending=null;
      }
      // Never restart an already completed chest lesson or grant its rewards again.
      s.homeStarterChestLessonVersion=raw.homeStarterChestLessonVersion>=1?2:0;
      s.homeChestExploreAcknowledged=raw.homeStarterChestLessonVersion===2?Boolean(raw.homeChestExploreAcknowledged):Boolean(raw.homeChestLessonDone);
      // Retain placed/paid devices. Only the old free build permission is
      // retired; learning the new blueprint is persisted separately.
      if(s.homeLevel&&!s.trapTestMode&&!raw.frostBlueprintPurchased)
        s.unlockedTraps=s.unlockedTraps.filter(id=>id!=='t_frost_bomb');
      // Faucets are groupable in controlGroups (1-9); keep their group entries on restore.
      // Keypress queues are transient input, not saved mechanisms or group phases.
      s.controlQueue=[];s.controlJob=null;delete s.controlNotice;
      // The old tutorial used interface visits and an acknowledgement, not real actions.
      // On an unfinished first-wave save, recover milestones from recorded gameplay.
      if(s.homeLevel&&(raw.homeTutorialVersion||0)<2){
        if(s.phase==='prep'&&s.wave===1){
          s.homeMachineLessonDone=(s.homeDraws||0)>0;
          const built=(s.logs||[]).some(l=>String(typeof l==='string'?l:l.text||'').includes('已在【储藏室】部署'));
          s.homeWorkshopLessonDone=Boolean(s.homeMachineLessonDone&&built);
          s.homeDefenseLessonAcknowledged=Boolean(s.homeWorkshopLessonDone&&raw.homeDefenseLessonAcknowledged&&raw.homeHasOrdered);
        }
        s.homeTutorialVersion=2;
      }
      // Only new campaigns receive the two tutorial modules. Existing saves
      // retain their original economy and do not replay the first-wave lesson.
      if(s.homeLevel&&(raw.homeTutorialVersion||0)<3){
        s.homeTutorialVersion=3;s.homeSpikeLessonDone=true;
        s.homeSpikeLessonRaised=false;s.homeSpikeLessonTested=false;
        s.recoveredConstruction=raw.recoveredConstruction||{};
      }
      // Pre-refresh saves did not carry a shop seed. Derive a fixed one from
      // persisted save identity so loading the same old save cannot randomize
      // the free merchant batch repeatedly without spending 50 coins.
      if(!Number.isSafeInteger(raw.merchantSeed)||raw.merchantSeed<0)
        s.merchantSeed=((record.savedAt>>>0)^Math.imul(raw.uidCounter||1,2654435761))>>>0;
      if(!raw.merchantBatch||!Array.isArray(raw.merchantBatch.ids))
        s.merchantBatch=null;
      // Never inherit fresh-game prologue discoveries into an older save.
      // Only recorded discoveries and visible ownership in raw may unlock pages.
      s.discoveredParts=raw.discoveredParts&&typeof raw.discoveredParts==="object"?
        raw.discoveredParts:{heads:[],bodies:[],legs:[],wings:[]};
      s.discoveredLoot=Array.isArray(raw.discoveredLoot)?raw.discoveredLoot:[];
      for(const tr of s.traps){
        if(tr.controlMode!=="manual"||tr.type==="t_boulder"||tr.type==="t_mimic"||typeof tr.manualLatched==="boolean")continue;
        const group=Object.values(s.controlGroups||{}).find(g=>g.members?.some(m=>m.key==="trap:"+tr.id));
        const member=group?.members.find(m=>m.key==="trap:"+tr.id);
        tr.manualLatched=group?!!group.phase!==!!member?.baseline:false;
        tr.manualPulse=false;tr.manualActive=false;
      }
      // Retired head/leg silhouettes map one-to-one: keep real item UIDs and
      // counts; never grant extra parts or silently discard paid inventory.
      const headId=id=>id==="mimic"?"janus":id,legId=id=>id==="anchor"?"brute_leg":id;
      for(const m of s.monsters){
        if(!Array.isArray(m.ampSlots))m.ampSlots=[];
        m.flightStance=Sim.getMonsterFlightStance(m);
        m.manualGround=m.flightStance==="ground";
      }
      for(const h of s.heroes)if(!Array.isArray(h.ampSlots))h.ampSlots=[];
      // V5 removes the five special-purpose attack cores, but a purchased
      // attack core must never silently become magic armor or disappear.
      // Migrate old attack item IDs to their SAME-rarity universal attack
      // equivalents, preserving original UID and occupied equipment slots.
      // This migration is idempotent and also runs for checkpoint snapshots.
      const legacy=Sim.LEGACY_AMP_MIGRATION||{};
      const rename=id=>legacy[id]||id;
      const item=i=>{
        if(!i)return i;
        if(typeof i==="string")return rename(i);
        if(typeof i==="object"&&typeof i.id==="string")i.id=rename(i.id);
        return i;
      };
      for(const slot of s.lootBag||[])item(slot);
      for(const m of s.monsters){
        for(const slot of m.ampSlots||[])item(slot);
        for(const cargo of m.cargo||[])item(cargo);
      }
      for(const h of s.heroes){
        for(const slot of h.ampSlots||[])item(slot);
        for(const cargo of h.cargo||[])item(cargo);
        h.carriedItemId=rename(h.carriedItemId);
        if(h.carryingLoot?.itemId)h.carryingLoot.itemId=rename(h.carryingLoot.itemId);
        if(Sim.refreshHeroAmpStats)Sim.refreshHeroAmpStats(h);
      }
      for(const pickup of s.pickups||[]){
        if(Array.isArray(pickup.items))pickup.items=pickup.items.map(item);
      }
      for(const chest of s.chests||[])if(chest.loot?.itemId)chest.loot.itemId=rename(chest.loot.itemId);
      if(Array.isArray(s.discoveredLoot))s.discoveredLoot=[...new Set(s.discoveredLoot.map(rename))];
      s.ampItemsVersion=5;
      for(const m of s.monsters){
        if(m.headId==="mimic"){m.headId="janus";m.maxHeadHp=Sim.getHead("janus").hp+((m.level||1)-1)*2;m.headHp=Math.min(m.headHp,m.maxHeadHp);}
        if(m.legId==="anchor"){m.legId="brute_leg";m.maxLegHp=Sim.getLeg("brute_leg").hp+((m.level||1)-1)*2;m.legHp=Math.min(m.legHp,m.maxLegHp);}
        if(m.headId!=="bomb"){m.bombFuse=null;m.bombDetonated=false;}
      }
      s.inventory.heads=s.inventory.heads.map(headId);
      s.inventory.legs=s.inventory.legs.map(legId);
      for(const entry of s.inventoryInstances?.heads||[]){
        if(entry.id!=="mimic")continue;
        entry.id="janus";entry.maxHp=Sim.getHead("janus").hp;entry.hp=Math.min(entry.hp,entry.maxHp);
      }
      for(const entry of s.inventoryInstances?.legs||[]){
        if(entry.id!=="anchor")continue;
        entry.id="brute_leg";entry.maxHp=Sim.getLeg("brute_leg").hp;entry.hp=Math.min(entry.hp,entry.maxHp);
      }
      if(s.bench){s.bench.headId=headId(s.bench.headId);s.bench.legId=legId(s.bench.legId);}
      for(const q of s.benchQueue||[]){q.headId=headId(q.headId);q.legId=legId(q.legId);}
      for(const cp of s.corpses||[]){
        if(cp.kind==="head"&&cp.partId==="mimic"){cp.partId="janus";cp.hp=Math.min(cp.hp,Sim.getHead("janus").hp);}
        if(cp.kind==="legs"&&cp.partId==="anchor"){cp.partId="brute_leg";cp.hp=Math.min(cp.hp,Sim.getLeg("brute_leg").hp);}
      }
      // 2026-11-22: the estate's modular parts have much higher base HP.
      // Migrate prior saves proportionally, ONCE. Preserve existing damage,
      // permanent losses, exact item UIDs, amounts and player decisions.
      if((raw.partHpVersion||1)<2){
        const scale=(current,oldMax,newMax)=>{
          if(!Number.isFinite(current)||current<=0)return 0;
          return Math.min(newMax,Math.max(1,Math.round(current/
            Math.max(1,oldMax||newMax)*newMax)));
        };
        for(const m of s.monsters){
          if(m.nativeKind||!m.bodyId)continue;
          const base=Sim.computeMonsterMeta(m.headId,m.bodyId,m.legId);
          const lv=Math.max(0,(m.level||1)-1);
          const slots=[
            ["headHp","maxHeadHp",m.headId?base.maxHeadHp+2*lv:0],
            ["bodyHp","maxBodyHp",base.maxBodyHp+4*lv],
            ["legHp","maxLegHp",m.legId?base.maxLegHp+2*lv:0],
            ["wingHp","maxWingHp",m.wingId?Sim.getWing(m.wingId)?.hp||0:0]
          ];
          for(const [cur,max,newMax]of slots){
            const next=Math.max(0,newMax);
            m[cur]=scale(m[cur],m[max],next);
            m[max]=next;
          }
        }
        for(const [stock,def] of [
          ["heads",Sim.getHead],["bodies",Sim.getBody],
          ["legs",Sim.getLeg],["wings",Sim.getWing]
        ])for(const item of s.inventoryInstances?.[stock]||[]){
          const max=def(item.id)?.hp||item.maxHp||0;
          item.hp=scale(item.hp,item.maxHp,max);item.maxHp=max;
        }
        // Scattered, still usable parts on the ground must obey the same HP
        // rules. Ash/dead pieces remain dead; nothing is resurrected.
        for(const item of s.corpses||[]){
          const def=item.kind==="head"?Sim.getHead:
            item.kind==="legs"?Sim.getLeg:
            item.kind==="wing"?Sim.getWing:
            item.kind==="remains"?Sim.getBody:null;
          const max=def?.(item.partId)?.hp;
          if(max&&item.hp>0){
            const oldMax=Number.isFinite(item.maxHp)&&item.maxHp>0?item.maxHp:null;
            // Some dropped remnants carry NO original maximum. Do not turn
            // unknown, damaged salvage into a free full-health premium part.
            item.hp=oldMax?scale(item.hp,oldMax,max):Math.min(item.hp,max);
            item.maxHp=max;
          }
        }
        s.partHpVersion=4;
      }
      // 2026-11-23: heads alone gained HP again. Existing version-2 saves
      // keep the same percentage of head damage; intact parts stay intact.
      // Update equipped heads, inventory pieces and recoverable dropped heads
      // exactly once. Do not alter torso/leg HP or resurrect destroyed heads.
      if((raw.partHpVersion||1)===2){
        const scaleHead=(current,oldMax,nextMax)=>{
          if(!Number.isFinite(current)||current<=0)return 0;
          return Math.min(nextMax,Math.max(1,Math.round(
            current/Math.max(1,oldMax||nextMax)*nextMax)));
        };
        for(const m of s.monsters){
          if(m.nativeKind||!m.headId)continue;
          const nextMax=Sim.getHead(m.headId).hp+Math.max(0,(m.level||1)-1)*2;
          m.headHp=scaleHead(m.headHp,m.maxHeadHp,nextMax);
          m.maxHeadHp=nextMax;
        }
        for(const item of s.inventoryInstances?.heads||[]){
          const nextMax=Sim.getHead(item.id).hp;
          item.hp=scaleHead(item.hp,item.maxHp,nextMax);
          item.maxHp=nextMax;
        }
        for(const item of s.corpses||[]){
          if(item.kind!=="head"||!item.partId||!(item.hp>0))continue;
          const nextMax=Sim.getHead(item.partId).hp;
          const knownMax=Number.isFinite(item.maxHp)&&item.maxHp>0;
          item.hp=knownMax?scaleHead(item.hp,item.maxHp,nextMax):Math.min(item.hp,nextMax);
          item.maxHp=nextMax;
        }
        s.partHpVersion=3;
      }
      // The next patch increases ONLY leg HP. Original pre-v2 saves
      // already scaled every socket directly to today's definitions above.
      // Version 2/3 saves need a once-only leg migration, preserving damage
      // fractions, stable part UIDs and destroyed (zero-HP) pieces.
      if((raw.partHpVersion||1)>=2&&(raw.partHpVersion||1)<4){
        const scaleLeg=(current,oldMax,newMax)=>{
          if(!Number.isFinite(current)||current<=0)return 0;
          return Math.min(newMax,Math.max(1,Math.round(
            current/Math.max(1,oldMax||newMax)*newMax)));
        };
        for(const m of s.monsters){
          if(m.nativeKind||!m.legId)continue;
          const nextMax=Sim.getLeg(m.legId).hp+Math.max(0,(m.level||1)-1)*2;
          m.legHp=scaleLeg(m.legHp,m.maxLegHp,nextMax);
          m.maxLegHp=nextMax;
        }
        for(const item of s.inventoryInstances?.legs||[]){
          const nextMax=Sim.getLeg(item.id).hp;
          item.hp=scaleLeg(item.hp,item.maxHp,nextMax);
          item.maxHp=nextMax;
        }
        for(const item of s.corpses||[]){
          if(item.kind!=="legs"||!item.partId||!(item.hp>0))continue;
          const nextMax=Sim.getLeg(item.partId).hp;
          const knownMax=Number.isFinite(item.maxHp)&&item.maxHp>0;
          item.hp=knownMax?scaleLeg(item.hp,item.maxHp,nextMax):Math.min(item.hp,nextMax);
          item.maxHp=nextMax;
        }
        s.partHpVersion=4;
      }
      s.unlockedTraps=s.unlockedTraps||[];
      Sim.migrateUnifiedPits(s);
      if(!s.unlockedTraps.includes("t_mimic"))s.unlockedTraps.push("t_mimic");
      if(s.homeSpinJob?.reward?.entry){
        const e=s.homeSpinJob.reward.entry;e.headId=headId(e.headId);e.legId=legId(e.legId);
      }

      // A one-second return-home flash is transient visual evidence, not
      // saved combat state. Loading later must never replay a past exit beam.
      s.returnBeams=[];
      const freshMap=Sim.createGameState().map;
      s.map=Object.assign({...freshMap},s.map,{bed:raw.map.bed,bedroomLayoutRevision:raw.map.bedroomLayoutRevision||0,wingTerrainRevision:raw.map.wingTerrainRevision||{},homeWingChestsPlaced:raw.map.homeWingChestsPlaced||{south:Boolean(raw.southBatRoostDiscovered||raw.chests?.some(ch=>ch.id==="home_south_chest")),east:Boolean(raw.eastWorkshopBookDiscovered||raw.chests?.some(ch=>ch.id==="home_east_chest"))}});
      // Static expansion definitions were updated: retain the player's excavated
      // tiles, not stale old eligibility text / unlock conditions in old saves.
      s.map.homeExpansionDefs=freshMap.homeExpansionDefs;
      // Retire firing-slot walls without losing the player's construction stock.
      const solidWallHp=hp=>Math.max(0,Math.min(100,Math.round((hp??75)*100/75)));
      for(const row of s.map.tiles)for(const t of row){
        if(t.buildMaterial==="embrasure"){t.buildMaterial="stone";t.wallHp=solidWallHp(t.wallHp);t.maxWallHp=100;}
        if(t.destroyedWall?.material==="embrasure"){t.destroyedWall.material="stone";t.destroyedWall.maxHp=100;}
      }
      if(s.recoveredConstruction?.wall_embrasure){
        (s.recoveredConstruction.wall_stone||=[]).push(...s.recoveredConstruction.wall_embrasure.map(it=>({...it,hp:solidWallHp(it.hp)})));
        delete s.recoveredConstruction.wall_embrasure;
      }
      for(const m of s.monsters)if(m.orderStatus?.includes("正门射孔"))m.orderStatus="驻守";

      if(!raw.map.residenceRevision){
        const fresh=Sim.createGameState().map,vault=fresh.homeRooms.find(r=>r.id==='vault');
        for(let r=1;r<=7;r++)for(let c=30;c<=36;c++)s.map.tiles[r][c]=JSON.parse(JSON.stringify(fresh.tiles[r][c]));
        if(!s.map.homeRooms.some(r=>r.id==='vault'))s.map.homeRooms.push(vault);
        s.map.treasureGoal=fresh.treasureGoal;s.map.residenceRevision=2;
      }
      const freshRoomColors=new Map(freshMap.homeRooms.map(r=>[r.id,r.color]));
      for(const rm of s.map.homeRooms)if(freshRoomColors.has(rm.id))rm.color=freshRoomColors.get(rm.id);
      const storage=s.map.homeRooms.find(r=>r.id==='study');if(storage){storage.name='储藏室';}
      for(const row of s.map.tiles)for(const t of row){if(t.homeRoom==='study')t.homeName='储藏室';if(t.homeRoom&&!t.homeTerrain&&freshRoomColors.has(t.homeRoom))t.homeColor=freshRoomColors.get(t.homeRoom);else if(t.homeRoom==='door')t.homeColor='#5d483b';if(t.wall&&!t.fixed&&!t.furnitureId){t.wallHp=t.wallHp??100;t.maxWallHp=t.maxWallHp??100;}}
      s.map.residenceRevision=Math.max(3,raw.map.residenceRevision||0);s.map.hasPlayerConstruction=s.map.hasPlayerConstruction||s.map.tiles.some(row=>row.some(t=>t.wall&&!t.fixed&&!t.furnitureId));
      s.map.furnitureRevision=raw.map.furnitureRevision||0;
      s.map.kitchenLayoutRevision=raw.map.kitchenLayoutRevision||0;
      Sim.ensureHomeFurniture(s);
      s.map.workshopRevision=raw.map.workshopRevision||0;
      s.map.workshopFurnitureRevision=raw.map.workshopFurnitureRevision||0;
      if(!raw.map.workshopRevision)delete s.map.workshopBench;
      Sim.ensureHomeWorkshop(s);
      // Display-name migration only. Never rename IDs, hit records or save keys.
      const bedroom=s.map.homeRooms.find(r=>r.id==='bedroom');if(bedroom)bedroom.name='寝室';
      for(const row of s.map.tiles)for(const t of row)if(t.homeRoom==='bedroom')t.homeName='寝室';
      const throne=s.map.homeFurniture.find(f=>f.id==='dining_throne');if(throne)throne.name='主座';
      const renameMachineLabel=value=>typeof value==='string'?value.replace(/777\s*(?:摇奖机|机器)/g,'摇奖机').replace(/777\s*黄金共鸣/g,'黄金共鸣').replace(/(?<![A-Za-z0-9_#])777(?![A-Za-z0-9_])/g,'摇奖机'):value;
      for(const actor of [...s.monsters,...s.heroes]){
        for(const key of ['orderStatus','actionLabel'])if(typeof actor[key]==='string')actor[key]=renameMachineLabel(actor[key]);
      }
      for(const log of s.logs||[])if(typeof log.text==='string')log.text=renameMachineLabel(log.text);
      // Aldren is the confirmed protagonist name; old saves may retain display copy.
      const renameAldrenLabel=value=>typeof value==='string'?value
        .replace(/地下城主人/g,'Aldren')
        .replace(/主人/g,'Aldren')
        .replace(/([\u4e00-\u9fff])Aldren/g,'$1 Aldren')
        .replace(/Aldren([\u4e00-\u9fff])/g,'Aldren $1'):value;
      for(const actor of [...s.monsters,...s.heroes]){
        for(const key of ['orderStatus','actionLabel'])if(typeof actor[key]==='string')actor[key]=renameAldrenLabel(actor[key]);
      }
      if(s.homeSpinJob?.operatorId==='boss')s.homeSpinJob.operatorName='Aldren';
      if(s.homeSpinJob?.saved?.orderStatus)s.homeSpinJob.saved.orderStatus=renameAldrenLabel(s.homeSpinJob.saved.orderStatus);
      if(s.homeSpinResult?.reason)s.homeSpinResult.reason=renameAldrenLabel(s.homeSpinResult.reason);
      for(const log of s.logs||[])if(typeof log.text==='string')log.text=renameAldrenLabel(log.text);


      // Center the old default sofa without overwriting player constructions.
      // If the center is occupied, preserve the current layout and retry later.
      if((raw.map.residenceRevision||0)<5 && Sim.recenterLegacyHomeSofa(s).ok)s.map.residenceRevision=5;
      Sim.moveLegacyBedroomProps(s,freshMap);
      s.homeSurvivorsAdded=Boolean(raw.homeSurvivorsAdded);
      s.prologueAftermathSeeded=Boolean(raw.prologueAftermathSeeded);
      s.blastChairSyncV1=Boolean(raw.blastChairSyncV1);
      s.battleScars=Array.isArray(raw.battleScars)?raw.battleScars.map(sc=>({kind:sc.kind,x:sc.x,y:sc.y,angle:sc.angle||0,radius:sc.radius||52,seed:sc.seed||17,...(sc.prologue?{prologue:true}:{}),...(sc.roomId?{roomId:sc.roomId}:{})})):[];
      Sim.ensureHomeSurvivor(s);
      // Restore veteran counter supplies for saves created before rank-based trap reactions.
      // Legacy saves deterministically use identity A; buildRoute never selects a face.
      for(const h of s.heroes)if(!['A','B'].includes(h.appearanceVariant))h.appearanceVariant='A';
      if (Sim.ensureHeroTrapLoadout) for (const h of s.heroes) Sim.ensureHeroTrapLoadout(h);
      for(const h of s.heroes)if(["ranger","mage","cleric"].includes(h.cls)&&Sim.HERO_CLASSES[h.cls])h.range=Sim.HERO_CLASSES[h.cls].range;

      s.bricks=(s.bricks||0)+(Number.isSafeInteger(raw.wood)&&raw.wood>=0?raw.wood:0);s.wood=0;
      // Old 2-point saves with one spent point must not gain another sortie.
      const hadDispatch=Boolean(raw.raid&&["gather","quarry","logging","raid"].includes(raw.raid.kind));
      const available=raw.dispatchRuleVersion===2?raw.expeditionAP>0:(!Number.isSafeInteger(raw.expeditionAP)||raw.expeditionAP>=2);
      s.expeditionAP=s.phase==="intermission"&&!hadDispatch&&available?Sim.EXPEDITION_MAX_AP:0;
      s.dispatchRuleVersion=2;
      s.scoutIntel=null;
      Sim.discardRetiredDispatch?.(s);
      // Old runs already received the original treasury at startup. Do not
      // grant another 500 or deduct money when converting their old box.
      const cashChest=s.chests.find(ch=>ch.id==="home_heirloom");
      if(!raw.homeChestEconomyVersion){
        s.homeChestMoved=Boolean(raw.homeChestLessonDone);
        s.homeChestLessonDone=Boolean(raw.homeChestLessonDone||cashChest?.openedByPlayer||!cashChest);
        if(cashChest){
          cashChest.loot={gold:0,itemId:null};
          if(s.homeChestLessonDone&&!cashChest.looted){cashChest.looted=true;cashChest.openedByPlayer=true;}
        }
      }
      s.homeChestEconomyVersion=1;
      if(s.homeLevel&&s.homeStarterChestLessonVersion===2&&!s.homeChestLessonDone&&Sim.starterChestLessonPending(s).length===0)s.homeChestLessonDone=true;
      if(cashChest)cashChest.name="宝箱";
      for(const ch of s.chests)if(!ch.mimicTrapId)ch.name="宝箱";
      for(const f of s.map.homeFurniture||[])if(f.type==="empty_chest")f.name="空的宝箱";
      for(const hero of s.heroes)if(hero.carryingLoot&&
          (hero.carryingLoot.chestId==="home_heirloom"||
           !hero.carryingLoot.chestId&&/家藏|遗产|金币箱/.test(hero.carryingLoot.chestName||""))){
        hero.carryingLoot.chestId="home_heirloom";
        hero.carryingLoot.chestName="宝箱";
        if(!raw.homeChestEconomyVersion){hero.carryingLoot.gold=0;hero.carryingLoot.itemId=null;}
      }
      // Old save files didn't track 777 durability. Loading them restores
      // an undamaged machine, never a fake bad ending.
      s.machineMaxHp=Number.isFinite(raw.machineMaxHp)?Math.max(1,raw.machineMaxHp):120;
      s.machineHp=Number.isFinite(raw.machineHp)?
        Math.max(0,Math.min(raw.machineHp,s.machineMaxHp)):s.machineMaxHp;
      s.machineHitFlash=0;
      // Legacy saves may have a single carrier. Under the two-person rule
      // leave the machine safely on the battlefield, never create a defeat.
      if(s.machineCarrierId){
        const lead=s.heroes.find(h=>h.id===s.machineCarrierId),helper=s.heroes.find(h=>h.id===s.machineHelperId);
        if(!lead||!helper||lead===helper||lead.ko||helper.ko||lead.escaped||helper.escaped||!(lead.hp>0)||!(helper.hp>0)){
          const point=lead||helper||s.map.machineOperator;
          s.machineDropped={x:point.x,y:point.y};
          for(const h of s.heroes){
            if(h===lead||h===helper||h.carryingLoot?.machine){
              if(h.carryingLoot?.machine)h.carryingLoot=null;
              if(Number.isFinite(h.machineCarrySpeed)){h.spd=h.machineCarrySpeed;delete h.machineCarrySpeed;}
              h.machineInspection=null;h.retreatExitChoice=null;h.retreatDirectKey=null;
            }
          }
          s.machineCarrierId=null;s.machineHelperId=null;
        }
      }

      // Backward-compatible estate component saves: old snapshots lacked a wing bin
      // and control-slot counter. Do not grant new starter money on restoring old runs.
      s.inventory.wings=Array.isArray(raw.inventory?.wings)?raw.inventory.wings:[];
      // Prior saves predate the crypt bat-roost harvest. Pay out the basic
      // wings owed for ALREADY cleared stages exactly once during migration;
      // keep the saved UID stock and never repeat after the ledger is saved.
      s.batRoostClaimedLevels=Array.isArray(raw.batRoostClaimedLevels)?
        [...new Set(raw.batRoostClaimedLevels.filter(n=>Number.isInteger(n)&&n>=1&&n<=7))]:[];
      if(Array.isArray(raw.batRoostClearedLevels)){
        s.batRoostClearedLevels=[...new Set(raw.batRoostClearedLevels.filter(n=>Number.isInteger(n)&&n>=1&&n<=7))];
      }else{
        s.batRoostClearedLevels=[];
      }
      s.southBatRoostDiscovered=Boolean(raw.southBatRoostDiscovered);
      // A pre-update save may have already dug east. Grant this new workshop
      // discovery book ONCE, then keep the claim flag in later saves.
      s.eastWorkshopBookDiscovered=Boolean(raw.eastWorkshopBookDiscovered);
      if(!raw.map.wingTerrainRevision&&!s.eastWorkshopBookDiscovered&&(s.unlockedWings||[]).includes("east")){
        s.eastWorkshopBookDiscovered=true;
        let serial=Number.isInteger(s.uidCounter)&&s.uidCounter>0?s.uidCounter:1;
        while((s.lootBag||[]).some(item=>item.uid==="lt_"+serial))serial++;
        s.lootBag.push({uid:"lt_"+serial,id:"s_shield"});
        s.uidCounter=serial+1;
      }
      // Refill ONLY an unopened east-wing chest with its agreed V5 contents:
      // 500 coins and one actual defensive core, not obsolete physical armor.
      // Do not resurrect a looted chest or retroactively change an escaped
      // hero's already stolen belongings; repeated restores are idempotent.
      for(const ch of s.chests||[]){
        if(ch.id!=="home_east_chest"||ch.looted)continue;
        if(!ch.loot||["w_plate",null].includes(ch.loot.itemId)){
          ch.loot={gold:500,itemId:"ward_bastion"};
        }
      }
      // The first (south) wing also still had the obsolete physical breastplate
      // in the old chest definition. Refresh unopened chests only, keep the
      // historic 20 coins, and never resurrect chests already stolen/claimed.
      for(const ch of s.chests||[]){
        if(ch.id==="home_south_chest"&&!ch.looted){
          ch.loot=ch.loot||{gold:200,itemId:"ward_stone"};ch.loot.gold=200;
          if(ch.loot.itemId==="w_plate")ch.loot.itemId="ward_stone";
        }
      }
      // Legacy estate saves used 6 starter slots and a 10-slot hard cap.
      // Upgrade the BASE to 12 without erasing control links the player paid
      // for: e.g. legacy 7 -> 13, legacy 10 -> 16. New 12..20 is unchanged.
      const savedCap=Number.isSafeInteger(raw.controlCap)?raw.controlCap:6;
      s.controlCap=savedCap<12?Math.max(12,Math.min(16,savedCap+6)):
        Math.max(12,Math.min(20,savedCap));
      // Retire legacy ordinary/rare pity counters; preserve golden-dragon progress only.
      delete s.homePityProgress;
      s.homeRarePity={};
      for(const [k,max] of Object.entries(Sim.HOME_RARE_PITY)){
        const v=raw.homeRarePity?.[k];
        s.homeRarePity[k]=Number.isSafeInteger(v)?Math.max(0,Math.min(max,v)):0;
      }

      for(const doll of s.monsters){
        doll.wingId=doll.wingId||null;
        doll.wingHp=Number.isFinite(doll.wingHp)?doll.wingHp:0;
        doll.maxWingHp=Number.isFinite(doll.maxWingHp)?doll.maxWingHp:0;
        doll.flightState=doll.flightState||"ground";
        doll.fallTimeLeft=Number.isFinite(doll.fallTimeLeft)?Math.max(0,doll.fallTimeLeft):0;
        if(doll.flightState==="falling" && doll.fallTimeLeft<=0)doll.flightState="ground";
      }
      // Retire old home-campaign loot once; repeated hydration cannot pay twice.
      Sim.migrateRetiredLoot(s);
      // Migrate old string-only inventory and mounted slots without cloning items.
      if(Sim.ensureHomePartInstances){
        Sim.ensureHomePartInstances(s);
        const check=Sim.validateHomePartOwnership(s);
        if(!check.ok)throw new Error('零件存档所有权冲突: '+check.reason);
      }


      // Pre-jackpot saves had no pool: start them at the minimum base prize.
      s.jackpotPool=Number.isSafeInteger(raw.jackpotPool)&&raw.jackpotPool>=Sim.JACKPOT_BASE?raw.jackpotPool:Sim.JACKPOT_BASE;
      s.paused=s.phase==="prep"?Boolean(raw.prepPauseVersion&&raw.paused):true;s.prepPauseVersion=1;s.frontDoor=s.gates.find(g=>g.frontDoor)||(s.frontDoorDemolished?s.frontDoor:null);
      s.map._cachedWallsVer=-1;s.map._cachedWalls=[];s.map.wallsVersion=(s.map.wallsVersion||0)+1;
      s.sfxEvents=[];
      if(s.homeCheckpoint){if(!checkpoint&&validState(s.homeCheckpoint))s.homeCheckpoint=hydrate(s.homeCheckpoint,true);else delete s.homeCheckpoint;}
      s.bathStarterGeneratorInitialized=Boolean(raw.bathStarterGeneratorInitialized);
      return Sim.clearRestoredCombat(Sim.enableFlatMechanics(s));
    };
    return hydrate(record.state);
  }
  function describe(record){
    const s=record.state,phase={prep:'布防',battle:'战斗（继续后暂停）',intermission:'通关休整',confrontation:'对话',victory:'已通关',defeat:'战败'}[s.phase];
    const level=s.homeLevel?(s.wave===1?s.homeEncounter||1:s.wave===2?3+(s.stageEncounter||1):5+(s.stageEncounter||1)):s.wave;
    return `第 ${level}${s.homeLevel?"/7":""} 关 · ${phase} · ${s.gold} 金`;
  }
  return {KEY,BACKUP,VERSION,read,write,restore,describe};
}));
