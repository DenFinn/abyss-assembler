/* Authored display strings. Simulation names and save identifiers stay in Chinese. */
(function(){
  'use strict';
  const pairs=`
关闭水龙头|Closing water tap
破坏水龙头|Destroying water tap
协助关闭水龙头|Helping shut off water tap
等待队友处理积水|Waiting for water clearance
水龙头已关闭|Water tap closed
接近水龙头|Approaching water tap
火焰蒸发积水|Evaporating water
积水地面|Flooded floor
搜刮财宝|Gathering treasure
派魔偶回收钱袋|Send a golem to recover gold
宝库财宝 {{0}}金|Treasury gold {{0}}g
负重 {{0}}/{{1}}|Load {{0}}/{{1}}
财宝 -{{0}}金|Treasure -{{0}}g
掉落财宝 {{0}}金|Dropped treasure {{0}}g
回收 +{{0}}金|Recovered +{{0}}g
已回收 {{0}} 金|Recovered {{0}}g
战利品已不在地上|The loot is no longer on the ground
交战中的战利品须派魔偶到现场回收|Send a golem to recover loot during battle
{{0}} 搜刮了 {{1}} 金（负重 {{2}}/{{3}}），携金撤退。|{{0}} took {{1}}g (load {{2}}/{{3}}) and is retreating.
{{0}} 搜刮了 {{1}} 金（负重 {{2}}/{{3}}），继续搜寻 Aldren。|{{0}} took {{1}}g (load {{2}}/{{3}}) and continues searching for Aldren.
{{0}}金财宝|{{0}}g of treasure

深渊拼装师 · 迷宫构筑 × 魔偶拼装 × SHIFT|Abyss Assembler
⚒ 深渊拼装师 · 迷宫工坊|⚒ Abyss Assembler
头部|Head
躯干|Body
躯体|Body
腿部|Legs
翅膀|Wings
翼部|Wings
部件|Parts
零件|Parts
魔偶|Golem
原生魔物资料|Creature
魔偶资料|Golem
战斗|Combat
道具 / 武技|Items / Techniques
道具|Items
武技|Techniques
装备|Equipment
魔法|Spells
攻击|Attack
防御|Defense
支援|Support
生命|HP
耐久|Durability
智力|Intellect
速度|Speed
负重|Weight
承重|Load Capacity
射程|Range
护盾|Shield
魔力|Mana
技能|Skills
特性|Traits
风险|Risks
布防建议|Placement
布防|Preparation
休整|Rest
驻守|Hold Position
移动|Move
飞行|Flying
冻结|Frozen
石化|Petrified
眩晕|Stunned
失重|Weightless
狂暴|Enraged
免疫|Immune
抗|Resist
弱|Weak
斩|Slash
刺|Pierce
钝|Blunt
火|Fire
寒冷|Frost
电|Shock
精神|Mind
自动使用|Auto-use
使用|Use
关闭|Close
开启|On
全部|All
无|None
内置|Built-in
未装|None
未装配|Empty
已损毁|Destroyed
未放入|Empty
已放入|Fitted
装头|Fit head
装腿|Fit legs
缺头|No head
缺腿|No legs
翼损毁|Wings broken
⚠ {{0}} · {{1}}（{{2}}）|⚠ {{0}} · {{1}} ({{2}})
无外接翼|No added wings
龙躯内置翅膀|Built-in dragon wings
龙躯自带翅膀|Built-in dragon wings
狮鹫自带羽翼|Built-in griffin wings
拆下|Remove
原装件|Original part
原装|Original
· 原装件|· Original part
· 原装|· Original
· 旧件|· Used part
· 未装配|· Empty
选择零件|Choose a part
从库存拖入零件。|Drag a part from storage.
点击零件即可试装，也可拖进工作台；放入躯干后自动吸附。|Click or drag parts to try a build. Fit a body to join them.
点击零件或拖进工作台，自动装到对应部位；拖出拆下。|Click or drag to fit parts. Drag out to remove.
点击零件或拖入替换，拖出拆下；确认后生效。|Click or drag to replace. Drag out to remove. Confirm to apply.
任意顺序放入零件，躯干会吸附头与腿。|Add parts in any order. The body joins head and legs.
点击或拖入替换 · 拖出拆下|Click or drag to fit · Drag out to remove
点击库存零件或拖入工作台装配；拖出工作台拆下|Click or drag parts to fit them; drag out to remove.
暂无可用零件，去摇奖机获取|No parts available. Try the slot machine.
暂无库存零件|No parts in storage
暂无可售零件|No parts to sell
尚未发现此类物品|No items discovered yet
筛选|Filter
受损零件|Damaged Parts
满耐久零件|Full Durability
使用过的零件|Used Part
全选当前列表|Select All Visible
减少出售数量|Decrease sale quantity
增加出售数量|Increase sale quantity
取消当前列表选择|Deselect Visible
已选数量|Selected
预计获得金币|Sale Total
清空全部选择|Clear All
出售所选零件|Sell Selected
可跨分类选择。出售不可撤销。|Selection spans categories. Sales are final.
确认出售|Confirm Sale
零件数量|Parts
获得金币|Gold Received
出售不可撤销。|Sales are final.
没有符合条件的库存零件|No matching stored parts
请先选择要出售的零件|Select parts to sell first
出售清单已失效，请重新选择|Sale selection expired. Select again.
💰 批量售出 {{0}} 件零件，获得 {{1}} 金。|💰 Sold {{0}} parts for {{1}} gold.
收集进度|Collection
已发现的部件会永久保留在图鉴中。|Discovered entries stay in the catalog.
未发现|Undiscovered
获得后解锁资料|Acquire to reveal details
＋ 新魔偶|+ New Golem
确认修改|Apply Refit
确认组装|Assemble
↶ 重置|↶ Reset
↶ 还原|↶ Revert
↶ 清空|↶ Clear
布防期可修改|Refit during preparation
确认后生效 · 拆下的部件返仓|Confirm to apply · Removed parts return to storage
试装免费 · 确认后消耗零件|Try builds freely · Confirm to use the parts
试装免费|Free to try
工作台改装|Refit Golem
自由拼装魔偶|Build a Golem
修改完成，拆下的零件已返仓|Refit complete. Removed parts returned to storage.
魔偶拼装完成|Golem assembled
躯干必须用另一件躯干替换。|Replace the body with another body.
躯干已取回，其他零件留在台上。|Body removed. Other parts remain on the bench.
把零件拖进工作台范围，松开后才能放下。|Release the part inside the workbench.
龙躯自带翅膀，不能加装外接翼。|This body has wings. Extra wings cannot be fitted.
这件零件已经不在库存里，不能装上。|That part is no longer in storage.
已取消拖动，零件留在原处。|Cancelled. The part stays where it was.
先用鼠标拖齐躯干、头和腿，才能真正组装。|Fit a head, body and legs before assembling.
‹ 上一页|‹ Previous
下一页 ›|Next ›
‹ 上一项|‹ Previous
下一项 ›|Next ›
‹ 上一件|‹ Previous
下一件 ›|Next ›
组合|Build
定位|Role
动作|Actions
组合信息|Build Details
组合查看|Build View
组合及装备|Build and equipment
装齐头、躯干与腿后可试演。|Fit a head, body and legs to preview actions.
主要动作：{{0}}|Main action: {{0}}
试演翼|Preview Wings
装配对象|Editing
可用零件库存|Available Parts
出售库存零件|Sell Stored Parts
出售当前零件|Sell This Part
出售零件|Sell Parts
出售|Sell
每次出售一件，出售不可撤销。|Sells one part at a time. Sales are final.
魔偶工作台|Golem Workbench
拼装台|Workbench
拼装 / 改装|Build / Refit
部件图鉴|Parts Catalog
工作台功能|Workbench Tabs
魔偶动作预览|Golem Action Preview
拖拽装配魔偶|Drag Parts to Assemble
上一个装配对象|Previous Golem
下一个装配对象|Next Golem
出售零件预览|Part Sale Preview
上一件出售零件|Previous Part
下一件出售零件|Next Part
🔧 拼装台|🔧 Workbench
🔧 前往拼装台|🔧 Open Workbench
✕ 返回宅邸|✕ Back to Estate
部件耐久|Part Durability
指定攻击目标|Focus Target
更换攻击目标|Change Target
已取消目标锁定|Target lock cleared
点击敌人或炸弹 · 右键或 Esc 取消|Click an enemy or bomb · Right-click or Esc cancels
只能在战斗中指定攻击目标|Target focus can only be set during battle
持续攻击方式|Sustained Attack
持续攻击 · 选方向|Sustained Attack · Aim
释放技能 · 选方向|Use Skill · Aim
停止|Stop
↻ 上次|↻ Repeat
沿上次方向继续持续攻击|Resume firing in the last direction
护卫 Aldren|Guard Aldren
已停止持续攻击|Sustained attack stopped
沿上次方向持续攻击|Firing in the last direction
布防可持续试射；战斗中会误伤友军|Test freely during preparation. Can hit allies in battle.
持续攻击原地循环，可经反射镜折返，会误伤友军|Repeated attacks from this position. Mirrors can reflect them, and they can hit allies.
（布防）|(Preparation)
（会误伤友军）|(Can hit allies)
持续中 ·|Firing ·
执行中 ·|Active ·
单位|Unit
单位指挥|Unit Orders
在拼装台装上此部件。|Fit this part at the workbench.
与躯干共用耐久。|Shares durability with the body.
攻击伤害（已计入装备，未扣敌方抗性）|Damage includes equipment; target resistance applies on hit.
基础伤害（已计入组合及装备，未扣敌方抗性）|Base damage includes build and equipment; target resistance applies on hit.
分配|Assign
退回|Return
立即使用一瓶随身修复剂|Use one carried repair tonic
从背包分配一瓶|Assign one tonic from the bag
退回一瓶至背包|Return one tonic to the bag
已使用修复剂|Repair tonic used
已分配修复剂|Repair tonic assigned
修复剂已退回背包|Repair tonic returned to the bag
自动使用修复剂耐久阈值|Auto-use repair tonic below
自动修复设置已保存|Auto-repair setting saved
卸回背包|Return to Bag
道具已卸回背包|Item returned to the bag
空道具槽|Empty item slot
空武技槽|Empty technique slot
武技就绪|Technique ready
当前没有携带物。|Carrying nothing.
当前没有携带零件或宝箱。|No parts or chests carried.
送回储藏室|Return to Storage
已安排归还携带物|Returning carried items to storage
放在脚边|Drop Here
携带物已放下|Carried item dropped
道具 {{0}} / 3|Items {{0}} / 3
武技 {{0}} / {{1}}|Techniques {{0}} / {{1}}
携带物 · {{0}} 件|Cargo · {{0}} items
{{0}} · 重量 {{1}}|{{0}} · Weight {{1}}
任一部件低于 {{0}}%|Any part below {{0}}%
应急修复剂 ×{{0}}|Repair Tonic ×{{0}}
失去动力倒计时 {{0}}秒|Power loss in {{0}}s
冻结 {{0}}秒|Frozen {{0}}s
冷却 {{0}} 秒|Cooldown {{0}}s
弱 {{0}}%|Weak {{0}}%
抗 {{0}}%|Resist {{0}}%
⚡ 向躯干导电 {{0}}%|⚡ Shock conducted to body: {{0}}%
⚡ 向躯干导电|⚡ Conducts shock to body
修复此魔偶 · {{0}}金|Repair Golem · {{0}}g
修复所有魔偶 · {{0}}金|Repair All · {{0}}g
修满此魔偶各部件耐久|Fully repair all parts of this golem
修满全部{{0}}只可修复魔偶|Fully repair {{0}} golems
已修满 · {{0}}金|Fully repaired · {{0}}g
已修复{{0}}只魔偶 · {{1}}金|Repaired {{0}} golems · {{1}}g
{{0}}未装配|{{0}} not fitted
{{0}} · 未装配|{{0}} · Empty
{{0}}/3 组件|{{0}}/3 parts
{{0}} 件|{{0}} items
可用 {{0}} 件|{{0}} available
，已试装一件|; one fitted for preview
耐久 {{0}} / {{1}}|Durability {{0}} / {{1}}
耐久 {{0}}/{{1}}{{2}}|Durability {{0}}/{{1}}{{2}}
{{0}}已经取回零件盘。|{{0}} returned to the tray.
拆下{{0}}|Remove {{0}}
这件{{0}}已经在工作台上。|This {{0}} is already on the bench.
再靠近一点{{0}}的发光接口，就能吸附上去。|Move closer to the glowing {{0}} socket to snap it in.
{{0}}已经不在库存里，请重新拼装。|{{0}} is no longer in storage. Choose another part.
✨ 磁力吸附 · 松手装上{{0}}|✨ Release to fit {{0}}
出售 · +{{0}} 金|Sell · +{{0}}g
获得 {{0}} 金|Gained {{0}}g
库存  头 {{0}} · 躯 {{1}} · 腿 {{2}} · 翼 {{3}}　｜　控制 {{4}} / {{5}}|Stock: Heads {{0}} · Bodies {{1}} · Legs {{2}} · Wings {{3}} | Control {{4}} / {{5}}
· 智力 {{0}} · 攻击 {{1}}|· Intellect {{0}} · Attack {{1}}
· 负重 {{0}} · 射程 {{1}}|· Weight {{0}} · Range {{1}}
· 承重 {{0}} · 速度 {{1}}|· Load Capacity {{0}} · Speed {{1}}
· 承重 {{0}}|· Load Capacity {{0}}
战斗能力|Combat Abilities
概览|Overview
当前行动|Current Action
状态效果|Status Effects
携带物品|Carried Items
装备与增幅|Gear & Augments
冒险者信息|Adventurer Information
认识程度来自亲眼观察、实战接触、检查和队友／公会情报。|Familiarity is built through observation, encounters, inspection, and squad or guild reports.
无携带补给|No supplies carried
宝箱已空：冒险者已完成可疑地点搜索，开始撤离。|The vault is empty: the adventurers have finished searching suspicious sites and are retreating.
每秒8点电伤并麻痹；积水导电随距离衰减，冻结积水仅弱导电。手动接通时短暂强电失能；同一目标4秒内不可重复电控。|Deals 8 shock damage per second and paralyzes. Water conducts with distance falloff; frozen water conducts weakly. Manual activation briefly disables the target; the same target cannot be shock-stunned again for 4s.
无|None
生命 {{0}} / {{1}}|HP {{0}} / {{1}}
攻击 {{0}}|Attack {{0}}
护盾 {{0}}|Shield {{0}}
魔力 {{0}}|Mana {{0}}
{{0}}金|{{0}}g
负重 {{0}} / {{1}}|Load {{0}} / {{1}}
正在施展{{0}} · {{1}}秒|Casting {{0}} · {{1}}s
同伴正在救援，复起后会重新加入战斗。|An ally is rescuing this adventurer; they will rejoin once revived.
暂时无法战斗，同伴可能前来救援。|Unable to fight; an ally may attempt a rescue.
已离开宅邸。|Has left the estate.
正带着战利品寻找出口。|Carrying loot and searching for an exit.
正在向出口撤离。|Retreating toward an exit.
尚未进入战场。|Has not entered the battlefield.
探索宅邸|Exploring the estate
携宝撤退|Retreating with loot
正在撤退|Retreating
已撤离|Escaped
救援中|Being rescued
倒地待救|Downed
尚未入场|Not yet deployed
重型攻城魔偶|Heavy Siege Golem
第{{0}}小队|Squad {{0}}
队长|Leader
战损撤退|Fall back after casualties
掩护施法或救援|Cover casters or rescuers
协同推进|Advance together
弱 {{0}}%|Weak {{0}}%
抗 {{0}}%|Resist {{0}}%
{{0}}魔力 · 引导{{1}}秒 · 冷却{{2}}秒|{{0}} MP · Cast {{1}}s · Cooldown {{2}}s
{{0}} {{1}}秒|{{0}} for {{1}}s
举盾抵挡来自正面的攻击。|Raises a shield against frontal attacks.
从近处突袭敌人。|Ambushes enemies at close range.
用探杆检查地板是否藏有机关。|Checks the floor for hidden traps with a probing pole.
瞄准目标后射出一箭。|Takes aim before firing an arrow.
挥动重锤破坏目标。|Smashes targets with a heavy hammer.
向敌人发射火焰弹。|Hurls a bolt of fire at an enemy.
治疗受伤的同伴。|Heals an injured ally.
持盾掩护同伴。|Shields nearby allies.
用盾牌击打近身敌人。|Strikes nearby enemies with a shield.
迅速避开危险。|Quickly steps out of danger.
借烟雾掩护脱身。|Escapes under cover of smoke.
向小队报告发现的目标。|Alerts the squad to spotted targets.
射出缠索箭，限制目标行动。|Fires a tethering arrow to restrict a target's movement.
有针对性地拆除机关。|Disables a targeted trap.
用重锤猛击地面。|Slams a heavy hammer into the ground.
向目标投射火球。|Hurls a fireball at a target.
可攻击敌人或冻结滚动炸弹，使引线暂停3秒；冻结两格水路需2魔力、引导0.9秒，维持8秒。|Attacks enemies or freezes rolling bombs to pause their fuses for 3s. Freezing a 2-tile crossing costs 2 MP, takes 0.9s and lasts 8s.
立起石盾拦截滚石。|Raises a stone barrier to stop boulders.
在固定区域降雨灭火、浇灭炸弹引线，使头部可回收；留下的积水仍会导电。|Douses fires and bomb fuses in a fixed area, leaving bomb heads recoverable and water that still conducts electricity.
救起倒地的同伴。|Revives a fallen ally.
为同伴施加保护。|Grants protection to an ally.
抬起地面形成斜坡以应对滚石。|Raises a ramp to counter rolling boulders.
可覆盖一格机关，或耗3魔力、引导1.2秒铺成持续10秒的三格水上土路；下方积水与电源保留。|Covers one trap tile or creates a 3-tile water crossing for 10s (3 MP, 1.2s cast), leaving water and power intact underneath.
同时治疗附近同伴。|Heals multiple nearby allies.
震退近身敌人并为自身施加护盾。|Knocks back nearby enemies and grants the caster a shield.
震击敌人腿部并将其击退。|Strikes enemies' legs and knocks them back.
对近身敌人连续刺击。|Delivers a flurry of close-range stabs.
向目标区域倾泻箭雨。|Rains arrows down on a targeted area.
消耗卷轴生成屏障以拦截滚石。|Consumes a scroll to create a barrier against boulders.
施展护身法术保护自身。|Casts a protective spell on themselves.
{{0}}魔力|{{0}} MP
引导{{0}}秒|Cast {{0}}s
冷却{{0}}秒|Cooldown {{0}}s
弱点提示|Weakness Hint
队长 · {{0}}|Leader · {{0}}
防护与弱点|Defenses & Weaknesses
认识程度|Familiarity
认识程度 · {{0}}|Familiarity · {{0}}
陌生|Unfamiliar
初识|Recognized
熟悉|Familiar
熟练|Experienced
亲眼观察|Observed
实战接触|Direct encounter
检查|Inspected
应对实践|Combat experience
队友报告|Squad report
公会情报|Guild report
尚未认识具体机关或魔偶部件|No mechanisms or golem parts identified yet
未列出的类型为陌生。认识不代表拥有破解技能。|Unlisted types are unfamiliar. Knowledge does not grant counter skills.
机关 · {{0}}|Mechanisms · {{0}}
环境危险 · {{0}}|Environmental hazards · {{0}}
头部 · {{0}}|Heads · {{0}}
躯干 · {{0}}|Bodies · {{0}}
腿部 · {{0}}|Legs · {{0}}
翼 · {{0}}|Wings · {{0}}
带电积水|Electrified water
灼热地面|Scorching floor
活塞墙|Piston wall
滚石|Boulder
装备与详细数值|Equipment & Stats
特殊能力|Special Abilities
查看下方详细数值|See detailed stats below
普通攻击，无额外技能|Basic attacks only
无特殊抗性|No special resistances
战利品|Loot
特殊工具|Tools
未知增幅|Unknown Augment
消耗品|Consumables
增幅|Augments
增幅效果|Augment Effects
补给|Supplies
技能数值|Skill Stats
抗性明细|Resistance Details
小队|Squad
冒险者|Adventurer
勇者|Adventurer
铁壁骑士|Bulwark Knight
潜行刺客|Shadow Assassin
炼金火法|Fire Alchemist
战地圣牧|Battle Cleric
震荡重锤|Siege Breaker
猎鹰游侠|Falcon Ranger
黑铁|Iron
青铜|Bronze
白银|Silver
白金|Platinum
电击破盾；麻痹更久|Shock breaks guard and prolongs paralysis
受控时易伤|Vulnerable while disabled
蓄力受击易失衡|Vulnerable during wind-up
怕寒；冰封时物理攻击触发冰弱点；施法可打断|Weak to frost; physical hits exploit it while frozen; spells can be interrupted
怕穿刺；治疗可打断|Weak to piercing; interruptible healing
怕火；近身易伤|Weak to fire and close combat
前排护卫|Frontline Guard
近战突袭|Melee Ambush
远程射手|Ranged Attacker
破坏机关|Trap Demolition
法术与地形|Spells & Terrain
治疗与救援|Healing & Rescue
盾牌|Shield
匕首|Dagger
弓|Bow
重锤|Hammer
施法媒介|Focus
医疗包|Medical Kit
圣徽|Holy Symbol
绷带|Bandages
符文卷轴|Runic Scroll
护身符|Ward Charm
绝缘符|Insulation Charm
轻靴|Light Boots
治疗药水|Healing Potion
魔力药水|Mana Potion
探板杆|Probing Pole
探板次数|Probes Left
救援绳索|Rescue Rope
烟雾瓶|Smoke Flask
缠索箭|Tether Arrow
拆卸工具|Disarming Tools
抵挡正面攻击|Block frontal attacks
近身突袭|Close-range ambush
探查地板机关|Probe for floor traps
远程瞄准射击|Aim a ranged shot
发射火焰弹|Launch a firebolt
治疗受伤同伴|Heal a wounded ally
掩护同伴|Cover allies
近身盾击|Shield bash
躲避危险|Evade danger
烟雾掩护脱身|Escape under smoke cover
向小队报告目标|Report a target to the squad
绊索限制行动|Tether a target
拆除机关|Disarm traps
重锤震地|Slam the ground
投射火球|Cast a fireball
寒晶攻击地面|Freeze the ground
立起石盾拦截滚石|Raise a stone shield against boulders
降雨改变地面|Soak the ground with rain
救起倒地同伴|Revive a fallen ally
为同伴施加保护|Ward an ally
抬坡应对滚石|Raise a ridge against boulders
铺路通过险地|Bridge dangerous ground
治疗附近同伴|Heal nearby allies
震退近身目标并获盾|Repel nearby foes and gain a shield
震击腿部并击退|Strike legs and knock back
连续近身刺击|Rapid melee thrusts
箭雨覆盖区域|Rain arrows over an area
消耗卷轴拦截滚石|Spend a scroll to stop a boulder
护身保护|Protective ward
搜寻战利品|Search for loot
调查摇奖机|Investigate the slot machine
追击 Aldren|Pursue Aldren
探索宅邸|Explore the estate
已撤离|Escaped
救援中|Being rescued
倒地待救|Downed; awaiting rescue
携宝撤退|Escaping with loot
正在撤退|Retreating
尚未入场|Not yet on the field
同伴正在救援，复起后会重新加入战斗。|Being rescued. Will rejoin the fight after recovery.
暂时无法战斗，同伴可能前来救援。|Downed. An ally may come to help.
已离开宅邸。|Has left the estate.
正带着战利品寻找出口。|Looking for an exit with stolen loot.
正在向出口撤离。|Retreating to an exit.
尚未进入战场。|Has not entered the battlefield.
战损撤退|Retreating after losses
掩护施法或救援|Covering a cast or rescue
协同推进|Advancing together
· 队长|· Leader
· 携带绝缘符|· Carries insulation charm
生命 {{0}} / {{1}}|HP {{0}} / {{1}}
攻击 {{0}}{{1}}{{2}}|Attack {{0}}{{1}}{{2}}
攻击 {{0}}|Attack {{0}}
· 护盾 {{0}}|· Shield {{0}}
· 魔力 {{0}}|· Mana {{0}}
正在施展{{0}} · {{1}}秒|Casting {{0}} · {{1}}s
精神{{0}} {{1}}%|Mind {{0}} {{1}}%
{{0}}伤 {{1}}{{2}}%|{{0}} {{1}}{{2}}%
携宝：{{0}} · {{1}}金|Loot: {{0}} · {{1}}g
携带：{{0}}金{{1}}|Carrying: {{0}}g{{1}}
携带：{{0}}金|Carrying: {{0}}g
第{{0}}小队{{1}} · {{2}}|Squad {{0}}{{1}} · {{2}}
正面架盾|Frontal Guard
近身偷袭|Ambush
探杆查板|Probe Floor
定点瞄射|Aimed Shot
重锤破坏|Demolish
火星弹|Firebolt
止血治疗|First Aid
护卫线|Guard Line
盾击|Shield Bash
险步|Sidestep
烟瓶脱身|Smoke Escape
报点|Report Target
绊索箭|Tether Shot
定点拆机|Disarm
震地击|Ground Slam
火球术|Fireball
霜晶术|Frost Crystal
石盾术|Stone Shield
祈雨术|Raincall
战场救护|Revive
护佑祷文|Warding Prayer
岩脊术|Stone Ridge
岩板铺路|Stone Bridge
范围治疗|Healing Circle
范围震波|Repelling Wave
裂地震波|Earthbreaker
疾风连击|Flurry
箭雨|Arrow Rain
符文屏障|Runic Barrier
护身术|Ward
治疗|Healing
基础伤害|Base Damage
盾牌耐久|Shield Durability
火伤|Fire Damage
储藏室|Storage
寝室|Bedchamber
主座|Throne
温泉|Hot Spring
厨房|Kitchen
卧室|Bedroom
门厅|Entrance Hall
大厅|Great Hall
宝库|Vault
正门|Main Gate
南侧洞口|South Entrance
东侧洞口|East Entrance
东翼岩洞|East Cavern
南部岩洞|South Cavern
宝箱房|Treasure Room
宅邸大门|Estate Gate
木障|Wooden Barricade
砖墙|Brick Wall
墙体|Wall
宝箱|Chest
空的宝箱|Empty Chest
木制宝箱|Wooden Chest
摇奖机|Slot Machine
幸存的史莱姆|Surviving Slime
黄金共鸣|Gilded Resonance
温泉 · 点击泡澡|Hot Spring · Click to Bathe
破损温泉|Broken Spring
宅邸大门 {{0}}/{{1}}{{2}}|Estate Gate {{0}}/{{1}}{{2}}
· 上锁|· Locked
· 已被撬开|· Picked open
· 已破坏|· Broken
· 开启|· Open
盗贼开锁 {{0}}/{{1}}秒|Lockpicking {{0}}/{{1}}s
门洞有人 · 关门受阻|Doorway occupied · Cannot close
操作大门 {{0}}%|Operating gate {{0}}%
操作中断|Action interrupted
操作员正在靠近|Operator approaching
存档损坏或版本不兼容，未能读取|Cannot load: damaged or incompatible save.
还没有本地存档|No local save yet
浏览器未允许读取本地存档|Browser blocked access to saves
手动保存|Manual Save
当前进度无法保存|Cannot save right now
战败不会覆盖存档，可读取之前的进度|Defeat does not overwrite your save. Load to retry.
保存失败：浏览器存储不可用或空间不足|Save failed: browser storage unavailable or full.
存档损坏或版本不兼容|Damaged or incompatible save
已在【储藏室】部署|Deployed in Storage
正门射孔|Gate Embrasure
战斗（继续后暂停）|Battle (paused on load)
通关休整|Between Stages
对话|Dialogue
已通关|Victory
战败|Defeat
第 {{0}}{{1}} 关 · {{2}} · {{3}} 金|Stage {{0}}{{1}} · {{2}} · {{3}}g
存档保存在当前浏览器中。通关会自动保存；战斗进度读取后先暂停。|Saves stay in this browser. Stages autosave on completion. Loaded battles start paused.
继续游戏|Continue
返回游戏|Resume
重新开始|New Game
再来一局|Play Again
查看迷宫战局|View Dungeon
← 返回休整|← Back to Estate
← 返回关间|← Back to Intermission
去购物|Shop
☰ 菜单|☰ Menu
🎚 音量|🎚 Volume
背景音乐|Music
音效|Sound Effects
背景音乐在首次点击或按键后播放。总静音按钮同时控制两类声音。|Music starts after your first click or keypress. Mute controls music and effects.
音乐和音效总静音|Mute music and sound effects
分别调整背景音乐与音效音量|Adjust music and effects separately
🔊 声音|🔊 Sound
游戏速度|Game Speed
操作|Controls
操作指南|How to Play
? 操作指南|? How to Play
保存|Save
读取|Load
↺ 重开|↺ Restart
陷阱测试|Trap Sandbox
目标|Goal
守住地下城7关。Aldren 死亡或摇奖机被毁即失败。|Defend the dungeon for 7 stages. Lose if Aldren dies or the slot machine is destroyed.
拼装|Assembly
摇奖获得零件或整机，在拼装台组装魔偶。|Win parts or golems at the slot machine. Assemble parts at the workbench.
左键选中，按住 Shift 点击或拖框多选魔偶；右键移动、攻击或拾取；滚轮缩放。|Left-click to select. Shift-click or drag to select several. Right-click to move, attack or pick up. Scroll to zoom.
防守|Defense
战前建墙、布置陷阱；交战中不可建造或拆卸建筑；右上角可调速，空格暂停或继续；点击迎敌开始战斗。|Build walls and traps before battle (no building or demolishing in combat). Adjust speed at the top right, press Space to pause or resume, and click Start Battle to begin.
每关结束可采购、采集或劫掠。劫掠会增加恶名，恶名影响游戏难度和结局。|Shop, gather or raid between stages. Raids raise Infamy, changing the challenge and ending.
调动魔偶、布置机关，守住自己的宅邸！|Command golems, set traps, defend your home!
🎬 重温开场序章|🎬 Replay Prologue
序章|Prologue
第一幕·安逸生活|Act I · A Life of Comfort
第二幕·洗劫离去|Act II · The Raid
第三幕·先祖宝贝|Act III · Ancestral Treasure
第四幕·首只魔偶|Act IV · The First Golem
◀ 上一幕|◀ Previous
下一幕 ▶|Next ▶
▶ 立即建迷宫|▶ Start Building
下一幕|Next Scene
重播|Replay
曾经，Aldren 在地下城深处拥有一座舒适的宅邸，和魔物仆从们过着神仙般的日子……|Deep beneath the earth, Aldren lived in comfort, with a fine estate and monsters to wait on him…
序章章节|Prologue Chapters
序章故事画面|Prologue Scene
波次|Wave
💰 金币|💰 Gold
🧱 建材|🧱 Materials
⚡ 供电|⚡ Power
🏴 恶名|🏴 Infamy
金币|Gold
建材|Materials
供电|Power
恶名|Infamy
善意|Goodwill
守军|Defenders
魔偶 / 机器|Golems / Machine
摇奖机|Slot Machine
公会动向|Guild Plans
情报|Intel
👁 情报|👁 Intel
本关考题与探子情报|Stage challenges and scout reports
🗺 全图|🗺 Map
👁 探路预览|👁 Path Preview
🎯 敌方目标|🎯 Enemy Targets
显示或隐藏下关重点目标|Show or hide likely targets for the next stage
当前可用金币|Available gold
当前在场存活的守军（包括天然史莱姆和拼装魔偶，不含外出劫掠者）|Living defenders here, including creatures; excludes raiding golems
打开独立的魔偶拼装台：查看库存、组装和出售零件|Open the workbench to view, assemble or sell parts
通关自动保存，也可随时手动保存|Autosaves after each stage. You can also save manually.
◧ 隐藏侧栏|◧ Hide Sidebar
▲ 展开编辑栏|▲ Show Build Tools
🧱 施工|🧱 Construction
🏰 迷宫建造|🏰 Build Dungeon
🗡 陷阱建造|🗡 Build Traps
🗡 机关|🗡 Traps
机关|Traps
点左侧按钮展开墙门/设施/陷阱|Open a tab to build walls, devices or traps
宅邸建造菜单|Estate Build Menu
🧱 筑墙/拆墙|🧱 Build / Remove Walls
🔨 拆除|🔨 Demolish
🪑 家具建造|🪑 Build Furniture
🏠 建房间|🏠 Build Room
💰 移宝箱|💰 Move Chest
↺ 默认迷宫|↺ Reset Layout
修复全部墙体|Repair All Walls
修复受损及被摧毁的墙体。|Repair damaged and destroyed walls.
🗡 铁刺 · 14金 · -1电力|🗡 Spikes · 14g · -1 Power
⚡ 电陷阱 · 38金 · -4电力|⚡ Shock Floor · 38g · -4 Power
宝箱怪 · 100金|Mimic · 100g
翻板陷坑 · 38金 · -1电力|Trapdoor · 38g · -1 Power
❄️ 寒霜炸弹 · 30金 · -1电力|❄️ Frost Bomb · 30g · -1 Power
🚰 水龙头 · 22金|🚰 Water Tap · 22g
🪨 圆石 · 22金+6建材|🪨 Boulder · 22g + 6 Materials
⚙ 单格活塞 · 18金+6建材 · -2电力|⚙ Piston · 18g + 6 Materials · -2 Power
➡ 动力地板 · 7金+3建材 · -1电力|➡ Conveyor · 7g + 3 Materials · -1 Power
◇ 反射镜 · 30金+4建材|◇ Mirror · 30g + 4 Materials
⌁ 铺设吊轨 · 4金+2建材/格|⌁ Build Overhead Rail · 4g + 2 Materials/tile
⌁ 操作吊轨|⌁ Rail Controls
释放物体|Release Load
拆除空轨|Remove Empty Rail
石墙 · 3建材|Stone Wall · 3 Materials
双格门 ↔ · 18金+4建材|Double Door ↔ · 18g + 4 Materials
双格门 ↕ · 18金+4建材|Double Door ↕ · 18g + 4 Materials
🪵 木障 · 3建材|🪵 Barricade · 3 Materials
🛤 铺路 · 1金/格|🛤 Lay Road · 1g/tile
⚙ 地热发电机 · 100金+10建材 · +10电力|⚙ Geothermal Generator · 100g + 10 Materials · +10 Power
⚙ 地热发电机|⚙ Geothermal Generator
⚙ 活塞|⚙ Piston
⇄ 动力地板|⇄ Conveyor
🪨 圆石|🪨 Boulder
弹出铁刺攻击经过的敌人。|Spikes strike units crossing the tile.
电击并麻痹目标。|Shocks and paralyzes targets.
使目标坠入陷坑。|Drops targets into a pit.
冻结1.5格内单位与积水；可被高阶近战击回。冷却9秒。|Freezes units and water within 1.5 tiles; elite melee fighters may bat it back. 9s cooldown.
滚动撞击目标。|Rolls into targets.
推动前方单位和物体。|Pushes units and objects in front.
沿箭头方向输送单位和物体。|Carries units and objects along the arrow.
反射魔法与凝视。|Reflects spells and gazes.
点击起点、拐点和终点，自动补齐，右键确认。|Click start, turns and end. Right-click to confirm.
阻挡通行。|Blocks passage.
占地2×1格，关闭时阻挡通行。|2×1 tiles. Blocks passage when closed.
占地1×2格，关闭时阻挡通行。|1×2 tiles. Blocks passage when closed.
拆除墙体或设施。|Remove walls or devices.
扩建房间。|Expand a room.
铺设道路，加快移动。|Build roads for faster movement.
伪装宝箱并伏击敌人。|Disguises itself as a chest to ambush enemies.
室内外均可放水；发电机进水停止供电，电陷阱在水中正常放电，距离越远电伤越低。|Floods indoor and outdoor floors. Flooded generators stop supplying power; shock floors work in water, with damage falling off over distance.
只能建在带⚡标记的地热岩面（天然熔岩裂隙）上，普通岩浆和普通地板不能建造。|Build only on geothermal rock marked ⚡ (not on regular lava or normal floors).
直径56（每格96），按实际圆形扫掠范围撞击；选中魔偶右键推动|Hits anything in its path. Select a golem and right-click to push.
铁刺、电陷阱可拖拽铺设多格；翻板与宝箱怪逐格安装。每格独立计费与供电。|Drag to place spikes or shock floors. Place trapdoors and mimics one at a time. Cost and power apply per tile.
断电|Power Off
暂停回收循环|Pause Recovery Loop
设置石球回收循环|Set Boulder Recovery Loop
▶ 回家修整|▶ Return Home
▶ 收取奖励并回家|▶ Collect & Return Home
派遣尚未结束|Expedition in Progress
▶ 开始抵御|▶ Start Battle
迎敌|Start Battle
继续|Continue
暂停|Pause
已暂停|Paused
📌 手动|📌 Manual
🤖 自动: 关|🤖 Auto: Off
🎬 特写: 开|🎬 Close-up: On
💣 分离炸弹头|💣 Release Bomb Head
⬇ 手动落地|⬇ Land
👑 选中 Aldren|👑 Select Aldren
左键选魔偶进行战术指挥；点击地图上的 Aldren 可选中 Aldren 亲自移动、发出号令|Select a golem to give orders. Select Aldren to move him or rally nearby defenders.
镜头定位并选择 Aldren；右键移动，开战时可号令魔偶|Find and select Aldren. Right-click to move; rally golems in battle.
📯 临阵号令 · 18秒冷却|📯 Rally · 18s Cooldown
战斗中点击后，再点6格范围内的地面，最多调动3只可行走的附近魔偶|In battle, choose ground within 6 tiles to rally up to 3 nearby mobile golems.
更多指挥|More Orders
立即派遣全部|Deploy All
🎯 自动索敌|🎯 Target Priority
就近攻击|Nearest Enemy
优先被减速者|Slowed Enemies
优先牧师／法师|Clerics / Mages
只攻击看得见的敌人；战斗中请先暂停再调整。|Visible targets only. Pause battle to change this.
布防或战术暂停时设置；仅改变可见、局部目标的优先顺序，不会穿墙或自动全队集火|Set during preparation or pause. Changes local, visible target priority only (does not see through walls or force squad-wide focus fire).
⚙ 切换 A/B 闸门|⚙ Toggle A/B Gates
A开 / B关|A Open / B Closed
新魔偶自动入待命区：关|New Golems to Reserve: Off
🤖 新魔偶自动部署：关|🤖 Auto-deploy New Golems: Off
开启后，新炼成的守军自动沿道路前往不同的防守位置|New defenders follow roads to separate defensive positions.
让当前在场可行走的守军前往不同防守位置|Send mobile defenders to separate defensive positions.
只有已划定待命区时才生效；开启后，新炼成的魔偶会自动去待命区，而不是自动部署到防线|Requires a reserve area. New golems wait there instead of deploying.
分离炸弹头；碰敌或3秒后爆炸。|Release head; explodes on contact or after 3s.
带翼魔偶可手动降落地面或恢复升空|Land or take off with a winged golem
前往摇奖机|Go to Slot Machine
🎰 摇奖机|🎰 Slot Machine
点击打开摇奖界面|Open the slot machine
打开储藏室里的拼装台|Open the workbench in Storage
开启后摇奖时弹出放大特写镜头；关闭则在侧栏显示摇臂反馈|Show spins in close-up, or keep them in the sidebar.
开启后摇出的怪物会自动从寝室走出并前往路口/门口驻防|New golems leave the bedchamber and take up defensive positions.
仅在布防期、摇奖机尚未损毁时，使用金币修复机器|Repair the machine with gold during preparation.
可使用采集的石材修复机器，金币不足时仍有选择|Repair with gathered stone instead of gold.
每次付费摇奖40金，其中7金累积到奖池；三同黄金中奖领走奖金并重置为12金底奖|40g per spin; 7g goes to the jackpot. Three gilded symbols win it. Resets to 12g.
👑 三金奖池|👑 Gilded Jackpot
每次付费+7金 · 中三金全部领取|+7g per paid spin · Three gilded symbols win all
奖池与组合预览|Prizes & Build Preview
🔧 零件仓库|🔧 Part Storage
🎰 摇×1|🎰 Spin ×1
查看上批|Last Batch
🔧 用选中零件拼装|🔧 Assemble Selected Parts
🪽 装配／卸下翅膀|🪽 Fit / Remove Wings
🔍 检视|🔍 Inspect
🎒 背包 (|🎒 Bag (
选中角色|Selected Unit
背包分类|Bag Categories
上一个头部|Previous Head
下一个头部|Next Head
上一个躯干|Previous Body
下一个躯干|Next Body
上一个腿部|Previous Legs
下一个腿部|Next Legs
从库存选头、身体和腿，组装一只新魔偶|Choose a head, body and legs to assemble a golem.
为选中的魔偶安装或卸下翅膀|Fit or remove the selected golem's wings
🎰 摇奖机 · 特写运转中|🎰 Slot Machine · Spinning
本批结果|Batch Results
🎰 摇奖 · 三同出货|🎰 Match Three to Win
再摇 1 次 · 40金|Spin Again · 40g
连摇 10 次 · 400金|10 Spins · 400g
连摇 20 次 · 800金|20 Spins · 800g
连摇 50 次 · 2000金|50 Spins · 2000g
继续摇奖|Keep Spinning
让刚才的操作角色继续摇一次|The same operator spins again
连续摇奖十次，需400金|10 spins for 400g
连续摇二十次；只有三同才会得到一件奖品，需800金|20 spins for 800g. Match three to win a prize.
连续摇奖五十次，需2000金|50 spins for 2000g
连续摇奖 10 次 (400金)|10 spins (400g)
连续摇奖 20 次 (800金)|20 spins (800g)
连续摇奖 50 次 (2000金)|50 spins (2000g)
投入金币触媒，三组零件槽高速旋转中……|The reels are spinning…
提示：点击空白处或下方「跳过／收下」可快速跳过动画|Click outside or click Skip / Collect to skip.
♻️ 回收|♻️ Sell
🚀 立即出征|🚀 Deploy Now
跳过 / 收下|Skip / Collect
领取本次中奖物，然后打开独立魔偶拼装台|Collect your prize and open the workbench
本批摇奖结果|Batch Results
保底进度|Guaranteed Prize Progress
整机大奖|Golem Prize
整机|Complete Golem
未知部件|Unknown Part
黄金龙|Sunfire Dragon
龙族|Exotic
黄金|Gilded
保底|Guaranteed
炼成中 · {{0}} 抽|Assembling · {{0}} spins
{{0}}抽 · {{1}}部件 · {{2}}整机|{{0}} spins · {{1}} parts · {{2}} golems
整机：{{0}}|Golem: {{0}}
关间纪事|Between Stages
关间纪事动画|Between-stage Scenes
重播派遣|Replay Expedition
跳过动画|Skip Scene
劫掠指令|Raid Orders
劫掠战术指令|Raid Tactics
⚖ 稳推|⚖ Steady Advance
🏹 远程骚扰|🏹 Skirmish
🎯 优先集火|🎯 Focus Fire
默认阵型推进，攻守均衡|Balanced advance in formation
远程保持距离消耗，受反击伤 -22%|Keep range and wear them down. Return damage -22%.
优先点杀高威胁目标，输出 +22%、破门 +20%，受伤 +15%|Focus dangerous foes. Damage +22%, breaching +20%, damage taken +15%.
💨 立即撤退|💨 Retreat Now
战斗中随时下令撤退，撤退减伤 25% 并带回已抢金币|Retreat anytime. Take 25% less damage while retreating and keep stolen gold.
魔偶损伤明细|Golem Damage Report
🎁 普通部件 · 三选一|🎁 Choose a Common Part
任选一件收入库存|Choose one for storage
过关免费部件三选一|Choose one free part
出征魔偶|Expedition Team
关间魔偶派遣|Expedition Team
全员派出|Select All
清空选择|Clear Selection
选中所有可派遣魔偶（包括其他页）|Select all available golems, including other pages
上一页魔偶|Previous Golems
下一页魔偶|Next Golems
本关可派遣一次|One expedition per stage
采集资源|Gather Supplies
⛏ 采集建材|⛏ Gather Materials
建材、矿物|Materials & Minerals
砍树与采矿，矿物自动出售|Chop wood and mine. Minerals sell automatically.
外出劫掠|Raid
⚔ 出发劫掠|⚔ Launch Raid
魔族行商|Wandering Merchant
魔族老妇行商|Wandering Merchant
🔄 刷新10件 · 50金币|🔄 Restock 10 Items · 50g
支付50金币，更换全部10件商品。已永久学会的设计图与法术不会重售。|Pay 50g to restock all 10 slots. Learned blueprints and spells do not reappear.
建材交易|Materials Trade
购买建材数量|Materials to Buy
购买 · 3金/份|Buy · 3g each
出售 · 1金/份|Sell · 1g each
最多|Max
出售建材|Sell Materials
出售建材数量|Materials to Sell
· 1金/份|· 1g each
劫掠商队|Raid Caravan
劫掠商会货栈|Raid Trade Depot
洗劫城镇金库|Raid Town Treasury
商队|Caravan
商会货栈|Trade Depot
城镇金库|Town Treasury
🧱 夜间搬砖砌墙|🧱 Night Masonry
📦 低调跑腿修表|📦 Errands & Repairs
✨ 地下排水与夜巡|✨ Drainage & Night Watch
🚪 寝室前对峙|🚪 At the Bedchamber Door
继续隐居|Stay in Seclusion
🎉 终章结算|🎉 Epilogue
⚔ 最后的对峙|⚔ The Final Confrontation
🚪 一扇没有打开的门|🚪 A Door Left Closed
⚔ 永不陷落的地下城|⚔ The Dungeon That Never Falls
门外的世界|The World Beyond
独眼锁定|Cyclops Head
双面魔眼|Janus Head
吸血蝙蝠|Vampire Bat Head
狂暴兽人|Berserker Head
炼金炸弹|Bomb Head
狮鹫鹰首|Griffin Head
蛇妖石瞳|Gorgon Head
黄金机首|Gilded Head
日冕龙首|Sunfire Dragon Head
食人魔双斧|Ogre Body
铁处女链铠|Iron Maiden Body
石像鬼炮甲|Gargoyle Carapace
果冻史莱姆|Jelly Body
哥布林机关背架|Goblin Rig
亡灵脆骨笼|Bone Cage
狮鹫羽躯|Griffin Body
黄金发条躯|Gilded Clockwork Body
日冕龙鳞躯|Sunfire Dragon Body
粘液蠕足|Slime Legs
机械弹簧|Spring Legs
蜘蛛多足|Spider Legs
冲撞轮盘|Wheel Legs
哥布林细腿|Goblin Legs
人马战蹄|Centaur Legs
雪怪冰足|Yeti Legs
黄金精密履|Gilded Treads
日冕龙爪|Sunfire Dragon Legs
蝠翼组件|Bat Wings
重载旋翼|Heavy Rotor
精钢战刃|Steel Blade
骑士护心甲|Knight's Breastplate
疾风战靴|Windstrider Boots
血牙短剑|Bloodfang Dagger
【武技书】横扫顺劈|Technique: Cleave
【武技书】铁壁硬化|Technique: Iron Guard
【魔法书】秘法狂嚎|Spellbook: Arcane Howl
【魔法书】深渊爆裂波|Spellbook: Abyssal Blast
【道具】应急修复剂|Item: Repair Tonic
应急修复剂|Repair Tonic
横扫顺劈|Cleave
铁壁硬化|Iron Guard
秘法狂嚎|Arcane Howl
深渊爆裂波|Abyssal Blast
粗铸战徽|Rough War Emblem
精钢战纹|Steel War Sigil
秘银锋印|Mithril Edge Seal
战意核心|Battle Core
王权共鸣核|Royal Resonance Core
卵石护印|Pebble Ward
铁壁护符|Iron Ward
固甲晶核|Armor Crystal
岩卫核心|Stoneguard Core
不灭屏障核|Eternal Barrier Core
微光护印|Glimmer Ward
苍辉护符|Azure Charm
奥术屏障核|Arcane Barrier Core
深紫结界印|Violet Ward Seal
星辉守护核|Starlight Guardian Core
轻步齿轮|Lightstep Gear
疾雷驱芯|Thunder Drive
影行驱芯|Shadow Drive
稳定锚片|Stabilizer Plate
时序共鸣仪|Temporal Resonator
普通|Common
精良|Uncommon
稀有|Rare
史诗|Epic
传说|Legendary
自动触发|Automatic
冒险者进入范围即触发。|Triggers when an adventurer enters range.
伸缩铁刺|Retractable Spikes
定向滚石炮|Boulder Launcher
宝箱怪陷阱|Mimic Trap
电陷阱|Shock Floor
翻板陷坑|Trapdoor
寒霜炸弹|Frost Bomb
水龙头|Water Tap
铁刺|Spikes
尖刺|Spikes
圆石|Boulder
活塞|Piston
动力地板|Conveyor
反射镜|Arcane Mirror
魔导反射镜|Arcane Mirror
滑轨|Mirror Rail
吊轨|Overhead Rail
地热发电机|Geothermal Generator
双扇密闭门|Sealed Double Door
王国制式面甲|Royal Visor
王国军重甲躯|Royal Heavy Body
王国军重装履带|Royal Heavy Treads
圆石蓝图|Boulder Blueprint
解锁圆石。|Unlocks boulders.
活塞蓝图|Piston Blueprint
解锁活塞。|Unlocks pistons.
动力地板蓝图|Conveyor Blueprint
解锁动力地板。|Unlocks conveyors.
反射镜蓝图|Mirror Blueprint
解锁反射镜与滑轨。|Unlocks mirrors and mirror rails.
雷晶电弧阵设计图|Shock Floor Blueprint
机械翻板陷坑设计图|Trapdoor Blueprint
应急血药|Healing Potion
生命强化秘药|Vitality Elixir
控制契约|Control Pact
重载旋翼部件|Heavy Rotor
第 1 关 · 初次探路团|Stage 1 · First Scouts
正门 · 黑铁小队|Main gate · Iron Squad
第 2 关 · 极速盗宝团|Stage 2 · Smash and Grab
三处入口 · 高速盗宝，得手即撤|Three possible entrances · Fast thieves, grab and flee
第 3 关 · 铁壁推进阵|Stage 3 · Shieldwall
默认正门＋南侧 · 重盾与治疗|Usually Main + South · Heavy shields and healers
第 4 关 · 工兵破城队|Stage 4 · Breach Team
正门＋南侧 · 破拆手与火法|Main + South · Breakers and fire mages
第 5 关 · 暴雨长程压制|Stage 5 · Storm & Long-Range Fire
三入口 · 暴雨积水，远程压制|Three entrances · Flooding rain and ranged pressure
第 6 关 · 三线精锐突袭|Stage 6 · Elite Assault
三入口 · 精锐分队突袭|Three entrances · Elite squads
第 7 关 · 王国/公会决战|Stage 7 · Final Assault
最终讨伐团从三处入口压境。|The final expedition attacks from all three entrances.
三入口 · 最终讨伐团|Three entrances · Final expedition
第 1 关 · 初次讨伐团|Stage 1 · First Expedition
第 2 关 · 资深讨伐团|Stage 2 · Veteran Expedition
第 3 关 · 白银百战讨伐大军|Stage 3 · Silver Veterans
实地封墙报告|Blocked-route report
亲眼目击多人重伤|Witnessed severe casualties
目击多种机关伏击|Witnessed multiple trap ambushes
目击大型耐打魔偶|Spotted a large, durable golem
潜伏暗室砖|Ambush Floor
铁刺地砖|Spike Floor
熔岩铸造砖|Lava Floor
骸骨聚灵砖|Bone Shrine Floor
增幅火炬柱|Empowering Torch
还原石板|Plain Floor
持续磨损经过勇者的生命。|Damages adventurers passing over it.
聚骨阴宅地板，驻守魔偶自带潜伏态。|Golems stationed here lie in ambush.
清除特殊地板或火炬，回收入库存。|Remove special floors or torches and return them to storage.
金币不足|Not enough gold
建材不足|Not enough materials
供电不足|Not enough power
当前不能摇奖|Cannot spin right now
摇奖机正在运转，请稍候|The machine is spinning. Please wait.
请在准备阶段摇奖|Spin during preparation
当前金币不足，需{{0}}|Not enough gold. Need {{0}}.
金币不足，还需{{0}}|Need {{0}} more gold
建材不足，还需{{0}}|Need {{0}} more materials
只能在布防期安全拆装|Refit during preparation
请在战前拼装|Assemble before battle
零件库存不足|Not enough parts
库存中没有这件零件|That part is not in storage
指定零件已不在库存|That part is no longer in storage
当前库存无此槽位零件|No stored parts for this slot
这只魔偶已不在场|That golem is no longer here
请先选中一只活着的怪物|Select a living golem first
请选择在场的存活魔偶|Select a living golem on the field
请选择在场的守军|Select a defender on the field
没有可修复的魔偶|No golems need repairs
魔偶完好，无需修复|This golem needs no repairs
请等派遣结束|Wait for the expedition to return
魔偶正在出征|This golem is away
只有在布防时才能施工|Build during preparation
只能在布防阶段施工|Build during preparation
迎敌时不能施工，先守住这一批|Finish this battle before building
只能在布防或战术暂停时调整自动索敌|Change target priority during preparation or pause
请等待当前派遣怪物归来|Wait for the expedition to return
先等 摇奖任务完成|Wait for the spin to finish
请先右键打开初始宝箱|Right-click the starting chest first
先用摇奖机获得部件并拼装一只魔偶|Get parts from the slot machine and assemble a golem first
当前没有可领取的关间部件|No stage reward to claim
没有能到达防守位置的魔偶|No golems can reach a defensive position
当前没有可拦截的探子|No scout to intercept
请选择上、右、下或左方向|Choose up, right, down or left
只支持 1–9 号开关|Use switches 1–9
只能在布防期编组；战斗中可随时拨动|Create groups before battle. Toggle them anytime in battle.
请先点击「点选／框选机关」，在地图上选择目标|Choose Select Traps, then select traps on the map.
战斗中不能拆除编组|Cannot remove groups during battle
此组不存在|Group not found
只能布防时恢复自动触发|Restore automatic triggering during preparation
没有机关|No traps
先在编组界面拆除该组或将机关移出编组|Remove the group or ungroup this trap first
尖刺仅支持手动伸缩|Spikes can only be extended and retracted manually.
已恢复自动触发|Automatic triggering restored
当前无法操作墙面开关|Cannot use the wall switch now
战斗已暂停，继续战斗后才能操作机关|Resume battle to operate the mechanism
开关操作队列已满|Switch queue full
控制组已不存在|Control group no longer exists
没人能走到 摇奖机旁的开关；请清理通道或安排守卫|No one can reach the switch by the slot machine. Clear a path or station a guard.
操作者无法到达|Operator cannot reach it
操作者已无法操作|Operator can no longer act
操作者无法到达开关，请腾出通道|Clear a path to the switch
这里不是电控机关|This is not a powered mechanism
当前无法操纵机关|Cannot operate this mechanism now
宝箱怪只能开箱触发|Mimics trigger when opened
滚石冷却、损坏或断电|Launcher cooling down, damaged or unpowered
石球尚未回收装填|Boulder not reloaded yet
机关已损坏|Mechanism damaged
已编组，请使用对应编号开关|Grouped. Use its numbered switch.
已直接遥控机关|Mechanism activated remotely
只能布防时批量调整动力地板方向|Change conveyor directions during preparation
请先用 Shift 点选或框选动力地板|Shift-click or drag to select conveyors first
只能布防时批量调整方向|Change directions during preparation
请先用 Shift 选中活塞或动力地板|Shift-select pistons or conveyors first
已设第 {{0}} 组，共 {{1}} 个机关；已改为手动联控|Group {{0}}: {{1}} mechanisms under manual control
已撤下第 {{0}} 号拨杆|Switch {{0}} removed
第 {{0}} 组未安装拨杆|Group {{0}} has no switch
第 {{0}} 组：{{1}}|Group {{0}}: {{1}}
{{0}} 个机关已选 · {{1}}/9 组|{{0}} traps selected · {{1}}/9 groups
已统一调整 {{0}} 格动力地板方向|Changed direction of {{0}} conveyors
已统一调整 {{0}} 个机关方向|Changed direction of {{0}} mechanisms
⚠ 机械声响，提高警戒|⚠ Mechanical noise raises alertness
上|Up
下|Down
左|Left
右|Right
秒|s
金|g
格|tiles
件|items
份|units
只|units
次|times
抽|spins
{{0}}金|{{0}}g
{{0}}金币|{{0}}g
{{0}}秒|{{0}}s
{{0}}格|{{0}} tiles
{{0}}建材|{{0}} Materials
{{0}}电力|{{0}} Power
{{0}}件|{{0}} items
{{0}}只|{{0}} units
{{0}}次|{{0}} times
{{0}}抽|{{0}} spins
缩放 {{0}}%|Zoom {{0}}%
🧭 最短路 {{0}}格|🧭 Shortest Route {{0}} tiles
⚡ 供电 {{0}}/{{1}}|⚡ Power {{0}}/{{1}}
守军名单（{{0}}）|Defenders ({{0}})
在场 {{0}} 只|{{0}} on the field
队伍估值 {{0}} 金|Team Value {{0}}g
🪙 持有 {{0}}金|🪙 Gold {{0}}g
👑 奖池 {{0}}金|👑 Jackpot {{0}}g
第 {{0}} 关胜利|Stage {{0}} Cleared
本关可派遣一次|One expedition per stage
新货|New Stock
修理|Repair
环境危险|Environmental Hazards
`; 
  const entries={};
  for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}
  GameI18n.add(entries);
})();
