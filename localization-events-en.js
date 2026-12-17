(function(){
 'use strict';
 const pairs=`
寒霜炸弹蓝图|Frost Bomb Blueprint
解锁寒霜炸弹。建造另需30金、1电力。|Unlocks Frost Bombs. Each costs 30g and uses 1 Power.
放置后选中水龙头，手动打开或关闭。|Select a placed tap to open or close it manually.
手动开关|Manual Control
选中后手动打开或关闭，不会自动触发。|Open or close manually. Never triggers automatically.
打开水龙头|Open Tap
打开并恢复游戏|Open Tap & Resume
恢复游戏 · 放水|Resume & Run Tap
已打开 · 暂停放水|Open · Flow Paused
关闭水龙头|Close Tap
手动 · 放水中|Manual · Water Flowing
手动 · 已关闭|Manual · Closed
修复 · {{0}}金|Repair · {{0}}g
⛏ 未开凿 · {{0}}|⛏ Unexcavated · {{0}}
{{0}}（花费 {{1}} 金币即可炸开扩建）|{{0}} (Excavate for {{1}}g)
📜 公会回报：{{0}}带走亲眼见过的战斗情报；新建或改造后的机关仍未知。|📜 {{0}} returned with firsthand combat reports. New or altered traps remain unknown.
💰 冒险者带走了【{{0}}】的物品；现有金币未被额外扣除。|💰 Adventurers took the contents of {{0}}. Wallet gold unchanged.
🚨 冒险者{{0}}金币箱，剩余 {{1}} 金已失去。摇奖机及 Aldren 仍在；可选择继续、重试本批或重新开始。|🚨 Adventurers {{0}} the gold chest. Lost {{1}}g. Aldren and the machine remain safe. Continue, retry this battle, or start over.
⚠ 摇奖机遭{{0}}波及，当前 {{1}}/{{2}} 耐久！|⚠ Machine Hit by {{0}} · Durability {{1}}/{{2}}!
📜 {{0}} 已实地搜查可疑目标，未找到可带走的战利品，开始撤离。|📜 {{0}} searched the target and found no loot. Withdrawing.
🔎 {{0}} 搜查{{1}}，未发现可带走的宝物。|🔎 {{0}} searched {{1}}. No loot found.
🔨 {{0}}持续破拆后砸坏了一座机械闸门；通路重新开放，下次布防时可重建。|🔨 {{0}} broke through a gate. Route open. Rebuild during the next preparation phase.
重复的零件身份: {{0}}|Duplicate part identity: {{0}}
库存包含未知零件: {{0}}|Unknown stored part: {{0}}
零件重复占有: {{0}}|Part owned twice: {{0}}
携带零件身份冲突: {{0}}|Carried part identity conflict: {{0}}
零件同时存在于地上和其他位置: {{0}}|Part exists on ground and elsewhere: {{0}}
零件存档所有权冲突: {{0}}|Save part ownership conflict: {{0}}
🔧 {{0}} 战前{{1}}{{2}}；所有零件原有损伤保留。|🔧 {{0}}: pre-battle {{1}} {{2}}. Existing part damage preserved.
🧹 收殓【{{0}}】遗骸{{1}}。稀有部件不会进入自由拼装库存。|🧹 Cleared {{0}} wreckage{{1}}. Rare parts are not added to storage.
⚔ Aldren 挥击了【{{0}}】。误伤也会造成损坏{{1}}。|⚔ Aldren struck {{0}}. Friendly fire causes damage too{{1}}.
★ {{0}} 名幸存怪物升级！全属性提升并解锁第 2 技能槽！|★ {{0}} survivors leveled up! Stats increased and a second skill slot unlocked.
魔偶{{0}}，携带的{{1}}重新落在地上。|Golem {{0}}. Carried {{1}} dropped to the ground.
🪽 【{{0}}】翅膀损毁{{1}}{{2}}|🪽 {{0}}: wings destroyed{{1}}{{2}}
，正在坠落；|; falling; 
，失去飞行能力；|; flight lost; 
【{{0}}】头部被打飞！{{1}}|{{0}} lost its head! {{1}}
【{{0}}】断腿倒地！{{1}}。|{{0}} lost its legs! {{1}}.
【{{0}}】躯干损毁{{1}}！|{{0}} body destroyed{{1}}!
📦 携箱冒险者在屋内被击倒，【{{0}}】落回现场，金币并未丢失。|📦 Chest carrier downed inside. {{0}} dropped here; no gold lost.
{{0}}{{1}} 重伤碎卷轴撤退，留下战利品：{{2}}！|{{0}}{{1}} escaped by scroll after severe injuries, leaving {{2}}!
{{0}} 重伤昏迷！若不被圣牧救起，6秒后将卷轴撤退。|{{0}} downed! A cleric can rescue them; otherwise they escape by scroll after 6s.
【{{0}}】失去头部后残余动力耗尽，躯干停止活动。|{{0}} ran out of power after losing its head. Body stopped.
💥 炼金炸弹头{{0}}，周围敌我都可能被炸伤；爆炸核心已消耗。|💥 Bomb Head {{0}}. Blast can hit allies and enemies. Core consumed.
👑先祖金冠发现目标，向附近{{0}}名能看到目标的守军发出集火号令。|👑 Ancestral Crown spotted a target and ordered {{0}} nearby defenders with line of sight to focus fire.
🤖 {{0}}自行使用{{1}}，按玩家预设的{{2}}策略选择目标|🤖 {{0}} uses {{1}} automatically, following {{2}} target priority.
手爬捡尸成功！【{{0}}】装上了【{{1}}】！|Recovery successful! {{0}} crawled over and reattached {{1}}!
无头怪捡起【{{0}}】安回头顶！|Headless golem recovered and fitted {{0}}!
埋伏触发！【{{0}}】从死角暴起突袭 {{1}} ({{2}}暴击+晕)！|Ambush! {{0}} strikes {{1}} from cover ({{2}} critical damage + stun)!
🛡 {{0}}完成护身术，掩护一名视野内的队友。|🛡 {{0}} cast Ward on a visible ally.
🔨 {{0}}用锤具拆掉一格已确认的{{1}}（耗时0.8秒，消耗一次工具耐久）。|🔨 {{0}} disarmed a known {{1}} in 0.8s, spending one tool use.
✨ 法师耗费两点魔力提前铺设岩板，临时封住一格{{0}}；7.5秒后失效。|✨ Mage spent 2 Mana to bridge one {{0}} tile for 7.5s.
✚ {{0}}用掉一份绷带，救起了队友。|✚ {{0}} spent a bandage to revive an ally.
✨ {{0}}完成{{1}}，改变前方地形。|✨ {{0}} cast {{1}}, changing the terrain ahead.
⛺ 第{{0}}小队在看似安全的地点开始休整；药水与魔力均有限，机关仍会照常触发。|⛺ Squad {{0}} rests in an apparently safe spot. Potions and Mana are limited; traps still work.
⛺ 第{{0}}小队血量约{{1}}%，暂缓深入，寻找能站下人的休整地点。|⛺ Squad {{0}} at about {{1}}% HP. Seeking room to rest before advancing.
🛡 {{0}}用掉一枚护符，减轻机关伤害。|🛡 {{0}} spent a charm to reduce trap damage.
🌧 降雨扑灭 {{0}} 处可熄灭的明火；地面仍有短暂积水。|🌧 Rain extinguished {{0}} fires. Temporary pools remain.
💨 {{0}}发现滚石，开始寻找可到达的安全侧路。|💨 {{0}} spotted a boulder and is seeking safe side cover.
⏳ {{0}}准备{{1}}，尚可被打断。|⏳ {{0}} winding up {{1}}. Can still be interrupted.
🚪 {{0}}接到{{1}}命令，需前往门边并持续操作。|🚪 {{0}} ordered to {{1}}. Must reach the gate and work the handle.
⚠ {{0}}发现多处危险地砖，伤重且没有可用拆机工具，决定撤退。|⚠ {{0}} retreats: dangerous floors, severe injuries and no disarming tools.
👀 {{0}}看见危险地砖，开始考虑绕行；无法绕开时仍可能强行穿过。|👀 {{0}} spotted hazardous floor and seeks a detour. May cross if no other route exists.
⚠ {{0}}在危险地面上操作门锁，仍承受地形伤害。|⚠ {{0}} is picking a lock on hazardous ground and still takes floor damage.
📣 第 {{0}} 关第 {{1}} 支冒险小队从{{2}}入场（{{3}}）；队员随后依次进入。|📣 Stage {{0}}, Squad {{1}} enters from {{2}} ({{3}}). Squadmates follow in order.
💨 {{0}} 在拥堵通道撤退受阻，耗尽耐心后撕开应急卷轴并带走【{{1}}】！|💨 {{0}} could not retreat through the crowd and used a scroll, taking {{1}}!
💨 {{0}} 撤退时被拥挤通道困住，使用应急卷轴空手撤离。|💨 {{0}} trapped in a crowded retreat route. Escaped by scroll without loot.
💨 {{0}} 带着【{{1}}】的战利品逃离了！|💨 {{0}} escaped with loot from {{1}}!
💨 {{0}} 放弃突破并从来路撤退。|💨 {{0}} abandoned the advance and withdrew.
💨 被封死退路的 {{0}} 撕碎应急传送卷轴撤离（带走【{{1}}】）！|💨 {{0}} had no retreat route. Used an emergency scroll, taking {{1}}!
💨 被封死退路的 {{0}} 使用仅能逃生的应急卷轴空手撤离！|💨 {{0}} had no retreat route. Used an escape-only scroll without loot!
🚪 {{0}} 打通迷宫直抵寝室！双方展开最终对峙！|🚪 {{0}} reached the bedchamber! Final confrontation!
⚠ 警报！{{0}} 砸毁了 ({{1}},{{2}}) 的【地热发电机】，部分高耗能陷阱已断电！|⚠ {{0}} destroyed the generator at ({{1}},{{2}})! Some traps lost power!
😈 {{0}}试图开启伪装宝箱，遭到宝箱怪咬击！|😈 {{0}} opened a disguised chest and was bitten by a mimic!
⚠ 警报！{{0}} 搜刮了【{{1}}】正携宝逃往正门，快用 SHIFT 拦截！|⚠ {{0}} looted {{1}} and is fleeing to the main gate. Intercept the thief!
📜 {{0}}搜寻许久未能推进，决定返回公会报告。|📜 {{0}} made no progress and is returning to report.
🚧 {{0}}久攻无路（{{1}}），决定尝试从原路撤离。|🚧 {{0}} found no route ({{1}}) and is trying to withdraw.
🔥 火球余波将地上 {{0}} 个堆叠尸体零件烧成焦灰！|🔥 Fireball burned {{0}} dropped parts to ash!
主动 · 16点钝击 · 半径1.3格 · 冷却{{0}}秒|Active · 16 Blunt · Radius 1.3 Tiles · Cooldown {{0}}s
🔨 拆除空宝箱【{{0}}】，回收 1 建材。|🔨 Removed empty {{0}}. Recovered 1 Material.
🏆 第{{0}}关胜利！奖励{{1}}金币、1次免费摇奖与1次随机部件三选一；可采集、劫掠、维修和重新布防，守军战损保留。|🏆 Stage {{0}} cleared! +{{1}}g, 1 free spin and a choice of 3 parts. Gather, raid, repair and prepare. Defender damage persists.
🏆 第 {{0}} 关守卫战完成，获得 +{{1}} 金支援（不含已缴获的钱袋）；可用于摇奖机、商店、机关与修复。|🏆 Stage {{0}} defended! +{{1}}g support, excluding recovered gold bags. Spend on spins, supplies, traps or repairs.
🎉 全部{{0}}关结束！Aldren 与摇奖机仍在；本局金币箱{{1}}，可用金币 {{2}}。|🎉 All {{0}} stages complete! Aldren and the machine survived. Gold chest: {{1}}. Gold remaining: {{2}}.
第 {{0}} 关胜利！进入【拼装与外出行动期】，可领取免费部件三选一、派兵劫掠并准备第 {{1}} 关！|Stage {{0}} cleared! Choose a free part, assemble, send an expedition, and prepare for stage {{1}}.
📜 公会根据上关目击报告调整了 {{0}} 名队员：{{1}}。|📜 The guild adapted {{0}} members from witness reports: {{1}}.
📜 公会根据上关目击报告调整了 {{0}} 名队员：|📜 The guild adapted {{0}} members from witness reports:
进入【{{0}}】迷宫布防！{{1}}|Preparing {{0}}! {{1}}
讨伐队没能走到寝室。地下城仍然坚固，Aldren 也守住了自己的财富；但外出劫掠造成的伤害没有消失（🏴 恶名 {{0}}）。双方都没有找到停战的方法。|The expedition never reached the bedchamber. Aldren kept his home and his gold, but the damage from his raids remained (🏴 Infamy {{0}}). Neither side found a way to end the fight.
Aldren 原以为，魔偶只是用来守家的。后来，它们走进了田野、工坊和城镇，连地下城的电力也照亮了街道。至于他自己，从此再也不必担心有人来砸门了。|Aldren once thought golems were only for guarding his home. Then they went to work in fields, workshops and towns. Even his dungeon's power lit the streets. And nobody came to smash his door again.
拆除 ({{0}},{{1}}) {{2}}，{{3}}。|Removed {{2}} at ({{0}},{{1}}): {{3}}.
🪵 在 ({{0}},{{1}}) 搭建木制路障（-{{2}}建材，40耐久）。|🪵 Barricade built at ({{0}},{{1}}): -{{2}} Materials, 40 HP.
🧱 在 ({{0}},{{1}}) 砌筑石墙（-{{2}}建材 / -{{3}}金，{{4}}耐久）。|🧱 Wall built at ({{0}},{{1}}): -{{2}} Materials / -{{3}}g, {{4}} HP.
🚪 拆除了 ({{0}},{{1}}) 的 {{2}} 组闸门，已收入库存。|🚪 Group {{2}} gate at ({{0}},{{1}}) returned to storage.
🚪 将 ({{0}},{{1}}) 闸门切换为 {{2}} 组控制。|🚪 Gate at ({{0}},{{1}}) assigned to group {{2}}.
🚪 在 ({{0}},{{1}}) 布置了【{{2}} 组机械闸门】，按 E 切换开关！|🚪 Group {{2}} gate placed at ({{0}},{{1}}). Press E to toggle.
🧹 已将 ({{0}},{{1}}) 还原为普通石板。|🧹 Plain floor restored at ({{0}},{{1}}).
🕯 拆除了 ({{0}},{{1}}) 的增幅火炬柱，已收入库存。|🕯 Torch at ({{0}},{{1}}) returned to storage.
🕯 在 ({{0}},{{1}}) 立起了【增幅火炬柱】！|🕯 Empowering Torch built at ({{0}},{{1}})!
🏛 在 ({{0}},{{1}}) 铺设了【{{2}}】！|🏛 {{2}} placed at ({{0}},{{1}})!
💰 已将【{{0}}】搬迁至 ({{1}},{{2}})！|💰 {{0}} moved to ({{1}},{{2}})!
⚙ 地热发电机已回收（当前总供电 {{0}}⚡）。|⚙ Generator recovered. Total power {{0}}⚡.
⚙ 在 ({{0}},{{1}}) 架设了【地热发电机】(+{{2}}⚡，-{{3}}金)，当前总供电 {{4}}⚡！|⚙ Generator at ({{0}},{{1}}): +{{2}}⚡, -{{3}}g. Total power {{4}}⚡!
💥 魔导反射镜被{{0}}击碎，反射路线随之消失。|💥 {{0}} shattered the mirror. Reflection path lost.
🪜 拆除了 ({{0}},{{1}}) 的阶梯坡道，已收入库存。|🪜 Ramp at ({{0}},{{1}}) returned to storage.
🪜 已将 ({{0}},{{1}}) 阶梯调整为【{{2}}】（顺坡加速滚石 / 逆坡减缓勇者）。|🪜 Ramp at ({{0}},{{1}}) set to {{2}}. Downhill speeds boulders; uphill slows adventurers.
🪜 在 ({{0}},{{1}}) 修筑了【→下坡 阶梯坡道】(-{{2}}金)！可配合滚石触发顺坡狂碾！|🪜 Downhill ramp built at ({{0}},{{1}}) for {{2}}g. Accelerates boulders.
⛏ 耗资 {{0}} 金炸通岩壁，成功扩建【{{1}}】！|⛏ Spent {{0}}g to excavate {{1}}!
🔧 按已学设计图自行建造【{{0}} · {{1}}】(-{{2}}金)，部署于【{{3}}】。|🔧 Built {{0}} · {{1}} for {{2}}g at {{3}}.
🔧 支付{{0}}金维修被拆坏的【{{1}}】；恢复供电后可自动循环发动。|🔧 Repaired {{1}} for {{0}}g. Auto-cycle resumes with power.
🔧 拆除了【{{0}}】，{{1}}。|🔧 Removed {{0}}: {{1}}.
🪑 {{0}}正前往【{{1}}】，坐下后面向{{2}}。|🪑 {{0}} going to {{1}}, facing {{2}} when seated.
📯 Aldren 发出现场号令：{{0}}只听见号角的魔偶沿道路奔向指定防守点。|📯 Aldren rallied {{0}} nearby golems. They follow routes to the new defensive point.
🛡 指定【{{0}}】护卫 Aldren；会沿路到岗并主动拦截附近威胁。|🛡 {{0}} assigned to guard Aldren. Follows a route to post and intercepts nearby threats.
📦 已丢弃所选零件，载重 {{0}}/{{1}}|📦 Selected Part Dropped · Load {{0}}/{{1}}
📦 魔偶抵达储藏室，归还 {{0}} 件携带物。|📦 Golem reached Storage and returned {{0}} items.
公会{{0}}捡起并装备了{{1}}，继续攻略！|Guild {{0}} recovered and equipped {{1}}, then continued!
🔧 已指派{{0}}靠近地面{{1}}并执行耗时换装；装配期会暴露于敌人攻击。|🔧 {{0}} ordered to refit with dropped {{1}}. Takes time and leaves the golem exposed.
🔧 魔偶完成战场换{{0}}；旧零件原编号、残余 HP 落地，新零件即时生效。|🔧 Battlefield {{0}} refit complete. Old part dropped with remaining HP; new part active.
👑 【先祖黄金共鸣!!】三金部件齐聚并返还 +{{0}}金/刷新闸门冷却！|👑 Ancestral Gilded Resonance! Three gilded parts: +{{0}}g and gate cooldown reset!
🌟 【黄金组件】摇出 {{0}} 件先祖黄金部件：【{{1}}】+【{{2}}】+【{{3}}】！|🌟 {{0}} Gilded Parts Won: {{1}} + {{2}} + {{3}}!
⚙ 【纯机械同调】摇奖机 缝合出全机械魔偶，回收 +{{0}} 金币机械零件！|⚙ Clockwork Assembly! Mechanical golem created; +{{0}}g scrap bonus.
✨ 【生物魔导同调】摇奖机 缝合出全有机魔偶，炼成 +{{0}} 金币触媒余烬！|✨ Arcane Assembly! Organic golem created; +{{0}}g ember bonus.
🎰 摇奖炼成：【{{0}}】+【{{1}}】+【{{2}}】（待命 {{3}} 组）！|🎰 Assembled {{0}} + {{1}} + {{2}} ({{3}} in reserve)!
🎰 批量 {{0}} 连抽完成（耗费 {{1}} 金{{2}}）：获 {{3}} 只魔偶（含 {{4}} 只含金组件{{5}}，共附赠 +{{6}}金币）！|🎰 {{0}} spins complete ({{1}}g{{2}}): {{3}} golems, {{4}} with gilded parts{{5}}, bonus +{{6}}g!
+{{0}}免费|+{{0}} Free
，👑 {{0}} 次 黄金共鸣!|, 👑 {{0}} Gilded Resonances!
♻️ 五折卖出【{{0}}+{{1}}】，回收 +{{2}} 金币。|♻️ Sold {{0}} + {{1}} at half price for +{{2}}g.
♻️ 五折一键清仓卖出 {{0}} 只不留魔偶，回收 +{{1}} 金币（保留 {{2}} 只）。|♻️ Sold {{0}} unlocked golems at half price for +{{1}}g. Kept {{2}}.
♻️ 已将一套闲置 拼装零件还原为 {{0}} 金币。|♻️ Sold an unused set of parts for {{0}}g.
📌 已在【{{0}}】部署【{{1}}+{{2}}+{{3}}】{{4}}|📌 Deployed {{1}} + {{2}} + {{3}} at {{0}}{{4}}
🚶 【{{0}}】从寝室出发，主动行军前往【{{1}} ({{2}},{{3}})】驻防！|🚶 {{0}} leaves the bedchamber for {{1}} ({{2}},{{3}})!
🔮 警告：第 {{0}} 关备战期，一名公会魔法探子正在屋外窥探防线！可点击【⚔ 拦截探子】击杀他，或放走他后调整布防诱敌。|🔮 Stage {{0}}: a magic scout is inspecting your defenses. Intercept the scout, or let it leave and change your layout.
⚔ 已派遣 {{0}} 只魔偶前往拦截屋外探子！|⚔ {{0}} Golems Sent to Intercept the Scout!
🔮 魔法探子已逃脱！他误以为【{{0}}】防线最薄弱。现在重新调防，开战即可诱敌入瓮！|🔮 Scout escaped, reporting {{0}} as weakest. Reposition to exploit that outdated intel.
🎭 欺骗成功！敌军误信过期情报，主力正压向你新设防的【{{0}}】！|🎭 Decoy worked! Enemy main force attacks your newly reinforced {{0}}!
🔮 敌军根据探子情报，集中主力进攻你最薄弱的【{{0}}】！|🔮 Enemy main force targets {{0}}, following the scout's report!
🎁 关间部件三选一：已将【{{0}}】（{{1}}）加入库存！|🎁 Stage reward: {{0}} ({{1}}) added to storage!
⚔ 第{{0}}关公会小队开始突入宅邸（{{1}}）！|⚔ Stage {{0}}: guild squads enter the estate ({{1}})!
⚙ {{0}}号联控拨杆切到{{1}}档，机械原位切换（实物不复位）|⚙ Switch {{0}} set to {{1}}. Mechanisms toggle in place; objects do not reset.
{{0}}金+10建材|{{0}}g + 10 Materials
已连成 {{0}} 格 · 可继续点拐点，右键确认|{{0}} Tiles Connected · Add Turns or Right-click to Confirm
游戏运行异常，已保护性暂停：{{0}}（可按 F12 查看控制台）|Game paused after an error: {{0}} (F12 for console details)
🦇 从南部蝠巢领取了【蝠翼组件】×1，已入拼装台。|🦇 Bat Wings ×1 claimed from the South Bat Roost. Added to storage.
🔓 解锁新陷阱：【⚡高压电陷阱】（敌我不分皆昏迷）！|🔓 Shock Floor Unlocked! Can paralyze allies too.
🦇 地下岩穴中的蝠巢侧室被发现！点击蝠巢前的漂浮蝠翼即可领取。|🦇 Bat Roost found! Click the floating wings to claim them.
📖 东翼岩窟古工坊：发现【武技书·铁壁硬化】×1，已入战利品背包。符合条件的魔偶可学习，每7秒展开7点护盾。|📖 East Workshop: Iron Guard ×1 added to Loot. Eligible golems can learn it to gain a 7-point shield every 7 seconds.
宅邸大门 {{0}}/{{1}} · 上锁|Estate Gate {{0}}/{{1}} · Locked
宅邸大门 {{0}}/{{1}} · 已被撬开|Estate Gate {{0}}/{{1}} · Picked Open
宅邸大门 {{0}}/{{1}} · 已破坏|Estate Gate {{0}}/{{1}} · Broken
宅邸大门 {{0}}/{{1}} · 开启|Estate Gate {{0}}/{{1}} · Open
承重充足 · {{0}} / {{1}}|Ample Support · {{0}} / {{1}}
承重平衡 · {{0}} / {{1}}|Balanced Load · {{0}} / {{1}}
超载 · 负重{{0}} / 承重{{1}}|Overloaded · Load {{0}} / Support {{1}}
开场{{0}}盾|Starting Shield {{0}}
开场{{0}}盾 · {{1}}|Starting Shield {{0}} · {{1}}
{{0}}HP · 攻{{1}} · 开场{{2}}盾|{{0}} HP · Attack {{1}} · Starting Shield {{2}}
{{0}}HP · 攻{{1}} · 开场{{2}}盾 · 工坊回馈|{{0}} HP · Attack {{1}} · Starting Shield {{2}} · Workshop Bonus
攻速 +{{0}}%|Attack Speed +{{0}}%
安装滑轨|Install Rail
安装滑轨 · {{0}} · -1电力|Install Rail · {{0}} · -1 Power
搬回／装填石球(8金)|Retrieve Boulder (8g)
搬回／装填石球(12金)|Reload Boulder (12g)
搬回／装填石球(免费)|Retrieve / Reload Boulder (Free)
修复坑底尖刺({{0}}金)|Repair Pit Spikes ({{0}}g)
修复全部陷阱({{0}}金)|Repair All Traps ({{0}}g)
治疗({{0}}金)|Heal ({{0}}g)
🔧 维修损坏机关({{0}}金)|🔧 Repair Mechanism ({{0}}g)
放水中|Water Flowing
已修复|Repaired
水龙头开关|Toggle Water Tap
修复水龙头|Repair Water Tap
拆除水龙头|Remove Water Tap
冒险者生命|Adventurer HP
守军 {{0}}人|Defenders {{0}}
⚔ 寝室前的反杀|⚔ Victory at the Bedchamber
🚪 还是关门清净|🚪 Peace Behind Closed Doors
讨伐队连寝室的门都没摸到，就被机关和魔偶弹了回去。地下城是守住了，可抢过商队结下的梁子还在（🏴 恶名 {{0}}），双方谁也没打算先退一步。|The expedition never reached the bedchamber, driven back by traps and golems. The dungeon is safe, but the feud over the caravan raids remains (🏴 Infamy {{0}}). Neither side is ready to back down.
⚙ 先祖黄金共鸣 (总279HP·攻26·开场45盾)：重装近战守卫，仍怕断腿与远程风筝！|⚙ Ancestral Gilded Resonance: 279 HP, 26 Attack, 45 starting Shield. Heavy melee guard; vulnerable to broken legs and kiting.
{{0}}只 · 建材 {{1}} · {{2}}–{{3}}金 · 宝石 {{4}}%（1–3颗，{{5}}金/颗）|Golems: {{0}} · Materials {{1}} · {{2}}–{{3}}g · Gems {{4}}% (1–3, {{5}}g each)
{{0}}只 · 建材 {{1}} · {{2}}金 · 宝石 {{3}}%（1–3颗，{{4}}金/颗）|Golems: {{0}} · Materials {{1}} · {{2}}g · Gems {{3}}% (1–3, {{4}}g each)
{{0}}只 · 建材 {{1}} · {{2}}–{{3}}金|Golems: {{0}} · Materials {{1}} · {{2}}–{{3}}g
{{0}}只 · 建材 {{1}} · {{2}}金|Golems: {{0}} · Materials {{1}} · {{2}}g
恶名 +{{0}} · 敌军将追击 Aldren|Infamy +{{0}} · Enemies will hunt Aldren
后来，魔偶们在外面的世界找到了自己的用处。地下城也终于恢复了往日的安宁，Aldren 过上了他一直向往的生活。|Before long, the golems made themselves useful out in the world. The dungeon grew quiet again, and Aldren finally got the peaceful life he wanted.
多年以后，为了纪念 Aldren 给人们生活带来的改变，城镇居民在广场上为他立了一座雕像。|Years later, the townspeople put up a statue of Aldren in the square to thank him for all he had done for the town.
大门已关闭，请先打开大门|The gate is closed. Open it first.
准备迎敌|Prepare for Battle
部署魔偶，布置陷阱。准备就绪后，点击「迎敌」开始战斗。|Deploy your golems and set up your traps. When you’re ready, click Start Battle.
每关结束后，可派遣魔偶采集资源或外出劫掠。采集获得建材和金币，不增加恶名；劫掠可能获得更多金币，但会提高 Aldren 的恶名，使后续敌人更强、守卫战更难。|After each stage, send your golems to gather resources or raid. Gathering earns materials and gold without increasing Infamy. Raiding may earn more gold, but raises Aldren's Infamy, making future enemies stronger and battles harder.
点击「敌方目标」，查看冒险者关注的目标，再调整布防。|Click Enemy Targets to see what adventurers are after, then adjust your defenses.
📡 探子已带回正门情报。|📡 The scout has reported on the main gate.
⚔ 探子已拦截。|⚔ Scout intercepted.
🔮 公会魔法探子正在屋外侦察。可定位探子，并查看敌方目标调整布防。|🔮 A guild scout is surveying the estate. Locate her and inspect Enemy Targets to adjust your defenses.
🔮 探子已带回正门情报。|🔮 The scout has reported on the main gate.
🔮 探子出现：{{0}}|🔮 Scout spotted: {{0}}
🔮 探子报告【{{0}}】防线较弱。|🔮 Scout reports light defenses at {{0}}.
🔮 探子报告【{{0}}】有防备，敌军维持分路进攻。|🔮 Scout reports defenses at {{0}}; squads will remain split.
📡 探子报告：{{0}}较弱，敌军将集中进攻。|📡 Scout reports light defenses at {{0}}; enemies will concentrate there.
📡 探子报告：{{0}}有防备，敌军分路进攻。|📡 Scout reports defenses at {{0}}; enemies will split up.
📡 探子已回去报告|📡 Scout reported back.
⚔ 探子已被拦截|⚔ Scout intercepted.
探子已回去报告|Scout reported back.
探子已被拦截|Scout intercepted.
🔮 敌军根据探子情报，集中主力进攻探子报告较弱的【{{0}}】！|🔮 Enemy main force targets {{0}}, following the scout's report!
领取部件|Claim Part
负重|Weight
恶名不变|No Infamy
取消选择|Deselect
⛏ 派出魔偶采集|⛏ Send Golems to Gather
⛏ 派出 {{0}} 只采集|⛏ Send {{0}} to Gather
⚔ {{0}}只出征 · {{1}}|⚔ Send {{0}} · {{1}}
1–3颗 · {{0}}金/颗|1–3 gems · {{0}}g each
敌军将追击 Aldren|Enemies will hunt Aldren
远程命中伤害+10%。|Ranged hit damage +10%.
主动双向重力射线，无需对视、不伤友军。敌人浮空5秒，击退×1.5，免疫滚石碾压，可撞墙或撞敌。射程20格（镜射28格），冷却8秒，解除后免疫5秒。|Active twin gravity beams need no eye contact and spare allies. Enemies float for 5s (×1.5 knockback, immune to boulder crush, and take damage when slammed into walls or allies). Range 20 tiles (28 via mirrors); 8s cooldown, 5s immunity afterward.
近战命中恢复躯干生命；装翼可掠袭。|Melee hits restore body HP. Wings enable swooping attacks.
总生命低于60%时，近战伤害和攻速+10%。|Below 60% total HP, melee damage and attack speed +10%.
正面4格尖啸：钝伤、击退、震开举盾，打断施法与救援。冷却5.5秒。|Frontal 4-tile screech: blunt damage, knockback, breaks guard stance and interrupts casting and rescue. 5.5s cooldown.
躯干与腿部攻速+15%；黄金三件套激活共鸣。|Body and leg attack speed +15%. Three gilded parts activate resonance.
7格持续龙焰，路径留火3秒，每秒3点火伤，可伤友军（喷火者除外）。|Sustained dragonfire, 7-tile range. Leaves fire for 3s, dealing 3 fire damage per second to all except the caster.
双斧横扫并击退多个敌人，适合重型武技；超载可扑倒，重躯会压垮弹簧或蛛足。|Sweeps and knocks back multiple enemies. Supports heavy techniques; overload enables a topple, and heavy bodies crush springs or spider legs.
锁链抓敌入笼，持续压伤，未获救则击倒。|Chains capture and crush enemies until rescued or downed.
停稳后三连射；石翼减免40%正面非火焰投射伤害（最多3次），展开时停火。骤冷骤热可使岩壳开裂。|Stops for three-shot bursts. Stone wings reduce up to 3 frontal non-fire projectile hits by 40%, but prevent firing. Thermal shock cracks the shell.
近战击退；躯干每秒恢复1.5%生命上限。|Melee knockback; body regenerates 1.5% max HP per second.
投胶减速（5伤），飞刀（7穿刺），均为8格射程、独立冷却；黏胶可燃。|Slowing glue (5 damage) and knives (7 pierce), both 8-tile range with separate cooldowns. Glue is flammable.
双骨爪快速近战，抵抗穿刺，怕钝击与火。|Fast twin-claw melee. Resists piercing; weak to blunt and fire.
自带羽翼，前爪斩击；主动振翼吹退前方敌人（无伤害）。|Built-in wings and claw attacks. Active Wing Gust pushes enemies without damage.
自带龙翼；近战命中后近地1格放热3秒，每秒2火伤，可引燃黏胶。|Built-in dragon wings. Melee hits release ground-level heat within 1 tile for 3s, dealing 2 fire damage per second and igniting glue.
躯干钝击减伤23%；腿部每秒恢复1.5%生命上限。寒冷抗性-50%。|Body takes 23% less blunt damage. Legs regenerate 1.5% max HP per second. Frost resistance -50%.
轻中躯干免疫地刺，重躯或腿部冻结时失效。搭配史莱姆可弹跳扑击；不免疫电击。|Light or medium bodies grant spike immunity, lost with heavy bodies or frozen legs. Slime bodies gain a pounce; no shock immunity.
轻中躯干可主动侧移最多1.5格，保持攻击朝向；重躯不可侧移。|Light or medium bodies can sidestep up to 1.5 tiles while keeping aim. Heavy bodies cannot.
高雷抗、低导电；轻中躯干可蓄力冲撞，墙体与正面架盾可阻挡。|High shock resistance, low conductivity. Light or medium bodies can charge; walls and frontal braced shields stop it.
可重装冲锋践踏，自动反踢身后敌人；驻守时抗击退50%。|Heavy trample charge and automatic rear kicks. Holding position grants 50% knockback resistance.
免疫腿部冻结；移动或近战留下3分钟冰面，增加敌人被击退、吹风时的滑行距离。|Legs cannot freeze. Movement and melee leave ice for 3 minutes, increasing enemy sliding from knockback and gusts.
每6秒为所有攻击附电3秒；带电踩水会使连通水域导电，不分敌我。|Every 6s, all attacks gain lightning for 3s. Charged steps electrify connected water, affecting both sides.
飞行时俯冲爪击；无需翅膀也可定向跃击并推开敌人。|Diving claw attack while flying. Directed Leap works without wings and pushes enemies away.
载重上限3.2（躯干＋腿）；越轻飞得越快。重躯无法起飞。|Load limit 3.2 (body + legs). Lighter builds fly faster. Heavy bodies cannot take off.
载重上限4.7（躯干＋腿），重载飞行较慢；铁处女可俯冲抓捕。|Load limit 4.7 (body + legs). Heavy loads fly slower. Iron Maiden gains a capture dive.
双向重力射线使敌人浮空5秒，可被活塞弹飞，免疫滚石碾压。射程20格（镜射28格），冷却8秒。|Twin gravity beams float enemies for 5s. Pistons can launch them; rolling boulders cannot crush them. Range 20 tiles (28 via mirrors); 8s cooldown.
主动双向重力射线，无需对视、不伤友军。浮空5秒，击退×1.5，高速碰撞可造成伤害，免疫滚石碾压。直射20格／镜射28格，冷却8秒，解除后免疫5秒。|Active twin gravity beams need no eye contact and spare allies. Enemies float for 5s (×1.5 knockback, take damage from high-speed collisions, immune to boulder crush). Range 20 tiles (28 via mirrors); 8s cooldown, 5s immunity afterward.
7格持续龙焰，周围目标承受60%吐息伤害。路径留火3秒，每秒3火伤，可伤友军（喷火者除外）。|Sustained dragonfire, 7-tile range, 60% breath damage to nearby targets. Leaves fire for 3s, dealing 3 fire damage per second to all except the caster.
释放双向重力射线，使敌人失重浮空。可通过魔导镜反射。|Fires gravity beams in both directions, making enemies float. Can reflect off arcane mirrors.
双向重力射线使敌人浮空5秒，更易被击飞，可镜面反射。冷却8秒。|Twin gravity beams float enemies for 5s, making them easier to launch. Can reflect off mirrors. 8s cooldown.
碰敌、3秒到期或耐久归零爆炸。3格内中心50火伤，向外衰减，友伤减半。|Explodes on contact, after 3s, or at 0 HP. Deals 50 fire damage at the center, falling off over 3 tiles; half damage to allies.
尖啸击退前方敌人，震开举盾并打断施法与救援。|Screech knocks back enemies ahead, breaks guard stance and interrupts casting and rescue.
尖啸造成钝伤和击退，震开举盾并打断施法与救援。冷却5.5秒。|Screech deals blunt damage and knockback, breaks guard stance and interrupts casting and rescue. 5.5s cooldown.
与敌人对视可使其石化，石化期间受到的伤害减半。|Eye contact petrifies enemies, halving damage taken while petrified.
对视后群体石化10秒。|Eye contact petrifies multiple enemies for 10s.
持续喷吐龙焰，留下燃烧路径，可伤友军。|Breathes sustained dragonfire, leaving a burning trail that can harm allies.
持续范围龙焰，路径留火3秒，可伤友军（喷火者除外）。|Sustained area dragonfire leaves fire for 3s, harming allies except the caster.
远程投胶减速、投掷飞刀，黏胶可燃。|Throws slowing glue and knives at range. Glue is flammable.
自带龙翼，近战命中后释放热浪，可引燃黏胶。|Built-in dragon wings. Melee hits release heat that can ignite glue.
自带龙翼，近战命中后释放热浪，持续火伤并引燃黏胶。|Built-in dragon wings. Melee hits release heat that deals fire damage over time and ignites glue.
轻中躯干可侧移并保持攻击朝向；重躯不可侧移。|Light or medium bodies can sidestep while keeping aim. Heavy bodies cannot.
轻中躯干可侧移并保持攻击朝向。|Light or medium bodies can sidestep while keeping aim.
飞行俯冲爪击；无需翅膀也能跃击并推开敌人。|Diving claw attack while flying; leap and push enemies even without wings.
双向射线使敌人失重，可镜面反射，无需对视。持续5秒，冷却8秒；落地后短暂免疫。|Twin beams make enemies weightless and can reflect off mirrors. No eye contact needed. Lasts 5s, 8s cooldown; brief immunity after landing.
对视后石化敌人，伤害减半，可由队友解救。解除后短暂免疫。|Eye contact petrifies enemies, halving damage taken. Allies can rescue them; brief immunity after release.
扇形声波击退敌人、震开举盾并打断施法与救援。|Cone-shaped screech knocks back enemies, breaks guard stance and interrupts casting and rescue.
释放双向重力射线，使敌人失重浮空。|Fires gravity beams in both directions, making enemies float.
双向重力射线使敌人浮空5秒，更易被击飞。冷却8秒。|Twin gravity beams float enemies for 5s, making them easier to launch. 8s cooldown.
双向射线使敌人失重，无需对视。持续5秒，冷却8秒；落地后短暂免疫。|Twin beams make enemies weightless. No eye contact needed. Lasts 5s, 8s cooldown; brief immunity after landing.
射程{{0}}格；蓄力{{1}}秒，冷却{{2}}秒；可被遮挡、打断。{{3}}|Range {{0}} tiles; wind-up {{1}}s; cooldown {{2}}s. Can be blocked or interrupted. {{3}}
秒；可被遮挡、打断。|s; can be blocked or interrupted.
对前后方释放重力魔法，使敌人失重浮空。|Casts gravity magic forward and backward, making enemies float.
前后方敌人浮空5秒，更易被击飞。冷却8秒。|Floats enemies in front and behind for 5s, making them easier to launch. 8s cooldown.
使前后方敌人失重，无需对视。持续5秒，冷却8秒；落地后短暂免疫。|Makes enemies in front and behind weightless without eye contact. Lasts 5s, 8s cooldown; brief immunity after landing.
前后群控 · 失重|Front and rear crowd control · Weightlessness
远程命中伤害+10%。|Ranged hit damage +10%.
分离滚动爆炸，仅消耗头部；头部被毁或引燃时原地自爆。可误伤友军。|Release to roll and explode, consuming only the head. Explodes in place if destroyed or ignited. Can damage allies.
对视使目标石化，期间受到的伤害减半。可误伤友军。|Eye contact petrifies targets, halving damage taken while petrified. Can affect allies.
双斧横扫并击退多个敌人，适合重型武技。|Sweeps and knocks back multiple enemies. Suitable for heavy combat techniques.
停稳后三连射；可展开石翼抵挡正面非火焰投射物，期间停火。骤冷骤热可使岩壳开裂。|Fires three-shot bursts while stationary. Stone wings block frontal non-fire projectiles but prevent firing. Thermal shock can crack the shell.
近战击退敌人，躯干缓慢再生。|Melee attacks knock enemies back. Body slowly regenerates.
自带羽翼，前爪斩击；振翼可吹退敌人。|Built-in wings and claw attacks. Wing Gust pushes enemies back.
缓冲躯干受到的钝击，腿部缓慢再生，怕寒冷。|Cushions blunt damage to the body. Legs slowly regenerate but are weak to cold.
轻中躯干免疫地刺，冻腿时失效；搭配史莱姆可弹跳扑击。|Light or medium bodies grant spike immunity unless the legs freeze. Slime bodies gain a leaping attack.
耐电；轻中躯干可蓄力冲撞，墙壁和架盾可阻挡。|Resists electricity. Light or medium bodies can charge; walls and braced shields stop the charge.
腿部免疫冻结，移动和近战留下冰面，使被击退的敌人滑得更远。|Legs cannot freeze. Movement and melee leave ice, making knocked-back enemies slide farther.
周期性为攻击附电；带电踩水每秒4点基础电伤，5格内衰减，可电解积水，敌我不分。|Periodically imbues attacks with shock. Standing in water while charged deals 4 base shock damage/s (falling off over 5 tiles), triggers electrolysis, and can harm allies.
周期放电并为攻击附电；无黄金躯体供电时，放电强度、频率及麻痹时长降低。腿部免疫电伤。|Periodically discharges and imbues attacks. Without a gilded body, shock power, frequency and paralysis duration are reduced. Legs are shock-immune.
躯干与腿部攻速+15%。|Body and leg attack rate +15%.
重拳攻击；金盾格挡55%正面非火焰投射物伤害，最多3次。|Heavy punches; gold shield blocks 55% of frontal non-fire projectile damage, up to 3 hits.
持续喷吐龙焰，留火3秒，可伤友军。|Sustained dragonfire leaves flames for 3s and can harm allies.
自带龙翼，近战命中释放热浪，可引燃黏胶。|Built-in dragon wings; melee hits release heat that can ignite glue.
飞行俯冲爪击；无翼也可跃击推敌。|Flying claw dive; leap and push enemies even without wings.飞行俯冲爪击；无翼也可跃击推敌。劫掠专属：剩余升力足够时抓住守军升空抛落，抓取期间停止其他攻击。|Flying claw dive; leap and push enemies even without wings. Raid only: with spare lift, carry a defender aloft and drop them; other attacks stop during the grab.

自带羽翼，前爪斩击；振翼击退敌人。|Built-in wings and claw slashes; wing gust knocks enemies back.
双骨爪快速近战。|Fast melee attacks with twin bone claws.
横扫前方多个敌人并击退。|Sweeps and knocks back multiple enemies ahead.
躯干钝伤-23%；腿部每秒恢复1.5%最大生命。|Body blunt damage taken -23%; legs regenerate 1.5% max HP/s.
轻中躯干可侧移并保持攻击朝向。|Light or medium bodies can sidestep while keeping aim.
轻中躯干可蓄力冲撞。|Light or medium bodies can charge.
超载时容易断腿。|Legs are prone to breaking when overloaded.
适合轻型魔偶，超重无法起飞。|Suitable for light golems; overloaded builds cannot fly.
适合重型魔偶，铁处女可俯冲抓捕。|Suitable for heavy golems; Iron Maiden gains a capture dive.
周期性为攻击附电。腿部免疫电伤，但会向躯干传导电流，可能伤及自身。|Periodically imbues attacks with shock. Legs are shock-immune but conduct electricity to the body, potentially damaging the golem.
龙焰留火3秒，可伤友军；头部免疫火伤，其他部件仍可能受蒸汽或爆炸火伤。|Dragonfire burns for 3s and can harm allies. Head is fire-immune; other parts may take steam or blast fire damage.
自带龙翼；近战命中释放热浪，持续火伤并引燃黏胶。躯干免疫火伤。|Built-in wings. Melee hits release heat, dealing fire damage over time and igniting glue. Body is fire-immune.
飞行俯冲爪击；无翼也能跃击推敌。腿部免疫火伤。|Flying claw dive; can leap and push enemies without wings. Legs are fire-immune.
持续喷吐龙焰，留下燃烧路径，可伤友军。头部免疫火伤。|Sustained dragonfire leaves a burning trail and can harm allies. Head is fire-immune.
自带龙翼，近战命中后释放热浪，可引燃黏胶。躯干免疫火伤。|Built-in wings; melee hits release heat and ignite glue. Body is fire-immune.
飞行时俯冲爪击；无需翅膀也可定向跃击并推开敌人。腿部免疫火伤。|Diving claw attack while flying; directed leap works without wings and pushes enemies. Legs are fire-immune.
周期性攻击附电；带电踩水：基础4电伤/秒，5格内衰减，敌我不分。腿免疫电伤，但90%电流传向躯干；密闭积水电解可产生爆炸气体。|Periodic shock attacks. Charged in water: 4 base shock damage/s, falloff over 5 tiles, friendly fire. Legs take no shock damage but conduct 90% to the body. Electrolysis can create explosive gas in sealed rooms.
重拳攻击；金盾减免55%正面非火焰投射物伤害，最多3次；躯干免疫电伤。|Heavy punches; gold shield blocks 55% of frontal non-fire projectile damage, up to 3 hits. Body is immune to shock damage.
重拳；金盾减免正面非火焰投射物55%伤害，最多3次。躯干免疫电伤，不免疫火焰、蒸汽或爆炸。|Heavy punches; gold shield reduces frontal non-fire projectile damage by 55%, up to 3 hits. The body is immune to shock damage, but not fire, steam or blasts.
持续范围龙焰留火3秒，直接龙焰不伤喷火者；引燃电解气体或产生的蒸汽仍可伤及自身。|Sustained dragonfire leaves flames for 3s. The caster is immune to its own direct dragonfire, but not gas explosions or steam it creates.
损毁原因：带电积水|Destroyed by: Electrified Water
损毁原因：电陷阱|Destroyed by: Shock Trap
损毁原因：坑底电流|Destroyed by: Electrified Pit
损毁原因：电解气体爆炸|Destroyed by: Electrolysis Blast
损毁原因：高温蒸汽|Destroyed by: Hot Steam
轻中躯干可蓄力冲撞。|Light or medium bodies can charge.
对视后群体石化10秒，可误伤友军。|Eye contact petrifies multiple targets for 10s, including allies.
重量|Weight
载重上限|Load Limit
· 重量 {{0}} · 射程 {{1}}|· Weight {{0}} · Range {{1}}
· 载重上限 {{0}}|· Load Limit {{0}}
超载 · 重量{{0}} / 承重{{1}}|Overloaded · Weight {{0}} / Load Capacity {{1}}
翅膀载重超限（载重{{0}} / 载重上限{{1}}），无法飞到球顶|Wing load exceeds limit (Load {{0}} / Load Limit {{1}}); cannot reach boulder top
躯干重量超过腿部承重，速度和稳定性下降。|Body weight exceeds leg load capacity, reducing speed and stability.
由腿部速度和躯干重量共同决定。|Determined by leg speed and body weight.
翅膀载重上限足以承载躯干、腿和携带物时才能升空。|Wings can take off only when the body, legs and cargo are within the load limit.
当前躯干、腿和携带物总载重超过翼部载重上限；先卸货减重。|Total body, leg and cargo load exceeds the wing load limit. Unload cargo first.
⚠ 携带物超出载重上限，丢弃零件或先去储藏室|⚠ Cargo exceeds load limit. Drop parts or return to Storage.
载重上限取决于腿、躯干和翅膀；在魔偶指挥面板打开「携带物」，逐件选择丢弃；进储藏室入库|Cargo load limit depends on legs, body and wings. Drop items under Cargo or enter Storage to unload.
躯干超载|Body Overloaded
{{0}} · 重量 {{1}}{{2}}|{{0}} · Weight {{1}}{{2}}
承重充足 · 重量{{0}} / 承重{{1}}|Spare Capacity · Weight {{0}} / Load Capacity {{1}}
承重平衡 · 重量{{0}} / 承重{{1}}|Balanced Load · Weight {{0}} / Load Capacity {{1}}
探子|Scout
回城中|Returning to Town
查看下一波的来袭入口、攻击对象和抢夺目标|Show the next wave's entry points, attack targets and loot objectives
下一波进攻预览|Next Wave Preview
蓝色箭头：从这里来袭|Blue arrows: enemy arrivals
红色标记：攻击或破坏|Red marks: attack or break
金色标记：抢夺目标|Gold marks: loot objectives
入口按当前情报分配，入场后会调整目标。|Entries follow current intel. Targets may change after arrival.
红色标记：讨伐目标|Red: hunt targets
金色标记：搜寻或抢夺|Gold: search or loot
灰色：守卫情报；虚线：尚未上报。目标会随情报调整。|Gray: guard sightings. Dashed: not reported. Targets change with intel.
搜寻：Aldren|Search: Aldren
发现：守卫魔偶|Sighted: Guard Golem
抢夺：财宝|Loot: Treasure
搜寻：宝库|Search: Vault
尚未上报|Unreported
攻击：Aldren|Attack: Aldren
攻击：守卫魔偶|Attack: Guard Golem
抢夺：宝箱|Loot: Chest
抢夺：摇奖机|Seize: Slot Machine
攻破：大门|Breach: Front Door
破坏：石墙|Break: Stone Wall
破坏：家具|Break: Furniture
攻击目标|Attack Target
来袭：{{0}} · {{1}}人|Incoming: {{0}} · {{1}} enemies
主力来袭：{{0}} · {{1}}人|Main Force: {{0}} · {{1}} enemies
道路封闭 · 空手回城|Route Sealed · Returning Without Intel
⚔ 探子已被打回城。|⚔ Scout Driven Off.
敌军已根据探子情报调整部分防御装备。|Some adventurers adjusted their defensive gear using the scout report.
⚔ 探子已被打回城。敌军分路进攻。|⚔ Scout Driven Off. Enemies Will Split Their Attack.
⚔ 探子被打回城！获得 +15 金币，敌军失去最新情报，将分散进攻各入口。|⚔ Scout Driven Off! +15g. Enemies Lose Fresh Intel and Split Their Attack.
⚔ 探子被打回城！获得 +15 金币。敌军没有新情报，仍从正门进入。|⚔ Scout driven off! +15 gold. Without a new report, the enemies will still enter at the main gate.
🔮 探子已带回正门情报，敌军仍从正门进入。|🔮 The scout reported on the main gate. The enemies will still enter there.
🔮 探子 {{0}}/{{1}} HP · 侦察 {{2}}%|🔮 Scout {{0}}/{{1}} HP · Scanning {{2}}%
🔮 探子 {{0}}/{{1}}|🔮 Scout {{0}}/{{1}}
点击「敌方目标」：查看下一波从哪里来、准备攻击什么。|Click Enemy Targets to see where the next wave enters and what it plans to attack.
🔮 第 {{0}} 关：魔法探子出现在【{{1}}】！附近守军可将她打回城，也可放走她后调整布防诱敌。|🔮 Stage {{0}}: An arcane scout appeared at {{1}}! Nearby defenders can drive her off, or let her leave and rearrange defenses to lure the enemy.
来袭：正门|Incoming: Main Gate
来袭：南侧洞口|Incoming: South Cave
来袭：东侧洞口|Incoming: East Cave
主力来袭：正门|Main Force: Main Gate
主力来袭：南侧洞口|Main Force: South Cave
主力来袭：东侧洞口|Main Force: East Cave
冻结1.5格内单位与积水；可被高阶近战击回。冷却9秒。|Freezes units and water within 1.5 tiles; elite melee fighters may bat it back. 9s cooldown.
感应3格，定向滚动最多2格，冷冻半径1.5格。|3-tile detection, up to 2-tile straight roll, 1.5-tile freeze radius.
已拾取零件|Part recovered
损毁躯干 · 不可装配|Broken body · Unusable
发射炸弹|Launch Bomb
切换自动|Switch to Auto
切换手动|Switch to Manual
发射中|Launching
当前无法发射寒霜炸弹|Cannot launch a frost bomb now
机关已损坏或断电|Device damaged or unpowered
寒霜炸弹尚未就绪|Frost bomb not ready
寒霜炸弹已发射|Frost bomb launched
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();

GameI18n.add({
  "周期附电，积水导电": "Periodic shock; conducts through water",
  "黄金躯体供能，发挥完整放电效果": "Gilded body supplies full power",
  "前后敌人浮空5秒，更易击飞。冷却8秒。": "Floats enemies ahead and behind for 5s; easier knockback. 8s cooldown.",
  "近战命中恢复最多2点躯干生命；飞行时吸血掠袭。": "Melee hits heal up to 2 body HP; flying lifesteal swoop.",
  "碰敌、3秒后或耐久归零爆炸。中心50火伤，3格内衰减，友伤减半。": "Explodes on contact, after 3s or at 0 HP. 50 fire damage; falls off over 3 tiles. Half friendly damage.",
  "尖啸钝伤、击退、破防御姿态，打断施法和救援。冷却5.5秒。": "Screech: blunt damage, knockback, breaks guard; interrupts casting and rescue. 5.5s cooldown.",
  "躯干与腿部攻速+15%；黄金三件套激活共鸣。": "Body and leg attack rate +15%. Three gilded parts activate resonance.",
  "躯干与腿部攻速+15%；黄金三件套激活共鸣。头部免疫电伤。": "Body and leg attack rate +15%. Three gilded parts activate resonance. Head is immune to shock damage.",
  "持续范围龙焰留火3秒，可伤友军，喷火者除外。": "Sustained dragonfire leaves flames for 3s; harms allies except the caster.",
  "停稳三连射；石翼格挡正面非火焰投射物40%伤害，最多3次。": "Three-shot burst when stationary. Stone Wing Guard: -40% frontal non-fire projectile damage, up to 3 hits.",
  "双胶弹减速、可燃；双刀独立穿刺攻击。": "Twin glue shots slow and can ignite; twin knives pierce independently.",
  "自带羽翼，重量2；前爪斩击，振翼无伤击退。": "Built-in wings; weight 2. Claw slashes and damage-free wing gust knockback.",
  "重拳；金盾减免正面非火焰投射物55%伤害，最多3次。": "Heavy punches. Gold Guard: -55% frontal non-fire projectile damage, up to 3 hits.",
  "自带龙翼；近战命中释放热浪，持续火伤并引燃黏胶。": "Built-in wings. Melee hits release heat: ongoing fire damage; ignites glue.",
  "躯干钝伤-23%；腿部每秒恢复1.5%最大生命。": "Body blunt damage taken -23%; legs heal 1.5% max HP/s.",
  "轻中型躯干：全身免疫地刺；重型躯干失效。": "Light/medium body: whole golem immune to floor spikes. Disabled by heavy bodies.",
  "自动反踢身后敌人；重装冲锋践踏；驻守抗击退50%。": "Rear kick; heavy trample charge. Holding: +50% knockback resistance.",
  "腿部免冻；移动和近战留冰，增加敌人滑行与击退距离。": "Legs immune to freezing. Moving and melee leave ice, increasing enemy slide and knockback.",
  "周期性攻击附电；带电踩水：基础4电伤/秒，5格内衰减，可电解，敌我不分。": "Periodic shock attacks. Charged in water: 4 base shock damage/s, falloff over 5 tiles; electrolysis; friendly fire.",
  "飞行俯冲爪击；无翼也能跃击推敌。": "Flying claw dive; can leap and push enemies without wings."
});
