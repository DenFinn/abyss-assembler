(function(root){
'use strict';
// Presentation descriptions only. Eligibility/casts/resources remain owned by
// DungeonSim.heroDefaultBuild and HERO_SKILLS. Appearance A/B is independent
// of combat build A/B; neither identity nor rank grants all skills.
const skills={
 brace:['shield_guard','举盾防御','defense','抬盾护住胸腹，重心压低，盾面朝向威胁。'],
 guard_ally:['shield_escort','护卫线','movement','持盾侧移到队友前方，实体移动，不瞬移。'],
 shield_bash:['shield_bash','盾击','melee','盾臂收紧蓄力，蹬地送肩，把盾面推向近处目标。'],
 shockwave:['shield_shockwave','范围震波','melee','下蹲蓄力后盾面／剑柄向下震地，冲击从地面向外传播；不冒电弧。'],
 ward_scroll:['ward_item','符文屏障','item','取出具名防护符文并朝目标路线激活；这是屏障道具，不是回城卷轴。'],
 sneak:['dagger_sneak','近身偷袭','melee','低姿靠近、压肩蓄力，匕首向目标头部／背后突刺。'],
 danger_step:['danger_step','险步','movement','脚掌蹬地、压低身体侧跃／侧步，脚步落地恢复平衡；不得瞬移或隐身。'],
 smoke:['smoke_throw','烟瓶脱身','item','单手摸腰取瓶、向脚边投掷，烟雾在落点产生；身体沿真实路径撤开。'],
 floor_probe:['floor_probe','探杆查板','tool','收刃、取探杆、屈膝观察，杆尖触地并按压接缝，再收回工具；没有施法光环。'],
 fan_stab:['dagger_fan','疾风连击','melee','双匕交替前刺、肩肘连贯跟随；视觉连刺不增加实际伤害次数。'],
 ember:['ember_cast','火星弹','cast','持杖稳步，空手引导小火星后推出，弹体在真实释放时产生。'],
  fireball:['fireball_cast','火球术','cast','比火星弹更明显的聚能与前送，火球脱手／杖端后独立飞行；落点爆炸预警另算。'],
  frost_bolt:['ember_cast','霜晶术','cast','法杖引导定地点施法，0.7秒后预警圈中的冰晶爆发，寒冷伤害，不可被反射镜转向。'], stone_wall:['stone_wall_cast','石盾','terrain','法杖压地、空手向上托举，石墙在目标路线长出，不能粘在角色身上。'],
 rain_shower:['rain_cast','祈雨','terrain','仰头举杖引导，空手向上张开；雨落在目标区域，角色不变成蓝色火法。'],
 stone_path:['stone_path_cast','岩板铺路','terrain','蹲身以杖／空手点向前方地面，沿路导引铺板；不是投掷火球。'],
 earth_ramp:['earth_ramp_cast','岩脊','terrain','深压重心再抬杖牵引，前方地面沿指定方向隆起。'],
 first_aid:['first_aid','止血治疗','medical','收起武器，单膝跪地取医疗包、按压伤处并处理绷带。'],
 rescue:['rescue','战场救护','medical','在倒地队友身边跪下，扶肩检查、按压并包扎，最后收手；不得远程抬手复活。'],
 blessing:['blessing','护佑祷文','cast','手握圣徽靠近胸口，再把另一手朝队友张开，暖色护佑送向目标。'],
 group_heal:['group_heal','范围治疗','cast','张臂展现圣徽并缓缓抬起，治疗波从圣徽扩散；不复活昏迷队友。'],
 ward:['ward','护身术','cast','圣徽举至眼前，空手向目标立掌，护盾在目标处展开。'],
 hammer:['hammer_strike','重锤破坏','melee','双手提锤、扭腰蓄力，向目标腿部落锤，再拖回锤头恢复站姿。'],
 dismantle:['dismantle','定点拆机','tool','放稳锤子，蹲下取工具夹住卡榫、旋拧／撬开，再收回工具；不是施法或砸机关。'],
 ground_slam:['ground_slam','震地击','melee','双手将锤举高，弯膝重砸地面，冲击从锤头落点向外扩散。'],
 slam_wave:['slam_wave','裂地震波','melee','更深蹬腿蓄力、锤头高举后重落，锤身和手同步，不能变成火球。'],
 aim:['bow_shot','定点瞄射','ranged','稳定弓臂，取箭搭弦、拉至脸侧、释放，再放松弓臂。'],
 spotter:['spotter','报点','signal','停止拉弓，转头观察，一手指向威胁、另一手拢嘴呼喊；没有法阵、射线或透视波。'],
 tether_arrow:['tether_arrow','绊索箭','ranged','装配带绊索箭头的箭，瞄准腿部拉弦后释放；箭弹与绊索效果独立于人物。'],
 arrow_rain:['arrow_rain','箭雨','ranged','抬弓朝高角度蓄力瞄准并释放，箭沿目标区域落下，不把人物画成法师。']
};
const actions=Object.fromEntries(Object.entries(skills).map(([id,[motion,name,kind,description]])=>[id,{id,motion,name,kind,description,frames:12,contactFrame:5,minRecovery:.4,effectSpace:['cast','terrain','ranged'].includes(kind)?'world':'none',rootMotion:kind==='movement'?'simulation-owned':'none'}]));
const common={
 idle:{name:'待机',frames:1},walk:{name:'移动',frames:12,loop:true},
 sword_strike:{name:'剑盾普通攻击',frames:12,kind:'melee',optional:true},dagger_basic:{name:'匕首普通攻击',frames:12,kind:'melee',optional:true},hammer_basic:{name:'普通锤击',frames:12,kind:'melee',optional:true},
 hit_slash:{name:'斩伤',frames:6},hit_pierce:{name:'刺伤',frames:6},hit_blunt:{name:'钝伤',frames:6},hit_fire:{name:'火伤',frames:6},hit_shock:{name:'电伤',frames:6},hit_poison:{name:'毒伤',frames:6},
 down_forward:{name:'前倾倒地',frames:6,hold:true},down_back:{name:'后仰倒地',frames:6,hold:true},down_exhausted:{name:'衰竭倒地',frames:6,hold:true},
 recover:{name:'扶地起身',frames:6},
 return_snap:{name:'倒地折断卷轴回城',frames:12,adventurersOnly:true},return_shatter:{name:'倒地摔碎卷轴回城',frames:12,adventurersOnly:true,optional:true},
 rope_rescue:{name:'抛绳救援',frames:12,kind:'tool',description:'取绳、抛向队友、双手握绳后仰拉回；不使用魔法牵引。'},
 staff_melee:{name:'法杖备用敲击',frames:12,kind:'melee'},bow_melee:{name:'游侠备用近身击',frames:12,kind:'melee'},holy_bolt:{name:'圣光弹',frames:12,kind:'cast'}
};
const api={version:1,skills:actions,common,damageChannels:['slash','pierce','blunt','fire','cold','shock','poison'],appearanceIndependentOfBuild:true};
root.CharacterActionCatalog=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
