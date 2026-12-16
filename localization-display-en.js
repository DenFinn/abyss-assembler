(function(){
 'use strict';
 const pairs=`
{{0}} · {{1}}金|{{0}} · {{1}}g
已修满各部件 · {{0}}金|All Parts Repaired · {{0}}g
📦 携带物 {{0}}件 · {{1}}|📦 Cargo {{0}} Items · {{1}}
载重 {{0}}/{{1}} · 点击对应物品旁的「丢弃」，直接放在脚边|Load {{0}}/{{1}} · Choose Drop beside an item to put it down here.
{{0}} · 重{{1}}{{2}}|{{0}} · Weight {{1}}{{2}}
· 耐久 {{0}}{{1}}|· Durability {{0}}{{1}}
岩板 {{0}}s|Stone Bridge {{0}}s
⛏ 未开凿实心岩层 · {{0}}|⛏ Unexcavated Rock · {{0}}
第{{0}}关胜利后可开凿|Excavate after Stage {{0}}
可开凿 · {{0}}金{{1}}|Excavate · {{0}}g{{1}}
🧱 石墙 · {{0}}建材{{1}}|🧱 Stone Wall · {{0}} Materials{{1}}
⇄ 动力地板：{{0}} · 再点转向|⇄ Conveyor: {{0}} · Click Again to Rotate
地热发电机 · {{0}} · +{{1}}电力|Geothermal Generator · {{0}} · +{{1}} Power
双格门 · {{0}}格 · 18金+4建材|Double Door · {{0}} Tiles · 18g + 4 Materials
{{0}}{{1}}闸|Gate {{0}}{{1}}
{{0}}s · 复位中|{{0}}s · Resetting
🔥地热+{{0}}⚡|🔥 Geothermal +{{0}}⚡
🪨石化 {{0}}s|🪨 Petrified {{0}}s
☠ 遗骸 {{0}}s|☠ Wreckage {{0}}s
🛡正面盾阵 {{0}}/3|🛡 Frontal Guard {{0}}/3
🛡石翼挡箭 {{0}}/3|🛡 Stone Wing Guard {{0}}/3
⚠岩裂 {{0}}s|⚠ Shell Cracked {{0}}s
🐍石瞳凝视 {{0}}s|🐍 Gaze {{0}}s
📦 拾件 {{0}}s|📦 Recovering {{0}}s
📦 {{0}}{{1}}件 · {{2}}/{{3}}{{4}}|📦 {{0}}{{1}} Items · {{2}}/{{3}}{{4}}
仅剩躯干 · {{0}}s|Body Only · {{0}}s
💫昏迷 {{0}}s|💫 Downed {{0}}s
🔮 探测 {{0}}%|🔮 Scouting {{0}}%
{{0}}格 · {{1}}金{{2}}{{3}} · 右键退出|{{0}} Tiles · {{1}}g{{2}}{{3}} · Right-click to Exit
头部：{{0}}|Head: {{0}}
躯干：{{0}}|Body: {{0}}
腿部：{{0}}|Legs: {{0}}
翼部：{{0}}|Wings: {{0}}
零件：{{0}}|Part: {{0}}
✦ 稀有 · {{0}}|✦ Rare · {{0}}
剩余耐久 {{0}} · 消散倒计时 {{1}}秒|Durability {{0}} · Expires in {{1}}s
失去头部 · 失能|Head lost · Disabled
零件可被敌人破坏或夺走|Enemies can destroy or steal parts.
躯干不可拆装；幸存部件可独立回收|Broken torso; surviving parts can be recovered.
携带魔偶零件|Carrying golem part
夺取魔偶零件！|Golem part seized!
零件掉落|Part dropped
战斗中需要派人员回收，并运回储藏室|In battle, send a unit to recover parts and return them to storage.
点击回收入库|Click to collect
零件已回收入库|Part recovered
请先运回已携带的零件|Return the carried part first.
Aldren 正前往回收零件|Aldren is collecting a part
Aldren 已将零件运回储藏室|Aldren returned the part to storage
已下达回收指令|Recovery ordered
请选择能行动的人员及失能魔偶|Select a mobile unit and a disabled golem.
请先完成当前回收任务|Finish the current recovery task first.
前往回收失能魔偶|Recover disabled golem
失能魔偶已运回储藏室|Disabled golem returned to storage
冒险者带走了魔偶零件！|An adventurer escaped with a golem part!
残余魔力 {{0}}游戏秒 · 躯干不可拆装|Magic Left: {{0}}s · Body Cannot Be Refitted
{{0}} · 已锁定|{{0}} · Locked
{{0}} · 转动中|{{0}} · Spinning
{{0}} · 库存×{{1}}|{{0}} · Stock ×{{1}}
🚀 出征({{0}})|🚀 Deploy ({{0}})
🚶 已派遣 {{0}} 只魔偶从寝室走向迷宫路口！|🚶 {{0}} Golems Moving to Defensive Positions!
♻️ 全部回收(+{{0}}金)|♻️ Sell All (+{{0}}g)
♻️ 五折回收(+{{0}}金)|♻️ Sell at Half Price (+{{0}}g)
按五折价格(每只 {{0}} 金)一键回收{{1}}|Sell {{1}} at half price ({{0}}g each)
未加⭐锁定的闲置魔偶 ({{0}} 只)|Unlocked Reserve Golems ({{0}})
♻️ 五折回收了 {{0}} 只魔偶，返还 +{{1}} 金币！|♻️ Sold {{0}} Golems at Half Price: +{{1}}g!
{{0}} + {{1}} + {{2}}（点★锁定保留/解锁）|{{0}} + {{1}} + {{2}} (★ to Lock / Unlock)
+其余{{0}}只|+{{0}} More
库存 {{0}} · 免费|Stock {{0}} · Free
📡 探子已报告：{{0}}薄弱。敌军将集中进攻。|📡 Scout Report: {{0}} is weak. Expect a concentrated attack.
🔮 探子侦察中（{{0}}%）。|🔮 Scout Investigating ({{0}}%).
{{0}} 只守军还在行军。现在可以迎敌，但未到位的部队可能错过第一次接敌。|{{0}} defenders still moving. Starting now may leave them out of position for first contact.
⚠ 机器受损 {{0}}/{{1}}|⚠ Machine Damaged {{0}}/{{1}}
🔧 金币维修 · {{0}}金|🔧 Repair with Gold · {{0}}g
🧱 石材维修 · {{0}}石|🧱 Repair with Stone · {{0}} Stone
控制 {{0}}/{{1}}|Control {{0}}/{{1}}
🔧 库存：头 {{0}} · 躯 {{1}} · 腿 {{2}} · 翼 {{3}}　｜　已摇 {{4}} 次 · 点顶部「🔧拼装台」选择部件及出售|🔧 Stock: Heads {{0}} · Bodies {{1}} · Legs {{2}} · Wings {{3}} | Spins {{4}} · Open Workbench to assemble or sell
🪽 拆下受损翼 {{0}}/{{1}}|🪽 Remove Damaged Wings {{0}}/{{1}}
🪽 装配翅膀（库存 {{0}}）|🪽 Fit Wings (Stock {{0}})
待命位：{{0}}/{{1}} · 魔偶已到位|Reserve: {{0}}/{{1}} · Golems in Position
全员去待命区 · {{0}}/{{1}}|All to Reserve · {{0}}/{{1}}
守军名单（{{0}}） · 点击展开|Defenders ({{0}}) · Click to Expand
查看上批 · {{0}} 抽|Last Batch · {{0}} Spins
{{0}} 连摇 · {{1}}{{2}}|{{0}} Spins · {{1}}{{2}}
（含{{0}}次赠送）|(Includes {{0}} Free Spins)
临阵号令 · 冷却 {{0}}s|Rally · Cooldown {{0}}s
· +{{0}}电力|· +{{0}} Power
修复全部墙体（{{0}}格） · {{1}}建材 / {{2}}金{{3}}|Repair Walls ({{0}} Tiles) · {{1}} Materials / {{2}}g{{3}}
修复全部墙体（{{0}}格） · {{1}}建材 / {{2}}金|Repair Walls ({{0}} Tiles) · {{1}} Materials / {{2}}g
· {{0}}格待腾空|· Clear {{0}} Tiles
{{0}} · 耗电 {{1}}|{{0}} · Power {{1}}
循环：{{0}}|Loop: {{0}}
· 耗电 {{0}}|· Power {{0}}
· -{{0}}电力|· -{{0}} Power
收取钱袋{{0}}|Collect Gold Bag {{0}}
{{0}} · 第{{1}}关后解锁|{{0}} · Unlocks after Stage {{1}}
回收 {{0}} 建材{{1}}。|Recovered {{0}} Materials{{1}}.
开凿 · {{0}}金|Excavate · {{0}}g
{{0}}格 · 耐久 {{1}}/{{2}} · {{3}}|{{0}} Tiles · Durability {{1}}/{{2}} · {{3}}
🚪 操作进度 {{0}}%|🚪 Progress {{0}}%
门轴冷却 {{0}} 秒|Gate Hinge Cooldown {{0}}s
建材 {{0}}|Materials {{0}}
{{0}} 件待修复/重建|{{0}} Need Repair / Rebuilding
{{0}}{{1}} · {{2}} 建材 · ({{3}},{{4}})|{{0}}{{1}} · {{2}} Materials · ({{3}},{{4}})
{{0}} · 回收 {{1}} 建材|{{0}} · Recover {{1}} Materials
已回收 {{0}} 建材|Recovered {{0}} Materials
{{0}} · {{1}} 建材|{{0}} · {{1}} Materials
{{0}}已恢复完好|{{0}} Fully Repaired
修复全部家具 · {{0}} 建材|Repair All Furniture · {{0}} Materials
原址重建 · {{0}} 建材|Rebuild Here · {{0}} Materials
原址被占用：{{0}}件|Blocked furniture sites: {{0}}
已修复 {{0}} 件；{{1}} 件原址被占用|Repaired {{0}}; {{1}} blocked
已修复 {{0}} 件家具，消耗 {{1}} 建材|Repaired {{0}} Furniture Items for {{1}} Materials
已选 {{0}} · 统一方向|Selected {{0}} · Set Direction
{{0}} 格动力地板|{{0}} Conveyor Tiles
{{0}} 个活塞|{{0}} Pistons
已选 {{0}} 个机关。点击「编为N组」按钮；编好后按键盘 1～9 切换。|{{0}} traps selected. Choose Assign Group, then press 1–9 to toggle.
拆除{{0}}组|Remove Group {{0}}
编为{{0}}组{{1}}|Assign Group {{0}}{{1}}
实际运行 {{0}} / {{1}}；需求 {{2}}，部分设施停机|Running {{0}} / {{1}}; demand {{2}}. Some devices offline.
⚡ 部分停机 · 运行 {{0}}/{{1}}|⚡ Some Offline · Running {{0}}/{{1}}
🧭 当前最短路 {{0}} 格|🧭 Shortest Route {{0}} Tiles
🧭 闸门已截断 (绕行 {{0}} 格)|🧭 Gate Blocks Route (Detour {{0}} Tiles)
点击立刻为魔偶开启【{{0}}】|Activate {{0}} for this golem
点击后，再点击一名冒险者使用【{{0}}】|Click, then target an adventurer with {{0}}
请点击一名冒险者释放【{{0}}】|Target an adventurer with {{0}}
📦 送货至储藏室 · {{0}}/{{1}}|📦 Delivering to Storage · {{0}}/{{1}}
{{0}}：{{1}} · 📦载重{{2}}/{{3}}{{4}}|{{0}}: {{1}} · 📦 Load {{2}}/{{3}}{{4}}
冷却 {{0}}s|Cooldown {{0}}s
库存 {{0}}/{{1}}/{{2}}|Stock {{0}}/{{1}}/{{2}}
🎰 免费({{0}})|🎰 Free ({{0}})
🎰 摇×1 ({{0}}金)|🎰 Spin ×1 ({{0}}g)
剩余 {{0}} 次赠送摇奖，优先使用|{{0}} Free Spins Left · Used First
摇奖一次 · {{0}}金|Spin Once · {{0}}g
{{0}}连抽 · {{1}}{{2}}|{{0}} Spins · {{1}}{{2}}
{{0}}（Aldren 剩余 {{1}} HP）|{{0}} (Aldren: {{1}} HP Left)
-{{0}}电力|-{{0}} Power
库存 {{0}} · 免费放置|Stock {{0}} · Free Placement
自行建造 · {{0}}金/套|Build · {{0}}g Each
第{{0}}关设计图上架|Blueprint Available at Stage {{0}}
第{{0}}关解锁|Unlocks at Stage {{0}}
建造 · {{0}}金|Build · {{0}}g
出售成功 · +{{0}}金|Sold · +{{0}}g
支付50金币，换上{{0}}件新商品|Pay 50g to Restock {{0}} New Items
购买 · {{0}} 金{{1}}|Buy · {{0}}g{{1}}
（余{{0}}）|({{0}} Left)
还差 {{0}} 金|Need {{0}} More Gold
已购买：{{0}}|Purchased: {{0}}
成功机会：{{0}} · 损失风险：{{1}}|Chance of Success: {{0}} · Risk of Loss: {{1}}
搭配：{{0}}|Synergies: {{0}}
🎁 已将【{{0}}】收入库存|🎁 {{0}} Added to Storage
修复全部{{0}}只魔偶（含其他页）|Repair All {{0}} Golems (All Pages)
⚔ {{0}}只出征|⚔ {{0}} Golems Away
{{0}}只 · 建材 {{1}}{{2}} · {{3}}金{{4}}|{{0}} Golems · Materials {{1}}{{2}} · {{3}}g{{4}}
· 宝石 {{0}}%（1–3颗，{{1}}金/颗）|· Gems {{0}}% (1–3, {{1}}g Each)
Aldren · 伤害{{0}} · 击退|Aldren · Damage {{0}} · Knockback
恢复 {{0}} HP|Restore {{0}} HP
已{{0}} {{1}}|{{0}}: {{1}}
背包{{0}}|Bag {{0}}
卖 {{0}}金|Sell {{0}}g
出售 {{0}} 件，获得 {{1}} 金币|Sell {{0}} Items for {{1}}g
{{0}}出售数量|{{0}} Sale Quantity
全部({{0}})|All ({{0}})
售出 {{0}} 件 · +{{1}} 金|Sold {{0}} Items · +{{1}}g
已选 {{0}} 个己方单位|Selected {{0}} Allied Units
方向：{{0}}{{1}}|Direction: {{0}}{{1}}
机关{{0}}|Mechanism {{0}}
{{0}}格内魔偶攻击间隔−32% · {{1}}秒|Golem Attack Intervals -32% within {{0}} Tiles · {{1}}s
{{0}}格 · {{1}}点钝击魔法伤害 · 击退|{{0}} Tiles · {{1}} Blunt Spell Damage · Knockback
剩余 {{0}}秒|{{0}}s Left
💀 {{0}} · 已死亡|💀 {{0}} · Dead
遗骸已清理{{0}}|Wreckage Cleared {{0}}
冷却中 {{0}}s|Cooling Down {{0}}s
生命 {{0}}/{{1}}|HP {{0}}/{{1}}
已修复 {{0}} 个陷阱 · {{1}}金|Repaired {{0}} Traps · {{1}}g
点击带⚡标记的地热岩面建造发电机（{{0}}金+10建材、+{{1}}电力）|Build on geothermal rock marked ⚡ ({{0}}g + 10 Materials, +{{1}} Power)
⛏ 扩建【{{0}}】成功！+{{1}}建材、新宝箱{{2}}{{3}}|⛏ {{0}} Excavated! +{{1}} Materials, New Chest{{2}}{{3}}
已批量{{0}} {{1}} 个魔偶|{{0}} Applied to {{1}} Golems
{{0}}（{{1}} 个失败：{{2}}）|{{0}} ({{1}} Failed: {{2}})
已批量放开 {{0}} 个载荷{{1}}|Released {{0}} Loads{{1}}
（{{0}} 个失败：{{1}}）|({{0}} Failed: {{1}})
获得 {{0}}|Gained {{0}}
已沿吊轨移动 {{0}} 个魔偶|Moved {{0}} Golems Along Rail
已派出 {{0}} 个单位{{1}}|Sent {{0}} Units{{1}}
· {{0}} 个无法就位|· {{0}} Could Not Reach Position
已建造 {{0}} 格墙体{{1}}|Built {{0}} Wall Tiles{{1}}
· 跳过 {{0}} 格|· Skipped {{0}} Tiles
已安装 {{0}} 格机关 · {{1}} · {{2}}电力|Placed {{0}} Trap Tiles · {{1}} · {{2}} Power
已选 {{0}} 个机关，点击右侧编组按钮|{{0}} Traps Selected · Assign a Group on the Right
{{0}}已规划 · {{1}} 个待命位{{2}}|{{0}} Marked · {{1}} Reserve Positions{{2}}
道路已铺设 · {{0}} 金|Road Built · {{0}}g
收取 {{0}} 金{{1}}|Collected {{0}}g{{1}}
已拆除 {{0}} 组闸门|Gate Group {{0}} Removed
已放置 {{0}} 组机械闸门！|Gate Group {{0}} Placed!
活塞方向：{{0}}|Piston Direction: {{0}}
动力方向：{{0}}|Conveyor Direction: {{0}}
⚙ 地热发电机架设完成 (+{{0}}⚡)！|⚙ Generator Built (+{{0}}⚡)!
布置失败：{{0}}|Placement Failed: {{0}}
陷阱部署失败：{{0}}|Trap Placement Failed: {{0}}
已修复{{0}}格墙体 · {{1}}建材 / {{2}}金{{3}}|Repaired {{0}} Wall Tiles · {{1}} Materials / {{2}}g{{3}}
已修复{{0}}格墙体 · {{1}}建材 / {{2}}金|Repaired {{0}} Wall Tiles · {{1}} Materials / {{2}}g
{{0}} 只正在前往待命区{{1}}|{{0}} Golems Moving to Reserve{{1}}
，{{0}} 只没有空位或无法移动|; {{0}} Unable to Move or Find Space
收取 {{0}} 金与地面物品|Collected {{0}}g and Dropped Items
关间派遣：{{0}}|Expedition: {{0}}
🎯 集火锁定：{{0}}|🎯 Focus Target: {{0}}
炉温共鸣 {{0}}% · 👑 奖池 {{1}}金|Furnace Resonance {{0}}% · 👑 Jackpot {{1}}g
{{0}} 正在前往摇奖机 · 本批 {{1}} 抽|{{0}} Approaching Machine · {{1}} Spins
{{0}} 正在拉动摇杆 · 本批 {{1}} 抽|{{0}} Pulling Lever · {{1}} Spins
转轮高速运转中 · 本批 {{0}} 抽|Reels Spinning · {{0}} Spins
赠送 {{0}} 次免费摇奖 · 连摇自动抵扣|{{0}} Free Spins · Applied to Batches Automatically
连摇 {{0}} 次|{{0}} Spins
金币不足：需要{{0}}金，现有{{1}}金|Not Enough Gold: Need {{0}}g, Have {{1}}g
{{0}}{{1}}，操作角色留在机器旁|{{0}}{{1}} · Operator Remains by Machine
消耗 {{0}} 金币|Costs {{0}}g
（含 {{0}} 次赠送摇奖）|(Includes {{0}} Free Spins)
{{0}}基础概率：{{1}}|{{0}} Base Odds: {{1}}
🎰 {{0}} 连抽炼金汇总 · 最佳魔偶特写|🎰 {{0}}-Spin Summary · Best Golem
👑 最佳：{{0}} + {{1}} + {{2}}|👑 Best: {{0}} + {{1}} + {{2}}
共获 {{0}} 组魔偶（含 {{1}} 组含金组件{{2}}，附赠 +{{3}}金币）|Won {{0}} Golems ({{1}} with Gilded Parts{{2}}, Bonus +{{3}}g)
、{{0}} 次黄金共鸣|, {{0}} Gilded Resonances
摇奖机 · {{0}} 连摇完成|Slot Machine · {{0}} Spins Complete
已造出 {{0}} 只魔偶|Created {{0}} Golems
花费 {{0}} 金，正在走向分散驻点|Spent {{0}}g · Moving to Separate Posts
花费 {{0}} 金，魔偶在机器附近待命|Spent {{0}}g · Golems Wait by Machine
三金对齐：{{0}} + {{1}} + {{2}}|Triple Gilded Match: {{0}} + {{1}} + {{2}}
👑 领取累积奖池 +{{0}}金币 · 奖池重置为{{1}}金 · 刷新闸门冷却！|👑 Jackpot +{{0}}g · Pool Resets to {{1}}g · Gate Cooldown Reset!
{{0}} + {{1}} + {{2}}（回收 +{{3}} 金币机械零件）|{{0}} + {{1}} + {{2}} (Bonus +{{3}}g in Scrap)
{{0}} + {{1}} + {{2}}（附赠 +{{3}} 金币余烬）|{{0}} + {{1}} + {{2}} (Bonus +{{3}}g in Embers)
{{0}} + {{1}} + {{2}}（攻{{3}} · 血{{4}}{{5}}{{6}} · 速{{7}}）|{{0}} + {{1}} + {{2}} (Atk {{3}} · HP {{4}}{{5}}{{6}} · Spd {{7}})
♻️ 五折回收 (+{{0}}金)|♻️ Sell at Half Price (+{{0}}g)
本批 {{0}} 抽 · {{1}} 件部件 · {{2}} 个整机|{{0}} Spins · {{1}} Parts · {{2}} Golems
获得：{{0}}|Won: {{0}}
{{0}} · {{1}} · 攻{{2}}|{{0}} · {{1}} · Atk {{2}}
🚶 魔偶已从寝室出发，主动前往路口/门口驻防！|🚶 Golem Moving from Bedchamber to Defensive Post!
已派遣 {{0}} 只魔偶|Deployed {{0}} Golems
♻️ 五折回收魔偶，返还 +{{0}} 金币！|♻️ Golem Sold at Half Price: +{{0}}g!
🎰 {{0}} 连摇 · 转轮滚动中…|🎰 {{0}} Spins · Reels Spinning…
🎰 完成 {{0}} 连抽炼金！|🎰 {{0}} Spins Complete!
🤖 自动上阵已开启！已派出 {{0}} 只魔偶从寝室出征！|🤖 Auto-deploy On! {{0}} Golems Deployed!
已派遣 {{0}} 只魔偶，正在走向不同驻点|{{0}} Golems Moving to Separate Posts
{{0}} · 当前浏览器本地存档|{{0}} · Saved in This Browser
{{0}}。保存于 {{1}}。{{2}}{{3}}|{{0}}. Saved {{1}}. {{2}}{{3}}
{{0}} · 右键地面可重新部署|{{0}} · Right-click Ground to Reposition
修复全部{{0}}只魔偶|Repair All {{0}} Golems
恶名{{0}}（测试存档）|Infamy {{0}} (Test Save)
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);

GameI18n.add({
  "查看认识记录": "View details",
  "已记录的认识程度会影响避险与路线选择，但不会赋予自动破解能力。": "Familiarity informs hazard avoidance and route choices, but does not grant automatic countermeasures.",
  "斩": "Slash", "刺": "Pierce", "钝": "Blunt", "火": "Fire",
  "寒冷": "Frost", "电": "Shock", "精神": "Mind",  "抗": "Resist", "弱": "Weak", "免疫": "Immune",
  "队长": "Leader", "战损撤退": "Withdrawing after losses",
  "掩护施法或救援": "Covering a caster or rescuing an ally",
  "协同推进": "Advancing together", "无": "None"
});
})();

// RELEASE ENGLISH AUDIT 2026-11-30
GameI18n.add({
  "魔偶武技(需 智≥1·体格≥2，CD 7秒)：生成相当于躯干最大耐久30%的护盾（至少25点）。": "Golem skill (Intellect 1+, Build 2+, 7s cooldown): Grants a shield equal to 30% of max body HP (at least 25).",
  "Aldren 主动释放：3.5格内55点钝击魔法伤害并击退；受钝抗、魔防及击退抗性影响。": "Aldren deals 55 blunt magic damage within 3.5 tiles and knocks targets back. Resistances apply.",
  "全身冰封，无法移动与行动；解冻后恢复。": "Frozen solid. Cannot move or act until thawed.",
  "重复的零件身份:": "Duplicate part ID:",
  "库存包含未知零件:": "Unknown part in inventory:",
  "零件重复占有:": "Part assigned twice:",
  "携带零件身份冲突:": "Carried part ID conflict:",
  "零件同时存在于地上和其他位置:": "Part exists on the ground and elsewhere:",
  "库存件数不匹配": "Inventory count mismatch",
  "库存身份/耐久错误": "Invalid part ID or durability",
  "装配零件重复或丢失": "Duplicate or missing assembled part",
  "携带件与其他位置重复占用": "Carried part assigned elsewhere",
  "地面零件重复占用": "Duplicate ground part",
  "Aldren 携带零件重复占用": "Duplicate part carried by Aldren",
  "冒险者携带零件重复占用": "Duplicate part carried by an adventurer",
  "被盗零件重复占用": "Duplicate stolen part",
  "只剩躯干，无法移动": "Only the body remains; cannot move",
  "滚动爆炸": "Rolling bomb explosion",
  "🔥 着火!": "🔥 On fire!",
  "🔥 {{0}} 起火燃烧！": "🔥 {{0}} caught fire!",
  "🔥 壁炉重新点燃": "🔥 Fireplace relit",
  "🔥 火焰重新点燃了壁炉！": "🔥 The fire relit the fireplace!",
  "🔥 {{0}}已烧焦损毁，可清理残骸。": "🔥 {{0}} burned down. Clear the debris.",
  "⚡ 熔岩化为地热建造点": "⚡ New geothermal site",
  "🌋 积水冷却了熔岩，形成了新的地热建造点（可建造地热发电机）！": "🌋 Water cooled the lava, creating a site for a geothermal generator.",
  "💨 炉火熄灭": "💨 Fire extinguished",
  "💧 积水漫至炉前，壁炉火焰已熄灭。": "💧 Floodwater put out the fireplace.",
  "⚠ 密闭空间内积聚可燃气体；开门或破墙可使其散逸。": "⚠ Flammable gas is building up. Open a door or break a wall to vent it.",
  "可燃气体散逸": "Gas dispersing",
  "坑沿被圆石堵住": "Pit blocked by boulder",
  "❄抗寒免疫": "❄ Immune to frost",
  "❄上身冻结": "❄ Upper body frozen",
  "{{0}}冻结": "{{0}} Frozen",
  "🪨铁刺被碾平": "🪨 Spikes crushed",
  "🪨铁刺受损 -{{0}}": "🪨 Spikes damaged −{{0}}",
  "🪨机关被撞毁": "🪨 Mechanism destroyed",
  "🪨机关受损 -{{0}}": "🪨 Mechanism damaged −{{0}}",
  "逆向地板 · 快跑突破": "Against the conveyor · Sprinting",
  "突破失败 · 破坏动力地板": "Blocked · Breaking conveyor",
  "动力地板损毁": "Conveyor destroyed",
  "绕开逆向地板 · 凿墙开路": "Avoiding conveyor · Breaking through wall",
  "绕开逆向动力地板": "Avoiding conveyor",
  "🪨撞击 -{{0}}": "🪨 Impact −{{0}}",
  "🪨碰撞 · 动能损耗": "🪨 Collision · Lost momentum",
  "圆石受击 · 加速": "Boulder hit · Speeding up",
  "圆石受击 · 减速": "Boulder hit · Slowing down",
  "圆石受击 · 偏转": "Boulder deflected",
  "稳住身体": "Bracing",
  "护盾吸收": "Shield absorbed damage",
  "圆石重撞": "Heavy boulder impact",
  "圆石擦撞": "Glancing boulder impact",
  "撞落吊架": "Knocked off hoist",
  "举盾硬接": "Blocking with shield",
  "架盾抵御滚石": "Shielding against boulder",
  "准备举盾迎接滚石": "Bracing for a boulder",
  "瞄准来袭圆石": "Aiming at incoming boulder",
  "💨 {{0}} 放弃突破并从出口撤退。": "💨 {{0}} gave up and retreated through the exit.",
  "⚠ 警报！{{0}} 搜刮了【{{1}}】正携宝撤往出口！": "⚠ {{0}} looted {{1}} and is heading for the exit!",
  "Aldren 当前无法行动": "Aldren cannot act right now.",
  "目标超出射程，魔偶将走近后释放技能": "Out of range. The golem will move closer to cast.",
  "已指定落点，正在释放技能": "Target selected. Casting.",
  "无法移动至射程内": "Cannot get within range",
  "无法抵达施法位置": "Cannot reach casting position",
  "移动就位 · {{0}}": "Moving into position · {{0}}",
  "Aldren 在布防时受到致命环境伤害，地下城沦陷。": "Aldren succumbed to environmental damage during preparation. The dungeon has fallen.",
  "该格有掉落的摇奖机": "A dropped slot machine occupies this tile.",
  "仅在战前准备期可移动设施": "Structures can only be moved during preparation.",
  "请先释放或回收关联载荷": "Release or recover the attached cargo first.",
  "请先让使用者离开家具": "Ask the occupant to leave first.",
  "请选择可移动的墙体、陷阱、家具、宝箱或摇奖机": "Select a wall, trap, piece of furniture, chest or slot machine to move.",
  "需要空地": "Needs clear ground",
  "家具已不存在": "Furniture no longer exists",
  "门已不存在": "Door no longer exists",
  "请避开吊轨和待命区": "Keep the staging area clear.",
  "摇奖机正在使用或无法搬运": "The slot machine is in use or cannot be moved.",
  "至少保留一格操作空间": "Leave at least one free tile for access.",
  "请等待活塞复位": "Wait for the piston to retract.",
  "动力地板已不存在": "Conveyor no longer exists",
  "墙体已不存在": "Wall no longer exists",
  "机关已不存在或仍在使用": "Mechanism is gone or in use.",
  "宝箱怪不能贴近其他宝箱": "A mimic cannot be placed next to another chest.",
  "暂不支持移动该设施": "This structure cannot be moved.",
  "吊轨已移除": "Overhead rails have been removed.",
  "请选择地面上的圆石": "Select a boulder on the ground.",
  "已指定攻击圆石": "Boulder marked for attack",
  "当前无法回收": "Cannot recover items right now.",
  "Aldren 无法到达零件": "Aldren cannot reach the part.",
  "当前无法下令": "Cannot issue orders right now.",
  "第3关上架，95金购图后永久解锁本局建造；每台另付38金且占用4点供电。": "Blueprint available at Stage 3 for 95g. Each unit costs 38g and uses 4 power.",
  "主动释放：3.5格内55点钝击魔法伤害并击退。": "Deals 55 blunt magic damage within 3.5 tiles and knocks targets back.",
  "零件存档所有权冲突:": "Part ownership conflict in save:",
  "举盾防御": "Shield Guard",
  "石盾": "Stone Shield",
  "祈雨": "Rain Call",
  "岩脊": "Stone Ridge",
  "待机": "Idle",
  "剑盾普通攻击": "Sword and Shield Attack",
  "匕首普通攻击": "Dagger Attack",
  "普通锤击": "Hammer Attack",
  "斩伤": "Slash Damage",
  "刺伤": "Piercing Damage",
  "钝伤": "Blunt Damage",
  "电伤": "Shock Damage",
  "前倾倒地": "Forward Collapse",
  "后仰倒地": "Backward Collapse",
  "衰竭倒地": "Exhaustion Collapse",
  "扶地起身": "Getting Up",
  "倒地折断卷轴回城": "Break Recall Scroll While Down",
  "倒地摔碎卷轴回城": "Smash Recall Scroll While Down",
  "抛绳救援": "Rope Rescue",
  "法杖备用敲击": "Staff Strike",
  "游侠备用近身击": "Ranger Melee Attack",
  "圣光弹": "Holy Bolt",
  "待机 · 统一基准": "Idle · Standard Pose",
  "魔法推掌": "Magic Palm Strike",
  "起手": "Windup",
  "跟随 / 收势": "Follow-through / Recovery",
  "前倾倒地 · 斩 / 刺": "Forward Collapse · Slash / Pierce",
  "后仰倒地 · 钝击": "Backward Collapse · Blunt",
  "衰竭倒地 · 火 / 电": "Exhaustion Collapse · Fire / Shock",  "剑盾斩击": "Sword and Shield Slash",
  "倒地 · 折断卷轴回城": "Downed · Break Recall Scroll",
  "倒地 · 摔碎卷轴回城": "Downed · Smash Recall Scroll",
  "架盾": "Shield Guard",
  "持盾护卫侧移": "Shield Escort Sidestep",
  "符文屏障道具": "Rune Barrier",
  "匕首偷袭": "Dagger Ambush",
  "收束法力": "Gathering Mana",
  "检查伤情": "Checking Injuries",
  "谨慎侦查步": "Cautious Scout Walk",
  "拉绳稳固": "Bracing the Rope",
  "主力来袭：": "Main force incoming:",
  "来袭：": "Incoming:",
  "伸出": "Extend",
  "收回": "Retract",
  "受到": "Damage taken",
  "伤害减少": "Damage reduced",
  "伤害增加": "Damage increased",
  "⚡导电": "⚡ Conductivity",
  "｜　翼部载重：": " · Wing Load:",
  "· 仅预览动作；实战受距离、地形与敌方行动影响。": " · Animation preview only. Combat depends on range, terrain and enemy actions.",
  "可用": "Available",
  "库存  头": "Stock: Heads",
  "· 躯": " · Bodies",
  "｜　控制": " · Capacity",
  "兵力估值": "Squad value",
  "· 估算损失": " · Est. losses",
  "· 估算净收益": " · Est. net gain",
  "建材 +": "Materials +",
  "金币 +": "Gold +",
  "战报调整：": "Intel adjustments:",
  "阵容：": "Roster:",
  "下关阵容 · {{0}} 人": "Next Stage · {{0}} Adventurers",
  "下关阵容 ·": "Next Stage",
  "改造魔偶": "Modified Golem",
  "{{0}}魔力 · 引导{{1}}秒 · 冷却{{2}}秒{{3}}": "{{0}} Mana · {{1}}s Cast · {{2}}s Cooldown{{3}}",
  "携带物 ·": "Cargo ·",
  "锁定目标中": "Tracking target",
  "皇家讨伐队终究摸到了寝室门前，却被 Aldren 和守卫魔偶硬生生顶了回去。\n折腾完这一遭，王国彻底坐不住了，连夜从各地秘密招来四名棘手人物。\n门外又响起了脚步声——最初只想守住温泉的人，这回真被逼成了传说中的“魔王”。": "The royal expedition made it as far as the bedchamber, only to be driven back by Aldren and his golems.\nThe crown had had enough. Overnight, it called in four formidable figures from across the realm.\nFootsteps echoed outside again. All Aldren had wanted was a quiet soak. Now the kingdom was treating him like a demon lord.",
  "讨伐队连寝室的门把手都没摸到，就被满屋子的机关和魔偶弹了回去。\n王国实在挂不住面子，连夜从各地秘密招来四名棘手人物。\n门外又响起了脚步声——最初只想守住温泉的人，这回真被逼成了传说中的“魔王”。": "The expedition never even reached the bedchamber. Aldren's traps and golems sent them packing.\nHumiliated, the crown secretly called in four formidable figures from across the realm.\nFootsteps echoed outside again. All Aldren had wanted was a quiet soak. Now the kingdom was treating him like a demon lord.",
  "—— 大门再一次推开，真正的麻烦才刚开始。": "The gates opened again. The real trouble was just beginning.",
  "点击任意地面、冒险者或家具选择落点（超程自动走近）；右键取消": "Click the ground, an adventurer or furniture to aim. The caster moves closer if needed. Right-click to cancel.",
  "更新魔偶编组": "Update Golem Group",
  "集体攻击": "Group Attack",
  "动力地板调速": "Conveyor Speed",
  "仅在战前准备期可拆除": "Demolition is only available during preparation.",
  "请选择可修理的受损设施": "Select a damaged structure to repair.",
  "☠ 遗骸": "☠ Remains",
  "超程 · 自动走近": "Out of range · Moving closer",
  "剩余耐久 {{0}}": "Durability remaining: {{0}}",
  "部件回收教程": "Part Recovery Tutorial",
  "点击后，可点击任意位置、冒险者或家具释放【{{0}}】": "Select a spot, adventurer or piece of furniture to cast {{0}}.",
  "请点击任意位置、冒险者或家具释放【{{0}}】": "Choose a target for {{0}}: ground, adventurer or furniture.",
  "点击敌人、圆石或炸弹 · Esc 取消": "Click an enemy, boulder or bomb · Esc to cancel",
  "1–3颗 ·": "1–3 gems ·",
  "金/颗": "g each",
  "· 最高速": " · Max speed",
  "· 地板反向制动": " · Conveyor braking",
  "· 动力地板推动": " · Conveyor pushing",
  "耐久 {{0}}/{{1}} · 角度 {{2}}°。魔法与凝视可多次反射；箭矢一击击碎镜面，不挡箭。": "Durability {{0}}/{{1}} · Angle {{2}}°. Reflects spells and gaze attacks repeatedly. Arrows shatter the mirror and pass through.",
  "Aldren 运回储藏室": "Aldren: Return Cargo",
  "Aldren 战斗姿态": "Aldren's Combat Stance",
  "回收地面零件": "Recover Loose Parts",
  "运回失能魔偶": "Recover Disabled Golem",
  "Aldren 回收零件": "Aldren: Recover Parts",
  "请选择敌人、圆石或炸弹": "Select an enemy, boulder or bomb.",
  "回收零件指令": "Recover Parts",
  "移动设施": "Move Structure",
  "战斗中不能修理设施": "Cannot repair structures during combat.",
  "修理设施": "Repair Structure",
  "拆除建筑或机关": "Demolish Structure or Mechanism",
  "建造家具": "Build Furniture",
  "敌方目标教程": "Enemy Objectives Tutorial",
  "公会找到了派魔偶劫掠城镇的 Aldren。": "The guild tracked down Aldren after his golems raided the towns.",
  "这一仗守住了宅邸，却没能让争执消失。": "The estate was safe for now, but the feud was far from over.",
  "冒险者都退走了，宅邸终于安静下来。": "The adventurers left. At last, the estate was quiet.",
  "Aldren 守住了家。下一次是否主动开口，仍由他决定。": "Aldren had defended his home. What happened next was up to him.",
  "📦 已入库 {{0}} 件携带物": "📦 Stored {{0}} carried items",
  "📦 已入库": "📦 Stored",
  "坏结局预览 · 不影响存档": "Bad Ending Preview · No Effect on Saves",
  "冻结附近单位与积水，可自动或手动发射。": "Freezes nearby units and water. Automatic or manual launch.",
  "选择物体，再点击目标位置。": "Select an object, then click its destination.",
  "点击受损设施进行修理。": "Click a damaged structure to repair it.",
  "手／脚冻结分别结算，持续{{0}}秒。": "Hands and feet freeze independently for {{0}}s.",
  "👑先祖金冠发现目标，向附近{{0}}名能看到目标的守军发出集火号令。": "👑 The Ancestral Crown spotted a target and called {{0}} nearby golems to focus fire.",
  "已支付{{0}}金回收／补配石球": "Paid {{0}}g to retrieve or replace the boulder.",
  "周围目标承受{{0}}%吐息伤害。": "Nearby targets take {{0}}% breath damage.",
  "选择石翼策略后自动展开：准备0.4秒，持续1.8秒，冷却{{0}}秒；期间停火，拦截后伤害最低为1点。": "Stone Wings deploy automatically in cover stance: 0.4s windup, 1.8s duration, {{0}}s cooldown. Cannot fire while shielding. At least 1 damage gets through.",
  "扇形横扫，多目标；后续目标基础伤害{{0}}点。": "Sweeping attack hits multiple targets. Additional targets take {{0}} base damage.",
  "展开0.36秒，持续1.55秒；冷却{{0}}秒（被击破{{1}}秒）。拦截后伤害最低为1点；近敌逼近收盾，期间停火。": "0.36s windup, 1.55s duration. Cooldown: {{0}}s ({{1}}s if broken). At least 1 damage gets through. Lowers the shield against close enemies; cannot fire while shielding.",
  "飞行时俯冲接触攻击，之后回撤；回撤后冷却{{0}}秒；盾牌可挡。": "Dives at the target, then pulls away. {{0}}s cooldown after retreating. Shields can block it.",
  "主动 · 16点钝击 · 半径1.3格 · 冷却{{0}}秒": "Active · 16 blunt damage · 1.3-tile radius · {{0}}s cooldown",
  "讨伐队摸到了寝室门前，还是被 Aldren 和守卫魔偶硬生生顶了回去。这一仗是赢了，可之前抢过商队的账（🏴 恶名 {{0}}）还没算完，外头肯定不会善罢甘休。": "The expedition reached the bedchamber door, but Aldren and his golems drove them back. The battle was won, but the caravan raids (🏴 Infamy {{0}}) had not been forgotten. The kingdom would be back.",
  "💥 魔导反射镜被{{0}}击碎，反射路线随之消失。": "💥 {{0}} shattered the mirror, breaking the reflection path.",
  "{{0}}应急修复剂：恢复{{1}}点部件耐久。": "{{0}} Emergency Repair Kit: restored {{1}} part durability.",
  "🛡 指定【{{0}}】护卫 Aldren；会沿路到岗并主动拦截附近威胁。": "🛡 {{0}} assigned to guard Aldren and intercept nearby threats.",
  "📦 已丢弃所选零件，载重 {{0}}/{{1}}": "📦 Part dropped · Load {{0}}/{{1}}",
  "📦 魔偶抵达储藏室，归还 {{0}} 件携带物。": "📦 Golem returned {{0}} items to storage.",
  "已撤销队列中第{{0}}条指令，其他指令保持": "Order {{0}} cancelled. Remaining orders kept.",
  "已添加第{{0}}条：{{1}}": "Queued order {{0}}: {{1}}",
  "🔧 已将缺失的{{0}}补装到身上": "🔧 Missing {{0}} fitted",
  "📦 已拾取 · 携带{{0}}件（载重{{1}}/{{2}}）": "📦 Picked up · {{0}} items (load {{1}}/{{2}})",
  "公会{{0}}捡起并装备了{{1}}，继续攻略！": "The guild's {{0}} picked up and equipped {{1}}!",
  "🔧 战场换{{0}}：正在接近散落零件": "🔧 Replacing {{0}} · Moving to part",
  "⚠战场换{{0}}中断 · 零件失效或魔偶失能": "⚠ {{0}} swap interrupted · Part or golem disabled",
  "🔧 战场换{{0}}：拆卸→安装→锁紧 · {{1}}s": "🔧 Replacing {{0}} · Remove, fit, lock · {{1}}s",
  "✅ SHIFT：新{{0}}装好，旧{{1}}落地": "✅ SHIFT: New {{0}} fitted, old {{1}} dropped",
  "🔧 SHIFT 换{{0}}完成!": "🔧 SHIFT: {{0}} replaced!",
  "🔧 魔偶完成战场换{{0}}；旧零件原编号、残余 HP 落地，新零件即时生效。": "🔧 {{0}} replaced. The old part retains its remaining HP; the new part is active.",
  "🦇 魔族行商：购买【{{0}}】，花费{{1}}金；本格已售空。": "🦇 Purchased {{0}} for {{1}}g. Sold out.",
  "💰 售出【{{0}}】，获得 {{1}} 金。": "💰 Sold {{0}} for {{1}}g.",
  "🎰 连摇 {{0}} 次：获得 {{1}} 件零件、{{2}} 次整机。未中不会灌满仓库。": "🎰 {{0}} spins: {{1}} parts, {{2}} complete golems. Misses take no storage space.",
  "已设第 {{0}} 组，共 {{1}} 个机关；已改为手动联控": "Group {{0}} assigned: {{1}} mechanisms. Manual group control enabled.",
  "已撤下第 {{0}} 号拨杆": "Switch {{0}} removed.",
  "第 {{0}} 组未安装拨杆": "Group {{0}} has no switch.",
  "{{0}} 个机关已选 · {{1}}/9 组": "{{0}} mechanisms selected · {{1}}/9 groups",
  "已统一调整 {{0}} 格动力地板方向": "Changed direction of {{0}} conveyor tiles.",
  "已统一调整 {{0}} 个机关方向": "Changed direction of {{0}} mechanisms.",
  "七种伤害均无额外抗性或易伤。": "No special damage resistances or weaknesses.",
  "无特殊伤害抗性": "No Special Resistances",
  "直接头部攻击不会受到其他头部常见的1.7倍额外伤害。": "Direct hits to this head do not receive the usual 1.7× damage multiplier.",
  "🎯护头 · 免1.7倍": "🎯 Armored Head · No 1.7× Damage",
  "这个部件被冻结后，其主动能力停用，依赖该部件的技能中断；各部件独立计时，其他部件仍可行动。": "Freezing disables this part and interrupts its skills. Other parts can still act.",
  "❄冻结 {{0}}秒": "❄ Frozen for {{0}}s",
  "腿接触电源后：电流按此比例传向躯干，再由躯干电抗结算伤害。金属腿可以自身不受电伤，却仍传电。": "This share of shock damage travels from the legs to the body, where body resistance applies. Metal legs may conduct electricity even if immune to shock.",
  "⚡导电 {{0}}%": "⚡ Conductivity {{0}}%",
  "{{0}}伤害抗性": "{{0}} Damage Resistances",
  "{{0}}；点击试装，或拖进工作台自动吸附（耐久 {{1}}/{{2}}）{{3}}": "{{0}} · Click to fit or drag onto the workbench (HP {{1}}/{{2}}){{3}}",
  "这件{{0}}已经在工作台上。": "This {{0}} is already on the workbench.",
  "再靠近一点{{0}}的发光接口，就能吸附上去。": "Move closer to the glowing {{0}} socket to snap it in.",
  "出征 {{0}}只 · {{1}}只尚存": "Sent: {{0}} · Survived: {{1}}",
  "兵力估值 {{0}} · 估算损失 {{1}} · 估算净收益 {{2}}": "Squad value {{0}} · Est. losses {{1}} · Est. net gain {{2}}",
  "{{0}}只魔偶采集归来": "{{0}} golems returned from gathering",
  "建材 +{{0}}　金币 +{{1}}": "Materials +{{0}} · Gold +{{1}}",
  "{{0}}只魔偶携带物资返回宅邸。": "{{0}} golems returned to the estate with supplies.",
  "任一部件低于 {{0}}%": "Any part below {{0}}%",
  "携带物 · {{0}} 件": "Cargo · {{0}} items",
  "将「{{0}}」放到脚边": "Drop {{0}} here",
  "点击拆除第{{0}}组": "Remove group {{0}}",
  "点击把已选机关编入第{{0}}组": "Assign selected mechanisms to group {{0}}",
  "超载 · 重量{{0}} / 承重{{1}}": "Overloaded · Weight {{0}} / Capacity {{1}}",
  "承重充足 · 重量{{0}} / 承重{{1}}": "Plenty of Capacity · Weight {{0}} / Capacity {{1}}",
  "承重平衡 · 重量{{0}} / 承重{{1}}": "Balanced · Weight {{0}} / Capacity {{1}}",
  "镜座：{{0}}": "Mount: {{0}}",
  "📯 号令集结{{0}}": "📯 Rally{{0}}",
  "搬回／装填石球{{0}}": "Retrieve / Reload Boulder{{0}}",
  "包含受伤但存活的宝箱怪治疗": "Includes healing surviving mimics.",
  "暂无可出征魔偶，可先回家拼装。": "No golems available for an expedition. Assemble more at home.",
  "当前增益／减益": "Active Effects",
  "无持续性的增益或减益": "No active effects.",
  "悬停状态可查看具体效果与解除条件。": "Hover over an effect for details.",
  "当前速度 {{0}} 格/秒{{1}}": "Speed: {{0}} tiles/s{{1}}",
  "序章初代守卫": "First Guardian",
  "摇奖机旁待命": "Waiting by the Slot Machine",
  "获得两块免费铁刺。": "Two free spike traps added.",
  "序章炼成的魔偶已在摇奖机旁待命。": "The golem from the prologue is waiting by the slot machine.",
  "500金已计入余额；游戏内首次摇奖必出三同，获得一个普通零件。": "500g has been credited. The first spin guarantees a triple match and one common part.",
  "三同只对应一件奖励，不会凭空得到三件。": "A triple match awards one prize, not three.",
  "天然岩洞已开放：{{0}}": "Cavern opened: {{0}}",
  "[{{0}}s] {{1}}": "[{{0}}s] {{1}}",
  "火炬柱": "Torch Pillar",
  "骸骨": "Bones",
  "熔岩": "Lava",
  "潜伏": "Lurk",
  "还原": "Reset",
  "你抢了商队，我们顺手收了点利息。今天这笔账一起算。": "You raided our caravans, so we collected a little interest. Today we settle the rest.",
  "“你抢了商队，我们顺手收了点利息。今天这笔账一起算。”": "“You hit our caravans, so we collected a little interest. Time to settle the rest.”",
  "“还嘴硬！”": "“Still making excuses?”",
  "（反手拽过年轻冒险者）": "(Pulls the young adventurer forward.)",
  "“瞧瞧这孩子，刚入行就被你家机关电麻了！”": "“Look at this kid! Barely started adventuring, and your traps fried him!”",
  "{{0}}({{1}}金)": "{{0}} ({{1}}g)",
  "坐标 ({{0}},{{1}}){{2}} · 滚轮缩放，拖动地图平移。": "Coordinates ({{0}}, {{1}}){{2}} · Scroll to zoom, drag to pan."
});

GameI18n.add({
  "盾牌可挡。": "Shields can block it.",
  "自动使用": "Auto-used",
  "使用": "Use",
  "魔偶{{0}}，携带的{{1}}重新落在地上。": "Golem {{0}}. The carried {{1}} fell to the ground.",
  "为【{{0}}】装备【{{1}}】；同名道具可叠加。": "Equipped {{1}} on {{0}}. Identical items stack.",
  "卸下了【{{0}}】并放回背包": "Unequipped {{0}} and returned it to inventory.",
  "出售【{{0}}】×{{1}}，获得 {{2}} 金币": "Sold {{0}} ×{{1}} for {{2}}g.",
  "🔧 已指派{{0}}靠近地面{{1}}并执行耗时换装；装配期会暴露于敌人攻击。": "🔧 {{0}} ordered to replace its {{1}}. Vulnerable during fitting.",
  "⚠离开安装位置 · 换{{0}}中断": "⚠ Left fitting position · {{0}} swap interrupted",
  "已选 {{0}} 个机关 · 选择组号": "{{0}} mechanisms selected · Choose a group",
  "🎁 已将【{{0}}】收入库存": "🎁 {{0}} added to inventory",
  "⛏ 派出 {{0}} 只采集": "⛏ Send {{0}} to gather",
  "全部({{0}})": "All ({{0}})",
  "格/秒": "tiles/s",
  "含增幅火炬柱(攻击间隔缩短12%)": "Torch Pillar (12% shorter attack interval)",
  " · 🕯 含增幅火炬柱(攻击间隔缩短12%)": " · 🕯 Torch Pillar (12% shorter attack interval)",
  "进水时该发电机停止供电，干燥后恢复。": "Stops supplying power while flooded; resumes when dry.",
  "点击立刻为魔偶开启【{{0}}】": "Activate {{0}} on this golem.",
  "点击任意位置、冒险者或家具": "Select the ground, an adventurer or furniture",
  "重量{{0}} / 承重{{1}}": "Weight {{0}} / Capacity {{1}}",
  "{{0}} · {{1}}建材+{{2}}金": "{{0}} · {{1}} materials + {{2}}g",
  "现役 · 原生魔物": "Active · Native Creature",
  "原装件": "Original Part",
  "旧件": "Used Part",
  "回收地面零件": "Recover Loose Parts",
  "包含受伤但存活的宝箱怪治疗": "Includes healing surviving mimics.",
  "重弩塔": "Heavy Ballista",
  "雇佣兵": "Mercenary",
  "建材 +{{0}}": "Materials +{{0}}",
  "金币 +{{0}}": "Gold +{{0}}",
  "{{0}}只魔偶采集归来": "{{0}} golems returned from gathering",
  "{{0}} 件携带物": "{{0}} carried items",
  "锁定目标中": "Tracking Target",
  "任一部件低于 {{0}}%": "Any part below {{0}}%",
  "下关阵容 · {{0}} 人": "Next Stage · {{0}} Adventurers",
  "序章炼成的魔偶已在摇奖机旁待命。获得两块免费铁刺。500金已计入余额；游戏内首次摇奖必出三同，获得一个普通零件。三同只对应一件奖励，不会凭空得到三件。": "The golem from the prologue is waiting by the slot machine. Two free spike traps added. Open the chest for 500g. Your first spin guarantees one common part.",
  "坏结局预览 · 不影响存档": "Bad Ending Preview · Does Not Affect Saves",
  "围墙不能覆盖吊轨": "Walls cannot overlap overhead rails",
  "下一关": "Next Stage"
});

GameI18n.add({"序章炼成的魔偶已在摇奖机旁待命。获得两块免费铁刺。右键打开宝箱可获得500金；游戏内首次摇奖必出三同，获得一个普通零件。": "The golem from the prologue is waiting by the slot machine. Two free spike traps added. Open the chest for 500g. Your first spin guarantees one common part."});

GameI18n.add({"支援]":"Support]"});

GameI18n.add({"请先右键打开三个初始宝箱": "Right-click all three starting chests first.", "序章炼成的魔偶已在摇奖机旁待命。获得两块免费铁刺。右键打开三个初始宝箱可领取1200金及两件道具；首次摇奖必得一件普通零件。": "The prologue golem is waiting by the slot machine. Two free spike traps added. Open the three starting chests for 1,200g and two items. Your first spin guarantees one common part."});

GameI18n.add({"序章炼成的魔偶已在摇奖机旁待命。获得两块免费铁刺。右键打开入口宝箱领取500金；宅邸外还有其他宝箱。": "The prologue golem is waiting by the slot machine. Two free spike traps added. Right-click the entrance chest for 500g. Look for more chests in the caverns outside the estate.", "开箱教程": "Chest Tutorial"});

GameI18n.add({"概览":"Overview","被动能力":"Passive Abilities","主动能力":"Active Abilities","指定目标":"Select Target","伤害抗性":"Resistances"});

GameI18n.add({"携带载重":"Cargo Load","携带零件":"Carried Parts","尚未学习魔法。":"No spells learned yet.","可自动攻击、指定目标或定向持续攻击。":"Attacks automatically, focuses a selected target, or fires continuously in a chosen direction.","休息":"Rest","魔法":"Spells"});
