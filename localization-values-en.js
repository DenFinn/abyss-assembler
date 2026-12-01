(function(){
 'use strict';
 const pairs=`
腿部超载：地面移速下降{{0}}|Legs Overloaded · Ground Speed Reduced {{0}}
盔甲蓄热，剩余 {{0}} 次1点火伤；雨水或寒冷能提前冷却。|Hot armor: {{0}} ticks of 1 fire damage left. Rain or frost cools it early.
吸收剩余 {{0}} 点伤害。|Absorbs {{0}} more damage.
正面格挡；盾剩余 {{0}} 点。|Frontal guard; {{0}} shield HP left.
正在施展 {{0}}|Casting {{0}}
❄{{0}}冻结|❄ {{0}} Frozen
还能吸收 {{0}} 点伤害。|Can absorb {{0}} more damage.
使 {{0}} 名冒险者失重。|Makes {{0}} adventurers weightless.
已学武技「铁壁硬化」：护盾{{0}}|Iron Guard Learned: Shield {{0}}
已学会 {{0}}|Learned {{0}}
智慧不足！需 智≥{{0}}（当前 智{{1}}{{2}}）|Requires Intellect ≥{{0}} (Current: {{1}}{{2}})
体格不足！需 体格≥{{0}}（当前 体格{{1}}）|Requires Size ≥{{0}} (Current: {{1}})
治疗{{0}}{{1}}|Heal {{0}}{{1}}
，{{0}}格|, {{0}} tiles
护盾{{0}}|Shield {{0}}
盾牌耐久{{0}}/{{1}}|Shield HP {{0}}/{{1}}
修复需要 {{0}} 块石材|Repair needs {{0}} Stone
修复需要 {{0}} 金|Repair needs {{0}}g
破拆{{0}}|Demolishing {{0}}
-{{0}} · 闸门|-{{0}} · Gate
{{0}}被打散，残骸可在战前清理或重建。|{{0}} destroyed. Clear or rebuild during preparation.
拆除{{0}}，回收{{1}}建材，可用于砌墙、修复和重建家具。|Remove {{0}} for {{1}} Materials, usable for walls, repairs and furniture.
需要{{0}}建材，当前{{1}}；可拆除闲置家具或墙体回收|Need {{0}} Materials; have {{1}}. Recover more from unused furniture or walls.
{{0}}原址被占用，请先移开角色、宝箱或设施，并清除道路与墙体|Clear units, chests, devices, roads and walls from the original {{0}} site first.
花费{{0}}建材，{{1}}已恢复完好。|Spent {{0}} Materials. {{1}} fully restored.
花费{{0}}建材，修复全部{{1}}件家具。|Spent {{0}} Materials to repair {{1}} furniture items.
需要 {{0}} 金|Requires {{0}}g
Aldren 挥击冷却中，剩余{{0}}秒|Aldren's strike ready in {{0}}s
★升级 Lv.{{0}}!|★ Level Up! Lv.{{0}}
🪨石翼截箭 -{{0}}|🪨 Stone Wing Block -{{0}}
🛡抵挡{{0}}|🛡 Blocked {{0}}
🛡正面盾挡 {{0}}|🛡 Frontal Block {{0}}
🪽 翼-{{0}}|🪽 Wings -{{0}}
🟢蠕足缓冲 {{0}}|🟢 Slime Cushion {{0}}
头-{{0}}|Head -{{0}}
腿-{{0}}|Legs -{{0}}
头和躯干仍完好，可持续用胳膊慢爬（{{0}}px/s）|Head and body intact. Can keep crawling on arms at {{0}}px/s.
只剩躯干，无法移动，残余动力至多{{0}}秒|Body only. Cannot move. Up to {{0}}s of power remains.
追回{{0}}(+{{1}}金)|Recovered {{0}} (+{{1}}g)
追回【{{0}}】|Recovered {{0}}
+{{0}}金{{1}}|+{{0}}g{{1}}
💣引信 {{0}}s|💣 Fuse {{0}}s
🛡铁壁+{{0}}!|🛡 Iron Guard +{{0}}!
🎯连弩齐射 {{0}}/3|🎯 Bolt Burst {{0}}/3
⚡ 攻击已附上雷电（{{0}}秒）|⚡ Lightning Imbue ({{0}}s)
+接上{{0}}!|+{{0}} Reattached!
+装上{{0}}!|+{{0}} Fitted!
{{0}} · 准备|{{0}} · Preparing
✨护盾+{{0}}|✨ Shield +{{0}}
🛡护盾+{{0}}|🛡 Shield +{{0}}
⛺ 第{{0}}小队{{1}}|⛺ Squad {{0}}{{1}}
已支付{{0}}金回收／补配石球|Paid {{0}}g to recover / replace the boulder
{{0}}翻板打开；站在翻板上的单位会坠落。|{{0}} trapdoors opened. Units standing on them fall.
门轴冷却中 {{0}}秒|Gate Hinges Cooling Down {{0}}s
🛡举盾 {{0}}s|🛡 Shield Raised {{0}}s
瞄准机关 {{0}}秒|Aiming at Mechanism {{0}}s
⚔挥击 {{0}}s|⚔ Strike {{0}}s
{{0}}：冒险者已从铁处女中脱离。|{{0}}: adventurer freed from the cage.
⚒破坏残件 {{0}}s|⚒ Destroying Part {{0}}s
公会第{{0}}队 · {{1}}|Guild Squad {{0}} · {{1}}
{{0}}｜预计：{{1}}。{{2}}|{{0}} · Forecast: {{1}}. {{2}}
第{{0}}关预计：{{1}}。建议：{{2}}。|Stage {{0}} forecast: {{1}}. Tip: {{2}}.
在林间废墟拾获【{{0}}】，已收入库存|Found {{0}} in woodland ruins. Added to storage.
凿开岩层发现富矿脉，额外 +{{0}} 金币|Rich vein discovered: +{{0}}g
采到致密古木与坚岩，额外 +{{0}} 建材|Fine timber and stone: +{{0}} Materials
发现废弃工具箱，获得【{{0}}】×1|Abandoned toolbox found: {{0}} ×1
岩壁小塌方埋掉部分石料，建材 -{{0}}|Cave-in buried some stone: Materials -{{0}}
返程遭野兽追赶，散落部分碎矿（金币 -{{0}}）|Beasts chased the team home. Ore lost: -{{0}}g.
返程遭野兽追赶，丢下部分建材（建材 -{{0}}）|Beasts chased the team home. Materials lost: -{{0}}.
突发山雨冲走部分物资（建材 -{{0}}{{1}}）|Mountain rain washed supplies away: Materials -{{0}}{{1}}.
、金币 -{{0}}|, Gold -{{0}}
{{0}}只魔偶出发采集建材|{{0}} golems set out to gather supplies
{{0}}正在出发执行【{{1}}】...|{{0}} departing for {{1}}…
{{0}}只魔偶出发：{{1}}|{{0}} golems departed: {{1}}
{{0}} · {{1}}金币 · {{2}}只受损 · {{3}}只战死 · {{4}}只未归 · 守军倒下{{5}}/{{6}} · 恶名+{{7}}{{8}}|{{0}} · {{1}}g · {{2}} Damaged · {{3}} Destroyed · {{4}} Missing · Defenders Down {{5}}/{{6}} · Infamy +{{7}}{{8}}
· 下次守军{{0}}人|· Next Garrison: {{0}}
{{0}}只魔偶采集归来！建材 +{{1}} · {{2}}{{3}}{{4}}。|{{0}} golems returned! Materials +{{1}} · {{2}}{{3}}{{4}}.
{{0}}，出售 +{{1}} 金|{{0}}, sold for +{{1}}g
（实际入账 +{{0}} 金）|(Net Received +{{0}}g)
正在执行【{{0}}】...|On expedition: {{0}}…
【{{0}}】任务完成，正在返回宅邸...|{{0}} complete. Returning home…
采集归来！建材 +{{0}}{{1}} · {{2}}。|Gathering complete! Materials +{{0}}{{1}} · {{2}}.
⛏ 采石归来！带回 {{0}} 建材。|⛏ Quarry team returned with {{0}} Materials.
🌲 伐木归来！带回 {{0}} 建材。|🌲 Woodcutters returned with {{0}} Materials.
遭遇城镇守备兵！交火中...|Town guards encountered! Fighting…
💀 劫掠失利！【{{0}}】战死在{{1}}，随身装备与兵力永久损失！|💀 Raid failed! {{0}} destroyed at {{1}}. Golem and equipment permanently lost.
💰 击溃守军！正扛着 {{0}} 金币撤回地下城...|💰 Defenders defeated! Returning with {{0}}g…
🎉 凯旋归来！带回 {{0}} 金币{{1}}（剩余HP {{2}}/{{3}}）！|🎉 Returned with {{0}}g{{1}} (HP {{2}}/{{3}})!
+捡到{{0}}！|+Found {{0}}!
战前捡尸成功：【{{0}}】安装了一件散落的{{1}}，保留剩余耐久。|{{0}} recovered and fitted the dropped {{1}}, keeping its remaining durability.
{{0}} · {{1}} 个目标|{{0}} · {{1}} Targets
{{0}}秒间隔|{{0}}s Interval
{{0}}点{{1}}伤害|{{0}} {{1}} Damage
当前：{{0}}。|Current: {{0}}.
中心{{0}} · 半径{{1}}格|Center {{0}} · Radius {{1}} Tiles
{{0}} · 冷却{{1}}秒|{{0}} · Cooldown {{1}}s
{{0}}（全程命中） · {{1}}秒 · {{2}}段|{{0}} (Full Duration) · {{1}}s · {{2}} Hits
射程{{0}}格；蓄力{{1}}秒，冷却{{2}}秒；可被遮挡、打断或镜面反射。{{3}}|Range {{0}} tiles; wind-up {{1}}s; cooldown {{2}}s. Can be blocked, interrupted or reflected. {{3}}
×3 · {{0}}秒间隔|×3 · {{0}}s Interval
{{0}} ×3 · {{1}}秒间隔|{{0}} ×3 · {{1}}s Interval
停稳后射击，再装填；友军和墙可挡住箭矢。{{0}}|Stops to fire, then reloads. Allies and walls block bolts. {{0}}
正面非火焰投射物伤害−{{0}}% · 最多{{1}}次|Frontal Non-fire Projectile Damage -{{0}}% · Up to {{1}} Hits
{{0}} ×2 · {{1}}秒间隔|{{0}} ×2 · {{1}}s Interval
展开0.36秒，持续1.55秒；冷却{{0}}秒（被击破{{1}}秒）。拦截后伤害最低为1点；近敌逼近收盾，期间停火。|Deploys in 0.36s, lasts 1.55s. Cooldown {{0}}s ({{1}}s if broken). Blocked hits deal at least 1 damage. Holds fire; folds when enemies close in.
每秒恢复{{0}}点躯干生命（生命上限的1.5%）|Restores {{0}} Body HP/s (1.5% Max HP)
每秒恢复{{0}}点生命（生命上限的1.5%）|Restores {{0}} HP/s (1.5% Max HP)
躯干钝击伤害−{{0}}% · 每秒恢复{{1}}点腿部生命|Body Blunt Damage -{{0}}% · Restores {{1}} Leg HP/s
护盾{{0}}点 · {{1}}|Shield {{0}} · {{1}}
+{{0}}金|+{{0}}g
{{0}} 金|{{0}}g
📦 开启【{{0}}】{{1}}。|📦 Opened {{0}}{{1}}.
，获得 {{0}}|; gained {{0}}
木障需要{{0}}建材，关间采集可获得|Barricade needs {{0}} Materials. Gather more between stages.
需要{{0}}建材及{{1}}金币|Requires {{0}} Materials and {{1}}g
需要{{0}}建材、{{1}}金币|Requires {{0}} Materials and {{1}}g
修复{{0}}格墙体，消耗{{1}}建材、{{2}}金币。|Repaired {{0}} wall tiles for {{1}} Materials and {{2}}g.
{{0}}组闸门|Gate Group {{0}}
{{0}} 组闸门最多可同时布置 4 座|Gate group {{0}} allows up to 4 gates
建造火炬柱需 {{0}} 金币|Torch costs {{0}}g
此处已是{{0}}|Already {{0}}
铺设{{0}}需 {{1}} 金币|{{0}} costs {{1}}g to place
建造需要{{0}}建材|Construction requires {{0}} Materials
地下城最多同时架设 {{0}} 台地热发电机|Maximum {{0}} geothermal generators
建造地热发电机需 {{0}} 金币|Generator costs {{0}}g
已统一{{0}}{{1}}格动力地板|Set {{1}} conveyors to {{0}}
修筑阶梯坡道需 {{0}} 金币|Ramp costs {{0}}g
需先通关第{{0}}关才能开凿【{{1}}】|Clear stage {{0}} to excavate {{1}}
【{{0}}】已经开放|{{0}} already open
扩建【{{0}}】需要 {{1}} 金币|Excavate {{0}} for {{1}}g
天然岩洞已开放：{{0}}|Natural cavern opened: {{0}}
岩洞探索：{{0}}的遗藏已发现|Cavern discovery: {{0}} treasure found
金币不足：需 {{0}} 金|Not enough gold. Need {{0}}g.
供电不足：需 {{0}} 电力|Not enough power. Need {{0}}.
魔导电网负荷已满 ({{0}}/{{1}}⚡)，该陷阱需 {{2}}⚡！请先拆除旧陷阱或搭配魔偶守城。|Power grid full ({{0}}/{{1}}⚡). This trap needs {{2}}⚡. Remove devices or use golems.
金币不足 {{0}} 枚|Not enough gold (need {{0}}g)
全部修复需 {{0}} 金币|Repair all for {{0}}g
治疗需要 {{0}} 金币|Healing costs {{0}}g
支付{{0}}金治疗宝箱怪，恢复全部生命。|Paid {{0}}g to fully heal the mimic.
维修损坏的机关需 {{0}} 金币|Repair mechanism for {{0}}g
{{0}}应急修复剂：恢复{{1}}点部件耐久。|{{0}} Repair Tonic: restored {{1}} part durability.
✦ 增幅：{{0}}|✦ Augment: {{0}}
为【{{0}}】装备【{{1}}】；同名道具可叠加。|Equipped {{1}} on {{0}}. Duplicate items stack.
⚔装备{{0}}|⚔ Equipped {{0}}
为【{{0}}】装备了【{{1}}】！|Equipped {{1}} on {{0}}!
📖习得{{0}}|📖 Learned {{0}}
【{{0}}】学会了{{1}}（纯冷却制，无限次数）！|{{0}} learned {{1}}! Unlimited uses; cooldown applies.
卸下了【{{0}}】并放回背包|Removed {{0}} and returned it to the bag
Aldren 已掌握 {{0}}|Aldren already knows {{0}}
🔮Aldren 习得{{0}}|🔮 Aldren Learned {{0}}
🔮 Aldren 研习了{{0}}！点击 Aldren 的人物面板即可主动释放！|🔮 Aldren learned {{0}}! Cast from his unit panel.
出售【{{0}}】×{{1}}，获得 {{2}} 金币|Sold {{0}} ×{{1}} for {{2}}g
💰 售出战利品【{{0}}】，获得 +{{1}} 金币！|💰 Sold {{0}} for +{{1}}g!
闸门 SHIFT 冷却中 ({{0}}s)|Gate SHIFT Cooling Down ({{0}}s)
⚙ 迷宫闸门 SHIFT：{{0}}！|⚙ Gate SHIFT: {{0}}!
【石像鬼炮甲】改为{{0}}，不会获得额外生命或远程套盾。|Gargoyle switched to {{0}}. No extra HP or ranged shield granted.
改造需要{{0}}建材、{{1}}金币|Conversion costs {{0}} Materials and {{1}}g
号角冷却中，还需 {{0}} 秒|Rally ready in {{0}}s
📯 号令！{{0}}只魔偶转移|📯 Rally! {{0}} Golems Repositioning
{{0}}只魔偶正在赶往集结点，不会瞬移|{{0}} golems moving to rally point
翅膀承重不足（负重{{0}} / 承重{{1}}），无法飞到球顶|Not enough wing lift (Load {{0}} / Limit {{1}}) to reach boulder top
已下令【{{0}}】：{{1}}|Ordered {{0}}: {{1}}
📦 已丢弃 {{0}}，载重 {{1}}/{{2}}|📦 Dropped {{0}} · Load {{1}}/{{2}}
📦 储藏室入库 {{0}} 件|📦 Delivered {{0}} Items to Storage
📦 入库 {{0}}件|📦 Stored {{0}} Items
已撤销队列中第{{0}}{{1}}条指令，其他指令保持|Cancelled queued order {{0}}{{1}}. Other orders retained.
已添加第{{0}}条：{{1}}|Queued order {{0}}: {{1}}
📦 拾取并固定残件 {{0}}s|📦 Recovering Part {{0}}s
必须选择存活魔偶和地上一件完好的{{0}}|Choose a living golem and intact dropped {{0}}
🔧 战场换{{0}}：正在接近散落零件|🔧 Battlefield {{0}} Refit · Approaching Part
⚠战场换{{0}}中断 · 零件失效或魔偶失能|⚠ {{0}} Refit Interrupted · Part Lost or Golem Disabled
🔧 正在前往地面{{0}}|🔧 Approaching Dropped {{0}}
⚠离开安装位置 · 换{{0}}中断|⚠ Left Refit Position · {{0}} Refit Interrupted
🔧 战场换{{0}}：拆卸→安装→锁紧 · {{1}}s|🔧 {{0}} Refit: Remove → Fit → Lock · {{1}}s
✅ SHIFT：新{{0}}装好，旧{{1}}落地|✅ SHIFT: New {{0}} Fitted · Old {{1}} Dropped
🔧 SHIFT 换{{0}}完成!|🔧 SHIFT {{0}} Refit Complete!
🚪 正在{{0}}|🚪 {{0}} in Progress
出售{{0}}份建材，获得{{1}}金。|Sold {{0}} Materials for {{1}}g.
🦇 魔族行商：花费50金币刷新{{0}}件商品。|🦇 Merchant: restocked {{0}} items for 50g.
🦇 魔族行商：购买【{{0}}】，花费{{1}}金；本格已售空。|🦇 Bought {{0}} for {{1}}g. Slot sold out.
🧪 Aldren 饮下应急血药，恢复 {{0}} 点生命。|🧪 Aldren drank a potion, restoring {{0}} HP.
摇奖 {{0}} 次需要 {{1}} 金|{{0}} spins cost {{1}}g
💰 售出【{{0}}】，获得 {{1}} 金。|💰 Sold {{0}} for {{1}}g.
当前金币不足，需 {{0}} 金|Not enough gold. Need {{0}}g.
🎰 未中零件{{0}}|🎰 No Part Won{{0}}
🎰 连摇 {{0}} 次：获得 {{1}} 件零件、{{2}} 次整机。未中不会灌满仓库。|🎰 {{0}} spins: {{1}} parts, {{2}} golems. Unmatched reels award no parts.
金币不足，本次 {{0}} 连摇未扣款|Not enough gold for {{0}} spins. No charge.
金币不足，需要 {{0}} 金|Not enough gold. Need {{0}}g.
连续转动 {{0}} 次需 {{1}} 金币（当前仅 {{2}} 金）|{{0}} spins cost {{1}}g (Have {{2}}g)
控制名额已满（{{0}}只），商店可扩充|Control limit reached ({{0}}). Expand it at the shop.
围墙需{{0}}建材，库存不足，另需{{1}}金|Walls need {{0}} Materials. Shortage costs {{1}}g.
新建房间 {{0}}{{1}}|New Room {{0}}{{1}}
铺路需要{{0}}金，每格1金|Road costs {{0}}g, at 1g per tile
待命区 {{0}}{{1}}|Reserve Area {{0}}{{1}}
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
