(function(){
 'use strict';
 const pairs=`
无特殊伤害抗性|No special damage resistances
七种伤害均无额外抗性或易伤。|No extra resistance or weakness to any of the seven damage types.
受到{{0}}伤害减少{{1}}%|{{0}} damage taken -{{1}}%
受到{{0}}伤害增加{{1}}%|{{0}} damage taken +{{1}}%
{{0}}；仅对实际命中的部件生效|{{0}}; applies only to the part hit
抗{{0}}%|Resist {{0}}%
弱{{0}}%|Weak {{0}}%
{{0}} 抗{{1}}%|{{0}} Resist {{1}}%
{{0}} 弱{{1}}%|{{0}} Weak {{1}}%
{{0}}伤害抗性|{{0}} Damage Resistance
🎯护头 · 免1.7倍|🎯 Head Guard · No ×1.7 Multiplier
直接头部攻击不会受到其他头部常见的1.7倍额外伤害。|Direct head hits ignore the usual ×1.7 head damage multiplier.
这个部件被冻结后，其主动能力停用，依赖该部件的技能中断；各部件独立计时，其他部件仍可行动。|Freezing disables this part and interrupts its skills. Each part has its own timer; other parts can still act.
腿接触电源后：电流按此比例传向躯干，再由躯干电抗结算伤害。金属腿可以自身不受电伤，却仍传电。|Shock travels from the legs to the body at this rate, then body resistance applies. Metal legs can take no shock damage themselves yet still conduct.
⚡导电 {{0}}%|⚡ Conductivity {{0}}%
🎯 双面魔眼头不吃常见的1.7倍头部命中倍率。范围寒冷只造成少量附带伤害。|🎯 Janus Head ignores the usual ×1.7 head-hit multiplier. Area frost causes only minor incidental damage.
🎯 直接命中头部通常受到1.7倍伤害；范围寒冷只造成少量附带伤害。|🎯 Direct head hits usually deal ×1.7 damage. Area frost causes only minor incidental damage.
防御／支援|Defense / Support
攻击：{{0}}|Attacks: {{0}}
移动：{{0}}|Movement: {{0}}
防御／支援：{{0}}|Defense / Support: {{0}}
翼部载重：{{0}} / {{1}}{{2}}|Wing Load: {{0}} / {{1}}{{2}}
（可飞；轻型更快）|(Can Fly; Lighter Is Faster)
（超载无法起飞）|(Overloaded; Cannot Fly)
{{0}}　· 仅预览动作；实战受距离、地形与敌方行动影响。|{{0}} · Action preview only. Range, terrain and enemies affect real combat.
龙躯自带翅膀，不能再装外挂翼|Dragon body has built-in wings; cannot add others
可试演已获得的翅膀；不代表已经装在魔偶上|Preview discovered wings without fitting them to a golem
魔偶 · {{0}}|Golem · {{0}}
冒险者生命 {{0}}/{{1}}|Adventurer HP {{0}}/{{1}}
对视威慑 · 动作{{0}}%|Intimidated · Action Speed {{0}}%
Aldren 当前无法施法|Aldren cannot cast now
解除战术暂停后施法|Resume battle to cast
先让 Aldren 站稳、结束休息或工作|Aldren must stop moving, resting, or working first
秘法弹|Arcane Bolt
秘法弹冷却中|Arcane Bolt Cooling Down
请指定释放方向|Choose a direction
秘法弹已沿指定方向发射|Arcane Bolt fired
尚未学会该魔法|Spell not learned
Aldren 需在未暂停的战斗中站稳后施法|Aldren must stand still in an unpaused battle to cast
魔法冷却中|Spell Cooling Down
范围内没有可强化的魔偶|No eligible golems in range
范围内没有可命中的冒险者|No adventurers in range
个目标| targets
请先让 Aldren 停下当前行动|Stop Aldren's current action first
请选择射击方向|Choose a firing direction
已设定持续射击方向|Sustained fire direction set
已停止持续射击|Sustained fire stopped
精密演算|Precision Engine
胶体再生|Jelly Regeneration
弹簧避刺|Spring Spike Evasion
胶足缓冲与再生|Slime Cushion & Regeneration
扎根驻守|Braced Position
部件已损毁|Part Destroyed
部件冻结|Part Frozen
魔偶失能|Golem Disabled
失能|Disabled
秒间隔|s interval
点| points
伤害|Damage
斩击|Slash
钝击|Blunt
穿刺|Pierce
近身重击|Heavy Melee Strike
狮鹫爪击|Griffin Claws
日冕龙爪击|Sunfire Dragon Claws
重拳|Heavy Punch
远程命中伤害+10%|Ranged Hit Damage +10%
双面凝视|Janus Gaze
双侧群控 · 失重|Two-way Area Control · Weightless
近战吸血|Melee Lifesteal
近战命中最多恢复2点躯干生命|Melee Hits Restore up to 2 Body HP
按实际造成的生命伤害回血。|Healing is based on actual HP damage dealt.
总生命低于60% · 近战伤害、攻击频率+10%|Below 60% Total HP · Melee Damage and Attack Rate +10%
当前：|Current:
已激活|Active
未激活|Inactive
中心|Center
火焰|Fire
· 半径|· Radius
石化凝视|Petrifying Gaze
群体石化 · 10秒|Area Petrify · 10s
正面20格对视0.6秒；伤害减半，可救援，解除后免疫5秒。无施放冷却。|Eye contact for 0.6s within 20 tiles ahead. Petrified targets take half damage and can be rescued. 5s immunity on release. No cast cooldown.
· 冷却|· Cooldown
正面4格扇形声波；打断施法与救援、震开正面举盾并击退。|4-tile frontal screech. Interrupts casts and rescues, breaks frontal guard and knocks back.
（全程命中） ·|(Full Duration) ·
段| hits
格；蓄力| tiles; wind-up
秒，冷却|s, cooldown
秒；可被遮挡、打断或镜面反射。|s; can be blocked, interrupted or reflected by mirrors.
周围目标承受{{0}}%吐息伤害。|Nearby targets take {{0}}% breath damage.
躯干与腿部攻击频率+15%|Body and Leg Attack Rates +15%
不改变移动速度、单次伤害、武技冷却或控制时长。|Does not change movement speed, damage per hit, technique cooldowns or control duration.
基础攻击+17 · 躯干生命上限+59|Base Attack +17 · Max Body HP +59
初始护盾20点。|Starts with 20 Shield.
基础攻击+1|Base Attack +1
两件黄金部件。|Two gilded parts.
胸甲三连弩|Triple Bolt
残躯单发弩|Single Bolt (Damaged)
停稳后射击，再装填；友军和墙可挡住箭矢。|Stops to fire, then reloads. Allies and walls block bolts.
断腿后仅保留单发。|Only single shots remain after losing legs.
石翼掩护|Stone Wing Guard
选择石翼策略后自动展开：准备0.4秒，持续1.8秒，冷却{{0}}秒；期间停火，拦截后伤害最低为1点。|With Stone Wing Guard selected: 0.4s wind-up, 1.8s duration, {{0}}s cooldown. Holds fire while guarding. Blocked hits deal at least 1 damage.
需要完整头腿|Requires Intact Head and Legs
胶区3.6秒，移速−45%；引燃后每秒4火伤，持续3秒。|Glue lasts 3.6s, slowing movement by 45%. Burning glue deals 4 fire damage per second for 3s.
双刀投掷|Twin Knives
与胶弹独立冷却。|Independent cooldown from glue shots.
躯干攻击|Body Attack
扇形横扫，多目标；后续目标基础伤害{{0}}点。|Frontal cleave hits multiple targets. Secondary targets take {{0}} base damage.
近身强力击退。|Strong close-range knockback.
敌人贴身时使用。|Used against nearby enemies.
超载额外4伤，自身眩晕1.2秒。|Overload adds 4 damage and stuns the golem for 1.2s.
另加5火伤。|Adds 5 fire damage.
锁链抓捕|Chain Capture
金盾防御|Gold Guard
战斗及布防均有效；损毁后失效。|Works in battle and preparation. Disabled when destroyed.
重型躯干超载，不能冲撞|Heavy Body Overload · Cannot Charge
免疫地刺伤害|Spike Immunity
重躯压垮弹簧|Heavy Body Crushes Springs
弹跳扑击|Pounce
弹跳接近并强力击退，撞墙中止。|Pounces toward a target with strong knockback. Walls stop it.
腿部完好时生效；每秒恢复腿部生命上限的1.5%。|Requires intact legs. Restores 1.5% max leg HP per second.
龙爪俯冲|Dragon Dive
飞行时俯冲接触攻击，之后回撤；回撤后冷却{{0}}秒；盾牌可挡。|Dives for a contact attack while flying, then pulls back. {{0}}s cooldown after withdrawal. Shields can block it.
需要可飞行的翅膀|Requires Working Wings
3分钟冰面 · 免疫腿部冻结|3-minute Ice Trail · Freeze-proof Legs
侧向机动|Sidestep
主动 · 最远侧移1.5格|Active · Sidestep up to 1.5 Tiles
重躯无法侧移|Heavy Bodies Cannot Sidestep
驻守时受到的击退力度降低50%|Knockback -50% While Holding
不减少伤害或眩晕。移动、飞行或腿部冻结时失效。|Does not reduce damage or stun. Disabled while moving, flying or frozen.
敌人贴近背后1.35格时自动后踹并强力击退，不打断正面攻击。|Automatically kicks enemies within 1.35 tiles behind, with strong knockback. Does not interrupt frontal attacks.
支持重3躯干；中距2–4.5格直线冲锋撞击并击退。|Supports weight-3 bodies. Straight charge from 2–4.5 tiles with impact and knockback.
振翼吹袭|Wing Gust
主动 · 吹退前方2.5格内敌人|Active · Pushes Enemies within 2.5 Tiles Ahead
近战命中后3秒 · 近地1格 · 每秒2点火伤|3s after Melee Hit · 1-tile Area · 2 Fire Damage/s
主动 · 16点钝击 · 半径1.3格 · 冷却{{0}}|Active · 16 Blunt · Radius 1.3 Tiles · Cooldown {{0}}
龙焰余烬|Dragonfire Embers
地面燃烧3秒 · 每秒3点火伤|Ground Burns for 3s · 3 Fire Damage/s
地面敌我单位均受伤（喷火者除外），重叠火区伤害不叠加。|Hits all ground units except the caster. Overlapping fire does not stack.
当前无法飞行|Cannot Fly Now
飞行吸血掠袭|Swooping Lifesteal
接近咬击，吸血后撤离。|Swoops in, bites for lifesteal, then withdraws.
重载俯冲抓捕|Heavy Capture Dive
俯冲碰撞后拖拽入笼，正面盾牌可挡。|Dive contact drags the target into the cage. Frontal shields can block it.
飞行近战掠袭|Aerial Melee Swoop
飞行接近、攻击、回撤。|Fly in, attack, withdraw.
飞行远程战术|Aerial Ranged Tactics
飞行时可与敌人拉开距离|Can keep distance from enemies while flying
连弩仍需停稳后射击。|Bolts still require stopping to fire.
埋伏突袭|Ambush
首次突袭，眩晕1.1秒。|First ambush stuns for 1.1s.
部件条件不足|Part Requirements Not Met
近身范围攻击。|Close-range area attack.
自动施展护盾。|Automatically grants a shield.
躯干生命|Body HP
战斗及布防均有效。|Works in battle and preparation.
鳞甲放热 · 近身灼烧|Radiant Scales · Nearby Burning
技能冷却中|Skill Cooling Down
振翼吹袭 · 展翼|Wing Gust · Spreading Wings
侧向机动 · 移动中|Sidestep · Moving
日冕龙腿 · 定向跃击蓄力|Sunfire Legs · Leap Wind-up
振翼吹袭 · 收翼|Wing Gust · Folding Wings
日冕龙腿 · 定向跃击|Sunfire Legs · Directed Leap
原地胶体撞击|Stationary Jelly Slam
龙躯爪击|Dragon Body Claws
黄金龙爪击|Sunfire Dragon Claws
躯干挥击|Body Strike
连弩|Burst Bolts
投胶／飞刀|Glue / Knives
锁链|Chain
⚡ 攻击附电|⚡ Lightning Imbue
双面失重射线|Janus Gravity Beam
请先选中一只魔偶|Select a golem first
该魔偶没有可用的飞行翼|This golem has no usable wings
⬇ 手动降落地面|⬇ Land
当前无法指定技能目标|Cannot choose a skill target now
请先选中一只在场魔偶|Select a golem on the field
该魔偶不具备此技能|This golem does not have that skill
请点击一名存活的冒险者|Choose a living adventurer
目标超出尖啸射程|Target outside screech range
视线被墙体阻挡|Wall blocks line of sight
🦅 蓄力猛禽尖啸|🦅 Screech Wind-up
正在对目标释放猛禽尖啸|Using Raptor Screech on target
当前无法下达射界命令|Cannot set firing direction now
魔偶正在执行其他动作|Golem busy with another action
请点击释放方向|Choose a direction
当前动作尚未完成|Current action unfinished
龙翼正在收回|Dragon wings folding
落地后需要短暂恢复|Recovering after landing
已记住方向；按冷却持续释放|Aim saved. Repeats as cooldown allows.
已记住方向；执行一次技能|Aim saved. Uses the skill once.
请选择在场魔偶|Choose a golem on the field
恢复自动驻守，保留上次瞄准方向|Automatic hold restored. Last aim direction retained.
❄对应部件冻结 · 等待解冻|❄ Required Part Frozen · Waiting
固定射界 ·|Fixed Aim ·
定向释放 ·|Directed Cast ·
· 装填中|· Reloading
· 冷却中|· Cooling Down
锁链回收中 · 等待释放|Retrieving Chain · Waiting
本关蝠翼已领取|Bat Wings already claimed this stage
🦇 +1 蝠翼组件|🦇 +1 Bat Wings
宝箱已开启或不存在|Chest already opened or missing
先左键拿起宝箱，放到闪光格，再右键打开|Left-click to pick up the chest, place it on the glowing tile, then right-click to open.
仅在布防阶段可拆除空宝箱|Remove empty chests during preparation
只能拆除已开启的空宝箱|Only opened, empty chests can be removed
寝室被攻破！地下城沦陷。|Bedchamber breached! The dungeon has fallen.
防守结束，已将掉落的摇奖机搬回原位。|Battle over. Dropped slot machine returned to its place.
最后一批入侵者已退去。公会团长带着几名冒险者来到大门外。|The last attackers withdrew. The guild leader and a few adventurers approach the gate.
曾被抢走|Previously Stolen
仍在|Still Here
Aldren 婉拒了提议。双方不再交战，冒险者离开。|Aldren declined. Both sides stopped fighting, and the adventurers left.
🕊 年轻冒险者开口解围！双方放下武器，Aldren 决定换一种活法。|🕊 The young adventurer spoke up! Both sides lowered their weapons, and Aldren chose a new life.
⚔ 最终讨伐开始！|⚔ Final Assault Begins!
⚔ 对峙无果！最终决战在寝室前爆发！|⚔ Talks Failed! Final Battle at the Bedchamber!
完成第7关守卫战后，才可与冒险者和解|Finish stage 7 before making peace
🕊 双方达成和解，Aldren 决定换一种活法。|🕊 Peace agreed. Aldren chose a new life.
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
