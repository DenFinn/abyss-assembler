(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.RaidTestMode=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const M=['orc','ogre','brute_leg'],R=['cyclops','crossbow','spider'],F=['bat','bone','twig','bat_wings'],S=['orc','slime','slimeleg'],D=['dragon_head','dragon_body','dragon_leg'],G=['gold_head','gold_body','gold_leg'],GD=['gold_dragon_head','gold_dragon_body','gold_dragon_leg'],X=['medusa_head','crossbow','gold_leg'],Y=['gold_head','gold_body','brute_leg'];
  // Deliberately illustrative progression, not a claim about typical loot rolls.
  const H=['gold_dragon_head','crossbow','spider'],B=['cyclops','gold_dragon_body','dragon_leg'],L=['medusa_head','bone','gold_dragon_leg'],I=['orc','ogre','dragon_leg'],Q=['medusa_head','crossbow','spider'];
  // A moderately lucky mixed roster: full golden dragons only in late stages.
  const squads=[[M,R,Q,F,S],[G,M,R,F,S,I],[G,H,Q,I,M,R,F,S],[H,B,G,Q,I,Y,M,R,F],[GD,H,G,Q,I,Y,M,R,F,S],[GD,GD,G,Q,I,Y,M,R,F,S,L,B]];
  const extras=[['orc','maiden','brute_leg'],['janus','bone','spider'],['cyclops','goblin','spider'],['orc','slime','spring'],['bat','bone','wheel'],['dragon_head','ogre','dragon_leg'],['orc','gold_body','brute_leg'],['cyclops','crossbow','spider'],['orc','bone','wheel'],['cyclops','goblin','spring']];
  const counts=[5,8,12,15,18,20];
  const gear=[
    ['ward_stone'],['ward_stone','ward_magic_glimmer'],['ward_bastion','ward_magic_azure','amp_iron_crest'],
    ['ward_crystal','ward_magic_arcane','amp_steel_crest'],['ward_obelisk','ward_magic_violet','amp_mithril_crest'],['ward_eternal','ward_magic_stellar','amp_war_core']
  ];
  const histories=Object.freeze({
    peaceful:[],
    caravan:Array(5).fill('caravan'),
    progressive:['caravan','caravan','outpost','outpost','treasury'],
    treasury:Array(5).fill('treasury')
  });
  function history(Sim,cleared=1,preset='progressive',manual={}){
    const stage=Math.max(1,Math.min(6,Math.floor(Number(cleared)||1)));
    const targets=Sim.RAID_TARGETS, wins=Object.fromEntries(targets.map(t=>[t.id,0]));
    let infamy=0;
    if(preset==='manual'){
      let remaining=stage-1;
      for(const t of targets){
        const n=Math.min(remaining,Math.max(0,Math.floor(Number(manual.wins?.[t.id])||0)));
        wins[t.id]=n;remaining-=n;
      }
      // Manual evil reputation may include unsuccessful sorties/other campaign actions.
      infamy=Math.max(0,Math.min(20,Math.floor(Number(manual.infamy)||0)));
    }else{
      const route=histories[preset]||histories.progressive;
      for(const id of route.slice(0,stage-1)){
        const t=targets.find(t=>t.id===id);if(!t)continue;
        wins[id]++;infamy+=t.infamy;
      }
    }
    const next=stage+1,scenario={homeLevel:true,wave:next<=3?1:next<=5?2:3,homeEncounter:next<=3?next:3,stageEncounter:next<=3?1:next<=5?next-3:next-5,raidWins:wins,infamy};
    const guardCounts=Object.fromEntries(targets.map(t=>[t.id,Sim.raidGuardCount(scenario,t.id)]));
    return {stage,infamy,wins,guardCounts};
  }
  function create(Sim,cleared=1,infamy=0,wins={}){
    cleared=Math.max(1,Math.min(6,Math.floor(Number(cleared)||1)));
    const s=Sim.enableFlatMechanics(Sim.createGameState()),next=cleared+1;
    s.phase='intermission';s.paused=true;s.raid=null;s.expeditionAP=Sim.EXPEDITION_MAX_AP;
    s.wave=next<=3?1:next<=5?2:3;s.homeEncounter=next<=3?next:3;s.stageEncounter=next<=3?1:next<=5?next-3:next-5;
    s.infamy=Math.max(0,Math.min(20,Math.floor(Number(infamy)||0)));
    s.raidWins=Object.fromEntries(Sim.RAID_TARGETS.map(t=>[t.id,Math.max(0,Math.min(cleared-1,Math.floor(Number(wins[t.id])||0)))]));
    s.gold=1500+cleared*300;s.bricks=20;s.homeChestLessonDone=true;s.homeChestExploreAcknowledged=true;s.homeDefenseLessonAcknowledged=true;s.stagePartChoice=null;
    s.controlCap=Math.min(20,12+2*(cleared-1));
    const base=squads[cleared-1],squad=base.concat(extras.slice(0,Math.max(0,counts[cleared-1]-base.length))).slice(0,s.controlCap);
    const rarity=p=>p.slice(0,3).reduce((n,id)=>n+(id.startsWith('gold_dragon_')?3:id.startsWith('gold_')?1:0),0);
    const maxRarity=Math.max(...squad.map(rarity));
    s.monsters=squad.map(([h,b,l,w],i)=>{
      const m=Sim.createMonster(h,b,l,s.bossX+(i%4)*32,s.bossY+Math.floor(i/4)*32,'raid-test-'+i,s.map);
      if(w){const wing=Sim.getWing(w);Object.assign(m,{wingId:w,wingHp:wing.hp,maxWingHp:wing.hp});}
      if(maxRarity>0&&rarity([h,b,l])===maxRarity){
        m.ampSlots=gear[cleared-1].slice(0,Sim.AMP_MAX_SLOTS).map((id,j)=>({id,uid:'raid-test-amp-'+i+'-'+j}));
        m.repairKits=Array.from({length:cleared<3?0:cleared<5?1:2},(_,j)=>({id:'c_regen',uid:'raid-test-kit-'+i+'-'+j}));
      }
      return m;
    });
    Sim.syncDiscoveredParts(s);
    return s;
  }
  return {create,history,histories};
});
