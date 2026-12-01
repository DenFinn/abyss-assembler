/* Shared fixed-target action playback for the in-game workbench and developer combat bench.
 * This file owns NO damage rules or part numbers: all actions run through
 * DungeonSim.step and are drawn by DungeonSprites.drawModularMonster.
 */
(function(root){
  "use strict";
  const Sim=root.DungeonSim,dt=1/60,startX=212,startY=212;
  const hitParts={
    headHit:{part:"head",y:-40},bodyHit:{part:"body",y:-17},
    legHit:{part:"legs",y:13},wingHit:{part:"wing",y:-46}
  };
  const attackSkillIds=['shield_bash','shockwave','sneak','fan_stab','ember','fireball','ground_slam','slam_wave','aim','tether_arrow','arrow_rain'];
  function heroAttackSkills(input){
    const spec={cls:input.heroClass||'knight',tier:input.heroTier||'iron',buildRoute:input.heroBuild||'A'};
    const h={...spec,...Sim.heroDefaultBuild(spec)};
    return attackSkillIds.filter(id=>Sim.hasHeroSkill(h,id)).map(id=>({id,name:Sim.HERO_SKILLS[id].name}));
  }
  function makeFixture(input){
    const {head,body,leg,wing,action,hitEffect="slash"}=input;
    const state=Sim.createGameState();
    const monster=Sim.createMonster(head,body,leg,startX,startY,"action-demo-golem",state.map);
    const def=Sim.getBody(body),nearBody=def.range<=90&&body!=="maiden";
    const nearWheel=leg==="wheel"&&def.weight<=2&&action!=="rush";
    const springPounce=body==="slime"&&leg==="spring"&&action==="body";
    const hitClip=Boolean(hitParts[action])||action==="heroHit";
    const distance=hitClip?64:action==="breath"?145:
      action==="drain"&&(wing||Sim.hasBuiltInWings(body))?161:
      action==="rush"?118:springPounce?99:
      action==="drain"&&body==="maiden"?48:
      action==="gaze"?112:action==="clawDive"?(def.range>100&&body!=="maiden"?94:155):
      action==="janusBack"?-55:action==="janusDread"?114:
      nearBody||nearWheel?47:147;
    const showHero=action!=="walk"&&action!=="flight"&&action!=="bomb"&&
      action!=="fire"&&(!hitParts[action]||hitEffect==="shock");
    const hero=state.heroes[0];
    const appearance={cls:input.heroClass||'knight',tier:input.heroTier||'iron',gender:input.heroGender||'female',appearanceVariant:input.heroIdentity==='B'?'B':'A',buildRoute:input.heroBuild==='B'?'B':'A'};
    Object.assign(hero,{
      ...Sim.heroDefaultBuild(appearance),...appearance,
      id:"action-demo-hero",active:true,spawnDelay:0,
      ko:false,retreating:false,hp:120,maxHp:120,
      x:startX+(showHero?distance:194),y:startY+(showHero?0:85),
      vx:0,vy:0,spd:0,stunned:action==="janusDread"?0:99,
      atkCd:999,buildCd:999,guardReady:false,shield:0,shieldDurability:0,
      facing:action==="janusBack"?1:-1
    });
    const frontHero=action==="janusBack"?
      {...structuredClone(hero),id:"action-demo-front",x:startX+77,facing:-1}:
      action==="janusDread"?
        {...structuredClone(hero),id:"action-demo-averted",x:startX+140,facing:1}:null;
    if(action==="janusDread"){
      hero.cls="mage";Object.assign(hero,Sim.heroDefaultBuild({...appearance,cls:"mage"}));
      hero.pendingAction={id:"stone_path",presentationDuration:5,remaining:5.0,startedX:hero.x,startedY:hero.y};
      frontHero.cls="mage";Object.assign(frontHero,Sim.heroDefaultBuild({...appearance,cls:"mage"}));
      frontHero.pendingAction={id:"stone_path",presentationDuration:5,remaining:5.0,startedX:frontHero.x,startedY:frontHero.y};
    }
    const attack=["body","cageEnd","rush","dive","drain","gaze","breath","clawDive","janusBack"].includes(action);
    Object.assign(monster,{
      facing:1,localCombat:true,strategy:"guard",ambushReady:false,shield:0,
      atkCd:attack?.27:999,medusaNextAt:["body","gaze"].includes(action)?0:999,
      breathNextAt:["body","breath"].includes(action)?0:999,
      batNextAt:["body","drain"].includes(action)?0:999,
      clawNextAt:["body","clawDive"].includes(action)?0:999,
      janusRearNextAt:["body","janusBack"].includes(action)?0:999,
      goldBraceCd:action==="guard"?0:999,marchingToPost:false,
      janusInsightNextAt:action==="janusDread"?999:0
    });
    if(wing){
      const w=Sim.getWing(wing);
      Object.assign(monster,{wingId:wing,wingHp:w.hp,maxWingHp:w.hp});
    }
    if(action==="flight")monster.wingLandingLock=.28;
    else if(action==="walk"||action==="cageEnd"||action==="heroHit"||
        (hitClip&&action!=="wingHit"))monster.wingLandingLock=99;
    if(action==="drain")monster.bodyHp=Math.max(1,monster.bodyHp-4);
    if(action==="guard"&&body==="crossbow")monster.gargoyleTactic="cover";
    if(action==="guard"&&body==="gold_body")hero.x=startX+123;
    Object.assign(state,{
      phase:"battle",paused:false,monsters:[monster],
      heroes:[hero,...(frontHero?[frontHero]:[])],frontDoor:null,
      gates:[],traps:[],boulders:[],projectiles:[],fireZones:[],corpses:[]
    });
    if(action==='heroAttack'){
      const def=Sim.HERO_CLASSES[hero.cls],skill=input.heroSkill||'basic';
      hero.atk=Math.round(def.atk*Sim.HERO_TIERS[hero.tier].mult);hero.range=def.range;hero.cd=def.cd;
      hero.stunned=0;hero.atkCd=skill==='basic'||skill==='shield_bash'?0:999;hero.buildCd=skill==='shield_bash'?0:999;
      hero.x=startX+(['mage','cleric','ranger'].includes(hero.cls)&&skill!=='basic'?145:39);hero.y=startY;hero.facing=-1;
      monster.stunned=999;monster.atkCd=999;monster.facing=skill==='sneak'?-1:1;
      if(skill==='basic'){hero.knownSkills=[];hero.equippedSkills=[];}
      else if(skill!=='shield_bash'&&!Sim.beginHeroAction(state,hero,skill,monster.id))throw Error('所选技能不在当前职阶／路线的配装中');
    }
    return {state,monster,hero,showHero,hitClip};
  }
  function snapshot(state,monster,hero){
    return structuredClone({
      time:state.time,monster,hero,
      otherHeroes:state.heroes.filter(h=>h!==hero),
      projectiles:state.projectiles,traps:state.traps,
      fireZones:state.fireZones,shockWaves:state.shockWaves,healWaves:state.healWaves,beams:state.beams,wetZones:state.wetZones,gasClouds:state.gasClouds,
      fx:state.combatFx||[],particles:state.particles||[],glue:state.glueZones||[],
      exit:Sim.getMaidenExitVisual(hero,state.time),
      locomotion:Sim.getMonsterLocomotion(monster),
      visual:Sim.getMonsterVisuals(monster)
    });
  }
  function arrow(state,hero,monster){
    Sim.launchProjectile(state,{id:"action-demo-arrow",from:"hero",sourceId:hero.id,kind:'hero_arrow',
      x:hero.x,y:monster.y,renderLift:20,vx:-220,vy:0,life:.9,
      dmg:2,profile:"pierce",color:"#ffe1b9"});
  }
  function buildClip(input){
    const selection={...input,hitEffect:input.hitEffect||"slash"};
    const {action,body,hitEffect}=selection;
    const {state,monster,hero,showHero,hitClip}=makeFixture(selection);
    const cage=action==="dive"||(action==="body"&&body==="maiden");
    const seconds=action==='heroAttack'?3.8:action==="cageEnd"?6.65:cage?3.45:
      action==="drain"&&(selection.wing||Sim.hasBuiltInWings(body))?5.4:
      action==="clawDive"?3.75:action==="janusBack"?2.8:
      action==="janusDread"?2.6:action==="flight"?3.35:
      action==="walk"?2.8:action==="guard"?2.65:
      hitClip?1.23:action==="rush"?2.12:1.98;
    const count=Math.round(seconds/dt);
    if(action==="flight"&&selection.leg==="wheel")
      state.traps.push({id:"action-demo-spikes",type:"t_spikes",x:startX+85,y:startY,
        controlMode:"manual",powered:true,cd:0});
    const frames=[snapshot(state,monster,hero)];
    for(let i=1;i<=count;i++){
      if(action==='heroAttack'&&hero.characterAction){hero.atkCd=999;hero.buildCd=999;}
      if(i===16){
        if(action==="walk"||action==="flight")
          Sim.issueMonsterOrder(state,monster.id,"move",{x:startX+(action==="flight"?154:175),y:startY});
        if(action==="bomb")Sim.issueMonsterOrder(state,monster.id,"detonate");
        if(action==="fire")Sim.applyDamageToMonster(state,monster,1,"fire");
        if(action==="guard"&&body==="crossbow")arrow(state,hero,monster);
      }
      if(i===32&&action==="guard"&&body==="gold_body")arrow(state,hero,monster);
      if(i===23&&hitClip){
        const slashVariant=['claw','axe'].includes(hitEffect),effect=slashVariant?'slash':hitEffect;
        const cutMotion=hitEffect==='axe'?'ogre_axe':hitEffect==='slash'?'sword_strike':undefined;
        const contactStyle={style:hitEffect==='claw'?'claw':undefined,cutMotion,cutFacing:action==='heroHit'?1:-1};
        if(hitEffect==="shock"){
          state.traps.push({id:"action-demo-shock",type:"t_shock",
            x:(monster.x+hero.x)/2,y:monster.y,
            mode:"instant",powered:true,cd:0});
        }else if(action==="heroHit"){
          Sim.damageHero(state,hero,2,monster.x,monster.y,0,true,effect,null,contactStyle);
        }else{
          const {part,y}=hitParts[action];
          Sim.applyDamageToMonster(state,monster,2,part==="wing"?"wing":effect==="spike"?"pierce":effect==="glue"?"blunt":effect,{
            targetPart:part==="wing"?undefined:part,
            x:monster.x,y:monster.y+y,effect,...contactStyle,
            sourceX:monster.x+64,sourceY:monster.y+y
          });
        }
      }
      if(Sim.getMonsterVisuals(monster)?.attack&&!monster.anchorVolley)monster.atkCd=999;
      if(monster.springPounce||monster.wheelRush||monster.medusaGaze)monster.atkCd=999;
      if(cage&&hero.maidenCage?.elapsed>1.25){
        hero.stunned=0;Sim.releaseMaidenCage(state,hero);monster.atkCd=999;
      }
      if(cage&&Sim.getMaidenExitVisual(hero,state.time))monster.atkCd=999;
      Sim.step(state,dt);
      frames.push(snapshot(state,monster,hero));
    }
    return {frames,action,showHero,seconds,dt,hitClip,
      stability:Sim.computeMonsterMeta(selection.head,selection.body,selection.leg).stability};
  }
  root.GolemAnimationDemo={buildClip,makeFixture,snapshot,heroAttackSkills,dt,startX,startY};
})(typeof window!=="undefined"?window:globalThis);
