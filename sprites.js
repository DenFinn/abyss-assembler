(function (root) {
  "use strict";

  const OUTLINE = "#191620";
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;

  const HERO_TIERS = (root.DungeonSim && root.DungeonSim.HERO_TIERS) || {
    iron:     { id:"iron",     name:"黑铁", mult:1.0,  main:"#7b8291", shade:"#4b505c", hi:"#a8b0bf", trim:"#565c69", accent:"#8c5838", eye:"#b0b8c4", glow:null },
    bronze:   { id:"bronze",   name:"青铜", mult:1.35, main:"#b58152", shade:"#754b2a", hi:"#e3b081", trim:"#d48c46", accent:"#3c709e", eye:"#ffe099", glow:null },
    silver:   { id:"silver",   name:"白银", mult:1.75, main:"#dce4f0", shade:"#7c8ba1", hi:"#ffffff", trim:"#5990cf", accent:"#e35252", eye:"#73f2ff", glow:null },
    platinum: { id:"platinum", name:"白金", mult:2.3,  main:"#f4f0ff", shade:"#9a8cb8", hi:"#ffffff", trim:"#ffd24d", accent:"#ffb838", eye:"#fff08a", glow:"rgba(255,216,94,0.34)" }
  };

  const LOOK_TABLES = {
    skins: [
      { id:"ivory", fill:"#fbe5d6", shade:"#d6ac94" },
      { id:"peach", fill:"#f5cea8", shade:"#c79367" },
      { id:"tan",   fill:"#d99d6e", shade:"#a3693f" },
      { id:"umber", fill:"#9a6446", shade:"#633b25" },
      { id:"frost", fill:"#ece9f7", shade:"#b2aed4" }
    ],
    hairs: [
      { id:"chestnut", fill:"#78482d", shade:"#452616", hi:"#b3724b" },
      { id:"blonde",   fill:"#e8bf54", shade:"#ab7b20", hi:"#fff0a8" },
      { id:"copper",   fill:"#d45834", shade:"#872b15", hi:"#ffa07d" },
      { id:"raven",    fill:"#2e3142", shade:"#171924", hi:"#656d8c" },
      { id:"silver",   fill:"#cfd8e8", shade:"#8390a6", hi:"#ffffff" },
      { id:"emerald",  fill:"#3d8c65", shade:"#1f543a", hi:"#7ed6a7" },
      { id:"violet",   fill:"#76489c", shade:"#41205e", hi:"#bc8ce6" }
    ],
    fStyles: [
      { id:"highPonytail" }, { id:"twinBuns" }, { id:"sideBraid" },
      { id:"sleekBob" }, { id:"longWaves" }, { id:"spikyPixie" }
    ],
    mStyles: [
      { id:"spiky" }, { id:"sidePart" }, { id:"wildMane" },
      { id:"buzz" }, { id:"curtain" }, { id:"topknot" }
    ],
    eyes: [{ id:"round" }, { id:"sharp" }, { id:"droopy" }, { id:"fierce" }, { id:"wink" }],
    irises: ["#3b6ea8", "#c4453c", "#479965", "#d9922b", "#7f54b3", "#2b3847"],
    mouths: [{ id:"smile" }, { id:"smirk" }, { id:"grit" }, { id:"open" }, { id:"flat" }],
    marks: [{ id:"none" }, { id:"none2" }, { id:"freckles" }, { id:"scar" }, { id:"bandage" }, { id:"blush" }, { id:"warpaint" }],
    beards: [{ id:"none" }, { id:"none2" }, { id:"stubble" }, { id:"goatee" }, { id:"mustache" }, { id:"full" }]
  };

  const HERO_LOOKS = {};
  (function initDistinctLooks() {
    const classIds = ["knight", "assassin", "mage", "cleric", "breaker", "ranger"];
    for (const gd of ["female", "male"]) {
      const styles = gd === "female" ? LOOK_TABLES.fStyles : LOOK_TABLES.mStyles;
      classIds.forEach((cid, i) => {
        HERO_LOOKS[`${cid}_${gd}`] = {
          skin: LOOK_TABLES.skins[(i + (gd === "male" ? 1 : 0)) % LOOK_TABLES.skins.length],
          hairColor: LOOK_TABLES.hairs[(i * 2 + (gd === "male" ? 3 : 0)) % LOOK_TABLES.hairs.length],
          hairStyle: styles[i % styles.length],
          eye: LOOK_TABLES.eyes[(i + (gd === "male" ? 2 : 0)) % LOOK_TABLES.eyes.length],
          iris: LOOK_TABLES.irises[(i + (gd === "male" ? 3 : 1)) % LOOK_TABLES.irises.length],
          mouth: LOOK_TABLES.mouths[(i + (gd === "male" ? 1 : 0)) % LOOK_TABLES.mouths.length],
          mark: LOOK_TABLES.marks[(i + (gd === "male" ? 3 : 2)) % LOOK_TABLES.marks.length],
          beard: gd === "male" ? LOOK_TABLES.beards[(i + 1) % LOOK_TABLES.beards.length] : LOOK_TABLES.beards[0]
        };
      });
    }
  })();

  // Active context & time bound during each draw call
  let g = null;
  let animT = 0;

  function inkShape(fn, fill, shadow = null, rim = null, lw = 3.0) {
    g.save();
    g.beginPath();
    fn();
    g.fillStyle = fill;
    g.fill();
    if (shadow || rim) {
      g.save();
      g.clip();
      if (shadow) {
        g.fillStyle = shadow;
        g.beginPath();
        g.rect(-90, 4, 180, 90);
        g.rect(6, -90, 90, 180);
        g.fill();
      }
      if (rim) {
        g.save();
        g.strokeStyle = rim;
        g.lineWidth = 4.2;
        g.translate(1.5, 1.5);
        g.beginPath();
        fn();
        g.stroke();
        g.restore();
      }
      g.restore();
    }
    g.strokeStyle = OUTLINE;
    g.lineWidth = lw;
    g.lineJoin = "round";
    g.lineCap = "round";
    // fill() keeps the current path; only the clipped details replace it.
    if(shadow||rim){g.beginPath();fn();}
    g.stroke();
    g.restore();
  }

  function shape(fn, fill, shadow = null, hi = null, lw = 2.6) {
    inkShape(fn, fill, shadow, hi, lw);
  }

  function polyPath(pts) {
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
  }

  function inkPoly(pts, fill, shadow = null, rim = null, lw = 3.0) {
    inkShape(() => polyPath(pts), fill, shadow, rim, lw);
  }

  function drawLimb(x0, y0, x1, y1, x2, y2, w1, w2, fill, dark, handColor = null) {
    g.save();
    g.lineCap = "round"; g.lineJoin = "round";
    g.strokeStyle = OUTLINE; g.lineWidth = w1 + 5.5;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.lineWidth = w2 + 5.5;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();

    g.strokeStyle = dark; g.lineWidth = w1;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.lineWidth = w2;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();

    g.strokeStyle = fill; g.lineWidth = Math.max(2, w1 - 2.4);
    g.beginPath(); g.moveTo(x0 - 0.8, y0 - 0.8); g.lineTo(x1 - 0.8, y1 - 0.8); g.stroke();
    g.lineWidth = Math.max(2, w2 - 2);
    g.beginPath(); g.moveTo(x1 - 0.8, y1 - 0.8); g.lineTo(x2 - 0.8, y2 - 0.8); g.stroke();

    if (handColor) {
      g.fillStyle = handColor;
      g.beginPath(); g.arc(x2, y2, w2 * 0.68 + 1.5, 0, TAU); g.fill();
      g.strokeStyle = OUTLINE; g.lineWidth = 2.6; g.stroke();
    }
    g.restore();
  }

  function drawEyes(lx, rx, y, r, pupilColor, angry = 0) {
    for (const [i, ex] of [lx, rx].entries()) {
      g.fillStyle = "#fff5dc";
      g.beginPath(); g.arc(ex, y, r, 0, TAU); g.fill();
      g.strokeStyle = OUTLINE; g.lineWidth = 2.2; g.stroke();
      g.fillStyle = pupilColor;
      g.beginPath(); g.arc(ex + 1.1, y + 0.3, r * 0.54, 0, TAU); g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(ex + 2, y - 1.2, r * 0.22, 0, TAU); g.fill();
      if (angry) {
        const dir = i === 0 ? 1 : -1;
        g.strokeStyle = OUTLINE; g.lineWidth = 2.8; g.lineCap = "round";
        g.beginPath();
        g.moveTo(ex - r * 1.25, y - r * (0.95 + dir * 0.42));
        g.lineTo(ex + r * 1.25, y - r * (0.95 - dir * 0.42));
        g.stroke();
      }
    }
  }

  const WHEEL_RADIUS = 25;
  const WHEEL_AXLE_X = -9;
  const WHEEL_AXLE_Y = 10;

  function drawTruckWheel(roll, lean) {
    const nearX = WHEEL_AXLE_X, farX = 13;
    const sideRadius = 19;
    // Far fork behind the rubber; the drive housing is drawn over the near hub.
    g.save(); g.translate(farX, WHEEL_AXLE_Y); g.rotate(lean);
    inkPoly([[-11,-31],[1,-29],[12,-19],[8,2],[-4,2],[-1,-17],[-9,-23]],
      "#505d69", "#2d343e", "#8797a0", 2.5);
    g.restore();

    g.save();
    g.translate(0, WHEEL_AXLE_Y);
    const tirePath = () => {
      g.moveTo(nearX, -WHEEL_RADIUS);
      g.lineTo(farX, -WHEEL_RADIUS);
      g.ellipse(farX, 0, sideRadius, WHEEL_RADIUS, 0, -Math.PI / 2, Math.PI / 2);
      g.lineTo(nearX, WHEEL_RADIUS);
      g.ellipse(nearX, 0, sideRadius, WHEEL_RADIUS, 0, Math.PI / 2, Math.PI * 1.5);
      g.closePath();
    };
    const rubber = g.createLinearGradient(0, -25, 0, 25);
    rubber.addColorStop(0, "#6b6771");
    rubber.addColorStop(0.33, "#46444e");
    rubber.addColorStop(1, "#24232c");
    inkShape(tirePath, rubber, null, null, 3.5);
    g.save();
    g.beginPath(); tirePath(); g.clip();
    for (let i = 0; i < 16; i++) {
      const a = (i * TAU / 16 + roll) % TAU;
      if (Math.cos(a) < 0) continue;
      const x = sideRadius * Math.cos(a), y = WHEEL_RADIUS * Math.sin(a);
      inkPoly([[nearX+x-1,y-2],[nearX+x+9,y-4],[nearX+x+11,y-1],
        [farX+x-1,y-2],[farX+x+2,y+1],[nearX+x+10,y+3],
        [nearX+x+8,y+1],[nearX+x-1,y+3]],
      y < 4 ? "#827d85" : "#51505a", null, null, 1.6);
    }
    g.restore();

    g.translate(nearX, 0);
    g.scale(sideRadius / WHEEL_RADIUS, 1);
    const ring = (radius, fill, rim, width) =>
      inkShape(() => g.arc(0, 0, radius, 0, TAU), fill, null, rim, width);
    ring(24, "#373540", "#73707b", 2.5);
    ring(16, "#a19aa0", "#d9c7b5", 2.3);
    ring(12.6, "#44434e", null, 1.8);
    g.rotate(roll);
    for (let i = 0; i < 6; i++) {
      inkPoly([[3,-2.5],[14,-3],[14,2.1],[3,3]], "#b5adb0", null, null, 1.2);
      g.rotate(TAU / 6);
    }
    inkShape(() => g.arc(0,-19.5,3.2,0,TAU), "#f1c784", null, null, 1.35);
    ring(8.5, "#b97a42", "#f1ca83", 1.6);
    g.restore();

    // Only the tire, rim and drive ring spin. The fork pivots with the saddle
    // around the actual bearing, so it stays bolted to the torso while leaning.
    g.save(); g.translate(nearX, WHEEL_AXLE_Y); g.rotate(lean);
    inkPoly([[-10,-32],[25,-32],[24,-23],[15,-20],[-7,-21],[-12,-25]],
      "#9a775b", "#594537", "#e8c184", 2.7);
    inkPoly([[-12,-25],[8,-25],[3,-18],[-7,-14],[-8,-7],[3,-5],[7,0],
      [2,6],[-7,6],[-15,-2],[-16,-15]], "#70858d", "#36444e", "#c0cfd0", 2.7);
    inkPoly([[-11,-23],[-4,-23],[-5,-19],[-12,-19]],
      "#c79558", "#604333", "#f4c17e", 1.4);
    inkShape(() => g.arc(0, 0, 5.3, 0, TAU), "#909fa6", "#495963", "#e1e5d9", 2);
    inkPoly([[-2.4,-2],[2.3,-2],[3,0],[1.8,2.5],[-2.2,2.5],[-3,0]],
      "#d6c7a8", null, null, 1.15);
    g.restore();
  }

  // Production geometry promoted from the final modular parts study.
  const legRise = id => root.DungeonSim?.getGolemLegRise(id) || 0;
  const MAIDEN_CAGE_RISE = 49;

  function drawBearing(x, y, radius, rim, hub) {
    drawLayeredShape(() => g.arc(x,y,radius,0,TAU), rim, null, 2);
    drawLayeredShape(() => g.arc(x,y,radius*.52,0,TAU), hub, null, 1.3);
    g.strokeStyle = "#ffe6b5"; g.lineWidth = 1.25;
    g.beginPath(); g.arc(x,y,radius*.76,3.75,5.05); g.stroke();
  }

  function drawPolishedLeg(id, travel, effort, compression) {
    if (id === "spring") {
      const cap = -6 + compression;
      tracePoly([[-18,cap],[18,cap],[20,cap+4],[16,cap+8.5],[-16,cap+8.5],[-20,cap+4]],
        "#8e6855", () => {
          g.fillStyle="#dfad75"; g.fillRect(-20,cap+1,40,2.5);
        }, 2.4);
      for (const x of [-13,13]) {
        const start = cap+8;
        tracePoly([[x-2.6,start],[x+2.6,start],[x+2,29],[x-2,29]], "#9badb5", null, 1.65);
        g.beginPath(); g.moveTo(x-7,start);
        for (let n=0;n<4;n++) {
          const y=lerp(start,30,n/4), next=lerp(start,30,(n+1)/4), r=7-n*.92;
          g.bezierCurveTo(x+r,y-1,x+r,(y+next)/2,x+1,(y+next)/2);
          g.bezierCurveTo(x-r,(y+next)/2,x-r,next,x-r+1,next);
        }
        g.lineCap="round";
        for (const [color,width] of [[OUTLINE,5.8],["#b9793a",3.6],["#f9d38e",1.45]]) {
          g.strokeStyle=color; g.lineWidth=width; g.stroke();
        }
        tracePoly([[x-6,30],[x+5,30],[x+8,34],[x-8,34]], "#594f4c", null, 2);
        tracePoly([[x-6,30],[x+5,30],[x+6,32],[x-6,32]], "#c9965e", null, 1.15);
      }
      return true;
    }
    if (id !== "spider") return false;
    const fill="#9481ae", shade="#4d3d63", light="#d4b7d8";
    for (const side of [-1,1]) for (let row=0;row<3;row++) {
      const phase = (row + (side < 0 ? 0 : 1))*Math.PI;
      const lift=Math.max(0,Math.sin(travel+phase))*effort*11;
      const sway = Math.cos(travel+phase)*effort*8;
      const hx=side*(8+row*3), hy=-7+row*6;
      const kx=side*(24+row*7)+sway*.42;
      const ky=(-17+row*9)-lift*.5;
      const fx=side*(25+row*9)+sway;
      const fy=(25+row*4)-lift;
      drawTaperedArm(hx,hy,kx,ky,fx,fy-4,4.2,3.2,1.4,fill,shade,light,2);
      tracePoly([[kx-4,ky],[kx-1,ky-4],[kx+4,ky-2],[kx+3,ky+4],[kx-2,ky+4]],fill,null,1.45);
      tracePoly([[fx-2,fy-5],[fx+2,fy-4],[fx+side*2,fy+2],[fx-2,fy]],light,null,1.35);
    }
    tracePoly([[-15,-7],[15,-7],[19,0],[12,7],[-12,7],[-19,0]], shade, null, 2);
    tracePoly([[-12,-6],[12,-6],[15,-2],[10,2],[-10,2],[-15,-2]], fill, null, 1.6);
    return true;
  }

  function drawRefinedLeg(id, t, stride, gait, effort) {
    if (id === "slimeleg") {
      const wave = Math.sin(gait) * effort;
      const toe = 29 + wave * 6;
      drawLayeredShape(() => {
        g.moveTo(-13,-6); g.quadraticCurveTo(0,-10,13,-6);
        g.bezierCurveTo(19,2,13,17,toe,24);
        g.bezierCurveTo(toe+10,27,toe+4,35,toe-6,34);
        g.quadraticCurveTo(13,37,5,34);
        g.quadraticCurveTo(-4,39,-14,35);
        g.quadraticCurveTo(-31-wave*6,38,-36-wave*6,32);
        g.bezierCurveTo(-38,26,-23,29,-21,14);
        g.quadraticCurveTo(-18,1,-13,-6); g.closePath();
      }, "#39bd8e", () => {
        g.fillStyle = "#247666";
        g.beginPath(); g.moveTo(-42,32); g.quadraticCurveTo(-10,31,7,26);
        g.quadraticCurveTo(21,32,42,26); g.lineTo(42,42); g.lineTo(-42,42); g.fill();
        g.fillStyle = "#80e8b4";
        g.beginPath(); g.ellipse(-8+wave*3,12,8,4,-.48,0,TAU); g.fill();
        g.fillStyle = "#c2ffe0";
        g.beginPath(); g.ellipse(-10+wave*3,10,4.3,1.7,-.48,0,TAU); g.fill();
        g.beginPath(); g.ellipse(toe-6,27,3.7,1.1,.12,0,TAU); g.fill();
        g.beginPath(); g.arc(6,19,2.3,0,TAU); g.fill();
      }, 2.7);
      return true;
    }
    if (id !== "twig") return false;
    for (const side of [-1, 1]) {
      const phase = side < 0 ? 0 : Math.PI;
      const lift = Math.max(0, Math.sin(gait + phase)) * effort * 10;
      const sweep = stride * side;
      const hip = side * 8;
      const knee = side * 14 + sweep * 6 + 1;
      const foot = side * 10 + sweep * 11;
      const kneeY = 15 - lift * .5;
      const sole = 34 - lift;
      const ankle = foot;
      const ankleY = sole - 5;
      drawTaperedArm(hip, 0, knee, kneeY, ankle, ankleY,
        3.7, 2.8, 2.6,
        "#7ab64f", "#3e672e", "#aed97c");
      tracePoly([[foot-4,sole-13],[foot+3,sole-13],[foot+4,sole-4],[foot-4,sole-4]], "#d7b889", null, 1.65);
      g.strokeStyle = "#71513a"; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(foot-3,sole-10); g.lineTo(foot+3,sole-8);
      g.moveTo(foot-3,sole-7); g.lineTo(foot+3,sole-5); g.stroke();
      drawLayeredShape(() => {
        g.moveTo(foot-4,sole-6); g.lineTo(foot+1,sole-6);
        g.quadraticCurveTo(foot+3,sole-3,foot+8,sole-4);
        g.quadraticCurveTo(foot+12,sole-3,foot+12,sole);
        g.lineTo(foot-5,sole); g.closePath();
      }, "#875d42", () => {
        g.fillStyle = "#c99568"; g.fillRect(foot+4,sole-4,9,2);
      }, 2);
    }
    tracePoly([[-13,-6],[13,-6],[11,5],[-11,5]], "#76533b", null, 2.4);
    return true;
  }

  const ROYAL_STEEL = "#9eb1c4";
  const ROYAL_STEEL_HI = "#dce8f2";
  const ROYAL_STEEL_SHADE = "#4d6075";
  const ROYAL_STEEL_DEEP = "#2a3647";
  const ROYAL_NAVY = "#274770";
  const ROYAL_NAVY_HI = "#436c9e";
  const ROYAL_NAVY_DEEP = "#182d4a";
  const ROYAL_GOLD = "#e3b962";
  const ROYAL_GOLD_HI = "#fff0b8";
  const ROYAL_GOLD_SHADE = "#8a6124";
  const ROYAL_CRIMSON = "#a82c3e";
  const ROYAL_CRIMSON_HI = "#d94858";
  const ROYAL_CRIMSON_SHADE = "#631724";
  const ROYAL_GLOW = "#ffcf5c";

  function drawRoyalPlate(points, highlight, shade, fill = ROYAL_STEEL, lw = 2.1) {
    tracePoly(points, fill, () => {
      if (shade) { g.fillStyle = shade; g.beginPath(); polyPath(shade); g.fill(); }
      if (highlight) { g.fillStyle = highlight; g.beginPath(); polyPath(highlight); g.fill(); }
    }, lw);
  }

  function drawRoyalGauntlet(x, y, angle = 0) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    // Armored knuckle cuff & backplate
    drawRoyalPlate(
      [[-5.2, -3.5], [5.2, -3.5], [6.2, 2.2], [3.5, 6.2], [-3.8, 6.2], [-6.0, 1.8]],
      [[-4.8, -3.2], [4.8, -3.2], [3.6, -0.4], [-4.5, -0.4]],
      [[1.5, 0.5], [6.0, 2.2], [3.5, 6.2], [-1.0, 6.2]],
      ROYAL_STEEL, 2.0
    );
    // Gold knuckle ridge
    tracePoly([[-4.8, -1.2], [4.8, -1.2], [4.2, 1.4], [-4.2, 1.4]], ROYAL_GOLD, () => {
      g.fillStyle = ROYAL_GOLD_HI; g.fillRect(-4.2, -1.2, 8.4, 1.2);
    }, 1.4);
    // Articulated finger plates & thumb
    tracePoly([[3.6, 1.0], [7.2, 2.2], [6.4, 5.2], [3.2, 4.4]], ROYAL_STEEL_SHADE, null, 1.5);
    g.strokeStyle = OUTLINE; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(-1.5, 2.2); g.lineTo(-1.2, 5.8); g.moveTo(1.6, 2.2); g.lineTo(1.8, 5.8); g.stroke();
    g.restore();
  }

  function drawRoyalLegs(t, stride, travel, effort, hit = 0) {
    // Revived & upgraded heavy royal crawler-tread / roller chassis
    const chug = effort > 0.08 ? Math.sin(t * 28) * 0.55 * effort : 0;
    const tilt = clamp(-hit * 0.08 + effort * 0.03, -0.14, 0.08);
    g.save();
    g.translate(0, chug);

    // Waist hydraulic turret pedestal (connects solidly into drawHipJoint)
    drawRoyalPlate(
      [[-18, -8], [18, -8], [23, 8], [-23, 8]],
      [[-17, -7.5], [4, -7.5], [2, 7], [-21, 7]],
      [[6, -7.5], [18, -8], [23, 8], [4, 7]],
      ROYAL_STEEL_SHADE, 2.3
    );
    // Twin hydraulic shock pistons
    for (const side of [-1, 1]) {
      tracePoly([[side * 11 - 2.4, -7], [side * 11 + 2.4, -7], [side * 11 + 2.4, 6], [side * 11 - 2.4, 6]],
        ROYAL_GOLD, () => { g.fillStyle = ROYAL_GOLD_HI; g.fillRect(side * 11 - 1.6, -7, 1.5, 13); }, 1.4);
    }
    // Central royal-navy turret plate with gold rivet
    tracePoly([[-7, -6], [7, -6], [8.5, 5], [-8.5, 5]], ROYAL_NAVY, null, 1.6);
    tracePoly([[0, -3.5], [3, -0.5], [0, 2.5], [-3, -0.5]], ROYAL_GOLD_HI, null, 1.2);

    // Exhaust dust/steam puffs behind treads when moving or jolted
    if (effort > 0.1 || hit > 0.25) {
      g.save();
      const puffPower = Math.max(effort, hit);
      for (let i = 0; i < 3; i++) {
        const p = ((t * 2.2 + i * 0.33) % 1);
        g.globalAlpha = (1 - p) * 0.42 * puffPower;
        g.fillStyle = "#c8cfd9";
        g.beginPath();
        g.arc(-34 - p * 18, 10 - p * 14 - i * 2, 3.2 + p * 4.5, 0, TAU);
        g.fill();
      }
      g.restore();
    }

    // Main heavy armored track chassis
    g.save();
    g.rotate(tilt);
    drawLayeredShape(() => {
      g.moveTo(-24, 5); g.lineTo(24, 5);
      g.quadraticCurveTo(33, 6, 36, 19);
      g.quadraticCurveTo(37, 33, 24, 34);
      g.lineTo(-27, 34);
      g.quadraticCurveTo(-37, 32, -36, 21);
      g.quadraticCurveTo(-34, 9, -24, 5);
      g.closePath();
    }, "#3b4454", () => {
      // Top beveled steel armor hood
      g.fillStyle = ROYAL_STEEL;
      g.beginPath(); polyPath([[-32, 6], [32, 6], [35, 14], [-35, 14]]); g.fill();
      // Royal-navy upper fender skirt
      g.fillStyle = ROYAL_NAVY;
      g.beginPath(); polyPath([[-28, 9], [28, 9], [31, 14], [-31, 14]]); g.fill();
      // Scrolling armored tread cleats along bottom
      const treadOffset = ((travel * 5.2) % 8.5 + 8.5) % 8.5;
      for (let tx = -42 + treadOffset; tx < 42; tx += 8.5) {
        tracePoly([[tx, 25], [tx + 6.5, 25], [tx + 4.5, 35], [tx - 2, 35]], ROYAL_STEEL_SHADE, () => {
          g.fillStyle = ROYAL_STEEL; g.fillRect(tx, 25, 5, 3);
        }, 1.35);
      }
    }, 2.8);

    // Gold-trimmed fender ridge & front armored ram bumper
    tracePoly([[-31, 10], [27, 10], [33, 15], [24, 16], [19, 13], [-31, 13]], ROYAL_GOLD, () => {
      g.fillStyle = ROYAL_GOLD_HI; g.fillRect(-29, 10, 52, 1.5);
    }, 1.5);
    drawRoyalPlate(
      [[27, 13], [36, 16], [37, 24], [30, 26], [26, 20]],
      [[28, 13.5], [35.5, 16], [33, 19], [27, 17]],
      [[31, 20], [37, 24], [30, 26]],
      ROYAL_STEEL, 1.9
    );

    // Recessed dark track bay + 4 rotating spoked road rollers
    tracePoly([[-26, 13], [25, 13], [30, 20], [26, 26], [-29, 26], [-32, 20]], "#1c202a", null, 1.9);
    const wheelRot = travel * 1.4;
    for (const wx of [-19, -6, 7, 20]) {
      drawBearing(wx, 20, 5.0, ROYAL_STEEL, ROYAL_NAVY);
      g.save();
      g.translate(wx, 20);
      g.rotate(wheelRot);
      g.strokeStyle = ROYAL_GOLD;
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(-3.4, 0); g.lineTo(3.4, 0);
      g.moveTo(0, -3.4); g.lineTo(0, 3.4);
      g.stroke();
      g.restore();
    }
    g.restore();
    g.restore();
  }

  function drawLeg(...args) { return withRoyalPartPaint(args[0], drawLegBase, args); }
  function drawLegBase(id,t,stride,travel=0,effort=0,compression=0,lean=0,tuck=0,hit=0) {
    if(id==="royal_leg"){
      drawRoyalLegs(t,stride,travel,effort,hit);
      return;
    }
    if (id === "wheel") {drawTruckWheel(travel,lean);return;}
    if (id === "gold_leg" || id === "gold_dragon_leg") {
      drawRareLegs(id === "gold_dragon_leg",stride,travel,effort,tuck,t);
      return;
    }
    if (drawPolishedLeg(id,travel,effort,compression) ||
        drawRefinedLeg(id,t,stride,travel,effort)) return;
    const step = (offset,lift) => Math.max(0,Math.sin(travel+offset))*effort*lift;
    if (id === "brute_leg") {
      // Centaur Four-Legged War Hooves (人马战蹄) — Heroic 3/4 Warhorse Front view
      // 1. Flowing horse tail sweeping out behind left-rear rump
      const tailWave = Math.sin(t * 3.4) * 2.0 + Math.sin(travel) * effort * 2.5;
      drawLayeredShape(() => {
        g.moveTo(-25, 0);
        g.bezierCurveTo(-35, 2 + tailWave * .3, -38, 12 + tailWave * .6, -33, 22 + tailWave);
        g.lineTo(-29, 25 + tailWave);
        g.quadraticCurveTo(-26, 17 + tailWave * .5, -24, 19 + tailWave * .5);
        g.quadraticCurveTo(-25, 10, -21, 5); g.closePath();
      }, "#3b2014", () => {
        g.fillStyle = "#21100a"; g.fillRect(-39, 7, 15, 20);
        g.fillStyle = "#6e412a";
        g.beginPath(); polyPath([[-26, 2], [-33, 7], [-33, 18 + tailWave], [-29, 15 + tailWave]]); g.fill();
      }, 1.8);
      // 2. Two darker muscular hind legs in 3/4 perspective depth (left-rear & peeking right-rear)
      for (const [side, hx, fxBase, soleBase, s] of [
        [-1, -22, -25, 29.5, -stride],
        [ 1,  15,  20, 30.5,  stride]
      ]) {
        const lift = step(side < 0 ? Math.PI : 0, 5);
        const fx = fxBase + s * 4, sole = soleBase - lift;
        const hockX = (hx + fx) * .5 + (side < 0 ? -3.5 : 2.5), hockY = 15 - lift * .35;
        drawLayeredShape(() => {
          g.moveTo(hx - 5.5, -1); g.quadraticCurveTo(hx + 5.5, -2, hx + 6.5, 4);
          g.quadraticCurveTo(hockX + 4.5, hockY - 2, hockX + 3.6, hockY + 2);
          g.lineTo(fx + 3.4, sole - 5.5); g.lineTo(fx - 3.4, sole - 5.5);
          g.quadraticCurveTo(hockX - 4.0, hockY + 2, hockX - 4.5, hockY - 2);
          g.quadraticCurveTo(hx - 7.5, 7, hx - 5.5, -1); g.closePath();
        }, "#6e381d", () => {
          g.fillStyle = "#452110"; g.fillRect(fx - 4.5, 9, 9, 20);
        }, 1.7);
        tracePoly([[fx - 4.5, sole - 5.5], [fx + 4.5, sole - 5.5], [fx + 5.4, sole], [fx - 5.4, sole]], "#342f38", () => {
          g.fillStyle = "#7a8694"; g.fillRect(fx - 5.4, sole - 1.8, 10.8, 1.8);
        }, 1.5);
      }
      // 3. Angled 3/4 warhorse barrel/flank extending back-left with crimson-trimmed barding
      drawLayeredShape(() => {
        g.moveTo(-10, -4);
        g.quadraticCurveTo(-24, -6, -30, -1);
        g.quadraticCurveTo(-32, 5, -26, 9.5);
        g.quadraticCurveTo(-18, 11.5, -8, 9.5);
        g.closePath();
      }, "#8f4e2c", () => {
        g.fillStyle = "#542712"; g.fillRect(-32, 5.5, 24, 6);
        g.fillStyle = "#c98150"; g.beginPath(); g.ellipse(-22, -0.5, 6.5, 2.8, 0.08, 0, TAU); g.fill();
      }, 2.0);
      drawLayeredShape(() => {
        g.moveTo(-27, -3.5); g.quadraticCurveTo(-18, -4.8, -10, -3.5);
        g.lineTo(-10, 5.5); g.quadraticCurveTo(-18, 6.8, -26, 4.5); g.closePath();
      }, "#5c3828", () => {
        g.fillStyle = "#8c3035"; g.fillRect(-27, 2.2, 18, 3.2);
        g.fillStyle = "#e3b34c"; g.fillRect(-27, 4.4, 18, 1.2);
      }, 1.5);
      // 4. Sculpted proud warhorse chest (positioned cleanly below waist belt so breast-collar & medallion show)
      drawLayeredShape(() => {
        g.moveTo(-17, -4.5); g.quadraticCurveTo(0, -7, 17, -4.5);
        g.quadraticCurveTo(21, 3, 15, 9.5); g.quadraticCurveTo(0, 12, -15, 9.5);
        g.quadraticCurveTo(-21, 3, -17, -4.5); g.closePath();
      }, "#ab6038", () => {
        g.fillStyle = "#70371b"; g.fillRect(-20, 6.5, 40, 6);
        g.fillStyle = "#e09c68"; g.beginPath(); g.ellipse(-6.5, 0.5, 7.2, 3.8, -0.15, 0, TAU); g.fill();
        g.fillStyle = "#e09c68"; g.beginPath(); g.ellipse(6.5, 0.5, 5.2, 3.3, 0.15, 0, TAU); g.fill();
      }, 2.2);
      // War-leather breast-collar & crimson trim + bronze medallion (fully visible beneath torso waist)
      tracePoly([[-16.5, -1.5], [-5, 3.5], [5, 3.5], [16.5, -1.5], [15.5, 2.5], [5, 7], [-5, 7], [-15.5, 2.5]], "#5c3828", () => {
        g.fillStyle = "#8c3035"; g.fillRect(-15.5, 2.5, 31, 2.0);
      }, 1.6);
      drawBearing(0, 5, 3.6, "#e3b34c", "#5c3828");
      // 5. Two foreground heavy muscular warhorse front legs
      for (const [side, s] of [[-1, stride], [1, -stride]]) {
        const lift = step(side < 0 ? 0 : Math.PI, 7);
        const hx = side * 10.5, kx = side * 11.2 + s * 3.5, fx = side * 11.8 + s * 5.5;
        const ky = 18 - lift * .4, sole = 34 - lift;
        const coat = side < 0 ? "#ab6038" : "#8f4e2c";
        const shade = side < 0 ? "#70371b" : "#542712";
        drawLayeredShape(() => {
          g.moveTo(hx - 6.8, 4); g.quadraticCurveTo(hx, 1, hx + 6.8, 4);
          g.quadraticCurveTo(kx + 5.6, ky - 4, kx + 4.4, ky);
          g.quadraticCurveTo(fx + 3.6, sole - 11, fx + 3.8, sole - 6.5);
          g.lineTo(fx - 3.8, sole - 6.5);
          g.quadraticCurveTo(fx - 3.6, sole - 11, kx - 4.4, ky);
          g.quadraticCurveTo(kx - 5.6, ky - 4, hx - 6.8, 4); g.closePath();
        }, coat, () => {
          g.fillStyle = shade; g.fillRect(fx, 2, 10, 29);
          if (side < 0) {
            g.fillStyle = "#e09c68"; g.beginPath(); g.ellipse(hx - 2, 10, 2.6, 5.8, 0, 0, TAU); g.fill();
          }
          g.strokeStyle = "#5e2b14"; g.lineWidth = 1.3; g.lineCap = "round";
          g.beginPath();
          g.moveTo(hx - side * 2.2, 6); g.quadraticCurveTo(hx, 12, kx - side * 1.4, ky - 1);
          g.moveTo(kx - 2.0, ky + 1); g.quadraticCurveTo(kx, ky + 2.4, kx + 2.0, ky + 1);
          g.stroke();
        }, 1.9);
        // Fuller feathered fetlock flare
        drawLayeredShape(() => {
          g.moveTo(fx - 4.0, sole - 10); g.lineTo(fx + 4.0, sole - 10);
          g.lineTo(fx + 5.8, sole - 4.8); g.lineTo(fx - 5.8, sole - 4.8); g.closePath();
        }, "#3b2014", null, 1.5);
        // Broader warhorse hoof + steel horseshoe rim
        drawLayeredShape(() => {
          g.moveTo(fx - 5.0, sole - 5.0); g.lineTo(fx + 5.0, sole - 5.0);
          g.lineTo(fx + 6.4, sole); g.lineTo(fx - 6.4, sole); g.closePath();
        }, "#342f38", () => {
          g.fillStyle = "#9aa6b5"; g.fillRect(fx - 6.4, sole - 1.8, 12.8, 2.0);
        }, 1.7);
      }
    } else if (id === "dragon_leg") {
      // Giant Shaggy Yeti Bigfoot Legs (雪怪冰足) — Front view
      // Broad shaggy snow-white furred pelvis skirt with jagged fur locks
      drawLayeredShape(() => {
        g.moveTo(-21, -7); g.lineTo(21, -7); g.lineTo(25, 2);
        g.lineTo(17, 8); g.lineTo(10, 4); g.lineTo(4, 9); g.lineTo(0, 5);
        g.lineTo(-4, 9); g.lineTo(-10, 4); g.lineTo(-17, 8); g.lineTo(-25, 2); g.closePath();
      }, "#eff6fc", () => {
        g.fillStyle = "#b8d1e6"; g.fillRect(2, -7, 24, 17);
        g.fillStyle = "#ffffff"; g.fillRect(-21, -7, 25, 4);
      }, 2.3);
      for (const [side, s] of [[-1, stride], [1, -stride]]) {
        const lift = step(side < 0 ? 0 : Math.PI, 6);
        const hx = side * 12, fx = side * 16 + s * 5;
        const sole = 34 - lift;
        const fur = side < 0 ? "#eff6fc" : "#d8e9f7";
        const shade = side < 0 ? "#b8d1e6" : "#93b5d4";
        // Thick bell-bottom shaggy Yeti leg (flares OUTWARD toward ankle)
        drawLayeredShape(() => {
          g.moveTo(hx - 8, -2);
          g.quadraticCurveTo(hx + 8, -3, fx + 10, 12 - lift * .3);
          g.lineTo(fx + 14, 18 - lift * .5);
          g.lineTo(fx + 11, sole - 8);
          g.lineTo(fx + 4, sole - 11);
          g.lineTo(fx, sole - 7);
          g.lineTo(fx - 5, sole - 11);
          g.lineTo(fx - 12, sole - 8);
          g.lineTo(fx - 14, 17 - lift * .5);
          g.lineTo(fx - 10, 11 - lift * .3);
          g.closePath();
        }, fur, () => {
          g.fillStyle = shade; g.fillRect(fx, -3, 16, 36);
          g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(hx - 2, 7, 4, 8, 0.1, 0, TAU); g.fill();
        }, 2.2);
        // Crystalline cyan-ice frost chunks encrusted at ankle cuff
        tracePoly([[fx - 12, sole - 12], [fx - 16, sole - 18], [fx - 7, sole - 14], [fx - 5, sole - 9]], "#7de6ff", () => {
          g.fillStyle = "#e6fdff"; g.fillRect(fx - 15, sole - 18, 4, 7);
        }, 1.5);
        tracePoly([[fx + 12, sole - 12], [fx + 16, sole - 18], [fx + 7, sole - 14], [fx + 5, sole - 9]], "#7de6ff", () => {
          g.fillStyle = "#e6fdff"; g.fillRect(fx + 9, sole - 18, 4, 7);
        }, 1.5);
        // HUGE wide flat-planted Yeti bare Bigfoot foot (4 chunky toes + ice toenails)
        drawLayeredShape(() => {
          g.moveTo(fx - 11, sole - 9); g.quadraticCurveTo(fx, sole - 11, fx + 11, sole - 9);
          g.lineTo(fx + 15, sole - 2); g.quadraticCurveTo(fx + 14, sole + 1, fx + 8, sole);
          g.lineTo(fx - 8, sole); g.quadraticCurveTo(fx - 14, sole + 1, fx - 15, sole - 2);
          g.closePath();
        }, "#4f6b8a", () => {
          g.fillStyle = "#31465e"; g.fillRect(fx + 1, sole - 11, 15, 13);
          g.fillStyle = "#7f9db8"; g.fillRect(fx - 10, sole - 9, 14, 3);
        }, 2.1);
        for (const tx of [-9.5, -3.2, 3.2, 9.5]) {
          tracePoly([[fx + tx - 2.6, sole - 4], [fx + tx + 2.6, sole - 4], [fx + tx + 2.2, sole + 1.2], [fx + tx - 2.2, sole + 1.2]], "#7de6ff", () => {
            g.fillStyle = "#e6fdff"; g.fillRect(fx + tx - 2, sole - 4, 2.2, 3.5);
          }, 1.25);
        }
      }
    }
  }

  function drawLegBackTail(...args) { return withRoyalPartPaint(args[0], drawLegBackTailBase, args); }
  function drawLegBackTailBase(id, t, gait, effort, tuck = 0) {
    if (id === "brute_leg") {
      // Centaur flowing horse tail rendered over the rump/hip seam
      const sw = Math.sin(t * 3.2) * 2.4 + Math.sin(gait) * effort * 3;
      // Flowing tapered S-curved horse tail sweeping gently to the right
      drawLayeredShape(() => {
        g.moveTo(-2.5, -1);
        g.quadraticCurveTo(0, -3, 2.5, -1);
        g.bezierCurveTo(7 + sw * .3, 6, 8 + sw * .7, 15, 4.5 + sw, 24);
        g.lineTo(1.5 + sw, 27);
        g.lineTo(-0.5 + sw, 24);
        g.lineTo(-2.5 + sw, 26);
        g.bezierCurveTo(-5 + sw * .5, 16, -5 + sw * .2, 6, -2.5, -1);
        g.closePath();
      }, "#3b2014", () => {
        g.fillStyle = "#21100a"; g.fillRect(0.5, -2, 11, 30);
        g.fillStyle = "#784830";
        g.beginPath(); polyPath([[-1.8, 0], [0.4, 0], [1.2 + sw * .6, 20], [-1.2 + sw * .6, 18]]); g.fill();
      }, 1.9);
      // Natural rounded chestnut tail-dock sitting cleanly on the upper croup
      drawLayeredShape(() => {
        g.moveTo(-3.8, -4.5); g.quadraticCurveTo(0, -6.5, 3.8, -4.5);
        g.quadraticCurveTo(4.2, 0.5, 0, 1.5); g.quadraticCurveTo(-4.2, 0.5, -3.8, -4.5); g.closePath();
      }, "#ab6038", () => {
        g.fillStyle = "#70371b"; g.fillRect(0, -6, 5, 8);
      }, 1.8);
      return;
    }
    if (id === "gold_dragon_leg") {
      const flick = Math.sin(gait) * effort * 4 + Math.sin(t * 4) * tuck * 3 + tuck * 10;
      drawLayeredShape(() => {
        g.moveTo(-6, -5);
        g.quadraticCurveTo(2, -9, 9, -3);
        g.quadraticCurveTo(-6, 13 + flick * 0.4, -25, 24 + flick * 0.8);
        g.quadraticCurveTo(-45, 34 + flick, -54, 31 + flick);
        g.quadraticCurveTo(-39, 22 + flick * 0.8, -23, 11 + flick * 0.4);
        g.quadraticCurveTo(-11, 2, -6, -5);
        g.closePath();
      }, "#812d3c", () => {
        g.fillStyle = "#512538"; g.fillRect(-58, 10, 68, 30);
      }, 2.6);
      for (const [x, y] of [[1, -2], [-9, 6 + flick * 0.2], [-20, 14 + flick * 0.5], [-31, 21 + flick * 0.8], [-42, 26 + flick]]) {
        drawRarePlate([[x - 4, y + 2], [x + 2, y - 3], [x + 7, y - 4], [x + 3, y + 3], [x - 3, y + 5]],
          [[x + 2, y - 3], [x + 7, y - 4], [x + 2, y], [x - 3, y + 2]], null);
      }
    }
  }

  function drawLegBack(...args) { return withRoyalPartPaint(args[0], drawLegBackBase, args); }
  function drawLegBackBase(id, t, stride, travel = 0, effort = 0, compression = 0, lean = 0, tuck = 0, hit = 0, includeTail = true) {
    if (id === "royal_leg") {
      drawRoyalLegs(t, stride, travel, effort, hit);
      return;
    }
    if (id === "slimeleg") {
      const wave = Math.sin(gaitWave(travel, effort));
      const rx = 31 + wave * 5;
      drawLayeredShape(() => {
        g.moveTo(-15, -6); g.quadraticCurveTo(0, -10, 15, -6);
        g.bezierCurveTo(21, 3, 22, 18, rx, 26);
        g.bezierCurveTo(rx + 6, 33, 22, 37, 8, 35);
        g.quadraticCurveTo(0, 38, -10, 35);
        g.quadraticCurveTo(-28, 37, -34 - wave * 4, 31);
        g.bezierCurveTo(-36, 23, -22, 17, -18, 5);
        g.quadraticCurveTo(-17, -2, -15, -6); g.closePath();
      }, "#39bd8e", () => {
        g.fillStyle = "#247666";
        g.beginPath(); g.moveTo(-40, 29); g.quadraticCurveTo(-10, 27, 10, 24);
        g.quadraticCurveTo(25, 29, 42, 24); g.lineTo(42, 42); g.lineTo(-40, 42); g.fill();
        g.fillStyle = "#80e8b4";
        g.beginPath(); g.ellipse(-7, 10, 7.5, 3.8, -0.35, 0, TAU); g.fill();
        g.fillStyle = "#c2ffe0";
        g.beginPath(); g.ellipse(-9, 8.5, 3.8, 1.5, -0.35, 0, TAU); g.fill();
        g.beginPath(); g.arc(11, 18, 2.2, 0, TAU); g.fill();
      }, 2.7);
      return;
    }
    if (id === "spring") {
      const cap = -6 + compression;
      tracePoly([[-18, cap], [18, cap], [20, cap + 4], [16, cap + 8.5], [-16, cap + 8.5], [-20, cap + 4]],
        "#735243", () => {
          g.fillStyle = "#c9965e"; g.fillRect(-20, cap + 1, 40, 2.5);
        }, 2.4);
      // Rear stabilizer crossbar & bolted mounting plate
      tracePoly([[-15, cap + 2.5], [15, cap + 2.5], [15, cap + 7], [-15, cap + 7]], "#5e6a75", () => {
        g.fillStyle = "#95a5b0"; g.fillRect(-14, cap + 3, 28, 1.8);
      }, 1.6);
      for (const x of [-13, 13]) {
        const start = cap + 8;
        tracePoly([[x - 2.6, start], [x + 2.6, start], [x + 2, 29], [x - 2, 29]], "#83959e", null, 1.65);
        g.beginPath(); g.moveTo(x + 7, start);
        for (let n = 0; n < 4; n++) {
          const y = lerp(start, 30, n / 4), next = lerp(start, 30, (n + 1) / 4), r = 7 - n * .92;
          g.bezierCurveTo(x - r, y - 1, x - r, (y + next) / 2, x - 1, (y + next) / 2);
          g.bezierCurveTo(x + r, (y + next) / 2, x + r, next, x + r - 1, next);
        }
        g.lineCap = "round";
        for (const [color, width] of [[OUTLINE, 5.8], ["#a66932", 3.6], ["#f0c67e", 1.45]]) {
          g.strokeStyle = color; g.lineWidth = width; g.stroke();
        }
        // Heel pad from behind
        tracePoly([[x - 7, 30], [x + 7, 30], [x + 8, 34], [x - 8, 34]], "#4f4644", null, 2);
        tracePoly([[x - 4, 28.5], [x + 4, 28.5], [x + 5, 31.5], [x - 5, 31.5]], "#b88754", null, 1.3);
      }
      return;
    }
    if (id === "spider") {
      const fill = "#9481ae", shade = "#4d3d63", light = "#d4b7d8";
      // Reverse row order so rear legs overlap front rows properly
      for (const side of [-1, 1]) for (let row = 2; row >= 0; row--) {
        const phase = (row + (side < 0 ? 1 : 0)) * Math.PI;
        const lift = Math.max(0, Math.sin(travel + phase)) * effort * 11;
        const sway = Math.cos(travel + phase) * effort * 8;
        const hx = side * (8 + (2 - row) * 3), hy = -7 + row * 5;
        const kx = side * (24 + (2 - row) * 6) + sway * .42;
        const ky = (-17 + row * 8) - lift * .5;
        const fx = side * (25 + (2 - row) * 8) + sway;
        const fy = (25 + row * 3.5) - lift;
        drawTaperedArm(hx, hy, kx, ky, fx, fy - 4, 4.2, 3.2, 1.4, fill, shade, light, 2);
        tracePoly([[kx - 4, ky], [kx - 1, ky - 4], [kx + 4, ky - 2], [kx + 3, ky + 4], [kx - 2, ky + 4]], fill, null, 1.45);
        tracePoly([[fx - 2, fy - 5], [fx + 2, fy - 4], [fx + side * 2, fy + 2], [fx - 2, fy]], light, null, 1.35);
      }
      // Sculpted segmented purple spider abdomen carapace seen from behind
      drawLayeredShape(() => {
        g.moveTo(-14, -8); g.quadraticCurveTo(0, -11, 14, -8);
        g.bezierCurveTo(21, -2, 20, 11, 10, 15);
        g.quadraticCurveTo(0, 18, -10, 15);
        g.bezierCurveTo(-20, 11, -21, -2, -14, -8);
        g.closePath();
      }, shade, () => {
        g.fillStyle = fill;
        g.beginPath(); g.ellipse(-4, 0, 13, 9, -0.1, 0, TAU); g.fill();
        g.fillStyle = light;
        g.beginPath(); g.ellipse(-6, -4, 6, 3, -0.2, 0, TAU); g.fill();
      }, 2.2);
      // Spinneret nubs at abdomen tip
      for (const sx of [-4.5, 0, 4.5]) {
        tracePoly([[sx - 2, 13], [sx + 2, 13], [sx + 1.5, 17.5], [sx - 1.5, 17.5]], "#bea6ca", null, 1.3);
      }
      return;
    }
    if (id === "wheel") {
      const tireW = 17;
      g.save();
      g.translate(0, WHEEL_AXLE_Y);
      // Brass axle end-nuts peeking outside fork
      for (const side of [-1, 1]) {
        tracePoly([[side * (tireW + 1), -4], [side * (tireW + 5), -3.5], [side * (tireW + 5), 3.5], [side * (tireW + 1), 4]], "#b97a42", () => {
          g.fillStyle = "#f1ca83"; g.fillRect(side > 0 ? tireW + 1 : -tireW - 5, -3.5, 4, 2.5);
        }, 1.5);
      }
      // Wide chunky rear rubber tire silhouette
      const tirePath = () => {
        g.roundRect(-tireW, -WHEEL_RADIUS, tireW * 2, WHEEL_RADIUS * 2, 9);
      };
      const rubber = g.createLinearGradient(-tireW, 0, tireW, 0);
      rubber.addColorStop(0, "#5c5964");
      rubber.addColorStop(0.28, "#46444e");
      rubber.addColorStop(0.75, "#31303a");
      rubber.addColorStop(1, "#1e1d26");
      inkShape(tirePath, rubber, null, null, 3.3);
      // Scrolling chevron treads across back of tire
      g.save();
      g.beginPath(); tirePath(); g.clip();
      for (let i = 0; i < 14; i++) {
        const a = (i * TAU / 14 - travel) % TAU;
        if (Math.cos(a) < -0.1) continue;
        const ty = WHEEL_RADIUS * Math.sin(a);
        const h = 3.2 * Math.max(0.35, Math.cos(a));
        inkPoly([
          [-tireW - 1, ty - h * 0.7], [-2, ty - h * 1.4], [0, ty - h * 0.6],
          [2, ty - h * 1.4], [tireW + 1, ty - h * 0.7],
          [tireW + 1, ty + h * 0.5], [2, ty - h * 0.2], [0, ty + h * 0.6],
          [-2, ty - h * 0.2], [-tireW - 1, ty + h * 0.5]
        ], ty < 4 ? "#7b7680" : "#4b4a54", null, null, 1.45);
      }
      g.restore();
      g.restore();

      // Rear steel fender fork + top bronze saddle
      g.save();
      g.translate(0, WHEEL_AXLE_Y);
      g.rotate(lean * 0.35);
      // Twin fork arms clasping sides
      for (const side of [-1, 1]) {
        inkPoly([
          [side * 13, -27], [side * 20, -23], [side * 21, 3], [side * 15, 3], [side * 14, -18]
        ], "#70858d", "#36444e", "#c0cfd0", 2.3);
      }
      // Curved steel rear mudguard spanning over top-back of tire
      drawLayeredShape(() => {
        g.moveTo(-19, -23); g.quadraticCurveTo(0, -32, 19, -23);
        g.lineTo(19, -8); g.quadraticCurveTo(0, -14, -19, -8);
        g.closePath();
      }, "#70858d", () => {
        g.fillStyle = "#c0cfd0"; g.fillRect(-19, -30, 38, 6);
        g.fillStyle = "#36444e"; g.fillRect(4, -30, 16, 24);
      }, 2.6);
      // Central rear rib & rivets on mudguard
      tracePoly([[-3.5, -27], [3.5, -27], [4.5, -11], [-4.5, -11]], "#909fa6", null, 1.6);
      for (const rx of [-12, 12]) {
        g.fillStyle = "#e1e5d9"; g.strokeStyle = OUTLINE; g.lineWidth = 1.2;
        g.beginPath(); g.arc(rx, -16, 1.7, 0, TAU); g.fill(); g.stroke();
      }
      // Bronze top saddle mount
      inkPoly([[-20, -32], [20, -32], [22, -24], [14, -21], [-14, -21], [-22, -24]],
        "#9a775b", "#594537", "#e8c184", 2.6);
      g.restore();
      return;
    }
    const step = (offset, lift) => Math.max(0, Math.sin(travel + offset)) * effort * lift;
    if (id === "twig") {
      for (const side of [-1, 1]) {
        const phase = side < 0 ? Math.PI : 0;
        const lift = Math.max(0, Math.sin(travel + phase)) * effort * 10;
        const sweep = stride * side;
        const hip = side * 8;
        const knee = side * 13 - sweep * 4;
        const foot = side * 10 - sweep * 7;
        const kneeY = 15 - lift * .5;
        const sole = 34 - lift;
        drawTaperedArm(hip, 0, knee, kneeY, foot, sole - 5, 3.7, 2.8, 2.6, "#7ab64f", "#3e672e", "#aed97c");
        // Back of shin wrap with crossed laces
        tracePoly([[foot - 4, sole - 13], [foot + 4, sole - 13], [foot + 4, sole - 4], [foot - 4, sole - 4]], "#cbb082", null, 1.65);
        g.strokeStyle = "#71513a"; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(foot - 3, sole - 10); g.lineTo(foot + 3, sole - 8);
        g.moveTo(foot - 3, sole - 7); g.lineTo(foot + 3, sole - 5); g.stroke();
        // Heel-on leather boot
        drawLayeredShape(() => {
          g.moveTo(foot - 4.5, sole - 6); g.lineTo(foot + 4.5, sole - 6);
          g.lineTo(foot + 5.5, sole); g.lineTo(foot - 5.5, sole); g.closePath();
        }, "#754f37", () => {
          g.fillStyle = "#4f3423"; g.fillRect(foot - 6, sole - 2, 12, 3);
        }, 2);
      }
      // Rear brown leather loincloth flap
      tracePoly([[-13, -6], [13, -6], [12, 6], [4, 4], [0, 8], [-4, 4], [-12, 6]], "#76533b", () => {
        g.fillStyle = "#523827"; g.fillRect(0, -6, 14, 15);
      }, 2.3);
      return;
    }
    if (id === "brute_leg") {
      // Centaur Four-Legged War Hooves — Muscular Heavy Warhorse Back view
      // 2 Darker muscular front legs peeking outside
      for (const [side, s] of [[-1, stride], [1, -stride]]) {
        const lift = step(side < 0 ? 0 : Math.PI, 5);
        const hx = side * 14.5, fx = side * 19 - s * 4, sole = 31 - lift;
        drawLayeredShape(() => {
          g.moveTo(hx - 4, -2); g.quadraticCurveTo(hx + side * 6.5, 3, fx + side * 3, 13 - lift * .3);
          g.lineTo(fx + 4.0, sole - 5); g.lineTo(fx - 4.0, sole - 5);
          g.quadraticCurveTo(hx - side * 2.5, 12, hx - 4, -2); g.closePath();
        }, "#6e381d", null, 1.7);
        tracePoly([[fx - 4.8, sole - 5.5], [fx + 4.8, sole - 5.5], [fx + 5.8, sole], [fx - 5.8, sole]], "#342f38", null, 1.5);
      }
      // 2 Foreground broad muscular hind legs (haunches -> hock -> sturdy cannon -> feathered fetlock -> hoof)
      for (const [side, s] of [[-1, -stride], [1, stride]]) {
        const lift = step(side < 0 ? Math.PI : 0, 7);
        const hx = side * 11, kx = side * 12.5 - s * 3, fx = side * 12.5 - s * 5;
        const ky = 16 - lift * .4, sole = 34 - lift;
        const coat = side < 0 ? "#ab6038" : "#8f4e2c";
        const shade = side < 0 ? "#70371b" : "#542712";
        drawLayeredShape(() => {
          g.moveTo(hx - 7.8, 1); g.quadraticCurveTo(hx, -2.5, hx + 7.8, 1);
          g.quadraticCurveTo(kx + 6.2, ky - 4, kx + 4.8, ky);
          g.quadraticCurveTo(fx + 3.8, sole - 12, fx + 4.0, sole - 7);
          g.lineTo(fx - 4.0, sole - 7);
          g.quadraticCurveTo(fx - 3.8, sole - 12, kx - 4.8, ky);
          g.quadraticCurveTo(kx - 6.2, ky - 4, hx - 7.8, 1); g.closePath();
        }, coat, () => {
          g.fillStyle = shade; g.fillRect(fx, 0, 10, 31);
          if (side < 0) {
            g.fillStyle = "#e09c68"; g.beginPath(); g.ellipse(hx - 2.2, 7, 3.0, 6.0, 0, 0, TAU); g.fill();
          }
          // Haunch/hamstring muscle seam & hock contour
          g.strokeStyle = "#5e2b14"; g.lineWidth = 1.3; g.lineCap = "round";
          g.beginPath();
          g.moveTo(hx - side * 3, 3); g.quadraticCurveTo(hx + side * 0.5, 9, kx - side * 1.5, ky - 1);
          g.moveTo(kx - 2.5, ky + 1); g.quadraticCurveTo(kx, ky + 2.8, kx + 2.5, ky + 1);
          g.stroke();
        }, 1.9);
        drawLayeredShape(() => {
          g.moveTo(fx - 4.2, sole - 11); g.lineTo(fx + 4.2, sole - 11);
          g.lineTo(fx + 6.2, sole - 5); g.lineTo(fx - 6.2, sole - 5); g.closePath();
        }, "#3b2014", null, 1.5);
        drawLayeredShape(() => {
          g.moveTo(fx - 5.2, sole - 5.5); g.lineTo(fx + 5.2, sole - 5.5);
          g.lineTo(fx + 6.8, sole); g.lineTo(fx - 6.8, sole); g.closePath();
        }, "#342f38", () => {
          g.fillStyle = "#9aa6b5"; g.fillRect(fx - 6.8, sole - 2, 13.6, 2.4);
        }, 1.7);
      }
      // Broad rounded muscular horse croup/rump with haunch definition (sits cleanly below waist belt)
      drawLayeredShape(() => {
        g.moveTo(-18.5, -4.5); g.quadraticCurveTo(0, -7.5, 18.5, -4.5);
        g.quadraticCurveTo(22, 4, 15, 11.5); g.quadraticCurveTo(0, 13.5, -15, 11.5);
        g.quadraticCurveTo(-22, 4, -18.5, -4.5); g.closePath();
      }, "#ab6038", () => {
        g.fillStyle = "#70371b"; g.fillRect(2, -6.5, 21, 21.5);
        g.fillStyle = "#e09c68"; g.beginPath(); g.ellipse(-8.5, 1, 6.5, 4.4, 0.2, 0, TAU); g.fill();
        g.strokeStyle = "#5e2b14"; g.lineWidth = 1.3; g.lineCap = "round";
        g.beginPath();
        g.moveTo(-14, 3); g.quadraticCurveTo(-8, 8.5, -4, 11);
        g.moveTo(14, 3); g.quadraticCurveTo(8, 8.5, 4, 11);
        g.stroke();
      }, 2.2);
      tracePoly([[-16, -3.5], [16, -3.5], [15, 1], [-15, 1]], "#5c3828", () => {
        g.fillStyle = "#8c3035"; g.fillRect(-15, -1.2, 30, 2.0);
      }, 1.6);
      if (includeTail) drawLegBackTail("brute_leg", t, travel, effort, tuck);
      return;
    }
    if (id === "dragon_leg") {
      // Giant Shaggy Yeti Bigfoot Legs — Back view (no tail)
      for (const [side, s] of [[-1, -stride], [1, stride]]) {
        const lift = step(side < 0 ? Math.PI : 0, 6);
        const hx = side * 12, fx = side * 16 - s * 4;
        const sole = 34 - lift;
        const fur = side < 0 ? "#eff6fc" : "#d8e9f7";
        const shade = side < 0 ? "#b8d1e6" : "#93b5d4";
        drawLayeredShape(() => {
          g.moveTo(hx - 8, -2);
          g.quadraticCurveTo(hx + 8, -3, fx + 10, 12 - lift * .3);
          g.lineTo(fx + 14, 18 - lift * .5);
          g.lineTo(fx + 11, sole - 8);
          g.lineTo(fx + 4, sole - 11);
          g.lineTo(fx, sole - 7);
          g.lineTo(fx - 5, sole - 11);
          g.lineTo(fx - 12, sole - 8);
          g.lineTo(fx - 14, 17 - lift * .5);
          g.lineTo(fx - 10, 11 - lift * .3);
          g.closePath();
        }, fur, () => {
          g.fillStyle = shade; g.fillRect(fx, -3, 16, 36);
        }, 2.2);
        tracePoly([[fx - 12, sole - 12], [fx - 16, sole - 18], [fx - 7, sole - 14], [fx - 5, sole - 9]], "#7de6ff", null, 1.5);
        tracePoly([[fx + 12, sole - 12], [fx + 16, sole - 18], [fx + 7, sole - 14], [fx + 5, sole - 9]], "#7de6ff", null, 1.5);
        drawLayeredShape(() => {
          g.moveTo(fx - 11, sole - 9); g.quadraticCurveTo(fx, sole - 11, fx + 11, sole - 9);
          g.lineTo(fx + 14, sole); g.lineTo(fx - 14, sole); g.closePath();
        }, "#4f6b8a", () => {
          g.fillStyle = "#31465e"; g.fillRect(fx + 1, sole - 11, 14, 12);
          g.fillStyle = "#7de6ff"; g.fillRect(fx - 13, sole - 2, 26, 2.2);
        }, 2.1);
      }
      drawLayeredShape(() => {
        g.moveTo(-21, -7); g.lineTo(21, -7); g.lineTo(25, 2);
        g.lineTo(17, 8); g.lineTo(10, 4); g.lineTo(4, 9); g.lineTo(0, 5);
        g.lineTo(-4, 9); g.lineTo(-10, 4); g.lineTo(-17, 8); g.lineTo(-25, 2); g.closePath();
      }, "#eff6fc", () => {
        g.fillStyle = "#b8d1e6"; g.fillRect(2, -7, 24, 17);
      }, 2.3);
      return;
    }
    if (id === "gold_leg" || id === "gold_dragon_leg") {
      const dragon = id === "gold_dragon_leg";
      if (dragon && includeTail) drawLegBackTail("gold_dragon_leg", t, travel, effort, tuck);
      for (const side of [-1, 1]) {
        const lift = Math.max(0, Math.sin(travel + (side < 0 ? Math.PI : 0))) * effort * 8;
        const sweep = stride * side;
        const x = side * 17 - sweep * 6;
        const knee = side * 17 - sweep * 3;
        const ky = (dragon ? 12 - 5 * tuck : 13) - lift * .53;
        const sole = 34 - lift - (dragon ? 14 * tuck : 0);
        drawTaperedArm(side * 10, 0, knee, ky, x, sole - 7, 7, 5.8, 4.2,
          dragon ? "#963744" : "#4b424f", dragon ? "#512538" : "#29242d", dragon ? "#ce6755" : "#aa999d", 2.2);
        if (dragon) {
          drawRarePlate([[knee - 6, ky - 4], [knee, ky - 7], [knee + 6, ky - 4], [knee + 5, ky + 4], [knee - 5, ky + 4]],
            [[knee - 5, ky - 3], [knee, ky - 7], [knee + 4, ky - 3]], [[knee + 1, ky - 3], [knee + 6, ky - 4], [knee + 5, ky + 4]]);
          drawRarePlate([[x - 5, sole - 12], [x, sole - 15], [x + 5, sole - 12], [x + 4, sole - 4], [x - 4, sole - 4]],
            [[x - 4, sole - 11], [x, sole - 15], [x + 2, sole - 10]], null);
          tracePoly([[x - 7, sole - 6], [x + 7, sole - 6], [x + 9, sole], [x - 9, sole]], "#782d3a", null, 1.7);
          for (const toe of [-5, 0, 5]) {
            tracePoly([[x + toe - 2, sole - 3], [x + toe + 2, sole - 3], [x + toe + side * 1.5, sole + 0.8], [x + toe - 1.5, sole + 0.8]], RARE_EDGE, null, 1.25);
          }
        } else {
          // Brass rear hydraulic damper rod + gold knee hinge bracket
          tracePoly([[knee - 2.2, ky - 11], [knee + 2.2, ky - 11], [knee + 2.2, ky + 1], [knee - 2.2, ky + 1]], "#b8873a", () => {
            g.fillStyle = RARE_EDGE; g.fillRect(knee - 1.5, ky - 11, 1.5, 12);
          }, 1.4);
          drawBearing(knee, ky, 5.6, "#ecc474", "#3e3449");
          // Curved golden calf armor plate
          drawRarePlate([[knee - 6, ky + 3], [knee + 6, ky + 3], [x + 5.5, sole - 10], [x - 5.5, sole - 10]],
            [[knee - 5, ky + 4], [knee + 1, ky + 4], [x, sole - 11], [x - 5, sole - 11]],
            [[knee + 2, ky + 3], [knee + 6, ky + 3], [x + 5.5, sole - 10], [x + 1, sole - 10]]);
          // Heel spur & golden boot heel
          drawRarePlate([[x - 7, sole - 7], [x + 7, sole - 7], [x + 9, sole + 1], [x - 9, sole + 1]],
            [[x - 6, sole - 6], [x + 4, sole - 6], [x + 4, sole - 3], [x - 6, sole - 3]],
            [[x + 2, sole - 6], [x + 9, sole + 1], [x - 2, sole + 1]]);
          tracePoly([[x - 2, sole - 10], [x + 2, sole - 10], [x + 2.5, sole - 5], [x - 2.5, sole - 5]], "#ecc474", null, 1.3);
        }
      }
      tracePoly([[-16, -7], [16, -7], [18, -2], [12, 5], [-12, 5], [-18, -2]], dragon ? "#812d3c" : "#423341", null, 2.25);
      drawRarePlate([[-11, -5], [11, -5], [8, 4], [0, 7], [-8, 4]], [[-11, -5], [11, -5], [8, -2], [-8, -2]], null);
    }
  }

  function drawLegSide(...args) { return withRoyalPartPaint(args[0], drawLegSideBase, args); }
  function drawLegSideBase(id, t, stride, travel = 0, effort = 0, compression = 0, lean = 0, tuck = 0, hit = 0, sideDir = 1) {
    g.save();
    if (sideDir < 0) g.scale(-1, 1);
    if (id === "royal_leg" || id === "wheel" || id === "gold_dragon_leg") {
      drawLeg(id, t, stride, travel, effort, compression, lean, tuck, hit);
      g.restore();
      return;
    }
    const step = (offset, lift) => Math.max(0, Math.sin(travel + offset)) * effort * lift;
    if (id === "slimeleg") {
      const wave = Math.sin(gaitWave(travel, effort)) * effort;
      const toe = 24 + wave * 5;
      drawLayeredShape(() => {
        g.moveTo(-12, -7); g.quadraticCurveTo(2, -10, 14, -5);
        g.bezierCurveTo(20, 4, 21, 17, toe, 25);
        g.bezierCurveTo(toe + 8, 29, toe + 3, 36, toe - 7, 35);
        g.quadraticCurveTo(6, 37, -10, 35);
        g.quadraticCurveTo(-30 - wave * 4, 37, -34 - wave * 4, 30);
        g.bezierCurveTo(-33, 24, -18, 21, -15, 7);
        g.quadraticCurveTo(-14, -2, -12, -7); g.closePath();
      }, "#39bd8e", () => {
        g.fillStyle = "#247666";
        g.beginPath(); g.moveTo(-38, 29); g.quadraticCurveTo(-8, 27, 12, 24);
        g.quadraticCurveTo(24, 28, 34, 25); g.lineTo(36, 42); g.lineTo(-38, 42); g.fill();
        g.fillStyle = "#80e8b4";
        g.beginPath(); g.ellipse(4 + wave * 2, 10, 7.5, 3.8, 0.38, 0, TAU); g.fill();
        g.fillStyle = "#c2ffe0";
        g.beginPath(); g.ellipse(6 + wave * 2, 8.5, 3.8, 1.5, 0.38, 0, TAU); g.fill();
        g.beginPath(); g.arc(-10, 19, 2.2, 0, TAU); g.fill();
      }, 2.7);
      g.restore();
      return;
    }
    if (id === "spring") {
      const cap = -6 + compression;
      tracePoly([[-15, cap], [15, cap], [17, cap + 4], [13, cap + 8.5], [-13, cap + 8.5], [-17, cap + 4]],
        "#8e6855", () => {
          g.fillStyle = "#dfad75"; g.fillRect(-17, cap + 1, 34, 2.5);
        }, 2.4);
      for (const [ox, rodCol, coilMain, coilHi, footCol] of [
        [-4.5, "#6f7f87", "#7d4d23", "#c9965e", "#443c3a"],
        [4.5, "#9badb5", "#b9793a", "#f9d38e", "#594f4c"]
      ]) {
        const start = cap + 8;
        tracePoly([[ox - 2.3, start], [ox + 2.3, start], [ox + 1.8, 29], [ox - 1.8, 29]], rodCol, null, 1.55);
        g.beginPath(); g.moveTo(ox - 6.5, start);
        for (let n = 0; n < 4; n++) {
          const y = lerp(start, 30, n / 4), next = lerp(start, 30, (n + 1) / 4), r = 6.5 - n * .85;
          g.bezierCurveTo(ox + r, y - 1, ox + r, (y + next) / 2, ox + 1, (y + next) / 2);
          g.bezierCurveTo(ox - r, (y + next) / 2, ox - r, next, ox - r + 1, next);
        }
        g.lineCap = "round";
        for (const [color, width] of [[OUTLINE, 5.4], [coilMain, 3.3], [coilHi, 1.35]]) {
          g.strokeStyle = color; g.lineWidth = width; g.stroke();
        }
        tracePoly([[ox - 6, 30], [ox + 8, 30], [ox + 11, 34], [ox - 7, 34]], footCol, null, 1.9);
        tracePoly([[ox - 5, 30], [ox + 7, 30], [ox + 8, 32], [ox - 5, 32]], "#c9965e", null, 1.1);
      }
      g.restore();
      return;
    }
    if (id === "spider") {
      const drawSpiderLayer = (isFar) => {
        const fill = isFar ? "#65537e" : "#9481ae";
        const shade = isFar ? "#382a4a" : "#4d3d63";
        const light = isFar ? "#9c87b5" : "#d4b7d8";
        const specs = [
          [-1, -13, -15, -24, 30, 0],
          [0, -2, -16, 4, 33, 1],
          [1, 13, -14, 29, 30, 2]
        ];
        for (const [dir, bx, by, baseFx, baseFy, row] of specs) {
          const phase = (row + (isFar ? 1 : 0)) * Math.PI;
          const lift = Math.max(0, Math.sin(travel + phase)) * effort * 10;
          const sway = Math.cos(travel + phase) * effort * 9;
          const hx = bx * 0.45 + (isFar ? 2 : -1), hy = -3 + (isFar ? -2 : 1);
          const kx = bx + dir * 6 + sway * 0.45 + (isFar ? 3 : 0);
          const ky = by - lift * 0.5 + (isFar ? -3 : 0);
          const fx = baseFx + sway + (isFar ? 5 : 0);
          const fy = baseFy - lift - (isFar ? 4 : 0);
          drawTaperedArm(hx, hy, kx, ky, fx, fy - 4, 4.0, 3.1, 1.4, fill, shade, light, 1.9);
          tracePoly([[kx - 3.5, ky], [kx - 1, ky - 3.5], [kx + 3.5, ky - 2], [kx + 2.5, ky + 3.5], [kx - 2, ky + 3.5]], fill, null, 1.4);
          tracePoly([[fx - 2, fy - 5], [fx + 2, fy - 4], [fx + dir * 2, fy + 2], [fx - 2, fy]], light, null, 1.3);
        }
      };
      drawSpiderLayer(true);
      tracePoly([[-14, -7], [14, -7], [17, 0], [11, 7], [-11, 7], [-17, 0]], "#4d3d63", null, 2);
      tracePoly([[-11, -6], [11, -6], [14, -2], [9, 2], [-9, 2], [-14, -2]], "#9481ae", null, 1.6);
      drawSpiderLayer(false);
      g.restore();
      return;
    }
    if (id === "twig") {
      for (const [isFar, phase, s] of [[true, Math.PI, -stride], [false, 0, stride]]) {
        const lift = Math.max(0, Math.sin(travel + phase)) * effort * 10;
        const hip = isFar ? 3 : -2;
        const knee = hip + s * 8 + 4;
        const foot = hip + s * 13;
        const kneeY = 15 - lift * .5;
        const sole = 34 - lift;
        const main = isFar ? "#5b8a3b" : "#7ab64f";
        const dark = isFar ? "#2f4e22" : "#3e672e";
        const hi = isFar ? "#85b05f" : "#aed97c";
        drawTaperedArm(hip, 0, knee, kneeY, foot, sole - 5, 3.7, 2.9, 2.6, main, dark, hi);
        tracePoly([[foot - 4, sole - 13], [foot + 3.5, sole - 13], [foot + 4, sole - 4], [foot - 4, sole - 4]],
          isFar ? "#b3976c" : "#d7b889", null, 1.65);
        g.strokeStyle = "#71513a"; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(foot - 3, sole - 10); g.lineTo(foot + 3, sole - 8);
        g.moveTo(foot - 3, sole - 7); g.lineTo(foot + 3, sole - 5); g.stroke();
        drawLayeredShape(() => {
          g.moveTo(foot - 4.5, sole - 6); g.lineTo(foot + 1, sole - 6);
          g.quadraticCurveTo(foot + 4, sole - 3, foot + 9, sole - 4);
          g.quadraticCurveTo(foot + 13, sole - 3, foot + 12, sole);
          g.lineTo(foot - 5.5, sole); g.closePath();
        }, isFar ? "#694731" : "#875d42", () => {
          g.fillStyle = isFar ? "#9c704b" : "#c99568"; g.fillRect(foot + 4, sole - 4, 9, 2);
        }, 2);
        if (isFar) {
          tracePoly([[-12, -6], [12, -6], [11, 5], [2, 3], [-2, 6], [-11, 4]], "#76533b", () => {
            g.fillStyle = "#523827"; g.fillRect(-12, -6, 9, 12);
          }, 2.3);
        }
      }
      g.restore();
      return;
    }
    if (id === "dragon_leg") {
      // Giant Shaggy Yeti Bigfoot Legs — Side profile facing +X
      for (const [isFar, phase, s] of [[true, Math.PI, -stride], [false, 0, stride]]) {
        const lift = step(phase, 6);
        const hx = isFar ? 4 : -2;
        const fx = hx + s * 9;
        const sole = 34 - lift;
        const fur = isFar ? "#bfd5e8" : "#eff6fc";
        const shade = isFar ? "#85a6c4" : "#b8d1e6";
        // Thick shaggy bell-bottom fur leg (no skinny tube)
        drawLayeredShape(() => {
          g.moveTo(hx - 9, -2);
          g.quadraticCurveTo(hx + 8, -3, fx + 10, 12 - lift * .3);
          g.lineTo(fx + 14, 18 - lift * .5);
          g.lineTo(fx + 10, sole - 8);
          g.lineTo(fx + 2, sole - 10);
          g.lineTo(fx - 4, sole - 7);
          g.lineTo(fx - 12, sole - 9);
          g.lineTo(fx - 14, 17 - lift * .5);
          g.lineTo(fx - 10, 10 - lift * .3);
          g.closePath();
        }, fur, () => {
          g.fillStyle = shade; g.fillRect(fx - 15, -3, 14, 36);
          if (!isFar) {
            g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(hx + 3, 7, 4, 8, -0.1, 0, TAU); g.fill();
          }
        }, 2.1);
        // Ice ankle crystal behind
        tracePoly([[fx - 9, sole - 12], [fx - 16, sole - 17], [fx - 5, sole - 9]], "#7de6ff", null, 1.4);
        // HUGE elongated Bigfoot snow-foot (thick heel, heavy arch, long forward toes)
        drawLayeredShape(() => {
          g.moveTo(fx - 12, sole - 9);
          g.quadraticCurveTo(fx + 4, sole - 11, fx + 17, sole - 5);
          g.quadraticCurveTo(fx + 21, sole - 2, fx + 18, sole + 0.5);
          g.lineTo(fx - 13, sole + 0.5); g.closePath();
        }, isFar ? "#3b526b" : "#4f6b8a", () => {
          g.fillStyle = fur; g.fillRect(fx - 12, sole - 10, 19, 3.5);
          g.fillStyle = "#7f9db8"; g.fillRect(fx, sole - 6, 15, 2.5);
        }, 2.1);
        for (const ox of [7, 12.5, 17.5]) {
          tracePoly([[fx + ox - 2.2, sole - 4], [fx + ox + 1.8, sole - 4], [fx + ox + 4.5, sole + 0.5], [fx + ox + 0.5, sole + 0.5]], "#7de6ff", null, 1.25);
        }
        if (isFar) {
          drawLayeredShape(() => {
            g.moveTo(-19, -7); g.lineTo(19, -7); g.lineTo(22, 2);
            g.lineTo(12, 7); g.lineTo(3, 3); g.lineTo(-4, 8); g.lineTo(-13, 3); g.lineTo(-21, 2); g.closePath();
          }, "#eff6fc", () => {
            g.fillStyle = "#b8d1e6"; g.fillRect(-21, -7, 15, 15);
          }, 2.2);
        }
      }
      g.restore();
      return;
    }
    if (id === "brute_leg") {
      // Centaur Four-Legged War Hooves — Heavy Muscular Warhorse Side Profile facing +X
      const drawEquineFrontLeg = (hx, fx, sole, isFar) => {
        const coat = isFar ? "#733c20" : "#ab6038";
        const shade = isFar ? "#4a220f" : "#70371b";
        const kx = (hx + fx) * .5 + 2.5, ky = 17 - (34 - sole) * .35;
        // Broad muscular shoulder & forearm -> sculpted rounded knee -> sturdy cannon bone
        drawLayeredShape(() => {
          g.moveTo(hx - 8.2, -1); g.quadraticCurveTo(hx + 5, -2.5, hx + 9.5, 5);
          g.quadraticCurveTo(kx + 5.5, ky - 3.5, kx + 4.4, ky + 1.5);
          g.lineTo(fx + 3.6, sole - 8); g.lineTo(fx - 3.6, sole - 8);
          g.quadraticCurveTo(kx - 4.8, ky + 1.5, kx - 4.8, ky - 2.5);
          g.quadraticCurveTo(hx - 8.5, 8, hx - 8.2, -1); g.closePath();
        }, coat, () => {
          g.fillStyle = shade; g.fillRect(fx - 9, 0, 8.5, 30);
          if (!isFar) {
            g.fillStyle = "#e09c68"; g.beginPath(); g.ellipse(hx + 3, 6, 3.2, 6.2, 0.25, 0, TAU); g.fill();
            // Real equine deltoid/forearm muscle crease & flexor tendon shadow
            g.strokeStyle = "#5e2b14"; g.lineWidth = 1.35; g.lineCap = "round";
            g.beginPath();
            g.moveTo(hx - 4, 2); g.quadraticCurveTo(hx + 1, 9, kx - 1.5, ky - 1);
            g.moveTo(kx - 2.5, ky + 2); g.lineTo(fx - 1.5, sole - 10);
            g.stroke();
          }
        }, 1.85);
        // Fuller feathered fetlock tuft
        drawLayeredShape(() => {
          g.moveTo(fx - 4.4, sole - 10); g.lineTo(fx + 3.8, sole - 10);
          g.lineTo(fx + 4.8, sole - 5); g.lineTo(fx - 6.2, sole - 5); g.closePath();
        }, isFar ? "#26130b" : "#3b2014", null, 1.45);
        // Broader warhorse hoof + steel horseshoe rim
        drawLayeredShape(() => {
          g.moveTo(fx - 5.0, sole - 5.5); g.lineTo(fx + 4.8, sole - 5.5);
          g.lineTo(fx + 7.8, sole); g.lineTo(fx - 5.2, sole); g.closePath();
        }, isFar ? "#262229" : "#342f38", () => {
          g.fillStyle = isFar ? "#697380" : "#9aa6b5"; g.fillRect(fx - 5.2, sole - 2, 13.0, 2.3);
        }, 1.65);
      };

      const drawEquineHindLeg = (hx, fx, sole, isFar) => {
        const coat = isFar ? "#733c20" : "#ab6038";
        const shade = isFar ? "#4a220f" : "#70371b";
        const hockX = (hx + fx) * .5 - 7.5, hockY = 17 - (34 - sole) * .35;
        // Massive rounded muscular thigh & gaskin -> strong sculpted hock -> sturdy cannon
        drawLayeredShape(() => {
          g.moveTo(hx - 11.5, -1.5); g.quadraticCurveTo(hx + 7, -2.5, hx + 10.5, 5.5);
          g.quadraticCurveTo(hockX + 7.5, hockY - 2.5, hockX + 4.2, hockY + 2);
          g.lineTo(fx + 3.8, sole - 8); g.lineTo(fx - 3.8, sole - 8);
          g.quadraticCurveTo(hockX - 4.8, hockY + 2, hockX - 5.5, hockY - 2.5);
          g.quadraticCurveTo(hx - 13.5, 8, hx - 11.5, -1.5); g.closePath();
        }, coat, () => {
          g.fillStyle = shade; g.fillRect(hockX - 7, 0, 9.5, 30);
          if (!isFar) {
            g.fillStyle = "#e09c68"; g.beginPath(); g.ellipse(hx + 2, 5.5, 4.2, 6.5, -0.25, 0, TAU); g.fill();
            // Real equine hamstring/stifle muscle crease & Achilles tendon contour
            g.strokeStyle = "#5e2b14"; g.lineWidth = 1.35; g.lineCap = "round";
            g.beginPath();
            g.moveTo(hx - 6.5, 2); g.quadraticCurveTo(hx - 2, 10, hockX - 1.5, hockY - 1);
            g.moveTo(hx + 5, 4); g.quadraticCurveTo(hx + 3, 10, hockX + 2, hockY - 2);
            g.moveTo(hockX - 2.2, hockY + 2); g.lineTo(fx - 1.5, sole - 10);
            g.stroke();
          }
        }, 1.85);
        drawLayeredShape(() => {
          g.moveTo(fx - 4.4, sole - 10); g.lineTo(fx + 3.8, sole - 10);
          g.lineTo(fx + 4.8, sole - 5); g.lineTo(fx - 6.2, sole - 5); g.closePath();
        }, isFar ? "#26130b" : "#3b2014", null, 1.45);
        drawLayeredShape(() => {
          g.moveTo(fx - 5.0, sole - 5.5); g.lineTo(fx + 4.8, sole - 5.5);
          g.lineTo(fx + 7.8, sole); g.lineTo(fx - 5.2, sole); g.closePath();
        }, isFar ? "#262229" : "#342f38", () => {
          g.fillStyle = isFar ? "#697380" : "#9aa6b5"; g.fillRect(fx - 5.2, sole - 2, 13.0, 2.3);
        }, 1.65);
      };

      // 1. Lush S-curved multi-strand flowing horse tail sweeping off rump (-X)
      const tailWave = Math.sin(t * 3.5) * 2.5 + effort * 3;
      drawLayeredShape(() => {
        g.moveTo(-44, -4);
        g.bezierCurveTo(-55, -4 + tailWave * .3, -59, 8 + tailWave * .6, -55, 21 + tailWave);
        g.lineTo(-51, 25 + tailWave);
        g.quadraticCurveTo(-48, 17 + tailWave * .5, -47, 19 + tailWave * .5);
        g.quadraticCurveTo(-48, 8, -41, 2); g.closePath();
      }, "#3b2014", () => {
        g.fillStyle = "#21100a"; g.fillRect(-60, 5, 17, 22);
        g.fillStyle = "#6e412a"; g.beginPath(); polyPath([[-45, -2], [-53, 4], [-55, 16 + tailWave], [-51, 13 + tailWave]]); g.fill();
      }, 1.9);

      // 2. Far legs (far hind + far front)
      {
        const lH = step(0, 6), lF = step(Math.PI, 6);
        drawEquineHindLeg(-33, -32 - stride * 8, 34 - lH, true);
        drawEquineFrontLeg(14, 16 - stride * 8, 34 - lF, true);
      }

      // 3. Long Muscular Warhorse Barrel (~68px long, sleek proportion for taller leg rise)
      drawLayeredShape(() => {
        g.moveTo(-16, -5);
        g.quadraticCurveTo(-34, -7.5, -44, -2.5);
        g.quadraticCurveTo(-48, 3.5, -41, 10);
        g.quadraticCurveTo(-26, 12.2, -4, 11.2);
        g.quadraticCurveTo(14, 11.2, 20, 6);
        g.quadraticCurveTo(24, -0.5, 17, -5);
        g.quadraticCurveTo(6, -6.8, -16, -5);
        g.closePath();
      }, "#ab6038", () => {
        g.fillStyle = "#70371b"; g.fillRect(-49, 5, 74, 8.5);
        g.fillStyle = "#e09c68";
        g.beginPath(); g.ellipse(-28, -1, 12, 3.6, 0.04, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(9, -1, 9, 3.6, -0.1, 0, TAU); g.fill();
        // Subtle ribcage/flank & pectoral muscle contour lines on barrel
        g.strokeStyle = "#5e2b14"; g.lineWidth = 1.3; g.lineCap = "round";
        g.beginPath();
        g.moveTo(-26, 3.5); g.quadraticCurveTo(-22, 8, -16, 9);
        g.moveTo(6, 3.5); g.quadraticCurveTo(12, 7, 17, 4.5);
        g.stroke();
      }, 2.2);

      // 4. War-leather & crimson-trimmed saddlecloth/barding over the horse's back
      drawLayeredShape(() => {
        g.moveTo(-36, -5.5); g.quadraticCurveTo(-14, -6.8, 8, -5);
        g.lineTo(7, 5.5); g.quadraticCurveTo(-14, 7.2, -35, 4.5); g.closePath();
      }, "#5c3828", () => {
        g.fillStyle = "#8c3035"; g.fillRect(-36, 1.8, 44, 4.2);
        g.fillStyle = "#e3b34c"; g.fillRect(-36, 4.4, 44, 1.5);
      }, 1.8);
      tracePoly([[-1, -5.5], [5, -5.5], [5, 11.2], [-1, 11.2]], "#472d22", null, 1.5);
      drawBearing(2, 3, 3.4, "#e3b34c", "#472d22");

      // 5. Near legs (near hind + near front; kick backward when tuck > 0)
      {
        const lH = step(Math.PI, 7), lF = step(0, 7);
        const kick = Math.sin(clamp(tuck, 0, 1) * Math.PI);
        drawEquineHindLeg(-32, -31 + stride * 9 - kick * 16, 34 - lH - kick * 11, false);
        drawEquineFrontLeg(13, 15 + stride * 9, 34 - lF, false);
      }
      g.restore();
      return;
    }
    if (id === "gold_leg") {
      for (const [isFar, phase, s] of [[true, Math.PI, -stride], [false, 0, stride]]) {
        const lift = Math.max(0, Math.sin(travel + phase)) * effort * 8;
        const hx = isFar ? 3 : -2;
        const knee = hx + s * 7 + 4;
        const x = hx + s * 12;
        const ky = 13 - lift * .53;
        const sole = 34 - lift;
        drawTaperedArm(hx, 0, knee, ky, x, sole - 7, 6.8, 5.6, 4.2,
          isFar ? "#362f3b" : "#4b424f", "#231e26", isFar ? "#7b6d73" : "#aa999d", 2.2);
        tracePoly([[knee - 2, ky - 11], [knee + 2, ky - 11], [knee + 2, ky + 1], [knee - 2, ky + 1]],
          isFar ? "#8c652a" : "#b8873a", null, 1.4);
        drawBearing(knee, ky, 5.8, isFar ? "#bd9851" : "#ecc474", "#3e3449");
        drawRarePlate([[knee - 6, ky + 3], [knee + 6, ky + 3], [x + 5, sole - 10], [x - 5, sole - 10]],
          isFar ? null : [[knee - 2, ky + 4], [knee + 5, ky + 4], [x + 4, sole - 11], [x - 1, sole - 11]],
          [[knee - 6, ky + 3], [knee - 1, ky + 3], [x - 1, sole - 10], [x - 5, sole - 10]],
          isFar ? "#9c6d2c" : RARE_GOLD);
        drawRarePlate([[x - 7, sole - 7], [x + 6, sole - 8], [x + 13, sole - 4], [x + 14, sole + 1], [x - 9, sole + 1]],
          isFar ? null : [[x - 6, sole - 7], [x + 6, sole - 8], [x + 12, sole - 4], [x - 5, sole - 4]],
          [[x - 9, sole - 3], [x + 2, sole - 3], [x + 2, sole + 1], [x - 9, sole + 1]],
          isFar ? "#9c6d2c" : RARE_GOLD);
        if (isFar) {
          tracePoly([[-15, -7], [15, -7], [16, -2], [10, 5], [-10, 5], [-16, -2]], "#423341", null, 2.2);
          drawRarePlate([[-9, -5], [10, -5], [8, 4], [0, 7], [-8, 4]], [[-9, -5], [10, -5], [8, -2], [-8, -2]], null);
        }
      }
    }
    g.restore();
  }

  function gaitWave(travel, effort) {
    return travel * (effort > 0 ? 1 : 0);
  }

  const LEG_COUPLINGS = {
    royal_leg:["#8397ab","#334459","#e8c474"],
    anchor: ["#798b98", "#404d5c", "#bec9cc"],
    spring: ["#a66440", "#613928", "#efb870"],
    gold_leg: ["#c4913e", "#715020", "#ffdc88"],
    twig: ["#8f694a", "#533b2d", "#cca274"],
    brute_leg: ["#9e5a36", "#5c301b", "#d49566"],
    spider: ["#74608a", "#433351", "#bea6ca"],
    dragon_leg: ["#d4e8f7", "#6f92b3", "#ffffff"],
    gold_dragon_leg: ["#b97736", "#6d421f", "#f3cf84"],
    wheel: ["#9a775b", "#594537", "#e8c184"],
    slimeleg: ["#51cda1", "#278d75", "#a1f5c7"]
  };

  const TORSO_NECKS = {
    royal_body:{y:-76,width:11,colors:["#8397ab","#334459","#e8c474"]},
    ogre:             { y: -76, width: 11, colors: ["#bc6550", "#763d32", "#edaa82"] },
    maiden:           { y: -79, width: 11, colors: ["#778595", "#394754", "#b7c6d0"] },
    crossbow:         { y: -78, width: 10, colors: ["#76818d", "#424c59", "#b8c3ca"] },
    slime:            { y: -79, width: 13, colors: ["#46c98c", "#268c5c", "#98ffd0"] },
    goblin:           { y: -77, width: 9, colors: ["#76ac52", "#4c6935", "#b6d988"] },
    bone:             { y: -78, width: 8, colors: ["#dfd5bf", "#857b69", "#fff4dd"] },
    dragon_body:      { y: -76, width: 12, colors: ["#efe3ce", "#b5966e", "#fff9ed"] },
    gold_body:        { y: -76, width: 11, colors: ["#c79949", "#795222", "#ffe19a"] },
    gold_dragon_body: { y: -80, width: 12, colors: ["#c99547", "#7e4825", "#ffe29c"] }
  };

  // Chin and crown bounds in the modular head's local coordinates.
  const HEAD_BOUNDS = {
    royal_head:[5,49],
    bomb: [5, 48],
    cyclops: [6, 46],
    janus: [6, 40],
    bat: [6, 44],
    mimic: [5, 51],
    orc: [6, 42],
    medusa_head: [5, 40],
    gold_head: [6, 52],
    dragon_head: [2, 46],
    gold_dragon_head: [9, 48]
  };

  function modularNeck(body) {
    const neck = TORSO_NECKS[body] || TORSO_NECKS.bone;
    return body === "maiden" ? {...neck,y:neck.y-MAIDEN_CAGE_RISE} : neck;
  }

  const TORSO_WING_MOUNTS = {
    maiden:     { y: -101, spread: 14 },
    ogre:       { y: -65,  spread: 4  },
    crossbow:   { y: -65,  spread: 2  },
    slime:      { y: -62,  spread: 2  },
    goblin:     { y: -64,  spread: 2  },
    bone:       { y: -66,  spread: 0  },
    gold_body:  { y: -65,  spread: 4  },
    royal_body: { y: -65,  spread: 4  }
  };
  function modularWingMount(bodyId) {
    return TORSO_WING_MOUNTS[bodyId] || { y: -65, spread: 0 };
  }

  function getModularHeadHeight(monster) {
    const neck = modularNeck(monster.bodyId);
    const [chin, crown] = HEAD_BOUNDS[monster.headId] || [4, 49];
    const height = -neck.y + (monster.headHp > 0 ? 5 + chin + crown : 10);
    const baseLift = monster.legHp <= 0 ? -28 : monster.legId === "wheel" ? 24
      : monster.legId === "spring" ? (monster.springPounce ? 23 : 15) + legRise("spring") : 2+legRise(monster.legId);
    return height + baseLift + monsterFlightLift(monster) + (monster.stunned > 0 ? 17 : 0);
  }

  function monsterFlightLift(monster) {
    return root.DungeonSim?.getMonsterFlightLift(monster) || 0;
  }

  function drawNeckJoint(neck, head) {
    const { y, width, colors: [base, dark, light] } = neck;
    const pin = head ? Math.min(width - 2, head === "bat" ? 4 : head === "bomb" ? 5 : 8) : width - 2;
    g.save();
    g.translate(0, y);
    inkPoly([[-pin,-8],[pin,-8],[pin+1,-3],[width,1],[width-2,5],
      [-width+2,5],[-width,1],[-pin-1,-3]], base, dark, light, 1.9);
    if (!head) {
      inkShape(() => g.ellipse(0, -6, pin, 3, 0, 0, TAU), "#373039", null, null, 1.8);
      g.fillStyle = "#a48b76";
      g.fillRect(-2, -7, 4, 2);
    } else if (head === "bomb" || head === "gold_head") {
      inkPoly([[-pin-1,-6],[pin+1,-6],[pin+1,-3],[-pin-1,-3]], "#c0a066", "#6a563b", null, 1.35);
    }
    g.restore();
  }

  function drawFittedHip(body, leg, base, dark, light) {
    const width = {bone:8,goblin:10,crossbow:11,slime:13}[body] || 13.5;
    const tip = leg === "spring" || leg === "anchor" || leg === "royal_leg" ? 9 : 6;
    if (body === "slime") {
      drawLayeredShape(() => {
        g.moveTo(-17,-34); g.quadraticCurveTo(-15,-29,-11,-28.5);
        g.quadraticCurveTo(-9,-27,-6,-28.5);
        g.quadraticCurveTo(0,-25,6,-28.5);
        g.quadraticCurveTo(9,-27,12,-29);
        g.quadraticCurveTo(15,-29.5,17,-34);
        g.quadraticCurveTo(1,-30.5,-17,-34); g.closePath();
      }, "#33ae81", () => {
        g.fillStyle = "#80e9b6";
        g.beginPath(); g.ellipse(-8,-31,4,1.1,.1,0,TAU); g.fill();
      }, 1.5);
      for (const x of [-13,13]) {
        tracePoly([[x-2.7,-32],[x+2.7,-32],[x+2.2,-28],[x-2.2,-28]], base, null, 1.2);
      }
      return;
    }
    if (leg === "brute_leg") {
      // Heroic Centaur withers/saddle-belt collar with bronze buckle so any torso sits cleanly on the warhorse
      const hw = width + 2;
      drawLayeredShape(() => {
        g.moveTo(-hw, -37.5); g.quadraticCurveTo(0, -35, hw, -37.5);
        g.lineTo(hw - 0.5, -31.5); g.quadraticCurveTo(0, -29.5, -hw + 0.5, -31.5); g.closePath();
      }, "#5c3828", () => {
        g.fillStyle = "#8c3035"; g.fillRect(-hw, -34.6, hw * 2, 2.2);
        g.strokeStyle = "#e3b34c"; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(-hw + 2, -35.8); g.quadraticCurveTo(0, -33.6, hw - 2, -35.8); g.stroke();
      }, 1.7);
      tracePoly([[-3.6, -36.5], [3.6, -36.5], [3.2, -30.5], [-3.2, -30.5]], "#e3b34c", () => {
        g.fillStyle = "#8a5a1e"; g.fillRect(-1.8, -34.8, 3.6, 2.6);
      }, 1.25);
      return;
    }
    const organic = leg === "slimeleg" || leg === "spider" || leg === "twig" || leg === "brute_leg" ||
      leg === "dragon_leg" || leg === "gold_dragon_leg";
    drawLayeredShape(() => {
      g.moveTo(-width,-35.5); g.quadraticCurveTo(0,-33,width,-35.5);
      g.lineTo(width-1,-31); g.quadraticCurveTo(tip,-29,tip,-27.5);
      g.quadraticCurveTo(0,-25,-tip,-27.5);
      g.quadraticCurveTo(-tip,-29,-width+1,-31); g.closePath();
    }, base, () => {
      g.fillStyle=dark; g.fillRect(-width,-29,width*2,4);
      g.strokeStyle=light; g.lineWidth=1.55;
      g.beginPath(); g.moveTo(-width+2,-33.5); g.quadraticCurveTo(0,-31,width-2,-33.5); g.stroke();
    }, 1.7);
    if (!organic) {
      g.fillStyle=light;
      for (const x of [-6,6]) { g.beginPath(); g.arc(x,-30.5,1.1,0,TAU); g.fill(); }
    }
  }

  function drawHipJoint(...args) { return withRoyalPartPaint(args[1], drawHipJointBase, args); }
  function drawHipJointBase(body, leg) {
    const palette = LEG_COUPLINGS[leg];
    if (!palette) return;
    const [base, dark, light] = palette;
    if (leg !== "slimeleg" || body !== "slime") {
      drawFittedHip(body,leg,base,dark,light);
      return;
    }
    const gel = g.createLinearGradient(0, -37, 0, -24);
    gel.addColorStop(0, "#46c98c");
    gel.addColorStop(1, "#47cf9e");
    g.beginPath();
    g.moveTo(-15, -37);
    g.quadraticCurveTo(0, -31, 15, -37);
    g.quadraticCurveTo(15, -29, 17, -25);
    g.quadraticCurveTo(0, -28, -17, -25);
    g.quadraticCurveTo(-15, -29, -15, -37);
    g.fillStyle = gel; g.fill();
  }

  function drawWheelMount(...args) { return withRoyalPartPaint(args[0], drawWheelMountBase, args); }
  function drawWheelMountBase(body) {
    const [metal, shade, light] = LEG_COUPLINGS.wheel;
    const width = body === "bone" ? 10 : 14;
    inkPoly([[-width,-38],[width,-38],[width,-34],[7,-32],[6,-27],
      [-6,-27],[-7,-32],[-width,-34]], metal, shade, light, 1.9);
    inkPoly([[-3,-33],[3,-33],[3,-29],[-3,-29]], "#4d444a", null, null, 1.15);
  }

  // The blade, shaft and hand share the arm transform throughout its swing.
  function drawForgedAxe(x, gripY, side, size, angle = 0) {
    g.save();
    g.translate(x,gripY);g.rotate(angle);
    g.scale(side * size, size);
    tracePoly([[-2.8,-53],[2.8,-53],[2.8,9],[-2.8,9]], "#9c6240", () => {
      g.fillStyle = "#e1a171"; g.fillRect(-2.2, -54, 1.7, 64);
    }, 2.1);
    tracePoly([[-3.6,4],[3.6,4],[3.6,10],[-3.6,10]], "#78839a", null, 1.7);
    drawLayeredShape(() => {
      g.moveTo(2,-48);
      g.quadraticCurveTo(13,-48,21,-57);
      g.quadraticCurveTo(35,-44,26,-24);
      g.quadraticCurveTo(16,-35,2,-33);
      g.closePath();
    }, "#98a8c3", () => {
      g.fillStyle = "#e4f1ff";
      g.beginPath();
      g.moveTo(19,-57); g.lineTo(22,-59);
      g.quadraticCurveTo(37,-46,28,-23);
      g.lineTo(23,-28); g.quadraticCurveTo(31,-42,19,-57);
      g.fill();
      g.fillStyle = "#5c6a84";
      g.beginPath();
      g.moveTo(3,-38); g.quadraticCurveTo(13,-40,25,-31);
      g.lineTo(26,-24); g.quadraticCurveTo(16,-33,2,-32);
      g.closePath(); g.fill();
    }, 2.55);
    tracePoly([[-5,-48],[6,-48],[6,-34],[-5,-34]], "#566278", () => {
      g.fillStyle = "#b9c6da"; g.fillRect(-4, -47, 8, 3);
    }, 1.9);
    g.fillStyle = "#f1bc70";
    g.beginPath(); g.arc(1, -41, 1.65, 0, TAU); g.fill();
    g.restore();
  }


  function drawTaperedArm(x0, y0, x1, y1, x2, y2, r0, r1, r2, fill, dark, hi, lw = 2.4) {
    // Sculpted anatomical tapered two-segment arm (replaces uniform pipe drawLimb!)
    const drawSeg = (ax, ay, bx, by, ra, rb) => {
      const ang = Math.atan2(by - ay, bx - ax);
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      drawLayeredShape(
        () => {
          g.moveTo(ax + nx * ra, ay + ny * ra);
          g.lineTo(bx + nx * rb, by + ny * rb);
          g.arc(bx, by, rb, ang + Math.PI / 2, ang - Math.PI / 2, true);
          g.lineTo(ax - nx * ra, ay - ny * ra);
          g.arc(ax, ay, ra, ang - Math.PI / 2, ang + Math.PI / 2, true);
          g.closePath();
        },
        fill,
        () => {
          if (hi) {
            g.strokeStyle = hi; g.lineWidth = Math.max(1.5, ra * 0.55); g.lineCap = "round";
            g.beginPath(); g.moveTo(ax - nx * ra * 0.45, ay - ny * ra * 0.45);
            g.lineTo(bx - nx * rb * 0.45, by - ny * rb * 0.45); g.stroke();
          }
          if (dark) {
            g.strokeStyle = dark; g.lineWidth = Math.max(2.0, ra * 0.85); g.lineCap = "round";
            g.beginPath(); g.moveTo(ax + nx * ra * 0.6, ay + ny * ra * 0.6);
            g.lineTo(bx + nx * rb * 0.6, by + ny * rb * 0.6); g.stroke();
          }
        },
        lw
      );
    };
    drawSeg(x0, y0, x1, y1, r0, r1);
    drawSeg(x1, y1, x2, y2, r1 * 0.96, r2);
  }

  function drawMaidenChainHook(x, y, dir = 1, steel = "#718496", edge = "#aebec8", dark = "#344251") {
    g.save();
    g.translate(x, y);
    if (dir < 0) g.scale(-1, 1);
    tracePoly([[-3.5, -3], [3.5, -3], [4.5, 3], [-4.5, 3]], dark, null, 1.8);
    tracePoly([[-3.5, 1], [-9.5, 7], [-7, 15], [-3.5, 12], [-5.2, 8], [-1.5, 4]], steel, () => {
      g.fillStyle = edge; g.beginPath(); polyPath([[-3.5, 1], [-9.5, 7], [-7, 15], [-6.8, 7.5]]); g.fill();
    }, 1.9);
    tracePoly([[3.5, 1], [9.5, 7], [7, 15], [3.5, 12], [5.2, 8], [1.5, 4]], steel, () => {
      g.fillStyle = edge; g.beginPath(); polyPath([[3.5, 1], [9.5, 7], [7, 15], [6.8, 7.5]]); g.fill();
    }, 1.9);
    drawBearing(0, 0, 2.2, edge, dark);
    g.restore();
  }
  function drawMaidenChamber(swing, {open = 0, captive, captiveFront = false, locked, crush = 0, struggle = 0} = {}) {
    const steel = "#718496", edge = "#aebec8", dark = "#344251";
    for (const side of [-1,1]) {
      g.save();
      g.translate(side*32,-50);
      g.scale(side,1);
      g.rotate(side < 0 ? -swing*.92 : swing*.34);
      drawTaperedArm(0,0,15,21,14,48,8,6.5,5,steel,dark,edge,2.5);
      drawBearing(15,21,5.5,"#8798a5","#465463");
      tracePoly([[-7,-11],[10,-14],[18,-7],[17,2],[8,10],[-5,5]],steel,() => {
        g.fillStyle = edge;
        g.beginPath(); polyPath([[-7,-11],[10,-14],[17,-8],[8,-8],[0,-5]]); g.fill();
      },2.7);
      tracePoly([[8,35],[20,35],[21,49],[16,53],[9,49]],dark,null,2);
      if (side > 0) {
        for (const x of [9,15,20]) {
          tracePoly([[x,47],[x+4,46],[x+5,54],[x+1,58],[x,54]],edge,null,1.4);
        }
      } else {
        for (let i=0;i<4;i++) {
          drawLayeredShape(() => g.ellipse(14+i,50+i*4,2.6,3.7,.16,0,TAU),edge,null,1.4);
        }
        drawMaidenChainHook(17, 65, 1, steel, edge, dark);
      }
      g.restore();
    }
    const frame = [[-34,-65],[-23,-74],[23,-74],[34,-65],[38,-42],[37,3],[29,19],[19,24],
      [-19,24],[-29,19],[-37,3],[-38,-42]];
    tracePoly(frame,steel,() => {
      g.fillStyle=dark;
      g.beginPath(); polyPath([[30,-65],[41,-57],[41,26],[-40,26],[-30,15],[26,15]]); g.fill();
      g.fillStyle=edge;
      g.beginPath(); polyPath([[-36,-63],[-23,-75],[24,-75],[34,-64],[27,-67],[-22,-67],[-34,-56]]); g.fill();
    },3);
    const interior = [[-29,-61],[-22,-69],[22,-69],[29,-61],[31,-41],[31,4],
      [25,18],[-25,18],[-31,4],[-31,-41]];
    tracePoly(interior,"#241e29",null,2.3);
    if (open > 0) {
      g.save();
      g.beginPath();polyPath(interior);g.clip();
      // The chamber is lined with conical steel spikes, never shelf-like bars.
      for (const y of [-51,-31,-11,9]) for(const x of [-20,-7,7,20]) {
        g.fillStyle="#11131c";g.beginPath();g.ellipse(x+1,y+3,4,2.7,0,0,TAU);g.fill();
        tracePoly([[x-3,y+2],[x+4,y-9],[x+3,y+3]],"#7f8c9e",null,1.1);
        tracePoly([[x-3,y+2],[x+4,y-9],[x,y+2]],"#d8e3ec",null,.8);
      }
      g.restore();
      if(!captiveFront)captive?.();
    }
    for (const side of [-1,1]) {
      g.save();g.scale(side,1);
      // Each steel leaf pivots about the same three bearings in the study.
      const angle=open*Math.PI*.77;
      if(locked)g.translate(struggle*1.25,Math.abs(struggle)*.5);
      g.save();g.translate(32,0);
      g.transform(Math.cos(angle),Math.sin(angle)*.095,0,1,0,0);
      const face=Math.cos(angle)>0;
      const fill=face ? (side>0?"#4d6073":"#66798d") : "#455363";
      tracePoly([[-30,-59],[-9,-60],[-2,-52],[-1,-34],[-2,3],[-8,14],[-30,18]],
        fill,() => {g.fillStyle=face?"#344254":edge;g.fillRect(face?-30:-3,-59,3,80);},2.6);
      if (face) {
        tracePoly([[-26,-48],[-8,-48],[-8,-35],[-26,-35]],"#25222d",null,1.6);
        for (const x of [-22,-16,-10]) {
          tracePoly([[x-1,-48],[x+1,-48],[x+1,-35],[x-1,-35]],edge,null,.8);
        }
        tracePoly([[-23,-19],[-8,-22],[-9,-17],[-23,-14]],"#95a4ae",null,1.4);
        tracePoly([[-23,-3],[-9,-6],[-10,-1],[-23,2]],"#8798a6",null,1.4);
      } else {
        for (const y of [-40,-24,-8,8]) {
          tracePoly([[-25,y-2],[-5,y-11],[-15,y+5],[-24,y+3]],"#7e8b9e",null,1.35);
          tracePoly([[-25,y-2],[-5,y-11],[-20,y+1]],"#d8e3ec",null,.8);
        }
      }
      g.restore();
      for (const y of [-53,-22,10]) drawBearing(32,y,2.35,edge,dark);
      g.restore();
    }
    // The entering actor is still outside the opening. An outward-swinging
    // near leaf must not hide them as though they approached behind the door.
    // Once their feet reach the chamber, both leaves correctly cover them.
    if(open>0&&captiveFront)captive?.();
    if (open < .09) {
      tracePoly([[-7,-32],[7,-32],[8,-22],[0,-18],[-8,-22]],"#b79061",null,2.1);
      drawBearing(0,-25,2.5+crush*2.5,"#20202a",locked?"#f1785c":"#954044");
    }
  }

  function drawArmoredBody(id,swing,action) {
    if (id !== "crossbow") return false;
    const plate = "#85839a";
    const shadow = "#4c465e";
    const light = "#c5bcc9";
    for (const side of [-1, 1]) {
      g.save();
      g.translate(side * 17, -12);
      g.scale(side, 1);
      g.rotate(swing * side * .46);
      drawLayeredShape(() => {
        g.moveTo(2,-7); g.lineTo(15,-24); g.lineTo(29,-27);
        g.lineTo(27,-11); g.lineTo(33,-3); g.lineTo(23,-3);
        g.lineTo(19,5); g.lineTo(10,3); g.lineTo(5,10); g.closePath();
      }, plate, () => {
        tracePoly([[8,-9],[23,-22],[28,-25],[24,-10],[14,-1]], shadow, null, 1.1);
        g.strokeStyle = light; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(11,-14); g.lineTo(17,-21); g.lineTo(25,-24); g.stroke();
        g.strokeStyle = shadow; g.lineWidth = 1.65;
        g.beginPath(); g.moveTo(17,-23); g.lineTo(20,-18); g.lineTo(18,-14); g.lineTo(23,-9); g.stroke();
      }, 2.6);

      g.save();
      g.scale(1,1.23);
      drawTaperedArm(0,0,15,8,18,22,6,6,4.4,plate,shadow,light);
      tracePoly([[12,11],[22,13],[24,22],[18,25],[13,21]], shadow, null, 2);
      tracePoly([[15,21],[19,21],[19,29],[15,32],[15,26]], light, null, 1.35);
      tracePoly([[20,21],[24,20],[24,26],[20,30]], light, null, 1.35);
      g.restore();
      tracePoly([[1,-9],[10,-15],[18,-12],[19,-2],[12,4],[2,2]], plate, () => {
        g.fillStyle = light;
        g.beginPath(); polyPath([[1,-9],[10,-15],[18,-12],[14,-9],[8,-10],[4,-6]]); g.fill();
      }, 2.5);
      g.restore();
    }
    drawLayeredShape(() => {
      g.moveTo(-16,-24); g.lineTo(14,-24); g.lineTo(23,-15);
      g.quadraticCurveTo(25,1,15,22); g.lineTo(-15,22);
      g.quadraticCurveTo(-26,5,-23,-13); g.closePath();
    }, plate, () => {
      g.fillStyle=shadow; g.beginPath(); polyPath([[14,-24],[26,-15],[24,23],[-16,23],[-17,15],[10,9]]); g.fill();
      g.fillStyle=light; g.beginPath(); polyPath([[-16,-25],[13,-25],[18,-20],[-12,-19],[-19,-12],[-23,-13]]); g.fill();
    }, 2.9);
    tracePoly([[-12,-10],[-4,-13],[13,-6],[14,9],[-2,16],[-12,11]], shadow, null, 2);
    const shot = action?.shot || 0;
    const reload = action?.reload || 0;
    g.save();g.translate(0,1);
    g.rotate(action?.aim ?? (swing*.22+reload*.26));
    g.translate(8-shot*9,reload*6);
    g.strokeStyle=OUTLINE; g.lineWidth=6; g.lineCap="round";
    g.beginPath(); g.moveTo(10,-16); g.quadraticCurveTo(35,-1,10,15); g.stroke();
    g.strokeStyle="#d59a55"; g.lineWidth=3; g.stroke();
    g.strokeStyle="#e5d6bd"; g.lineWidth=1.4;
    g.beginPath(); g.moveTo(10,-16); g.lineTo(lerp(1,13,shot),0); g.lineTo(10,15); g.stroke();
    tracePoly([[-10,-4],[26,-5],[31,0],[25,6],[-10,5]], "#5b493d", null, 2);
    tracePoly([[1,-3],[30,-3],[30,3],[1,3]], "#899398", null, 1.25);
    if (shot < .34) tracePoly([[26,-4],[38,0],[26,4]],"#ffd27c",null,1.3);
    if (shot > .5) {
      tracePoly([[31,-1],[39,-8],[42,-4],[57,-1],[44,3],[37,8]],
        "#d3eaff",null,1.35);
    }
    g.restore();

    return true;
  }

  const RARE_GOLD = "#d99b44";
  const RARE_EDGE = "#ffedb0";
  const RARE_SHADE = "#925223";

  function drawRarePlate(points, highlight, shade, fill = RARE_GOLD) {
    tracePoly(points, fill, () => {
      if (shade) { g.fillStyle=RARE_SHADE; g.beginPath(); polyPath(shade); g.fill(); }
      if (highlight) { g.fillStyle=RARE_EDGE; g.beginPath(); polyPath(highlight); g.fill(); }
    }, 2);
  }

  function drawSolarWing(t,flight) {
    const phase=t*(4.8+flight*5.6);
    const lift=Math.sin(phase)*(3+flight*26);
    const y = -39 + lift;
    drawLayeredShape(() => {
      g.moveTo(19,-8); g.quadraticCurveTo(31,-24,43,y);
      g.quadraticCurveTo(59,-34+lift,68,-11+lift);
      g.quadraticCurveTo(59,-16+lift,52,3+lift);
      g.quadraticCurveTo(44,-6,36,11);
      g.quadraticCurveTo(28,-1,19,5); g.closePath();
    }, "#86273d", () => {
      g.fillStyle="#551a2c";
      g.beginPath(); polyPath([[19,5],[43,y],[37,13],[29,2]]); g.fill();
      g.beginPath(); polyPath([[43,y],[68,-10+lift],[56,-9+lift],[51,4+lift]]); g.fill();
    }, 2.9);
    drawRarePlate([[19,-10],[40,y-1],[44,y-2],[55,-34+lift],[65,-22+lift],
      [70,-9+lift],[66,-6+lift],[61,-18+lift],[53,-28+lift],[45,y+3],[24,-7]],
      [[37,y+1],[43,y-3],[55,-35+lift],[58,-31+lift],[44,y+1]], null);
    drawRarePlate([[44,y],[47,y+4],[39,9],[34,15],[35,7]],
      [[44,y],[46,y+1],[39,0],[37,5]], null);
    drawLayeredShape(() => {
      g.moveTo(39,y+2); g.quadraticCurveTo(39,y-11,52,y-8);
      g.quadraticCurveTo(47,y-6,50,y); g.lineTo(45,y+4); g.closePath();
    }, "#ecc365", () => {
      g.fillStyle=RARE_EDGE; g.fillRect(38,y-9,17,2.6);
    }, 2.1);
  }

  function drawGriffinFeatherWing(flap, isFar = false, isBack = false) {
    const primFill = isFar ? "#b8a68a" : "#f5efe2";
    const primShade = isFar ? "#8c7a60" : "#d6c4a5";
    const tipCol = isFar ? "#4a3019" : "#694323";
    const covFill = isFar ? "#9c6828" : "#e3b566";
    const covShade = isFar ? "#6e4414" : "#a86e28";
    const covHi = isFar ? "#bd883c" : "#f7d894";
    const armFill = isFar ? "#8c571c" : "#c47e2c";
    const armHi = isFar ? "#b57a36" : "#ffe094";
    const rootX = isBack ? 6 : 9;

    // Tier 1: 6 individually sculpted, overlapping primary flight feathers (grander sweep)
    const primaries = [
      [rootX + 2, -13, 54, -34 + flap, 48, -21 + flap * .9, 11],
      [rootX + 3, -10, 52, -23 + flap * .85, 45, -12 + flap * .75, 10.5],
      [rootX + 3, -7,  47, -13 + flap * .7,  39, -3 + flap * .6, 10],
      [rootX + 2, -3,  41, -4 + flap * .55,  33, 4 + flap * .45, 9],
      [rootX + 1,  0,  34,  3 + flap * .4,   27, 10 + flap * .3, 8.5],
      [rootX,      3,  27,  8 + flap * .25,  20, 14 + flap * .18, 7.5]
    ];
    for (let i = primaries.length - 1; i >= 0; i--) {
      const [sx, sy, tx, ty, bx, by, w] = primaries[i];
      const mx = (sx + tx) * .52, my = (sy + ty) * .48 - w * .35;
      drawLayeredShape(() => {
        g.moveTo(sx, sy);
        g.quadraticCurveTo(mx, my, tx, ty);
        g.quadraticCurveTo(tx + 1.5, (ty + by) * .5, bx, by);
        g.quadraticCurveTo((sx + bx) * .5, by + 2, sx, sy + 4.5);
        g.closePath();
      }, primFill, () => {
        g.fillStyle = primShade;
        g.beginPath(); polyPath([[sx, sy + 2.5], [bx + 3, by + 3], [tx + 2, ty + 2], [mx, my + 4]]); g.fill();
        g.fillStyle = tipCol;
        g.beginPath(); polyPath([[tx - 8, ty - 3], [tx + 2, ty - 2], [bx + 2, by + 2], [bx - 7, by - 1]]); g.fill();
      }, 1.75);
    }

    // Tier 2: 4 overlapping scalloped secondary covert feathers
    const coverts = [
      [rootX + 2, -15, 39, -37 + flap, 38, -23 + flap * .85],
      [rootX + 2, -12, 35, -26 + flap * .8, 32, -15 + flap * .65],
      [rootX + 1, -8,  29, -17 + flap * .6, 26, -7 + flap * .45],
      [rootX,     -5,  23, -8 + flap * .4,  20, -1 + flap * .3]
    ];
    for (let i = coverts.length - 1; i >= 0; i--) {
      const [sx, sy, tx, ty, bx, by] = coverts[i];
      drawLayeredShape(() => {
        g.moveTo(sx, sy);
        g.quadraticCurveTo((sx + tx) * .5, ty - 5, tx, ty);
        g.quadraticCurveTo(tx + 2, (ty + by) * .5, bx, by);
        g.quadraticCurveTo((sx + bx) * .5, by + 2.5, sx, sy + 4);
        g.closePath();
      }, covFill, () => {
        g.fillStyle = covHi;
        g.beginPath(); polyPath([[sx, sy - 1], [tx, ty - 2], [tx - 2, ty + 2], [sx, sy + 2]]); g.fill();
        g.fillStyle = covShade;
        g.beginPath(); polyPath([[sx, sy + 2.5], [bx + 1, by + 2], [tx, ty + 3], [sx + 3, sy + 4]]); g.fill();
      }, 1.65);
    }

    // Tier 3: Sculpted golden-chestnut leading wing-arm arch
    drawLayeredShape(() => {
      g.moveTo(rootX - 1, -17);
      g.quadraticCurveTo(rootX + 16, -37 + flap * .8, rootX + 31, -41 + flap);
      g.quadraticCurveTo(rootX + 41, -35 + flap, rootX + 45, -24 + flap * .85);
      g.lineTo(rootX + 39, -24 + flap * .85);
      g.quadraticCurveTo(rootX + 34, -32 + flap, rootX + 29, -36 + flap);
      g.quadraticCurveTo(rootX + 16, -31 + flap * .7, rootX, -12);
      g.closePath();
    }, armFill, () => {
      g.fillStyle = armHi;
      g.beginPath(); polyPath([[rootX - 1, -18], [rootX + 31, -42 + flap], [rootX + 44, -27 + flap], [rootX + 40, -29 + flap], [rootX + 30, -39 + flap], [rootX + 1, -15]]); g.fill();
    }, 2.0);
  }

  function drawRareArm(side, dragon, swing) {
    g.save();g.translate(side*21+(dragon&&side<0?Math.max(0,swing)*12:0),-14);g.scale(side,1);
    const arc=dragon ? -.78 : side>0 ? -1.06 : -.35;
    g.rotate(.03+side*swing*arc);
    const fill = dragon ? "#8f3541" : "#47404b";
    const elbow = dragon ? 17 : 18, wrist = dragon ? 20 : 23;
    drawTaperedArm(0,0,elbow,14,wrist,34,6,5.5,4.6,fill,
      dragon?"#572134":"#29232e",dragon?"#cd6453":"#a09193",2.2);
    drawBearing(elbow,14,4.85,"#d49b4c",dragon?"#6c303a":"#363643");
    if (dragon) {
      drawRarePlate([[15,27],[15,19],[17,20],[23,27],[25,36],[18,38]],
        [[15,19],[18,22],[21,31],[19,34]],[[21,30],[25,28],[25,36],[22,37]]);
      drawRarePlate([[16,33],[24,32],[26,36],[24,40],[17,40]],
        [[16,34],[24,32],[24,34],[17,37]],null);
      for(const x of [15,20,25]) {
        drawLayeredShape(() => {
          g.moveTo(x,38); g.quadraticCurveTo(x+5,39,x+3,45);
          g.lineTo(x,48); g.quadraticCurveTo(x+1,43,x-1,41); g.closePath();
        },RARE_EDGE,null,1.4);
      }
    } else {
      drawRarePlate([[13,22],[18,19],[26,21],[26,31],[22,36],[15,34]],
        [[15,22],[19,20],[19,28],[16,32]],[[24,23],[27,22],[26,32],[22,37],[21,34]]);
      tracePoly([[16,36],[22,35],[28,39],[28,45],[25,47],[24,42],[21,46],[17,45],[15,41]],
        "#b27a38", () => {
          g.fillStyle=RARE_EDGE; g.fillRect(17,37,3,6);
        },2);
      g.strokeStyle=OUTLINE; g.lineWidth=1.3;
      g.beginPath(); g.moveTo(21,41); g.lineTo(21,46); g.stroke();
    }
    g.restore();
  }

  function drawRareTorso(dragon, t, swing, flight = 0) {
    for (const side of [-1,1]) {
      if (dragon) {
        g.save(); g.scale(side,1);
        if(flight){g.translate(19,-8);g.rotate(Math.sin(t*10.4)*.23*flight);g.scale(.87+.13*Math.cos(t*10.4)*flight,1);g.translate(-19,8);}
        drawSolarWing(t,flight); g.restore();
      }
      drawRareArm(side, dragon, swing);
    }
    tracePoly([[-19,-23],[19,-23],[24,-14],[24,2],[16,16],[11,23],[-11,23],[-16,16],
      [-24,2],[-24,-14]], dragon?"#752b37":"#39313b", null,2.8);
    for (const side of [-1,1]) {
      g.save(); g.scale(side,1);
      if (dragon) {
        for (const [x,y] of [[9,-23],[17,-20],[25,-17],[13,-15],[20,-12]]) {
          drawRarePlate([[x-4,y],[x+5,y-4],[x+10,y-3],[x+5,y+3],[x-1,y+4]],
            [[x-2,y],[x+5,y-4],[x+10,y-3],[x+3,y+1]],null,"#edb85f");
        }
      } else {
        drawRarePlate([[9,-18],[14,-23],[24,-25],[29,-22],[31,-16],[35,-15],[35,-10],
          [31,-4],[19,-2],[15,-7]],[[15,-22],[24,-25],[29,-22],[28,-20],[21,-20],[16,-16]],
          [[31,-15],[35,-15],[35,-10],[31,-4],[19,-2],[19,-6],[29,-9]]);
        drawRarePlate([[16,-17],[23,-18],[28,-16],[32,-16],[37,-19],[36,-13],[32,-10],[20,-9]],
          [[18,-16],[24,-17],[32,-15],[37,-19],[35,-15],[31,-13],[22,-14]],null,"#e5ac52");
        drawRarePlate([[13,11],[19,7],[17,17],[10,23],[4,23]],[[13,11],[19,7],[16,12],[9,19]],null);
      }
      g.restore();
    }
    if (dragon) {
      for (const [y,w] of [[-3,15],[4,13],[11,11],[17,8]]) {
        tracePoly([[-w,y],[0,y+4],[w,y],[w-2,y+5],[0,y+9],[-w+2,y+5]],"#a43e42",() => {
          g.fillStyle="#efac61";
          g.beginPath(); polyPath([[-w,y+3],[0,y+7],[w,y+3],[0,y+9]]); g.fill();
        },1.75);
      }
      drawBearing(0,-9,10.1,"#d89739","#b82638");
      drawLayeredShape(() => g.arc(-.6,-9,4.3+Math.sin(t*5)*.65,0,TAU),"#ff6e3d",null,1.25);
    } else {
      g.save(); g.translate(0,-4); g.rotate(t*2.1+swing*2.2);
      drawLayeredShape(() => {
        for(let tooth=0;tooth<10;tooth++) for(const [phase,r] of [[0,13],[.18,17],[.63,17],[.82,13]]) {
          const a=(tooth+phase)*TAU/10, x=Math.cos(a)*r, y=Math.sin(a)*r;
          if(tooth===0&&phase===0) g.moveTo(x,y); else g.lineTo(x,y);
        }
        g.closePath();
      },"#d89a43", () => { g.fillStyle=RARE_EDGE; g.fillRect(-17,-17,34,4); },2);
      drawLayeredShape(() => g.arc(0,0,10.6,0,TAU),"#292633",null,1.9);
      for(let blade=0;blade<4;blade++) {
        tracePoly([[1,-2],[3,-9],[8,-7],[6,-2],[3,1]],blade%2?"#21848d":"#67dbe1",null,1);
        g.rotate(TAU/4);
      }
      drawBearing(0,0,3.8,"#ffda7b","#87532b");
      g.restore();
    }
  }

  function drawRareLegs(dragon, stride, gait, effort,tuck=0,t=0) {
    if (dragon) {
      const flick = Math.sin(gait)*effort*4+Math.sin(t*4)*tuck*3+tuck*10;
      tracePoly([[-8,-5],[-23,2],[-33,15+flick],[-48,23+flick],[-57,33+flick],
        [-42,30+flick],[-27,23+flick],[-17,13],[-4,7]],"#812d3c",null,2.7);
      for(const [x,y] of [[-25,7],[-34,15+flick],[-43,21+flick],[-52,26+flick]]) {
        drawRarePlate([[x-5,y+2],[x+1,y-3],[x+7,y-4],[x+3,y+3],[x-3,y+5]],
          [[x+1,y-3],[x+7,y-4],[x+2,y],[x-4,y+2]],null);
      }
    }
    for (const side of [-1,1]) {
      const lift = Math.max(0,Math.sin(gait+(side<0?0:Math.PI)))*effort*8;
      const x = side*17+stride*side*10-(dragon?7*tuck:0);
      const knee = side*17+stride*side*5+(dragon?6-6*tuck:0);
      const ky = (dragon?12-5*tuck:13)-lift*.53;
      const sole = 34-lift-(dragon?14*tuck:0);
      drawTaperedArm(side*10,0,knee,ky,dragon?x-7:x,sole-7,7,5.8,4.2,
        dragon?"#963744":"#4b424f",dragon?"#512538":"#29242d",dragon?"#ce6755":"#aa999d",2.2);
      if (dragon) {
        drawRarePlate([[knee-8,ky-5],[knee,ky-9],[knee+8,ky-4],[knee+7,ky+2],[knee,ky+7],[knee-7,ky+3]],
          [[knee-7,ky-4],[knee,ky-9],[knee+8,ky-4],[knee+2,ky-3]],
          [[knee+8,ky-3],[knee+7,ky+2],[knee,ky+7],[knee-1,ky+2]]);
        drawRarePlate([[x-10,sole-10],[x-6,sole-15],[x+1,sole-11],[x+4,sole-6],[x-4,sole],[x-10,sole]],
          [[x-10,sole-9],[x-6,sole-15],[x,sole-12],[x-5,sole-8]],null);
        tracePoly([[x-7,sole-6],[x+7,sole-7],[x+13,sole-2],[x+12,sole],[x-7,sole]],"#782d3a",null,1.7);
        for(const toe of [-2,4,10]) {
          drawLayeredShape(() => {
            g.moveTo(x+toe-3,sole-4); g.quadraticCurveTo(x+toe+1,sole-7,x+toe+4,sole-2);
            g.lineTo(x+toe+5,sole+1); g.lineTo(x+toe-2,sole+.1); g.closePath();
          },RARE_EDGE,null,1.3);
        }
      } else {
        drawBearing(knee,ky,6.1,"#ecc474","#3e3449");
        drawRarePlate([[knee-8,ky+2],[knee,ky+6],[knee+8,ky+1],[x+5,sole-11],[x,sole-6],[x-6,sole-11]],
          [[knee-8,ky+2],[knee,ky+6],[knee+8,ky+1],[knee+4,ky+7],[x-1,sole-12]],
          [[knee+7,ky+4],[x+6,sole-10],[x,sole-6],[x+1,sole-13]]);
        tracePoly([[x-9,sole-13],[x-6,sole-12],[x-6,sole-7],[x-9,sole-7]],"#b1a6a2",null,1.35);
        drawRarePlate([[x-8,sole-7],[x+5,sole-8],[x+12,sole-4],[x+14,sole+1],[x-11,sole+1]],
          [[x-8,sole-7],[x+5,sole-8],[x+12,sole-4],[x-7,sole-4]],
          [[x+11,sole-4],[x+14,sole+1],[x-11,sole+1],[x-9,sole-1]]);
        g.strokeStyle=OUTLINE;g.lineWidth=1.4;
        g.beginPath();g.moveTo(x+3,sole-5);g.lineTo(x+5,sole+.8);g.stroke();
      }
    }
    tracePoly([[-16,-7],[16,-7],[18,-2],[12,5],[-12,5],[-18,-2]],dragon?"#812d3c":"#423341",null,2.25);
    drawRarePlate([[-10,-5],[10,-5],[6,4],[0,8],[-6,4]],[[-10,-5],[10,-5],[7,-2],[-7,-2]],null);
  }

  function drawRoyalPauldron(side) {
    g.save();
    g.scale(side, 1);
    // Upper winged pauldron tier
    drawRoyalPlate(
      [[11, -21], [21, -26], [33, -22], [38, -14], [32, -7], [19, -9], [13, -15]],
      [[13, -21], [21, -26], [33, -22], [30, -18], [18, -18]],
      [[27, -14], [38, -14], [32, -7], [20, -9]],
      ROYAL_STEEL, 2.3
    );
    // Royal-navy enamel inlay
    tracePoly([[17, -21], [28, -20], [31, -14], [21, -13]], ROYAL_NAVY, () => {
      g.fillStyle = ROYAL_NAVY_HI; g.beginPath(); polyPath([[17, -21], [28, -20], [23, -16]]); g.fill();
    }, 1.5);
    // Gold shoulder ridge trim
    tracePoly([[14, -14], [24, -13], [35, -13], [33, -9], [20, -10]], ROYAL_GOLD, () => {
      g.fillStyle = ROYAL_GOLD_HI; g.fillRect(15, -14, 18, 1.5);
    }, 1.5);
    g.restore();
  }

  function drawRoyalArm(side, swing, action = null) {
    const wind = action?.wind || 0;
    const melee = action?.melee || 0;
    const hit = action?.hit || 0;
    g.save();
    g.translate(side * 22, -13);
    g.scale(side, 1);
    const arc = side < 0
      ? -0.22 - swing * 0.45 + wind * 0.55 - melee * 0.72 - hit * 0.45
      : 0.08 + swing * 0.35 - hit * 0.35;
    g.rotate(arc);
    const elbowX = 12, elbowY = 14, wristX = 14, wristY = 29;
    drawTaperedArm(0, 0, elbowX, elbowY, wristX, wristY, 6.2, 5.4, 4.6,
      ROYAL_STEEL_SHADE, ROYAL_STEEL_DEEP, ROYAL_STEEL, 2.1);
    drawBearing(elbowX, elbowY, 4.6, ROYAL_GOLD, ROYAL_NAVY);
    // Armored vambrace (forearm guard)
    drawRoyalPlate(
      [[9, 15], [17, 14], [19, 25], [15, 29], [10, 27]],
      [[9.5, 15.5], [14, 15], [13, 25], [10, 26]],
      [[15, 16], [17, 14], [19, 25], [15, 29]],
      ROYAL_STEEL, 1.9
    );
    tracePoly([[11, 18], [16, 18], [16.5, 24], [11.5, 24]], ROYAL_NAVY, null, 1.3);
    drawRoyalGauntlet(wristX + 1, wristY + 3, 0.12);
    g.restore();
  }

  function drawRoyalTorso(t, swing, action = null) {
    const wind = action?.wind || 0;
    const melee = action?.melee || 0;
    const hit = action?.hit || 0;
    const corePulse = 0.78 + Math.sin(t * 4.2) * 0.18 + Math.max(wind, melee) * 0.45;

    // Off-hand arm (always) and right arm (when no royalWeapon is held)
    drawRoyalArm(-1, swing, action);
    if (!action?.royalWeapon) drawRoyalArm(1, swing, action);

    // Dark armored under-chassis
    tracePoly(
      [[-20, -21], [20, -21], [24, -10], [21, 5], [14, 21], [-14, 21], [-21, 5], [-24, -10]],
      ROYAL_STEEL_DEEP, null, 2.6
    );

    // Broad V-tapered Royal Steel Cuirass
    drawRoyalPlate(
      [[-23, -18], [-12, -23], [12, -23], [23, -18], [21, -2], [14, 12], [-14, 12], [-21, -2]],
      [[-22, -18], [-12, -23], [4, -23], [0, -8], [-18, -6]],
      [[6, -18], [23, -18], [21, -2], [14, 12], [2, 12]],
      ROYAL_STEEL, 2.6
    );

    // High armored gorget (collar guard)
    drawRoyalPlate(
      [[-13, -24], [13, -24], [15, -18], [0, -15], [-15, -18]],
      [[-12, -23.5], [4, -23.5], [0, -16.5], [-13, -19]],
      [[5, -23.5], [13, -24], [15, -18], [2, -16]],
      ROYAL_STEEL_SHADE, 2.0
    );
    tracePoly([[-11, -22], [11, -22], [12, -19], [-12, -19]], ROYAL_GOLD, () => {
      g.fillStyle = ROYAL_GOLD_HI; g.fillRect(-10, -22, 14, 1.3);
    }, 1.4);

    // Royal sapphire-navy chest shield/escutcheon inlay
    drawRoyalPlate(
      [[-15, -16], [15, -16], [13, -1], [0, 8], [-13, -1]],
      [[-14, -15.5], [0, -15.5], [0, 7], [-12, -1]],
      [[2, -15.5], [15, -16], [13, -1], [0, 8]],
      ROYAL_NAVY, 2.2
    );
    // Gold escutcheon border trim
    g.strokeStyle = ROYAL_GOLD; g.lineWidth = 1.9;
    g.beginPath(); g.moveTo(-14, -15); g.lineTo(14, -15); g.lineTo(12, -1); g.lineTo(0, 7); g.lineTo(-12, -1); g.closePath(); g.stroke();

    // Glowing arcane solar-amber diamond core
    tracePoly([[0, -13], [8.5, -5.5], [0, 2], [-8.5, -5.5]], ROYAL_GOLD_SHADE, null, 1.8);
    g.save();
    g.globalAlpha = Math.min(1, corePulse);
    tracePoly([[0, -10.5], [5.8, -5.5], [0, -0.5], [-5.8, -5.5]], ROYAL_GLOW, () => {
      g.fillStyle = "#fff8d6";
      g.beginPath(); polyPath([[0, -9], [2.5, -5.5], [0, -2.5], [-2.5, -5.5]]); g.fill();
    }, 1.3);
    g.restore();

    // Segmented abdominal lames + gold-buckled waist belt
    for (const [ay, aw] of [[10, 14], [15, 13]]) {
      drawRoyalPlate(
        [[-aw, ay - 2], [0, ay], [aw, ay - 2], [aw - 1, ay + 3.5], [0, ay + 5], [-aw + 1, ay + 3.5]],
        [[-aw + 1, ay - 1.5], [0, ay + 0.5], [0, ay + 3.5], [-aw + 1, ay + 2]],
        [[2, ay], [aw, ay - 2], [aw - 1, ay + 3.5], [0, ay + 5]],
        ROYAL_STEEL_SHADE, 1.8
      );
    }
    tracePoly([[-13.5, 18.5], [13.5, 18.5], [12, 23.5], [-12, 23.5]], ROYAL_GOLD_SHADE, () => {
      g.fillStyle = ROYAL_GOLD; g.fillRect(-13, 18.5, 20, 2.5);
    }, 2.0);
    tracePoly([[-4, 17.5], [4, 17.5], [4, 24], [-4, 24]], ROYAL_GOLD_HI, null, 1.5);

    // Winged Royal Pauldrons (left always; right when no royalWeapon, else drawn over weapon arm)
    drawRoyalPauldron(-1);
    if (!action?.royalWeapon) {
      g.save();
      g.translate(0, -wind * 2 + hit * 1.5);
      drawRoyalPauldron(1);
      g.restore();
    }
  }

  function drawBody(...args) { return withRoyalPartPaint(args[0], drawBodyBase, args); }
  function drawBodyBase(id, t, swing, action = null) {
    if(id==="royal_body"){
      drawRoyalTorso(t, swing, action);
      return;
    }
    if (id === "maiden") {
      drawMaidenChamber(swing,action||{});
      return;
    }
    if (id === "gold_body" || id === "gold_dragon_body") {
      drawRareTorso(id === "gold_dragon_body",t,swing,action?.flight);
      return;
    }
    if (drawArmoredBody(id,swing,action)) return;
    if (id === "bone") {
      const ivory = "#ffe0ad", shade = "#bd8262", light = "#fff6d7";
      const claw = action?.melee || 0;
      const arm = (side, angle) => {
        g.save();
        g.translate(side*19+(side<0?claw*13:0),-15);
        g.scale(side, 1);
        g.rotate(angle);

        function shaft(ax, ay, bx, by, width) {
          g.save();
          g.translate(ax, ay);
          g.rotate(Math.atan2(by - ay, bx - ax));
          const length = Math.hypot(bx - ax, by - ay);
          drawLayeredShape(() => {
            g.moveTo(0, -width);
            g.quadraticCurveTo(length * .42, -width * .15, length, -width);
            g.quadraticCurveTo(length + 4, 0, length, width);
            g.quadraticCurveTo(length * .45, width * .23, 0, width);
            g.quadraticCurveTo(-4, 0, 0, -width);
            g.closePath();
          }, ivory, () => {
            g.fillStyle = shade;
            g.fillRect(-4, 1, length + 8, width);
          }, 2.1);
          g.restore();
        }
        const joint = (x, y, r) => {
          drawLayeredShape(() => g.arc(x, y, r, 0, TAU), ivory, () => {
            g.fillStyle = shade;
            g.beginPath(); g.arc(x + 2, y + 2, r * .8, 0, TAU); g.fill();
            g.fillStyle = light;
            g.beginPath(); g.ellipse(x - 1.4, y - 2, r * .58, r * .27, -.3, 0, TAU); g.fill();
          }, 2.2);
        };

        shaft(1, 0, 16, 7, 3.7);
        shaft(16, 7, 21, 22, 3.3);
        joint(0, 0, 6.2);
        joint(16, 7, 4.4);
        joint(21, 22, 4);
        g.translate(23, 27);
        g.rotate(.2);
        drawLayeredShape(() => g.ellipse(0, 0, 6, 4, 0, 0, TAU), ivory, null, 2.1);
        for (const [x, angle] of [[-4, .56], [0, .04], [4, -.56]]) {
          g.save();
          g.translate(x, 1);
          g.rotate(angle);
          drawLayeredShape(() => {
            g.moveTo(-2.6, 0);
            g.quadraticCurveTo(3.7, -1.3, 3.5, 4.3);
            g.quadraticCurveTo(3, 9, -2.8, 11);
            g.quadraticCurveTo(-.3, 6.5, -2.5, 4.5);
            g.closePath();
          }, ivory, () => {
            g.fillStyle = shade;
            g.fillRect(1, 0, 4, 12);
          }, 1.7);
          g.restore();
        }
        g.restore();
      };

      arm(-1,-.27+swing*.36+claw*1.14);
      drawLayeredShape(() => g.ellipse(0, -4, 19, 16, 0, 0, TAU), "#231921", null, 2.2);
      const coreY = -4 + Math.sin(t * 6.5) * 1.35;
      drawLayeredShape(() => g.ellipse(0, coreY, 10, 8, 0, 0, TAU), "#57ead7", () => {
        g.fillStyle = "#bdfff1";
        g.beginPath(); g.ellipse(-2, coreY - 2, 5.5, 3, 0, 0, TAU); g.fill();
      }, 1.7);
      for (const [y, width] of [[-17, 20], [-8, 19], [1, 16], [9, 13]]) {
        for (const side of [-1, 1]) {
          g.save(); g.scale(side, 1);
          drawLayeredShape(() => {
            g.moveTo(0, y);
            g.bezierCurveTo(9, y - 5, width - 1, y - 5, width, y + 1);
            g.bezierCurveTo(width + 1, y + 7, width * .57, y + 9, 1, y + 7);
            g.lineTo(1, y + 3);
            g.bezierCurveTo(width * .6, y + 5, width - 4, y + 2, width - 5, y);
            g.quadraticCurveTo(width - 7, y - 2, 0, y + 1);
            g.closePath();
          }, ivory, () => {
            g.fillStyle = shade; g.fillRect(0, y + 5, width + 2, 7);
            g.fillStyle = light; g.fillRect(3, y - 4, width - 6, 3);
          }, 1.95);
          g.restore();
        }
      }
      tracePoly([[-4,-15],[4,-16],[5,-11],[2,-8],[4,-5],[2,-1],[3,2],[1,7],
        [3,10],[0,15],[-4,12],[-5,7],[-3,4],[-5,0],[-4,-4],[-6,-7],[-4,-10]],
        ivory, () => { g.fillStyle = shade; g.fillRect(1, -16, 6, 32); }, 2);
      tracePoly([[-6,13],[5,13],[6,23],[-6,23]], "#cf9a73", () => {
        g.fillStyle = ivory; g.fillRect(-5, 14, 5, 11);
      }, 2);
      arm(1,.03-swing*.5-claw*.96);
    } else if (id === "dragon_body") {
      // Heroic Muscular Lion-Body Griffin Torso (狮鹫羽躯) — V-tapered lion chest + shaggy mane ruff + longer clawed arms
      const fly = action?.flight || 0;
      const flap = Math.sin(t * (4.5 + fly * 8)) * (4 + fly * 22);

      // 1. Grand Feathered Eagle Wings behind torso
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        drawGriffinFeatherWing(flap, false, false);
        g.restore();
      }

      // 2. Back Left Longer Muscular Lion/Raptor Arm + Fierce Talons
      g.save();
      g.translate(-21 + (action?.melee || 0) * 16, -14); g.rotate(.14 - swing * .78);
      drawTaperedArm(0, 0, -12, 13, -10, 31, 6.4, 5.2, 4.3, "#d99642", "#8f5218", "#fad98c", 2.1);
      tracePoly([[-14, 27], [-6, 27], [-5.5, 31.5], [-14.5, 31.5]], "#c98b2c", null, 1.45);
      for (const [cx, cy] of [[-13.5, 31], [-10, 32], [-6.5, 31]]) {
        drawLayeredShape(() => {
          g.moveTo(cx - 1.6, cy); g.quadraticCurveTo(cx - 2.8, cy + 4.5, cx + 0.5, cy + 7.5);
          g.quadraticCurveTo(cx + 1.8, cy + 3.5, cx + 1.6, cy); g.closePath();
        }, "#2b2429", () => {
          g.fillStyle = "#fff6de"; g.fillRect(cx - 1, cy, 1.3, 3.0);
        }, 1.35);
      }
      g.restore();

      // 3. Heroic V-Tapered Muscular Tawny Lion Torso (broad shoulders -> lean athletic waist)
      drawLayeredShape(() => {
        g.moveTo(-21, -20);
        g.quadraticCurveTo(0, -24, 21, -20);
        g.quadraticCurveTo(24, -10, 18, 2);
        g.quadraticCurveTo(14, 13, 11.5, 22);
        g.quadraticCurveTo(0, 25, -11.5, 22);
        g.quadraticCurveTo(-14, 13, -18, 2);
        g.quadraticCurveTo(-24, -10, -21, -20);
        g.closePath();
      }, "#d99642", () => {
        g.fillStyle = "#fad98c";
        g.beginPath(); g.ellipse(-7, -7, 7, 5, -0.2, 0, TAU); g.fill();
        g.fillStyle = "#8f5218";
        g.beginPath(); polyPath([[9, -23], [26, -23], [22, 25], [6, 25]]); g.fill();
        g.beginPath(); polyPath([[-18, 16], [18, 16], [18, 26], [-18, 26]]); g.fill();
        // Subtle lion pectoral & abdominal muscle contour lines
        g.strokeStyle = "#7a4212"; g.lineWidth = 1.4; g.lineCap = "round";
        g.beginPath();
        g.moveTo(-12, -2); g.quadraticCurveTo(-5, 3, 0, 1);
        g.moveTo(12, -2); g.quadraticCurveTo(5, 3, 0, 1);
        g.moveTo(0, 2); g.lineTo(0, 11);
        g.stroke();
      }, 2.5);

      // Lean-waist leather harness belt & bronze buckle
      tracePoly([[-12.5, 13], [12.5, 13], [11.5, 18], [-11.5, 18]], "#593826", () => {
        g.fillStyle = "#82543a"; g.fillRect(-12, 13, 24, 2);
      }, 1.7);
      drawBearing(0, 15.5, 4.0, "#e6b349", "#593826");

      // Organic Shaggy Cream-Gold Lion Mane / Shoulder Ruff (no stiff armor chevrons)
      drawLayeredShape(() => {
        g.moveTo(-21, -21);
        g.quadraticCurveTo(0, -24, 21, -21);
        g.lineTo(24, -12); g.lineTo(18, -9); g.lineTo(19, -3);
        g.lineTo(11, -4); g.lineTo(7, 4); g.lineTo(2, 0);
        g.lineTo(0, 6); g.lineTo(-2, 0); g.lineTo(-7, 4);
        g.lineTo(-11, -4); g.lineTo(-19, -3); g.lineTo(-18, -9);
        g.lineTo(-24, -12); g.closePath();
      }, "#f5ebd6", () => {
        g.fillStyle = "#fffaf0";
        g.beginPath(); g.ellipse(-5, -17, 10, 4.5, -0.1, 0, TAU); g.fill();
        g.fillStyle = "#d9c298";
        g.beginPath(); polyPath([[6, -22], [25, -22], [23, 4], [4, 6]]); g.fill();
        g.fillStyle = "#e3c388";
        g.beginPath(); polyPath([[-19, -11], [-9, -8], [0, -5], [9, -8], [19, -11], [15, -5], [0, -1], [-15, -5]]); g.fill();
      }, 2.0);

      // 4. Front Right Longer Muscular Lion/Raptor Arm + Fierce Talons
      g.save();
      g.translate(21, -14); g.rotate(-.14 - swing * .94);
      drawTaperedArm(0, 0, 12, 13, 10, 31, 6.6, 5.4, 4.4, "#d99642", "#8f5218", "#fad98c", 2.1);
      tracePoly([[5.5, 27], [14.5, 27], [15, 31.5], [6, 31.5]], "#c98b2c", null, 1.45);
      for (const [cx, cy] of [[6.5, 31], [10, 32], [13.5, 31]]) {
        drawLayeredShape(() => {
          g.moveTo(cx - 1.6, cy); g.quadraticCurveTo(cx - 0.5, cy + 4.5, cx + 2.2, cy + 7.5);
          g.quadraticCurveTo(cx + 2.4, cy + 3.5, cx + 1.6, cy); g.closePath();
        }, "#2b2429", () => {
          g.fillStyle = "#fff6de"; g.fillRect(cx - 0.5, cy, 1.3, 3.0);
        }, 1.35);
      }
      g.restore();
    } else if (id === "ogre") {
      // Upgraded Heavy Twin-Axe Ogre Warlord (食人魔双斧):
      // Fixes the unclear floating triangle in left hand -> TWO unmistakable notched iron battle-axes,
      // burly muscular 3/4 torso, diagonal leather strap, heavy riveted steel pauldron, war belt!

      // The workshop uses a symmetric two-handed overhead chopping pose.
      // Both axes use the same phase and meet separate points on the same log.
      const drawWorkArm=side=>{
        const {target,lift,fall,retract}=action.workChop;
        const ease=q=>q*q*(3-2*q),mix=(a,b,q)=>a+(b-a)*ease(q);
        const size=.80,hitAngle=side*Math.PI;
        const tx=target.x+side*12,ty=target.y;
        const hitX=tx-size*(side*25*Math.cos(hitAngle)+40*Math.sin(hitAngle));
        const hitY=ty-size*(side*25*Math.sin(hitAngle)-40*Math.cos(hitAngle));
        const hx=mix(mix(mix(side*31,side*28,lift),hitX,fall),side*31,retract);
        const hy=mix(mix(mix(12,-30,lift),hitY,fall),12,retract);
        const angle=mix(mix(mix(side*.55,side*.08,lift),hitAngle,fall),side*.55,retract);
        const sx=side*22,sy=-13,dx=hx-sx,dy=hy-sy;
        const length=Math.hypot(dx,dy)||1,bend=Math.sqrt(Math.max(0,24*24-length*length/4));
        const ex=(sx+hx)/2+side*Math.abs(dy/length)*bend,ey=(sy+hy)/2-dx/length*bend*side;
        drawTaperedArm(sx,sy,ex,ey,hx,hy,8.4,7,5.9,"#d97455","#964129","#f5a489",2.4);
        drawForgedAxe(hx,hy,side,size,angle);
        drawLayeredShape(()=>g.arc(hx,hy,6.4,0,TAU),"#d97455",null,2.3);
      };
      const follow = clamp((action?.melee||0)*1.35,0,1);
      // 1. Back arm is drawn before the torso, even in the work pose.
      if(action?.workChop){drawWorkArm(-1);}else{
      g.save();
      const rearAngle = -.04-swing*1.17;
      g.translate(-23+follow*26,-13-follow*13);g.rotate(rearAngle);
      drawTaperedArm(0, 0, -13, 10, -16, 23, 8.2, 6.8, 5.8, "#cf6b4d", "#8c3a22", "#f29c82", 2.4);
      // Forearm iron-studded leather bracer
      tracePoly([[-20, 14], [-10, 12], [-11, 20], [-21, 21]], "#54382b", () => {
        g.fillStyle = "#855b45"; g.beginPath(); g.rect(-21, 12, 5, 10); g.fill();
      }, 1.9);
      drawForgedAxe(-16,23,-1,.70,follow*(1.08-rearAngle));
      // Clenched muscular fist gripping handle
      drawLayeredShape(() => g.arc(-16.2, 23.2, 6.2, 0, TAU), "#d47153", () => {
        g.fillStyle = "#964129"; g.beginPath(); g.arc(-14.2, 25.0, 5.5, 0, TAU); g.fill();
      }, 2.3);
      g.restore();
      }

      // 2. Broad Muscular 3/4 Ogre Barrel Torso
      drawLayeredShape(
        () => {
          g.moveTo(-22, -23);
          g.quadraticCurveTo(0, -25.5, 23, -22.5);
          g.quadraticCurveTo(30, -12, 26, 2);
          g.quadraticCurveTo(24, 15, 20, 23.5);
          g.quadraticCurveTo(0, 26.5, -20, 23.5);
          g.quadraticCurveTo(-24, 15, -26, 2);
          g.quadraticCurveTo(-30, -12, -22, -23);
          g.closePath();
        },
        "#d97455",
        () => {
          // Muscular chest highlight & bottom-right warm cel shadow
          g.fillStyle = "#f5a489";
          g.beginPath(); g.ellipse(-9, -12, 11, 7.5, -0.15, 0, TAU); g.fill();
          g.beginPath(); g.ellipse(9, -12, 9.5, 6.8, 0.15, 0, TAU); g.fill();
          g.fillStyle = "#99422a";
          g.beginPath(); polyPath([[11, -25], [31, -25], [31, 27], [10, 27]]); g.fill();
          g.beginPath(); polyPath([[-26, 15], [26, 15], [26, 28], [-26, 28]]); g.fill();
          // Subtle pec cleavage & muscular ribs crease
          g.strokeStyle = "#8a3721"; g.lineWidth = 2.0; g.lineCap = "round";
          g.beginPath();
          g.moveTo(-16, -5.5); g.quadraticCurveTo(-7, -2.5, 1, -6.5);
          g.moveTo(2, -6.5); g.quadraticCurveTo(10, -2.5, 18, -5.8);
          g.stroke();
        },
        2.7
      );

      // Diagonal studded leather chest strap (baldric)
      tracePoly([[-22, -22], [-13, -23], [21, 10], [18, 17], [-25, -13]], "#523529", () => {
        g.fillStyle = "#805542"; g.beginPath(); polyPath([[-22, -22], [-13, -23], [21, 10], [19, 12], [-16, -21]]); g.fill();
      }, 2.1);
      for (const [sx, sy] of [[-12, -13], [-3, -5], [6, 3]]) {
        g.fillStyle = "#e8b44c"; g.strokeStyle = OUTLINE; g.lineWidth = 1.2;
        g.beginPath(); g.arc(sx, sy, 1.8, 0, TAU); g.fill(); g.stroke();
      }

      // Heavy Leather War Belt + Chunky Gold Buckle
      tracePoly([[-22.5, 8.5], [22.5, 8.5], [20.5, 18.5], [-20.5, 18.5]], "#4a3025", () => {
        g.fillStyle = "#2b1a13"; g.beginPath(); g.rect(8, 8, 16, 12); g.fill();
      }, 2.3);
      tracePoly([[-6.8, 6.2], [7.8, 6.2], [6.8, 20.5], [-5.8, 20.5]], "#f2c14e", () => {
        g.fillStyle = "#fff4b3"; g.beginPath(); g.rect(-7, 6, 15, 3.2); g.fill();
        g.fillStyle = "#b37618"; g.beginPath(); g.rect(2.5, 6, 6, 15); g.fill();
      }, 2.2);
      tracePoly([[-2.2, 10.5], [3.2, 10.5], [2.8, 16.0], [-1.8, 16.0]], "#4a3025", null, 1.6);

      // Heavy Layered Riveted Steel Left Shoulder Pauldron
      drawLayeredShape(
        () => {
          g.moveTo(-32, -13);
          g.quadraticCurveTo(-32, -27, -14, -26);
          g.lineTo(-11, -13);
          g.quadraticCurveTo(-22, -9, -32, -13);
          g.closePath();
        },
        "#737f91",
        () => {
          g.fillStyle = "#b5c4db"; g.beginPath(); polyPath([[-32, -18], [-22, -27], [-13, -26], [-15, -21], [-29, -15]]); g.fill();
          g.fillStyle = "#414857"; g.beginPath(); polyPath([[-33, -15], [-10, -15], [-10, -8], [-33, -8]]); g.fill();
        },
        2.4
      );
      for (const [rx, ry] of [[-26, -16], [-18, -17]]) {
        g.fillStyle = "#e3ecf7"; g.strokeStyle = OUTLINE; g.lineWidth = 1.2;
        g.beginPath(); g.arc(rx, ry, 1.7, 0, TAU); g.fill(); g.stroke();
      }
      {
        tracePoly([[-34,-17],[-24,-25],[-14,-25],[-14,-16],[-19,-9],[-32,-9]],
          "#738398", () => {
            g.fillStyle = "#c5cfda";
            g.beginPath(); polyPath([[-34,-18],[-24,-26],[-14,-26],[-18,-20],[-27,-20]]); g.fill();
          }, 2.4);
        tracePoly([[-33,-12],[-20,-14],[-17,-11],[-21,-6],[-32,-7]], "#465167", null, 1.6);
        tracePoly([[-18,6],[-4,9],[6,8],[7,13],[-2,17],[-17,14]], "#874d37", null, 1.5);
        for (const x of [-30,-23]) {
          drawLayeredShape(() => g.arc(x,-12,1.8,0,TAU), "#e7c08b", null, 1.05);
        }
      }

      // 3. Front Right Muscular Arm brandishing the MASSIVE Curved War-Axe!
      if(action?.workChop){drawWorkArm(1);}else{
      g.save();
      const frontAngle=-.37-swing*1.3;
      g.translate(22,-13+follow*4);g.rotate(frontAngle);
      drawTaperedArm(0, 0, 14, 9, 9, 23, 8.6, 7.2, 6.2, "#d97455", "#964129", "#f5a489", 2.4);
      // Heavy iron-banded right bracer
      tracePoly([[6, 12], [17, 13], [15, 21], [5, 20]], "#54382b", null, 1.9);
      {
        tracePoly([[-8,-6],[0,-10],[10,-7],[12,-1],[7,4],[-5,3]], "#b35b41", null, 1.8);
        tracePoly([[5,12],[17,12],[16,17],[5,17]], "#738398", null, 1.7);
      }
      drawForgedAxe(8.5,23,1,.98,follow*(1.31-frontAngle));
      // Clenched right fist over axe shaft
      drawLayeredShape(() => g.arc(8.5, 23.0, 6.4, 0, TAU), "#d97455", () => {
        g.fillStyle = "#964129"; g.beginPath(); g.arc(10.5, 24.8, 5.6, 0, TAU); g.fill();
      }, 2.3);
      g.restore();
      }
    } else if (id === "slime") {
      // Upgraded Glossy Translucent Jelly Slime Torso (果冻史莱姆):
      // Organic wobbling emerald-teal gel, soft teardrop pseudopod arms,
      // floating bubbles + recognizable tiny tilted skull-bone & golden gem inside the gel!
      const sq = Math.sin(t * 4.5) * 2.2;
      const bobItem = Math.sin(t * 3.0) * 1.6;

      // 1. Back Left Soft Teardrop Jelly Pseudopod Arm
      g.save();
      g.translate(-21, -8); g.rotate(0.18 + Math.sin(t * 4.5) * 0.08 - swing * 0.45);
      drawLayeredShape(
        () => {
          g.moveTo(2, -6);
          g.bezierCurveTo(-12, -5, -22, 6, -18, 17);
          g.bezierCurveTo(-14, 24, -4, 22, -2, 13);
          g.quadraticCurveTo(1, 5, 4, 4);
          g.closePath();
        },
        "#42c98e",
        () => {
          g.fillStyle = "#228263"; g.beginPath(); g.rect(-22, 8, 28, 18); g.fill();
          g.fillStyle = "#a8ffe0"; g.beginPath(); g.ellipse(-11, 5, 4.2, 2.0, -0.7, 0, TAU); g.fill();
        },
        2.5
      );
      g.restore();

      // 2. Plump Organic Wobbling Jelly Body
      drawLayeredShape(
        () => {
          g.moveTo(-17 - sq * 0.4, -22);
          g.bezierCurveTo(-9, -26, 9, -26, 17 + sq * 0.4, -22);
          g.bezierCurveTo(28 + sq, -10, 32 + sq, 15, 21 + sq * 0.5, 23);
          g.quadraticCurveTo(0, 27.5, -21 - sq * 0.5, 23);
          g.bezierCurveTo(-32 - sq, 15, -28 - sq, -10, -17 - sq * 0.4, -22);
          g.closePath();
        },
        "#42c98e",
        () => {
          // Deep emerald translucent lower-right shadow
          g.fillStyle = "#1f8564";
          g.beginPath();
          g.moveTo(8, -26); g.lineTo(36, -26); g.lineTo(36, 30); g.lineTo(-36, 30);
          g.lineTo(-36, 14); g.quadraticCurveTo(-5, 20, 12, 6); g.quadraticCurveTo(18, -8, 8, -26);
          g.closePath(); g.fill();

          // Soft glowing translucent gel core
          g.fillStyle = "rgba(176, 255, 226, 0.34)";
          g.beginPath(); g.ellipse(-2, -3, 17, 15, -0.2, 0, TAU); g.fill();

          // Suspended Tiny Dungeon Loot #1: Cute Tilted Mini Bone-Skull inside right belly
          g.save();
          g.translate(6.5, -1.5 + bobItem);
          g.rotate(0.28 + Math.sin(t * 2.6) * 0.08);
          drawLayeredShape(
            () => {
              g.arc(0, -1.5, 6.2, Math.PI * 0.85, Math.PI * 2.15);
              g.lineTo(4.0, 5.2); g.lineTo(-4.0, 5.2); g.closePath();
            },
            "#f5eedc",
            () => { g.fillStyle = "#c9bfa8"; g.beginPath(); g.rect(1.5, -8, 6, 14); g.fill(); },
            1.7
          );
          g.fillStyle = "#1f3d32";
          g.beginPath(); g.arc(-2.2, -1.2, 1.5, 0, TAU); g.arc(2.2, -1.2, 1.5, 0, TAU); g.fill();
          g.fillRect(-1.2, 2.2, 0.9, 2.4); g.fillRect(0.6, 2.2, 0.9, 2.4);
          g.restore();

          // Suspended Tiny Dungeon Loot #2: Sparkling Faceted Golden Gem in lower-left gel
          g.save();
          g.translate(-9.5, 11.5 - bobItem * 0.8);
          g.rotate(-0.35);
          tracePoly([[0, -5.2], [4.2, 0], [0, 5.2], [-4.2, 0]], "#ffd94a", () => {
            g.fillStyle = "#fff8bd"; g.beginPath(); polyPath([[0, -5.2], [0, 0], [-4.2, 0]]); g.fill();
          }, 1.5);
          g.restore();

          // Translucent floating jelly bubbles
          g.fillStyle = "rgba(224, 255, 242, 0.72)";
          g.beginPath(); g.arc(-14, -4 + bobItem * 0.5, 2.6, 0, TAU); g.fill();
          g.beginPath(); g.arc(14, 12 - bobItem * 0.6, 2.1, 0, TAU); g.fill();
          g.beginPath(); g.arc(-3, 16 + bobItem * 0.4, 1.8, 0, TAU); g.fill();

          // Glossy wet crescent specular highlight on upper-left dome
          g.fillStyle = "rgba(255, 255, 255, 0.65)";
          g.beginPath(); g.ellipse(-11.5, -14.0, 7.2, 3.2, -0.52, 0, TAU); g.fill();
          g.beginPath(); g.arc(-18.5, -7.5, 1.9, 0, TAU); g.fill();
        },
        2.7
      );

      // 3. Front Right Soft Teardrop Jelly Pseudopod Arm
      g.save();
      g.translate(21, -8); g.rotate(-0.15 + swing * 0.65);
      drawLayeredShape(
        () => {
          g.moveTo(-2, -6);
          g.bezierCurveTo(13, -5, 23, 6, 18, 18);
          g.bezierCurveTo(14, 25, 4, 22, 2, 13);
          g.quadraticCurveTo(-1, 5, -4, 4);
          g.closePath();
        },
        "#4ee09e",
        () => {
          g.fillStyle = "#228263"; g.beginPath(); g.rect(-4, 9, 28, 18); g.fill();
          g.fillStyle = "#c9ffeb"; g.beginPath(); g.ellipse(10, 3, 4.4, 2.0, 0.65, 0, TAU); g.fill();
        },
        2.5
      );
      g.restore();
    } else if (id === "goblin") {
      // Upgraded Four-Armed Goblin Gadget Backpack Torso (哥布林机关背架):
      // Overflowing wooden-leather backpack with brass gear + corked green glue bottle,
      // agile sculpted 4 goblin arms wielding throwing daggers, brass wrench & glowing green glue-bomb flask!

      // 1. Bulky Overflowing Gadget Backpack peeking behind shoulders
      // Peeking brass cogwheel on upper-left of pack
      g.save();
      g.translate(-26, -24); g.rotate(t * 0.8);
      drawLayeredShape(() => {
        for (let i = 0; i < 6; i++) {
          const a0 = (i * TAU) / 6;
          const pts = [
            [Math.cos(a0) * 5.5, Math.sin(a0) * 5.5],
            [Math.cos(a0 + 0.22) * 8.2, Math.sin(a0 + 0.22) * 8.2],
            [Math.cos(a0 + 0.56) * 8.2, Math.sin(a0 + 0.56) * 8.2],
            [Math.cos(a0 + 0.78) * 5.5, Math.sin(a0 + 0.78) * 5.5]
          ];
          pts.forEach(([px, py], idx) => { if (i === 0 && idx === 0) g.moveTo(px, py); else g.lineTo(px, py); });
        }
        g.closePath();
      }, "#e6ae3e", null, 1.9);
      g.fillStyle = "#4d3117"; g.beginPath(); g.arc(0, 0, 2.5, 0, TAU); g.fill();
      g.restore();

      // Peeking corked green glue-bottle on upper-right of pack
      g.save();
      g.translate(23, -22); g.rotate(0.32);
      tracePoly([[-3.5, -5], [3.5, -5], [5.5, 6], [-5.5, 6]], "#96f25c", () => {
        g.fillStyle = "#52b334"; g.beginPath(); g.rect(0, -6, 6, 14); g.fill();
      }, 1.8);
      tracePoly([[-2.2, -9], [2.2, -9], [2.6, -4.5], [-2.6, -4.5]], "#b87a46", null, 1.6);
      g.restore();

      // Main sturdy leather-and-wood backpack shell
      drawLayeredShape(
        () => {
          g.moveTo(-31, -16); g.quadraticCurveTo(-29, -25, -10, -22);
          g.lineTo(18, -22); g.quadraticCurveTo(25, -18, 24, 8);
          g.lineTo(-29, 12); g.closePath();
        },
        "#8c5a34",
        () => {
          g.fillStyle = "#bf885a"; g.beginPath(); g.rect(-28, -24, 54, 5.5); g.fill();
          g.fillStyle = "#57341a"; g.beginPath(); g.rect(10, -24, 18, 34); g.fill();
        },
        2.5
      );

      // 2. Back Left Pair of Agile Goblin Arms (Upper = Curved Dagger, Lower = Brass Wrench)
      g.save();
      g.translate(-14,-7);g.rotate(-swing*.35+(action?.knifeThrow||0)*.85);g.translate(14,7);
      // Upper-left arm + curved throwing dagger
      drawTaperedArm(-15, -13, -28, -20, -37, -11, 4.6, 3.8, 3.4, "#6fb54e", "#417329", "#a3e67e", 2.1);
      if((action?.knifeThrow||0)<.52)tracePoly([[-36, -12], [-48, -26], [-39, -18], [-32, -16]], "#dce6f2", () => {
        g.fillStyle = "#8a97ab"; g.beginPath(); polyPath([[-48, -26], [-36, -12], [-32, -16]]); g.fill();
      }, 2.0);
      drawLayeredShape(() => g.arc(-36.5, -11.5, 4.0, 0, TAU), "#7bc257", null, 1.9);

      // Lower-left arm + chunky brass wrench
      drawTaperedArm(-14, 3, -28, 8, -34, 20, 4.4, 3.6, 3.3, "#65a846", "#3d6b26", "#9be077", 2.1);
      if((action?.knifeThrow||0)<.52)tracePoly([[-34,18],[-49,29],[-39,26],[-31,22]],"#dce6f2",null,1.8);
      drawLayeredShape(() => g.arc(-34, 20, 3.8, 0, TAU), "#6fb54e", null, 1.9);
      g.restore();

      // 3. Agile Hunched Green Goblin Torso + Crossed Leather Harness & Utility Belt
      drawLayeredShape(
        () => {
          g.moveTo(-15.5, -22);
          g.quadraticCurveTo(0, -24.5, 16.5, -22);
          g.quadraticCurveTo(21, -8, 19.5, 15);
          g.quadraticCurveTo(14, 23.5, 0, 24);
          g.quadraticCurveTo(-14, 23.5, -18.5, 14);
          g.quadraticCurveTo(-20.5, -8, -15.5, -22);
          g.closePath();
        },
        "#7bc257",
        () => {
          g.fillStyle = "#b3ed93"; g.beginPath(); g.ellipse(-6, -12, 8, 6, -0.2, 0, TAU); g.fill();
          g.fillStyle = "#487d2d"; g.beginPath(); polyPath([[8, -24], [22, -24], [22, 26], [6, 26]]); g.fill();
        },
        2.6
      );
      // Leather tactical harness vest + crossed straps + brass center clasp
      tracePoly([[-14, -19], [-8, -20], [14, 12], [11, 16], [-16, -13]], "#734627", null, 1.9);
      tracePoly([[14, -19], [8, -20], [-14, 12], [-11, 16], [16, -13]], "#85522f", null, 1.9);
      tracePoly([[-17, 10], [18, 10], [16, 18.5], [-15, 18.5]], "#5c361c", null, 2.1);
      tracePoly([[-4.5, -6], [4.5, -6], [4.5, 2], [-4.5, 2]], "#f2c14e", () => {
        g.fillStyle = "#fff4b3"; g.beginPath(); g.rect(-4.5, -6, 9, 2.5); g.fill();
      }, 1.8);
      // Small side leather pouch on belt
      tracePoly([[6, 9], [15, 9], [14, 19], [5, 19]], "#a66939", null, 1.8);

      // Both forward arms release a flask. The back pair works the pack.
      g.save();
      g.translate(15, -7); g.rotate(-swing * 1.04); g.translate(-15, 7);
      drawTaperedArm(15,-13,29,-19,39,-9,4.8,4,3.6,"#7bc257","#487d2d","#b3ed93",2.1);
      if ((action?.throwing||0)<.52) drawGlueBottle(43,-12,.46);
      drawLayeredShape(() => g.arc(38.5, -9.5, 4.2, 0, TAU), "#82c760", null, 1.9);

      // Lower-right arm lobbing a CLEAR Round Glowing Green Glue-Bomb Flask (黏胶弹!)
      drawTaperedArm(14, 3, 28, 7, 34, 18, 4.6, 3.8, 3.4, "#74ba52", "#44752b", "#a8e884", 2.1);
      // Both throwing hands open as their bottles leave.
      if ((action?.throwing||0)<.52) {
        drawLayeredShape(() => g.arc(37.5, 23.5, 7.2, 0, TAU), "#98ff52", () => {
          g.fillStyle = "#48b02e"; g.beginPath(); g.arc(39.8, 25.5, 7.2, 0, TAU); g.fill();
          g.fillStyle = "#e6ffba"; g.beginPath(); g.arc(35.0, 21.0, 2.2, 0, TAU); g.fill();
        }, 2.1);
        tracePoly([[35.2, 14.0], [39.8, 14.0], [40.2, 17.5], [34.8, 17.5]], "#b87a46", null, 1.6);
      }
      drawLayeredShape(() => g.arc(33.5, 18.2, 3.8, 0, TAU), "#7bc257", null, 1.9);
      g.restore();
    } else {
      return false;
    }
    return true;
  }

  function drawBodyBack(...args) { return withRoyalPartPaint(args[0], drawBodyBackBase, args); }
  function drawBodyBackBase(id, t, swing, action = null) {
    if (id === "royal_body") {
      drawRoyalTorso(t, swing, action);
      return;
    }
    if (id === "maiden") {
      const steel = "#718496", edge = "#aebec8", dark = "#344251";
      // Left arm (front right claw arm mirrored to screen-left) & right arm (chain arm mirrored to screen-right)
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * 32, -50);
        g.scale(side, 1);
        g.rotate(side > 0 ? -swing * .85 : swing * .34);
        drawTaperedArm(0, 0, 15, 21, 14, 48, 8, 6.5, 5, steel, dark, edge, 2.5);
        drawBearing(15, 21, 5.5, "#8798a5", "#465463");
        tracePoly([[-7, -11], [10, -14], [18, -7], [17, 2], [8, 10], [-5, 5]], steel, () => {
          g.fillStyle = edge;
          g.beginPath(); polyPath([[-7, -11], [10, -14], [17, -8], [8, -8], [0, -5]]); g.fill();
        }, 2.7);
        tracePoly([[8, 35], [20, 35], [21, 49], [16, 53], [9, 49]], dark, null, 2);
        if (side < 0) {
          for (const x of [9, 15, 20]) {
            tracePoly([[x, 47], [x + 4, 46], [x + 5, 54], [x + 1, 58], [x, 54]], edge, null, 1.4);
          }
        } else {
          for (let i = 0; i < 4; i++) {
            drawLayeredShape(() => g.ellipse(14 + i, 50 + i * 4, 2.6, 3.7, .16, 0, TAU), edge, null, 1.4);
          }
          drawMaidenChainHook(17, 65, 1, steel, edge, dark);
        }
        g.restore();
      }
      // Solid riveted steel coffin back-shell (exact same outer silhouette)
      const frame = [[-34, -65], [-23, -74], [23, -74], [34, -65], [38, -42], [37, 3], [29, 19], [19, 24],
        [-19, 24], [-29, 19], [-37, 3], [-38, -42]];
      tracePoly(frame, "#5c6f82", () => {
        g.fillStyle = dark;
        g.beginPath(); polyPath([[8, -75], [40, -75], [40, 26], [2, 26]]); g.fill();
        g.fillStyle = edge;
        g.beginPath(); polyPath([[-35, -63], [-23, -74], [8, -74], [2, -67], [-24, -67], [-34, -55]]); g.fill();
      }, 3);
      // Recessed rear spine plate & vertical forged ribs
      tracePoly([[-25, -63], [25, -63], [29, -40], [27, 8], [17, 19], [-17, 19], [-27, 8], [-29, -40]], "#485869", () => {
        g.fillStyle = "#313d4a"; g.fillRect(2, -64, 28, 84);
      }, 2.2);
      // Horizontal iron reinforcement bands with rivets
      for (const [by, bw] of [[-53, 30], [-22, 32], [9, 26]]) {
        tracePoly([[-bw, by - 3.5], [bw, by - 3.5], [bw - 1, by + 3.5], [-bw + 1, by + 3.5]], steel, () => {
          g.fillStyle = edge; g.fillRect(-bw + 1, by - 3.5, bw * 2 - 2, 2);
          g.fillStyle = dark; g.fillRect(4, by - 3.5, bw, 7);
        }, 1.8);
        for (const rx of [-bw + 6, 0, bw - 6]) {
          drawBearing(rx, by, 2.0, edge, dark);
        }
      }
      // Vertical spine rib & upper rear chain-winch / vent plate
      tracePoly([[-4.5, -62], [4.5, -62], [4.5, 16], [-4.5, 16]], "#6c7f92", () => {
        g.fillStyle = dark; g.fillRect(0.5, -62, 4.5, 78);
      }, 1.9);
      tracePoly([[-12, -45], [12, -45], [13, -31], [-13, -31]], "#2a3340", null, 1.9);
      for (const vx of [-7, 0, 7]) {
        tracePoly([[vx - 1.5, -43], [vx + 1.5, -43], [vx + 1.5, -33], [vx - 1.5, -33]], edge, null, 1.0);
      }
      drawBearing(0, -10, 6.2, "#b79061", "#3b2c25");
      // Six outer hinge barrels at matching heights
      for (const side of [-1, 1]) {
        for (const y of [-53, -22, 10]) drawBearing(side * 32, y, 2.35, edge, dark);
      }
      return;
    }
    if (id === "ogre") {
      // Mirrored handedness: screen-left = massive war axe, screen-right = hand axe + riveted steel pauldron
      const follow = clamp((action?.melee || 0) * 1.35, 0, 1);
      // 1. Left muscular arm + massive curved war-axe
      g.save();
      const leftAngle = .37 + swing * 1.3;
      g.translate(-22, -13 + follow * 4); g.rotate(leftAngle);
      drawTaperedArm(0, 0, -14, 9, -9, 23, 8.6, 7.2, 6.2, "#d97455", "#964129", "#f5a489", 2.4);
      tracePoly([[-17, 13], [-6, 12], [-5, 20], [-15, 21]], "#54382b", null, 1.9);
      tracePoly([[-17, 12], [-5, 12], [-5, 17], [-16, 17]], "#738398", null, 1.7);
      drawForgedAxe(-8.5, 23, -1, .98, -follow * (1.31 + leftAngle));
      drawLayeredShape(() => g.arc(-8.5, 23.0, 6.4, 0, TAU), "#d97455", () => {
        g.fillStyle = "#964129"; g.beginPath(); g.arc(-6.5, 24.8, 5.6, 0, TAU); g.fill();
      }, 2.3);
      g.restore();

      // 2. Right muscular arm + smaller hand-axe
      g.save();
      const rightAngle = .04 + swing * 1.17;
      g.translate(23 - follow * 22, -13 - follow * 12); g.rotate(rightAngle);
      drawTaperedArm(0, 0, 13, 10, 16, 23, 8.2, 6.8, 5.8, "#cf6b4d", "#8c3a22", "#f29c82", 2.4);
      tracePoly([[10, 12], [20, 14], [21, 21], [11, 20]], "#54382b", () => {
        g.fillStyle = "#855b45"; g.beginPath(); g.rect(16, 12, 5, 10); g.fill();
      }, 1.9);
      drawForgedAxe(16, 23, 1, .70, -follow * (1.08 + rightAngle));
      drawLayeredShape(() => g.arc(16.2, 23.2, 6.2, 0, TAU), "#d47153", () => {
        g.fillStyle = "#964129"; g.beginPath(); g.arc(18.2, 25.0, 5.5, 0, TAU); g.fill();
      }, 2.3);
      g.restore();

      // 3. Broad Muscular Ogre Back (shoulder blades + spine groove)
      drawLayeredShape(() => {
        g.moveTo(-22, -23);
        g.quadraticCurveTo(0, -25.5, 23, -22.5);
        g.quadraticCurveTo(30, -12, 26, 2);
        g.quadraticCurveTo(24, 15, 20, 23.5);
        g.quadraticCurveTo(0, 26.5, -20, 23.5);
        g.quadraticCurveTo(-24, 15, -26, 2);
        g.quadraticCurveTo(-30, -12, -22, -23);
        g.closePath();
      }, "#d97455", () => {
        g.fillStyle = "#f5a489";
        g.beginPath(); g.ellipse(-10, -11, 10.5, 8.0, -0.2, 0, TAU); g.fill();
        g.fillStyle = "#99422a";
        g.beginPath(); polyPath([[11, -25], [31, -25], [31, 27], [10, 27]]); g.fill();
        g.beginPath(); polyPath([[-26, 15], [26, 15], [26, 28], [-26, 28]]); g.fill();
        // Spine groove & shoulder blade creases
        g.strokeStyle = "#8a3721"; g.lineWidth = 2.1; g.lineCap = "round";
        g.beginPath();
        g.moveTo(0, -20); g.lineTo(0, 9);
        g.moveTo(-16, -8); g.quadraticCurveTo(-11, -2, -5, -11);
        g.moveTo(16, -8); g.quadraticCurveTo(11, -2, 5, -11);
        g.stroke();
      }, 2.7);

      // Diagonal studded leather strap crossing top-right to bottom-left on back
      tracePoly([[22, -22], [13, -23], [-21, 10], [-18, 17], [25, -13]], "#523529", () => {
        g.fillStyle = "#805542"; g.beginPath(); polyPath([[22, -22], [13, -23], [-21, 10], [-19, 12], [16, -21]]); g.fill();
      }, 2.1);
      // Rear brass strap buckle & rivets
      tracePoly([[-4, -6], [4, -6], [4, 2], [-4, 2]], "#e8b44c", null, 1.7);
      for (const [sx, sy] of [[12, -13], [-10, 5]]) {
        g.fillStyle = "#e8b44c"; g.strokeStyle = OUTLINE; g.lineWidth = 1.2;
        g.beginPath(); g.arc(sx, sy, 1.8, 0, TAU); g.fill(); g.stroke();
      }

      // Heavy Leather War Belt + Rear Leather Pouch
      tracePoly([[-22.5, 8.5], [22.5, 8.5], [20.5, 18.5], [-20.5, 18.5]], "#4a3025", () => {
        g.fillStyle = "#2b1a13"; g.beginPath(); g.rect(8, 8, 16, 12); g.fill();
      }, 2.3);
      tracePoly([[5, 7], [17, 7], [16, 20], [4, 20]], "#784930", () => {
        g.fillStyle = "#a66945"; g.fillRect(5, 7, 12, 4);
      }, 1.9);
      tracePoly([[-6, 10], [2, 10], [2, 17], [-6, 17]], "#b37618", null, 1.7);

      // Heavy Layered Riveted Steel Shoulder Pauldron now on SCREEN-RIGHT (x > 0)
      drawLayeredShape(() => {
        g.moveTo(32, -13); g.quadraticCurveTo(32, -27, 14, -26);
        g.lineTo(11, -13); g.quadraticCurveTo(22, -9, 32, -13); g.closePath();
      }, "#737f91", () => {
        g.fillStyle = "#b5c4db"; g.beginPath(); polyPath([[32, -18], [22, -27], [13, -26], [15, -21], [29, -15]]); g.fill();
        g.fillStyle = "#414857"; g.beginPath(); polyPath([[33, -15], [10, -15], [10, -8], [33, -8]]); g.fill();
      }, 2.4);
      tracePoly([[34, -17], [24, -25], [14, -25], [14, -16], [19, -9], [32, -9]], "#738398", () => {
        g.fillStyle = "#c5cfda"; g.beginPath(); polyPath([[34, -18], [24, -26], [14, -26], [18, -20], [27, -20]]); g.fill();
      }, 2.4);
      tracePoly([[33, -12], [20, -14], [17, -11], [21, -6], [32, -7]], "#465167", null, 1.6);
      for (const x of [30, 23]) {
        drawLayeredShape(() => g.arc(x, -12, 1.8, 0, TAU), "#e7c08b", null, 1.05);
      }
      return;
    }
    if (id === "crossbow") {
      const plate = "#85839a", shadow = "#4c465e", light = "#c5bcc9";
      // Bow tips peeking out symmetrically from chest side
      g.strokeStyle = OUTLINE; g.lineWidth = 5.5; g.lineCap = "round";
      g.beginPath(); g.moveTo(-26, -13); g.lineTo(-18, -3); g.moveTo(26, -13); g.lineTo(18, -3); g.stroke();
      g.strokeStyle = "#d59a55"; g.lineWidth = 2.6; g.stroke();

      // Clawed stone gargoyle arms at sides
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * 17, -12); g.scale(side, 1); g.rotate(swing * side * .46);
        g.save(); g.scale(1, 1.23);
        drawTaperedArm(0, 0, 15, 8, 18, 22, 6, 6, 4.4, plate, shadow, light);
        tracePoly([[12, 11], [22, 13], [24, 22], [18, 25], [13, 21]], shadow, null, 2);
        tracePoly([[15, 21], [19, 21], [19, 29], [15, 32], [15, 26]], light, null, 1.35);
        tracePoly([[20, 21], [24, 20], [24, 26], [20, 30]], light, null, 1.35);
        g.restore();
        tracePoly([[1, -9], [10, -15], [18, -12], [19, -2], [12, 4], [2, 2]], plate, () => {
          g.fillStyle = light; g.beginPath(); polyPath([[1, -9], [10, -15], [18, -12], [14, -9], [8, -10], [4, -6]]); g.fill();
        }, 2.5);
        g.restore();
      }
      // Chiseled stone back armor chassis
      drawLayeredShape(() => {
        g.moveTo(-16, -24); g.lineTo(16, -24); g.lineTo(24, -14);
        g.quadraticCurveTo(25, 2, 15, 22); g.lineTo(-15, 22);
        g.quadraticCurveTo(-25, 2, -24, -14); g.closePath();
      }, plate, () => {
        g.fillStyle = shadow; g.beginPath(); polyPath([[10, -24], [26, -15], [24, 23], [-16, 23], [-17, 15], [8, 9]]); g.fill();
        g.fillStyle = light; g.beginPath(); polyPath([[-16, -25], [12, -25], [14, -20], [-12, -19], [-19, -12], [-23, -13]]); g.fill();
      }, 2.9);
      // Dorsal stone spine plates & crossbow recoil tension winch housing
      tracePoly([[-10, -18], [10, -18], [12, 16], [-12, 16]], shadow, null, 2);
      for (const sy of [-12, -2, 8]) {
        tracePoly([[-6, sy - 3], [6, sy - 3], [4, sy + 4], [-4, sy + 4]], light, null, 1.5);
      }
      drawBearing(0, -1, 5.2, "#a88352", "#3b3545");

      // Folded/vaulted stone gargoyle wings anchored IN FRONT of the back torso
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * 10, -12); g.scale(side, 1); g.rotate(swing * side * .25);
        drawLayeredShape(() => {
          g.moveTo(0, -4); g.lineTo(19, -24); g.lineTo(35, -27);
          g.lineTo(32, -10); g.lineTo(38, -2); g.lineTo(27, -2);
          g.lineTo(23, 7); g.lineTo(12, 5); g.lineTo(5, 11); g.closePath();
        }, plate, () => {
          tracePoly([[9, -8], [26, -22], [33, -25], [29, -9], [16, 0]], shadow, null, 1.1);
          g.strokeStyle = light; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(5, -7); g.lineTo(20, -22); g.lineTo(32, -25); g.stroke();
        }, 2.6);
        drawBearing(3, -1, 4.0, light, shadow);
        g.restore();
      }
      return;
    }
    if (id === "slime") {
      const sq = Math.sin(t * 4.5) * 2.2;
      const bobItem = Math.sin(t * 3.0) * 1.6;
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * 21, -8); g.scale(side, 1);
        g.rotate(-0.16 + Math.sin(t * 4.5) * 0.08 + side * swing * 0.52);
        drawLayeredShape(() => {
          g.moveTo(-2, -6);
          g.bezierCurveTo(13, -5, 23, 6, 18, 18);
          g.bezierCurveTo(14, 25, 4, 22, 2, 13);
          g.quadraticCurveTo(-1, 5, -4, 4); g.closePath();
        }, side < 0 ? "#42c98e" : "#4ee09e", () => {
          g.fillStyle = "#228263"; g.beginPath(); g.rect(-4, 9, 28, 18); g.fill();
          g.fillStyle = "#b8ffe6"; g.beginPath(); g.ellipse(10, 3, 4.0, 1.9, 0.65, 0, TAU); g.fill();
        }, 2.5);
        g.restore();
      }
      drawLayeredShape(() => {
        g.moveTo(-17 - sq * 0.4, -22);
        g.bezierCurveTo(-9, -26, 9, -26, 17 + sq * 0.4, -22);
        g.bezierCurveTo(28 + sq, -10, 32 + sq, 15, 21 + sq * 0.5, 23);
        g.quadraticCurveTo(0, 27.5, -21 - sq * 0.5, 23);
        g.bezierCurveTo(-32 - sq, 15, -28 - sq, -10, -17 - sq * 0.4, -22);
        g.closePath();
      }, "#42c98e", () => {
        g.fillStyle = "#1f8564";
        g.beginPath();
        g.moveTo(8, -26); g.lineTo(36, -26); g.lineTo(36, 30); g.lineTo(-36, 30);
        g.lineTo(-36, 14); g.quadraticCurveTo(-5, 20, 12, 6); g.quadraticCurveTo(18, -8, 8, -26);
        g.closePath(); g.fill();
        g.fillStyle = "rgba(176, 255, 226, 0.32)";
        g.beginPath(); g.ellipse(-2, -3, 17, 15, -0.2, 0, TAU); g.fill();
        // Back of the suspended mini bone-skull on screen-left (no eye sockets)
        g.save();
        g.translate(-6.5, -1.5 + bobItem); g.rotate(-0.28 + Math.sin(t * 2.6) * 0.08);
        drawLayeredShape(() => {
          g.arc(0, -1.5, 6.2, Math.PI * 0.85, Math.PI * 2.15);
          g.lineTo(4.0, 5.2); g.lineTo(-4.0, 5.2); g.closePath();
        }, "#f5eedc", () => {
          g.fillStyle = "#c9bfa8"; g.beginPath(); g.rect(1.5, -8, 6, 14); g.fill();
          g.strokeStyle = "#bfb297"; g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(0, -7); g.lineTo(0, 2); g.stroke();
        }, 1.7);
        g.restore();
        // Faceted Golden Gem on lower-right gel
        g.save();
        g.translate(9.5, 11.5 - bobItem * 0.8); g.rotate(0.35);
        tracePoly([[0, -5.2], [4.2, 0], [0, 5.2], [-4.2, 0]], "#ffd94a", () => {
          g.fillStyle = "#fff8bd"; g.beginPath(); polyPath([[0, -5.2], [0, 0], [-4.2, 0]]); g.fill();
        }, 1.5);
        g.restore();
        g.fillStyle = "rgba(224, 255, 242, 0.72)";
        g.beginPath(); g.arc(-14, -4 + bobItem * 0.5, 2.6, 0, TAU); g.fill();
        g.beginPath(); g.arc(14, 12 - bobItem * 0.6, 2.1, 0, TAU); g.fill();
        g.fillStyle = "rgba(255, 255, 255, 0.65)";
        g.beginPath(); g.ellipse(-11.5, -14.0, 7.2, 3.2, -0.52, 0, TAU); g.fill();
      }, 2.7);
      return;
    }
    if (id === "goblin") {
      // 1. Right pair (throwing daggers) & Left pair (glue bottles) at the sides
      g.save();
      g.translate(14, -7); g.rotate(swing * .35 - (action?.knifeThrow || 0) * .85); g.translate(-14, 7);
      drawTaperedArm(15, -13, 28, -20, 37, -11, 4.6, 3.8, 3.4, "#6fb54e", "#417329", "#a3e67e", 2.1);
      if ((action?.knifeThrow || 0) < .52) tracePoly([[36, -12], [48, -26], [39, -18], [32, -16]], "#dce6f2", null, 2.0);
      drawLayeredShape(() => g.arc(36.5, -11.5, 4.0, 0, TAU), "#7bc257", null, 1.9);
      drawTaperedArm(14, 3, 28, 8, 34, 20, 4.4, 3.6, 3.3, "#65a846", "#3d6b26", "#9be077", 2.1);
      if ((action?.knifeThrow || 0) < .52) tracePoly([[34, 18], [49, 29], [39, 26], [31, 22]], "#dce6f2", null, 1.8);
      drawLayeredShape(() => g.arc(34, 20, 3.8, 0, TAU), "#6fb54e", null, 1.9);
      g.restore();

      g.save();
      g.translate(-15, -7); g.rotate(swing * 1.04); g.translate(15, 7);
      drawTaperedArm(-15, -13, -29, -19, -39, -9, 4.8, 4, 3.6, "#7bc257", "#487d2d", "#b3ed93", 2.1);
      if ((action?.throwing || 0) < .52) drawGlueBottle(-43, -12, -.46);
      drawLayeredShape(() => g.arc(-38.5, -9.5, 4.2, 0, TAU), "#82c760", null, 1.9);
      drawTaperedArm(-14, 3, -28, 7, -34, 18, 4.6, 3.8, 3.4, "#74ba52", "#44752b", "#a8e884", 2.1);
      if ((action?.throwing || 0) < .52) {
        drawLayeredShape(() => g.arc(-37.5, 23.5, 7.2, 0, TAU), "#98ff52", () => {
          g.fillStyle = "#48b02e"; g.beginPath(); g.arc(-35.2, 25.5, 7.2, 0, TAU); g.fill();
          g.fillStyle = "#e6ffba"; g.beginPath(); g.arc(-40.0, 21.0, 2.2, 0, TAU); g.fill();
        }, 2.1);
        tracePoly([[-39.8, 14.0], [-35.2, 14.0], [-34.8, 17.5], [-40.2, 17.5]], "#b87a46", null, 1.6);
      }
      drawLayeredShape(() => g.arc(-33.5, 18.2, 3.8, 0, TAU), "#7bc257", null, 1.9);
      g.restore();

      // 2. Green Goblin shoulders & waist behind the pack
      drawLayeredShape(() => {
        g.moveTo(-16, -22); g.quadraticCurveTo(0, -24.5, 16, -22);
        g.quadraticCurveTo(21, -8, 19, 15); g.quadraticCurveTo(13, 23.5, 0, 24);
        g.quadraticCurveTo(-13, 23.5, -19, 15); g.quadraticCurveTo(-21, -8, -16, -22); g.closePath();
      }, "#7bc257", () => {
        g.fillStyle = "#487d2d"; g.fillRect(6, -24, 16, 50);
      }, 2.6);
      // Harness shoulder straps gripping top shoulders & lower belt
      tracePoly([[-17, -20], [-10, -21], [-8, -10], [-18, -10]], "#734627", null, 1.7);
      tracePoly([[10, -21], [17, -20], [18, -10], [8, -10]], "#734627", null, 1.7);
      tracePoly([[-17, 13], [17, 13], [15, 20], [-15, 20]], "#5c361c", null, 2.0);

      // 3. Bulky Overflowing Gadget Backpack IN THE FOREGROUND!
      // Peeking spinning brass cogwheel on upper-right
      g.save();
      g.translate(22, -23); g.rotate(-t * 0.8);
      drawLayeredShape(() => {
        for (let i = 0; i < 6; i++) {
          const a0 = (i * TAU) / 6;
          const pts = [
            [Math.cos(a0) * 5.5, Math.sin(a0) * 5.5], [Math.cos(a0 + 0.22) * 8.2, Math.sin(a0 + 0.22) * 8.2],
            [Math.cos(a0 + 0.56) * 8.2, Math.sin(a0 + 0.56) * 8.2], [Math.cos(a0 + 0.78) * 5.5, Math.sin(a0 + 0.78) * 5.5]
          ];
          pts.forEach(([px, py], idx) => { if (i === 0 && idx === 0) g.moveTo(px, py); else g.lineTo(px, py); });
        }
        g.closePath();
      }, "#e6ae3e", null, 1.9);
      g.fillStyle = "#4d3117"; g.beginPath(); g.arc(0, 0, 2.5, 0, TAU); g.fill();
      g.restore();
      // Peeking corked green glue-bottle on upper-left
      g.save();
      g.translate(-20, -22); g.rotate(-0.32);
      tracePoly([[-3.5, -5], [3.5, -5], [5.5, 6], [-5.5, 6]], "#96f25c", () => {
        g.fillStyle = "#52b334"; g.beginPath(); g.rect(0, -6, 6, 14); g.fill();
      }, 1.8);
      tracePoly([[-2.2, -9], [2.2, -9], [2.6, -4.5], [-2.6, -4.5]], "#b87a46", null, 1.6);
      g.restore();

      // Main sturdy wooden-leather backpack body
      drawLayeredShape(() => {
        g.moveTo(-23, -17); g.quadraticCurveTo(-21, -24, -10, -21);
        g.lineTo(10, -21); g.quadraticCurveTo(22, -24, 23, -16);
        g.lineTo(25, 10); g.quadraticCurveTo(0, 17, -25, 10); g.closePath();
      }, "#8c5a34", () => {
        g.fillStyle = "#bf885a"; g.fillRect(-24, -24, 48, 7);
        g.fillStyle = "#57341a"; g.fillRect(6, -24, 20, 42);
      }, 2.6);
      // Top flap + leather twin straps + brass buckles + lower spare dagger pouch
      drawLayeredShape(() => {
        g.moveTo(-22, -16); g.lineTo(22, -16); g.lineTo(20, -4);
        g.quadraticCurveTo(0, 0, -20, -4); g.closePath();
      }, "#a66c3f", () => {
        g.fillStyle = "#704220"; g.fillRect(6, -16, 16, 17);
      }, 2.2);
      for (const sx of [-11, 11]) {
        tracePoly([[sx - 2.5, -18], [sx + 2.5, -18], [sx + 2.5, 8], [sx - 2.5, 8]], "#523018", null, 1.6);
        tracePoly([[sx - 3.2, -5], [sx + 3.2, -5], [sx + 3.2, 0], [sx - 3.2, 0]], "#f2c14e", null, 1.4);
      }
      // Center pressure dial gauge + side pouch
      drawBearing(0, -10, 4.0, "#f2c14e", "#57341a");
      tracePoly([[-19, 1], [-8, 1], [-8, 12], [-19, 12]], "#6e4223", null, 1.7);
      return;
    }
    if (id === "bone") {
      const ivory = "#ffe0ad", shade = "#bd8262", light = "#fff6d7";
      const claw = action?.melee || 0;
      const arm = (side, angle) => {
        g.save();
        g.translate(side * 19 + (side > 0 ? -claw * 13 : 0), -15);
        g.scale(side, 1); g.rotate(angle);
        function shaft(ax, ay, bx, by, width) {
          g.save(); g.translate(ax, ay); g.rotate(Math.atan2(by - ay, bx - ax));
          const length = Math.hypot(bx - ax, by - ay);
          drawLayeredShape(() => {
            g.moveTo(0, -width); g.quadraticCurveTo(length * .42, -width * .15, length, -width);
            g.quadraticCurveTo(length + 4, 0, length, width);
            g.quadraticCurveTo(length * .45, width * .23, 0, width); g.quadraticCurveTo(-4, 0, 0, -width); g.closePath();
          }, ivory, () => { g.fillStyle = shade; g.fillRect(-4, 1, length + 8, width); }, 2.1);
          g.restore();
        }
        const joint = (x, y, r) => {
          drawLayeredShape(() => g.arc(x, y, r, 0, TAU), ivory, () => {
            g.fillStyle = shade; g.beginPath(); g.arc(x + 2, y + 2, r * .8, 0, TAU); g.fill();
            g.fillStyle = light; g.beginPath(); g.ellipse(x - 1.4, y - 2, r * .58, r * .27, -.3, 0, TAU); g.fill();
          }, 2.2);
        };
        shaft(1, 0, 16, 7, 3.7); shaft(16, 7, 21, 22, 3.3);
        joint(0, 0, 6.2); joint(16, 7, 4.4); joint(21, 22, 4);
        g.translate(23, 27); g.rotate(.2);
        drawLayeredShape(() => g.ellipse(0, 0, 6, 4, 0, 0, TAU), ivory, null, 2.1);
        for (const [x, ang] of [[-4, .56], [0, .04], [4, -.56]]) {
          g.save(); g.translate(x, 1); g.rotate(ang);
          drawLayeredShape(() => {
            g.moveTo(-2.6, 0); g.quadraticCurveTo(3.7, -1.3, 3.5, 4.3);
            g.quadraticCurveTo(3, 9, -2.8, 11); g.quadraticCurveTo(-.3, 6.5, -2.5, 4.5); g.closePath();
          }, ivory, () => { g.fillStyle = shade; g.fillRect(1, 0, 4, 12); }, 1.7);
          g.restore();
        }
        g.restore();
      };
      arm(-1, -.03 + swing * .5 + claw * .96);
      arm(1, .27 - swing * .36 - claw * 1.14);
      drawLayeredShape(() => g.ellipse(0, -4, 19, 16, 0, 0, TAU), "#231921", null, 2.2);
      const coreY = -4 + Math.sin(t * 6.5) * 1.35;
      drawLayeredShape(() => g.ellipse(0, coreY, 9.5, 7.5, 0, 0, TAU), "#57ead7", () => {
        g.fillStyle = "#bdfff1"; g.beginPath(); g.ellipse(-2, coreY - 2, 5.2, 2.8, 0, 0, TAU); g.fill();
      }, 1.7);
      // Curved rear ribs wrapping into spine
      for (const [y, width] of [[-17, 20], [-8, 19], [1, 16], [9, 13]]) {
        for (const side of [-1, 1]) {
          g.save(); g.scale(side, 1);
          drawLayeredShape(() => {
            g.moveTo(0, y); g.bezierCurveTo(9, y - 5, width - 1, y - 5, width, y + 1);
            g.bezierCurveTo(width + 1, y + 7, width * .57, y + 9, 1, y + 7);
            g.lineTo(1, y + 3); g.bezierCurveTo(width * .6, y + 5, width - 4, y + 2, width - 5, y);
            g.quadraticCurveTo(width - 7, y - 2, 0, y + 1); g.closePath();
          }, ivory, () => {
            g.fillStyle = shade; g.fillRect(0, y + 5, width + 2, 7);
            g.fillStyle = light; g.fillRect(3, y - 4, width - 6, 3);
          }, 1.95);
          g.restore();
        }
      }
      // Twin triangular shoulder blades (scapulae)
      for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1);
        tracePoly([[4, -19], [18, -17], [15, -5], [5, -8]], ivory, () => {
          g.fillStyle = shade; g.fillRect(10, -18, 9, 14);
          g.fillStyle = light; g.fillRect(4, -19, 12, 3);
        }, 1.85);
        g.restore();
      }
      // Stacked vertebral column with dorsal spinous processes down center
      for (const vy of [-20, -13, -6, 1, 8]) {
        tracePoly([[-4.5, vy - 2.5], [4.5, vy - 2.5], [3.2, vy + 3.5], [0, vy + 5.5], [-3.2, vy + 3.5]], ivory, () => {
          g.fillStyle = shade; g.fillRect(0.5, vy - 3, 5, 9);
        }, 1.8);
      }
      // Pelvic sacrum bone
      tracePoly([[-9, 13], [9, 13], [6, 23], [-6, 23]], "#cf9a73", () => {
        g.fillStyle = ivory; g.fillRect(-8, 14, 7, 10);
      }, 2);
      return;
    }
    if (id === "dragon_body") {
      // Heroic Muscular Lion-Body Griffin Torso — Back view
      const fly = action?.flight || 0;
      const flap = Math.sin(t * (4.5 + fly * 8)) * (4 + fly * 22);
      // 1. Longer Muscular Lion/Raptor Forelimbs at sides
      g.save();
      g.translate(-21, -14); g.rotate(.14 + swing * .94);
      drawTaperedArm(0, 0, -12, 13, -10, 31, 6.6, 5.4, 4.4, "#d99642", "#8f5218", "#fad98c", 2.1);
      tracePoly([[-14.5, 27], [-5.5, 27], [-6, 31.5], [-15, 31.5]], "#c98b2c", null, 1.45);
      for (const [cx, cy] of [[-13.5, 31], [-10, 32], [-6.5, 31]]) {
        tracePoly([[cx - 1.5, cy], [cx - 0.3, cy + 6.5], [cx + 1.5, cy]], "#2b2429", null, 1.35);
      }
      g.restore();
      g.save();
      g.translate(21 - (action?.melee || 0) * 16, -14); g.rotate(-.12 + swing * .78);
      drawTaperedArm(0, 0, 12, 13, 10, 31, 6.4, 5.2, 4.3, "#c78b3e", "#87531d", "#f0c271", 2.1);
      tracePoly([[5.5, 27], [14.5, 27], [15, 31.5], [6, 31.5]], "#b87a1f", null, 1.45);
      for (const [cx, cy] of [[6.5, 31], [10, 32], [13.5, 31]]) {
        tracePoly([[cx - 1.5, cy], [cx + 0.3, cy + 6.5], [cx + 1.5, cy]], "#2b2429", null, 1.35);
      }
      g.restore();
      // 2. V-tapered muscular tawny lion back + leather waist strap + shaggy mane cape
      drawLayeredShape(() => {
        g.moveTo(-21, -20); g.quadraticCurveTo(0, -24, 21, -20);
        g.quadraticCurveTo(24, -10, 18, 2); g.quadraticCurveTo(14, 13, 11.5, 22);
        g.quadraticCurveTo(0, 25, -11.5, 22); g.quadraticCurveTo(-14, 13, -18, 2);
        g.quadraticCurveTo(-24, -10, -21, -20); g.closePath();
      }, "#d99642", () => {
        g.fillStyle = "#fad98c"; g.beginPath(); g.ellipse(-8, -10, 7, 5, -0.3, 0, TAU); g.fill();
        g.fillStyle = "#8f5218"; g.fillRect(9, -23, 16, 48);
      }, 2.5);
      tracePoly([[-12.5, 13], [12.5, 13], [11.5, 18], [-11.5, 18]], "#593826", null, 1.7);
      drawLayeredShape(() => {
        g.moveTo(-20, -21); g.quadraticCurveTo(0, -23, 20, -21);
        g.lineTo(18, -9); g.lineTo(9, -5); g.lineTo(0, 1); g.lineTo(-9, -5); g.lineTo(-18, -9); g.closePath();
      }, "#f5ebd6", () => {
        g.fillStyle = "#d9c298"; g.fillRect(4, -22, 16, 23);
      }, 1.9);
      // 3. Grand Multi-tiered Feathered Eagle Wings mounted cleanly on top of back
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        drawGriffinFeatherWing(flap, false, true);
        drawBearing(8, -12, 3.6, "#e6b349", "#593826");
        g.restore();
      }
      return;
    }
    if (id === "gold_body" || id === "gold_dragon_body") {
      const dragon = id === "gold_dragon_body";
      const flight = action?.flight || 0;
      for (const side of [-1, 1]) {
        drawRareArm(-side, dragon, -swing);
      }
      // Armored rear chassis
      tracePoly([[-19, -23], [19, -23], [24, -14], [24, 2], [16, 16], [11, 23], [-11, 23], [-16, 16],
        [-24, 2], [-24, -14]], dragon ? "#752b37" : "#39313b", null, 2.8);
      for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1);
        if (dragon) {
          for (const [x, y] of [[9, -23], [17, -20], [25, -17], [13, -15], [20, -12]]) {
            drawRarePlate([[x - 4, y], [x + 5, y - 4], [x + 10, y - 3], [x + 5, y + 3], [x - 1, y + 4]],
              [[x - 2, y], [x + 5, y - 4], [x + 10, y - 3], [x + 3, y + 1]], null, "#edb85f");
          }
        } else {
          drawRarePlate([[9, -18], [14, -23], [24, -25], [29, -22], [31, -16], [35, -15], [35, -10],
            [31, -4], [19, -2], [15, -7]], [[15, -22], [24, -25], [29, -22], [28, -20], [21, -20], [16, -16]],
            [[31, -15], [35, -15], [35, -10], [31, -4], [19, -2], [19, -6], [29, -9]]);
          drawRarePlate([[16, -17], [23, -18], [28, -16], [32, -16], [37, -19], [36, -13], [32, -10], [20, -9]],
            [[18, -16], [24, -17], [32, -15], [37, -19], [35, -15], [31, -13], [22, -14]], null, "#e5ac52");
          drawRarePlate([[13, 11], [19, 7], [17, 17], [10, 23], [4, 23]], [[13, 11], [19, 7], [16, 12], [9, 19]], null);
        }
        g.restore();
      }
      if (dragon) {
        // Overlapping golden dorsal back armor plates + central sun-spine crest
        for (const [y, w] of [[-18, 13], [-10, 14], [-2, 13], [6, 11], [14, 9]]) {
          drawRarePlate([[-w, y], [0, y - 4], [w, y], [w - 2, y + 5], [0, y + 8], [-w + 2, y + 5]],
            [[-w, y], [0, y - 4], [w, y], [0, y + 1]], [[2, y], [w, y], [w - 2, y + 5], [0, y + 8]], "#a43e42");
          tracePoly([[-3.5, y - 4], [0, y - 8], [3.5, y - 4], [0, y + 2]], RARE_GOLD, () => {
            g.fillStyle = RARE_EDGE; g.fillRect(-3.5, y - 8, 3.5, 10);
          }, 1.5);
        }
        // Massive Solar Wings anchored ON TOP OF the back
        for (const side of [-1, 1]) {
          g.save(); g.scale(side, 1);
          if (flight) { g.translate(19, -8); g.rotate(Math.sin(t * 10.4) * .23 * flight); g.scale(.87 + .13 * Math.cos(t * 10.4) * flight, 1); g.translate(-19, 8); }
          drawSolarWing(t, flight);
          drawBearing(18, -8, 4.5, RARE_GOLD, "#86273d");
          g.restore();
        }
      } else {
        // Solid Sealed Heavy Golden Back Cuirass (no open cavity, gears, or glass tube)
        drawRarePlate(
          [[-16, -21], [0, -23], [16, -21], [19, -4], [15, 16], [10, 22], [-10, 22], [-15, 16], [-19, -4]],
          [[-15, -20], [0, -22], [11, -19], [6, -12], [-13, -12]],
          [[4, -22], [16, -21], [19, -4], [15, 16], [4, 22]]
        );
        // Overlapping curved segmented golden lumbar armor lames across lower back
        for (const [ly, lw] of [[2, 15.5], [9, 14], [15.5, 11.5]]) {
          drawRarePlate(
            [[-lw, ly], [0, ly + 2.5], [lw, ly], [lw - 1.2, ly + 5.5], [0, ly + 7.5], [-lw + 1.2, ly + 5.5]],
            [[-lw + 1, ly + 0.5], [0, ly + 2.8], [lw - 1, ly + 0.5], [0, ly + 4.4]],
            [[2, ly + 1.5], [lw, ly], [lw - 1.2, ly + 5.5], [0, ly + 7.5]],
            "#c78b36"
          );
        }
        // Forged central golden dorsal spine keel
        drawRarePlate(
          [[-3.2, -21], [3.2, -21], [4.0, 20], [0, 22.5], [-4.0, 20]],
          [[-3.0, -20.5], [0.5, -20.5], [0.5, 21.5], [-3.2, 19.5]],
          [[0.8, -21], [3.2, -21], [4.0, 20], [0, 22.5]]
        );
        // Bolted solid convex golden octagonal bulkhead seal on upper-center back
        drawRarePlate(
          [[-11.5, -15], [-6.5, -19], [6.5, -19], [11.5, -15], [12.5, -2], [7.5, 4], [-7.5, 4], [-12.5, -2]],
          [[-11, -14.5], [-6, -18.5], [6, -18.5], [3, -11], [-10, -10]],
          [[4, -18.5], [11.5, -15], [12.5, -2], [7.5, 4], [1, 4]],
          "#e5ac52"
        );
        // Embossed bronze-gold center armor boss & 4 corner rivets
        drawBearing(0, -7.5, 5.2, "#ffedb0", "#925223");
        for (const [rx, ry] of [[-8.2, -14.2], [8.2, -14.2], [-8.5, -0.5], [8.5, -0.5]]) {
          g.fillStyle = "#573619"; g.strokeStyle = OUTLINE; g.lineWidth = 1.1;
          g.beginPath(); g.arc(rx, ry, 1.5, 0, TAU); g.fill(); g.stroke();
        }
      }
    }
  }

  function drawBodySide(...args) { return withRoyalPartPaint(args[0], drawBodySideBase, args); }
  function drawBodySideBase(id, t, swing, action = null, sideDir = 1, hipOverlay = null) {
    const d = sideDir < 0 ? -1 : 1;
    const ws = action?.walkSwing || 0;
    // Asymmetric torsos: true left vs right side rendering (never naive horizontal flip)
    if (id === "ogre") {
      const follow = clamp((action?.melee || 0) * 1.35, 0, 1);
      const drawOgreArm = (isFar, hasPauldron, isHeavyAxe) => {
        g.save();
        const shoulderX = isFar ? d * 10 : -d * 3;
        const swingMul = isHeavyAxe ? 1.25 : 0.95;
        const rot = d * (-0.28 - swing * swingMul + (isFar ? -0.15 + ws * 0.22 : 0.08 - ws * 0.24));
        g.translate(shoulderX + d * follow * (isHeavyAxe ? 14 : 9), -13 + follow * 3);
        g.rotate(rot);
        const fill = isFar ? "#b85c40" : "#d97455";
        const shade = isFar ? "#7a311d" : "#964129";
        const hi = isFar ? "#de8d73" : "#f5a489";
        drawTaperedArm(0, 0, d * 10, 11, d * 14, 24, 8.2, 6.8, 5.8, fill, shade, hi, 2.3);
        tracePoly([[d * 7, 13], [d * 17, 13], [d * 17, 21], [d * 7, 21]], "#54382b", null, 1.8);
        tracePoly([[d * 7, 12], [d * 17, 12], [d * 17, 17], [d * 7, 17]], "#738398", null, 1.6);
        drawForgedAxe(d * 14, 24, d, isHeavyAxe ? 0.94 : 0.72, d * follow * 0.95);
        drawLayeredShape(() => g.arc(d * 14, 24, 6.0, 0, TAU), fill, () => {
          g.fillStyle = shade; g.beginPath(); g.arc(d * 12.5, 25.5, 5.0, 0, TAU); g.fill();
        }, 2.2);
        if (hasPauldron && !isFar) {
          drawLayeredShape(() => {
            g.moveTo(-12 * d, -9);
            g.quadraticCurveTo(-8 * d, -22, 9 * d, -21);
            g.lineTo(12 * d, -9);
            g.quadraticCurveTo(0, -5, -12 * d, -9);
            g.closePath();
          }, "#738398", () => {
            g.fillStyle = "#c5cfda";
            g.beginPath(); polyPath([[-11 * d, -14], [-3 * d, -22], [9 * d, -21], [6 * d, -16], [-9 * d, -11]]); g.fill();
            g.fillStyle = "#465167";
            g.beginPath(); polyPath([[-13 * d, -11], [13 * d, -11], [13 * d, -5], [-13 * d, -5]]); g.fill();
          }, 2.3);
          for (const rx of [-5 * d, 3 * d]) {
            g.fillStyle = "#e3ecf7"; g.strokeStyle = OUTLINE; g.lineWidth = 1.1;
            g.beginPath(); g.arc(rx, -13, 1.7, 0, TAU); g.fill(); g.stroke();
          }
        }
        g.restore();
      };
      // 1. Far arm (d===1: heavy war-axe far side; d===-1: hand-axe + pauldron edge far side)
      if (d > 0) {
        drawOgreArm(true, false, true);
      } else {
        tracePoly([[-2 * d, -25], [14 * d, -25], [16 * d, -15], [-2 * d, -15]], "#5c687a", null, 2.1);
        drawOgreArm(true, false, false);
      }
      // 2. Side-profile Barrel Torso (broad chest forward toward d, curved back at -d)
      drawLayeredShape(() => {
        g.moveTo(-14 * d, -23);
        g.quadraticCurveTo(2 * d, -25, 16 * d, -21);
        g.quadraticCurveTo(24 * d, -11, 22 * d, 3);
        g.quadraticCurveTo(19 * d, 16, 15 * d, 23.5);
        g.quadraticCurveTo(0, 26, -15 * d, 23.5);
        g.quadraticCurveTo(-22 * d, 12, -21 * d, -3);
        g.quadraticCurveTo(-21 * d, -16, -14 * d, -23);
        g.closePath();
      }, "#d97455", () => {
        g.fillStyle = "#f5a489";
        g.beginPath(); g.ellipse(9 * d, -12, 8.5, 7, d * 0.15, 0, TAU); g.fill();
        g.fillStyle = "#99422a";
        g.beginPath(); polyPath([[-22 * d, -25], [-4 * d, -25], [-4 * d, 27], [-22 * d, 27]]); g.fill();
        g.beginPath(); polyPath([[-22 * d, 15], [24 * d, 15], [24 * d, 28], [-22 * d, 28]]); g.fill();
      }, 2.7);
      // Baldric strap across chest/side (direction matches character's left-shoulder-to-right-hip strap)
      if (d > 0) {
        tracePoly([[-14, -22], [-6, -22], [19, 10], [16, 17], [-17, -14]], "#523529", null, 2.0);
        for (const [sx, sy] of [[-6, -13], [3, -4], [11, 4]]) {
          g.fillStyle = "#e8b44c"; g.strokeStyle = OUTLINE; g.lineWidth = 1.1;
          g.beginPath(); g.arc(sx, sy, 1.7, 0, TAU); g.fill(); g.stroke();
        }
      } else {
        tracePoly([[14, -22], [6, -22], [-18, 10], [-15, 17], [17, -14]], "#523529", null, 2.0);
        for (const [sx, sy] of [[6, -13], [-3, -4], [-10, 4]]) {
          g.fillStyle = "#e8b44c"; g.strokeStyle = OUTLINE; g.lineWidth = 1.1;
          g.beginPath(); g.arc(sx, sy, 1.7, 0, TAU); g.fill(); g.stroke();
        }
      }
      // Heavy Leather War Belt + Forward Gold Buckle
      tracePoly([[-18 * d, 8.5], [19 * d, 8.5], [17 * d, 18.5], [-17 * d, 18.5]], "#4a3025", () => {
        g.fillStyle = "#2b1a13"; g.fillRect(d > 0 ? -19 : 4, 8, 15, 12);
      }, 2.3);
      tracePoly([[8 * d, 6.5], [17 * d, 6.5], [16 * d, 20], [8 * d, 20]], "#f2c14e", () => {
        g.fillStyle = "#fff4b3"; g.fillRect(d > 0 ? 8 : -17, 6.5, 9, 3);
      }, 2.1);
      if (hipOverlay) hipOverlay();
      // 3. Near arm (d===1: steel pauldron + hand axe; d===-1: bare muscular shoulder + massive war-axe)
      if (d > 0) {
        drawOgreArm(false, true, false);
      } else {
        drawOgreArm(false, false, true);
      }
      return;
    }
    if (id === "maiden") {
      const steel = "#718496", edge = "#aebec8", dark = "#344251";
      const drawMaidenArm = (isFar, isChainArm) => {
        g.save();
        g.translate(isFar ? d * 10 : -d * 2, -50);
        g.rotate(d * ((isChainArm ? -swing * .78 : swing * .34) + (isFar ? ws * 0.20 : -ws * 0.20)));
        const fill = isFar ? "#506070" : steel;
        drawTaperedArm(0, 0, d * 11, 21, d * 12, 47, 7.5, 6.2, 4.8, fill, dark, edge, 2.4);
        drawBearing(d * 11, 21, 5.0, "#8798a5", "#465463");
        if (!isFar) {
          tracePoly([[-9 * d, -11], [8 * d, -14], [15 * d, -7], [14 * d, 2], [6 * d, 9], [-7 * d, 5]], steel, () => {
            g.fillStyle = edge; g.beginPath(); polyPath([[-9 * d, -11], [8 * d, -14], [14 * d, -8], [6 * d, -8], [-2 * d, -5]]); g.fill();
          }, 2.6);
        }
        tracePoly([[d * 7, 35], [d * 17, 35], [d * 18, 49], [d * 14, 53], [d * 8, 49]], dark, null, 2);
        if (!isChainArm) {
          for (const ox of [8, 13, 17]) {
            tracePoly([[d * ox, 47], [d * (ox + 3.5), 46], [d * (ox + 4.5), 54], [d * (ox + 1), 58], [d * ox, 54]], edge, null, 1.4);
          }
        } else {
          for (let i = 0; i < 4; i++) {
            drawLayeredShape(() => g.ellipse(d * (12 + i), 50 + i * 4, 2.6, 3.7, d * .16, 0, TAU), edge, null, 1.4);
          }
          drawMaidenChainHook(d * 15, 65, d, steel, edge, dark);
        }
        g.restore();
      };
      // 1. Far arm (d===1: claw arm; d===-1: chain arm)
      drawMaidenArm(true, d < 0);
      // 2. Side-profile Iron Maiden Coffin Chassis (y: -74..24, x: -22..22)
      const frame = [[-19 * d, -66], [-11 * d, -74], [13 * d, -74], [21 * d, -65], [23 * d, -42],
        [22 * d, 3], [17 * d, 19], [10 * d, 24], [-12 * d, 24], [-19 * d, 19], [-22 * d, 3], [-23 * d, -42]];
      tracePoly(frame, "#5c6f82", () => {
        g.fillStyle = dark; g.beginPath(); polyPath([[-24 * d, -75], [-3 * d, -75], [-3 * d, 26], [-24 * d, 26]]); g.fill();
        g.fillStyle = edge; g.beginPath(); polyPath([[8 * d, -74], [22 * d, -65], [22 * d, -42], [17 * d, -42], [17 * d, -62], [6 * d, -68]]); g.fill();
      }, 3);
      // Forward door leaf seam & slatted visor window
      const open = action?.open || 0;
      tracePoly([[4 * d, -60], [20 * d, -60], [22 * d, -34], [21 * d, 4], [16 * d, 16], [4 * d, 18]],
        open > 0.2 ? "#455363" : "#66798d", null, 2.2);
      tracePoly([[8 * d, -48], [18 * d, -48], [18 * d, -35], [8 * d, -35]], "#25222d", null, 1.5);
      for (const vx of [11, 15]) {
        tracePoly([[d * (vx - 1), -48], [d * (vx + 1), -48], [d * (vx + 1), -35], [d * (vx - 1), -35]], edge, null, 0.8);
      }
      // Horizontal reinforcement bands across side + rivets
      for (const [by, bw] of [[-53, 21], [-22, 22], [10, 19]]) {
        tracePoly([[-bw * d, by - 3.5], [bw * d, by - 3.5], [bw * d, by + 3.5], [-bw * d, by + 3.5]], steel, () => {
          g.fillStyle = dark; g.fillRect(d > 0 ? -bw : 2, by - 3.5, bw - 2, 7);
        }, 1.7);
        drawBearing(17 * d, by, 2.2, edge, dark);
        drawBearing(-14 * d, by, 1.8, edge, dark);
      }
      // Front brass latch
      tracePoly([[17 * d, -31], [23 * d, -31], [23 * d, -21], [17 * d, -21]], "#b79061", null, 1.9);
      if (hipOverlay) hipOverlay();
      // 3. Near arm (d===1: chain arm; d===-1: claw arm)
      drawMaidenArm(false, d > 0);
      return;
    }
    if (id === "goblin") {
      const throwF = action?.throwing || 0;
      const knifeF = action?.knifeThrow || 0;
      const drawGoblinPair = (isFar, isDaggerSide) => {
        g.save();
        const rot = ((isDaggerSide ? (-swing * .35 + knifeF * .85) : (-swing * 1.04)) + (isFar ? ws * 0.22 : -ws * 0.22)) * d;
        g.translate(isFar ? d * 6 : -d * 2, -7);
        g.rotate(rot);
        g.translate(isFar ? -d * 6 : d * 2, 7);
        const main = isFar ? "#55943a" : "#7bc257";
        const dark = isFar ? "#31591f" : "#487d2d";
        const hi = isFar ? "#85c762" : "#b3ed93";
        // Upper arm
        const ux = isFar ? d * 24 : d * 21, uy = -12;
        drawTaperedArm(d * 3, -13, d * 14, -18, ux, uy, 4.6, 3.8, 3.4, main, dark, hi, 2.0);
        if (isDaggerSide) {
          if (knifeF < .52) {
            tracePoly([[ux, uy - 1], [ux + d * 13, uy - 14], [ux + d * 4, uy - 6], [ux - d * 3, uy - 4]], "#dce6f2", null, 1.8);
          }
        } else if (throwF < .52) {
          drawGlueBottle(ux + d * 4, uy - 3, d * .46);
        }
        drawLayeredShape(() => g.arc(ux, uy, 4.0, 0, TAU), main, null, 1.9);
        // Lower arm
        const lx = isFar ? d * 21 : d * 18, ly = 16;
        drawTaperedArm(d * 2, 3, d * 14, 7, lx, ly, 4.4, 3.6, 3.3, main, dark, hi, 2.0);
        if (isDaggerSide) {
          if (knifeF < .52) {
            tracePoly([[lx, ly - 2], [lx + d * 14, ly + 9], [lx + d * 5, ly + 6], [lx - d * 3, ly + 2]], "#dce6f2", null, 1.8);
          }
        } else if (throwF < .52) {
          drawLayeredShape(() => g.arc(lx + d * 4, ly + 5, 6.8, 0, TAU), "#98ff52", () => {
            g.fillStyle = "#48b02e"; g.beginPath(); g.arc(lx + d * 5.5, ly + 7, 6.5, 0, TAU); g.fill();
            g.fillStyle = "#e6ffba"; g.beginPath(); g.arc(lx + d * 2, ly + 3, 2.0, 0, TAU); g.fill();
          }, 2.0);
          tracePoly([[lx + d * 2, ly - 4], [lx + d * 6, ly - 4], [lx + d * 6.5, ly - 0.5], [lx + d * 1.5, ly - 0.5]], "#b87a46", null, 1.5);
        }
        drawLayeredShape(() => g.arc(lx, ly, 3.8, 0, TAU), main, null, 1.9);
        g.restore();
      };
      // 1. Far backpack gadget peeking above pack + far goblin arms
      if (d > 0) {
        g.save(); g.translate(-15, -24); g.rotate(0.28);
        tracePoly([[-3.5, -5], [3.5, -5], [5.5, 6], [-5.5, 6]], "#96f25c", null, 1.7);
        tracePoly([[-2.2, -9], [2.2, -9], [2.6, -4.5], [-2.6, -4.5]], "#b87a46", null, 1.5);
        g.restore();
        drawGoblinPair(true, false);
      } else {
        g.save(); g.translate(15, -24); g.rotate(t * 0.8);
        drawLayeredShape(() => {
          for (let i = 0; i < 6; i++) {
            const a0 = (i * TAU) / 6;
            const pts = [
              [Math.cos(a0) * 5, Math.sin(a0) * 5],
              [Math.cos(a0 + 0.22) * 7.6, Math.sin(a0 + 0.22) * 7.6],
              [Math.cos(a0 + 0.56) * 7.6, Math.sin(a0 + 0.56) * 7.6],
              [Math.cos(a0 + 0.78) * 5, Math.sin(a0 + 0.78) * 5]
            ];
            pts.forEach(([px, py], idx) => { if (i === 0 && idx === 0) g.moveTo(px, py); else g.lineTo(px, py); });
          }
          g.closePath();
        }, "#e6ae3e", null, 1.8);
        g.restore();
        drawGoblinPair(true, true);
      }
      // 2. Bulky Wooden-Leather Backpack mounted at rear (-d)
      drawLayeredShape(() => {
        g.moveTo(-27 * d, -16); g.quadraticCurveTo(-25 * d, -25, -8 * d, -22);
        g.lineTo(-4 * d, 10); g.lineTo(-25 * d, 12); g.closePath();
      }, "#8c5a34", () => {
        g.fillStyle = "#bf885a"; g.fillRect(d > 0 ? -27 : 6, -24, 21, 5.5);
        g.fillStyle = "#57341a"; g.fillRect(d > 0 ? -28 : 16, -20, 12, 32);
      }, 2.4);
      // 3. Agile Hunched Goblin Torso leaning toward d
      drawLayeredShape(() => {
        g.moveTo(-10 * d, -22);
        g.quadraticCurveTo(4 * d, -24.5, 14 * d, -20);
        g.quadraticCurveTo(17 * d, -6, 15 * d, 15);
        g.quadraticCurveTo(10 * d, 23.5, 0, 24);
        g.quadraticCurveTo(-11 * d, 23, -13 * d, 13);
        g.quadraticCurveTo(-15 * d, -8, -10 * d, -22);
        g.closePath();
      }, "#7bc257", () => {
        g.fillStyle = "#b3ed93"; g.beginPath(); g.ellipse(6 * d, -12, 6, 5.5, d * 0.2, 0, TAU); g.fill();
        g.fillStyle = "#487d2d"; g.fillRect(d > 0 ? -15 : 2, -24, 13, 50);
      }, 2.5);
      // Harness + belt + side pouch
      tracePoly([[-11 * d, -15], [13 * d, 10], [11 * d, 15], [-13 * d, -9]], "#734627", null, 1.8);
      tracePoly([[-13 * d, 10], [15 * d, 10], [13 * d, 18.5], [-12 * d, 18.5]], "#5c361c", null, 2.0);
      tracePoly([[-6 * d, 9], [4 * d, 9], [3 * d, 19], [-5 * d, 19]], "#a66939", null, 1.8);
      if (hipOverlay) hipOverlay();
      // 4. Near side backpack gadget + near goblin arms
      if (d > 0) {
        g.save(); g.translate(-17, -11); g.rotate(t * 0.8);
        drawLayeredShape(() => {
          for (let i = 0; i < 6; i++) {
            const a0 = (i * TAU) / 6;
            const pts = [
              [Math.cos(a0) * 5.2, Math.sin(a0) * 5.2],
              [Math.cos(a0 + 0.22) * 8.0, Math.sin(a0 + 0.22) * 8.0],
              [Math.cos(a0 + 0.56) * 8.0, Math.sin(a0 + 0.56) * 8.0],
              [Math.cos(a0 + 0.78) * 5.2, Math.sin(a0 + 0.78) * 5.2]
            ];
            pts.forEach(([px, py], idx) => { if (i === 0 && idx === 0) g.moveTo(px, py); else g.lineTo(px, py); });
          }
          g.closePath();
        }, "#e6ae3e", null, 1.9);
        g.fillStyle = "#4d3117"; g.beginPath(); g.arc(0, 0, 2.4, 0, TAU); g.fill();
        g.restore();
        drawGoblinPair(false, true);
      } else {
        g.save(); g.translate(17, -10); g.rotate(-0.22);
        tracePoly([[-3.8, -5.5], [3.8, -5.5], [6, 7], [-6, 7]], "#96f25c", () => {
          g.fillStyle = "#52b334"; g.fillRect(-6, -6, 6, 15);
        }, 1.8);
        tracePoly([[-2.4, -9.5], [2.4, -9.5], [2.8, -4.5], [-2.8, -4.5]], "#b87a46", null, 1.6);
        g.restore();
        drawGoblinPair(false, false);
      }
      return;
    }

    // Symmetric bodies: draw facing +X inside sideDir transform
    g.save();
    if (d < 0) g.scale(-1, 1);
    const drawSideHip = () => {
      if (!hipOverlay) return;
      g.save();
      if (d < 0) g.scale(-1, 1);
      hipOverlay();
      g.restore();
    };
    if (id === "royal_body") {
      drawRoyalTorso(t, swing, action);
      drawSideHip();
      g.restore();
      return;
    }
    if (id === "crossbow") {
      const plate = "#85839a", shadow = "#4c465e", light = "#c5bcc9";
      const shot = action?.shot || 0, reload = action?.reload || 0;
      // Far stone wing peeking behind
      drawLayeredShape(() => {
        g.moveTo(-6, -18); g.lineTo(-28, -37); g.lineTo(-34, -22); g.lineTo(-22, -6); g.lineTo(-8, -6); g.closePath();
      }, shadow, null, 2.2);
      // Far arm reaching down slightly forward of chest so twin stone blades peek cleanly below crossbow
      g.save();
      g.translate(10, -11);
      g.rotate(ws * 0.24);
      drawTaperedArm(0, 0, 4, 14, 6, 28, 5.2, 4.6, 3.8, shadow, "#322d40", plate, 2.0);
      tracePoly([[2.5, 28], [6.5, 28], [6.5, 35.5], [2.5, 38.5], [2.5, 33]], plate, null, 1.35);
      tracePoly([[7.2, 27.5], [11, 27], [11, 33], [7.2, 36.5]], plate, null, 1.35);
      g.restore();
      // Side-profile armored stone gargoyle torso
      drawLayeredShape(() => {
        g.moveTo(-14, -24); g.lineTo(14, -24); g.lineTo(20, -14);
        g.quadraticCurveTo(21, 3, 13, 22); g.lineTo(-13, 22);
        g.quadraticCurveTo(-22, 6, -19, -13); g.closePath();
      }, plate, () => {
        g.fillStyle = shadow; g.beginPath(); polyPath([[-22, -24], [-4, -24], [-4, 24], [-22, 24]]); g.fill();
        g.fillStyle = light; g.beginPath(); polyPath([[-10, -25], [13, -25], [19, -15], [6, -15], [-8, -19]]); g.fill();
      }, 2.8);
      // Forward-mounted repeating rail crossbow protruding +X
      g.save(); g.translate(6, 0);
      g.rotate(action?.aim ?? (swing * .22 + reload * .26));
      g.translate(6 - shot * 8, reload * 5);
      g.strokeStyle = OUTLINE; g.lineWidth = 5.5; g.lineCap = "round";
      g.beginPath(); g.moveTo(14, -15); g.quadraticCurveTo(27, -1, 14, 14); g.stroke();
      g.strokeStyle = "#d59a55"; g.lineWidth = 2.8; g.stroke();
      tracePoly([[-6, -4], [29, -5], [34, 0], [28, 6], [-6, 5]], "#5b493d", null, 2);
      tracePoly([[2, -3], [32, -3], [32, 3], [2, 3]], "#899398", null, 1.25);
      if (shot < .34) tracePoly([[29, -4], [41, 0], [29, 4]], "#ffd27c", null, 1.3);
      if (shot > .5) tracePoly([[34, -1], [42, -8], [45, -4], [59, -1], [47, 3], [40, 8]], "#d3eaff", null, 1.35);
      g.restore();
      // Near swept-back stone wing + near arm & bold front-matched stone claws
      drawLayeredShape(() => {
        g.moveTo(-4, -15); g.lineTo(-24, -34); g.lineTo(-33, -17);
        g.lineTo(-27, -6); g.lineTo(-17, -1); g.lineTo(-8, -2); g.closePath();
      }, plate, () => {
        tracePoly([[-8, -12], [-22, -29], [-28, -17], [-14, -5]], shadow, null, 1.1);
        g.strokeStyle = light; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(-9, -16); g.lineTo(-23, -31); g.stroke();
      }, 2.4);
      drawSideHip();
      g.save();
      g.translate(-6, -12);
      g.rotate(0.06 - swing * 0.55 - ws * 0.24);
      drawTaperedArm(0, 0, -4, 12, -1, 25, 6.4, 5.4, 4.6, plate, shadow, light, 2.3);
      tracePoly([[-5.5, 21], [4.5, 21], [4, 26], [-5, 26]], shadow, null, 1.6);
      tracePoly([[-4.5, 25.5], [-0.5, 25.5], [-0.5, 34], [-4.5, 37], [-4.5, 31]], light, null, 1.45);
      tracePoly([[0.5, 25], [4.5, 24.5], [4.5, 31.5], [0.5, 35]], light, null, 1.45);
      g.restore();
      tracePoly([[-13, -16], [-3, -20], [6, -14], [4, -5], [-5, -1], [-13, -6]], plate, () => {
        g.fillStyle = light; g.beginPath(); polyPath([[-13, -16], [-3, -20], [5, -15], [-3, -13]]); g.fill();
      }, 2.3);
    } else if (id === "slime") {
      const sq = Math.sin(t * 4.5) * 2.0;
      const bobItem = Math.sin(t * 3.0) * 1.5;
      // Far teardrop pseudopod reaching forward (+X)
      g.save();
      g.translate(13, -8); g.rotate(-0.18 - swing * 0.45 + ws * 0.20);
      drawLayeredShape(() => {
        g.moveTo(-2, -6); g.bezierCurveTo(10, -5, 19, 5, 15, 16);
        g.bezierCurveTo(12, 22, 3, 20, 1, 12); g.closePath();
      }, "#2b9e70", null, 2.3);
      g.restore();
      // Plump side-profile emerald jelly torso
      drawLayeredShape(() => {
        g.moveTo(-14 - sq * 0.3, -22);
        g.bezierCurveTo(-6, -26, 8, -26, 15 + sq * 0.3, -21);
        g.bezierCurveTo(25 + sq, -9, 27 + sq, 15, 17 + sq * 0.4, 23);
        g.quadraticCurveTo(0, 27.5, -18 - sq * 0.4, 23);
        g.bezierCurveTo(-26 - sq, 15, -24 - sq, -10, -14 - sq * 0.3, -22);
        g.closePath();
      }, "#42c98e", () => {
        g.fillStyle = "#1f8564";
        g.beginPath(); polyPath([[-28, -26], [-8, -26], [-8, 29], [-28, 29]]); g.fill();
        g.beginPath(); polyPath([[-28, 12], [30, 12], [30, 29], [-28, 29]]); g.fill();
        g.fillStyle = "rgba(176, 255, 226, 0.34)";
        g.beginPath(); g.ellipse(2, -3, 14, 14, 0.2, 0, TAU); g.fill();
        // Suspended mini skull & gem inside gel
        g.save(); g.translate(5, -2 + bobItem); g.rotate(0.25);
        drawLayeredShape(() => {
          g.arc(0, -1.5, 5.5, Math.PI * 0.85, Math.PI * 2.15);
          g.lineTo(3.5, 4.8); g.lineTo(-3.5, 4.8); g.closePath();
        }, "#f5eedc", null, 1.6);
        g.fillStyle = "#1f3d32"; g.beginPath(); g.arc(2.0, -1.2, 1.4, 0, TAU); g.fill();
        g.restore();
        g.save(); g.translate(-7, 11 - bobItem * 0.7); g.rotate(-0.3);
        tracePoly([[0, -4.8], [3.8, 0], [0, 4.8], [-3.8, 0]], "#ffd94a", null, 1.4);
        g.restore();
        g.fillStyle = "rgba(255, 255, 255, 0.65)";
        g.beginPath(); g.ellipse(8.5, -14, 6.2, 2.8, 0.45, 0, TAU); g.fill();
        g.beginPath(); g.arc(14.5, -8, 1.7, 0, TAU); g.fill();
      }, 2.7);
      drawSideHip();
      // Near teardrop pseudopod reaching +X
      g.save();
      g.translate(-2, -7); g.rotate(-0.15 + swing * 0.65 - ws * 0.22);
      drawLayeredShape(() => {
        g.moveTo(-2, -6); g.bezierCurveTo(13, -5, 23, 6, 18, 18);
        g.bezierCurveTo(14, 25, 4, 22, 2, 13); g.quadraticCurveTo(-1, 5, -4, 4); g.closePath();
      }, "#4ee09e", () => {
        g.fillStyle = "#228263"; g.fillRect(-4, 9, 28, 18);
        g.fillStyle = "#c9ffeb"; g.beginPath(); g.ellipse(10, 3, 4.4, 2.0, 0.65, 0, TAU); g.fill();
      }, 2.5);
      g.restore();
    } else if (id === "bone") {
      const ivory = "#ffe0ad", shade = "#bd8262", light = "#fff6d7";
      const claw = action?.melee || 0;
      const boneArm = (isFar, angle) => {
        g.save();
        g.translate((isFar ? 9 : -5) + (isFar ? claw * 9 : 0), -14);
        g.rotate(angle);
        const col = isFar ? "#cfab7e" : ivory;
        const sh = isFar ? "#8c5c42" : shade;
        const sideShaft = (ax, ay, bx, by, width) => {
          g.save();
          g.translate(ax, ay);
          g.rotate(Math.atan2(by - ay, bx - ax));
          const len = Math.hypot(bx - ax, by - ay);
          drawLayeredShape(() => {
            g.moveTo(0, -width);
            g.quadraticCurveTo(len * .42, -width * .18, len, -width);
            g.quadraticCurveTo(len + 3.5, 0, len, width);
            g.quadraticCurveTo(len * .45, width * .24, 0, width);
            g.quadraticCurveTo(-3.5, 0, 0, -width);
            g.closePath();
          }, col, () => {
            g.fillStyle = sh; g.fillRect(-3.5, 1, len + 7, width);
          }, 2.0);
          g.restore();
        };
        const ex = isFar ? 4 : -3, ey = 13, wx = isFar ? 8 : 2, wy = 26;
        sideShaft(0, 0, ex, ey, 3.5);
        sideShaft(ex, ey, wx, wy, 3.1);
        drawLayeredShape(() => g.arc(0, 0, 5.4, 0, TAU), col, null, 2.0);
        drawLayeredShape(() => g.arc(ex, ey, 4.0, 0, TAU), col, null, 1.9);
        drawLayeredShape(() => g.arc(wx, wy, 3.6, 0, TAU), col, null, 1.8);
        g.translate(wx + 1, wy + 4);
        g.rotate(0.08);
        drawLayeredShape(() => g.ellipse(0, 0, 5.2, 3.6, 0, 0, TAU), col, null, 2.0);
        for (const [cx, cang] of [[-3.6, 0.34], [0, 0.04], [3.6, -0.34]]) {
          g.save();
          g.translate(cx, 1);
          g.rotate(cang);
          drawLayeredShape(() => {
            g.moveTo(-2.4, 0);
            g.quadraticCurveTo(3.4, -1.2, 3.2, 4.0);
            g.quadraticCurveTo(2.7, 8.5, -2.5, 10.2);
            g.quadraticCurveTo(-0.3, 6.0, -2.2, 4.2);
            g.closePath();
          }, col, () => {
            g.fillStyle = sh; g.fillRect(0.8, 0, 3.6, 11);
          }, 1.65);
          g.restore();
        }
        g.restore();
      };
      boneArm(true, -0.14 + swing * 0.36 + claw * 0.95 + ws * 0.26);
      // Dark ribcage core + glowing cyan spirit heart
      drawLayeredShape(() => g.ellipse(1, -4, 14, 16, 0, 0, TAU), "#231921", null, 2.2);
      const coreY = -4 + Math.sin(t * 6.5) * 1.35;
      drawLayeredShape(() => g.ellipse(4, coreY, 7.5, 7.5, 0, 0, TAU), "#57ead7", () => {
        g.fillStyle = "#bdfff1"; g.beginPath(); g.ellipse(5, coreY - 2, 4, 2.8, 0, 0, TAU); g.fill();
      }, 1.7);
      // Curved ribs wrapping from dorsal spine (-X) around to front sternum (+X)
      for (const [y, fw] of [[-17, 15], [-8, 16], [1, 14], [9, 11]]) {
        drawLayeredShape(() => {
          g.moveTo(-13, y); g.quadraticCurveTo(2, y - 5, fw, y + 1);
          g.quadraticCurveTo(fw + 2, y + 6, fw - 3, y + 7);
          g.quadraticCurveTo(2, y + 3, -12, y + 6); g.closePath();
        }, ivory, () => {
          g.fillStyle = shade; g.fillRect(-14, y + 3, fw + 16, 5);
          g.fillStyle = light; g.fillRect(-6, y - 4, fw, 2.5);
        }, 1.85);
      }
      // Dorsal spine column along back (-X) + sternum front edge (+X)
      tracePoly([[-16, -18], [-9, -18], [-10, 15], [-16, 15]], ivory, () => {
        g.fillStyle = shade; g.fillRect(-16, -18, 4, 34);
      }, 2.0);
      tracePoly([[11, -15], [16, -15], [14, 13], [9, 13]], ivory, null, 1.7);
      tracePoly([[-8, 13], [8, 13], [9, 23], [-7, 23]], "#cf9a73", () => {
        g.fillStyle = ivory; g.fillRect(0, 14, 8, 9);
      }, 2);
      drawSideHip();
      boneArm(false, 0.08 - swing * 0.5 - claw * 0.88 - ws * 0.26);
    } else if (id === "dragon_body") {
      // Heroic Muscular Lion-Body Griffin Torso — Side profile facing +X
      const fly = action?.flight || 0;
      const flap = Math.sin(t * (4.5 + fly * 8)) * (4 + fly * 20);
      // 1. Far grand feathered wing sweeping back (-X)
      g.save(); g.scale(-1, 1); g.translate(2, -1);
      drawGriffinFeatherWing(flap * 0.85, true, false);
      g.restore();
      // 2. Far longer muscular lion/raptor arm reaching forward (+X)
      g.save();
      g.translate(11 + (action?.melee || 0) * 14, -14); g.rotate(-0.18 - swing * .75 + ws * 0.24);
      drawTaperedArm(0, 0, 7, 13, 11, 30, 6.0, 4.8, 3.9, "#c78b3e", "#87531d", "#f0c271", 2.0);
      tracePoly([[7, 26], [15, 26], [15, 30.5], [7, 30.5]], "#b87a1f", null, 1.35);
      for (const cx of [8.5, 11.5, 14]) tracePoly([[cx - 1.4, 30], [cx + 0.8, 36.5], [cx + 1.8, 30]], "#2b2429", null, 1.35);
      g.restore();
      // 3. Heroic side-profile lion torso (broad chest -> tucked athletic waist)
      drawLayeredShape(() => {
        g.moveTo(-14, -21); g.quadraticCurveTo(3, -24, 17, -20);
        g.quadraticCurveTo(23, -10, 19, 1); g.quadraticCurveTo(15, 13, 10, 22);
        g.quadraticCurveTo(0, 25, -11, 22); g.quadraticCurveTo(-16, 12, -16, -2);
        g.quadraticCurveTo(-17, -14, -14, -21); g.closePath();
      }, "#d99642", () => {
        g.fillStyle = "#fad98c"; g.beginPath(); g.ellipse(8, -10, 7, 5, 0.2, 0, TAU); g.fill();
        g.fillStyle = "#8f5218"; g.fillRect(-19, -23, 15, 48);
      }, 2.5);
      // Lean waist belt
      tracePoly([[-12, 13], [12, 13], [11, 18], [-11, 18]], "#593826", null, 1.6);
      // Organic shaggy cream-gold mane ruff forward (+X)
      drawLayeredShape(() => {
        g.moveTo(2, -21); g.quadraticCurveTo(17, -19, 22, -10);
        g.lineTo(17, -4); g.lineTo(19, 1); g.lineTo(11, 4);
        g.lineTo(7, 8); g.lineTo(2, 4); g.closePath();
      }, "#f5ebd6", () => {
        g.fillStyle = "#fffaf0"; g.fillRect(3, -21, 18, 6);
        g.fillStyle = "#d9c298"; g.fillRect(2, -1, 13, 9);
      }, 1.9);
      // 4. Near grand feathered eagle wing sweeping back (-X)
      g.save(); g.scale(-1, 1);
      drawGriffinFeatherWing(flap, false, false);
      g.restore();
      drawSideHip();
      // 5. Near longer muscular lion/raptor arm (bent elbow -> strong claws)
      g.save();
      g.translate(-2, -14); g.rotate(0.08 - swing * .94 - ws * 0.24);
      drawTaperedArm(0, 0, 2, 13, 8, 30, 6.4, 5.1, 4.2, "#d99642", "#8f5218", "#fad98c", 2.1);
      tracePoly([[3.5, 26], [12.5, 26], [13, 30.5], [4, 30.5]], "#c98b2c", null, 1.45);
      for (const cx of [5, 8.5, 11.8]) tracePoly([[cx - 1.5, 30], [cx + 0.9, 36.5], [cx + 1.9, 30]], "#2b2429", null, 1.35);
      g.restore();
    } else if (id === "gold_body" || id === "gold_dragon_body") {
      const dragon = id === "gold_dragon_body";
      const flight = action?.flight || 0;
      const drawSideRareArm = (isFar) => {
        g.save();
        g.translate((isFar ? 10 : -5) + (dragon && isFar ? Math.max(0, swing) * 9 : 0), -14);
        g.rotate((isFar ? -0.12 + ws * 0.24 : 0.05 - ws * 0.24) - swing * (dragon ? .78 : .92));
        const fill = isFar ? (dragon ? "#6e2631" : "#302a33") : (dragon ? "#8f3541" : "#47404b");
        const dark = dragon ? "#572134" : "#29232e";
        const hi = dragon ? "#cd6453" : "#a09193";
        const ex = isFar ? 4 : -2, ey = 14, wx = isFar ? 8 : 3, wy = 34;
        drawTaperedArm(0, 0, ex, ey, wx, wy, 6.0, 5.4, 4.6, fill, dark, hi, 2.2);
        drawBearing(ex, ey, 4.7, "#d49b4c", dragon ? "#6c303a" : "#363643");
        if (dragon) {
          drawRarePlate(
            [[ex - 2, ey + 6], [ex + 5, ey + 4], [wx + 5, wy + 1], [wx - 3, wy + 1]],
            [[ex + 1, ey + 6], [wx + 3, wy - 3], [wx - 1, wy - 3]],
            null
          );
          drawRarePlate(
            [[wx - 4.5, wy - 1], [wx + 5, wy - 1], [wx + 6, wy + 4], [wx + 4, wy + 7], [wx - 4, wy + 7]],
            [[wx - 4, wy], [wx + 4.5, wy], [wx + 4.5, wy + 2.5], [wx - 3.5, wy + 4]],
            null
          );
          for (const ox of [-4.2, 0.2, 4.6]) {
            drawLayeredShape(() => {
              g.moveTo(wx + ox, wy + 5);
              g.quadraticCurveTo(wx + ox + 4.8, wy + 6.5, wx + ox + 2.8, wy + 12.5);
              g.lineTo(wx + ox - 0.3, wy + 15.2);
              g.quadraticCurveTo(wx + ox + 0.8, wy + 10.5, wx + ox - 1.3, wy + 8);
              g.closePath();
            }, RARE_EDGE, null, 1.45);
          }
        } else {
          drawRarePlate(
            [[ex - 2, ey + 4], [ex + 5, ey + 3], [wx + 6, wy - 1], [wx - 3, wy]],
            [[ex, ey + 5], [ex + 4, ey + 4], [wx + 4, wy - 3], [wx - 1, wy - 3]],
            null
          );
          tracePoly([
            [wx - 5.5, wy + 1], [wx + 3.5, wy + 1], [wx + 7, wy + 5],
            [wx + 7, wy + 11.5], [wx + 4, wy + 13.5], [wx + 2.5, wy + 8.5],
            [wx - 0.5, wy + 8.5], [wx - 1.5, wy + 13], [wx - 5, wy + 12], [wx - 6.5, wy + 7]
          ], "#b27a38", () => {
            g.fillStyle = RARE_EDGE; g.fillRect(wx - 4.5, wy + 2, 4, 6);
          }, 2);
        }
        g.restore();
      };
      if (dragon) {
        // Far solar wing peeking behind spine (-X)
        g.save(); g.scale(-1, 1);
        if (flight) { g.translate(19, -8); g.rotate(Math.sin(t * 10.4) * .20 * flight); g.translate(-19, 8); }
        g.translate(-6, -3); g.scale(0.85, 0.92);
        drawSolarWing(t, flight);
        g.restore();
      }
      drawSideRareArm(true);
      // Side-profile armored chassis
      tracePoly([[-16, -23], [16, -23], [21, -13], [19, 4], [14, 18], [9, 23], [-12, 23], [-18, 14], [-20, -4], [-19, -15]],
        dragon ? "#752b37" : "#39313b", null, 2.8);
      if (dragon) {
        // Dorsal golden crest spines along -X
        for (const sy of [-18, -10, -2, 6, 14]) {
          tracePoly([[-17, sy - 3], [-24, sy - 1], [-17, sy + 4]], RARE_GOLD, () => {
            g.fillStyle = RARE_EDGE; g.fillRect(-24, sy - 3, 7, 2.5);
          }, 1.5);
        }
        // Front golden segmented belly plates (+X)
        for (const [y, w] of [[-3, 14], [4, 13], [11, 11], [17, 8]]) {
          tracePoly([[3, y], [5 + w, y], [4 + w, y + 5], [3, y + 7]], "#a43e42", () => {
            g.fillStyle = "#efac61"; g.fillRect(3, y + 2, w + 2, 4);
          }, 1.7);
        }
        // Forward solar core + near golden shoulder scale + near solar wing
        drawBearing(14, -9, 7.5, "#d89739", "#b82638");
        drawLayeredShape(() => g.arc(14.5, -9, 3.5 + Math.sin(t * 5) * .5, 0, TAU), "#ff6e3d", null, 1.2);
        g.save(); g.scale(-1, 1);
        if (flight) { g.translate(14, -8); g.rotate(Math.sin(t * 10.4) * .23 * flight); g.translate(-14, 8); }
        g.translate(-7, 0);
        drawSolarWing(t, flight);
        g.restore();
        // Compact golden flame-scale shoulder crest capping near arm
        drawRarePlate([[-11, -18], [-4, -24], [6, -21], [8, -13], [-3, -10]],
          [[-4, -24], [6, -21], [6, -15], [-4, -16]], null);
      } else {
        // Solid golden back plate (-X) + segmented lumbar lames + front gear core (+X)
        drawRarePlate([[-17, -21], [-2, -22], [12, -20], [16, -4], [13, 16], [8, 22], [-10, 22], [-16, 14], [-18, -4]],
          [[2, -21], [13, -20], [16, -4], [6, -4], [2, -14]],
          [[-17, -21], [-5, -21], [-5, 22], [-16, 14]]);
        for (const ly of [2, 9, 15.5]) {
          drawRarePlate([[-14, ly], [13, ly], [12, ly + 5], [-13, ly + 5]],
            [[0, ly + 0.5], [12, ly + 0.5], [11, ly + 3], [0, ly + 3]], null, "#c78b36");
        }
        // Forward-facing cyan clockwork core recessed on front (+X)
        g.save(); g.translate(13, -4); g.scale(0.65, 1); g.rotate(t * 2.1 + swing * 2.2);
        drawLayeredShape(() => g.arc(0, 0, 12, 0, TAU), "#d89a43", null, 1.9);
        drawLayeredShape(() => g.arc(0, 0, 8.5, 0, TAU), "#292633", null, 1.6);
        drawBearing(0, 0, 4.0, "#67dbe1", "#ffda7b");
        g.restore();
        // Wing-flared heavy layered golden pauldron on near shoulder
        drawRarePlate([[-16, -20], [-6, -26], [8, -23], [12, -14], [7, -6], [-10, -7]],
          [[-6, -26], [8, -23], [11, -16], [-4, -17]],
          [[-14, -18], [-7, -18], [-7, -7], [-10, -7]]);
      }
      drawSideHip();
      drawSideRareArm(false);
    }
    g.restore();
  }

  function drawGlueBottle(x,y,angle) {
    g.save(); g.translate(x,y); g.rotate(angle);
    inkPoly([[-3,-9],[3,-9],[3,-4],[6,0],[5,8],[-5,8],[-6,0],[-3,-4]],
      "#83de92","#397e64","#d5ffd7",1.8);
    g.fillStyle="#d6ab76"; g.fillRect(-3,-10,6,3);
    g.restore();
  }

  function drawDragonMouthFire(power,golden,x,y){
    if(power<=0)return;
    g.save();g.translate(x,y);g.globalAlpha*=power;
    inkPoly([[-3,2],[7,-6],[13,-4],[24,-6],[18,0],[26,3],[12,6],[3,5]],
      golden?"#ffd267":"#f78b53","#ad4434",null,1.8);
    inkPoly([[-3,1],[8,-2],[19,0],[7,3]],"#fff3ae",null,null,1);
    g.restore();
  }

  // Original curled wick, sampled along its arc length so the burn front travels evenly.
  const BOMB_WICK = (() => {
    const points = [[1.2,-37.2,0]];
    function add(x,y) {
      const [px,py,d] = points.at(-1);
      points.push([x,y,d+Math.hypot(x-px,y-py)]);
    }
    for (let i=1;i<=16;i++) {
      const t=i/16, u=1-t;
      add(1.2*u**3+3*u*u*t-21.6*u*t*t-10.5*t**3,
        -37.2*u**3-136.5*u*u*t-139.5*u*t*t-41.2*t**3);
    }
    for (let i=1;i<=12;i++) {
      const t=i/12, u=1-t;
      add(-10.5*u*u-27.6*u*t-18.5*t*t,-41.2*u*u-75*u*t-39.5*t*t);
    }
    return points;
  })();

  function drawBombFuse(fuse,t) {
    const length = fuse ? clamp(fuse.remaining / (fuse.reason === "火焰引燃" ? .65 : 1),0,1) : 1;
    const cutoff=BOMB_WICK.at(-1)[2]*length;
    let [x,y]=BOMB_WICK[0];
    g.lineCap="round";
    g.beginPath();g.moveTo(x,y);
    for(let i=1;i<BOMB_WICK.length;i++) {
      const [px,py,pd]=BOMB_WICK[i-1];
      const [nx,ny,nd]=BOMB_WICK[i];
      const progress=clamp((cutoff-pd)/(nd-pd),0,1);
      x=lerp(px,nx,progress);y=lerp(py,ny,progress);g.lineTo(x,y);
      if(progress<1)break;
    }
    g.strokeStyle=OUTLINE;g.lineWidth=6.2;g.stroke();
    g.strokeStyle="#9c7e5a";g.lineWidth=3.2;g.stroke();
    g.strokeStyle="#dec49b";g.lineWidth=1.4;g.stroke();
    if(!fuse)return;
    const heat = 1 - length;
    g.save();
    g.fillStyle="#ff7b24";
    g.beginPath();
    for (let i=0;i<12;i++) {
      const angle=i*TAU/12+t*4;
      const radius=i%2===0 ? 8.5+heat*4+Math.sin(t*58)*1.2 : 3.6;
      const px=x+Math.cos(angle)*radius, py=y+Math.sin(angle)*radius;
      if(i===0)g.moveTo(px,py);else g.lineTo(px,py);
    }
    g.closePath();g.fill();
    g.fillStyle = "#fff1a2";
    g.beginPath(); g.arc(x,y,2.8,0,TAU); g.fill();
    for (let i = 0; i < 8; i++) {
      const age = (t * (5 + heat * 3) + i/8) % 1;
      const angle = i * 2.399;
      const dx = Math.cos(angle)*age*(16+heat*12), dy = Math.sin(angle)*age*14 - age*12;
      g.globalAlpha = 1 - age;
      g.strokeStyle = i%2 ? "#ff9650" : "#ffe8a0"; g.lineWidth = 2.6 - age;
      g.beginPath(); g.moveTo(x+dx*.73,y+dy*.73); g.lineTo(x+dx,y+dy); g.stroke();
    }
    g.restore();
  }

  function drawLayeredShape(pathFn, fill, innerFn = null, lw = 2.5) {
    g.save();
    g.beginPath();
    pathFn();
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (innerFn) {
      g.save();
      g.clip();
      innerFn();
      g.restore();
    }
    if (lw > 0) {
      g.strokeStyle = OUTLINE;
      g.lineWidth = lw;
      g.lineJoin = "round";
      g.lineCap = "round";
      // Without an inner painter, the filled outline is still the current path.
      if(innerFn){g.beginPath();pathFn();}
      g.stroke();
    }
    g.restore();
  }

  function tracePoly(pts, fill, innerFn = null, lw = 2.5) {
    drawLayeredShape(() => polyPath(pts), fill, innerFn, lw);
  }

  function drawRoyalHead(t, action = null) {
    const aim = action?.aim || 0;
    const hit = action?.hit || 0;
    const effort = action?.effort || 0;
    const plumeWave = Math.sin(t * 4.5 + (action?.gait || 0)) * (2.2 + effort * 3.5) + aim * 4 - hit * 6;

    // Flowing royal-crimson horsehair crest plume sweeping back from crown finial
    drawLayeredShape(
      () => {
        g.moveTo(-2, -45);
        g.bezierCurveTo(-15, -52, -27, -45 + plumeWave * 0.4, -30, -30 + plumeWave);
        g.quadraticCurveTo(-24, -27 + plumeWave * 0.8, -20, -33 + plumeWave * 0.5);
        g.quadraticCurveTo(-17, -38, -7, -37);
        g.closePath();
      },
      ROYAL_CRIMSON,
      () => {
        g.fillStyle = ROYAL_CRIMSON_HI;
        g.beginPath();
        g.moveTo(-3, -44);
        g.bezierCurveTo(-14, -50, -24, -44 + plumeWave * 0.35, -27, -34 + plumeWave * 0.8);
        g.quadraticCurveTo(-18, -42, -5, -40);
        g.closePath();
        g.fill();
        g.fillStyle = ROYAL_CRIMSON_SHADE;
        g.beginPath();
        g.moveTo(-28, -32 + plumeWave);
        g.quadraticCurveTo(-22, -26 + plumeWave, -15, -36 + plumeWave * 0.4);
        g.lineTo(-20, -33 + plumeWave * 0.5);
        g.closePath();
        g.fill();
      },
      2.2
    );

    // Domed knightly greathelm skull
    drawRoyalPlate(
      [[-17, -18], [-15, -34], [-6, -42], [7, -42], [17, -32], [19, -17], [14, -12], [-14, -12]],
      [[-16, -19], [-14, -34], [-6, -42], [2, -42], [-2, -22], [-14, -18]],
      [[5, -38], [17, -32], [19, -17], [8, -14]],
      ROYAL_STEEL, 2.5
    );
    // Royal-navy crown enamel panels
    tracePoly([[-13, -22], [-10, -34], [0, -37], [11, -33], [14, -21], [0, -19]], ROYAL_NAVY, () => {
      g.fillStyle = ROYAL_NAVY_HI; g.beginPath(); polyPath([[-12, -22], [-10, -34], [0, -37], [-2, -22]]); g.fill();
    }, 1.8);

    // Gold crown-diadem brow band + central finial spire
    drawRoyalPlate(
      [[-16, -22], [0, -18], [17, -22], [16, -16], [0, -13], [-15, -16]],
      [[-15, -21.5], [0, -17.5], [14, -21], [0, -19]],
      [[3, -18], [17, -22], [16, -16], [2, -14]],
      ROYAL_GOLD, 1.8
    );
    tracePoly([[-3.5, -41], [0, -49], [3.5, -41], [0, -36]], ROYAL_GOLD, () => {
      g.fillStyle = ROYAL_GOLD_HI; g.beginPath(); polyPath([[-3, -41], [0, -49], [0, -36]]); g.fill();
    }, 1.8);

    // Recessed dark visor slit + fierce glowing amber-gold optical eyes
    tracePoly([[-13, -16], [15, -16], [13, -6], [-11, -6]], "#151b26", null, 2.2);
    const eyeGlow = hit > 0.35 ? "#ffffff" : aim > 0.15 ? "#ffe98a" : ROYAL_GLOW;
    g.save();
    for (const [ex, w, tilt] of [[-7, 6.2, 0.14], [5.5, 6.8, -0.16]]) {
      g.save();
      g.translate(ex, -11);
      g.rotate(tilt);
      tracePoly([[-w * 0.5, -2.0], [w * 0.5, -1.6], [w * 0.4, 2.0], [-w * 0.4, 1.8]], eyeGlow, () => {
        g.fillStyle = "#fff9dc";
        g.fillRect(-w * 0.25, -1.2, w * 0.5, 1.4);
      }, 1.2);
      g.restore();
    }
    g.restore();

    // Sleek angled V-shaped bevor / cheek-guards & vented chin plate
    drawRoyalPlate(
      [[-15, -12], [-9, -8], [0, -6], [10, -8], [16, -12], [14, 0], [5, 5], [-5, 5], [-13, 0]],
      [[-14, -11], [-4, -7], [0, -6], [-2, 4], [-12, 0]],
      [[4, -7], [16, -12], [14, 0], [5, 5]],
      ROYAL_STEEL, 2.4
    );
    // Gold cheek/chin trim + vertical breathing vents
    tracePoly([[-9, -4], [9, -4], [6, 3.5], [-6, 3.5]], ROYAL_STEEL_SHADE, null, 1.5);
    g.strokeStyle = ROYAL_GOLD; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-13, -10); g.lineTo(0, -5.5); g.lineTo(14, -10); g.stroke();
    g.strokeStyle = "#1d2633"; g.lineWidth = 1.8;
    for (const vx of [-4.5, 0, 4.5]) {
      g.beginPath(); g.moveTo(vx, -2.5); g.lineTo(vx, 2.2); g.stroke();
    }
  }

  function drawHead(...args) { return withRoyalPartPaint(args[0], drawHeadBase, args); }
  function drawHeadBase(id, t, action = null) {
    if(id==="royal_head"){
      drawRoyalHead(t, action);
      return;
    }
    if (id === "dragon_head") {
      // Noble Griffin Eagle Head (狮鹫鹰首) — Front 3/4 view
      const jawRot = Math.sin(t * 4.2) * .03 + (action?.fire || 0) * .42;
      g.save();
      g.translate(0, -4);

      // Sweeping golden-amber ear-tuft plumes with dark raptor tips
      for (const [ox, oy, tipX, tipY, isFar] of [[-1, -22, -10, -41, true], [-11, -18, -28, -39, false]]) {
        drawLayeredShape(() => {
          g.moveTo(ox, oy); g.quadraticCurveTo(tipX + 6, tipY + 8, tipX, tipY);
          g.quadraticCurveTo(tipX + 12, tipY + 12, ox + 7, oy - 3); g.closePath();
        }, isFar ? "#b57729" : "#cf8b36", () => {
          g.fillStyle = "#f7d07a";
          g.beginPath(); polyPath([[tipX, tipY], [tipX + 9, tipY + 10], [tipX + 6, tipY + 13], [tipX + 1, tipY + 5]]); g.fill();
          g.fillStyle = "#694323";
          g.beginPath(); polyPath([[tipX, tipY], [tipX + 5, tipY + 5], [tipX + 2, tipY + 7]]); g.fill();
        }, 2.1);
      }

      // Layered scalloped neck ruff feathers at base
      drawLayeredShape(() => {
        g.moveTo(-16, -4); g.lineTo(-10, 4); g.lineTo(-4, 1); g.lineTo(0, 6);
        g.lineTo(5, 1); g.lineTo(11, 4); g.lineTo(14, -4); g.closePath();
      }, "#e6dbc8", () => {
        g.fillStyle = "#cf8b36"; g.fillRect(-16, -2, 30, 3);
      }, 1.8);

      // Snow-ivory eagle cranium & fluffy layered cheek tufts
      drawLayeredShape(() => {
        g.moveTo(-14, -24); g.quadraticCurveTo(-1, -31, 12, -24);
        g.lineTo(15, -14); g.lineTo(12, -4); g.quadraticCurveTo(2, 2, -9, 1);
        g.lineTo(-17, 2); g.lineTo(-14, -4); g.lineTo(-22, -8);
        g.lineTo(-15, -13); g.lineTo(-20, -19); g.closePath();
      }, "#f7f2e8", () => {
        g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(-1, -24, 11, 4.5, 0.05, 0, TAU); g.fill();
        g.fillStyle = "#d6c8b0"; g.beginPath(); polyPath([[-22, -8], [-11, -7], [-5, 3], [-17, 2]]); g.fill();
      }, 2.5);

      // Articulated lower hooked beak
      g.save();
      g.translate(3, -5); g.rotate(jawRot); g.translate(-3, 5);
      tracePoly([[4, -8], [16, -7], [17, -1], [12, 6], [4, 2]], "#3b141a", null, 1.9);
      drawLayeredShape(() => {
        g.moveTo(4, -5); g.lineTo(17, -1); g.quadraticCurveTo(18, 5, 10, 7.5);
        g.quadraticCurveTo(4, 6, 1, 1); g.closePath();
      }, "#d49122", () => {
        g.fillStyle = "#9e6214"; g.fillRect(1, 1, 17, 7);
      }, 2.1);
      g.restore();

      // Deeply hooked golden-yellow eagle beak with cere & sharp tip
      drawLayeredShape(() => {
        g.moveTo(8, -16); g.quadraticCurveTo(22, -17, 29, -8);
        g.quadraticCurveTo(30, 0, 24, 6);
        g.quadraticCurveTo(22, 0, 17, -3);
        g.lineTo(8, -5); g.closePath();
      }, "#f0b132", () => {
        g.fillStyle = "#fff0a6"; g.beginPath(); polyPath([[8, -16], [22, -15], [28, -8], [24, -6], [9, -12]]); g.fill();
        g.fillStyle = "#b87414"; g.beginPath(); polyPath([[9, -7], [29, -4], [24, 6], [17, -3]]); g.fill();
      }, 2.3);
      // Golden cere ridge & dark nostril
      tracePoly([[7, -16.5], [13, -15.5], [12, -8.5], [7, -9]], "#ffd65c", null, 1.5);
      tracePoly([[14.5, -11.5], [18, -10.8], [17.5, -9], [14.2, -9.8]], "#5e3608", null, 1.0);

      // Fierce amber-gold raptor eye + sharp furrowed brow
      drawLayeredShape(() => {
        g.moveTo(-2, -16.5); g.lineTo(7.5, -13.2); g.quadraticCurveTo(4.5, -9.5, -1, -11); g.closePath();
      }, "#ffd633", () => {
        g.fillStyle = "#191620"; g.beginPath(); g.arc(3.2, -12.8, 1.65, 0, TAU); g.fill();
        g.fillStyle = "#ffffff"; g.beginPath(); g.arc(1.9, -13.7, 0.85, 0, TAU); g.fill();
      }, 1.9);
      g.strokeStyle = "#8f591d"; g.lineWidth = 2.7; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath(); g.moveTo(-5.5, -17.5); g.lineTo(8.5, -12.5); g.lineTo(11, -14.5); g.stroke();
      g.restore();
    } else if (id === "gold_dragon_head") {
      // Imperial Golden Sun-Crown Elder Dragon traced from grids_batch1.png (top-left)
      const jawRot = Math.sin(t*3.6)*.03+(action?.fire||0)*.52;
      const gemPulse = 0.75 + Math.sin(t * 5) * 0.25;

      // 1. Far ivory-gold curved horn
      drawLayeredShape(
        () => {
          g.moveTo(0.2, -31.5);
          g.quadraticCurveTo(-0.5, -39.5, 0.8, -46.8);
          g.quadraticCurveTo(4.2, -40.2, 8.2, -35.5);
          g.closePath();
        },
        "#fff0b3",
        () => {
          g.fillStyle = "#cfa042";
          g.beginPath(); polyPath([[-1, -35], [8, -32], [8, -28], [-1, -28]]); g.fill();
        },
        2.3
      );

      // 2. Near sweeping ivory-gold curved horn (sweeping far up-left)
      drawLayeredShape(
        () => {
          g.moveTo(-8.0, -24.5);
          g.quadraticCurveTo(-19.5, -31.5, -23.0, -45.8);
          g.quadraticCurveTo(-14.2, -33.5, -2.2, -28.0);
          g.closePath();
        },
        "#fff2ba",
        () => {
          g.fillStyle = "#d4a23d";
          g.beginPath(); polyPath([[-24, -44], [-14, -30], [-4, -25], [-8, -22], [-22, -32]]); g.fill();
        },
        2.4
      );

      // 3. 3-Point Golden Sun-Crown Diadem + Crimson Diamond Gem
      drawLayeredShape(
        () => {
          g.moveTo(-2.5, -26.5);
          g.lineTo(-3.2, -38.8);
          g.lineTo(3.2, -33.2);
          g.lineTo(10.5, -44.2);
          g.lineTo(14.6, -34.2);
          g.lineTo(18.6, -37.2);
          g.lineTo(17.2, -26.5);
          g.lineTo(11.8, -23.8);
          g.closePath();
        },
        "#ffd94a",
        () => {
          g.fillStyle = "#fff8c4";
          g.beginPath(); polyPath([[-3.5, -39], [10.5, -44.5], [10.5, -34], [-3, -30]]); g.fill();
          g.fillStyle = "#c9891d";
          g.beginPath(); polyPath([[11.0, -44.5], [19.0, -38.0], [18.0, -25.0], [11.0, -24.0]]); g.fill();
        },
        2.4
      );
      // Crimson diamond crown gem
      tracePoly(
        [[11.8, -34.6], [14.8, -30.2], [11.8, -25.6], [8.8, -30.2]],
        "#e63939",
        () => {
          g.fillStyle = "#911922";
          g.beginPath(); polyPath([[11.8, -35], [15.5, -30], [11.8, -25]]); g.fill();
          g.fillStyle = "rgba(255, 224, 150, " + gemPulse.toFixed(2) + ")";
          g.beginPath(); g.arc(10.8, -31.2, 1.2, 0, TAU); g.fill();
        },
        1.8
      );

      // 4. Articulated Roaring Crimson Mouth + Lower Jaw
      g.save();
      g.translate(2.5, -12.0); g.rotate(jawRot); g.translate(-2.5, 12.0);
      tracePoly([[2.0, -13.0], [22.0, -11.5], [24.0, -5.0], [23.2, 5.8], [15.5, 8.2], [5.5, -5.0]], "#2e0c14", null, 2.2);
      // Far jaw inner ridge
      tracePoly([[16.5, -11.2], [14.8, -5.5], [18.5, 2.2], [22.5, 5.5], [18.0, 6.2], [12.5, -5.0]], "#631822", null, 1.4);
      // Roaring red inner tongue
      drawLayeredShape(
        () => {
          g.moveTo(6.2, -10.0); g.quadraticCurveTo(13.5, -7.0, 17.5, 4.5);
          g.lineTo(13.5, 6.2); g.lineTo(5.2, -6.5); g.closePath();
        },
        "#b52432",
        () => { g.fillStyle = "#e04652"; g.beginPath(); g.ellipse(11.5, -3.5, 4.2, 1.6, 0.9, 0, TAU); g.fill(); },
        1.5
      );
      // Lower gleaming ivory fangs
      tracePoly([[15.2, 3.8], [19.0, -0.5], [19.4, 5.4]], "#fff9ea", null, 1.4);
      tracePoly([[21.2, 4.6], [24.8, 0.5], [24.2, 6.0]], "#fff9ea", null, 1.4);

      // Golden lower jaw rim
      drawLayeredShape(
        () => {
          g.moveTo(2.0, -11.5);
          g.lineTo(12.2, 0.5);
          g.lineTo(16.8, 5.6);
          g.lineTo(24.0, 5.6);
          g.lineTo(22.2, 9.2);
          g.lineTo(14.5, 9.4);
          g.lineTo(6.2, 2.2);
          g.lineTo(-1.0, -4.5);
          g.closePath();
        },
        "#e6ad3c",
        () => {
          g.fillStyle = "#a6641b";
          g.beginPath(); polyPath([[-2, -6], [7, -6], [16, 9.5], [-2, 9.5]]); g.fill();
          g.fillStyle = "#fff0a6";
          g.beginPath(); polyPath([[15, 5.5], [24.2, 5.5], [22.5, 7.6], [15, 7.6]]); g.fill();
        },
        2.5
      );
      g.restore();

      // Upper prominent fangs
      tracePoly([[14.0, -11.4], [15.5, -6.8], [17.4, -11.0]], "#fff9ea", null, 1.35);
      tracePoly([[21.0, -10.8], [22.6, -5.0], [25.2, -9.6]], "#fff9ea", null, 1.4);

      // 5. Golden Neck Base + Imperial Skull + 3 Layered Cheek Spikes + Angular Snout
      drawLayeredShape(
        () => {
          g.moveTo(-3.2, -26.5);   // behind crown
          g.lineTo(11.8, -23.8);   // under crown
          g.lineTo(17.2, -26.5);   // brow horn crest
          g.lineTo(21.2, -21.8);
          g.lineTo(19.8, -18.2);   // snout dip
          g.lineTo(27.6, -15.6);   // top snout bridge
          g.lineTo(30.4, -16.8);   // upturned snout tip peak
          g.lineTo(31.8, -11.2);   // nose front
          g.lineTo(29.0, -5.8);    // front upper lip
          g.lineTo(24.2, -9.8);    // upper jaw lip
          g.lineTo(14.8, -11.4);
          g.lineTo(6.2, -11.8);
          g.lineTo(2.0, -11.5);    // mouth hinge
          g.lineTo(8.5, 5.2);      // front throat edge
          g.quadraticCurveTo(-2.5, 9.6, -12.2, 8.6); // broad golden neck collar base
          g.quadraticCurveTo(-18.5, 5.5, -22.5, -1.2);
          g.lineTo(-18.5, -10.2);
          g.lineTo(-9.5, -8.5);
          g.lineTo(-17.8, -4.0);   // lower cheek spike 3
          g.lineTo(-10.5, -11.5);
          g.lineTo(-22.2, -13.8);  // mid cheek spike 2
          g.lineTo(-11.2, -16.2);
          g.lineTo(-22.8, -25.2);  // upper cheek spike 1
          g.lineTo(-9.5, -21.2);
          g.lineTo(-6.5, -24.5);
          g.closePath();
        },
        "#ebb544",
        () => {
          // Warm sunlit rim highlights along brow, snout, and upper spike ridges
          g.fillStyle = "#fff4b3";
          g.beginPath(); polyPath([[19.5, -18.5], [27.8, -15.8], [30.6, -17.0], [32.0, -11.0], [29.2, -6.0], [27.5, -11.5], [25.0, -13.8], [18.0, -16.2]]); g.fill();
          g.beginPath(); polyPath([[-22.8, -25.2], [-9.5, -21.2], [-8.0, -19.2], [-19.5, -23.0]]); g.fill();
          g.beginPath(); polyPath([[-22.2, -13.8], [-11.2, -16.2], [-10.5, -14.2], [-18.5, -12.8]]); g.fill();
          g.beginPath(); polyPath([[-22.5, -1.2], [-18.5, -10.2], [-14.0, -9.5], [-17.5, 4.5]]); g.fill();
          // Hard burnished-bronze cel shadows on neck, under jaw, and under brow
          g.fillStyle = "#a8671c";
          g.beginPath(); polyPath([[-13.5, 9.0], [-7.5, -5.5], [2.5, -11.5], [9.0, 5.5], [-3.0, 9.8]]); g.fill();
          g.beginPath(); polyPath([[1.0, -23.0], [13.5, -18.0], [15.5, -20.5], [14.0, -16.2], [5.5, -17.0], [-1.0, -21.0]]); g.fill();
        },
        2.6
      );

      // Fierce glowing solar dragon eye + angry brow ridge
      drawLayeredShape(
        () => {
          g.moveTo(2.4, -22.2); g.lineTo(11.2, -18.6);
          g.quadraticCurveTo(7.5, -15.0, 3.4, -16.8); g.quadraticCurveTo(2.0, -19.0, 2.4, -22.2); g.closePath();
        },
        "#fff275",
        () => {
          g.fillStyle = "#f2911b"; g.beginPath(); g.rect(1, -18.2, 12, 4); g.fill();
          g.fillStyle = "#8a1c1c"; g.beginPath(); g.ellipse(7.0, -19.0, 1.0, 2.8, 0.05, 0, TAU); g.fill();
          g.fillStyle = "#ffffff"; g.beginPath(); g.arc(4.8, -20.0, 1.0, 0, TAU); g.fill();
        },
        1.9
      );
      g.strokeStyle = OUTLINE; g.lineWidth = 2.4; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath(); g.moveTo(0.2, -23.0); g.lineTo(12.8, -18.0); g.lineTo(15.2, -20.5); g.stroke();
      tracePoly([[23.5, -13.0], [26.8, -11.8], [27.0, -10.2], [23.8, -11.6]], "#4f1a10", null, 1.0);
    } else if (id === "medusa_head") {
      // Stylized Vector Gorgon Medusa traced from grids_batch1.png (top-right)
      const sw1 = Math.sin(t * 2.8) * 1.4;
      const sw2 = Math.cos(t * 2.5) * 1.3;

      const drawSnakeCoil = (pts, headX, headY, headAng, headScale = 1.0) => {
        const [x0, y0, c1x, c1y, c2x, c2y] = pts;
        g.save();
        g.lineCap = "round"; g.lineJoin = "round";
        const path = () => {
          g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(c1x, c1y, c2x, c2y, headX, headY);
        };
        g.strokeStyle = OUTLINE; g.lineWidth = 10.2; path(); g.stroke();
        g.strokeStyle = "#2c734c"; g.lineWidth = 5.8; path(); g.stroke();
        g.strokeStyle = "#54bd7c"; g.lineWidth = 3.2;
        g.save(); g.translate(-0.6, -0.8); path(); g.stroke(); g.restore();

        // Crisp stylized viper head + yellow dot eye
        g.save();
        g.translate(headX, headY); g.rotate(headAng); g.scale(headScale, headScale);
        tracePoly(
          [[-3.2, -2.6], [1.5, -3.5], [6.4, -0.8], [6.0, 1.8], [1.2, 3.2], [-3.2, 2.4]],
          "#4db575",
          () => {
            g.fillStyle = "#2b6e49";
            g.beginPath(); g.rect(-4, 0.6, 12, 4); g.fill();
            g.fillStyle = "#8ce8ae";
            g.beginPath(); g.rect(-3, -3.6, 9, 2.0); g.fill();
          },
          2.0
        );
        g.fillStyle = "#ffec52";
        g.beginPath(); g.arc(1.8, -0.5, 1.25, 0, TAU); g.fill();
        g.restore();
        g.restore();
      };

      // Dark green lush inner hair-coil mass behind head
      drawLayeredShape(
        () => {
          g.moveTo(-18, -16);
          g.bezierCurveTo(-24, -26, -15, -38, -2, -37);
          g.bezierCurveTo(10, -37, 17, -28, 16, -15);
          g.lineTo(12, -2); g.lineTo(-16, -2); g.closePath();
        },
        "#296945",
        null,
        2.5
      );

      // 6 Flowing S-curved Cartoon Green Vipers framing the Gorgon face!
      // 1. Top-left snake
      drawSnakeCoil([-6, -33, -15, -39, -22, -31], -27.8, -28.0 + sw1, Math.PI - 0.15, 0.96);
      // 2. Top-right snake
      drawSnakeCoil([4, -32, 8, -38, 16, -36], 20.8, -31.0 - sw1, 0.35, 0.96);
      // 3. Mid-left snake
      drawSnakeCoil([-12, -26, -22, -26, -23, -18], -28.2, -15.5 + sw2, Math.PI + 0.12, 0.96);
      // 4. Mid-right snake
      drawSnakeCoil([12, -26, 18, -22, 16, -11], 21.8, -5.5 - sw2, 0.25, 0.95);
      // 5. Bottom-left sweeping snake
      drawSnakeCoil([-16, -16, -26, -10, -24, 3], -12.8, 5.2 + sw1 * 0.6, 0.22, 0.98);
      // 6. Bottom-right sweeping snake
      drawSnakeCoil([11, -12, 15, -4, 12, 2], 19.2, 4.2 - sw1 * 0.6, 0.22, 0.94);

      // Sculpted Lavender Stone Face (clean chunky flat-vector style matching slime/bodies!)
      drawLayeredShape(
        () => {
          g.moveTo(-13.2, -19.8);
          g.lineTo(11.6, -19.8);
          g.lineTo(11.8, -11.5);
          g.quadraticCurveTo(10.8, -2.5, 4.5, 4.8);
          g.lineTo(-3.2, 4.8);
          g.quadraticCurveTo(-11.0, -0.5, -13.0, -7.2);
          g.lineTo(-16.6, -8.5); // subtle pointed ear
          g.quadraticCurveTo(-17.4, -11.5, -13.4, -13.4);
          g.closePath();
        },
        "#9d85bf",
        () => {
          g.fillStyle = "#cbb8eb";
          g.beginPath(); polyPath([[-13.5, -19.8], [11.8, -19.8], [11.8, -16.2], [-13.5, -16.2]]); g.fill();
          g.fillStyle = "#6c568f";
          g.beginPath(); polyPath([[-14.5, -19.8], [-9.2, -19.8], [-8.0, -4.5], [-2.5, 5.2], [-14.5, 5.2]]); g.fill();
          g.beginPath(); polyPath([[8.5, -19.8], [13.0, -19.8], [13.0, 5.2], [3.8, 5.2]]); g.fill();
        },
        2.6
      );

      // Gold & Emerald Forehead Tiara Band
      tracePoly(
        [[-13.5, -22.8], [11.8, -22.8], [11.8, -19.2], [-13.5, -19.2]],
        "#f0bf48",
        () => {
          g.fillStyle = "#fff2ab"; g.beginPath(); g.rect(-13.5, -22.8, 25.5, 1.5); g.fill();
          g.fillStyle = "#b3791b"; g.beginPath(); g.rect(5.5, -22.8, 6.8, 3.8); g.fill();
        },
        2.1
      );
      // Center oval gold bezel + emerald gem
      drawLayeredShape(
        () => g.ellipse(2.2, -21.0, 3.5, 4.6, 0, 0, TAU),
        "#f2c24d",
        () => { g.fillStyle = "#b3791b"; g.beginPath(); g.rect(2.2, -26, 5, 10); g.fill(); },
        2.1
      );
      drawLayeredShape(
        () => g.ellipse(2.2, -21.0, 2.0, 3.0, 0, 0, TAU),
        "#29a868",
        () => { g.fillStyle = "#94f7c2"; g.beginPath(); g.arc(1.4, -22.2, 1.0, 0, TAU); g.fill(); },
        1.5
      );

      // Bold Glowing Toxic-Lime Petrifying Almond Eyes
      drawLayeredShape(
        () => {
          g.moveTo(-10.5, -13.6); g.lineTo(-2.0, -12.4);
          g.quadraticCurveTo(-0.8, -9.8, -4.2, -9.6); g.quadraticCurveTo(-8.8, -9.8, -10.5, -13.6); g.closePath();
        },
        "#8eff47",
        () => { g.fillStyle = "#e0ffba"; g.beginPath(); g.ellipse(-5.5, -11.2, 2.4, 1.2, 0.1, 0, TAU); g.fill(); },
        1.8
      );
      drawLayeredShape(
        () => {
          g.moveTo(11.4, -13.8); g.lineTo(5.6, -12.4);
          g.quadraticCurveTo(4.6, -9.8, 7.6, -9.6); g.quadraticCurveTo(10.6, -10.0, 11.4, -13.8); g.closePath();
        },
        "#8eff47",
        () => { g.fillStyle = "#e0ffba"; g.beginPath(); g.ellipse(8.2, -11.2, 2.0, 1.1, -0.1, 0, TAU); g.fill(); },
        1.8
      );
      // Sleek dark winged brows
      g.strokeStyle = OUTLINE; g.lineWidth = 2.2; g.lineCap = "round";
      g.beginPath();
      g.moveTo(-10.8, -16.0); g.quadraticCurveTo(-5.5, -16.8, -0.5, -14.2);
      g.moveTo(11.5, -16.2); g.quadraticCurveTo(8.5, -16.6, 5.2, -14.2);
      g.stroke();
      // Minimal nose accent & sly smirk with single cute white fang
      g.fillStyle = "#5c477d";
      g.beginPath(); g.moveTo(1.2, -6.2); g.lineTo(4.0, -6.2); g.lineTo(2.6, -4.6); g.closePath(); g.fill();
      g.strokeStyle = OUTLINE; g.lineWidth = 2.0; g.lineCap = "round";
      g.beginPath(); g.moveTo(-3.4, -2.4); g.quadraticCurveTo(1.4, -0.6, 5.8, -2.4); g.stroke();
      tracePoly([[-2.5, -2.2], [-1.2, 0.8], [0.0, -1.8]], "#fff9eb", null, 1.3);
      const gaze=action?.gaze||0;
      if (gaze>0) {
        g.save();g.globalAlpha*=gaze;g.strokeStyle="#e1bbff";g.lineWidth=2.6;
        for(const x of [-6,8]) {
          g.beginPath();g.ellipse(x,-11,4+gaze*4,2+gaze*2,0,0,TAU);g.stroke();
        }
        g.restore();
      }
    } else if (id === "orc") {
      // Brutal Armored Berserker Orc traced from grids_batch1.png (bottom-left)
      // Far right pointed ear peeking out
      tracePoly([[15.0, -24.5], [20.2, -29.2], [18.5, -17.5], [14.5, -18.5]], "#4b7d31", null, 2.2);

      // Swept left pointed orc ear + gold earring hoop
      tracePoly(
        [[-12.2, -20.5], [-26.5, -29.5], [-16.2, -11.5], [-11.5, -14.0]],
        "#6ba848",
        () => {
          g.fillStyle = "#9fe378"; g.beginPath(); polyPath([[-26.5, -29.5], [-12.2, -20.5], [-13.5, -18.5], [-23.5, -25.8]]); g.fill();
          g.fillStyle = "#437029"; g.beginPath(); polyPath([[-21.5, -23.5], [-13.0, -16.5], [-15.8, -12.0]]); g.fill();
        },
        2.4
      );
      g.save();
      g.strokeStyle = OUTLINE; g.lineWidth = 4.2; g.beginPath(); g.arc(-16.8, -12.4, 2.7, 0.3, TAU - 0.5); g.stroke();
      g.strokeStyle = "#f2c14e"; g.lineWidth = 1.9; g.beginPath(); g.arc(-16.8, -12.4, 2.7, 0.3, TAU - 0.5); g.stroke();
      g.restore();

      // Main heavy square-jawed green orc head
      drawLayeredShape(
        () => {
          g.moveTo(-13.8, -24.0);
          g.lineTo(16.2, -24.0);
          g.lineTo(17.8, -13.5);
          g.lineTo(19.2, -4.5);
          g.quadraticCurveTo(21.2, -2.5, 19.4, 0.2);
          g.quadraticCurveTo(18.5, 5.2, 8.5, 5.8);
          g.quadraticCurveTo(-2.5, 5.6, -12.8, -1.0);
          g.lineTo(-14.2, -11.5);
          g.closePath();
        },
        "#6ba848",
        () => {
          g.fillStyle = "#9de077";
          g.beginPath(); polyPath([[-4, -22], [17, -22], [18, -16], [-4, -16]]); g.fill();
          g.fillStyle = "#46752b";
          g.beginPath(); polyPath([[-15, -24], [-4.5, -24], [-3.5, 6], [-15, 6]]); g.fill();
          g.beginPath(); polyPath([[-10, 2.2], [20, 2.2], [20, 7], [-10, 7]]); g.fill();
        },
        2.6
      );

      // Riveted Dark-Steel War-Helm Dome + Center Crest + Brow V-Peak + Cheek Guard
      drawLayeredShape(
        () => {
          g.moveTo(-16.8, -27.2);
          g.bezierCurveTo(-15.0, -39.2, -4.0, -42.5, 2.2, -41.8);
          g.bezierCurveTo(10.5, -40.8, 15.5, -34.2, 16.2, -27.2);
          g.closePath();
        },
        "#6b7485",
        () => {
          g.fillStyle = "#9aa7bd";
          g.beginPath(); g.ellipse(-5.5, -35.0, 6.5, 4.0, -0.35, 0, TAU); g.fill();
          g.fillStyle = "#414854";
          g.beginPath(); polyPath([[7.5, -42], [18, -42], [18, -26], [7.5, -26]]); g.fill();
        },
        2.6
      );
      // Center riveted ridge strip on helm
      drawLayeredShape(
        () => {
          g.moveTo(-2.0, -41.6);
          g.quadraticCurveTo(4.2, -37.5, 6.8, -26.5);
          g.lineTo(10.8, -26.8);
          g.quadraticCurveTo(9.0, -37.2, 2.2, -41.6);
          g.closePath();
        },
        "#8490a3",
        () => { g.fillStyle = "#525b6b"; g.beginPath(); polyPath([[6, -42], [12, -42], [12, -26], [6, -26]]); g.fill(); },
        2.0
      );
      for (const [rx, ry] of [[4.2, -37.8], [7.2, -32.2]]) {
        g.fillStyle = "#cfd9e8"; g.strokeStyle = OUTLINE; g.lineWidth = 1.3;
        g.beginPath(); g.arc(rx, ry, 1.5, 0, TAU); g.fill(); g.stroke();
      }
      // Left hanging steel cheek guard
      tracePoly(
        [[-12.0, -23.8], [-8.6, -23.8], [-8.4, -17.5], [-5.8, -13.5], [-8.4, -7.2], [-13.4, -11.5]],
        "#6b7485",
        () => { g.fillStyle = "#424957"; g.beginPath(); polyPath([[-14, -24], [-10.2, -24], [-10.2, -7], [-14, -7]]); g.fill(); },
        2.2
      );
      // Brow rim plate with downward V nose-guard peak (raised slightly so fiery eyes read boldly!)
      tracePoly(
        [[-17.2, -28.4], [-2.5, -28.0], [8.5, -24.4], [16.8, -28.4], [16.8, -24.2], [8.5, -20.6], [-2.5, -24.0], [-17.2, -24.2]],
        "#788396",
        () => {
          g.fillStyle = "#b5c3d9"; g.beginPath(); polyPath([[-17, -28.4], [17, -28.4], [17, -26.4], [-17, -26.4]]); g.fill();
          g.fillStyle = "#48505e"; g.beginPath(); polyPath([[8.5, -25], [17, -28.5], [17, -23], [8.5, -20.2]]); g.fill();
        },
        2.4
      );
      for (const [rx, ry] of [[-12.5, -26.2], [-5.5, -26.0], [13.5, -26.2]]) {
        g.fillStyle = "#dbe4f2"; g.strokeStyle = OUTLINE; g.lineWidth = 1.2;
        g.beginPath(); g.arc(rx, ry, 1.4, 0, TAU); g.fill(); g.stroke();
      }

      // Fierce glowing red-orange angry eyes under furrowed green brow
      drawLayeredShape(
        () => { g.moveTo(-3.2, -20.6); g.lineTo(4.0, -17.8); g.quadraticCurveTo(0.2, -14.8, -3.2, -20.6); g.closePath(); },
        "#ff5824",
        () => { g.fillStyle = "#ffe866"; g.beginPath(); g.arc(0.4, -18.0, 1.6, 0, TAU); g.fill(); },
        1.6
      );
      drawLayeredShape(
        () => { g.moveTo(15.0, -20.2); g.lineTo(10.0, -17.8); g.quadraticCurveTo(13.4, -15.2, 15.0, -20.2); g.closePath(); },
        "#ff5824",
        () => { g.fillStyle = "#ffe866"; g.beginPath(); g.arc(12.6, -18.0, 1.4, 0, TAU); g.fill(); },
        1.6
      );
      g.strokeStyle = OUTLINE; g.lineWidth = 2.2; g.lineCap = "round";
      g.beginPath();
      g.moveTo(-4.0, -21.4); g.lineTo(4.6, -17.6);
      g.moveTo(15.6, -21.0); g.lineTo(9.6, -17.6);
      g.stroke();

      // Stubby upturned orc snout nose
      drawLayeredShape(
        () => {
          g.moveTo(4.2, -16.5); g.quadraticCurveTo(8.0, -18.5, 11.4, -16.2);
          g.quadraticCurveTo(12.5, -13.2, 8.2, -12.8); g.quadraticCurveTo(3.5, -13.2, 4.2, -16.5); g.closePath();
        },
        "#78ba52",
        () => { g.fillStyle = "#4d8231"; g.beginPath(); g.rect(3, -14.5, 10, 3); g.fill(); },
        1.8
      );
      g.fillStyle = "#1f3614";
      g.beginPath(); g.arc(6.5, -14.4, 1.1, 0, TAU); g.arc(9.8, -14.4, 1.1, 0, TAU); g.fill();

      // Roaring Dark Mouth + Tongue + Small Inner Teeth
      drawLayeredShape(
        () => {
          g.moveTo(-3.2, -2.5);
          g.quadraticCurveTo(-1.0, -12.0, 5.5, -11.2);
          g.quadraticCurveTo(12.0, -10.4, 17.5, -10.8);
          g.lineTo(19.2, -3.5);
          g.quadraticCurveTo(8.5, -4.8, -3.2, -2.5);
          g.closePath();
        },
        "#36141d",
        () => {
          g.fillStyle = "#942b38";
          g.beginPath(); g.ellipse(9.5, -4.5, 7.5, 3.6, 0, 0, TAU); g.fill();
        },
        2.2
      );
      tracePoly([[2.2, -10.8], [3.8, -7.8], [5.4, -10.8]], "#fff6de", null, 1.3);
      tracePoly([[4.2, -4.2], [5.6, -7.2], [7.2, -4.2]], "#fff6de", null, 1.3);
      tracePoly([[12.2, -4.5], [13.8, -7.2], [15.0, -4.2]], "#fff6de", null, 1.3);

      // TWO HUGE Curved Ivory Lower Tusks erupting upward!
      drawLayeredShape(
        () => {
          g.moveTo(-3.2, -2.4);
          g.quadraticCurveTo(-2.5, -10.5, 0.2, -15.6);
          g.quadraticCurveTo(2.4, -9.2, 3.4, -3.4);
          g.closePath();
        },
        "#fff7e2",
        () => { g.fillStyle = "#cfc3a5"; g.beginPath(); polyPath([[-3.5, -15], [-0.5, -15], [-0.5, -2], [-3.5, -2]]); g.fill(); },
        2.1
      );
      drawLayeredShape(
        () => {
          g.moveTo(15.6, -3.8);
          g.quadraticCurveTo(17.8, -9.5, 19.6, -14.2);
          g.quadraticCurveTo(21.0, -8.5, 20.5, -2.4);
          g.closePath();
        },
        "#fff7e2",
        () => { g.fillStyle = "#cfc3a5"; g.beginPath(); polyPath([[15.5, -14], [18.0, -14], [18.0, -2], [15.5, -2]]); g.fill(); },
        2.1
      );
    } else if (id === "janus") {
      // Iconic Sun & Moon Left/Right Dual-Face Sphere Mask (Left = Cool Teal Moon, Right = Warm Gold Sun)
      const gemPulse = 0.72 + Math.sin(t * 4.5) * 0.28;

      // Upper twin crown horns
      tracePoly([[-11.5, -31.5], [-12.2, -39.2], [-6.8, -34.2]], "#f0be4a", () => {
        g.fillStyle = "#fff1a8"; g.beginPath(); polyPath([[-12.2, -39.2], [-9.2, -33], [-11.5, -31.5]]); g.fill();
      }, 2.2);
      tracePoly([[4.8, -34.2], [9.8, -39.5], [9.6, -31.5]], "#f0be4a", () => {
        g.fillStyle = "#ba7b18"; g.beginPath(); polyPath([[9.8, -39.5], [9.6, -31.5], [7.2, -33.0]]); g.fill();
      }, 2.2);

      // 3 Radiating Golden Sun-Spikes on the right side!
      tracePoly([[12.2, -29.8], [19.8, -31.5], [16.8, -22.2]], "#eba93d", () => {
        g.fillStyle = "#fff0a6"; g.beginPath(); polyPath([[12.2, -29.8], [19.8, -31.5], [15.5, -26.5]]); g.fill();
      }, 2.3);
      tracePoly([[17.5, -19.8], [23.4, -15.4], [17.2, -10.8]], "#eba93d", () => {
        g.fillStyle = "#fff0a6"; g.beginPath(); polyPath([[17.5, -19.8], [23.4, -15.4], [17.2, -15.4]]); g.fill();
        g.fillStyle = "#b57416"; g.beginPath(); polyPath([[17.2, -15.4], [23.4, -15.4], [17.2, -10.8]]); g.fill();
      }, 2.3);
      tracePoly([[15.5, -7.2], [18.4, 0.8], [11.6, -0.5]], "#d99429", () => {
        g.fillStyle = "#a36312"; g.beginPath(); polyPath([[15.5, -4], [18.4, 0.8], [11.6, -0.5]]); g.fill();
      }, 2.3);

      // Left Cool Teal Moon Half-Sphere
      drawLayeredShape(
        () => {
          g.arc(-1.0, -15.2, 20.8, Math.PI * 0.5, Math.PI * 1.5);
          g.closePath();
        },
        "#63b4bd",
        () => {
          g.fillStyle = "#a8ecf2";
          g.beginPath(); g.ellipse(-12.5, -16.5, 8.2, 11.5, 0.25, 0, TAU); g.fill();
          g.fillStyle = "#3c7c87";
          g.beginPath(); g.arc(-1.0, -15.2, 20.8, Math.PI * 0.5, Math.PI * 1.1); g.lineTo(-10, -2); g.closePath(); g.fill();
        },
        2.6
      );

      // Right Warm Burnished Gold Sun Half-Sphere
      drawLayeredShape(
        () => {
          g.arc(-1.0, -15.2, 20.8, -Math.PI * 0.5, Math.PI * 0.5);
          g.closePath();
        },
        "#eba93d",
        () => {
          g.fillStyle = "#ffe58f";
          g.beginPath(); g.ellipse(6.5, -24.5, 7.5, 6.2, 0.3, 0, TAU); g.fill();
          g.fillStyle = "#b57219";
          g.beginPath(); g.rect(6.5, -14.0, 16, 22); g.fill();
        },
        2.6
      );

      // Left Moon Expression: calm glowing cyan eye + arched brow + sly confident smirk
      drawLayeredShape(
        () => {
          g.moveTo(-15.5, -18.2);
          g.quadraticCurveTo(-9.5, -21.2, -4.8, -15.2);
          g.quadraticCurveTo(-10.5, -13.2, -15.5, -18.2);
          g.closePath();
        },
        "#a8f7ff",
        () => { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(-10.2, -17.2, 3.2, 1.2, 0.2, 0, TAU); g.fill(); },
        2.0
      );
      g.strokeStyle = OUTLINE; g.lineWidth = 2.0; g.lineCap = "round";
      g.beginPath(); g.moveTo(-15.2, -21.8); g.quadraticCurveTo(-9.5, -25.2, -4.5, -20.5); g.stroke();
      // Subtle nose curve + sly smirk
      g.beginPath(); g.moveTo(-5.2, -10.0); g.quadraticCurveTo(-3.2, -8.5, -1.2, -9.2); g.stroke();
      g.beginPath(); g.moveTo(-12.2, -8.2); g.quadraticCurveTo(-7.2, -3.5, -1.2, -4.2); g.stroke();

      // Right Sun Expression: fierce angled golden eye + stern scowl
      drawLayeredShape(
        () => {
          g.moveTo(3.5, -14.8);
          g.lineTo(13.8, -19.2);
          g.quadraticCurveTo(12.2, -13.2, 5.2, -13.2);
          g.closePath();
        },
        "#ffe866",
        () => { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(8.2, -15.5, 1.4, 0, TAU); g.fill(); },
        2.0
      );
      g.strokeStyle = OUTLINE; g.lineWidth = 2.4; g.lineCap = "round";
      g.beginPath(); g.moveTo(3.0, -15.5); g.lineTo(14.5, -20.5); g.stroke();
      g.lineWidth = 2.0;
      g.beginPath(); g.moveTo(2.0, -9.2); g.quadraticCurveTo(5.2, -9.2, 6.2, -10.8); g.stroke();
      g.beginPath(); g.moveTo(1.5, -4.8); g.quadraticCurveTo(6.5, -6.2, 10.2, -2.5); g.stroke();

      // Bold Golden Center Spine + Radiant Forehead Diamond Gem
      drawLayeredShape(
        () => {
          g.moveTo(-1.0, -39.6);
          g.lineTo(2.2, -34.2);
          g.lineTo(5.8, -26.2);
          g.lineTo(1.8, -19.2);
          g.lineTo(1.8, 5.2);
          g.quadraticCurveTo(-1.0, 6.8, -3.4, 5.2);
          g.lineTo(-3.4, -19.2);
          g.lineTo(-7.4, -26.2);
          g.lineTo(-4.0, -34.2);
          g.closePath();
        },
        "#f2c14e",
        () => {
          g.fillStyle = "#fff5b8"; g.beginPath(); g.rect(-8, -40, 7.0, 48); g.fill();
          g.fillStyle = "#b87a18"; g.beginPath(); g.rect(-0.8, -40, 8.0, 48); g.fill();
        },
        2.4
      );
      tracePoly(
        [[-1.0, -31.8], [2.8, -26.2], [-1.0, -20.5], [-4.8, -26.2]],
        "#78f0e2",
        () => {
          g.fillStyle = "rgba(255, 255, 255, " + gemPulse.toFixed(2) + ")";
          g.beginPath(); polyPath([[-1.0, -31.8], [-1.0, -26.2], [-4.8, -26.2]]); g.fill();
          g.fillStyle = "#3ba89e";
          g.beginPath(); polyPath([[-1.0, -26.2], [2.8, -26.2], [-1.0, -20.5]]); g.fill();
        },
        1.7
      );
    } else if (id === "cyclops") {
      // Arcane Cyclops Sniper with Crosshair Target Eye traced from grids_batch2.png (top-left)
      const reticleRot = t * 0.9;

      // Pointed ears
      tracePoly([[-10.5, -18.5], [-21.0, -20.8], [-15.2, -10.8], [-9.5, -10.5]], "#8b69bf", () => {
        g.fillStyle = "#5c3f8a"; g.beginPath(); polyPath([[-18.5, -18.5], [-10.5, -14.0], [-14.8, -10.8]]); g.fill();
      }, 2.4);
      tracePoly([[16.2, -20.2], [20.4, -21.6], [17.4, -12.5], [14.5, -13.5]], "#634594", null, 2.2);

      // Far Right Curved Obsidian Horn + Gold Ring
      drawLayeredShape(
        () => {
          g.moveTo(11.0, -31.2);
          g.quadraticCurveTo(21.8, -33.5, 19.5, -39.5);
          g.quadraticCurveTo(17.5, -42.5, 10.6, -45.2);
          g.quadraticCurveTo(8.5, -39.5, 13.5, -35.8);
          g.closePath();
        },
        "#382c4a",
        () => { g.fillStyle = "#614e7d"; g.beginPath(); g.ellipse(15.2, -38.5, 3.2, 5.2, -0.3, 0, TAU); g.fill(); },
        2.3
      );
      tracePoly([[9.5, -31.8], [13.2, -33.5], [16.8, -28.8], [14.2, -26.8]], "#f2c14e", null, 2.0);

      // Near Left Curved Obsidian Horn + Gold Collar Ring
      drawLayeredShape(
        () => {
          g.moveTo(-12.2, -25.8);
          g.bezierCurveTo(-24.2, -29.0, -26.8, -38.8, -13.0, -45.8);
          g.bezierCurveTo(-18.5, -38.0, -16.8, -33.2, -9.2, -31.2);
          g.closePath();
        },
        "#382c4a",
        () => { g.fillStyle = "#614e7d"; g.beginPath(); g.ellipse(-18.2, -36.5, 4.0, 7.0, 0.35, 0, TAU); g.fill(); },
        2.4
      );
      drawLayeredShape(
        () => {
          g.moveTo(-14.5, -23.0); g.quadraticCurveTo(-8.5, -24.8, -8.5, -31.8);
          g.lineTo(-11.8, -32.2); g.quadraticCurveTo(-11.5, -26.8, -16.2, -25.4); g.closePath();
        },
        "#f2c14e",
        () => { g.fillStyle = "#fff2a8"; g.beginPath(); g.rect(-13, -32, 5, 5); g.fill(); },
        2.1
      );

      // Sculpted Purple Cyclops Cranium & Jaw
      drawLayeredShape(
        () => {
          g.moveTo(-11.5, -26.8);
          g.bezierCurveTo(-5.0, -35.8, 10.5, -35.8, 15.8, -26.8);
          g.lineTo(17.6, -13.5);
          g.lineTo(14.5, -4.5);
          g.lineTo(13.2, 4.5);
          g.quadraticCurveTo(6.5, 6.2, 1.5, 5.5);
          g.lineTo(-10.5, -2.2);
          g.lineTo(-12.8, -11.8);
          g.closePath();
        },
        "#9978cc",
        () => {
          g.fillStyle = "#cfb8f7";
          g.beginPath(); g.ellipse(1.5, -29.5, 11.5, 4.8, 0.05, 0, TAU); g.fill();
          g.fillStyle = "#674996";
          g.beginPath(); polyPath([[-14, -22], [-7.5, -22], [-5.2, 6.5], [-14, 6.5]]); g.fill();
          g.beginPath(); polyPath([[13.5, -24], [19, -24], [19, 6.5], [11.5, 6.5]]); g.fill();
        },
        2.6
      );

      // HERO FEATURE: Massive Ruby Sniper Eye with Golden Crosshair Target Reticle!
      const ex = 6.2, ey = -17.5, aim = (action?.aim||0)*2.1;
      drawLayeredShape(
        () => g.ellipse(ex, ey, 8.8, 6.8, 0, 0, TAU),
        "#fff7de",
        () => {
          g.fillStyle = "#dbd0b4"; g.beginPath(); g.rect(ex - 10, ey - 8, 20, 3.2); g.fill();
          // Ruby iris
          g.fillStyle = "#a81a2b"; g.beginPath(); g.arc(ex + 1.5 + aim, ey, 5.0, 0, TAU); g.fill();
          g.fillStyle = "#eb3648"; g.beginPath(); g.arc(ex + 1.5 + aim, ey, 4.0, 0, TAU); g.fill();
          // Golden target reticle + rotating crosshair ticks
          g.save();
          g.translate(ex + 1.5 + aim, ey);
          g.rotate(reticleRot);
          g.strokeStyle = "#ffe066"; g.lineWidth = 1.25;
          g.beginPath(); g.arc(0, 0, 2.9, 0, TAU); g.stroke();
          g.beginPath();
          g.moveTo(-4.6, 0); g.lineTo(-1.8, 0);
          g.moveTo(1.8, 0); g.lineTo(4.6, 0);
          g.moveTo(0, -4.6); g.lineTo(0, -1.8);
          g.moveTo(0, 1.8); g.lineTo(0, 4.6);
          g.stroke();
          g.restore();
          g.fillStyle = "#2b0a14"; g.beginPath(); g.arc(ex + 1.5 + aim, ey, 1.25, 0, TAU); g.fill();
          g.fillStyle = "#ffffff"; g.beginPath(); g.arc(ex - 0.5, ey - 2.2, 1.25, 0, TAU); g.fill();
        },
        2.3
      );

      // Heavy Sculpted Dark-Purple Brow Hood overhanging eye
      drawLayeredShape(
        () => {
          g.moveTo(-6.2, -24.5);
          g.quadraticCurveTo(1.0, -27.5, 10.5, -23.4);
          g.lineTo(16.8, -26.5);
          g.lineTo(16.0, -21.8);
          g.lineTo(10.0, -19.8);
          g.quadraticCurveTo(1.0, -23.0, -6.2, -21.8);
          g.closePath();
        },
        "#38294a",
        () => { g.fillStyle = "#634c80"; g.beginPath(); polyPath([[-5, -25.5], [10.5, -22.5], [16, -25.5], [15.5, -23.8], [10.2, -21.2], [-4.5, -23.8]]); g.fill(); },
        2.1
      );

      // Confident Sly Fanged Smirk
      g.strokeStyle = OUTLINE; g.lineWidth = 2.2; g.lineCap = "round";
      g.beginPath(); g.moveTo(-2.0, -6.8); g.quadraticCurveTo(6.5, -1.5, 14.2, -5.8); g.stroke();
      tracePoly([[1.2, -5.4], [2.6, -9.2], [4.2, -4.2]], "#fff9eb", null, 1.4);
      tracePoly([[11.6, -4.6], [13.6, -8.8], [14.2, -4.2]], "#fff9eb", null, 1.4);
    } else if (id === "bat") {
      // Feral Gothic Vampire Bat traced from grids_batch2.png (top-right)
      // Far right tall notched gothic bat ear
      drawLayeredShape(
        () => {
          g.moveTo(5.8, -24.2);
          g.quadraticCurveTo(10.2, -37.2, 19.6, -44.2);
          g.lineTo(17.8, -35.5); g.lineTo(19.2, -33.2); g.lineTo(17.5, -30.5);
          g.quadraticCurveTo(19.5, -23.5, 14.5, -17.5);
          g.closePath();
        },
        "#785ca1",
        () => {
          g.fillStyle = "#c96e91";
          g.beginPath(); polyPath([[11.2, -25.0], [17.8, -39.5], [16.5, -22.0]]); g.fill();
          g.fillStyle = "#944061";
          g.beginPath(); polyPath([[14.5, -24.0], [18.5, -36.0], [18.0, -21.0]]); g.fill();
        },
        2.5
      );

      // Near left tall notched gothic bat ear
      drawLayeredShape(
        () => {
          g.moveTo(-12.0, -14.2);
          g.quadraticCurveTo(-21.8, -21.8, -22.2, -31.5);
          g.lineTo(-19.5, -33.5);
          g.lineTo(-22.8, -43.5);
          g.quadraticCurveTo(-9.5, -36.5, -4.2, -24.2);
          g.closePath();
        },
        "#856aad",
        () => {
          g.fillStyle = "#d17598";
          g.beginPath();
          g.moveTo(-11.2, -16.8);
          g.quadraticCurveTo(-19.8, -22.5, -19.5, -31.0);
          g.lineTo(-17.8, -33.0);
          g.lineTo(-19.8, -39.8);
          g.quadraticCurveTo(-10.5, -33.5, -7.8, -22.5);
          g.closePath();
          g.fill();
          g.fillStyle = "#9e486a";
          g.beginPath(); polyPath([[-19, -28], [-10, -26], [-11, -15], [-21, -20]]); g.fill();
        },
        2.5
      );

      // Feral Vampire Bat Head + Swept Spiky Cheek Fur Tufts
      drawLayeredShape(
        () => {
          g.moveTo(-4.2, -24.2);
          g.lineTo(-2.5, -27.5); g.lineTo(0.2, -24.8); g.lineTo(2.4, -29.8); g.lineTo(6.2, -24.5);
          g.lineTo(14.5, -17.5);
          g.lineTo(20.2, -16.8); g.lineTo(16.2, -12.0);
          g.lineTo(20.6, -9.2);  g.lineTo(14.5, -4.5);
          g.lineTo(10.0, 4.8);
          g.quadraticCurveTo(4.2, 6.6, -1.8, 3.2);
          g.lineTo(-11.5, -1.5);
          g.lineTo(-19.2, -1.0); // lower cheek fur spike
          g.lineTo(-15.0, -6.5);
          g.lineTo(-22.2, -13.2); // mid cheek fur spike
          g.lineTo(-12.8, -13.4);
          g.lineTo(-13.8, -18.5);
          g.lineTo(-8.8, -18.2);
          g.closePath();
        },
        "#856aad",
        () => {
          g.fillStyle = "#b59ae0";
          g.beginPath(); polyPath([[-4, -25], [6, -25], [12, -18], [-8, -18]]); g.fill();
          g.fillStyle = "#5a4180";
          g.beginPath(); polyPath([[-22, -13], [-10, -10], [-2, 6], [-20, 4]]); g.fill();
          g.beginPath(); polyPath([[14, -18], [22, -18], [22, 6], [8, 6]]); g.fill();
        },
        2.6
      );

      // Fierce Glowing Amber Predator Eyes under angry V-brows
      drawLayeredShape(
        () => {
          g.moveTo(-4.6, -17.6); g.lineTo(4.0, -13.0);
          g.quadraticCurveTo(0.5, -10.2, -3.8, -12.8); g.closePath();
        },
        "#ffd13d",
        () => {
          g.fillStyle = "#d9861a"; g.beginPath(); g.rect(-5, -13.2, 10, 4); g.fill();
          g.fillStyle = "#191620"; g.beginPath(); g.ellipse(-0.5, -14.2, 0.85, 2.5, 0.05, 0, TAU); g.fill();
          g.fillStyle = "#ffffff"; g.beginPath(); g.arc(-2.0, -15.2, 0.9, 0, TAU); g.fill();
        },
        1.8
      );
      drawLayeredShape(
        () => {
          g.moveTo(14.4, -17.4); g.lineTo(10.0, -13.2);
          g.quadraticCurveTo(13.2, -10.6, 14.8, -13.8); g.closePath();
        },
        "#ffd13d",
        () => {
          g.fillStyle = "#d9861a"; g.beginPath(); g.rect(9, -13.2, 7, 4); g.fill();
          g.fillStyle = "#191620"; g.beginPath(); g.ellipse(12.6, -14.2, 0.8, 2.4, -0.05, 0, TAU); g.fill();
        },
        1.8
      );
      g.strokeStyle = OUTLINE; g.lineWidth = 2.4; g.lineCap = "round";
      g.beginPath();
      g.moveTo(-6.2, -18.2); g.lineTo(4.6, -12.8);
      g.moveTo(15.6, -18.2); g.lineTo(9.8, -13.0);
      g.stroke();

      // Iconic Upturned Bat Diamond Leaf-Nose
      drawLayeredShape(
        () => {
          g.moveTo(7.8, -15.2);
          g.quadraticCurveTo(12.0, -11.5, 11.4, -7.8);
          g.quadraticCurveTo(7.8, -5.8, 4.2, -7.8);
          g.quadraticCurveTo(3.6, -11.5, 7.8, -15.2);
          g.closePath();
        },
        "#b56589",
        () => { g.fillStyle = "#753554"; g.beginPath(); g.rect(7.8, -16, 5, 11); g.fill(); },
        2.0
      );
      g.fillStyle = "#26101d";
      g.beginPath(); g.ellipse(6.2, -9.6, 0.9, 1.5, -0.25, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(9.4, -9.6, 0.9, 1.5, 0.25, 0, TAU); g.fill();

      // Snarling Open Bat Mouth + Crimson Tongue + Long Twin Vampire Fangs
      const drain=action?.drain||0;
      g.save();g.translate(0,-6);g.scale(1,1+drain*.58);g.translate(0,6);
      drawLayeredShape(
        () => {
          g.moveTo(-2.8, -6.2);
          g.quadraticCurveTo(4.2, -2.5, 13.5, -5.5);
          g.quadraticCurveTo(11.5, 3.2, 5.2, 3.8);
          g.quadraticCurveTo(0.2, 3.2, -2.8, -6.2);
          g.closePath();
        },
        "#3b1426",
        () => {
          g.fillStyle = "#b5364a";
          g.beginPath(); g.ellipse(5.5, 2.2, 5.2, 2.8, 0, 0, TAU); g.fill();
        },
        2.1
      );
      // Lower tiny teeth + upper prominent vampire fangs
      tracePoly([[2.6, 2.8], [4.2, -0.2], [5.4, 3.2]], "#fff8eb", null, 1.2);
      tracePoly([[7.5, 3.0], [9.2, 0.0], [10.0, 2.8]], "#fff8eb", null, 1.2);
      tracePoly([[0.5, -4.6], [2.6, 1.5], [4.6, -3.2]], "#fff9eb", null, 1.4);
      tracePoly([[9.6, -3.6], [11.2, 1.4], [13.2, -5.0]], "#fff9eb", null, 1.4);
      g.restore();
    } else if (id === "bomb") {
      drawBombFuse(action?.fuse,t);

      // 2. Tilted Burnished-Brass Fuse Collar on top
      drawLayeredShape(
        () => {
          g.moveTo(-7.0, -33.2);
          g.lineTo(-4.8, -38.8);
          g.quadraticCurveTo(1.2, -40.2, 6.6, -36.5);
          g.lineTo(6.2, -30.8);
          g.quadraticCurveTo(-0.5, -29.8, -7.0, -33.2);
          g.closePath();
        },
        "#e6af40",
        () => {
          g.fillStyle = "#fff1a8"; g.beginPath(); polyPath([[-5, -39], [6.8, -37], [6.5, -34.2], [-6.2, -36.0]]); g.fill();
          g.fillStyle = "#9e6616"; g.beginPath(); polyPath([[1.5, -40], [8, -40], [8, -30], [1.5, -30]]); g.fill();
        },
        2.4
      );

      // Far-right iron lug peeking out
      tracePoly([[17.5, -20.2], [20.6, -18.8], [20.4, -9.8], [17.2, -9.0]], "#474d5e", null, 2.2);

      // 3. Heavy Cast-Iron Bomb Sphere
      drawLayeredShape(
        () => g.arc(-1.0, -15.4, 20.0, 0, TAU),
        "#3e4454",
        () => {
          // Metallic specular highlight & curved rim
          g.fillStyle = "#6c7691";
          g.beginPath(); g.ellipse(-8.5, -25.8, 6.2, 3.2, -0.55, 0, TAU); g.fill();
          g.beginPath(); g.arc(6.5, -25.5, 2.5, 0, TAU); g.fill();
          // Curved cast-iron seam arc
          g.strokeStyle = "#222530"; g.lineWidth = 2.0;
          g.beginPath(); g.arc(10.0, -12.0, 22.0, Math.PI * 0.72, Math.PI * 1.48); g.stroke();
          // Hard bottom-right shadow crescent
          g.fillStyle = "#242733";
          g.beginPath(); g.arc(2.8, -11.8, 20.5, 0, TAU);
          g.arc(-4.5, -18.5, 19.2, 0, TAU, true); g.fill("evenodd");
        },
        2.7
      );
      // Small iron rivets along left seam
      for (const [rx, ry] of [[-11.2, -26.5], [-14.2, -21.5], [-12.0, -4.5]]) {
        g.fillStyle = "#6e7791"; g.strokeStyle = OUTLINE; g.lineWidth = 1.2;
        g.beginPath(); g.arc(rx, ry, 1.35, 0, TAU); g.fill(); g.stroke();
      }
      // Bolted Left Iron Cheek Lug Plate
      drawLayeredShape(
        () => {
          g.moveTo(-21.2, -19.8);
          g.lineTo(-12.2, -17.8);
          g.lineTo(-11.8, -7.2);
          g.lineTo(-20.2, -8.5);
          g.quadraticCurveTo(-22.2, -14.0, -21.2, -19.8);
          g.closePath();
        },
        "#61697d",
        () => {
          g.fillStyle = "#8f9ab5"; g.beginPath(); polyPath([[-21.5, -20], [-12, -18], [-12, -15], [-21.5, -17]]); g.fill();
          g.fillStyle = "#3c4150"; g.beginPath(); polyPath([[-22, -11], [-11, -11], [-11, -6], [-22, -6]]); g.fill();
        },
        2.3
      );
      for (const [rx, ry] of [[-15.2, -15.6], [-15.0, -10.5]]) {
        g.fillStyle = "#b0bdd9"; g.strokeStyle = OUTLINE; g.lineWidth = 1.2;
        g.beginPath(); g.arc(rx, ry, 1.3, 0, TAU); g.fill(); g.stroke();
      }

      // 4. Carved Fiery Glowing Furnace Face (Bright Glowing Eyes + Jagged Magma Grin!)
      drawLayeredShape(
        () => {
          g.moveTo(-5.2, -18.8); g.lineTo(3.4, -13.2);
          g.quadraticCurveTo(-1.0, -9.4, -5.2, -14.2); g.closePath();
        },
        "#ff6824",
        () => { g.fillStyle = "#ffef70"; g.beginPath(); g.ellipse(-1.0, -14.2, 3.0, 1.8, 0.35, 0, TAU); g.fill(); },
        1.7
      );
      drawLayeredShape(
        () => {
          g.moveTo(14.0, -18.4); g.lineTo(7.4, -13.2);
          g.quadraticCurveTo(11.4, -9.8, 14.4, -14.0); g.closePath();
        },
        "#ff6824",
        () => { g.fillStyle = "#ffef70"; g.beginPath(); g.ellipse(11.2, -14.2, 2.6, 1.6, -0.35, 0, TAU); g.fill(); },
        1.7
      );
      g.strokeStyle = OUTLINE; g.lineWidth = 2.2; g.lineCap = "round";
      g.beginPath();
      g.moveTo(-6.4, -19.6); g.lineTo(4.2, -12.8);
      g.moveTo(15.4, -19.2); g.lineTo(6.8, -12.8);
      g.stroke();

      // Jagged Glowing Magma Jack-o-Furnace Grin (brighter core + cleaner 1.7px stroke!)
      drawLayeredShape(
        () => {
          g.moveTo(-9.0, -10.2);
          g.lineTo(-4.0, -3.8); g.lineTo(-0.5, -7.8);
          g.lineTo(3.0, -2.4);  g.lineTo(6.5, -7.2);
          g.lineTo(9.8, -2.8);  g.lineTo(12.8, -7.4);
          g.lineTo(15.8, -10.6);
          g.lineTo(13.4, -1.6); g.lineTo(9.8, 1.6);
          g.lineTo(6.2, -2.4);  g.lineTo(3.0, 2.2);
          g.lineTo(-1.0, -2.4); g.lineTo(-4.6, 1.0);
          g.lineTo(-8.2, -4.0);
          g.closePath();
        },
        "#ff6824",
        () => {
          g.strokeStyle = "#fff175"; g.lineWidth = 3.2; g.lineJoin = "round";
          g.beginPath();
          g.moveTo(-6.8, -5.2); g.lineTo(-4.0, -1.4); g.lineTo(-0.5, -5.2);
          g.lineTo(3.0, 0.2);  g.lineTo(6.5, -4.6); g.lineTo(9.8, -0.4); g.lineTo(13.4, -4.8);
          g.stroke();
        },
        1.7
      );
    } else if (id === "gold_head") {
      // Prestigious 777 Jackpot Ancestral Brass Clockwork Automaton traced from grids_batch2.png (bottom-right)
      const keyWobble = Math.sin(t * 3.0) * 0.14;
      const gearSpin = t * 1.1;

      // 1. Oscillating Solid Machined Golden Butterfly Wind-Up Key (fused cleanly onto central stem!)
      g.save();
      g.translate(-1.5, -36.5);
      g.rotate(keyWobble);
      g.translate(1.5, 36.5);
      // Unified butterfly outline (stem + joined twin bow loops)
      tracePoly([[-4.2, -35.0], [-4.2, -44.2], [1.2, -44.2], [1.2, -35.0]], "#e6af3e", () => {
        g.fillStyle = "#fff1a8"; g.beginPath(); g.rect(-4.2, -44.2, 2.2, 9.5); g.fill();
      }, 2.2);
      // Connecting bridge bar between the two bow loops
      tracePoly([[-9.0, -47.2], [6.0, -47.2], [6.0, -42.6], [-9.0, -42.6]], "#f2c14e", null, 2.1);
      for (const kx of [-7.5, 4.5]) {
        drawLayeredShape(
          () => g.arc(kx, -44.8, 5.8, 0, TAU),
          "#f2c14e",
          () => {
            g.fillStyle = "#fff6bd"; g.beginPath(); g.arc(kx - 1.5, -46.4, 3.8, 0, TAU); g.fill();
            g.fillStyle = "#b57618"; g.beginPath(); g.arc(kx + 2.4, -42.8, 4.2, 0, TAU); g.fill();
          },
          2.2
        );
        g.fillStyle = "#2a2236"; g.strokeStyle = OUTLINE; g.lineWidth = 1.9;
        g.beginPath(); g.arc(kx, -44.8, 2.2, 0, TAU); g.fill(); g.stroke();
      }
      // Clean stem cap overlapping center bridge seam
      tracePoly([[-3.6, -35.2], [-3.6, -42.8], [0.6, -42.8], [0.6, -35.2]], "#f2c14e", () => {
        g.fillStyle = "#fff4b3"; g.beginPath(); g.rect(-3.6, -42.8, 1.8, 8.0); g.fill();
      }, 1.8);
      g.restore();

      // Far-right ear lug
      tracePoly([[17.2, -17.8], [20.4, -16.8], [20.2, -11.2], [17.0, -10.5]], "#ba7c1c", null, 2.2);

      // 2. Domed Brass Crown Cap Top
      drawLayeredShape(
        () => {
          g.moveTo(-17.8, -28.0);
          g.bezierCurveTo(-15.5, -36.8, 7.5, -38.8, 13.8, -27.5);
          g.closePath();
        },
        "#ebba49",
        () => {
          g.fillStyle = "#fff6bd"; g.beginPath(); g.ellipse(-4.5, -33.8, 8.5, 3.2, -0.1, 0, TAU); g.fill();
          g.fillStyle = "#b57618"; g.beginPath(); g.rect(5.5, -38, 10, 12); g.fill();
        },
        2.5
      );

      // 3. Recessed Dark-Bronze Optical Faceplate (drawn before jaw guard & visor rim)
      tracePoly(
        [[-11.5, -20.5], [17.8, -20.5], [17.0, -4.5], [-9.5, -3.5]],
        "#7d5630",
        () => {
          g.fillStyle = "#4d3117"; g.beginPath(); g.rect(-12, -21, 32, 4.5); g.fill();
          g.beginPath(); polyPath([[-11.5, -14], [-3, -10], [-3, -3], [-11.5, -3]]); g.fill();
          g.fillStyle = "#a37544"; g.beginPath(); polyPath([[6.5, -18], [9.8, -18], [9.2, -10], [6.0, -10]]); g.fill();
        },
        2.3
      );

      // Twin Luminous Arcane-Cyan Optical Lenses
      for (const [ex, rx] of [[1.4, 4.1], [13.2, 3.5]]) {
        g.fillStyle = "#362010"; g.strokeStyle = OUTLINE; g.lineWidth = 2.0;
        g.beginPath(); g.ellipse(ex, -15.8, rx + 1.1, 4.6, 0, 0, TAU); g.fill(); g.stroke();
        drawLayeredShape(
          () => g.ellipse(ex, -15.8, rx, 3.6, 0, 0, TAU),
          "#5ee6ff",
          () => {
            g.fillStyle = "#d9fdff"; g.beginPath(); g.arc(ex - 0.6, -16.6, rx * 0.52, 0, TAU); g.fill();
            g.fillStyle = "#ffffff"; g.beginPath(); g.arc(ex - 1.2, -17.4, 1.1, 0, TAU); g.fill();
          },
          1.6
        );
      }

      // 4. Royal 3-Point Golden Crown Brow + Visor Bar
      drawLayeredShape(
        () => {
          g.moveTo(-18.8, -28.5);
          g.lineTo(-7.2, -27.2);
          g.lineTo(-2.5, -31.8);
          g.lineTo(2.0, -27.8);
          g.lineTo(7.2, -34.2);
          g.lineTo(11.6, -27.6);
          g.lineTo(15.4, -33.0);
          g.lineTo(18.5, -26.5);
          g.lineTo(18.5, -21.8);
          g.lineTo(-10.2, -21.8);
          g.lineTo(-18.8, -18.5);
          g.closePath();
        },
        "#f2c14e",
        () => {
          g.fillStyle = "#fff6bd"; g.beginPath(); polyPath([[2, -35], [16, -35], [18, -24], [6, -24]]); g.fill();
          g.fillStyle = "#b87a18"; g.beginPath(); polyPath([[-19, -29], [-8, -29], [-8, -18], [-19, -18]]); g.fill();
        },
        2.5
      );
      // Thick horizontal visor brow rim bar
      tracePoly(
        [[-8.5, -22.6], [19.2, -22.6], [19.2, -19.2], [-8.5, -19.2]],
        "#f5c856",
        () => { g.fillStyle = "#fff8c4"; g.beginPath(); g.rect(-8.5, -22.6, 28, 1.4); g.fill(); },
        2.2
      );

      // 5. Chiseled Brass Knight Jaw-Guard & 3-Vent Chin Grille
      drawLayeredShape(
        () => {
          g.moveTo(-15.5, -18.5);
          g.lineTo(-10.2, -18.5);
          g.lineTo(-7.5, -5.8);
          g.lineTo(0.2, -5.2);
          g.lineTo(4.0, -10.4);
          g.lineTo(15.6, -10.4);
          g.lineTo(18.6, -5.5);
          g.lineTo(16.6, 4.6);
          g.lineTo(1.8, 5.8);
          g.lineTo(-10.8, 0.2);
          g.closePath();
        },
        "#ebba49",
        () => {
          g.fillStyle = "#fff5b8"; g.beginPath(); polyPath([[1.5, -10.5], [16.5, -10.5], [16.5, 5.8], [1.5, 5.8]]); g.fill();
          g.fillStyle = "#b57618"; g.beginPath(); polyPath([[-16, -19], [-5, -19], [-1, 6], [-16, 6]]); g.fill();
          g.fillStyle = "#f2c14e"; g.beginPath(); polyPath([[2.5, -9.2], [15.0, -9.2], [14.5, 4.5], [2.2, 5.0]]); g.fill();
        },
        2.6
      );
      // 3 Crisp dark recessed vertical jaw vent slots
      for (const vx of [5.8, 9.6, 13.4]) {
        g.fillStyle = "#362010"; g.strokeStyle = OUTLINE; g.lineWidth = 1.4;
        g.beginPath(); g.roundRect(vx - 1.1, -7.2, 2.2, 9.2, 0.9); g.fill(); g.stroke();
      }
      // Cheek rivet dot
      g.fillStyle = "#362010"; g.beginPath(); g.arc(-9.2, -2.5, 1.1, 0, TAU); g.fill();

      // 6. Rotating Toothed Brass Cogwheel Ear on left side!
      g.save();
      g.translate(-18.2, -14.8);
      g.rotate(gearSpin);
      drawLayeredShape(
        () => {
          const teeth = 8;
          for (let i = 0; i < teeth; i++) {
            const a0 = (i * TAU) / teeth;
            const a1 = a0 + 0.16;
            const a2 = a0 + 0.40;
            const a3 = a0 + 0.56;
            const pts = [
              [Math.cos(a0) * 5.2, Math.sin(a0) * 5.2],
              [Math.cos(a1) * 7.4, Math.sin(a1) * 7.4],
              [Math.cos(a2) * 7.4, Math.sin(a2) * 7.4],
              [Math.cos(a3) * 5.2, Math.sin(a3) * 5.2]
            ];
            pts.forEach(([px, py], idx) => {
              if (i === 0 && idx === 0) g.moveTo(px, py); else g.lineTo(px, py);
            });
          }
          g.closePath();
        },
        "#d99c30",
        () => { g.fillStyle = "#945e12"; g.beginPath(); g.rect(-8, 1.5, 16, 8); g.fill(); },
        2.1
      );
      g.fillStyle = "#593818"; g.strokeStyle = OUTLINE; g.lineWidth = 1.8;
      g.beginPath(); g.arc(0, 0, 2.5, 0, TAU); g.fill(); g.stroke();
      g.restore();
    } else if (id === "mimic") {
      // Treasure Chest Mimic (exact perfected vector trace!)
      const bob = Math.sin(t * 4.5) * 2.0;
      const lidRot = -Math.sin(t * 3.0) * 0.035;

      g.save();
      g.translate(-19.8, -16.0); g.rotate(lidRot * 0.65); g.translate(19.8, 16.0);
      g.lineCap = "round"; g.lineJoin = "round";
      const stalkPath = () => {
        g.beginPath(); g.moveTo(3.5, -35.5); g.bezierCurveTo(6.5, -48.5, 21.5, -48.5, 24.8, -37.2 + bob);
      };
      g.strokeStyle = OUTLINE; g.lineWidth = 6.6; stalkPath(); g.stroke();
      g.strokeStyle = "#854f25"; g.lineWidth = 3.6; stalkPath(); g.stroke();
      g.strokeStyle = "#c48349"; g.lineWidth = 1.5;
      g.save(); g.translate(-0.6, -0.6); stalkPath(); g.stroke(); g.restore();
      const cx = 25.2, cy = -35.2 + bob;
      drawLayeredShape(
        () => g.arc(cx, cy, 4.9, 0, TAU),
        "#ffd942",
        () => {
          g.fillStyle = "#cc8a1a"; g.beginPath(); g.arc(cx + 2.2, cy + 2.0, 4.9, 0, TAU); g.fill();
          g.fillStyle = "#ffd942"; g.beginPath(); g.arc(cx - 0.5, cy - 0.6, 3.8, 0, TAU); g.fill();
          g.fillStyle = "#fff9c2"; g.beginPath(); g.arc(cx - 1.6, cy - 1.8, 1.5, 0, TAU); g.fill();
        },
        2.4
      );
      g.restore();

      const openLift = Math.max(0, -lidRot) * 34;
      tracePoly(
        [[-19.8, -16.0], [-7.5, -24.0 - openLift * 0.4], [18.8, -26.5 - openLift], [17.0, -18.0], [19.8, -13.5], [-6.0, -10.5]],
        "#21121e", null, 2.4
      );
      const eyeY = -openLift * 0.26;
      g.save();
      g.fillStyle = "rgba(255, 232, 74, 0.28)";
      g.beginPath(); g.ellipse(-0.2, -18.8 + eyeY, 5.4, 3.3, 0.2, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(9.8, -20.2 + eyeY, 5.0, 3.1, -0.3, 0, TAU); g.fill();
      g.fillStyle = "#ffef5c";
      g.beginPath(); g.moveTo(-3.6, -21.0 + eyeY); g.lineTo(3.2, -18.4 + eyeY); g.quadraticCurveTo(0.2, -15.2 + eyeY, -3.6, -21.0 + eyeY); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(12.4, -22.4 + eyeY); g.lineTo(6.8, -19.2 + eyeY); g.quadraticCurveTo(10.6, -16.6 + eyeY, 12.4, -22.4 + eyeY); g.closePath(); g.fill();
      g.restore();

      tracePoly([[-5.2, -10.2], [-2.6, -17.4], [0.2, -10.8]], "#fff9eb", null, 1.45);
      tracePoly([[0.6, -11.0], [2.8, -16.4], [5.2, -11.4]], "#fff9eb", null, 1.45);
      tracePoly([[17.4, -13.6], [19.8, -19.6], [21.8, -13.4]], "#fff9eb", null, 1.45);

      tracePoly(
        [[-20.8, -15.4], [-6.0, -10.4], [-6.0, 6.8], [-20.8, 1.6]],
        "#d4952c",
        () => {
          g.fillStyle = "#fad060"; g.beginPath(); polyPath([[-20.8, -15.4], [-6.0, -10.4], [-6.0, -7.8], [-20.8, -12.8]]); g.fill();
          g.fillStyle = "#9c6016"; g.beginPath(); polyPath([[-20.8, -1.2], [-6.0, 3.8], [-6.0, 6.8], [-20.8, 1.6]]); g.fill();
        },
        2.6
      );
      tracePoly([[-17.4, -10.8], [-9.4, -8.0], [-9.4, 2.2], [-17.4, -0.6]], "#824e28", null, 1.6);

      tracePoly(
        [[-6.0, -10.4], [22.2, -13.0], [22.2, 3.4], [-6.0, 6.8]],
        "#f2c149",
        () => {
          g.fillStyle = "#fff4b3"; g.beginPath(); polyPath([[-6.0, -10.4], [22.2, -13.0], [22.2, -10.2], [-6.0, -7.6]]); g.fill();
          g.fillStyle = "#bf811c"; g.beginPath(); polyPath([[17.5, -13.0], [22.8, -13.0], [22.8, 3.8], [17.5, 4.4]]); g.fill();
        },
        2.6
      );
      tracePoly(
        [[-1.8, -6.8], [18.4, -9.0], [18.4, 0.2], [-1.8, 2.6]],
        "#a66939",
        () => { g.fillStyle = "#804d26"; g.beginPath(); polyPath([[-2.0, -7.2], [18.8, -9.4], [18.8, -6.2], [-2.0, -4.0]]); g.fill(); },
        1.6
      );

      drawLayeredShape(
        () => {
          g.moveTo(6.6, -12.4); g.bezierCurveTo(10.8, -17.0, 18.2, -17.6, 22.8, -13.6);
          g.bezierCurveTo(26.8, -9.8, 24.4, -3.5, 19.2, -5.0);
          g.bezierCurveTo(15.6, -6.2, 14.2, -10.2, 11.4, -11.8); g.closePath();
        },
        "#eb4250",
        () => {
          g.fillStyle = "#ff8590"; g.beginPath(); g.ellipse(17.5, -13.8, 5.5, 2.2, 0.45, 0, TAU); g.fill();
          g.fillStyle = "#b02030"; g.beginPath(); g.moveTo(8, -10); g.quadraticCurveTo(17, -6, 25, -8); g.lineTo(25, -2); g.lineTo(8, -2); g.closePath(); g.fill();
        },
        2.4
      );
      g.strokeStyle = OUTLINE; g.lineWidth = 1.7; g.lineCap = "round";
      g.beginPath(); g.moveTo(14.5, -15.2); g.quadraticCurveTo(18.5, -13.0, 20.8, -10.4); g.stroke();

      tracePoly(
        [[4.6, -10.2], [14.2, -11.0], [14.2, -3.2], [9.4, 0.8], [4.6, -2.6]],
        "#f7ca4d",
        () => {
          g.fillStyle = "#fff7bd"; g.beginPath(); polyPath([[4.6, -10.2], [14.2, -11.0], [14.2, -8.5], [4.6, -7.7]]); g.fill();
          g.fillStyle = "#c2841c"; g.beginPath(); polyPath([[11.2, -11.0], [14.8, -11.0], [14.8, 1.2], [10.0, 1.2]]); g.fill();
        },
        2.2
      );
      g.fillStyle = OUTLINE;
      g.beginPath(); g.arc(9.4, -6.0, 1.75, 0, TAU); g.fill();
      g.beginPath(); polyPath([[8.4, -5.4], [10.4, -5.4], [11.2, -2.1], [7.6, -2.1]]); g.fill();

      g.save();
      g.translate(-19.8, -16.0); g.rotate(lidRot); g.translate(19.8, 16.0);
      tracePoly([[-19.8, -16.0], [-7.2, -23.0], [20.4, -25.4], [21.8, -27.4], [-6.0, -24.8], [-20.0, -17.6]], "#bd7f1c", null, 2.0);
      drawLayeredShape(
        () => {
          g.moveTo(-13.2, -34.2); g.lineTo(12.2, -36.5); g.quadraticCurveTo(18.0, -34.2, 20.5, -27.2);
          g.lineTo(-5.8, -24.6); g.quadraticCurveTo(-8.2, -31.8, -13.2, -34.2); g.closePath();
        },
        "#a86b3a",
        () => {
          g.fillStyle = "#cf8c55"; g.beginPath(); polyPath([[-13.5, -34.5], [12.5, -36.8], [14.5, -33.2], [-10.5, -30.8]]); g.fill();
          g.fillStyle = "#7d4b24"; g.beginPath(); polyPath([[-7.0, -28.0], [21.0, -30.5], [21.0, -25.8], [-7.0, -23.8]]); g.fill();
        },
        2.6
      );
      drawLayeredShape(
        () => {
          g.moveTo(10.8, -36.5); g.lineTo(15.2, -36.6); g.quadraticCurveTo(20.6, -34.0, 22.0, -27.2);
          g.lineTo(17.4, -26.8); g.quadraticCurveTo(16.0, -33.2, 10.8, -36.5); g.closePath();
        },
        "#f5c64f",
        () => { g.fillStyle = "#fff6ba"; g.beginPath(); polyPath([[10.8, -36.5], [15.5, -36.6], [18.8, -32.6], [14.6, -32.4]]); g.fill(); },
        2.2
      );
      drawLayeredShape(
        () => {
          g.moveTo(-20.0, -16.2); g.bezierCurveTo(-24.8, -24.2, -21.8, -36.2, -13.5, -34.4);
          g.lineTo(-9.6, -34.2); g.quadraticCurveTo(-5.5, -31.5, -4.2, -27.4);
          g.lineTo(18.2, -29.4); g.lineTo(22.0, -27.2); g.lineTo(-7.2, -24.4); g.lineTo(-20.0, -16.2); g.closePath();
        },
        "#f2c149",
        () => {
          g.fillStyle = "#fff5b5"; g.beginPath(); polyPath([[-14.8, -35.0], [-9.2, -34.5], [-4.8, -27.8], [-9.2, -28.2]]); g.fill();
          g.fillStyle = "#c2831d"; g.beginPath(); polyPath([[-25, -24.5], [-16, -24.5], [-16, -15], [-25, -15]]); g.fill();
        },
        2.6
      );
      drawLayeredShape(
        () => {
          g.moveTo(-18.2, -20.6); g.bezierCurveTo(-20.5, -25.4, -18.8, -31.0, -14.2, -30.4);
          g.bezierCurveTo(-11.6, -30.0, -10.2, -27.2, -10.0, -25.2); g.closePath();
        },
        "#824e28",
        () => { g.fillStyle = "#613619"; g.beginPath(); polyPath([[-21, -26], [-9, -26], [-9, -20], [-21, -20]]); g.fill(); },
        1.6
      );
      tracePoly([[-7.6, -23.8], [-4.2, -17.2], [-1.8, -24.0]], "#fff9eb", null, 1.45);
      tracePoly([[1.2, -24.4], [3.8, -19.6], [6.0, -24.8]], "#fff9eb", null, 1.45);
      tracePoly([[10.6, -25.2], [13.0, -21.2], [14.8, -25.6]], "#fff9eb", null, 1.45);
      tracePoly([[15.0, -25.6], [17.8, -19.0], [19.8, -26.0]], "#fff9eb", null, 1.45);
      g.restore();
    }
  }

  function drawHeadBack(...args) { return withRoyalPartPaint(args[0], drawHeadBackBase, args); }
  function drawHeadBackBase(id, t, action = null) {
    if (id === "royal_head") {
      const aim = action?.aim || 0, hit = action?.hit || 0, effort = action?.effort || 0;
      const plumeWave = Math.sin(t * 4.5 + (action?.gait || 0)) * (2.2 + effort * 3.5) + aim * 3 - hit * 5;
      drawRoyalPlate(
        [[-17, -18], [-15, -34], [-6, -42], [7, -42], [17, -32], [19, -17], [14, 0], [5, 5], [-5, 5], [-14, 0]],
        [[-16, -19], [-14, -34], [-6, -42], [2, -42], [-2, -14], [-14, -12]],
        [[5, -38], [17, -32], [19, -17], [14, 0], [5, 5]],
        ROYAL_STEEL, 2.5
      );
      tracePoly([[-13, -24], [0, -35], [13, -24], [11, -12], [-11, -12]], ROYAL_NAVY, null, 1.8);
      tracePoly([[-16, -21], [16, -21], [15, -16], [-15, -16]], ROYAL_GOLD, null, 1.8);
      tracePoly([[-3.5, -41], [0, -49], [3.5, -41], [0, -36]], ROYAL_GOLD, null, 1.8);
      drawLayeredShape(() => {
        g.moveTo(-4, -44); g.quadraticCurveTo(0, -49, 4, -44);
        g.bezierCurveTo(9, -32, 8 + plumeWave * .3, -10, 5 + plumeWave, 4);
        g.quadraticCurveTo(0, 7, -5 + plumeWave, 4);
        g.bezierCurveTo(-8 + plumeWave * .3, -10, -9, -32, -4, -44); g.closePath();
      }, ROYAL_CRIMSON, () => {
        g.fillStyle = ROYAL_CRIMSON_HI; g.fillRect(-5, -46, 5, 48);
        g.fillStyle = ROYAL_CRIMSON_SHADE; g.fillRect(1, -46, 9, 52);
      }, 2.2);
      return;
    }
    if (id === "cyclops") {
      // Symmetrical pointed purple ears seen from behind
      for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1);
        tracePoly([[11, -19], [21.5, -21], [16, -11], [10, -11]], "#8b69bf", () => {
          g.fillStyle = "#5c3f8a"; g.fillRect(13, -19, 8, 9);
        }, 2.3);
        g.restore();
      }
      // Twin curved obsidian horns + gold collar rings
      for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1);
        drawLayeredShape(() => {
          g.moveTo(11.5, -26.5);
          g.bezierCurveTo(23.5, -29.5, 25.5, -39.0, 12.5, -45.5);
          g.bezierCurveTo(17.5, -38.0, 16.0, -33.0, 8.8, -31.0);
          g.closePath();
        }, "#382c4a", () => {
          g.fillStyle = "#614e7d"; g.beginPath(); g.ellipse(17.5, -36.5, 3.8, 6.5, -0.35, 0, TAU); g.fill();
        }, 2.4);
        tracePoly([[9.2, -31.8], [13.0, -33.2], [16.0, -28.0], [12.5, -26.5]], "#f2c14e", null, 2.0);
        g.restore();
      }
      // Purple cranium occiput & nape
      drawLayeredShape(() => {
        g.moveTo(-14.5, -26.5);
        g.bezierCurveTo(-9.0, -35.8, 9.0, -35.8, 14.5, -26.5);
        g.lineTo(16.0, -12.5);
        g.lineTo(12.2, 3.8);
        g.quadraticCurveTo(0, 6.2, -12.2, 3.8);
        g.lineTo(-16.0, -12.5);
        g.closePath();
      }, "#9978cc", () => {
        g.fillStyle = "#cfb8f7"; g.beginPath(); g.ellipse(-2, -29.5, 10.5, 4.5, 0, 0, TAU); g.fill();
        g.fillStyle = "#674996"; g.beginPath(); polyPath([[3, -34], [18, -34], [18, 7], [2, 7]]); g.fill();
        g.fillStyle = "#5c3f8a"; g.beginPath(); polyPath([[-13, -3], [13, -3], [13, 7], [-13, 7]]); g.fill();
      }, 2.6);
      // Dark-purple rear brow-hood strap + golden clasp stud
      tracePoly([[-15.5, -23.5], [15.5, -23.5], [15.0, -17.5], [-15.0, -17.5]], "#38294a", () => {
        g.fillStyle = "#634c80"; g.fillRect(-15, -23.5, 30, 2);
      }, 2.1);
      tracePoly([[-3.5, -24.5], [3.5, -24.5], [3.0, -16.5], [-3.0, -16.5]], "#f2c14e", null, 1.7);
      return;
    }
    if (id === "janus") {
      // Faceless rear of Left/Right Split Mask: LEFT = Gold Sun back, RIGHT = Cool Teal Moon back
      const gemPulse = 0.72 + Math.sin(t * 4.5) * 0.28;
      // Twin top horns (horizontally mirrored from front)
      tracePoly([[-9.6, -31.5], [-9.8, -39.5], [-4.8, -34.2]], "#f0be4a", () => {
        g.fillStyle = "#fff1a8"; g.beginPath(); polyPath([[-9.8, -39.5], [-9.6, -31.5], [-7.2, -33.0]]); g.fill();
      }, 2.2);
      tracePoly([[6.8, -34.2], [12.2, -39.2], [11.5, -31.5]], "#f0be4a", () => {
        g.fillStyle = "#ba7b18"; g.beginPath(); polyPath([[12.2, -39.2], [9.2, -33], [11.5, -31.5]]); g.fill();
      }, 2.2);

      // 3 Radiating Golden Sun-Spikes on SCREEN-LEFT (back of right front sun half)
      tracePoly([[-12.2, -29.8], [-19.8, -31.5], [-16.8, -22.2]], "#eba93d", () => {
        g.fillStyle = "#fff0a6"; g.beginPath(); polyPath([[-12.2, -29.8], [-19.8, -31.5], [-15.5, -26.5]]); g.fill();
      }, 2.3);
      tracePoly([[-17.5, -19.8], [-23.4, -15.4], [-17.2, -10.8]], "#eba93d", () => {
        g.fillStyle = "#fff0a6"; g.beginPath(); polyPath([[-17.5, -19.8], [-23.4, -15.4], [-17.2, -15.4]]); g.fill();
      }, 2.3);
      tracePoly([[-15.5, -7.2], [-18.4, 0.8], [-11.6, -0.5]], "#d99429", null, 2.3);

      // Left Warm Gold Sun Back Half-Sphere (smooth sculpted occiput + subtle sun emblem)
      drawLayeredShape(() => {
        g.arc(1.0, -15.2, 20.8, Math.PI * 0.5, Math.PI * 1.5); g.closePath();
      }, "#eba93d", () => {
        g.fillStyle = "#ffe58f"; g.beginPath(); g.ellipse(-7.5, -23.5, 7.5, 6.2, -0.3, 0, TAU); g.fill();
        g.fillStyle = "#b57219"; g.fillRect(-22, -4.0, 24, 16);
        g.strokeStyle = "#a36312"; g.lineWidth = 2.0; g.lineCap = "round";
        g.beginPath(); g.arc(-9.5, -15.2, 6.5, Math.PI * 0.6, Math.PI * 1.4); g.stroke();
      }, 2.6);

      // Right Cool Teal Moon Back Half-Sphere (smooth sculpted occiput + subtle crescent emblem)
      drawLayeredShape(() => {
        g.arc(1.0, -15.2, 20.8, -Math.PI * 0.5, Math.PI * 0.5); g.closePath();
      }, "#63b4bd", () => {
        g.fillStyle = "#a8ecf2"; g.beginPath(); g.ellipse(9.5, -22.5, 6.5, 7.5, -0.25, 0, TAU); g.fill();
        g.fillStyle = "#3c7c87"; g.fillRect(6, -16, 17, 24);
        g.strokeStyle = "#316770"; g.lineWidth = 2.0; g.lineCap = "round";
        g.beginPath(); g.arc(10.5, -15.2, 6.0, -Math.PI * 0.4, Math.PI * 0.4); g.stroke();
      }, 2.6);

      // Golden rear meridian seam & crown clasp stud (no rear face)
      drawLayeredShape(() => {
        g.moveTo(1.0, -39.6); g.lineTo(3.4, -34.2); g.lineTo(4.2, -26.2);
        g.lineTo(3.4, 5.2); g.quadraticCurveTo(1.0, 6.8, -1.4, 5.2);
        g.lineTo(-2.2, -26.2); g.lineTo(-1.4, -34.2); g.closePath();
      }, "#f2c14e", () => {
        g.fillStyle = "#fff5b8"; g.fillRect(-4, -40, 5, 48);
        g.fillStyle = "#b87a18"; g.fillRect(1, -40, 5, 48);
      }, 2.3);
      tracePoly([[1.0, -24.5], [4.2, -19.5], [1.0, -14.5], [-2.2, -19.5]], "#78f0e2", () => {
        g.fillStyle = "rgba(255, 255, 255, " + gemPulse.toFixed(2) + ")";
        g.beginPath(); polyPath([[1.0, -24.5], [1.0, -19.5], [-2.2, -19.5]]); g.fill();
      }, 1.6);
      return;
    }
    if (id === "bat") {
      // Symmetrical tall notched gothic bat ears seen from behind (dark outer shell + cartilage ridge)
      for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1);
        drawLayeredShape(() => {
          g.moveTo(5.0, -24.0);
          g.quadraticCurveTo(10.5, -37.0, 21.0, -44.0);
          g.lineTo(18.5, -34.5); g.lineTo(21.5, -31.5);
          g.quadraticCurveTo(21.0, -22.5, 12.5, -15.5); g.closePath();
        }, "#785ca1", () => {
          g.fillStyle = "#5a4180"; g.fillRect(12, -45, 12, 32);
          g.strokeStyle = "#b59ae0"; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(9, -22); g.quadraticCurveTo(14, -30, 18, -39); g.stroke();
        }, 2.5);
        g.restore();
      }
      // Furred violet-purple occiput + cheek fur tufts
      drawLayeredShape(() => {
        g.moveTo(-6.2, -24.5); g.lineTo(-2.4, -29.8); g.lineTo(0, -25.2); g.lineTo(2.4, -29.8); g.lineTo(6.2, -24.5);
        g.lineTo(13.8, -18.5); g.lineTo(21.2, -13.2); g.lineTo(14.5, -6.5);
        g.lineTo(18.8, -1.0); g.lineTo(10.5, 3.2);
        g.quadraticCurveTo(0, 6.2, -10.5, 3.2);
        g.lineTo(-18.8, -1.0); g.lineTo(-14.5, -6.5);
        g.lineTo(-21.2, -13.2); g.lineTo(-13.8, -18.5); g.closePath();
      }, "#856aad", () => {
        g.fillStyle = "#b59ae0"; g.beginPath(); g.ellipse(-3, -21, 9, 4.5, 0, 0, TAU); g.fill();
        g.fillStyle = "#5a4180"; g.beginPath(); polyPath([[3, -29], [22, -29], [22, 7], [2, 7]]); g.fill();
        // Fur tuff creases
        g.strokeStyle = "#4b346e"; g.lineWidth = 1.8; g.lineCap = "round";
        g.beginPath();
        g.moveTo(-6, -14); g.lineTo(-2, -10); g.lineTo(2, -14);
        g.moveTo(-4, -5); g.lineTo(0, -1); g.lineTo(4, -5);
        g.stroke();
      }, 2.6);
      return;
    }
    if (id === "orc") {
      // Pointed green orc ears from behind + gold hoop earring on SCREEN-RIGHT (x > 0)
      tracePoly([[-12.0, -22.5], [-21.5, -29.0], [-17.5, -14.5], [-11.5, -14.5]], "#589139", null, 2.2);
      tracePoly([[12.0, -21.5], [25.5, -29.5], [17.0, -12.0], [11.5, -14.0]], "#6ba848", () => {
        g.fillStyle = "#437029"; g.beginPath(); polyPath([[13, -17], [22, -24], [17, -12]]); g.fill();
      }, 2.4);
      g.save();
      g.strokeStyle = OUTLINE; g.lineWidth = 4.2; g.beginPath(); g.arc(17.5, -12.4, 2.7, 0.3, TAU - 0.5); g.stroke();
      g.strokeStyle = "#f2c14e"; g.lineWidth = 1.9; g.beginPath(); g.arc(17.5, -12.4, 2.7, 0.3, TAU - 0.5); g.stroke();
      g.restore();

      // Thick muscular green orc nape & jaw base
      drawLayeredShape(() => {
        g.moveTo(-14, -24); g.lineTo(14, -24); g.lineTo(16, -6);
        g.quadraticCurveTo(15, 5, 0, 5.8); g.quadraticCurveTo(-15, 5, -16, -6); g.closePath();
      }, "#6ba848", () => {
        g.fillStyle = "#46752b"; g.fillRect(0, -24, 17, 31);
        g.strokeStyle = "#365e20"; g.lineWidth = 1.8;
        g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(0, -2, 6, -4); g.stroke();
      }, 2.6);

      // Riveted Dark-Steel War-Helm Dome + Rear Nape Guard Skirt
      drawLayeredShape(() => {
        g.moveTo(-16.8, -27.2);
        g.bezierCurveTo(-15.0, -39.2, -4.0, -42.5, 0, -42.0);
        g.bezierCurveTo(6.0, -42.5, 15.0, -38.0, 16.8, -27.2);
        g.lineTo(17.2, -16.5);
        g.quadraticCurveTo(0, -12.5, -17.2, -16.5);
        g.closePath();
      }, "#6b7485", () => {
        g.fillStyle = "#9aa7bd"; g.beginPath(); g.ellipse(-5.5, -34.0, 6.5, 4.0, -0.35, 0, TAU); g.fill();
        g.fillStyle = "#414854"; g.fillRect(3, -43, 16, 32);
      }, 2.6);
      // Center riveted crest strip down the back of the helm
      tracePoly([[-3.2, -42], [3.2, -42], [3.6, -14.5], [-3.6, -14.5]], "#8490a3", () => {
        g.fillStyle = "#525b6b"; g.fillRect(0, -42, 4, 28);
      }, 2.0);
      // Horizontal rear rim band & rivets
      tracePoly([[-17.4, -23], [17.4, -23], [17.0, -18.5], [-17.0, -18.5]], "#788396", () => {
        g.fillStyle = "#b5c3d9"; g.fillRect(-17, -23, 34, 1.8);
      }, 2.1);
      for (const [rx, ry] of [[0, -36], [0, -28], [-11, -20.8], [11, -20.8]]) {
        g.fillStyle = "#dbe4f2"; g.strokeStyle = OUTLINE; g.lineWidth = 1.2;
        g.beginPath(); g.arc(rx, ry, 1.4, 0, TAU); g.fill(); g.stroke();
      }
      return;
    }
    if (id === "bomb") {
      // Mirrored curled wick
      g.save(); g.scale(-1, 1); drawBombFuse(action?.fuse, t); g.restore();
      // Tilted brass fuse collar
      drawLayeredShape(() => {
        g.moveTo(-6.6, -30.8); g.lineTo(-6.2, -36.5);
        g.quadraticCurveTo(-1.2, -40.2, 7.0, -33.2);
        g.quadraticCurveTo(0.5, -29.8, -6.6, -30.8); g.closePath();
      }, "#e6af40", () => {
        g.fillStyle = "#fff1a8"; g.fillRect(-6, -39, 8, 4);
        g.fillStyle = "#9e6616"; g.fillRect(0, -40, 8, 10);
      }, 2.4);
      // Symmetrical bolted iron lugs on sides
      for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1);
        drawLayeredShape(() => {
          g.moveTo(12.2, -17.8); g.lineTo(21.2, -19.8);
          g.quadraticCurveTo(22.2, -14.0, 20.2, -8.5); g.lineTo(11.8, -7.2); g.closePath();
        }, "#61697d", () => {
          g.fillStyle = "#3c4150"; g.fillRect(11, -11, 12, 5);
        }, 2.2);
        g.restore();
      }
      // Heavy Cast-Iron Bomb Sphere Back
      drawLayeredShape(() => g.arc(0, -15.4, 20.0, 0, TAU), "#3e4454", () => {
        g.fillStyle = "#6c7691"; g.beginPath(); g.ellipse(-7.5, -25.8, 6.0, 3.0, -0.45, 0, TAU); g.fill();
        g.fillStyle = "#242733";
        g.beginPath(); g.arc(3.5, -11.8, 20.5, 0, TAU);
        g.arc(-4.0, -18.5, 19.2, 0, TAU, true); g.fill("evenodd");
        // Vertical riveted cast-iron mold seam down back center
        g.strokeStyle = "#222530"; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(0, -35); g.lineTo(0, 5); g.stroke();
      }, 2.7);
      // Rear riveted pressure-hatch plate + two subtle glowing furnace exhaust vents
      tracePoly([[-9, -22], [9, -22], [10, -8], [-10, -8]], "#4c5366", () => {
        g.fillStyle = "#2b303d"; g.fillRect(0, -22, 10, 14);
      }, 2.0);
      for (const vx of [-4.5, 4.5]) {
        tracePoly([[vx - 1.8, -18], [vx + 1.8, -18], [vx + 1.8, -12], [vx - 1.8, -12]], "#ff6824", () => {
          g.fillStyle = "#ffef70"; g.fillRect(vx - 0.8, -17, 1.6, 4);
        }, 1.3);
      }
      for (const [rx, ry] of [[-6.8, -19.8], [6.8, -19.8], [-6.8, -10.2], [6.8, -10.2]]) {
        g.fillStyle = "#b0bdd9"; g.strokeStyle = OUTLINE; g.lineWidth = 1.1;
        g.beginPath(); g.arc(rx, ry, 1.2, 0, TAU); g.fill(); g.stroke();
      }
      return;
    }
    if (id === "dragon_head") {
      // Griffin Eagle Head — Back view
      g.save(); g.translate(0, -4);
      for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1);
        drawLayeredShape(() => {
          g.moveTo(7, -20); g.quadraticCurveTo(19, -27, 25, -39);
          g.quadraticCurveTo(14, -31, 5, -25); g.closePath();
        }, "#cf903c", () => {
          g.fillStyle = "#f7cf78"; g.beginPath(); polyPath([[25, -39], [15, -31], [17, -27], [23, -34]]); g.fill();
        }, 2.2);
        for (const [fy, fw] of [[-16, 20], [-8, 22], [0, 17]]) {
          tracePoly([[9, fy - 3], [fw, fy - 4], [fw - 4, fy + 3], [8, fy + 4]], "#f2eadc", () => {
            g.fillStyle = "#cfc0a6"; g.fillRect(8, fy + 1, fw - 8, 3);
          }, 1.9);
        }
        g.restore();
      }
      drawLayeredShape(() => {
        g.moveTo(-13, -24); g.quadraticCurveTo(0, -30, 13, -24);
        g.lineTo(15, -6); g.lineTo(10, 5); g.lineTo(0, 7); g.lineTo(-10, 5); g.lineTo(-15, -6); g.closePath();
      }, "#f2eadc", () => {
        g.fillStyle = "#cfc0a6"; g.fillRect(1, -28, 15, 36);
        g.fillStyle = "#cf903c"; g.fillRect(-11, 2, 22, 4.5);
      }, 2.5);
      // Soft overlapping cream/gold nape feather scallops
      for (const [cy, w] of [[-21, 9], [-13, 11], [-5, 9]]) {
        drawLayeredShape(() => {
          g.moveTo(-w, cy - 2); g.quadraticCurveTo(0, cy + 5, w, cy - 2);
          g.quadraticCurveTo(0, cy + 1, -w, cy - 2); g.closePath();
        }, "#e6dbc8", null, 1.4);
      }
      g.restore();
      return;
    }
    if (id === "medusa_head") {
      const sw1 = Math.sin(t * 2.8) * 1.4, sw2 = Math.cos(t * 2.5) * 1.3;
      const drawSnakeCoil = (pts, headX, headY, headAng, headScale = 1.0) => {
        const [x0, y0, c1x, c1y, c2x, c2y] = pts;
        g.save(); g.lineCap = "round"; g.lineJoin = "round";
        const path = () => { g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(c1x, c1y, c2x, c2y, headX, headY); };
        g.strokeStyle = OUTLINE; g.lineWidth = 10.2; path(); g.stroke();
        g.strokeStyle = "#2c734c"; g.lineWidth = 5.8; path(); g.stroke();
        g.strokeStyle = "#54bd7c"; g.lineWidth = 3.2;
        g.save(); g.translate(-0.6, -0.8); path(); g.stroke(); g.restore();
        g.save(); g.translate(headX, headY); g.rotate(headAng); g.scale(headScale, headScale);
        tracePoly([[-3.2, -2.6], [1.5, -3.5], [6.4, -0.8], [6.0, 1.8], [1.2, 3.2], [-3.2, 2.4]], "#4db575", () => {
          g.fillStyle = "#2b6e49"; g.fillRect(-4, 0.6, 12, 4);
        }, 2.0);
        g.fillStyle = "#ffec52"; g.beginPath(); g.arc(1.8, -0.5, 1.25, 0, TAU); g.fill();
        g.restore(); g.restore();
      };
      // Lavender nape & pointed ears peeking below serpent mane
      tracePoly([[-16, -9], [-12, -13], [12, -13], [16, -9], [10, 4], [-10, 4]], "#9d85bf", () => {
        g.fillStyle = "#6c568f"; g.fillRect(0, -13, 16, 18);
      }, 2.3);
      // Lush dark-green inner hair-coil mass
      drawLayeredShape(() => {
        g.moveTo(-17, -14); g.bezierCurveTo(-23, -27, -13, -38, 0, -37);
        g.bezierCurveTo(13, -38, 23, -27, 17, -14);
        g.quadraticCurveTo(14, -2, 0, -1); g.quadraticCurveTo(-14, -2, -17, -14); g.closePath();
      }, "#296945", null, 2.5);
      // Back clasp of gold tiara band peeking along sides/nape
      tracePoly([[-15, -18], [15, -18], [14, -14.5], [-14, -14.5]], "#f0bf48", null, 1.8);
      // 6 Writhing Cartoon Green Vipers forming the rear mane!
      drawSnakeCoil([-4, -31, -13, -39, -20, -31], -26.5, -28.0 + sw1, Math.PI - 0.15, 0.96);
      drawSnakeCoil([4, -31, 13, -39, 20, -31], 26.5, -28.0 - sw1, 0.15, 0.96);
      drawSnakeCoil([-10, -22, -20, -22, -21, -14], -27.0, -12.0 + sw2, Math.PI + 0.12, 0.96);
      drawSnakeCoil([10, -22, 20, -22, 21, -14], 27.0, -12.0 - sw2, -0.12, 0.96);
      drawSnakeCoil([-6, -15, -14, -6, -12, 2], -18.5, 4.5 + sw1 * 0.6, Math.PI - 0.3, 0.95);
      drawSnakeCoil([6, -15, 14, -6, 12, 2], 18.5, 4.5 - sw1 * 0.6, 0.3, 0.95);
      // Central overlapping serpent coil weaving down the back
      drawSnakeCoil([0, -28, -8, -18, 8, -10], 0.5, -3.5 + sw2 * 0.5, Math.PI * .5, 0.92);
      return;
    }
    if (id === "gold_head") {
      const keyWobble = Math.sin(t * 3.0) * 0.14;
      const gearSpin = t * 1.1;
      // 1. Oscillating Golden Butterfly Wind-Up Key on top
      g.save();
      g.translate(0, -36.5); g.rotate(keyWobble); g.translate(0, 36.5);
      tracePoly([[-2.7, -35.0], [-2.7, -44.2], [2.7, -44.2], [2.7, -35.0]], "#e6af3e", null, 2.2);
      tracePoly([[-7.5, -47.2], [7.5, -47.2], [7.5, -42.6], [-7.5, -42.6]], "#f2c14e", null, 2.1);
      for (const kx of [-6.0, 6.0]) {
        drawLayeredShape(() => g.arc(kx, -44.8, 5.8, 0, TAU), "#f2c14e", () => {
          g.fillStyle = "#fff6bd"; g.beginPath(); g.arc(kx - 1.5, -46.4, 3.8, 0, TAU); g.fill();
          g.fillStyle = "#b57618"; g.beginPath(); g.arc(kx + 2.4, -42.8, 4.2, 0, TAU); g.fill();
        }, 2.2);
        g.fillStyle = "#2a2236"; g.strokeStyle = OUTLINE; g.lineWidth = 1.9;
        g.beginPath(); g.arc(kx, -44.8, 2.2, 0, TAU); g.fill(); g.stroke();
      }
      g.restore();

      // Left ear lug
      tracePoly([[-17.2, -17.8], [-20.4, -16.8], [-20.2, -11.2], [-17.0, -10.5]], "#ba7c1c", null, 2.2);

      // 2. Domed Brass Helmet Back Shell + Rear Crown Rim
      drawLayeredShape(() => {
        g.moveTo(-16.8, -28.0);
        g.bezierCurveTo(-12.5, -37.2, 12.5, -37.2, 16.8, -28.0);
        g.lineTo(17.8, -10.0);
        g.lineTo(14.5, 4.5);
        g.quadraticCurveTo(0, 6.5, -14.5, 4.5);
        g.lineTo(-17.8, -10.0); g.closePath();
      }, "#ebba49", () => {
        g.fillStyle = "#fff6bd"; g.beginPath(); g.ellipse(-4.5, -32.8, 8.5, 3.2, -0.1, 0, TAU); g.fill();
        g.fillStyle = "#b57618"; g.fillRect(3, -37, 16, 44);
      }, 2.5);
      // Rear 3-point crown rim
      tracePoly([[-18.0, -28.0], [-7, -27], [0, -32], [7, -27], [18.0, -28.0], [17.5, -22.5], [-17.5, -22.5]], "#f2c14e", () => {
        g.fillStyle = "#fff6bd"; g.fillRect(-17, -28, 20, 2.5);
      }, 2.3);

      // 3. Recessed Dark-Bronze Rear Clockwork Maintenance Plate + Spinning Mini Gear + Cyan Jewel
      tracePoly([[-11.5, -19.5], [11.5, -19.5], [10.5, 1.5], [-10.5, 1.5]], "#7d5630", () => {
        g.fillStyle = "#4d3117"; g.fillRect(-12, -20, 24, 5);
      }, 2.2);
      g.save();
      g.translate(-4.0, -9.0); g.rotate(-gearSpin * 1.4);
      drawLayeredShape(() => {
        for (let i = 0; i < 6; i++) {
          const a = (i * TAU) / 6;
          const pts = [[Math.cos(a) * 3.5, Math.sin(a) * 3.5], [Math.cos(a + .22) * 5.2, Math.sin(a + .22) * 5.2],
            [Math.cos(a + .56) * 5.2, Math.sin(a + .56) * 5.2], [Math.cos(a + .78) * 3.5, Math.sin(a + .78) * 3.5]];
          pts.forEach(([px, py], idx) => { if (i === 0 && idx === 0) g.moveTo(px, py); else g.lineTo(px, py); });
        }
        g.closePath();
      }, "#f2c14e", null, 1.6);
      g.restore();
      drawLayeredShape(() => g.arc(5.5, -9.0, 3.2, 0, TAU), "#5ee6ff", () => {
        g.fillStyle = "#ffffff"; g.beginPath(); g.arc(4.6, -10.0, 1.0, 0, TAU); g.fill();
      }, 1.5);

      // 4. Rotating Toothed Brass Cogwheel Ear now on SCREEN-RIGHT (x > 0)
      g.save();
      g.translate(18.2, -14.8); g.rotate(-gearSpin);
      drawLayeredShape(() => {
        for (let i = 0; i < 8; i++) {
          const a0 = (i * TAU) / 8;
          const pts = [[Math.cos(a0) * 5.2, Math.sin(a0) * 5.2], [Math.cos(a0 + 0.16) * 7.4, Math.sin(a0 + 0.16) * 7.4],
            [Math.cos(a0 + 0.40) * 7.4, Math.sin(a0 + 0.40) * 7.4], [Math.cos(a0 + 0.56) * 5.2, Math.sin(a0 + 0.56) * 5.2]];
          pts.forEach(([px, py], idx) => { if (i === 0 && idx === 0) g.moveTo(px, py); else g.lineTo(px, py); });
        }
        g.closePath();
      }, "#d99c30", () => { g.fillStyle = "#945e12"; g.fillRect(-8, 1.5, 16, 8); }, 2.1);
      g.fillStyle = "#593818"; g.strokeStyle = OUTLINE; g.lineWidth = 1.8;
      g.beginPath(); g.arc(0, 0, 2.5, 0, TAU); g.fill(); g.stroke();
      g.restore();
      return;
    }
    if (id === "gold_dragon_head") {
      // Sweeping twin ivory-gold horns + symmetrical 3-tier golden cheek frill spikes
      for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1);
        drawLayeredShape(() => {
          g.moveTo(7.5, -24.5);
          g.quadraticCurveTo(18.5, -31.5, 22.5, -45.8);
          g.quadraticCurveTo(13.5, -33.5, 2.5, -28.0); g.closePath();
        }, "#fff2ba", () => {
          g.fillStyle = "#d4a23d"; g.beginPath(); polyPath([[23, -44], [14, -30], [4, -25], [8, -22], [22, -32]]); g.fill();
        }, 2.4);
        g.restore();
      }
      // 3-Point Golden Sun-Crown Diadem Back
      drawLayeredShape(() => {
        g.moveTo(-13.5, -26.5); g.lineTo(-14.5, -37.2); g.lineTo(-7.5, -32.8);
        g.lineTo(0, -44.2); g.lineTo(7.5, -32.8); g.lineTo(14.5, -37.2);
        g.lineTo(13.5, -26.5); g.closePath();
      }, "#ffd94a", () => {
        g.fillStyle = "#fff8c4"; g.fillRect(-14, -44, 14, 18);
        g.fillStyle = "#c9891d"; g.fillRect(2, -44, 14, 18);
      }, 2.4);
      // Imperial Golden Skull Back + 3 Cheek Spikes on both sides + Broad Collar Base
      drawLayeredShape(() => {
        g.moveTo(-10, -26.5); g.lineTo(10, -26.5);
        g.lineTo(22.5, -24.5); g.lineTo(14.5, -16.5);
        g.lineTo(22.5, -13.5); g.lineTo(14.5, -8.5);
        g.lineTo(21.5, -1.5); g.lineTo(13.5, 7.5);
        g.quadraticCurveTo(0, 10.5, -13.5, 7.5);
        g.lineTo(-21.5, -1.5); g.lineTo(-14.5, -8.5);
        g.lineTo(-22.5, -13.5); g.lineTo(-14.5, -16.5);
        g.lineTo(-22.5, -24.5); g.closePath();
      }, "#ebb544", () => {
        g.fillStyle = "#fff4b3"; g.fillRect(-22, -26, 22, 6);
        g.fillStyle = "#a8671c"; g.fillRect(2, -26, 22, 37);
      }, 2.6);
      // Overlapping golden dorsal nape scales
      for (const ny of [-22, -14, -6, 2]) {
        drawRarePlate([[-5.5, ny], [0, ny - 4], [5.5, ny], [4.5, ny + 5], [0, ny + 7], [-4.5, ny + 5]],
          [[-5.5, ny], [0, ny - 4], [5.5, ny], [0, ny + 1]], null);
      }
      return;
    }
  }

  function drawHeadSide(...args) { return withRoyalPartPaint(args[0], drawHeadSideBase, args); }
  function drawHeadSideBase(id, t, action = null, sideDir = 1) {
    const d = sideDir < 0 ? -1 : 1;
    // Asymmetric heads: true left vs right side rendering (never naive horizontal flip)
    if (id === "janus") {
      // True 3D side profiles of the Left(Teal Moon) / Right(Gold Sun) Split Head:
      // sideDir > 0 (facing right) -> viewer sees RIGHT cheek = Cool Teal Moon profile facing right (+x)
      // sideDir < 0 (facing left)  -> viewer sees LEFT cheek  = Warm Gold Sun profile facing left (-x)
      const gemPulse = 0.72 + Math.sin(t * 4.5) * 0.28;
      const isSunSide = d < 0;

      // Twin top crown horns
      tracePoly([[2 * d, -32.5], [7 * d, -39.5], [9 * d, -31.5]], "#f0be4a", () => {
        g.fillStyle = "#fff1a8"; g.beginPath(); polyPath([[2 * d, -32.5], [7 * d, -39.5], [6 * d, -32]]); g.fill();
      }, 2.1);
      tracePoly([[-6 * d, -32], [-9 * d, -39], [-2 * d, -34]], "#d9a236", null, 2.0);

      if (isSunSide) {
        // Left-facing Warm Gold Sun profile: 3 radiating sun spikes behind/around sphere
        for (const [ax, ay, bx, by, cx, cy] of [
          [-2, -31, 6, -34, 4, -24],
          [11, -26, 23, -24, 15, -14],
          [14, -10, 22, -2, 10, 1]
        ]) {
          tracePoly([[ax, ay], [bx, by], [cx, cy]], "#eba93d", () => {
            g.fillStyle = "#fff0a6"; g.beginPath(); polyPath([[ax, ay], [bx, by], [(ax + cx) * 0.5, (ay + cy) * 0.5]]); g.fill();
          }, 2.2);
        }
      }

      // Full sphere in profile (Cool Teal Moon for right-facing, Warm Gold Sun for left-facing)
      drawLayeredShape(
        () => g.arc(0, -15.2, 20.8, 0, TAU),
        isSunSide ? "#eba93d" : "#63b4bd",
        () => {
          g.fillStyle = isSunSide ? "#ffe58f" : "#a8ecf2";
          g.beginPath(); g.ellipse(-4 * d, -23.5, 8.2, 6.2, -d * 0.2, 0, TAU); g.fill();
          g.fillStyle = isSunSide ? "#b57219" : "#3c7c87";
          g.beginPath(); g.arc(-3.5 * d, -10.5, 21.0, 0, TAU);
          g.arc(3.5 * d, -19.2, 19.5, 0, TAU, true); g.fill("evenodd");
        },
        2.6
      );

      if (isSunSide) {
        // Fierce Gold Sun profile eye + stern brow + scowl facing LEFT (d = -1)
        drawLayeredShape(() => {
          g.moveTo(-6, -14.8); g.lineTo(-16.5, -19.2);
          g.quadraticCurveTo(-14.5, -13.0, -7.8, -13.0); g.closePath();
        }, "#ffe866", () => {
          g.fillStyle = "#ffffff"; g.beginPath(); g.arc(-11.2, -15.5, 1.4, 0, TAU); g.fill();
        }, 2.0);
        g.strokeStyle = OUTLINE; g.lineWidth = 2.4; g.lineCap = "round";
        g.beginPath(); g.moveTo(-5.5, -15.4); g.lineTo(-17.2, -20.6); g.stroke();
        g.lineWidth = 2.0;
        g.beginPath(); g.moveTo(-12.5, -4.2); g.quadraticCurveTo(-16.0, -5.8, -18.5, -3.2); g.stroke();
      } else {
        // Calm Teal Moon profile eye + arched brow + sly smirk facing RIGHT (d = +1)
        drawLayeredShape(() => {
          g.moveTo(17.0, -17.8); g.quadraticCurveTo(11.5, -20.8, 6.8, -14.8);
          g.quadraticCurveTo(12.0, -12.8, 17.0, -17.8); g.closePath();
        }, "#a8f7ff", () => {
          g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(11.8, -16.8, 2.8, 1.1, 0.15, 0, TAU); g.fill();
        }, 2.0);
        g.strokeStyle = OUTLINE; g.lineWidth = 2.0; g.lineCap = "round";
        g.beginPath(); g.moveTo(16.8, -21.2); g.quadraticCurveTo(11.4, -24.5, 6.2, -19.8); g.stroke();
        g.beginPath(); g.moveTo(12.2, -5.2); g.quadraticCurveTo(15.8, -3.0, 18.8, -4.8); g.stroke();
      }

      // Forward-edge golden meridian crest + teal forehead diamond gem
      drawLayeredShape(() => {
        g.moveTo(12 * d, -35.0);
        g.quadraticCurveTo(19.5 * d, -27.0, 21.2 * d, -15.2);
        g.quadraticCurveTo(20.2 * d, -4.0, 13.5 * d, 3.2);
        g.lineTo(10.5 * d, 1.5);
        g.quadraticCurveTo(16.8 * d, -5.0, 17.4 * d, -15.2);
        g.quadraticCurveTo(16.2 * d, -25.5, 9.5 * d, -32.8);
        g.closePath();
      }, "#f2c14e", () => {
        g.fillStyle = "#fff5b8"; g.fillRect(d > 0 ? 11 : -22, -35, 11, 20);
      }, 2.1);
      tracePoly([
        [15.8 * d, -29.8], [18.8 * d, -24.8], [15.8 * d, -19.8], [12.8 * d, -24.8]
      ], "#78f0e2", () => {
        g.fillStyle = "rgba(255, 255, 255, " + gemPulse.toFixed(2) + ")";
        g.beginPath(); polyPath([[15.8 * d, -29.8], [15.8 * d, -24.8], [12.8 * d, -24.8]]); g.fill();
      }, 1.5);
      return;
    }

    if (id === "orc") {
      // Heavy square-jawed green orc head facing d*X
      drawLayeredShape(() => {
        g.moveTo(-13 * d, -24); g.lineTo(14 * d, -24);
        g.lineTo(16 * d, -14); g.lineTo(18.5 * d, -11); g.lineTo(15.5 * d, -8);
        g.lineTo(18 * d, -3); g.quadraticCurveTo(17 * d, 5, 6 * d, 5.8);
        g.quadraticCurveTo(-5 * d, 5.2, -13 * d, -1.5); g.closePath();
      }, "#6ba848", () => {
        g.fillStyle = "#9de077"; g.beginPath(); polyPath([[-2 * d, -22], [16 * d, -22], [16 * d, -15], [-2 * d, -15]]); g.fill();
        g.fillStyle = "#46752b"; g.fillRect(d > 0 ? -14 : 3, -24, 11, 31);
      }, 2.6);
      // Riveted war-helm dome + brow plate + ridge
      drawLayeredShape(() => {
        g.moveTo(-16 * d, -27);
        g.bezierCurveTo(-14 * d, -39, -3 * d, -42.5, 4 * d, -41.8);
        g.bezierCurveTo(12 * d, -40.8, 16 * d, -34, 16 * d, -27);
        g.closePath();
      }, "#6b7485", () => {
        g.fillStyle = "#9aa7bd"; g.beginPath(); g.ellipse(4 * d, -35, 6.5, 3.8, d * 0.3, 0, TAU); g.fill();
        g.fillStyle = "#414854"; g.fillRect(d > 0 ? -17 : 5, -42, 12, 16);
      }, 2.5);
      tracePoly([[-16 * d, -28.4], [16.5 * d, -28.0], [16.5 * d, -23.5], [10 * d, -21], [-16 * d, -24.2]], "#788396", () => {
        g.fillStyle = "#b5c3d9"; g.fillRect(-16, -28.4, 32, 2.2);
      }, 2.3);
      for (const rx of [-9 * d, 0, 10 * d]) {
        g.fillStyle = "#dbe4f2"; g.strokeStyle = OUTLINE; g.lineWidth = 1.2;
        g.beginPath(); g.arc(rx, -26, 1.4, 0, TAU); g.fill(); g.stroke();
      }
      // Fierce red-orange eye + snout nostril + roaring tusk
      drawLayeredShape(() => {
        g.moveTo(7 * d, -20.5); g.lineTo(14.5 * d, -17.8);
        g.quadraticCurveTo(10.5 * d, -14.8, 7 * d, -20.5); g.closePath();
      }, "#ff5824", () => {
        g.fillStyle = "#ffe866"; g.beginPath(); g.arc(10.5 * d, -18, 1.5, 0, TAU); g.fill();
      }, 1.6);
      g.fillStyle = "#1f3614"; g.beginPath(); g.arc(15 * d, -12.5, 1.1, 0, TAU); g.fill();
      // Mouth + huge upward curved tusk
      drawLayeredShape(() => {
        g.moveTo(4 * d, -2.5); g.quadraticCurveTo(7 * d, -10.5, 16 * d, -10.2);
        g.lineTo(17.5 * d, -3.2); g.closePath();
      }, "#36141d", null, 2.0);
      drawLayeredShape(() => {
        g.moveTo(12 * d, -3.2); g.quadraticCurveTo(15.5 * d, -10, 18.5 * d, -14.5);
        g.quadraticCurveTo(19.5 * d, -8, 18 * d, -2); g.closePath();
      }, "#fff7e2", () => {
        g.fillStyle = "#cfc3a5"; g.fillRect(d > 0 ? 11 : -16, -15, 5, 14);
      }, 2.0);

      // Asymmetric side details: d>0 (right side near) = gold earring + steel cheek guard; d<0 (left side near) = bare ear + bare cheek
      if (d > 0) {
        tracePoly([[-10, -23.8], [-5, -23.8], [-4.5, -14], [-8, -7], [-12.5, -11.5]], "#6b7485", () => {
          g.fillStyle = "#424957"; g.fillRect(-13, -24, 4, 17);
        }, 2.1);
        tracePoly([[-6, -20], [-20, -28], [-12, -11], [-5, -14]], "#6ba848", () => {
          g.fillStyle = "#9fe378"; g.beginPath(); polyPath([[-20, -28], [-6, -20], [-16, -24]]); g.fill();
        }, 2.3);
        g.save();
        g.strokeStyle = OUTLINE; g.lineWidth = 4.2; g.beginPath(); g.arc(-11.5, -11.8, 2.8, 0.3, TAU - 0.5); g.stroke();
        g.strokeStyle = "#f2c14e"; g.lineWidth = 1.9; g.beginPath(); g.arc(-11.5, -11.8, 2.8, 0.3, TAU - 0.5); g.stroke();
        g.restore();
      } else {
        tracePoly([[5, -20], [19, -28], [11, -11], [4, -14]], "#6ba848", () => {
          g.fillStyle = "#9fe378"; g.beginPath(); polyPath([[19, -28], [5, -20], [15, -24]]); g.fill();
        }, 2.3);
      }
      return;
    }

    if (id === "gold_head") {
      const keyWobble = Math.sin(t * 3.0) * 0.14;
      const gearSpin = t * 1.1;
      // Oscillating Golden Butterfly Wind-Up Key on top
      g.save();
      g.translate(0, -36.5); g.rotate(keyWobble); g.translate(0, 36.5);
      tracePoly([[-2.7, -35], [-2.7, -44.2], [2.7, -44.2], [2.7, -35]], "#e6af3e", null, 2.1);
      tracePoly([[-7.5, -47.2], [7.5, -47.2], [7.5, -42.6], [-7.5, -42.6]], "#f2c14e", null, 2.0);
      for (const kx of [-6, 6]) {
        drawLayeredShape(() => g.arc(kx, -44.8, 5.4, 0, TAU), "#f2c14e", () => {
          g.fillStyle = "#fff6bd"; g.beginPath(); g.arc(kx - 1.2, -46.2, 3.3, 0, TAU); g.fill();
        }, 2.1);
        g.fillStyle = "#2a2236"; g.strokeStyle = OUTLINE; g.lineWidth = 1.8;
        g.beginPath(); g.arc(kx, -44.8, 2.0, 0, TAU); g.fill(); g.stroke();
      }
      g.restore();
      // Domed brass crown cap
      drawLayeredShape(() => {
        g.moveTo(-15 * d, -28); g.bezierCurveTo(-12 * d, -37, 10 * d, -38, 15 * d, -27.5); g.closePath();
      }, "#ebba49", () => {
        g.fillStyle = "#fff6bd"; g.beginPath(); g.ellipse(4 * d, -33.5, 7, 3, d * 0.1, 0, TAU); g.fill();
      }, 2.5);
      // Recessed bronze optical faceplate + glowing cyan lens facing d*X
      tracePoly([[-10 * d, -21], [17 * d, -21], [16 * d, -4], [-10 * d, -4]], "#7d5630", () => {
        g.fillStyle = "#4d3117"; g.fillRect(-11, -21, 29, 4.5);
      }, 2.3);
      g.fillStyle = "#362010"; g.strokeStyle = OUTLINE; g.lineWidth = 2.0;
      g.beginPath(); g.ellipse(10.5 * d, -15.8, 4.8, 4.4, 0, 0, TAU); g.fill(); g.stroke();
      drawLayeredShape(() => g.ellipse(10.5 * d, -15.8, 3.8, 3.5, 0, 0, TAU), "#5ee6ff", () => {
        g.fillStyle = "#d9fdff"; g.beginPath(); g.arc(11 * d, -16.6, 1.9, 0, TAU); g.fill();
      }, 1.5);
      // 3-point royal crown brow & visor rim jutting toward d*X
      drawLayeredShape(() => {
        g.moveTo(-16 * d, -28.5); g.lineTo(-5 * d, -27.2); g.lineTo(0, -32.2);
        g.lineTo(5 * d, -27.6); g.lineTo(12 * d, -34.0); g.lineTo(17.5 * d, -26.5);
        g.lineTo(17.5 * d, -21.8); g.lineTo(-16 * d, -21.8); g.closePath();
      }, "#f2c14e", () => {
        g.fillStyle = "#fff6bd"; g.fillRect(d > 0 ? 2 : -18, -35, 16, 13);
        g.fillStyle = "#b87a18"; g.fillRect(d > 0 ? -17 : 2, -29, 15, 8);
      }, 2.4);
      tracePoly([[-14 * d, -22.6], [18.5 * d, -22.6], [18.5 * d, -19.2], [-14 * d, -19.2]], "#f5c856", null, 2.1);
      // Chiseled brass knight jaw-guard + 3 vertical vent slots facing d*X
      drawLayeredShape(() => {
        g.moveTo(-14 * d, -18.5); g.lineTo(-4 * d, -18.5); g.lineTo(0, -10.5);
        g.lineTo(15.5 * d, -10.5); g.lineTo(18 * d, -5); g.lineTo(16 * d, 4.8);
        g.lineTo(-8 * d, 4.8); g.lineTo(-14 * d, -2); g.closePath();
      }, "#ebba49", () => {
        g.fillStyle = "#b57618"; g.fillRect(d > 0 ? -15 : 2, -19, 13, 25);
      }, 2.5);
      for (const vx of [6.5 * d, 10.2 * d, 13.8 * d]) {
        g.fillStyle = "#362010"; g.strokeStyle = OUTLINE; g.lineWidth = 1.4;
        g.beginPath(); g.roundRect(vx - 1.1, -7.2, 2.2, 9.2, 0.9); g.fill(); g.stroke();
      }
      // Asymmetric side ear: d>0 shows rotating brass cogwheel ear; d<0 shows riveted brass ear lug
      if (d > 0) {
        g.save();
        g.translate(-5.5, -14.8); g.rotate(gearSpin);
        drawLayeredShape(() => {
          const teeth = 8;
          for (let i = 0; i < teeth; i++) {
            const a0 = (i * TAU) / teeth;
            const pts = [
              [Math.cos(a0) * 5.2, Math.sin(a0) * 5.2],
              [Math.cos(a0 + 0.16) * 7.4, Math.sin(a0 + 0.16) * 7.4],
              [Math.cos(a0 + 0.40) * 7.4, Math.sin(a0 + 0.40) * 7.4],
              [Math.cos(a0 + 0.56) * 5.2, Math.sin(a0 + 0.56) * 5.2]
            ];
            pts.forEach(([px, py], idx) => { if (i === 0 && idx === 0) g.moveTo(px, py); else g.lineTo(px, py); });
          }
          g.closePath();
        }, "#d99c30", () => { g.fillStyle = "#945e12"; g.fillRect(-8, 1.5, 16, 8); }, 2.1);
        g.fillStyle = "#593818"; g.strokeStyle = OUTLINE; g.lineWidth = 1.8;
        g.beginPath(); g.arc(0, 0, 2.5, 0, TAU); g.fill(); g.stroke();
        g.restore();
      } else {
        tracePoly([[2, -19], [10, -17.8], [9.5, -9.8], [2, -9.2]], "#ba7c1c", () => {
          g.fillStyle = "#f2c14e"; g.fillRect(2, -19, 4, 10);
        }, 2.2);
        g.fillStyle = "#593818"; g.strokeStyle = OUTLINE; g.lineWidth = 1.3;
        g.beginPath(); g.arc(6, -14, 1.8, 0, TAU); g.fill(); g.stroke();
      }
      return;
    }

    // Symmetric heads: draw facing +X inside sideDir transform
    g.save();
    if (d < 0) g.scale(-1, 1);
    if (id === "dragon_head") {
      // Griffin Eagle Head — Side profile facing +X
      const jawRot = Math.sin(t * 4.2) * .03 + (action?.fire || 0) * .42;
      g.save();
      g.translate(0, -4);
      // Far swept-back ear-tuft plume
      drawLayeredShape(() => {
        g.moveTo(-2, -23); g.quadraticCurveTo(-12, -31, -20, -37);
        g.quadraticCurveTo(-9, -30, 2, -24); g.closePath();
      }, "#8f591d", null, 2.0);
      // Articulated lower hooked beak
      g.save();
      g.translate(3, -6); g.rotate(jawRot); g.translate(-3, 6);
      tracePoly([[5, -8], [18, -7], [19, -1], [13, 6], [4, 2]], "#3b141a", null, 1.9);
      drawLayeredShape(() => {
        g.moveTo(4, -5); g.lineTo(18, -1); g.quadraticCurveTo(19, 5, 11, 7.5);
        g.quadraticCurveTo(4, 6, 1, 1); g.closePath();
      }, "#d9982c", () => {
        g.fillStyle = "#9e6214"; g.fillRect(1, 1, 18, 7);
      }, 2.1);
      g.restore();
      // Ivory eagle head + layered cheek/neck ruff feathers
      drawLayeredShape(() => {
        g.moveTo(-12, -23); g.quadraticCurveTo(0, -30, 12, -23);
        g.lineTo(14, -14); g.lineTo(11, -4); g.lineTo(4, 3);
        g.lineTo(-4, 5); g.lineTo(-14, 3); g.lineTo(-12, -4);
        g.lineTo(-20, -9); g.lineTo(-14, -14); g.closePath();
      }, "#f2eadc", () => {
        g.fillStyle = "#fffaf0"; g.beginPath(); g.ellipse(2, -22, 9, 4.5, 0.1, 0, TAU); g.fill();
        g.fillStyle = "#cfc0a6"; g.fillRect(-21, -24, 15, 30);
        g.fillStyle = "#cf903c"; g.beginPath(); polyPath([[-13, 1], [-4, 0], [4, 3], [-4, 5], [-13, 3]]); g.fill();
      }, 2.4);
      // Near sweeping golden-amber ear-tuft plume
      drawLayeredShape(() => {
        g.moveTo(-6, -21); g.quadraticCurveTo(-18, -26, -26, -37);
        g.quadraticCurveTo(-15, -31, -2, -24); g.closePath();
      }, "#cf903c", () => {
        g.fillStyle = "#f7cf78"; g.beginPath(); polyPath([[-26, -37], [-15, -30], [-17, -27], [-24, -33]]); g.fill();
      }, 2.2);
      // Prominent hooked golden eagle beak pointing +X
      drawLayeredShape(() => {
        g.moveTo(10, -15); g.quadraticCurveTo(23, -16, 30, -8);
        g.quadraticCurveTo(31, -2, 26, 5);
        g.quadraticCurveTo(23, 0, 18, -3);
        g.lineTo(9, -5); g.closePath();
      }, "#e8a838", () => {
        g.fillStyle = "#ffe28a"; g.beginPath(); polyPath([[10, -15], [23, -14], [29, -8], [26, -6], [11, -12]]); g.fill();
        g.fillStyle = "#a86c18"; g.beginPath(); polyPath([[11, -7], [30, -4], [26, 5], [18, -3]]); g.fill();
      }, 2.3);
      tracePoly([[15, -11.5], [19, -10.8], [18.5, -9], [14.8, -9.8]], "#78490c", null, 1.0);
      // Fierce golden eye + brow ridge
      drawLayeredShape(() => {
        g.moveTo(2, -16.5); g.lineTo(10, -13.5); g.quadraticCurveTo(7.5, -10, 2.5, -11.5); g.closePath();
      }, "#ffd13d", () => {
        g.fillStyle = "#191620"; g.beginPath(); g.arc(6.6, -13.2, 1.55, 0, TAU); g.fill();
        g.fillStyle = "#ffffff"; g.beginPath(); g.arc(5.4, -14.0, 0.8, 0, TAU); g.fill();
      }, 1.8);
      g.strokeStyle = "#8f591d"; g.lineWidth = 2.4; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath(); g.moveTo(-1, -17.5); g.lineTo(11, -13); g.lineTo(13, -15); g.stroke();
      g.restore();
      g.restore();
      return;
    }
    if (id === "gold_dragon_head" || id === "royal_head") {
      drawHead(id, t, action);
      g.restore();
      return;
    }
    if (id === "cyclops") {
      const reticleRot = t * 0.9;
      const aim = (action?.aim || 0) * 2.1;
      // Far horn peeking behind top
      drawLayeredShape(() => {
        g.moveTo(-2, -31); g.quadraticCurveTo(-10, -39, -18, -45);
        g.quadraticCurveTo(-8, -36, 3, -30); g.closePath();
      }, "#2d223b", null, 2.1);
      // Purple cranium in profile facing +X
      drawLayeredShape(() => {
        g.moveTo(-13, -27); g.bezierCurveTo(-5, -36, 9, -35, 14.5, -26.5);
        g.lineTo(17, -14); g.lineTo(15, -4); g.lineTo(13, 4.5);
        g.quadraticCurveTo(3, 6, -11, 1); g.lineTo(-14.5, -13); g.closePath();
      }, "#9978cc", () => {
        g.fillStyle = "#cfb8f7"; g.beginPath(); g.ellipse(4, -29.5, 9, 4.2, 0.1, 0, TAU); g.fill();
        g.fillStyle = "#674996"; g.fillRect(-16, -24, 14, 31);
      }, 2.6);
      // Dark-purple brow strap + gold rear clasp
      tracePoly([[-15, -24], [15.5, -24], [15, -19], [-15, -19]], "#38294a", null, 2.0);
      tracePoly([[-15.5, -24.5], [-9.5, -24.5], [-9.5, -18.5], [-15.5, -18.5]], "#f2c14e", null, 1.7);
      // Near curved obsidian horn sweeping back + gold collar
      drawLayeredShape(() => {
        g.moveTo(-5, -26); g.bezierCurveTo(-18, -30, -24, -40, -13, -46);
        g.bezierCurveTo(-15, -38, -11, -33, -2, -30); g.closePath();
      }, "#382c4a", () => {
        g.fillStyle = "#614e7d"; g.beginPath(); g.ellipse(-13, -37, 3.6, 6.2, 0.4, 0, TAU); g.fill();
      }, 2.4);
      tracePoly([[-8, -32], [-3, -33], [-1, -27], [-6, -25.5]], "#f2c14e", null, 1.9);
      // Massive Ruby Sniper Eye protruding forward (+X)
      const ex = 11.5, ey = -17.5;
      drawLayeredShape(() => g.ellipse(ex, ey, 6.5, 6.8, 0, 0, TAU), "#fff7de", () => {
        g.fillStyle = "#a81a2b"; g.beginPath(); g.arc(ex + 1.5 + aim, ey, 4.4, 0, TAU); g.fill();
        g.fillStyle = "#eb3648"; g.beginPath(); g.arc(ex + 1.5 + aim, ey, 3.4, 0, TAU); g.fill();
        g.save(); g.translate(ex + 1.5 + aim, ey); g.rotate(reticleRot);
        g.strokeStyle = "#ffe066"; g.lineWidth = 1.2;
        g.beginPath(); g.arc(0, 0, 2.6, 0, TAU); g.stroke();
        g.beginPath(); g.moveTo(-4, 0); g.lineTo(4, 0); g.moveTo(0, -4); g.lineTo(0, 4); g.stroke();
        g.restore();
      }, 2.2);
      // Pointed ear on side + sly smirk
      tracePoly([[-2, -19], [-12, -21], [-7, -11], [-1, -11]], "#8b69bf", () => {
        g.fillStyle = "#5c3f8a"; g.beginPath(); polyPath([[-10, -19], [-2, -14], [-6.5, -11]]); g.fill();
      }, 2.2);
      g.strokeStyle = OUTLINE; g.lineWidth = 2.1; g.lineCap = "round";
      g.beginPath(); g.moveTo(6, -6); g.quadraticCurveTo(12, -2.5, 16, -5.5); g.stroke();
      tracePoly([[11, -5], [13, -9], [14.5, -4]], "#fff9eb", null, 1.3);
    } else if (id === "bat") {
      // Far gothic ear peeking behind
      drawLayeredShape(() => {
        g.moveTo(0, -24); g.quadraticCurveTo(-12, -37, -18, -44);
        g.lineTo(-15, -31); g.lineTo(-5, -20); g.closePath();
      }, "#644b8a", null, 2.2);
      // Furry bat head in profile facing +X
      drawLayeredShape(() => {
        g.moveTo(-10, -24); g.lineTo(3, -25); g.lineTo(14, -17);
        g.lineTo(18, -11); g.lineTo(14, -5); g.lineTo(11, 4.5);
        g.quadraticCurveTo(2, 6, -8, 1); g.lineTo(-18, -2);
        g.lineTo(-14, -8); g.lineTo(-20, -14); g.lineTo(-12, -17); g.closePath();
      }, "#856aad", () => {
        g.fillStyle = "#5a4180"; g.fillRect(-21, -24, 18, 30);
      }, 2.6);
      // Near tall notched gothic bat ear
      drawLayeredShape(() => {
        g.moveTo(-6, -15); g.quadraticCurveTo(-17, -23, -17, -32);
        g.lineTo(-14, -34); g.lineTo(-19, -44); g.quadraticCurveTo(-5, -36, 0, -23); g.closePath();
      }, "#856aad", () => {
        g.fillStyle = "#d17598"; g.beginPath(); polyPath([[-15, -33], [-16, -40], [-4, -24], [-8, -17]]); g.fill();
      }, 2.4);
      // Glowing amber eye + upturned leaf-nose + snarling fang mouth
      drawLayeredShape(() => {
        g.moveTo(5, -17.5); g.lineTo(12.5, -13.5); g.quadraticCurveTo(9, -10.5, 5, -13); g.closePath();
      }, "#ffd13d", () => {
        g.fillStyle = "#191620"; g.beginPath(); g.ellipse(9.5, -14.2, 0.85, 2.3, 0, 0, TAU); g.fill();
      }, 1.7);
      tracePoly([[14, -15], [19, -11], [15, -7], [11, -9]], "#b56589", null, 1.9);
      const drain = action?.drain || 0;
      g.save(); g.translate(0, -6); g.scale(1, 1 + drain * .58); g.translate(0, 6);
      drawLayeredShape(() => {
        g.moveTo(4, -5.8); g.lineTo(15, -5.2); g.quadraticCurveTo(14, 3, 7, 3.5); g.closePath();
      }, "#3b1426", null, 2.0);
      tracePoly([[10.5, -4.5], [12.5, 1.5], [14.2, -4.5]], "#fff9eb", null, 1.3);
      g.restore();
    } else if (id === "bomb") {
      drawBombFuse(action?.fuse, t);
      // Tilted burnished-brass fuse collar on top
      drawLayeredShape(() => {
        g.moveTo(-6.5, -33); g.lineTo(-4.5, -38.8);
        g.quadraticCurveTo(1.5, -40.2, 6.8, -36.5); g.lineTo(6.2, -30.8);
        g.quadraticCurveTo(0, -29.8, -6.5, -33); g.closePath();
      }, "#e6af40", () => {
        g.fillStyle = "#fff1a8"; g.fillRect(-5, -39, 12, 3);
      }, 2.4);
      // Heavy cast-iron sphere
      drawLayeredShape(() => g.arc(0, -15.4, 20.0, 0, TAU), "#3e4454", () => {
        g.fillStyle = "#6c7691"; g.beginPath(); g.ellipse(7, -25.8, 5.5, 3.0, 0.45, 0, TAU); g.fill();
        g.fillStyle = "#242733"; g.beginPath(); g.arc(-4.5, -12, 20.5, 0, TAU);
        g.arc(3.5, -18.5, 19.2, 0, TAU, true); g.fill("evenodd");
      }, 2.7);
      // Bolted side iron cheek lug plate
      tracePoly([[-6, -19], [4, -18], [4, -7], [-6, -8]], "#61697d", () => {
        g.fillStyle = "#8f9ab5"; g.fillRect(-6, -19, 10, 3);
      }, 2.2);
      for (const ry of [-15.5, -10.5]) {
        g.fillStyle = "#b0bdd9"; g.strokeStyle = OUTLINE; g.lineWidth = 1.2;
        g.beginPath(); g.arc(-1, ry, 1.3, 0, TAU); g.fill(); g.stroke();
      }
      // Forward glowing furnace eye + jagged magma grin facing +X
      drawLayeredShape(() => {
        g.moveTo(9, -18.5); g.lineTo(17, -14.5); g.quadraticCurveTo(13, -10.5, 9, -14); g.closePath();
      }, "#ff6824", () => {
        g.fillStyle = "#ffef70"; g.beginPath(); g.arc(13, -14.5, 2.2, 0, TAU); g.fill();
      }, 1.7);
      drawLayeredShape(() => {
        g.moveTo(5, -9.5); g.lineTo(10, -4); g.lineTo(13, -8); g.lineTo(17, -4);
        g.lineTo(18, -10); g.lineTo(15, 0); g.lineTo(11, -3); g.lineTo(7, 0.5); g.closePath();
      }, "#ff6824", null, 1.6);
    } else if (id === "medusa_head") {
      const sw1 = Math.sin(t * 2.8) * 1.4;
      const sw2 = Math.cos(t * 2.5) * 1.3;
      const drawSideSnake = (pts, hx, hy, ang) => {
        const [x0, y0, c1x, c1y, c2x, c2y] = pts;
        const p = () => { g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(c1x, c1y, c2x, c2y, hx, hy); };
        g.lineCap = "round";
        g.strokeStyle = OUTLINE; g.lineWidth = 9.5; p(); g.stroke();
        g.strokeStyle = "#2c734c"; g.lineWidth = 5.5; p(); g.stroke();
        g.strokeStyle = "#54bd7c"; g.lineWidth = 3.0; p(); g.stroke();
        g.save(); g.translate(hx, hy); g.rotate(ang);
        tracePoly([[-3, -2.5], [2, -3.5], [6, -0.5], [5.5, 2], [1, 3], [-3, 2]], "#4db575", null, 1.9);
        g.fillStyle = "#ffec52"; g.beginPath(); g.arc(1.8, -0.5, 1.2, 0, TAU); g.fill();
        g.restore();
      };
      // Inner snake hair mass cascading back (-X)
      drawLayeredShape(() => {
        g.moveTo(-16, -15); g.bezierCurveTo(-22, -26, -12, -38, 2, -37);
        g.bezierCurveTo(12, -36, 15, -26, 13, -16); g.lineTo(-13, -2); g.closePath();
      }, "#296945", null, 2.4);
      // Writhing snakes arching forward (+X) and cascading back (-X)
      drawSideSnake([0, -34, 10, -41, 18, -36], 23, -28 + sw1, 0.35);
      drawSideSnake([-4, -33, -15, -39, -23, -31], -27, -27 - sw1, Math.PI - 0.15);
      drawSideSnake([-9, -24, -20, -24, -23, -16], -28, -14 + sw2, Math.PI + 0.15);
      drawSideSnake([-11, -14, -22, -8, -20, 4], -22, 4 - sw1 * 0.6, Math.PI - 0.3);
      // Sculpted pale-lavender profile face facing +X
      drawLayeredShape(() => {
        g.moveTo(-10, -20); g.lineTo(12, -20); g.lineTo(14.5, -13);
        g.lineTo(17, -9); g.lineTo(13.5, -6); g.lineTo(14, -1);
        g.quadraticCurveTo(12, 4.5, 5, 4.8); g.lineTo(-6, 3.5);
        g.quadraticCurveTo(-12, -2, -10, -20); g.closePath();
      }, "#9d85bf", () => {
        g.fillStyle = "#cbb8eb"; g.fillRect(-10, -20, 26, 3.5);
        g.fillStyle = "#6c568f"; g.fillRect(-12, -20, 10, 26);
      }, 2.5);
      // Gold & emerald tiara band
      tracePoly([[-11, -23], [13, -23], [13, -19.2], [-11, -19.2]], "#f0bf48", null, 2.0);
      drawLayeredShape(() => g.ellipse(9, -21, 2.8, 4.2, 0, 0, TAU), "#f2c24d", null, 1.9);
      drawLayeredShape(() => g.ellipse(9, -21, 1.6, 2.6, 0, 0, TAU), "#29a868", null, 1.4);
      // Glowing toxic-lime eye + winged brow + smirk
      drawLayeredShape(() => {
        g.moveTo(5, -13.5); g.lineTo(13, -12.5); g.quadraticCurveTo(11, -9.8, 6.5, -10); g.closePath();
      }, "#8eff47", null, 1.7);
      g.strokeStyle = OUTLINE; g.lineWidth = 2.0; g.lineCap = "round";
      g.beginPath(); g.moveTo(4.5, -16); g.lineTo(13.5, -14.5); g.stroke();
      g.beginPath(); g.moveTo(8, -2.5); g.lineTo(13.5, -2.5); g.stroke();
    }
    g.restore();
  }

  function blendHex(a, b, t) {
    if (typeof a !== "string" || typeof b !== "string" || a[0] !== "#" || b[0] !== "#" || a.length < 7 || b.length < 7) return a;
    const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
    const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
    const h = v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0");
    return `#${h(lerp(pa[0], pb[0], t))}${h(lerp(pa[1], pb[1], t))}${h(lerp(pa[2], pb[2], t))}`;
  }

  function drawHeroHairBack(styleId, col, sway) {
    const { fill, shade, hi } = col;
    if (styleId === "highPonytail") {
      inkShape(() => {
        g.moveTo(7, -72); g.quadraticCurveTo(21, -70, 21 + sway * 3, -52);
        g.quadraticCurveTo(15, -49, 10, -61); g.closePath();
      }, fill, shade, hi, 1.9);
      g.fillStyle = "#ffe07d"; g.beginPath(); g.arc(8.5, -70, 2.6, 0, TAU); g.fill();
    } else if (styleId === "longWaves" || styleId === "sideBraid") {
      inkShape(() => {
        g.moveTo(4, -73); g.quadraticCurveTo(17, -70, 17 + sway * 2, -46);
        g.lineTo(6, -47); g.closePath();
      }, fill, shade, hi, 1.9);
    } else if (styleId === "twinBuns") {
      for (const [bx, by, r] of [[-11, -76, 5.2], [12, -74, 5.4]]) {
        g.fillStyle = fill; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill();
        g.strokeStyle = OUTLINE; g.lineWidth = 1.8; g.stroke();
      }
    } else if (styleId === "spiky" || styleId === "spikyPixie" || styleId === "wildMane") {
      inkPoly([[6, -72], [19, -76], [14, -64], [20, -56], [8, -50]], fill, shade, hi, 1.8);
    }
  }

  function drawHeroHairFront(styleId, col) {
    const { fill, shade, hi } = col;
    inkShape(() => {
      g.moveTo(-13, -57); g.quadraticCurveTo(-12, -74, 0, -78);
      g.quadraticCurveTo(13, -74, 13.2, -55);
      g.quadraticCurveTo(6, -64, 0, -65);
      g.quadraticCurveTo(-7, -64, -13, -57); g.closePath();
    }, fill, shade, hi, 1.8);
  }

  function drawHeroEyes(eyeId, isFem, irisCol, browCol) {
    const ey = -57.0;
    for (const [idx, ex] of [-6.9, 2.5].entries()) {
      const rw = idx === 0 ? 3.2 : 3.65;
      const rh = isFem ? 3.8 : 3.25;
      g.fillStyle = "#fff8ee";
      g.beginPath(); g.ellipse(ex, ey, rw, rh, 0, 0, TAU); g.fill();
      g.fillStyle = irisCol;
      g.beginPath(); g.arc(ex - 0.3, ey + 0.2, rw * 0.65, 0, TAU); g.fill();
      g.fillStyle = "#191620";
      g.beginPath(); g.arc(ex - 0.4, ey + 0.3, rw * 0.3, 0, TAU); g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(ex + 0.8, ey - 1.1, 1.1, 0, TAU); g.fill();
      g.strokeStyle = OUTLINE; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(ex - rw, ey - rh * 0.2); g.quadraticCurveTo(ex, ey - rh - 0.8, ex + rw + 0.8, ey - rh * 0.25); g.stroke();
      g.strokeStyle = browCol; g.lineWidth = 1.7;
      g.beginPath(); g.moveTo(ex - rw, ey - rh - 2.2); g.lineTo(ex + rw, ey - rh - 2.2); g.stroke();
    }
  }

  function drawSculptedHead(isFem, look, hideMouth = false) {
    const skin = look?.skin || LOOK_TABLES.skins[0];
    const hairCol = look?.hairColor || LOOK_TABLES.hairs[0];
    const hairId = look?.hairStyle?.id || (isFem ? "highPonytail" : "spiky");
    const nw = isFem ? 3.5 : 5.0;
    inkPoly([[-nw, -52], [nw + 0.6, -52], [nw + 1.2, -43], [-nw - 0.8, -43]], skin.shade, skin.shade, skin.fill, 1.8);
    inkShape(() => {
      g.moveTo(-12.0, -62.5);
      g.bezierCurveTo(-12.8, -50.5, -7, -45, -2, -44.4);
      g.bezierCurveTo(5, -44.8, 12.4, -49.5, 12.2, -62.5);
      g.bezierCurveTo(12.2, -76.5, -12.0, -76.5, -12.0, -62.5);
      g.closePath();
    }, skin.fill, skin.shade, "#fff8f0", 2.2);
    drawHeroEyes(look?.eye?.id || "round", isFem, look?.iris || "#3b6ea8", hairCol.shade);
    if (!hideMouth) {
      g.strokeStyle = "#7a4438"; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(-4.6, -49.2); g.quadraticCurveTo(-2, -47.2, 0.6, -49.2); g.stroke();
    }
    drawHeroHairFront(hairId, hairCol);
  }

  function drawSculptedBoots(main, shade, hi, isFem, trim, skinFill) {
    const w = isFem ? 3.6 : 5.4;
    for (const [bx, isBack] of [[8.0, true], [-7.5, false]]) {
      const col = isBack ? blendHex(main, shade, 0.25) : main;
      inkShape(() => {
        g.moveTo(bx - w, -22); g.lineTo(bx + w, -22);
        g.lineTo(bx + w * 0.8, -2); g.lineTo(bx - w * 0.8, -2); g.closePath();
      }, col, shade, hi, 1.9);
      inkShape(() => {
        g.moveTo(bx + w, -5); g.lineTo(bx + 2, 2); g.lineTo(bx - 10, 2); g.lineTo(bx - w, -5); g.closePath();
      }, col, shade, hi, 1.9);
    }
  }

  function drawSculptedTorso(main, shade, hi, trim, isFem, skirtFill) {
    const shW = isFem ? 10.2 : 16.0;
    const waW = isFem ? 6.4 : 12.5;
    const hipW = isFem ? 16.0 : 14.0;
    inkShape(() => {
      g.moveTo(-shW, -48.5); g.quadraticCurveTo(0, -51, shW, -48.5);
      g.lineTo(waW, -28.5); g.lineTo(-waW, -28.5); g.closePath();
    }, main, shade, hi, 2.1);
    inkShape(() => {
      g.moveTo(-waW, -29); g.lineTo(waW, -29);
      g.lineTo(hipW, -13); g.quadraticCurveTo(0, -10, -hipW, -13); g.closePath();
    }, skirtFill || shade, shade, hi, 2.0);
    inkPoly([[-waW - 0.8, -30], [waW + 0.8, -30], [waW + 1, -26], [-waW - 1, -26]], "#4f3321", "#24150c", "#9e6b47", 1.4);
    inkPoly([[-3.6, -31], [1.6, -31], [1.6, -25], [-3.6, -25]], trim, shade, "#fff2ad", 1.3);
  }

  function drawGlovedArm(x0, y0, x1, y1, r, sleeve, shade, glove) {
    const mx = (x0 + x1) * 0.52, my = (y0 + y1) * 0.5 + 3;
    drawLimb(x0, y0, mx, my, x1, y1, r, r * 0.85, sleeve, shade, glove);
  }

  // Knight refinement: integrated fixed heads, broad cel shapes and rank silhouettes.
  // Coordinates retain the production ground anchor and 0.56 battle scale.
  function drawRefinedKnight(ti, gender, look, t) {
    const female = gender === "female";
    const blue = "#42658b", deepBlue = "#263e5c", blueLight = "#7099b8";
    const steel = ["#818994", "#ad8551", "#a5bac9", "#e5ddc2"][ti];
    const steelDark = ["#505967", "#74553d", "#607488", "#a28f69"][ti];
    const steelLight = ["#bec9d0", "#d6b77c", "#e3edf0", "#fff0c6"][ti];
    const trim = ti === 3 ? "#d6ad56" : ti === 1 ? "#b98b50" : "#d2dce0";
    const leather = "#574239", leatherDark = "#352b31";
    const skin = look.skin, hair = look.hairColor;
    const shoulder = female ? 12.5 : 15;
    const p = (points, color, line = 2.5) => inkPoly(points, color, null, null, line);
    const line = (points, color = OUTLINE, width = 1.7) => {
      g.save(); g.strokeStyle = color; g.lineWidth = width; g.lineJoin = "round"; g.lineCap = "round";
      g.beginPath(); g.moveTo(...points[0]); for (const pt of points.slice(1)) g.lineTo(...pt); g.stroke(); g.restore();
    };
    // A compact rear cape is an elite construction feature, not a tier color swap.
    if (ti >= 2) {
      const end = ti === 3 ? -9 : -23;
      p([[3,-48],[17,-48],[22 + Math.sin(t*3.8),end],[12,end+2],[4,-29]], deepBlue);
      p([[16,-46],[20,end],[15,end+1],[10,-36]], blue, 0.8);
    }
    if (female) drawHeroHairBack(look.hairStyle.id, hair, Math.sin(t * 3.8) * 1.4);
    // Bent, separately readable knees and soles replace the old rectangular tubes.
    for (const [x, back] of [[female ? 7 : 9,true],[female ? -7 : -9,false]]) {
      const trouser = back ? deepBlue : blue;
      p([[x-4.8,-25],[x+4.8,-25],[x+4,-12],[x-5,-11]], trouser);
      if (ti >= 1) p([[x-4.5,-17],[x+4,-18],[x+4.5,-13],[x,-10],[x-5,-13]], steel, 2);
      p([[x-4.8,-12],[x+4.4,-12],[x+4,-4],[x+7,0],[x+7,2],[x-10,2],[x-11,-1],[x-5,-5]], ti >= 2 ? steel : leather);
      p([[x-4,-11],[x-1,-11],[x-2,-5],[x-7,-1],[x-9,-1]], ti >= 2 ? steelLight : "#96765a", .65);
      line([[x-9,1],[x+6,1]], leatherDark, 1.6);
    }
    // Armor follows the existing female/male build instead of sharing one chest silhouette.
    g.save(); g.scale(female ? .9 : 1.06, 1);
    // Broad cloth underlayer and a real neck seat remain visible between armor.
    p([[-shoulder,-47],[-5,-51],[6,-51],[shoulder,-46],[11,-33],[14,-22],[3,-20],[0,-24],[-4,-20],[-14,-23],[-10,-35]], blue);
    p([[3,-46],[shoulder,-45],[10,-33],[14,-22],[5,-21],[3,-31]], deepBlue, .7);
    p([[-4,-52],[5,-52],[6,-46],[0,-43],[-6,-47]], skin.shade, 2);
    p([[-6,-48],[0,-45],[7,-49],[9,-44],[1,-40],[-8,-44]], deepBlue, 2);
    if (ti === 0) {
      // Clean padded coat, broad shoulder collar and two useful closures.
      p([[-shoulder,-47],[-6,-50],[-7,-43],[-shoulder-1,-40]], "#697787", 2.2);
      p([[7,-49],[shoulder,-46],[shoulder+1,-40],[7,-43]], "#697787", 2.2);
      line([[-6,-39],[4,-39]], "#c6ba95", 2.6);
      line([[-6,-33],[4,-33]], "#c6ba95", 2.6);
    } else if (ti === 1) {
      p([[-10,-45],[8,-46],[11,-33],[6,-28],[-8,-29],[-12,-35]], leather);
      p([[-8,-43],[-2,-44],[-2,-31],[-8,-32]], steel, 1.8);
      p([[1,-44],[7,-44],[9,-33],[2,-31]], steelDark, 1.8);
      p([[shoulder-4,-48],[shoulder+4,-45],[shoulder+5,-38],[shoulder-4,-38]], steel);
      line([[shoulder-2,-46],[shoulder+2,-44]], steelLight, 1.8);
    } else {
      p([[-11,-46],[-4,-49],[5,-49],[12,-44],[10,-33],[3,-29],[-7,-31],[-12,-38]], steel);
      p([[3,-47],[10,-43],[9,-34],[3,-31],[1,-39]], steelDark, .7);
      p([[-9,-44],[-3,-47],[1,-46],[-2,-42],[-8,-40]], steelLight, .7);
      line([[-9,-35],[0,-32],[9,-36]], steelDark, 1.7);
      for (const side of [-1,1]) {
        const sx = side*shoulder;
        p([[sx-side*5,-48],[sx+side*3,-49],[sx+side*7,-44],[sx+side*5,-38],[sx-side*4,-39]], steel);
        p([[sx-side*3,-46],[sx+side*2,-47],[sx+side*4,-44],[sx-side*3,-43]], steelLight, .65);
      }
      p([[-10,-30],[0,-30],[-3,-21],[-12,-22]], steel, 2);
      p([[1,-30],[10,-31],[14,-23],[4,-20]], steelDark, 2);
      if (ti === 3) {
        p([[-5,-30],[4,-30],[7,-15],[0,-18],[-6,-15]], blue, 2);
        line([[-4,-28],[-3,-18],[0,-20],[4,-18],[2,-28]], trim, 1.5);
      }
    }
    p([[-12,-31],[11,-31],[12,-27],[-12,-27]], leatherDark, 1.8);
    p([[-3,-32],[2,-32],[2,-26],[-3,-26]], trim, 1.5);
    p([[-1.5,-30.5],[.5,-30.5],[.5,-27.5],[-1.5,-27.5]], leatherDark, .6);
    g.restore();
    // Sword arm bends around the chest; the sword stays outside the face contour.
    p([[shoulder,-42],[shoulder+5,-41],[20,-32],[16,-29],[11,-37]], ti ? steelDark : blue);
    p([[16,-31],[20,-34],[24,-42],[28,-40],[23,-29],[19,-26]], ti >= 2 ? steel : leather);
    p([[22,-45],[28,-45],[30,-41],[27,-37],[22,-39]], ti >= 2 ? steelDark : leather, 2.2);
    const tip = ti === 3 ? -85 : ti === 2 ? -81 : -77;
    p([[25,-44],[26,tip],[30,tip-4],[31,-44]], ti === 3 ? "#eee9d6" : "#d5dfe4", 2.2);
    p([[29,tip-1],[31,-45],[28,-45]], "#8593a3", .65);
    p([[21,-45],[34,-45],[34,-42],[21,-42]], trim, 1.8);
    line([[27,-41],[27,-34]], leatherDark, 3.3);
    // Restore the production face, eyes, smile and hair without the rejected redraw.
    drawSculptedHead(female, look, false);
    if (ti === 0 && female) {
      p([[-12,-72],[8,-73],[11,-69],[-11,-68]], leather, 2);
      p([[-5,-73],[2,-73],[2,-69],[-5,-69]], steel, 1.4);
    } else {
      const crown = ti >= 2 ? -82 : -78;
      inkShape(() => { g.moveTo(-15,-70); g.quadraticCurveTo(-10,crown,0,crown);
        g.quadraticCurveTo(11,crown+1,14,-69); g.lineTo(9,-68);
        g.quadraticCurveTo(-2,-73,-14,-68); g.closePath();
      }, steel, null, null, 2.6);
      p([[-11,-72],[-8,crown+5],[-2,crown+2],[1,crown+3],[-4,crown+7]], steelLight, .7);
      p([[3,crown+2],[10,crown+6],[12,-70],[7,-71]], steelDark, .65);
      line([[-13,-69],[-3,-72],[9,-69]], ti === 3 ? trim : steelDark, 1.8);
      if (ti >= 2) p([[10,-70],[15,-69],[15,-58],[10,-56],[9,-60]], steelDark, 2.1);
      if (ti === 3) {
        p([[-7,-80],[-4,-89],[3,-85],[8,-80],[3,-78]], trim, 2.2);
        p([[-4,-85],[1,-83],[3,-81],[-3,-82]], steelLight, .6);
      }
    }
    // Shield construction is the primary distance-readable rank cue.
    p([[-12,-42],[-21,-43],[-25,-36],[-18,-31],[-12,-34]], ti >= 2 ? steelDark : leather, 2.2);
    if (ti === 0) {
      inkShape(() => { g.ellipse(-24,-32,12.5,15,-.1,0,TAU); }, "#8b7255", null, null, 2.8);
      inkShape(() => { g.ellipse(-24,-32,9.5,12,-.1,0,TAU); }, blue, null, null, 1.8);
      inkShape(() => { g.ellipse(-24,-32,3.5,4,-.1,0,TAU); }, steel, null, null, 1.8);
    } else {
      const shield = ti === 1 ? [[-36,-47],[-22,-51],[-11,-46],[-12,-30],[-22,-16],[-34,-29]]
        : ti === 2 ? [[-38,-49],[-23,-54],[-10,-47],[-13,-26],[-24,-8],[-36,-26]]
        : [[-39,-53],[-26,-58],[-10,-51],[-11,-32],[-23,-5],[-37,-25]];
      p(shield, trim, 2.9);
      const inside = ti === 1 ? [[-33,-45],[-22,-48],[-14,-44],[-15,-31],[-22,-21],[-31,-31]]
        : ti === 2 ? [[-35,-47],[-23,-51],[-13,-45],[-16,-27],[-24,-13],[-33,-28]]
        : [[-36,-51],[-26,-55],[-13,-49],[-14,-33],[-23,-11],[-34,-27]];
      p(inside, deepBlue, 1.2);
      if (ti === 1) line([[-23,-44],[-23,-26]], steel, 3.6);
      else p([[-25,-46],[-20,-40],[-24,-24],[-29,-39]], "#e1dfc9", 1.3);
      if (ti === 3) {
        line([[-31,-43],[-27,-38],[-28,-31]], trim, 1.7);
        line([[-17,-44],[-19,-37]], trim, 1.7);
      }
    }
  }

  // Preserve every original profession head and headwear without changing facial features.
  function drawOriginalClassHead(type,pal,ti,t,gender,look) {
    const isFem = gender === "female";
    if (type === "assassin") {
      drawSculptedHead(isFem, look, !isFem);
      if (!isFem) {
        inkPoly([[-13, -53], [11, -52], [9, -43], [-11, -44]], ti >= 1 ? pal.accent : "#2f3545", "#181a24", "#ff9ea8", 1.7);
        inkShape(() => {
          g.moveTo(-14, -65); g.quadraticCurveTo(-14, -80, 3, -84); g.quadraticCurveTo(15, -74, 13, -55); g.closePath();
        }, "#2f3545", "#181b26", pal.trim, 1.9);
      } else {
        inkPoly([[-12, -70], [12, -70], [12, -66], [-12, -66]], pal.accent, "#191c26", pal.trim, 1.4);
      }
    }
    else if (type === "mage") {
      drawSculptedHead(isFem, look, false);
      inkShape(() => {
        g.moveTo(-24, -67); g.quadraticCurveTo(0, -64, 24, -67);
        g.lineTo(12, -76); g.quadraticCurveTo(9, -92, 11, -99); g.quadraticCurveTo(-4, -89, -13, -76); g.closePath();
      }, ti === 3 ? "#f4f0ff" : "#55234d", "#27142b", pal.trim, 2.0);
      inkPoly([[-14, -71], [14, -71], [13, -67], [-13, -67]], pal.accent, "#471120", pal.trim, 1.4);
    }
    else if (type === "cleric") {
      drawSculptedHead(isFem, look, false);
      if (isFem) {
        inkPoly([[-11, -69], [-5, -74], [0, -70], [5, -74], [11, -69], [10, -66], [-10, -66]], pal.trim, pal.shade, "#fff5b8", 1.4);
      } else {
        inkShape(() => { g.moveTo(-13, -68); g.quadraticCurveTo(0, -93, 13, -68); g.closePath(); }, pal.main, pal.shade, "#ffffff", 1.9);
      }
    }
    else if (type === "ranger") {
      drawSculptedHead(isFem, look, false);
      if (!isFem) {
        inkShape(() => {
          g.moveTo(-16, -67); g.quadraticCurveTo(0, -65, 14, -67);
          g.lineTo(10, -80); g.quadraticCurveTo(-2, -85, -18, -72); g.closePath();
        }, "#356345", "#1f3d2a", pal.trim, 1.9);
        inkPoly([[5, -76], [20, -94], [11, -72]], "#e35a4b", "#8a2920", "#ffd59e", 1.6);
      } else {
        inkPoly([[-11, -69], [11, -69], [10, -66], [-10, -66]], "#e8c05a", "#8a6118", "#fff5b8", 1.4);
      }
    }
    else if (type === "breaker") {
      drawSculptedHead(isFem, look, false);
      inkShape(() => { g.moveTo(-12.5, -69); g.quadraticCurveTo(0, -80, 12.5, -69); g.closePath(); }, "#6b4228", "#3b2211", "#c4885a", 1.8);
      for (const gx of [-5.5, 3]) {
        g.fillStyle = "#ffd15c"; g.beginPath(); g.arc(gx, -69, 3.2, 0, TAU); g.fill();
        g.strokeStyle = OUTLINE; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = "#8af2ff"; g.beginPath(); g.arc(gx, -69, 1.7, 0, TAU); g.fill();
      }
    }
  }

  // Fixed original heads; only clothing, limbs and equipment are refined here.
  function drawRefinedAdventurer(type, pal, ti, t, gender, look) {
    const female = gender === "female";
    const colors = {
      assassin: ["#373846","#232632","#427c7b","#8cb5ad"],
      mage: ["#98434f","#582c40","#df8055","#edd5b6"],
      cleric: ["#e3deca","#a8adab","#494873","#f6edce"],
      breaker: ["#8c6248","#4d3d39","#dc9a51","#dfc49a"],
      ranger: ["#4d8058","#2b503e","#c3b588","#d7ddad"]
    }[type];
    const [main,dark,accent,light] = colors;
    const metal = ["#7d8790","#b28d59","#a3b8c7","#e5dfc6"][ti];
    const metalShade = ["#4d5864","#745b40","#62778b","#a29570"][ti];
    const trim = ti === 3 ? "#dab65d" : ti === 1 ? "#c09a5e" : "#cbd7db";
    const boot = "#51413b", bootShade = "#302c32";
    const heavy = type === "breaker", robe = type === "mage" || type === "cleric";
    const shoulder = (heavy ? 18 : type === "assassin" ? 12 : 13.5) * (female ? .91 : 1.09);
    const waist = (heavy ? 12.5 : 10) * (female ? .86 : 1.08);
    const hip = female ? 13 : 12;
    const p = (points,color,width=2.2) => inkPoly(points,color,null,null,width);
    const line = (points,color=OUTLINE,width=1.5) => {
      g.save();g.strokeStyle=color;g.lineWidth=width;g.lineCap="round";g.lineJoin="round";
      g.beginPath();g.moveTo(...points[0]);for(const pt of points.slice(1))g.lineTo(...pt);g.stroke();g.restore();
    };
    const oval = (x,y,rx,ry,color,width=2) => inkShape(()=>g.ellipse(x,y,rx,ry,0,0,TAU),color,null,null,width);
    const sway = Math.sin(t*3.8)*1.1;
    // Rear equipment is behind both the old head and the new body.
    if(type === "ranger") {
      p([[12,-50],[23,-54],[24,-25],[14,-23]],boot);
      for(let i=0;i<3;i++) {
        const x=16+i*4;line([[x,-29],[x+2,-64-i*2]],"#b79b6d",1.9);
        p([[x,-61-i*2],[x,-69-i*2],[x+5,-66-i*2],[x+4,-59-i*2]],light,1.2);
      }
    }
    if(ti >= 2 && !heavy) {
      const end=type==="assassin"?-29:type==="ranger"?-25:-12;
      p([[3,-49],[shoulder+3,-47],[shoulder+7+sway,end],[8,end-1],[1,-31]],dark);
      if(ti===3)p([[shoulder+1,-46],[shoulder+5+sway,end-2],[12,end-3],[9,-39]],accent,.8);
    }
    drawHeroHairBack(look.hairStyle.id,look.hairColor,sway);
    // Separate feet, bent knees and broad material blocks, without tiny texture.
    const stance=heavy ? (female?8.5:10) : (female?7:8.5);
    for(const x of [stance,-stance]) {
      p([[x-4.2,-25],[x+4.3,-25],[x+4,-11],[x-4.8,-11]],dark);
      if(heavy && ti>=1 || !robe && ti>=2)p([[x-4.5,-17],[x+4,-18],[x+5,-12],[x,-9],[x-5,-12]],metal,1.8);
      const armored=heavy && ti>=2;
      p([[x-4.6,-12],[x+4.4,-12],[x+4,-4],[x+6,0],[x+5,2],[x-10,2],[x-10,-1],[x-5,-5]],armored?metal:boot);
      p([[x-3.5,-10],[x-1,-10],[x-2,-4],[x-7,-1],[x-8,-1]],armored?"#e4e9dc":"#967657",.6);
      line([[x-8,1],[x+4,1]],bootShade,1.5);
    }
    const hem=robe ? (ti===0?-16:ti===1?-11:-5) : ti>=2?-20:-23;
    const flare=robe ? (ti>=2?18:15) : hip;
    p([[-shoulder,-47],[-5,-50],[5,-50],[shoulder,-46],[waist,-31],[flare,hem],[3,hem+1],[0,hem-4],[-4,hem+1],[-flare,hem],[-waist,-31]],main);
    p([[3,-46],[shoulder,-44],[waist-1,-31],[flare,hem],[5,hem],[3,-29]],dark,.7);
    p([[-5,-51],[5,-51],[6,-46],[0,-43],[-6,-47]],look.skin.shade,1.8);
    if(type==="assassin") {
      if(ti===0) {
        p([[-shoulder,-46],[-6,-49],[-5,-31],[-waist,-30]],accent,1.8);
        p([[6,-49],[shoulder,-45],[waist,-30],[5,-31]],dark,1.8);
      } else {
        p([[-shoulder,-47],[-7,-51],[-2,-43],[7,-50],[shoulder,-45],[waist,-31],[-waist,-31]],dark);
        p([[-shoulder,-47],[-7,-50],[-5,-44],[-shoulder,-40]],ti>=2?metal:boot,1.8);
        p([[7,-50],[shoulder,-45],[shoulder,-39],[6,-43]],ti>=2?metalShade:boot,1.8);
        p([[-waist,-29],[-2,-28],[-7,ti===3?-13:-18],[-15,-22]],accent,1.8);
        if(ti>=2)p([[3,-29],[waist,-30],[16,-20],[6,-14]],main,1.8);
      }
      line([[-10,-46],[7,-30]],boot,4);
      if(ti===3)p([[-shoulder-3,-46],[-6,-51],[7,-46],[1,-39],[-13,-35],[-shoulder-5,-38]],accent);
    } else if(type==="mage") {
      if(ti===0) {
        p([[-shoulder,-46],[-5,-49],[5,-47],[2,-41],[-10,-41]],dark,1.8);
        line([[-7,-36],[4,-36]],accent,2.2);
      } else if(ti===1) {
        p([[-shoulder-2,-45],[-6,-51],[7,-50],[shoulder+3,-44],[shoulder+2,-36],[2,-40],[-shoulder,-38]],dark);
        p([[-4,-30],[2,-30],[0,-11],[-6,-13]],accent,1.5);
      } else {
        p([[-shoulder,-47],[-6,-51],[-2,-43],[-7,-37],[-shoulder-(ti===3?6:2),-39]],ti===3?light:accent);
        p([[5,-50],[shoulder+1,-46],[shoulder+3,-38],[5,-39],[1,-44]],ti===3?light:accent);
        p([[-7,-30],[-2,-29],[-6,-7],[-13,-9]],light,1.5);
        p([[4,-29],[8,-30],[15,-7],[8,-6]],light,1.5);
        if(ti===3)p([[-2,-42],[2,-42],[4,-38],[0,-34],[-4,-38]],accent,1.4);
      }
    } else if(type==="cleric") {
      p([[-7,-49],[-2,-45],[-4,hem+1],[-9,hem]],accent,1.7);
      p([[3,-46],[7,-49],[11,hem],[5,hem+1]],accent,1.7);
      if(ti>=1) {
        const end=ti===1?-39:ti===2?-35:-33;
        p([[-shoulder-3,-46],[-6,-52],[1,-47],[7,-52],[shoulder+4,-45],[shoulder+2,end],[0,end-4],[-shoulder-2,end]],light);
        if(ti>=2)line([[-shoulder,-39],[0,-40],[shoulder,-39]],ti===3?trim:accent,2.3);
      }
      if(ti===3)p([[-3,-29],[3,-29],[3,-23],[8,-23],[8,-19],[3,-19],[3,-13],[-3,-13],[-3,-19],[-8,-19],[-8,-23],[-3,-23]],trim,1.4);
    } else if(type==="breaker") {
      if(ti===0) {
        p([[-8,-44],[7,-44],[10,-21],[-10,-21]],boot);
        line([[-9,-48],[-6,-39]],accent,3);
        line([[8,-48],[5,-39]],accent,3);
      } else if(ti===1) {
        p([[-11,-43],[6,-47],[11,-34],[6,-24],[-11,-26]],bootShade);
        line([[-11,-43],[9,-30]],accent,4);
        p([[shoulder-4,-48],[shoulder+5,-45],[shoulder+7,-37],[shoulder-3,-36]],metal);
      } else {
        p([[-13,-46],[-5,-50],[7,-49],[14,-43],[12,-32],[4,-27],[-10,-30]],metal);
        p([[4,-46],[11,-43],[10,-33],[3,-30]],metalShade,.8);
        p([[-10,-43],[-5,-46],[1,-45],[-3,-41],[-9,-39]],"#e0e7df",.7);
        for(const side of [-1,1]){const x=shoulder*side;p([[x-side*5,-48],[x+side*4,-48],[x+side*8,-42],[x+side*5,-35],[x-side*4,-37]],metal);}
        if(ti===3)p([[-5,-40],[0,-44],[5,-40],[0,-35]],accent,1.6);
      }
    } else {
      // Ranger: short hunting jacket, reinforced vest, then shaped shoulder cloak.
      if(ti===0)line([[-9,-44],[7,-29]],boot,3.7);
      if(ti===1) {
        p([[-shoulder,-46],[-6,-49],[-4,-33],[-waist,-31]],"#8b7352",1.8);
        p([[5,-49],[shoulder,-44],[waist,-31],[4,-32]],"#8b7352",1.8);
      }
      if(ti>=2) {
        p([[-shoulder-2,-47],[-5,-51],[6,-49],[shoulder+4,-44],[shoulder+3,ti===3?-29:-35],[2,-37],[-shoulder-2,-37]],dark);
        line([[-shoulder,-40],[0,-42],[shoulder+1,-37]],ti===3?light:accent,2);
        p([[1,-47],[5,-46],[5,-42],[1,-41]],trim,1.4);
        p([[-waist,-29],[-3,-29],[-6,-18],[-14,-20]],main,1.8);
      }
    }
    p([[-waist-1,-31],[waist+1,-31],[waist+1,-27],[-waist-1,-27]],bootShade,1.7);
    p([[-3,-32],[2,-32],[2,-26],[-3,-26]],trim,1.4);
    // One rolled scroll case, readable as a single shape for the later return action.
    p([[waist-1,-26],[waist+5,-25],[waist+4,-16],[waist-2,-18]],boot,1.5);
    // Hands and forearms remain separate from weapon silhouettes.
    const sleeve=heavy&&ti>=2?metal:main;
    p([[shoulder-3,-43],[shoulder+3,-42],[shoulder+7,-31],[shoulder+2,-27],[shoulder-2,-34]],sleeve);
    p([[shoulder+2,-30],[shoulder+7,-32],[shoulder+8,-23],[shoulder+3,-21]],ti>=1?metalShade:boot,1.8);
    oval(shoulder+5,-22,3.4,4,look.skin.fill,1.7);
    const handX=heavy?-27:type==="assassin"?-20:-25;
    p([[-shoulder+2,-43],[-shoulder-4,-42],[handX+1,-35],[handX+5,-31],[-shoulder,-34]],sleeve);
    p([[handX+1,-36],[handX+5,-32],[handX+2,-27],[handX-3,-30]],ti>=1?metalShade:boot,1.8);
    // Keep the original face and headwear coordinates, eye shapes and hair intact.
    drawOriginalClassHead(type,pal,ti,t,gender,look);
    if(type==="assassin") {
      // A second bent forearm holds the right blade away from the head.
      p([[shoulder+3,-30],[shoulder+7,-32],[25,-39],[29,-35],[shoulder+8,-23]],boot,1.8);
      if(ti<3) {
        const len=ti===0?12:ti===1?16:21;
        p([[-22,-31],[-25-len,-38],[-23,-27]],metal,1.9);
        p([[26,-37],[32,-38-len],[30,-32]],metal,1.9);
      } else {
        p([[-22,-31],[-39,-45],[-37,-35],[-42,-34],[-34,-25],[-25,-25]],metal,2);
        p([[26,-37],[36,-59],[36,-46],[40,-46],[36,-34],[30,-31]],metal,2);
      }
      line([[-24,-34],[-19,-26]],trim,2.5);line([[24,-39],[31,-34]],trim,2.5);
      oval(27,-34,3,3.5,boot,1.6);
    } else if(type==="mage") {
      line([[-27,-3],[-27,-74]],OUTLINE,5.8);line([[-27,-3],[-27,-74]],"#9e6b46",2.8);
      if(ti===3)p([[-38,-79],[-38,-88],[-34,-85],[-33,-77],[-21,-77],[-20,-86],[-16,-88],[-16,-79],[-23,-70],[-31,-70]],trim,2.1);
      else if(ti>=1)p([[-35,-77],[-34,-84],[-30,-77],[-24,-77],[-20,-85],[-19,-77],[-24,-71],[-30,-71]],metal,1.8);
      const flicker=Math.sin(t*12)*.6;
      p([[-34,-81],[-35,-87],[-31,-91],[-29,-99-flicker],[-26,-92],[-22,-91],[-20,-85],[-23,-80],[-29,-78]],"#ee7541",1.8);
      p([[-29,-81],[-31,-86],[-27,-92],[-26,-87],[-23,-85],[-25,-81]],"#ffe2a0",.65);
    } else if(type==="cleric") {
      line([[-27,-3],[-27,-74]],OUTLINE,5.5);line([[-27,-3],[-27,-74]],ti>=2?metal:boot,2.7);
      if(ti===0) {
        p([[-27,-82],[-21,-74],[-27,-66],[-33,-74]],"#edd797",1.9);
      } else if(ti===1) {
        p([[-34,-81],[-27,-85],[-20,-81],[-21,-66],[-33,-66]],trim,2);
        p([[-31,-78],[-23,-78],[-24,-69],[-30,-69]],"#f4e5a9",1.2);
      } else {
        oval(-27,-77,ti===3?11:8,ti===3?11:9,trim,2.2);
        oval(-27,-77,ti===3?7.5:5,ti===3?7.5:6,dark,1.3);
        p([[-27,-83],[-23,-77],[-27,-71],[-31,-77]],"#f3e7a4",1.2);
        if(ti===3)for(const [x,y]of [[-27,-91],[-41,-77],[-13,-77]])p([[x,y-2],[x+2,y],[x,y+2],[x-2,y]],light,1.2);
      }
    } else if(type==="breaker") {
      // The maul is carried outside the face rather than across the forehead.
      line([[-28,-14],[-28,-65]],OUTLINE,6.5);line([[-28,-14],[-28,-65]],boot,3.4);
      if(ti===0)p([[-41,-72],[-19,-73],[-18,-59],[-40,-58]],"#777d86",2.5);
      if(ti===1){p([[-43,-74],[-17,-74],[-17,-57],[-43,-57]],metal,2.5);line([[-39,-72],[-39,-59]],bootShade,3);line([[-21,-72],[-21,-59]],bootShade,3);}
      if(ti===2)p([[-43,-76],[-36,-79],[-32,-74],[-24,-74],[-20,-79],[-15,-75],[-16,-55],[-23,-53],[-26,-58],[-34,-58],[-39,-54],[-44,-57]],metal,2.5);
      if(ti===3){p([[-45,-77],[-16,-77],[-13,-72],[-14,-55],[-44,-55]],metal,2.7);p([[-35,-66],[-29,-72],[-23,-66],[-29,-60]],accent,1.7);line([[-41,-74],[-41,-59]],trim,2);}
    } else {
      const reach=[39,42,45,48][ti],top=ti>=2?-65:-59,bottom=ti>=2?-9:-15;
      g.save();g.strokeStyle=OUTLINE;g.lineWidth=6;g.lineCap="round";g.beginPath();g.moveTo(-24,top);
      if(ti>=2){g.bezierCurveTo(-34,top+2,-27,top+9,-reach,-36);g.bezierCurveTo(-27,bottom-9,-34,bottom-2,-24,bottom);}
      else g.quadraticCurveTo(-reach,-37,-24,bottom);g.stroke();g.strokeStyle=ti>=2?metal:"#ac8156";g.lineWidth=3;g.stroke();g.restore();
      line([[-24,top],[-24,bottom]],"#d8d5b7",1.05);
      line([[-37,-36],[-12,-36]],"#d9c58a",1.5);
      p([[-10,-36],[-16,-39],[-16,-33]],metal,1.2);
      if(ti===3){p([[-26,top],[-31,top+3],[-27,top+8],[-23,top+5]],trim,1.5);p([[-26,bottom],[-31,bottom-3],[-27,bottom-8],[-23,bottom-5]],trim,1.5);}
    }
    oval(handX,-32,3.2,3.8,heavy?boot:look.skin.fill,1.7);
  }

  function drawHeroModel(type,pal,ti,t,gender,look) {
    if (type === "knight") drawRefinedKnight(ti,gender,look,t);
    else drawRefinedAdventurer(["assassin","mage","cleric","breaker","ranger"].includes(type)?type:"breaker",pal,ti,t,gender,look);
  }

  function drawCombatFireZone(g,fz,time=0){
    if(root.CombatVFX)return root.CombatVFX.zone(g,fz,time);
    const charging=fz.fuse>0,ground=fz.visual==='ground_slam';
    g.save();g.globalAlpha*=charging?1:Math.min(1,(fz.life||0)/.3);
    g.fillStyle=ground?'rgba(197,163,117,.13)':charging?'rgba(255,92,46,.18)':'rgba(255,110,40,.35)';
    g.strokeStyle=ground?'#ddbd88':charging?'#ff683b':'#ffba52';g.lineWidth=3;
    g.beginPath();g.arc(fz.x,fz.y,fz.radius,0,TAU);g.fill();g.stroke();
    if(charging){const progress=1-fz.fuse/(fz.warningDuration||.9);g.beginPath();g.arc(fz.x,fz.y,fz.radius*clamp(progress,.01,1),0,TAU);g.strokeStyle='#ffe07d';g.stroke();}
    g.restore();
  }
  function drawCombatWaves(g,state){
    if(root.CombatVFX)return root.CombatVFX.waves(g,state);
    for(const [list,color,width,alpha,start] of [[state.shockWaves,'#8ce0ff',5,.85,.2],[state.healWaves,'#7affb5',4,.7,.25]])for(const w of list||[]){
      const total=w.max??w.maxLife??.45,progress=clamp(1-w.life/total,0,1);
      g.save();g.globalAlpha*=Math.max(0,w.life/total)*alpha;g.strokeStyle=w.color||color;g.lineWidth=width;
      g.beginPath();g.arc(w.x,w.y,w.radius*(start+progress*(1-start)),0,TAU);g.stroke();g.restore();
    }
  }
  function drawCombatBeams(g,state){
    if(root.CombatVFX)return root.CombatVFX.beams(g,state);
    for(const beam of state.beams||[]){g.save();g.globalAlpha*=Math.max(0,beam.life/beam.max);g.strokeStyle=beam.color;g.lineWidth=4.2;if(beam.dashed)g.setLineDash([8,5]);g.beginPath();g.moveTo(beam.ax,beam.ay);g.lineTo(beam.bx,beam.by);g.stroke();g.restore();}
  }
  function drawCombatImpact(g, fx, visualScale = 1) {
    if(root.CombatVFX)return root.CombatVFX.impact(g,fx,visualScale);
    const t=Math.max(0,Math.min(1,1-fx.life/fx.max));
    const a=Math.max(0,1-t);
    g.save();g.translate(fx.x,fx.y);
    const impactAngle=Math.atan2(fx.dirY??0,fx.dirX??1);
    g.rotate(impactAngle);
    g.scale(visualScale,visualScale);

    g.globalAlpha=a*.94;
    g.lineCap="round";g.lineJoin="round";
    if(fx.kind==='swing_slash'||fx.kind==='swing_blunt'){
      g.globalAlpha*=.65;g.strokeStyle=fx.kind==='swing_blunt'?'#bdab91':'#f5d9c5';g.lineWidth=fx.kind==='swing_blunt'?4:2.5;
      g.beginPath();g.ellipse(0,0,15+12*t,8+8*t,0,-1,1);g.stroke();
    }else if(fx.kind==="shock"){
      g.rotate(-impactAngle);
      for(let i=0;i<3;i++){
        const x=(i-1)*(7+t*12)+Math.sin(t*33+i*2)*4;
        const y=Math.sin(i*2.6+t*19)*6, side=i%2?1:-1;
        g.beginPath();g.moveTo(x-8*side,y-27);g.lineTo(x+3*side,y-13);g.lineTo(x-6*side,y-5);
        g.lineTo(x+5*side,y+5);g.lineTo(x-1*side,y+13);g.lineTo(x+7*side,y+22);
        g.strokeStyle="#54b9ff";g.lineWidth=3.4;g.stroke();
        g.strokeStyle="#efffff";g.lineWidth=1.35;g.stroke();
      }
    }else if(fx.kind==="fire"){
      g.rotate(-impactAngle);
      for(let i=0;i<5;i++){
        const x=(i-2)*(5+8*t),y=10-i%2*6-t*22;
        g.beginPath();g.moveTo(x-5,y+4);g.quadraticCurveTo(x-8,y-5,x+2,y-15-i*2);
        g.quadraticCurveTo(x+7,y-4,x+4,y+4);g.closePath();
        g.fillStyle=i%2?"#ffca69":"#ff783d";g.fill();
      }
    }else if(fx.kind==="poison"||fx.kind==="glue"){
      const glue=fx.kind==="glue";
      for(let i=0;i<6;i++){
        const angle=i*TAU/6,spread=7+t*21;
        g.fillStyle=glue ? (i%2?"#b7e785":"#72a85c") : (i%2?"#c48ce9":"#9672cd");
        g.beginPath();g.ellipse(Math.cos(angle)*spread,Math.sin(angle)*spread*.75-t*9,
          glue ? 4-t*1.5 : 5+t*5,glue?2.4:4+t*4,angle,0,TAU);g.fill();
      }
    }else if(fx.kind==="pierce"||fx.kind==="spike"){
      if(fx.kind==="spike")g.rotate(-impactAngle-Math.PI/2);
      g.strokeStyle=fx.kind==="spike"?"#ffc2ae":"#e3f3ff";
      g.lineWidth=2.6;
      for(let i=-1;i<=1;i++){
        const x=6+17*t,y=i*(3+t*7);
        g.beginPath();g.moveTo(x-10,y*.4);g.lineTo(x+6,y);g.stroke();
      }
    }else if(fx.kind==="slash"){
      g.strokeStyle="#ffd4c0";g.lineWidth=5*(1-t)+1.5;
      g.beginPath();g.ellipse(0,0,22+19*t,12+13*t,0,-1.15,1.15);g.stroke();
      g.strokeStyle="#fff1e5";g.lineWidth=1.6;
      g.beginPath();g.ellipse(1,0,19+15*t,10+10*t,0,-.85,1.1);g.stroke();
    }else if(fx.kind==="block"){
      g.strokeStyle="#90d7ff";g.lineWidth=5*(1-t)+1.8;
      g.beginPath();g.arc(0,0,14+27*t,-1.15,1.15);g.stroke();
      g.lineWidth=2;g.beginPath();g.arc(0,0,8+12*t,0,TAU);g.stroke();
    }else if(fx.kind==="crush"){
      g.strokeStyle="#efb9ac";g.lineWidth=3;
      for(const side of [-1,1]){
        const x=side*(24-13*t);
        g.beginPath();g.moveTo(x,-15);g.lineTo(x,15);g.moveTo(x,-15);g.lineTo(x+side*5,-10);
        g.moveTo(x,15);g.lineTo(x+side*5,10);g.stroke();
      }
    }else{
      g.strokeStyle="#ead0a5";g.lineWidth=3*(1-t)+1;
      g.beginPath();g.ellipse(0,0,9+22*t,11+12*t,0,0,TAU);g.stroke();
      for(let i=0;i<5;i++){
        const angle=i*TAU/5,r=10+19*t,x=Math.cos(angle)*r,y=Math.sin(angle)*r;
        g.fillStyle=i%2?"#d3a372":"#f5d6a4";
        g.beginPath();g.moveTo(x-4,y-2);g.lineTo(x+3,y-3);g.lineTo(x+1,y+3);g.closePath();g.fill();
      }
    }
    g.restore();
  }

  function drawMaidenChain(g, owner, x, y, time, retracting) {
    const rise=owner.legHp<=0 ? -28 : owner.legId==="wheel" ? 22 : legRise(owner.legId);
    const startY=owner.y-(69+rise+monsterFlightLift(owner))*.56;
    const dx=x-owner.x, dy=y-startY, distance=Math.hypot(dx,dy);
    if(distance<1)return;
    g.save();g.translate(owner.x,startY);g.rotate(Math.atan2(dy,dx));
    g.lineCap="round";
    g.strokeStyle="#292734";g.lineWidth=6;
    g.beginPath();g.moveTo(0,0);g.lineTo(distance,0);g.stroke();
    const offset=(time*(retracting?-65:65)%9+9)%9;
    for(let i=offset;i<distance-3;i+=9){
      g.strokeStyle="#ccd5e3";g.lineWidth=1.8;
      g.beginPath();g.ellipse(i,0,5,2.7,0,0,Math.PI*2);g.stroke();
      g.strokeStyle="#7b879e";g.lineWidth=2.4;
      g.beginPath();g.moveTo(i+3,0);g.lineTo(i+8,0);g.stroke();
    }
    g.strokeStyle="#ede1db";g.lineWidth=2.8;
    g.beginPath();g.arc(distance-4,0,6,-1,3.8);g.stroke();
    g.restore();
  }

  function drawMonsterShot(g, shot) {
    let x=shot.x,y=shot.y,dx=shot.vx,dy=shot.vy;
    if(shot.mouth){
      const distance=Math.hypot(x-shot.startX,y-shot.startY);
      const p=clamp(distance/shot.renderReach,0,1);
      x+=(shot.mouth.x-shot.startX)*(1-p);
      y+=lerp(shot.mouth.y-shot.startY,-19,p);
      const speed=Math.hypot(dx,dy);
      if(p<1){
        dx-=(shot.mouth.x-shot.startX)*speed/shot.renderReach;
        dy+=(-19-(shot.mouth.y-shot.startY))*speed/shot.renderReach;
      }
    }
    g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));
    if(shot.visual==="bone"){
      g.strokeStyle="#8b807c";g.lineWidth=5;
      g.beginPath();g.moveTo(-19,0);g.lineTo(5,0);g.stroke();
      g.strokeStyle="#f4ebd5";g.lineWidth=2.5;
      g.beginPath();g.moveTo(-20,-3);g.lineTo(-15,0);g.lineTo(-20,3);
      g.moveTo(-15,0);g.lineTo(5,0);g.stroke();
      g.fillStyle="#a3f4db";g.beginPath();g.moveTo(8,0);g.lineTo(0,-4);g.lineTo(0,4);g.fill();
    }else{
      const golden=shot.visual==="gold_dragon_head"||shot.visual==="gold_dragon_body";
      g.fillStyle=golden?"#ffc04d":"#fa794b";g.strokeStyle="#873b38";g.lineWidth=2;
      g.beginPath();g.moveTo(-27,-5);g.quadraticCurveTo(-12,-3,-6,-8);
      g.quadraticCurveTo(9,-10,10,0);g.quadraticCurveTo(8,10,-6,7);
      g.quadraticCurveTo(-13,4,-24,7);g.lineTo(-17,1);g.closePath();g.fill();g.stroke();
      g.fillStyle=golden?"#fff5b2":"#ffd58b";
      g.beginPath();g.ellipse(0,0,6.5,4.5,0,0,Math.PI*2);g.fill();
    }
    g.restore();
  }

  function drawCrossbowBolt(g,pr) {
    const speed=Math.hypot(pr.vx,pr.vy);
    if(!speed)return;
    const muzzle=26;
    const travelled=pr.startX===undefined ? muzzle+24 : Math.hypot(pr.x-pr.startX,pr.y-pr.startY);
    const tail=Math.min(25,Math.max(2,pr.visualTravel??travelled));
    g.save();
    g.translate(pr.x,pr.y-(pr.renderLift??14));
    g.rotate(Math.atan2(pr.vy,pr.vx));
    g.beginPath();g.rect(-tail,-7,tail+.5,14);g.clip();
    g.strokeStyle="#171820";g.lineWidth=3.8;
    g.beginPath();g.moveTo(-25,0);g.lineTo(-4,0);g.stroke();
    g.strokeStyle="#bb947a";g.lineWidth=1.75;g.stroke();
    g.fillStyle="#9ebcde";
    g.beginPath();g.moveTo(-25,-3.5);g.lineTo(-18,-2.5);g.lineTo(-13,0);
    g.lineTo(-18,2.5);g.lineTo(-25,3.5);g.lineTo(-22,0);g.closePath();g.fill();
    g.fillStyle="#d7ebfa";
    g.beginPath();g.moveTo(0,0);g.lineTo(-10,-4.1);g.lineTo(-7,0);g.lineTo(-10,4.1);g.closePath();g.fill();
    g.restore();
  }

  function drawProjectile(g,pr,time) {
    const point=root.DungeonSim?.projectileRenderPoint?.(pr);
    if(point)pr={...pr,x:point.x,y:point.y,vx:point.vx,vy:point.vy,visualTravel:point.travelled,renderLift:0,mouth:null};
    if(pr.kind==="goblin_dagger"){g.save();g.translate(pr.x,pr.y);g.rotate(Math.atan2(pr.vy,pr.vx));g.fillStyle="#c8d6e5";g.strokeStyle="#282333";g.lineWidth=1.5;g.beginPath();g.moveTo(11,0);g.lineTo(-3,-3.5);g.lineTo(-3,3.5);g.closePath();g.fill();g.stroke();g.fillStyle="#805637";g.fillRect(-9,-1.8,6,3.6);g.restore();return;}
    if(root.CombatVFX?.projectile(g,pr,time))return;
    if(["anchor_volley_bolt","arrow_rain","hero_arrow","tether_arrow","trap_disarm"].includes(pr.kind)){
      drawCrossbowBolt(g,pr);
      return;
    }
    if(pr.kind==="goblin_glue"&&root.GlueVisuals){
      root.GlueVisuals.projectile(g,pr,pr.x,pr.y,1,time);
    }else if(pr.kind==="dragon_breath"||pr.kind==="hero_fireball"||pr.kind==="ember"||pr.visual==="bone"||pr.visual==="dragon_body"||pr.visual==="gold_dragon_body"){
      drawMonsterShot(g,pr);
    }else{
      g.save();
      const speed=Math.hypot(pr.vx||0,pr.vy||0);
      if(speed>1){
        const tail=Math.min(pr.kind==="tether_arrow"?34:pr.from==="hero"?25:20,Math.max(2,pr.visualTravel??100));
        g.strokeStyle=pr.color||"#f3d6aa";g.globalAlpha=.72;g.lineWidth=3;
        g.beginPath();g.moveTo(pr.x,pr.y);
        g.lineTo(pr.x-pr.vx/speed*tail,pr.y-pr.vy/speed*tail);g.stroke();
      }
      g.globalAlpha=1;g.fillStyle=pr.color||"#f3d6aa";g.strokeStyle="#191620";
      g.lineWidth=2;g.beginPath();g.arc(pr.x,pr.y,5,0,Math.PI*2);g.fill();g.stroke();
      g.restore();
    }
  }

  function drawTetheredHero(g,hero,owner,time) {
    const pull=Math.sign(owner.x-hero.x)||1;
    g.save();g.translate(hero.x,hero.y);g.rotate(-pull*.28+Math.sin(time*43)*.09);
    drawAdventurer(g,0,0,.84,hero,time,pull>0);
    g.restore();
  }

  function drawReleasedHero(g,hero,exit,time) {
    const p=Math.min(1,(time-exit.at)/.30);
    const out=1-(1-p)*(1-p);
    const x=exit.x+(hero.x-exit.x)*out;
    const y=exit.y+(hero.y-exit.y)*out-Math.sin(p*Math.PI)*6;
    g.save();g.translate(x,y);g.rotate((Math.sign(x-exit.x)||1)*.42*(1-p));
    drawAdventurer(g,0,0,.84*(.93+.07*out),hero,time,hero.facing>=0);
    if(hero.stunned>0){
      g.fillStyle="#ffe28a";
      for(let i=0;i<3;i++){
        const a=time*12+i*TAU/3;
        g.beginPath();g.arc(Math.cos(a)*12,-45+Math.sin(a)*4,2,0,TAU);g.fill();
      }
    }
    g.restore();
  }

  function eventStrength(event, time, duration) {
    return event ? clamp(1 - (time - event.at) / duration, 0, 1) : 0;
  }

  function drawCaptiveHero(hero,t,scale,facing,monster,entryLocal) {
    const cage = hero.maidenCage;
    const elapsed = cage.elapsed || 0;
    const intake = clamp((elapsed - .06) / .40, 0, 1);
    const pulled = intake * intake * (3 - 2 * intake);
    const entryX = entryLocal?.x ?? (cage.entryX ?? (hero.x - monster.x)) / (facing * scale);
    const entryY = entryLocal?.y ?? (cage.entryY ?? (hero.y - monster.y)) / scale + 55;
    const inside = clamp((intake - .55) / .45, 0, 1);
    const feetX = lerp(entryX,0,pulled);
    const feetY = lerp(entryY,14,pulled) - Math.sin(pulled*Math.PI)*11;
    g.save();
    if (intake>=.98) {
      const margin = (1 - inside) * 54;
      g.beginPath();g.rect(-29-margin,-69-margin,58+margin*2,87+margin*2);g.clip();
    }
    g.translate(feetX,feetY);
    g.rotate(Math.sign(entryX||1)*(.34*Math.sin(pulled*Math.PI) + Math.sin(elapsed*38)*.07));
    drawAdventurer(g,0,0,lerp(1,.93,pulled),hero,t,entryX<0);
    g.restore();
  }

  function drawWingBack(...args) { return withRoyalPartPaint(args[0], drawWingBackBase, args); }
  function drawWingBackBase(wingId, t, flight, hitPart = null, hitSize = 0, mount = null) {
    const wingPhase = t * 12.5, wingBeat = Math.sin(wingPhase) * (2 + flight * 23);
    const my = mount?.y ?? -57;
    const spread = mount?.spread ?? 0;
    g.save();
    g.translate(0, my);
    if (wingId === "rotor_wings") {
      // Twin boom struts + rear shrouded rotor rings (drawn behind central gearbox)
      for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1);
        if (hitPart === "wing") g.rotate(-hitSize * .65);
        const rx = 37 + spread;
        // Steel mounting boom rooted cleanly at center gearbox
        tracePoly([[4, -4], [rx - 1, -22], [rx + 1, -17], [6, 1]], "#9dbac9", () => {
          g.fillStyle = "#536b7d"; g.fillRect(4, -22, rx - 2, 24);
        }, 2.1);
        // Shroud ring
        g.strokeStyle = OUTLINE; g.lineWidth = 6.5;
        g.beginPath(); g.arc(rx, -20, 17, 0, TAU); g.stroke();
        g.fillStyle = "#3b5f76"; g.strokeStyle = "#9dbac9"; g.lineWidth = 3.8;
        g.beginPath(); g.arc(rx, -20, 17, 0, TAU); g.fill(); g.stroke();
        // Spinning 3-blade rotor
        const spin = -t * 38;
        g.strokeStyle = "#e1e9de"; g.lineWidth = 4;
        for (let n = 0; n < 3; n++) {
          const a = spin + n * TAU / 3;
          g.beginPath(); g.moveTo(rx + Math.cos(a) * 4, -20 + Math.sin(a) * 4);
          g.lineTo(rx + Math.cos(a) * 17, -20 + Math.sin(a) * 17); g.stroke();
        }
        // Rear protective crossbar guard over rotor
        g.strokeStyle = OUTLINE; g.lineWidth = 4.5;
        g.beginPath(); g.moveTo(rx - 15, -20); g.lineTo(rx + 15, -20); g.stroke();
        g.strokeStyle = "#8ea3b0"; g.lineWidth = 2.2; g.stroke();
        drawBearing(rx, -20, 4.2, "#d2bd78", "#3b5f76");
        if (flight > .12) {
          g.globalAlpha *= flight * .66; g.strokeStyle = "#aac9dd"; g.lineWidth = 1.7;
          for (let i = 0; i < 3; i++) {
            const y = 7 + i * 9 + (t * 51) % 9;
            g.beginPath(); g.moveTo(rx - 8 - i * 3, y); g.quadraticCurveTo(rx, y + 3, rx + 10 + i * 3, y); g.stroke();
          }
        }
        g.restore();
      }
      // Central bolted steel mechanical backpack gearbox strapped to the torso back
      tracePoly([[-12, -10], [12, -10], [14, 7], [9, 13], [-9, 13], [-14, 7]], "#536b7d", () => {
        g.fillStyle = "#364a59"; g.fillRect(0, -10, 15, 24);
        g.fillStyle = "#9dbac9"; g.fillRect(-12, -10, 24, 3.5);
      }, 2.4);
      drawBearing(0, 1, 5.2, "#d2bd78", "#2d3b47");
      for (const vx of [-7, 7]) {
        tracePoly([[vx - 2, -7], [vx + 2, -7], [vx + 2, -2], [vx - 2, -2]], "#1d2730", null, 1.2);
      }
    } else {
      // Twin articulated dark-slate bat wings sprouting from central harness clasp
      for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1);
        if (hitPart === "wing") g.rotate(-hitSize * .65);
        if (spread > 0) {
          // Leather & iron shoulder-strap bridge connecting central clasp to wide-torso wing roots
          tracePoly([[4, -4], [8 + spread, -5], [8 + spread, 4], [4, 5]], "#4a332b", () => {
            g.fillStyle = "#7a5848"; g.fillRect(4, -5, 5 + spread, 3.5);
          }, 2.0);
        }
        g.translate(spread, 0);
        const sweep = Math.sin(wingPhase) * flight;
        g.translate(5, -5); g.rotate(-.16 * sweep); g.scale(.84 + flight * .34 + .15 * sweep, 1); g.translate(-5, 5);
        drawLayeredShape(() => {
          g.moveTo(4, -5);
          g.quadraticCurveTo(28, -23 - wingBeat, 46, -17 - wingBeat);
          g.quadraticCurveTo(38, 0 - wingBeat, 41, 15);
          g.quadraticCurveTo(27, 6, 18, 13); g.lineTo(5, 5); g.closePath();
        }, "#63749c", () => {
          g.fillStyle = "#3e4a6b"; g.beginPath(); polyPath([[16, -8], [46, -18 - wingBeat], [43, 17], [16, 15]]); g.fill();
        }, 2.3);
        g.strokeStyle = "#adbbe3"; g.lineWidth = 2.0; g.lineCap = "round";
        g.beginPath(); g.moveTo(7, -3); g.lineTo(39, -13 - wingBeat);
        g.moveTo(24, -10 - wingBeat * .5); g.lineTo(39, 13); g.stroke();
        g.restore();
      }
      // Central leather & riveted steel dorsal wing-harness clasp
      tracePoly([[-10, -6], [10, -6], [8, 8], [0, 12], [-8, 8]], "#4a332b", () => {
        g.fillStyle = "#7a5848"; g.fillRect(-9, -6, 10, 16);
      }, 2.1);
      drawBearing(0, 2, 3.6, "#c2d7ff", "#3b4566");
    }
    g.restore();
  }

  function drawWingSide(...args) { return withRoyalPartPaint(args[0], drawWingSideBase, args); }
  function drawWingSideBase(wingId, t, flight, hitPart = null, hitSize = 0, mount = null, sideDir = 1) {
    const wingPhase = t * 12.5, wingBeat = Math.sin(wingPhase) * (2 + flight * 21);
    const my = mount?.y ?? -57;
    g.save();
    if (sideDir < 0) g.scale(-1, 1);
    g.translate(0, my);
    if (wingId === "rotor_wings") {
      // Far rotor blade edge peeking behind back
      g.save();
      if (hitPart === "wing") g.rotate(-hitSize * .55);
      g.strokeStyle = "#6c8799"; g.fillStyle = "#2b4659"; g.lineWidth = 3;
      g.beginPath(); g.ellipse(-26, -22, 6, 14, -0.25, 0, TAU); g.fill(); g.stroke();
      g.restore();
      // Central bolted steel backpack gearbox on spine (-X)
      tracePoly([[-15, -10], [-1, -10], [2, 6], [-3, 12], [-14, 10], [-17, 2]], "#536b7d", () => {
        g.fillStyle = "#364a59"; g.fillRect(-16, -2, 18, 14);
        g.fillStyle = "#9dbac9"; g.fillRect(-15, -10, 14, 3);
      }, 2.3);
      drawBearing(-8, 1, 4.4, "#d2bd78", "#2d3b47");
      // Near angled steel boom + foreshortened side rotor shroud + spinning 3-blade rotor
      g.save();
      if (hitPart === "wing") g.rotate(-hitSize * .65);
      tracePoly([[-9, -4], [-29, -22], [-26, -17], [-6, 1]], "#9dbac9", () => {
        g.fillStyle = "#536b7d"; g.fillRect(-29, -22, 23, 12);
      }, 2.1);
      const rx = -29, ry = -20;
      g.strokeStyle = OUTLINE; g.lineWidth = 6.0;
      g.beginPath(); g.ellipse(rx, ry, 8.5, 17, -0.22, 0, TAU); g.stroke();
      g.fillStyle = "#3b5f76"; g.strokeStyle = "#9dbac9"; g.lineWidth = 3.5;
      g.beginPath(); g.ellipse(rx, ry, 8.5, 17, -0.22, 0, TAU); g.fill(); g.stroke();
      const spin = t * 38;
      g.strokeStyle = "#e1e9de"; g.lineWidth = 3.5; g.lineCap = "round";
      for (let n = 0; n < 3; n++) {
        const a = spin + n * TAU / 3;
        g.beginPath();
        g.moveTo(rx + Math.cos(a) * 2.5, ry + Math.sin(a) * 4);
        g.lineTo(rx + Math.cos(a) * 8, ry + Math.sin(a) * 16.5);
        g.stroke();
      }
      drawBearing(rx, ry, 3.8, "#d2bd78", "#3b5f76");
      if (flight > .12) {
        g.globalAlpha *= flight * .66; g.strokeStyle = "#aac9dd"; g.lineWidth = 1.7;
        for (let i = 0; i < 3; i++) {
          const wy = 7 + i * 9 + (t * 51) % 9;
          g.beginPath(); g.moveTo(rx - 6 - i * 2, wy); g.quadraticCurveTo(rx, wy + 3, rx + 7 + i * 2, wy); g.stroke();
        }
      }
      g.restore();
    } else {
      // Far bat wing peeking behind back (-X)
      g.save();
      if (hitPart === "wing") g.rotate(-hitSize * .55);
      const sweep = Math.sin(wingPhase) * flight;
      g.translate(-5, -6); g.rotate(.16 * sweep); g.scale(.86 + flight * .30 + .12 * sweep, 1); g.translate(5, 6);
      drawLayeredShape(() => {
        g.moveTo(-4, -8);
        g.quadraticCurveTo(-24, -27 - wingBeat * 0.85, -41, -21 - wingBeat * 0.85);
        g.quadraticCurveTo(-33, -4 - wingBeat * 0.8, -35, 10);
        g.quadraticCurveTo(-23, 2, -16, 9); g.lineTo(-4, 2); g.closePath();
      }, "#3e4a6b", null, 2.1);
      g.restore();

      // Central dorsal leather wing-harness clasp
      tracePoly([[-10, -6], [-1, -6], [2, 6], [-3, 10], [-10, 6]], "#4a332b", () => {
        g.fillStyle = "#7a5848"; g.fillRect(-10, -6, 10, 5);
      }, 2.1);
      drawBearing(-5, 1, 3.4, "#c2d7ff", "#3b4566");

      // Near articulated slate-blue bat wing sweeping back (-X)
      g.save();
      if (hitPart === "wing") g.rotate(-hitSize * .65);
      g.translate(-5, -5); g.rotate(.18 * sweep); g.scale(.86 + flight * .34 + .15 * sweep, 1); g.translate(5, 5);
      drawLayeredShape(() => {
        g.moveTo(-4, -5);
        g.quadraticCurveTo(-28, -23 - wingBeat, -46, -17 - wingBeat);
        g.quadraticCurveTo(-38, 0 - wingBeat, -41, 15);
        g.quadraticCurveTo(-27, 6, -18, 13); g.lineTo(-5, 5); g.closePath();
      }, "#63749c", () => {
        g.fillStyle = "#3e4a6b"; g.beginPath(); polyPath([[-16, -8], [-46, -18 - wingBeat], [-43, 17], [-16, 15]]); g.fill();
      }, 2.3);
      g.strokeStyle = "#adbbe3"; g.lineWidth = 2.0; g.lineCap = "round";
      g.beginPath(); g.moveTo(-7, -3); g.lineTo(-39, -13 - wingBeat);
      g.moveTo(-24, -10 - wingBeat * .5); g.lineTo(-39, 13); g.stroke();
      g.restore();
    }
    g.restore();
  }

  const ASYMMETRIC_SIDE_PARTS = new Set([
    "janus", "orc", "gold_head",
    "ogre", "maiden", "goblin"
  ]);

  function isAsymmetricSidePart(partId) {
    return ASYMMETRIC_SIDE_PARTS.has(partId);
  }

  function resolveModularView(view, backFlag = false) {
    if (backFlag || view === "back" || view === "up") return "back";
    if (view === "side_right" || view === "right") return "side_right";
    if (view === "side_left" || view === "left") return "side_left";
    if (view === "side") return "side";
    return "front";
  }

  // Refit individual salvaged parts with the same enamel/metal/accent palette
  // as the royal kit. Never filter the completed actor: that also tints gold,
  // crimson plumes, shadows and the already-painted royal weapon.
  let royalRefit = false;
  const royalPaintContexts = new WeakMap();
  const royalPaintColors = new Map();
  const royalPalette = new Set([
    OUTLINE, ROYAL_NAVY, ROYAL_NAVY_HI, ROYAL_NAVY_DEEP,
    ROYAL_STEEL, ROYAL_STEEL_HI, ROYAL_STEEL_SHADE, ROYAL_STEEL_DEEP,
    ROYAL_GOLD, ROYAL_GOLD_HI, ROYAL_GOLD_SHADE,
    ROYAL_CRIMSON, ROYAL_CRIMSON_HI, ROYAL_CRIMSON_SHADE, ROYAL_GLOW
  ]);
  function royalPartColor(color) {
    if (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color)) return color;
    if (royalPalette.has(color)) return color;
    if (royalPaintColors.has(color)) return royalPaintColors.get(color);
    const [r, green, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    const hi = Math.max(r, green, b), lo = Math.min(r, green, b);
    const light = (hi + lo) / 2;
    let paint;
    if (hi < 58) paint = OUTLINE;
    // Existing yellow details become gilt; red details become crimson.
    else if (r > b * 1.35 && green > b * 1.2 && green >= r * .7)
      paint = light > 185 ? ROYAL_GOLD_HI : light > 105 ? ROYAL_GOLD : ROYAL_GOLD_SHADE;
    else if (r > green * 1.45 && r > b * 1.15)
      paint = light > 145 ? ROYAL_CRIMSON_HI : light > 80 ? ROYAL_CRIMSON : ROYAL_CRIMSON_SHADE;
    // Pale bevels and neutral surfaces read as steel, colored panels as enamel.
    else if (light > 190) paint = ROYAL_STEEL_HI;
    else if (hi - lo < 35) paint = light > 125 ? ROYAL_STEEL : light > 78 ? ROYAL_STEEL_SHADE : ROYAL_STEEL_DEEP;
    else paint = light > 155 ? ROYAL_STEEL : light > 110 ? ROYAL_NAVY_HI : light > 65 ? ROYAL_NAVY : ROYAL_NAVY_DEEP;
    royalPaintColors.set(color, paint);
    return paint;
  }
  function withRoyalPartPaint(partId, draw, args) {
    if (!royalRefit || String(partId).startsWith("royal_")) return draw(...args);
    const original = g;
    let painted = royalPaintContexts.get(original);
    if (!painted) {
      painted = new Proxy(original, {
        get(target, key) {
          const value = Reflect.get(target, key, target);
          if (key === "createLinearGradient" || key === "createRadialGradient") return (...values) => {
            const gradient = value.apply(target, values);
            const add = gradient.addColorStop.bind(gradient);
            gradient.addColorStop = (offset, color) => add(offset, royalPartColor(color));
            return gradient;
          };
          return typeof value === "function" ? value.bind(target) : value;
        },
        set(target, key, value) {
          return Reflect.set(target, key, key === "fillStyle" || key === "strokeStyle" ? royalPartColor(value) : value, target);
        }
      });
      royalPaintContexts.set(original, painted);
      royalPaintContexts.set(painted, painted);
    }
    g = painted;
    try { return draw(...args); }
    finally { g = original; }
  }
  function drawModularMonster(ctx,x,y,scale,monster,t,stability="balanced",battle=null){
    const previous = royalRefit;
    royalRefit = !!monster.royalPaint;
    try { return drawModularMonsterBase(ctx,x,y,scale,monster,t,stability,battle); }
    finally { royalRefit = previous; g = ctx; }
  }
  function drawModularMonsterBase(ctx, x, y, scale, monster, t, stability = "balanced", battle = null) {
    const worldTransform=ctx.getTransform?.();
    g = ctx;
    animT = t;
    const hasLeg = monster.legHp > 0 && monster.legId;
    const hasHead = monster.headHp > 0 && monster.headId;
    const pose = battle?.locomotion ?? root.DungeonSim?.getMonsterLocomotion?.(monster);
    const wheel = hasLeg && monster.legId === "wheel";
    const spring = hasLeg && monster.legId === "spring";
    const stoneSupported=monster.stoneRide?.stage==="roll";
    const isAirborne = !stoneSupported&&["air","dive","glide","falling"].includes(monster.flightState);
    const flightLift=monsterFlightLift(monster);
    const flight=stoneSupported?0:clamp(battle?.flightAmount??flightLift/36,0,1);
    const dragonBody=["dragon_body","gold_dragon_body"].includes(monster.bodyId);
    const flightSpeed=battle?.flightSpeed??pose?.airSpeed??0;
    const climb=battle?.verticalSpeed??monster.flightVerticalSpeed??0;
    const batWing=!dragonBody&&monster.wingId==="bat_wings"&&monster.wingHp>0;
    const rotorWing=!dragonBody&&monster.wingId==="rotor_wings"&&monster.wingHp>0;
    // A dragon's centre of mass rotates around the torso, not its feet.
    // The head leads, legs trail. During climbs it raises its nose;
    // in a diving pass the body pitches further forward.
    // A stationary dragon hovers upright; pitch belongs to active flight,
    // climbing or a diving attack, not simply having lift.
    let view = resolveModularView(battle?.view || monster.view, Boolean(battle?.back));
    // In the overhead battlefield, actual travel (not the previous aim/facing)
    // determines whether the head is seen from the front, back or side.
    const airX = battle?.flightDir ?? pose?.airDirX ?? 0;
    const airY = pose?.airDirY ?? 0;
    const directionalFlight = isAirborne && monster.flightState !== "falling" && battle?.flightDir == null && Number.isFinite(pose?.airDirY) && flightSpeed > 2 && Math.hypot(airX,airY) > .01;
    if (directionalFlight && Math.abs(airY) >= Math.abs(airX)) view = airY < 0 ? "back" : "front";
    else if (directionalFlight) view = airX < 0 ? "side_left" : "side_right";
    const isBack = view === "back";
    const isSide = view === "side_right" || view === "side_left" || view === "side";
    // Scripted side-on cutscenes supply flightDir without a world direction.
    const scriptedSideFlight = !battle?.view && !monster.view && !battle?.back && Number.isFinite(battle?.flightDir);
    const horizontalFlight = (isSide || scriptedSideFlight) && flightSpeed > 2 ? clamp(Math.abs(airX),0,1) : 0;
    const dragonMotion=clamp(flightSpeed/70,0,1);
    const flightLean=dragonBody&&monster.flightState!=="falling"?horizontalFlight*flight*clamp(.72*dragonMotion-.003*climb+(monster.flightState==="dive"?.24:0)+(monster.pendingStrike?.breathActive?.19:0),-.24,1.10):0;
    const winding = monster.pendingStrike;
    const windingWheel = wheel && winding?.kind === "wheel";
    const rushing = wheel && monster.wheelRush;
    const brake = wheel ? pose?.brake || 0 : 0;
    const visualTime = battle?.time ?? t;
    const visual = battle?.visual ?? root.DungeonSim?.getMonsterVisuals?.(monster);
    const attack = visual?.attack;
    const firingRail = monster.bodyId==="crossbow" && (monster.anchorVolley ||
      (eventStrength(attack,visualTime,.18)>0 && attack.dirX!==undefined ? attack : null));
    const headWinding=winding?.wheelHead||winding;
    const breathing=headWinding?.kind==="dragon_breath"||visual?.head?.kind==="breath"&&eventStrength(visual.head,visualTime,.22)>0;
    const wheelDirection = windingWheel ? winding.dirX : rushing ? rushing.dirX : pose?.dirX;
    const facing = firingRail && Math.abs(firingRail.dirX)>.01 ? Math.sign(firingRail.dirX)
      : wheel && Math.abs(wheelDirection)>.08 ? Math.sign(wheelDirection) : monster.facing||1;
    // Hovering is a valid combat posture. Only actual movement or a
    // close-range dive pitches a non-dragon flyer forward.
    const signedAirMotion=clamp(flightSpeed/110,0,1)*(directionalFlight ? Math.abs(airX) : clamp((battle?.flightDir??pose?.airDirX??facing)*facing,-1,1));
    const diving=monster.flightState==="dive"||monster.wingMeleeSortie?.phase==="approach"||monster.batSortie?.phase==="approach"||!!monster.maidenSwoop;
    const aiming=firingRail||breathing||((monster.bodyId==="crossbow"||monster.bodyId==="goblin")&&(flightSpeed<8||eventStrength(attack,visualTime,.38)>0));
    const wingLean=monster.flightState!=="falling"&&(batWing||rotorWing)?horizontalFlight*flight*(aiming?0:clamp(signedAirMotion*(batWing?.36:.17)+(diving?(batWing?.20:.14):0)-climb*.0018,-.28,.62)):0;
    const effort = isAirborne ? 0 : clamp((pose?.speed || 0) / 65, 0, 1);
    const travel = pose?.travel || 0;
    const gait = travel / (monster.legId === "dragon_leg" || monster.legId === "gold_dragon_leg" ? 9
      : monster.legId === "brute_leg" ? 8 : monster.legId === "twig" ? 5.5 : 6.5);
    const stride = Math.cos(gait) * effort;
    const springHeavy = spring && root.DungeonSim?.getBody(monster.bodyId)?.weight >= 3;
    const pounce = spring && monster.springPounce;
    const springWave = (1 - Math.cos(gait)) / 2;
    const springLift = spring && !springHeavy && !isAirborne
      ? pounce ? 23 * Math.sin(Math.PI * clamp(pounce.distance / 108, 0, 1))
        : 15 * springWave * effort : 0;
    const compression = springHeavy ? 6 : spring && winding?.kind === "pounce"
      ? 11 * clamp(1 - winding.remaining / .36, 0, 1) : spring ? 4.5 * (1 - springWave) * effort : 0;
    const isCrawling = !hasLeg;
    const noLegDrop = hasLeg ? 0 : 28;
    const cPhase = (pose?.travel||0)/3.8;
    const crawlEffort=isCrawling?clamp((pose?.speed||0)/24,0,1):0;
    const crawlLean = isCrawling ? 0.42 + Math.sin(cPhase) * 0.16*crawlEffort : 0;
    const wobble = (stability === "overload" && hasLeg) ? Math.sin(t * 4.8) * 0.11 : 0;
    const charge = windingWheel ? clamp(1 - winding.remaining / .38, 0, 1) : 0;
    const wheelLean = firingRail||breathing ? 0 : wobble + (windingWheel ? -.22 * charge
      : rushing ? .18 + .14 * rushing.speed / 445
        : brake > 0 ? .48 * Math.sin(brake * Math.PI * .5) : .11 * effort);
    const royalWalk = monster.legId === "royal_leg" || monster.bodyId === "royal_body";
    const isRoyalFrame = monster.bodyId==="royal_body" || !!monster.royalWeapon;
    const royalChug = isRoyalFrame && !isAirborne ? Math.sin(t * 21) * 0.45 : 0;
    const bob = firingRail||breathing ? 0 : isCrawling ? Math.abs(Math.sin(cPhase)) * 4.2*crawlEffort
      : wheel || spring ? 0 : royalWalk && effort > 0.05 ? Math.abs(Math.sin(gait * 2.5)) * effort * 1.4 + royalChug
      : isRoyalFrame ? royalChug + Math.sin(t * 2.4) * 0.6
      : Math.sin(t * 3.5) * (1 - effort) * 1.4;
    const armSwing = isCrawling ? Math.sin(cPhase) * 1.18*crawlEffort : Math.sin(t * 2.5) * .09 + stride * .28;
    const hit = eventStrength(visual?.hit,visualTime, isRoyalFrame ? .36 : .28);
    const hitPart = hit > 0 ? visual.hit.kind : null;
    const hitSize = hit * (.7 + .3*Math.cos((1-hit)*Math.PI*3));
    const fresh = eventStrength(attack,visualTime,attack?.kind==="shot"?.18: isRoyalFrame ? .48 : .39);
    const strike = fresh * (.82 + .18 * Math.cos((1-fresh)*Math.PI));
    const meleeWindup = winding?.kind==="melee"
      ? clamp(1 - winding.remaining / (monster.bodyId==="ogre"?.43:.30),0,1) : 0;
    const chainWindup = winding?.kind==="chain" ? clamp(1-winding.remaining/.42,0,1) : 0;
    const shot = attack?.kind==="shot" ? strike : 0;
    const thrown = attack?.kind==="throw" ? strike : clamp((monster.glueVolleyFlash||0)/.38,0,1);
    const attackSwing = -meleeWindup*.88 - chainWindup*.65 +
      (attack?.kind==="melee" || attack?.kind==="chain" ? strike*1.34 : 0) +
      thrown*1.15 + shot*.55 + (pounce ? .45 : 0);
    const swing = armSwing*(1-fresh) + attackSwing;
    const sideBaseSwing = (isCrawling ? Math.sin(cPhase) * 1.18*crawlEffort : Math.sin(t * 2.5) * .06) * (1-fresh) + attackSwing;
    const walkSwing = isCrawling ? 0 : stride * (1-fresh) * (1-meleeWindup) * (1-chainWindup);
    const royalWind = monster.royalWeapon ? 1 - (1 - meleeWindup) * (1 - meleeWindup) : meleeWindup;
    const royalTremor = isRoyalFrame ? Math.sin(t * 38) * royalWind * 0.045 : 0;
    const royalRock = isRoyalFrame && hitPart ? (-hitSize * 0.28 + Math.sin((1 - hit) * Math.PI * 2.6) * hit * 0.14) : 0;
    const captive = battle?.captive;
    const intake = captive ? captive.maidenCage.elapsed || 0 : 0;
    const release = eventStrength(visual?.cage,visualTime,.42);
    const closing=clamp((intake-.52)/.26,0,1);
    const open = battle?.cageOpen ?? (captive ? 1-closing*closing*(3-2*closing)
      : battle?.tethered ? 1 : battle?.chainOut ? lerp(1,.65,strike)
      : release ? Math.sin(Math.PI*Math.pow(release,.62))
      : chainWindup*.65);

    // Squash & stretch when attaching a salvaged part
    let sx = 1, sy = 1;
    if (monster.assembleAnim && monster.assembleAnim.timer > 0) {
      const p = 1 - monster.assembleAnim.timer / monster.assembleAnim.max;
      const bounce = Math.sin(p * Math.PI * 2.5) * (1 - p) * 0.24;
      sx = 1 - bounce;
      sy = 1 + bounce;
    }

    g.save();
    g.translate(x, y);
    if (monster.ambushReady) {
      g.save();
      g.strokeStyle = "rgba(170, 130, 255, 0.72)";
      g.fillStyle = "rgba(110, 70, 190, 0.18)";
      g.lineWidth = 2;
      g.setLineDash([4, 3]);
      g.beginPath(); g.ellipse(0, 0, 26 * scale, 10 * scale, 0, 0, TAU); g.fill(); g.stroke();
      g.restore();
    }
    if (isCrawling&&crawlEffort>.03) {
      // Ground drag trail marks behind crawling torso
      g.save();
      g.strokeStyle = "rgba(120, 225, 175, 0.35)";
      g.lineWidth = 2.6;
      g.setLineDash([5, 4]);
      g.beginPath();
      g.moveTo(-facing * 26 * scale, 2);
      g.lineTo(0, 2);
      g.stroke();
      g.restore();
    }
    if (monster.assembleAnim && monster.assembleAnim.timer > 0) {
      const p = 1 - monster.assembleAnim.timer / monster.assembleAnim.max;
      g.save();
      g.strokeStyle = monster.assembleAnim.kind === "legs" ? "#5fd19a" : "#73d6ff";
      g.globalAlpha = 1 - p;
      g.lineWidth = 3.5;
      g.beginPath(); g.arc(0, -18 * scale, (18 + p * 36) * scale, 0, TAU); g.stroke();
      g.restore();
    }
    if (!monster.noShadow) {
      g.fillStyle = `rgba(9,7,14,${.45-flight*.20})`;
      g.beginPath();g.ellipse(0,2,(26-flight*7)*scale,(8-flight*2)*scale,0,0,TAU);g.fill();
    }

    if ((rushing || brake) && !isAirborne) {
      const dir = rushing || pose;
      const power = rushing ? clamp(rushing.speed / 445, 0, 1) : brake;
      g.save();
      g.rotate(Math.atan2(dir.dirY, dir.dirX));
      const alpha = g.globalAlpha;
      for (let i = 0; i < 5; i++) {
        const f = ((travel + i * 9) % 34) / 34;
        const x = (brake ? 1 : -1) * (12 + f * 40) * scale;
        const y = ((i % 3 - 1) * 8 - f * 4) * scale;
        g.fillStyle = brake ? "#eaa466" : "#b59983";
        g.globalAlpha = alpha * .7 * power * (1 - f);
        g.beginPath(); g.ellipse(x, y, (4 + f * 8) * scale, (2 + f * 3) * scale, 0, 0, TAU); g.fill();
      }
      g.restore();
    }
    const sideDir = view === "side_right" ? 1 : view === "side_left" ? -1 : (facing < 0 ? -1 : 1);
    const dirSign = isSide ? sideDir : 1;
    const royalRecoilX = (monster.bodyId==="royal_body"||monster.royalWeapon) && hitPart ? -hitSize*4*scale*(isSide ? sideDir : 1) : 0;
    const royalCrouchY = monster.royalWeapon ? royalWind*3.5*scale : 0;
    g.translate(royalRecoilX, noLegDrop * scale + bob + royalCrouchY - (flightLift + springLift) * scale
      + (hitPart==="legs" ? 5*hitSize*scale : 0));
    g.scale((isSide ? 1 : facing) * scale * sx, scale * sy);
    const royalWalkLean = royalWalk && !isAirborne && !isCrawling ? effort * (0.085 + Math.sin(gait * 2) * 0.03) : 0;
    g.rotate(wheel || firingRail || breathing || (isAirborne && horizontalFlight === 0 && monster.flightState !== "falling") ? 0 : wobble + (crawlLean + royalWalkLean) * dirSign);
    const airLean=(flightLean+wingLean) * dirSign;
    if(airLean){g.translate(0,-48);g.rotate(airLean);g.translate(0,48);}

    const isGoldResonance = monster.headId === "gold_head" && monster.bodyId === "gold_body" && monster.legId === "gold_leg" && hasHead && hasLeg;
    if (isGoldResonance) {
      g.save();
      const pulse = 0.8 + Math.sin(t * 5) * 0.15;
      g.strokeStyle = `rgba(255, 212, 92, ${0.72 * pulse})`;
      g.lineWidth = 3.6;
      g.beginPath(); g.arc(0, -52, 48, 0, TAU); g.stroke();
      g.fillStyle = "rgba(255, 200, 75, 0.10)";
      g.fill();
      g.restore();
    }

    if (isBack) {
      // Far-side frontal shields peek behind torso/legs in back view
      if (monster.bodyId === "gold_body" && monster.goldBrace) {
        const p = 1 - clamp(monster.goldBrace.windup / .36, 0, 1);
        g.save(); g.translate(0, -55); g.translate(18 + p * 24, 11 - p * 13); g.rotate(.88 * (1 - p));
        inkPoly([[-11, -22], [0, -29], [13, -22], [15, 8], [7, 22], [0, 26], [-10, 20], [-15, 8]],
          "#d4a34e", "#744a1d", "#fff2b1", 3);
        g.restore();
      }
      if (monster.bodyId === "crossbow" && monster.gargoyleGuard) {
        const guard = monster.gargoyleGuard;
        const windup = guard.windup || 0, active = windup <= 0 && guard.active > 0;
        if (active || windup > 0) {
          g.save(); g.translate(0, -55); g.globalAlpha *= active ? .94 : .47;
          g.translate(22, -6); g.rotate(active ? -.12 : windup * .45);
          inkPoly([[0, -19], [21, -28], [29, -14], [29, 18], [17, 29], [-1, 15]], "#74889a", "#354656", "#cadce5", 3.2);
          g.restore();
        }
      }
    }

    if (hasLeg) {
      const rise=legRise(monster.legId);
      g.save();g.scale(1,1+rise/35);g.translate(0,-35);
      if (hitPart==="legs" && !wheel) {
        g.translate(-hitSize*3*dirSign,0);
        g.rotate(-hitSize*.20*dirSign);
      }
      const clawFlight=monster.clawSortie?.phase==="approach"&&
        ["dragon_leg","gold_dragon_leg"].includes(monster.legId);
      const clawDistance=clawFlight?Math.hypot(monster.clawSortie.x-monster.x,monster.clawSortie.y-monster.y):999;
      const clawPose=clawFlight?clamp(1-clawDistance/145,0,1):0;
      if(clawPose){g.translate((isSide ? sideDir : facing)*clawPose*7,-clawPose*6);g.rotate((isSide ? sideDir : facing)*clawPose*.17);}
      // Retract dangling limbs slightly in transit, but preserve the
      // wheel, spring, talon attack and anchored weapon silhouettes.
      if((batWing||rotorWing)&&flight&&!wheel&&!spring&&!clawPose){
        const tuck=flight*clamp(flightSpeed/90,0,1)*(diving?.25:1);
        g.translate(-4*tuck*dirSign,0);g.scale(1,1-.16*tuck);
      }
      const kickTuck = monster.legId === "brute_leg" && (monster.centaurKickUntil || 0) > visualTime ? clamp((monster.centaurKickUntil - visualTime) / .32, 0, 1) : (dragonBody ? flight : 0);
      if (isBack) {
        drawLegBack(monster.legId, t, stride + clawPose * .85, wheel ? travel / (WHEEL_RADIUS * .56) : gait,
          Math.max(effort, clawPose), compression, wheelLean, kickTuck, hitPart === "legs" ? hitSize : 0, false);
      } else if (isSide) {
        drawLegSide(monster.legId, t, stride + clawPose * .85, wheel ? travel / (WHEEL_RADIUS * .56) : gait,
          Math.max(effort, clawPose), compression, wheelLean, kickTuck, hitPart === "legs" ? hitSize : 0, sideDir);
      } else {
        drawLeg(monster.legId, t, stride+clawPose*.85, wheel ? travel / (WHEEL_RADIUS * .56) : gait,
          Math.max(effort,clawPose), compression, wheelLean,dragonBody?flight:0, hitPart==="legs" ? hitSize : 0);
      }
      g.restore();
    }
    // Talon impact is drawn at the victim by the shared contact VFX. The old
    // diagonal marks beside the airborne golem contradicted its downward press.
    if (wheel) {
      const axleY = -35 + WHEEL_AXLE_Y;
      g.translate(WHEEL_AXLE_X * dirSign, axleY);
      g.rotate(wheelLean * dirSign);
      g.translate(-WHEEL_AXLE_X * dirSign, -axleY - 22);
    } else if (spring) {
      const rise = legRise(monster.legId);
      g.translate(0, compression * (1 + rise / 35) - rise);
    } else if (hasLeg) {
      g.translate(0,-legRise(monster.legId));
    }
    const torsoKick = hitPart==="body" ? -hitSize*(isRoyalFrame ? 3.5 : 14)*dirSign : 0;
    let posture = isRoyalFrame
      ? -royalWind*.22 + royalTremor + (attack?.kind==="melee" ? strike*.38 + Math.sin(strike*Math.PI*3)*.06*strike : 0)
      : -meleeWindup*.17 + (attack?.kind==="melee" ? strike*.27 : 0) - (firingRail?0:shot*.12);
    if(pounce||monster.maidenSwoop)posture+=.28;
    if(winding?.breathActive&&isAirborne)posture+=.12;
    const royalLungeX = monster.royalWeapon && attack?.kind==="melee" ? strike*6*dirSign : 0;
    g.translate(torsoKick+royalLungeX,-35);
    g.rotate((posture + (isRoyalFrame ? royalRock : hitPart==="body" ? -hitSize*.33 : 0)) * dirSign);
    g.translate(0,35);
    if(!isBack && !isSide && monster.wingId&&monster.wingHp>0&&!root.DungeonSim?.hasBuiltInWings(monster.bodyId)){
      // Pair of articulated wings rendered behind the torso, not replacing its weapon.
      // Fixed phase rate avoids a wing snap when altitude changes.
      const wm=modularWingMount(monster.bodyId);
      const wingPhase=t*12.5,wingBeat=Math.sin(wingPhase)*(2+flight*23);
      g.save();g.translate(0,wm.y);
      g.fillStyle="#63749c";g.strokeStyle="#263456";g.lineWidth=2;
      for(const side of [-1,1]){
        g.save();g.scale(side,1);
        if(hitPart==="wing")g.rotate(-hitSize*.65);
        g.translate(wm.spread,0);
        if(monster.wingId==="rotor_wings"){
          // Heavy rotor: visibly mechanical spinning ring, unlike bat wings.
          g.strokeStyle="#9dbac9";g.fillStyle="#3b5f76";g.lineWidth=4;
          g.beginPath();g.moveTo(7-wm.spread,-2);g.lineTo(36,-19);g.stroke();
          g.beginPath();g.arc(37,-20,17,0,TAU);g.fill();g.stroke();
          const spin=t*38;
          g.strokeStyle="#e1e9de";g.lineWidth=4;
          for(let n=0;n<3;n++){const a=spin+n*TAU/3;
            g.beginPath();g.moveTo(37+Math.cos(a)*4,-20+Math.sin(a)*4);
            g.lineTo(37+Math.cos(a)*17,-20+Math.sin(a)*17);g.stroke();}
          g.fillStyle="#d2bd78";g.beginPath();g.arc(37,-20,4,0,TAU);g.fill();
          if(flight>.12){
            g.globalAlpha*=flight*.66;g.strokeStyle="#aac9dd";g.lineWidth=1.7;
            for(let i=0;i<3;i++){
              const y=7+i*9+(t*51)%9;
              g.beginPath();g.moveTo(29-i*3,y);g.quadraticCurveTo(37,y+3,47+i*3,y);g.stroke();
            }
          }
        }else{
          const sweep=Math.sin(wingPhase)*flight;
          g.translate(5,-5);g.rotate(-.16*sweep);g.scale(.84+flight*.34+.15*sweep,1);g.translate(-5,5);
          g.beginPath();g.moveTo(4,-5);
          g.quadraticCurveTo(28,-23-wingBeat,46,-17-wingBeat);
          g.quadraticCurveTo(38,0-wingBeat,41,15);
          g.quadraticCurveTo(27,6,18,13);g.lineTo(5,5);g.closePath();
          g.fill();g.stroke();
          g.strokeStyle="#adbbe3";g.lineWidth=1.5;
          g.beginPath();g.moveTo(7,-3);g.lineTo(39,-13-wingBeat);g.stroke();
        }
        g.restore();
      }
      g.restore();
    }
    if (isSide && monster.wingId && monster.wingHp > 0 && !root.DungeonSim?.hasBuiltInWings(monster.bodyId)) {
      drawWingSide(monster.wingId, t, flight, hitPart, hitSize, modularWingMount(monster.bodyId), sideDir);
    }
    g.save(); g.translate(0, -55);
    // Optional presentation-only anchor samples from the actual articulated body.
    // No gameplay state or default drawing behavior is changed.
    if(battle?.onTorsoAnchors && worldTransform){
      const local=worldTransform.inverse().multiply(g.getTransform());
      battle.onTorsoAnchors([[-15,8],[0,18],[15,8]].map(([x,y])=>local.transformPoint({x,y})));
    }
    if(monster.bodyId==="slime"){
      const squash=meleeWindup*.18 + (hitPart==="body" ? hitSize*.35 : 0);
      const stretch=(pounce ? .19 : 0) + (attack?.kind==="melee" ? strike*.22 : 0);
      g.scale(1+squash+stretch,1-squash+stretch*.2);
    }
    const workChop=battle?.workChop&&worldTransform?{
      ...battle.workChop,
      target:g.getTransform().inverse().multiply(worldTransform).transformPoint({x:battle.workChop.targetX,y:battle.workChop.targetY})
    }:null;
    const bodyAction = {
      workChop, walkSwing,
      shot,open,royalWeapon:monster.royalWeapon,captiveFront:!!captive&&intake<.46,throwing:monster.bodyId==="goblin"?clamp((monster.glueVolleyFlash||0)/.38,0,1):thrown,knifeThrow:clamp((monster.daggerVolleyFlash||0)/.38,0,1),flight,
      melee:attack?.kind==="melee"?strike:0,wind:royalWind,hit:hitPart?hitSize:0,hitPart,effort,gait,
      aim:firingRail?Math.atan2(firingRail.dirY,Math.abs(firingRail.dirX)):undefined,
      reload:monster.bodyId==="crossbow" && !firingRail && attack?.kind==="shot"
        ? Math.sin(eventStrength(attack,visualTime,.46)*Math.PI)*.83 : 0,
      locked:!!captive,
      struggle:captive?(root.CharacterRuntime?.restraint(captive,visualTime)?.knock||0):0,
      crush:captive ? clamp(1-((intake+.001)%.55)/.17,0,1) : 0,
      captive:captive ? () => {
        // Invert the actual articulated torso transform, including leg rise,
        // flight, lean, hit recoil and camera. The first intake frame stays at
        // the caught actor's true world foot position, then enters the opening.
        const p=worldTransform&&g.getTransform().inverse().multiply(worldTransform).transformPoint({
          x:x+(captive.maidenCage.entryX??captive.x-monster.x),
          y:y+(captive.maidenCage.entryY??captive.y-monster.y)});
        drawCaptiveHero(captive,visualTime,scale,facing,monster,p);
      } : null
    };
    const sideHipOverlay = isSide && (wheel || hasLeg) ? () => {
      g.save();
      g.translate(0, 55);
      if (wheel) drawWheelMount(monster.bodyId);
      else drawHipJoint(monster.bodyId, monster.legId);
      g.restore();
    } : null;
    if (isBack) {
      drawBodyBack(monster.bodyId, t, swing + (monster.anchorVolley?.shots > 0 ? .38 : 0), bodyAction);
    } else if (isSide) {
      drawBodySide(monster.bodyId, t, sideBaseSwing + (monster.anchorVolley?.shots > 0 ? .38 : 0), bodyAction, sideDir, sideHipOverlay);
    } else {
      drawBody(monster.bodyId,t,swing + (monster.anchorVolley?.shots>0?.38:0),bodyAction);
    }
    if(!isBack && !isSide && (monster.bodyId==="royal_body"||monster.royalWeapon)&&hitPart==="body"&&hitSize>0.18){
      g.save();
      g.globalAlpha*=clamp(hitSize*0.55,0,0.45);
      g.fillStyle="#fff4cf";
      g.beginPath();g.ellipse(-4,-6,18,22,-0.15,0,TAU);g.fill();
      if(hitSize>0.35){
        g.globalAlpha=clamp((hitSize-0.25)*1.2,0,0.95);
        g.strokeStyle="#ffe599";g.lineWidth=2.1;g.lineCap="round";
        for(const [sx,sy,dx,dy] of [[10,-16,12,-10],[14,-6,14,-1],[8,4,11,8]]){
          g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+dx,sy+dy);g.stroke();
        }
      }
      g.restore();
    }
    if(!isBack && !isSide && monster.bodyId==="gold_body" && monster.goldBrace){
      const p=1-clamp(monster.goldBrace.windup/.36,0,1);
      g.save();g.translate(18+p*24,11-p*13);g.rotate(.88*(1-p));
      inkPoly([[-11,-22],[0,-29],[13,-22],[15,8],[7,22],[0,26],[-10,20],[-15,8]],
        "#d4a34e","#744a1d","#fff2b1",3);
      inkPoly([[-7,-15],[0,-20],[7,-15],[7,12],[0,19],[-7,12]],
        "#966326","#634319","#f2ca73",2);
      g.restore();
    }
    if(!isBack && !isSide && monster.bodyId==="crossbow"&&monster.gargoyleGuard){
      // The two arms articulate a stone frontal shield.
      const guard=monster.gargoyleGuard;
      const windup=guard.windup||0,active=windup<=0&&guard.active>0;
      if(active||windup>0){
        g.save();g.globalAlpha*=active?.94:.47;
        g.translate(22,-6);g.rotate(active?-.12:windup*.45);
        g.strokeStyle="#5b7081";g.lineWidth=7;g.lineCap="round";
        g.beginPath();g.moveTo(-34,-9);g.lineTo(4,-13);g.moveTo(-7,7);g.lineTo(12,21);g.stroke();
        inkPoly([[0,-19],[21,-28],[29,-14],[29,18],[17,29],
          [-1,15]],"#74889a","#354656","#cadce5",3.2);
        g.strokeStyle="#d6e4e9";g.lineWidth=2;
        g.beginPath();g.moveTo(9,-17);g.lineTo(19,12);g.stroke();
        g.restore();
      }
    }
    g.restore();
    if (!sideHipOverlay) {
      if (wheel) drawWheelMount(monster.bodyId);
      else if (hasLeg) drawHipJoint(monster.bodyId,monster.legId);
    }
    if (isBack && hasLeg) {
      g.save();
      g.translate(0, -35);
      drawLegBackTail(monster.legId, t, gait, effort, dragonBody ? flight : 0);
      g.restore();
    }
    if (isBack && monster.wingId && monster.wingHp > 0 && !root.DungeonSim?.hasBuiltInWings(monster.bodyId)) {
      drawWingBack(monster.wingId, t, flight, hitPart, hitSize, modularWingMount(monster.bodyId));
    }
    const neck = modularNeck(monster.bodyId);
    const [chin, crown] = HEAD_BOUNDS[monster.headId] || [4, 49];
    const headY = neck.y - 5 - chin;
    drawNeckJoint(neck, hasHead ? monster.headId : null);
    if (hasHead) {
      g.save(); g.translate(0, headY);
      const headFlash = eventStrength(visual?.head,visualTime,.36);
      const gaze = monster.medusaGaze ? clamp(1 - monster.medusaGaze.remaining/.6,0,1)
        : visual?.head?.kind==="gaze" ? headFlash : 0;
      const drain = visual?.head?.kind==="drain" ? headFlash : 0;
      const angry = monster.headId==="orc" && monster.bodyHp < monster.maxBodyHp*.6;
      const dragonHead = monster.headId==="gold_dragon_head";
      const screech = monster.headId==="dragon_head" ? (winding?.kind==="griffin_screech" ? 1-clamp(winding.remaining/.35,0,1) : visual?.head?.kind==="screech" ? headFlash : 0) : 0;
       const fire=dragonHead && breathing ? headWinding?.kind==="dragon_breath"
         ? (headWinding.breathActive?1:1-clamp(headWinding.remaining/.5,0,1))
         : eventStrength(visual?.head,visualTime,.22) : 0;      const batBite=monster.batSortie?.phase==="retreat" ? drain : 0;
      g.translate((isBack ? -1 : dirSign) * (gaze*4+drain*8+batBite*11),batBite*13+(angry ? Math.sin(visualTime*24)*1.5 : 0));
      g.rotate(((hitPart==="head" ? -hitSize*.76 : hitPart==="body"&&isRoyalFrame ? -hitSize*.22 : 0) + (angry ? strike*.18 : 0) + batBite*.36 - screech*.14
        +(dragonHead&&flightLean? (breathing?clamp(battle?.breathPitch??.68,.05,1.32)-flightLean-.12:-flightLean*.84):dragonHead&&breathing&&isAirborne?clamp(battle?.breathPitch??.30,0,1.08):0)) * dirSign);
      const headAction = {fuse:monster.bombFuse,gaze,drain,fire:fire||screech,rage:angry,aim:Math.max(shot,meleeWindup),hit:hitPart?hitSize:0,effort,gait};
      if (isBack) {
        drawHeadBack(monster.headId, monster.bombFuse ? visualTime : t, headAction);
      } else if (isSide) {
        drawHeadSide(monster.headId, monster.bombFuse ? visualTime : t, headAction, sideDir);
      } else {
        drawHead(monster.headId, monster.bombFuse ? visualTime : t, headAction);
      }
      if(!isBack && !isSide && monster.headId==="janus"&&visual?.head?.kind==="rear_watch"&&headFlash>0){
        // Both eyes flash as the real torso weapon reverses its firing arc.
        g.save();g.globalAlpha*=headFlash;g.strokeStyle="#d8e8ff";g.lineWidth=2.2;
        for(const side of [-1,1]){
          g.beginPath();g.arc(side*16,-15,11,-1.1,1.1);g.stroke();
        }
        g.restore();
      }
      if(!isBack && fire>0){
        const golden=monster.headId==="gold_dragon_head";
        const mx=(golden?29:24)*dirSign,my=golden?-6:-5;
        if(battle?.onDragonMouth&&worldTransform&&g.getTransform){
          const tr=g.getTransform(),px=tr.a*mx+tr.c*my+tr.e,py=tr.b*mx+tr.d*my+tr.f;
          const det=worldTransform.a*worldTransform.d-worldTransform.b*worldTransform.c;
          if(Math.abs(det)>1e-9){
            const dx=px-worldTransform.e,dy=py-worldTransform.f;
            battle.onDragonMouth({x:(worldTransform.d*dx-worldTransform.c*dy)/det,y:(-worldTransform.b*dx+worldTransform.a*dy)/det});
          }
        }
        if(!headWinding?.breathActive){
          if(isSide && sideDir < 0){
            g.save(); g.scale(-1, 1);
            drawDragonMouthFire(fire,golden,golden?29:24,my);
            g.restore();
          } else {
            drawDragonMouthFire(fire,golden,golden?29:24,my);
          }
        }
      }
      if(monster.headId==="gold_head" && monster.crownFlash>0){
        g.strokeStyle="#ffe298";g.lineWidth=2;
        g.globalAlpha*=monster.crownFlash;
        for(const arc of [0,1]){
          g.beginPath();g.arc(0,-34,14+(1-monster.crownFlash)*24+arc*8,-2.85,-.29);g.stroke();
        }
      }
      g.restore();
    }

    // Periodic idle/hit steam puff from rear shoulder vent for knockoff royal frame
    if(isRoyalFrame && !isAirborne){
      const steamPhase=(t%2.2)/2.2;
      if(steamPhase<0.35 || hit>0.28){
        const sp=hit>0.28 ? clamp(1-hit,0,1) : steamPhase/0.35;
        g.save();
        g.globalAlpha*=(1-sp)*0.45;
        g.fillStyle="#d5dde6";
        g.beginPath();g.arc(-18-sp*10,-72-sp*16,3.5+sp*4.5,0,TAU);g.fill();
        g.restore();
      }
    }

    // Draw royal weapon arm + polehammer + gauntlet AFTER head so Z-order is 100% consistent
    if(monster.royalWeapon){
      const power=attack?.kind==="melee"?clamp(strike,0,1):0,wind=royalWind;
      const walkCarry=effort*Math.sin(gait-0.4)*2.4;
      const gripX=33+power*13-wind*9-hitSize*3,gripY=12-power*6-wind*15+hitSize*4+walkCarry;
      const shX=21,shY=-13;
      const midX=(shX+gripX)*0.5+6-wind*3+power*4,midY=(shY+gripY)*0.5+3-wind*4;
      const impactBounce=power>0?Math.sin(power*Math.PI*3)*0.07*power:0;
      const poleAng=0.20-wind*1.55+power*1.75+impactBounce+armSwing*.20-hitSize*.35;
      g.save();
      g.translate(0,-55);
      // 1. Right upper arm + 2. Right pauldron over shoulder joint
      drawTaperedArm(shX,shY,midX,midY,midX,midY,6.2,5.4,5.2,ROYAL_STEEL_SHADE,ROYAL_STEEL_DEEP,ROYAL_STEEL,2.1);
      if(monster.bodyId==="royal_body"){
        g.save();g.translate(0,-wind*2.5+hitSize*1.5);drawRoyalPauldron(1);g.restore();
      }
      // 3. Right forearm + elbow bearing
      drawTaperedArm(midX,midY,midX,midY,gripX,gripY,5.4,5.0,4.6,ROYAL_STEEL_SHADE,ROYAL_STEEL_DEEP,ROYAL_STEEL,2.1);
      drawBearing(midX,midY,4.6,ROYAL_GOLD,ROYAL_NAVY);
      // 4. Entire Polehammer (in front of arm, pauldron, and helmet!)
      g.save();g.translate(gripX,gripY);g.rotate(poleAng);
      drawRoyalPolehammer(power,wind,hitSize);
      g.restore();
      // 5. Right Gauntlet gripping on top of the shaft
      drawRoyalGauntlet(gripX,gripY,poleAng+0.08);
      g.restore();
    }

    if (monster.stunned > 0) {
      g.fillStyle = "#ffe46b";
      const orbitY = hasHead ? headY - crown - 8 : neck.y - 16;
      for (let k = 0; k < 3; k++) {
        const a = t * 5 + k * TAU / 3;
        g.beginPath(); g.arc(Math.cos(a) * 18, orbitY + Math.sin(a) * 5, 3.6, 0, TAU); g.fill();
      }
    }
    g.restore();
  }

  function drawCorpsePiece(ctx, piece, t) {
    g = ctx;
    animT = t;
    g.save();
    if(Number.isFinite(piece.life)&&piece.maxLife>0)
      g.globalAlpha*=Math.max(piece.hp>0&&!piece.ashed?.75:.18,Math.min(1,piece.life/Math.min(4,piece.maxLife)));
    g.translate(piece.x, piece.y - (piece.zOffset || 0));

    if (piece.ashed) {
      g.fillStyle = "rgba(25, 20, 24, 0.9)";
      g.strokeStyle = "#524148";
      g.lineWidth = 1.6;
      g.beginPath(); g.ellipse(0, 0, 14, 7, 0, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = "rgba(255, 92, 46, 0.7)";
      g.beginPath(); g.arc(-3, -2, 2.2, 0, TAU); g.arc(4, 1, 1.8, 0, TAU); g.fill();
      g.restore();
      return;
    }

    if (piece.kind === "remains") {
      if (piece.prologueRemains || piece.nativeRemains || piece.partId === "native") {
        // Generic native creature remains (matches dead Surviving Slime marker; no golem torso or mechanical parts)
        g.fillStyle = "rgba(12, 10, 16, 0.34)";
        g.beginPath(); g.ellipse(0, 2, 22, 8, 0, 0, TAU); g.fill();
        g.fillStyle = "#d2b3a0";
        g.textAlign = "center";
        g.font = "bold 14px Microsoft YaHei,sans-serif";
        g.fillText((globalThis.GameI18n?.text || (text => text))("☠ 遗骸"), 0, -6);
        g.restore();
        return;
      }
      if (piece.partId === "slime") {
        // Native flat storybook slime puddle remains (matches Surviving Slime style, non-gory, readable at overview zoom)
        g.save();
        g.scale(1.35, 1.35);
        g.fillStyle = "rgba(14, 24, 28, 0.36)";
        g.beginPath(); g.ellipse(0, 4, 24, 11, 0, 0, TAU); g.fill();
        g.fillStyle = "rgba(82, 214, 184, 0.78)";
        g.strokeStyle = "rgba(26, 78, 72, 0.85)"; g.lineWidth = 1.9;
        g.beginPath();
        g.moveTo(-20, 1); g.bezierCurveTo(-18, -12, 6, -13, 18, -4);
        g.bezierCurveTo(24, 3, 14, 12, -2, 11); g.bezierCurveTo(-14, 12, -22, 7, -20, 1);
        g.closePath(); g.fill(); g.stroke();
        g.fillStyle = "rgba(204, 255, 242, 0.65)";
        g.beginPath(); g.ellipse(-6, -3, 7.5, 3.4, -0.25, 0, TAU); g.fill();
        g.fillStyle = "rgba(82, 214, 184, 0.62)";
        g.beginPath(); g.ellipse(22, 6, 4.8, 2.7, 0.2, 0, TAU); g.ellipse(-24, -4, 3.8, 2.4, -0.3, 0, TAU); g.fill();
        g.restore();
        g.restore();
        return;
      }
      g.fillStyle="rgba(12,10,16,.50)";
      g.beginPath();g.ellipse(0,6,36,15,0,0,TAU);g.fill();
      if(piece.partId&&piece.partId!=="slime"){
        g.save();g.translate(-5,2);g.rotate(-1.15);g.scale(.72,.72);
        g.filter="saturate(0.55) brightness(0.88)";
        drawBody(piece.partId,0,0,{});
        g.restore();
      }
      // Exposed, broken core and scattered casing shards.
      inkPoly([[-15,4],[-11,-7],[-1,-11],[4,-5],[11,-7],[15,3],[6,10],[-8,10]],"#6a6872","#26252e","#b2aeb8",1.8);
      g.fillStyle="#24232a";g.beginPath();g.ellipse(0,0,7,4.5,-.3,0,TAU);g.fill();
      g.strokeStyle="#d2c4bc";g.lineWidth=1.7;g.beginPath();g.moveTo(-9,-6);g.lineTo(-3,-1);g.lineTo(-5,4);g.lineTo(4,7);g.stroke();
      inkPoly([[20,6],[27,0],[34,7],[28,12]],"#8c848e","#322f38","#c2b8ba",1.5);
      inkPoly([[-32,8],[-24,2],[-20,9],[-28,13]],"#7e7680","#322f38","#b4aab0",1.5);
    } else if (piece.kind === "head" && piece.partId) {
      g.fillStyle = "rgba(95, 209, 154, 0.25)";
      g.strokeStyle = "#5fd19a";
      g.lineWidth = 1.4;
      g.beginPath(); g.ellipse(0, 2, 14, 6, 0, 0, TAU); g.fill(); g.stroke();
      g.save();
      g.shadowColor="#84e4b7";g.shadowBlur=5;g.scale(0.55, 0.55);
      g.translate(0, 8);
      drawHead(piece.partId, t);
      g.restore();
    } else if (piece.kind === "wing" && piece.partId) {
      if(piece.partId==="rotor_wings"){
        g.strokeStyle="#a7d6d9";g.fillStyle="#497187";g.lineWidth=2.8;
        g.beginPath();g.ellipse(0,0,18,9,0,0,TAU);g.fill();g.stroke();
        g.beginPath();g.moveTo(-15,-8);g.lineTo(15,8);g.moveTo(-15,8);g.lineTo(15,-8);g.stroke();
        g.restore();return;
      }
      g.fillStyle="rgba(143,190,246,.22)";
      g.strokeStyle="#a8d7ff";g.lineWidth=1.6;
      g.beginPath();g.ellipse(0,2,18,7,0,0,TAU);g.fill();g.stroke();
      g.save();g.shadowColor="#bed9ff";g.shadowBlur=5;g.scale(.58,.58);
      // Collapsed wing ribs are still visible as a recoverable, physical part.
      for(const side of [-1,1]){
        g.fillStyle="#777ca5";g.strokeStyle="#d2deff";g.lineWidth=2.5;
        g.beginPath();g.moveTo(0,3);
        g.quadraticCurveTo(side*29,-38,side*50,-22);
        g.lineTo(side*42,-5);g.lineTo(side*30,-12);
        g.lineTo(side*19,4);g.closePath();g.fill();g.stroke();
      }
      g.restore();
    } else if (piece.kind === "legs" && piece.partId) {
      g.fillStyle = "rgba(243, 181, 74, 0.22)";
      g.strokeStyle = "#f3b54a";
      g.lineWidth = 1.4;
      g.beginPath(); g.ellipse(0, 2, 14, 6, 0, 0, TAU); g.fill(); g.stroke();
      g.save();
      g.shadowColor="#f9d17f";g.shadowBlur=5;g.scale(0.55, 0.55);
      g.translate(0, -18);
      if(piece.partId==='brute_leg'){g.translate(0,-5);g.scale(1,1+legRise(piece.partId)/35);}
      drawLeg(piece.partId, t, 0);
      g.restore();
    }
    g.restore();
  }

  function drawAdventurer(ctx, x, y, scale, hero, t, facingRight = true) {
    g = ctx;
    // Keep physical motion, attack wind-up and pose animation on the same clock.
    t -= Math.max(0,hero.janusAnimationLag||0);
    animT = t;
    if(root.CharacterRuntime?.drawHero(ctx,x,y,scale,hero,t,facingRight)){
      // Shared entry point also covers tethered/released/captive and cutscenes.
      if(root.GlueVisuals&&(hero.glueCoat>0||hero.glueHandCoat>0)){
        ctx.save();ctx.translate(x,y);ctx.scale(facingRight?-scale:scale,scale);
        root.GlueVisuals.binding(ctx,hero,t);ctx.restore();
      }
      return;
    }
    const pal = HERO_TIERS[hero.tier] || HERO_TIERS.iron;
    const ti = hero.tier === "iron" ? 0 : hero.tier === "bronze" ? 1 : hero.tier === "silver" ? 2 : 3;
    const look = HERO_LOOKS[`${hero.cls}_${hero.gender || "female"}`] || HERO_LOOKS.knight_female;
    const bob = Math.sin(t * 4 + (hero.x || 0)) * 1.2;

    g.save();
    g.translate(x, y);
    if(!hero.noShadow){g.fillStyle = "rgba(10,8,15,0.38)";
    g.beginPath(); g.ellipse(0, 2, 24 * scale, 8 * scale, 0, 0, TAU); g.fill();}
    if(!hero.janusWorldHalo&&Number.isFinite(hero.janusDreadRate)&&hero.janusDreadRate>0&&hero.janusDreadRate<1){
      g.save();g.globalAlpha=.76;g.strokeStyle="#bcb2ff";g.lineWidth=2;
      g.beginPath();g.ellipse(0,-19*scale,23*scale,35*scale,0,0,TAU);g.stroke();
      g.restore();
    }
    g.translate(0, bob);
    g.scale(facingRight ? -scale : scale, scale);

    // Rank is expressed by equipment construction rather than a shared halo.
    drawHeroModel(hero.cls, pal, ti, t, hero.gender || "female", look);
    if(root.GlueVisuals && (hero.glueCoat>0||hero.glueHandCoat>0))
      root.GlueVisuals.binding(g,hero,t);
    g.restore();
  }

  // Owner art has one runtime source. Loading/unknown clips may use the
  // current identity, but must never restore a retired texture or body.
  const demonLordArtReady = root.CharacterRuntime?.ready() ?? Promise.resolve(false);

  function drawOwnerAction(ctx,x,y,scale,action,progress=0,facing=-1,direction='front') {
    return root.CharacterRuntime?.drawOwner(ctx,x,y,scale,action,progress,facing,direction) ?? false;
  }

  function drawDemonLordCharacter(ctx, x, y, scale, t, pose = "idle", mood = "chill", opts = null) {
    const runtime=root.CharacterRuntime;
    if(!runtime)return;
    if(pose==="bath"){runtime.drawOwnerBath(ctx,x,y,scale,t);return;}
    if(["sofa","chair","rage","shock","cheer","pull","story_idle"].includes(pose)){
      runtime.drawOwnerScene(ctx,x,y,scale,t,pose,opts||{});return;
    }
    const hit=mood==="hit"||Boolean(opts?.hit)||pose==="hit";
    let action=hit?"hit_"+(opts?.hitChannel||"blunt"):opts?.action||pose;
    if(action==="idle"&&(mood==="shock"||mood==="angry"))action="alert";
    const progress=opts?.actionProgress??(action==="walk"?(t/.64)%1:action==="idle"?0:(t%.72)/.72);
    if(!drawOwnerAction(ctx,x,y,scale,action,progress,opts?.facing??-1,opts?.direction??'front'))
      drawOwnerAction(ctx,x,y,scale,"idle",0,opts?.facing??-1,opts?.direction??'front');
  }

  function drawAlchemySlotMachine(ctx, x, y, w, h, opts = {}) {
    g = ctx;
    animT = opts.t || 0;
    const t = animT;
    const pullAmt = opts.pullAmt || 0;
    const compact = Boolean(opts.compact);
    const locked = opts.locked || [true, true, true];
    const targetIds = opts.targetIds || { headId: "orc", bodyId: "goblin", legId: "twig" };
    const reelProgressFn = opts.reelProgressFn || null;
    const pools = opts.pools || null;
    const dusty = Boolean(opts.dusty);
    const effect = opts.resultEffect;
    const effectT = opts.effectTime || 0;
    const celebrating = effect === 'win' || effect === 'jackpot';
    const bigWin = effect === 'jackpot';
    const anySpinning = !(locked[0] && locked[1] && locked[2]);
    const pulse = opts.reducedMotion ? .7 : .65 + .35 * Math.cos(Math.min(effectT,4) * Math.PI * 3);
    const intensity = Math.max(.25, 1 - Math.max(0,effectT-2) / 2);

    const shake = !compact && pullAmt > 0.15 && anySpinning
      ? Math.sin(t * 50) * 1.4
      : 0;

    g.save();
    g.translate(x + shake, y);

    const cabW = w * 0.78;
    const cabX = 0;
    const s = Math.max(0.28, Math.min(1.35, Math.min(cabW / 175, h / 214)));

    const frontView = Boolean(opts.frontView);
    const cabY = frontView ? h * 0.06 : h * 0.165;
    const cabH = frontView ? h * 0.865 : h * 0.76;
    const plinthY = cabY + cabH;
    const plinthH = h * 0.075;

    // Celebration aura & rotating god-rays behind cabinet
    if (celebrating) {
      g.save();
      const glow = g.createRadialGradient(cabW*.5,h*.52,12*s,cabW*.5,h*.52,h*.78);
      glow.addColorStop(0,bigWin?'rgba(255,204,72,.52)':'rgba(95,224,212,.28)');
      glow.addColorStop(0.55,bigWin?'rgba(255,152,42,.18)':'rgba(72,190,210,.08)');
      glow.addColorStop(1,'rgba(255,195,65,0)');
      g.globalAlpha=intensity;g.fillStyle=glow;g.fillRect(-w*.26,-h*.18,w*1.36,h*1.3);
      if (bigWin && !opts.reducedMotion && effectT < 4.5) {
        g.translate(cabW*.5,h*.52);g.rotate(effectT*.18);
        for(let i=0;i<14;i++){
          g.rotate(TAU/14);g.fillStyle=`rgba(255,222,122,${.12*intensity})`;
          g.beginPath();g.moveTo(0,0);g.lineTo(h*.82,-h*.065);g.lineTo(h*.82,h*.065);g.fill();
        }
      }
      g.restore();
    } else if (!compact && !dusty && anySpinning) {
      g.save();
      const spinGlow = g.createRadialGradient(cabW*.5, h*.52, 10*s, cabW*.5, h*.52, h*.68);
      spinGlow.addColorStop(0, "rgba(255, 192, 86, 0.22)");
      spinGlow.addColorStop(0.6, "rgba(92, 178, 255, 0.08)");
      spinGlow.addColorStop(1, "rgba(92, 178, 255, 0)");
      g.fillStyle = spinGlow;
      g.fillRect(-w*.2, -h*.12, w*1.25, h*1.2);
      g.restore();
    }

    const [depthX, depthY] = opts.caseOffset || [0, 0];
    const [[leftDX,leftDY],[rightDX,rightDY]] = opts.caseBack || [[depthX,depthY],[depthX,depthY]];

    if (opts.caseOffset || opts.caseBack) {
      const right = cabX + cabW, bottom = cabY + cabH;
      inkPoly([[right,cabY],[right+rightDX,cabY+rightDY],[right+rightDX,bottom+rightDY],[right,bottom]],
        "#421d26", "#2b141d", "#9d653a", 2);
      inkPoly([[cabX,cabY],[cabX+leftDX,cabY+leftDY],[right+rightDX,cabY+rightDY],[right,cabY]],
        "#815041", "#56303a", "#d2a45c", 2);
      inkPoly([[right+rightDX*.22,cabY+rightDY*.22+15],[right+rightDX*.8,cabY+rightDY*.8+15],
        [right+rightDX*.8,bottom+rightDY*.8-13],[right+rightDX*.22,bottom+rightDY*.22-13]],
        "#351922", "#2b141d", "#a67a4b", 1.5);
    }

    // Grounded contact shadow beneath iron plinth
    if (!compact && !opts.caseOffset && !opts.caseBack) {
      g.save();
      g.fillStyle = "rgba(4, 6, 14, 0.48)";
      g.beginPath();
      g.ellipse(cabX + cabW * 0.5, plinthY + plinthH + 2 * s, cabW * 0.54, Math.max(2.5, h * 0.025), 0, 0, TAU);
      g.fill();
      g.restore();
    }

    if (frontView) {
      // Eye-level straight-on front view (Aldren is shorter than the machine — no top-down roof surface visible)
      const coreBoost = (opts.coreBoost || 0) + (anySpinning ? 0.25 : 0) + (bigWin ? 0.4 : 0);
      const corePulse = dusty ? 0.2 : Math.min(1, 0.62 + Math.sin(t * (anySpinning ? 12 : 4.5)) * 0.2 + coreBoost * 0.2);
      if (!dusty && !compact) {
        const dg = g.createRadialGradient(cabX + cabW * 0.5, cabY - 2 * s, 6 * s, cabX + cabW * 0.5, cabY - 2 * s, cabW * 0.48);
        dg.addColorStop(0, bigWin ? `rgba(255,224,120,${corePulse * 0.65})` : `rgba(140,210,255,${corePulse * 0.36})`);
        dg.addColorStop(0.55, `rgba(110,190,255,${corePulse * 0.16})`);
        dg.addColorStop(1, "rgba(110,140,255,0)");
        g.fillStyle = dg;
        g.fillRect(cabX - 18 * s, cabY - 30 * s, cabW + 36 * s, 44 * s);
      }
      // Straight-on stepped brass & mahogany crown cornice (front elevation only)
      const cornH = Math.max(6, 10 * s);
      const cornOver = Math.max(3, 5 * s);
      g.fillStyle = dusty ? "#553830" : "#70362f";
      g.strokeStyle = "#24151a";
      g.lineWidth = Math.max(1.4, 2.2 * s);
      g.beginPath();
      g.roundRect(cabX - cornOver, cabY - cornH + 2, cabW + cornOver * 2, cornH, [3 * s, 3 * s, 1, 1]);
      g.fill(); g.stroke();
      g.fillStyle = dusty ? "#8e7142" : "#d9ad5e";
      g.fillRect(cabX - cornOver + 3 * s, cabY - cornH + 4.5 * s, cabW + cornOver * 2 - 6 * s, Math.max(2, 2.6 * s));
    } else {
    // Full-Width Foreshortened Terracotta Roof Cap & Mana-Core Dome (front view of bedroom machine's top hood)
    const hoodOffX = (leftDX + rightDX) * 0.15;
    const hoodOffY = (leftDY + rightDY) * 0.15;
    const roofTopY = h * 0.095 + hoodOffY;
    const roofBotY = cabY + 1 + hoodOffY;
    const roofInset = cabW * 0.045;
    const roofPts = [
      [cabX + roofInset + hoodOffX, roofTopY],
      [cabX + cabW - roofInset + hoodOffX, roofTopY],
      [cabX + cabW + hoodOffX, roofBotY],
      [cabX + hoodOffX, roofBotY]
    ];
    g.fillStyle = dusty ? "#553830" : "#815041";
    g.strokeStyle = "#24151a";
    g.lineWidth = compact ? 1.2 : Math.max(1.4, 2.2 * s);
    g.beginPath();
    g.moveTo(roofPts[0][0], roofPts[0][1]);
    for (let i = 1; i < 4; i++) g.lineTo(roofPts[i][0], roofPts[i][1]);
    g.closePath();
    g.fill();
    g.stroke();
    // Gold inner trim along roof cap
    g.strokeStyle = dusty ? "#8e7142" : "#d2a45c";
    g.lineWidth = compact ? 0.9 : Math.max(1.0, 1.5 * s);
    const ri = Math.max(1.5, 2.8 * s);
    g.beginPath();
    g.moveTo(roofPts[0][0] + ri * 0.7, roofTopY + ri * 0.7);
    g.lineTo(roofPts[1][0] - ri * 0.7, roofTopY + ri * 0.7);
    g.lineTo(roofPts[2][0] - ri, roofBotY - ri * 0.5);
    g.lineTo(roofPts[3][0] + ri, roofBotY - ri * 0.5);
    g.closePath();
    g.stroke();

    // Half-embedded Mana-Core Hemisphere clasped by a horizontal equatorial brass collar
    const domeX = cabX + cabW * 0.5 + hoodOffX;
    const baseY = h * 0.132 + hoodOffY;
    const domeR = Math.min(cabW * 0.115, h * 0.095);
    const coreBoost = (opts.coreBoost || 0) + (anySpinning ? 0.25 : 0) + (bigWin ? 0.4 : 0);
    const corePulse = dusty ? 0.2 : Math.min(1, 0.72 + Math.sin(t * (anySpinning ? 12 : 4.5)) * 0.22 + coreBoost * 0.2);

    if (!dusty && !compact) {
      const glowY = baseY - domeR * 0.38;
      const dg = g.createRadialGradient(domeX, glowY, domeR * 0.18, domeX, glowY, domeR * 2.1);
      dg.addColorStop(0, bigWin ? `rgba(255,224,120,${corePulse * 0.9})` : `rgba(255,224,120,${corePulse * 0.55})`);
      dg.addColorStop(0.55, `rgba(110,210,255,${corePulse * 0.75})`);
      dg.addColorStop(1, "rgba(110,140,255,0)");
      g.fillStyle = dg;
      g.beginPath(); g.arc(domeX, glowY, domeR * 2.1, 0, TAU); g.fill();
    }

    const collarRx = domeR * 1.32;
    const collarRy = domeR * 0.34;
    const collarH = Math.max(1.5, domeR * 0.22);

    // Lower brass collar thickness band
    g.fillStyle = dusty ? "#5c4522" : "#8f6528";
    g.strokeStyle = "#24151a";
    g.lineWidth = compact ? 0.9 : Math.max(1.1, 1.6 * s);
    g.beginPath();
    g.moveTo(domeX - collarRx, baseY);
    g.lineTo(domeX - collarRx, baseY + collarH);
    g.ellipse(domeX, baseY + collarH, collarRx, collarRy, 0, Math.PI, 0, true);
    g.lineTo(domeX + collarRx, baseY);
    g.closePath();
    g.fill();
    g.stroke();

    // Top horizontal face of brass equatorial ring
    g.fillStyle = dusty ? "#826538" : "#c89b54";
    g.beginPath();
    g.ellipse(domeX, baseY, collarRx, collarRy, 0, 0, TAU);
    g.fill();
    g.stroke();

    // Dark recessed socket inside the ring
    g.fillStyle = "#3d2820";
    g.beginPath();
    g.ellipse(domeX, baseY, domeR * 1.03, domeR * 0.25, 0, 0, TAU);
    g.fill();

    // Hemispherical glass dome rising out of the horizontal collar
    const r = domeR * 0.96;
    const gemGrad = g.createRadialGradient(domeX - r * 0.30, baseY - r * 0.45, Math.max(0.8, r * 0.1), domeX, baseY - r * 0.28, r);
    if (dusty) {
      gemGrad.addColorStop(0, "#4c586b");
      gemGrad.addColorStop(1, "#222936");
    } else if (bigWin) {
      gemGrad.addColorStop(0, "#fffdf0");
      gemGrad.addColorStop(0.45, "#ffd45c");
      gemGrad.addColorStop(1, "#c86c16");
    } else {
      gemGrad.addColorStop(0, "#f4ffff");
      gemGrad.addColorStop(0.42, pullAmt > 0.1 ? "#ffe088" : `rgba(125, 224, 255, ${Math.max(0.82, corePulse)})`);
      gemGrad.addColorStop(0.78, "#326c96");
      gemGrad.addColorStop(1, "#1a3048");
    }
    g.fillStyle = gemGrad;
    g.strokeStyle = "#24151a";
    g.lineWidth = compact ? 0.9 : Math.max(1.0, 1.5 * s);
    g.beginPath();
    g.arc(domeX, baseY, r, Math.PI, 0, false);
    g.ellipse(domeX, baseY, r, r * 0.24, 0, 0, Math.PI, false);
    g.closePath();
    g.fill();
    g.stroke();

    if (!dusty && !compact) {
      g.fillStyle = "rgba(255,255,255,0.82)";
      g.beginPath();
      g.ellipse(domeX - r * 0.32, baseY - r * 0.48, r * 0.24, r * 0.14, -0.45, 0, TAU);
      g.fill();
    }

    // Front equatorial brass rim lip clasping the dome base
    g.strokeStyle = dusty ? "#967542" : "#e5bc68";
    g.lineWidth = compact ? 1.0 : Math.max(1.2, 2.2 * s);
    g.lineCap = "round";
    g.beginPath();
    g.ellipse(domeX, baseY + collarH * 0.18, collarRx * 0.96, collarRy * 0.95, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    g.stroke();
    }

    // Subtle 3/4 left depth bevel
    if (!opts.caseOffset && !opts.caseBack) {
      const bev = Math.max(2, 4.5 * s);
      inkPoly(
        [[cabX - bev, cabY + 4 * s], [cabX + 2, cabY + 1], [cabX + 2, cabY + cabH - 1], [cabX - bev, cabY + cabH - 3 * s]],
        "#351922", "#1d090c", "#24151a", compact ? 1.0 : Math.max(1.2, 1.8 * s)
      );
    }

    // Main Stepped Burgundy Cabinet Body
    const cabGrad = g.createLinearGradient(cabX, cabY, cabX, cabY + cabH);
    if (dusty) {
      cabGrad.addColorStop(0, "#451b24");
      cabGrad.addColorStop(0.55, "#36161d");
      cabGrad.addColorStop(1, "#2e141a");
    } else {
      cabGrad.addColorStop(0, "#5e1f2d");
      cabGrad.addColorStop(0.55, "#4e1d28");
      cabGrad.addColorStop(1, "#421d26");
    }
    const cabR = compact ? 2 : Math.max(2, 4 * s);
    g.fillStyle = cabGrad;
    g.strokeStyle = "#24151a";
    g.lineWidth = compact ? 1.5 : Math.max(1.6, 2.4 * s);
    g.beginPath(); g.roundRect(cabX, cabY, cabW, cabH, cabR); g.fill(); g.stroke();

    // Inner gold trim frame
    const trimInset = compact ? 2 : Math.max(2.5, 4.5 * s);
    g.strokeStyle = dusty ? "#8e7142" : "#d2a45c";
    g.lineWidth = compact ? 1.0 : Math.max(1.2, 2.0 * s);
    g.beginPath();
    g.roundRect(cabX + trimInset, cabY + trimInset, cabW - trimInset * 2, cabH - trimInset * 2, Math.max(1, cabR - 1));
    g.stroke();

    if (!compact) {
      const rv = Math.max(4, 8.5 * s);
      const rvR = Math.max(1.1, 2.0 * s);
      for (const [rx, ry] of [[cabX + rv, cabY + rv], [cabX + cabW - rv, cabY + rv], [cabX + rv, cabY + cabH - rv], [cabX + cabW - rv, cabY + cabH - rv]]) {
        g.fillStyle = dusty ? "#785d32" : "#d2a45c";
        g.strokeStyle = "#24151a";
        g.lineWidth = Math.max(0.7, 0.9 * s);
        g.beginPath(); g.arc(rx, ry, rvR, 0, TAU); g.fill(); g.stroke();
      }

      // Slim proportional status strip strictly inside cabinet
      const stripY = cabY + cabH * 0.08;
      const midX = cabX + cabW * 0.5;
      const pipGap = cabW * 0.14;
      const pipR = Math.max(1.8, 3.2 * s);
      g.strokeStyle = dusty ? "#785d32" : "#b8873d";
      g.lineWidth = Math.max(1.0, 1.5 * s);
      g.beginPath();
      g.moveTo(cabX + cabW * 0.14, stripY);
      g.lineTo(midX - pipGap - pipR * 2.1, stripY);
      g.moveTo(midX + pipGap + pipR * 2.1, stripY);
      g.lineTo(cabX + cabW * 0.86, stripY);
      g.stroke();

      for (let j = 0; j < 3; j++) {
        const jx = midX + (j - 1) * pipGap;
        const jLit = !dusty && (locked[j] || ((Math.floor(t * 10) + j) % 3 === 0));
        g.save();
        if (jLit && !opts.reducedMotion) {
          g.shadowColor = locked[j] ? "#ffcf52" : "#62d4ff";
          g.shadowBlur = 5 * s;
        }
        g.fillStyle = jLit ? (locked[j] ? "#ffe37a" : "#7ee0ff") : "#331a21";
        g.strokeStyle = dusty ? "#8e7142" : "#d2a45c";
        g.lineWidth = Math.max(0.9, 1.2 * s);
        g.beginPath(); g.arc(jx, stripY, pipR, 0, TAU); g.fill(); g.stroke();
        g.restore();
      }
    }

    // Horizontal Charcoal-Iron Base Plinth (matching bedroom machine)
    const plExt = compact ? 0.5 : 1.5 * s;
    g.fillStyle = "#3e3941";
    g.strokeStyle = "#1b151a";
    g.lineWidth = compact ? 1.2 : Math.max(1.4, 2.0 * s);
    g.fillRect(cabX - plExt, plinthY, cabW + plExt * 2, plinthH);
    g.strokeRect(cabX - plExt, plinthY, cabW + plExt * 2, plinthH);

    // 3 Cream-Ivory Cylindrical Reel Windows mounted inside a recessed dark bay
    const padX = Math.max(compact ? 3 : 5, cabW * 0.085);
    const gap = Math.max(compact ? 1.5 : 2.5, cabW * 0.032);
    const winW = (cabW - padX * 2 - gap * 2) / 3;
    const winY = cabY + cabH * (compact ? 0.08 : 0.16);
    const winH = cabH * (compact ? 0.56 : 0.50);
    const kinds = opts.resultParts?.length===3 ? opts.resultParts.map(p=>p.type) : ["head", "body", "leg"];
    const targetList = opts.resultParts?.length===3 ? opts.resultParts.map(p=>p.id) : [targetIds.headId, targetIds.bodyId, targetIds.legId];
    const glyphs = ["7", "⚙", "👁", "🦴", "🔥"];

    // Recessed bay housing behind all 3 reels
    if (!compact) {
      const bayPad = 2.5 * s;
      g.fillStyle = "#1f1620";
      g.strokeStyle = dusty ? "#8e7142" : "#d2a45c";
      g.lineWidth = Math.max(1.0, 1.5 * s);
      g.beginPath();
      g.roundRect(cabX + padX - bayPad, winY - bayPad, cabW - padX * 2 + bayPad * 2, winH + bayPad * 2, Math.max(2, 3.5 * s));
      g.fill();
      g.stroke();
      // Subtle top bevel highlight echoing the slanted front console
      g.strokeStyle = dusty ? "rgba(210,164,92,0.18)" : "rgba(255,228,165,0.32)";
      g.lineWidth = Math.max(0.8, 1.2 * s);
      g.beginPath();
      g.moveTo(cabX + padX, winY - bayPad + 1.2 * s);
      g.lineTo(cabX + cabW - padX, winY - bayPad + 1.2 * s);
      g.stroke();
    }

    const showIconsMode = Boolean(opts.reelStateFn || opts.showPartIcons || (pools && reelProgressFn));
    // Check if first two reels are locked on the same part (anticipation / reach on reel 3!)
    const reachThird = !compact && showIconsMode && locked[0] && locked[1] && !locked[2] &&
      kinds[0] === kinds[1] && targetList[0] === targetList[1];

    for (let i = 0; i < 3; i++) {
      const rx = cabX + padX + i * (winW + gap);
      const isLock = locked[i];
      const isGold = targetList[i] && targetList[i].startsWith("gold_");
      const isReach = i === 2 && reachThird;

      // Cream-ivory cylindrical reel drum backdrop (matching bedroom machine's 777 drums)
      const drumGrad = g.createLinearGradient(rx, winY, rx, winY + winH);
      if (dusty) {
        drumGrad.addColorStop(0, "#7c7364");
        drumGrad.addColorStop(0.5, "#9a907f");
        drumGrad.addColorStop(1, "#7c7364");
      } else if (isLock && isGold && showIconsMode) {
        drumGrad.addColorStop(0, "#e8d094");
        drumGrad.addColorStop(0.5, "#fff5d0");
        drumGrad.addColorStop(1, "#e8d094");
      } else {
        drumGrad.addColorStop(0, "#dfd1b8");
        drumGrad.addColorStop(0.5, "#f8f1e1");
        drumGrad.addColorStop(1, "#dfd1b8");
      }
      g.fillStyle = drumGrad;
      g.strokeStyle = dusty ? "#24181e" : (isReach ? "#ffd462" : (showIconsMode && isLock ? (isGold ? "#ffd559" : "#7ccfff") : "#24181e"));
      g.lineWidth = compact ? 1.0 : Math.max(1.1, (isReach ? 2.4 : 1.6) * s);
      g.beginPath(); g.roundRect(rx, winY, winW, winH, compact ? 1.5 : Math.max(1.5, 3 * s)); g.fill(); g.stroke();

      g.save();
      g.beginPath(); g.roundRect(rx + 1, winY + 1, Math.max(1, winW - 2), Math.max(1, winH - 2), compact ? 1 : Math.max(1, 2 * s)); g.clip();
      if (opts.reelStateFn) {
        const reel = opts.reelStateFn(i);
        const iconScale = Math.min(winW,winH) / 86;
        const cy = winY+winH*.52, cx=rx+winW*.5;
        if (isLock) {
          drawPartIcon(g,kinds[i],targetList[i],cx,cy,iconScale,t);
        } else {
          const spacing = winH;
          drawPartIcon(g,reel.current.type,reel.current.id,cx,cy+reel.fraction*spacing,iconScale,t);
          drawPartIcon(g,reel.next.type,reel.next.id,cx,cy+(reel.fraction-1)*spacing,iconScale,t);
        }
      } else if (compact || !pools || !reelProgressFn) {
        if (opts.showPartIcons && pools) {
          const iconScale = Math.min(winW, winH) / 86;
          drawPartIcon(g, kinds[i], targetList[i], rx + winW * 0.5, winY + winH * 0.52, iconScale, t);
        } else {
          const sym = !isLock ? glyphs[(Math.floor(t * 20) + i * 2) % glyphs.length] : "7";
          const txt = (globalThis.GameI18n?.text || (text=>text))(sym);
          const fontPx = Math.max(8, Math.round(winH * 0.56));
          g.font = `bold ${fontPx}px Georgia, serif`;
          g.textAlign = "center";
          g.textBaseline = "middle";
          const tx = rx + winW * 0.5;
          const ty = winY + winH * 0.53;
          if (!dusty) {
            g.fillStyle = "#6b1622";
            g.fillText(txt, tx + Math.max(0.6, 1.1 * s), ty + Math.max(0.6, 1.1 * s));
          }
          g.fillStyle = dusty ? "#6b2832" : (isLock ? "#c43242" : "#2e5e8a");
          g.fillText(txt, tx, ty);
        }
      } else {
        const iconScale = Math.min(winW, winH) / 96;
        if (isLock) {
          drawPartIcon(g, kinds[i], targetList[i], rx + winW * 0.5, winY + winH * 0.52, iconScale, t);
        } else {
          const pos = reelProgressFn(i, t);
          const baseIdx = Math.floor(pos);
          const frac = pos - baseIdx;
          const pool = pools[i];
          const curIt = pool[baseIdx % pool.length];
          const nxtIt = pool[(baseIdx + 1) % pool.length];
          drawPartIcon(g, kinds[i], curIt.id, rx + winW * 0.5, winY + winH * 0.52 + frac * winH * 0.75, iconScale * 0.92, t);
          drawPartIcon(g, kinds[i], nxtIt.id, rx + winW * 0.5, winY + winH * 0.52 + (frac - 1) * winH * 0.75, iconScale * 0.92, t);
        }
      }

      // Subtle motion streaks while spinning
      if (!compact && !isLock && !opts.reducedMotion) {
        g.strokeStyle = isReach ? "rgba(210, 145, 36, 0.28)" : "rgba(46, 94, 138, 0.22)";
        g.lineWidth = Math.max(0.9, 1.2 * s);
        for (let st = 0; st < 3; st++) {
          const sx = rx + winW * (0.22 + st * 0.28);
          const sy = winY + ((t * 240 + st * 31 + i * 19) % winH);
          g.beginPath(); g.moveTo(sx, sy - 10 * s); g.lineTo(sx, sy + 10 * s); g.stroke();
        }
      }

      // Light cylindrical drum shading at top & bottom edges
      if (!compact) {
        const shade = g.createLinearGradient(0, winY, 0, winY + winH);
        shade.addColorStop(0, "rgba(36, 24, 30, 0.32)");
        shade.addColorStop(0.22, "rgba(36, 24, 30, 0)");
        shade.addColorStop(0.78, "rgba(36, 24, 30, 0)");
        shade.addColorStop(1, "rgba(36, 24, 30, 0.32)");
        g.fillStyle = shade;
        g.fillRect(rx, winY, winW, winH);
      }
      g.restore();

      if (isReach && !opts.reducedMotion) {
        g.save();
        g.strokeStyle = "#ffe078";
        g.shadowColor = "#ffba38";
        g.shadowBlur = 12 + Math.sin(t * 18) * 5;
        g.lineWidth = Math.max(1.5, 2.4 * s);
        g.beginPath(); g.roundRect(rx, winY, winW, winH, Math.max(1.5, 3 * s)); g.stroke();
        g.restore();
      } else if (celebrating) {
        g.save();
        g.strokeStyle = bigWin ? '#ffe896' : '#8ce9d5';
        g.shadowColor = bigWin ? '#ffbd32' : '#6ae6d0';
        g.shadowBlur = (bigWin ? 18 : 10) * intensity;
        g.globalAlpha = .55 + .42 * pulse * intensity;
        g.lineWidth = (bigWin ? 3 : 2) * s;
        g.beginPath(); g.roundRect(rx, winY, winW, winH, Math.max(1.5, 3 * s)); g.stroke();
        g.restore();
      }
    }

    // Center payline arrows on left & right of reel bay
    if (!compact) {
      const py = winY + winH * 0.5;
      const payLit = celebrating || reachThird;
      const arW = Math.max(2.5, 4.5 * s);
      const arH = Math.max(2.5, 4.0 * s);
      g.fillStyle = dusty ? "#7a5c2c" : (payLit ? "#ffe37d" : "#d2a45c");
      g.strokeStyle = "#24151a";
      g.lineWidth = Math.max(0.8, 1.1 * s);
      g.beginPath();
      g.moveTo(cabX + padX - arW - 1.5 * s, py - arH);
      g.lineTo(cabX + padX - 1.5 * s, py);
      g.lineTo(cabX + padX - arW - 1.5 * s, py + arH);
      g.closePath(); g.fill(); g.stroke();
      g.beginPath();
      g.moveTo(cabX + cabW - padX + arW + 1.5 * s, py - arH);
      g.lineTo(cabX + cabW - padX + 1.5 * s, py);
      g.lineTo(cabX + cabW - padX + arW + 1.5 * s, py + arH);
      g.closePath(); g.fill(); g.stroke();
    }

    // Lower Front Console: Warm Bronze Coin Tray + Burnished Brass Coin Slot
    const hatchY = winY + winH + cabH * 0.065;
    const hatchH = Math.max(compact ? 4 : 6, (cabY + cabH - cabH * 0.065) - hatchY);
    const outX = cabX + padX;
    const outW = compact ? cabW - padX * 2 : (cabW - padX * 2) * 0.58;
    const trayR = compact ? 1.5 : Math.max(1.5, 3 * s);
    g.fillStyle = dusty ? "#6d593e" : "#9d8058";
    g.strokeStyle = "#24181e";
    g.lineWidth = compact ? 1.0 : Math.max(1.1, 1.6 * s);
    g.beginPath(); g.roundRect(outX, hatchY, outW, hatchH, trayR); g.fill(); g.stroke();

    if (!compact) {
      const lip = Math.max(1.5, 2.8 * s);
      g.fillStyle = "#241b22";
      g.beginPath();
      g.roundRect(outX + lip, hatchY + lip, Math.max(2, outW - lip * 2), Math.max(2, hatchH - lip * 2), Math.max(1, trayR - 1));
      g.fill();

      // Right-front burnished brass coin plate
      const csGap = Math.max(3, cabW * 0.045);
      const csX = outX + outW + csGap;
      const csW = Math.max(6, cabX + cabW - padX - csX);
      const csGrad = g.createLinearGradient(csX, hatchY, csX, hatchY + hatchH);
      csGrad.addColorStop(0, dusty ? "#826538" : "#c89b54");
      csGrad.addColorStop(1, dusty ? "#5d4725" : "#9a6d2e");
      g.fillStyle = csGrad;
      g.strokeStyle = "#24151a";
      g.lineWidth = Math.max(1.0, 1.5 * s);
      g.beginPath(); g.roundRect(csX, hatchY, csW, hatchH, trayR); g.fill(); g.stroke();
      // Vertical coin slit + tiny status pip
      g.fillStyle = "#140e0b";
      g.beginPath();
      g.roundRect(csX + csW * 0.54, hatchY + hatchH * 0.22, Math.max(2, csW * 0.14), Math.max(3, hatchH * 0.56), 1);
      g.fill();
      g.fillStyle = dusty ? "#5a431f" : (anySpinning ? "#7de8ff" : "#ffe875");
      g.beginPath(); g.arc(csX + csW * 0.28, hatchY + hatchH * 0.5, Math.max(1.2, 2.0 * s), 0, TAU); g.fill();
    }

    // Right-Side Exterior Steel Lever + Glossy Ruby Knob (strictly outside cabinet)
    if (opts.hideLever) { g.restore(); return; }
    const geom = getAlchemyLeverGeom(0, 0, w, h, pullAmt, compact, frontView);
    const pivX = geom.pivX;
    const pivY = geom.pivY;
    const knobX = geom.knobX;
    const knobY = geom.knobY;
    const depthScale = geom.depthScale || 1;
    const forwardAmt = geom.forwardAmt || 0;

    // Stepped brass collar connecting cabinet right wall to lever pivot
    const brH = compact ? 5 : Math.max(5, 11 * s);
    const brGrad = g.createLinearGradient(0, pivY - brH * 0.5, 0, pivY + brH * 0.5);
    brGrad.addColorStop(0, "#d2a45c");
    brGrad.addColorStop(0.5, "#8f6528");
    brGrad.addColorStop(1, "#4c2d1f");
    g.fillStyle = brGrad; g.strokeStyle = "#24151a"; g.lineWidth = compact ? 1.1 : Math.max(1.2, 1.8 * s);
    g.beginPath();
    g.roundRect(cabX + cabW - 1.5, pivY - brH * 0.5, (pivX - (cabX + cabW)) + 3, brH, Math.max(1.5, 2.5 * s));
    g.fill(); g.stroke();

    // Sculpted pivot hub
    const hubR = compact ? 3.8 : Math.max(3.6, 7.0 * s);
    const hubGrad = g.createRadialGradient(pivX - hubR * 0.3, pivY - hubR * 0.3, 1, pivX, pivY, hubR);
    hubGrad.addColorStop(0, "#f5d388");
    hubGrad.addColorStop(0.6, "#d2a45c");
    hubGrad.addColorStop(1, "#6b471e");
    g.fillStyle = hubGrad; g.strokeStyle = "#24151a"; g.lineWidth = compact ? 1.2 : Math.max(1.2, 1.8 * s);
    g.beginPath(); g.arc(pivX, pivY, hubR, 0, TAU); g.fill(); g.stroke();

    // Steel shaft with specular highlight (foreshortens cleanly as lever pulls forward & down)
    g.lineCap = "round";
    const shaftScale = 1 + forwardAmt * 0.14;
    g.strokeStyle = "#30232a"; g.lineWidth = (compact ? 4.4 : Math.max(4.0, 7.2 * s)) * shaftScale;
    g.beginPath(); g.moveTo(pivX, pivY); g.lineTo(knobX, knobY); g.stroke();
    g.strokeStyle = "#a8aebc"; g.lineWidth = (compact ? 2.2 : Math.max(2.0, 3.8 * s)) * shaftScale; g.stroke();
    if (!compact) {
      g.strokeStyle = "#eef3fc"; g.lineWidth = Math.max(0.9, 1.4 * s) * shaftScale;
      g.beginPath(); g.moveTo(pivX - 0.6, pivY); g.lineTo(knobX - 0.6, knobY); g.stroke();
    }

    // Glossy ruby crystal knob (grows slightly as it arcs toward the viewer mid-pull)
    const knobR = (compact ? 4.6 : Math.max(4.5, 8.6 * s)) * depthScale;
    if (!compact && forwardAmt > 0.25) {
      g.fillStyle = `rgba(18, 10, 16, ${0.22 * forwardAmt})`;
      g.beginPath(); g.arc(knobX + 1.5, knobY + 2.5, knobR * 0.96, 0, TAU); g.fill();
    }
    const knobGrad = g.createRadialGradient(knobX - knobR * 0.3, knobY - knobR * 0.32, 1, knobX, knobY, knobR);
    knobGrad.addColorStop(0, "#ffc0aa");
    knobGrad.addColorStop(0.35, "#d44a4e");
    knobGrad.addColorStop(0.8, "#8c1e26");
    knobGrad.addColorStop(1, "#6b2234");
    g.fillStyle = knobGrad;
    g.beginPath(); g.arc(knobX, knobY, knobR, 0, TAU); g.fill();
    g.strokeStyle = "#24151a"; g.lineWidth = compact ? 1.2 : Math.max(1.3, 1.9 * s); g.stroke();
    if (!compact) {
      g.fillStyle = "rgba(255, 255, 255, 0.68)";
      g.beginPath();
      g.ellipse(knobX - knobR * 0.32, knobY - knobR * 0.34, knobR * 0.28, knobR * 0.16, -0.6, 0, TAU);
      g.fill();
    }

    g.restore();
  }

  function getAlchemyLeverGeom(x, y, w, h, pullAmt = 0, compact = false, frontView = false) {
    const cabW = w * 0.78;
    const s = Math.max(0.28, Math.min(1.35, Math.min(cabW / 175, h / 214)));
    const cabY = frontView ? h * 0.06 : h * 0.14;
    const cabH = frontView ? h * 0.865 : h * 0.84;
    const pivX = cabW + (compact ? 6 : Math.max(11, 15 * s));
    const pivY = cabY + cabH * (frontView ? 0.44 : 0.52);
    // Front-facing 3D pull-down: rotates forward toward the viewer from UP (0.12 rad)
    // through horizontal-forward (pi/2) to DOWN (2.72 rad) instead of swinging sideways.
    const pitch = lerp(0.12, 2.72, clamp(pullAmt, 0, 1));
    const leverR = frontView ? Math.min(h * 0.25, w * 0.16) : Math.min(h * 0.28, w * 0.18);
    const forwardAmt = Math.sin(pitch);
    const knobX = pivX + (compact ? 1.5 : 3) + forwardAmt * (compact ? 2.2 : 5);
    const knobY = pivY - Math.cos(pitch) * leverR;
    const depthScale = 1 + forwardAmt * 0.26;
    return {
      pivX: x + pivX,
      pivY: y + pivY,
      knobX: x + knobX,
      knobY: y + knobY,
      depthScale,
      forwardAmt
    };
  }

  function drawDemonLordBoss(ctx, x, y, scale, t, hpRatio, opts = null) {
    g = ctx;
    animT = t;
    const bob = Math.sin(t * 2.5) * 2;
    g.save();
    g.translate(x, y);
    g.fillStyle = "rgba(0,0,0,0.5)";
    g.beginPath(); g.ellipse(0, 4, 38 * scale, 12 * scale, 0, 0, TAU); g.fill();
    g.translate(0, bob);
    g.scale(scale, scale);

    // Obsidian Throne Backing
    inkPoly([[-34, -88], [-22, -104], [0, -96], [22, -104], [34, -88], [28, 0], [-28, 0]], "#2c2438", "#181321", "#524469", 2.8);
    // Shared Demon Lord Character sitting on throne!
    drawDemonLordCharacter(g, 0, -4, 0.96, t, "idle", hpRatio > 0.35 ? "angry" : "shock", opts);
    g.restore();
  }

  function drawMiniPartBadge(ctx, x, y, kind, label, isHighlight) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = isHighlight ? "#244736" : "#24202e";
    ctx.strokeStyle = isHighlight ? "#5fd19a" : "#746c8f";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-21, -7.5, 42, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isHighlight ? "#b8ffdb" : "#f2ead8";
    ctx.font = "bold 9.5px Microsoft YaHei, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((globalThis.GameI18n?.text || (text=>text))((kind === "head" ? "头:" : "腿:") + label.slice(0, 2)), 0, 0.5);
    ctx.restore();
  }

  function drawPartIcon(ctx, kind, partId, x, y, scale = 0.45, t = 0, view = "front") {
    g = ctx;
    animT = t;
    const v = resolveModularView(view);
    const isBack = v === "back";
    const isSide = v === "side_right" || v === "side_left" || v === "side";
    const sideDir = v === "side_left" ? -1 : 1;
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    if (kind === "head") {
      g.translate(0, 17);
      if (isBack) drawHeadBack(partId, t);
      else if (isSide) drawHeadSide(partId, t, null, sideDir);
      else drawHead(partId, t);
    } else if (kind === "body") {
      if (partId === "maiden") { g.scale(.80,.80); g.translate(0,21); }
      if (partId === "gold_dragon_body") g.scale(.62,.62);
      if (partId === "gold_body" && scale <= .34) g.scale(.88,.88);
      {
        // Fit the outward-facing weapons and wings inside the 32px reel.
        const fit = { ogre: .70, goblin: .75, dragon_body: .74, bone: .75, slime: .95 }[partId] || 1;
        g.scale(fit, fit);
        if (partId === "ogre") g.translate(isBack ? -2 : isSide ? -2 * sideDir : 2, 4);
        if (partId === "bone") g.translate(isBack ? -4 : isSide ? -4 * sideDir : 4, 0);
      }
      if (isBack) drawBodyBack(partId, t, 0);
      else if (isSide) drawBodySide(partId, t, 0, null, sideDir);
      else drawBody(partId, t, 0);
    } else if (kind === "wing") {
      if (isBack) {
        const s = partId === "bat_wings" ? 1.06 : 0.92;
        g.scale(s, s);
        g.translate(0, partId === "bat_wings" ? 56 : 68);
        drawWingBack(partId, t, 0);
      } else if (isSide) {
        const s = partId === "bat_wings" ? 1.06 : 1.0;
        g.scale(s, s);
        g.translate(sideDir * 16, partId === "bat_wings" ? 58 : 66);
        drawWingSide(partId, t, 0, null, 0, null, sideDir);
      } else if(partId==="rotor_wings"){
        for(const side of [-1,1]){
          const x=side*38;
          g.strokeStyle="#bbcbd6";g.fillStyle="#36566c";g.lineWidth=5;
          g.beginPath();g.moveTo(0,0);g.lineTo(x,-15);g.stroke();
          g.beginPath();g.arc(x,-15,19,0,TAU);g.fill();g.stroke();
          g.strokeStyle="#e1e7dc";g.lineWidth=5;
          g.beginPath();g.moveTo(x-17,-15);g.lineTo(x+17,-15);g.moveTo(x,-32);g.lineTo(x,2);g.stroke();
        }
      }else{
        g.fillStyle="#636da4";g.strokeStyle="#c2d7ff";g.lineWidth=3;
        for(const side of [-1,1]){
          g.beginPath();g.moveTo(0,8);
          g.quadraticCurveTo(side*22,-43,side*57,-22);
          g.lineTo(side*42,-2);g.lineTo(side*33,-10);
          g.lineTo(side*21,14);g.closePath();g.fill();g.stroke();
        }
      }
    } else if (kind === "leg") {
      if (partId === "gold_dragon_leg" && scale <= .42) {
        g.scale(.72,.72); g.translate(9,0);
      }
      g.translate(0, partId === "wheel" ? -10 : -14);
      if(partId==='brute_leg'){if(isSide){g.translate(15*sideDir,-4);g.scale(.54,.60);}else{g.translate(0,-5);g.scale(.92,.96);}}
      if(partId==='royal_leg'){g.translate(0,2);g.scale(.86,.86);}
      if (isBack) drawLegBack(partId, t, 0, 0, 0, 0, 0, 0, 0, true);
      else if (isSide) drawLegSide(partId, t, 0, 0, 0, 0, 0, 0, 0, sideDir);
      else drawLeg(partId, t, 0);
    }
    g.restore();
  }

  function drawDemonLever(ctx, w, h, pullAmt, t, spinState = null, clearBg = true) {
    g = ctx;
    animT = t;
    if (clearBg) g.clearRect(0, 0, w, h);

    g.save();
    g.fillStyle = "rgba(0, 0, 0, 0.35)";
    g.beginPath(); g.ellipse(w * 0.50, h - 7, w * 0.43, 5.5, 0, 0, TAU); g.fill();

    // Canonical 777 Alchemy Machine on Left + Shared Demon Lord on Right!
    const locked = spinState ? spinState.locked : [true, true, true];
    const machX = 6, machY = 5, machW = 54, machH = h - 12;
    drawAlchemySlotMachine(g, machX, machY, machW, machH, {
      t,
      pullAmt,
      compact: true,
      locked
    });

    const isPulling = Boolean(spinState && pullAmt > 0.05);
    const lGeom = getAlchemyLeverGeom(machX, machY, machW, machH, pullAmt, true);
    const dlX = w - 20;
    const dlY = h - 7;
    const dlScale = 0.72;
    // Convert exterior lever knob into Demon Lord's local flipped coords!
    const gripLocal = {
      x: (dlX - lGeom.knobX) / dlScale,
      y: (lGeom.knobY - dlY) / dlScale
    };
    g.save();
    g.translate(dlX, dlY);
    g.scale(-dlScale, dlScale); // face left toward the machine lever!
    drawDemonLordCharacter(
      g, 0, 0, 1, t,
      isPulling ? "pull" : "idle",
      isPulling ? "angry" : "chill",
      { pullAmt, gripLocal }
    );
    g.restore();

    g.restore();
  }

  function drawNaturalMonster(ctx, x, y, scale, kind, t, mood = "chill", facing = 1) {
    g = ctx;
    animT = t;
    const isPanic = mood === "panic";
    const isBath = mood === "bath";
    const bob = isPanic ? Math.sin(t * 18) * 1.6 : Math.sin(t * 3.0) * 1.3;

    g.save();
    g.translate(x, y);
    if (!isBath && !isPanic) {
      g.fillStyle = "rgba(9,7,14,0.38)";
      g.beginPath(); g.ellipse(0, 2, 20 * scale, 6 * scale, 0, 0, TAU); g.fill();
    }
    g.translate(0, bob);
    g.scale(facing * scale, scale);

    if (kind === "slime") {
      const sq = isPanic ? Math.sin(t * 20) * 0.08 : Math.sin(t * 3.2) * 0.04;
      g.save();
      g.scale(1 + sq, 1 - sq * 0.9);
      // Translucent emerald-teal jelly dome
      inkShape(() => {
        g.moveTo(-25, 0);
        g.bezierCurveTo(-28, -22, -18, -43, 0, -44);
        g.bezierCurveTo(18, -43, 28, -22, 25, 0);
        g.quadraticCurveTo(0, 5, -25, 0);
      }, "#4cd9a6", "#239970", "#a8ffdf", 2.6);

      // Soft inner core & floating jelly bubbles
      g.fillStyle = "rgba(186, 255, 228, 0.36)";
      g.beginPath(); g.ellipse(-6, -24, 11, 8, -0.35, 0, TAU); g.fill();
      g.fillStyle = "rgba(255, 255, 255, 0.65)";
      g.beginPath(); g.ellipse(-10, -30, 5, 2.8, -0.5, 0, TAU); g.fill();
      g.beginPath(); g.arc(11, -13, 2.6, 0, TAU); g.fill();
      g.beginPath(); g.arc(-13, -10, 2.0, 0, TAU); g.fill();

      // Folded white onsen towel perched atop head when soaking!
      if (isBath) {
        inkPoly([[-10, -49], [10, -49], [12, -42], [-12, -42]], "#faf6ec", "#ccc3b0", "#ffffff", 1.9);
      }

      // Expressive slime face
      if (isPanic) {
        for (const sx of [-8, 8]) {
          g.fillStyle = "#ffffff"; g.strokeStyle = OUTLINE; g.lineWidth = 2.0;
          g.beginPath(); g.arc(sx, -21, 5.2, 0, TAU); g.fill(); g.stroke();
          g.fillStyle = OUTLINE;
          g.beginPath(); g.arc(sx + 0.8, -21, 2.0, 0, TAU); g.fill();
        }
        g.fillStyle = "#1c4d3c"; g.strokeStyle = OUTLINE; g.lineWidth = 1.8;
        g.beginPath(); g.ellipse(0, -10, 4.2, 5.2, 0, 0, TAU); g.fill(); g.stroke();
      } else {
        // Rosy blush & happy crescent eyes
        g.fillStyle = "rgba(255, 130, 150, 0.55)";
        g.beginPath(); g.ellipse(-13, -15, 4.2, 2.5, 0, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(13, -15, 4.2, 2.5, 0, 0, TAU); g.fill();
        g.strokeStyle = OUTLINE; g.lineWidth = 2.4; g.lineCap = "round";
        for (const sx of [-8, 8]) {
          g.beginPath();
          if (isBath) g.arc(sx, -19, 3.6, Math.PI + 0.25, -0.25);
          else g.arc(sx, -21, 3.4, 0, TAU);
          g.stroke();
        }
        g.beginPath(); g.arc(0, -14, 3.6, 0.2, Math.PI - 0.2); g.stroke();
      }
      g.restore();
    } else if (kind === "goblin") {
      // Matched goblin legs & shoes
      drawLimb(-7, -23, -10, -12, -10, -2, 5.2, 4.4, "#66b554", "#3c7530", null);
      drawLimb(7, -23, 10, -12, 10, -2, 5.2, 4.4, "#66b554", "#3c7530", null);
      inkPoly([[-16, 1], [-12, -5], [-4, 1]], "#3a2520", "#1f120f", null, 2.0);
      inkPoly([[4, 1], [12, -5], [17, 1]], "#3a2520", "#1f120f", null, 2.0);

      // Neat dark burgundy waiter/butler waistcoat + crisp collar + red bowtie
      inkPoly([[-12, -45], [12, -45], [14, -21], [-14, -21]], "#4a2033", "#260d18", "#7a3b58", 2.4);
      inkPoly([[-7, -45], [0, -35], [7, -45]], "#f5efe4", "#ccc4b4", null, 1.6);
      inkPoly([[-5, -42], [0, -39], [-5, -36]], "#d93b4e", "#871c29", null, 1.4);
      inkPoly([[5, -42], [0, -39], [5, -36]], "#d93b4e", "#871c29", null, 1.4);

      // Goblin arms
      if (isPanic) {
        drawLimb(-11, -41, -22, -49, -24, -60, 4.8, 4.0, "#66b554", "#3c7530", "#7cd168");
        drawLimb(11, -41, 22, -49, 24, -60, 4.8, 4.0, "#66b554", "#3c7530", "#7cd168");
      } else {
        drawLimb(-11, -41, -16, -31, -13, -22, 4.8, 4.0, "#66b554", "#3c7530", "#7cd168");
        drawLimb(11, -41, 18, -37, 20, -44, 4.8, 4.0, "#66b554", "#3c7530", "#7cd168");
      }

      // Goblin head + pointed ears
      g.save();
      g.translate(0, -56);
      if (isPanic) g.rotate(Math.sin(t * 16) * 0.08);
      inkPoly([[-13, -5], [-26, -12], [-14, 2]], "#66b554", "#3c7530", "#95e082", 2.2);
      inkPoly([[13, -5], [26, -12], [14, 2]], "#66b554", "#3c7530", "#95e082", 2.2);
      inkShape(() => { g.ellipse(0, -2, 14, 13, 0, 0, TAU); }, "#71c45e", "#438534", "#a3eb92", 2.5);
      // Cute goblin nose
      inkShape(() => { g.ellipse(2, 0, 3.6, 2.6, 0, 0, TAU); }, "#55a144", "#346e27", null, 1.8);
      drawEyes(-5, 6, -4, isPanic ? 4.2 : 3.2, isPanic ? "#191620" : "#ffd24d", 0);
      if (isPanic) {
        g.fillStyle = "#36141a"; g.strokeStyle = OUTLINE; g.lineWidth = 1.6;
        g.beginPath(); g.ellipse(0, 6.5, 4.0, 4.2, 0, 0, TAU); g.fill(); g.stroke();
      } else {
        g.strokeStyle = OUTLINE; g.lineWidth = 1.8;
        g.beginPath(); g.arc(0, 4.5, 4.2, 0.15, Math.PI - 0.15); g.stroke();
      }
      g.restore();
    } else if (kind === "skeleton") {
      // Classic single-species skeleton servant
      drawLimb(-6, -23, -8, -12, -8, -1, 4.0, 3.5, "#ebe4d1", "#b0a792", null);
      drawLimb(6, -23, 8, -12, 8, -1, 4.0, 3.5, "#ebe4d1", "#b0a792", null);
      inkPoly([[-12, 1], [-8, -3], [-4, 1]], "#ebe4d1", "#b0a792", null, 1.8);
      inkPoly([[4, 1], [8, -3], [12, 1]], "#ebe4d1", "#b0a792", null, 1.8);

      // Pelvis + ribcage + neat butler vest sash
      inkPoly([[-9, -25], [9, -25], [7, -19], [-7, -19]], "#ebe4d1", "#b0a792", null, 2.0);
      inkPoly([[-10, -45], [10, -45], [8, -25], [-8, -25]], "#2d283d", "#181524", "#544c6e", 2.2);
      g.strokeStyle = "#ebe4d1"; g.lineWidth = 2.3; g.lineCap = "round";
      for (const ry of [-40, -35, -30]) {
        g.beginPath(); g.moveTo(-6, ry); g.lineTo(6, ry); g.stroke();
      }

      if (isPanic) {
        drawLimb(-10, -42, -20, -49, -23, -60, 3.8, 3.2, "#ebe4d1", "#b0a792", "#ebe4d1");
        drawLimb(10, -42, 20, -49, 23, -60, 3.8, 3.2, "#ebe4d1", "#b0a792", "#ebe4d1");
      } else {
        drawLimb(-10, -42, -16, -32, -13, -23, 3.8, 3.2, "#ebe4d1", "#b0a792", "#ebe4d1");
        drawLimb(10, -42, 16, -32, 14, -24, 3.8, 3.2, "#ebe4d1", "#b0a792", "#ebe4d1");
      }

      // Rounded ivory skull
      g.save();
      g.translate(0, -56);
      if (isPanic) g.rotate(Math.sin(t * 17) * 0.09);
      inkShape(() => { g.arc(0, -3, 12.5, 0, TAU); }, "#f2ecda", "#bdb49d", "#ffffff", 2.4);
      inkPoly([[-7, 4], [7, 4], [5, isPanic ? 13 : 10], [-5, isPanic ? 13 : 10]], "#f2ecda", "#bdb49d", null, 2.0);
      // Eye sockets + warm soul dots
      for (const sx of [-4.8, 4.8]) {
        g.fillStyle = "#191620";
        g.beginPath(); g.arc(sx, -2.5, isPanic ? 3.8 : 3.2, 0, TAU); g.fill();
        g.fillStyle = isPanic ? "#ff8866" : "#ffe082";
        g.beginPath(); g.arc(sx + 0.4, -2.5, 1.3, 0, TAU); g.fill();
      }
      g.fillStyle = "#191620";
      g.beginPath(); g.moveTo(0, 1); g.lineTo(-1.8, 3.6); g.lineTo(1.8, 3.6); g.closePath(); g.fill();
      g.strokeStyle = "#191620"; g.lineWidth = 1.4;
      for (const tx of [-3, 0, 3]) {
        g.beginPath(); g.moveTo(tx, 6); g.lineTo(tx, isPanic ? 11.5 : 9); g.stroke();
      }
      g.restore();
    } else {
      // "imp": Cute winged purple-crimson dungeon imp attendant
      // Little bat wings behind torso
      const flap = Math.sin(t * (isPanic ? 18 : 5)) * 0.18;
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * 8, -39);
        g.rotate(side * flap);
        inkPoly([[0, 0], [side * 18, -11], [side * 15, 3], [side * 6, 6]], "#5e254d", "#331029", "#94457d", 2.0);
        g.restore();
      }
      // Curled spade tail
      g.strokeStyle = OUTLINE; g.lineWidth = 4.5; g.lineCap = "round";
      g.beginPath(); g.moveTo(-8, -22); g.quadraticCurveTo(-24, -18, -23, -32); g.stroke();
      g.strokeStyle = "#a83a5c"; g.lineWidth = 2.4; g.stroke();
      inkPoly([[-23, -36], [-27, -30], [-23, -27], [-19, -30]], "#a83a5c", "#631c33", null, 1.6);

      // Legs + neat plum attendant tunic
      drawLimb(-6, -22, -9, -11, -8, -1, 4.8, 4.0, "#b84467", "#6e2139", null);
      drawLimb(6, -22, 9, -11, 8, -1, 4.8, 4.0, "#b84467", "#6e2139", null);
      inkPoly([[-11, -45], [11, -45], [13, -20], [-13, -20]], "#472c59", "#271533", "#775191", 2.3);
      inkPoly([[-5, -45], [0, -38], [5, -45]], "#f4b94c", "#966616", null, 1.5);

      drawLimb(-10, -41, -16, -31, -14, -22, 4.4, 3.8, "#b84467", "#6e2139", "#d45d81");
      drawLimb(10, -41, 16, -31, 14, -22, 4.4, 3.8, "#b84467", "#6e2139", "#d45d81");

      // Imp head + small curved horns + pointed ears
      g.save();
      g.translate(0, -56);
      inkPoly([[-11, -3], [-21, -8], [-12, 3]], "#b84467", "#6e2139", null, 2.0);
      inkPoly([[11, -3], [21, -8], [12, 3]], "#b84467", "#6e2139", null, 2.0);
      inkShape(() => { g.ellipse(0, -2, 12.5, 11.5, 0, 0, TAU); }, "#c44d71", "#78243e", "#eb7c9d", 2.4);
      inkPoly([[-7, -11], [-12, -21], [-3, -12]], "#362140", "#190d1f", "#f4b94c", 1.8);
      inkPoly([[7, -11], [12, -21], [3, -12]], "#362140", "#190d1f", "#f4b94c", 1.8);
      drawEyes(-4.5, 4.5, -3, 3.1, "#ffd84d", 0);
      g.strokeStyle = OUTLINE; g.lineWidth = 1.8;
      g.beginPath(); g.arc(0, 4, 3.8, 0.2, Math.PI - 0.2); g.stroke();
      g.restore();
    }

    g.restore();
  }

  function drawRoyalPolehammer(power = 0, wind = 0, hit = 0) {
    // Kinetic swing smear arc during peak strike
    if (power > 0.22) {
      g.save();
      g.globalAlpha *= clamp((power - 0.22) * 1.1, 0, 0.52);
      g.strokeStyle = "#ffe8a3";
      g.lineWidth = 10;
      g.lineCap = "round";
      g.beginPath();
      g.arc(0, 0, 48, -Math.PI * 0.5 - 1.05, -Math.PI * 0.5 + 0.12);
      g.stroke();
      g.strokeStyle = "#ffffff";
      g.lineWidth = 4;
      g.beginPath();
      g.arc(0, 0, 50, -Math.PI * 0.5 - 0.85, -Math.PI * 0.5 + 0.08);
      g.stroke();
      g.restore();
    }
    // Reinforced ebony & steel-banded pole shaft
    tracePoly([[-3.2, -52], [3.2, -52], [3.2, 26], [-3.2, 26]], "#57433c", () => {
      g.fillStyle = "#8a6d5c"; g.fillRect(-2.6, -52, 2.2, 78);
      g.fillStyle = "#2e2220"; g.fillRect(0.6, -52, 2.6, 78);
    }, 2.1);
    // Leather grip wrap
    tracePoly([[-3.6, -6], [3.6, -6], [3.6, 12], [-3.6, 12]], "#3b2c35", () => {
      g.strokeStyle = "#7a5e52"; g.lineWidth = 1.4;
      for (let gy = -3; gy <= 9; gy += 4) {
        g.beginPath(); g.moveTo(-3, gy); g.lineTo(3, gy + 2); g.stroke();
      }
    }, 1.6);
    // Flanged gold counterweight pommel
    drawRoyalPlate(
      [[-5.5, 21], [5.5, 21], [6.5, 27], [0, 32], [-6.5, 27]],
      [[-5, 21.5], [1, 21.5], [0, 31], [-5.5, 26.5]],
      [[1.5, 21.5], [5.5, 21], [6.5, 27], [0, 32]],
      ROYAL_GOLD, 1.8
    );
    // Top spear-point finial
    drawRoyalPlate(
      [[-3.8, -51], [0, -64], [3.8, -51]],
      [[-3.2, -51], [0, -64], [0, -51]],
      [[0, -64], [3.8, -51], [0, -51]],
      ROYAL_STEEL, 1.9
    );
    // Heavy Bec-de-Corbin Polehammer head
    drawRoyalPlate(
      [[-18, -55], [10, -55], [14, -47], [10, -39], [-18, -39], [-21, -43], [-21, -51]],
      [[-17, -54.5], [9.5, -54.5], [11, -49], [-19, -49]],
      [[-18, -44], [12, -44], [10, -39], [-18, -39]],
      ROYAL_STEEL, 2.6
    );
    // Triple-flanged striking face & gold reinforcement collar
    tracePoly([[-23, -53], [-17, -53], [-17, -41], [-23, -41]], ROYAL_GOLD, () => {
      g.fillStyle = ROYAL_GOLD_HI; g.fillRect(-22.5, -52.5, 2.5, 11);
      g.strokeStyle = ROYAL_STEEL_DEEP; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(-23, -49); g.lineTo(-18, -49); g.moveTo(-23, -45); g.lineTo(-18, -45); g.stroke();
    }, 1.8);
    // Royal-navy recessed side escutcheon & gold rivet band
    tracePoly([[-8, -51], [4, -51], [4, -43], [-8, -43]], ROYAL_NAVY, () => {
      g.fillStyle = ROYAL_GOLD; g.beginPath(); g.arc(-2, -47, 1.7, 0, TAU); g.fill();
    }, 1.4);
    tracePoly([[-12, -55], [-8.5, -55], [-8.5, -39], [-12, -39]], ROYAL_GOLD, null, 1.4);
    // Wicked curved armor-piercing crow's-beak back-spike
    drawRoyalPlate(
      [[9, -52], [25, -49], [19, -44], [9, -42]],
      [[9.5, -51.5], [24, -49], [16, -46.5], [9.5, -47]],
      [[13, -46], [25, -49], [19, -44], [9, -42]],
      ROYAL_STEEL_HI, 1.9
    );
  }

  function drawRoyalWeaponIcon(ctx,x,y,scale=1){
    g=ctx;g.save();g.translate(x,y+11);g.scale(scale*.92,scale*.92);g.rotate(.36);
    drawRoyalPolehammer(0,0,0);
    g.restore();
  }
  root.DungeonSprites = {
    drawRoyalWeaponIcon,
    drawModularMonster, drawMaidenChain, drawProjectile, drawCombatImpact,
    drawCombatFireZone,drawCombatWaves,drawCombatBeams,
    drawTetheredHero, drawReleasedHero,
    getModularHeadHeight,
    drawNaturalMonster,
    drawCorpsePiece,
    drawAdventurer,
    drawDemonLordBoss,
    drawDemonLordCharacter,
    demonLordArtReady,
    drawOwnerAction,
    drawAlchemySlotMachine,
    getAlchemyLeverGeom,
    drawMiniPartBadge,
    drawPartIcon,
    isAsymmetricSidePart,
    drawDemonLever
  };
}(typeof self !== "undefined" ? self : this));
