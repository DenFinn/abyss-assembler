(function(){
 'use strict';
 const pairs=`
手／脚冻结分别结算，持续{{0}}秒。|Arms and feet freeze independently for {{0}}s.
黑铁讨伐队踏入迷宫！自由改造墙门/设施与陷阱，摸索迷宫布防之道|The Iron expedition enters! Experiment with walls, doors, devices and traps.
冒险家已逐渐熟悉迷宫地形，且城镇响应 Aldren 的行动派出青铜历练强敌（解锁⚡高压电陷阱）|The town sends experienced Bronze adventurers. Shock Floor unlocked.
历经多轮交锋与劫掠警戒，白银老手全员流派成型且更有经验！|Seasoned Silver adventurers arrive with developed specialties.
驻守/SHIFT 至此格的魔偶自动进入【潜伏埋伏态】。|Golems stationed here enter ambush mode.
灼烧经过勇者，但会将其上的尸体烧成焦灰。|Burns passing adventurers and reduces bodies to ash.
照亮迷宫，让附近魔偶的攻击间隔缩短12%。|Lights the dungeon and reduces nearby golem attack intervals by 12%.
📜 公会收到实地报告：有人亲眼发现房间被新砌石墙封住；下次讨伐可准备拆墙工具。|📜 The guild received a report of newly sealed rooms. The next expedition may bring demolition tools.
🌋熔岩持续灼烧|🌋 Burning in Lava
🕳魔偶下坠|🕳 Golem Falling
🌋熔岩坑底灼烧|🌋 Lava at Pit Bottom
🕳坑底受困|🕳 Trapped in Pit
坑口被圆石堵住|Boulder Blocks Pit Exit
🪢魔偶爬出陷坑|🪢 Golem Climbing Out
🕳 翻板下落中|🕳 Falling Through Trapdoor
🕳 翻板陷落!|🕳 Trapdoor Fall!
避开伸出的尖刺|Avoiding Exposed Spikes
避开已发现的陷坑|Avoiding Known Pit
🕳 翻板张开!|🕳 Trapdoor Open!
🌋熔岩|🌋 Lava
🕳深坑|🕳 Deep Pit
🕳 下坠中|🕳 Falling
🌋 冒险者坠入地热熔炉重伤倒地；同队牧师可救援，否则按卷轴机制撤离。|🌋 Adventurer downed in the geothermal furnace. A squad cleric may rescue them; otherwise a scroll can extract them.
🕳 深坑坠落造成重伤。|🕳 Severe Fall Injury
🌋熔岩坑底持续灼烧|🌋 Burning in Lava Pit
🪢坑底受困|🪢 Trapped in Pit
🌋熔岩灼烧 · 等待救援|🌋 Burning in Lava · Awaiting Rescue
🕳 坑底待援|🕳 Awaiting Pit Rescue
冰层封住坑口|Ice Seals Pit Exit
活塞堵住坑口|Piston Blocks Pit Exit
破坏活塞 · 救援队友|Breaking Piston to Rescue Ally
从坑内撬开翻板|Opening Hatch from Below
从外部撬开翻板|Opening Hatch from Outside
翻板被撬开|Hatch Forced Open
💧坑底缺氧|💧 Running Out of Air
💧溺水|💧 Drowning
等待坑沿通行|Waiting for a Clear Pit Rim
🕳 久候无援的冒险者使用应急卷轴撤离。|🕳 A stranded adventurer waited in vain and used an emergency escape scroll.
🪢攀爬坑沿|🪢 Climbing Pit Edge
攀出陷坑|Climbing Out of Pit
🪢放绳救援|🪢 Rope Rescue
🪢队友垂绳!|🪢 Ally Lowered a Rope!
🪢 同队队员耗费一副绳索，提前让坑底伤员攀上坑沿。|🪢 Squadmate spent a rope to help the casualty climb out early.
🪢准备救援绳|🪢 Preparing Rescue Rope
⚠听到翻板卡榫·险步!|⚠ Trapdoor Click! Sidestep!
💨翻板启动·侧跃|💨 Trapdoor Triggered · Side Leap
👁️发现带电积水|👁️ Live Water Spotted
🛡绝缘抵消!|🛡 Insulation Block!
攻击宝箱怪|Attacking Mimic
⚠翻板卡榫响动!|⚠ Trapdoor Latch Click!
⚙ 地板卡榫松动，0.45秒后翻开！|⚙ Trapdoor Opens in 0.45s!
🪨 铁刺被碾平|🪨 Spikes Crushed
🪨 弹刺装置压坏!|🪨 Spike Mechanism Crushed!
🪨⚡ 滚石碾坏电陷阱，引发一次失控放电！|🪨⚡ Boulder Crushed Shock Floor! Uncontrolled Discharge!
避开活塞夹击|Avoiding Piston Crush
破坏活塞|Breaking Piston
绕向活塞侧面|Flanking Piston
等待活塞收回|Waiting for Piston to Retract
活塞挤压 -{{0}}|Piston Crush -{{0}}
💨活塞弹飞!|💨 Launched by Piston!
圆石卡住 · 出路太窄|Boulder Stuck · Exit Too Narrow
⚙活塞推回同一颗石球|⚙ Piston Pushed the Same Boulder Back
活塞撞击|Piston Impact
🪨撞墙 -{{0}}|🪨 Wall Impact -{{0}}
🪨碰壁停下 · 通道受阻|🪨 Stopped at Wall · Route Blocked
🪨实体撞击 -{{0}}|🪨 Impact -{{0}}
🪨撞落吊架 -{{0}}|🪨 Knocked Off Rail -{{0}}
🪨悬挂撞击 -{{0}}|🪨 Suspended Impact -{{0}}
🪨失重轰飞 -{{0}}|🪨 Airborne Impact -{{0}}
🪨速度撞击 -{{0}}|🪨 High-speed Impact -{{0}}
石球撞上冒险者|Boulder Hit Adventurer
🪨碾压 -{{0}}|🪨 Crush -{{0}}
石球滚过冒险者·碾压|Boulder Rolled over Adventurer
💥石球坠坑二次撞击!|💥 Boulder Pit Impact!
🪨 石球接着坠入坑底，造成二次撞击（敌我不分）！|🪨 Boulder fell into the pit for a second impact. Can hit allies.
🪨石球沉入坑底|🪨 Boulder Sank into Pit
🪨石球坠入翻板!|🪨 Boulder Fell Through Trapdoor!
🪨两石弹性碰撞|🪨 Boulders Collided
🦴沉重残骸撞击|🦴 Heavy Wreckage Impact
⚙飞散零件撞击|⚙ Flying Part Impact
滚石钝击|Boulder Blunt Impact
🪨越过地脊!|🪨 Over the Ridge!
🪨实体石球撞盾回弹|🪨 Boulder Rebounded off Shield
💥岩盾碎石!|💥 Stone Shield Shattered!
🪨巨石落地!|🪨 Boulder Landed!
🪜 顺坡狂碾暴走!|🪜 Downhill Boulder Rush!
🪜 逆坡受阻|🪜 Uphill Blocked
💥撞坏家具，滚石碎裂|💥 Furniture Smashed · Boulder Shattered
💥撞墙碎裂|💥 Shattered against Wall
💨寻找侧边避难处|💨 Seeking Side Cover
冒险者发现滚石，寻找可以抵达的侧边缺口|Adventurer spotted a boulder and is seeking reachable side cover.
向侧边缺口避让|Moving into Side Opening
在侧边等待石球通过|Waiting for Boulder to Pass
维持石障 / 避让落点|Holding Stone Barrier / Avoiding Landing Point
❗滚石来袭!|❗ Incoming Boulder!
勇者发现滚石：向侧面寻找掩护|Boulder spotted; seeking side cover
💨试图侧避!|💨 Attempting Sidestep!
寻找侧翼掩护|Seeking Flank Cover
沿走廊后撤|Retreating Down Corridor
举盾硬抗滚石|Bracing Shield against Boulder
无路可躲|No Escape Route
只能在布防时拆除宅邸大门|Remove the estate gate during preparation
宅邸大门已经拆除|Estate gate already removed
大门已拆除|Gate Removed
🔨 宅邸大门已拆除，回收2建材；门洞不再阻挡通行，可重新建造双格门。|🔨 Gate removed. Recovered 2 Materials. Passage open; a double door can replace it.
宅邸大门已拆除，回收2建材|Gate removed. Recovered 2 Materials.
大门已拆除，请用施工菜单重新建造双格门|Gate removed. Build a double door in Construction.
等这一批结束后才能修门|Repair the gate after this battle
大门完好且已上锁|Gate intact and locked
修复并重新上锁需要 8 金|Repairing and relocking costs 8g
有人站在门洞里，请先移开|Clear the doorway first
大门已经拆除|Gate already removed
战斗中无法隔空操纵这扇大门|Send someone to operate this gate during battle
大门操作完成 · 门旁驻守|Gate Order Complete · Holding Nearby
🚪 大门操作取消：{{0}}|🚪 Gate Order Cancelled: {{0}}
战斗中才能派人操作大门；布防时直接点开关按钮|Send an operator in battle. During preparation, use the gate buttons directly.
无效的开关指令|Invalid toggle order
大门已经处于该状态|Gate already in that state
门体或门锁已损坏，需在准备阶段修复|Gate or lock damaged. Repair during preparation.
门轴冷却中|Gate Hinges Cooling Down
已经有人在操作大门，可先取消现有指令|Gate operator already assigned. Cancel that order first.
找不到可用的魔偶|No available golem
Aldren 现在无法操作大门|Aldren cannot operate the gate now
魔偶断腿或正在操作摇奖机|Golem has broken legs or is using the slot machine
操作员无法走到门旁把手，请先清理道路|Clear a route to the gate handle
🚪 前往门边控制把手|🚪 Approaching Gate Handle
开门|Open Gate
关门|Close Gate
正在前往门旁；操作需1.5秒，完成后冷却5秒|Approaching gate. Operation takes 1.5s, then 5s cooldown.
没有正在执行的大门指令|No active gate order
玩家取消|Cancelled by Player
已撤回大门操作命令|Gate order withdrawn
门锁状态已经改变|Lock state changed
操作员无法继续|Operator cannot continue
通往门边的路线受阻|Route to Gate Blocked
🚪 大门开启|🚪 Gate Open
🔒 大门关闭|🔒 Gate Closed
🚪 门闩打开，守军可以出击！|🚪 Gate Unlatched · Defenders Can Move Out!
🔒 门闩落下，大门重新封锁通道！|🔒 Gate Latched · Passage Blocked!
避开地刺·转移开锁位置|Avoiding Spikes · Repositioning to Pick Lock
远程轰击大门·施法中|Casting at Gate
正在开锁|Picking Lock
盗贼撬开了宅邸大门！大门尚有耐久，但门锁已被打开。|Thief picked the gate lock! The gate still has HP, but is unlocked.
正在破门|Breaking Gate
大门被砸开了！冒险者进入宅邸。|Gate smashed open! Adventurers enter the estate.
等这一批结束后才能关门|Close the gate after this battle
门体或门锁已损坏，需要修门|Gate or lock damaged. Repair needed.
🛡举盾|🛡 Shield Raised
护卫靠拢|Guards Closing In
🔍 探杆敲击地板|🔍 Probing Floor
🔍机械地板接缝暴露|🔍 Trap Seams Exposed
🔎 盗贼识破翻板机关，提醒了队友。|🔎 Thief spotted a trapdoor and warned the squad.
🔍 停步探查地板|🔍 Stopping to Probe Floor
🔍检查地板接缝|🔍 Checking Floor Seams
瞄准机关|Aiming at Mechanism
识破隐藏机关|Hidden Trap Spotted
🔎机关暴露!|🔎 Trap Exposed!
🔎 高阶游侠消耗报点技能，为小队标出一处陷阱。|🔎 Veteran ranger used a skill to mark a trap for the squad.
等待侦查确认|Waiting for Scout Confirmation
瞄准绞盘·提前放石|Aiming at Winch · Early Release
瞄准暴露的机关|Aiming at Exposed Trap
岩板消散·翻板重新裸露|Stone Bridge Faded · Trapdoor Exposed
岩板崩解·铁刺再现|Stone Bridge Crumbled · Spikes Exposed
拆除脚前尖刺·正在挥锤|Disarming Spikes · Hammering
铺设临时岩板·吟唱|Casting Temporary Stone Bridge
🛡举盾警戒·等岩板|🛡 Guarding · Waiting for Bridge
🛡警戒·等岩板|🛡 Waiting for Bridge
警戒·等岩板|Guarding · Waiting for Bridge
⏳等法师铺路|⏳ Waiting for Mage's Bridge
危险地面过多·撤退|Too Much Hazardous Ground · Retreating
⚠伤重，放弃突破!|⚠ Too Wounded to Advance!
⚠ 发现危险地砖|⚠ Hazardous Floor Spotted
🗡 踏上铁刺!|🗡 Stepped on Spikes!
🔥 烈焰灼烧!|🔥 Burning!
⚠ 警报！冒险者已突破防线，开始攻击 Aldren！|⚠ Defenses Breached! Aldren Is Under Attack!
⚔准备挥击|⚔ Strike Wind-up
⚠挥击被打断|⚠ Strike Interrupted
⚔挥击|⚔ Strike
🛡盾击打断|🛡 Shield Bash Interrupt
⚔挥击命中|⚔ Strike Hit
💨侧步避箭|💨 Sidestepping Arrow
💨侧避弹道!|💨 Projectile Sidestep!
锁扣松开|Latch Released
铁处女失去控制|Iron Maiden Disabled
铁处女卡在障碍物上|Iron Maiden Blocked by Obstacle
⛓️铁处女关笼 · 求援|⛓️ Caged · Calling for Help
⛓️关笼压伤 · 可被队友打断|⛓️ Crushing · Allies Can Interrupt
⛓️合拢 -{{0}}|⛓️ Cage Crush -{{0}}
⛓️ 铁处女完成处刑；未获救的冒险者退出本场战斗。|⛓️ Iron Maiden finished crushing its captive. Adventurer out of the fight.
接近石化队友|Approaching Petrified Ally
解除石化|Freeing Petrified Ally
🛡️破开铁处女锁扣|🛡️ Breaking Cage Latch
🛡️队友破锁救援|🛡️ Ally Breaking Cage Open
🛡️准备破除铁处女锁扣|🛡️ Preparing to Break Cage Latch
🛡️队友赶来救援|🛡️ Ally Coming to Rescue
⛓️铁处女关笼！|⛓️ Cage Closing!
⛓️锁链牵引|⛓️ Dragged by Chain
👁️断件还能接回?|👁️ Those Parts Can Be Reattached?
散件-{{0}}|Part -{{0}}
💥残件被砸毁|💥 Dropped Part Destroyed
冒险者击碎了地上的魔偶残件。|Adventurer destroyed a dropped golem part.
⚒破坏残件|⚒ Destroying Dropped Part
⚒接近散件|⚒ Approaching Dropped Part
🏹瞄准散件|🏹 Aiming at Dropped Part
⚒准备砸毁残件|⚒ Preparing to Smash Part
💥失重撞墙 -{{0}}|💥 Airborne Wall Impact -{{0}}
🌀撞飞连撞 -{{0}}|🌀 Chain Collision -{{0}}
🌗失重 5s|🌗 Weightless 5s
侦察先锋先行|Scout Advancing First
前卫开路|Vanguard Leading
❄冰封冻结|❄ Frozen Solid
💫滑倒|💫 Slipped
🟡踩中黏胶|🟡 Stepped in Glue
❄脚部冻结 · 原地迎战|❄ Feet Frozen · Fighting in Place
受阻 · 卷轴撤离|Blocked · Scroll Escape
携宝逃脱!|Escaped with Loot!
冒险者撤退|Adventurer Retreating
卷轴强行逃脱!|Emergency Scroll Escape!
赶往救护|Moving to Rescue
等待飞行魔偶落地 · 保护队友|Waiting for Flying Golem to Land · Covering Allies
💥 发电机损毁!|💥 Generator Destroyed!
⚠ 警戒机关声响|⚠ Alerted by Mechanism Noise
🔍正在尝试打开宝箱|🔍 Opening Chest
🔍发现箱盖齿缝 · 避开|🔍 Teeth under Lid Spotted · Avoiding
🔎 白金刺客靠近检查时识破宝箱怪，未被偷袭。|🔎 Platinum assassin inspected the chest and spotted the mimic.
😈宝箱怪咬合！|😈 Mimic Bite!
试图开启伪装宝箱，遭到宝箱怪咬击！|Opened a disguised chest and was bitten by a mimic!
💰偷走宝箱逃跑!|💰 Escaping with Stolen Chest!
搜寻无果·撤离向公会汇报|No Loot Found · Withdrawing to Report
破拆|Demolition
↪ 堵路·重新查路|↪ Blocked · Rerouting
前路受阻·尝试撤出|Route Blocked · Trying to Withdraw
通道拥挤|Passage Crowded
道路封闭|Route Sealed
掩体探身 · 准备攻击|Peeking from Cover · Preparing Attack
掩体探身 · 暴露中|Peeking from Cover · Exposed
缩回掩体|Returning to Cover
近身墙体挡住射界|Nearby Wall Blocks Shot
🔥破门火球 -{{0}}|🔥 Breaching Fireball -{{0}}
🏹绞盘提前松开!|🏹 Winch Released Early!
🏹机关被拆!|🏹 Trap Disarmed!
🔥火球落点!|🔥 Fireball Impact!
🟨厚胶铺开 · 粘住脚步|🟨 Glue Spread · Feet Stuck
◇法术反弹!|◇ Spell Reflected!
箭矢|Arrow
物理打击|Physical Strike
试射接触|Test Shot Contact
🛡挡住锁链!|🛡 Chain Blocked!
⛓️被锁链抓住!|⛓️ Chained!
🏹绊索减速 2.3s|🏹 Tether Slow 2.3s
🔮秘法弹|🔮 Arcane Bolt
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
