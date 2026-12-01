/* Adventurer inspector: compact summary plus dedicated Overview, Combat, Equipment and Familiarity tabs. */
(function(root){
'use strict';
const S=root.DungeonSim;
const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text!=null)e.textContent=text;return e;};
const skillDescriptions={
 brace:"举盾抵挡来自正面的攻击。",
 sneak:"从近处突袭敌人。",
 floor_probe:"用探杆检查地板是否藏有机关。",
 aim:"瞄准目标后射出一箭。",
 hammer:"挥动重锤破坏目标。",
 ember:"向敌人发射火焰弹。",
 first_aid:"治疗受伤的同伴。",
 guard_ally:"持盾掩护同伴。",
 shield_bash:"用盾牌击打近身敌人。",
 danger_step:"迅速避开危险。",
 smoke:"借烟雾掩护脱身。",
 spotter:"向小队报告发现的目标。",
 tether_arrow:"射出缠索箭，限制目标行动。",
 dismantle:"有针对性地拆除机关。",
 ground_slam:"用重锤猛击地面。",
 fireball:"向目标投射火球。",
 frost_bolt:"可攻击敌人或冻结滚动炸弹，使引线暂停3秒；冻结两格水路需2魔力、引导0.9秒，维持8秒。",
 stone_wall:"立起石盾拦截滚石。",
 rain_shower:"在固定区域降雨灭火、浇灭炸弹引线，使头部可回收；留下的积水仍会导电。",
 rescue:"救起倒地的同伴。",
 blessing:"为同伴施加保护。",
 earth_ramp:"抬起地面形成斜坡以应对滚石。",
 stone_path:"可覆盖一格机关，或耗3魔力、引导1.2秒铺成持续10秒的三格水上土路；下方积水与电源保留。",
 group_heal:"同时治疗附近同伴。",
 shockwave:"震退近身敌人并为自身施加护盾。",
 slam_wave:"震击敌人腿部并将其击退。",
 fan_stab:"对近身敌人连续刺击。",
 arrow_rain:"向目标区域倾泻箭雨。",
 ward_scroll:"消耗卷轴生成屏障以拦截滚石。",
 ward:"施展护身法术保护自身。"
};const roles={knight:'前排护卫',assassin:'近战突袭',ranger:'远程射手',breaker:'破坏机关',mage:'法术与地形',cleric:'治疗与救援'};
const gearNames={shield:'盾牌',dagger:'匕首',bow:'弓',hammer:'重锤',focus:'施法媒介',medical_kit:'医疗包',holy_symbol:'圣徽',bandage:'绷带',rune_scroll:'符文卷轴',ward_charm:'护身符',insulator:'绝缘符',boots:'轻靴',health_potion:'治疗药水',mana_potion:'魔力药水',probe_rod:'探板杆',probe_uses:'探板次数',rescue_rope:'救援绳索',smoke_flask:'烟雾瓶',tether_arrow:'缠索箭',disarm_tools:'拆卸工具'};
const missions={seek_treasure:'搜寻战利品',seek_machine:'调查摇奖机',hunt_owner:'追击 Aldren'};
const levelNames=['陌生','初识','熟悉','熟练'];
const groupNames={trap:'机关',hazard:'环境危险',head:'头部',body:'躯干',leg:'腿部',wing:'翼'};
const sourceNames={seen:'亲眼观察',hit:'实战接触',inspect:'检查',counter:'应对实践',squad:'队友报告',report:'公会情报'};
root.HeroInspector={create(panel){
 let owner='',sheet,refs={},activeTab='overview';
 function section(parent,label,cls){const e=make('section','hero-card '+(cls||''));e.append(make('h3','',label));parent.append(e);return e;}
 function activateTab(id,focus=false){
  if(!refs.tabButtons?.[id]||!refs.tabPages?.[id])return;
  activeTab=id;
  for(const key of Object.keys(refs.tabButtons)){
   const selected=key===id,b=refs.tabButtons[key],page=refs.tabPages[key];
   b.setAttribute('aria-selected',selected?'true':'false');b.tabIndex=selected?0:-1;
   page.hidden=!selected;
  }
  if(focus)refs.tabButtons[id].focus();
 }
 function build(h){
  owner=h.id;activeTab='overview';sheet=make('div','hero-sheet');panel.replaceChildren(sheet);
  const health=make('div','hero-health hero-fixed-header'),line=make('div','hero-health-line');
  refs.hp=make('b');refs.state=make('span','hero-state');line.append(refs.hp,refs.state);
  const bar=make('div','hero-health-track');refs.fill=make('i');bar.append(refs.fill);health.append(line,bar);
  refs.stats=make('div','hero-statline');health.append(refs.stats);sheet.append(health);
  refs.tabs=make('div','hero-tabs');refs.tabs.setAttribute('role','tablist');refs.tabs.setAttribute('aria-label','冒险者信息');
  refs.tabButtons={};refs.tabPages={};
  const pages=make('div','hero-tabpanels');refs.pages=pages;
  const tabDefs=[['overview','概览'],['combat','战斗'],['equipment','装备'],['familiarity','认识程度']];
  for(const [id,label] of tabDefs){
   const b=make('button','hero-tab');b.type='button';b.dataset.tab=id;b.id='hero-tab-'+id;b.setAttribute('role','tab');b.setAttribute('aria-controls','hero-page-'+id);b.setAttribute('aria-selected','false');b.tabIndex=-1;
   b.append(make('span','hero-tab-label',label));
   if(id==='familiarity'){refs.knowledgeCount=make('span','hero-tab-count','0');b.append(refs.knowledgeCount);}
   refs.tabs.append(b);refs.tabButtons[id]=b;
   const page=make('section','hero-tabpanel');page.id='hero-page-'+id;page.dataset.page=id;page.setAttribute('role','tabpanel');page.setAttribute('aria-labelledby',b.id);page.tabIndex=0;page.hidden=true;pages.append(page);refs.tabPages[id]=page;
   b.addEventListener('click',()=>activateTab(id));
   b.addEventListener('keydown',event=>{
    const ids=tabDefs.map(x=>x[0]),index=ids.indexOf(id);let next=null;
    if(event.key==='ArrowRight')next=ids[(index+1)%ids.length];
    else if(event.key==='ArrowLeft')next=ids[(index+ids.length-1)%ids.length];
    else if(event.key==='Home')next=ids[0];
    else if(event.key==='End')next=ids[ids.length-1];
    if(next){event.preventDefault();activateTab(next,true);}
   });
  }
  sheet.append(refs.tabs,pages);

  const overview=refs.tabPages.overview;
  refs.intentSection=section(overview,'当前行动','hero-overview-card');
  refs.intent=make('p','hero-intent');refs.intentSection.append(refs.intent);
  refs.effectsSection=section(overview,'状态效果','hero-overview-card');refs.effects=make('div','hero-effects');refs.effectsSection.append(refs.effects);
  refs.cargoSection=section(overview,'携带物品','hero-overview-card');refs.loot=make('div','hero-cargo');refs.cargoSection.append(refs.loot);

  const combat=refs.tabPages.combat;
  refs.weaknessSection=section(combat,'弱点提示','hero-overview-card');refs.weakness=make('p','hero-intent');refs.weaknessSection.append(refs.weakness);
  refs.defenseSection=section(combat,'防护与弱点','hero-overview-card');refs.defense=make('div','unit-resistances');refs.defenseSection.append(refs.defense);
  refs.skillsSection=section(combat,'战斗能力','hero-abilities');refs.skills=make('ul');refs.skillsSection.append(refs.skills);

  const equipment=refs.tabPages.equipment;
  refs.gearSection=section(equipment,'装备与增幅','hero-overview-card');refs.gearRows=make('div','hero-data-list');refs.gearSection.append(refs.gearRows);
  refs.supplySection=section(equipment,'补给','hero-overview-card');refs.supplies=make('div','hero-supply-list');refs.supplySection.append(refs.supplies);
  refs.squadSection=section(equipment,'小队','hero-overview-card');refs.squad=make('div','hero-data-list');refs.squadSection.append(refs.squad);

  const familiarity=refs.tabPages.familiarity;
  refs.knowledgeIntro=make('p','hero-knowledge-intro','认识程度来自亲眼观察、实战接触、检查和队友／公会情报。');familiarity.append(refs.knowledgeIntro);
  refs.knowledge=make('div','hero-knowledge-list');familiarity.append(refs.knowledge);
  refs.knowledgeNote=make('p','hero-knowledge-note','未列出的类型为陌生。认识不代表拥有破解技能。');familiarity.append(refs.knowledgeNote);
  activateTab(activeTab);
 }
 function updateText(node,value){
  const source=String(value??'');
  if(node.dataset.source!==source){node.dataset.source=source;node.textContent=source;}
 }
 function render(s,h,options={}){
  if(owner!==h.id||!sheet?.isConnected)build(h);
  const hp=Math.max(0,Math.ceil(h.hp)),max=Math.max(1,h.maxHp||1);
  updateText(refs.hp,`生命 ${hp} / ${max}`);refs.fill.style.width=Math.min(100,hp/max*100)+'%';refs.fill.classList.toggle('low',hp/max<.3);
  const rescue=h.ko&&s.heroes.some(a=>a.active&&!a.ko&&a.hp>0&&a.pendingAction?.id==='rescue'&&a.pendingAction.targetId===h.id);
  const state=h.escaped?'已撤离':h.ko?(rescue?'救援中':'倒地待救'):h.retreating?((h.carryingLoot||h.vaultGold>0)?'携宝撤退':'正在撤退'):!h.active?'尚未入场':(h.reclaimedGolem?'重型攻城魔偶':roles[h.cls]||'冒险者');
  updateText(refs.state,state);
  const statParts=[`攻击 ${h.atk}`];if(h.shield>0)statParts.push(`护盾 ${Math.ceil(h.shield)}`);if(['mage','cleric'].includes(h.cls))statParts.push(`魔力 ${h.mana||0}`);
  updateText(refs.stats,statParts.join(' · '));
  const cast=h.pendingAction&&S.HERO_SKILLS[h.pendingAction.id];
  const intent=h.ko?(rescue?'同伴正在救援，复起后会重新加入战斗。':'暂时无法战斗，同伴可能前来救援。'):h.escaped?'已离开宅邸。':h.retreating?((h.carryingLoot||h.vaultGold>0)?'正带着战利品寻找出口。':'正在向出口撤离。'):!h.active?'尚未进入战场。':cast?`正在施展${cast.name} · ${Math.max(0,h.pendingAction.remaining||0).toFixed(1)}秒`:h.actionLabel||missions[h.guildMission]||'探索宅邸';
  updateText(refs.intent,intent);
  const effects=S.getUnitEffects(s,'hero',h);refs.effectsSection.hidden=!effects.length;
  const effectKey=JSON.stringify(effects);if(refs.effects.dataset.key!==effectKey){refs.effects.dataset.key=effectKey;refs.effects.replaceChildren();
   for(const effect of effects){const e=make('span','effect-pill '+effect.type,effect.name+(effect.remain?` ${effect.remain.toFixed(1)}秒`:''));e.title=effect.detail;refs.effects.append(e);}}
  const item=h.carriedItemId&&S.getLootDef(h.carriedItemId),stolen=h.carryingLoot;
  const cargoKey=JSON.stringify([stolen?.chestName,stolen?.gold,h.carriedGold,h.carriedItemId,h.vaultGold,S.heroCargoLoad(h),S.heroCargoCapacity(h)]);
  if(refs.loot.dataset.key!==cargoKey){
   refs.loot.dataset.key=cargoKey;refs.loot.replaceChildren();
    const carryText=stolen?`携宝：${stolen.chestName||'战利品'} · ${stolen.gold||0}金`:`携带：${h.carriedGold||0}金${item?' · '+item.name.replace(/^【[^】]+】\\s*/,''):''}`;
    refs.loot.append(make('div','hero-cargo-row',carryText));   if(h.vaultGold>0)refs.loot.append(make('div','hero-cargo-row',`宝库财宝 ${h.vaultGold}金`));
   refs.loot.append(make('div','hero-cargo-load',`负重 ${S.heroCargoLoad(h).toFixed(1)} / ${S.heroCargoCapacity(h)}`));
  }
  refs.cargoSection.hidden=!stolen&&!h.carriedGold&&!item&&!(h.vaultGold>0);
  refs.cargoSection.classList.toggle('stolen',!!stolen||h.vaultGold>0);

  const ids=S.heroEquippedSkillIds(h),skillsKey=ids.join('|');
  if(refs.skills.dataset.key!==skillsKey){refs.skills.dataset.key=skillsKey;refs.skills.replaceChildren();
   for(const id of ids){
    const def=S.HERO_SKILLS[id];if(!def)continue;
    const row=make('li','hero-skill-row');row.dataset.skillId=id;
    row.append(make('b','hero-skill-name',def.name));
    const description=skillDescriptions[id]||def.desc||'普通攻击，无额外技能';
    row.append(make('p','hero-skill-desc',description));
    const stats=[];
    if(def.mana>0)stats.push(`${def.mana}魔力`);
    if(def.cast>0)stats.push(`引导${def.cast}秒`);
    if(def.cd>0)stats.push(`冷却${def.cd}秒`);
    if(stats.length)row.append(make('small','hero-skill-meta',stats.join(' · ')));
    refs.skills.append(row);
   }
   if(!ids.length)refs.skills.append(make('li','','普通攻击，无额外技能'));
  }
  updateText(refs.weakness,S.getHeroWeaknessHint(h));
  const defense=S.getHeroDefenseEntries(h),defenseKey=JSON.stringify(defense);
  if(refs.defense.dataset.key!==defenseKey){refs.defense.dataset.key=defenseKey;refs.defense.replaceChildren();
   for(const d of defense.filter(d=>d.percent!==0).sort((a,b)=>a.percent-b.percent)){
    const chip=make('div',d.percent<0?'weak':'resistant');chip.title=d.detail;
    const amount=d.percent<0?`弱 ${Math.abs(d.percent)}%`:d.percent>=100?'免疫':`抗 ${d.percent}%`;
    chip.append(make('span','',d.icon+' '+d.label),make('b','',amount));refs.defense.append(chip);
   }
   if(!refs.defense.children.length)refs.defense.append(make('span','','无特殊抗性'));
  }

  const knowledge=S.raidFamiliarityEntries(h),knowledgeKey=JSON.stringify(knowledge);
  updateText(refs.knowledgeCount,String(knowledge.length));
  if(refs.knowledge.dataset.key!==knowledgeKey){
   refs.knowledge.dataset.key=knowledgeKey;refs.knowledge.replaceChildren();
   if(!knowledge.length)refs.knowledge.append(make('div','hero-knowledge-empty','尚未认识具体机关或魔偶部件'));
   else for(const k of ['trap','hazard','head','body','leg','wing']){
    const entries=knowledge.filter(e=>e.kind===k);if(!entries.length)continue;
    const group=make('section','hero-knowledge-group');group.append(make('h4','',`${groupNames[k]} · ${entries.length}`));
    for(const e of entries){
     const row=make('div','hero-knowledge-row');
     const title=make('div','hero-knowledge-title');title.append(make('b','',e.name),make('span','hero-knowledge-level',levelNames[e.level]||'陌生'));row.append(title);
     const meter=make('div','hero-knowledge-meter');meter.setAttribute('aria-label',levelNames[e.level]||'陌生');
     for(let n=1;n<=3;n++)meter.append(make('i',n<=e.level?'filled':''));row.append(meter);
     const evidence=make('div','hero-knowledge-evidence');
     e.sources.forEach(source=>evidence.append(make('span','',sourceNames[source]||source)));
     row.append(evidence);group.append(row);
    }
    refs.knowledge.append(group);
   }
  }

  const equipment=(h.equippedGear||[]).map(id=>gearNames[id]||S.HERO_SKILLS[id]?.name||'特殊工具');
  if(h.antiShock)equipment.push('绝缘符');
  const amps=(h.ampSlots||[]).map(a=>S.getLootDef(a.id||a)?.name||'未知增幅');
  const gearRows=[['装备',equipment.length?equipment.join('、'):'无'],['增幅',amps.length?amps.join('、'):'无']];
  if(h.ampSlots?.length&&options.ampSummary)gearRows.push(['增幅效果',options.ampSummary]);
  const gearKey=JSON.stringify(gearRows);
  if(refs.gearRows.dataset.key!==gearKey){refs.gearRows.dataset.key=gearKey;refs.gearRows.replaceChildren();
   for(const [label,value] of gearRows){const row=make('div','hero-data-row');row.append(make('b','',label),make('span','',value));refs.gearRows.append(row);}
  }
  const charges=Object.entries(h.charges||{}).filter(([,n])=>n>0).map(([id,n])=>({name:gearNames[id]||'消耗品',count:n}));
  const supplyKey=JSON.stringify(charges);
  if(refs.supplies.dataset.key!==supplyKey){refs.supplies.dataset.key=supplyKey;refs.supplies.replaceChildren();
   if(!charges.length)refs.supplies.append(make('span','hero-muted','无携带补给'));
   else for(const c of charges){const pill=make('div','hero-supply-pill');pill.append(make('span','',c.name),make('b','',`×${c.count}`));refs.supplies.append(pill);}
  }
  refs.supplySection.hidden=!charges.length;
  const squad=(s.guildSquads||[]).find(q=>q.id===h.squadId),order=squad?.lastOrder?.kind;
  const squadKey=JSON.stringify([h.squadId,h.guildPartyIndex,h.squadIsLeader,order]);
  if(refs.squad.dataset.key!==squadKey){refs.squad.dataset.key=squadKey;refs.squad.replaceChildren();
   if(!h.squadId)refs.squadSection.hidden=true;
   else{
    refs.squadSection.hidden=false;
    const orderText=order==='fall_back'?'战损撤退':order==='cover_caster'?'掩护施法或救援':'协同推进';
    const row=make('div','hero-data-row');row.append(make('b','',`第${h.guildPartyIndex||'?'}小队`),make('span','', (h.squadIsLeader?'队长 · ':'')+orderText));refs.squad.append(row);
   }
  }
 }
 return {render,setTab:activateTab};
}};
})(window);