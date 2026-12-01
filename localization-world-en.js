(function(){
  'use strict';
  const pairs=`
① 正门入口|① Main Entrance
⑫ 地下城内殿|⑫ Inner Sanctum
东翼岩窟|East Cavern
搭乘吊轨|Board Rail
腿|Legs
头|Head
翼|Wings
【魔法书】|Spellbook:
秒冷却|s cooldown
吊轨已断电|Rail unpowered
格动力地板| conveyor tiles
已清除损毁机关|Destroyed mechanism cleared
只能在战前或关间分配修复剂|Assign repair tonics before battle or between stages
推动圆石|Push Boulder
摇奖机无法到达|Cannot reach the slot machine
角色正在前往摇奖机|Operator approaching the machine
第|Stage
关| 
第{{0}}关|Stage {{0}}
第 {{0}} 关|Stage {{0}}
剩余|Remaining
攻击+|Attack +
物理减伤约|Physical reduction ≈
元素减伤约|Elemental reduction ≈
速度+|Speed +
击退冲量-|Knockback -
技能冷却-|Cooldown -
· 重|· Weight
将「{{0}}」放到脚边|Drop {{0}} here
坐|Sit
岩板施法|Casting Stone Bridge
🌋 熔岩改造池|🌋 Converted Lava Pool
回收点|Recovery Point
放球点|Drop Point
· 蝠巢|· Bat Roost
不可编辑|Fixed
拆除家具并回收材料|Remove furniture and recover materials
取消原址重建|Cancel rebuilding
🔨 拆除并回收材料|🔨 Remove for Materials
🔨 拆除（回收1建材）|🔨 Remove (+1 Material)
🚪 放置/切换 A闸门|🚪 Place / Toggle Gate A
🚪 放置/切换 B闸门|🚪 Place / Toggle Gate B
🪜 点击旋转下坡方向 / 拆除|🪜 Rotate Slope / Remove
🪜 修筑阶梯坡道 (4金·顺坡加速滚石)|🪜 Build Ramp (4g · Accelerates Boulders)
🪨 收回圆石|🪨 Recover Boulder
🪨 圆石（22金+6建材）|🪨 Boulder (22g + 6 Materials)
⚙ 单格活塞 · 免费 · -2电力|⚙ Piston · Free · -2 Power
⇄ 动力地板 · 7金+3建材 · -1电力|⇄ Conveyor · 7g + 3 Materials · -1 Power
拆除发电机|Remove Generator
仅可建在带⚡标记的地热岩面上|Build only on geothermal rock marked ⚡
🏛 铺设设施|🏛 Place Facility
💰 点击放置宝箱|💰 Click to Place Chest
💰 点击选中宝箱|💰 Click to Select Chest
⚠可燃气体 · 避火|⚠ Flammable Gas · Keep Fire Away
损坏|Damaged
无供电|Unpowered
电极板|Shock Plate
宝箱怪|Mimic
🎁空箱|🎁 Empty Chest
🎁拟态|🎁 Disguised
🪨滚石|🪨 Boulder
⚡短路|⚡ Short Circuit
⚡电阱|⚡ Shock Floor
💧蓄水翻板|💧 Flooded Pit
🕳翻板|🕳 Trapdoor
🚰放水中|🚰 Water Flowing
🌋地热坑|🌋 Geothermal Vent
🗡地刺|🗡 Spikes
🔧损坏·需维修|🔧 Damaged · Repair Needed
落坑·待回收|In Pit · Recovery Needed
绞盘回收中|Winching Back
回收受阻|Recovery Blocked
石球在外|Boulder Away
待装填|Awaiting Reload
持续开启 · 危险|Held Active · Dangerous
已开启 · 等待就绪|On · Readying
尖刺缩回|Spikes Retracted
待命·单次发射|Ready · Single Shot
完好·自动循环|Intact · Auto-cycle
⚡短路停机|⚡ Shorted Out
📯 近卫集结|📯 Defenders Rallying
🟢弹跳中|🟢 Pouncing
🟢弹簧前摇|🟢 Pounce Wind-up
🛩铁处女实体俯冲|🛩 Capture Dive
⚠铁处女俯冲前摇|⚠ Dive Wind-up
🛞加速冲撞 · 不可转向|🛞 Charging · Cannot Turn
🛞轮盘蓄力 · 可侧闪|🛞 Charge Wind-up · Can Sidestep
🕷蛛足绕侧翼|🕷 Flanking
🎯三连发 · 剩余{{0}}|🎯 Burst · {{0}} Shots Left
球顶踩滚|Rolling Boulder from Above
🛡盾阵展开|🛡 Guard Deploying
🛡正面盾阵|🛡 Frontal Guard
🪨展翼前摇|🪨 Wing Wind-up
🛡石翼挡箭|🛡 Stone Wing Guard
⚠岩裂|⚠ Shell Cracked
🐍石瞳凝视|🐍 Petrifying Gaze
🔧 换{{0}}|🔧 Refit {{0}}
📦 拾件|📦 Recovering Part
移动 → 驻守|Move → Hold
指定攻击|Attack Target
🚶 前往驻防|🚶 Moving to Post
👁 潜伏|👁 Ambush
双臂慢爬 · 可持续|Crawling on Arms
王国改造魔偶|Royal Golem
搬运摇奖机|Carrying Slot Machine
💰携宝逃跑!|💰 Escaping with Loot!
撤退|Retreat
💫晕|💫 Stunned
+物品|+Item
▼ 入口① 正门|▼ Entrance ① Main Gate
▲ 入口② 南侧洞口|▲ Entrance ② South
◀ 入口③ 东侧洞口|◀ Entrance ③ East
💨 携情报撤退|💨 Retreating with Intel
🔮 魔法探子|🔮 Magic Scout
✕ 不可放置|✕ Cannot Place
⚡ 潜伏伏击点!|⚡ Ambush Position!
✓ 点击部署|✓ Click to Deploy
· 拖拽铺设|· Drag to Place
计时随游戏速度变化，暂停时停止|Timer follows game speed and stops while paused
右键零件：缺头/腿则补装；无外接翼则直接装翼，已有翅膀则拾起携带|Right-click parts to replace missing heads or legs, fit missing wings, or carry them.
负重取决于腿、躯干和翅膀；在魔偶指挥面板打开「携带物」，逐件选择丢弃；进储藏室入库|Capacity depends on legs, body and wings. Drop individual items under Cargo, or enter Storage to unload.
零件有消散时限；无指令的残缺魔偶还会自动寻找附近缺件|Dropped parts expire. Idle damaged golems search nearby for missing parts.
☠ 亡灵骨笼残骸 · 骨材不腐|☠ Bone Cage Remains · Bones Do Not Decay
☠ 躯干遗骸 · 已损毁|☠ Body Wreckage · Destroyed
幸存的头、腿和翼会独立散落，各自计算有效期|Surviving heads, legs and wings drop separately with individual expiry timers.
残骸失效 · 无法再安装|Expired · Cannot Fit
右键回收|Right-click to Recover
当前选中的魔偶|Selected Golem
待拼装组合|Planned Build
库存|Storage
在库存中挑选装配零件|Choose parts from storage
让待命魔偶从寝室出发，主动走向迷宫各路口与门口驻防|Send reserve golems from the bedchamber to defensive positions.
全部待命魔偶|All Reserve Golems
▼ 收起编辑栏|▼ Hide Build Tools
选择工具，在地图上布防|Choose a tool to prepare your defenses
战斗中不能施工|Cannot build during battle
建造时扣金币；新图纸在关间购买|Pay on placement. Buy new blueprints between stages.
✓ 东翼已开|✓ East Wing Open
⛏ 东翼|⛏ East Wing
✓ 地窖已开|✓ Cellar Open
⛏ 地窖|⛏ Cellar
({{0}}金)|({{0}}g)
(1砖)|(1 Material)
🚪 A闸|🚪 Gate A
🚪 B闸|🚪 Gate B
智4·远距 ×1|Int 4 · Long Range ×1
轻1·齐射 ×1|Weight 1 · Volley ×1
稳2·粘韧 ×1|Load Capacity 2 · Resilient ×1
暗室砖|Ambush Floor
地砖|Spike Floor
铸造砖|Lava Floor
聚灵砖|Bone Shrine Floor
石板|Plain Floor
宅邸大门已拆除 · 门洞畅通|Gate Removed · Passage Open
已上锁，冒险者需破门或开锁|Locked. Adventurers must break in or pick the lock.
门锁被撬开|Lock Picked
大门已被砸开|Gate Broken Open
规划魔偶待命区|Mark Reserve Area
撤销魔偶待命区|Remove Reserve Area
建造房间|Build Room
铺设道路|Lay Road
点击已划定的待命区即可撤销；魔偶留在原地，不会消失。右键退出。|Click a reserve area to remove it. Golems stay in place. Right-click to exit.
点击另一角确认；覆盖旧待命区会替换整块旧区域。右键取消。|Choose the opposite corner. Overlapping replaces the old area. Right-click cancels.
框选至少 2×2 地面，每格供一只魔偶站立待命；无需建材，不存放物资。|Mark at least 2×2 tiles, one golem per tile. Free; holds golems, not supplies.
点击第一个角，至少4×4格；南侧留两格门洞。围墙每格3建材，缺少的每份用3金补足。|Choose corners for at least a 4×4 area. Leaves a 2-tile south doorway. Walls cost 3 Materials per tile; each missing Material costs 3g.
点击起点，再点击终点；每格1金，角色优先沿道路寻路。同一格点两次可移除道路。|Choose start and end. 1g per tile; units prefer roads. Click the same tile twice to remove a road.
左键连续建造或拖拽成排，右键退出|Click or drag to build. Right-click to exit.
右键零件：缺头腿就补装；没外接翼便装翼，已有翼则搬运。|Right-click parts to fit missing parts or carry extras.
22金+6建材|22g + 6 Materials
⚙ 单格活塞|⚙ Piston
18金+6建材|18g + 6 Materials
7金+3建材|7g + 3 Materials
30金+4建材|30g + 4 Materials
⌁ 铺设吊轨|⌁ Build Overhead Rail
4金+2建材/格|4g + 2 Materials/tile
（按格）|(per tile)
石墙|Stone Wall
🛤 铺路|🛤 Lay Road
1金/格|1g/tile
已断电|Unpowered
循环：|Loop:
右键选目的地 · 点击释放|Right-click destination · Click to release
右键吊起物体|Right-click to lift an object
恢复供电|Restore Power
恢复回收循环|Resume Recovery Loop
熔岩陷坑|Lava Pit
（供电不足）|(Not Enough Power)
可安装在翻板坑底。|Can be fitted at the bottom of a trapdoor pit.
通电时每秒电伤5点，并持续麻痹。|Powered: 5 shock damage per second and paralysis.
普通坠落15%；熔岩持续灼烧；坑底尖刺额外25%。|Fall: 15% max HP. Lava keeps burning; bottom spikes add 25%.
冻结1.5格内单位与积水；可被高阶近战击回。冷却9秒。|Freezes units and water within 1.5 tiles; elite melee fighters may bat it back. 9s cooldown.
使目标坠入熔岩。|Drops targets into lava.
已开凿|Excavated
地下岩层|Underground Rock
开凿东翼|Excavate East Wing
开凿地下层|Excavate Cellar
右键打开宝箱|Right-click to open chest
搬运宝箱|Move Chest
拆除 · 回收 1 建材|Remove · +1 Material
已回收 1 建材|Recovered 1 Material
拆除空宝箱|Remove Empty Chest
· 解锁蝠巢|· Opens Bat Roost
打开门|Open Door
关闭门|Close Door
拆门 · 回收2建材|Remove Door · +2 Materials
已破坏|Broken
关闭，阻挡通行|Closed · Blocks Passage
打开，允许通行|Open · Allows Passage
已上锁|Locked
被撬开|Picked Open
打开大门|Open Gate
关门上锁|Close and Lock
大门状态已更新|Gate state updated
修门并上锁 · 8金|Repair and Lock · 8g
大门已修复并上锁|Gate repaired and locked
拆除宅邸大门 · 回收2建材|Remove Estate Gate · +2 Materials
拆除宅邸大门|Remove Estate Gate
宅邸大门已拆除，可在施工菜单重新建造双格门。|Gate removed. Build a replacement double door in Construction.
派人开门|Send Someone to Open
派人关门|Send Someone to Close
战斗大门操作|Battle Gate Controls
撤销大门操作|Cancel Gate Order
🚧 门洞有人，必须移开后才能关门|🚧 Clear the doorway before closing
🚪 操作进度|🚪 Progress
⚠ 操作受击或眩晕，中断等待恢复|⚠ Interrupted by damage or stun; waiting to recover
🚶 操作员正赶往大门|🚶 Operator approaching gate
门轴冷却|Gate Hinge Cooldown
家具建造|Build Furniture
只能在准备阶段建造家具|Furniture can only be built during preparation
请选择家具|Choose furniture
该位置无法放置家具|Cannot place furniture here
家具已建造|Furniture built
燃烧中的家具无法修复|Burning furniture cannot be repaired
燃烧中|Burning
重伤 · 卷轴撤离|Critical injury · Escape scroll
件待修复/重建| need repair / rebuilding
完好|Intact
无需重建|No rebuilding needed
清理残骸|Clear Wreckage
拆除|Remove
拆除家具|Remove Furniture
原址重建|Rebuild Here
修复|Repair
重建家具|Rebuild Furniture
修复全部家具|Repair All Furniture
已选|Selected
个活塞| pistons
· 统一方向|· Set Group Direction
组|Group
📦 送货至储藏室 ·|📦 Delivering to Storage ·
· 超重无法移动|· Overloaded; Cannot Move
当前选中 ·|Selected ·
待拼装 ·|Planned Build ·
攻|Atk
智|Int
体格|Size
速|Spd
武技 · 可扑倒|Techniques · Can Topple
铁链拽回逃兵|Chains Pull Fleeing Foes
超稳高射速|Stable Rapid Fire
弹跳击退 · 缓慢再生|Bouncing Knockback · Slow Regen
双瓶投胶 · 控路 · 怕火|Twin Glue Shots · Area Control · Fire-weak
轻盈骨爪近战 · 怕火|Light Claw Melee · Fire-weak
稀有亚龙鳞甲|Rare Draconic Armor
重3黄金发条甲|Gilded Clockwork Armor · Weight 3
速-45% · 弹簧压垮 · 地刺仍伤躯干|Speed -45% · Springs Crushed · Spikes Can Hit Body
速-30% · 失免刺|Speed -30% · Spike Immunity Lost
重击 · 砸腿伤+30%|Heavy Impact · Leg Damage Taken +30%
直径两格，可由魔偶或活塞推动。|Two-tile diameter. Golems or pistons can push it.
方向：|Direction:
右 →|Right →
下 ↓|Down ↓
左 ←|Left ←
上 ↑|Up ↑
自动|Auto
已回收至库存|Returned to storage
已拆除损毁机关|Destroyed mechanism removed
已转向|Rotated
转向|Rotate
镜面角度|Mirror Angle
固定|Fixed
自动往复|Auto-shuttle
手动滑动|Manual Slide
静止|Stopped
◁滑动|◁ Slide
滑动▷|Slide ▷
↔自动往复|↔ Auto-shuttle
■停止|■ Stop
改变滑轨方向|Change Rail Direction
8金+3建材|8g + 3 Materials
镜架已调整|Mirror adjusted
控制反射镜|Mirror Controls
调整镜面角度|Adjust Mirror Angle
🌋 地热熔岩房|🌋 Geothermal Lava Room
♨ 温泉浴池|♨ Hot Spring Bath
每0.7秒造成火焰伤害，不区分敌我。|Deals fire damage every 0.7s to allies and enemies.
布防时每秒恢复6点生命。|Restores 6 HP per second during preparation.
温泉损坏。|Hot spring damaged.
让 Aldren 泡澡|Send Aldren to Bathe
修复温泉 · 4建材|Repair Spring · 4 Materials
♨ 恢复温泉|♨ Restore Hot Spring
🌋 改造熔岩房|🌋 Convert to Lava
Aldren 泡澡|Aldren Bathing
修复温泉|Repair Hot Spring
改造温泉房|Convert Hot Spring
前往温泉|Going to Hot Spring
泡澡 · 满血|Bathing · Full HP
泡澡中|Bathing
摇奖中|Spinning
坐着|Seated
前往座位|Going to Seat
前往床铺|Going to Bed
休息 · 满血|Resting · Full HP
休息中|Resting
移动中|Moving
待命|Standing By
已学魔法|Learned Spells
· 主动释放|· Cast Manually
最多3只 · 6格 · 18秒冷却|Up to 3 Golems · 6 Tiles · 18s Cooldown
布防时免费回血 · 每秒6点|Free healing during preparation · 6 HP/s
🔮 秘法弹|🔮 Arcane Bolt
单次射击|Single Shot
到床上休息|Rest in Bed
已满血|Full HP
躺到床上|Lie Down
更换方向|Change Direction
持续试射中|Test Firing
持续射击中|Sustained Fire
按冷却持续射击|Repeat shots as cooldown allows
Aldren 施法|Aldren's Spells
，回收1建材|; recovered 1 Material
(免费)|(Free)
🔮 Aldren 已习魔法：|🔮 Aldren's Spells:
🔮 Aldren 的秘法：暂未研习（可在【战利品】将魔法书交给 Aldren 或高价卖出）|🔮 No spells learned. Give Aldren spellbooks from Loot, or sell them.
迷宫石墙|Dungeon Wall
· 🕯 含增幅火炬柱(攻击间隔缩短12%)|· 🕯 Empowering Torch (attack interval -12%)
厚重的石砌城墙。使用【🧱 筑墙/拆墙】工具可点击内部石墙拆除或修建新弯道！|Thick stone walls. Use Build / Remove Walls to reshape internal passages.
请先点击地图上的宝箱，再点目标空地放置|Click a chest, then open ground to place it.
点击地板调整方向|Click a conveyor to change its direction
点击放置活塞|Click to Place Piston
点击放置圆石|Click to Place Boulder
已恢复推荐九曲迷宫布局！|Default winding layout restored
仅准备期可重置|Reset during preparation only
已取消号令集结|Rally cancelled
📯 点击号角范围内的地面，让附近最多3只魔偶集结。Esc取消。|📯 Click ground within rally range to gather up to 3 golems. Esc cancels.
Aldren 尚无法吹响号角：需在战斗中站稳且冷却结束|Rally requires Aldren to stand still in battle with the cooldown ready.
战斗中不会对己方魔偶发动手动攻击|Cannot manually attack allied golems in battle
⚠ 这是己方魔偶。4秒内再次右键同一只，才会真的攻击；点别处取消|⚠ Allied golem. Right-click it again within 4s to attack. Click elsewhere to cancel.
Aldren 攻击己方魔偶|Aldren Attacks Allied Golem
战斗大门指令|Gate Order
Aldren 不直接追击勇者，请改用魔偶|Use golems to pursue adventurers
请先左键选中一只魔偶|Select a golem first
请点击一名仍在战斗的勇者|Choose an adventurer still in combat
已指定攻击目标|Attack target set
沿路径移动，到达后驻守|Following route; will hold on arrival
选中的魔偶不在吊轨正下方，请先移动到吊轨下|Move the golem directly beneath the rail first
吊轨操作失败|Rail action failed
搭乘|Board
放开|Release
魔偶已搭乘吊轨|Golem boarded the rail
魔偶已离开吊轨|Golem left the rail
吊轨建造完成|Rail built
建造吊轨|Build Rail
批量搭乘吊轨|Board Rails as Group
无法放开载荷|Cannot release load
批量放开吊轨|Release Group from Rails
右键点击轨道下方的魔偶、圆石、魔导镜或宝箱怪|Right-click a golem, boulder, mirror or mimic beneath the rail.
吊轨指令已执行|Rail order executed
吊轨操作|Rail Controls
批量吊轨操作|Group Rail Controls
宝箱已打开|Chest opened
开启宝箱|Open Chest
吊轨移动失败|Rail movement failed
吊轨编组移动|Move Rail Group
已派出|Sent
个单位| units
个无法就位| could not reach position
集体移动|Group Move
魔偶沿吊轨移动|Golem Moving Along Rail
吊轨移动|Rail Movement
离开吊轨|Leave Rail
已撤销这条右键指令|Order cancelled
已下令：缺件则补装，否则携带（再次右键撤销）|Recover missing part, or carry it. Right-click again to cancel.
已加入右键指令队列（再次右键撤销）|Order queued. Right-click again to cancel.
右键指令队列|Order Queue
机关恢复自动|Automatic Triggering Restored
已有墙体或家具|Wall or furniture in the way
墙体施工|Wall Construction
布置陷阱|Place Trap
已连成{{0}}格 · 可继续点拐点，右键确认|{{0}} tiles connected. Add turns or right-click to confirm.
回收循环已启用：吊回此处放下，推出后等待同一石球回收|Recovery loop set: lift back here, drop, launch, then recover the same boulder.
记住技能方向|Remember Aim Direction
请选择可通行的地面|Choose walkable ground
起点已标记，再点击巡逻终点|Start marked. Choose the patrol endpoint.
沿两点间道路往返，接敌后返回路线|Patrol between the points; return after combat.
撤销待命区|Remove Reserve Area
已撤销待命区，原有魔偶就地驻守；现在可重新划定|Reserve area removed. Golems hold in place. You can mark a new area.
场景施工|Construction
（已覆盖旧区域，原魔偶就地驻守）|(Old area replaced; existing golems hold in place)
已移除道路|Road removed
与物品| and items
请点击一名存活的冒险者作为技能目标|Choose a living adventurer as the skill target
已下达技能指令|Skill ordered
◇ 反射镜已装好 · 点镜架旋转/沿滑轨移动|◇ Mirror installed. Click it to rotate or slide along its rail.
搭建魔导镜|Build Mirror
拆除建筑|Remove Structure
已建造双格门，点击门可开关|Double door built. Click it to open or close.
圆石已收回|Boulder recovered
已放置石球|Boulder placed
活塞已拆除|Piston removed
已拆除|Removed
机关施工|Mechanism Construction
建造发电机|Build Generator
请先点击一座未开启的宝箱|Choose an unopened chest first
宝箱已放好|Chest placed
搬箱完成|Chest move complete
✨ 魔偶已显化入阵！|✨ Golem Deployed!
⚡ 陷阱部署成功！|⚡ Trap Placed!
修复剂已分配|Repair tonic assigned
📦 战利品已使用！|📦 Loot Used!
分配或使用道具|Assign or Use Items
🦇 获得【蝠翼组件】×1，已入拼装台|🦇 Bat Wings ×1 added to storage
领取蝠翼|Claim Bat Wings
⚙ 闸门 SHIFT：B组开 / A组关|⚙ SHIFT: Gates B Open / A Closed
⚙ 闸门 SHIFT：A组开 / B组关|⚙ SHIFT: Gates A Open / B Closed
◧ 显示侧栏|◧ Show Sidebar
残骸|Wreckage
破损|Broken
迎敌期间不能即时搬运宝箱，先守住这一批|Move chests after the battle
点击地面放下宝箱|Click ground to put down the chest
开凿地下层或东翼岩窟后可发现天然熔岩裂隙|Excavate the cellar or east cavern to find geothermal vents.
点击起点、拐点、终点自动补齐，右键确认|Choose start, turns and end. Right-click to confirm.
取消铺设|Cancel Rail Placement
左键选轨道或吊架，右键装载或移动|Click a rail or hanger; right-click to load or move.
退出吊轨操作|Exit Rail Controls
吊轨已恢复供电|Rail power restored
吊轨供电|Rail Power
已释放|Released
释放吊轨载荷|Release Rail Load
点击同一吊轨下、活塞前的石球落点；自动对齐半格。右键取消。|Choose a drop point beneath this rail, in front of the piston. Snaps to half tiles. Right-click cancels.
已恢复石球回收循环|Boulder recovery loop resumed
已暂停石球回收循环|Boulder recovery loop paused
回收循环开关|Recovery Loop Toggle
吊轨已回收至库存|Rail returned to storage
拆除吊轨|Remove Rail
点击空地安放反射镜|Click open ground to place a mirror
已取消安装镜架|Mirror placement cancelled
先框选一块魔偶待命区；这不是材料仓库|Mark a reserve area for golems first. Materials do not need one.
回库设置|Reserve Settings
全部回库|All to Reserve
原地驻守，不主动追击，自动攻击射程内敌人|Hold Position: attack enemies in range without pursuing them.
⬇ 魔偶正在降落地面|⬇ Golem Landing
⬆ 魔偶已恢复翼部升空|⬆ Golem Taking Off
💣 炸弹头已分离|💣 Bomb head released
炸弹头已分离|Bomb head released
击回炸弹！|Bomb redirected!
请选择敌人或炸弹|Choose an enemy or bomb
仅能在战斗中攻击炸弹|Bombs can only be attacked in battle
魔偶无法攻击炸弹|Golem cannot attack bombs
炸弹已消失|Bomb is gone
至少选中两只魔偶|Select at least two golems
编组已不存在|Group no longer exists
点击选择编组 · Shift点击替换 · 右键删除|Click to select group · Shift-click to replace · Right-click to delete
编组已更新|Group updated
编组已创建|Group created
创建魔偶编组|Create golem group
删除魔偶编组|Delete golem group
右键地面移动；右键敌人、圆石或炸弹攻击。|Right-click ground to move; right-click an enemy, boulder or bomb to attack.
已下达集体攻击|Group attack ordered
已下达集体驻守|Group hold ordered
已瞄准炸弹|Bomb targeted
炸弹头需要魔偶在地面且能行动|The golem must be grounded and able to act.
炸弹头引信|Bomb Fuse
已设自动索敌：必须看见且接近得了目标；不会隔墙攻击|Target priority set. Requires a visible, reachable target.
调整魔偶自动索敌|Change Target Priority
中庭较挤，请先进入布防期在迷宫空地放置。|Courtyard crowded. Deploy on open dungeon ground during preparation.
关间派遣：|Expedition:
关间劫掠|Between-stage Raid
🎯 集火锁定：|🎯 Focus Target:
两只魔偶已互换部件|Golems exchanged parts
摇奖机已修理完好|Slot machine fully repaired
维修摇奖机|Repair Slot Machine
🎯收回石翼 · 开弩|🎯 Fold Wings · Fire Bolts
🛡石翼护线 · 收弩|🛡 Stone Wing Guard · Hold Fire
② 点击终点 · 再点设置巡逻取消|② Choose endpoint · Set Patrol again to cancel
① 点击巡逻起点 · 再点设置巡逻取消|① Choose start · Set Patrol again to cancel
自由行动：自主游走、追敌|Roam: wander and pursue enemies
巡逻：沿路线接敌，战后回线|Patrol: engage along route, then return
停止：不移动，只攻击射程内敌人|Stop: attack in range without moving
驻守：小范围接敌，战后归位|Hold: engage nearby, then return to post
陷阱自由测试|Trap Sandbox
关卡|Stage
路线|Route
测试关卡|Test Stage
测试路线|Test Route
善人线 · 无恶名|Peaceful · No Infamy
恶人线 · 恶名2|Raider · Infamy 2
恶人线 · 恶名5|Raider · Infamy 5
王国军 · 恶名8|Royal Army · Infamy 8
载入关卡（清空布置）|Load Stage (Clear Layout)
重试本次布防|Retry This Layout
领取全部部件|Get All Parts
保存测试|Save Test
金币 / 建材 ∞ · 陷阱全解锁 · 测试存档与正式进度独立|Unlimited Gold / Materials · All Traps · Separate Test Save
返回正式游戏|Back to Campaign
（测试存档）|(Test Save)
先布置并开始迎敌，之后可恢复开战前的布防|Start a battle first so you can restore its pre-battle layout.
已恢复开战前的魔偶、机关和敌人，可以调整后再次迎敌|Pre-battle golems, traps and enemies restored. Adjust and try again.
每种头、身体、腿和翅膀各领取一件，可重复领取|Adds one of each head, body, legs and wings. Repeatable.
测试布置已保存，刷新后会恢复|Test layout saved. It will persist after reloading.
测试布置保存失败|Test save failed
已恢复上次测试|Previous test restored
测试存档读取失败，尚未覆盖；载入关卡可开始新测试|Could not load test save; existing save was kept. Load a stage to start a new test.
善人线剧情预览 · 不影响存档|Peaceful Story Preview · Does Not Affect Saves
最终关剧情预览 · 不影响存档|Final Stage Preview · Does Not Affect Saves
返回魔偶检查台|Back to Golem Viewer
测试布置已独立保存|Test layout saved separately
测试存档保存失败，请检查浏览器存储权限|Test save failed. Check browser storage permissions.
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
