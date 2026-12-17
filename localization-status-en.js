(function(){
  'use strict';
  const pairs=`
自动攻击射程内敌人|Automatically attack enemies in range
🏹机关被毁!|🏹 Device destroyed!
🏹机关受损|🏹 Device damaged
🏹绞盘提前松开!|🏹 Winch released early!
⚡强电失能|⚡ Electric Lock
强烈放电使动作短暂停止；同一目标4秒内不会再次被强电失能或短路。|A strong discharge briefly stops actions. Electric lock and short circuit share a 4-second recovery per target.
⚡电控恢复|⚡ Shock Stun Immunity
强电失能和短路暂不能再次触发；电伤与麻痹仍然有效。|Electric lock and short circuit cannot trigger again yet. Shock damage and paralysis still apply.
机械核心暂时停机，与强电失能共用4秒恢复间隔。|The mechanical core briefly shuts down. It shares a 4-second recovery with electric lock.
💥失衡|💥 Staggered
重击短暂打断架势；同类失衡有恢复间隔，伤害与击退仍会生效。|A heavy hit briefly breaks stance. Repeated weakness staggers have a recovery window. Damage and knockback still apply.
蓄力受击可中断；重击短暂失衡|Windups can be interrupted; heavy hits briefly stagger
持续电伤并麻痹；手动接通时短暂强电失能，同一目标4秒内不可重复电控。|Continuous shock damage and paralysis. Switching on causes brief electric lock; shock stun has a 4-second recovery per target.
持续电伤与麻痹；手动接通时短暂强电失能，同一目标4秒内不可重复电控。|Continuous shock damage and paralysis. Switching on causes brief electric lock; shock stun has a 4-second recovery per target.

元素法师|Elementalist
冻弹、冻水造路|Freeze bombs or water
灭火、熄引线|Douse fire and fuses
铺水上土路|Raise water crossings
攻击、冻弹、两格冰路|Attack, freeze bombs, 2-tile ice crossing
机关覆盖、水上造路|Cover traps; raise water crossings
以火焰攻击为基础，依职阶与已装备法术运用冰、水、土元素；具体能力见技能清单，施法消耗魔力。|Uses fire attacks and equipped ice, water or earth spells permitted by rank. Check this adventurer's skill list. Spells consume mana.
震荡重锤与元素法师联手拆墙破门，专治单一门厅绞肉机！|Breakers and elemental mages smash walls and gates. A single entrance kill zone may not hold.
公会雇来重锤破拆手与元素法师组成破城工兵队，准备从正门与南侧洞口强行砸穿宅邸防线。|Hammer-wielding breakers and elemental mages attack from the main and south entrances to breach your defenses.
正门＋南侧 · 破拆手与元素法师|Main + South · Breakers and elemental mages
寒晶攻击；冻炸弹、两格冰路|Frost attack; freezes bombs or a 2-tile water crossing
灭火、浇灭炸弹引线|Douses fires and bomb fuses
覆盖机关、三格水上土路|Covers traps or raises a 3-tile water crossing
耗2魔力，引导0.75秒；局部降雨灭火，可浇灭滚动炸弹的外露引线并留下可回收头部。落点固定，可能失手；积水仍会导电。|Costs 2 MP with a 0.75s cast. Local rain douses fire or an exposed rolling-bomb fuse, leaving a recoverable head. The fixed aim can miss; puddles still conduct electricity.
{{0}}魔力 · 引导{{1}}秒 · 冷却{{2}}秒|{{0}} MP · Cast {{1}}s · Cooldown {{2}}s
{{0}}魔力 · 引导{{1}}秒 · 冷却{{2}}秒；{{3}}|{{0}} MP · Cast {{1}}s · Cooldown {{2}}s; {{3}}
攻击耗1魔力；冻出两格水路耗2魔力、引导0.9秒，维持8秒。冻结滚动炸弹暂停引线3秒。|Attacks cost 1 MP. A 2-tile ice crossing costs 2 MP, channels for 0.9s and lasts 8s. Freezing a rolling bomb pauses its fuse for 3s.
覆盖一格机关耗2魔力；抬起三格水上土路耗3魔力、引导1.2秒，维持10秒。下方积水与电源保留。|Covering one trap costs 2 MP. A raised 3-tile water crossing costs 3 MP, channels for 1.2s and lasts 10s. Water and power sources remain below.
土路消散·小心积水|Earth path expired · water exposed
土路升起·消耗3魔力|Earth path raised · 3 MP spent
冰路形成·消耗2魔力|Ice crossing formed · 2 MP spent
🧯引线浇灭·炸弹头可回收|🧯 Fuse doused · bomb head recoverable
❄炸弹冻结·引线暂停|❄ Bomb frozen · fuse paused
🔮 探测{{0}}%·完成撤退|🔮 Survey {{0}}% · complete, retreating
💨 探子已完成侦察，正在撤离。|💨 Scout finished surveying and is retreating.
🔮 情报已传回|🔮 Intel Sent
🔮 探子撤退途中被击退，但情报已传回：【{{0}}】防线较弱。|🔮 The scout was defeated while retreating, but the report got through: {{0}} is weakly defended.
🔮 探子撤退途中被击退，但情报已传回：【{{0}}】有防备，敌军维持分路进攻。|🔮 The scout was defeated while retreating, but the report got through: {{0}} is defended, so enemies will split across entrances.
🔮 探子撤退途中被击退，但情报已传回。敌军仍从正门进入。|🔮 The scout was driven off while retreating, but her report got through. The enemies will still enter at the main gate.
离开危险地面|Move away from hazardous ground
等待局部水路成形|Waiting for the short crossing
沿临时水路通过|Following the temporary crossing
受困伤重·停止强攻|Pinned and wounded · withdrawing
📜 探子报告已用于安排一名队员应对主要威胁。|📜 The scout report assigned one adventurer to the main observed threat.
离开带电积水|Move out of electrified water
无安全绕路·尝试突破|No safe detour - attempting a breach
避开可燃气体|Move away from flammable gas
绕开可燃气体|Detouring around flammable gas
吊轨已断电|Overhead rail unpowered
圆石已陷入坑中|Boulder trapped in pit
等待圆石落地|Waiting for boulder to land
等待圆石停稳|Waiting for boulder to stop
圆石偏离吊轨 · 需重新推动|Boulder outside rail coverage · push it back
近战攻击命中恢复躯干生命，装翼可掠袭。|Melee hits restore body HP. Wings enable swooping attacks.
正面20格，对视0.6秒后群体石化10秒；伤害减半，可由队友解救。|Gaze up to 20 tiles ahead. Eye contact for 0.6s petrifies for 10s. Petrified targets take half damage and can be rescued.
精密演算：躯干与腿部攻击频率提高15%；集齐黄金三件套可激活共鸣。|Body and leg attack rates +15%. Three gilded parts activate resonance.
持续范围龙焰；路径燃烧3秒，每秒3点火伤，除喷火者外敌我均受影响。|Sustained dragonfire. Leaves fire for 3s, dealing 3 fire damage per second to all except the caster.
锁链抓捕敌人并持续压伤，未及时获救的敌人会被击倒。|Chains capture and crush enemies. Captives are downed unless rescued in time.
近战击退敌人，每秒恢复躯干生命上限的1.5%。|Melee knockback. Body regenerates 1.5% max HP per second.
重拳攻击；金盾减免55%正面非火焰投射物伤害，最多3次。|Heavy punches. Gold guard reduces up to 3 frontal non-fire projectile hits by 55%.
自带龙翼；近战命中后向近地1格放热3秒，每秒2点火伤并引燃黏胶。|Built-in dragon wings. Body melee hits leave a 1-tile heat field for 3s: 2 fire damage per second, ignites glue.
轻中躯干可主动侧向机动，保持朝向并恢复原持续攻击；重型躯干无法侧移。|Light or medium bodies can sidestep while keeping aim, then resume fire. Heavy bodies cannot.
移动快，承重低；搭配重型躯干时更容易断腿。|Fast but low load capacity. Heavy bodies make these legs easier to break.
可飞行俯冲爪击；主动定向跃击无需翅膀，短跃后沿跃进方向推开周围敌人。|Diving claw attack while flying. Directed Leap needs no wings and pushes nearby enemies on landing.
武器：攻击 +3（出售 10金）|Weapon: Attack +3 (Sell: 10g)
防具：躯干上限 +7，攻击 +1（出售 12金）|Armor: Max Body HP +7, Attack +1 (Sell: 12g)
装备：移速 +28，躯干 +2（出售 9金）|Equipment: Speed +28, Body HP +2 (Sell: 9g)
武器：攻击 +2，吸血 +2（出售 11金）|Weapon: Attack +2, Lifesteal +2 (Sell: 11g)
Aldren 主动释放：4格内魔偶攻击间隔缩短32%，持续4秒。|Aldren's spell: reduces golem attack intervals by 32% within 4 tiles for 4s.
一次性：恢复魔偶每个尚存部件30%最大耐久；不能再生损毁部件。|Single use: restores 30% max durability to each remaining part. Cannot regrow destroyed parts.
普通｜物理减伤 7%|Common · Physical reduction 7%
普通｜元素减伤 7%|Common · Elemental reduction 7%
精良｜物理减伤 12%|Uncommon · Physical reduction 12%
精良｜元素减伤 12%|Uncommon · Elemental reduction 12%
稀有｜物理减伤 18%|Rare · Physical reduction 18%
稀有｜元素减伤 18%|Rare · Elemental reduction 18%
史诗｜物理减伤 24%|Epic · Physical reduction 24%
史诗｜元素减伤 24%|Epic · Elemental reduction 24%
传说｜物理减伤 30%|Legendary · Physical reduction 30%
传说｜元素减伤 30%|Legendary · Elemental reduction 30%
物理减伤 {{0}}%|Physical damage reduction {{0}}%
元素减伤 {{0}}%|Elemental damage reduction {{0}}%
技能冷却 -{{0}}%|Skill cooldown -{{0}}%
移动速度+{{0}}|Speed +{{0}}
受到的击退冲量-{{0}}%|Knockback -{{0}}%
攻击 +3|Attack +3
躯干上限 +7，攻击 +1|Max body HP +7, attack +1
移速 +28，躯干 +2|Speed +28, body HP +2
攻击 +2，吸血 +2|Attack +2, lifesteal +2
护盾为躯干耐久上限15%（至少10）|Shield: 15% max body HP (min. 10)
冷却7秒|Cooldown 7s
范围劈砍 ×1.3|Area cleave ×1.3
冷却5.5秒|Cooldown 5.5s
附近魔偶接敌|Nearby golems engage
群体攻速提升|Group attack speed boost
伤害{{0}}|Damage {{0}}
减速|Slow
击退|Knockback
分配给魔偶携带|Assign to a golem
现存部件各恢复30%|Restores 30% HP to each remaining part
恢复20生命|Restores 20 HP
{{0}}｜攻击+{{1}}；卖出{{2}}金币|{{0}} · Attack +{{1}} · Sell: {{2}}g
{{0}}｜物理伤害减免约{{1}}%；卖出{{2}}金币|{{0}} · Physical reduction ≈{{1}}% · Sell: {{2}}g
{{0}}｜元素伤害减免约{{1}}%（火、冰、电，不免疫控制）；卖出{{2}}金币|{{0}} · Elemental damage reduction ≈{{1}}% (fire, frost, lightning; no control immunity) · Sell: {{2}}g
{{0}}｜移动速度+{{1}}；卖出{{2}}金币|{{0}} · Speed +{{1}} · Sell: {{2}}g
{{0}}｜移动速度+{{1}}，不抵抗电击；卖出{{2}}金币|{{0}} · Speed +{{1}}; no shock protection · Sell: {{2}}g
{{0}}｜受到的击退冲量-{{1}}%；卖出{{2}}金币|{{0}} · Knockback -{{1}}% · Sell: {{2}}g
{{0}}｜技能冷却缩短{{1}}%（不含普通攻击）；卖出{{2}}金币|{{0}} · Skill cooldowns -{{1}}% (not basic attacks) · Sell: {{2}}g
混入工地默默扛石砌墙，按力气结微薄工钱。|Carry stones and lay walls for a modest wage.
替镇上作坊跑腿送件或修发条，赚点辛苦钱。|Earn a little delivering parts and repairing clockwork.
趁夜清理排水沟与巡夜照明，赚点微薄补贴。|Clear drains and light the night watch for a small fee.
重盾前排，高阶掌握【圣盾范围震波】，保护队友硬推防线。|Heavy shield front line. Higher ranks gain a repelling holy shield to cover their advance.
机动性强、偏好搜刮宝箱，高阶懂得灵巧闪避陷阱并偷袭后排。|Mobile treasure hunter. Higher ranks dodge traps and ambush the back line.
远程火焰爆裂；白银级起可施霜晶术，冷热交替会击裂石像鬼外壳和玩家砖墙。|Ranged fire blasts. Silver and above gain frost crystals. Thermal shock cracks gargoyle shells and built walls.
专砸怪物腿部(1.85×)，高阶可砸出裂地范围震荡波同时震伤多怪。|Deals ×1.85 damage to legs. Higher ranks gain an area ground slam.
爱探查侧翼暗室！偷到宝物会携宝撤往可达出口，高阶带范围箭雨。|Searches side rooms and takes stolen loot to a reachable exit. Higher ranks gain Arrow Rain.
直接受火伤后，热甲在1.6秒内造成两次1点余热伤害；雨水或寒冷可冷却。|Direct fire hits leave hot armor: two 1-damage ticks over 1.6s. Rain or frost cools it.
精神抗性，不抵挡生命伤害或失重。|Mind resistance does not prevent HP damage or weightlessness.
黑铁探路小队从正门踏入宅邸，熟悉 777 拼装、地刺与基础站位。|Iron scouts enter through the main gate. Try assembly, spikes and basic positioning.
冒险者公会派出一支黑铁探路小队，准备从正门试探宅邸虚实。|The guild sends Iron scouts through the main gate to test your defenses.
刺客和游侠可能从正门或两侧洞口潜入，得手就撤。|Assassins and rangers can slip in through the main gate or either cave, then flee with the loot.
重盾骑士与战地圣牧抱团推进，魔法探子在屋外侦察。|Heavy knights and clerics advance together while a magic scout surveys the outside.
震荡重锤与炼金火法联手拆墙破门，专治单一门厅绞肉机！|Breakers and fire mages smash walls and gates. A single entrance kill zone may not hold.
暴雨积水扩大导电并削弱火焰，大批远程法师与游侠分路压境。|Rain spreads conductive water and weakens fire as mages and rangers advance from several directions.
三处入口同时承压，白银与白金精锐分队多路包抄！|Silver and Platinum squads flank from all three entrances.
最终讨伐团集结，准备从三处入口进攻宅邸。|The final expedition gathers at all three entrances.
日冕部件各自提供龙焰、鳞甲龙翼和龙腿能力；三件同装没有额外属性加成。|Sunfire parts each grant their own abilities. Wearing all three adds no set bonus.
⚙ 先祖黄金共鸣 (总279HP·攻26·开场20盾)：重装近战守卫，仍怕断腿与远程风筝！|⚙ Ancestral Gilded Resonance: 279 HP, 26 Attack, 20 starting Shield. Heavy melee guard; vulnerable to broken legs and kiting.
⚠ 上身过于臃肿：压垮弹簧，移速-45%且无法飞扑！|⚠ Heavy body crushes springs: Speed -45%, pounce disabled.
⚠ 背负重躯：压塌蛛足，移速-30%；不论轻重，蛛足都不免疫地刺。|⚠ Heavy body strains spider legs: Speed -30%. Spider legs never grant spike immunity.
💥 重躯配细腿：可触发超载扑倒重击，但受砸腿伤害+30%极易断腿！|💥 Heavy body on thin legs: gains an overloaded topple strike, but takes +30% leg-strike damage.
🎯 轻躯配重履带：移动缓慢，但形成稳固炮台（攻速+15%）！|🎯 Light body on heavy treads: slow, stable gun platform with +15% attack speed.
连弩、胶弹、飞刀和锁链伤害+10%。|Bolts, glue, knives and chains deal +10% damage.
近战命中最多恢复2点躯干生命；飞行时可吸血掠袭。|Melee hits restore up to 2 body HP. Flight enables swooping lifesteal.
总生命低于60%时，近战伤害和攻击频率提高10%。|Below 60% total HP, melee damage and attack rate +10%.
停稳后三连射；石翼策略减免40%正面非火焰投射物伤害，最多3次。|Stops for three-shot bursts. Stone Wing Guard reduces up to 3 frontal non-fire projectile hits by 40%.
近战击退敌人；每秒恢复躯干生命上限的1.5%。|Melee knockback; body regenerates 1.5% max HP per second.
双瓶黏胶减速，可引燃；双刀独立穿刺攻击。|Twin glue shots slow and can burn. Twin knives deal independent piercing attacks.
自带羽翼(中2)，前爪斩击；主动振翼吹退前方敌人，无伤害。|Medium body (weight 2) with wings and claws. Wing Gust pushes enemies without damage.
自带龙翼；近战命中后近地1格放热3秒，每秒2点火伤，能引燃黏胶。|Built-in dragon wings. Body melee hits leave a 1-tile heat field for 3s, dealing 2 fire damage per second and igniting glue.
躯干钝击伤害降低23%；每秒恢复腿部生命上限的1.5%。|Body blunt damage taken -23%. Legs regenerate 1.5% max HP per second.
搭配轻型或中型躯干时，整个魔偶免疫地刺伤害；重型躯干使其失效。|Light or medium bodies grant the entire golem spike immunity. Heavy bodies disable it.
轻型或中型躯干可主动侧移最多1.5格，保持攻击朝向。|Light or medium bodies can sidestep up to 1.5 tiles while keeping aim.
敌人绕后自动背后反踢，可背负重躯冲锋践踏；驻守时抗击退50%。|Automatically kicks enemies behind. Supports heavy trample charges. Knockback resistance +50% while holding.
免疫腿部冻结；移动与近战时踏霜留冰，放大敌人打滑与击退距离。|Freeze-proof legs. Movement and melee leave ice that increases enemy sliding and knockback.
主动引爆|Detonate
⚠技能中断|⚠ Skill Interrupted
弹簧压垮，无法避刺|Springs Crushed · No Spike Evasion
无法冲撞|Cannot Charge
腿部易受损|Vulnerable Legs
腿部超载：地面移速下降|Legs Overloaded · Slower Ground Movement
承重正常|Within Load Capacity
升力不足：无法起飞|Not Enough Lift · Cannot Fly
缺少头部：无法起飞|Head Missing · Cannot Fly
升力充足：可以飞行|Enough Lift · Can Fly
装翼后可俯冲爪击|Wings Enable Diving Claws
免疫腿部冻结；地面移动留冰打滑|Freeze-proof Legs · Leaves Ice
绕后反踢 · 重装冲锋践踏|Rear Kick · Armored Trample
无需翅膀：可主动定向跃击，推敌入坑|Wingless Directed Leap · Can Push Foes into Pits
躯干近战命中后放热，可引燃黏胶|Body Melee Heat · Ignites Glue
靠近射程内的目标后发动攻击；准备期间可能被打断。|Moves into range and attacks. Wind-up can be interrupted.
无需翅膀，主动选择方向短跃最多2格，落地推开敌人，可推入陷坑。|Leap up to 2 tiles without wings. Choose the direction; landing can push foes into pits.
正面4格扇形声波，打断施法与救援、震开举盾并击退。|4-tile frontal screech interrupts casts and rescues, breaks guard and knocks back.
分离后滚动爆炸，仅消耗头部；头部被毁或引燃时自爆并炸毁整机。可误伤友军。|Release to roll and explode, consuming only the head. If destroyed or ignited, it blows up the golem and can damage allies.
敌人贴近背后时自动后踹（不打断正面攻击）。|Automatically kicks nearby enemies behind without interrupting frontal attacks.
免疫腿部冻结，移动或近战时留下冰面放大击退与打滑。|Freeze-proof legs leave ice on movement and melee, increasing knockback and sliding.
翅膀承重足以举起躯干、腿和携带物时才能升空。|Wings must support the body, legs and cargo to take off.
当前躯干、腿和携带物超过翼部可举重量；先卸货减重。|Body, legs and cargo exceed wing lift. Unload cargo first.
减轻部分钝击；较怕斩击和穿刺，火伤中性。|Reduces blunt damage. Weak to slash and pierce; neutral to fire.
腿部完好且未冻结时免疫地刺伤害；不免疫电击。|Intact, unfrozen legs grant spike immunity. No shock immunity.
❄手部冻结|❄ Arms Frozen
不能挥击、射箭、施法、举盾。|Cannot strike, shoot, cast or raise a shield.
❄脚部冻结|❄ Feet Frozen
不能主动移动；仍可原地攻击与施法。|Cannot move voluntarily. Can still attack and cast in place.
🔥热甲余温|🔥 Hot Armor
无法行动，伤害减半，可由队友解救。|Cannot act. Takes half damage. Allies can rescue them.
暂时无法正常行动。|Temporarily unable to act normally.
⚡麻痹 · 动作65%|⚡ Paralyzed · Action Speed 65%
电击导致移动、攻击与施法变慢，但仍可行动。|Shock slows movement, attacks and spells, but does not prevent action.
行动受阻|Hindered
常规减速／控制，可能影响移动和部分技能。|Slow or control effect; may affect movement and some skills.
黏胶缠足|Glued Feet
胶液使动作受阻，可以尝试脱离胶区。|Glue hinders action. Try moving out of it.
胶瓶黏手|Glued Hands
命中胶液，动作可能受影响。|Hit by glue; actions may be hindered.
铁处女囚禁|Caged
被关在机械舱内，等待队友救援。|Trapped in the cage; awaiting rescue.
铁链牵引|Chained
正被铁链拖向铁处女。|Being dragged toward the Iron Maiden.
魔法护盾|Magic Shield
正面举盾|Frontal Guard
绝缘防护|Insulation Ward
符合触发条件时消耗一次防护，挡住电伤与麻痹。|Consumes one ward when triggered, blocking shock damage and paralysis.
正在施展|Casting
已有真实施法前摇，可被攻击或位移打断。|Winding up a spell. Damage or displacement can interrupt it.
头部能力停止，凝视／吐息中断。|Head abilities disabled. Gaze and breath interrupted.
躯干攻击与武技暂停。|Body attacks and techniques disabled.
主动移动和腿部冲锋暂停。|Voluntary movement and leg charges disabled.
魔偶护盾|Golem Shield
狂热加速|Frenzy
攻击恢复加快。|Faster attack recovery.
近战伤害+10%，攻速+10%。|Melee damage +10%, attack speed +10%.
火炬助燃|Torch Empowerment
靠近火炬，攻击恢复加快。|Faster attack recovery near a torch.
鳞甲放热|Radiant Scales
近地1格内每秒2点火伤，可引燃黏胶；重叠热场不叠加。|2 fire damage per second within 1 tile. Ignites glue. Overlapping fields do not stack.
三金共鸣|Gilded Resonance
完整黄金组合给予共鸣加成。|A complete gilded set grants resonance bonuses.
发条护甲展开中|Clockwork Guard Deploying
发条护甲已展开|Clockwork Guard Active
正面防护有效；展开期间不能同时正常攻击。|Frontal guard active. Cannot attack normally while deployed.
石翼展开中|Stone Wings Deploying
石翼挡箭|Stone Wing Guard
只防正面来弹，期间暂停弩炮射击。|Blocks frontal projectiles only. Cannot fire while deployed.
魔眼威慑生效|Janus Intimidation
翼部升空|Airborne
低空滑翔，无法当作稳定飞行。|Low glide, not stable flight.
正在空中移动；仍可能被远程攻击。|Moving through the air. Ranged attacks can still hit.
无法行动，受到伤害减半。|Cannot act. Takes half damage.
行动暂时受到压制。|Actions temporarily suppressed.
电流干扰驱动，移动和出招变慢，但没有被眩晕定住。|Electrical current slows movement and attacks without stunning.
绊索减速|Tethered
移动能力受限。|Movement restricted.
岩壳余热|Heated Shell
刚受过火焰；冰霜骤冷会造成开裂。|Recently heated. Sudden frost can crack the shell.
岩壳湿冷|Chilled Shell
刚遇雨水或冰霜；随后受火焰会造成开裂。|Recently chilled by rain or frost. Fire can crack the shell.
岩壳热裂|Cracked Shell
骤冷骤热导致外壳开裂，失去部分防护。|Thermal shock cracked the shell, reducing protection.
弹簧压垮|Crushed Springs
重躯压坏弹跳：速度-45%，普通地刺也会伤到躯干。|Heavy body crushed the springs: Speed -45%; spikes can hit the body.
蛛足超重|Strained Spider Legs
重躯压塌关节，移速下降30%。|Heavy body strains the joints: Speed -30%.
细腿超载|Thin Legs Overloaded
受到砸腿攻击时更容易损坏。|Leg strikes are more likely to break these legs.
负重超限|Overloaded
速度与稳定性下降。|Reduced speed and stability.
头部损毁|Head Destroyed
失去头部主动能力与部分智能。|Head abilities and some intelligent actions lost.
腿部损毁|Legs Destroyed
失去正常地面移动能力。|Normal ground movement lost.
翼部损毁|Wings Destroyed
失去翼部飞行及空中爪击。|Wing flight and aerial claws lost.
双斧近战横扫与击退|Twin-axe melee sweep and knockback
路口近战|Choke-point Melee
近距离才能攻击，重型躯干需要稳3腿|Melee range only. Heavy body needs Load Capacity 3 legs.
重型链铠抓捕、打断接近者|Heavy cage captures and interrupts approaching foes
前线／护卫 Aldren|Front Line / Guard Aldren
锁链需要射界与蓄力，重躯移动较慢|Chains need a clear line and wind-up. Heavy body moves slowly.
机械连弩射击／石翼抵挡正面箭矢|Burst bolts / Stone wings block frontal arrows
后排炮位或前排石翼掩护|Rear Gunner / Frontline Wing Guard
近身弹性击退、缓冲和缓慢再生|Elastic melee knockback, cushioning and slow regeneration
狭道近战／反冲|Narrow-passage Melee / Knockback
刀刃切割和尖刺贯穿是弱点；飞扑需要弹簧腿，普通火伤不再额外加成|Weak to slash and pierce. Pounce needs spring legs. No extra weakness to ordinary fire.
双瓶黏胶与双刀独立投掷|Independent twin glue shots and twin knives
侧翼控路／机关附近|Flank Control / Near Traps
低伤害、较脆，敌人可绕开胶滩|Low damage and fragile. Enemies can avoid glue pools.
双骨爪近身抓击|Twin-claw melee
侧翼近战／搭配头部特性|Flanking Melee / Head Synergies
身板较脆、怕火|Fragile and weak to fire
羽翼中2近身爪击、主动振翼吹退|Medium winged body, melee claws and Wing Gust
灵活近战／配合机关|Mobile Melee / Trap Synergies
羽毛怕火，需避开火焰；可搭配弹簧、蜘蛛与轮盘|Feathers are fire-weak. Works with springs, spider legs and wheels.
重甲正面架盾、近战反击|Heavy frontal guard and melee counters
正面挡线／守门|Frontline Blocker / Gate Guard
盾阵有展开前摇，展开期间暂停攻击，怕侧面和断腿|Guard takes time to deploy and stops attacks. Vulnerable to flanks and broken legs.
近身重爪、命中放热与引燃黏胶|Heavy melee claws with heat fields that ignite glue
近战接敌／黏胶附近|Melee / Near Glue
需要稳3腿，放热需躯干近战命中，喷火和腿部爪击不触发；仍会被远程围攻|Needs Load Capacity 3 legs. Only body melee triggers heat. Breath and leg claws do not. Vulnerable to ranged focus fire.
普通攻击|Basic Attack
根据射程部署|Deploy to Suit Range
受部件损伤影响|Affected by Part Damage
独眼锁定：远程命中伤害+10%|Cyclops: ranged hit damage +10%
双面魔眼：主动双向重力射线，浮空5秒（无友伤）|Janus: gravity beams float enemies for 5s; no friendly fire
蝙蝠头：近战命中恢复躯干生命|Bat: melee hits restore body HP
兽人头：生命较低时提高近战伤害与攻速|Berserker: low HP boosts melee damage and attack speed
炼金炸弹：分离滚动爆炸；被毁或引燃会自爆，误伤友军|Bomb: release to roll and explode; destruction or ignition triggers a blast that can hit allies
蛇妖石瞳：正面群体石化10秒，可举盾遮挡|Gorgon: frontal gaze petrifies for 10s; shields can block it
狮鹫鹰首：正面4格猛禽尖啸，打断施法与救援并破盾|Griffin: 4-tile frontal screech interrupts casts and rescues and breaks guard
黄金头：躯干与腿部攻击频率提高15%，黄金三件套可激活共鸣|Gilded: body and leg attack rates +15%; complete gilded set grants resonance
日冕龙头：传说级强力头部|Sunfire: legendary dragon head
无头时智能动作受限|Intelligent actions limited without a head
胸甲连弩：停稳后三发齐射、换匣；换腿不改变武器|Gargoyle: stops for three-shot bursts and reloads. Changing legs does not change the weapon.
弹簧腿：蓄力扑击|Springs: charged pounce
轮盘腿：蓄力直线冲撞|Wheel: straight-line charge
蠕足：减轻躯干钝击伤害，缓慢恢复自身血量|Slime: reduces body blunt damage; legs regenerate slowly
蜘蛛腿：速度快，重躯时受压减速|Spider: fast; heavy bodies strain and slow them
细腿：承重1，重躯超载易断|Goblin: load capacity 1; heavy bodies overload and break them
人马战蹄：稳3高速，背后反踢＋重装冲锋|Centaur: Load Capacity 3, fast, rear kick and armored trample
雪怪冰足：稳3防冻，踏霜留冰放大击退打滑|Yeti: Load Capacity 3, freeze-proof; ice trail increases knockback and sliding
超重：影响行动／可能使腿部更易损坏|Overloaded: hinders movement and may weaken legs
缺腿：不能按正常移动模式部署|Missing legs: normal deployment movement unavailable
已学武技「铁壁硬化」：护盾|Iron Guard learned: shield
当前连弩策略：停稳三连射、装填；可以改为双臂展开石翼掩护|Burst Fire: stop, fire three shots, reload. Can switch to Stone Wing Guard.
岩壳热裂尚未恢复|Shell still cracked
已学武技「横扫顺劈」：近战范围攻击|Cleave learned: area melee attack
当前任务：护卫 Aldren（实体站位拦截）|Current order: Guard Aldren (physical interception)
已装翼部：{{0}}|Fitted wings: {{0}}
未知翼部|Unknown Wings
不是有效的武技书|Invalid technique book
·无头|· Headless
驻守 · 自动攻击射程内敌人|Hold · Attack Enemies in Range
锁定地点，0.7秒后寒晶迸发；基础寒冷伤害等于攻击力，不可镜面反射。|Targets a point and erupts after 0.7s. Base frost damage equals Attack. Mirrors cannot reflect it.
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
