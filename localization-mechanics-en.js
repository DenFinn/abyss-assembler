(function(){
  'use strict';
  const pairs=`
远程攻击瞄准敌人弱点，并为魔偶的任意攻击（箭/飞刀/近战）周期附上⚡雷电（持续6秒）。|Ranged attacks exploit weak points. Periodically imbues all attacks with lightning for 6s.
主动向双侧释放重力魔法射线（直视20格／镜射28格），无需对视、不误伤友军；命中使敌人失重悬浮5秒（低阻漂移、受击退×1.5，可被活塞弹飞、免疫滚石碾压且高速撞墙/撞友产生二次伤害），冷却8秒，解除后免疫5秒。|Fires gravity beams both ways: 20 tiles direct, 28 via mirrors. No eye contact or friendly fire. Enemies float for 5s with ×1.5 knockback. Floating targets avoid boulder crush damage but can slam into walls or allies. 8s cooldown; 5s immunity after landing.
正面4格猛禽尖啸：造成钝伤、打断施法与救援、震开正面举盾并击退，冷却5.5秒。|Screech in a 4-tile frontal area: blunt damage, knockback, interrupts casts and rescues, and breaks frontal guard. 5.5s cooldown.
强壮体格(重3)，非常适合研习各类重型武技书；配细腿可超载扑倒，但会压垮弹簧/蛛足。|Heavy body (weight 3), suited to heavy techniques. Gains an overloaded topple strike on thin legs, but crushes springs and strains spider legs.
停稳后三连射；石翼减免40%正面非火焰投射物伤害，最多3次，展开时停火。岩壳遇骤冷骤热会开裂。|Stops to fire three-shot bursts. Stone wings reduce up to 3 frontal non-fire projectile hits by 40%, but prevent firing. Sudden temperature changes crack the shell.
双臂投胶（5伤），双臂飞刀（7穿刺）；射程均为8格，独立冷却，黏胶可燃。|Twin glue shots (5 blunt) and twin knives (7 pierce), each with independent cooldowns and 8-tile range. Glue is flammable.
近身以双骨爪抓击。蝙蝠头命中吸血，蛇妖头可先凝视石化；骨笼抵抗穿刺伤害，怕钝击与火。|Fast bone-claw melee attacks. Bat heads add lifesteal; gorgon heads can petrify first. Resists piercing, weak to blunt and fire.
自带羽翼的中2狮躯，前爪斩击；主动振翼吹退前方敌人（无伤害），可搭配弹簧、蜘蛛与轮盘。|Medium body (weight 2) with built-in wings and claw attacks. Wing Gust pushes enemies without damage. Works with springs, spider legs and wheels.
躯干受到的钝击伤害降低23%，每秒恢复腿部生命上限的1.5%；不耐寒（寒冷抗性-50%）。|Body takes 23% less blunt damage. Legs regenerate 1.5% max durability per second. Frost resistance -50%.
搭配轻型或中型躯干时，整个魔偶免疫地刺伤害；重型躯干或腿部冻结时失效。搭配史莱姆可弹跳扑击。不免疫电击。|With light or medium bodies, the entire golem ignores spikes. Heavy bodies or frozen legs disable this. Jelly bodies gain a pounce. No shock immunity.
宽胎独轮（高雷抗·低导电）。轻中躯干可蓄力直线冲撞，撞墙或正面遇到架好的盾牌会急停。|Wide insulated wheel with high shock resistance and low conductivity. Light or medium builds can charge straight ahead. Walls and braced frontal shields stop the charge.
稳3承重高速战马：敌人绕后时自动背后反踢（不打断正面攻击），中距可重装冲锋践踏，驻守时抗击退50%。|Fast legs supporting weight 3. Automatically kicks enemies behind without interrupting frontal attacks. Gains a mid-range trample charge and 50% knockback resistance while holding position.
稳3承重、免疫腿部冻结；移动或近战时留下持续3分钟的冰面，放大敌人受击退与吹风的打滑距离，便于配合机关使用。|Supports weight 3. Legs cannot freeze. Movement and melee leave ice for 3 minutes, making enemies slide farther from knockback and gusts.
精密黄金齿轮步足(稳3·机械)，可稳稳托举重3躯干，每6秒过载为全机攻击附上⚡雷电3秒；带电踩水时整片连通水域导电（不分敌我）。|Mechanical legs supporting weight 3. Every 6s, imbues all attacks with lightning for 3s. Entering water while charged electrifies the connected pool and can hit allies.
仅能举起轻中型完整魔偶（躯干＋腿）；重躯无法起飞。轻组合飞得更快，仍怕远程攻击。|Lifts complete light or medium golems. Heavy bodies cannot take off. Lighter builds fly faster; ranged attacks can still hit them.
可托举重躯＋完整腿，但比轻型组合飞得慢；铁处女可俯冲抓捕。旋翼会被打坏。|Lifts heavy bodies with legs, but heavier builds fly slower. Iron Maiden gains a capture dive. The rotor can be destroyed.
魔偶武技(需 智≥1·体格≥2，CD 5.5s)：对周围 105px 勇者造成 1.3× 范围劈砍并击退。|Technique: Intellect ≥1, Size ≥2. Cleaves within 105px for ×1.3 damage and knockback. 5.5s cooldown.
魔偶武技(需 智≥1·体格≥2，CD 7秒)：生成相当于躯干最大耐久15%的护盾（至少10点）。|Technique: Intellect ≥1, Size ≥2. Shields for 15% max body durability, minimum 10. 7s cooldown.
Aldren 主动释放：2.5格内25点钝击魔法伤害并击退；受钝抗、魔防及击退抗性影响。|Aldren's spell: 25 blunt spell damage and knockback within 2.5 tiles. Blunt, spell and knockback defenses apply.
首次5点穿刺伤害，之后每0.5秒2点。可装于坑底。|First hit: 5 piercing damage, then 2 every 0.5s. Fits in pits.
发射可回收的石球。冷却8.5秒。|Launches a retrievable boulder. 8.5s cooldown.
开箱触发，每1.2秒造成12点钝伤。|Ambushes on opening. 12 blunt damage every 1.2s.
每秒8点电伤并麻痹。|8 shock damage per second; causes paralysis.
坠落：15%最大生命钝伤；尖刺：额外25%穿刺；熔岩：每0.65秒9点火伤。积水缓冲坠落；盖板或冰层封住坑口时，长期缺氧的冒险者可能溺水。受困者可打开盖板自救，同队也可使用绳索施救。|Fall: 15% max HP blunt damage. Spikes: +25% piercing. Lava: 9 fire damage every 0.65s. Water cushions falls. Adventurers may drown after prolonged immersion under a sealed cover. They can open the hatch or be helped by a squadmate with a rope.
寒霜炸弹仅冻结单位及积水，不造成伤害。冰弱点敌人冻结更久，冰封时物理攻击触发冰弱点。可被摧毁。|Frost bombs freeze units and standing water without damage. Frost-weak enemies freeze longer and take frost-weakness damage from physical hits while fully frozen. Can be destroyed.
持续放水。|Releases water continuously.
会赶往救起【重伤昏迷】的队友，白银起掌握范围治疗，青铜起可学习救护或护佑。|Rescues downed allies. Bronze and above may learn rescue or wards; Silver and above gain area healing.
生命伤害结算：抗性减伤，弱点易伤；不抵消真实碰撞冲量、技能控制或魔法护盾。|Resistances and weaknesses modify HP damage. They do not cancel physical momentum, control effects or spell shields.
公会派出两支轻装盗宝小队，准备绕过守军洗劫宝箱。探子回报后，入场方向可能改变。|The guild sends two light squads to slip past the defenders and loot the chests. The scout's report may change where they enter.
公会集结重盾骑士与战地圣牧组成铁壁推进阵，并提前派出一名魔法探子去屋外打探布防。|Heavy knights and clerics form a shieldwall while a magic scout checks the estate's defenses.
公会雇来重锤破拆手与炼金火法组成破城工兵队，准备从正门与南侧洞口强行砸穿宅邸防线。|Hammer-wielding breakers and fire alchemists attack from the main and south entrances to smash through your defenses.
暴雨将至！公会派出大批炼金法师与猎鹰游侠，准备趁雨势从多路施加远程压制。|A storm is coming. Mages and rangers plan to use the rain to pressure the estate from several directions.
公会调集白银与白金精锐分队，计划从正门、南侧、东侧三路包抄宅邸，并先行派出魔法探子侦察薄弱口。|Silver and Platinum squads will flank from all three entrances. A magic scout is looking for weak points first.
主动双侧释放重力魔法（直视20格／镜射28格），无需对视、不误伤友军，浮空5秒，冷却8秒，解除后免疫5秒。|Gravity beams in both directions: 20 tiles direct, 28 reflected. No eye contact or friendly fire. Float 5s; cooldown 8s; immunity 5s after landing.
持续范围龙焰，射程7格，不受躯干或腿部种类影响；周围目标承受60%吐息伤害。路径留火3秒，每秒3点火伤，除喷火者外敌我均受影响。|Sustained dragonfire with 7-tile range, regardless of body or legs. Nearby targets take 60% splash damage. Leaves fire for 3s, dealing 3 fire damage per second to all except the caster.
俯冲爪击；无需翅膀也能定向跃击，移动最多2格，落地16点范围钝伤并定向推开敌人，冷却4秒。|Dive claw attack. Can leap up to 2 tiles without wings, dealing 16 area blunt damage and pushing enemies on landing. 4s cooldown.
躯干近战命中后近地1格放热3秒，每秒2点火伤，可引燃黏胶；喷火和腿部爪击不会触发。|Body melee hits leave a 1-tile heat field for 3s, dealing 2 fire damage per second and igniting glue. Breath and leg claws do not trigger it.
直视20格／镜射28格，对视0.6秒后群体石化10秒；直视或反射对视到友军同样石化。|Gaze reaches 20 tiles directly or 28 via mirrors. Eye contact for 0.6s petrifies targets for 10s. Direct or reflected gazes can petrify allies too.
主动向双侧释放重力魔法射线，无需对视、不误伤友军，浮空5秒（冷却8秒）。|Fires gravity beams both ways. No eye contact or friendly fire. Float 5s; cooldown 8s.
悬浮低阻飘移；击退冲量×1.5，免疫陷阱地刺与滚石碾压，易被活塞/巨石轰飞并在撞墙或撞友时触发二次撞击。|Floats with little friction and ×1.5 knockback. Avoids spikes and boulder crush damage, but pistons and boulders can launch them into walls or allies.
防御必须选石翼策略且来弹确实进入正面射界；展翼时停止开火，背袭/重锤/湿冷骤热可破|Select Stone Wing Guard to block frontal projectiles. Cannot fire while guarding. Rear attacks, hammers and thermal shock can break through.
当前石翼策略：见到正面箭矢射来才展翼，前摇0.4秒、最多挡3发，之后冷却9秒；无法同时射击|Stone Wing Guard: reacts to frontal arrows after 0.4s, blocks up to 3 hits, then cools down for 9s. Cannot fire while guarding.
石翼能挡正面射来的箭矢：0.4秒展开，持续1.8秒，最多挡3发；冷却9秒。展开时无法开火。|Stone wings deploy in 0.4s and guard for 1.8s, blocking up to 3 frontal arrows. 9s cooldown. Cannot fire while guarding.
已设置石翼防御；见到来弹才自动展开|Stone Wing Guard set. Deploys when frontal projectiles approach.
已恢复正常连弩射击|Burst fire restored
拼装魔偶并非天生施法者，无法研习魔法书！（可高价卖出或给 Aldren 学习）|Golems cannot learn spells. Give spellbooks to Aldren or sell them.
序章炼成的魔偶已在摇奖机旁待命。获得两块免费铁刺。500金已计入余额；游戏内首次摇奖必出三同，获得一个普通零件。三同只对应一件奖励，不会凭空得到三件。|Your first golem waits by the machine. You have two free spikes and 500g. The first spin guarantees one common part. Each match awards one prize.
第 1 关准备阶段：可自由改造墙门、设施与宝箱位置，布置魔偶与陷阱迎战勇者！|Stage 1 preparation: arrange walls, doors, devices, chests, golems and traps before the attack.
集中点杀远程/牧师/弩塔：输出 +22%、破门 +20%，受反击伤 +15%|Focus ranged foes, clerics and ballistas. Damage +22%, breaching +20%, counterattack damage taken +15%.
连弩、胶弹、飞刀和锁链伤害+10%。|Bolts, glue, knives and chains deal +10% damage.
自动转向可见目标，双向20格／镜射28格；无需对视，失重5秒，自主移动降至15%，不降低攻速或施法速度。冷却8秒，落地后免疫5秒，不误伤友军。|Turns toward visible targets. Beams reach 20 tiles, or 28 reflected. Floats enemies for 5s, reducing self-propelled movement to 15%; attack and cast speed unchanged. 8s cooldown, 5s immunity after landing. No friendly fire.
碰敌或3秒后爆炸，仅消耗头部。伤害衰减，友伤减半；可被高阶近战击回。头部被毁或引燃时原地自爆，炸毁整机。|Explodes on contact or after 3s; consumes only the head. Damage falls off with distance; half damage to allies. Elite melee fighters may bat it back. If destroyed or ignited, the head explodes in place, destroying the golem.
拖拽入笼，首次0.8秒后压伤2点，之后每0.55秒递增1点（上限9）；4.6秒未获救强制击倒。盾牌可挡。|Drags a target into the cage. After 0.8s, deals 2 crushing damage, increasing by 1 every 0.55s to a maximum of 9. Downs the captive after 4.6s without rescue. Shields can block the chain.
拉开距离后蓄力、加速、直线冲撞并制动；击退并眩晕0.3秒。骨爪或史莱姆可接续近战攻击。撞墙或正面盾牌急停；无技能冷却。|Backs off, winds up, then charges straight ahead. Knocks back and stuns for 0.3s. Bone or jelly bodies can follow up in melee. Walls and frontal shields stop it. No skill cooldown.
搭配轻型或中型躯干时，整个魔偶免疫地刺；重型躯干、断腿或腿部冻结时失效。不免疫电击。|Light or medium builds ignore spikes. Disabled by heavy bodies, broken legs or frozen legs. No shock immunity.
移动或近战时留下持续3分钟的冰面，使敌人在冰面上受击退×1.65并远距离打滑，便于与机关联动；火抗−35%。|Movement and melee leave ice for 3 minutes. Enemies suffer ×1.65 knockback and slide farther. Fire resistance -35%.
保持攻击朝向，按实际速度完成侧移后恢复原来的持续攻击。仅轻型或中型躯干可用；无技能冷却。|Sidesteps while keeping aim, then resumes sustained fire. Light or medium bodies only. No skill cooldown.
展翼、吹袭、收翼后可再次使用；无伤害，正面架盾或击退抗性可减弱推力。无技能冷却。|Spreads wings, gusts, and folds them before it can be used again. Deals no damage and has no skill cooldown. Frontal guards and knockback resistance reduce the push.
持续命中刷新时间；可引燃黏胶，重叠热场不叠加。喷火和法术不会触发，躯干冻结会熄灭。|Hits refresh the heat field; overlapping fields do not stack. Ignites glue. Breath and spells do not trigger it. Freezing the body extinguishes it.
无需翅膀，向所选方向短跃最多2格；落地沿跃进方向推开敌人，可推入陷坑。落地恢复0.8秒；墙体、石球及障碍会阻挡。|Leap up to 2 tiles in the chosen direction without wings. Landing pushes enemies forward, including into pits. 0.8s recovery. Walls, boulders and obstacles block the leap.
本局永久增加一个魔偶控制名额：初始12，上限20；第2关起每次休整限购2张。|Adds one control slot for this run. Starts at 12, maximum 20. From stage 2, buy up to two per visit.
第4关起出售。可托举重3躯干，铁处女可直线俯冲抓捕；翅膀有自身耐久，需战前拼装或战场拾取安装。|Available from stage 4. Lifts weight-3 bodies and lets Iron Maiden dive-capture. Has its own durability. Fit before battle or recover on the field.
第3关上架，190金购图后永久解锁本局建造；每台另付38金且占用4点供电。|Available from stage 3. Pay 190g to unlock for this run. Each trap costs 38g and uses 4 power.
购买后加入药袋；布防或战斗中可手动使用一次，为 Aldren 恢复20点生命。|Adds one potion. Use during preparation or battle to restore 20 HP to Aldren.
本局永久提高 Aldren 的最大生命10点，并立即回复10生命。每次商人来访限购1瓶。|Raises Aldren's max HP by 10 for this run and heals 10 HP. One per merchant visit.
生命较低时，提升近战伤害和攻速。|Low HP boosts melee damage and attack speed.
正面20格群体石化10秒。|Petrifies targets ahead for 10s, up to 20 tiles away.
横扫前方多个敌人并击退。|Sweeps and knocks back enemies ahead.
锁链抓敌入笼，持续压伤。|Chains drag a target into the crushing cage.
双骨爪快速近战，抵抗穿刺伤害。|Fast twin-claw melee. Resists piercing.
可蓄力直线冲撞。|Winds up for a straight charge.
移动迅速，承重较弱。|Fast movement, low load capacity.
高耐久，稳定承重。|High durability and reliable load capacity.
适合较轻的魔偶，超重无法起飞。|Lifts lighter golems. Overloaded builds cannot fly.
可承载较重的魔偶，铁处女可俯冲抓捕。|Lifts heavier golems. Iron Maiden gains a capture dive.
远程·弱点|Ranged · Weak Points
智4·护头|Int 4 · Head Guard
智3·吸血|Int 3 · Lifesteal
智2·狂暴|Int 2 · Berserk
智1·机械|Int 1 · Mechanical
尖啸|Screech
支援·石化|Support · Petrify
黄金·智4|Gilded · Int 4
传说·黄金龙焰|Legendary · Sunfire
重3·肉体|Weight 3 · Organic
重3·纯机械|Weight 3 · Mechanical
中2·岩翼机芯|Weight 2 · Stone Wings
中2·高弹|Weight 2 · Elastic
轻1·胶弹|Weight 1 · Glue Shots
轻1·骨爪|Weight 1 · Bone Claws
中2·羽翼|Weight 2 · Wings
黄金·重3|Gilded · Weight 3
传说·重3·龙翼|Legendary · Weight 3 · Dragon Wings
稳2·粘韧·怕寒|Load Capacity 2 · Resilient · Frost-weak
中2·机械|Load Capacity 2 · Mechanical
稳2·高速|Load Capacity 2 · Fast
中2·绝缘宽胎|Load Capacity 2 · Insulated Wheel
脆1·易倒|Load Capacity 1 · Fragile
稳3·战马|Load Capacity 3 · Warhorse
稳3·冰足|Load Capacity 3 · Ice Trail
黄金·稳3·附电|Gilded · Load Capacity 3 · Lightning
传说·稳3·冲锋|Legendary · Load Capacity 3 · Charge
智4·远距|Int 4 · Long Range
轻1·齐射|Weight 1 · Volley
稳2·粘韧|Load Capacity 2 · Resilient
双斧横扫|Twin-axe Sweep
铁链抓捕|Chain Capture
胸弩三连射|Triple Bolt
胶体撞击|Jelly Slam
双瓶投胶|Twin Glue Shot
双骨爪抓击|Twin Bone Claws
前爪抓击|Claw Strike
发条重拳|Clockwork Punch
重型前爪|Heavy Claw Strike
躯干近战|Body Melee
近战放热|Melee Heat Field
定向跃击|Directed Leap
猛禽尖啸|Raptor Screech
龙首吐息|Dragon Breath
炼金自爆|Self-destruct
背后反击|Rear Counter
双面魔眼失重|Janus Gravity Beam
掠袭吸血|Swooping Bite
轮盘冲撞|Wheel Charge
背后反踢|Rear Kick
重装冲锋践踏|Armored Trample
踏霜留冰|Ice Trail
弹簧史莱姆扑击|Spring Pounce
飞行爪击后撤|Swooping Claw
旋翼俯冲抓捕|Rotor Capture Dive
轮盘滚行|Wheel Movement
地面移动|Ground Movement
弹簧跃步|Spring Step
弹簧被压垮|Crushed Springs
断腿爬行|Legless Crawl
起飞／落地|Take Off / Land
翼部超载 · 只能步行|Wings overloaded · Grounded
石翼正面格挡|Stone Wing Guard
发条护甲|Clockwork Guard
蠕足缓冲|Slime Cushion
弹跳避刺|Spike Evasion
弹簧失效|Springs Disabled
后向警戒|Rear Watch
头部蓄力喷火，断头失效。|Charged head breath. Disabled if the head is lost.
转向后用现有躯干武器出手。|Turns and attacks with the current body weapon.
带翼近身咬击，再撤离。|Swoops in for a bite, then pulls back.
实体直线碰撞，可能被盾或墙挡停。|Physical straight-line charge. Shields or walls can stop it.
支持重3躯干的中距直线冲撞践踏。|Mid-range straight trample. Supports weight-3 bodies.
通过弹跳撞击敌人。|Leaps into enemies.
真实接触才结算爪伤，落空也撤离。|Claws deal damage on contact. Pulls back even on a miss.
俯冲后用铁处女结构抓住目标。|Dives in to capture a target in the Iron Maiden.
超过负重，速度和稳定性下降。|Overloaded: reduced speed and stability.
由腿部速度和躯干负重共同决定。|Determined by leg speed and body weight.
整个魔偶免疫地刺伤害；不免疫电击。|The entire golem ignores spikes. No shock immunity.
避刺失效，地面移速降低45%。|Spike evasion disabled. Ground speed -45%.
仅部分躯干在受损后仍能慢速爬行。|Some bodies can still crawl slowly after losing their legs.
展开时停止射弩，背面仍有破绽。|Cannot fire while deployed. Rear remains exposed.
需要展开时间，守住正面但暂停出拳。|Takes time to deploy. Guards the front but stops punching.
重型躯干使避刺失效。|Heavy bodies disable spike evasion.
背后有真实可见威胁时可迅速转向。|Turns quickly toward visible threats behind.
远程攻击瞄准弱点，伤害+10%。|Ranged attacks exploit weak points for +10% damage.
配连弩、飞刀、胶弹或锁链|Pair with bolts, knives, glue or chains.
双侧重力射线让敌人浮空失重|Gravity beams make enemies float.
配活塞/壁炉/雪怪冰足放大撞墙伤|Pistons, fireplaces, and Yeti ice can amplify wall impacts.
近战命中回复躯干生命|Melee hits restore body HP.
配亡灵骨笼或吸血前排续航|Sustain a Bone Cage or lifesteal front line.
残血狂暴，越打伤害与攻速越高|Low HP boosts melee damage and attack speed.
配食人魔/史莱姆近战硬拼|Use an Ogre or Jelly body for a brawling build.
分离滚动爆炸；被毁或引燃会自爆，误伤友军|Release to roll and explode; destruction or ignition triggers a blast that can hit allies
配机械弹簧/蜘蛛足快速贴脸|Springs or spider legs help close the gap.
正面尖啸：打断施法并震开举盾|Frontal screech interrupts casts and breaks guard.
专克骑士与正在蓄力的法师/牧师|Disrupts knights and casting mages or clerics.
对视石化敌人10秒控场|Eye contact petrifies enemies for 10s.
配强力输出魔偶趁石化集火|Damage dealers can exploit petrified targets.
全机攻频+15%，精密稳定输出|All attack rates +15%.
适配任何主力输出躯干|Works with any damage-dealing body.
喷吐持续龙焰，灼烧整条通道|Sustained dragonfire burns along a corridor.
配窄口堵路前排或高耐打躯干|Works behind a choke point or with a durable body.
高血高攻重型近战（重3）|Heavy melee body with high HP and damage (weight 3).
配人马战蹄/黄金履带防压垮|Centaur legs or Gilded Treads support its weight.
锁链抓捕并持续压伤单个敌人|Captures and crushes one enemy at a time.
配重型稳定腿，专抓刺客/牧师|Stable heavy legs support captures of assassins or clerics.
远程三连弩 + 石翼展开挡箭|Three-shot bolts and deployable stone wings.
配高智头部，站拐角/后排输出|A high-intellect head suits a corner or back-line position.
近战强力击退 + 每秒自动回血|Strong melee knockback and passive regeneration.
配地刺/翻板/冰面把人推回陷阱|Knock enemies toward spikes, pits or ice.
8格双臂投胶减速 + 飞刀穿刺|8-tile glue shots slow; knives deal piercing damage.
配地刺/滚石，把人黏在机关上打|Glue holds enemies near spikes and boulders.
轻快双骨爪近战，抵抗穿刺|Light, fast claw melee; resists piercing.
配吸血蝙蝠头或蛛足切后排|Bat heads add sustain; spider legs help reach the back line.
自带羽翼可飞，主动振翼吹退敌人|Built-in flight and a gust that pushes enemies.
配弹簧/蛛足跨房支援与吹飞|Springs or spider legs help reposition for gusts.
高血机械躯 + 金盾减免55%远程伤|High-HP mechanical body; gold guard reduces ranged damage by 55%.
配黄金履带顶在远程火力前方|Gilded Treads support it against ranged fire.
自带龙翼，近战放热并引燃黏胶|Built-in dragon wings; melee heat ignites glue.
配投胶躯或龙爪冲锋打火烧|Allied glue shots and dragon leaps can set up fire attacks.
配中/轻型前排稳步抗线，远离寒霜|Supports light or medium front lines. Keep clear of frost.
轻中躯干免疫地刺，可弹跳扑击|Light or medium builds ignore spikes; jelly builds can pounce.
配地刺海防线实现己方无伤|Move safely through allied spike fields.
高速侧向机动，灵活走位追击|Fast lateral movement for pursuit and repositioning.
配刺客拦截或远程风筝躯干|Works for interception or ranged kiting.
绝缘宽胎高雷抗，高速直线冲撞|Insulated wheel with high shock resistance and a straight charge.
配炸弹头或电陷阱区域突袭|Useful for bomb runs or shock-floor assaults.
极轻高移速（承重1，怕重躯压断）|Very light and fast. Load Capacity 1; heavy bodies can break it.
只配哥布林/亡灵等轻1躯干|Suited to weight-1 bodies such as Goblin Rig or Bone Cage.
稳3战马：背后反踢 + 冲锋践踏|Load Capacity 3: rear kick and trample charge.
配食人魔/铁处女/金躯完美承重|Supports Ogre, Iron Maiden and Gilded bodies.
稳3免疫冻结，沿途铺冰面打滑|Load Capacity 3; freeze-proof legs leave slippery ice.
配史莱姆/狮鹫翼把敌人滑进机关|Jelly knockback or griffin gusts slide enemies toward traps.
配重3前排或水域阵地战|Supports heavy front lines or water-based defenses.
可飞可跃击，冲开周围敌军|Flight and leaps scatter nearby enemies.
配龙躯/重型输出打突袭|Pairs with dragon or heavy bodies for assault builds.
标准魔偶部件|Standard Golem Part
自由搭配头/躯/腿组合|Mix heads, bodies and legs freely.
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();

GameI18n.add({"开箱触发，每1.2秒咬击12点钝伤。宝箱形态免疫电击；两种形态均受火焰和物理伤害。":"Bites for 12 blunt damage every 1.2s after opening. Chest form is shock-immune. Both forms take fire and physical damage."});
