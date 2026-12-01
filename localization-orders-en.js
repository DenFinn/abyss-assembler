(function(){
 'use strict';
 const pairs=`
只能在布防或战斗中指定座位|Choose seats during preparation or battle
这不是能坐的完好座椅；损坏的沙发需要修复|Not a usable seat. Repair damaged furniture first.
找不到可以坐下的角色|No unit available to sit
该角色正在操作摇奖机或无法走路|Unit is using the slot machine or cannot walk
🪑 已坐下|🪑 Seated
南方|South
右侧|Right
左侧|Left
🪑 正沿路走向座椅|🪑 Walking to Seat
座位已有人，或者没有可到达的坐下位置|Seat occupied or unreachable
只能在宅邸布防或战斗中移动 Aldren|Move Aldren during preparation or battle
Aldren 已无法行动|Aldren cannot act
Aldren 正在操作摇奖机，不能同时移动|Aldren is using the slot machine and cannot move
目标不是能行走的地面|Choose walkable ground
Aldren 改为原地待命|Aldren is standing by here
Aldren 原地待命|Aldren Standing By
道路被墙或门阻断，Aldren 不会穿墙|Wall or gate blocks the route
Aldren 改为执行其他指令|Aldren switched to another order
👑 Aldren 正沿道路前往指定位置；移动中可能被勇者攻击。|👑 Aldren is following the route. Enemies can attack him along the way.
Aldren 正沿道路前往指定位置|Aldren following the route
只能在布防时修复浴池|Repair the bath during preparation
浴池已经修好|Bath already repaired
这里没有温泉浴池|No hot spring here
修复浴池需要4建材|Bath repair costs 4 Materials
♨ 浴池修复完成，Aldren 可以在布防期间泡澡休息。|♨ Bath repaired. Aldren can bathe during preparation.
浴池已修好|Bath Repaired
只能在战前改造温泉|Convert the spring before battle
地图上没有温泉房|No hot spring room on this map
先修好温泉管道（4建材），才能改接熔岩|Repair the pipes for 4 Materials before converting to lava
已经是熔岩池|Already a lava pool
已经是温泉|Already a hot spring
🌋 玩家主动将温泉改接地热熔炉：池中敌我持续灼烧，Aldren 暂时不能泡澡。|🌋 Bath converted to lava. Burns allies and enemies. Aldren cannot bathe here.
♨ 玩家关闭熔岩阀门并恢复温泉，可以再次泡澡。|♨ Hot spring restored. Bathing available again.
🌋已改造为熔岩房|🌋 Converted to Lava Room
♨已恢复温泉房|♨ Hot Spring Restored
🌋Aldren 踩入熔岩 -10|🌋 Aldren Stepped in Lava -10
🌋岩浆灼烧|🌋 Lava Burn
🌋岩浆误伤|🌋 Allied Lava Damage
⚠看见熔岩池|⚠ Lava Pool Spotted
只能在布防阶段泡澡|Bathe during preparation
先修复浴池，再让 Aldren 泡澡|Repair the bath before bathing
已改造熔岩房；先恢复温泉才能泡澡|Restore the lava room to a hot spring before bathing
Aldren 现在无法泡澡|Aldren cannot bathe now
Aldren 正在前往温泉或泡澡|Aldren already bathing or on his way
♨ Aldren 沿路前往温泉，泡澡恢复沿用床铺休息的每秒6HP；移动或迎敌会退出。|♨ Aldren goes to bathe, restoring 6 HP/s. Moving or starting battle ends the bath.
Aldren 正走向温泉|Aldren walking to hot spring
Aldren 开始泡澡|Aldren started bathing
浴池没有可到达的位置，请检查道路或占用|Bath unreachable. Check the route and nearby units.
只能在布防阶段去寝宫休息；战斗中请使用血药|Rest in bed during preparation. Use potions in battle.
Aldren 已经倒下，休息不能复活|Aldren has fallen. Rest cannot revive him.
Aldren 正在操作摇奖机，不能同时休息|Finish using the slot machine before resting
Aldren 正在前往寝宫或休息|Aldren already resting or on his way
🛏 Aldren 前往寝宫床边休息。布防期间每秒回复6HP，迎敌或移动会中断。|🛏 Aldren goes to bed, restoring 6 HP/s during preparation. Moving or battle interrupts rest.
Aldren 正走向寝宫床边|Aldren walking to bed
Aldren 已开始休息|Aldren started resting
寝宫床边没有可到达的位置；请检查通道是否被墙或家具挡住|Bed unreachable. Check for walls or furniture blocking the route.
♨ Aldren 已进入温泉泡澡。|♨ Aldren entered the bath.
💤 Aldren 已躺到床上休息。|💤 Aldren went to bed.
💚 恢复完毕|💚 Fully Healed
💚 Aldren 已泡澡恢复至满血；移动或开战将退出温泉。|💚 Aldren fully healed. Moving or battle ends the bath.
💚 Aldren 已经休息恢复至满血，仍可躺着；移动或开战将起身。|💚 Aldren fully healed. He can stay in bed; moving or battle wakes him.
Aldren 的号令只在勇者来袭时可用|Rally is available only during battle
Aldren 已无法发号施令|Aldren cannot rally
Aldren 需先站稳，不能边走边发号令|Aldren must stand still to rally
号令目标太远，需要 Aldren 靠近到6格内|Rally target must be within 6 tiles of Aldren
请指定能行走的集结位置|Choose walkable ground to rally
号角范围内没有能走到该处的己方魔偶；先靠近或派驻魔偶|No golems in rally range can reach that point. Move closer or station some nearby.
🪑 椅子已损坏，Aldren 起身。|🪑 Seat damaged. Aldren stood up.
⚠ Aldren 的前进路线被阻挡，已停止移动。|⚠ Aldren's route blocked. Movement stopped.
翅膀已损坏，无法飞到球顶；请修复或更换翅膀|Repair or replace damaged wings to fly onto the boulder
这只魔偶没有可飞行的翅膀，无法登顶踩球|This golem needs working wings to mount the boulder
魔偶当前无法起飞，请检查头腿、冻结、眩晕与携带物|Cannot take off. Check head, legs, control effects and cargo.
魔偶正在踩滚或离开球顶|Golem already rolling or leaving the boulder
石球出口被关闭的门挡住，请先打开出口的门|Open the gate blocking the boulder's exit
石球周围没有容纳球身的出口，请先移开挡路物或拆墙|No exit wide enough for the boulder. Clear objects or remove walls.
飞向球顶的路线被墙或关闭的门挡住，请先打开通路|Clear the flight path to the boulder
球顶已有另一只魔偶正在作业|Another golem is already on the boulder
魔偶前往球顶|Golem Approaching Boulder Top
🪽 起飞前往球顶|🪽 Flying onto Boulder
已下令飞到球顶，向空处踩滚脱困|Ordered to fly onto the boulder and roll it toward clear ground
踩滚球结束 · 已离开石球|Rolling Complete · Left Boulder
🪽 飞向球顶|🪽 Flying onto Boulder
🪨 落脚球顶|🪨 Landing on Boulder
🪨 球顶踩滚 · 向空处脱困|🪨 Rolling Boulder toward Clear Ground
🪽 离开球顶 · 寻找落点|🪽 Leaving Boulder · Seeking Landing
失去飞行能力 · 沿球面滑落|Flight Lost · Sliding off Boulder
球顶等待 · 落点被挡|Waiting on Boulder · Landing Blocked
🪽 降落|🪽 Landing
只能在布防或战斗时推动|Push during preparation or battle
请选择在场魔偶和自由圆石|Choose a golem and a free boulder
魔偶当前无法施力|Golem cannot push now
推石站位被墙或物体阻挡|Push position blocked
魔偶收到推石指令|Boulder push ordered
前往圆石背面|Moving Behind Boulder
已下令推动圆石；方向由魔偶所在一侧决定|Push ordered. Direction depends on which side the golem approaches from.
推石中断|Push Interrupted
无法继续推动|Cannot Keep Pushing
推石完成|Push Complete
圆石已推出|Boulder Pushed
无法到达推石位置|Cannot reach push position
圆石已滚出推力范围|Boulder rolled out of reach
接近圆石|Approaching Boulder
推石站位受阻，请换一侧|Push position blocked. Try another side.
推石路径被挡|Push path blocked
仅在布防或战斗时可下令|Give orders during preparation or battle
请先选中一只未挂载的在场魔偶|Select a golem on the field that is not hanging from a rail
正在摇奖，完成后会恢复原任务|Spinning. Will resume the previous order afterward.
只能在战斗中主动引爆|Manual detonation is available only in battle
必须有完好的炼金炸弹头|Requires an intact Bomb Head
炸弹头冻结，不能主动引爆|Bomb Head frozen; cannot detonate manually
炸弹已经在倒计时|Fuse already lit
💣主动引爆倒计时|💣 Detonation Countdown
💣 1秒！|💣 1 Second!
魔偶收到新的战术指令|New tactical order received
护卫 Aldren 的命令只在宅邸且 Aldren 存活时生效|Guard Aldren only works at the estate while Aldren is alive
受损或眩晕魔偶无法接下护卫任务|Damaged or stunned golem cannot guard now
Aldren 附近没有可到达、未被占用的护卫位置；先清理道路|No reachable clear guard position near Aldren. Clear the area.
🛡 护卫 Aldren · 正在沿路就位|🛡 Guarding Aldren · Following Route
魔偶断腿，暂不能切换移动策略|Cannot change movement tactics with broken legs
请在地图上设置两个巡逻点|Choose two patrol points
两个巡逻点至少相隔一格|Patrol points must be at least one tile apart
巡逻点之间没有可达道路|No route between patrol points
自由行动 · 游走与追敌|Roam · Wander and Pursue
巡逻 · 沿指定路线往返|Patrol · Follow Assigned Route
未知命令|Unknown order
断腿魔偶不能追击敌人；仍可右键地面尝试爬行|Legless golems cannot pursue. Right-click ground to try crawling.
只剩躯干的魔偶无法移动，只能等待近处散件或失去动力|A lone body cannot move; it can only wait for nearby parts or run out of power.
请选择一名仍在战斗的勇者|Choose an adventurer still in combat
目标超过 6 格追击范围，请先移动接近|Target beyond 6-tile pursuit range. Move closer first.
请选择有效位置|Choose a valid position
没有可达路径，墙体、圆石或机关挡住了道路|No route. Walls, boulders or mechanisms block the way.
双臂慢爬 · 只要躯干存活就可持续|Arm Crawl · While Body Survives
移动中 · 到达后驻守|Moving · Hold on Arrival
追击指定目标|Pursuing Assigned Target
优先攻击 · 最多追击 6 格|Priority Target · Pursue up to 6 Tiles
道路受阻 · 等待通路或新命令|Route Blocked · Waiting for Path or Orders
道路受阻 · 请绕开障碍|Route Blocked · Go Around
只能在布防或战斗时丢弃|Drop cargo during preparation or battle
魔偶已经不在场|Golem no longer on the field
请先从携带物列表中选择要丢弃的一件|Choose an item from Cargo to drop
📦 已丢弃{{0}}|📦 Dropped {{0}}
主动卸货|Unload
📦 已丢弃所选零件，载重{{0}}|📦 Part Dropped · Load {{0}}
这件携带物已不存在，请重新选择|Cargo item no longer exists. Choose again.
📦 储藏室入库|📦 Delivered to Storage
📦 入库|📦 Stored
📦 魔偶抵达储藏室，归还{{0}}件携带物。|📦 Golem reached Storage and returned {{0}} items.
布防或战斗阶段才能移动归还|Deliver cargo during preparation or battle
没有携带物需要归还|No cargo to return
已在储藏室完成归还|Cargo returned to Storage
超重无法移动，请先丢弃一件|Overloaded. Drop an item to move.
无法找到储藏室|Storage not found
到储藏室的路被堵住|Route to Storage blocked
📦 前往储藏室卸货|📦 Returning Cargo to Storage
当前不能移动|Cannot move now
已分配不同驻守位置|Separate defensive positions assigned
附近没有可达空位|No reachable clear position nearby
只能在布防或交战时下令|Give orders during preparation or battle
未知队列动作|Unknown queued action
目标位置无效|Invalid target position
这件增幅道具已不在地上|Augment no longer on the ground
地面部件已消失|Dropped part no longer exists
这里不能通行|Cannot pass here
队列指令不可达：{{0}}|Queued order unreachable: {{0}}
⚠ 负重不足，丢弃零件或先去储藏室|⚠ Overloaded. Drop parts or return to Storage.
🔧 正在补装：{{0}}|🔧 Fitting: {{0}}
📦 正在拾取：{{0}}|📦 Recovering: {{0}}
🔧 补装成功|🔧 Part Fitted
🔧 已将缺失的{{0}}补装到身上|🔧 Missing {{0}} Fitted
📦 已拾取 · 携带{{0}}件（载重{{1}}）|📦 Recovered · {{0}} Items (Load {{1}})
· ⚠超重，必须丢弃|· ⚠ Overloaded; Drop Cargo
✦ 拾获{{0}}|✦ Found {{0}}
公会|Guild
只能在交战时夺件|Recover battlefield parts during battle
请选择存活魔偶和完好的散落零件|Choose a living golem and an intact dropped part
只能派完整且清醒、没有被占用的魔偶夺件|Choose an intact, conscious, idle golem
这只魔偶已经携带一件零件，一次只能带一件|This golem already carries a part; one at a time
残件隔着障碍物，不能凭空拾取|Obstacle blocks access to the part
📦 前往地面残件 · 准备携带|📦 Approaching Dropped Part
⚠夺件中止 · 目标失效或失去行动能力|⚠ Recovery Cancelled · Target Lost or Golem Disabled
📦 正在赶往散件|📦 Approaching Dropped Part
⚠失去拾件位置|⚠ Recovery Position Lost
📦 拾取并固定残件|📦 Securing Recovered Part
📦 携带一件受损残件 · 存活至交战结束可入库|📦 Carrying Damaged Part · Survive Battle to Store
📦 夺件成功|📦 Part Recovered
魔偶拾起一件散落零件。|Golem recovered a dropped part.
无效部位|Invalid part slot
仅在迎敌阶段可换装|Battlefield refits are available only in battle
魔偶需完整、清醒、空手并已着地；断肢仍走自动自救|Requires an intact, conscious, empty-handed, grounded golem. Missing limbs use automatic recovery.
零件不可达，不能隔墙瞬间换装|Part unreachable. Cannot refit through walls.
中断 · 零件失效或魔偶失能|Interrupted · Part Lost or Golem Disabled
中断|Interrupted
完成!|Complete!
；旧零件原编号、残余 HP 落地，新零件即时生效。|; old part dropped with its remaining HP. New part active immediately.
❄躯干冻结 · 操作中断|❄ Body Frozen · Interrupted
❄行动部件冻结|❄ Required Part Frozen
⛓️铁处女正在关笼压伤|⛓️ Cage Crushing
待命区驻留|Waiting in Reserve
前往待命区|Returning to Reserve
🚪 正前往控制把手|🚪 Approaching Handle
🚪 门洞有人 · 暂停关门|🚪 Doorway Occupied · Closing Paused
接上腿后停止爬行|Legs Fitted · Crawl Ended
失去头部，停止爬行|Head Lost · Crawl Ended
爬行已到目标附近|Crawl Target Reached
自动接上腿，停止爬行|Legs Recovered · Crawl Ended
移动受阻 · 反击后继续移动|Blocked · Counterattack, Then Continue
目标位置被占据 · 等待通路|Position Occupied · Waiting
拦截探子 · 跟随目标|Intercepting Scout · Following Target
旧友军交战命令已取消 · 原地驻守|Old Allied Attack Order Cancelled · Holding
目标结束 · 原地驻守|Target Gone · Holding
目标结束或超出追击范围 · 返回驻点|Target Gone or Out of Pursuit Range · Returning
原地远程狙击指定目标|Stationary Fire at Assigned Target
靠近适合的攻击距离|Moving into Attack Range
正在攻击指定目标|Attacking Assigned Target
接近指定目标 · 最多追击 6 格|Approaching Target · Pursuit Limit 6 Tiles
巡逻 · 沿路线往返|Patrol · Following Route
自由行动 · 自主游走|Roam · Wandering
🛡 护卫 Aldren · 正在就位|🛡 Guarding Aldren · Repositioning
🛡 护卫 Aldren · 监视近身威胁|🛡 Guarding Aldren · Watching for Threats
驻守 · 返回驻点 / 警戒|Hold · Returning to Post / Watching
警戒 · 留意附近敌人|Watching for Nearby Enemies
贴墙侧移 · 寻找射界|Sidestepping Along Wall · Seeking Shot
无法移动 · 就地作战|Immobile · Fighting in Place
轮盘准备直线冲锋|Preparing Straight Charge
近距应急射击 · 正面暴露|Close-range Emergency Shot · Front Exposed
拉开距离，寻找射击位置|Pulling Back for Firing Position
绕开遮挡，寻找射界|Moving Around Obstruction for Shot
🕷蛛足侧翼绕行 · 暴露于射界|🕷 Flanking · Exposed to Fire
受击反击|Counterattacking
自主接敌 · 正在攻击|Engaging Nearby Enemy
接近射击距离|Moving into Firing Range
主动接近附近敌人|Approaching Nearby Enemy
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
