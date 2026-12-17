(function(){
 'use strict';
 const pairs=`
→下坡|→ Downhill
↓下坡|↓ Downhill
←下坡|← Downhill
↑下坡|↑ Downhill
东翼深渊矿脉区|East Deepvein Mine
炸开东侧岩层，开辟 7×14 深渊矿脉回廊 + 顺坡石阶 + 熔岩地热裂隙 + 38金龙金秘库！|Open a 7×14 eastern mine corridor with ramps, geothermal vents and a 38g treasure cache.
地下二层古代地窖|Ancient Lower Cellar
打通南侧下行阶梯，解锁地下二层骸骨地窖 + 铁刺长廊 + 30金古魂宝匣！|Open the southern stairs to a bone cellar, spike corridor and 30g treasure chest.
正门入口|Main Entrance
迷宫唯一正门入口（左上角）。勇者小队从此踏入迷宫。|Main entrance in the upper left. Adventurers enter here.
地下城内殿|Inner Sanctum
位于迷宫深处！保护 Aldren 直到击退全部冒险者。|Deep inside the dungeon. Keep Aldren alive until all attackers are repelled.
石砌迷廊|Stone Corridor
宽敞的地下城青石通道，可自由布置怪物、陷阱、阶梯或改建墙门。|Open stone corridors for defenders, traps, ramps, walls and gates.
暗影潜伏室|Shadow Ambush Room
幽暗符文石室！进驻或 SHIFT 至此格的魔偶自动进入【潜伏埋伏态】，适合藏在拐角或宝箱旁。|Golems stationed here enter ambush mode. Useful near corners or chests.
铁刺磨损廊|Spike Corridor
地面铺满寒铁尖刺，持续磨损经过的勇者生命。|Spikes damage adventurers passing through.
天然熔岩裂隙，可建造地热发电机（+10电），裸露时灼伤经过的角色。|Natural vent. Supports a generator (+10 Power); exposed lava burns passing units.
骸骨聚灵室|Bone Shrine
散落白骨与魂火的副室，适合断肢魔偶就近捡尸补件，且驻守魔偶自带潜伏态。|A bone-lined chamber. Damaged golems can recover nearby parts; stationed golems lie in ambush.
⚡ 地热建造点|⚡ Geothermal Build Site
已安装地热发电机，提供10点电力。|Generator installed: +10 Power.
带半透明⚡标记的天然地热岩面，可建造发电机（+10电力）；周围普通岩浆不可建造。|Rock marked ⚡ supports a generator (+10 Power). Ordinary lava nearby does not.
宅邸外墙|Estate Outer Wall
可拆除、修复。|Can be removed or repaired.
天然岩壁|Natural Rock Wall
不可拆除。|Cannot be removed.
地热裂隙|Geothermal Vent
可建造地热发电机，提供10点电力。|Supports a geothermal generator: +10 Power.
裸露岩浆|Exposed Lava
灼伤经过的地面单位；没有⚡地热岩面标记，不能建造发电机。|Burns passing ground units. Without a ⚡ marker, cannot support a generator.
蝠巢|Bat Roost
每关通关自动获得一副普通蝠翼。|Grants standard Bat Wings after each stage.
从第2关起，冒险小队可能由此进入。|Adventurer squads may enter here from Stage 2 onward.
天然岩洞|Natural Cavern
黑曜岩地|Obsidian Floor
封锁岩层|Sealed Rock
尚未开凿的深层岩石。|Deep rock awaiting excavation.
⛏ 东翼深渊矿脉|⛏ East Deepvein Mine
扩建后的深渊矿脉区，富含高地阶梯与熔岩地热脉！|Expanded mine with raised stairs and geothermal veins.
🪜 地下二层地窖|🪜 Lower Cellar
地下二层古代地窖，可通过阶梯伏击或串联滚石长廊！|Ancient cellar with stairs for ambushes and boulder corridors.
③ 西南宝库大厅|③ Southwest Vault
⑥ 东北大金库暗室|⑥ Northeast Hidden Vault
⑤ 北翼尖刺阶梯廊|⑤ North Spike Stairway
⑧ 骸骨聚灵副室|⑧ Bone Shrine Chamber
⑨ 南翼熔火铸造厂|⑨ South Molten Foundry
⑩ 东翼蛇形暗道|⑩ East Winding Passage
通往寝室的折返阶梯，适合利用转角防守。|Winding stairs to the bedchamber, with corners for defense.
开凿通道|Excavated Passage
地下层|Lower Level
南部天然岩洞|South Cavern
大门外阶|Outer Gate Steps
纹章门厅|Heraldic Entrance Hall
穹顶接待大厅|Domed Reception Hall
厨房与备餐间|Kitchen & Pantry
烛光宴会厅|Candlelit Banquet Hall
肖像长廊|Portrait Gallery
东翼未开凿岩窟|Unexcavated East Cavern
第二关胜利后开放：开凿时从废弃古工坊直接发现1册【铁壁硬化】魔偶武技书（进入战利品背包），另有岩道、布防空间与密库。|After stage 2: excavate to find the Iron Guard technique book in an abandoned workshop, plus tunnels, defensive space, and a hidden cache.
地下层封存岩脉|Sealed Lower Vein
第一关胜利后开放：从接待大厅与宴会厅通往地下岩穴。开凿后可发现蝠巢侧室，额外获得一副蝠翼。|After stage 1: excavate passages from the reception and banquet halls. Find the Bat Roost for extra Bat Wings.
拱廊门洞|Arched Doorway
掀翻的绛红长榻|Overturned Crimson Sofa
断裂的宴会长桌|Broken Banquet Table
雕花书柜|Carved Bookcase
工具柜|Tool Cabinet
储藏室置物架|Storage Shelf
厨房炉灶|Kitchen Stove
宴会扶背椅|Banquet Chair
雕花石柱|Carved Pillar
储藏室木箱|Storage Crate
储藏室木桶|Storage Barrel
绛红长榻|Crimson Sofa
宴会长桌|Banquet Table
备餐台|Prep Counter
餐椅|Dining Chair
餐厅壁炉|Dining Hall Fireplace
餐桌|Dining Table
北闸门 A|North Gate A
南闸门 A|South Gate A
中枢闸门 B|Central Gate B
西南宝库古箱|Southwest Vault Chest
东北厚金大宝箱|Northeast Gold Chest
东南炼金秘宝柜|Southeast Alchemical Cache
东翼龙金秘库|East Dragon-gold Cache
地窖古魂宝匣|Cellar Spirit Chest
头:{{0}}|Head: {{0}}
腿:{{0}}|Legs: {{0}}
摇奖机受损|Slot Machine Damaged
待命区|Reserve Area
操作大门|Operate Gate
冷却|Cooldown
获得|Gained
宅邸版才能使用工作台|Workbench is only available in the Estate
页|Page
{{0}}库存上一页|Previous {{0}} Stock
{{0}}库存下一页|Next {{0}} Stock
{{0}}{{1}} / {{2}} 页|{{0}}{{1}} / {{2}}
{{0}}；点击试装，或拖进工作台自动吸附（耐久 {{1}}/{{2}}）{{3}}|{{0}}: click or drag to try (Durability {{1}}/{{2}}){{3}}
不是测试场状态|Not in Trap Sandbox mode
测试场保存|Trap Sandbox Save
测试存档保存失败：请检查浏览器存储权限或空间|Test save failed. Check browser storage permissions or free space.
不是测试场存档|Not a Trap Sandbox save
测试存档读取失败|Could not load test save
可建发电机|Generator Site
所选技能不在当前职阶／路线的配装中|Selected skill unavailable for this class / build
完成|Complete
播放|Play
`;const entries={};for(const line of pairs.split('\n')){const cut=line.indexOf('|');if(cut>0)entries[line.slice(0,cut)]=line.slice(cut+1);}GameI18n.add(entries);
})();
