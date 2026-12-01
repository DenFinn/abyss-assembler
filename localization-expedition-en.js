(function(){
 'use strict';
 const pairs=`
采集建材|Gather Supplies
⛏ 采石|⛏ Quarry Stone
🌲 伐木|🌲 Fell Timber
只有关间休整时可以派遣|Send expeditions between stages
请等当前派遣的魔偶回来|Wait for the current expedition to return
请选择尚能行动、未被派出的魔偶|Select available golems that can still move
敌情不明|Unknown Enemy Strength
注意远程敌人的射界，利用墙角与埋伏截击|Watch enemy firing lines. Corners and ambushes can help.
敌军前排较硬，宜用迂回路径与多点火力|Durable enemy front line. Consider flanking and several firing angles.
留意高速敌人绕路偷宝箱|Watch for fast thieves slipping past to steal chests.
铜矿|Copper Ore
银矿|Silver Ore
金矿|Gold Ore
宝石|Gems
遗落魔偶部件|Lost Golem Part
意外矿脉|Unexpected Vein
遗落补给|Abandoned Supplies
拾获冒险者遗落的疗伤药剂 ×1 与建材 +8|Found a Healing Potion ×1 and 8 Materials left by adventurers
古树良材|Ancient Timber
修复剂|Repair Tonic
废弃工具箱|Abandoned Toolbox
采石塌方|Quarry Cave-in
野兽袭扰|Wild Beast Attack
山雨泥泞|Rain and Mud
未知采集任务|Unknown gathering task
请选择采集魔偶|Choose golems to gather
魔偶负载过重，无法带回建材|Golems overloaded; cannot carry materials home
稳推|Steady Advance
远程骚扰|Skirmish
拉远消耗、优先保命：受反击伤 -22%，远程保持安全距离，推进稍慢|Keep your distance and stay safe. Take 22% less counterattack damage; slower advance.
优先集火|Focus Fire
立即撤退|Retreat Now
中止战斗立刻撤离，撤退减伤 25% 并带回已抢战利品|Retreat immediately with stolen loot. Damage taken -25% while withdrawing.
中等|Moderate
可能全军覆没|Entire team may be lost
可能损失大部分|Most of the team may be lost
可能损失小部分|Some golems may be lost
可能损毁部件|Parts may be destroyed
低概率全军覆没|Small chance of losing the entire team
低概率损失大部分|Small chance of losing most golems
低概率损失小部分|Small chance of losing some golems
低概率损毁部件|Small chance of destroyed parts
可能受损，未见永久损失|Damage possible; no permanent losses predicted
未见永久损失|No permanent losses predicted
（低概率全灭）|(Small chance of total loss)
（低概率重损）|(Small chance of heavy losses)
· 稀有部件有损失风险|· Rare Parts at Risk
请选择劫掠目标与参战魔偶|Choose a raid target and golems
只魔偶出发：| golems departed:
当前没有进行中的劫掠|No raid in progress
未知战术指令|Unknown tactic
队伍已在撤退中|Team already retreating
未知劫掠目标|Unknown raid target
劫掠归来|Raid Complete
战术撤退|Tactical Retreat
劫掠失败|Raid Failed
只受损 ·| damaged ·
只战死 ·| destroyed ·
只未归 · 守军倒下| missing · Enemy defenders defeated
· 恶名+|· Infamy +
· 下次守军|· Next Defenders
人| units
城镇务工已取消|Town job cancelled
旧版派遣已取消，魔偶与派遣机会已归还。|Outdated expedition cancelled. Golems and expedition slot refunded.
奇遇|Discovery
意外|Mishap
，出售 +|; sold for +
未发现贵重矿物|No valuable minerals found
⚡潜伏就位!|⚡ Ambush Ready!
🛡 驻防就位!|🛡 Defender in Position!
商队护卫|Caravan Guard
商会守卫|Depot Guard
金库守卫|Treasury Guard
重弩塔|Heavy Ballista
雇佣兵|Mercenary
破门|Breach
开锁|Pick Lock
采集归来|Gathering Complete
采集完成|Gathering Complete
返回休整|Back to Estate
劫掠|Raid
采集|Gather
出征|Depart
金币收益|Gold Earned
获得建材|Materials Gained
收益|Earnings
损伤|Damage
损失|Losses
预计收益|Expected Earnings
风险评估|Risk Assessment
守军倒下|Defenders Down
守军全灭|Defenders Defeated
胜利|Victory
失败|Defeat
成功|Success
撤退中|Retreating
逃离|Escape
破门中|Breaching
战利品已带回|Loot Brought Home
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
