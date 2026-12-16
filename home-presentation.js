(function () {
  "use strict";
  const mapRevision=state=>state.map.residenceRevision||3;
  function drawBedroomBed(g,map,T){
    const bed=window.DungeonMap.getHomeBed(map);
    const bedroom=map.homeRooms&&map.homeRooms.find(rm=>rm.id==="bedroom");
    const west=bed.facing==="west",inset=west?30:0;
    const rightTrim=bedroom&&bed.c+bed.w>=bedroom.c+bedroom.w?14:0;
    const x=bed.c*T,y=bed.r*T+inset,w=bed.w*T-rightTrim,h=bed.h*T-inset;
    const frame=(px,py,pw,ph,r,fill,stroke)=>{
      g.beginPath();g.roundRect(px,py,pw,ph,r);g.fillStyle=fill;g.fill();
      g.strokeStyle=stroke;g.lineWidth=3;g.stroke();
    };
    window.EstateProps.contactShadow(g,"rect",x,y,w,h-8,6);
    if(bed.facing){
      if(!map.bedroomLayoutRevision||map.bedroomLayoutRevision<5){
        // Legacy layout attached three small treads directly to the bed frame.
        for(let step=0;step<3;step++){
          const sx=x-32+step*10,sy=y+87-step*6;
          frame(sx,sy,12,64,2,"#68493a","#422d32");
          g.strokeStyle="#bd9062";g.lineWidth=2;
          g.beginPath();g.moveTo(sx+1,sy+3);g.lineTo(sx+1,sy+58);g.stroke();
        }
      }
      frame(x,y+9,w,h-8,6,"#4b3332","#2c2028");
      frame(x,y,w,h-12,6,"#805c41","#48313a");
      g.strokeStyle="#6e4c3e";g.lineWidth=2;g.beginPath();
      for(const dy of [29,60,91,122,153]){if(dy<h-14){g.moveTo(x+5,y+dy);g.lineTo(x+w-5,y+dy);}}
      g.stroke();
      frame(x+20,y+h-34,w-40,24,8,"#783145","#c59863");
      g.save();
      if(west){g.translate(x*2+w,0);g.scale(-1,1);}
      frame(x+12,y+19,w-22,108,8,"#4a3030","#35242c");
      frame(x+19,y+21,w-37,93,8,"#dcc6a5","#754d41");
      frame(x+65,y+21,w-81,93,8,"#82364d","#b98066");
      frame(x+24,y+27,34,32,6,"#f4e5c9","#c7ad88");
      frame(x+24,y+71,34,32,6,"#f4e5c9","#c7ad88");
      frame(x+9,y+3,13,116,5,"#804b3f","#c29a69");
      frame(x+w-21,y+16,12,111,5,"#734637","#bc9461");
      // Open canopy frame keeps the bed's direction legible from above.
      const canopy=west?-23:-39;
      for(const px of [x+11,x+w-15]){
        frame(px-4,y+canopy+7,9,23-canopy,3,"#8c6245","#462f30");
        frame(px-4,y+75,9,52,3,"#8c6245","#462f30");
      }
      frame(x+5,y+canopy,w-13,14,6,"#752d45","#cda66a");
      g.restore();
      return;
    }
    frame(x+6,y+21,w-12,h-23,9,"#3a2837","#2d2431");
    frame(x+8,y+10,w-16,h-27,8,"#674836","#c5a16e");
    frame(x+17,y-23,w-34,46,9,"#59394a","#ae8856");
    frame(x+18,y+18,w-36,h-47,8,"#e5d3b0","#7e5c47");
    for(const dx of [27,w/2+5])frame(x+dx,y+25,w/2-32,32,7,"#f2e4c9","#baa485");
    frame(x+19,y+59,w-38,h-87,8,"#78334d","#b78669");
    g.strokeStyle="#9d5369";g.lineWidth=3;g.beginPath();
    g.moveTo(x+30,y+h-45);g.lineTo(x+w-30,y+h-45);g.stroke();
    for(const px of [x+13,x+w-13]){
      frame(px-5,y-28,10,47,4,"#98734e","#593b33");
      frame(px-5,y+h-37,10,31,4,"#98734e","#593b33");
    }
  }
  function drawGeothermalBath(g,state,room,T,zoom){
    const x=room.c*T,y=room.r*T,w=room.w*T,h=room.h*T,t=performance.now()/1000;
    const poly=(points,fill,stroke,width=3)=>{g.beginPath();points.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}};
    g.save();g.beginPath();g.rect(x+3,y+32,w-6,h-36);g.clip();
    // Full cavern floor: molten rock behind a solid, continuous island/causeway.
    const lava=g.createLinearGradient(x,y,x+w,y+h);lava.addColorStop(0,"#6f261d");lava.addColorStop(.36,"#d34e20");lava.addColorStop(.72,"#f78730");lava.addColorStop(1,"#a73423");
    g.fillStyle=lava;g.fillRect(x,y,w,h);
    for(let k=0;k<13;k++){
      g.strokeStyle=k%3?"rgba(255,193,85,.55)":"rgba(89,27,29,.4)";g.lineWidth=k%3?3:15;g.beginPath();
      for(let n=0;n<=42;n++){const qx=x+n*w/42,qy=y+35+k*45+Math.sin(n*.54+k*1.7+t*.35)*18+Math.cos(n*.9-k)*8;if(n)g.lineTo(qx,qy);else g.moveTo(qx,qy);}g.stroke();
    }
    // Scattered crust has uneven silhouettes, with glowing fractures between it.
    for(let k=0;k<29;k++){
      const qx=x+24+(k*173)%Math.floor(w-42),qy=y+48+(k*137)%Math.floor(h-72),r=15+k%4*9;
      poly([[qx-r,qy],[qx-r*.6,qy-r*.6],[qx+r*.2,qy-r*.8],[qx+r,qy-r*.2],[qx+r*.7,qy+r*.4],[qx-r*.4,qy+r*.5]],k%2?"#513039":"#74342c","#e26729",2);
    }
    // Jagged dark cavern rim replaces the previous ruler-straight magma trench.
    for(let k=0;k<12;k++){
      const qx=x+k*w/11;
      poly([[qx-57,y+28],[qx+48,y+24],[qx+40,y+52+k%3*12],[qx+6,y+75-k%2*14],[qx-39,y+57]],"#37313c","#655158",3);
      poly([[qx-52,y+h-4],[qx+56,y+h-4],[qx+36,y+h-24-k%3*13],[qx+4,y+h-49+k%2*17],[qx-36,y+h-29]],"#37313c","#655158",3);
    }
    // Walkable shape exactly follows map tiles: five-by-three stone island plus
    // a two-tile-wide bridge from the portrait gallery. Keep old saved layouts visible.
    const galleryEntry=mapRevision(state)>=4;
    const island=galleryEntry
      ? [[x+2*T,y+T],[x+7*T,y+T],[x+7*T,y+2*T],[x+11*T,y+2*T],[x+11*T,y+6*T],[x+9*T,y+6*T],[x+9*T,y+4*T],[x+2*T,y+4*T]]
      : [[x,y+2*T],[x+2*T,y+2*T],[x+2*T,y+T],[x+7*T,y+T],[x+7*T,y+4*T],[x,y+4*T]];
    poly(island.map(p=>[p[0],p[1]+17]),"#292630","#261e25",8);
    poly(island,"#63616b","#b49a79",9);
    g.save();g.beginPath();island.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();
    for(let r=1;r<7;r++)for(let c=0;c<11;c++){g.fillStyle=(c+r)%3?"#66636b":"#747078";g.fillRect(x+c*T+5,y+r*T+5,T-10,T-10);}
    g.restore();
    // Cooled magma spreads around the original pipe outlet, unevenly across
    // both sides. Only the left tile is a usable geothermal construction site.
    if(state.map.tiles[5]?.[23]?.obsidian){
      const gx=23*T,gy=5*T;
      const crust=(points,fill,edge="#63433c",width=2)=>poly(points.map(([dx,dy])=>[gx+dx,gy+dy]),fill,edge,width);
      // Broad dark crust with small lava inlets, not a regular tile outline.
      crust([[-18,31],[-8,18],[4,21],[13,5],[30,9],[43,2],[59,12],[66,5],[81,14],[92,11],[101,24],[112,21],[121,33],[137,28],[149,43],[139,55],[122,57],[112,68],[96,62],[84,77],[69,72],[56,87],[42,82],[26,90],[12,75],[-2,77],[-13,61],[-8,47]],"#342b32");
      crust([[-8,18],[4,21],[13,5],[30,9],[43,2],[39,22],[22,30],[12,44],[-8,47],[-18,31]],"#493b43","#574049",1.5);
      crust([[43,2],[59,12],[66,5],[81,14],[92,11],[101,24],[91,39],[66,45],[48,33],[39,22]],"#3e323d","#554049",1.3);
      crust([[12,44],[22,30],[39,22],[48,33],[66,45],[55,59],[43,67],[26,90],[12,75],[-2,77],[-13,61]],"#28232c","#493640",1.5);
      crust([[66,45],[91,39],[101,24],[112,21],[121,33],[137,28],[149,43],[139,55],[122,57],[112,68],[96,62],[84,77],[69,72],[55,59]],"#30272e","#4c3840",1.4);
      // Small scattered patches further right: decorative, not buildable.
      crust([[151,28],[161,25],[171,32],[165,42],[152,39]],"#3b2c33");
      crust([[126,81],[136,73],[149,77],[145,89],[132,91]],"#32282e");
      crust([[-28,46],[-20,41],[-15,49],[-20,58],[-30,54]],"#403037");
      // Fine cracks continue across the dark crust rather than outlining a slab.
      g.strokeStyle="#715052";g.lineWidth=1.7;g.lineCap="round";g.beginPath();g.moveTo(gx+7,gy+19);g.lineTo(gx+23,gy+31);g.lineTo(gx+26,gy+51);g.moveTo(gx+86,gy+24);g.lineTo(gx+101,gy+37);g.lineTo(gx+119,gy+42);g.lineTo(gx+124,gy+55);g.stroke();
    }
    const px=x+2*T+20,py=y+T+22,pw=4.5*T,ph=1.9*T,repaired=!!state.map.homeBathRepaired;
    g.fillStyle="#282935";g.beginPath();g.roundRect(px-8,py+12,pw+16,ph+10,23);g.fill();
    g.fillStyle="#8d8790";g.strokeStyle="#c4b49a";g.lineWidth=7;g.beginPath();g.roundRect(px,py,pw,ph,24);g.fill();g.stroke();
    g.fillStyle=repaired?"#48bfc0":"#263f49";g.beginPath();g.roundRect(px+23,py+22,pw-46,ph-44,11);g.fill();
    for(let k=1;k<7;k++){g.strokeStyle="#484956";g.lineWidth=3;g.beginPath();g.moveTo(px+k*pw/7,py+1);g.lineTo(px+k*pw/7-7,py+22);g.moveTo(px+k*pw/7+4,py+ph-22);g.lineTo(px+k*pw/7,py+ph);g.stroke();}
    for(let k=0;k<3;k++){g.fillStyle="rgba(91,172,173,.3)";g.beginPath();g.ellipse(px+80+k*112,py+65+k%2*40,58,21,k*.3,0,Math.PI*2);g.fill();}
    if(!repaired){g.strokeStyle="#17222d";g.lineWidth=6;g.beginPath();g.moveTo(px+pw-55,py+21);g.lineTo(px+pw-90,py+70);g.lineTo(px+pw-62,py+ph-15);g.stroke();}
    const dx=px+pw-65,dy=py+ph;
    g.fillStyle="#494852";g.fillRect(dx-29,dy-22,59,41);
    for(let k=0;k<3;k++){g.fillStyle=k%2?"#989284":"#78818b";g.fillRect(px+34-k*8,py+ph-28+k*22,110+k*16,15);}
    g.strokeStyle="#302832";g.lineWidth=13;g.beginPath();g.moveTo(dx,dy);g.lineTo(dx+12,y+4*T-8);g.lineTo(dx-7,y+4*T+54);g.stroke();
    g.strokeStyle="#82c5ce";g.lineWidth=4;g.beginPath();g.moveTo(dx,dy-5);g.quadraticCurveTo(dx+18,y+4*T-12,dx-7,y+4*T+54);g.stroke();
    if(!repaired)for(let k=0;k<5;k++){const a=(t*.25+k*.2)%1;g.fillStyle=`rgba(223,211,190,${.28*(1-a)})`;g.beginPath();g.ellipse(dx-7+Math.sin(k+t)*14,y+4*T+48-a*90,10+a*25,9+a*16,0,0,Math.PI*2);g.fill();}
    g.fillStyle="#767381";g.fillRect(px+49,py-21,35,32);g.fillStyle="#ba9d70";g.fillRect(px+65,py-6,34,9);
    if(!repaired)for(let k=0;k<5;k++)poly([[dx+35+k*16,dy+15+k%2*13],[dx+49+k*16,dy+12],[dx+56+k*16,dy+27],[dx+40+k*16,dy+30]],"#b3a18e","#625b62",2);
    if(repaired){
      g.strokeStyle='rgba(225,253,249,.52)';g.lineWidth=2;
      for(let k=0;k<4;k++){g.beginPath();g.ellipse(px+70+k*90,py+ph*.55+Math.sin(t+k)*7,25,5,0,0,Math.PI*2);g.stroke();}
      g.strokeStyle='rgba(242,251,244,.34)';
      for(let k=0;k<4;k++){const sy=py+40-((t*16+k*17)%45),sx=px+65+k*95;g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo(sx+12,sy-12,sx,sy-24);g.stroke();}
    }
    g.fillStyle='#f4dfb8';g.font='bold 18px Microsoft YaHei,sans-serif';g.textAlign='center';g.fillText((globalThis.GameI18n?.text || (text=>text))(repaired?'温泉 · 点击泡澡':'破损温泉'),px+pw*.5,py+ph-15);
    g.fillStyle="#96714b";g.beginPath();g.ellipse(x+T*(galleryEntry?7.8:.8),y+T*2.5,24,15,0,0,Math.PI*2);g.fill();g.strokeStyle="#c9ac79";g.lineWidth=3;g.stroke();
    g.fillStyle="#d6c7ad";g.fillRect(x+T*(galleryEntry?7.55:.55),y+T*3,58,24);
    g.restore();
  }
  window.drawHomeFurniture = function (g, state, T) {
    const map = state.map;
    if (!map?.home) return;
    let shelf;
    for(const f of map.homeFurniture){
      if(f.id==="shelf")shelf=f;
      else{
        window.EstateProps.drawFurniture(g,f,T);
        if(f.type==="column")window.EstateProps.drawVaultHoardColumnOverlay?.(g,state,f,T);
      }
    }
    if(shelf)window.EstateProps.drawFurniture(g,shelf,T);
  };
  window.drawHomeStandingProps = function (g, state, T, opts=null) {
    const map=state.map;if(!map?.home)return;
    if(!opts?.skipFurniture)window.drawHomeFurniture(g,state,T);
    window.EstateProps.drawWarehouses(g,state,T);
    if(!state.machineCarrierId&&!state.machineDropped)window.EstateProps.drawMachine(g,state);
    window.EstateProps.drawWorkshop(g,map,T,state.time);
  };
  window.drawHomeInterior = function (g, state, zoom = .5, opts = null) {
    const map = state.map, T = window.DungeonMap.TILE;
    if (!map.home) return;
    g.save();
    const stroke=(color,width,x1,y1,x2,y2)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();};
    const diamond=(x,y,size,color)=>{g.fillStyle=color;g.beginPath();g.moveTo(x,y-size);g.lineTo(x+size,y);g.lineTo(x,y+size);g.lineTo(x-size,y);g.closePath();g.fill();};
    // Household materials retain the same room identities as the prologue.
    for (const room of map.homeRooms) {
      const x = room.c * T, y = room.r * T, w = room.w * T, h = room.h * T;
      if (room.id !== "east" && room.id !== "south" && room.id !== "bath") {
        // Baked inner-wall ambient occlusion gives each chamber diorama depth at zero per-frame cost.
        const topDepth = Math.min(34, h * 0.22);
        const sideDepth = Math.min(22, w * 0.16);
        const botDepth = Math.min(18, h * 0.14);
        const aoTop = g.createLinearGradient(x, y, x, y + topDepth);
        aoTop.addColorStop(0, "rgba(10, 10, 24, 0.44)");
        aoTop.addColorStop(1, "rgba(10, 10, 24, 0)");
        g.fillStyle = aoTop; g.fillRect(x, y, w, topDepth);
        const aoLeft = g.createLinearGradient(x, y, x + sideDepth, y);
        aoLeft.addColorStop(0, "rgba(10, 10, 24, 0.30)");
        aoLeft.addColorStop(1, "rgba(10, 10, 24, 0)");
        g.fillStyle = aoLeft; g.fillRect(x, y, sideDepth, h);
        const aoRight = g.createLinearGradient(x + w, y, x + w - sideDepth, y);
        aoRight.addColorStop(0, "rgba(10, 10, 24, 0.26)");
        aoRight.addColorStop(1, "rgba(10, 10, 24, 0)");
        g.fillStyle = aoRight; g.fillRect(x + w - sideDepth, y, sideDepth, h);
        const aoBot = g.createLinearGradient(x, y + h, x, y + h - botDepth);
        aoBot.addColorStop(0, "rgba(10, 10, 24, 0.20)");
        aoBot.addColorStop(1, "rgba(10, 10, 24, 0)");
        g.fillStyle = aoBot; g.fillRect(x, y + h - botDepth, w, botDepth);
      }
      g.strokeStyle = "rgba(235,213,174,.13)"; g.lineWidth = 3;
      // Double gilt borders, marble inlay and wall cornices retain the estate's
      // original wealth even where furniture has been smashed.
      g.strokeStyle="#c99f57";g.lineWidth=5;g.strokeRect(x+12,y+12,w-24,h-24);
      g.strokeStyle="rgba(122,102,88,.72)";g.lineWidth=3;g.strokeRect(x+24,y+24,w-48,h-48);
      g.fillStyle="#201f28";g.fillRect(x-5,y-18,w+10,22);
      g.fillStyle="#cca663";g.fillRect(x-5,y-18,w+10,5);
      for(let px=x+T;px<x+w-T/2;px+=T*2)diamond(px,y+28,7,"#dfb66e");
      if(["foyer","lounge","gallery","dining"].includes(room.id)){
        for(let r=1;r<room.h-1;r++)for(let c=1;c<room.w-1;c++)if((r+c)%2===0){
          g.fillStyle="rgba(222,210,180,.045)";g.fillRect(x+c*T+5,y+r*T+5,T-10,T-10);
          diamond(x+(c+.5)*T,y+(r+.5)*T,7,"rgba(223,196,134,.22)");
        }
      }
      if(["foyer","lounge","dining","bedroom"].includes(room.id)){
        const isBedroom=room.id==="bedroom";
        const banners=isBedroom?[x+T*1.45,x+T*4.55]:[x+T*.55,x+w-T*.55];
        const bTop=isBedroom?y+28:y+45,bMid=isBedroom?y+92:y+136,bTip=isBedroom?y+106:y+153;
        for(const bx of banners){
          g.fillStyle="#8b3348";g.strokeStyle="#c3a365";g.lineWidth=4;
          g.beginPath();g.moveTo(bx-25,bTop);g.lineTo(bx+25,bTop);g.lineTo(bx+25,bMid);g.lineTo(bx,bTip);g.lineTo(bx-25,bMid);g.closePath();g.fill();g.stroke();
          diamond(bx,(bTop+bMid)/2-3,isBedroom?13:15,"#d2b272");
        }
        for(let n=2;n<room.h-1;n+=3){
          if(room.id==="bedroom"&&n===5)continue;
          const cx=x+19,cy=y+n*T;
          g.strokeStyle="#d9b168";g.lineWidth=5;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx,cy-28);g.moveTo(cx-12,cy-25);g.lineTo(cx+12,cy-25);g.stroke();
          for(const dx of [-12,0,12]){
            g.fillStyle="#ffb84d";g.beginPath();g.ellipse(cx+dx,cy-35,4.2,7.2,0,0,Math.PI*2);g.fill();
            g.fillStyle="#fff8dc";g.beginPath();g.ellipse(cx+dx,cy-34,2.1,4.2,0,0,Math.PI*2);g.fill();
          }
          const light=g.createRadialGradient(cx,cy-30,4,cx,cy-30,135);
          light.addColorStop(0,"rgba(255,192,86,.32)");
          light.addColorStop(0.5,"rgba(245,134,54,.11)");
          light.addColorStop(1,"rgba(242,176,76,0)");g.fillStyle=light;g.fillRect(cx-135,cy-165,270,270);
        }
      }
      if(room.id==="foyer"){
        const cx=x+w/2,cy=y+h/2;g.strokeStyle="#bea274";g.lineWidth=7;g.beginPath();g.arc(cx,cy,82,0,Math.PI*2);g.stroke();
        diamond(cx,cy,61,"#6d3447");diamond(cx,cy,39,"#b89b64");
      }
      if(room.id==="gallery"){
        g.fillStyle="#8c2440";g.fillRect(x+w*.3,y+18,w*.4,h-36);
        g.strokeStyle="rgba(229,184,102,.52)";g.lineWidth=2.5;g.strokeRect(x+w*.3+4,y+22,w*.4-8,h-44);
        for(let k=1;k<room.h;k+=3){g.fillStyle="#b5995e";g.fillRect(x+6,y+k*T,31,48);g.fillStyle="#292433";g.fillRect(x+11,y+k*T+5,21,38);g.fillStyle="#946a70";g.beginPath();g.arc(x+21,y+k*T+20,8,0,Math.PI*2);g.fill();}
      }
      if(room.id==="study"){
        // Storage crates and barrels are drawn from the selectable furniture records.
      }
      if (room.id === "kitchen") {
        for (let r = 0; r < room.h; r++) for (let c = 0; c < room.w; c++) if ((c+r)%2) {
          g.fillStyle = "rgba(206,208,181,.08)"; g.fillRect(x+c*T,y+r*T,T,T);
        }
        // Left: slate cooking and prep. Right: the prologue's everyday meal nook.
        // Flat stone inlay only; never create a raised floor or collision seam.
        g.fillStyle="rgba(114,98,82,.19)";g.fillRect(x+5*T,y+5,4*T-5,h-10);
        for(let r=0;r<room.h;r++)for(let c=5;c<room.w;c++)if((c+r)%2){
          g.fillStyle="rgba(111,126,151,.15)";g.fillRect(x+c*T,y+r*T,T,T);
        }
        g.fillStyle="rgba(183,154,102,.28)";g.fillRect(x+5*T-2,y+12,4,h-24);
        // A ceiling light is represented by soft illumination, never a floating prop.
        const glow=g.createRadialGradient(x+7*T,y+2.8*T,10,x+7*T,y+2.8*T,2.2*T);
        glow.addColorStop(0,"rgba(240,182,94,.15)");glow.addColorStop(1,"rgba(240,182,94,0)");
        g.fillStyle=glow;g.fillRect(x+5*T,y,4*T,h);
        // All solid objects are drawn from real, removable furniture records.
      }
      if(room.id==="bath") drawGeothermalBath(g,state,room,T,zoom);
      if(room.id==="vault")window.EstateProps.drawVault(g,room,T);
      if(room.id==="dining"){
        g.fillStyle="rgba(216,138,62,.20)";g.fillRect(x+T,y+T,w-2*T,h-2*T);
        g.strokeStyle="rgba(230,180,104,.28)";g.lineWidth=3;g.strokeRect(x+T+8,y+T+8,w-2*T-16,h-2*T-16);

      }
      if (room.id === "lounge") {
        g.fillStyle="rgba(136,30,52,.44)";g.fillRect(x+T,y+55,w-2*T,h-100);
        g.strokeStyle="rgba(234,180,96,.48)";g.lineWidth=4;g.strokeRect(x+T+9,y+64,w-2*T-18,h-118);
        const cx=x+w*.5,cy=y+h*.5;
        g.strokeStyle="#e4bc70";g.lineWidth=7;g.beginPath();g.arc(cx,cy,127,0,Math.PI*2);g.stroke();
        diamond(cx,cy,96,"rgba(222,168,82,.26)");
        g.strokeStyle="#e9c378";g.lineWidth=11;g.beginPath();g.moveTo(cx-65,cy-34);g.lineTo(cx-30,cy+45);g.lineTo(cx+32,cy+45);g.lineTo(cx+65,cy-34);g.moveTo(cx-65,cy-34);g.lineTo(cx-91,cy-75);g.moveTo(cx+65,cy-34);g.lineTo(cx+91,cy-75);g.stroke();
        // A swept ceremonial stair at the back of the reception hall.
        for(let k=0;k<4;k++){g.fillStyle=k%2?"#8a7b6c":"#a1927c";g.fillRect(x+4*T-k*10,y+h-100+k*19,6*T+k*20,14);}

      }
      if (room.id === "bedroom") {
        // Warm stained-glass study sconce light near the bookcase alcove
        const sconceX=x+T*5.4,sconceY=y+T*.58;
        const sconceGlow=g.createRadialGradient(sconceX,sconceY,6,sconceX,sconceY,140);
        sconceGlow.addColorStop(0,"rgba(255,208,118,.22)");
        sconceGlow.addColorStop(0.5,"rgba(218,106,82,.09)");
        sconceGlow.addColorStop(1,"rgba(180,70,90,0)");
        g.fillStyle=sconceGlow;g.beginPath();g.arc(sconceX,sconceY,140,0,Math.PI*2);g.fill();

        // Lower study braided round rug directly in front of the bookcase
        const rugX=x+T*4.25,rugY=y+T*1.75;

        g.fillStyle="#672a43";g.strokeStyle="#bc8d5c";g.lineWidth=4;g.beginPath();
        g.ellipse(rugX,rugY,64,37,0,0,Math.PI*2);g.fill();g.stroke();
        g.strokeStyle="#9b5963";g.lineWidth=2;g.beginPath();
        g.ellipse(rugX,rugY,52,27,0,0,Math.PI*2);g.stroke();
        diamond(rugX,rugY,10,"#b78062");

        // Split-level raised timber sleeping dais + wooden steps (matching prologue bedroom)
        const daisX=x+T*3.45,daisY=y+T*4.84,daisRight=x+w-14,daisBottom=y+T*7.80;
        const daisW=daisRight-daisX,daisH=daisBottom-daisY;

        // North steps climbing onto the dais below the 777 machine / study zone
        for(let step=0;step<3;step++){
          const sy=daisY-30+step*10,sx=daisX+118,sw=128,sh=11;
          g.fillStyle="rgba(12,9,16,.38)";g.fillRect(sx+2,sy+3,sw,sh);
          g.fillStyle=["#543728","#664431","#79523b"][step];
          g.strokeStyle="#24181e";g.lineWidth=2.2;
          g.beginPath();g.roundRect(sx,sy,sw,sh,2);g.fill();g.stroke();
          g.fillStyle="rgba(224,182,126,.28)";g.fillRect(sx+3,sy+2,sw-6,2.5);
        }

        // West steps climbing onto the dais from the lower floor / gallery approach
        for(let step=0;step<3;step++){
          const sx=daisX-36+step*12,sy=daisY+62,sw=13,sh=148;
          g.fillStyle="rgba(12,9,16,.38)";g.fillRect(sx+2,sy+3,sw,sh);
          g.fillStyle=["#543728","#664431","#79523b"][step];
          g.strokeStyle="#24181e";g.lineWidth=2.2;
          g.beginPath();g.roundRect(sx,sy,sw,sh,2);g.fill();g.stroke();
          g.fillStyle="rgba(224,182,126,.28)";g.fillRect(sx+2,sy+3,2.5,sh-6);
        }

        // Dais elevation drop shadow & 2.5D south timber riser
        window.EstateProps.contactShadow(g,"rect",daisX,daisY,daisW,daisH+13,8);
        g.fillStyle="#3f251b";g.strokeStyle="#201419";g.lineWidth=2.6;
        g.beginPath();g.roundRect(daisX,daisBottom-8,daisW,22,[0,0,7,7]);g.fill();g.stroke();

        // Main raised timber deck with oak plank seams
        g.fillStyle="#69432d";g.strokeStyle="#2b1d20";g.lineWidth=2.8;
        g.beginPath();g.roundRect(daisX,daisY,daisW,daisH,7);g.fill();g.stroke();
        g.save();g.beginPath();g.roundRect(daisX+2,daisY+2,daisW-4,daisH-4,6);g.clip();
        g.strokeStyle="#513221";g.lineWidth=2;
        for(let py=daisY+26;py<daisBottom;py+=28){
          g.beginPath();g.moveTo(daisX,py);g.lineTo(daisRight,py);g.stroke();
        }
        g.restore();
        g.strokeStyle="#946748";g.lineWidth=2;
        g.beginPath();g.roundRect(daisX+3,daisY+3,daisW-6,daisH-6,5);g.stroke();

        // Carved stair newel post with golden finial at NW corner of dais
        g.fillStyle="#4a2b1d";g.strokeStyle="#1b1216";g.lineWidth=2;
        g.beginPath();g.roundRect(daisX-8,daisY-8,16,16,3);g.fill();g.stroke();
        g.fillStyle="#7a4c32";
        g.beginPath();g.roundRect(daisX-6,daisY-16,12,14,3);g.fill();g.stroke();
        g.fillStyle="#f4b94c";g.strokeStyle="#3d2716";g.lineWidth=1.5;
        g.beginPath();g.arc(daisX,daisY-19,5,0,Math.PI*2);g.fill();g.stroke();

        // Plush crimson-gold bedside runner carpet on the dais in front of the bed
        const runX=daisX+16,runY=y+T*5+18,runW=x+T*5-10-runX,runH=T*2-30;
        g.fillStyle="#6b1d33";g.strokeStyle="#e8b44c";g.lineWidth=3;
        g.beginPath();g.roundRect(runX,runY,runW,runH,7);g.fill();g.stroke();
        g.strokeStyle="#9b5963";g.lineWidth=1.6;
        g.beginPath();g.roundRect(runX+7,runY+7,runW-14,runH-14,4);g.stroke();

        drawBedroomBed(g,map,T);

        // Bedside nightstand & brass stem lamp on the dais south of the bed (from prologue)
        const nsX=daisRight-28,nsY=y+T*7+36;
        const lampGlow=g.createRadialGradient(nsX,nsY-8,4,nsX,nsY-8,68);
        lampGlow.addColorStop(0,"rgba(255,214,118,.28)");
        lampGlow.addColorStop(1,"rgba(255,160,60,0)");
        g.fillStyle=lampGlow;g.beginPath();g.arc(nsX,nsY-8,68,0,Math.PI*2);g.fill();
        window.EstateProps.contactShadow(g,"rect",nsX-17,nsY-18,34,32,4);
        g.fillStyle="#3a2219";g.beginPath();g.roundRect(nsX-18,nsY-12,36,34,4);g.fill();
        g.fillStyle="#6e442c";g.strokeStyle="#201419";g.lineWidth=2.2;
        g.beginPath();g.roundRect(nsX-17,nsY-18,34,32,4);g.fill();g.stroke();
        g.strokeStyle="#946546";g.lineWidth=1.5;g.strokeRect(nsX-13,nsY-14,26,24);
        g.fillStyle="#c98e32";g.beginPath();g.arc(nsX,nsY-2,4,0,Math.PI*2);g.fill();
        g.fillStyle="#f4b94c";g.strokeStyle="#24181e";g.lineWidth=1.6;
        g.beginPath();g.arc(nsX,nsY-6,9,0,Math.PI*2);g.fill();g.stroke();
        g.fillStyle="#fff2bd";g.beginPath();g.arc(nsX,nsY-6,4,0,Math.PI*2);g.fill();
      }

    }
    if(!opts?.skipHoard)window.EstateProps.drawVaultHoard(g,state);
    if(!opts?.skipStandingProps)window.drawHomeStandingProps(g,state,T);
    g.restore();
  };  window.drawHomeFrontDoor=function(g,state,zoom){
    const d=state.frontDoor;if(!d)return;
    g.save();const x=d.x,y=d.y,w=d.w,h=d.h;
    g.fillStyle="#352f31";g.strokeStyle="#b89a61";g.lineWidth=5;g.fillRect(x-16,y-14,w+32,h+28);g.strokeRect(x-16,y-14,w+32,h+28);
    if(d.closed){
      g.fillStyle=d.hitFlash>0?"#b77650":"#6f412e";g.fillRect(x+5,y+4,w-10,h-8);
      strokeDoor(g,"#b99c66",5,x+w/2,y+6,x+w/2,y+h-6);
      for(const dx of [12,w/2+8]){g.strokeStyle="#c8a56b";g.lineWidth=3;g.strokeRect(x+dx,y+12,w/2-22,h-24);}
      g.fillStyle="#e4bd65";g.beginPath();g.arc(x+w/2-12,y+h/2,7,0,Math.PI*2);g.arc(x+w/2+12,y+h/2,7,0,Math.PI*2);g.fill();
    }else{
      g.fillStyle="#5b5147";g.fillRect(x,y,w,h);
      g.fillStyle="#794932";g.fillRect(x-12,y+4,25,h-8);g.fillRect(x+w-13,y+4,25,h-8);
      if(d.hp===0){g.fillStyle="#a77e52";for(let k=0;k<6;k++){g.save();g.translate(x+24+k*25,y+h/2+(k%2)*15);g.rotate(k*.6);g.fillRect(-25,-4,50,8);g.restore();}}
    }
    // Door art and progress bars only; descriptive text belongs in the inspector.
    g.fillStyle="#302d29";g.fillRect(x,y+h+12,w,10);g.fillStyle="#d3ac6b";g.fillRect(x,y+h+12,w*d.hp/d.maxHp,10);
    if(d.pickProgress>0&&d.closed){g.fillStyle="#bba3ff";g.fillRect(x,y+h+29,w*Math.min(1,d.pickProgress/d.pickSeconds),8);}
    const job=state.doorOperation;
    if(job){g.fillStyle="rgba(23,30,35,.91)";g.fillRect(x,y+h+44,w,5);g.fillStyle="#e3b879";g.fillRect(x,y+h+44,w*Math.min(1,job.progress/job.required),5);}
    g.restore();
  };
  function strokeDoor(g,color,width,x1,y1,x2,y2){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();}
}());
