(function(){
  'use strict';
  const pairs=`
攻击或爆炸|attacks or explosions
🪨碰壁反弹|🪨 Wall rebound
瞄准炸弹|Aiming at bomb
被火焰击爆|detonated by fire
碰敌、3秒到期或耐久归零爆炸。攻击可改向，冰面滑行。友伤减半；未分离时头毁或引燃可炸毁整机。|Explodes on contact, after 3s, or at zero HP. Hits redirect it; slides on ice. Half friendly damage. Destruction or ignition while attached may destroy the golem.
👁发现 Aldren！|👁 Aldren Spotted!
🧱发现砌死的通路|🧱 Blocked Route Found
摇奖机被冒险者搬出地下城。|Adventurers carried the slot machine out of the dungeon.
🌀应急卷轴撤离|🌀 Emergency Scroll Escape
王国破甲锤|Royal Armorbreaker
序章初代守卫 · 摇奖机旁待命|First Golem · Waiting by Slot Machine
驻守 · 小范围接敌后归位|Hold · Engage Nearby, Then Return
用卷轴带走|Taken by Scroll
搬出|Carried Away
当前没有等待处理的金币箱失窃|No unresolved gold theft
Aldren 接受了这次失窃，继续守卫摇奖机和住所。|Aldren accepts the loss and keeps defending his home and machine.
摇奖机不在可受误伤的战斗状态|The machine cannot take friendly fire right now
💥 摇奖机遭战斗误伤彻底损毁；失去制造魔偶的能力。坏结局。|💥 Friendly fire destroyed the slot machine. No more golems. Defeat.
失控滚石|Loose Boulder
战场火球|Stray Fireball
只有在布防期、机器尚未彻底损毁时才能维修|Repair during preparation, before the machine is completely destroyed
摇奖机已经完好|Machine needs no repairs
未知维修方式|Unknown repair method
🔧 摇奖机已在布防期修理完好；再次战斗仍可能被误伤。|🔧 Machine repaired. It can still take friendly fire in battle.
摇奖机落在现场，尚未被带出地下城。|The machine was dropped here. It has not left the dungeon.
搬运摇奖机准备中|Preparing to Lift Slot Machine
协助搬运摇奖机|Helping lift the slot machine
等待同伴搬运|Waiting for carrying partner
两名冒险者发现摇奖机，尝试搬走。|Two adventurers found the slot machine and are attempting to lift it.
两名冒险者已搬起摇奖机，正在撤离！|Two adventurers have lifted the slot machine and are escaping!
冒险者已搬起摇奖机，正在撤离！|Adventurers are carrying the slot machine away!
冒险者试图搬起摇奖机，但未能拆开固定装置。|Adventurers tried to lift the machine but could not release its mounts.
冒险者发现摇奖机，尝试搬走。|Adventurers found the machine and are trying to seize it.
不是可损坏的玩家墙体|Not a destructible built wall
❄🔥冷热崩裂|❄🔥 Thermal Fracture
🔥❄骤冷崩裂|🔥❄ Cold-shock Fracture
❄石砖霜冻|❄ Frozen Brickwork
🪵木障崩塌，通路已经打开。|🪵 Barricade collapsed. Passage open.
🧱砖墙受物理破坏，露出新的通路。|🧱 Wall smashed open. New passage exposed.
已实地搜查可疑目标，未找到可带走的战利品，开始撤离。|Searched the suspected target. No loot found; withdrawing.
搜查|Searching
可疑宝箱位置|Suspected Chest Position
，未发现可带走的宝物。|; found no loot to take.
🪓 工具不足·缓慢凿石|🪓 Poor Tools · Chipping Slowly
❄🔥筹备冷热崩墙|❄🔥 Preparing Thermal Breach
重锤拆除路障|Hammering Barricade
重锤破拆砖墙|Hammering Wall
接近阻路机械闸门|Approaching Blocking Gate
破拆阻路闸门|Breaking Gate
无效零件槽|Invalid part slot
需要一只在场、空闲的存活魔偶|Choose an idle, living golem on the field
龙躯自带翅膀，无法装配外接翼|Dragon body has built-in wings; cannot add others
核心躯干必须用另一件躯干替换，不能取空|Replace the body with another; it cannot be left empty
库存没有这件可用的零件|No usable copy of this part in storage
已经装配了这件零件|This part is already fitted
该槽没有可拆卸的完好零件|No intact part to remove from this slot
战前|Before Battle
换装|Refit
；所有零件原有损伤保留。|; existing part damage is preserved.
⚡ 警告：积水漫入地热发电机导致短路！全场所有用电设施已停机！|⚡ Water shorted a geothermal generator! All powered devices have stopped.
这件家具已经拆除了|This furniture has already been removed
座椅上或路上有人，请让他先起身再拆除|Someone is using or approaching the seat. Move them first.
请在战前修复或重建家具|Repair or rebuild furniture before battle
没有可修复的家具|No furniture needs repairs
家具原址被占用，请先移开角色或设施|Furniture sites blocked. Move units or devices first.
重建会封死入口到 Aldren 或宝箱的通路，请先留出路|Rebuilding would block access to Aldren or a chest. Leave a route open.
找不到这件家具|Furniture not found
空的宝箱只能拆除|Empty chests can only be removed
家具完好，无需修复|Furniture needs no repairs
只能在关间休整或战前修复魔偶|Repair golems before battle or between stages
请选中仍存活的魔偶|Select a living golem
原生生物不属于魔偶，无法维修|Living creatures cannot be repaired
请等这一批战斗结束后再收殓遗骸|Clear wreckage after this battle
只能收殓已经死亡的魔偶或天然魔物|Only dead golems or creatures can be cleared
，回收1份普通建材|; recovered 1 standard Material
只有布防期间，Aldren 才能对己方魔偶挥击|Aldren can strike allied golems only during preparation
魔偶不能主动攻击友军|Golems cannot deliberately attack allies
目标不是在场的存活单位|Target is not a living unit on the field
Aldren 需要起身、站稳且没有其他任务才能挥击|Aldren must be standing still and idle to strike
距离太远，先让 Aldren 靠近再互动|Too far away. Move Aldren closer first.
墙体或家具挡住了目标|Wall or furniture blocks the target
，它已经倒下|; it has already fallen
Aldren 挥击了这只魔偶|Aldren struck the golem
完整魔偶的部件不能直接自由互换|Cannot freely swap parts between complete golems
当前阶段无法互换|Cannot swap parts now
需要两只在场魔偶才能互换部件|Need two golems on the field to swap parts
原生魔物不能拆换部件|Creatures have no replaceable parts
⚠载件掉落|⚠ Cargo Dropped
幸存的史莱姆倒下了。|The surviving slime has fallen.
⚠石翼收回 · 冷却中|⚠ Wings Folded · Cooling Down
⚠受到攻击，战场换腿被打断|⚠ Damage Interrupted Leg Refit
⚠换腿中断|⚠ Leg Refit Interrupted
⚠受到攻击，拾件被打断|⚠ Damage Interrupted Recovery
受到强力攻击|Hit by a Heavy Attack
📦 携带物掉落|📦 Cargo Dropped
🛡正面盾挡|🛡 Frontal Block
⚠盾阵被压制|⚠ Guard Suppressed
🪽 翼-|🪽 Wings -
躯干存活，将依靠腿继续作战。|Body intact; continues fighting on its legs.
腿也已断，只能依靠原有爬行规则。|Legs also broken; can only crawl if the body allows.
🪨湿冷骤热 · 岩壳开裂|🪨 Thermal Shock · Shell Cracked
⚠ 石像鬼岩翼遇湿冷后骤热开裂，短时失去普通箭矢防护；机芯仍能受电击。|⚠ Heat cracked the chilled stone wings. Arrow protection lost temporarily; core remains vulnerable to shock.
🔥❄骤冷开裂|🔥❄ Cold Shock · Cracked
🪨 石像鬼岩壳先受热、再遭真实冰霜术骤冷开裂4秒。|🪨 Frost shocked the heated shell, cracking it for 4s.
失去头脑只能盲爬一小段！|Head lost; can only crawl blindly for a short distance!
智慧归 0，陷入盲打态！|Intellect 0 · Fighting Blind!
火焰引燃|Ignited by Fire
🔥炸弹头引燃！|🔥 Bomb Head Ignited!
引信未熄灭|Fuse Still Burning
被击倒|Downed
并被烧成焦灰| and burned to ash
，零件散落堆积在地上|; parts scattered on the ground
📦 宝箱落回地面|📦 Chest Dropped
掉落钱袋 · 点击拾取|Dropped Gold · Click to Collect
❄手部冻结 · 动作中断|❄ Arms Frozen · Interrupted
❄手脚冻结|❄ Arms & Feet Frozen
❄手部冻结 · 可移动|❄ Arms Frozen · Can Move
🔥盔甲余热|🔥 Hot Armor
抵抗|Resist
💫重伤倒地!|💫 Downed!
已收取|Collected
交战中的增幅道具须派魔偶到现场回收，不能点击瞬移拾取|Send a golem to recover augments during battle
· 获得物品|· Item Gained
失去核心控制|Core Control Lost
💥炼金炸弹爆破！|💥 Bomb Detonated!
💥 炼金炸弹头|💥 Bomb Head
，周围敌我都可能被炸伤；爆炸核心已消耗。|; nearby allies and enemies may be hit. Bomb core consumed.
💥爆风误伤友军|💥 Blast Hit Allies
🧯炸弹解除|🧯 Bomb Defused
💣引信|💣 Fuse
⚔顺劈斩!|⚔ Cleave!
🔥秘法狂嚎!|🔥 Arcane Howl!
🛡铁壁+|🛡 Iron Guard +
🔮深渊爆裂波!|🔮 Abyssal Blast!
👑集火号令 ×{{0}}|👑 Focus Fire ×{{0}}
🛡金盾展开前摇|🛡 Gold Guard Wind-up
🛡正面盾阵 · 暂停攻击|🛡 Frontal Guard · Attacks Paused
🛡盾阵准备|🛡 Guard Preparing
🪨石翼展开中 · 无法射击|🪨 Wings Deploying · Cannot Fire
🛡石翼拦截 · 连弩收起|🛡 Stone Wing Guard · Bolts Stowed
🪨收弩展翼 · 准备掩护|🪨 Stowing Bolts · Preparing Guard
💧冰融成水|💧 Ice Melted
☁️水沸成雾|☁️ Water Turned to Steam
🐴背后反踢!|🐴 Rear Kick!
🪽边射边拉开距离|🪽 Firing While Pulling Back
🪽靠近远程射界|🪽 Moving into Firing Position
侧移寻找连弩射界|Sidestepping for a Clear Shot
后撤投掷|Throwing While Retreating
装填时拉开距离|Pulling Back to Reload
调整双斧横扫位置|Repositioning for Axe Sweep
轮盘拉开距离 · 准备再冲|Backing Off · Preparing Charge
🦇 掠近吸血|🦇 Swooping Bite
🦇 吸血回补|🦇 Lifesteal
🦇 撤离近身范围|🦇 Pulling Out of Melee
🦇 绕回准备再扑|🦇 Circling for Another Swoop
🦅 龙爪俯冲 · 寻找接触|🦅 Dragon Dive · Closing In
🛡盾挡空袭爪击|🛡 Aerial Claw Blocked
🦅俯冲爪击!|🦅 Dive Claw!
🪽龙爪回撤 · 拉开距离|🪽 Claws Withdrawing
🪽近战掠袭 · 接近目标|🪽 Swooping In
🪽近战掠袭 · 回撤蓄势|🪽 Pulling Back for Next Swoop
🎯胸甲连弩：固定射界 · 三连发准备|🎯 Bolt Burst Ready · Aim Locked
射界受阻 · 准备调整位置|Shot Blocked · Repositioning
⛔友军挡住连弩射界|⛔ Ally Blocks the Shot
🎯连弩齐射|🎯 Bolt Burst
⏳连弩换匣 · 不能立即再次开火|⏳ Reloading Bolts
🎯连弩连发 · 锁定原方向|🎯 Burst Fire · Aim Locked
🐍误伤石化|🐍 Ally Petrified
💥弹簧撞墙！|💥 Pounce Hit a Wall!
🟢弹跳撞击!|🟢 Pounce Hit!
🟢弹跳落空|🟢 Pounce Missed
🛩俯冲撞墙|🛩 Dive Hit a Wall
🛩俯冲中 · 沿锁定方向滑行|🛩 Diving · Direction Locked
🛡正面挡下俯冲|🛡 Dive Blocked
⛓️俯冲抓获|⛓️ Dive Capture
🛩俯冲落空|🛩 Dive Missed
🛞轮盘撞墙 · 制动|🛞 Wall Impact · Braking
🛡盾挡轮盘!|🛡 Wheel Charge Blocked!
🐴践踏|🐴 Trample
🛞碾压|🛞 Crush
🐴人马重装冲锋|🐴 Armored Trample
🛞轮盘直线冲刺 · 不能转向|🛞 Straight Charge · Cannot Turn
轮盘制动 · 寻找下一次冲撞|Braking · Seeking Next Charge
自行使用|Auto-use
策略选择目标|Target Priority
🐉 龙首蓄焰|🐉 Dragon Breath Wind-up
🦅 狮鹫蓄啸|🦅 Screech Wind-up
🐴 人马蓄势冲锋|🐴 Trample Wind-up
⛓️铁处女蓄力甩链|⛓️ Chain Wind-up
🟢弹簧蓄力准备扑击|🟢 Pounce Wind-up
🛞轮盘压轴蓄力 · 方向已锁定|🛞 Charge Wind-up · Direction Locked
🛩铁处女锁定俯冲方向|🛩 Dive Direction Locked
⚔蓄力挥击|⚔ Strike Wind-up
⚠攻击中断|⚠ Attack Interrupted
目标已被遮挡或离开射程 · 停止蓄焰|Target Blocked or Out of Range · Breath Cancelled
🐉 持续龙焰|🐉 Sustained Dragonfire
⛓️锁链蓄力|⛓️ Chain Wind-up
🟢弹跳蓄力 · 方向已锁定|🟢 Pounce Wind-up · Direction Locked
🛞轮盘蓄力 · 方向已锁定|🛞 Charge Wind-up · Direction Locked
🛩俯冲蓄力 · 已固定方向|🛩 Dive Wind-up · Direction Locked
⚔挥击前摇|⚔ Strike Wind-up
⚠尖啸打断!|⚠ Screech Interrupt!
🛡震开举盾!|🛡 Guard Broken!
🦅猛禽尖啸!|🦅 Raptor Screech!
🦅空啸|🦅 Screech Missed
⛓️锁链发射|⛓️ Chain Launched
🛩重载铁处女 · 实体俯冲抓捕|🛩 Heavy Capture Dive
⚔击中!|⚔ Hit!
⚔挥空|⚔ Miss
🌗双面后视 · 反向出手|🌗 Rear Sight · Counterattack
🌗识破：{{0}}|🌗 Spotted: {{0}}
蓄力行动|Wind-up
魔偶无法附电|This golem cannot imbue lightning
需要黄金精密履|Requires Gilded Treads
雷电附魔冷却中|Lightning Imbue Cooling Down
🐍石瞳蓄视 · 可遮挡打断|🐍 Gaze Wind-up · Break Line of Sight to Interrupt
🐍石化凝视蓄力|🐍 Petrifying Gaze Wind-up
⚡埋伏突袭!|⚡ Ambush!
⛓️正在关笼压伤|⛓️ Caging and Crushing
📣准备铺岩板!|📣 Preparing Stone Bridge!
· 准备|· Preparing
❄霜晶迸发|❄ Frost Eruption
🏹放箭!|🏹 Arrow Fired!
🏹射出绊索箭|🏹 Tether Arrow Fired
✨护盾+|✨ Shield +
🛡护盾+|🛡 Shield +
🔥火球飞出!|🔥 Fireball!
🔥火星弹!|🔥 Firebolt!
🔨卡榫拆除!|🔨 Trap Latch Disarmed!
🔨地刺拆除!|🔨 Spikes Disarmed!
机械翻板卡榫|Trapdoor Latch
✨岩板覆盖·7.5秒|✨ Stone Bridge · 7.5s
🗡背袭!|🗡 Backstab!
✚救急绷带用尽!|✚ Last Bandage Used!
✚ 牧师完成可被打断的范围治疗，为视野内的队友疗伤。|✚ Cleric completed area healing for visible allies.
🏹箭雨射出!|🏹 Arrow Rain!
📣滚石!撤开!|📣 Boulder! Move!
📣 游侠看见滚石，向附近的小队成员喊出警报！|📣 Ranger spotted a boulder and warned nearby squadmates!
✨岩脊隆起!|✨ Stone Ridge Raised!
✨石盾成形!|✨ Stone Shield Raised!
勇者抬坡：巨石将在身后落地|Ridge raised: boulder will clear them and land behind
勇者耗费技能：石盾拦石|Stone shield used to stop boulder
⚠动作中断!|⚠ Action Interrupted!
后排调整站位|Back Line Repositioning
等待破口·后方警戒|Holding Behind the Breach
调整破墙站位|Taking a Demolition Position
🛡前卫先行·短暂警戒|🛡 Vanguard Advancing Cautiously
🗡侦察先锋·等前卫跟上|🗡 Scout Waiting for Vanguard
⏳后续小队整队集结|⏳ Following Squad Regrouping
📣前队呼叫支援!|📣 Vanguard Calls for Support!
📣 前锋目击敌阵，请求附近其他小队加速支援；声音无法越过墙体。|📣 Vanguard calls nearby squads for support. Walls block the shout.
药水|Potion
已失去休整队员|Resting Member Lost
⚠休整遭伏击!|⚠ Ambushed While Resting!
遭遇敌情，结束休整！|Enemy contact. Rest ended!
未能整队进入休整点，恢复探索|Could not gather at rest point. Resuming search.
无法抵达休整点|Cannot Reach Rest Point
⛺原地补给 · 留人警戒|⛺ Resupplying · Guard Posted
完成短暂补给，继续探索|Resupplied. Resuming search.
⛺前往休整地|⛺ Moving to Rest Point
🛡休整前卫警戒|🛡 Vanguard Guards Resting Squad
⛺等待队员集合|⛺ Waiting for Squad
💊饮用治疗药水|💊 Drinking Healing Potion
🔷饮用魔力药水|🔷 Drinking Mana Potion
💊打开治疗药水|💊 Opening Healing Potion
🔷打开魔力药水|🔷 Opening Mana Potion
🛡休整守卫·警戒中|🛡 Guarding Resting Squad
⛺休整·检查补给|⛺ Resting · Checking Supplies
📣队长：撤离!|📣 Leader: Fall Back!
📣 精锐小队长目睹队友重伤、且无法及时救援，发出有限范围撤退命令。|📣 Elite leader orders nearby allies to retreat after seeing a critically injured teammate they cannot save in time.
📣队长：掩护施法!|📣 Leader: Cover the Caster!
📣前锋求援·准备推进|📣 Vanguard Requests Support
📣保护施法者!|📣 Protect the Caster!
📣队长命令撤离!|📣 Leader Orders Retreat!
📣等岩板成形|📣 Waiting for Stone Bridge
📣带电积水·绕行!|📣 Live Water! Go Around!
队友警告：活塞|Ally Warning: Piston
📣本队机关示警|📣 Squad Trap Warning
📣队友示警|📣 Ally Warning
📣听到滚石警报|📣 Boulder Warning Heard
💨烟瓶脱身 · 实体侧撤|💨 Smoke Escape · Sidestepping
🛡定向盾击蓄力|🛡 Aimed Shield Bash Wind-up
🛡护符破碎!|🛡 Ward Shattered!
只能在布防时搬回石球|Recover boulders during preparation
没有滚石炮|No boulder launcher
石球已装填|Boulder loaded
金币不足，无法回收或补配石球|Not enough gold to recover or replace the boulder
炮口被堵住|Launcher blocked
已在布防期搬回原石球|Original boulder recovered
⚠巨石松动!|⚠ Boulder Released!
滚石机关启动：观察勇者的逃生路线|Boulder launched. Watch how enemies evade it.
滚石被提前释放：小心连锁误伤|Boulder released early. Watch for chain reactions and friendly fire.
🏹 游侠射中了显眼的滚石绞盘，提前放出了石球！|🏹 Ranger shot the winch, releasing the boulder early!
🪨 滚石撞动另一个发射机关，连续滚石启动！|🪨 Boulder struck another launcher. Chain launch!
🪨 轰隆！滚石机关触发，巨石将沿既定方向碾压（敌我不分）！|🪨 Boulder launched! Crushes allies and enemies along its path.
🗡 地面尖刺友军误伤!|🗡 Ally Hit by Spikes!
🔥 地面灼烧!|🔥 Burning Ground!
🌧热甲冷却|🌧 Armor Cooled
🌧雨水扑灭火焰|🌧 Rain Extinguished Fire
🌧降雨形成积水|🌧 Rainwater Pooling
🌧 法师降雨形成短暂积水；炽热熔岩与地热设施不会被永久浇灭。|🌧 Magical rain creates temporary pools. It cannot permanently extinguish lava or geothermal devices.
🪨热岩遭雨 · 岩壳开裂|🪨 Rain on Hot Shell · Cracked
🪨 石像鬼刚被火焰加热就遭雨水骤冷，岩壳开裂4秒；机芯仍会受到带电积水影响。|🪨 Rain cooled the heated shell, cracking it for 4s. The core is still vulnerable to electrified water.
💥 积聚气体引燃!|💥 Gas Ignited!
💥 持续通电积水产生的可燃气体遇到明火引燃！范围内敌我都会受波及。|💥 Gas from electrified water ignited! Nearby allies and enemies are caught in the blast.
⚡腿部导电 → 躯干|⚡ Shock Conducted: Legs → Body
只能在布防或战斗时开关水龙头|Toggle taps during preparation or battle
未找到该水龙头|Tap not found
水龙头已损坏，请先修复|Repair the tap first
🚰 水龙头已打开，开始放水|🚰 Tap Open · Water Flowing
🚰 水龙头已打开，恢复游戏后放水|🚰 Tap Open · Resume to Start Flow
🚰 水龙头已关闭|🚰 Tap Closed
🛡绝缘挡住余电!|🛡 Residual Shock Blocked!
⚡水面余电!|⚡ Residual Charge!
⚡带电积水!|⚡ Electrified Water!
⚠可燃气体积聚|⚠ Flammable Gas Building Up
⚠ 电陷阱持续向积水放电，局部开始积聚可燃气体；远离明火或等待其散去。|⚠ Shock floors are charging the water. Flammable gas is building up; keep flames away or let it disperse.
🌧正为队伍祈雨灭火|🌧 Calling Rain to Extinguish Fire
🕳魔偶也坠入翻板!|🕳 Allied Golem Fell into Pit!
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
