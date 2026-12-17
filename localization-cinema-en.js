(function(){
 'use strict';
 const pairs=`
骑士|Knight
破墙手|Breaker
牧师|Cleric
游侠|Ranger
法师|Mage
刺客|Assassin
王室宣读征召令，任命讨伐队长。|The royal summons names an expedition commander.
队长卸下兵器，空手上前候命。|The commander sets aside his weapon and steps forward.
队长面向国王，右膝跪地，双手安放在膝前。|He kneels before the king.
国王以礼仪剑轻触队长的右肩。|The king touches his right shoulder with the ceremonial sword.
国王抬剑离开肩部，准备另一侧的授封。|The king raises the sword for the other shoulder.
礼仪剑轻触左肩，完成册封仪式。|The sword touches his left shoulder. The ceremony is complete.
国王收回礼仪剑，队长保持跪姿。|The king withdraws the sword. The commander remains kneeling.
礼毕，队长起身。|The commander rises.
侍从递交委任状：率领讨伐队，制止劫掠。|An attendant presents his orders: lead the expedition and stop the raids.
第 {{0}} 关 · 队长领命离殿，带领 {{1}} 名冒险者{{2}}出发。|Stage {{0}} · The commander departs with {{1}} adventurers{{2}}.
与改造魔偶| and a modified golem
公会张贴调查委托，队长摊开上一关的战报。|The guild posts an investigation. The leader reviews the last battle report.
城镇挂出悬赏，队长接下制止劫掠的委托。|The town offers a bounty. The leader accepts the task of stopping the raids.
恶名惊动公会：招募有实战经验的高阶冒险者。|Growing Infamy draws veteran recruits from the guild.
{{0}}：队长招募{{1}}补足队伍。|{{0}}: the leader recruits {{1}} to complete the squad.
队长核对战报，拟定本次进军方案。|The leader studies the report and plans the next advance.
{{0}}{{1}}应募，与队长会合。|{{0}} {{1}} joins the leader.
队员|Squad Member
第 {{0}} 关 · {{1}} 名冒险者{{2}}整队出发，目标锁定{{3}}{{4}}。|Stage {{0}} · {{1}} adventurers{{2}} set out for {{3}}{{4}}.
（先遣魔法探子已出发）|(A magic scout is already on the way)
出征 {{0}}只 · {{1}}{{2}}只尚存|Sent {{0}} · {{1}}{{2}} surviving
守军 {{0}}/{{1}} · 金币 {{2}}|Defenders {{0}}/{{1}} · Gold {{2}}
劫掠归来 · +{{0}} 金币|Raid Complete · +{{0}}g
归来 {{0}}只 · 战死 {{1}}只 · 未归 {{2}}只 · 守军倒下 {{3}}人|Returned {{0}} · Destroyed {{1}} · Missing {{2}} · Enemy Defenders Down {{3}}
兵力估值 {{0}} · 估算损失 {{1}} · 估算净收益 {{2}}|Team Value {{0}} · Estimated Loss {{1}} · Estimated Net {{2}}
夺取财物后撤离。|Withdraw after taking the loot.龙爪抓住守军并升空，守军正在挣扎。|A clawed golem lifts a struggling defender.
守军从空中坠落。|A defender falls from the sky.

魔偶撤退。|Golems withdrawing.
前方魔偶接近财物，迎战守备人员。|The front golem approaches the loot and engages the guards.
飞行突袭，越过防御设施。|Flying golems bypass the defenses.
地面队伍攻打城门。|Ground team attacks the gate.
魔偶队伍接近目标。|The golems approach their target.
治疗祭坛|Healing Altar
防御祭坛|Defense Altar
攻击祭坛|Attack Altar
💨 紧急撤退|💨 Emergency Retreat
战术撤退 · 全员生还|Tactical Retreat · Everyone Survived
已下令全员撤退！|Full Retreat Ordered!
【优先集火】|[Focus Fire]
【远程骚扰】|[Skirmish]
魔偶被击落，携带的财物掉落。|A golem falls, dropping its loot.
魔偶分别运送财物与受损同伴。|The golems carry loot and damaged companions home.
其他魔偶前往拾取掉落的财物。|Other golems move to recover the dropped loot.
携带财物撤退，仍需经过守军火力。|Retreating with loot through enemy fire.
空中远程攻击或俯冲，清除守军。|Aerial shots and dives strike the defenders.
魔偶与守军交战。|Golems engage the defenders.
地面魔偶攻打内侧铁栅，承受守军射击。|Ground golems attack the inner bars under enemy fire.
地面魔偶攻打城门。|Ground golems attack the gate.
飞行魔偶越过防御，守军远程射击。|Flying golems cross the defenses under ranged fire.
✨ 奇遇：{{0}}|✨ Discovery: {{0}}
⚠ 意外：{{0}}|⚠ Mishap: {{0}}
{{0}}只魔偶采集归来|{{0}} Golems Return from Gathering
建材 +{{0}}　金币 +{{1}}|Materials +{{0}} · Gold +{{1}}
✨ 途中奇遇：{{0}}|✨ Discovery Along the Way: {{0}}
⚠ 途中意外：{{0}}|⚠ Mishap Along the Way: {{0}}
魔偶队伍前往林地。|The golems head into the woods.
采集建材和矿物。|Gathering materials and minerals.
{{0}}只魔偶携带物资返回宅邸。|{{0}} golems bring supplies home.
林间小路|Woodland Trail
山间小路|Mountain Trail
宅邸外|Outside the Estate
郊外道路|Country Road
城镇外围|Town Outskirts
目的地|Destination
守卫反击，魔偶被撞飞，没能回来。|A guard strikes back. The golem is knocked away and does not return.
第 {{0}} 处拦截：魔偶击退沿途守军，继续推进。|Encounter {{0}}: the golem drives off the guards and advances.
第 {{0}} 处拦截：守卫反击，魔偶受伤。|Encounter {{0}}: the guards strike back, damaging the golem.
抵达林地，砍伐路边的第一棵树。|At the woods, the golem fells its first tree.
抵达采石点，击碎路边的岩石。|At the quarry, the golem breaks the first rock.
在城镇外观察路线，记录情报。|Scouting routes outside town.
在城镇工地搬运石料、砌墙务工。|Hauling stone and building walls at the town worksite.
岩石碎裂，魔偶收集石料。|The rock breaks. The golem gathers the stone.
树木倒下，魔偶收集木材。|The tree falls. The golem gathers the timber.
抵达目标，收取本次战利品。|The golem reaches the target and collects the loot.
沿来路返回宅邸，带回本次所得。|Following the road home with the haul.
{{0}}：魔偶沿道路前进{{1}}。|{{0}}: the golem follows the road{{1}}.
，寻找前往目标的路线|, seeking a route to the target
，前往作业地点| toward the worksite
建材 +{{0}}|Materials +{{0}}
建材 +{{0}} · {{1}}|Materials +{{0}} · {{1}}
带着建材 {{0}}{{1}} 和矿物返回宅邸。|Returning home with {{0}}{{1}} Materials and minerals.
{{0}} · {{1}} 人 · {{2}} 入口|{{0}} · {{1}} Units · {{2}} Entrances
第 {{0}} 关招募 · {{1}} 人 · {{2}} 名专长调整|Stage {{0}} Recruitment · {{1}} Units · {{2}} Specialists Adapted
战报调整：{{0}}。|Report-based Changes: {{0}}.
{{0}}{{1}} 阵容：{{2}}。|{{0}}{{1}} Roster: {{2}}.
保留原定分工。|Original roles retained.
王室动向|Royal Orders
公会精锐集结|Guild Elites Assemble
城镇悬赏动向|Town Bounties
关间纪事 · {{0}}|Between Stages · {{0}}
关间纪事 · 派遣回放|Between Stages · Expedition Replay
关间纪事 · 派遣实况|Between Stages · Expedition Live
行程动画 · 可跳过动画，或继续关间操作。|Skip the scene or continue preparing.
公会仅根据返回战报调整专长；招募阵容会用于下一关。|The guild adjusts its lineup based on battle reports. These recruits deploy next stage.
战死|Destroyed
未归|Missing
受损归来|Returned Damaged
完好归来|Returned Intact
· +{{0}}金|· +{{0}}g
已保存 {{0}}|Saved {{0}}
翻板陷坑 · 熔岩|Lava Trapdoor
，发现蝠巢侧室！另得蝠翼×1|; found the Bat Roost! +1 Bat Wings
，发现《铁壁硬化》武技书×1（见战利品背包）|; found Iron Guard ×1 (in Loot)
{{0}}个机关，点击右侧「编为N组」按钮|{{0}} traps selected. Choose Assign Group on the right.
{{0}}个机关，点击右侧编组按钮|{{0}} traps selected. Assign a group on the right.
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
