(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./sim.js'),require('./dungeon_map.js'),require('./save.js'));
 else root.TrapTestMode=factory(root.DungeonSim,root.DungeonMap,root.DungeonSave);
})(typeof window!=='undefined'?window:globalThis,function(S,D,Save){
 'use strict';
 const bankroll=999999999;
 const KEY='abyss777.trap-test.v1',REPLAY_KEY=KEY+'.replay';
 // Reuse production serialization/hydration through a separate browser key.
 // No test state is written to the repo or the ordinary campaign save keys.
 function storageFor(storage){return {
  getItem:key=>key===Save.KEY?storage.getItem(KEY):null,
  setItem:(key,value)=>{if(key===Save.KEY)storage.setItem(KEY,value);}
 };}
 function save(storage,state,snapshot){
  try{
   if(!state.trapTestMode)return {ok:false,reason:'不是测试场状态'};
   let candidate=state;
   if(state.phase==='defeat'&&snapshot)candidate=JSON.parse(snapshot);
   const result=Save.write(storageFor(storage),{...candidate,homeCheckpoint:undefined},'测试场保存');
   if(!result.ok)return result;
   if(snapshot)storage.setItem(REPLAY_KEY,snapshot);else storage.removeItem(REPLAY_KEY);
   return result;
  }catch{return {ok:false,reason:'测试存档保存失败：请检查浏览器存储权限或空间'};}
 }
 function restore(storage){
  try{
   const found=Save.read(storageFor(storage));if(!found.ok)return found;
   if(!found.record.state?.trapTestMode)return {ok:false,reason:'不是测试场存档'};
   const state=Save.restore(found.record,S);state.paused=true;
   state.unlockedTraps=[...new Set([...state.unlockedTraps,...S.getConstructionBlueprintIds()])];refill(state);
   let snapshot=storage.getItem(REPLAY_KEY);
   if(snapshot){try{const p=JSON.parse(snapshot);if(!p.trapTestMode||!p.map||!Array.isArray(p.heroes))snapshot=null;else snapshot=JSON.stringify(S.retireCoronaSetBonuses(S.retirePoisonGasTrap(p)));}catch{snapshot=null;}}
   return {ok:true,state,snapshot};
  }catch{return {ok:false,reason:'测试存档读取失败'};}
 }
 function refill(s){if(s.trapTestMode){s.gold=bankroll;s.bricks=bankroll;}}
 function create(level=1,infamy=0){
  level=Math.max(1,Math.min(7,Math.round(Number(level)||1)));
  infamy=Math.max(0,Math.min(8,Math.round(Number(infamy)||0)));
  const s=S.enableFlatMechanics(S.createGameState());
  Object.assign(s,{trapTestMode:true,wave:level<=3?1:level<=5?2:3,
   homeEncounter:level<=3?level:3,stageEncounter:level<=3?1:level<=5?level-3:level-5,
   phase:'intermission',infamy,homeChestLessonDone:true,homeChestMoved:true,
   homeDefenseLessonAcknowledged:true,homeSpeedLessonDone:true,homeMachineLessonDone:true,
   homeWorkshopLessonDone:true,homeSpikeLessonDone:true,homeHasOrdered:true});
  // No labId/tacticsLab: normal search, missions, collision and damage run.
  s.unlockedTraps=[...new Set([...s.unlockedTraps,...S.getConstructionBlueprintIds()])];
  const goal=D.cellToWorld(s.map.treasureGoal.c,s.map.treasureGoal.r);
  S.moveChestTo(s,s.chests[0].id,goal.x,goal.y);
  // Simulate one previously stolen head only for evil-route final-stage testing.
  // Production roster construction chooses the golem's squad, entry and timing.
  if(level===7&&infamy>0)s.raidSalvage=[{parts:{headId:'orc'},items:[{kind:'head',id:'orc',uid:'trap-test-captured-head'}],targetId:'dungeon_theft',value:1}];
  S.finishIntermission(s);refill(s);return s;
 }
 function parts(s){
  for(const [key,defs]of [['heads',S.HEADS],['bodies',S.BODIES],['legs',S.LEGS],['wings',S.WINGS]])
   for(const d of defs||[])s.inventory[key].push(d.id);
  S.syncDiscoveredParts(s);
 }
 return {create,refill,parts,bankroll,KEY,REPLAY_KEY,save,restore};
});
