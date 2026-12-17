(function(){
  'use strict';
  const pairs=`
核心玩法|Core Gameplay
借助地板速度跃过陷坑|Leaping over pit with conveyor momentum
借速跨坑|Momentum leap
被同伴撞退|Knocked back by a teammate
受到撞击 · 踉跄站稳|Bumped · Regaining footing
被地板送回 · 踉跄站稳|Carried back · Regaining footing
快速地板前排队 · 等待同伴尝试|Queuing at fast conveyor · Waiting for teammate
速度档位 · 正常可逆行，快速阻挡逆行|Speed · Normal allows running against the belt; Fast blocks it
正常速度|Normal Speed
快速|Fast
快速档 · 阻挡冒险者逆行|Fast · Blocks adventurers running against it
正常档 · 冒险者可逆向跑过|Normal · Adventurers can run against it
只能布防时调整动力地板速度|Set conveyor speed before battle
请选择正常或快速档|Choose Normal or Fast
已设为快速档|Set to Fast
已设为正常档|Set to Normal
统一调整方向与开关|Set Direction & Power
已设置动力地板切换方式|Conveyor switching mode set
只能布防时设置切换方式|Set switching mode before battle
请先选择动力地板|Select conveyors first
1–9 · 切换 A/B 或发射|1–9 · Toggle A/B or fire
Shift 选择机关 · 1–9 切换|Shift to select · 1–9 to toggle
已选 {{0}} 个机关 · 选择组号|{{0}} selected · Choose group
下次：{{0}}|Next: {{0}}
发射就绪机关|Fire ready devices
发射机关尚未就绪|Launchers not ready
反向|Reverse
运行|Run
开坑|Open pit
关坑|Close pit
机关组 {{0}}|Group {{0}}
发射|Fire
飞行姿态|Flight
保持飞行|Hover
强制降落|Ground
按战斗情况自动起降|Take off and land automatically in combat
无目标时也保持悬空；失去飞行能力时自动降落|Stay airborne even without targets; land if unable to fly
保持地面作战，禁止自动升空|Fight on the ground; no automatic takeoff
飞行姿态已设置|Flight stance set
只能在布防或战斗时切换飞行姿态|Change flight stance during preparation or battle
该魔偶没有翅膀|This golem has no wings
无效飞行姿态|Invalid flight stance
飞行重量 / 载重上限|Flight load / capacity
无法飞行：{{0}}|Cannot fly: {{0}}
翅膀损毁|Wings broken
关键部件损毁|Critical part broken
坠落中|Falling
降落中|Landing
悬空|Airborne
落地恢复中|Recovering
陷坑中|In pit
吊轨搭乘中|On rail
就座中|Seated
操作摇奖机|Operating machine
更换部件中|Replacing part
无翅膀|No wings
释放技能|Cast skill
深渊|Abyss
拼装者|Assembler
开始新游戏|New Game
开始游戏|Start Game
设置|Settings
语言|Language
返回|Back
取消|Cancel
开始新游戏？|Start a New Game?
新游戏将覆盖之前的存档。|Starting over replaces your previous save.
暂无本地存档|No local save
没有可读取的存档|No save to load
返回序章|Back to Prologue
取消静音|Unmute
静音|Mute
新游戏|New Game
重新开始？|Start Over?
发现本地存档|Local Save Found
读取进度|Load Game
重新开始会覆盖当前浏览器中的存档。|Starting over replaces this browser's save.
主存档不可用，将恢复上一次备份。|Main save unavailable. Restoring the last backup.
读取会回到保存时刻。|Loading restores your progress to the saved moment.
确认重新开始|Start Over
已读取存档|Save loaded
已读取进度，战斗已暂停，可先检查部署|Loaded. Battle is paused so you can review your defenses.
已读取进度|Game loaded
存档无法恢复，当前游戏未被覆盖|Could not restore the save. Current game preserved.
进度已保存到当前浏览器|Saved in this browser
浏览器未允许保存本地进度|Browser blocked local saves
浏览器存储不可用|Browser storage unavailable
保存失败|Save failed
通关自动保存|Stage Autosave
阶段自动保存|Progress Autosave
定期自动保存|Autosave
自动保存|Autosave
离开前自动保存|Exit Autosave
已保存|Saved
剧情预览不保存进度|Story previews do not save progress
请先进入游戏|Start the game first
测试／预览不读取存档|Saves are disabled in previews and tests
游戏运行异常，已保护性暂停：{{0}}|Game paused after an error: {{0}}
（可按 F12 查看控制台）|(Press F12 for console details)
先召唤魔偶，再安排防守。|Create a golem, then plan your defenses.
守住自己的家|Defend Your Home
1/3 · 拿起宝箱|1/3 · Pick Up the Chest
2/3 · 放下宝箱|2/3 · Put Down the Chest
3/3 · 打开宝箱|3/3 · Open the Chest
左键点击门厅里箭头指向的宝箱。|Click the chest marked by the arrow in the entrance hall.
左键点击闪光格，放下宝箱。|Click the glowing tile to put down the chest.
右键点击宝箱，领取金币。|Right-click the chest to collect the gold.
摇奖|Spin
点击摇奖机，摇奖获取零件。|Click the slot machine to win parts.
拼装魔偶|Assemble a Golem
集齐头、躯干和腿，在储藏室拼装台组装魔偶。|Fit a head, body and legs at the workbench in Storage.
部署魔偶|Deploy a Golem
左键选中魔偶，按住 Shift 可多选魔偶，右键地面部署。|Click a golem to select it. Shift-select for groups. Right-click the ground to move.
魔偶走得太慢？试试调节右上角的游戏速度。|Too slow? Change Game Speed at the top right.
1/4 · 建造尖刺|1/4 · Build Spikes
已获两块免费尖刺。打开「机关」选择铁刺，在大门外两个闪光格左键拖拽建造，或逐格放置。|You have two free spike traps. Open Traps, choose Spikes, and place them on the two glowing tiles outside the gate.
2/4 · 机关编组|2/4 · Group Traps
按住 Shift 左键点击两块尖刺（自动退出建造），在右侧点击「编为1组」。|Shift-click both spikes, then choose Assign Group 1 on the right.
3/4 · 开启机关|3/4 · Extend Spikes
按数字键 1，让两块尖刺同时伸出。|Press 1 to extend both spikes.
4/4 · 关闭机关|4/4 · Retract Spikes
再按数字键 1，使尖刺同时缩回。|Press 1 again to retract them.
伏击时机|Time Your Ambush
冒险者看到伸出的尖刺会优先绕行。缩回时他们可能走上去，等敌人踏上尖刺再按 1。注意避开己方魔偶。|Enemies avoid exposed spikes. Retract them, wait for enemies to step onto them, then press 1. Keep allies clear.
再拼装一只魔偶|Build Another Golem
使用库存零件组装魔偶，或摇奖补充。|Assemble stored parts, or spin for more.
布置防线，准备好后点击「迎敌」。|Set your defenses, then choose Start Battle.
尖刺教程|Spike Tutorial
移动到摇奖机|Go to Slot Machine
移动到拼装台|Go to Workbench
定位新魔偶|Find New Golem
定位闪光格|Find Glowing Tile
找到宝箱|Find Chest
前往大门|Go to Gate
我已知晓|Got It
跳过教学|Skip Tutorial
速度教程|Speed Tutorial
魔偶都散架了|All Golems Lost
可以回到上一批开战前，保留抽奖结果，重新安排防守。|Retry from before this battle. Keep your spin results and change your defenses.
保留布局，重试这一批|Keep Layout and Retry
重玩这一批|Retry Battle
重玩这一批（还原开战前）|Retry from Before Battle
防守布局已经可以开战；失败可回到开战前重新布防|Ready to start. If you lose, retry from before battle and adjust your defenses.
已暂停 · 可以下令|Paused · Give Orders
守家中 · 第 {{0}}/7 关|Defending · Stage {{0}}/7
💰 金币箱已被抢走|💰 Gold Chest Stolen
🚨 摇奖机正被搬走！|🚨 The Slot Machine Is Being Stolen!
🚨 冒险者正携金币箱逃走！|🚨 A Thief Is Escaping with Your Gold!
🚨 冒险者正带走战利品！|🚨 An Enemy Is Escaping with Loot!
拦截搬运者，夺回摇奖机。|Stop the carrier to recover the slot machine.
请定位盗宝者并拦截；携箱撤离会失去剩余金币，但不会触发坏结局。|Stop the thief. Losing the chest costs your remaining gold, but the run continues.
请定位盗宝者并拦截；普通战利品箱失窃不会额外扣除钱包内的金币。|Stop the thief. A stolen loot chest does not take gold from your wallet.
⚠ Aldren 正在遭受攻击！|⚠ Aldren Is Under Attack!
敌人已抵达寝室附近。点击地图上的 Aldren，调动魔偶或号令近卫掩护。|Enemies are near the bedchamber. Select Aldren and rally defenders to cover him.
追查 Aldren，制止劫掠|Find Aldren and stop the raids
调查并尝试搬走摇奖机|Find and seize the slot machine
搜寻高价值战利品|Search for valuable loot
公会任务：{{0}}。左键选中魔偶，按住 Shift 可多选，右键地面部署；战斗中可暂停。|Guild objective: {{0}}. Select golems; right-click to move. Shift-select for groups. Pause anytime.
摇奖机被夺走|Slot Machine Stolen
💥 摇奖机彻底损毁|💥 Slot Machine Destroyed
💀 Aldren 死亡|💀 Aldren Has Fallen
这是坏结局。可以回到本批开战前重排防线，或重新开始。|Defeat. Retry from before this battle to change your defenses, or start over.
这一轮已经结束，先整理家里的魔偶与物资。|This round is over. Review your golems and supplies.
金币箱已经失去 · 本轮仍可继续|Gold Chest Lost · You Can Continue
继续防守（接受金币损失）|Keep Defending (Accept Gold Loss)
继续保卫摇奖机，金币损失不会自动恢复|Keep defending the machine. Lost gold will not be restored.
金币箱失窃后继续|Continue after Gold Theft
🎯 定位盗宝者|🎯 Find Thief
损失剩余 {{0}} 金。Aldren 和摇奖机仍在，不是坏结局；现在选择继续、重玩这一批或重开游戏。|Lost {{0}}g. Aldren and the machine are safe. Continue, retry this battle, or start over.
上次金币箱失窃损失 {{0}} 金；仅 Aldren 死亡或摇奖机被毁才是坏结局。可重玩丢钱的那一批。|The theft cost {{0}}g. Your run continues while Aldren and the machine survive. You can retry that battle.
坏结局：摇奖机被夺走。|Defeat: slot machine stolen.
坏结局：摇奖机彻底损毁。|Defeat: slot machine destroyed.
坏结局：Aldren 死亡。|Defeat: Aldren has fallen.
坏结局：摇奖机被夺走！|Defeat: slot machine stolen!
💥 坏结局：摇奖机遭误伤彻底损毁！|💥 Defeat: friendly fire destroyed the slot machine!
💀 坏结局：Aldren 死亡！|💀 Defeat: Aldren has fallen!
⚔ 探子已拦截。敌军分路进攻。|⚔ Scout intercepted. Enemies will attack from several routes.
💨 探子正在撤退。|💨 Scout retreating.
⚔ 拦截探子|⚔ Intercept Scout
已派守军拦截屋外探子！|Defenders sent to intercept the scout!
👁 定位探子|👁 Find Scout
🎰 摇奖|🎰 Spin
打开摇奖界面（不会扣金币）|Open the slot machine (no charge)
赶去操作，抵达后扣款|Heading to the machine; gold is spent on arrival.
操作摇臂中|Pulling the lever
控制名额已满|Control limit reached
从库存各选一件头、身体、腿，拼装一只魔偶|Choose a stored head, body and legs to assemble a golem.
🪽 龙躯自带翼|🪽 Built-in Dragon Wings
🪽 卸下翅膀|🪽 Remove Wings
龙躯使用自身翅膀|Dragon body uses its built-in wings
布防时可装卸翅膀；拆下后仍保留原耐久|Fit or remove wings before battle. Removed wings keep their durability.
自动派遣：开|Auto-deploy: On
自动派遣：关|Auto-deploy: Off
开启后，新魔偶会自动走到不同的防守位置|New golems take up separate defensive positions.
未规划待命区 · 可选设施，不影响造魔偶或存放建材|No reserve area. Optional; not needed for assembly or material storage.
新魔偶自动入待命区：开|New Golems to Reserve: On
开启后新摇出的魔偶自动走到已划好的待命区；与自动部署互斥|New golems enter the reserve area. Disables auto-deployment.
需要先从底部「家具与待命区」划出可站立区域|Mark a reserve area under Furniture & Reserves first.
🤖 新魔偶自动部署：开|🤖 Auto-deploy New Golems: On
全员去待命区（先规划区域）|All to Reserve (Mark Area First)
迎敌后可号令|Available in battle
临阵号令 · 点击后选集结地|Rally · Click, then choose ground
右键地面集体移动 · 自动分散驻守|Right-click to move the group; units spread out automatically.
📯 点击靠近 Aldren 身边的地面，让附近最多3只魔偶集结；Esc取消。|📯 Click ground near Aldren to rally up to 3 golems. Esc cancels.
👑 Aldren：右键地面亲自移动（不瞬移）；使用「临阵号令」让附近魔偶改换防区。|👑 Aldren: right-click to move. Use Rally to reposition nearby golems.
左键单选；Shift+左键增减单位，Shift+拖框扩选；右键移动。|Click to select. Shift-click to toggle units, or Shift-drag to add them. Right-click to move.
这里会显示你造出的魔偶。|Your golems appear here.
左键选择魔偶，再右键地面移动或敌人攻击|Select a golem, then right-click ground to move or an enemy to attack.
左键选中，按住 Shift 点击或拖框多选魔偶；右键移动、攻击或拾取；滚轮缩放。|Click to select. Shift-click or drag for groups. Right-click to move, attack or pick up. Scroll to zoom.
点击地面指定目的地 · Esc 取消|Click ground to move · Esc cancels
点击敌人或炸弹 · Esc 取消|Click an enemy or bomb · Esc cancels
点击地面选择释放方向；右键取消|Click ground to aim; right-click to cancel
原地停止|Stop Here
驻守此处|Hold Here
原地驻守|Hold Position
锁定|Target
定向|Aim
单发|Single
释放|Cast
施放|Cast
停止手动攻击|Stop manual attack
已停止手动攻击|Manual attack stopped
主动迎敌|Engage
警戒|Alert
购买|Buy
不主动离开驻点，自动攻击射程内敌人|Stay at the post and attack enemies in range
发现敌人或听到战斗声后接近，最多离驻点8格，无目标时归位|Approach visible enemies or combat sounds; stay within 8 tiles of the post and return when clear
主动迎敌 · 警戒|Engage · Alert
主动迎敌 · 攻击中|Engage · Attacking
主动迎敌 · 追击|Engage · Pursuing
主动迎敌 · 搜索中|Engage · Searching
主动迎敌 · 前往声源|Engage · Investigating sound
主动迎敌 · 最后目击位置|Engage · Last seen position
主动迎敌 · 返回驻点|Engage · Returning to post
主动迎敌：发现敌人或听到战斗声后接近，无目标时归位|Engage: investigate combat sounds or visible enemies and return when clear
原地驻守：不主动离位|Hold position: do not leave the post
围绕驻点 2.5 格接敌，结束后归位|Engage within 2.5 tiles, then return to post.
沿道路前往 Aldren 身边，自动拦截 Aldren 附近的威胁；站位不合适仍可能被绕开|Follow roads to guard Aldren and engage nearby threats. Enemies may slip past poor positioning.
自由行动|Roam
自主游走；发现附近敌人后持续追击，战后继续活动|Roam and pursue nearby enemies. Keep roaming after combat.
设置巡逻|Set Patrol
点击两个地面位置设置往返路线；只追击路线附近 2 格的敌人|Choose two points to patrol. Engage enemies within 2 tiles of the route.
点击巡逻起点，再点击终点；再点设置巡逻可取消|Click a start and end point. Choose Set Patrol again to cancel.
取消选择|Deselect
回待命区|Return to Reserve
正在前往待命区|Going to reserve
魔偶回库|Return to Reserve
📦 查看携带物 / 选择丢弃|📦 View / Drop Cargo
打开携带物清单，按物品逐件丢弃；不会自动丢最重的|Open cargo and choose which item to drop.
📦 携带物|📦 Cargo
查看 / 丢弃|View / Drop
收起|Collapse
📦 无携带物|📦 No Cargo
载重|Load
· 点击对应物品旁的「丢弃」，直接放在脚边|· Choose Drop beside an item to put it down here.
丢弃|Drop
主动丢弃指定携带物|Drop the selected item
📦 运回储藏室|📦 Return Cargo to Storage
携带物不会在战斗结束时自动入库；只有魔偶进入储藏室才会归还|Cargo enters storage only when its carrier reaches Storage.
魔偶送货指令|Deliver Cargo
修复此魔偶|Repair Golem
修复所有魔偶|Repair All Golems
暂无可修复魔偶|No golems need repairs
修复报价已更新，请确认后再次点击。|Repair quote changed. Review the new price and click again.
派遣中，暂不可修复|Away on expedition; cannot repair
暂不可修复|Cannot repair now
全部修复魔偶|Repair All Golems
修复魔偶|Repair Golem
需要|Requires
高|High
低|Low
很低|Very Low
魔偶没有完好的对应部件|Required part missing or broken
⬆ 恢复翼部升空|⬆ Take Off
已开启|On
已关闭|Off
随动|Following
免费|Free
库存 · 免费|In Storage · Free
本次免费|Free Spin
本次派遣已完成|Expedition Complete
派遣中|Away
出征中|Away
缺件优先|Missing Parts First
领取关间部件|Claim Stage Reward
暂无可出征魔偶，可先回家拼装。|No golems available. Return home to assemble some.
地面|Ground
远程|Ranged
近战|Melee
超重|Overloaded
选择|Select
修满各部件耐久|Fully repair all parts
关间修复魔偶|Repair Golems
· 重弩塔|· Heavy Ballista
· 雇佣兵|· Mercenaries
· 敌军将追击 Aldren|· Enemies will hunt Aldren
只出征| golems away
队伍估值|Team Value
· 宝石|· Gems
采集建材、矿物|Gather Materials & Minerals
出发劫掠|Launch Raid
正在评估劫掠风险…|Assessing raid risk…
研习|Learn
学习|Learn
取消选取|Cancel
已学会|Learned
槽已满|Slots Full
智慧|Intellect
智慧不足|Not enough Intellect
体格不足|Not enough Size
不可分配|Cannot assign
条件不足|Requirements not met
Aldren 已学会|Aldren has learned this
先卸下一件装备|Remove an item first
Aldren · 恢复20生命|Aldren · Restore 20 HP
Aldren 专用：恢复20点生命|Aldren only: restore 20 HP
给 Aldren 恢复生命|Heal Aldren
仅在布防或战斗中，Aldren 受伤且存活时可用|Use during preparation or battle while Aldren is alive and wounded.
恢复|Restore
使用应急血药|Use Healing Potion
分配给魔偶携带 · 现存部件各恢复30%|Assign to a golem · Restores 30% durability to each remaining part
护盾为躯干耐久上限15%（至少10）· 冷却7秒|Shield: 15% max body durability (min 10) · 7s cooldown
范围劈砍 ×1.3 · 冷却5.5秒|Area cleave ×1.3 · 5.5s cooldown
附近魔偶接敌 · 群体攻速提升|Rally nearby golems and boost their attack speed
元素伤害减免约|Elemental damage reduction ≈
元素减伤|Elemental Reduction
物理伤害减免约|Physical reduction ≈
物理减伤|Physical Reduction
，不抵抗电击|; no shock protection
技能冷却缩短|Cooldown Reduction
技能冷却 -|Cooldown -
背包|Bag
卖|Sell
出售数量|Quantity to Sell
出售道具|Sell Items
售出|Sold
暂无物品|No items
当前增益／减益|Active Effects
无持续性的增益或减益|No active effects
悬停状态可查看具体效果与解除条件。|Hover an effect for details.
未选中单位|No Unit Selected
个己方单位| allied units
右键地面：一起移动，自动分配不同驻守位置。|Right-click ground to move the group to separate positions.
未选中|None Selected
🧹 清理遗骸|🧹 Clear Wreckage
🧹 收殓遗骸 · +1普通建材|🧹 Clear Wreckage · +1 Material
战斗结束进入布防阶段才能清理|Clear wreckage during preparation
原生魔物已死亡，无法通过修补复活。|This creature is dead. Repairs cannot revive it.
躯干已毁，或者断腿爬行时间耗尽；死亡魔偶不能通过维修复活。未毁的散件只在战场内供存活魔偶捡拾，不是可自由拼装的库存。|Destroyed when its body broke or it collapsed after losing its legs; dead golems cannot be repaired. Active golems can scavenge intact parts on the field, though scavenged parts do not go into storage.
注意：清理将同时销毁尚未被存活魔偶捡起的头、腿等散件（包括稀有零件），仅回收普通材料|Clearing destroys all unclaimed parts, including rare ones, for ordinary materials.
⚠ 收殓会一并清除这只魔偶尚未被捡起的头、腿散件，包括稀有零件。建议先等幸存魔偶完成捡尸。|⚠ Clearing destroys unclaimed parts, including rare ones. Recover useful parts first.
收殓魔偶遗骸|Clear Golem Wreckage
怪物形态|Revealed
宝箱形态|Disguised
已触发 · 战后复位|Triggered · Resets after battle
持续开启|Held Open
⚡短路|⚡ Short Circuit
机械核心暂时停机，恢复后短时间内不会再次短路。|Core offline briefly; immune to another short circuit during recovery.
三部件共同决定电伤与麻痹；强电可使机械躯干短路。|All three parts affect shock damage and paralysis. Strong shocks can short-circuit a mechanical body.
三部件共同决定电伤与麻痹；非机械躯干不会短路。|All three parts affect shock damage and paralysis. Non-mechanical bodies cannot short-circuit.
直接电击按头、躯干、腿综合结算；地面电击另计。|Direct shocks combine all three parts; ground shocks are calculated separately.
地面电击受腿部电抗与导电率影响。|Ground shock depends on leg resistance and conductivity.
地面电|Ground shock
重型攻城魔偶|Heavy Siege Golem
仅可建在地热岩面（⚡）。|Build on geothermal tiles (⚡).
进水时该发电机停止供电，干燥后恢复。|Stops supplying power while flooded; resumes when dry.
放电中|Discharging
关闭电陷阱|Switch Off
打开电陷阱|Switch On
开启指令·等待就绪|Open Requested · Waiting
石球落坑|Boulder in Pit
手动伸缩|Manual Extend / Retract
手动触发·单次发射|Manual · Single Shot
手动保持开关|Manual On / Off
迷宫陷阱|Dungeon Trap
状态：|Status:
· 已发动|· Triggered
右键或数字键切换机关。|Right-click or use number keys to toggle.
↻ 顺时针转方向|↻ Rotate Clockwise
顺时针转向 ↻|Rotate Clockwise ↻
反转方向|Reverse
伸出 / 收回|Extend / Retract
机关操作|Mechanism Controls
🔧 维修损坏机关|🔧 Repair Mechanism
选择大门|Select Gate
拆除坑底尖刺|Remove Pit Spikes
已装填|Loaded
宝箱怪已恢复全部生命|Mimic fully healed
🔧 机械已修复，可在冷却结束后反复发动！|🔧 Repaired. Ready again after cooldown.
治疗宝箱怪|Heal Mimic
维修机关|Repair Mechanism
修复全部陷阱|Repair All Traps
坑底尖刺已修复|Pit spikes repaired
修复坑底尖刺|Repair Pit Spikes
已回收坑底尖刺|Pit spikes recovered
当前不能拆除|Cannot remove now
拆除陷阱|Remove Trap
· 当前供电：|· Power:
利用地热发电。|Generates geothermal power.
🔧 拆除 · 收入库存|🔧 Remove to Storage
拆除 · 收入库存|Remove to Storage
⚙ 发电机已回收至库存|⚙ Generator returned to storage
未选中机关|No traps selected
机关编组|Trap Groups
▧ 点选 / 框选机关|▧ Select Traps
↺ 恢复机关自动|↺ Restore Automatic
✕ 拆除编组|✕ Remove Group
清除所选|Clear Selection
已清空所选机关|Selection cleared
统一向上 ↑|All Up ↑
统一向右 →|All Right →
统一向下 ↓|All Down ↓
统一向左 ←|All Left ←
机关批量转向|Group Direction
统一关闭|All Off
统一开启|All On
动力地板批量开关|Conveyor Group Power
机关拨杆操作|Switch Controls
机关组设置|Group Setup
退出机关编组|Exit Group Setup
按键盘 1～9 或点击「操作N组」切换机关。|Press 1–9 or choose Toggle Group to operate traps.
点击地图上的未编组机关，恢复自动触发。|Click an ungrouped trap to restore automatic triggering.
点击要拆除的编组。|Click a group to remove it.
点击「点选 / 框选机关」选择机关；按键盘 1～9 切换已编组机关。|Use Select Traps to select. Press 1–9 to toggle existing groups.
个机关。点击「编为N组」按钮；编好后按键盘 1～9 切换。| traps. Choose Assign Group, then press 1–9 to toggle.
编为{{0}}组|Assign Group {{0}}
操作{{0}}组|Toggle Group {{0}}
点击把已选机关编入第{{0}}组|Assign selected traps to group {{0}}
让最近的守卫亲自拨动第{{0}}号开关|Send the nearest guard to flip switch {{0}}
点击拆除第{{0}}组|Remove group {{0}}
已选{{0}}个机关，点击右侧「编为N组」按钮|{{0}} selected. Choose Assign Group on the right.
👑 三金累积奖池|👑 Gilded Jackpot
每次付费+7金 · 三金全部领取 · 中奖重置12金|+7g per paid spin · Three gilded symbols win all · Resets to 12g
电力需求 / 总供电量|Power used / total supply
🔇 静音|🔇 Muted
▶ 继续战斗|▶ Resume
⏸ 暂停|⏸ Pause
暂停布防|Pause Preparation
继续布防|Resume Preparation
暂停布防 · 空格|Pause Preparation · Space
继续布防 · 空格|Resume Preparation · Space
空格：暂停或继续|Space: Pause or resume
已暂停，继续游戏后摇奖流程才会推进；不会重复扣费。|Paused. Resume to finish the spin. No extra charge.
恢复战斗|Resume battle
暂停战斗，可继续下达指令|Pause battle and give orders
🛠 关间休整中|🛠 Between Stages
本局已结束|Run Ended
💣 引信已点燃|💣 Fuse Lit
当前 B开 / A关|B Open / A Closed
当前 A开 / B关|A Open / B Closed
现役 · 原生魔物|Active Creature
部件已损毁 · 需要修补或换装|Part destroyed · Repair or replace
缺少躯干或腿部 · 请从库存选件|Missing body or legs · Choose stored parts
👑 黄金共鸣 (3/3)|👑 Gilded Resonance (3/3)
⚙ 黄金半共鸣 (2/3)|⚙ Partial Gilded Resonance (2/3)
⚠ 压垮弹簧|⚠ Springs Crushed
⚠ 重甲拖累|⚠ Overburdened
🎯 稳固炮台|🎯 Stable Gun Platform
先凑齐头、躯干与腿部，再确认拼装|Fit a head, body and legs, then confirm.
还没有可拼装的零件|No parts to assemble yet
序章魔偶已经在场；摇奖机出现三个相同图案可获得一件零件。|Your first golem is already here. Match three symbols at the machine to win a part.
点空地放置|Click open ground to place
🤖 自动: 开|🤖 Auto: On
🎬 特写: 关|🎬 Close-up: Off
请到关间商店购图|Buy the blueprint between stages
迎敌中无法施工|Cannot build during battle
放置中(Esc)|Placing (Esc)
放置 · 免费|Place · Free
刷新需要50金币|Restock costs 50g
花费50金币，商人已换货|Paid 50g. Stock refreshed.
魔族商人刷新|Restock Merchant
已售空 · 刷新补货|Sold Out · Restock to Refill
魔族商人购买|Merchant Purchase
日冕龙部件保底|Sunfire Part Guarantee
再摇 1 次|Spin Again
摇奖 1 次|Spin Once
本关当前阶段不能继续摇奖|Cannot spin during this phase
请先看完或跳过这一轮转轮动画|Finish or skip the current spin first
请先看完或跳过本轮转轮|Finish or skip the current spin first
摇奖机正在运转|Machine Spinning
请先让角色站到摇奖机相邻一格。|Move an operator next to the machine first.
请先让角色站到摇奖机相邻一格|Move an operator next to the machine first
基础概率：|Base Odds:
普通部件|Common Parts
黄金部件|Gilded Parts
亚龙部件|Exotic Parts
日冕龙部件|Sunfire Parts
🎰 摇奖机 · 摇奖中|🎰 Slot Machine · Spinning
正在赶到机器旁|Approaching the machine
正在摇动机械摇杆|Pulling the lever
已暂停，继续战斗后摇奖流程才会推进；不会重复扣费。|Paused. Resume to finish the spin. No extra charge.
摇奖完成后会自动展示新结果，操作角色留在机器旁。|Results appear when the spin ends. The operator stays nearby.
关闭窗口（摇奖继续）|Close (Spin Continues)
投入金币触媒，三个零件图案窗口高速旋转中……|The reels are spinning…
提示：点击空白处或按 Space 可跳过转轮动画；普通结果仅入零件库存|Click outside or press Space to skip. Parts go to storage.
跳过等待|Skip Wait
收入待命栏|Keep in Reserve
派遣这批魔偶|Deploy These Golems
回到地下城|Return to Dungeon
👑 先祖黄金共鸣！！|👑 Ancestral Gilded Resonance!
⚙ 纯机械同调 · 缝合完成|⚙ Clockwork Assembly Complete
✨ 有机魔导同调 · 缝合完成|✨ Arcane Assembly Complete
🎰 摇奖机 炼成完成 · 魔偶登场！|🎰 Assembly Complete · Golem Ready!
回到家里，安排防守|Return home and plan your defenses
自动出征 / 收下|Auto-deploy / Collect
👑 整机大奖|👑 Golem Prize
🎰 摇奖结果|🎰 Spin Results
本次未中奖|No Match
👑 获得高级整机|👑 Rare Golem Won
获得：|Won:
奖励|Reward
控制名额已满，整机部件已存入仓库|Control limit reached. Golem parts sent to storage.
部件已自动收入仓库|Parts sent to storage
返回宅邸|Return Home
请等待这次炼成结束|Wait for assembly to finish
🎰 摇杆已拉下 · 转轮滚动中…|🎰 Lever Pulled · Reels Spinning…
🎰 摇杆已拉下！|🎰 Lever Pulled!
🎬 抽卡特写镜头已开启|🎬 Close-up Enabled
🎬 已切为侧栏摇臂反馈|🎬 Spins Shown in Sidebar
改装失败，请重新选择零件|Refit failed. Choose parts again.
修改完成 · 旧部件已返仓|Refit complete · Old parts returned to storage
组装完成|Assembly Complete
未完成，请检查所选零件|Incomplete. Check selected parts.
只能在布防期修改|Refit during preparation
当前无待确认的修改|No changes to confirm
改装不占用新名额 · 旧部件返仓|Refits use no extra control slot · Old parts return to storage
控制名额已满，可改装现有魔偶|Control limit reached. Refit an existing golem.
确认当前装配|Confirm Build
🔧 魔偶拼装完成|🔧 Golem Assembled
先选择一只魔偶|Select a golem first
🪽 已安装翅膀|🪽 Wings Fitted
已取下翅膀，归还库存|Wings removed and returned to storage
装配翅膀|Fit Wings
新魔偶将自动走向不同的防守位置|New golems will take up separate defensive positions.
新魔偶将在机器附近待命|New golems will wait by the machine.
派遣设置|Deployment Settings
🤖 自动上阵已开启：摇出后将从寝室自动前往路口|🤖 Auto-deploy on: new golems move to defensive positions.
🤖 自动上阵已关闭：摇出怪物暂存待命栏|🤖 Auto-deploy off: new golems wait in reserve.
没有可派遣的魔偶|No golems available to deploy
批量派遣|Deploy Group
正在评估劫掠风险…|Assessing raid risk…
🎯 请在上方战场点击要集火的敌人或设施（右键取消）|🎯 Click an enemy or structure above to focus fire. Right-click cancels.
💨 已下令：立即撤退！|💨 Retreat Ordered!
🏹 已切换：远程骚扰|🏹 Skirmish Tactics
⚖ 已切换：稳推|⚖ Steady Advance
⏳ 魔偶还在派遣途中，等它回来再结束休整。|⏳ Wait for your expedition to return before continuing.
跳过派遣动画|Skip Expedition Scene
暂无重要情报；攻击、格挡与受伤请直接看战场。|No new intel. Watch the field for attacks, blocks and damage.
攻击+{{0}}|Attack +{{0}}
速度+{{0}}|Speed +{{0}}
物理减伤约{{0}}%|Physical reduction ≈{{0}}%
元素减伤约{{0}}%|Elemental reduction ≈{{0}}%
击退冲量-{{0}}%|Knockback -{{0}}%
技能冷却-{{0}}%|Cooldown -{{0}}%
智{{0}}|Int {{0}}
攻{{0}}|Atk {{0}}
体格{{0}}|Size {{0}}
速{{0}}|Spd {{0}}
轻{{0}}|Light {{0}}
中{{0}}|Medium {{0}}
重{{0}}|Heavy {{0}}
稳{{0}}|Load Capacity {{0}}
脆{{0}}|Fragile {{0}}
高{{0}}|High {{0}}
{{0}}秒冷却|{{0}}s cooldown
房间|Rooms
关闭面板|Close Panel
机关|Traps
施工|Construction
家具建造|Furniture
胜率：{{0}}|Win: {{0}}
高损风险|High Loss
可能折损|Risk of Loss
无永久损失|No Losses
派出 {{0}} 只采集|Send {{0}} to Gather
{{0}}只出征 · {{1}}|Send {{0}} · {{1}}
高回报 · 增恶名|High Loot · +Infamy
⚡ 元素反应|⚡ Elements
元素反应|Elemental Reactions
关闭提示|Dismiss tip
摇奖：3个相同图案掉1件零件，凑齐头、躯干和腿即可去拼装台组装魔偶。|Spin: Match 3 icons to win 1 part. Collect a Head, Body, and Legs to assemble a golem at the Workbench.
拼装：点下方槽位装上头、躯干、腿（翅膀可选），右侧看承重与共鸣，点确认完成。|Assemble: Pick a Head, Body, and Legs below (Wings optional), check load & synergy on the right, then Confirm Build.
操作指南与元素反应|How to Play & Elemental Reactions
🖱 左键拖拽：平移视角|🖱 Left-Drag: Pan Camera
🖱 左键拖拽：框选魔偶|🖱 Left-Drag: Box Select
切换左键拖拽行为：平移视角 或 框选魔偶（中键随时平移）|Switch left-drag behavior: Pan Camera or Box Select (Middle-drag always pans)
弹出铁刺攻击经过的敌人。放置后可 Shift 选中编为 1–9 组，按数字键手动伸缩（需电力）。|Extend spikes to stab passing enemies. Shift-select to assign Group 1–9 and toggle with number keys (requires power).
电击并麻痹目标，可传导至积水。需选中打开或编为 1–9 组手动开关（需电力）。|Shocks and paralyzes targets; conducts through water. Toggle manually or assign Group 1–9 (requires power).
伪装宝箱并自动伏击靠近的敌人（无需电力）。|Disguises as a chest and ambushes approaching enemies automatically (no power needed).
敌人踩上自动翻开使目标坠入陷坑；也可 Shift 编组手动开合（需电力）。|Opens automatically when stepped on; can also be Shift-grouped for manual control (requires power).
冻结附近单位与积水；默认自动发射，也可切换手动或编组发射（需电力）。|Freezes nearby units and water. Fires automatically, or switch to manual / group firing (requires power).
滚动撞击路径目标；可由活塞推动、坡道滚落或编组触发（无需电力）。|Rolls to crush enemies in its path. Triggered by pistons, slopes, or control groups (no power needed).
推动前方单位和物体；可自动感应或 Shift 编为 1–9 组手动触发（需电力）。|Pushes units and objects ahead. Auto-senses or Shift-group 1–9 for manual triggers (requires power).
持续沿箭头方向输送单位和物体；可编组批量开关或调速（需电力）。|Continuously moves units and objects along the arrow. Group to toggle or adjust speed (requires power).
自动反射来袭魔法与凝视；可左键拖拽调整滑轨与朝向（无需电力）。|Automatically reflects magic and gaze attacks. Left-drag to slide or adjust facing (no power needed).
⚠察觉翻板异响|⚠ Hearing trapdoor latch
⚠避开炸弹头|⚠ Backing off from Bomb Head
⚠避开炸弹!|⚠ Watch the bomb!
↗绕开正面!|↗ Flanking gaze!
🛡盾击截停|🛡 Shield-bashing rusher
🛡盾击截停!|🛡 Bash intercept!
🎯压制空中!|🎯 Focusing airborne!
伸出铁刺|Extend Spikes
收回铁刺|Retract Spikes
打开翻板|Open Trapdoor
关闭翻板|Close Trapdoor
当前无法操作翻板陷坑|Cannot operate trapdoor right now
供电不足，无法打开翻板|Not enough power to open trapdoor
开水|Turn water on
关水|Turn water off
可手动开关或 Shift 编为 1–9 组伸缩。|Toggle manually or Shift-group to keys 1–9.
需手动开关或 Shift 编为 1–9 组放电。|Toggle power manually or Shift-group to keys 1–9.
伪装宝箱，敌人靠近自动伏击。|Disguised as a chest; ambushes enemies automatically.
踩踏自动翻开，也可手动开关或编为 1–9 组。|Opens on step, or toggle manually / Shift-group to 1–9.
默认自动发射，可切手动或编为 1–9 组。|Auto-fires by default; can switch to manual or Group 1–9.
可手动开关或 Shift 编为 1–9 组放水。|Toggle water manually or Shift-group to keys 1–9.
本波魔偶损毁归因：|Golem losses this wave: 
火焰伤害|Fire damage
寒冰伤害|Cold damage
穿刺/箭矢|Pierce / Arrows
斩击|Slash damage
钝击/近战|Blunt / Melee
炸弹头殉爆|Bomb Head detonation
`; 
  const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}
  GameI18n.add(entries);
})();
