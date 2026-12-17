(function(){
  'use strict';
  const poly=(g,points,fill,stroke='#241d22',width=3)=>{g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}};
  const box=(g,x,y,w,h,color,r=4)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();};
  // One restrained southeast contact-shadow style for map furnishings.
  // The footprint follows the rendered base, never the collision cell.
  function contactShadow(g,shape,x,y,w,h,r=4){
    g.save();
    for(const [dx,dy,alpha] of [[6,8,.09],[3,5,.20]]){
      g.fillStyle="rgba(16,12,22,"+alpha+")";g.beginPath();
      if(shape==="ellipse")g.ellipse(x+w/2+dx,y+h/2+dy,w/2,h/2,0,0,Math.PI*2);
      else g.roundRect(x+dx,y+dy,w,h,Math.min(r,w/2,h/2));
      g.fill();
    }
    g.restore();
  }
  function furnitureShadow(g,f,T){
    const x=f.c*T,y=f.r*T,w=f.w*T,h=f.h*T,cx=x+w/2,cy=y+h/2;
    if(f.type==="barrel")contactShadow(g,"ellipse",cx-29,cy-37,58,74);
    else if(f.type==="column")contactShadow(g,"ellipse",cx-39,cy+5,78,46);
    else if(f.type==="crate")contactShadow(g,"rect",x+11,y+14,T-22,T-26,5);
    else if(f.type==="empty_chest")contactShadow(g,"rect",x+10,y+41,T-20,36,5);
    else if(f.type==="chair")contactShadow(g,"rect",cx-24,cy-5,48,46,5);
    else if(f.type==="throne"&&f.facing==="west")contactShadow(g,"rect",x+47,y+35,44,37,4);
    else if(f.type==="hearth"&&f.facing==="west")contactShadow(g,"rect",x+w-80,y+12,76,h-21,4);
    else if(f.type==="meal_table"&&f.facing==="vertical")contactShadow(g,"rect",x+9,y+12,w-18,h-19,6);
    else if(f.type==="throne")contactShadow(g,"rect",cx-71,y+49,142,40,7);
    else if(f.type==="stove")contactShadow(g,"rect",x+10,y+19,w-20,h-21,8);
    else if(f.type==="hearth")contactShadow(g,"rect",x+14,y+45,w-28,h-49,5);
    else if(f.type==="prep_counter"||f.type==="meal_table")contactShadow(g,"rect",x+10,y+17,w-20,h-22,6);
    else if(f.type==="sofa")contactShadow(g,"rect",x+10,y+8,w-20,h-16,13);
    else contactShadow(g,"rect",x+8,y+10,w-16,h-20,9);
  }
  const machineCase={width:122,height:132,depth:43};
  const wallFaceX=.49,wallFaceY=.74;
  const shelfSize={width:144,depth:33,height:140};
  const shelfOrigin=(f,T)=>[(f.c+f.w)*T-89,f.r*T+26];
  // In local cabinet coordinates depth recedes toward the east wall.
  const propPoint=(x,depth,z)=>[x+depth*2.05,-depth*1.84-z];
  const againstWall=(rearU,fullDepth)=>(u,d,z)=>{
    const offset=(rearU-u)*Math.min(d/fullDepth,1);
    return [u+offset,-wallFaceY*offset-d*.30-z];
  };
  function paintProp(g,project=propPoint){
    const face=(points,fill,stroke='#2b2225',width=2)=>poly(g,points.map(p=>project(...p)),fill,stroke,width);
    const solid=(left,right,near,far,bottom,top,colors)=>{
      face([[right,near,bottom],[right,far,bottom],[right,far,top],[right,near,top]],colors[1]);
      face([[left,near,bottom],[right,near,bottom],[right,near,top],[left,near,top]],colors[0]);
      face([[left,near,top],[right,near,top],[right,far,top],[left,far,top]],colors[2]);
    };
    return {face,solid};
  }
  function drawWestWallShelf(g,f,T){
    const damaged=f.hp<f.maxHp*.65;
    const wallX=(f.c+f.w)*T-6;
    // Same grid-aligned 2.5D East-wall projection as the 777 machine (sx = x, sy = y - z):
    // Closed South side panel, rectangular top crown against East wall, and West-facing shelves!
    const yS=f.r*T+84,yN=yS-68;
    const xBack=wallX,xMid=wallX-34,xFront=wallX-72;
    const zFront=22,zTop=56;
    g.save();

    contactShadow(g,'rect',xFront,yN,xBack-xFront,yS-yN,3);

    // West front base plinth (vertical West edge, parallel to tile lines)
    g.fillStyle='#573a30';g.strokeStyle='#2b2225';g.lineWidth=2.2;
    g.fillRect(xFront,yN-zFront,10,yS-yN+zFront);
    g.strokeRect(xFront,yN-zFront,10,yS-yN+zFront);

    // West-facing sloped open bookcase front (facing LEFT / due West -X!)
    poly(g,[
      [xFront,yN-zFront],[xMid,yN-zTop],[xMid,yS-zTop],[xFront,yS-zFront]
    ],'#634131','#2b2225',2.4);
    // Dark recessed interior cavity inside the West-facing front
    poly(g,[
      [xFront+4,yN-zFront+4],[xMid-4,yN-zTop+6],[xMid-4,yS-zTop-6],[xFront+4,yS-zFront-6]
    ],'#221510','#2b2225',1.6);

    // Three North-to-South shelf tiers running vertically along the wall (facing LEFT!)
    const bookColors=['#9e2b42','#557a83','#c98e32','#3f7d58','#7a3e8f','#b84f32'];
    const tierStarts=[0.04,0.36,0.68];
    const dz=zTop-zFront;
    for(let row=0;row<3;row++){
      const tL=tierStarts[row],tR=tL+0.27;
      const sx0=xFront+4+(xMid-xFront-8)*tL,sx1=xFront+4+(xMid-xFront-8)*tR;
      const z0=zFront+dz*tL,z1=zFront+dz*tR;
      // Shelf plank along North-to-South at the West side of this tier
      poly(g,[
        [sx0,yN-z0+4],[sx0+4,yN-z0+2],[sx0+4,yS-z0-6],[sx0,yS-z0-6]
      ],'#a6784b','#2b2225',1.3);
      // Colorful books lined up North-to-South on this shelf, spines facing LEFT (-X)!
      for(let b=0;b<5;b++){
        const by=yN-z0+7+b*11;
        if(by+9>yS-z0-8)break;
        const bh=8+((row+b)%3)*2;
        const bx0=sx0+4,bx1=Math.min(sx1,sx0+4+bh);
        const zb=z0+(z1-z0)*((bx1-sx0)/(sx1-sx0+0.001));
        const col=bookColors[(row*2+b)%bookColors.length];
        poly(g,[
          [bx0,by],[bx1,by-(zb-z0)],[bx1,by-(zb-z0)+9],[bx0,by+9]
        ],col,'#1d1516',1.1);
        // Gold spine band along the West-facing book spine
        poly(g,[
          [bx0+1,by+2],[bx0+3,by+2-(zb-z0)*0.25],[bx0+3,by+7-(zb-z0)*0.25],[bx0+1,by+7]
        ],'#d9b468',null);
      }
    }

    // Pure axis-aligned rectangular oak top crown flush against East wall
    g.fillStyle='#ae8355';g.strokeStyle='#2b2225';g.lineWidth=2.2;
    g.fillRect(xMid,yN-zTop,xBack-xMid,yS-yN);
    g.strokeRect(xMid,yN-zTop,xBack-xMid,yS-yN);
    g.strokeStyle='#d1a975';g.lineWidth=1.5;
    g.strokeRect(xMid+3,yN-zTop+3,xBack-xMid-6,yS-yN-6);

    // Stacked books & glowing wax candle resting neatly on top of the bookcase
    g.fillStyle='#4d7aa8';g.strokeStyle='#23191b';g.lineWidth=1.3;
    g.fillRect(xBack-26,yN-zTop+10,18,16);g.strokeRect(xBack-26,yN-zTop+10,18,16);
    g.fillStyle='#a8324a';
    g.fillRect(xBack-24,yN-zTop+13,14,11);g.strokeRect(xBack-24,yN-zTop+13,14,11);
    g.fillStyle='#f2e7d0';g.fillRect(xBack-18,yS-zTop-22,7,10);g.strokeRect(xBack-18,yS-zTop-22,7,10);
    g.fillStyle='#ffbe55';g.beginPath();g.arc(xBack-14.5,yS-zTop-25,3,0,Math.PI*2);g.fill();

    // Closed South oak side panel flush against East wall & horizontal along the floor tile line
    poly(g,[
      [xFront,yS],[xBack,yS],[xBack,yS-zTop],[xMid,yS-zTop],[xFront,yS-zFront]
    ],'#634131','#2b2225',2.4);
    // Horizontal base plinth across South side
    g.fillStyle='#8c5f3f';g.strokeStyle='#2b2225';g.lineWidth=2;
    g.fillRect(xFront,yS-8,xBack-xFront,9);g.strokeRect(xFront,yS-8,xBack-xFront,9);
    // Recessed carved side molding on South oak panel
    g.fillStyle='#4e3226';g.strokeStyle='#8c5f3f';g.lineWidth=1.5;
    g.fillRect(xMid+4,yS-zTop+8,xBack-xMid-10,zTop-20);
    g.strokeRect(xMid+4,yS-zTop+8,xBack-xMid-10,zTop-20);

    if(damaged){
      // Chipped south molding & two fallen books on the floor West of the bookcase
      g.fillStyle='#352729';
      g.fillRect(xMid+4,yS-zTop,11,7);
      g.fillStyle='#9c5260';g.strokeStyle='#23191b';g.lineWidth=1.4;
      g.fillRect(xFront-15,yS-22,11,13);g.strokeRect(xFront-15,yS-22,11,13);
      g.fillStyle='#64735a';
      g.fillRect(xFront-13,yN+8,10,12);g.strokeRect(xFront-13,yN+8,10,12);
    }
    g.restore();
  }
  function drawShelf(g,f,T){
    if(f.facing==="west"){drawWestWallShelf(g,f,T);return;}
    const damaged=f.hp<f.maxHp*.65;
    g.save();
    g.translate(f.c*T+9,f.r*T+52);
    if(f.w===1)g.scale(.43,1);
    else g.scale(.73,1);
    const {width,depth,height:shelfHeight}=shelfSize;
    const {face,solid}=paintProp(g,propPoint);
    face([[0,-3,-5],[width+5,-3,-5],[width+5,depth,-5],[0,depth,-5]],'rgba(16,12,22,.24)',null);
    const wood=['#9f7349','#51362e','#c49b65'];
    const books=[
      [[19,12,29,'#92604d'],[33,10,31,'#557a83'],[45,14,25,'#725572'],[73,12,30,'#ad783e'],[87,12,26,'#64735a'],[101,14,30,'#8c525b'],[117,11,23,'#557a83']],
      [[20,11,30,'#725572'],[33,12,27,'#aa664c'],[47,12,31,'#64735a'],[83,12,27,'#92604d'],[97,14,31,'#557a83'],[113,11,25,'#ad783e']],
      [[17,11,28,'#557a83'],[30,13,32,'#8c525b'],[45,12,25,'#aa664c'],[64,12,29,'#725572'],[78,11,25,'#ad783e'],[91,12,29,'#64735a'],[115,13,25,'#92604d']]
    ];
    // Back panel, recessed shelves and book spines are separate surfaces.
    face([[0,0,5],[width,0,5],[width,0,shelfHeight-4],[0,0,shelfHeight-4]],'#32252a');
    solid(-3,width+3,-2,depth+2,0,8,wood);
    solid(0,width,depth-5,depth,5,shelfHeight-4,['#36282a','#573a30','#9a724d']);
    for(let row=0;row<3;row++){
      const z=11+row*43;
      solid(4,width-4,3,depth-5,z-6,z,wood);
      for(const [x,width,height,color] of books[row]){
        solid(x,x+width,5,24,z,z+height,[color,'#4c3d36','#ceb993']);
        const band=z+height-5;
        face([[x+2,5,band],[x+width-2,5,band],[x+width-2,5,band+2],[x+2,5,band+2]],'#d0ad73',null);
      }
    }
    // The near molding leaves the openings and spines visible from the room.
    face([[0,0,2],[8,0,2],[8,0,shelfHeight-6],[0,0,shelfHeight-6]],wood[0]);
    solid(width-8,width,0,depth,2,shelfHeight-6,wood);
    solid(-4,width+4,-3,depth+3,shelfHeight-7,shelfHeight,wood);
    face([[2,2,shelfHeight],[width-2,2,shelfHeight],[width-2,depth-2,shelfHeight],[2,depth-2,shelfHeight]],'#ae8355','#d1a975',1.5);
    if(damaged){
      // A splintered stile, chipped crown and two books on the floor.
      face([[width-8,0,82],[width-1,0,70],[width-5,0,62],[width,0,48],[width-8,0,58]],'#352729',null);
      face([[15,-3,shelfHeight],[24,-3,shelfHeight],[19,-3,shelfHeight-4],[14,-3,shelfHeight-5]],'#5e4031',null);
      solid(4,21,-12,-3,0,4,['#773b49','#a88c6f','#9c5260']);
      solid(32,47,-10,-1,0,4,['#455449','#b29f7c','#64735a']);
    }
    g.restore();
  }
  function hitsShelf(f,T,x,y){
    if(f.facing!=="west"||f.hp<=0)return false;
    const wallX=(f.c+f.w)*T-6,yS=f.r*T+84,yN=yS-68,zTop=56;
    return x>=wallX-78&&x<=wallX&&y>=yN-zTop-6&&y<=yS+6;
  }
  function drawWholeFurniture(g,f,T){
    const x=f.c*T,y=f.r*T,w=f.w*T,h=f.h*T,cx=x+w/2,cy=y+h/2;
    const damaged=f.hp<f.maxHp*.65;
    g.save();
    furnitureShadow(g,f,T);
    if(f.type==='stove'){
      // Four-cell masonry range. Replaces the former always-visible kitchen
      // background decal so dismantling clears both art and collision.
      box(g,x+10,y+19,w-20,h-21,damaged?'#555950':'#68746c',8);
      box(g,x+18,y+42,w-36,h-48,damaged?'#62665c':'#858b79',5);
      g.strokeStyle='#b8ad8c';g.lineWidth=5;
      g.beginPath();g.moveTo(x+24,y+27);g.lineTo(x+w-24,y+27);g.stroke();
      for(let k=0;k<7;k++){
        const px=x+46+k*(w-92)/6;
        g.fillStyle='#292c2b';g.beginPath();g.ellipse(px,y+61,16,12,0,0,Math.PI*2);g.fill();
        g.strokeStyle='#b0a78e';g.lineWidth=3;g.stroke();
        g.fillStyle='#15191a';g.beginPath();g.ellipse(px,y+61,7,5,0,0,Math.PI*2);g.fill();
      }
      box(g,x+28,y+75,66,13,'#b6aa88',4);
      if(damaged){
        g.strokeStyle='#332d2c';g.lineWidth=5;g.beginPath();
        g.moveTo(cx-52,y+23);g.lineTo(cx-17,y+47);g.lineTo(cx+8,y+34);g.lineTo(cx+46,y+81);g.stroke();
      }
    }else if(f.type==='hearth'&&f.facing==='west'){
      // Same grid-aligned east-wall projection as drawWestWallShelf.
      // The opening is on the WEST plane; the south side is solid masonry.
      // All floor and mantel edges run along the map axes, not diagonal.
      const xb=x+w-4,xf=xb-76,yn=y+12,ys=y+h-9;
      const project=(u,v,z)=>[u+z*.43,v-z*.76];
      const face=(points,fill,stroke='#38323b',line=2)=>poly(g,points.map(p=>project(...p)),fill,stroke,line);
      const west=(u,z0,z1,v0,v1,color,stroke)=>face([[u,v0,z0],[u,v0,z1],[u,v1,z1],[u,v1,z0]],color,stroke);

      // Chimney is recessed into the back, with the back edge flush with the wall.
      const ch=xb-49,top=103,mantle=52;
      west(ch,mantle,top,yn+8,ys-8,'#56515d');
      poly(g,[project(ch,ys-8,mantle),[xb,ys-8-mantle*.76],[xb,ys-8-top*.76],project(ch,ys-8,top)],'#45434f','#38323b',2);
      // Draw the crest on the same west-facing plane, not on the closed end.
      west(ch-1,65,94,yn+22,ys-22,'#702e43','#d6a64f');
      const vm=(yn+ys)/2;
      face([[ch-2,vm,90],[ch-2,vm+9,80],[ch-2,vm,69],[ch-2,vm-9,80]],'#efbd5f',null);
      // Wide lower hearth: the mouth spans north/south on the left face.
      west(xf,0,mantle,yn,ys,'#706b75');
      poly(g,[[xf,ys],[xb,ys],[xb,ys-mantle*.76],project(xf,ys,mantle)],'#55515c','#38323b',2);
      const p0=project(xf-1,yn+12,3),p1=project(xf-1,yn+12,25),p2=project(xf-1,vm,48),p3=project(xf-1,ys-12,25),p4=project(xf-1,ys-12,3);
      g.beginPath();g.moveTo(...p0);g.lineTo(...p1);g.quadraticCurveTo(...project(xf-1,yn+12,42),...p2);g.quadraticCurveTo(...project(xf-1,ys-12,42),...p3);g.lineTo(...p4);g.closePath();g.fillStyle='#2e2228';g.fill();g.strokeStyle='#8d7770';g.lineWidth=2;g.stroke();
      if(!damaged&&!f.extinguished){
        const flame=(points,color)=>face(points.map(([v,z])=>[xf-2,v,z]),color,null);
        flame([[yn+16,4],[yn+22,24],[vm-8,13],[vm,35],[vm+9,14],[ys-20,25],[ys-16,4]],'#e8813d');
        flame([[vm-13,5],[vm-4,19],[vm+2,11],[vm+9,25],[vm+13,5]],'#ffe08b');
        const [gx,gy]=project(xf-3,vm,14),glow=g.createRadialGradient(gx,gy,2,gx,gy,40);glow.addColorStop(0,'rgba(255,159,61,.23)');glow.addColorStop(1,'rgba(255,159,61,0)');g.fillStyle=glow;g.fillRect(gx-40,gy-40,80,80);
      }else if(!damaged&&f.extinguished){
        face([[vm-14,3],[vm-8,8],[vm+8,7],[vm+14,3]],'#1d191e',null);
      }
      // Horizontal mantel, with its right edge flush to the wall in screen space.
      const ml=xf+mantle*.43-4,my=yn-mantle*.76-3,mh=ys-yn+6;
      box(g,ml,my,xb-ml,mh,'#a4764a',3);g.strokeStyle='#49352b';g.lineWidth=2;g.strokeRect(ml,my,xb-ml,mh);
      box(g,ml,my+mh-5,xb-ml,5,'#694a39',1);
      for(const yy of [my+8,my+mh-10]){box(g,ml+8,yy-12,6,13,'#e5c77f',1);if(!damaged){g.fillStyle='#ffcb68';g.beginPath();g.ellipse(ml+11,yy-15,3,5,0,0,7);g.fill();}}
    }else if(f.type==='meal_table'&&f.facing==='vertical'){
      // Long north-south tabletop, food redrawn upright along its length.
      box(g,x+9,y+19,w-18,h-24,'#594033',6);
      box(g,x+9,y+10,w-18,h-28,'#d8b985',6);
      box(g,x+14,y+14,w-28,h-36,'#eee1c9',5);
      const oval=(px,py,rx,ry,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(px,py,rx,ry,0,0,7);g.fill();};
      const plate=(py)=>{oval(cx,py,25,17,'#8d8170');oval(cx,py-2,22,14,'#f0e4c9');};
      if(!damaged){
        const cake=y+h*.17,roast=y+h*.38,veg=y+h*.60,salad=y+h*.81;
        plate(cake);box(g,cx-19,cake-21,38,23,'#c46f8c',2);box(g,cx-20,cake-22,40,8,'#f4c2cb',2);box(g,cx-19,cake-7,38,4,'#f0b2c3',1);oval(cx,cake-25,5,5,'#a93b58');
        plate(roast);oval(cx,roast-4,17,10,'#a45c34');oval(cx-4,roast-7,12,7,'#c98643');box(g,cx+12,roast-7,12,5,'#e4c494',2);
        plate(veg);for(let j=0;j<8;j++)oval(cx+(j%4-1.5)*9,veg-7+Math.floor(j/4)*8,5,4,j%2?'#e3a242':'#a36b33');
        plate(salad);for(let j=0;j<8;j++)oval(cx+(j%4-1.5)*9,salad-7+Math.floor(j/4)*8,6,4,j%2?'#708f43':'#416d45');for(let j=0;j<3;j++)oval(cx-9+j*9,salad-2,3,3,'#bd5949');
        for(const py of [y+h*.27,y+h*.71]){box(g,cx+18,py-7,10,11,'#bc9353',3);box(g,cx+21,py+4,4,8,'#e0bd75',1);box(g,cx+18,py+11,10,3,'#e0bd75',1);}
      }else poly(g,[[x+12,cy-20],[cx-7,cy-3],[cx+7,cy-12],[x+w-12,cy+20],[cx+5,cy+10],[cx-8,cy+15]],'#523e34',null);
    }else if(f.type==='throne'&&f.facing==='west'){
      // Match the annotated side-view silhouette: low curved back on the
      // right edge of the cushion, never a separate panel rising northward.
      const left=x+47,right=x+91,n=y+35,s=y+72;
      const gold='#d9ac58',ink='#38272c';
      const outline=(fill,stroke,width,points)=>{
        g.beginPath();g.moveTo(...points[0]);
        for(const q of points.slice(1)){if(q.length===4)g.quadraticCurveTo(...q);else g.lineTo(...q);}
        g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
      };
      for(const [lx,ly] of [[left+3,n],[left+3,s-16],[right-8,s-15]]){
        g.fillStyle='#896039';g.strokeStyle=ink;g.lineWidth=1.5;
        g.fillRect(lx,ly,5,16);g.strokeRect(lx,ly,5,16);
      }
      const sy=n-13,ey=s-13,seatRight=right-8;
      g.fillStyle='#896039';g.strokeStyle=ink;g.lineWidth=2;
      g.beginPath();g.roundRect(left,sy+4,seatRight-left,ey-sy+8,4);g.fill();g.stroke();
      g.fillStyle='#9b3c52';g.strokeStyle=ink;g.lineWidth=2;
      g.beginPath();g.roundRect(left+1,sy,seatRight-left-2,ey-sy,5);g.fill();g.stroke();
      box(g,left+3,ey-5,seatRight-left-6,5,'#733047',2);
      g.strokeStyle=gold;g.lineWidth=2;g.beginPath();g.moveTo(left+3,ey+4);g.lineTo(seatRight-2,ey+4);g.stroke();
      // A single upholstered back, following the user's red contour. Its
      // crown is only slightly above the far edge of the seat, and the near
      // end curves down to meet the seat rail. Dark outer side adds thickness.
      outline('#694333',ink,2,[[seatRight-7,ey+5],[right-2,ey-3,right-1,ey-13],[right+1,sy+8,right-1,sy-12],[right-2,sy-19,right-6,sy-18],[right-12,sy-4],[seatRight-3,sy+1],[seatRight-2,ey-7],[seatRight-7,ey+5]]);
      outline('#7a1d32',gold,2,[[seatRight-7,ey+2],[right-6,ey-5,right-5,ey-14],[right-3,sy+4,right-6,sy-13],[right-8,sy-15],[right-14,sy-3],[seatRight-5,sy+2],[seatRight-5,ey-8],[seatRight-7,ey+2]]);
      if(damaged)poly(g,[[right-10,sy+9],[right-7,sy+16],[right-11,sy+24],[right-6,sy+30],[right-12,sy+27]],'#402630',null);
    }else if(f.type==='hearth'){
      // Stone hearth, recognizable red-and-gold crest and candles from the prologue.
      box(g,x+24,y-28,w-48,115,'#4d4b58',4);
      for(let j=0;j<5;j++){
        const yy=y-24+j*20;g.strokeStyle='#353640';g.lineWidth=2;g.beginPath();g.moveTo(x+25,yy);g.lineTo(x+w-25,yy);g.stroke();
      }
      box(g,cx-27,y-28,54,43,'#682c40',2);g.strokeStyle='#d6a64f';g.lineWidth=4;g.strokeRect(cx-27,y-28,54,43);
      poly(g,[[cx,y-19],[cx+11,y-6],[cx,y+8],[cx-11,y-6]],'#efbd5f',null);
      box(g,x+14,y+36,w-28,12,'#775039',3);
      box(g,x+14,y+49,w-28,h-53,'#66636a',4);
      g.beginPath();g.moveTo(cx-37,y+h-9);g.lineTo(cx-37,y+70);g.quadraticCurveTo(cx-37,y+48,cx,y+48);g.quadraticCurveTo(cx+37,y+48,cx+37,y+70);g.lineTo(cx+37,y+h-9);g.closePath();g.fillStyle='#31242a';g.fill();
      if(!damaged&&!f.extinguished){
        const heat=g.createRadialGradient(cx,y+76,3,cx,y+76,55);heat.addColorStop(0,'rgba(255,159,61,.35)');heat.addColorStop(1,'rgba(255,159,61,0)');g.fillStyle=heat;g.fillRect(cx-55,y+21,110,110);
        poly(g,[[cx-27,y+85],[cx-21,y+70],[cx-11,y+77],[cx,y+55],[cx+10,y+76],[cx+19,y+65],[cx+27,y+85]],'#e8813d',null);
        poly(g,[[cx-13,y+85],[cx,y+70],[cx+13,y+85]],'#ffe08b',null);
      }else if(!damaged&&f.extinguished){
        poly(g,[[cx-20,y+85],[cx-12,y+79],[cx,y+81],[cx+14,y+78],[cx+20,y+85]],'#1d191e',null);
      }
      for(const dx of [-w*.32,w*.32]){box(g,cx+dx-3,y+22,6,14,'#e5c77f',1);if(!damaged){g.fillStyle='#ffcb68';g.beginPath();g.ellipse(cx+dx,y+19,3,5,0,0,7);g.fill();}}
    }else if(f.type==='prep_counter'||f.type==='meal_table'){
      const meal=f.type==='meal_table';
      box(g,x+10,y+24,w-20,h-29,'#594033',5);
      box(g,x+10,y+17,w-20,h-36,meal?'#d8b985':'#98734e',6);
      if(meal)box(g,x+16,y+20,w-32,h-42,'#eee1c9',5);
      const oval=(px,py,rx,ry,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(px,py,rx,ry,0,0,7);g.fill();};
      const plate=(px,py)=>{oval(px,py,27,17,'#8d8170');oval(px,py-2,24,14,'#f0e4c9');};
      const py=y+43;
      if(!damaged&&meal){
        const cake=x+w*.19,roast=x+w*.40,veg=x+w*.64,salad=x+w*.84;
        plate(cake,py);box(g,cake-20,py-21,40,23,'#c46f8c',2);box(g,cake-21,py-22,42,8,'#f4c2cb',2);box(g,cake-20,py-7,40,4,'#f0b2c3',1);oval(cake,py-25,5,5,'#a93b58');
        plate(roast,py);oval(roast,py-4,17,10,'#a45c34');oval(roast-4,py-7,12,7,'#c98643');box(g,roast+12,py-7,12,5,'#e4c494',2);
        plate(veg,py);for(let j=0;j<8;j++)oval(veg+(j%4-1.5)*9,py-7+Math.floor(j/4)*8,5,4,j%2?'#e3a242':'#a36b33');
        plate(salad,py);for(let j=0;j<8;j++)oval(salad+(j%4-1.5)*9,py-7+Math.floor(j/4)*8,6,4,j%2?'#708f43':'#416d45');for(let j=0;j<3;j++)oval(salad-9+j*9,py-2,3,3,'#bd5949');
        for(const px of [x+w*.3,x+w*.73]){box(g,px-6,y+29,12,13,'#bc9353',3);box(g,px-2,y+41,4,9,'#e0bd75',1);box(g,px-6,y+49,12,3,'#e0bd75',1);}
      }else if(!damaged){
        box(g,x+28,y+26,67,36,'#c7a16c',4);box(g,x+48,y+30,34,7,'#bfc3c1',2);box(g,x+33,y+30,17,7,'#5d4232',2);
        oval(cx,py,24,16,'#625047');oval(cx,py-2,20,12,'#d3a955');
        const px=x+w-54;oval(px,py,21,15,'#695045');for(let j=0;j<6;j++)oval(px+(j%3-1)*9,py-7+Math.floor(j/3)*10,6,5,j%2?'#88a057':'#b96c42');
      }
      if(damaged){
        // Splintered wood boards & knocked-over plate debris instead of a dark silhouette blob
        g.save();g.translate(cx-8,y+34);g.rotate(-0.18);box(g,-18,-4,36,8,'#7c5b3e',2);g.restore();
        g.save();g.translate(cx+12,y+44);g.rotate(0.24);box(g,-14,-3,28,6,'#b38b5d',2);g.restore();
        g.strokeStyle='rgba(58,40,28,0.55)';g.lineWidth=1.5;
        g.beginPath();g.moveTo(cx-24,y+26);g.lineTo(cx-6,y+39);g.lineTo(cx+8,y+35);g.stroke();
      }
    }else if(f.type==='throne'){
      // A separate south-facing head chair, with the back north of its seat.
      box(g,cx-71,y+49,142,40,'#39313e',7);
      poly(g,[[cx-55,y+50],[cx-62,y-21],[cx-37,y-33],[cx,y-24],[cx+37,y-33],[cx+62,y-21],[cx+55,y+50]],'#382738','#d4b06b',5);
      poly(g,[[cx-43,y+39],[cx-46,y-13],[cx,y-14],[cx+46,y-13],[cx+43,y+39]],'#7a314b','#ab755c',3);
      poly(g,[[cx,y-8],[cx+15,y+8],[cx,y+25],[cx-15,y+8]],'#e0ba6f','#5e3b2d',2);
      box(g,cx-47,y+41,94,31,'#9a4b61',6);
      for(const sign of [-1,1]){box(g,cx+sign*59-10,y+20,20,53,'#c4a06a',5);box(g,cx+sign*59-8,y+17,16,13,'#ead29a',4);box(g,cx+sign*43-6,y+75,12,15,'#b28a54',2);}
      if(damaged){
        // Scuffed cushion, torn fabric & broken armrest trim on the floor
        poly(g,[[cx-34,y+46],[cx-12,y+49],[cx-18,y+62],[cx-38,y+59]],'#5c2739',null);
        g.strokeStyle='rgba(235,210,170,0.45)';g.lineWidth=1.5;
        g.beginPath();g.moveTo(cx-31,y+51);g.lineTo(cx-19,y+57);g.stroke();
        g.save();g.translate(cx+72,y+81);g.rotate(0.22);box(g,-11,-4,22,7,'#c4a06a',2);g.restore();
      }
    }else if(f.type==='chair'){
      // The dining table occupies columns 20–21: backs stay on the outer
      // edge, seats/front legs point inward. Mirror geometry, never tip upright
      // furniture onto its side by rotating its whole elevation.
      const towardTable=f.c<20?1:-1;
      g.save();g.translate(cx,cy);g.scale(towardTable,1);
      if(damaged){
        // Physically broken banquet chair: tilted off a missing front leg, chipped backrest, torn cushion & fallen leg
        g.save();g.translate(22,34);g.rotate(-0.32);box(g,-11,-3,22,6,'#8d6d48',2);g.restore();
        g.save();g.translate(-22,31);g.rotate(0.45);box(g,-7,-2,14,4,'#b69561',1);g.restore();
        g.rotate(0.13);
        for(const [lx,ly]of [[-19,25],[-19,-5],[23,-5]]){
          box(g,lx-3,ly,7,16,'#7a5e3d',2);
        }
        // Crooked seat frame & sagging/scuffed velvet cushion
        poly(g,[[-19,-11],[23,-9],[28,22],[-16,25]],'#a88756','#634632',2);
        poly(g,[[-13,-7],[19,-5],[22,17],[-11,19]],'#7d4255','#a36b6c',1.8);
        // Subtle fabric rip exposing pale cushion batting
        poly(g,[[-2,1],[11,3],[8,9],[-5,6]],'#ccb89a','#5c2f3e',1.2);
        // Chipped/snapped backrest (upper outer corner missing with lighter wood fracture)
        poly(g,[[-29,-27],[-21,-31],[-16,-25],[-15,24],[-29,18]],'#a88756','#634632',2);
        poly(g,[[-26,-23],[-20,-21],[-19,15],[-26,11]],'#663042',null);
        poly(g,[[-29,-27],[-21,-31],[-16,-25],[-22,-22]],'#d8bc8a',null);
        // One intact armrest, one snapped short & angled
        g.strokeStyle='#c7a772';g.lineWidth=4;g.lineCap='round';
        g.beginPath();g.moveTo(-24,-18);g.lineTo(4,-14);g.moveTo(-22,17);g.lineTo(20,21);g.stroke();
      }else{
        for(const [lx,ly]of [[-19,25],[23,25],[-19,-5],[23,-5]]){
          box(g,lx-3,ly,7,16,'#806341',2);
        }
        poly(g,[[-19,-11],[23,-10],[30,22],[-16,26]],'#b69561','#694b37',2);
        poly(g,[[-13,-7],[19,-6],[24,17],[-11,20]],'#945065','#b77979',2);
        // Tall back is outside the seat, with a vertical carved frame.
        poly(g,[[-29,-36],[-16,-30],[-15,24],[-29,18]],'#b69561','#6b5038',2);
        poly(g,[[-26,-29],[-20,-26],[-19,15],[-26,11]],'#73374b',null);
        g.strokeStyle='#d4b47c';g.lineWidth=4;g.beginPath();g.moveTo(-24,-19);g.lineTo(17,-16);g.moveTo(-22,17);g.lineTo(22,20);g.stroke();
      }
      g.restore();
    }else if(f.type==='column'){
      g.fillStyle='#b9ac92';g.beginPath();g.ellipse(cx,cy+28,39,23,0,0,7);g.fill();
      if(damaged){
        // Snapped stone shaft with fractured limestone cross-section and fallen stone rubble (no intact capital or X-symbol)
        const baseY=cy+27;
        // Fallen rubble chunks beside base
        g.fillStyle='rgba(20,14,12,0.28)';
        g.beginPath();g.ellipse(cx+26,baseY+7,12,6,0.2,0,7);g.ellipse(cx-26,baseY+5,9,5,-0.25,0,7);g.fill();
        poly(g,[[cx+16,baseY+5],[cx+25,baseY-2],[cx+36,baseY+3],[cx+32,baseY+11],[cx+19,baseY+10]],'#b0a089','#6e6253',1.5);
        poly(g,[[cx-34,baseY+4],[cx-25,baseY-1],[cx-18,baseY+4],[cx-23,baseY+9]],'#9c8e78','#63584b',1.4);
        // Broken fluted shaft with jagged top edge
        poly(g,[
          [cx-23,baseY],[cx-23,cy-4],[cx-11,cy-11],[cx-1,cy-3],[cx+11,cy-13],[cx+23,cy-6],[cx+23,baseY]
        ],'#9e927f','#695f52',2);
        // Uneven fluting stopping at the break
        g.strokeStyle='#cfc1a6';g.lineWidth=3.5;
        g.beginPath();
        g.moveTo(cx-13,cy-6);g.lineTo(cx-13,cy+21);
        g.moveTo(cx,cy);g.lineTo(cx,cy+21);
        g.moveTo(cx+13,cy-8);g.lineTo(cx+13,cy+21);
        g.stroke();
        // Exposed pale fractured stone top face
        poly(g,[
          [cx-22,cy-4],[cx-11,cy-11],[cx-1,cy-3],[cx+11,cy-13],[cx+22,cy-6],[cx+12,cy-2],[cx-1,cy+2],[cx-13,cy-2]
        ],'#d8ccb4','#8c7f6c',1.4);
        // Fine natural hairline crack down shaft
        g.strokeStyle='rgba(62,52,44,0.55)';g.lineWidth=1.4;
        g.beginPath();g.moveTo(cx-1,cy+2);g.lineTo(cx-4,cy+11);g.lineTo(cx-2,cy+19);g.stroke();
      }else{
        const top=y+8;
        box(g,cx-23,top,46,cy+27-top,'#b3a78f',3);
        g.strokeStyle='#e3d5b8';g.lineWidth=4;for(const dx of [-13,0,13]){g.beginPath();g.moveTo(cx+dx,top+4);g.lineTo(cx+dx,cy+20);g.stroke();}
        box(g,cx-33,top-7,66,11,'#e1c897',2);
      }
    }else if(f.type==='crate'){
      box(g,x+11,y+14,T-22,T-26,'#78583c',5);g.strokeStyle='#c5a475';g.lineWidth=6;g.strokeRect(x+17,y+20,T-34,T-38);
      if(damaged){
        // Broken diagonal slat & loose plank beside crate
        g.beginPath();g.moveTo(x+20,y+23);g.lineTo(x+T-20,y+T-22);g.moveTo(x+T-20,y+23);g.lineTo(cx+4,cy-4);g.stroke();
        poly(g,[[cx-12,cy+2],[cx+2,cy-6],[cx+14,cy+10],[cx-4,cy+16]],'#3d2b20','#5e4330',1.4);
        g.save();g.translate(cx+18,y+T-8);g.rotate(0.28);box(g,-13,-3,26,6,'#b99567',1.5);g.restore();
      }else{
        g.beginPath();g.moveTo(x+20,y+23);g.lineTo(x+T-20,y+T-22);g.moveTo(x+T-20,y+23);g.lineTo(x+20,y+T-22);g.stroke();
      }
    }else if(f.type==='barrel'){
      if(damaged){
        // Tilted cracked barrel with sprung iron hoop & spilled planks
        g.save();g.translate(cx,cy+2);g.rotate(0.16);
        g.fillStyle='#785b3d';g.beginPath();g.ellipse(0,0,28,35,0,0,7);g.fill();
        g.strokeStyle='#a59e85';g.lineWidth=4.5;
        g.beginPath();g.ellipse(0,18,25,8,0,0,7);g.stroke();
        g.beginPath();g.ellipse(3,-17,26,8,0.12,0,7);g.stroke();
        g.fillStyle='#5c432d';g.beginPath();g.ellipse(0,-27,22,7,0,0,7);g.fill();
        g.strokeStyle='rgba(46,32,22,0.65)';g.lineWidth=1.8;
        g.beginPath();g.moveTo(4,-24);g.lineTo(7,-4);g.lineTo(3,16);g.stroke();
        g.restore();
      }else{
        g.fillStyle='#816343';g.beginPath();g.ellipse(cx,cy,29,37,0,0,7);g.fill();g.strokeStyle='#b3ac91';g.lineWidth=5;
        for(const dy of [-19,19]){g.beginPath();g.ellipse(cx,cy+dy,26,8,0,0,7);g.stroke();}g.fillStyle='#a38459';g.beginPath();g.ellipse(cx,cy-29,23,8,0,0,7);g.fill();
      }
    }else if(f.type==='empty_chest'){
      g.save();g.translate(cx,cy);drawChestSprite(g,true,damaged);g.restore();
    }else if(f.type==='table'){
      box(g,x+8,y+10,w-16,h-20,'#956d43',12);g.strokeStyle='#c5a16b';g.lineWidth=5;g.strokeRect(x+16,y+18,w-32,h-36);
      for(let n=1;n<4;n++){g.strokeStyle='#6b4b30';g.lineWidth=2;g.beginPath();g.moveTo(x+w*n/4,y+24);g.lineTo(x+w*n/4,y+h-24);g.stroke();}
      box(g,cx-24,y+32,48,h-64,'#d9c5a1',3);
    }else if(f.type==='sofa'){
      box(g,x+10,y+8,w-20,h-16,'#b49a68',13);box(g,x+22,y+13,w-44,25,'#733147',9);
      for(let k=0;k<3;k++)box(g,x+28+k*(w-56)/3,y+42,(w-65)/3,h-53,'#94495c',8);
      for(const dx of [16,w-34])box(g,x+dx,y+20,20,h-28,'#be9d65',7);
    }
    g.restore();
  }
  function drawFurniture(g,f,T){
    const x=f.c*T,y=f.r*T,w=f.w*T,h=f.h*T;g.save();
    if(f.removed){g.restore();return;}
    if(f.charred)g.filter='saturate(.58) brightness(.68)';
    if(f.hp<=0){
      const cx=x+w*.5,cy=y+h*.5,stone=f.type==='column';
      g.globalAlpha=.85;
      for(const [dx,dy,a,len] of [[-12,-5,-.4,24],[9,7,.6,19],[-3,14,-.8,12]]){
        g.save();g.translate(cx+dx,cy+dy);g.rotate(a);
        poly(g,[[-len/2,-4],[len/2-4,-5],[len/2,2],[-len/2+3,5]],stone?'#b3a18a':'#a17b53','#544133',1.5);
        g.restore();
      }
      g.restore();return;
    }
    if(f.type==='workshop_cabinet'||f.type==='workshop_shelf'){drawWorkshopFurniture(g,f,T);g.restore();return;}
    if(f.type==='shelf'){drawShelf(g,f,T);g.restore();return;}
    if(!['sofa','table'].includes(f.type)||f.hp>=f.maxHp*.65){drawWholeFurniture(g,f,T);g.restore();return;}
    furnitureShadow(g,f,T);
    if(f.type==='sofa'){
      // Tipped back, exposed carved frame, separate crushed cushions and torn fill.
      poly(g,[[x+15,y+48],[x+w-20,y+35],[x+w-32,y+h-7],[x+31,y+h+1]],'#52333b','#bd9561',5);
      box(g,x+22,y+25,w-44,31,'#b59a68',13);box(g,x+30,y+14,w-60,35,'#672a40',12);
      g.strokeStyle='#d9af6b';g.lineWidth=3;g.beginPath();g.moveTo(x+45,y+29);g.bezierCurveTo(x+w*.3,y-2,x+w*.6,y+37,x+w-45,y+25);g.stroke();
      for(let k=0;k<3;k++){
        const cx=x+70+k*(w-140)/2;g.save();g.translate(cx,y+59+(k%2)*8);g.rotate((k-1)*.08);
        box(g,-48,-18,96,44,'#4a2635',10);box(g,-46,-22,92,39,k===1?'#9b4b5b':'#80364d',10);
        g.strokeStyle='#b87470';g.lineWidth=2;g.strokeRect(-37,-15,74,24);
        for(const dx of [-19,16]){g.fillStyle='#d3a16c';g.beginPath();g.arc(dx,-2,2.6,0,7);g.fill();}g.restore();
      }
      for(const [px,flip]of [[x+16,1],[x+w-17,-1]]){
        g.save();g.translate(px,y+40);g.scale(flip,1);g.fillStyle='#b99a68';g.beginPath();g.ellipse(0,0,20,31,-.18,0,7);g.fill();g.fillStyle='#7b3248';g.beginPath();g.ellipse(0,-5,14,24,-.18,0,7);g.fill();g.strokeStyle='#e3bc7c';g.lineWidth=3;g.beginPath();g.arc(0,-13,9,0,5);g.stroke();g.restore();
      }
      poly(g,[[x+w*.67,y+37],[x+w*.74,y+42],[x+w*.7,y+58],[x+w*.77,y+72],[x+w*.67,y+65]],'#2a1923',null);
      for(let k=0;k<7;k++){g.fillStyle='#d4bca1';g.beginPath();g.ellipse(x+w*.71+(k%3)*8,y+50+Math.floor(k/3)*9,7,4,k,0,7);g.fill();}
      poly(g,[[x+49,y+h-7],[x+64,y+h-6],[x+58,y+h+19],[x+41,y+h+13]],'#b8955d');
      poly(g,[[x+w-63,y+h-9],[x+w-46,y+h-6],[x+w-35,y+h+9],[x+w-58,y+h+4]],'#b8955d');
      poly(g,[[x+w-46,y+h+11],[x+w-17,y+h+17],[x+w-18,y+h+24],[x+w-48,y+h+18]],'#b8955d');
    }else if(f.type==='table'){
      const left=x+10,right=x+w-10,split=y+h*.47;
      for(const [py,angle]of [[y+73,.16],[y+h-78,-.21]]){
        g.save();g.translate(x+w/2,py);g.rotate(angle);box(g,-w*.35,-19,w*.7,36,'#64492e',8);g.strokeStyle='#bc9560';g.lineWidth=7;g.beginPath();g.moveTo(-w*.32,-9);g.bezierCurveTo(-w*.15,-48,w*.15,39,w*.32,3);g.stroke();g.restore();
      }
      poly(g,[[left,y+17],[right-6,y+10],[right,split-18],[x+w*.79,split-29],[x+w*.63,split+6],[x+w*.48,split-16],[x+w*.26,split+15],[left+2,split-4]],'#93633d','#38271f',5);
      poly(g,[[left+5,split+58],[x+w*.24,split+34],[x+w*.39,split+71],[x+w*.58,split+42],[x+w*.77,split+63],[right-2,split+35],[right-8,y+h-18],[left+11,y+h-9]],'#7c5035','#34251f',5);
      for(let k=1;k<4;k++){
        const px=left+k*(w-20)/4;g.strokeStyle=k%2?'#c39259':'#4d3328';g.lineWidth=2;
        g.beginPath();g.moveTo(px,y+24);g.bezierCurveTo(px-10,y+90,px+12,y+135,px-3,split-20);g.moveTo(px+4,split+78);g.bezierCurveTo(px-5,y+h-140,px+10,y+h-70,px,y+h-23);g.stroke();
      }
      g.strokeStyle='#b98a53';g.lineWidth=4;g.beginPath();g.moveTo(left+9,y+30);g.lineTo(right-17,y+24);g.moveTo(left+19,y+h-28);g.lineTo(right-18,y+h-33);g.stroke();
      for(let k=0;k<8;k++)poly(g,[[x+24+k*18,split+18+(k%2)*8],[x+35+k*18,split+3],[x+42+k*18,split+46],[x+31+k*18,split+41]],k%2?'#c09059':'#704a30');
      g.fillStyle='#c8b59b';g.beginPath();g.ellipse(x+43,y+94,22,15,.3,0,5.2);g.fill();
      poly(g,[[x+61,y+108],[x+78,y+102],[x+87,y+118],[x+67,y+124]],'#d1bfa4');
      box(g,x+w-59,y+h-110,28,39,'#8a4b48',5);g.strokeStyle='#d1a263';g.lineWidth=3;g.strokeRect(x+w-56,y+h-106,22,31);
    }
    g.restore();
  }
  function machineLeverAnchor(map){
    const {x,y}=map.machineWorld,{width,height}=machineCase;
    const right=-51+width*.78;
    return {x:x+right*wallFaceX+15,y:y+28+right*wallFaceY-9-height*.37};
  }
  function drawMachineLever(g,map,pull){
    const {x,y}=machineLeverAnchor(map);
    const angle=.39+Math.max(0,Math.min(1,pull))*1.94;
    const endX=x-31*Math.sin(angle),endY=y-31*Math.cos(angle);
    g.save();g.lineCap='round';
    box(g,x-4,y-9,12,17,'#4c2d1f',4);
    const pivot=g.createLinearGradient(x-7,y-6,x+6,y+7);
    pivot.addColorStop(0,'#ffe3a6');pivot.addColorStop(.5,'#bb8445');pivot.addColorStop(1,'#573725');
    g.fillStyle=pivot;g.strokeStyle='#2b2024';g.lineWidth=2;
    g.beginPath();g.ellipse(x,y,7,8,-.35,0,Math.PI*2);g.fill();g.stroke();
    g.beginPath();g.moveTo(x,y);g.lineTo(endX,endY);
    g.strokeStyle='#30232a';g.lineWidth=9;g.stroke();
    g.strokeStyle='#959ba8';g.lineWidth=5;g.stroke();
    g.beginPath();g.moveTo(x-1.4,y-1);g.lineTo(endX-1.4,endY-1);
    g.strokeStyle='#eee2c8';g.lineWidth=1.7;g.stroke();
    const knob=g.createRadialGradient(endX-3,endY-4,1,endX,endY,10);
    knob.addColorStop(0,pull>.1?'#fff0a1':'#ffc0aa');
    knob.addColorStop(.45,pull>.1?'#db9a3f':'#d44a4e');
    knob.addColorStop(1,pull>.1?'#7a4622':'#6b2234');
    g.fillStyle=knob;g.strokeStyle='#2b2024';g.lineWidth=2;
    g.beginPath();g.arc(endX,endY,9,0,Math.PI*2);g.fill();g.stroke();
    g.restore();
  }
  function drawWestWallMachine(g,state){
    const {y}=state.map.machineWorld,job=state.homeSpinJob;
    const pull=job&&job.phase==='operating'?Math.sin(job.elapsed/.75*Math.PI):0;
    const spinning=Boolean(job&&job.phase==='spinning');
    const shake=spinning?Math.sin(state.time*48)*1.4:0;
    const bedroom=state.map.homeRooms.find(room=>room.id==='bedroom');
    const wallX=(bedroom.c+bedroom.w)*state.map.tileSize-6;
    // Pure grid-aligned 2.5D projection (sx = x, sy = y - z):
    // North & South floor edges are horizontal, East back is vertical against wallX!
    const yS=y+32,yN=yS-50;
    const xBack=wallX,xMid=wallX-40,xFront=wallX-82;
    const zConsoleBot=26,zConsoleTop=54,zHood=68;

    g.save();
    g.translate(0,shake);

    contactShadow(g,'rect',xFront,yN,xBack-xFront,yS-yN,3);

    // Brass power conduit pipe anchored horizontally into the East wall
    g.strokeStyle='#333845';g.lineWidth=8;g.lineCap='round';
    g.beginPath();g.moveTo(xBack,yN-42);g.lineTo(xBack-12,yN-42);g.lineTo(xBack-12,yN-26);g.stroke();
    g.strokeStyle='#b67f3f';g.lineWidth=3.2;g.stroke();

    // West-facing front base & coin return tray (vertical West edge, parallel to tile lines!)
    g.fillStyle='#292932';g.strokeStyle='#1b151a';g.lineWidth=2.2;
    g.fillRect(xFront,yN-zConsoleBot,12,yS-yN+zConsoleBot);
    g.strokeRect(xFront,yN-zConsoleBot,12,yS-yN+zConsoleBot);
    g.fillStyle='#9d8058';g.strokeStyle='#24181e';g.lineWidth=1.8;
    g.fillRect(xFront-7,yN-14,8,yS-yN+8);g.strokeRect(xFront-7,yN-14,8,yS-yN+8);

    // Slanted West-facing reel console (parallel top/bottom edges & vertical West/East edges!)
    poly(g,[
      [xFront,yN-zConsoleBot],[xMid,yN-zConsoleTop],[xMid,yS-zConsoleTop],[xFront,yS-zConsoleBot]
    ],'#5e1f2d','#d2a45c',2.4);
    poly(g,[
      [xFront+5,yN-zConsoleBot-2],[xMid-5,yN-zConsoleTop+2],[xMid-5,yS-zConsoleTop-2],[xFront+5,yS-zConsoleBot-6]
    ],'#1f1620','#d2a45c',1.6);

    // Three upright 777 reel windows cleanly aligned along the West-facing console
    for(let i=0;i<3;i++){
      const t0=(i+.08)/3,t1=(i+.92)/3;
      const rx0=xFront+8,rx1=xMid-8;
      const yTop=yN-zConsoleBot-2,ySpan=yS-yN-4;
      const ry0=yTop+ySpan*t0,ry1=yTop+ySpan*t1;
      const dz=zConsoleTop-zConsoleBot-4;
      const pTL=[rx0,ry0],pTR=[rx1,ry0-dz],pBR=[rx1,ry1-dz],pBL=[rx0,ry1];
      const drumGrad=g.createLinearGradient(rx0,0,rx1,0);
      drumGrad.addColorStop(0,'#dfd1b8');
      drumGrad.addColorStop(.5,'#f8f1e1');
      drumGrad.addColorStop(1,'#dfd1b8');
      poly(g,[pBL,pTL,pTR,pBR],drumGrad,'#24181e',1.4);
      g.save();
      g.beginPath();g.moveTo(...pBL);g.lineTo(...pTL);g.lineTo(...pTR);g.lineTo(...pBR);g.closePath();g.clip();
      const uTop=.78,uBot=.22;
      const tTL=[rx0+(rx1-rx0)*uTop,ry0-dz*uTop];
      const tTR=[rx0+(rx1-rx0)*uTop,ry1-dz*uTop];
      const tBL=[rx0+(rx1-rx0)*uBot,ry0-dz*uBot];
      g.transform((tTR[0]-tTL[0])/10,(tTR[1]-tTL[1])/10,(tBL[0]-tTL[0])/14,(tBL[1]-tTL[1])/14,tTL[0],tTL[1]);
      if(spinning){
        const sh=((state.time*26+i*5)%14);
        g.fillStyle='#b83b48';g.fillRect(1,sh-4,8,3.5);g.fillRect(1,sh-18,8,3.5);
        g.fillStyle='#2e5e8a';g.fillRect(1,sh+3,8,3.5);g.fillRect(1,sh-11,8,3.5);
      }else{
        g.font='bold 12px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
        g.fillStyle='#6b1622';g.fillText((globalThis.GameI18n?.text || (text=>text))('7'),5.4,7.9);
        g.fillStyle='#c43242';g.fillText((globalThis.GameI18n?.text || (text=>text))('7'),5,7.4);
      }
      g.restore();
    }

    // Pure axis-aligned rectangular top hood flush against East wall
    g.fillStyle='#815041';g.strokeStyle='#d2a45c';g.lineWidth=2.2;
    g.fillRect(xMid,yN-zHood,xBack-xMid,yS-yN);
    g.strokeRect(xMid,yN-zHood,xBack-xMid,yS-yN);
    g.strokeStyle='#24151a';g.lineWidth=1.5;
    g.strokeRect(xMid+3,yN-zHood+3,xBack-xMid-6,yS-yN-6);

    // Glowing Geothermal Mana-Core Dome centered on the rectangular top hood
    const domeX=(xMid+xBack)*.5,domeY=(yN+yS)*.5-zHood+2;
    const coreGlow=Math.min(1,.65+Math.sin(state.time*7)*.25+((pull>0||state.homeMachinePulse>0)?.35:0));
    const dg=g.createRadialGradient(domeX,domeY-2,2,domeX,domeY-2,22);
    dg.addColorStop(0,`rgba(255,224,120,${coreGlow})`);
    dg.addColorStop(.55,`rgba(110,210,255,${coreGlow*.85})`);
    dg.addColorStop(1,'rgba(110,140,255,0)');
    g.fillStyle=dg;g.beginPath();g.arc(domeX,domeY-2,22,0,Math.PI*2);g.fill();
    g.fillStyle='#c89b54';g.strokeStyle='#24151a';g.lineWidth=2;
    g.beginPath();g.arc(domeX,domeY+1,12,0,Math.PI*2);g.fill();g.stroke();
    g.fillStyle='#3d2820';
    g.beginPath();g.arc(domeX,domeY+1,9.5,0,Math.PI*2);g.fill();
    const glass=g.createRadialGradient(domeX-3,domeY-4,1,domeX,domeY-1,9);
    glass.addColorStop(0,'#f4ffff');
    glass.addColorStop(.45,pull>.1?'#ffe088':'#7de0ff');
    glass.addColorStop(.8,'#326c96');
    glass.addColorStop(1,'#1a3048');
    g.fillStyle=glass;g.strokeStyle='#24151a';g.lineWidth=1.6;
    g.beginPath();g.arc(domeX,domeY-1,9,0,Math.PI*2);g.fill();g.stroke();
    g.fillStyle='rgba(255,255,255,.85)';
    g.beginPath();g.ellipse(domeX-3,domeY-4.2,2.4,1.5,-.45,0,Math.PI*2);g.fill();

    // South side panel flush vertical against East wall & horizontal along the floor tile line!
    poly(g,[
      [xFront,yS],[xBack,yS],[xBack,yS-zHood],[xMid,yS-zHood],[xMid,yS-zConsoleTop],[xFront,yS-zConsoleBot]
    ],'#421d26','#24151a',2.5);
    // Horizontal iron base plinth along South & West
    g.fillStyle='#3e3941';g.strokeStyle='#1b151a';g.lineWidth=2;
    g.fillRect(xFront,yS-9,xBack-xFront,10);g.strokeRect(xFront,yS-9,xBack-xFront,10);
    // Brass inspection plate & vents on South side panel
    g.fillStyle='#351922';g.strokeStyle='#a67a4b';g.lineWidth=1.6;
    g.fillRect(xMid+4,yS-52,xBack-xMid-12,38);g.strokeRect(xMid+4,yS-52,xBack-xMid-12,38);
    g.strokeStyle='#a67a4b';g.lineWidth=1.4;
    for(let vy=yS-44;vy<=yS-22;vy+=7){
      g.beginPath();g.moveTo(xMid+10,vy);g.lineTo(xBack-14,vy);g.stroke();
    }

    // Upright Slot Machine Pull Lever mounted cleanly on the South side bracket
    const pivX=xBack-18,pivY=yS-20;
    const angle=-.18+Math.max(0,Math.min(1,pull))*1.85;
    const armLen=38;
    const endX=pivX-armLen*Math.sin(angle),endY=pivY-armLen*Math.cos(angle);
    g.lineCap='round';
    box(g,pivX-5,pivY-6,10,12,'#4c2d1f',3);
    g.fillStyle='#d2a45c';g.strokeStyle='#24151a';g.lineWidth=1.8;
    g.beginPath();g.arc(pivX,pivY,6,0,Math.PI*2);g.fill();g.stroke();
    g.strokeStyle='#30232a';g.lineWidth=7.5;g.beginPath();g.moveTo(pivX,pivY);g.lineTo(endX,endY);g.stroke();
    g.strokeStyle='#a8aebc';g.lineWidth=4;g.stroke();
    const knob=g.createRadialGradient(endX-2,endY-3,1,endX,endY,8.5);
    knob.addColorStop(0,pull>.1?'#fff0a1':'#ffc0aa');
    knob.addColorStop(.45,pull>.1?'#db9a3f':'#d44a4e');
    knob.addColorStop(1,pull>.1?'#7a4622':'#6b2234');
    g.fillStyle=knob;g.strokeStyle='#24151a';g.lineWidth=2;
    g.beginPath();g.arc(endX,endY,8,0,Math.PI*2);g.fill();g.stroke();
    g.restore();
  }

  function drawMachineCondition(g,state){
    const hp=state.machineHp??120,max=state.machineMaxHp??120;
    const flashing=(state.machineHitFlash||0)>0;
    if(hp>=max&&!flashing)return;
    const map=state.map,room=map.homeRooms.find(r=>r.id==="bedroom");
    const cx=map.bedroomLayoutRevision>=5&&room?
      (room.c+room.w)*map.tileSize-50:map.machineWorld.x;
    const cy=map.machineWorld.y-28;
    g.save();
    if(flashing){
      const alpha=Math.min(.8,state.machineHitFlash/.65);
      g.strokeStyle=`rgba(255,96,70,${alpha})`;
      g.lineWidth=5;
      g.beginPath();g.ellipse(cx,cy,67,79,0,0,Math.PI*2);g.stroke();
    }
    if(hp<max){
      const broken=hp/max<.35;
      g.strokeStyle=broken?"#f0a098":"#cfad80";
      g.lineWidth=2.7;g.beginPath();
      g.moveTo(cx-26,cy-48);g.lineTo(cx-8,cy-24);g.lineTo(cx-17,cy-10);
      g.lineTo(cx+1,cy+5);g.moveTo(cx+22,cy-36);g.lineTo(cx+8,cy-16);
      g.stroke();
      const bx=cx-48,by=cy-86;
      g.fillStyle="#202231";g.fillRect(bx,by,96,9);
      g.fillStyle=broken?"#ff716c":"#ebbf71";
      g.fillRect(bx+2,by+2,92*Math.max(0,hp/max),5);
      g.strokeStyle="#d0ac8a";g.lineWidth=1.5;g.strokeRect(bx,by,96,9);
      if(broken){g.fillStyle="#ffe1bd";g.font="bold 12px sans-serif";g.textAlign="center";g.fillText((globalThis.GameI18n?.text || (text=>text))("摇奖机受损"),cx,by-9);}
    }
    g.restore();
  }
  function drawMachine(g,state){
    if(state.machineStolen)return;
    const haul=window.MachineHaul?.pose(state);
    if(haul){drawHauledMachine(g,state,haul);return;}
    const carrier=state.machineCarrierId&&state.heroes.find(h=>h.id===state.machineCarrierId);
    const helper=state.machineHelperId&&state.heroes.find(h=>h.id===state.machineHelperId);
    const displaced=carrier&&helper?{x:(carrier.x+helper.x)/2,y:(carrier.y+helper.y)/2}:carrier||state.machineDropped;
    if(displaced||state.map.machineRelocated){
      const p=displaced||state.map.machineWorld,job=state.homeSpinJob;
      const pull=job?.phase==="operating"?Math.sin(job.elapsed/.75*Math.PI):0;
      window.DungeonSprites.drawAlchemySlotMachine(g,p.x-36,p.y-(carrier?88:80),72,80,{t:state.time,pullAmt:pull});
      const hp=state.machineHp??120,max=state.machineMaxHp??120;
      if(hp<max){g.fillStyle="#202231";g.fillRect(p.x-32,p.y-92,64,6);g.fillStyle="#ebbf71";g.fillRect(p.x-32,p.y-92,64*hp/max,6);}
      return;
    }
    if(state.machineCarrierId)return;
    if(state.map.bedroomLayoutRevision>=5){drawWestWallMachine(g,state);drawMachineCondition(g,state);return;}
    const {x,y}=state.map.machineWorld,job=state.homeSpinJob,pull=job&&job.phase==='operating'?Math.sin(job.elapsed/.75*Math.PI):0;
    const {width,height,depth}=machineCase;
    g.save();g.translate(x,y+28);
    const alongWall=state.map.bedroomLayoutRevision>=2;
    const flush=state.map.bedroomLayoutRevision>=4;
    const bedroom=state.map.homeRooms.find(room=>room.id==='bedroom');
    const wallX=(bedroom.c+bedroom.w)*state.map.tileSize-2;
    const projection=flush?againstWall((wallX-x)/wallFaceX,depth):propPoint;
    const {face,solid}=paintProp(g,projection);
    if(alongWall)g.transform(wallFaceX,wallFaceY,0,1,0,0);
    if(alongWall)face([[-55,-3,-5],[51,-3,-5],[51,depth,-5],[-55,depth,-5]],'rgba(16,12,22,.24)',null);
    else contactShadow(g,'rect',-55,-33,112,42,5);
    g.strokeStyle='#333845';g.lineWidth=10;g.beginPath();g.moveTo(78,-38);g.lineTo(68,-25);g.lineTo(53,-25);g.lineTo(41,-14);g.stroke();g.strokeStyle='#b67f3f';g.lineWidth=4;g.stroke();
    solid(-55,46,-3,depth,0,9,['#3e3941','#292932','#9d8058']);
    const caseBack=flush?[-51,-51+width*.78].map(u=>{
      const [rear,v]=projection(u,depth,0);
      return [rear-u,v];
    }):undefined;
    window.DungeonSprites.drawAlchemySlotMachine(g,-51,-9-height*.98,width,height,{
      t:state.time,pullAmt:pull,caseOffset:alongWall?propPoint(0,depth,0):[depth*.46,-depth*.76],caseBack,hideLever:flush,
      coreBoost:(pull>0||state.homeMachinePulse>0) ? .35 : 0
    });
    g.restore();
    if(flush)drawMachineLever(g,state.map,pull);
    drawMachineCondition(g,state);
  }
  function drawPortableMachine(g,state,p){
    // The same stepped cabinet as the installed west-wall machine. Rotate
    // its volume in world space so falling reveals real side/base planes.
    const profile=[[-30,0],[30,0],[30,66],[-4,66],[-4,52],[-30,24]];
    let pitch=p.angle,roll=0;
    if(p.angle<0){
      const t=Math.min(1,Math.abs(p.angle)/1.48);
      roll=-1.22*t;
      pitch=-.24*t;
    }
    const cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch),scale=.68;
    const turn=([x,y,z])=>{
      const y1=y*cr-(z-33)*sr,z1=y*sr+(z-33)*cr;
      return [x*cp+z1*sp,y1,-x*sp+z1*cp];
    };
    const floor=Math.min(...profile.map(([x,z])=>turn([x,0,z])[2]));
    const lift=(p.offset+27)*.44;
    const project=v=>{const [x,y,z]=turn(v);return [p.x+(x+y*.36)*scale,p.y+lift+(y*.52-(z-floor))*scale];};
    const face=(points,color,detail)=>({points,color,detail});
    const faces=[];
    for(const side of [-1,1]){
      let points=profile.map(([x,z])=>[x,side*22,z]);if(side===1)points.reverse();
      faces.push(face(points,side===1?'#421d26':'#542732',side===1?'vents':null));
    }
    for(let i=0;i<profile.length;i++){
      const a=profile[i],b=profile[(i+1)%profile.length];
      faces.push(face([[a[0],22,a[1]],[b[0],22,b[1]],[b[0],-22,b[1]],[a[0],-22,a[1]]],
        ['#302c34','#542732','#815041','#6b2c39','#672839','#39232b'][i],i===4?'reels':i===2?'top':null));
    }
    const line=(a,b,color,width=1.5)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...project(a));g.lineTo(...project(b));g.stroke();};
    const plane=(points,color,edge='#24151a',width=1.8)=>poly(g,points.map(project),color,edge,width);
    for(const f of faces){
      // Newell's normal also handles the concave stepped side profile.
      const vertices=f.points.map(turn),normal=[0,0,0];
      vertices.forEach((a,i)=>{const b=vertices[(i+1)%vertices.length];
        normal[0]+=(a[1]-b[1])*(a[2]+b[2]);normal[1]+=(a[2]-b[2])*(a[0]+b[0]);normal[2]+=(a[0]-b[0])*(a[1]+b[1]);});
      f.visible=normal[0]*-.36+normal[1]+normal[2]*.52>0;
      f.depth=f.points.map(turn).reduce((n,[x,y,z])=>n-x*.36+y+z*.52,0)/f.points.length;
    }
    let ventsVisible=false,topVisible=false;
    g.save();g.lineJoin='round';
    for(const f of faces.filter(f=>f.visible).sort((a,b)=>a.depth-b.depth)){
      plane(f.points,f.color,'#24151a',2);
      if(f.detail==='top')topVisible=true;
      if(f.detail==='vents'){
        ventsVisible=true;
        plane([[-1,22,12],[23,22,12],[23,22,46],[-1,22,46]],'#351922','#a67a4b',1.3);
        for(let z=18;z<44;z+=6)line([3,22,z],[19,22,z],'#a67a4b',1);
        for(const [x,z] of [[2,15],[20,15],[2,43],[20,43]]){
          const rivet=project([x,22,z]);g.fillStyle='#c8a16b';g.beginPath();g.arc(...rivet,.85,0,Math.PI*2);g.fill();
        }
        plane([[-30,22,0],[30,22,0],[30,22,8],[-30,22,8]],'#3e3941','#1b151a',1.4);
        if(p.carried){
          for(const sx of [-16,12]){
            plane([[sx-2.2,22.3,8],[sx+2.2,22.3,8],[sx+2.2,22.3,22],[sx-2.2,22.3,22]],'#6b482e','#24151a',1.2);
          }
        }
      }
      if(f.detail==='reels'){
        // Windows lie on the sloped front console, along its width.
        const at=(u,v)=>[-30+26*u,-22+44*v,24+28*u];
        plane([at(.1,.06),at(.9,.06),at(.9,.94),at(.1,.94)],'#1f1620','#d2a45c',1.3);
        for(let i=0;i<3;i++){
          const lo=.1+i*.29,hi=lo+.23;
          plane([at(.2,lo),at(.8,lo),at(.8,hi),at(.2,hi)],'#f4ebd9','#24181e',1);
          const pTL=project(at(.82,lo+.02)),pTR=project(at(.82,hi-.02)),pBL=project(at(.18,lo+.02));
          g.save();
          g.transform((pTR[0]-pTL[0])/8,(pTR[1]-pTL[1])/8,(pBL[0]-pTL[0])/14,(pBL[1]-pTL[1])/14,pTL[0],pTL[1]);
          g.fillStyle='#c43242';g.font='bold 10px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('7',4,7.5);
          g.restore();
        }
      }
    }
    // The core dome and lever remain attached to the same cabinet sockets.
    if(topVisible){
      const core=project([13,0,69]);
      g.fillStyle='#c89b54';g.strokeStyle='#24151a';g.lineWidth=1.5;
      g.beginPath();g.arc(core[0],core[1]+.8,7.2,0,Math.PI*2);g.fill();g.stroke();
      g.fillStyle='#3d2820';
      g.beginPath();g.arc(core[0],core[1]+.8,5.6,0,Math.PI*2);g.fill();
      const glow=g.createRadialGradient(core[0]-1.8,core[1]-2,1,core[0],core[1],5.6);
      glow.addColorStop(0,'#f4ffff');
      glow.addColorStop(.5,p.carried?'#82e0ff':'#6e99ad');
      glow.addColorStop(1,'#1e3448');
      g.fillStyle=glow;g.strokeStyle='#24151a';g.lineWidth=1.3;
      g.beginPath();g.arc(core[0],core[1],5.4,0,Math.PI*2);g.fill();g.stroke();
      g.fillStyle='rgba(255,255,255,.85)';
      g.beginPath();g.ellipse(core[0]-1.8,core[1]-2,1.5,.9,-.45,0,Math.PI*2);g.fill();
    }
    if(ventsVisible){
      const pivot=[16,23,20],tip=[14,23,44],pivP=project(pivot),knob=project(tip);
      g.fillStyle='#c89b54';g.strokeStyle='#24151a';g.lineWidth=1.4;
      g.beginPath();g.arc(pivP[0],pivP[1],4.2,0,Math.PI*2);g.fill();g.stroke();
      g.lineCap='round';
      line(pivot,tip,'#24151a',4.5);line(pivot,tip,'#adb2bc',2.2);
      const kg=g.createRadialGradient(knob[0]-1.3,knob[1]-1.6,.5,...knob,4.5);
      kg.addColorStop(0,'#ffc0aa');kg.addColorStop(.45,'#d44a4e');kg.addColorStop(1,'#6b2234');
      g.fillStyle=kg;g.strokeStyle='#2b2024';g.lineWidth=1.5;
      g.beginPath();g.arc(...knob,4.5,0,Math.PI*2);g.fill();g.stroke();
    }
    g.restore();
  }
  function drawHauledMachine(g,state,p){
    const ab=p.carried?window.MachineHaul?.pair(state):null;
    const drawPole=(lx,ly,rx,ry,front,shadowAlpha=0,alpha=1)=>{
      if(alpha<=0)return;
      g.save();g.lineCap='round';g.globalAlpha*=alpha;
      if(shadowAlpha>0){
        g.strokeStyle=`rgba(10,8,15,${.28*shadowAlpha})`;g.lineWidth=7;
        g.beginPath();g.moveTo(lx,ly+2.5);g.lineTo(rx,ry+2.5);g.stroke();
      }
      g.strokeStyle='#24151a';g.lineWidth=6.5;
      g.beginPath();g.moveTo(lx,ly);g.lineTo(rx,ry);g.stroke();
      g.strokeStyle=front?'#9c6a43':'#734c2f';g.lineWidth=3.6;
      g.beginPath();g.moveTo(lx,ly);g.lineTo(rx,ry);g.stroke();
      g.strokeStyle='rgba(235,198,154,.45)';g.lineWidth=1.1;
      g.beginPath();g.moveTo(lx,ly-1);g.lineTo(rx,ry-1);g.stroke();
      if(front){
        for(const t of [.36,.64]){
          const wx=lx+(rx-lx)*t,wy=ly+(ry-ly)*t;
          g.fillStyle='#c49b66';g.strokeStyle='#24151a';g.lineWidth=1.2;
          g.beginPath();g.roundRect(wx-2.5,wy-4,5,8,1.5);g.fill();g.stroke();
        }
      }
      g.restore();
    };
    g.save();
    if(p.carried)contactShadow(g,'ellipse',p.x-38,p.y-7,76,16,0);
    else contactShadow(g,'ellipse',p.x-46,p.y-9,92,20,0);
    let backPole=null,frontPole=null,poleShadow=0,poleAlpha=1;
    if(ab){
      const [left,right]=[...ab].sort((a,b)=>a.x-b.x);
      const up=p.up??1;
      const ly=left.y-20*up-2*(1-up)+p.bob;
      const ry=right.y-20*up-2*(1-up)+p.bob;
      backPole=[left.x+6,ly-7,right.x-6,ry-7];
      frontPole=[left.x+6,ly+4,right.x-6,ry+4];
    }else if(!p.carried){
      const age=p.age??2;
      poleAlpha=Math.max(0,Math.min(1,1-(age-.85)/1.1));
      if(poleAlpha>0){
        const fall=Math.min(1,Math.max(0,age/.42)),ease=fall*fall;
        const side=state.machineDropped?.side||1,half=40;
        backPole=[p.x-half-side*4*ease,p.y-27*(1-ease)-7*ease-side*4*ease,p.x+half-side*4*ease,p.y-27*(1-ease)-7*ease+side*4*ease];
        frontPole=[p.x-half+side*5*ease,p.y-16*(1-ease)+10*ease+side*5*ease,p.x+half+side*5*ease,p.y-16*(1-ease)+10*ease-side*5*ease];
        poleShadow=ease;
      }
    }
    if(backPole)drawPole(...backPole,false,poleShadow,poleAlpha);
    drawPortableMachine(g,state,p);
    if(frontPole)drawPole(...frontPole,true,poleShadow,poleAlpha);
    g.restore();
    if(p.impact>0){
      g.save();g.globalAlpha=p.impact*.42;g.fillStyle='#c4ae8c';
      for(let i=0;i<7;i++){const k=1-p.impact,x=p.x+(i-3)*(8+k*8),y=p.y-2-Math.sin(i*2.3)*3-k*8;
        g.beginPath();g.ellipse(x,y,4+k*7,2+k*3,0,0,Math.PI*2);g.fill();}
      g.restore();
    }
    const hp=state.machineHp??120,max=state.machineMaxHp??120;
    if(hp<max){g.save();g.fillStyle='#202231';g.fillRect(p.x-32,p.y-99,64,6);g.fillStyle='#ebbf71';g.fillRect(p.x-32,p.y-99,64*Math.max(0,hp/max),6);g.restore();}
  }
  function hitsMachine(map,x,y){
    if(map.machineRelocated){const p=map.machineWorld;return Math.abs(x-p.x)<=40&&y>=p.y-85&&y<=p.y+12;}
    if(map.bedroomLayoutRevision>=5){
      const bedroom=map.homeRooms.find(room=>room.id==='bedroom');
      const wallX=(bedroom.c+bedroom.w)*map.tileSize-6,yS=map.machineWorld.y+32;
      return x>=wallX-92&&x<=wallX+4&&y>=yS-122&&y<=yS+8;
    }
    const dx=x-map.machineWorld.x,dy=y-map.machineWorld.y;
    if(map.bedroomLayoutRevision<2||!map.bedroomLayoutRevision)return dx>=-55&&dx<=75&&dy>=-145&&dy<=45;
    const u=dx/wallFaceX,v=dy-28-u*wallFaceY;
    if(u>=-55&&u<=47&&v>=-176&&v<=9)return true;
    if(map.bedroomLayoutRevision>=4){
      const pivot=machineLeverAnchor(map);
      return x>=pivot.x-40&&x<=pivot.x+12&&y>=pivot.y-42&&y<=pivot.y+38||
        dx>18&&dx<=map.tileSize*.75&&dy>=-95&&dy<=64;
    }
    // The receding case and the exterior lever sit to the right of the face.
    return u>47&&u<=101&&v>=-169&&v<=-25;
  }
  // The hoard is a view of the spendable balance, never a second inventory.
  // Cache the expensive coin work; normal frames only composite one image.
  let vaultHoardCache=null;
  function vaultGoldBucket(gold){
    if(gold<=0)return 0;
    if(gold<200)return Math.max(10,Math.round(gold/20)*20);
    if(gold<1000)return Math.round(gold/60)*60;
    if(gold<4000)return Math.round(gold/180)*180;
    return Math.round(gold/350)*350;
  }
  function ensureVaultHoardCache(state){
    const balance=state.gold,rawGold=Number.isFinite(balance)?Math.max(0,Math.floor(balance)):0;
    if(!rawGold)return null;
    const gold=vaultGoldBucket(rawGold);
    const floor=window.DungeonMap.getVaultFloor(state.map,state.gates),cells=floor.surfaceCells||floor.cells,mask=floor.surfaceKeys||floor.keys;
    if(!cells.length)return null;
    const T=state.map.tileSize,key=floor.surfaceKey+':'+gold;
    if(vaultHoardCache?.key!==key){
      const minC=Math.min(...cells.map(p=>p.c)),minR=Math.min(...cells.map(p=>p.r));
      const maxC=Math.max(...cells.map(p=>p.c)),maxR=Math.max(...cells.map(p=>p.r));
      const x=minC*T,y=minR*T,w=(maxC-minC+1)*T,h=(maxR-minR+1)*T;
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const p=canvas.getContext('2d');p.save();p.beginPath();
      for(const t of cells){
        const left=mask.has((t.c-1)+','+t.r)?0:6,right=mask.has((t.c+1)+','+t.r)?0:6;
        const top=mask.has(t.c+','+(t.r-1))?0:6,bottom=mask.has(t.c+','+(t.r+1))?0:6;
        p.rect((t.c-minC)*T+left,(t.r-minR)*T+top,T-left-right,T-top-bottom);
      }
      p.clip();
      const richness=Math.min(1.15,Math.sqrt(gold/(cells.length*650)));
      const cover=Math.max(0,Math.min(1,(richness-.18)/.43));
      // One continuous height field: broad overlapping ridges, banked edges
      // and a low approach from the entrance. No independent circular bases.
      const edges=[];
      for(const t of cells){
        const xx=(t.c-minC)*T,yy=(t.r-minR)*T;
        if(!mask.has((t.c-1)+','+t.r))edges.push([xx,yy,xx,yy+T]);
        if(!mask.has((t.c+1)+','+t.r))edges.push([xx+T,yy,xx+T,yy+T]);
        if(!mask.has(t.c+','+(t.r-1)))edges.push([xx,yy,xx+T,yy]);
        if(!mask.has(t.c+','+(t.r+1)))edges.push([xx,yy+T,xx+T,yy+T]);
      }
      const amplitude=T*2.15*Math.pow(richness,1.15);
      const peaks=[[.23,.28,1.2],[.76,.31,1.05],[.26,.65,.82],[.80,.72,.70],[.49,.12,.45]];
      const rawHeight=(xx,yy)=>{
        if(!mask.has((minC+Math.floor(Math.min(w-.01,Math.max(0,xx))/T))+','+(minR+Math.floor(Math.min(h-.01,Math.max(0,yy))/T))))return 0;
        let edge=T*2;
        for(const [x1,y1,x2,y2] of edges){const ex=Math.max(Math.min(x1,x2),Math.min(Math.max(x1,x2),xx)),ey=Math.max(Math.min(y1,y2),Math.min(Math.max(y1,y2),yy));edge=Math.min(edge,Math.hypot(xx-ex,yy-ey));}
        const bank=Math.min(1,edge/(T*.65));
        let field=0;
        for(const [u,v,weight] of peaks){const dx=(xx-w*u)/(T*1.18),dy=(yy-h*v)/(T*.93);field+=weight*Math.exp(-(dx*dx+dy*dy)*.90);}
        const approach=Math.exp(-Math.pow((xx-w*.5)/(T*.57),2))*Math.max(0,(yy/h-.38)/.62);
        const ripple=.045*Math.sin(xx/T*4.4+yy/T*1.8)+.025*Math.cos(yy/T*6.7-xx/T*2.2);
        return amplitude*bank*Math.max(0,field*.68+ripple)*(1-.86*approach);
      };
      const step=14,nx=Math.ceil(w/step)+1,ny=Math.ceil(h/step)+1,heights=new Float32Array(nx*ny);
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)heights[j*nx+i]=rawHeight(Math.min(w,i*step),Math.min(h,j*step));
      const height=(xx,yy)=>{
        const u=Math.min(nx-1.001,Math.max(0,xx/step)),v=Math.min(ny-1.001,Math.max(0,yy/step));
        const i=Math.floor(u),j=Math.floor(v),dx=u-i,dy=v-j;
        return heights[j*nx+i]*(1-dx)*(1-dy)+heights[j*nx+i+1]*dx*(1-dy)+heights[(j+1)*nx+i]*(1-dx)*dy+heights[(j+1)*nx+i+1]*dx*dy;
      };
      const project=(xx,yy)=>{const z=height(xx,yy);return [xx+z*.12,yy-z*.82];};
      const lighting=(xx,yy)=>{
        const dx=(height(xx+7,yy)-height(xx-7,yy))/14,dy=(height(xx,yy+7)-height(xx,yy-7))/14;
        const shadow=height(xx-25,yy-18)>height(xx,yy)+22?.88:1;
        return Math.max(.58,Math.min(1.28,(.94+dx*.28+dy*.46)*shadow));
      };
      const metal=(r,g,b,light)=>'rgb('+Math.min(255,Math.round(r*light))+','+Math.min(255,Math.round(g*light))+','+Math.min(255,Math.round(b*light))+')';
      if(cover>0){
        p.globalAlpha=cover;p.fillStyle='#aa782a';p.fillRect(0,0,w,h);
        const triangles=[];
        for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
          const xx=i*step,yy=j*step,ex=Math.min(w,xx+step),ey=Math.min(h,yy+step);
          for(const points of [[[xx,yy],[ex,yy],[xx,ey]],[[ex,yy],[ex,ey],[xx,ey]]]){
            const mx=points.reduce((n,a)=>n+a[0],0)/3,my=points.reduce((n,a)=>n+a[1],0)/3;
            const vertices=points.map(a=>project(...a));
            triangles.push({vertices,depth:vertices.reduce((n,a)=>n+a[1],0)/3,light:lighting(mx,my)});
          }
        }
        triangles.sort((a,b)=>a.depth-b.depth);
        for(const t of triangles)poly(p,t.vertices,metal(221,165,54,t.light),null);
        p.globalAlpha=1;
      }
      const totalCoins=Math.min(cells.length*260,Math.max(1,Math.ceil(gold*.45))),coins=[],treasures=[];
      for(let cellIndex=0;cellIndex<cells.length;cellIndex++){
        const t=cells[cellIndex],perCell=Math.floor(totalCoins/cells.length)+(cellIndex<totalCoins%cells.length?1:0);
        let seed=(Math.imul(t.c+71,73856093)^Math.imul(t.r+13,19349663))>>>0;
        const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
        const tx=(t.c-minC)*T,ty=(t.r-minR)*T;
        for(let i=0;i<perCell;i++){
          const xx=tx+random()*T,yy=ty+random()*T,r=2.8+random()*2.7,tone=random();
          const z=height(xx,yy),q=project(xx,yy),stack=i%21===0?1+Math.floor(richness*5):1;
          coins.push({x:q[0],y:q[1],r,tone,stack,light:lighting(xx,yy),z});
        }
        if(gold>2500&&(t.c*3+t.r)%5===0)treasures.push({x:tx+T*.55,y:ty+T*.57,kind:'bar'});
        if(gold>6000&&(t.c+t.r*3)%7===0)treasures.push({x:tx+T*.3,y:ty+T*.5,kind:t.c%2?'gem':'cup'});
      }
      coins.sort((a,b)=>a.y-b.y);
      for(const c of coins){
        const light=c.light*(.87+c.tone*.22);
        for(let k=0;k<c.stack;k++){
          const yy=c.y-k*2.7;
          p.fillStyle=metal(126,82,30,light);p.beginPath();p.ellipse(c.x,yy+2,c.r,c.r*.49,0,0,Math.PI*2);p.fill();
          p.fillStyle=metal(244,191,70,light);p.beginPath();p.ellipse(c.x,yy,c.r,c.r*.46,0,0,Math.PI*2);p.fill();
          p.strokeStyle=metal(255,225,148,Math.min(1.1,light));p.lineWidth=.65;p.beginPath();p.ellipse(c.x-.3,yy-.4,c.r*.7,c.r*.28,0,Math.PI,Math.PI*1.9);p.stroke();
        }
      }
      for(const t of treasures){
        const [xx,yy]=project(t.x,t.y);
        p.save();p.translate(xx,yy);p.rotate((height(t.x+8,t.y)-height(t.x-8,t.y))/40);
        p.fillStyle='rgba(55,33,16,.35)';p.beginPath();p.ellipse(4,8,19,7,0,0,Math.PI*2);p.fill();
        if(t.kind==='bar'){
          for(let row=0;row<(gold>14000?3:1);row++){
            const by=-row*7;
            poly(p,[[-17,by],[12,by],[20,by-10],[-9,by-10]],'#ffe18a','#795021',1.2);
            poly(p,[[-17,by],[12,by],[12,by+6],[-17,by+6]],'#b98227','#795021',1.2);
            poly(p,[[12,by],[20,by-10],[20,by-4],[12,by+6]],'#d3a33c','#795021',1.2);
          }
        }else if(t.kind==='gem'){
          poly(p,[[-9,0],[-4,-7],[5,-7],[10,0],[0,10]],'#6cac9f','#405857',1.3);
          poly(p,[[-4,-7],[1,-1],[-9,0]],'#e7f4cf',null);
          poly(p,[[1,-1],[10,0],[0,10]],'#bde4bd',null);
        }else{
          p.strokeStyle='#724b25';p.lineWidth=3;p.beginPath();p.moveTo(0,0);p.lineTo(0,16);p.stroke();
          poly(p,[[-12,-17],[12,-17],[9,-3],[0,3],[-9,-3]],'#efd078','#8b5b23',1.8);
          p.fillStyle='#986727';p.beginPath();p.ellipse(0,-17,11,4,0,0,Math.PI*2);p.fill();
          poly(p,[[-8,16],[8,16],[10,20],[-10,20]],'#efc25c','#8b5b23',1.3);
        }
        p.restore();
      }
      p.restore();vaultHoardCache={key,canvas,x,y,richness,cover,surfaceKeys:mask,metrics:{coins:totalCoins,maxHeight:Math.max(...heights),gold}};
    }
    return vaultHoardCache;
  }
  function drawVaultHoard(g,state){
    const cache=ensureVaultHoardCache(state);
    if(!cache)return;
    g.drawImage(cache.canvas,cache.x,cache.y);
    return cache.metrics;
  }
  function drawVaultHoardColumnOverlay(g,state,f,T){
    if(!f||f.type!=='column'||f.removed||!(f.hp>0))return;
    const cache=ensureVaultHoardCache(state);
    if(!cache||!cache.surfaceKeys?.has(f.c+','+f.r))return;
    const x=f.c*T,y=f.r*T,cx=x+T*.5,cy=y+T*.5;
    const damaged=f.hp<f.maxHp*.65,top=damaged?cy-2:y+8;
    const buryT=Math.max(0,Math.min(1,(cache.richness-.15)/.75));
    const buryY=Math.max(top+10,cy+20-buryT*28);
    g.save();
    g.beginPath();
    g.moveTo(cx-48,buryY+12);
    g.quadraticCurveTo(cx,buryY-8,cx+48,buryY+12);
    g.lineTo(cx+48,cy+64);
    g.lineTo(cx-48,cy+64);
    g.closePath();
    g.clip();
    g.drawImage(cache.canvas,cache.x,cache.y);
    if(cache.richness>=.18){
      let seed=(Math.imul(f.c+37,73856093)^Math.imul(f.r+19,19349663))>>>0;
      const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      const metal=(r,gr,b,light)=>'rgb('+Math.min(255,Math.round(r*light))+','+Math.min(255,Math.round(gr*light))+','+Math.min(255,Math.round(b*light))+')';
      const count=Math.round(8+buryT*28),coins=[];
      for(let i=0;i<count;i++){
        const u=random()*2-1;
        const arcY=buryY+12-(1-u*u)*16;
        const px=cx+u*40,py=arcY+random()*18;
        coins.push({x:px,y:py,r:2.9+random()*2.4,light:.90+random()*.22});
      }
      coins.sort((a,b)=>a.y-b.y);
      for(const c of coins){
        g.fillStyle=metal(126,82,30,c.light);g.beginPath();g.ellipse(c.x,c.y+2,c.r,c.r*.49,0,0,Math.PI*2);g.fill();
        g.fillStyle=metal(244,191,70,c.light);g.beginPath();g.ellipse(c.x,c.y,c.r,c.r*.46,0,0,Math.PI*2);g.fill();
        g.strokeStyle=metal(255,225,148,Math.min(1.1,c.light));g.lineWidth=.65;g.beginPath();g.ellipse(c.x-.3,c.y-.4,c.r*.7,c.r*.28,0,Math.PI,Math.PI*1.9);g.stroke();
      }
    }
    g.restore();
  }
  function drawVault(g,room,T){
    const x=room.c*T,y=room.r*T,w=room.w*T,h=room.h*T;g.save();
    const marble=g.createLinearGradient(x,y,x+w,y+h);marble.addColorStop(0,'#38414c');marble.addColorStop(.5,'#555361');marble.addColorStop(1,'#292e3d');g.fillStyle=marble;g.fillRect(x+28,y+34,w-56,h-62);
    for(let r=0;r<room.h;r++)for(let c=0;c<room.w;c++){g.strokeStyle='rgba(196,181,151,.13)';g.lineWidth=2;g.strokeRect(x+c*T+3,y+r*T+3,T-6,T-6);}
    const cx=x+w/2,cy=y+h*.57;g.save();g.translate(cx,cy);g.rotate(Math.PI/4);g.fillStyle='#514652';g.strokeStyle='#c0a06a';g.lineWidth=6;g.fillRect(-102,-102,204,204);g.strokeRect(-102,-102,204,204);g.strokeStyle='#777580';g.lineWidth=3;g.strokeRect(-87,-87,174,174);g.restore();
    // The central crown mount is empty, with only its torn velvet cushion left.
    contactShadow(g,'rect',cx-42,cy-39,84,70,8);box(g,cx-42,cy-39,84,70,'#202632',8);box(g,cx-34,cy-35,68,49,'#723d50',8);g.strokeStyle='#cfac69';g.lineWidth=3;g.strokeRect(cx-30,cy-31,60,41);
    g.strokeStyle='#d0ad68';g.lineWidth=6;g.beginPath();g.moveTo(x+T*2,y+48);g.lineTo(x+w-T*2,y+48);g.stroke();
    poly(g,[[cx-80,y+48],[cx+71,y+48],[cx+66,y+110],[cx+20,y+96],[cx+8,y+130],[cx-17,y+103],[cx-68,y+112]],'#6a3046','#b38f60',3);
    g.strokeStyle='#9f875d';g.lineWidth=5;g.strokeRect(x+T*.6,y+T*.6,w-T*1.2,h-T*1.2);
    g.strokeStyle='rgba(201,186,151,.18)';g.lineWidth=8;g.beginPath();g.moveTo(x+T*3.2,y+T*2);g.lineTo(x+T*3.4,y+h-12);g.moveTo(x+T*3.8,y+T*2);g.lineTo(x+T*4,y+h-12);g.stroke();
    g.restore();
  }
  function hitsWorkshop(map,x,y){
    const b=map.workshopBench;if(!b)return false;
    const T=map.tileSize,dx=(x-(b.c+.5)*T)/(.46*T),dy=(y-(b.r+.51)*T)/(.38*T);
    return dx*dx+dy*dy<=1.12;
  }
  function drawWorkshopFurniture(g,f,T){
    const d={kind:f.type==='workshop_cabinet'?'cabinet':'shelf',c:f.c,r:f.r};
    const line=(x1,y1,x2,y2,col,w=2)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap="round";g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();};
    const rect=(x,y,w,h,col,edge="#4b3039",r=3)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=col;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=2.4;g.stroke();}};
    const oval=(x,y,rx,ry,col,edge=null,w=2)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=col;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke();}};
      const x=d.c*T,y=d.r*T;
      g.save();g.translate(x,y);g.scale(T/96,T/96);

      contactShadow(g,"rect",d.kind==="cabinet"?6:8,d.kind==="cabinet"?27:9,d.kind==="cabinet"?84:80,d.kind==="cabinet"?55:74,3);
      if(d.kind==="cabinet"){
        // Same three-drawer cabinet and mounted tool board as the close-up.
        rect(9,6,78,23,"#a97554");
        for(let i=0;i<5;i++)oval(18+i*15,12,1.4,1.4,"#74474b");
        line(29,14,34,25,"#69434a",5);line(20,13,36,10,"#c7a4c1",9);
        line(54,13,61,24,"#a889ad",4);line(66,13,58,24,"#a889ad",4);
        rect(9,31,78,51,"#945b49");
        rect(6,27,84,16,"#d49b62");
        for(let i=0;i<3;i++){
          rect(13+i*24,47,22,28,"#ba805a");
          oval(24+i*24,61,3,3,"#f0c17b","#82513d");
        }
        for(const [px,col,h] of [[19,"#9cb9d4",10],[36,"#c59cca",8],[51,"#edbd70",12]]){
          rect(px,29-h,11,h,col,"#654656",3);rect(px+2,26-h,7,4,"#e6b37a",null,1);
        }
      }else{
        // The shelf is drawn with real uprights, three levels and stored objects.
        rect(10,9,76,74,"#794c49");
        for(const yy of [15,39,63])rect(8,yy+10,80,7,"#dda06b");
        for(const xx of [10,80])rect(xx,10,6,73,"#b47c55");
        rect(21,12,13,12,"#94afd1");rect(39,14,11,10,"#bf94c3");
        rect(58,10,20,15,"#bb875b");rect(66,15,5,5,"#f3bd72",null,1);
        for(const [i,col] of ["#ad6887","#d29462","#8c6baa"].entries())rect(22+i*11,34-i%2*3,9,15+i%2*3,col);
        poly(g,[[61,49],[57,41],[64,32],[71,41],[67,49]],"#cfb2e3","#694c78",2);
        rect(22,58,35,16,"#b88158");rect(36,64,6,6,"#f2c17a",null,1);
        rect(67,59,11,15,"#9ac1bc");
      }
      g.restore();
    if(f.hp<f.maxHp){const x=f.c*T,y=f.r*T;line(x+T*.42,y+T*.36,x+T*.55,y+T*.49,'#442d39',3);line(x+T*.55,y+T*.49,x+T*.46,y+T*.65,'#442d39',3);}
  }
  function drawWorkshop(g,map,T,time=0){
    const b=map.workshopBench;if(!b)return;
    const area=map.workshopArea||{c:34,r:8,w:3,h:3};
    const X=area.c*T,Y=area.r*T;
    g.save();
    const line=(x1,y1,x2,y2,col,w=2)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap="round";g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();};
    const rect=(x,y,w,h,col,edge="#4b3039",r=3)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=col;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=2.4;g.stroke();}};
    const oval=(x,y,rx,ry,col,edge=null,w=2)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=col;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke();}};
    // Wall-mounted lanterns are small nonblocking details, not new rooms.
    for(const [dx,phase] of [[.96,0],[2.04,2.7]]){
      const x=X+dx*T,y=Y+7,f=.9+.08*Math.sin(time*8.1+phase);
      const glow=g.createRadialGradient(x,y+13,3,x,y+13,70*f);
      glow.addColorStop(0,"rgba(255,190,99,.32)");glow.addColorStop(1,"rgba(255,157,70,0)");
      g.fillStyle=glow;g.fillRect(x-72,y-60,144,145);
      rect(x-9,y-7,18,10,"#80523e");
      poly(g,[[x-11,y+6],[x,y-1],[x+11,y+6]],"#b88050","#50313c",2);
      rect(x-9,y+6,18,22,"#db9c52");
      rect(x-5,y+8,10,16,"#ffe6a1",null,2);
      line(x-9,y+28,x+9,y+28,"#614039",3);
    }
    // The main fixture is now the same gold-rimmed purple round platform.
    const x=(b.c+.5)*T,y=(b.r+.51)*T;
    g.translate(x,y);g.scale(T/96,T/96);
    contactShadow(g,"ellipse",-42,-25,84,62);
    oval(0,6,42,31,"#79536b","#3b293e",3);
    oval(0,-3,42,31,"#efbb7e","#3b293e",3);
    oval(0,-3,34,24,"#a16a93","#ffe0a3",2);
    oval(0,-3,29,20,"#a8749c");
    g.restore();
  }
  function drawStorage(g,room,T){
    const x=room.c*T,y=room.r*T;g.save();
    for(const [px,py]of [[x+18,y+40],[x+T*5.3,y+44],[x+30,y+T*2.1]]){
      poly(g,[[px,py],[px+94,py],[px+104,py+14],[px+104,py+61],[px+7,py+61],[px,py+48]],'#78583c','#30282b',4);
      g.strokeStyle='#b79a69';g.lineWidth=6;g.strokeRect(px+5,py+5,92,47);g.beginPath();g.moveTo(px+7,py+9);g.lineTo(px+93,py+48);g.moveTo(px+91,py+9);g.lineTo(px+9,py+49);g.stroke();
    }
    for(let k=0;k<3;k++){const px=x+T*(4.8+k*.6),py=y+T*2.35;g.fillStyle='#645444';g.beginPath();g.ellipse(px,py,24,30,0,0,7);g.fill();g.strokeStyle='#a29b82';g.lineWidth=5;g.beginPath();g.ellipse(px,py-12,24,8,0,0,7);g.ellipse(px,py+13,24,8,0,0,7);g.stroke();}
    g.restore();
  }
  function drawWarehouses(g,state,T){
    g.save();for(const room of state.warehouses||[]){
      const x=room.c*T,y=room.r*T,w=room.w*T,h=room.h*T;
      g.fillStyle='rgba(58,99,104,.24)';g.fillRect(x,y,w,h);g.strokeStyle='#93b5b4';g.lineWidth=5;g.strokeRect(x+5,y+5,w-10,h-10);
      for(const p of room.slots){g.strokeStyle='rgba(151,199,190,.34)';g.lineWidth=2;g.strokeRect(p.x-31,p.y-29,62,58);g.beginPath();g.moveTo(p.x-17,p.y+21);g.lineTo(p.x+17,p.y+21);g.stroke();}
      g.fillStyle='#b5d3ca';g.font='bold 19px Microsoft YaHei,sans-serif';g.textAlign='left';g.fillText((globalThis.GameI18n?.text || (text=>text))(String(room.name||'待命区').replace(/^仓库/,'待命区')),x+14,y+25);
    }g.restore();
  }
  function drawPlanning(g,state,T){
    g.save();for(const row of state.map.tiles)for(const t of row){
      const x=t.c*T,y=t.r*T;
      if(t.road&&!t.wall){
        g.fillStyle='#8b8172';g.strokeStyle='#b7aa8c';g.lineWidth=2;
        for(let r=0;r<3;r++)for(let c=0;c<3;c++){g.beginPath();g.roundRect(x+7+c*28+(r%2?3:0),y+8+r*27,24,23,3);g.fill();g.stroke();}
      }
      // The base map already renders the real stone, wood or firing-slot wall.
      // Only damage indicators belong on this planning layer.
      if(t.wall&&t.playerBuilt){
        if(t.wallHp<t.maxWallHp){g.strokeStyle='#25272f';g.lineWidth=4;g.beginPath();g.moveTo(x+20,y+10);g.lineTo(x+45,y+39);g.lineTo(x+34,y+54);g.lineTo(x+69,y+80);g.stroke();box(g,x+7,y+T-16,T-14,8,'#242630',2);box(g,x+7,y+T-16,(T-14)*Math.max(0,t.wallHp)/t.maxWallHp,8,'#d1a46a',2);}
      }
    }
    // Room names are not drawn over the gameplay scene.    g.restore();
  }
  function drawChestSprite(g,open=false,damaged=false){
    g.save();
    if(open){
      box(g,-38,-7,76,36,'#775334',5);
      box(g,-31,-6,62,15,'#1b1c24',2);
      g.save();g.translate(0,-14);if(damaged)g.rotate(-.22);
      box(g,-34,-24,68,32,'#9b7045',5);
      g.strokeStyle='#d2b06e';g.lineWidth=4;g.strokeRect(-29,-20,58,23);
      g.restore();
      g.strokeStyle='#d0ad65';g.lineWidth=5;g.strokeRect(-34,-2,68,25);
    }else{
      box(g,-38,-19,76,48,'#775334',6);
      box(g,-38,-21,76,22,'#9b7045',6);
      g.strokeStyle='#d0ad65';g.lineWidth=4;g.strokeRect(-34,-17,68,42);
      g.fillStyle='#d0ad65';g.fillRect(-38,-2,76,6);
      box(g,-7,-6,14,13,'#ffd859',3);
    }
    g.restore();
  }
  window.EstateProps={contactShadow,drawFurniture,drawMachine,drawHauledMachine,drawPortableMachine,hitsMachine,hitsShelf,drawVault,drawVaultHoard,drawVaultHoardColumnOverlay,drawWarehouses,drawStorage,drawPlanning,drawWorkshop,hitsWorkshop,drawChestSprite};
}());
