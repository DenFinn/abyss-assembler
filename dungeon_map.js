(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.DungeonMap = factory();
  }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // 28 x 16 Expandable Multi-Wing Architectural Grid (2688 x 1536)
  // Core Wave-1 Hall (c 1..18, r 1..10) + Unlockable East Abyssal Mine (c 19..26) + Unlockable South Cellar (r 11..14).
  // Includes directional Staircases/Slopes (E/S/W/N) for rolling boulder combos and elevation tactics!
  const COLS = 28;
  const ROWS = 16;
  const TILE = 96;
  const WORLD_W = COLS * TILE; // 2688
  const WORLD_H = ROWS * TILE; // 1536

  const ENTRANCE_CELL = { c: 1, r: 1 };
  const SANCTUM_CELL = { c: 17, r: 9 };
  const ENTRANCE_WORLD = { x: 1.5 * TILE, y: 1.5 * TILE }; // (144, 144)
  const BOSS_WORLD = { x: 17 * TILE + 48, y: 9 * TILE + 48 }; // (1680, 912)

  const SLOPE_VECTORS = {
    E: { dx: 1,  dy: 0,  label: "→下坡" },
    S: { dx: 0,  dy: 1,  label: "↓下坡" },
    W: { dx: -1, dy: 0,  label: "←下坡" },
    N: { dx: 0,  dy: -1, label: "↑下坡" }
  };

  const EXPANSION_WINGS = {
    east: {
      id: "east",
      name: "东翼深渊矿脉区",
      cost: 32,
      brickReward: 6,
      badgeCell: { c: 23, r: 5 },
      desc: "炸开东侧岩层，开辟 7×14 深渊矿脉回廊 + 顺坡石阶 + 熔岩地热裂隙 + 38金龙金秘库！"
    },
    south: {
      id: "south",
      name: "地下二层古代地窖",
      cost: 26,
      brickReward: 5,
      badgeCell: { c: 9, r: 13 },
      desc: "打通南侧下行阶梯，解锁地下二层骸骨地窖 + 铁刺长廊 + 30金古魂宝匣！"
    }
  };

  // Legend:
  // # = fixed outer/bedrock wall
  // W = editable interior wall
  // A = Gate Group A (initially open)
  // B = Gate Group B (initially closed)
  // E = fixed entrance zone
  // S = fixed sanctum zone
  // v = ambush / vault tile
  // ^ = spike floor tile
  // ~ = ember magma tile
  // k = bone crypt tile
  // d = East downhill staircase/slope
  // s = South downhill staircase/slope
  // w = West downhill staircase/slope
  // u = North downhill staircase/slope
  // . = plain stone floor
  const CLEAN_LAYOUT = [
    "############################", // 0
    "#EEW^^ddWvvvW..d...W.vv..~~#", // 1: North Spikes & East-slope stairs (6..7,1), NE Vault (9..11,1)
    "#EEW....Av.vW.W.....dd.vW..#", // 2: Gate A at (8,2), NE Chest at (11,2), East Wing door (19,2)
    "#.WW....W.....W....W...W.s.#", // 3: Sole Entrance exit (1,3); roomy North & East chambers
    "#......WWWWWW..WWW.W..sW.s.#", // 4: Open North-Central crossing (1..6,4); East Serpent drop at (18,4)
    "#.........B...W............#", // 5: Gate B at (10,5); wide Central Hall (1..9,5); East door (19,5)
    "#...W.....W...WsWW....~~.k.#", // 6: Downhill Sanctum Stair (16,6)! East lower door (19,6)
    "#...W.....W~~.W..WW#W..WWv.#", // 7: Central South Foundry (11..13,7..10)
    "#v.vW.kk..W~~vW.SSS#.vv.k..#", // 8: SW Vault (1..3,8..10), Bone Crypt (6..7,8..9), SE Chest (13,8)
    "#vvvW.kk..A~~.W.SSS#W..w...#", // 9: Gate A at (10,9), Starter Generator (15,9), Boss (17,9)
    "#vvvW.....W~~~W.SSS#...ww..#", // 10: SW Vault & South Foundry base
    "######s########s######s#####", // 11: South Cellar ceiling barrier with stair openings at (6,11),(15,11),(22,11)
    "#..kk..^^..W..~....W..dd..v#", // 12: South Cellar West Wing & Deep Vault
    "#dd..vv..kkW...~~....k..vv.#", // 13: Cellar Chest at (9,13), Magma fissure & East-South link (19,13)
    "#...v..ww......^^..W.kk....#", // 14: Cellar West uphill/downhill stairs & Spike corridor
    "############################"  // 15
  ];

  const DEFAULT_BRAZIERS = [
    { c: 2, r: 4 },
    { c: 7, r: 5 },
    { c: 13, r: 5 },
    { c: 15, r: 8 },
    { c: 22, r: 5 },
    { c: 8, r: 13 }
  ];

  const ZONE_META = {
    entrance: {
      id: "entrance", kind: "entrance", name: "正门入口",
      desc: "迷宫唯一正门入口（左上角）。勇者小队从此踏入迷宫。"
    },
    sanctum: {
      id: "sanctum", kind: "sanctum", name: "地下城内殿",
      desc: "位于迷宫深处！保护 Aldren 直到击退全部冒险者。"
    },
    plain: {
      id: "plain", kind: "hall", name: "石砌迷廊",
      desc: "宽敞的地下城青石通道，可自由布置怪物、陷阱、阶梯或改建墙门。"
    },
    ambush: {
      id: "ambush", kind: "vault", name: "暗影潜伏室",
      desc: "幽暗符文石室！进驻或 SHIFT 至此格的魔偶自动进入【潜伏埋伏态】，适合藏在拐角或宝箱旁。"
    },
    spikes: {
      id: "spikes", kind: "spikes", name: "铁刺磨损廊",
      desc: "地面铺满寒铁尖刺，持续磨损经过的勇者生命。"
    },
    ember: {
      id: "ember", kind: "ember", name: "熔岩铸造砖",
      desc: "天然熔岩裂隙，可建造地热发电机（+10电），裸露时灼伤经过的角色。"
    },
    crypt: {
      id: "crypt", kind: "crypt", name: "骸骨聚灵室",
      desc: "散落白骨与魂火的副室，适合断肢魔偶就近捡尸补件，且驻守魔偶自带潜伏态。"
    }
  };

  function getWingForCell(c, r) {
    if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) return null;
    if (c >= 19 && c <= 26 && r >= 1 && r <= 14) return "east";
    if (c >= 1 && c <= 18 && r >= 11 && r <= 14) return "south";
    return null;
  }

  function charToSlope(ch) {
    if (ch === "d") return "E";
    if (ch === "s") return "S";
    if (ch === "w") return "W";
    if (ch === "u") return "N";
    return null;
  }

  function buildTemplateCell(c, r) {
    const ch = CLEAN_LAYOUT[r][c];
    const isBorder = r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1;
    let zone = "plain";
    if (ch === "E") zone = "entrance";
    else if (ch === "S") zone = "sanctum";
    else if (ch === "v") zone = "ambush";
    else if (ch === "^") zone = "spikes";
    else if (ch === "~") zone = "ember";
    else if (ch === "k") zone = "crypt";

    return {
      wall: ch === "#" || ch === "W",
      fixed: isBorder || ch === "E" || ch === "S" || (ch === "#" && !isBorder),
      zone,
      slope: charToSlope(ch),
      brazier: DEFAULT_BRAZIERS.some(b => b.c === c && b.r === r)
    };
  }

  // The bat alcove sits above the southern cave floor, not in the flood basin.
  function isRaisedBatRoost(map,c,r){
    return !!(map?.home&&r===24&&c>=19&&c<=21&&getCell(map,c,r)?.homeRoom==="south");
  }
  function getNamedRegion(c, r, cell, map) {
    if(map?.home&&cell.geothermalSite)return {id:'home_geothermal',name:'⚡ 地热建造点',kind:'ember',desc:cell.generatorId?'已安装地热发电机，提供10点电力。':'带半透明⚡标记的天然地热岩面，可建造发电机（+10电力）；周围普通岩浆不可建造。'};
    if(cell.homePerimeterInitialized&&cell.wall)return {id:"home_perimeter_wall",name:"宅邸外墙",kind:"wall",desc:"可拆除、修复。"};
    if(cell.homeTerrain){
      if(cell.wall&&cell.bedrock)return {id:"natural_rock",name:"天然岩壁",kind:"rock",desc:"不可拆除。"};
      if(cell.geothermalSite)return {id:"home_geothermal",name:"地热裂隙",kind:"ember",desc:cell.generatorId?"已安装地热发电机，提供10点电力。":"可建造地热发电机，提供10点电力。"};
      if(cell.zone==="ember")return {id:"home_lava",name:"裸露岩浆",kind:"ember",desc:"灼伤经过的地面单位；没有⚡地热岩面标记，不能建造发电机。"};
      if(cell.homeRoom==="south"&&c>=18&&c<=22&&r>=24&&r<=27)
        return {id:"home_south_bat_roost",name:"蝠巢",kind:"cavern",desc:"每关通关自动获得一副普通蝠翼。"};
      if(cell.homeRoom==="south_entry"||cell.homeRoom==="east_entry")
        return {id:"home_"+cell.homeRoom,name:cell.homeRoom==="south_entry"?"南侧洞口":"东侧洞口",kind:"cavern",desc:"从第2关起，冒险小队可能由此进入。"};
      const terrain={
        crystal:["天然岩洞",""],
        moss:["天然岩洞",""],
        basalt:["黑曜岩地",""],
        cavern:["天然岩洞",""]
      }[cell.homeTerrain];
      if(terrain)return {id:"terrain_"+cell.homeTerrain,name:terrain[0],kind:"cavern",desc:terrain[1]};
    }
    if (cell.homeRoom) return { id: cell.homeRoom, name: cell.homeName, kind: ["spikes","ember","sanctum"].includes(cell.zone) ? cell.zone : "hall", desc: "" };
    if (cell.rockWing) {
      const wDef = map?.homeExpansionDefs?.[cell.rockWing] || EXPANSION_WINGS[cell.rockWing];
      return {
        id: `wing_${cell.rockWing}`,
        name: `⛏ 未开凿 · ${wDef ? wDef.name : "封锁岩层"}`,
        kind: "rock",
        desc: wDef ? `${wDef.desc}（花费 ${wDef.cost} 金币即可炸开扩建）` : "尚未开凿的深层岩石。"
      };
    }
    if (cell.zone === "entrance") return { id: "entrance", name: "① 正门入口", kind: "entrance", desc: ZONE_META.entrance.desc };
    if (cell.zone === "sanctum") return { id: "sanctum", name: "⑫ 地下城内殿", kind: "sanctum", desc: ZONE_META.sanctum.desc };
    if (c >= 19) return { id: "east_mine", name: "⛏ 东翼深渊矿脉", kind: ZONE_META[cell.zone] ? ZONE_META[cell.zone].kind : "hall", desc: "扩建后的深渊矿脉区，富含高地阶梯与熔岩地热脉！" };
    if (r >= 11) return { id: "south_cellar", name: "🪜 地下二层地窖", kind: ZONE_META[cell.zone] ? ZONE_META[cell.zone].kind : "hall", desc: "地下二层古代地窖，可通过阶梯伏击或串联滚石长廊！" };
    if (c <= 3 && r >= 8) return { id: "sw_vault", name: "③ 西南宝库大厅", kind: cell.zone === "ambush" ? "vault" : ZONE_META[cell.zone].kind, desc: ZONE_META.ambush.desc };
    if (c >= 9 && c <= 11 && r >= 1 && r <= 3) return { id: "ne_vault", name: "⑥ 东北大金库暗室", kind: cell.zone === "ambush" ? "vault" : ZONE_META[cell.zone].kind, desc: ZONE_META.ambush.desc };
    if (c >= 4 && c <= 7 && r >= 1 && r <= 2) return { id: "north_spikes", name: "⑤ 北翼尖刺阶梯廊", kind: ZONE_META[cell.zone].kind, desc: ZONE_META[cell.zone].desc };
    if (c >= 5 && c <= 7 && r >= 8 && r <= 9) return { id: "bone_crypt", name: "⑧ 骸骨聚灵副室", kind: ZONE_META[cell.zone].kind, desc: ZONE_META[cell.zone].desc };
    if (c >= 11 && c <= 13 && r >= 7 && r <= 10) return { id: "south_foundry", name: "⑨ 南翼熔火铸造厂", kind: ZONE_META[cell.zone].kind, desc: ZONE_META[cell.zone].desc };
    if (c >= 13 && r <= 7) return { id: "east_serpent", name: "⑩ 东翼蛇形暗道", kind: cell.zone === "ambush" ? "vault" : "guard", desc: "通往寝室的折返阶梯，适合利用转角防守。" };
    const meta = ZONE_META[cell.zone] || ZONE_META.plain;
    return { id: `cell_${c}_${r}`, name: meta.name, kind: meta.kind, desc: meta.desc };
  }

  function createDefaultMap() {
    const tiles = [];
    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let c = 0; c < COLS; c++) {
        const wing = getWingForCell(c, r);
        const tpl = buildTemplateCell(c, r);
        if (wing) {
          row.push({
            c,
            r,
            wall: true,
            fixed: true,
            rockWing: wing,
            zone: "plain",
            slope: null,
            brazier: false
          });
        } else {
          row.push({
            c,
            r,
            wall: tpl.wall,
            fixed: tpl.fixed,
            rockWing: null,
            zone: tpl.zone,
            slope: tpl.slope,
            brazier: tpl.brazier
          });
        }
      }
      tiles.push(row);
    }
    return {
      cols: COLS,
      rows: ROWS,
      tileSize: TILE,
      tiles,
      wallsVersion: 1,
      _cachedWallsVer: -1,
      _cachedWalls: []
    };
  }

  const HOME_GEOTHERMAL_SITES={south:[[3,26],[4,26],[5,26],[3,27],[4,27],[5,27]],east:[[40,18],[41,18],[42,18],[43,18],[44,18]]};
  function ensureHomeGeothermalSites(map,wingId,canPlace=()=>true){
    if(!map.home)return;
    for(const[c,r]of HOME_GEOTHERMAL_SITES[wingId]||[]){
      const t=getCell(map,c,r);
      if(t?.geothermalSite)continue;
      if(!t||t.homeRoom!==wingId||t.wall||t.fixed||t.rockWing||t.furnitureId||t.fixtureId||t.road||t.conveyor||t.slope||t.generatorId||t.destroyedWall||!["plain","ember"].includes(t.zone)||!canPlace(c,r))continue;
      t.geothermalSite=true;t.zone="ember";
    }
  }
  function ensureBathGeothermalSites(map,canPlace=()=>true){
    if(!map.home)return false;
    const cooled=getCell(map,23,5);
    if(!cooled||cooled.homeRoom!=="bath"||(!cooled.geothermalSite&&cooled.fixtureId!=="lava"))return false;
    const old=getCell(map,25,2),upper=getCell(map,26,2);
    const candidates=[[28,3],[27,3],[28,4]];
    let spot=candidates.map(([c,r])=>getCell(map,c,r)).find(t=>t?.geothermalSite);
    if(!spot)spot=candidates.map(([c,r])=>getCell(map,c,r)).find(t=>t?.homeRoom==="bath"&&!t.wall&&!t.fixed&&!t.fixtureId&&!t.furnitureId&&!t.road&&!t.conveyor&&!t.destroyedWall&&t.zone==="plain"&&canPlace(t.c,t.r));
    // On a heavily modified old save never overwrite a player's construction.
    if(!spot&&old?.geothermalSite)spot=old;
    if(!spot)return false;
    if(!cooled.geothermalSite){Object.assign(cooled,{wall:false,fixed:false,bedrock:false,geothermalSite:true});delete cooled.fixtureId;map.wallsVersion++;}
    cooled.obsidian=true;cooled.zone="plain";
    spot.geothermalSite=true;spot.zone="plain";delete spot.obsidian;
    map.bathGeneratorSite={c:spot.c,r:spot.r};
    for(const t of [old,upper])if(t&&t!==spot&&t.geothermalSite){delete t.geothermalSite;delete t.obsidian;delete t.generatorId;Object.assign(t,{wall:true,fixed:true,fixtureId:"lava",zone:"plain"});map.wallsVersion++;}
    return true;
  }
  // Cave surfaces for old excavated saves; physical outcrops only on fresh terrain.
  function applyHomeWingTerrain(map,wingId,fresh=false){
    if(!map.home||!map.homeExpansionDefs?.[wingId])return;
    map.wingTerrainRevision=map.wingTerrainRevision||{};
    if(map.wingTerrainRevision[wingId]>=2)return;
    const visualOnly=map.wingTerrainRevision[wingId]>=1;
    const w=map.homeExpansionDefs[wingId];
    for(let r=w.r;r<w.r+w.h;r++)for(let c=w.c;c<w.c+w.w;c++){
      const t=getCell(map,c,r);
      if(!t||t.homeRoom!==wingId||t.rockWing)continue;
      const hot=wingId==="east"?r>=14&&c>=41:c<=7&&r>=25;
      t.homeTerrain=hot?"basalt":"cavern";
      t.homeColor=hot?"#494246":"#41434a";
      if(visualOnly||!fresh||t.wall||t.fixed||t.fixtureId||t.generatorId||t.playerBuilt||t.road||t.furnitureId||t.zone!=="plain")continue;
      const rock=wingId==="east"?
        (c===38&&r<=3||c===46&&[1,2,8,9,10,19,20].includes(r)||c===42&&[5,6,10].includes(r)||c===43&&r===6||c===39&&[17,18,19,20].includes(r)):
        (r===23&&[1,2,3,13,14,15,29,30,36].includes(c)||r===24&&[1,14,30,36].includes(c)||r===28&&[1,2,13,14,16,30,35,36].includes(c)||r===27&&[14,30,35].includes(c));
      if(rock){Object.assign(t,{wall:true,fixed:true,bedrock:true});continue;}
      const lava=wingId==="east"?
        (r===17&&[41,42,43,45].includes(c)||r===18&&[42,44,46].includes(c)||r===19&&[43,44,45].includes(c)):
        (r===26&&[3,4,5,6].includes(c)||r===27&&[3,5,7].includes(c)||r===28&&[4,5,6].includes(c));
      if(lava)t.zone="ember";
    }
    if(wingId==="south"&&!visualOnly){
      // Keep a solid outer collision ring below the two spawn alcoves.
      if(map.rows===30){map.tiles.push(Array.from({length:map.cols},(_,c)=>({c,r:30,wall:true,fixed:true,rockWing:null,zone:"plain",slope:null,brazier:false})));map.rows=31;}
      for(const c of [7,8,9,22,23,24]){
        const t=getCell(map,c,29);
        if(t&&t.wall&&!t.playerBuilt)Object.assign(t,{wall:false,fixed:true,bedrock:false,homeRoom:"south_entry",homeName:"南侧洞口",homeTerrain:"cavern",homeColor:"#333c43"});
      }
    }
    if(wingId==="east"&&!map.eastEntryOpened){
      if(map.cols===48){
        for(let r=0;r<map.rows;r++)map.tiles[r].push({c:48,r,wall:true,fixed:true,rockWing:null,zone:"plain",slope:null,brazier:false});
        map.cols=49;
      }
      for(const r of [11,12,13]){
        const entry=getCell(map,47,r);
        if(entry&&entry.wall&&!entry.playerBuilt)Object.assign(entry,{wall:false,fixed:true,bedrock:false,homeRoom:"east_entry",homeName:"东侧洞口",homeTerrain:"cavern",homeColor:"#333c43"});
        const inner=getCell(map,46,r);
        if(inner&&inner.wall&&!inner.playerBuilt&&!inner.fixtureId&&!inner.furnitureId&&!inner.generatorId)Object.assign(inner,{wall:false,fixed:false,bedrock:false,homeRoom:"east",homeName:"东翼岩洞",homeTerrain:"cavern",homeColor:"#41434a"});
      }
      map.eastEntryOpened=true;
    }
    const room=map.homeRooms.find(r=>r.id===wingId);if(room)room.name=wingId==="east"?"东翼岩洞":"南部岩洞";
    map.wingTerrainRevision[wingId]=2;
    map.wallsVersion++;
  }

  // Seal only the original expansion links at the house boundary.
  // The tunnel behind the stone wall remains accessible once it is breached.
  // Per-cell migration marker prevents re-sealing after demolition or combat.
  function sealHomeWingLinks(map,canPlace=()=>true){
    if(!map.home)return;
    for(const [c,r] of [[37,14],[37,15],[8,19],[23,19]]){
      const t=getCell(map,c,r);
      if(!t||t.homeRoom!=="door"||t.homeName!=="开凿通道"||t.homePerimeterInitialized)continue;
      if(t.wall||t.destroyedWall||t.road||t.conveyor||t.fixtureId||t.furnitureId||t.generatorId||t.playerBuilt){t.homePerimeterInitialized=true;continue;}
      if(!canPlace(c,r))continue;
      Object.assign(t,{wall:true,fixed:false,bedrock:false,playerBuilt:true,buildMaterial:"stone",wallHp:100,maxWallHp:100,restoreFixed:true,homePerimeterInitialized:true});
      map.hasPlayerConstruction=true;map.wallsVersion++;
    }
  }
  // South contour revision: match the hand-marked rock silhouette.
  // Existing player structures and used/occupied passage tiles are preserved.
  function reshapeSouthRockContour(map,canPlace=()=>true){
    if(!map.home||!map.homeRooms?.some(r=>r.id==="south")||map.wingTerrainRevision?.southContour>=3)return;
    map.wingTerrainRevision=map.wingTerrainRevision||{};
    let changed=false,pending=false;
    if(!(map.wingTerrainRevision.southContour>=1)){
      const red=[[1,24],[2,23],[3,23],[13,23],[14,24],[15,23],
        ...[4,5,6,7,9,10,11,12,16,17,18,19,20,21,22,24].map(c=>[c,22])];
      for(const [c,r] of red){
        const t=getCell(map,c,r);
        if(!t?.wall||!t.bedrock||t.playerBuilt||t.fixtureId||t.furnitureId||t.generatorId||t.rockWing)continue;
        Object.assign(t,{wall:false,fixed:false,bedrock:false,homeRoom:"south",homeName:"南部岩洞",homeTerrain:"cavern",homeColor:"#41434a"});
        changed=true;
      }
      // Four rock-faced, breakable sections close the marked vertical slots.
      // Reuse the existing stone-wall HP and breach system, not permanent bedrock.
      for(const c of [8,23])for(const r of [20,21]){
        const t=getCell(map,c,r);
        if(!t||t.southContourInitialized)continue;
        if(t.wall||t.playerBuilt||t.destroyedWall||t.fixtureId||t.furnitureId||t.road||t.conveyor||t.generatorId||t.homeRoom!=="door"||t.homeName!=="开凿通道"){t.southContourInitialized=true;continue;}
        if(!canPlace(c,r)){pending=true;continue;}
        Object.assign(t,{wall:true,fixed:false,bedrock:false,naturalBreachWall:true,playerBuilt:true,buildMaterial:"stone",wallHp:100,maxWallHp:100,restoreFixed:true,southContourInitialized:true});
        map.hasPlayerConstruction=true;changed=true;
      }
      // No masonry strips along the southern border; the spawn alcoves stay open.
      for(const r of [29,30])for(let c=0;c<map.cols;c++){
        const t=getCell(map,c,r);
        if(t?.wall&&!t.playerBuilt&&!t.fixtureId&&!t.furnitureId&&!t.bedrock){
          t.bedrock=true;changed=true;
        }
      }
      if(!pending)map.wingTerrainRevision.southContour=1;
    }
    if(!(map.wingTerrainRevision.southContour>=2)){
      // 1. Clean up discolored old-passage floor tiles at [8,22] and [23,22].
      for(const c of [8,23]){
        const t=getCell(map,c,22);
        if(t&&!t.wall&&!t.playerBuilt&&!t.fixtureId&&!t.furnitureId&&!t.road&&!t.conveyor&&!t.generatorId&&t.homeRoom==="door"&&t.homeName==="开凿通道"){
          Object.assign(t,{fixed:false,homeRoom:"south",homeName:"南部岩洞",homeTerrain:"cavern",homeColor:"#41434a"});
          changed=true;
        }
      }
      // 2. Make the full south house-facing perimeter breakable below lounge (4..12) and dining (16..24).
      for(const c of [4,5,6,7,8,9,10,11,12,16,17,18,19,20,21,22,23,24]){
        const t19=getCell(map,c,19);
        if(t19?.wall&&!t19.playerBuilt&&!t19.fixtureId&&!t19.furnitureId&&!t19.generatorId&&!t19.rockWing){
          Object.assign(t19,{wall:true,fixed:false,bedrock:false,playerBuilt:true,buildMaterial:"stone",wallHp:100,maxWallHp:100,restoreFixed:true,homePerimeterInitialized:true});
          map.hasPlayerConstruction=true;changed=true;
        }
        for(const r of [20,21]){
          const t=getCell(map,c,r);
          if(t?.wall&&!t.playerBuilt&&!t.fixtureId&&!t.furnitureId&&!t.generatorId&&!t.rockWing){
            Object.assign(t,{wall:true,fixed:false,bedrock:false,naturalBreachWall:true,playerBuilt:true,buildMaterial:"stone",wallHp:100,maxWallHp:100,restoreFixed:true,southContourInitialized:true});
            map.hasPlayerConstruction=true;changed=true;
          }
        }
      }
      // 3. Make the east exterior house wall (c=37) breakable along open-cave room borders.
      for(const r of [4,5,6,8,9,10,12,13,14,15,16,17,18,19]){
        const t=getCell(map,37,r);
        if(t?.wall&&!t.playerBuilt&&!t.fixtureId&&!t.furnitureId&&!t.generatorId&&!t.rockWing){
          Object.assign(t,{wall:true,fixed:false,bedrock:false,playerBuilt:true,buildMaterial:"stone",wallHp:100,maxWallHp:100,restoreFixed:true,homePerimeterInitialized:true});
          map.hasPlayerConstruction=true;changed=true;
        }
      }
      if(!pending)map.wingTerrainRevision.southContour=2;
    }
    if(!(map.wingTerrainRevision.southContour>=3)){
      const t19=getCell(map,25,19);
      if(t19?.wall&&!t19.playerBuilt&&!t19.fixtureId&&!t19.furnitureId&&!t19.generatorId&&!t19.rockWing){
        Object.assign(t19,{wall:true,fixed:false,bedrock:false,playerBuilt:true,buildMaterial:"stone",wallHp:100,maxWallHp:100,restoreFixed:true,homePerimeterInitialized:true});
        map.hasPlayerConstruction=true;changed=true;
      }
      for(const r of [20,21]){
        const t=getCell(map,25,r);
        if(t?.wall&&!t.playerBuilt&&!t.fixtureId&&!t.furnitureId&&!t.generatorId&&!t.rockWing){
          Object.assign(t,{wall:true,fixed:false,bedrock:false,naturalBreachWall:true,playerBuilt:true,buildMaterial:"stone",wallHp:100,maxWallHp:100,restoreFixed:true,southContourInitialized:true});
          map.hasPlayerConstruction=true;changed=true;
        }
      }
      if(!pending)map.wingTerrainRevision.southContour=3;
    }
    if(changed)map.wallsVersion++;
  }
  function unlockMapWing(map, wingId) {
    const m = resolveMap(map);
    if(m.home){
      const wing=m.homeExpansionDefs[wingId];if(!wing)return 0;
      for(const row of m.tiles)for(const cell of row)if(cell.rockWing===wingId)Object.assign(cell,{wall:false,fixed:false,bedrock:false,rockWing:null,homeRoom:wingId,homeName:wingId==="east"?"东翼岩窟":"地下层",homeColor:wingId==="east"?"#424440":"#3b414a"});
      const links=wingId==="east"?[[37,14],[37,15]]:[[8,19],[8,20],[8,21],[8,22],[23,19],[23,20],[23,21],[23,22]];
      for(const[c,r]of links)Object.assign(m.tiles[r][c],{wall:false,fixed:true,bedrock:false,homeRoom:"door",homeName:"开凿通道",homeColor:"#45443f"});
      if(!m.homeRooms.some(r=>r.id===wingId))m.homeRooms.push({...wing,id:wingId,name:wingId==="east"?"东翼岩洞":"南部天然岩洞",color:wingId==="east"?"#424440":"#3b414a"});applyHomeWingTerrain(m,wingId,true);ensureHomeGeothermalSites(m,wingId);m.wallsVersion++;
      return wing.w*wing.h;
    }
    let revealed = 0;
    for (let r = 0; r < m.rows; r++) {
      for (let c = 0; c < m.cols; c++) {
        const cell = m.tiles[r][c];
        if (cell.rockWing === wingId) {
          const tpl = buildTemplateCell(c, r);
          cell.rockWing = null;
          cell.wall = tpl.wall;
          cell.fixed = tpl.fixed;
          cell.zone = tpl.zone;
          cell.slope = tpl.slope;
          cell.brazier = tpl.brazier;
          revealed += 1;
        }
      }
    }
    m.wallsVersion += 1;
    return revealed;
  }

  function createHomeMap() {
    const rooms = [
      {id:"court",name:"大门外阶",c:1,r:1,w:6,h:2,color:"#343c4d"},
      {id:"foyer",name:"纹章门厅",c:1,r:4,w:6,h:3,color:"#634a3a"},
      {id:"lounge",name:"穹顶接待大厅",c:1,r:8,w:14,h:11,color:"#5e293d"},
      {id:"kitchen",name:"厨房与备餐间",c:8,r:1,w:9,h:6,color:"#35504a"},
      {id:"bath",name:"温泉",c:18,r:1,w:11,h:6,color:"#2d5863"},
      {id:"dining",name:"烛光宴会厅",c:16,r:8,w:10,h:11,color:"#69452c"},
      {id:"gallery",name:"肖像长廊",c:27,r:8,w:2,h:13,color:"#4c3847"},
      {id:"vault",name:"宝箱房",c:30,r:1,w:7,h:6,color:"#3e3338"},
      {id:"study",name:"储藏室",c:30,r:8,w:7,h:3,color:"#754e37"},
      {id:"bedroom",name:"寝室",c:30,r:12,w:7,h:9,color:"#563057"}
    ];
    const map={home:true,residenceRevision:5,bedroomLayoutRevision:5,cols:48,rows:30,tileSize:TILE,tiles:[],homeRooms:rooms,wallsVersion:1,_cachedWallsVer:-1,_cachedWalls:[],
      bossWorld:cellToWorld(34,16),bed:{c:35,r:17,w:2,h:2,facing:"west"},
      machineWorld:{x:36*TILE+24,y:15*TILE+64},machineOperator:cellToWorld(35,15),machineSpawns:[cellToWorld(34,15),cellToWorld(34,14)],
      treasureGoal:{c:33,r:4},frontDoorCell:{c:3,r:3},
      homeExpansionDefs:{
        east:{id:"east",name:"东翼未开凿岩窟",minLevel:3,cost:32,brickReward:4,badgeCell:{c:41,r:12},c:38,r:1,w:9,h:20,desc:"第二关胜利后开放：开凿时从废弃古工坊直接发现1册【铁壁硬化】魔偶武技书（进入战利品背包），另有岩道、布防空间与密库。"},
        south:{id:"south",name:"地下层封存岩脉",minLevel:2,cost:26,brickReward:5,badgeCell:{c:20,r:25},c:1,r:23,w:36,h:6,desc:"第一关胜利后开放：从接待大厅与宴会厅通往地下岩穴。开凿后可发现蝠巢侧室，额外获得一副蝠翼。"}
      }
    };
    for(let r=0;r<map.rows;r++){
      const row=[];
      for(let c=0;c<map.cols;c++){
        const room=rooms.find(a=>c>=a.c&&c<a.c+a.w&&r>=a.r&&r<a.r+a.h);
        const outer=c===0||r===0||c===map.cols-1||r===map.rows-1;
        const cell={c,r,wall:!room,fixed:!room,rockWing:null,zone:"plain",slope:null,brazier:false};
        if(room)Object.assign(cell,{homeRoom:room.id,homeName:room.name,homeColor:room.color});
        else if(!outer)cell.bedrock=true;
        for(const wing of Object.values(map.homeExpansionDefs))if(c>=wing.c&&c<wing.c+wing.w&&r>=wing.r&&r<wing.r+wing.h)cell.rockWing=wing.id;
        row.push(cell);
      }
      map.tiles.push(row);
    }
    const open=(c,r)=>Object.assign(map.tiles[r][c],{wall:false,fixed:true,bedrock:false,homeRoom:"door",homeName:"拱廊门洞",homeColor:"#5d483b"});
    const doors=[[3,3],[4,3],[2,7],[3,7],[7,4],[7,5],[12,7],[13,7],[27,7],[28,7],[15,12],[15,13],[26,14],[26,15],[29,9],[29,10],[29,17],[29,18],[32,7],[33,7],[32,11],[33,11]];
    for(const [c,r]of doors)open(c,r);
    // Only constructed partitions have masonry. Everything beyond the residence
    // remains natural rock, including the two visibly sealed expansion wings.
    for(const room of rooms)for(let r=room.r-1;r<=room.r+room.h;r++)for(let c=room.c-1;c<=room.c+room.w;c++){
      const cell=map.tiles[r]&&map.tiles[r][c];if(cell&&cell.wall&&!cell.rockWing)cell.bedrock=false;
    }
    map.tiles[1][1].zone="entrance";
    map.tiles[16][34].zone="sanctum";
    map.homeFurniture=[
      {id:"sofa",name:"掀翻的绛红长榻",c:6,r:13,w:4,h:1,color:"#8f3947",refund:2},
      {id:"table",name:"断裂的宴会长桌",c:20,r:11,w:2,h:5,color:"#9d7750",refund:3},
      {id:"shelf",name:"雕花书柜",c:36,r:13,w:1,h:1,facing:"west",color:"#8d603d",refund:1}
    ];
    for(const f of map.homeFurniture)for(let r=f.r;r<f.r+f.h;r++)for(let c=f.c;c<f.c+f.w;c++)Object.assign(map.tiles[r][c],{wall:true,fixed:false,furnitureId:f.id});
    const bed=map.bed;
    for(let r=bed.r;r<bed.r+bed.h;r++)for(let c=bed.c;c<bed.c+bed.w;c++)Object.assign(map.tiles[r][c],{wall:true,fixed:true,fixtureId:"bed"});
    for(let c=8;c<=11;c++)Object.assign(map.tiles[1][c],{wall:true,fixed:true,fixtureId:"stove"});
    const machine=worldToCell(map.machineWorld.x,map.machineWorld.y);
    Object.assign(map.tiles[machine.r][machine.c],{wall:true,fixed:true,fixtureId:"machine"});
    for(const [c,r]of [[31,2],[35,2],[31,5]])Object.assign(map.tiles[r][c],{wall:true,fixed:true,fixtureId:"empty_vault_chest"});
    // A broad magma cavern surrounds a stone island and its two-tile entrance
    // causeway from the portrait gallery to the southeast. The drained pool
    // itself remains walkable and deployable.
    for(let r=1;r<=6;r++)for(let c=18;c<=28;c++){
      const stone=c>=20&&c<=24&&r>=2&&r<=4 || c>=25&&c<=28&&r>=3&&r<=4 || c>=27&&c<=28&&r>=5&&r<=6;
      if(!stone)Object.assign(map.tiles[r][c],{wall:true,fixed:true,fixtureId:"lava"});
    }
    ensureBathGeothermalSites(map);
    // Paired marble columns are solid, with broad circulation space between them.
    map.homeColumns=[];
    for(const [c,r]of [[2,10],[13,10],[2,15],[13,15],[17,9],[24,9],[17,17],[24,17]]){
      Object.assign(map.tiles[r][c],{wall:true,fixed:true,fixtureId:"column"});map.homeColumns.push({c,r,broken:c===13&&r===10});
    }
    upgradeHomeFurniture(map);
    ensureHomeWorkshop(map);
    return map;
  }

  // Assembly is a furnishing within the one original storage room.
  // Its nine-cell spawn area is metadata, not a separate named room.
  function ensureHomeWorkshop(map,canPlace=()=>true){
    if(!map.home)return;
    if(map.workshopRevision>=3){ensureWorkshopFurniture(map,canPlace);return;}
    const storage=map.homeRooms.find(r=>r.id==="study");
    if(storage)Object.assign(storage,{w:7,h:3,name:"储藏室"});
    map.homeRooms=map.homeRooms.filter(r=>r.id!=="workshop");
    map.workshopArea={c:34,r:8,w:3,h:3};
    for(let r=8;r<=10;r++)for(let c=34;c<=36;c++)Object.assign(map.tiles[r][c],{homeRoom:"study",homeName:"储藏室",homeColor:storage?.color||"#926751"});
    if(!(map.workshopRevision>=1&&map.workshopBench)){
      const retired=new Set(["crate_35_8","barrel_34","barrel_35","barrel_36"]);
      for(const f of map.homeFurniture||[]){
        if(!retired.has(f.id))continue;
        const t=map.tiles[f.r]?.[f.c];
        if(t?.furnitureId===f.id){delete t.furnitureId;if(!t.playerBuilt&&!t.fixtureId){t.wall=false;t.fixed=false;}}
      }
      map.homeFurniture=(map.homeFurniture||[]).filter(f=>!retired.has(f.id));
      const choices=[[35,8],[36,8],[34,8],[36,10],[35,10],[34,10],[36,9],[35,9],[34,9]];
      const chosen=choices.find(([c,r])=>{const t=map.tiles[r][c];return !t.wall&&!t.fixed&&!t.fixtureId&&!t.furnitureId&&!t.road&&!t.playerBuilt&&canPlace(c,r);});
      if(chosen){
        const [c,r]=chosen;map.workshopBench={c,r};
        Object.assign(map.tiles[r][c],{wall:true,fixed:true,fixtureId:"workshop_bench"});
      }else map.workshopBench={c:35,r:8,legacyOverlap:true};
    }
    // Match the close-up: a low tool cabinet on the left and shelves on
    // the right, on the back wall, with an open approach from the south.
    // Never replace a player's old construction or an occupied tile.
    map.workshopDecor=[];
    const b=map.workshopBench;
    for(const [kind,c] of [["cabinet",34],["shelf",36]]){
      const r=8,t=map.tiles[r][c],id="workshop_"+kind;
      if(b.c===c&&b.r===r)continue;
      if(t.fixtureId===id&&!t.playerBuilt){
        map.workshopDecor.push({kind,c,r});continue;
      }
      if(t.wall||t.fixed||t.fixtureId||t.furnitureId||t.road||t.playerBuilt||!canPlace(c,r))continue;
      Object.assign(t,{wall:true,fixed:true,fixtureId:id});
      map.workshopDecor.push({kind,c,r});
    }
    map.workshopRevision=3;map.wallsVersion++;
    ensureWorkshopFurniture(map,canPlace);
  }
  function ensureWorkshopFurniture(map,canPlace){
    if(map.workshopFurnitureRevision>=1)return;
    for(const [kind,c,name] of [["cabinet",34,"工具柜"],["shelf",36,"储藏室置物架"]]){
      const r=8,id="workshop_"+kind,t=map.tiles[r][c];
      if(map.homeFurniture.some(f=>f.id===id))continue;
      const f={id,type:id,name,c,r,w:1,h:1,refund:2,maxHp:80,hp:80,buildCost:4};
      if(t.fixtureId===id&&!t.playerBuilt){delete t.fixtureId;Object.assign(t,{wall:true,fixed:false,furnitureId:id});}
      else if(!t.wall&&!t.fixed&&!t.fixtureId&&!t.furnitureId&&!t.road&&!t.playerBuilt&&canPlace(c,r))Object.assign(t,{wall:true,fixed:false,furnitureId:id});
      else f.removed=true;
      map.homeFurniture.push(f);
    }
    map.workshopFurnitureRevision=1;map.wallsVersion++;
  }

  // One data record owns drawing, hit selection, collision, salvage and rebuilding.
  function upgradeHomeFurniture(map,canAdd=()=>true){
    if(map.furnitureRevision>=3){ensureKitchenFurnishings(map,canAdd);return;}
    const extra=[
      {id:"dining_throne",type:"throne",name:"主座",c:20,r:9,w:2,h:1,refund:3,maxHp:160,hp:160,buildCost:6},
      {id:"kitchen_stove",type:"stove",name:"厨房炉灶",c:8,r:1,w:4,h:1,refund:3,maxHp:110,hp:110,buildCost:6}
    ];
    for(const [c,r]of [[19,11],[22,11],[19,13],[22,13],[19,15],[22,15]]){
      const inBlast=c===22&&r===13;
      const intact=(c===19&&r===13)||(c===22&&r===11);
      extra.push({id:`chair_${c}_${r}`,type:'chair',name:'宴会扶背椅',c,r,w:1,h:1,refund:1,maxHp:45,hp:intact?45:16,buildCost:2,...(inBlast?{charred:true}:{})});
    }
    for(const col of [...(map.homeColumns||[]),{c:30,r:1},{c:36,r:1}])extra.push({id:`column_${col.c}_${col.r}`,type:'column',name:'雕花石柱',c:col.c,r:col.r,w:1,h:1,refund:2,maxHp:180,hp:col.broken?55:180,buildCost:4});
    for(const [c,r]of [[31,2],[35,2],[31,5]])extra.push({id:`empty_chest_${c}_${r}`,type:'empty_chest',name:'空的宝箱',c,r,w:1,h:1,refund:1,maxHp:60,hp:25,buildCost:3});
    for(const [c,r]of [[30,8],[31,8],[30,10]])extra.push({id:`crate_${c}_${r}`,type:'crate',name:'储藏室木箱',c,r,w:1,h:1,refund:1,maxHp:55,hp:r===10?20:55,buildCost:2});
    for(const c of [31])extra.push({id:`barrel_${c}`,type:'barrel',name:'储藏室木桶',c,r:10,w:1,h:1,refund:1,maxHp:45,hp:c===36?15:45,buildCost:2});
    for(const f of map.homeFurniture){
      f.type=f.type||f.id;
      const names={sofa:'绛红长榻',table:'宴会长桌',shelf:'雕花书柜'};
      f.name=names[f.type]||f.name;f.maxHp=f.maxHp||({sofa:100,table:120,shelf:80}[f.type]||60);
      f.hp=f.hp??Math.round(f.maxHp*.35);f.buildCost=f.buildCost||f.refund+2;
    }
    for(const f of extra)if(!map.homeFurniture.some(a=>a.id===f.id)){
      const cells=[];for(let r=f.r;r<f.r+f.h;r++)for(let c=f.c;c<f.c+f.w;c++)cells.push(map.tiles[r][c]);
      // Existing saves may have a unit or player construction on a former decal.
      // Keep the record available to rebuild without overwriting those objects.
      if(!canAdd(f)||cells.some(t=>t.playerBuilt||t.furnitureId||t.wall&&!['column','empty_vault_chest','stove'].includes(t.fixtureId)))f.removed=true;
      map.homeFurniture.push(f);
    }
    for(const f of map.homeFurniture)if(!f.removed&&f.hp>0)for(let r=f.r;r<f.r+f.h;r++)for(let c=f.c;c<f.c+f.w;c++){
      const t=map.tiles[r][c];
      // Old saves had an unremovable static stove. The furniture record must
      // own its collision exclusively, so dismantling frees all four cells.
      if(f.type==='stove'&&t.fixtureId==='stove')delete t.fixtureId;
      Object.assign(t,{wall:true,fixed:false,furnitureId:f.id});
    }
    map.furnitureRevision=3;map.hasBreakableFurniture=true;map.wallsVersion++;
    ensureKitchenFurnishings(map,canAdd);
  }

  // The prologue depicts a small everyday dining nook, not the grand hall.
  // Keep the central aisle and both door approaches open; saved construction wins.
  function ensureKitchenFurnishings(map,canAdd){
    if(!map.home||map.kitchenLayoutRevision>=2)return;
    const defs=[
      {id:"kitchen_prep",type:"prep_counter",name:"备餐台",c:8,r:3,w:3,h:1,refund:2,maxHp:75,hp:75,buildCost:4},
      {id:"kitchen_seat",type:"throne",name:"餐椅",c:16,r:4,w:1,h:1,facing:"west",refund:2,maxHp:80,hp:80,buildCost:4},
      {id:"kitchen_hearth",type:"hearth",name:"餐厅壁炉",c:16,r:1,w:1,h:1,facing:"west",refund:2,maxHp:110,hp:110,buildCost:5},
      {id:"kitchen_meal",type:"meal_table",name:"餐桌",c:15,r:3,w:1,h:3,facing:"vertical",refund:2,maxHp:85,hp:85,buildCost:4}
    ];
    const cells=f=>{const out=[];for(let r=f.r;r<f.r+f.h;r++)for(let c=f.c;c<f.c+f.w;c++)out.push(map.tiles[r][c]);return out;};
    const moving=new Set(defs.slice(1).map(f=>f.id));
    const old=map.homeFurniture.filter(f=>moving.has(f.id));
    const blocked=(t,allowed)=>t.fixed||t.fixtureId||t.playerBuilt||t.road||((t.wall||t.furnitureId)&&!allowed.has(t.furnitureId));
    // Migrate the previous horizontal arrangement atomically. Do not move an
    // occupied chair, overwrite construction, or resurrect salvaged furniture.
    if(old.length){
      for(const f of defs.slice(1)){
        const prior=old.find(x=>x.id===f.id);
        if(prior&&(prior.removed||prior.hp<=0))continue;
        if(!canAdd(f)||cells(f).some(t=>blocked(t,moving)))return;
      }
      if(old.some(f=>!f.removed&&f.hp>0&&!canAdd(f)))return;
      for(const f of old)for(const t of cells(f))if(t.furnitureId===f.id){delete t.furnitureId;t.wall=false;t.fixed=false;}
    }
    for(const f of defs){
      let record=map.homeFurniture.find(a=>a.id===f.id);
      if(record){if(!moving.has(f.id))continue;Object.assign(record,{c:f.c,r:f.r,w:f.w,h:f.h,facing:f.facing});}
      else{record=f;if(!canAdd(f)||cells(f).some(t=>blocked(t,new Set())))record.removed=true;map.homeFurniture.push(record);}
      if(!record.removed&&record.hp>0)for(const t of cells(record))Object.assign(t,{wall:true,fixed:false,furnitureId:record.id});
    }
    map.kitchenLayoutRevision=2;map.wallsVersion++;
  }

  let _fallbackMap = null;
  function resolveMap(map) {
    if (map && map.tiles) return map;
    if (!_fallbackMap) _fallbackMap = createDefaultMap();
    return _fallbackMap;
  }

  function createInitialGates() {
    return [
      { id: "g_north", name: "北闸门 A", group: "A", c: 8,  r: 2, x: 8 * TILE,  y: 2 * TILE, w: TILE, h: TILE, closed: false },
      { id: "g_south", name: "南闸门 A", group: "A", c: 10, r: 9, x: 10 * TILE, y: 9 * TILE, w: TILE, h: TILE, closed: false },
      { id: "g_mid",   name: "中枢闸门 B", group: "B", c: 10, r: 5, x: 10 * TILE, y: 5 * TILE, w: TILE, h: TILE, closed: true }
    ];
  }

  function createInitialChests() {
    return [
      { id: "chest_sw", roomId: "sw_vault",      name: "西南宝库古箱", c: 3,  r: 8, x: 3 * TILE + 48,  y: 8 * TILE + 48, looted: false },
      { id: "chest_ne", roomId: "ne_vault",      name: "东北厚金大宝箱", c: 11, r: 2, x: 11 * TILE + 48, y: 2 * TILE + 48, looted: false },
      { id: "chest_se", roomId: "south_foundry", name: "东南炼金秘宝柜", c: 13, r: 8, x: 13 * TILE + 48, y: 8 * TILE + 48, looted: false }
    ];
  }

  function createWingChests(wingId) {
    if (wingId === "east") {
      return [
        {
          id: "chest_east", roomId: "east_mine", wingId: "east", name: "东翼龙金秘库",
          c: 23, r: 2, x: 23 * TILE + 48, y: 2 * TILE + 48,
          looted: false,
          loot: { gold: 38, itemId: "s_nova" }
        }
      ];
    }
    if (wingId === "south") {
      return [
        {
          id: "chest_south", roomId: "south_cellar", wingId: "south", name: "地窖古魂宝匣",
          c: 9, r: 13, x: 9 * TILE + 48, y: 13 * TILE + 48,
          looted: false,
          loot: { gold: 30, itemId: "w_plate" }
        }
      ];
    }
    return [];
  }

  function cellToWorld(c, r) {
    return { x: c * TILE + TILE * 0.5, y: r * TILE + TILE * 0.5 };
  }

  function getHomeBed(map){
    return map.bed||{c:34,r:14,w:2,h:4};
  }

  function worldToCell(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { c: 0, r: 0 };
    return {
      c: Math.floor(x / TILE),
      r: Math.floor(y / TILE)
    };
  }

  function getCell(map, c, r) {
    const m = resolveMap(map);
    if (!Number.isFinite(c) || !Number.isFinite(r)) return null;
    if (r < 0 || r >= m.rows || c < 0 || c >= m.cols) return null;
    return m.tiles[r][c];
  }

  function getWallRects(map) {
    const m = resolveMap(map);
    if (m._cachedWallsVer === m.wallsVersion && m._cachedWalls) {
      return m._cachedWalls;
    }
    const rects = [];
    for (let r = 0; r < m.rows; r++) {
      for (let c = 0; c < m.cols; c++) {
        if (m.tiles[r][c].wall) {
          rects.push({ c, r, x: c * TILE, y: r * TILE, w: TILE, h: TILE });
        }
      }
    }
    m._cachedWallsVer = m.wallsVersion;
    m._cachedWalls = rects;
    return rects;
  }

  // Live piston heads are narrow collision rectangles, not whole wall tiles.
  const pistonLists=new WeakMap();
  function bindPistons(map,pistons){if(map)pistonLists.set(map,pistons||[]);}
  function pistonRects(map){
    const out=[];
    for(const p of pistonLists.get(map)||[]){
      if(p.integrity===0||p.powered===false||!map.tiles[p.r]?.[p.c]?.wall||!(p.extension>0))continue;
      const d=32*Math.min(1,p.extension),x=p.x,y=p.y;
      if(p.dirX===1)out.push({x:x+48,y:y-24,w:d,h:48,pistonId:p.id});
      else if(p.dirX===-1)out.push({x:x-48-d,y:y-24,w:d,h:48,pistonId:p.id});
      else if(p.dirY===1)out.push({x:x-24,y:y+48,w:48,h:d,pistonId:p.id});
      else if(p.dirY===-1)out.push({x:x-24,y:y-48-d,w:48,h:d,pistonId:p.id});
    }
    return out;
  }
  function getActiveObstacles(gates, map) {
    const obs = getWallRects(map).slice();
    if (gates) {
      for (const gt of gates) {
        if (gt.closed) obs.push(gt);
      }
    }
    return obs;
  }

  function pointInRect(px, py, r, pad = 0) {
    return px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;
  }

  // Walkable/visibility queries run many times per 0.05s tick with dozens
  // of actors. Restrict collision candidates to the actual cells touched by
  // the geometry. This keeps exact rectangle collision, gate handling and
  // wall version behavior while avoiding a scan of EVERY wall per query.
  function visitNearbyObstacles(gates,map,minX,minY,maxX,maxY,visitor,includeMachines=false,ignorePistons=false){
    const m=resolveMap(map);
    const left=Math.max(0,Math.floor(minX/TILE)-1);
    const top=Math.max(0,Math.floor(minY/TILE)-1);
    const right=Math.min(m.cols-1,Math.floor(maxX/TILE));
    const bottom=Math.min(m.rows-1,Math.floor(maxY/TILE));
    for(let r=top;r<=bottom;r++){
      const row=m.tiles[r];
      for(let c=left;c<=right;c++){
        const cell=row[c];
        if(!cell.wall&&!(includeMachines&&cell.generatorId))continue;
        if(visitor({x:c*TILE,y:r*TILE,w:TILE,h:TILE,c,r,cell}))return true;
      }
    }
    if(!ignorePistons&&pistonLists.get(m)?.length)for(const ob of pistonRects(m)){
      if(ob.x>maxX||ob.y>maxY||ob.x+ob.w<minX||ob.y+ob.h<minY)continue;
      if(visitor(ob))return true;
    }
    for(const gt of gates||[]){
      if(!gt.closed||gt.x>maxX||gt.y>maxY||
         gt.x+gt.w<minX||gt.y+gt.h<minY)continue;
      if(visitor(gt))return true;
    }
    return false;
  }
  function isPointWalkable(px, py, radius = 16, gates = null, map = null, ignorePistons = false) {
    const bounds=resolveMap(map);
    if (px < TILE + radius || px > bounds.cols*TILE - TILE - radius ||
        py < TILE + radius || py > bounds.rows*TILE - TILE - radius) {
      return false;
    }
    return !visitNearbyObstacles(gates,bounds,
      px-radius,py-radius,px+radius,py+radius,
      r=>{
        if(radius<=0)return pointInRect(px,py,r,0);
        const dx=px-Math.max(r.x,Math.min(r.x+r.w,px)),dy=py-Math.max(r.y,Math.min(r.y+r.h,py));
        return dx*dx+dy*dy<Math.max(0,radius*radius-1e-5);
      },true,ignorePistons);
  }

  function resolveCircleWalls(ent, radius, gates = null, map = null) {
    for (let pass = 0; pass < 2; pass++) {
      // Requery at the updated position; a push can move an actor across a
      // cell boundary. The previous full-map two-pass loop did the same.
      visitNearbyObstacles(gates,map,
        ent.x-radius,ent.y-radius,ent.x+radius,ent.y+radius,r=>{
        const cx = Math.max(r.x, Math.min(ent.x, r.x + r.w));
        const cy = Math.max(r.y, Math.min(ent.y, r.y + r.h));
        const dx = ent.x - cx;
        const dy = ent.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < radius * radius) {
          if (d2 < 0.000001) {
            const edges=[ent.x-r.x,r.x+r.w-ent.x,ent.y-r.y,r.y+r.h-ent.y];
            const side=edges.indexOf(Math.min(...edges));
            if(side===0)ent.x=r.x-radius-0.01;
            else if(side===1)ent.x=r.x+r.w+radius+0.01;
            else if(side===2)ent.y=r.y-radius-0.01;
            else ent.y=r.y+r.h+radius+0.01;
            if(typeof ent.vx==="number"){ent.vx=0;ent.vy=0;}
          }else{
            const d = Math.sqrt(d2);
            const overlap = radius - d;
            ent.x += (dx / d) * overlap;
            ent.y += (dy / d) * overlap;
            if (typeof ent.vx === "number") {
              const nx = dx / d, ny = dy / d;
              const vn = ent.vx * nx + ent.vy * ny;
              if (vn < 0) {
                ent.vx -= 1.3 * vn * nx;
                ent.vy -= 1.3 * vn * ny;
              }
            }
          }
        }
        return false;
      },true);
    }
  }

  function segmentIntersectsRect(x1, y1, x2, y2, r, clearance=0) {
    // Same Liang-Barsky boundary order and arithmetic, without the
    // expanded-rectangle object or four temporary [p,q] arrays.
    const dx=x2-x1,dy=y2-y1,x=r.x-clearance,y=r.y-clearance;
    const w=r.w+clearance*2,h=r.h+clearance*2;
    let t0=0,t1=1;
    for(let i=0;i<4;i++){
      const p=i===0?-dx:i===1?dx:i===2?-dy:dy;
      const q=i===0?x1-x:i===1?x+w-x1:i===2?y1-y:y+h-y1;
      if(Math.abs(p)<1e-8){if(q<0)return false;}
      else{
        const t=q/p;
        if(p<0){if(t>t1)return false;if(t>t0)t0=t;}
        else{if(t<t0)return false;if(t<t1)t1=t;}
      }
    }
    return t0<=t1;
  }

  function isRayPointClear(px,py,rayX0,rayY0,rayX1,rayY1,gates=null,map=null,radius=4){
    const m=resolveMap(map);
    return !visitNearbyObstacles(gates,m,px-radius,py-radius,px+radius,py+radius,
      ob=>pointInRect(px,py,ob,radius));
  }  function hasLineOfSight(x1, y1, x2, y2, gates = null, map = null, clearance = 0) {
    if(!Number.isFinite(x1)||!Number.isFinite(y1)||!Number.isFinite(x2)||!Number.isFinite(y2)||!Number.isFinite(clearance))return false;
    return !visitNearbyObstacles(gates,map,
      Math.min(x1,x2)-clearance,Math.min(y1,y2)-clearance,
      Math.max(x1,x2)+clearance,Math.max(y1,y2)+clearance,
      r=>segmentIntersectsRect(x1,y1,x2,y2,r,clearance));
  }

  function getRoomAt(x, y, map = null) {
    const m = resolveMap(map);
    const { c, r } = worldToCell(x, y);
    const cell = getCell(m, c, r);
    if (!cell || (cell.wall && !cell.rockWing&&!cell.homeTerrain&&!cell.homePerimeterInitialized)) return null;
    const info = getNamedRegion(c, r, cell, m);
    return {
      ...info,
      c,
      r,
      slope: cell.slope,
      rockWing: cell.rockWing,
      brazier: cell.brazier,
      x: c * TILE,
      y: r * TILE,
      w: TILE,
      h: TILE
    };
  }

  function isCellPassable(m, c, r, closedGateSet) {
    if (c < 1 || c >= m.cols - 1 || r < 1 || r >= m.rows - 1) return false;
    const cell = m.tiles[r][c];
    if (!cell || cell.wall || cell.generatorId) return false;
    if (closedGateSet && closedGateSet.has(`${c},${r}`)) return false;
    return true;
  }

  function buildClosedGateSet(gates) {
    const set = new Set();
    if (!gates) return set;
    for (const gt of gates) {
      if(gt.closed)for(let dr=0;dr<Math.ceil(gt.h/TILE);dr++)for(let dc=0;dc<Math.ceil(gt.w/TILE);dc++)set.add(`${gt.c+dc},${gt.r+dr}`);
    }
    return set;
  }

  function findCellPath(startX, startY, targetX, targetY, gates = null, map = null, ignoreClosedGates = false, knownHazards = null, blockedCells = null, raidFamiliarity = null) {
    const m = resolveMap(map);
    // Preserve legacy shortest-path movement for monsters / heroes with no
    // observed hazards. Only heroes with actual intel use weighted detours.
    if(m.home&&(m.hasRoads || (knownHazards&&Object.keys(knownHazards).length)))
      return findBreachPath(startX,startY,targetX,targetY,ignoreClosedGates?[]:gates,m,{noBreach:true,knownHazards,blockedCells,raidFamiliarity,strictNoBreach:!!blockedCells});
    const start = worldToCell(startX, startY);
    const goal = worldToCell(targetX, targetY);
    if(blockedCells?.has(`${goal.c},${goal.r}`))return [];
    const closedSet = ignoreClosedGates ? new Set() : buildClosedGateSet(gates);

    if (!isCellPassable(m, start.c, start.r, closedSet) || !isCellPassable(m, goal.c, goal.r, closedSet)) {
      return [];
    }
    if (start.c === goal.c && start.r === goal.r) {
      return [{ id: `${goal.c},${goal.r}`, c: goal.c, r: goal.r, ...cellToWorld(goal.c, goal.r) }];
    }

    const startKey = `${start.c},${start.r}`;
    const goalKey = `${goal.c},${goal.r}`;
    const queue = [start];
    const prev = new Map([[startKey, null]]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    let found = false;
    while (queue.length > 0) {
      const cur = queue.shift();
      const curKey = `${cur.c},${cur.r}`;
      if (curKey === goalKey) { found = true; break; }
      for (const [dc, dr] of dirs) {
        const nc = cur.c + dc;
        const nr = cur.r + dr;
        const nKey = `${nc},${nr}`;
        if (prev.has(nKey)) continue;
        if (blockedCells?.has(nKey)) continue;
        if (!isCellPassable(m, nc, nr, closedSet)) continue;
        prev.set(nKey, curKey);
        queue.push({ c: nc, r: nr });
      }
    }

    if (!found) return [];
    const path = [];
    let k = goalKey;
    while (k) {
      const [cs, rs] = k.split(",").map(Number);
      const pos = cellToWorld(cs, rs);
      path.unshift({ id: k, c: cs, r: rs, x: pos.x, y: pos.y });
      k = prev.get(k);
    }
    return path;
  }

  // When a searched room has been sealed, travel toward the nearest
  // physically reachable OUTSIDE tile. Do not teleport to a treasure or
  // switch to the magically-known owner coordinates.
  function findReachableApproachPath(startX,startY,targetX,targetY,gates,map){
    const m=resolveMap(map),start=worldToCell(startX,startY),target=worldToCell(targetX,targetY);
    const closed=buildClosedGateSet(gates),key=(c,r)=>c+","+r;
    if(!isCellPassable(m,start.c,start.r,closed))return [];
    const queue=[start],seen=new Set([key(start.c,start.r)]),prev=new Map();
    let best=start,score=Infinity;
    for(let i=0;i<queue.length;i++){
      const a=queue[i],dist=(a.c-target.c)**2+(a.r-target.r)**2;
      if(dist<score){best=a;score=dist;}
      for(const[dc,dr]of[[1,0],[-1,0],[0,1],[0,-1]]){
        const c=a.c+dc,r=a.r+dr,k=key(c,r);
        if(seen.has(k)||!isCellPassable(m,c,r,closed))continue;
        seen.add(k);prev.set(k,key(a.c,a.r));queue.push({c,r});
      }
    }
    const path=[];let k=key(best.c,best.r),first=key(start.c,start.r);
    for(;k;k=prev.get(k)){
      const [c,r]=k.split(",").map(Number);path.unshift({id:k,c,r,...cellToWorld(c,r)});
      if(k===first)break;
    }
    return path;
  }

  // Travel time includes repeated strikes. A short detour is better than a wall;
  // a sealed room is still reachable through player masonry, never through rock.
  // Minimum-cost queue. For equal costs, the previous stable descending
  // sort followed by pop chose the latest inserted candidate first.
  function breachQueueBefore(a,b){return a.cost<b.cost||(a.cost===b.cost&&a.order>b.order);}
  function breachQueuePush(heap,node){
    let i=heap.length;heap.push(node);
    while(i>0){
      const p=(i-1)>>1;if(!breachQueueBefore(node,heap[p]))break;
      heap[i]=heap[p];i=p;
    }
    heap[i]=node;
  }
  function breachQueuePop(heap){
    const first=heap[0],last=heap.pop();
    if(heap.length){
      let i=0;
      while(2*i+1<heap.length){
        let child=2*i+1;
        if(child+1<heap.length&&breachQueueBefore(heap[child+1],heap[child]))child++;
        if(!breachQueueBefore(heap[child],last))break;
        heap[i]=heap[child];i=child;
      }
      heap[i]=last;
    }
    return first;
  }
  const breachDirections=[[1,0],[-1,0],[0,1],[0,-1]];
  const breachBeltVectors={E:[1,0],W:[-1,0],N:[0,-1],S:[0,1]};
  function findBreachPath(startX,startY,targetX,targetY,gates,map,hero={atk:8,cd:1,spd:60}) {
    const m=resolveMap(map),cols=m.cols,rows=m.rows,size=cols*rows;
    const start=worldToCell(startX,startY),goal=worldToCell(targetX,targetY);
    if(start.c<0||start.c>=cols||start.r<0||start.r>=rows||goal.c<0||goal.c>=cols||goal.r<0||goal.r>=rows)return [];
    const closed=buildClosedGateSet(gates);
    const sIdx=start.r*cols+start.c,gIdx=goal.r*cols+goal.c;
    const dist=new Float64Array(size);dist.fill(Infinity);dist[sIdx]=0;
    const prev=new Int32Array(size);prev.fill(-1);
    const open=[{c:start.c,r:start.r,idx:sIdx,cost:0,order:0}];
    let order=0;
    const risk=hero.riskWeight||1,seed=hero.breachSeed||0;
    const knownHazards=hero.knownHazards,blockedCells=hero.blockedCells,breachCrowd=hero.breachCrowd;
    const tiles=m.tiles;
    let furnitureById=null;
    if(m.homeFurniture?.length){
      furnitureById=new Map();
      for(let i=0;i<m.homeFurniture.length;i++){
        const f=m.homeFurniture[i];
        if(f&&!f.removed)furnitureById.set(f.id,f);
      }
    }
    const hasClosed=closed.size>0,hasBlocked=Boolean(blockedCells&&blockedCells.size>0);
    const closedMask=hasClosed?new Uint8Array(size):null;
    if(hasClosed){
      for(const k of closed){
        const comma=k.indexOf(',');
        const cc=+k.slice(0,comma),rr=+k.slice(comma+1);
        if(cc>=0&&cc<cols&&rr>=0&&rr<rows)closedMask[rr*cols+cc]=1;
      }
    }
    const blockedMask=hasBlocked?new Uint8Array(size):null;
    if(hasBlocked){
      for(const k of blockedCells){
        const comma=k.indexOf(',');
        const cc=+k.slice(0,comma),rr=+k.slice(comma+1);
        if(cc>=0&&cc<cols&&rr>=0&&rr<rows)blockedMask[rr*cols+cc]=1;
      }
    }
    const levelOf=k=>{const e=hero.raidFamiliarity?.[k],p=e?.points||0;return p>=4&&(e.practical||0)>=2?3:p>=2?2:p>=1?1:0;};
    const wetShockLearned=Math.max(levelOf("hazard:wet_arc"),levelOf("trap:t_shock"));
    const levelMemo=new Map();
    const getLearned=k=>{
      let v=levelMemo.get(k);
      if(v===undefined){v=levelOf(k);levelMemo.set(k,v);}
      return v;
    };
    const keyOf=idx=>{const r=(idx/cols)|0;return (idx-r*cols)+','+r;};
    while(open.length){
      const cur=breachQueuePop(open),cIdx=cur.idx;
      if(cur.cost!==dist[cIdx])continue;
      if(cIdx===gIdx)break;
      const curCell=tiles[cur.r][cur.c];
      let exposed=false;
      if(knownHazards&&!(curCell?.bridgeLife>0)){
        const stance=knownHazards[cur.c+','+cur.r];
        if(stance)exposed=(stance==="wet_arc"||stance==="spikes"||stance==="ember"||stance==="bath_lava"||
          typeof stance==="string"&&(stance.startsWith("trap:")||stance.startsWith("piston:")));
      }
      for(let d=0;d<4;d++){
        const dc=breachDirections[d][0],dr=breachDirections[d][1];
        const c=cur.c+dc,r=cur.r+dr;
        if(c<0||c>=cols||r<0||r>=rows)continue;
        const nIdx=r*cols+c;
        if((closedMask&&closedMask[nIdx])||(blockedMask&&blockedMask[nIdx]))continue;
        const t=tiles[r][c];
        if(!t||t.generatorId)continue;
        const furniture=t.furnitureId&&furnitureById?furnitureById.get(t.furnitureId):null;
        // Ordinary melee adventurers can still smash breakable furniture.
        // Demolition estimates can price ordinary tools slower than a hammer.
        // Bedrock/fixed walls remain truly impassable for everyone.
        const breakable=!hero.strictNoBreach&&t.wall&&!t.fixed&&!t.bedrock&&!t.rockWing&&
          (t.playerBuilt||furniture||t.buildMaterial==="wood")&&
          (!t.fixtureId||furniture)&&(!hero.noBreach||Boolean(furniture)||t.buildMaterial==="wood");
        if(t.wall&&!breakable)continue;
        let nk=null;
        let hazardCost=0;
        if(knownHazards){
          nk=c+','+r;
          const seen=knownHazards[nk];
          if(seen!==undefined){
            const conveyorDir=typeof seen==="string"&&seen.startsWith("conveyor:")?breachBeltVectors[seen.split(":")[1]]:null;
            const liveBeltDir=t.conveyor?breachBeltVectors[t.conveyor]:null;
            const blockedBelt=conveyorDir&&liveBeltDir&&!t.conveyorOff&&t.conveyorPowered!==false&&dc*conveyorDir[0]+dr*conveyorDir[1]>.45&&dc*liveBeltDir[0]+dr*liveBeltDir[1]<-.45;
            const hazardBase=blockedBelt?24:typeof seen==="string"&&seen.startsWith("piston:")?8*Math.max(1,Number(seen.split(":")[1])||1):seen==="bath_lava"?12:seen==="wet_arc"?22:
              seen==="scout_guard"?10:
              t.bridgeLife>0?0:(seen==="past_site"?3:seen==="spikes"?4:seen==="ember"?5:
              (seen==="trap:t_trapdoor"||seen==="trap:t_lava_pit"||seen==="trap:extended_spikes")?30:seen==="trap:t_shock"?26:typeof seen==="string"&&seen.startsWith("trap:")?6:0);
            if(hazardBase>0&&!(t.bridgeLife>0&&seen==="wet_arc")){
              const learned=(seen==="wet_arc"||seen==="trap:t_shock")
                ?wetShockLearned
                :getLearned(typeof seen==="string"&&seen.startsWith("piston:")?"hazard:piston":seen==="trap:extended_spikes"?"trap:t_spikes":typeof seen==="string"&&seen.startsWith("trap:")?seen:"hazard:"+seen);
              const famStep=(seen==="wet_arc"||seen==="trap:t_shock")?.5:.3;
              hazardCost=hazardBase*(1+learned*famStep);
            }
          }
        }
        let work=0,crowd=0,perimeterBias=0;
        if(breakable){
          const attack=furniture?hero.atk:t.buildMaterial==="wood"?(hero.breachWoodAtk??hero.atk):(hero.breachStoneAtk??hero.atk);
          const cadence=furniture?hero.cd:t.buildMaterial==="wood"?(hero.breachWoodCd??hero.cd):(hero.breachStoneCd??hero.cd);
          const rawWork=Math.ceil((furniture?furniture.hp:(t.wallHp||100))/Math.max(1,attack))*Math.max(.5,cadence||1)*(hero.spd||60)/TILE;
          work=t.naturalBreachWall?rawWork*.45:rawWork;
          if(breachCrowd){
            if(nk===null)nk=c+','+r;
            crowd=Math.min(64,(breachCrowd[nk]||0)*16);
          }
          if((t.naturalBreachWall||t.homePerimeterInitialized)&&seed){
            perimeterBias=(((seed*1103515245+c*374761393+r*668265263)>>>16)%45)*0.1;
          }
        }
        const cost=cur.cost+(t.road?.8:1)+hazardCost*risk+work*(exposed?1+2*risk:1)+crowd+perimeterBias;
        if(cost<dist[nIdx]){dist[nIdx]=cost;prev[nIdx]=cIdx;breachQueuePush(open,{c,r,idx:nIdx,cost,order:++order});}
      }
    }
    if(dist[gIdx]===Infinity)return [];
    const path=[];let idx=gIdx;
    while(idx>=0){
      const r=(idx/cols)|0,c=idx-r*cols;
      path.push({c,r,...cellToWorld(c,r)});
      if(idx===sIdx)break;
      idx=prev[idx];
    }
    path.reverse();
    return path;
  }

  function hasEntranceToSanctumPath(map, gates = null, ignoreClosedGates = true) {
    const goal=resolveMap(map).bossWorld||BOSS_WORLD;
    const path = findCellPath(
      ENTRANCE_WORLD.x, ENTRANCE_WORLD.y,
      goal.x, goal.y,
      gates, map, ignoreClosedGates
    );
    return {
      ok: path.length > 0,
      length: path.length,
      path
    };
  }

  function chooseNextMazeWaypoint(hero, gates, chests, map = null) {
    const m = resolveMap(map);
    if (m.home) {
      const door=(gates||[]).find(g=>g.frontDoor&&g.closed&&(hero.entrySide||"front")==="front");
      const searching=hero.guildMission==="seek_treasure"||hero.guildMission==="hunt_owner"&&!hero.ownerLocated||!hero.guildMission&&hero.greed>=.45;
      const available=(chests||[]).filter(c=>!c.looted&&!c.ceilingRailId);
      const chest=searching?(available.find(c=>c.id===hero.homeSearchChestId)||available.sort((a,b)=>Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y))[0]):null;
      const goal=door?cellToWorld(3,2):((hero.guildMission==="hunt_owner"&&hero.ownerLocated?hero.ownerLastSeen||m.bossWorld:hero.homeLootSearchGoal)||chest||(hero.guildMission==="seek_machine"||hero.guildMission==="hunt_owner"&&!hero.ownerLocated?m.machineOperator:m.bossWorld));
      const key=`${goal.x},${goal.y},${m.wallsVersion},${Boolean(door)},${hero.hazardIntelVersion||0}`;
      if(hero.homeWaypointGoal===key&&hero.homeWaypoint&&Math.hypot(hero.x-hero.homeWaypoint.x,hero.y-hero.homeWaypoint.y)>8)return hero.homeWaypoint;
      const current=worldToCell(hero.x,hero.y),routeStart=hero.homeRoute?.[0];
      const path=routeStart&&routeStart.c===current.c&&routeStart.r===current.r&&hero.homeRouteVersion===m.wallsVersion&&hero.homeRouteHazardVersion===(hero.hazardIntelVersion||0)?hero.homeRoute:(findCellPath(hero.x,hero.y,goal.x,goal.y,gates,m,false,hero.knownHazards).length?findCellPath(hero.x,hero.y,goal.x,goal.y,gates,m,false,hero.knownHazards):findReachableApproachPath(hero.x,hero.y,goal.x,goal.y,gates,m));
      const here=cellToWorld(worldToCell(hero.x,hero.y).c,worldToCell(hero.x,hero.y).r);
      const next=path[1]||path[0]||here;
      const offCenter=Math.hypot(hero.x-here.x,hero.y-here.y);
      // If already on the forward half of the current tile, do not walk
      // BACK toward its center: this can pin a caster against the squadmate
      // waiting behind them in a narrow hallway.
      const towardNext=(hero.x-here.x)*(next.x-here.x)+(hero.y-here.y)*(next.y-here.y);
      const forwardHalf=next!==here&&towardNext>8*TILE;
      // A small offset must not force every party member back to the same
      // cell center: two heroes then push each other forever at ±16px.
      // Recapture the center only when markedly off the route.
      const p=offCenter>25&&!forwardHalf?here:next;
      hero.homeWaypointGoal=key;hero.homeWaypoint={...p,id:`${worldToCell(p.x,p.y).c},${worldToCell(p.x,p.y).r}`};return hero.homeWaypoint;
    }
    const closedSet = buildClosedGateSet(gates);
    const curCell = hero.currentCell || worldToCell(hero.x, hero.y);
    hero.currentCell = curCell;
    const curPos = cellToWorld(curCell.c, curCell.r);

    if (Math.hypot(curPos.x - hero.x, curPos.y - hero.y) > 26 && isCellPassable(m, curCell.c, curCell.r, closedSet)) {
      return { id: `${curCell.c},${curCell.r}`, c: curCell.c, r: curCell.r, x: curPos.x, y: curPos.y };
    }

    hero.visitedWps = hero.visitedWps || {};
    hero.edgeCounts = hero.edgeCounts || {};
    const curKey = `${curCell.c},${curCell.r}`;
    if (!hero.visitedWps[curKey]) hero.visitedWps[curKey] = 1;

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const neighbors = [];
    for (const [dc, dr] of dirs) {
      const nc = curCell.c + dc;
      const nr = curCell.r + dr;
      if (isCellPassable(m, nc, nr, closedSet)) {
        neighbors.push({ c: nc, r: nr, key: `${nc},${nr}`, ...cellToWorld(nc, nr) });
      }
    }

    if (neighbors.length === 0) {
      return { id: curKey, c: curCell.c, r: curCell.r, x: curPos.x, y: curPos.y };
    }

    const edgeKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
    const unlootedChests = (chests || []).filter(c => !c.looted&&!c.ceilingRailId);
    let best = null;
    let bestScore = Infinity;

    for (const nb of neighbors) {
      const vCount = hero.visitedWps[nb.key] || 0;
      const eCount = hero.edgeCounts[edgeKey(curKey, nb.key)] || 0;

      let score = vCount * 1000 + eCount * 700;

      const distBoss = Math.hypot(BOSS_WORLD.x - nb.x, BOSS_WORLD.y - nb.y);
      score += distBoss * 0.22;

      if (hero.greed >= 0.45 && vCount === 0) {
        for (const ch of unlootedChests) {
          const dc = Math.hypot(ch.x - nb.x, ch.y - nb.y);
          if (dc < 380) score -= 780 * hero.greed;
        }
      }

      const idSeed = hero.id ? hero.id.charCodeAt(hero.id.length - 1) : 1;
      const jitter = ((idSeed * 37 + nb.c * 19 + nb.r * 23) % 140);
      score += jitter;

      if (score < bestScore) {
        bestScore = score;
        best = nb;
      }
    }

    if (best) {
      const ek = edgeKey(curKey, best.key);
      hero.edgeCounts[ek] = (hero.edgeCounts[ek] || 0) + 1;
      hero.visitedWps[best.key] = (hero.visitedWps[best.key] || 0) + 1;
      hero.currentCell = { c: best.c, r: best.r };
      hero.currentWpId = best.key;
      return { id: best.key, c: best.c, r: best.r, x: best.x, y: best.y };
    }

    return { id: curKey, c: curCell.c, r: curCell.r, x: curPos.x, y: curPos.y };
  }

  // Geometry is shared by painting, scouting and physical looting. Furniture
  // does not divide a room; door thresholds do, even while the door is open.
  const vaultFloorCache=new WeakMap();
  function getVaultFloor(map,gates=[]){
    const room=map?.homeRooms?.find(r=>r.id==='vault');
    if(!room||!map.tiles)return {cells:[],keys:new Set(),key:'none',surfaceKey:'none',exposed:true};
    const T=map.tileSize||TILE;
    const signature=[map.wallsVersion,room.c,room.r,room.w,room.h,
      ...gates.filter(g=>g.hp!==0).map(g=>[g.c,g.r,g.w,g.h].join(','))].join(':');
    const cached=vaultFloorCache.get(map.tiles);if(cached?.signature===signature)return cached.floor;
    const doorKeys=new Set();
    for(const g of gates)if(g.hp!==0)for(let r=g.r;r<g.r+Math.max(1,Math.ceil((g.h||T)/T));r++)for(let c=g.c;c<g.c+Math.max(1,Math.ceil((g.w||T)/T));c++)doorKeys.add(c+','+r);
    const pass=(c,r)=>{const t=getCell(map,c,r);return t&&(!t.wall||t.furnitureId||['empty_vault_chest','column'].includes(t.fixtureId))&&t.homeRoom!=='door'&&!doorKeys.has(c+','+r);};
    const original=[];
    for(let r=room.r;r<room.r+room.h;r++)for(let c=room.c;c<room.c+room.w;c++)if(pass(c,r))original.push({c,r});
    const anchor=map.treasureGoal||{c:room.c+Math.floor(room.w/2),r:room.r+Math.floor(room.h/2)};
    const seed=original.find(p=>p.c===anchor.c&&p.r===anchor.r)||original.slice().sort((a,b)=>Math.hypot(a.c-anchor.c,a.r-anchor.r)-Math.hypot(b.c-anchor.c,b.r-anchor.r))[0];
    const visited=new Set(),queue=seed?[seed]:[];if(seed)visited.add(seed.c+','+seed.r);
    let exposed=false;
    for(let i=0;i<queue.length;i++){
      const p=queue[i],t=getCell(map,p.c,p.r);
      if(p.c<=0||p.r<=0||p.c>=map.cols-1||p.r>=map.rows-1||['court','south_entry','east_entry'].includes(t.homeRoom)){exposed=true;break;}
      for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const c=p.c+dc,r=p.r+dr,key=c+','+r;
        if(!visited.has(key)&&pass(c,r)){visited.add(key);queue.push({c,r});}
      }
    }
    // An open treasury keeps its coins at its original site. Demolition never
    // deletes currency or floods every exterior/cavern with decorative coins.
    const surfaceCells=(exposed?original:queue).slice().sort((a,b)=>a.r-b.r||a.c-b.c);
    const cells=surfaceCells.filter(p=>!getCell(map,p.c,p.r).wall)
      .sort((a,b)=>a.r-b.r||a.c-b.c).map(p=>({...p,x:(p.c+.5)*T,y:(p.r+.5)*T}));
    const keys=new Set(cells.map(p=>p.c+','+p.r));
    // Rendering depends on the actual treasury surface, not unrelated topology versions.
    const surfaceIds=surfaceCells.map(p=>p.c+','+p.r);
    const floor={cells,keys,surfaceCells,surfaceKeys:new Set(surfaceIds),surfaceKey:T+':'+surfaceIds.join(';'),exposed,key:signature+':'+cells.map(p=>p.c+','+p.r).join(';')};
    vaultFloorCache.set(map.tiles,{signature,floor});return floor;
  }

  return {
    getVaultFloor,
    COLS,
    ROWS,
    TILE,
    WORLD_W,
    WORLD_H,
    ENTRANCE_CELL,
    SANCTUM_CELL,
    ENTRANCE_WORLD,
    BOSS_WORLD,
    SLOPE_VECTORS,
    EXPANSION_WINGS,
    ZONE_META,
    createDefaultMap,
    createHomeMap,
    getHomeBed,
    upgradeHomeFurniture,ensureHomeWorkshop,
    unlockMapWing,applyHomeWingTerrain,sealHomeWingLinks,reshapeSouthRockContour,ensureHomeGeothermalSites,ensureBathGeothermalSites,
    createInitialGates,
    createInitialChests,
    createWingChests,
    cellToWorld,
    worldToCell,
    getCell,
    isRaisedBatRoost,
    getWallRects,
    getActiveObstacles,bindPistons,
    isPointWalkable,
    resolveCircleWalls,

    isRayPointClear,
    hasLineOfSight,
    getRoomAt,
    findCellPath,
    findReachableApproachPath,
    findBreachPath,
    hasEntranceToSanctumPath,
    chooseNextMazeWaypoint
  };
}));
