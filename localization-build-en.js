(function(){
 'use strict';
 const pairs=`
请点击要拆除的建筑或机关|Select a structure or device to demolish
该格已存在机械闸门|A gate already occupies this tile
该格已有魔导镜或滑轨|A mirror or mirror rail occupies this tile
此格已有活塞墙|A piston occupies this tile
此格被圆石占据，请先移开圆石|Move the boulder first
该格放有宝箱，请先移开宝箱|Move the chest first
该格有魔偶，请先移开|Move the golem first
该格有冒险者|An adventurer occupies this tile
该格有魔偶师，请先移开|Move Aldren first
该格已部署陷阱，请先拆除|Remove the trap first
该格架设有地热发电机，请先拆除|Remove the generator first
仅在战前准备期可修改墙体结构|Change walls before battle
超出地图范围|Outside the map
超出地图|Outside the map
天然熔岩裂隙仅用于地热发电|Natural vents are reserved for geothermal generators
此格为活塞机械底座，请用【单格活塞】工具拆除|Use the Piston tool to remove this base
请点击要拆除的墙体或家具|Choose a wall or furniture to remove
天然岩层、地图边界与固定设施不可拆除|Cannot remove natural rock, map edges or fixed structures
固定区域不可施工|Cannot build in fixed areas
请先拆除动力地板|Remove the conveyor first
此格有吊轨，不能砌墙|Rail blocks wall placement
已清除墙体重建记录|Wall rebuild plan removed
已收入库存|Returned to storage
回收1建材|Recovered 1 Material
不能彻底封死正门到寝室的通路！|Leave a route from the main gate to the bedchamber!
不能将未开启的宝箱彻底封死在墙内！|Leave a route to unopened chests!
只能在布防阶段修复墙体|Repair walls during preparation
待重建位置被占用，请先腾空|Clear the rebuild site first
墙体完好，无需修复|Wall needs no repairs
只能在宅邸布防时建造双格门|Build double doors during preparation
两格门需要连续空地，不能覆盖墙、家具或机关|Needs two adjacent clear tiles, without walls, furniture or mechanisms
不能与已有门重叠|Cannot overlap an existing door
双格门需要18金币和4建材|Double door costs 18g and 4 Materials
🚪 建造双扇密闭门：关闭时阻挡通行，点击门可独立开关。|🚪 Double door built. Click to open or close; blocks passage when closed.
找不到这扇门|Door not found
当前不能操作门|Cannot operate the door now
只能在布防时拆门|Remove doors during preparation
已拆门，回收2建材|Door removed. Recovered 2 Materials.
仅布防期可修门，金币不足或仍在战斗|Cannot repair: must be before battle with enough gold.
门已修复，可手动关门|Door repaired. Can be closed manually.
门已损坏，布防期选中后修复|Door damaged. Select it during preparation to repair.
门口有人，不能关门|Doorway occupied; cannot close
门已关闭，阻挡通行|Door closed; passage blocked
门已打开|Door open
仅在战前准备期可布置/拆除闸门|Place or remove gates before battle
闸门不能覆盖墙体、固定设施或动力地板|Gates cannot overlap walls, fixed structures or conveyors
布置机械闸门需 6 金币|Gate costs 6g
不能放在宝箱正上方|Cannot place on a chest
不能放在地热发电机正上方|Cannot place on a generator
仅在战前准备期可改造房间与设施地板|Change rooms and special floors before battle
未知设施类型|Unknown facility
只能在内部可通行石板上铺设设施|Place on walkable indoor stone floor
天然熔岩裂隙不能人工铺设或改造|Natural vents cannot be built or converted
此处已是普通石板|Already plain floor
仅在战前准备期可调整宝箱位置|Move chests before battle
未找到未开启的宝箱|No unopened chest found
这是假宝箱机关，无法当作普通财宝搬运|This is a mimic, not a movable treasure chest
点击闪光格放下宝箱，完成后就能自由调整位置|Place the chest on the glowing tile first. You can move it freely afterward.
宝箱不能放在墙体、正门或寝室固定区域|Cannot place chests on walls, the main entrance or fixed bedchamber areas
宝箱不能放在动力地板上|Cannot place chests on conveyors
宝箱不能放在机械闸门上|Cannot place chests on gates
该格已放置其他宝箱|Another chest occupies this tile
宝箱必须位于正门可达的位置|Chest must be reachable from the main gate
仅在战前准备期可重置迷宫蓝图|Reset the dungeon layout before battle
↺ 已恢复推荐九曲迷宫蓝图与初始闸门、宝箱、发电机配置。|↺ Default layout, gates, chests and generators restored.
吊轨不能穿墙或覆盖固定设施|Rails cannot cross walls or fixed structures
这段被墙或已有轨道挡住，请先点击绕行拐点|Wall or rail blocks this segment. Add a turn to go around.
请先吊起要循环回收的石球|Lift the boulder before setting a recovery loop
请选择同一吊轨下的落点|Choose a drop point beneath the same rail
此落点放不下完整石球，请选活塞前的两格空地|Needs room for the whole boulder. Choose two clear tiles in front of the piston.
正在吊回落点|Returning to Drop Point
尚未设置石球回收循环|No boulder recovery loop set
当前不能切换吊轨供电|Cannot toggle rail power now
至少选择两个相邻格|Choose at least two adjacent tiles
吊轨不能穿过固定石墙、天然岩层、重叠或覆盖固定设施；可越过自建矮墙|Rails can pass over built low walls, but not fixed walls, natural rock, fixed structures or other rails.
请逐格连接，允许直角转弯|Connect adjacent tiles. Right-angle turns allowed.
当前不能装载|Cannot load now
请选择未挂载且已停稳的物体|Choose a stationary object that is not already hanging
剩余电力不足以吊起该物体|Not enough power to lift this object
该物体当前无法吊起|Cannot lift this object now
物体须位于吊轨正下方|Object must be directly beneath the rail
该处已有吊架|A hanger is already here
吊起空间不足或与其他载荷碰撞|Not enough lift clearance or another load is in the way
请选择同一吊轨上的目的地|Choose a destination on the same rail
此吊架供电不足|Hanger lacks power
载荷不存在|Load not found
沿途空间不足，载荷无法通过|Route too narrow for the load
当前不能释放|Cannot release now
此吊架断电，机械锁已锁定|Hanger unpowered; mechanical lock engaged
请等石球吊高停稳|Wait for the boulder to rise and settle
请等吊架停稳|Wait for the hanger to stop
下方没有足够落地空间|Not enough landing room below
下方有单位或圆石，请腾空|Clear units and boulders below
宝箱怪不能放在其他陷阱上|Cannot place a mimic on another trap
圆石封住坑口|Boulder Blocks Pit
只能拆除空载吊轨|Unload the rail before removing it
被撞落吊架|Knocked off Hanger
跳下吊轨|Jumped off Rail
抓住吊架|Grabbed Hanger
石球已不存在|Boulder no longer exists
等待供电|Waiting for Power
吊回活塞前|Returning to Piston
已放下 · 等待活塞推出|Dropped · Waiting for Piston
等待石球回到回收点|Waiting for Boulder at Recovery Point
仅在战前准备期可建造或拆除地热发电机|Build or remove generators before battle
只能将发电机架设在内部可通行的石板上|Build generators on walkable indoor floor
只能建在带⚡标记的地热岩面上，普通岩浆不能建造发电机|Generators need geothermal rock marked ⚡, not ordinary lava
不能放在机械闸门上|Cannot place on a gate
不能放在宝箱上|Cannot place on a chest
该格已有机关或物体，请换个空位|Choose a tile without mechanisms or objects
该格或边缘有魔偶，请先移开|Move nearby golems first
发电机需要一整格空地|Generator needs one clear tile
反射镜只能在战前安装|Install mirrors before battle
尚未学习反射镜蓝图|Mirror blueprint not learned
镜架必须安装在通行的空地上|Place mirrors on clear, walkable ground
两面反射镜不能重叠|Mirrors cannot overlap
此格已有魔偶、机关或物件|Golem, mechanism or object occupies this tile
魔导反射镜需要30金币|Mirror costs 30g
◇ 已安装静止魔导镜。可旋转；另装滑轨便可移动。无法抵挡物理攻击。|◇ Mirror installed. Rotate freely, or add a rail to slide it. Does not block physical attacks.
当前无法滑动反射镜|Cannot slide mirror now
先在布防期安装滑轨|Install a mirror rail during preparation first
滑轨被墙体或障碍物阻挡|Mirror rail blocked
反射镜已损坏|Mirror damaged
当前无法操作镜架|Cannot operate mirror now
战斗中不可拆卸反射镜|Cannot remove mirrors during battle
请先从吊轨释放反射镜|Release the mirror from its overhead rail first
仅布防期可安装滑轨|Install mirror rails during preparation
已经安装滑轨|Mirror rail already fitted
供电不足：滑轨需要1电力|Not enough power. Mirror rail needs 1.
滑轨需要8金币|Mirror rail costs 8g
镜架附近没有足够连续空地|Not enough continuous clearance around mirror
先安装滑轨|Install a mirror rail first
滑轨行程不足|Not enough rail travel
布防阶段才能改变滑轨方向|Change mirror rail direction during preparation
没有其他可用滑轨方向|No other clear rail direction
滑轨尽头有墙体或物件|Rail endpoint blocked
未知镜架动作|Unknown mirror action
↪借镜反击|↪ Reflected Counterattack
绕开反射角|Avoiding Reflection Angle
攻击镜架 · 蓄力|Attacking Mirror · Wind-up
接近反射镜|Approaching Mirror
近战挥击|Melee Strike
◇镜面裂痕|◇ Mirror Cracked
💥反射镜碎裂|💥 Mirror Shattered
旧圆石没有两格净空，已全额退回金币。|Old boulder lacked two clear tiles. Full refund issued.
圆石无安全复位空间，已回收并退还22金币。|Boulder lacked a safe reset position. Recovered and refunded 22g.
仅布防期可试运行|Test devices during preparation
只能战前摆放实体圆石|Place boulders before battle
尚未学习圆石蓝图|Boulder blueprint not learned
空间不足：圆石直径两格|Not enough space. Boulders are 2 tiles wide.
圆石与角色或机关重叠|Boulder overlaps a unit or mechanism
石球需要22金币|Boulder costs 22g
只能战前放置或旋转活塞|Place or rotate pistons before battle
尚未学习活塞蓝图|Piston blueprint not learned
活塞需要无吊轨的空地|Piston needs clear ground without overhead rail
供电不足：活塞需要2电力|Not enough power. Piston needs 2.
活塞需要18金币|Piston costs 18g
动力地板只能战前铺设或旋转|Place or rotate conveyors before battle
只能铺在实心、可通行石板或门洞地面上|Place on solid walkable floor or in a doorway
尚未学习动力地板蓝图|Conveyor blueprint not learned
供电不足：动力地板每格需要1电力|Not enough power. Each conveyor tile needs 1.
动力地板需要空地，不能覆盖固定建筑、宝箱或机关|Conveyors need clear ground without fixed buildings, chests or mechanisms
动力地板需要7金币|Conveyor costs 7g
仅布防时可转向或拆除机关|Rotate or remove mechanisms during preparation
圆石不存在|Boulder not found
请先从吊轨释放圆石|Release the boulder from its rail first
活塞不存在|Piston not found
未知操作|Unknown action
动力地板不存在|Conveyor not found
未知机关|Unknown mechanism
只能布防时批量开关动力地板|Toggle conveyor groups during preparation
请选择开启或关闭|Choose On or Off
请选择现有动力地板|Choose an existing conveyor
供电不足，无法统一开启所选动力地板|Not enough power for all selected conveyors
已统一|Applied to All
当前不能控制动力地板|Cannot control conveyors now
此处没有动力地板|No conveyor here
平面迷宫不支持斜坡|Ramps are unavailable on a flat map
仅在战前准备期可修筑或转向阶梯坡道|Build or rotate ramps before battle
只能在内部可通行石板上修筑阶梯|Build ramps on walkable indoor floor
仅在准备期或关间休整期可开凿扩建地下城|Excavate during preparation or between stages
未知的扩建区域|Unknown excavation area
东翼古工坊|East Workshop
南部蝠巢|South Bat Roost
此机关必须逐格独立安装|Place this trap one tile at a time
当前不可安装该机关|Cannot install this trap now
需要完整空地|Needs a clear tile
不能覆盖已有地面机关|Cannot overlap a floor mechanism
该格已有陷阱|Trap already here
请使用圆石与活塞组合|Use a boulder with a piston
仅可在布防或休整阶段安装陷阱；敌人进攻中不能瞬间施工|Place traps during preparation or between stages, not during battle
尚未学会该陷阱设计图，请在关间找魔族商人解锁|Buy this trap's blueprint from the merchant between stages
滚石炮需要足够宽的装填空间|Launcher needs enough room to load a boulder
不能放在墙体或封闭闸门上|Cannot place on walls or closed gates
翻板必须安装在一格完整空地的中心|Place trapdoors in the center of a clear tile
陷阱不能重叠堆放，请保持至少半格间距|Traps cannot overlap. Leave at least half a tile between them.
正门与寝室固定区域不可放置陷阱|Cannot place traps in fixed entrance or bedchamber areas
伪装宝箱不能贴在另一只宝箱旁|Leave space between mimics and other chests
诱饵宝箱必须位于冒险者可抵达的通道|Mimic must be on a route adventurers can reach
通道|Passage
战斗中不能维修机关|Repair mechanisms after battle
没有需要修复的陷阱|No traps need repairs
战斗中不能瞬间维修机关；请等本批结束|Repair mechanisms after this battle
机关不存在|Mechanism not found
宝箱怪已死亡，需重新建造|Mimic dead. Build a new one.
宝箱怪生命已满|Mimic at full HP
机关完好，会按冷却自动复位，不需要装填|Mechanism intact. Resets automatically after cooldown; no reload needed.
战斗中不能改装陷阱；请在下一批布防时设置|Modify traps during the next preparation phase
陷阱不存在|Trap not found
宝箱怪靠开箱触发，不支持地板机关模式|Mimics trigger on opening, not floor contact
未知的机关触发模式|Unknown trigger mode
方向必须是有效的非零向量|Choose a valid direction
战斗中不能拆除陷阱；请等本批结束|Remove traps after this battle
请先从吊轨释放宝箱怪|Release the mimic from its rail first
陷阱|Trap
没有随身修复剂|No repair tonics carried
无效的耐久阈值|Invalid durability threshold
没有受损的现存部件|No remaining parts need repairs
自动修复 +{{0}}|Auto-repair +{{0}}
修复 +{{0}}|Repair +{{0}}
战利品不存在|Loot not found
未知道具|Unknown item
增幅槽已满（上限3件）；请先卸下一件。|All 3 augment slots full. Remove one first.
增幅槽已满（最多3件），先卸下一件。|All 3 augment slots full. Remove one first.
旧装备已停用，请重新读取存档完成转换|Legacy equipment retired. Reload your save to convert it.
魔偶不在场|Golem not on the field
找不到该装备|Equipment not found
找不到该增幅道具|Augment not found
Aldren 只研习魔法典籍，武器与武技书请交予魔偶。|Aldren learns spells. Give weapons and technique books to golems.
无效出售数量|Invalid sale quantity
背包数量不足|Not enough items in the bag
金币数值异常|Invalid gold amount
物品编号异常|Invalid item ID
未知物品|Unknown item
宅邸大门不能用闸门 SHIFT 遥控|SHIFT cannot remotely operate the estate gate
迷宫中尚未放置任何机械闸门|No mechanical gates placed
B 组闸门开启 / A 组闸门关闭|Gates B Open / A Closed
A 组闸门开启 / B 组闸门关闭|Gates A Open / B Closed
原地停止 · 就地攻击|Stop Here · Attack in Range
未知自动索敌策略|Unknown target priority
仅布防或战术暂停可更改炮甲策略|Change gargoyle tactics during preparation or pause
未知石像鬼策略|Unknown gargoyle tactic
仅存活的石像鬼炮甲可切换射击／石翼模式|Only a living Gargoyle Carapace can switch between firing and wing guard
🪨石翼掩护待命 · 见到来弹才展翼|🪨 Stone Wing Guard Ready · Reacts to Projectiles
🎯收回石翼 · 连弩恢复射击|🎯 Wings Folded · Burst Fire Resumed
连弩射击|Burst Fire
解锁翻板陷坑。可在普通、熔岩地面建造，亦可与尖刺组合。|Unlocks trapdoors. Build on ordinary or lava floor; can add bottom spikes.
主动释放：4格内魔偶攻击间隔缩短32%，持续4秒。|Active: golem attack intervals -32% within 4 tiles for 4s.
主动释放：2.5格内25点钝击魔法伤害并击退。|Active: 25 blunt spell damage and knockback within 2.5 tiles.
只能在关间商店购买建材|Buy materials at the between-stage shop
请选择有效购买数量|Choose a valid purchase quantity
购买数量超出范围|Purchase quantity out of range
购买{{0}}份建材，花费{{1}}金。|Bought {{0}} materials for {{1}}g.
只能在关间商店出售建材|Sell materials at the between-stage shop
请选择有效出售数量|Choose a valid sale quantity
建材库存不足|Not enough materials
出售金额超出范围|Sale amount out of range
只能在关间魔族商店刷新|Restock the merchant between stages
刷新需要50金币，还差{{0}}|Restock costs 50g. Need {{0}} more.
目前没有足够商品可供刷新|Not enough items available to restock
商人已经换货，请重新选择商品|Stock changed. Choose an item again.
这个设计或魔法已经掌握，不必重复购买|Blueprint or spell already learned
此商品位已经售罄，请刷新商店|Sold out. Restock to refill.
只能在布防或战斗中使用血药|Use healing potions during preparation or battle
没有应急血药|No healing potions
Aldren 已倒下，药水不能复活|Aldren has fallen. Potions cannot revive him.
Aldren 生命已满|Aldren at full HP
🎰 摇奖机旁待命|🎰 Waiting by Slot Machine
摇奖机旁待命 · 等待指令|Waiting by Machine · Awaiting Orders
摇奖机已离开原位|Slot machine moved from its position
请选择有效的摇奖次数|Choose a valid number of spins
正在摇奖|Spinning
正在前往摇奖机|Approaching Slot Machine
附近角色正在操作摇奖机|Nearby operator using machine
Aldren 前往操作摇奖机|Aldren approaching slot machine
已派可达魔偶赶去操作摇奖机|Golem sent to operate slot machine
操作角色已无法继续，未扣除摇奖费用|Operator unable to continue. No charge.
操作角色已离开摇奖机，未扣除费用|Operator left the machine. No charge.
只能在战前安装翅膀|Fit wings before battle
先选中一只完整的魔偶|Select a complete golem first
这只魔偶没有安装翅膀|No wings fitted to this golem
库存没有可安装的翅膀|No usable wings in storage
只能在布防或关间卖库存零件|Sell stored parts before battle or between stages
未知零件类型|Unknown part type
首章只能在布防或关间休整时摇奖|In Chapter 1, spin only before battle or between stages
每批仅支持1至100次摇奖|Choose 1–100 spins per batch
蝠翼|Bat Wings
🎰 首次三同！三个相同图案只获得一件普通零件，已放入库存。|🎰 First Match! One common part sent to storage. Three matching symbols award one prize.
🎰 未中零件|🎰 No Part Won
，二同返还2金|; matching two refunds 2g
🎰 三同中奖：{{0}}|🎰 Match Three: {{0}}
（保底）|(Guaranteed)
待命魔偶不存在|Reserve golem not found
整机部件已存入仓库|Golem parts sent to storage
待命栏为空|Reserve empty
当前待命魔偶已全部锁定保留（点⭐解锁或点全卖）|All reserve golems are locked. Click ⭐ to unlock them, or click Sell All.
当前轮盘槽无多余可退魔力模组|No spare module to refund in this slot
重摇单槽部件需 10 金币|Rerolling one slot costs 10g
储藏室及附近没有空位，请先移开魔偶或障碍物|No room near Storage. Move golems or obstacles first.
该位置太靠近墙壁或封闭闸门|Too close to a wall or closed gate
正门出生区与寝室内不可直接部署|Cannot deploy directly inside the entrance spawn area or bedchamber
所选库存零件不足、已损坏或已被使用，请重新选择|Selected parts missing, damaged or used. Choose again.
地下城通道|Dungeon Passage
（已进入潜伏埋伏态！）|(Ambush Ready!)
请在布防时建造房间|Build rooms during preparation
房间至少4×4格，包含围墙与内部空间|Room must be at least 4×4 tiles, including walls
请在空闲地面建造，避开家具、道路门洞、仓库和宝箱|Build on clear ground, away from furniture, roads, doors, storage and chests
围墙不能覆盖吊轨|Walls cannot overlap overhead rails
请在布防时铺路|Lay roads during preparation
请选择地图地面|Choose map ground
道路不能穿过墙体或家具|Roads cannot cross walls or furniture
有魔偶正在操作摇奖机，请等本次摇奖完成后再修改待命区|Wait for the current spin to finish before changing reserve areas
只能在布防时规划魔偶待命区|Mark reserve areas during preparation
框选至少 2×2 格可用地面|Mark at least 2×2 clear tiles
请避开墙体、家具、门洞、宝箱与陷阱|Avoid walls, furniture, doorways, chests and traps
待命区需要与 摇奖机有可走通路|Reserve area needs a route to the slot machine
只能在布防时撤销魔偶待命区|Remove reserve areas during preparation
请点击要撤销的待命区|Choose a reserve area to remove
此处不是待命区，请点击已标记的区域|Choose a marked reserve area
当前不能回库|Cannot return to reserve now
先划定魔偶待命区，再下令回区|Mark a reserve area first
待命区没有空位，或道路受阻|Reserve area full or route blocked
请在布防或战斗时派遣|Deploy during preparation or battle
待命栏暂无等待部署的魔偶|No golems waiting to deploy
未找到指定的待命魔偶|Reserve golem not found
该魔偶零件已被手动消耗|This golem's parts have already been used
寝室外出道路被完全封锁，无法自动出征|Route out of the bedchamber blocked. Cannot auto-deploy.
迷宫路口|Dungeon Junction
⚔ 主人亲自前往拦截屋外探子！|⚔ Aldren moves to intercept the scout!
没有可达探子的单位；检查门与通路|No unit can reach the scout. Check doors and routes.
探子行动结束 · 就地驻守|Scout Mission Ended · Holding Here
⚔ 成功拦截魔法探子！获得 +15 金币，敌军失去最新情报，将分散进攻各入口。|⚔ Scout Intercepted! +15g. Without fresh intel, enemies split between entrances.
⚔ 拦截成功 +15金|⚔ Scout Intercepted +15g
🔮 探测完成·撤退中!|🔮 Scouting Complete · Withdrawing!
🔮 探子逃脱!|🔮 Scout Escaped!
🎭 诱敌成功!|🎭 Decoy Worked!
🌧️ 暴雨渗透宅邸！地面积水扩大导电范围，火焰效果减弱。|🌧️ Rain floods the estate! Water spreads electricity and weakens fire.
远程命中伤害+10%|Ranged Hit Damage +10%
钝击减伤23% + 腿部自动回血（不耐寒）|Blunt Damage -23% · Leg Regeneration · Frost-weak
稳3黄金履带：周期附电，踩水全连通水域导电|Load Capacity 3 Gilded Treads: periodically imbues lightning; stepping in water electrifies the connected pool
无效的部件选项|Invalid part choice
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
