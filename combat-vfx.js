/* Shared presentation only: world positions, collision, damage and clocks belong to Sim.
 * Seeded motion keeps a paused frame identical in the game and review bench.
 */
(function(root){
  'use strict';
  const TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const noise=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
  const textures=new Map();
  let iceMaskCanvas=null,iceMaskCtx=null;
  let iceStaticCache=null;
  // Authored contact directions for the actual source motions, in screen space
  // facing right. Mirroring follows the attacker, not the victim/source ray.
  const CUT_MOTIONS={sword_strike:Math.PI-.93,ogre_axe:.554};
  function cutAngle(fx){
    if(Number.isFinite(fx.cutAngle))return fx.cutAngle;
    const angle=CUT_MOTIONS[fx.cutMotion];
    if(angle!=null)return fx.cutFacing<0?Math.PI-angle:angle;
    return Math.atan2(fx.dirY??0,fx.dirX??1);
  }
  function disk(g,x,y,r,color,alpha=1,add=false){
    if(r<=.01||alpha<=0)return;
    g.save();g.globalAlpha*=alpha;if(add)g.globalCompositeOperation='lighter';
    let tex=textures.get(color);
    if(!tex&&root.document){
      tex=root.document.createElement('canvas');tex.width=tex.height=64;
      const c=tex.getContext('2d'),q=c.createRadialGradient(32,32,0,32,32,32);
      q.addColorStop(0,color);q.addColorStop(.24,color);q.addColorStop(1,color+'00');
      c.fillStyle=q;c.fillRect(0,0,64,64);textures.set(color,tex);
    }
    if(tex)g.drawImage(tex,x-r,y-r,r*2,r*2);
    else{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,color);q.addColorStop(1,color+'00');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
    g.restore();
  }
  function shard(g,x,y,length,width,angle,color){
    g.save();g.translate(x,y);g.rotate(angle);g.fillStyle=color;
    g.beginPath();g.moveTo(-length*.75,0);g.lineTo(0,-width);g.lineTo(length*.25,0);g.lineTo(0,width);g.closePath();g.fill();g.restore();
  }
  function sparks(g,t,seed,color,count=9,reach=32,spread=TAU){
    const p=1-Math.pow(1-t,2),fade=Math.pow(1-t,1.7);
    g.save();g.globalAlpha*=fade;
    for(let i=0;i<count;i++){
      const a=(noise(seed+i*9)-.5)*spread,r=(5+p*reach)*(.4+noise(seed+i*13)*.6);
      const x=Math.cos(a)*r,y=Math.sin(a)*r+t*t*9;
      shard(g,x,y,(2+noise(i+seed)*7)*(1-t)+.5,.5+noise(i+17),a,color);
    }
    g.restore();
  }
  function crescent(g,progress,radius,width,color){
    g.fillStyle=color;g.beginPath();
    for(let i=0;i<=16;i++){const a=-1.25+i/16*2.5;const r=radius+Math.sin(i/16*Math.PI)*width;const x=Math.cos(a)*r,y=Math.sin(a)*r*.65;i?g.lineTo(x,y):g.moveTo(x,y);}
    for(let i=16;i>=0;i--){const a=-1.25+i/16*2.5,r=radius-width*.2;g.lineTo(Math.cos(a)*r,Math.sin(a)*r*.65);}
    g.closePath();g.fill();
  }
  function cut(g,t,offset=0,angle=0){
    // A narrow incision across the surface, distinct from the weapon's air arc.
    const reach=24*(.45+.55*clamp(t/.13)),width=2.2*(1-t)+.3;
    g.save();g.translate(0,offset);g.rotate(angle);
    shard(g,0,0,reach,width+1,0,'#614a48');
    shard(g,.3,0,reach*.94,width,0,t<.18?'#f5f2e6':'#c7c7c1');
    shard(g,1,-.5,reach*.75,.45*(1-t)+.1,0,'#fcfff2');g.restore();
  }
  function bolt(g,points,alpha=1){
    g.save();const base=g.globalAlpha;g.lineJoin='round';g.lineCap='round';
    for(const [width,color,a]of [[6,'#286cbd',.23],[2.1,'#65d9ff',.95],[.75,'#edffff',1]]){
      g.globalAlpha=base*alpha*a;g.strokeStyle=color;g.lineWidth=width;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
    }g.restore();
  }
  function electricity(g,t,seed,radius=24){
    const tick=Math.floor(t*19),fade=Math.pow(1-t,1.3);
    disk(g,0,0,26,'#339edb',.44*fade,true);
    for(let i=0;i<4;i++){
      const a=i*TAU/4+noise(seed+i)*.8,r=radius*(.5+noise(seed+i+7)*.5),points=[[0,0]];
      for(let j=1;j<=5;j++){
        const q=j/5,jitter=(noise(seed+i*21+j+tick*5)-.5)*12*Math.sin(q*Math.PI);
        points.push([Math.cos(a)*r*q-Math.sin(a)*jitter,Math.sin(a)*r*q+Math.cos(a)*jitter]);
      }
      bolt(g,points,fade*(.45+noise(seed+tick+i)*.55));
      const b=points[3];bolt(g,[b,[b[0]+Math.cos(a+.8)*7,b[1]+Math.sin(a+.8)*7],[b[0]+Math.cos(a+.6)*12,b[1]+Math.sin(a+.6)*12]],fade*.65);
    }
    if(t<.23)disk(g,0,0,8*(1-t/.23)+1,'#e2fbff',1-t/.23,true);
    sparks(g,t,seed,'#b5f4ff',7,30);
  }
  function flame(g,t,seed,size=1){
    g.save();g.scale(size,size);
    const fade=Math.pow(1-t,1.45),rise=t*23;
    disk(g,0,-3-rise*.35,28,'#ef5426',.58*fade,true);
    for(let i=0;i<6;i++){
      const n=noise(seed+i*13),x=(n-.5)*(14+t*20),y=8-rise*(.45+n),r=(8+n*6)*(1-t*.65);
      disk(g,x,y-3,r*1.5,'#b83422',fade*.6);
      g.save();g.globalAlpha*=fade;g.fillStyle=i%2?'#f4772d':'#e04a26';
      const lean=(noise(seed+i+Math.floor(t*12))-.5)*9;
      g.beginPath();g.moveTo(x-r*.55,y+r*.25);g.quadraticCurveTo(x-r,y-r*.45,x+lean,y-r*(1.5+n));
      g.quadraticCurveTo(x+r*.08,y-r*.35,x+r*.5,y-r*.25);g.quadraticCurveTo(x+r*.85,y+r*.5,x-r*.55,y+r*.25);g.fill();
      disk(g,x,y-r*.2,r*.75,'#ffc361',fade*.85,true);g.restore();
    }
    if(t<.24)disk(g,0,0,12*(1-t/.24)+2,'#fff1bb',(1-t/.24)*.85,true);
    g.save();g.globalAlpha*=fade;
    for(let i=0;i<9;i++){const x=(noise(seed+i*4)-.5)*(18+t*38),y=8-t*(25+noise(seed+i*3)*36);shard(g,x,y,2.5,.6,-1.3,'#ffcb71');}
    g.restore();g.restore();
  }
  function mist(g,t,seed,radius=23,color='#8050a6',alpha=1){
    const fade=Math.pow(1-t,1.5);g.save();g.globalAlpha*=alpha;
    for(let i=0;i<8;i++){
      const a=noise(seed+i*7)*TAU,spread=radius*(.12+t*.7),r=radius*(.35+noise(seed+i*3)*.3)*(1+t*.25);
      const x=Math.cos(a)*spread,y=Math.sin(a)*spread*.6-t*radius*.6;
      disk(g,x,y,r,color,fade*.6);disk(g,x-2,y-3,r*.52,'#bd8dd0',fade*.12);
    }
    g.save();g.globalAlpha*=fade;
    for(let i=0;i<5;i++){const a=noise(seed+i)*TAU,r=(5+t*17);const x=Math.cos(a)*r,y=Math.sin(a)*r*.5-t*8;
      g.fillStyle=i%2?'#c8b885':'#a5b874';g.beginPath();g.ellipse(x,y,1.2,2.1,0,0,TAU);g.fill();}
    g.restore();g.restore();
  }
  function impact(g,fx,scale=1){
    const t=clamp(1-fx.life/fx.max);if(t>=1)return;
    const seed=(fx.x||0)*.37+(fx.y||0)*.13,angle=Math.atan2(fx.dirY??0,fx.dirX??1),kind=fx.kind;
    g.save();g.translate(fx.x,fx.y);g.rotate(angle);g.scale(scale,scale);g.globalAlpha*=Math.pow(1-t,1.25);g.lineCap='round';
    if(kind==='shock'){g.rotate(-angle);electricity(g,t,seed);}
    else if(kind==='fire'){g.rotate(-angle);flame(g,t,seed);}
    else if(kind==='poison'){g.rotate(-angle);mist(g,t,seed);}
    else if(kind==='glue'){
      disk(g,0,0,15,'#59783d',.25);
      for(let i=0;i<7;i++){const a=noise(seed+i)*TAU,r=5+t*22;shard(g,Math.cos(a)*r,Math.sin(a)*r+t*t*12,4*(1-t)+1,1.5,a,'#a6bb6e');}
    }else if(kind==='slash'||kind==='claw'){
      if(kind==='claw'){
        // Scratch orientation belongs to the striking claw, not the ground-plane
        // source-to-victim ray. A downward talon and an upward hand swipe differ.
        g.save();g.rotate(-angle+(fx.cutAngle??Math.PI/2));
        for(const offset of [-6,0,6])cut(g,t,offset,0);g.restore();
      }else {g.save();g.rotate(-angle+cutAngle(fx));cut(g,t);g.restore();}
      sparks(g,t,seed,'#c6d4d3',kind==='claw'?6:3,17,2.4);
    }else if(kind==='swing_claw'){
      g.globalAlpha*=.3;for(const offset of [-5,0,5]){g.save();g.translate(0,offset);crescent(g,t,13+t*12,1.4*(1-t)+.3,'#e1e7d6');g.restore();}
    }else if(kind==='swing_slash'){
      g.save();g.rotate(-angle+cutAngle(fx)-.5+t*.6);g.globalAlpha*=.4;
      crescent(g,t,13+t*12,3*(1-t)+.4,'#b4b9b1');crescent(g,t,15+t*12,1.6*(1-t)+.2,'#edf2df');g.restore();
    }else if(kind==='pierce'||kind==='spike'){
      if(kind==='spike')g.rotate(-angle-Math.PI/2);
      disk(g,0,0,8,'#99cede',.16*(1-t),true);
      shard(g,0,0,5,1.6,.8,'#48555a');
      shard(g,5+t*12,0,24*(1-t)+4,2*(1-t)+.3,0,'#c8e8e9');shard(g,2,0,13*(1-t)+2,1,0,'#fff9e3');sparks(g,t,seed,'#d5e7df',7,25,2.2);
    }else if(kind==='block'||kind==='metal'){
      disk(g,0,0,17,'#f7bf6c',.45*(1-t),true);sparks(g,t,seed,'#fff1b6',11,38,4.8);
      if(t<.3){shard(g,0,0,13*(1-t/.3),1.4,-.7,'#fff6d1');shard(g,0,0,9*(1-t/.3),1.1,.9,'#f8c77a');}
    }else if(kind==='weak_shock_break'){
      g.rotate(-angle);
      disk(g,0,0,22,'#66e0ff',.42*(1-t),true);
      electricity(g,t,seed,30);
      g.strokeStyle='#bfefff';g.lineWidth=2.4*(1-t)+.5;
      g.beginPath();g.arc(0,0,12+t*26,0,TAU);g.stroke();
      for(let i=0;i<6;i++){const a=seed+i*TAU/6,r=10+t*28;shard(g,Math.cos(a)*r,Math.sin(a)*r,8*(1-t)+2,3.2,a+.5,'#dff5ff');}
    }else if(kind==='weak_expose'){
      g.rotate(-angle);
      disk(g,0,0,18,'#ff4d5a',.36*(1-t),true);
      for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){shard(g,0,0,22*(1-t)+4,2.4,a+Math.PI/4,'#ff8a6b');}
      mist(g,t,seed,24,'#a8467a',.65*(1-t));
    }else if(kind==='weak_interrupt'){
      g.rotate(-angle);
      disk(g,0,0,16,'#ffe07a',.4*(1-t),true);
      g.strokeStyle='#e09bff';g.lineWidth=3*(1-t)+.6;
      for(let i=0;i<4;i++){const a0=i*Math.PI/2+.2+t*.45,r=13+t*18;g.beginPath();g.arc(0,0,r,a0,a0+.95);g.stroke();}
      sparks(g,t,seed,'#ffe694',8,28);
    }else if(kind==='weak_shatter'){
      g.rotate(-angle);
      disk(g,0,0,19,'#8ae8ff',.38*(1-t),true);
      g.strokeStyle='#d6f8ff';g.lineWidth=2*(1-t)+.4;
      g.beginPath();g.arc(0,0,10+t*24,0,TAU);g.stroke();
      for(let i=0;i<7;i++){const a=noise(seed+i*3)*TAU,r=6+t*26;shard(g,Math.cos(a)*r,Math.sin(a)*r,9*(1-t)+2,2.8,a,'#b5f3ff');}
    }else if(kind==='weak_stagger'){
      g.rotate(-angle);
      disk(g,0,0,20,'#ffaa44',.42*(1-t),true);
      g.strokeStyle='#ffd466';g.lineWidth=2.6*(1-t)+.5;
      g.beginPath();g.arc(0,0,9+t*28,0,TAU);g.stroke();
      for(let i=0;i<4;i++){shard(g,0,0,24*(1-t)+4,2.6,i*Math.PI/2,'#fff0a8');}
      sparks(g,t,seed,'#ffb84d',9,30);
    }else if(kind==='weak_burn'){
      g.rotate(-angle);
      disk(g,0,0,22,'#ff7722',.44*(1-t),true);
      flame(g,t,seed,1.35);
      g.strokeStyle='#ffb84d';g.lineWidth=2.2*(1-t)+.4;
      g.beginPath();g.arc(0,0,10+t*25,0,TAU);g.stroke();
      sparks(g,t,seed,'#ffd27a',10,28);
    }else{
      // A short compact contact flash and weighty debris, no bracket icons.
      const swing=kind==='swing_blunt';
      if(swing){g.globalAlpha*=.35;crescent(g,t,11+t*9,5*(1-t),'#b8a78a');}
      else{
        disk(g,0,0,12,'#ad9b86',.14*(1-t));
        if(t<.3){const r=6*(1-t/.3);shard(g,0,0,r*2,r*.4,.4,'#d3c6b4');shard(g,0,0,r*1.5,r*.3,-.8,'#efded0');}
        for(let i=0;i<6;i++){const a=noise(seed+i*4)*TAU,r=(4+t*27)*(.4+noise(seed+i));disk(g,Math.cos(a)*r,Math.sin(a)*r*.65,3+t*5,'#998777',.27*(1-t));}
        sparks(g,t,seed,'#c8a77a',8,27);
      }
    }g.restore();
  }
  function dragonFlame(g,sx,sy,tx,ty,time=0,width=24,alpha=1){
    const dx=tx-sx,dy=ty-sy,d=Math.hypot(dx,dy);if(d<.5||alpha<=0)return;
    g.save();g.translate(sx,sy);g.rotate(Math.atan2(dy,dx));g.globalAlpha*=clamp(alpha);
    // Overlapping turbulent flame tongues. Each tongue has its own length,
    // curvature and pointed tip; there is no rectangular end cap.
    const count=Math.max(9,Math.min(28,Math.ceil(d/12)));
    for(let i=0;i<count;i++){
      const q=(i+.35)/count,phase=time*19+i*1.71;
      const x=d*q, w=width*(.16+.84*Math.pow(q,.72));
      const y=Math.sin(phase)*w*.25+Math.sin(phase*.63)*w*.17;
      const l=Math.min(d-x+width*.7,Math.max(8,d/count*2.8+w*.68));
      const fade=1-.6*Math.pow(q,3);
      for(const [color,f,a] of [['#9d3524',1.16,.5],['#ec5726',.94,.86],['#ff9c32',.65,.92],['#ffdc75',.32,.86]]){
        g.save();g.globalAlpha*=fade*a;g.fillStyle=color;
        g.beginPath();g.moveTo(Math.max(0,x-l*.42),y);
        g.quadraticCurveTo(x-l*.18,y-w*f,x+l*.20,y-w*f*.63);
        g.quadraticCurveTo(x+l*.48,y-w*f*.45,x+l,y+w*.16*Math.sin(phase+f));
        g.quadraticCurveTo(x+l*.38,y+w*f*.91,x,y+w*f*.56);
        g.quadraticCurveTo(x-l*.28,y+w*f*.8,Math.max(0,x-l*.42),y);
        g.closePath();g.fill();g.restore();
      }
    }
    // Hot core is narrow at the lips and breaks into individual tongues.
    g.save();g.globalAlpha*=.82;g.fillStyle='#fff2b7';g.beginPath();
    g.moveTo(0,-2);g.quadraticCurveTo(d*.19,-width*.28,d*.39,0);
    g.quadraticCurveTo(d*.16,width*.24,0,2);g.closePath();g.fill();g.restore();
    for(let i=0;i<12;i++){
      const q=((time*.93+i*.137)%1+1)%1,w=width*Math.sqrt(q);
      const x=d*q,y=Math.sin(i*8+q*11)*w*(.7+q*.5);
      g.save();g.globalAlpha*=.6*(1-q*.65);shard(g,x,y,3+q*8,1.2,-.18,'#ffdb76');g.restore();
    }
    // Diffuse hot gas and embers at impact rather than a flat cut.
    for(let i=0;i<6;i++){
      const q=((time*.8+i*.19)%1+1)%1;
      g.save();g.globalAlpha*=.5*(1-q);g.fillStyle=i%2?'#f28432':'#e75a26';
      g.beginPath();g.ellipse(d+(q-.2)*width*.7,Math.sin(i*5+time*8)*width*(.35+q*.5),width*(.18+q*.24),width*(.11+q*.19),i*.4,0,TAU);g.fill();g.restore();
    }
    g.restore();
  }
  function projectile(g,pr,time=0){
    if(pr.kind==='dragon_breath'&&pr.flameSlice){
      const speed=Math.hypot(pr.vx,pr.vy)||1;
      const len=Math.min(pr.visualTravel??0,pr.flameLength||100);
      const width=pr.visual==='gold_dragon_head'?17:10;
      if(len>0)dragonFlame(g,pr.x-pr.vx/speed*len,pr.y-pr.vy/speed*len,pr.x,pr.y,time,width,.95);
      return true;
    }
    const fire=['dragon_breath','hero_fireball','ember'].includes(pr.kind)||['dragon_body','gold_dragon_body'].includes(pr.visual);
    const magic=pr.kind==='holy_bolt'||['shock','poison','fire'].includes(pr.profile)&&!['maiden_chain','anchor_volley_bolt','hero_arrow','tether_arrow','arrow_rain','goblin_glue'].includes(pr.kind);
    if(!fire&&!magic)return false;
    const speed=Math.hypot(pr.vx,pr.vy)||1,angle=Math.atan2(pr.vy,pr.vx),size=pr.kind==='hero_fireball'?1.3:pr.kind==='ember'?.7:1;
    const tail=Math.min(pr.visualTravel??20,fire?35*size:24),seed=(pr.startX??pr.x)*.1+(pr.startY??pr.y)*.3;
    g.save();g.translate(pr.x,pr.y);g.rotate(angle);g.scale(size,size);
    if(fire){
      for(let i=5;i>=0;i--){const q=i/5,x=-tail*q/size,y=Math.sin(time*26+i*1.8+seed)*q*3;
        disk(g,x,y,9*(1-q*.65),'#ef6327',.5*(1-q*.6),true);
        shard(g,x-1,y,(8+q*9),3*(1-q*.7),Math.sin(time*21+i)*.12,i%2?'#d95625':'#ef8a36');}
      disk(g,0,0,14,'#ed7030',.55,true);disk(g,1,0,6,'#ffdb83',1,true);shard(g,1,0,9,2.1,0,'#fff1b4');
    }else if(pr.profile==='shock'){
      bolt(g,[[-tail,Math.sin(time*39)*3],[-tail*.5,-3],[0,0]],.8);disk(g,0,0,12,'#43a9e9',.6,true);disk(g,0,0,4,'#d9fcff',1,true);
    }else if(pr.profile==='poison'){
      for(let i=3;i>=0;i--)disk(g,-tail*i/3,Math.sin(time*8+i)*2,5+i,'#82659d',.5-i*.1);
      disk(g,0,0,7,'#afc67b',.7);shard(g,0,0,6,1.8,0,'#e1dba0');
    }else{
      disk(g,0,0,14,'#d1bc71',.45,true);shard(g,-tail*.35,0,tail,2,0,'#ccb77d');shard(g,0,0,10,2.5,0,'#fff1c2');
    }g.restore();return true;
  }
  function zone(g,z,time=0){
    const charging=z.fuse>0,ground=z.visual==='ground_slam',fade=charging?1:clamp(z.life/.3),r=z.radius;
    g.save();g.translate(z.x,z.y);g.globalAlpha*=fade;
    if(z.visual==='corona_heat'){
      const pulse=.5+.5*Math.sin(time*7);
      g.fillStyle='rgba(224,105,35,.08)';g.strokeStyle='rgba(255,177,77,.65)';g.lineWidth=2;
      g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.stroke();
      for(let i=0;i<6;i++){const a=i*TAU/6+time*.35;disk(g,Math.cos(a)*r*.82,Math.sin(a)*r*.82-4*pulse,2+pulse,'#ffc36b',.7);}
    }else if(charging){
      const p=clamp(1-z.fuse/(z.warningDuration||.9));g.fillStyle='rgba(174,55,28,.15)';g.strokeStyle='#e89b59';g.lineWidth=1.4;
      g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.stroke();
      g.lineWidth=2.6;g.strokeStyle='#ffce81';g.beginPath();g.arc(0,0,r,-Math.PI/2,-Math.PI/2+TAU*p);g.stroke();
      disk(g,0,0,r*.7,'#bd4b22',.16+p*.12);
    }else if(ground){
      const p=clamp(1-z.life/(z.maxLife||.28));
      for(let i=0;i<14;i++){const a=i*TAU/14+noise(i)*.4,rr=r*(.2+p*.72)*(.4+noise(i*7)*.6);
        const x=Math.cos(a)*rr,y=Math.sin(a)*rr;disk(g,x,y,7+p*(8+noise(i*3)*10),'#ad9478',.16+noise(i)*.12);
        shard(g,x,y,2+noise(i*4)*4,.8+noise(i+8),a,'#b5a083');
        if(p<.65){g.strokeStyle='#83715f';g.lineWidth=.9;g.beginPath();g.moveTo(Math.cos(a)*rr*.5,Math.sin(a)*rr*.5);g.lineTo(x,y);g.stroke();}}
    }else{
      g.fillStyle='rgba(122,48,22,.12)';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
      for(let i=0;i<9;i++){const a=i*2.4,rr=Math.sqrt((i+.5)/9)*r*.8;g.save();g.translate(Math.cos(a)*rr,Math.sin(a)*rr);flame(g,(time*1.7+i*.137)%1,i+z.x,.6);g.restore();}
    }g.restore();
  }
  // Restore shared impact-wave renderer used by the main map and sprite layer.
  function waves(g,state){
    for(const w of state.shockWaves||[]){const t=clamp(1-w.life/(w.max??w.maxLife??.45)),r=w.radius*(.2+t*.8),physical=w.color==='#ddbd88';
      g.save();g.translate(w.x,w.y);g.globalAlpha*=Math.pow(1-t,1.6);
      if(w.visual==='arrow_rain'){
        for(let i=0;i<12;i++){const a=i*2.4,rr=w.radius*Math.sqrt((i+.5)/12)*.8,x=Math.cos(a)*rr,y=Math.sin(a)*rr;
          shard(g,x,y-9*(1-t),18*(1-t)+2,.7,1.25,'#d1d6bd');disk(g,x,y,4+t*5,'#b39b76',.3*(1-t));}
      }else if(physical){for(let i=0;i<14;i++){const a=i*TAU/14;disk(g,Math.cos(a)*r,Math.sin(a)*r,5+t*7,'#b49b7d',.25);shard(g,Math.cos(a)*r,Math.sin(a)*r,3,1,a,'#cdb18b');}}
      else for(let i=0;i<9;i++){const a=i*TAU/9,pts=[];for(let j=0;j<5;j++){const q=a+j*.07,rr=r+(noise(i*7+j+Math.floor(t*15))-.5)*8;pts.push([Math.cos(q)*rr,Math.sin(q)*rr]);}bolt(g,pts,(1-t)*.8);}
      g.restore();
    }
    for(const w of state.healWaves||[]){const t=clamp(1-w.life/(w.max??w.maxLife??.45)),color=w.color||'#7affb5',r=w.radius;
      g.save();g.translate(w.x,w.y);g.globalAlpha*=Math.pow(1-t,1.3);
      if(color==='#9c6bff'){mist(g,t,w.x*.3,r*.85,'#765482',.8);}
      else if(['#ff8c3a','#ffb865'].includes(color)){for(let i=0;i<7;i++){const a=i*TAU/7;g.save();g.translate(Math.cos(a)*r*t*.7,Math.sin(a)*r*t*.7);flame(g,t,i,.7);g.restore();}}
      else{
        g.strokeStyle=color;g.lineWidth=1.8;g.beginPath();g.ellipse(0,0,r*(.3+t*.7),r*(.3+t*.7)*.65,0,0,TAU);g.stroke();
        for(let i=0;i<10;i++){const a=i*2.4,rr=r*(.25+t*.6);disk(g,Math.cos(a)*rr,Math.sin(a)*rr*.65-t*14,3,color,.7,true);}
      }g.restore();
    }
  }
  function beams(g,state){
    for(const b of state.beams||[]){
      const t=clamp(1-b.life/b.max),dx=b.bx-b.ax,dy=b.by-b.ay,d=Math.hypot(dx,dy);
      if(d<.01)continue;
      const fade=Math.pow(1-t,1.5),poison=b.color==='#7aff9e';
      const glowCol=poison?'#7ca85e':b.color||'#e6bd71';
      const coreCol=poison?'#e6f5c4':'#fff8dc';
      const w=(poison?7.5:5)*(1-t*.72);
      g.save();g.translate(b.ax,b.ay);g.rotate(Math.atan2(dy,dx));g.globalAlpha*=fade;
      if(!poison)g.globalCompositeOperation='lighter';
      // Outer bloom shaft
      g.fillStyle=glowCol;g.globalAlpha*=poison?.42:.35;
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(d*.5,-w*1.9,d,0);g.quadraticCurveTo(d*.5,w*1.9,0,0);g.fill();
      // Mid luminous body
      g.globalAlpha/=(poison?.42:.35);g.globalAlpha*=.82;
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(d*.5,-w,d,0);g.quadraticCurveTo(d*.5,w,0,0);g.fill();
      // Crisp hot core
      g.fillStyle=coreCol;g.globalAlpha*=.95;
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(d*.5,-w*.42,d,0);g.quadraticCurveTo(d*.5,w*.42,0,0);g.fill();
      // Muzzle flare & seeded energy motes along shaft
      disk(g,0,0,7*(1-t*.5),glowCol,.55,!poison);
      for(let i=0;i<5;i++){
        const q=(i+.5)/5,px=d*q,py=Math.sin(i*2.7+t*11)*(w*.7+1.5);
        disk(g,px,py,poison?5:3.2,glowCol,.24*(1-t),!poison);
        shard(g,px,py,(3+noise(i*7)*5)*(1-t),.7,0,coreCol);
      }
      // Impact flare & micro-shards
      disk(g,d,0,15*(1-t*.45),glowCol,.62,!poison);
      disk(g,d,0,6*(1-t*.5),coreCol,.9,!poison);
      for(let i=0;i<4;i++){
        const a=(i-.5*3)*.65+t*2;
        shard(g,d+Math.cos(a)*4,Math.sin(a)*4,6*(1-t)+1.5,.9,a,coreCol);
      }
      g.restore();
    }
  }
  function wet(g,z,time=0){
    const alpha=clamp(z.life/1.1),charged=(z.electricTime||0)>0;
    g.save();g.translate(z.x,z.y);g.globalAlpha*=alpha;
    g.fillStyle=charged?'rgba(62,175,218,.28)':'rgba(78,158,186,.22)';
    g.strokeStyle=charged?'rgba(130,234,255,.72)':'rgba(155,216,225,.48)';
    g.lineWidth=charged?1.6:1.1;
    g.beginPath();g.ellipse(0,0,z.radius,z.radius*.62,0,0,TAU);g.fill();g.stroke();
    // Subtle inner depth & flowing sheen
    g.fillStyle=charged?'rgba(110,224,255,.16)':'rgba(145,218,232,.12)';
    g.beginPath();g.ellipse(-z.radius*.12,-z.radius*.06,z.radius*.66,z.radius*.38,0,0,TAU);g.fill();
    for(let i=0;i<9;i++){const a=i*2.4,rr=z.radius*Math.sqrt((i+.5)/9)*.8,x=Math.cos(a)*rr,y=Math.sin(a)*rr*.6;
      const p=(time*1.55+i*.173)%1;
      g.save();g.globalAlpha*=(1-p)*.48;g.strokeStyle=charged?'#9ef2ff':'#c4ebef';
      g.beginPath();g.ellipse(x,y,2+p*7,1+p*3.2,0,0,TAU);g.stroke();g.restore();
      if(charged){const q=Math.floor(time*18);if(noise(q*11+i)>.30){
        const pts=[];for(let j=0;j<6;j++)pts.push([x-14+j*5.5,y+(noise(q*17+i*7+j)-.5)*11]);bolt(g,pts,.82);
        const b=pts[3];bolt(g,[b,[b[0]-4,b[1]-5],[b[0]+2,b[1]-9]],.52);disk(g,pts[2][0],pts[2][1],10,'#6be3ff',.18,true);
      }}
    }g.restore();
  }
  // The water current already has three authored lightning shapes per tile.
  // Reuse those exact shapes instead of rebuilding/stroking every branch at
  // display frequency. Ripples, glow pulses and scrolling caustics stay live.
  const waterArcTiles=new Map();
  function paintWaterArc(g,cx,cy,T,seed,frame,mask,alpha){
    const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
    const rays=dirs.filter((d,i)=>mask&(1<<i));
    const reach=(mask?T*.5:T*.34),amp=T*.075;
    const hub=[cx+(frame-1)*T*.09,cy+Math.sin(frame*2.1+seed)*T*.1];
    (rays.length?rays:dirs.slice(0,2)).forEach(([dx,dy],k)=>{
      const ex=cx+dx*reach,ey=cy+dy*reach,pts=[hub];
      for(let j=1;j<5;j++){const f=j/5,jitter=((j+frame+k)%2?1:-1)*amp*(.55+noise(seed+frame*23+k*7+j)*.7);pts.push([hub[0]+(ex-hub[0])*f-dy*jitter,hub[1]+(ey-hub[1])*f+dx*jitter]);}
      pts.push([ex,ey]);bolt(g,pts,alpha);
      const q=pts[2],side=frame===1?-1:1;
      bolt(g,[q,[q[0]+dx*T*.09-dy*side*T*.13,q[1]+dy*T*.09+dx*side*T*.13],[q[0]+dx*T*.19-dy*side*T*.11,q[1]+dy*T*.19+dx*side*T*.11]],alpha*.76);
    });
    const side=frame===1?-1:1;
    bolt(g,[[cx-T*.27,cy+side*T*.25],[cx-T*.1,cy+side*T*.13],[cx+T*.05,cy+side*T*.26],[cx+T*.23,cy+side*T*.15]],alpha*.8);
  }
  function drawWaterArc(g,it,T,frame,mask,alpha){
    const cx=it.x+T*.5,cy=it.y+T*.5;
    // Fading water must retain its exact per-stroke opacity semantics.
    if(!root.document||!g.drawImage||g.globalAlpha!==1||g.globalCompositeOperation!=='source-over'){
      paintWaterArc(g,cx,cy,T,it.seed,frame,mask,alpha);return;
    }
    const matrix=g.getTransform?.(),scale=matrix&&Math.max(Math.abs(matrix.a),Math.abs(matrix.d))>1?2:1;
    const variant=((it.c*7+it.r*13)&7);
    const qAlpha=Math.max(0.25,Math.min(1,Math.round(alpha*4)/4));
    const key=[T,variant,frame,mask,qAlpha,scale].join(':');
    const pad=8,size=T+pad*2;
    let tex=waterArcTiles.get(key);
    if(!tex){
      tex=root.document.createElement('canvas');tex.width=tex.height=Math.ceil(size*scale);
      const p=tex.getContext('2d');p.scale(scale,scale);
      paintWaterArc(p,pad+T*.5,pad+T*.5,T,variant*17.3+5.1,frame,mask,qAlpha);
      waterArcTiles.set(key,tex);
      if(waterArcTiles.size>512)waterArcTiles.delete(waterArcTiles.keys().next().value);
    }else{waterArcTiles.delete(key);waterArcTiles.set(key,tex);}
    g.drawImage(tex,it.x-pad,it.y-pad,size,size);
  }
  // Cache the water silhouette only. Animation and electrical strength remain live.
  const waterSilhouetteCache=new Map();
  function waterSheet(g,zones,time=0,state=null,electricTime=time,view=null){
    const valid=(zones||[]).filter(z=>z&&z.life>0);
    if(!valid.length)return;
    const T=root.DungeonMap?.TILE||96;
    const gates=state?.gates||[];
    const map=state?.map;
    let furnitureById=null;
    if(map?.homeFurniture?.length){
      furnitureById=new Map();
      for(let i=0;i<map.homeFurniture.length;i++){const f=map.homeFurniture[i];if(f&&!f.removed&&f.hp>0)furnitureById.set(f.id,f);}
    }
    const solidMemo=new Map();
    const checkSolid=(c,r)=>{
      if(map?.tiles&&root.DungeonMap?.getCell){
        const tile=root.DungeonMap.getCell(map,c,r);
        if(!tile)return true;
        if(tile.wall){
          if(tile.furnitureId&&furnitureById){
            const f=furnitureById.get(tile.furnitureId);
            if(f&&!['hearth','stove'].includes(f.type))return false;
          }
          return true;
        }
      }
      const cx=(c+0.5)*T,cy=(r+0.5)*T;
      for(const gt of gates){
        if(gt.closed&&gt.hp>0&&cx>=gt.x&&cx<=gt.x+gt.w&&cy>=gt.y&&cy<=gt.y+gt.h)return true;
      }
      return false;
    };
    const isSolid=(c,r)=>{const key=`${c},${r}`;if(!solidMemo.has(key))solidMemo.set(key,checkSolid(c,r));return solidMemo.get(key);};
    const frozen=new Set((state?.iceZones||[]).filter(q=>q.life>0&&q.frozenFromWater).map(q=>`${Math.floor(q.x/T)},${Math.floor(q.y/T)}`));
    const cellMap=new Map();
    let sumLife=0;
    for(const z of valid){
      sumLife+=clamp(z.life/3);
      const cc=Math.floor(z.x/T),rr=Math.floor(z.y/T);
      const charged=(z.electricTime||0)>0;
      const addCell=(c,r)=>{
        const k=`${c},${r}`;
        if(frozen.has(k)||isSolid(c,r)||root.DungeonMap?.isRaisedBatRoost(map,c,r))return;
        const prev=cellMap.get(k);
        if(!prev)cellMap.set(k,{c,r,z,charged});
        else if(charged&&(!prev.charged||(z.electricPower??2)>(prev.z.electricPower??2))){prev.charged=true;prev.z=z;}
      };
      addCell(cc,rr);
      if(z.rain||z.radius>T*0.72){
        const span=Math.ceil(z.radius/T);
        for(let dr=-span;dr<=span;dr++)for(let dc=-span;dc<=span;dc++){
          if(dc===0&&dr===0)continue;
          const cx=(cc+dc+0.5)*T,cy=(rr+dr+0.5)*T;
          if(Math.hypot(cx-z.x,cy-z.y)<=z.radius+10)addCell(cc+dc,rr+dr);
        }
      }
    }
    if(!cellMap.size)return;
    const hasWet=(c,r)=>cellMap.has(`${c},${r}`);
    const R=20;
    const cells=[];
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    for(const item of cellMap.values()){
      const {c,r}=item;
      // Keep the full connectivity map, but skip paint work wholly offscreen.
      if(view&&(c*T>view.right+T||(c+1)*T<view.left-T||r*T>view.bottom+T||(r+1)*T<view.top-T))continue;
      const wN=hasWet(c,r-1),wS=hasWet(c,r+1),wW=hasWet(c-1,r),wE=hasWet(c+1,r);
      const sN=isSolid(c,r-1),sS=isSolid(c,r+1),sW=isSolid(c-1,r),sE=isSolid(c+1,r);
      const rTL=(!wN&&!sN&&!wW&&!sW)?R:0;
      const rTR=(!wN&&!sN&&!wE&&!sE)?R:0;
      const rBR=(!wS&&!sS&&!wE&&!sE)?R:0;
      const rBL=(!wS&&!sS&&!wW&&!sW)?R:0;
      cells.push({...item,wN,wS,wW,wE,rTL,rTR,rBR,rBL,x:c*T,y:r*T,seed:c*13.7+r*29.3});
      minX=Math.min(minX,c*T);minY=Math.min(minY,r*T);
      maxX=Math.max(maxX,(c+1)*T);maxY=Math.max(maxY,(r+1)*T);
    }
    if(!cells.length)return;
    const traceWaterCells=(p=g)=>{
      if(p===g)g.beginPath();
      for(const it of cells){
        if(p.roundRect){
          p.roundRect(it.x-0.5,it.y-0.5,T+1,T+1,[it.rTL,it.rTR,it.rBR,it.rBL]);
        }else{
          p.rect(it.x-0.5,it.y-0.5,T+1,T+1);
        }
      }
    };
    let silhouette=null;
    if(typeof root.Path2D==='function'&&root.Path2D.prototype.roundRect&&g.roundRect){
      const key=T+'|'+cells.map(it=>[it.c,it.r,it.rTL,it.rTR,it.rBR,it.rBL].join(',')).join(';');
      silhouette=waterSilhouetteCache.get(key);
      if(!silhouette){silhouette=new root.Path2D();traceWaterCells(silhouette);waterSilhouetteCache.set(key,silhouette);if(waterSilhouetteCache.size>8)waterSilhouetteCache.delete(waterSilhouetteCache.keys().next().value);}
    }
    const alphaScale=clamp(sumLife/valid.length);
    g.save();
    g.globalAlpha*=alphaScale;
    // 1. Single unified seamless water body (zero internal seams).
    g.fillStyle='rgba(36,138,184,0.42)';
    if(silhouette)g.fill(silhouette,'nonzero');else{traceWaterCells();g.fill('nonzero');}
    // 2. Clipped interior caustics, flow streaks, ripples & electricity.
    const anyFlowing=[...cellMap.values()].some(it=>it.z.flowing);
    g.save();
    if(silhouette)g.clip(silhouette,'nonzero');else{traceWaterCells();g.clip('nonzero');}
    g.fillStyle=anyFlowing?'rgba(195,244,255,0.09)':'rgba(195,244,255,0.05)';
    const shift=((time*(anyFlowing?18:2.5))%140);
    g.beginPath();
    for(let d=Math.floor((minX+minY)/140)*140-140+shift;d<=maxX+maxY+140;d+=140){
      g.moveTo(d-minY-20,minY-16);g.lineTo(d-minY-5,minY-16);
      g.lineTo(d-maxY-5,maxY+16);g.lineTo(d-maxY-20,maxY+16);
      g.closePath();
    }
    g.fill();
    const hubGlows=[];
    const denseWater=cells.length>48;
    for(const it of cells){
      const z=it.z,cx=it.x+T*0.5,cy=it.y+T*0.5;
      const tile=map?.tiles&&root.DungeonMap?.getCell?root.DungeonMap.getCell(map,it.c,it.r):null;
      const convActive=!!(tile?.conveyor&&!tile.conveyorOff&&tile.conveyorPowered!==false);
      if(it.charged){
        const pulse=(0.12+0.08*Math.sin(electricTime*9+it.seed))*Math.max(.12,Math.min(1,(z.electricPower??2)/8));
        g.fillStyle=`rgba(90,224,255,${pulse.toFixed(2)})`;
        g.fillRect(it.x,it.y,T,T);
      }
      if(convActive){
        const cv={E:[1,0],S:[0,1],W:[-1,0],N:[0,-1]}[tile.conveyor]||[1,0];
        const ux=cv[0],uy=cv[1],px=-uy,py=ux;
        g.lineWidth=1.6;g.lineCap='round';
        const streakCount=denseWater?2:4;
        for(let k=0;k<streakCount;k++){
          const p=((time*1.75+k*(1/streakCount)+it.seed)%1+1)%1;
          const sx=(p-0.5)*T*0.78,sy=(k-(streakCount-1)*0.5)*16+Math.sin(time*4+k)*2.5;
          g.strokeStyle=`rgba(205,248,255,${(Math.sin(p*Math.PI)*0.40).toFixed(2)})`;
          g.beginPath();
          g.moveTo(cx+ux*(sx-10)+px*sy,cy+uy*(sx-10)+py*sy);
          g.lineTo(cx+ux*(sx+10)+px*sy,cy+uy*(sx+10)+py*sy);
          g.stroke();
        }
      }else if(z.flowing&&(z.flowDirX||z.flowDirY)){
        const fd=Math.hypot(z.flowDirX||0,z.flowDirY||0)||1;
        const ux=(z.flowDirX||0)/fd,uy=(z.flowDirY||0)/fd,px=-uy,py=ux;
        g.lineWidth=1.5;g.lineCap='round';
        const streakCount=denseWater?2:3;
        for(let k=0;k<streakCount;k++){
          const p=((time*1.35+k*(1/streakCount)+it.seed)%1+1)%1;
          const sx=(p-0.5)*T*0.68,sy=(k-(streakCount-1)*0.5)*18+Math.sin(time*3+k)*3;
          g.strokeStyle=`rgba(216,248,255,${(Math.sin(p*Math.PI)*0.30).toFixed(2)})`;
          g.beginPath();
          g.moveTo(cx+ux*(sx-9)+px*sy,cy+uy*(sx-9)+py*sy);
          g.lineTo(cx+ux*(sx+9)+px*sy,cy+uy*(sx+9)+py*sy);
          g.stroke();
        }
      }
      if(z.flowing||it.charged||convActive){
        const ripCount=denseWater?1:2;
        for(let k=0;k<ripCount;k++){
          const p=((time*0.95+k*0.5+it.seed*0.4)%1+1)%1;
          const rx=cx+(noise(it.seed+k*11)-0.5)*T*0.55;
          const ry=cy+(noise(it.seed+k*17)-0.5)*T*0.50;
          g.strokeStyle=it.charged?`rgba(165,244,255,${((1-p)*0.55).toFixed(2)})`:`rgba(204,244,252,${((1-p)*0.32).toFixed(2)})`;
          g.lineWidth=1.1;
          g.beginPath();g.ellipse(rx,ry,3+p*11,2+p*7,0,0,TAU);g.stroke();
        }
      }
      if(it.charged){
        // Connected branching surface arcs spanning the charged tiles.
        const frame=((Math.floor(electricTime*8)+it.c+it.r*2)%3+3)%3;
        const strength=Math.max(.125,Math.min(1,(z.electricPower??2)/8));
        const alpha=.18+.82*strength;
        const chargedAt=(c,r)=>cellMap.get(`${c},${r}`)?.charged===true;
        const mask=(chargedAt(it.c+1,it.r)?1:0)|(chargedAt(it.c-1,it.r)?2:0)|(chargedAt(it.c,it.r+1)?4:0)|(chargedAt(it.c,it.r-1)?8:0);
        drawWaterArc(g,it,T,frame,mask,alpha);
        hubGlows.push({x:cx+(frame-1)*T*.09,y:cy+Math.sin(frame*2.1+it.seed)*T*.1,r:T*.13,a:.14+.16*strength});
      }
    }
    if(hubGlows.length){
      const glowColor='#6be3ff';
      let tex=textures.get(glowColor);
      if(!tex&&root.document){
        tex=root.document.createElement('canvas');tex.width=tex.height=64;
        const c=tex.getContext('2d'),q=c.createRadialGradient(32,32,0,32,32,32);
        q.addColorStop(0,glowColor);q.addColorStop(.24,glowColor);q.addColorStop(1,glowColor+'00');
        c.fillStyle=q;c.fillRect(0,0,64,64);textures.set(glowColor,tex);
      }
      if(tex){
        g.save();
        const baseA=g.globalAlpha;
        g.globalCompositeOperation='lighter';
        for(const h of hubGlows){g.globalAlpha=baseA*h.a;g.drawImage(tex,h.x-h.r,h.y-h.r,h.r*2,h.r*2);}
        g.restore();
      }else{
        for(const h of hubGlows)disk(g,h.x,h.y,h.r,glowColor,h.a,true);
      }
    }
    g.restore();
    // 3. Outer-boundary-only shoreline meniscus (never strokes internal shared edges).
    g.strokeStyle='rgba(186,238,252,0.55)';
    g.lineWidth=2;
    g.lineCap='round';
    g.beginPath();
    for(const it of cells){
      const x0=it.x+1,y0=it.y+1,x1=it.x+T-1,y1=it.y+T-1;
      if(!it.wN){g.moveTo(x0+it.rTL,y0);g.lineTo(x1-it.rTR,y0);}
      if(!it.wS){g.moveTo(x0+it.rBL,y1);g.lineTo(x1-it.rBR,y1);}
      if(!it.wW){g.moveTo(x0,y0+it.rTL);g.lineTo(x0,y1-it.rBL);}
      if(!it.wE){g.moveTo(x1,y0+it.rTR);g.lineTo(x1,y1-it.rBR);}
      if(it.rTL>0){g.moveTo(x0,y0+it.rTL);g.arc(x0+it.rTL,y0+it.rTL,it.rTL,Math.PI,Math.PI*1.5);}
      if(it.rTR>0){g.moveTo(x1-it.rTR,y0);g.arc(x1-it.rTR,y0+it.rTR,it.rTR,Math.PI*1.5,TAU);}
      if(it.rBR>0){g.moveTo(x1,y1-it.rBR);g.arc(x1-it.rBR,y1-it.rBR,it.rBR,0,Math.PI*0.5);}
      if(it.rBL>0){g.moveTo(x0+it.rBL,y1);g.arc(x0+it.rBL,y1-it.rBL,it.rBL,Math.PI*0.5,Math.PI);}
    }
    g.stroke();
    g.restore();
  }
  function doorWaterSeepage(g,state,time=0){
    if(!state?.gates?.length||!state?.wetZones?.length)return;
    const T=root.DungeonMap?.TILE||96;
    const activeWet=state.wetZones.filter(z=>z&&z.life>0);
    if(!activeWet.length)return;
    const hasWaterAt=(px,py)=>{
      for(const w of activeWet){
        if(Math.hypot(px-w.x,py-w.y)<=Math.max(w.radius,T*0.58))return true;
      }
      return false;
    };
    for(const gt of state.gates){
      if(!gt.closed||gt.hp<=0)continue;
      const vertical=gt.h>gt.w,cx=gt.x+gt.w*0.5,cy=gt.y+gt.h*0.5;
      const off=T*0.52;
      const sideA=vertical?hasWaterAt(gt.x-off,cy):hasWaterAt(cx,gt.y-off);
      const sideB=vertical?hasWaterAt(gt.x+gt.w+off,cy):hasWaterAt(cx,gt.y+gt.h+off);
      if(sideA===sideB)continue;
      const drySign=sideA?1:-1;
      const seamX=vertical?(drySign>0?gt.x+gt.w:gt.x):cx;
      const seamY=vertical?cy:(drySign>0?gt.y+gt.h:gt.y);
      const span=Math.max(gt.w,gt.h)*0.72;
      g.save();
      g.translate(seamX,seamY);
      if(!vertical)g.rotate(Math.PI/2);
      // Local +X points toward the dry exterior; Y spans along the door seam.
      g.fillStyle='rgba(95,188,218,0.42)';
      g.beginPath();g.ellipse(drySign*4,0,6,span*0.44,0,0,TAU);g.fill();
      for(let i=0;i<5;i++){
        const p=((time*1.15+i*0.21)%1+1)%1;
        const yOff=((i-2)/2.2)*span*0.42+Math.sin(time*2.3+i*1.9)*3;
        const reach=10+p*16;
        const fade=Math.sin(p*Math.PI);
        g.strokeStyle=`rgba(148,224,244,${(fade*0.56).toFixed(2)})`;
        g.lineWidth=1.7;g.lineCap='round';
        g.beginPath();
        g.moveTo(drySign*2,yOff);
        g.quadraticCurveTo(drySign*reach*0.55,yOff+Math.sin(i*3+p*4)*2.5,drySign*reach,yOff);
        g.stroke();
        g.fillStyle=`rgba(205,244,255,${(fade*0.68).toFixed(2)})`;
        g.beginPath();g.ellipse(drySign*reach,yOff,2.2,1.5,0,0,TAU);g.fill();
      }
      g.restore();
    }
  }
  const actorWaterTrack=new WeakMap();
  function waterActorRipples(g,state,time=0){
    const activeWet=(state?.wetZones||[]).filter(z=>z&&z.life>0);
    if(!activeWet.length)return;
    const actors=[];
    for(const h of state.heroes||[]){
      if(h.active&&!h.ko&&!h.escaped&&h.hp>0&&!h.pitState&&!h.railRide)actors.push({key:h,x:h.x,y:h.y,flying:false});
    }
    const sc=state.prepScout;
    if(sc&&sc.hp>0&&!['escaped','intercepted'].includes(sc.status))actors.push({key:sc,x:sc.x,y:sc.y,flying:false});
    for(const m of state.monsters||[]){
      if(m.bodyHp>0&&!m.awayOnRaid&&!m.pitState&&!m.ceilingRailId){
        const flying=!!(m.airborne||['air','dive','glide'].includes(m.flightState));
        actors.push({key:m,x:m.x,y:m.y,flying});
      }
    }
    for(const b of state.boulders||[]){
      if(b.life>0&&!b.airborne&&!b.pitState&&!b.docked&&!b.ceilingRailId){
        actors.push({key:b,x:b.x,y:b.y,flying:false,boulder:true,radius:b.radius||28});
      }
    }
    for(const b of state.detachedBombs||[])if(b.timer>0&&!(b.z>6))actors.push({key:b,x:b.x,y:b.y,flying:false});
    for(const tr of state.traps||[]){const b=tr.frostBomb;if(b&&b.phase==='rolling')actors.push({key:b,x:b.x,y:b.y,flying:false});}
    for(const m of state.reflectors||[])if(m.hp>0&&!m.ceilingRailId)actors.push({key:m,x:m.x,y:m.y,flying:false});
    for(const a of [...(state.corpses||[]),...(state.pickups||[])]){
      if(!a.ashed&&!a.ceilingRailId&&!a.pitState&&Math.hypot(a.vx||a.iceVx||0,a.vy||a.iceVy||0)>1)
        actors.push({key:a,x:a.x,y:a.y,flying:false});
    }
    const T=root.DungeonMap?.TILE||96;
    for(const p of state.toyPistons||[]){
      if(p.integrity===0)continue;
      const ext=p.extension||0,px=(p.c+0.5)*T+(p.dirX||0)*(T/2+ext*32+2),py=(p.r+0.5)*T+(p.dirY||0)*(T/2+ext*32+2);
      if(root.DungeonSim?.isPointOnIce?.(state,px,py,0)||!activeWet.some(w=>Math.hypot(px-w.x,py-w.y)<=w.radius+16))continue;
      const prevExt=actorWaterTrack.get(p);
      let movingUntil=prevExt?.movingUntil||0;
      if(prevExt&&Math.abs(ext-prevExt.ext)>0.015||!prevExt&&ext>0)movingUntil=time+0.25;
      actorWaterTrack.set(p,{ext,movingUntil});
      if(time<movingUntil){
        g.save();g.translate(px,py+4);
        for(let rIdx=0;rIdx<2;rIdx++){
          const rp=((time*2.6+rIdx*0.5)%1+1)%1;
          g.strokeStyle=`rgba(205,248,255,${((1-rp)*0.70).toFixed(2)})`;
          g.lineWidth=1.6*(1-rp*0.35);
          g.beginPath();g.ellipse(0,0,10+rp*22,7+rp*14,0,0,TAU);g.stroke();
        }
        for(let i=0;i<4;i++){
          const q=((time*3.5+i/4)%1+1)%1,side=i%2?1:-1;
          g.fillStyle=`rgba(220,250,255,${((1-q)*.8).toFixed(2)})`;
          g.beginPath();g.ellipse(side*(6+q*18),-Math.sin(q*Math.PI)*13,2,1.4,0,0,TAU);g.fill();
        }
        g.restore();
      }
    }
    if((state.bossHp||0)>0&&Number.isFinite(state.bossX)&&Number.isFinite(state.bossY)){
      actors.push({key:state,x:state.bossX,y:state.bossY,flying:false});
    }
    for(const a of actors){
      const inWater=!root.DungeonSim?.isPointOnIce?.(state,a.x,a.y,0)&&activeWet.some(w=>Math.hypot(a.x-w.x,a.y-w.y)<=w.radius+10);
      if(!inWater)continue;
      const prev=actorWaterTrack.get(a.key);
      let movingUntil=prev?.movingUntil||0;
      if(prev&&Math.hypot(a.x-prev.x,a.y-prev.y)>0.35){
        movingUntil=time+0.25;
      }
      actorWaterTrack.set(a.key,{x:a.x,y:a.y,movingUntil});
      const moving=time<movingUntil;
      const seed=Math.floor(a.x*0.07+a.y*0.11);
      g.save();g.translate(a.x,a.y+(a.flying?10:a.boulder?a.radius*.45:8));
      if(a.flying){
        // Flying golems create soft concentric wind-downwash ripples on the water surface (no splashes).
        const count=moving?3:2;
        const speed=moving?1.45:0.85;
        const reach=moving?28:18;
        for(let rIdx=0;rIdx<count;rIdx++){
          const p=((time*speed+rIdx/count+seed*0.11)%1+1)%1;
          g.strokeStyle=`rgba(196,244,255,${((1-p)*(moving?0.52:0.36)).toFixed(2)})`;
          g.lineWidth=1.4*(1-p*0.35);
          g.beginPath();g.ellipse(0,0,10+p*reach,(10+p*reach)*0.62,0,0,TAU);g.stroke();
        }
      }else if(moving){
        const rBase=a.boulder?Math.max(14,a.radius*.85):8,rSpan=a.boulder?Math.max(26,a.radius*.55):18,dCount=a.boulder?6:4;
        for(let rIdx=0;rIdx<2;rIdx++){
          const p=((time*2.2+rIdx*0.5+seed*0.13)%1+1)%1;
          g.strokeStyle=`rgba(202,246,255,${((1-p)*0.72).toFixed(2)})`;
          g.lineWidth=1.6*(1-p*0.35);
          g.beginPath();g.ellipse(0,0,rBase+p*rSpan,(rBase+p*rSpan)*0.62,0,0,TAU);g.stroke();
        }
        for(let d=0;d<dCount;d++){
          const dp=((time*2.9+d/dCount+seed*0.17)%1+1)%1;
          const ang=d*(TAU/dCount)+time*2.5;
          const dist=(a.boulder?Math.max(10,a.radius*.85):6)+dp*14;
          const dx=Math.cos(ang)*dist,dy=Math.sin(ang)*dist*0.55-Math.sin(dp*Math.PI)*7;
          g.fillStyle=`rgba(222,250,255,${((1-dp)*0.85).toFixed(2)})`;
          g.beginPath();g.ellipse(dx,dy,2.2*(1-dp*0.3),1.5*(1-dp*0.3),ang,0,TAU);g.fill();
        }
      }else{
        const p=((time*0.85+seed*0.19)%1+1)%1;
        g.strokeStyle=`rgba(194,240,252,${((1-p)*0.42).toFixed(2)})`;
        g.lineWidth=1.1;
        g.beginPath();g.ellipse(0,0,7+p*10,4+p*6,0,0,TAU);g.stroke();
      }
      g.restore();
    }
  }
  function waterSplashes(g,splashes){
    for(const sp of splashes||[]){
      if(!sp||!(sp.life>0))continue;
      const p=clamp(1-sp.life/(sp.maxLife||0.55)),inFade=Math.min(1,p/0.12+0.25),fade=(1-p)*inFade,sc=sp.scale||1;
      g.save();g.translate(sp.x,sp.y);
      const r1=(14+p*30)*sc,r2=(8+p*20)*sc;
      g.strokeStyle=`rgba(205,246,255,${(fade*0.78).toFixed(2)})`;
      g.lineWidth=2.0*(1-p*0.4);
      g.beginPath();g.ellipse(0,0,r1,r1*0.68,0,0,TAU);g.stroke();
      g.strokeStyle=`rgba(142,226,250,${(fade*0.58).toFixed(2)})`;
      g.lineWidth=1.4;
      g.beginPath();g.ellipse(0,0,r2,r2*0.68,0,0,TAU);g.stroke();
      for(let i=0;i<8;i++){
        const ang=(i/8)*TAU+noise((sp.seed||0)+i)*0.4;
        const dist=(8+p*26)*sc;
        const dx=Math.cos(ang)*dist,dy=Math.sin(ang)*dist*0.65-Math.sin(p*Math.PI)*12*sc;
        g.fillStyle=`rgba(205,246,255,${(fade*0.80).toFixed(2)})`;
        g.beginPath();g.ellipse(dx,dy,2.2*(1-p*0.35),1.6*(1-p*0.35),ang,0,TAU);g.fill();
      }
      g.restore();
    }
  }
  // Thin current follows stable crystalline veins, with moving light rather
  // than a new random lightning shape every frame. Shared tile-edge anchors
  // join across charged ice, never across uncharged or dry magic ice.
  function iceCurrent(g,x,y,T,charge,time=0,seed=0,links={}){
    if(!(charge?.electricTime>0))return;
    const power=clamp((charge.electricPower||1)/2,.35,1);
    const fade=clamp(charge.electricTime/.32),amp=fade*(.70+.30*power);
    const vein=(a,b,id)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
      const pts=[a],n=6;
      for(let i=1;i<n;i++){
        const u=i/n,off=(noise(id+i*13.7)-.5)*T*.13*Math.sin(u*Math.PI);
        pts.push([a[0]+dx*u-dy/d*off,a[1]+dy*u+dx/d*off]);
      }
      pts.push(b);
      const line=()=>{g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);};
      const base=g.globalAlpha;
      g.globalAlpha=base*amp*.46;g.strokeStyle="#287ca8";g.lineWidth=T*.034;line();g.stroke();
      g.globalAlpha=base*amp*.70;g.strokeStyle="#74c9ed";g.lineWidth=T*.015;line();g.stroke();
      // Continuous pulse travels along a fixed fracture path, fades in/out.
      const phase=((time*.72+noise(id+91))%1+1)%1;
      for(let i=0;i<n;i++){
        const u=(i+.5)/n,glow=Math.pow(Math.max(0,1-Math.abs(u-phase)*3.7),1.6);
        if(glow<=0)continue;
        g.globalAlpha=base*amp*glow*.76;g.strokeStyle="#d9f6ff";g.lineWidth=T*.017;
        g.beginPath();g.moveTo(...pts[i]);g.lineTo(...pts[i+1]);g.stroke();
      }
      // A short branching discharge lights up briefly, without moving the
      // whole vein or producing the wide bright flash used by liquid water.
      const period=1.45+noise(id+41)*.65;
      const p=((time/period+noise(id+71))%1+1)%1;
      const flash=p<.24?Math.sin(p/.24*Math.PI):0;
      if(flash>0){
        const v=pts[3],sgn=noise(id+39)>.5?1:-1;
        const bx=v[0]-dy/d*T*.13*sgn+dx/d*T*.05,by=v[1]+dx/d*T*.13*sgn+dy/d*T*.05;
        g.globalAlpha=base*amp*flash*.88;g.strokeStyle="#c8efff";g.lineWidth=T*.012;
        g.beginPath();g.moveTo(...v);g.lineTo((v[0]+bx)/2+T*.024,(v[1]+by)/2-T*.018);g.lineTo(bx,by);g.stroke();
        g.globalAlpha=base*amp*flash*.65;g.fillStyle="#ecfbff";g.beginPath();g.arc(bx,by,T*.013,0,TAU);g.fill();
      }
      g.globalAlpha=base;
    };
    g.save();g.translate(x,y);g.lineCap="round";g.lineJoin="round";
    const center=[(noise(seed+7)-.5)*T*.16,(noise(seed+8)-.5)*T*.16];
    const ends=[
      links.w!=null?[-T*.5,links.w*T]:[-T*.35,-T*.15],
      links.e!=null?[T*.5,links.e*T]:[T*.31,T*.18],
      links.n!=null?[links.n*T,-T*.5]:[T*.16,-T*.32],
      links.s!=null?[links.s*T,T*.5]:[-T*.21,T*.33]
    ];
    vein(ends[0],center,seed+17);vein(center,ends[1],seed+41);
    vein(ends[2],center,seed+59);vein(center,ends[3],seed+83);
    g.restore();
  }
  function iceSheet(g,zones,time=0,project=null,state=null,electricTime=time,view=null){
    const valid=(zones||[]).filter(z=>z&&z.life>0);
    if(!valid.length)return;
    // Belt surfaces never display ice, even where a neighboring circular
    // yeti trail overlaps their tile. Clip both ice renderers identically.
    const T=root.DungeonMap?.TILE||96;
    const iceMapState=!project&&state?.map?.tiles;
    // Use the actual recession deadline (including early outer bands), not
    // merely the original lifetime. Smoothstep makes both ends continuous.
    const meltProgress=z=>{
      if(project)return 0;
      const left=z.life-(z.surfaceRecedeAt??0);
      const p=clamp(1-left/Math.min(2.4,(z.maxLife||180)*.3));
      return p*p*(3-2*p);
    };
    let beltClip=false;
    if(iceMapState){
      const belts=[];
      const minX=Math.min(...valid.map(z=>z.x-z.radius*2-T)),minY=Math.min(...valid.map(z=>z.y-z.radius*2-T));
      const maxX=Math.max(...valid.map(z=>z.x+z.radius*2+T)),maxY=Math.max(...valid.map(z=>z.y+z.radius*2+T));
      const r0=Math.max(0,Math.floor(minY/T)),r1=Math.min(iceMapState.length-1,Math.ceil(maxY/T));
      const c0=Math.max(0,Math.floor(minX/T)),c1=Math.min((iceMapState[0]?.length||1)-1,Math.ceil(maxX/T));
      for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)
        if(iceMapState[r][c]?.conveyor&&valid.some(z=>Math.abs(z.x-(c+.5)*T)<z.radius*1.3+T&&Math.abs(z.y-(r+.5)*T)<z.radius*1.3+T))belts.push([c,r]);
      if(belts.length){
        beltClip=true;g.save();g.beginPath();
        g.rect(minX,minY,maxX-minX,maxY-minY);
        for(const [c,r] of belts)g.rect(c*T,r*T,T,T);
        g.clip("evenodd");
      }
    }
    const waterIce=project?[]:valid.filter(z=>z.frozenFromWater);
    const otherIce=project?valid:valid.filter(z=>!z.frozenFromWater);
    const iceMap=new Map();
    const waterCells=[];
    if(waterIce.length){
      const gates=state?.gates||[];
      const map=state?.map;
      let furnitureById=null;
      if(map?.homeFurniture?.length){
        furnitureById=new Map();
        for(let i=0;i<map.homeFurniture.length;i++){const f=map.homeFurniture[i];if(f&&!f.removed&&f.hp>0)furnitureById.set(f.id,f);}
      }
      const solidMemo=new Map();
      const checkSolid=(c,r)=>{
        if(map?.tiles&&root.DungeonMap?.getCell){
          const tile=root.DungeonMap.getCell(map,c,r);
          if(!tile||tile.conveyor)return true;
          if(tile.wall){
            if(tile.furnitureId&&furnitureById){
              const f=furnitureById.get(tile.furnitureId);
              if(f&&!['hearth','stove'].includes(f.type))return false;
            }
            return true;
          }
        }
        const cx=(c+0.5)*T,cy=(r+0.5)*T;
        for(const gt of gates){
          if(gt.closed&&gt.hp>0&&cx>=gt.x&&cx<=gt.x+gt.w&&cy>=gt.y&&cy<=gt.y+gt.h)return true;
        }
        return false;
      };
      const isSolid=(c,r)=>{const key=`${c},${r}`;if(!solidMemo.has(key))solidMemo.set(key,checkSolid(c,r));return solidMemo.get(key);};
      const wetSet=new Set();
      for(const w of state?.wetZones||[]){
        if(!(w&&w.life>0))continue;
        wetSet.add(`${Math.floor(w.x/T)},${Math.floor(w.y/T)}`);
      }
      for(const z of waterIce){
        const c=Math.floor(z.x/T),r=Math.floor(z.y/T);
        if(!isSolid(c,r))iceMap.set(`${c},${r}`,{c,r,z});
      }
      if(iceMap.size){
        const hasIce=(c,r)=>iceMap.has(`${c},${r}`);
        const hasFluidOrSolid=(c,r)=>hasIce(c,r)||isSolid(c,r)||wetSet.has(`${c},${r}`);
        const R=20;
        for(const it of iceMap.values()){
          const {c,r}=it;
          if(view&&(c*T>view.right+T||(c+1)*T<view.left-T||r*T>view.bottom+T||(r+1)*T<view.top-T))continue;
          const iN=hasIce(c,r-1),iS=hasIce(c,r+1),iW=hasIce(c-1,r),iE=hasIce(c+1,r);
          const fN=hasFluidOrSolid(c,r-1),fS=hasFluidOrSolid(c,r+1),fW=hasFluidOrSolid(c-1,r),fE=hasFluidOrSolid(c+1,r);
          const rTL=(!fN&&!fW)?R:0,rTR=(!fN&&!fE)?R:0,rBR=(!fS&&!fE)?R:0,rBL=(!fS&&!fW)?R:0;
          const melt=meltProgress(it.z);
          waterCells.push({...it,iN,iS,iW,iE,rTL,rTR,rBR,rBL,x:c*T,y:r*T,seed:c*13.7+r*29.3,melt,inset:T*.46*melt});
        }
      }
    }
    const activeWater=waterCells.filter(it=>it.melt<=0);
    const thawingWater=waterCells.filter(it=>it.melt>0);
    const visibleOtherIce=view&&!project?otherIce.filter(z=>{const pad=(z.radius||T)*1.4+T;return !(z.x+pad<view.left||z.x-pad>view.right||z.y+pad<view.top||z.y-pad>view.bottom);}):otherIce;
    const mapped=visibleOtherIce.map(z=>{
      const melt=meltProgress(z);
      const p=project?project(z):{x:z.x,y:z.y,r:z.radius*(1-.88*melt)};
      const seed=z.x*0.137+z.y*0.293;
      const pts=[];
      for(let i=0;i<12;i++){
        const a=(i/12)*TAU+noise(seed+i*3.1)*0.18;
        const rad=p.r*(0.82+noise(seed+i*7.7)*0.34);
        pts.push([p.x+Math.cos(a)*rad,p.y+Math.sin(a)*rad*0.86]);
      }
      return {z,x:p.x,y:p.y,r:p.r,seed,pts,melt};
    });
    const fadeTime=z=>Math.min(15,(z.maxLife||180)/12);
    const activeBlobs=mapped.filter(m=>m.melt<=0&&(!project||m.z.life>fadeTime(m.z)));
    const fadingBlobs=project?mapped.filter(m=>m.z.life<=fadeTime(m.z)):[];
    const meltingBlobs=mapped.filter(m=>m.melt>0);
    // The final water sheet occupies its real tile. Reveal a matching liquid
    // film beneath the contracting ice, without creating premature gameplay water.
    if(!project&&(thawingWater.length||meltingBlobs.length)){
      const films=new Map(),map=state?.map;
      const key=(c,r)=>c+','+r;
      const frozenCells=new Set(waterCells.map(it=>key(it.c,it.r)));
      const wetCells=new Set((state?.wetZones||[]).filter(w=>w.life>0).map(w=>key(Math.floor(w.x/T),Math.floor(w.y/T))).filter(k=>!frozenCells.has(k)));
      for(const it of [...thawingWater,...meltingBlobs]){
        const z=it.z,c=Math.floor(z.x/T),r=Math.floor(z.y/T),k=key(c,r);
        const tile=map&&root.DungeonMap?.getCell(map,c,r);
        if(wetCells.has(k)||tile?.wall||tile?.conveyor||root.DungeonMap?.isRaisedBatRoost(map,c,r))continue;
        if((state?.traps||[]).some(t=>t.pitStage==='open'&&Math.floor(t.x/T)===c&&Math.floor(t.y/T)===r))continue;
        if((state?.gates||[]).some(t=>t.closed&&z.x>=t.x&&z.x<=t.x+t.w&&z.y>=t.y&&z.y<=t.y+t.h))continue;
        const old=films.get(k);if(!old||old.p<it.melt)films.set(k,{c,r,p:it.melt});
      }
      for(const {c,r,p} of films.values()){
        const x=c*T,y=r*T,seed=c*13.7+r*29.3;
        const connected=(dc,dr)=>films.has(key(c+dc,r+dr))||wetCells.has(key(c+dc,r+dr));
        const n=connected(0,-1),s=connected(0,1),w=connected(-1,0),e=connected(1,0);
        const edge=[!n&&!w?20:0,!n&&!e?20:0,!s&&!e?20:0,!s&&!w?20:0];
        g.save();g.globalAlpha*=p;g.beginPath();
        if(g.roundRect)g.roundRect(x,y,T,T,edge);else g.rect(x,y,T,T);
        g.fillStyle='rgba(36,138,184,0.42)';g.fill();
        g.strokeStyle='rgba(186,238,252,0.32)';g.lineWidth=1.5;g.stroke();g.clip();
        // Moving shallow-water caustics, following the same animation clock
        // as the main water sheet; a few strokes, no particles or extra canvases.
        g.strokeStyle='rgba(195,244,255,0.18)';g.lineWidth=2;
        for(let k=0;k<3;k++){
          const yy=y+T*(.2+k*.29)+Math.sin(time*1.4+seed+k)*4;
          g.beginPath();g.moveTo(x+T*.08,yy);g.bezierCurveTo(x+T*.35,yy-5,x+T*.64,yy+5,x+T*.92,yy-2);g.stroke();
        }
        const q=((time*.65+seed)%1+1)%1;
        g.strokeStyle='rgba(204,244,252,'+((1-q)*.32).toFixed(3)+')';g.lineWidth=1.2;
        g.beginPath();g.ellipse(x+T*.28,y+T*.68,4+q*12,2+q*7,0,0,TAU);g.stroke();g.restore();
      }
    }

    const appendWater=(ctx,cells)=>{
      for(const it of cells){
        const inset=it.inset||0,side=T+1-inset*2;
        if(ctx.roundRect)ctx.roundRect(it.x-0.5+inset,it.y-0.5+inset,side,side,[it.rTL,it.rTR,it.rBR,it.rBL].map(r=>Math.min(side*.5,r+inset*.4)));
        else ctx.rect(it.x-0.5+inset,it.y-0.5+inset,side,side);
      }
    };
    const appendBlobs=(ctx,blobs,scale=1,dy=0)=>{
      for(const item of blobs){
        const pts=item.pts;
        for(let i=0;i<pts.length;i++){
          const px=item.x+(pts[i][0]-item.x)*scale;
          const py=item.y+(pts[i][1]-item.y)*scale+dy;
          if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
        }
        ctx.closePath();
      }
    };
    const traceGroupPath=(ctx,cells,blobs,blobScale=1,dy=0)=>{
      ctx.beginPath();
      if(cells.length)appendWater(ctx,cells);
      if(blobs.length)appendBlobs(ctx,blobs,blobScale,dy);
    };
    const getGroupBounds=(cells,blobs)=>{
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      for(const it of cells){
        minX=Math.min(minX,it.x);minY=Math.min(minY,it.y);
        maxX=Math.max(maxX,it.x+T);maxY=Math.max(maxY,it.y+T);
      }
      for(const it of blobs){
        minX=Math.min(minX,it.x-it.r*1.2);minY=Math.min(minY,it.y-it.r*1.1);
        maxX=Math.max(maxX,it.x+it.r*1.2);maxY=Math.max(maxY,it.y+it.r*1.1);
      }
      return {minX,minY,maxX,maxY};
    };
    const withMask=(bounds,drawMaskFn)=>{
      if(!root.document||!g.canvas)return false;
      const x0=bounds.minX-14,y0=bounds.minY-14,x1=bounds.maxX+14,y1=bounds.maxY+14;
      const m=g.getTransform();
      const xs=[m.a*x0+m.c*y0+m.e,m.a*x1+m.c*y0+m.e,m.a*x0+m.c*y1+m.e,m.a*x1+m.c*y1+m.e];
      const ys=[m.b*x0+m.d*y0+m.f,m.b*x1+m.d*y0+m.f,m.b*x0+m.d*y1+m.f,m.b*x1+m.d*y1+m.f];
      const bx0=Math.max(0,Math.min(...xs)),by0=Math.max(0,Math.min(...ys));
      const bx1=Math.min(g.canvas.width,Math.max(...xs)),by1=Math.min(g.canvas.height,Math.max(...ys));
      const bx=Math.floor(bx0),by=Math.floor(by0),bw=Math.ceil(bx1)-bx,bh=Math.ceil(by1)-by;
      if(bw<=0||bh<=0)return true;
      if(!iceMaskCanvas){
        iceMaskCanvas=root.document.createElement('canvas');
        iceMaskCtx=iceMaskCanvas.getContext('2d');
      }
      if(!iceMaskCtx)return false;
      const targetW=Math.min(g.canvas.width,Math.max(512,Math.ceil(bw/512)*512));
      const targetH=Math.min(g.canvas.height,Math.max(512,Math.ceil(bh/512)*512));
      if(iceMaskCanvas.width<bw)iceMaskCanvas.width=targetW;
      if(iceMaskCanvas.height<bh)iceMaskCanvas.height=targetH;
      const og=iceMaskCtx;
      og.setTransform(1,0,0,1,0,0);
      og.globalCompositeOperation='source-over';
      og.globalAlpha=1;
      og.clearRect(0,0,bw,bh);
      og.setTransform(m.a,m.b,m.c,m.d,m.e-bx,m.f-by);
      drawMaskFn(og);
      g.save();
      g.setTransform(1,0,0,1,0,0);
      g.drawImage(iceMaskCanvas,0,0,bw,bh,bx,by,bw,bh);
      g.restore();
      return true;
    };
    const charged=(c,r)=>iceMap.get(c+","+r)?.z.electricTime>0;
    const edge=(c,r,axis)=>(noise(c*31.7+r*73.3+axis*17)-.5)*.52;

    const renderSheet=(cells,blobs,alphaScale,cutCells,cutBlobs)=>{
      if(!cells.length&&!blobs.length)return;
      const bounds=getGroupBounds(cells,blobs);
      const hasCut=cutCells.length||cutBlobs.length;
      g.save();
      g.globalAlpha*=alphaScale;
      // Cache static glacier body + shadow + sheen + cracks + frosted rim in world space
      // when there is no active melt cutout, eliminating 3 offscreen mask passes + main clip per frame.
      let usedStaticCache=false;
      if(!project&&!hasCut&&root.document){
        const pad=16,ox=bounds.minX-pad,oy=bounds.minY-pad;
        const ww=bounds.maxX-bounds.minX+pad*2,wh=bounds.maxY-bounds.minY+pad*2;
        if(ww>0&&wh>0){
          const scale=Math.min(1,2048/Math.max(ww,wh));
          const cw=Math.max(1,Math.ceil(ww*scale)),ch=Math.max(1,Math.ceil(wh*scale));
          let staticKey=T+'|'+cw+'x'+ch+'|'+Math.round(ox)+','+Math.round(oy)+'|';
          for(let i=0;i<cells.length;i++){const it=cells[i];staticKey+=it.c+','+it.r+','+it.rTL+it.rTR+it.rBR+it.rBL+';';}
          staticKey+='#';
          for(let i=0;i<blobs.length;i++){const it=blobs[i];staticKey+=Math.round(it.x)+','+Math.round(it.y)+','+Math.round(it.r)+';';}
          if(!iceStaticCache||iceStaticCache.key!==staticKey){
            const surface=iceStaticCache?.surface||root.document.createElement('canvas');
            if(surface.width!==cw)surface.width=cw;
            if(surface.height!==ch)surface.height=ch;
            const sg=surface.getContext('2d');
            if(sg){
              sg.setTransform(1,0,0,1,0,0);sg.clearRect(0,0,cw,ch);
              sg.setTransform(scale,0,0,scale,-ox*scale,-oy*scale);
              // 1. Grounded outer shadow for dry-floor blobs
              if(blobs.length){
                sg.save();
                traceGroupPath(sg,[],blobs,1,2.5);
                sg.fillStyle='rgba(18,36,56,0.30)';sg.fill('nonzero');
                sg.strokeStyle='rgba(18,36,56,0.30)';sg.lineWidth=4;sg.lineJoin='round';sg.stroke();
                sg.globalCompositeOperation='destination-out';
                traceGroupPath(sg,cells,blobs);
                sg.fillStyle='#000';sg.fill('nonzero');
                sg.restore();
              }
              // 2. Unified glacier-ice body
              sg.fillStyle='rgba(122,208,244,0.66)';
              traceGroupPath(sg,cells,blobs);sg.fill('nonzero');
              // 3. Clipped static sheen bands + interior cracks
              sg.save();
              traceGroupPath(sg,cells,blobs);sg.clip('nonzero');
              const {minX,minY,maxX,maxY}=bounds;
              sg.fillStyle='rgba(255,255,255,0.12)';
              for(let d=Math.floor((minX+minY)/135)*135-135;d<=maxX+maxY+135;d+=135){
                sg.beginPath();
                sg.moveTo(d-minY-24,minY-20);sg.lineTo(d-minY-4,minY-20);
                sg.lineTo(d-maxY-4,maxY+20);sg.lineTo(d-maxY-24,maxY+20);
                sg.closePath();sg.fill();
              }
              sg.fillStyle='rgba(240,252,255,0.14)';
              for(let d=Math.floor((minX+minY)/135)*135-124;d<=maxX+maxY+135;d+=135){
                sg.beginPath();
                sg.moveTo(d-minY-6,minY-20);sg.lineTo(d-minY,minY-20);
                sg.lineTo(d-maxY,maxY+20);sg.lineTo(d-maxY-6,maxY+20);
                sg.closePath();sg.fill();
              }
              sg.lineCap='round';sg.lineWidth=1.1;
              for(const it of cells){
                const cx=it.x+T*0.5,cy=it.y+T*0.5;
                if(noise(it.seed+3.3)>0.35){
                  sg.strokeStyle='rgba(232,251,255,0.44)';
                  const a=noise(it.seed+11.3)*TAU,len=T*(0.24+noise(it.seed+5.7)*0.20);
                  const sx=cx+(noise(it.seed+2.1)-0.5)*T*0.38,sy=cy+(noise(it.seed+4.9)-0.5)*T*0.32;
                  sg.beginPath();sg.moveTo(sx,sy);sg.lineTo(sx+Math.cos(a)*len*0.5,sy+Math.sin(a)*len*0.45);
                  sg.lineTo(sx+Math.cos(a+0.4)*len,sy+Math.sin(a+0.4)*len*0.8);sg.stroke();
                }
              }
              for(const it of blobs){
                if(iceMap.has(`${Math.floor(it.x/T)},${Math.floor(it.y/T)}`))continue;
                if(noise(it.seed+3.3)>0.4){
                  sg.strokeStyle='rgba(232,251,255,0.42)';
                  const a=noise(it.seed+11.3)*TAU,len=it.r*(0.36+noise(it.seed+5.7)*0.30);
                  const sx=it.x+(noise(it.seed+2.1)-0.5)*it.r*0.45;
                  const sy=it.y+(noise(it.seed+4.9)-0.5)*it.r*0.35;
                  const mx=sx+Math.cos(a)*len*0.52,my=sy+Math.sin(a)*len*0.45;
                  const ex=sx+Math.cos(a+0.42)*len,ey=sy+Math.sin(a+0.42)*len*0.86;
                  sg.beginPath();sg.moveTo(sx,sy);sg.lineTo(mx,my);sg.lineTo(ex,ey);sg.stroke();
                }
              }
              sg.restore();
              // 4. Exterior frosted rim via scratch mask
              const rimC=iceMaskCanvas||(iceMaskCanvas=root.document.createElement('canvas'));
              const rimG=iceMaskCtx||(iceMaskCtx=rimC.getContext('2d'));
              if(rimG){
                if(rimC.width<cw)rimC.width=Math.max(512,Math.ceil(cw/512)*512);
                if(rimC.height<ch)rimC.height=Math.max(512,Math.ceil(ch/512)*512);
                rimG.setTransform(1,0,0,1,0,0);rimG.globalCompositeOperation='source-over';rimG.globalAlpha=1;
                rimG.clearRect(0,0,cw,ch);
                rimG.setTransform(scale,0,0,scale,-ox*scale,-oy*scale);
                traceGroupPath(rimG,cells,blobs);
                rimG.strokeStyle='rgba(222,248,255,0.82)';rimG.lineWidth=4.2;rimG.lineJoin='round';rimG.lineCap='round';rimG.stroke();
                rimG.globalCompositeOperation='destination-out';
                traceGroupPath(rimG,cells,blobs);
                rimG.fillStyle='#000';rimG.fill('nonzero');
                sg.setTransform(1,0,0,1,0,0);
                sg.drawImage(rimC,0,0,cw,ch,0,0,cw,ch);
              }
              iceStaticCache={key:staticKey,surface,ox,oy,ww,wh};
            }
          }
          if(iceStaticCache&&iceStaticCache.key===staticKey){
            g.drawImage(iceStaticCache.surface,iceStaticCache.ox,iceStaticCache.oy,iceStaticCache.ww,iceStaticCache.wh);
            // Dynamic twinkles + live electric currents directly on top (no full-sheet clip needed)
            for(const it of cells){
              const cx=it.x+T*0.5,cy=it.y+T*0.5;
              const twinkle=0.45+0.45*Math.sin(time*2.2+it.seed);
              g.fillStyle=`rgba(255,255,255,${twinkle.toFixed(2)})`;
              const gx=cx+(noise(it.seed+19.1)-0.5)*T*0.55,gy=cy+(noise(it.seed+23.7)-0.5)*T*0.45,gs=3.2+noise(it.seed+29.3)*2;
              g.beginPath();
              g.moveTo(gx,gy-gs);g.lineTo(gx+gs*0.28,gy-gs*0.28);g.lineTo(gx+gs,gy);
              g.lineTo(gx+gs*0.28,gy+gs*0.28);g.lineTo(gx,gy+gs);g.lineTo(gx-gs*0.28,gy+gs*0.28);
              g.lineTo(gx-gs,gy);g.lineTo(gx-gs*0.28,gy-gs*0.28);g.closePath();g.fill();
              if(it.z.electricTime>0){
                const {c,r}=it;
                iceCurrent(g,cx,cy,T,it.z,electricTime,it.seed,{
                  w:charged(c-1,r)?edge(c,r,0):null,e:charged(c+1,r)?edge(c+1,r,0):null,
                  n:charged(c,r-1)?edge(c,r,1):null,s:charged(c,r+1)?edge(c,r+1,1):null
                });
              }
            }
            for(const it of blobs){
              if(iceMap.has(`${Math.floor(it.x/T)},${Math.floor(it.y/T)}`))continue;
              const twinkle=0.45+0.45*Math.sin(time*2.2+it.seed);
              g.fillStyle=`rgba(255,255,255,${twinkle.toFixed(2)})`;
              const gx=it.x+(noise(it.seed+19.1)-0.5)*it.r*0.65;
              const gy=it.y+(noise(it.seed+23.7)-0.5)*it.r*0.52;
              const gs=3.2+noise(it.seed+29.3)*2.2;
              g.beginPath();
              g.moveTo(gx,gy-gs);g.lineTo(gx+gs*0.28,gy-gs*0.28);g.lineTo(gx+gs,gy);
              g.lineTo(gx+gs*0.28,gy+gs*0.28);g.lineTo(gx,gy+gs);g.lineTo(gx-gs*0.28,gy+gs*0.28);
              g.lineTo(gx-gs,gy);g.lineTo(gx-gs*0.28,gy-gs*0.28);g.closePath();g.fill();
            }
            g.restore();
            usedStaticCache=true;
          }
        }
      }
      if(usedStaticCache)return;
      // 1. Grounded outer shadow (dry-floor blobs only, punched out by entire sheet)
      if(blobs.length){
        withMask(bounds,og=>{
          traceGroupPath(og,[],blobs,1,2.5);
          og.fillStyle='rgba(18,36,56,0.30)';og.fill('nonzero');
          og.strokeStyle='rgba(18,36,56,0.30)';og.lineWidth=4;og.lineJoin='round';og.stroke();
          og.globalCompositeOperation='destination-out';
          traceGroupPath(og,[...cells,...cutCells],[...blobs,...cutBlobs]);
          og.fillStyle='#000';og.fill('nonzero');
        });
      }
      // 2. Unified translucent glacier-ice body (zero double-alpha, zero internal seams)
      if(!(hasCut&&withMask(bounds,og=>{
        traceGroupPath(og,cells,blobs);
        og.fillStyle='rgba(122,208,244,0.66)';og.fill('nonzero');
        og.globalCompositeOperation='destination-out';
        traceGroupPath(og,cutCells,cutBlobs);
        og.fillStyle='#000';og.fill('nonzero');
      }))){
        g.fillStyle='rgba(122,208,244,0.66)';
        traceGroupPath(g,cells,blobs);g.fill('nonzero');
      }
      // 3. Unified clipped interior details: sheen bands, cracks, glints, electric currents
      g.save();
      traceGroupPath(g,cells,blobs);g.clip('nonzero');
      const {minX,minY,maxX,maxY}=bounds;
      g.fillStyle='rgba(255,255,255,0.12)';
      for(let d=Math.floor((minX+minY)/135)*135-135;d<=maxX+maxY+135;d+=135){
        g.beginPath();
        g.moveTo(d-minY-24,minY-20);g.lineTo(d-minY-4,minY-20);
        g.lineTo(d-maxY-4,maxY+20);g.lineTo(d-maxY-24,maxY+20);
        g.closePath();g.fill();
      }
      g.fillStyle='rgba(240,252,255,0.14)';
      for(let d=Math.floor((minX+minY)/135)*135-124;d<=maxX+maxY+135;d+=135){
        g.beginPath();
        g.moveTo(d-minY-6,minY-20);g.lineTo(d-minY,minY-20);
        g.lineTo(d-maxY,maxY+20);g.lineTo(d-maxY-6,maxY+20);
        g.closePath();g.fill();
      }
      g.lineCap='round';g.lineWidth=1.1;
      for(const it of cells){
        const cx=it.x+T*0.5,cy=it.y+T*0.5;
        if(noise(it.seed+3.3)>0.35){
          g.strokeStyle='rgba(232,251,255,0.44)';
          const a=noise(it.seed+11.3)*TAU,len=T*(0.24+noise(it.seed+5.7)*0.20);
          const sx=cx+(noise(it.seed+2.1)-0.5)*T*0.38,sy=cy+(noise(it.seed+4.9)-0.5)*T*0.32;
          g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+Math.cos(a)*len*0.5,sy+Math.sin(a)*len*0.45);
          g.lineTo(sx+Math.cos(a+0.4)*len,sy+Math.sin(a+0.4)*len*0.8);g.stroke();
        }
        const twinkle=0.45+0.45*Math.sin(time*2.2+it.seed);
        g.fillStyle=`rgba(255,255,255,${twinkle.toFixed(2)})`;
        const gx=cx+(noise(it.seed+19.1)-0.5)*T*0.55,gy=cy+(noise(it.seed+23.7)-0.5)*T*0.45,gs=3.2+noise(it.seed+29.3)*2;
        g.beginPath();
        g.moveTo(gx,gy-gs);g.lineTo(gx+gs*0.28,gy-gs*0.28);g.lineTo(gx+gs,gy);
        g.lineTo(gx+gs*0.28,gy+gs*0.28);g.lineTo(gx,gy+gs);g.lineTo(gx-gs*0.28,gy+gs*0.28);
        g.lineTo(gx-gs,gy);g.lineTo(gx-gs*0.28,gy-gs*0.28);g.closePath();g.fill();
      }
      for(const it of blobs){
        if(!project&&iceMap.has(`${Math.floor(it.x/T)},${Math.floor(it.y/T)}`))continue;
        if(noise(it.seed+3.3)>0.4){
          g.strokeStyle='rgba(232,251,255,0.42)';
          const a=noise(it.seed+11.3)*TAU,len=it.r*(0.36+noise(it.seed+5.7)*0.30);
          const sx=it.x+(noise(it.seed+2.1)-0.5)*it.r*0.45;
          const sy=it.y+(noise(it.seed+4.9)-0.5)*it.r*0.35;
          const mx=sx+Math.cos(a)*len*0.52,my=sy+Math.sin(a)*len*0.45;
          const ex=sx+Math.cos(a+0.42)*len,ey=sy+Math.sin(a+0.42)*len*0.86;
          g.beginPath();g.moveTo(sx,sy);g.lineTo(mx,my);g.lineTo(ex,ey);g.stroke();
        }
        const twinkle=0.45+0.45*Math.sin(time*2.2+it.seed);
        g.fillStyle=`rgba(255,255,255,${twinkle.toFixed(2)})`;
        const gx=it.x+(noise(it.seed+19.1)-0.5)*it.r*0.65;
        const gy=it.y+(noise(it.seed+23.7)-0.5)*it.r*0.52;
        const gs=3.2+noise(it.seed+29.3)*2.2;
        g.beginPath();
        g.moveTo(gx,gy-gs);g.lineTo(gx+gs*0.28,gy-gs*0.28);g.lineTo(gx+gs,gy);
        g.lineTo(gx+gs*0.28,gy+gs*0.28);g.lineTo(gx,gy+gs);g.lineTo(gx-gs*0.28,gy+gs*0.28);
        g.lineTo(gx-gs,gy);g.lineTo(gx-gs*0.28,gy-gs*0.28);g.closePath();g.fill();
      }
      for(const it of cells){
        if(!(it.z.electricTime>0))continue;
        const {c,r}=it;
        iceCurrent(g,it.x+T*.5,it.y+T*.5,T,it.z,electricTime,it.seed,{
          w:charged(c-1,r)?edge(c,r,0):null,e:charged(c+1,r)?edge(c+1,r,0):null,
          n:charged(c,r-1)?edge(c,r,1):null,s:charged(c,r+1)?edge(c,r+1,1):null
        });
      }
      g.restore();
      // 4. Unified exterior-only frosted rim (zero internal seams)
      if(!withMask(bounds,og=>{
        traceGroupPath(og,cells,blobs);
        og.strokeStyle='rgba(222,248,255,0.82)';og.lineWidth=4.2;og.lineJoin='round';og.lineCap='round';og.stroke();
        og.globalCompositeOperation='destination-out';
        traceGroupPath(og,[...cells,...cutCells],[...blobs,...cutBlobs]);
        og.fillStyle='#000';og.fill('nonzero');
      })){
        g.strokeStyle='rgba(222,248,255,0.78)';
        g.lineWidth=2.2;g.lineCap='round';
        g.beginPath();
        for(const it of cells){
          const x0=it.x+1,y0=it.y+1,x1=it.x+T-1,y1=it.y+T-1;
          if(!it.iN){g.moveTo(x0+it.rTL,y0);g.lineTo(x1-it.rTR,y0);}
          if(!it.iS){g.moveTo(x0+it.rBL,y1);g.lineTo(x1-it.rBR,y1);}
          if(!it.iW){g.moveTo(x0,y0+it.rTL);g.lineTo(x0,y1-it.rBL);}
          if(!it.iE){g.moveTo(x1,y0+it.rTR);g.lineTo(x1,y1-it.rBR);}
          if(it.rTL>0){g.moveTo(x0,y0+it.rTL);g.arc(x0+it.rTL,y0+it.rTL,it.rTL,Math.PI,Math.PI*1.5);}
          if(it.rTR>0){g.moveTo(x1-it.rTR,y0);g.arc(x1-it.rTR,y0+it.rTR,it.rTR,Math.PI*1.5,TAU);}
          if(it.rBR>0){g.moveTo(x1,y1-it.rBR);g.arc(x1-it.rBR,y1-it.rBR,it.rBR,0,Math.PI*0.5);}
          if(it.rBL>0){g.moveTo(x0+it.rBL,y1);g.arc(x0+it.rBL,y1-it.rBL,it.rBL,Math.PI*0.5,Math.PI);}
        }
        g.stroke();
      }
      g.restore();
    };

    if(activeWater.length||activeBlobs.length)renderSheet(activeWater,activeBlobs,1,[],[]);
    // Batch melting regions to avoid a separate offscreen mask for every
    // footprint. The continuously contracting geometry follows each deadline.
    const melting=[...thawingWater,...meltingBlobs];
    if(melting.length){
      const alpha=melting.reduce((sum,it)=>sum+(1-it.melt),0)/melting.length;
      renderSheet(thawingWater,meltingBlobs,alpha,activeWater,activeBlobs);
    }
    for(const it of fadingBlobs)renderSheet([],[it],Math.max(0.18,it.z.life/fadeTime(it.z)),[...activeWater,...thawingWater],[...activeBlobs,...meltingBlobs]);

    // Newly frozen water crystallization burst animation
    for(const it of waterCells){
      const fa=it.z.freezeAnim||0;
      if(fa<=0)continue;
      const p=clamp(1-fa/0.45),cx=it.x+T*0.5,cy=it.y+T*0.5;
      g.save();g.globalAlpha*=(1-p)*0.85;g.strokeStyle='#dff8ff';g.lineWidth=2.2*(1-p*0.5);
      g.beginPath();g.ellipse(cx,cy,T*(0.15+p*0.42),T*(0.15+p*0.42)*0.7,0,0,TAU);g.stroke();
      g.restore();
    }
    for(const it of mapped){
      const fa=it.z.freezeAnim||0;
      if(fa<=0)continue;
      const p=clamp(1-fa/0.45);
      g.save();g.globalAlpha*=(1-p)*0.85;
      g.strokeStyle='#dff8ff';g.lineWidth=2.2*(1-p*0.5);
      g.beginPath();g.ellipse(it.x,it.y,it.r*(0.25+p*0.85),it.r*(0.25+p*0.85)*0.65,0,0,TAU);g.stroke();
      for(let k=0;k<6;k++){
        const a=k*TAU/6+it.seed*0.2,len=it.r*(0.2+p*0.75);
        g.beginPath();g.moveTo(it.x,it.y);g.lineTo(it.x+Math.cos(a)*len,it.y+Math.sin(a)*len*0.72);g.stroke();
      }
      g.restore();
    }
    if(beltClip)g.restore();
  }  function furnitureFires(g,state,time=0){
    const T=root.DungeonMap?.TILE||96;
    for(const f of state?.map?.homeFurniture||[]){
      if(f.removed||(!f.burning&&!f.charred))continue;
      const x=f.c*T,y=f.r*T,w=(f.w||1)*T,h=(f.h||1)*T,cx=x+w*0.5,cy=y+h*0.5;
      const seed=f.c*17.3+f.r*31.7;
      g.save();
      if(f.burning&&f.hp>0){
        const warm=Math.max(.25,f.burnWarmup??1),size=Math.min(w,h);
        const count=Math.max(2,Math.min(9,Math.ceil((f.w+f.h)*1.5)));
        for(let k=0;k<count;k++){
          const px=x+w*(.12+.76*((k+.5)/count)),py=cy+Math.sin(k*2.7+seed)*h*.16;
          g.save();g.translate(px,py);
          disk(g,0,5,Math.min(30,size*.30),'#ef5c24',.16*warm,true);
          flame(g,(time*1.2+k*.27+seed*.1)%1,seed+k*19,.32+.22*warm);g.restore();
        }
        for(let k=0;k<count+3;k++){
          const t=((time*.56+k*.137+seed*.09)%1+1)%1,px=x+w*(.15+.7*noise(seed+k*9.1))+Math.sin(time*2+k)*9,py=cy-t*55;
          g.fillStyle=`rgba(255,${Math.round(112+100*(1-t))},45,${(Math.sin(Math.PI*t)*.85).toFixed(2)})`;
          g.beginPath();g.ellipse(px,py,1.7,3.2,-.35,0,TAU);g.fill();
        }
        for(let k=0;k<3;k++){
          const t=((time*.38+k/3+seed*.08)%1+1)%1;
          g.fillStyle=`rgba(55,44,50,${(Math.sin(Math.PI*t)*.21).toFixed(2)})`;
          g.beginPath();g.ellipse(cx+Math.sin(time+k)*18,cy-t*68,8+t*13,5+t*8,-.28,0,TAU);g.fill();
        }
      }
      g.restore();
    }
    for(const row of state?.map?.tiles||[]){
      for(const tile of row){
        if(!tile.woodBurning)continue;
        const cx=(tile.c+0.5)*T,cy=(tile.r+0.5)*T,seed=tile.c*11.3+tile.r*23.1;
        disk(g,cx,cy,T*0.62,'#ef5c24',0.20,true);
        g.save();g.translate(cx,cy);flame(g,(time*1.6+seed*0.1)%1,seed,0.68);g.restore();
      }
    }
    for(const sp of state?.fireSparks||[]){
      if(!sp||!(sp.life>0))continue;
      const p=clamp(1-sp.life/(sp.maxLife||0.45));
      const x=sp.sx+(sp.tx-sp.sx)*p,y=sp.sy+(sp.ty-sp.sy)*p-Math.sin(p*Math.PI)*28;
      disk(g,x,y,8,'#ff9632',(1-p*0.4)*0.6,true);
      g.fillStyle='#fff0a8';g.beginPath();g.arc(x,y,2.4*(1-p*0.3),0,TAU);g.fill();
    }
  }
  // Raised wet stone: seeded silhouettes remain still when the game is paused.
  function earthPath(g,b,T=96){
    if(!(b.life>0))return;
    const age=(b.maxLife||10)-b.life,rise=clamp(age/.48),end=clamp(b.life/1.2);
    const lift=8*Math.sin(rise*Math.PI/2)*end,seed=b.c*19+b.r*43;
    g.save();g.translate((b.c+.5)*T,(b.r+.5)*T-lift);
    g.fillStyle='#241e20';g.globalAlpha*=.45;g.beginPath();g.ellipse(0,10+lift,T*.48,T*.39,0,0,TAU);g.fill();g.globalAlpha/=.45;
    const points=[[-.47,-.32],[-.28,-.46],[.11,-.45],[.44,-.35],[.47,.05],[.42,.42],[.05,.46],[-.43,.38]];
    const outline=dy=>{g.beginPath();points.forEach(([x,y],i)=>{const px=x*T+(noise(seed+i)-.5)*5,py=y*T+dy;i?g.lineTo(px,py):g.moveTo(px,py);});g.closePath();};
    outline(12);g.fillStyle='#4c3b30';g.fill();g.strokeStyle='#302a29';g.lineWidth=2;g.stroke();
    outline(0);g.fillStyle='#9d886c';g.fill();g.strokeStyle='#ccb897';g.lineWidth=1.6;g.stroke();
    // Mineral planes, damp pores and veins rather than a rectangular tile.
    for(let i=0;i<14;i++){
      const x=(noise(seed+i*7)-.5)*T*.77,y=(noise(seed+i*11)-.5)*T*.65;
      shard(g,x,y,5+noise(i+seed)*15,1+noise(i+4)*4,noise(i)*TAU,i%3?'#b9a383':'#736855');
    }
    for(let i=0;i<4;i++){
      const x=(i-1.5)*T*.2,y=(noise(seed+i*8)-.5)*T*.5;
      g.strokeStyle=b.life<2?'#e6ba83':'#655649';g.lineWidth=b.life<2?1.8:1;
      g.beginPath();g.moveTo(x-9,y-13);g.lineTo(x+2,y);g.lineTo(x-3,y+9);g.lineTo(x+10,y+17);g.stroke();
    }
    g.font='bold 11px sans-serif';g.textAlign='right';g.fillStyle=b.life<2?'#ffe0a5':'#f1e4cf';
    g.shadowColor='#30251c';g.shadowBlur=3;g.fillText(`${Math.ceil(b.life)}s`,T*.34,T*.32);g.shadowBlur=0;
    if(age<.65||b.life<1.2){
      const p=age<.65?clamp(age/.65):1-end;
      for(let i=0;i<12;i++){
        const a=i*2.4,d=T*(.30+p*.25),x=Math.cos(a)*d,y=Math.sin(a)*d*.75;
        shard(g,x,y+lift-Math.sin(p*Math.PI)*14,3+noise(i)*5,2,a,'#ae9b7b');
      }
      g.strokeStyle='#a3d2d0';g.globalAlpha*=Math.sin(p*Math.PI)*.65;g.lineWidth=1.5;
      g.beginPath();g.ellipse(0,lift,T*(.43+p*.17),T*(.38+p*.12),0,0,TAU);g.stroke();
    }
    g.restore();
  }
  // Local coordinates, over the existing bomb-head artwork.
  function bombStatus(g,b,time=0){
    g.save();
    if(b.frozenLeft>0){
      const growth=clamp((3-b.frozenLeft)/.28),thaw=clamp(1-b.frozenLeft/.8),r=20+growth*5;
      disk(g,0,-3,34,'#76ccea',.23);
      g.fillStyle='#93d9ec30';g.strokeStyle='#dcf8ff';g.lineWidth=1.4;
      g.beginPath();for(let i=0;i<7;i++){const a=i*TAU/7-.4,x=Math.cos(a)*r,y=Math.sin(a)*r*1.12;i?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();g.fill();g.stroke();
      for(let i=0;i<6;i++){
        const a=i*TAU/6;g.strokeStyle=i%2?'#b1e3f2':'#efffff';g.lineWidth=.9;
        g.beginPath();g.moveTo(0,-2);g.lineTo(Math.cos(a)*r*.9,Math.sin(a)*r*.95);g.stroke();
        shard(g,Math.cos(a)*r,Math.sin(a)*r,7*growth,2,a,'#d5f5fc');
      }
      if(thaw>0){g.globalAlpha*=thaw;g.strokeStyle='#426f89';g.lineWidth=1.5;g.beginPath();g.moveTo(-15,-19);g.lineTo(-4,-6);g.lineTo(-10,4);g.lineTo(9,12);g.lineTo(12,23);g.stroke();}
    }else if(b.timer>0&&!b.dud){
      // The loose-part icon has an unlit wick. Add a visibly live fuse here.
      const x=9,y=-23;
      disk(g,x,y,17,'#ff7a28',.65,true);
      shard(g,x,y-3,9+Math.sin(time*38)*2,3,-Math.PI/2,'#ffc05d');
      disk(g,x,y,4,'#fff3b5',.9,true);
      for(let i=0;i<5;i++){const p=(time*2+i/5)%1;shard(g,x+Math.cos(i*2.4)*p*19,y-p*25,2*(1-p),.8,i,'#ffd08a');}
    }
    g.restore();
  }
  function environmentCast(g,h,time=0,T=96){
    const a=h.pendingAction;if(!a?.environmentCounter)return;
    const earth=a.id==='stone_path',color=earth?'#d4b383':'#b4eaff';
    const duration=a.bombId?(a.id==='rain_shower'?.75:.7):earth?1.2:.9,p=clamp(1-a.remaining/duration);
    g.save();g.strokeStyle=color;g.lineWidth=1.3;g.globalAlpha*=.35+p*.45;
    const cells=a.cells?.length?a.cells:[a];
    for(const cell of cells){
      g.beginPath();g.ellipse(cell.x,cell.y,T*(earth?.43:.25),T*(earth?.35:.18),0,0,TAU);g.stroke();
      for(let i=0;i<6;i++){const q=(time*1.4+i/6)%1,x=cell.x+Math.cos(i*2.4)*T*.25,y=cell.y+Math.sin(i*2.4)*T*.19-q*20*p;shard(g,x,y,earth?4:7,1.5,-Math.PI/2,color);}
    }
    g.restore();
  }
  // Cache the actual sheet tessellation: cracks and separating shards share
  // edges. Include the four corners so the intact sheet has no missing wedges.
  const iceFractureMeshes=new Map();
  function iceFractureMesh(r,seed){
    const key=r+":"+seed;
    if(iceFractureMeshes.has(key))return iceFractureMeshes.get(key);
    const rim=[],mid=[],n=12,center={x:(noise(seed+90)-.5)*r*.22,y:(noise(seed+91)-.5)*r*.22};
    const corners=[[-r,-r],[r,-r],[r,r],[-r,r]];
    for(let side=0;side<4;side++){
      const a=corners[side],b=corners[(side+1)%4];
      for(let j=0;j<3;j++){
        const v=j===0?0:(j+(noise(seed+side*23+j)-.5)*.53)/3;
        const p={x:a[0]+(b[0]-a[0])*v,y:a[1]+(b[1]-a[1])*v};
        rim.push(p);
        const k=.34+.34*noise(seed+rim.length*13);
        mid.push({x:center.x+(p.x-center.x)*k,y:center.y+(p.y-center.y)*k});
      }
    }
    const facets=[];
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      facets.push([center,mid[i],mid[j]],[mid[i],rim[i],rim[j],mid[j]]);
    }
    const pieces=facets.map((poly,i)=>{
      const x=poly.reduce((s,p)=>s+p.x,0)/poly.length,y=poly.reduce((s,p)=>s+p.y,0)/poly.length;
      const a=Math.atan2(y-center.y,x-center.x)+(noise(seed+i*23)-.5)*.48;
      return {x,y,pts:poly.map(p=>({x:p.x-x,y:p.y-y})),a,lag:noise(seed+i*17)*.10,
        speed:.65+noise(seed+i*31)*.65,spin:(noise(seed+i*23+7)-.5)*3.6,
        tint:noise(seed+i*41),inner:i%2===0};
    });
    const mesh={rim,mid,center,facets,pieces};
    if(iceFractureMeshes.size>=128)iceFractureMeshes.delete(iceFractureMeshes.keys().next().value);
    iceFractureMeshes.set(key,mesh);return mesh;
  }
  function iceBridgeCracks(g,tr,tile){
    const stress=clamp(tr.iceStress||0);
    if(stress<=.025)return;
    const r=tile*.49,mesh=iceFractureMesh(r,tr.x*.11+tr.y*.07);
    g.save();g.translate(tr.x,tr.y);g.beginPath();g.rect(-r,-r,r*2,r*2);g.clip();
    for(let i=0;i<mesh.rim.length;i++){
      const a=mesh.mid[i],b=mesh.rim[i],c=mesh.center,k=clamp(stress*1.65-i*.034);
      if(k<=0)continue;
      for(const pass of [0,1]){
        g.beginPath();g.moveTo(c.x,c.y);
        if(k<.54)g.lineTo(c.x+(a.x-c.x)*k/.54,c.y+(a.y-c.y)*k/.54);
        else{g.lineTo(a.x,a.y);g.lineTo(a.x+(b.x-a.x)*(k-.54)/.46,a.y+(b.y-a.y)*(k-.54)/.46);}
        g.lineJoin="round";g.lineWidth=pass?1.1:3.2;g.strokeStyle=pass?"#e5fbff":"#244e69";
        g.globalAlpha=pass?.85:.72;g.stroke();
      }
      if(stress>.45){
        const q=mesh.mid[(i+1)%mesh.mid.length],v=clamp((stress-.45)*2.1);
        g.beginPath();g.moveTo(a.x,a.y);g.lineTo(a.x+(q.x-a.x)*v,a.y+(q.y-a.y)*v);
        g.strokeStyle="#bfefff";g.lineWidth=1.1;g.globalAlpha=.8;g.stroke();
      }
    }
    g.restore();
  }
  function iceSheetFracture(g,f,t){
    const r=f.radius*.98,mesh=iceFractureMesh(r,f.seed),pit=f.kind==="iceBridgeShatter";
    const trace=pts=>{g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(let j=1;j<pts.length;j++)g.lineTo(pts[j].x,pts[j].y);g.closePath();};
    const alpha=g.globalAlpha,split=clamp((t-.12)/.88);
    // First show the disappearing surface itself, then open the seams.
    // No independent particle can appear before the sheet starts to split.
    g.save();
    if(pit){g.beginPath();g.rect(-r,-r,r*2,r*2);g.clip();}
    if(t<.20){
      const k=clamp(t/.12);
      g.globalAlpha=alpha*.72*(1-clamp((t-.12)/.08));
      trace(mesh.rim);g.fillStyle="#8dc7e2";g.fill();
      g.strokeStyle="#d2efff";g.lineWidth=1.2;g.stroke();
      for(let i=0;i<mesh.rim.length;i++){
        const v=clamp(k*1.5-i*.035),a=mesh.mid[i],b=mesh.rim[i],c=mesh.center;
        if(v<=0)continue;
        g.beginPath();g.moveTo(c.x,c.y);
        if(v<.48)g.lineTo(c.x+(a.x-c.x)*v/.48,c.y+(a.y-c.y)*v/.48);
        else{g.lineTo(a.x,a.y);g.lineTo(a.x+(b.x-a.x)*(v-.48)/.52,a.y+(b.y-a.y)*(v-.48)/.52);}
        g.lineWidth=2.8;g.strokeStyle="#284e65";g.stroke();
        g.lineWidth=1;g.strokeStyle="#e9faff";g.stroke();
      }
    }
    for(const p of mesh.pieces){
      const u=clamp((split-p.lag)/(1-p.lag));
      const flight=Math.min(1,u/.68),ease=1-Math.pow(1-u,2);
      const travel=pit?-r*.20*ease:r*.70*p.speed*ease;
      // Ordinary shards fly up then settle with a short skid; pit shards
      // fall inward, shrink with depth and remain clipped by the opening.
      const z=pit?-r*1.1*u*u:4*r*.46*p.speed*flight*(1-flight);
      const scale=pit?1-.68*u:1-.20*u;
      const flip=Math.max(.20,Math.abs(Math.cos(u*(pit?2.3:3.1)*p.speed)));
      const opacity=clamp((t-.085)/.06)*Math.pow(1-clamp((u-.56)/.44),.85);
      if(opacity<=0)continue;
      const x=p.x+Math.cos(p.a)*travel,y=p.y+Math.sin(p.a)*travel;
      if(!pit&&z>1){
        g.globalAlpha=alpha*opacity*.23;g.fillStyle="#244157";
        g.beginPath();g.ellipse(x+2,y+2,r*.15,r*.055,0,0,TAU);g.fill();
      }
      g.save();g.translate(x,y-z);g.rotate(p.spin*u);g.scale(scale,scale*flip);
      g.globalAlpha=alpha*opacity;
      // A separate edge face gives each irregular shard real thickness.
      g.save();g.translate(0,2.6+1.5*p.tint);trace(p.pts);g.fillStyle="#306581";g.fill();g.restore();
      trace(p.pts);
      g.fillStyle=p.tint>.66?"#b5deef":p.tint>.33?"#8fc1df":"#76aaca";g.fill();
      g.strokeStyle="#d8f4ff";g.lineWidth=.9;g.stroke();
      const a=p.pts[0],b=p.pts[1],c=p.pts[2];
      g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineTo(c.x*.64,c.y*.64);g.closePath();
      g.fillStyle="#e9f8ff";g.globalAlpha=alpha*opacity*.24;g.fill();
      g.globalAlpha=alpha*opacity*.9;
      g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineWidth=1.6;g.strokeStyle="#f2fcff";g.stroke();
      g.restore();
    }
    // Small crystal splinters follow a short ballistic arc, never smoke blobs.
    if(split>0)for(let i=0;i<12;i++){
      const a=i*2.399+noise(f.seed+i),u=clamp((split-noise(f.seed+i*9)*.12)/.88);
      const d=r*(.19+(pit?.22:.90)*u)*(.7+noise(i+f.seed)*.5);
      const z=pit?-r*u*u:4*r*.28*u*(1-u);
      g.globalAlpha=alpha*Math.pow(1-u,1.6);
      shard(g,Math.cos(a)*d,Math.sin(a)*d-z,2+noise(f.seed+i*3)*4,1.2,a+u*4,"#e6faff");
    }
    g.restore();
  }
  function environmentEvent(g,f,t){
    const rain=f.kind==='rainCast',ice=f.kind==='frostBind'||f.kind==='frostBreak';
    const fade=Math.pow(1-t,1.2),r=f.radius||30;
    g.save();
    if(rain){
      for(let i=0;i<45;i++){
        const p=(t*3+noise(i+f.seed))%1,a=i*2.4,d=Math.sqrt(noise(i*7+f.seed))*r;
        const x=Math.cos(a)*d,y=Math.sin(a)*d*.72-(1-p)*100;
        g.globalAlpha=fade*(.3+.5*p);g.strokeStyle='#b9e5fa';g.lineWidth=1.2;
        g.beginPath();g.moveTo(x-3,y-12);g.lineTo(x,y);g.stroke();
        if(p>.83){g.beginPath();g.ellipse(x,Math.sin(a)*d*.72,3+(p-.83)*22,1+(p-.83)*9,0,0,TAU);g.stroke();}
      }
    }else if(ice){
      for(let i=0;i<18;i++){
        const a=i*2.4,d=(f.kind==='frostBind'?1-t:t)*r*(.5+noise(i)*.7);
        g.globalAlpha=fade;shard(g,Math.cos(a)*d,Math.sin(a)*d*.7-12-Math.sin(t*Math.PI)*16,4+noise(i)*6,1.7,a+t*3,'#c5f1ff');
      }
      disk(g,0,-12,r,'#a5e8ff',fade*.2,true);
    }else if(f.kind==='fuseDouse'){
      for(let i=0;i<7;i++){const p=clamp(t*1.3-i*.06);disk(g,Math.sin(i*2.4)*12*p,-22-p*42,4+p*11,'#dceaf0',fade*.35);}
      for(let i=0;i<10;i++){const a=i*2.4,d=t*36;g.globalAlpha=fade;shard(g,Math.cos(a)*d,Math.sin(a)*d*.5-Math.sin(t*Math.PI)*15,2.5,1,a,'#b6e8ff');}
    }else if(f.kind==='earthSink'){
      for(let i=0;i<14;i++){const a=i*2.4,d=r*(.3+t*.4);g.globalAlpha=fade;shard(g,Math.cos(a)*d,Math.sin(a)*d*.75+t*10,6*(1-t),2,a,'#a18c70');}
      g.globalAlpha=fade*.7;g.strokeStyle='#aed7d3';g.lineWidth=1.5;g.beginPath();g.ellipse(0,0,r*(.7+t*.4),r*(.5+t*.3),0,0,TAU);g.stroke();
    }
    g.restore();
  }
  function electrolysis(g,w,time=0){
    if(!(w.electricTime>0)||!(w.electrolysis>0))return;
    const progress=clamp(w.electrolysis/1.45);
    g.save();g.strokeStyle='#e0efb7';g.lineWidth=1;
    for(let i=0;i<9;i++){
      const p=(time*1.3+i/9)%1,a=i*2.4,d=w.radius*Math.sqrt(noise(i+7))*.7;
      g.globalAlpha=progress*(1-p)*.7;
      g.beginPath();g.arc(w.x+Math.cos(a)*d,w.y+Math.sin(a)*d*.7-p*21,1+p*2.5,0,TAU);g.stroke();
    }
    g.restore();
  }
  function gas(g,z,time=0){
    g.save();g.translate(z.x,z.y-13);g.globalAlpha*=clamp(z.life/1.2)*.65;
    for(let i=0;i<9;i++){const a=i*2.4+time*.09,rr=z.radius*Math.sqrt((i+.5)/9)*.65;
      const x=Math.cos(a)*rr,y=Math.sin(a)*rr*.55+Math.sin(time*.7+i)*3;
      disk(g,x,y,z.radius*(.35+noise(i)*.2),'#9b8754',.4);disk(g,x-4,y-5,z.radius*.22,'#c3b481',.13);}
    g.restore();
  }
  function steam(g,z,time=0){
    const fade=clamp(z.life/Math.min(1.5,z.maxLife||6.5));
    g.save();g.translate(z.x,z.y-16);g.globalAlpha*=fade*0.78;
    for(let i=0;i<12;i++){
      const a=i*2.3+time*0.22,rr=z.radius*Math.sqrt((i+0.5)/12)*0.72;
      const drift=(time*0.55+i*0.27)%1;
      const x=Math.cos(a)*rr,y=Math.sin(a)*rr*0.5-drift*24;
      const puffAlpha=Math.sin(drift*Math.PI)*0.48;
      disk(g,x,y,z.radius*(0.30+noise(i+5)*0.22),'#dceef8',puffAlpha);
      disk(g,x-3,y-5,z.radius*0.2,'#ffffff',puffAlpha*0.5);
    }
    g.restore();
  }
  function explosion(g,f,t){
    const rays=f.rays||[],radius=f.radius||200,seed=f.seed||0;
    const expansion=1-Math.pow(1-clamp(t/.52),3),heat=clamp(1-t/.62),lift=f.lift||10;
    g.save();
    // The footprint uses the same occluding walls as the blast damage.
    if(rays.length>2){g.beginPath();rays.forEach((r,i)=>{const x=Math.cos(r.angle)*r.reach,y=Math.sin(r.angle)*r.reach;i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();g.clip();}
    disk(g,0,-lift*.3,radius*(.16+.55*expansion),'#f45924',heat*.45,true);
    if(t<.62){
      disk(g,0,-lift-t*25,radius*(.14+.13*expansion),'#c84727',heat*.8);
      disk(g,0,-lift-t*25,radius*(.12+.10*expansion),'#ff9c38',heat*.85,true);
      disk(g,0,-lift-8-t*25,radius*.095,'#ffde87',heat*.75,true);
    }
    if(t<.17){
      const flash=1-t/.17;
      disk(g,0,-lift,45+radius*.13*(1-flash),'#fff0c0',flash*.9,true);
      for(let i=0;i<9;i++)shard(g,0,-lift,18+radius*.19*(1-flash),2*flash,i*TAU/9+seed,'#fff3ce');
    }
    for(let i=0;i<rays.length;i++){
      const ray=rays[i],r=ray.reach;if(r<8)continue;
      const a=ray.angle,dx=Math.cos(a),dy=Math.sin(a),n=seed+i*17;
      const reach=r*(.18+noise(n)*.76),dist=reach*expansion;
      const size=Math.min(56,18+radius*.085)*( .75+noise(n+1)*.65);
      const x=dx*dist,y=dy*dist-lift*(1-t*.6)-t*23;
      if(t<.62){
        disk(g,x,y,size*(.85+expansion*.6),'#b94426',heat*.6);
        disk(g,x,y,size*(.6+expansion*.6),'#e45a28',heat*.7,true);
        disk(g,x-dx*size*.25,y-dy*size*.25,size*.7,'#ffac43',heat*.75,true);
        disk(g,x-dx*size*.4,y-dy*size*.4,size*.3,'#ffe9a0',heat*.85,true);
        if(i%2===0)shard(g,dx*dist*.9,dy*dist*.9-lift,12+size*heat,1+heat*2,a,'#ffc76a');
      }
      if(t>.12){
        const q=clamp((t-.12)/.88),fade=Math.sin(Math.PI*q)*.48;
        const swirl=Math.sin(i*2.3+t*5)*size*.18;
        disk(g,x*.83+swirl,y-10-t*25,size*(.85+q*.9),'#514a46',fade);
        disk(g,x*.83-size*.2+swirl,y-16-t*25,size*.63,'#8d8071',fade*.4);
      }
      if(i%2===0&&t<.85){
        const d=r*(.45+noise(n+4)*.45)*expansion,arc=Math.sin(clamp(t/.85)*Math.PI)*(18+noise(n+5)*40);
        g.save();g.globalAlpha*=1-t/.85;
        shard(g,dx*d,dy*d-lift-arc,3+noise(n+3)*7,.9,a+t*8,t<.3?'#ffdc91':'#8d7561');g.restore();
      }
    }
    if(t<.45&&rays.length){
      g.globalAlpha*=Math.pow(1-t/.45,1.5);g.strokeStyle='#efca9a';g.lineWidth=3*(1-t/.45)+.5;
      g.beginPath();rays.forEach((r,i)=>{const d=Math.min(r.reach,radius*clamp(t/.36)),x=Math.cos(r.angle)*d,y=Math.sin(r.angle)*d;i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();g.stroke();
    }
    g.restore();
  }
  // Wall-clipped directional wingbeat and the non-hazardous mist it disperses.
  function airflow(g,effects,project=null){
    for(const f of effects||[]){
      if(!(f.life>0))continue;
      const t=clamp(1-f.life/(f.maxLife||.5)),fade=Math.sin(Math.PI*Math.min(.999,t+.06))*Math.pow(1-t,.45);
      const p=project?project(f):{x:f.x,y:f.y,scale:1},s=p.scale||1;
      g.save();g.translate(p.x,p.y);g.scale(s,s);
      if(f.kind==="gust"){
        for(let i=0;i<(f.rays||[]).length;i++){
          const ray=f.rays[i],reach=ray.reach;if(reach<16)continue;
          const lag=noise(f.seed+i*13)*.16,phase=clamp((t-lag)/(1-lag));
          const front=Math.min(reach,reach*(.12+.88*(1-Math.pow(1-phase,2)))*(0.78+.22*noise(f.seed+i*5))),len=Math.min(front*.86,35+noise(f.seed+i)*60);
          g.save();g.rotate(ray.angle);
          const end=front,begin=Math.max(3,end-len),bend=(noise(f.seed+i*3)-.5)*24+Math.sin(t*5+i)*4;
          const grad=g.createLinearGradient(begin,0,end,0);
          grad.addColorStop(0,"rgba(185,220,232,0)");grad.addColorStop(.48,"rgba(185,220,232,.32)");grad.addColorStop(1,"rgba(234,249,249,.03)");
          g.globalAlpha*=fade*(.5+.5*noise(f.seed+i*11));
          g.fillStyle=grad;g.beginPath();g.moveTo(begin,0);g.quadraticCurveTo((begin+end)*.55,bend-4,end,0);
          g.quadraticCurveTo((begin+end)*.55,bend+4,begin,0);g.fill();
          g.strokeStyle="rgba(232,248,248,.48)";g.lineWidth=.7+noise(i+f.seed)*1.15;g.lineCap="round";
          g.beginPath();g.moveTo(begin+len*.3,bend*.2);g.quadraticCurveTo(end-len*.3,bend*.75,end-2,0);g.stroke();
          for(let j=0;j<2;j++){
            const x=Math.min(reach,front*(.55+.35*noise(f.seed+i*9+j))),y=(noise(i*11+j)-.5)*8;
            disk(g,x,y,2+noise(i+j)*2,"#d1e4df",.3*fade);
          }
          g.restore();
        }
      }else if(f.kind==="iceBridgeShatter"||f.kind==="iceSpikeShatter"){
        iceSheetFracture(g,f,t);
      }else if(['rainCast','frostBind','frostBreak','fuseDouse','earthSink'].includes(f.kind)){
        environmentEvent(g,f,t);
      }else if(f.kind==="bombBlast"){
        explosion(g,f,t);
      }else if(f.kind==="gasBlast"){
        explosion(g,f,t);
      }else if(f.kind==="disperse"){
        const color=f.cloudKind==="gas"?"#b1a477":"#dceef8",r=f.radius||65,dx=f.dx||0,dy=f.dy||0;
        for(let i=0;i<16;i++){
          const a=noise(f.seed+i*11)*TAU,d=r*Math.sqrt(noise(f.seed+i*7))*.55;
          const drift=(18+noise(f.seed+i*17)*42)*t,swirl=Math.sin(t*4+i)*r*.10*t;
          const x=Math.cos(a)*d+dx*drift-dy*swirl,y=Math.sin(a)*d*.56+dy*drift+dx*swirl-t*20;
          const rr=r*(.16+noise(i+f.seed)*.16)*(1+t*.35);
          disk(g,x,y,rr,color,(1-t)*(1-t)*.38);
          disk(g,x-2,y-3,rr*.58,f.cloudKind==="gas"?"#d0c49b":"#f5fcff",(1-t)*(1-t)*.18);
        }
      }
      g.restore();
    }
  }
  function particle(g,p){
    const fade=clamp(p.life/p.max),angle=Math.atan2(p.vy||0,p.vx||1);
    g.save();g.globalAlpha*=fade;
    shard(g,p.x,p.y,(p.r||2)*(1+fade),Math.max(.35,(p.r||2)*.22),angle,p.color||'#e6bd71');
    g.restore();
  }
  function goldLegCharge(g,x,y,time=0,opts={}){
    const timed=!!opts.timed,charges=opts.charges||0;
    const strength=timed?1:clamp(0.65+(charges||1)*0.12,0.65,1);
    const tick=Math.floor(time*14),phase=time*14-tick;
    const baseSeed=(opts.seed??x*0.037+y*0.019);
    const sNoise=n=>noise(baseSeed+tick*17.3+n*11.7);
    const glowAlpha=(0.24+0.12*Math.sin(time*11))*strength;
    g.save();
    g.setLineDash([]);g.lineCap='round';g.lineJoin='round';
    // Ground electrostatic induction halo + warm golden metallic bounce
    disk(g,x,y-2,22,'#35a6ea',glowAlpha,true);
    disk(g,x,y-6,14,'#f5c758',glowAlpha*0.35,true);
    // Dual leg-hugging vertical Tesla coils (left & right ankles)
    for(const side of [-1,1]){
      const ax=x+side*8,ay=y-3,h=22+4*sNoise(side*5+1);
      const pts=[[ax,ay]];
      for(let j=1;j<=4;j++){
        const q=j/4,jx=(sNoise(side*19+j*3)-0.5)*7*Math.sin(q*Math.PI);
        pts.push([ax+jx+side*q*1.5,ay-h*q]);
      }
      bolt(g,pts,(0.62+0.32*Math.sin(Math.PI*phase))*strength);
      const mid=pts[2];
      const fDir=side*(sNoise(side*23+7)>0.4?1:-1);
      bolt(g,[mid,[mid[0]+fDir*5,mid[1]-4],[mid[0]+fDir*8,mid[1]-7]],0.62*strength);
      disk(g,ax,ay-6,5.5,'#7ce8ff',0.22*strength,true);
    }
    // Periodic cross-leg discharge arc bridging left and right golden treads
    if(noise(tick*7+baseSeed)>0.35){
      const lx=x-8,rx=x+8,ly=y-11,ry=y-8;
      const bridge=[[lx,ly]];
      for(let j=1;j<=3;j++){
        const q=j/4;
        bridge.push([lx+(rx-lx)*q,ly+(ry-ly)*q+(sNoise(41+j*5)-0.5)*7]);
      }
      bridge.push([rx,ry]);
      bolt(g,bridge,0.85*strength);
    }
    // Rising ionized sparks
    const sparkCount=5+Math.floor(sNoise(61)*3);
    g.save();g.globalAlpha*=0.85*strength;
    for(let i=0;i<sparkCount;i++){
      const sp=(time*2.4+noise(baseSeed+i*9.1))%1;
      const sx=x+(noise(baseSeed+i*13.7)-0.5)*22,sy=y-4-sp*24;
      shard(g,sx,sy,(2.5+noise(i+baseSeed)*3.5)*(1-sp*0.6),0.9,-Math.PI/2+(sNoise(i+70)-0.5)*0.5,i%3===0?'#ffeaa2':'#c6f8ff');
    }
    // Subtle conductive trail sparks when moving
    if(opts.moving){
      const vx=opts.vx||0,vy=opts.vy||0,sp=Math.hypot(vx,vy);
      if(sp>0.01){
        const bx=-vx/sp,by=-vy/sp,ang=Math.atan2(by,bx);
        for(let i=0;i<3;i++){
          const p=((time*3.2+i*0.33)%1);
          const dist=6+p*14,lat=(sNoise(90+i)-0.5)*8;
          shard(g,x+bx*dist-by*lat,y-2+by*dist+bx*lat,(3.2-p*1.8),0.8,ang,i%2?'#c6f8ff':'#ffeaa2');
        }
      }
    }
    g.restore();
    g.restore();
  }
  function frontalGuard(g,x,y,dirX,dirY,time=0,opts={}){
    const gold=opts.theme!=='stone',windup=opts.windup||0;
    const hits=opts.hits||0,maxHits=opts.maxHits||3,rem=Math.max(0,maxHits-hits);
    const angle=Math.atan2(dirY||0,dirX||1);
    const bloomCol=gold?'#ffcf66':'#8fc9e8';
    const rimCol=gold?'#fff1b0':'#d8f3ff';
    const plateCol=gold?'rgba(255,212,96,0.28)':'rgba(140,196,230,0.28)';
    const edgeCol=gold?'#f2be54':'#96c8e6';
    g.save();g.translate(x,y-14);g.rotate(angle);
    if(windup>0){
      const pulse=0.65+0.35*Math.sin(time*14);
      g.strokeStyle=edgeCol;g.lineWidth=2.5;g.setLineDash([5,5]);
      g.globalAlpha*=0.72*pulse;
      g.beginPath();g.arc(0,0,28,-0.92,0.92);g.stroke();
      g.setLineDash([]);
      for(let i=0;i<4;i++){
        const a=-0.66+i*0.44,p=(time*2.6+i*0.25)%1,r=38-p*13;
        shard(g,Math.cos(a)*r,Math.sin(a)*r,6*(1-p*0.4),1.4,a+Math.PI,rimCol);
      }
    }else{
      disk(g,24,0,22,bloomCol,0.26,true);
      // 3 curved faceted shield segments
      g.fillStyle=plateCol;g.strokeStyle=edgeCol;g.lineWidth=2;
      for(let i=-1;i<=1;i++){
        const a0=i*0.62-0.27,a1=i*0.62+0.27;
        g.beginPath();g.arc(0,0,30,a0,a1);g.arc(0,0,23,a1,a0,true);g.closePath();
        g.fill();g.stroke();
      }
      // Bright specular rim + travelling sheen
      g.strokeStyle=rimCol;g.lineWidth=2.4;g.lineCap='round';
      g.beginPath();g.arc(0,0,29,-0.9,0.9);g.stroke();
      const sheen=-0.75+((time*1.4)%1)*1.5;
      g.strokeStyle='#ffffff';g.lineWidth=3.2;g.globalAlpha*=0.75;
      g.beginPath();g.arc(0,0,29,sheen,sheen+0.28);g.stroke();
      g.globalAlpha/=0.75;
      // Remaining block pips along outer crest
      for(let i=0;i<rem;i++){
        const a=(i-(rem-1)*0.5)*0.42,px=Math.cos(a)*33,py=Math.sin(a)*33;
        shard(g,px,py,5,2.2,a,rimCol);
      }
    }
    g.restore();
  }
  function medusaGaze(g,sx,sy,tx,ty,time=0,opts={}){
    const dx=tx-sx,dy=ty-sy,d=Math.hypot(dx,dy);
    if(d<1)return;
    const ang=Math.atan2(dy,dx);
    const progress=clamp(1-(opts.remaining||0)/(opts.total||1.2));
    const pulse=0.8+0.2*Math.sin(time*12);
    g.save();
    // Serpentine eye flare at origin
    disk(g,sx,sy,13*pulse,'#b46bff',0.48,true);
    disk(g,sx,sy,5,'#e9ffd9',0.9,true);
    g.fillStyle='#2a123d';g.beginPath();g.ellipse(sx,sy,1.2,4.2,0,0,TAU);g.fill();
    // Gaze cone & undulating mystic ribbons along sightline
    g.save();g.translate(sx,sy);g.rotate(ang);
    g.fillStyle='rgba(178,108,245,0.14)';
    g.beginPath();g.moveTo(0,-2);g.lineTo(d,-13);g.lineTo(d,13);g.lineTo(0,2);g.closePath();g.fill();
    for(const [col,phase,w] of [['rgba(208,150,255,0.75)',0,2.2],['rgba(148,245,198,0.65)',Math.PI,1.5]]){
      g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();
      const steps=10;
      for(let i=0;i<=steps;i++){
        const q=i/steps,px=d*q,py=Math.sin(q*9-time*9+phase)*(2+q*6);
        if(i===0)g.moveTo(px,py);else g.lineTo(px,py);
      }
      g.stroke();
    }
    // 3 travelling concentric focus rings
    for(let i=0;i<3;i++){
      const p=(time*1.3+i/3)%1,rx=d*p,rad=3+p*8;
      g.strokeStyle=`rgba(225,196,255,${((1-p)*0.75).toFixed(2)})`;
      g.lineWidth=1.6;g.beginPath();g.ellipse(rx,0,rad*0.45,rad,0,0,TAU);g.stroke();
    }
    g.restore();
    // Tightening petrification lock-on arcs at target
    const lockR=24-progress*10;
    g.strokeStyle='#e4c9ff';g.lineWidth=2.2;g.lineCap='round';
    for(let i=0;i<4;i++){
      const a0=i*Math.PI/2+0.2+time*1.6;
      g.beginPath();g.arc(tx,ty,lockR,a0,a0+0.85);g.stroke();
    }
    for(let i=0;i<4;i++){
      const sp=(time*1.7+i*0.25)%1;
      disk(g,tx+(noise(i*11)-0.5)*20,ty+8-sp*24,1.8,'#d7d9e6',(1-sp)*0.55);
    }
    g.restore();
  }
  function goldFocusLink(g,sx,sy,tx,ty,time=0){
    const dx=tx-sx,dy=ty-sy,d=Math.hypot(dx,dy);
    if(d<1)return;
    const cx=(sx+tx)*0.5,cy=(sy+ty)*0.5-Math.min(26,d*0.16);
    g.save();g.lineCap='round';
    // Outer gold glow & crisp inner core
    g.strokeStyle='rgba(244,202,92,0.34)';g.lineWidth=5.5;
    g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo(cx,cy,tx,ty);g.stroke();
    g.strokeStyle='#ffe89c';g.lineWidth=1.9;
    g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo(cx,cy,tx,ty);g.stroke();
    // 4 flowing energy beads along the quadratic Bezier
    for(let i=0;i<4;i++){
      const t=(time*1.25+i*0.25)%1,mt=1-t;
      const bx=mt*mt*sx+2*mt*t*cx+t*t*tx,by=mt*mt*sy+2*mt*t*cy+t*t*ty;
      disk(g,bx,by,5.5,'#ffcf5c',0.55,true);
      shard(g,bx,by,4,1.3,Math.atan2(ty-sy,tx-sx),'#fff4c4');
    }
    // Pulsing 4-point crown-star glint at target
    const gs=4.5+Math.sin(time*8)*1.5;
    disk(g,tx,ty-6,9,'#ffd86b',0.45,true);
    g.fillStyle='#fff6cc';g.beginPath();
    g.moveTo(tx,ty-6-gs);g.lineTo(tx+gs*0.28,ty-6-gs*0.28);g.lineTo(tx+gs,ty-6);
    g.lineTo(tx+gs*0.28,ty-6+gs*0.28);g.lineTo(tx,ty-6+gs);g.lineTo(tx-gs*0.28,ty-6+gs*0.28);
    g.lineTo(tx-gs,ty-6);g.lineTo(tx-gs*0.28,ty-6-gs*0.28);g.closePath();g.fill();
    g.restore();
  }
  function dashTelegraph(g,x,y,dirX,dirY,len,time=0,opts={}){
    if(len<=1)return;
    const themes={
      pounce:{fill:'rgba(123,246,178,0.16)',stroke:'#7bf6b2',core:'#d8ffdc'},
      maiden_swoop:{fill:'rgba(247,178,212,0.17)',stroke:'#f7b2d4',core:'#ffe6f4'},
      wheel:{fill:'rgba(250,179,113,0.17)',stroke:'#fab371',core:'#ffe5be'},
      anchorVolley:{fill:'rgba(159,197,255,0.14)',stroke:'#9fc5ff',core:'#e2eeff'}
    };
    const th=themes[opts.kind]||themes.pounce;
    const ang=Math.atan2(dirY||0,dirX||1),w=opts.kind==='anchorVolley'?5:11;
    g.save();g.translate(x,y);g.rotate(ang);
    // Soft tapered ground corridor ribbon
    g.fillStyle=th.fill;
    g.beginPath();g.moveTo(0,-w*0.55);g.lineTo(len,-w);g.lineTo(len,w);g.lineTo(0,w*0.55);g.closePath();g.fill();
    g.strokeStyle=th.stroke;g.lineWidth=1.5;g.globalAlpha*=0.72;
    g.beginPath();g.moveTo(0,-w*0.55);g.lineTo(len,-w);g.moveTo(0,w*0.55);g.lineTo(len,w);g.stroke();
    // Scrolling directional chevrons
    const step=28,offset=(time*65)%step;
    g.lineWidth=2.1;g.lineCap='round';g.lineJoin='round';
    for(let d=offset;d<len-8;d+=step){
      const fade=clamp(Math.sin((d/len)*Math.PI)*1.2,0.2,1);
      g.strokeStyle=th.core;g.globalAlpha=0.75*fade;
      g.beginPath();g.moveTo(d-6,-w*0.52);g.lineTo(d+3,0);g.lineTo(d-6,w*0.52);g.stroke();
    }
    g.globalAlpha=1;
    if(opts.kind==='anchorVolley'){
      disk(g,len,0,10,th.stroke,0.35,true);
      g.strokeStyle=th.core;g.lineWidth=1.8;
      g.beginPath();g.moveTo(len-8,0);g.lineTo(len+8,0);g.moveTo(len,0-8);g.lineTo(len,8);g.stroke();
    }else{
      const er=opts.endRadius||18,pulse=1+Math.sin(time*10)*0.08;
      disk(g,len,0,er*1.15,th.stroke,0.25,true);
      g.strokeStyle=th.stroke;g.lineWidth=2.4;
      g.beginPath();g.arc(len,0,er*pulse,0,TAU);g.stroke();
      g.strokeStyle=th.core;g.lineWidth=1.3;
      g.beginPath();g.arc(len,0,er*0.62,0,TAU);g.stroke();
    }
    g.restore();
  }
  function assassinDashTrail(g,x,y,dir,time=0){
    const d=dir>=0?1:-1;
    g.save();
    for(let i=1;i<=3;i++){
      const bx=x-d*i*10,by=y-15+Math.sin(time*16+i)*2;
      disk(g,bx,by,12-i*2,'#6b3fd9',0.24/i,true);
      shard(g,bx-d*4,by,14-i*2,2.2-i*0.35,d>0?0:Math.PI,'#b794ff');
    }
    g.restore();
  }
  function breakerTelegraph(g,x,y,time=0){
    const pulse=0.82+0.18*Math.sin(time*12);
    g.save();g.translate(x,y);
    disk(g,0,0,28,'#ff4a3d',0.22*pulse,true);
    g.fillStyle='rgba(255,70,58,0.14)';g.strokeStyle=`rgba(255,104,88,${(0.75*pulse).toFixed(2)})`;
    g.lineWidth=2.2;g.beginPath();g.ellipse(0,0,30*pulse,14*pulse,0,0,TAU);g.fill();g.stroke();
    // 5 inward-radiating fracture lines + rising gravel specks
    g.strokeStyle='rgba(255,190,150,0.75)';g.lineWidth=1.4;g.lineCap='round';
    for(let i=0;i<5;i++){
      const a=i*TAU/5+0.3;
      g.beginPath();g.moveTo(Math.cos(a)*8,Math.sin(a)*4);g.lineTo(Math.cos(a)*26,Math.sin(a)*11);g.stroke();
      const sp=(time*2.1+i*0.2)%1;
      shard(g,Math.cos(a)*18,Math.sin(a)*8-sp*14,3.5*(1-sp),1.1,-Math.PI/2,'#ffc394');
    }
    g.restore();
  }
  function mageCastSigil(g,x,y,time=0,isCold=false){
    const col=isCold?'#7de4ff':'#ff9444',core=isCold?'#dcf8ff':'#ffe4a8';
    g.save();g.translate(x,y);
    disk(g,0,-4,26,col,0.22,true);
    g.strokeStyle=col;g.lineWidth=1.8;
    g.beginPath();g.ellipse(0,0,26,11,0,0,TAU);g.stroke();
    g.beginPath();g.ellipse(0,0,17,7.2,0,0,TAU);g.stroke();
    // Inscribed 6-pointed star (2 counter-rotating triangles)
    g.strokeStyle=core;g.lineWidth=1.3;g.globalAlpha*=0.85;
    for(const dir of [1,-1]){
      const rot=time*2.4*dir;
      g.beginPath();
      for(let i=0;i<3;i++){
        const a=rot+i*TAU/3,px=Math.cos(a)*24,py=Math.sin(a)*10;
        if(i===0)g.moveTo(px,py);else g.lineTo(px,py);
      }
      g.closePath();g.stroke();
    }
    for(let i=0;i<5;i++){
      const sp=(time*1.8+i*0.2)%1,a=i*TAU/5+time;
      shard(g,Math.cos(a)*19,Math.sin(a)*8-sp*20,4*(1-sp),1.1,-Math.PI/2,core);
    }
    g.restore();
  }
  function clericChannel(g,sx,sy,tx,ty,time=0,hasAlly=true){
    g.save();
    if(hasAlly){
      const cx=(sx+tx)*0.5,cy=(sy+ty)*0.5-18;
      g.strokeStyle='rgba(255,216,102,0.42)';g.lineWidth=5;g.lineCap='round';
      g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo(cx,cy,tx,ty);g.stroke();
      g.strokeStyle='#fff2b2';g.lineWidth=1.8;g.stroke();
      for(let i=0;i<4;i++){
        const t=(time*1.5+i*0.25)%1,mt=1-t;
        const px=mt*mt*sx+2*mt*t*cx+t*t*tx,py=mt*mt*sy+2*mt*t*cy+t*t*ty;
        disk(g,px,py,4.5,'#ffe07d',0.65,true);
      }
      g.strokeStyle='rgba(155,255,180,0.72)';g.lineWidth=1.8;
      g.beginPath();g.ellipse(tx,ty+20,20,9,0,0,TAU);g.stroke();
      for(let i=0;i<3;i++){
        const a=time*2.6+i*TAU/3;
        disk(g,tx+Math.cos(a)*20,ty+20+Math.sin(a)*9,2.5,'#fff5c4',0.85,true);
      }
    }else{
      const gy=sy+28;
      disk(g,sx,gy,24,'#ffd866',0.22,true);
      g.strokeStyle='#ffe28a';g.lineWidth=2;
      g.beginPath();g.ellipse(sx,gy,26,11,0,0,TAU);g.stroke();
      g.strokeStyle='#b8ffcf';g.lineWidth=1.4;
      g.beginPath();g.ellipse(sx,gy,17,7,0,0,TAU);g.stroke();
      for(let i=0;i<5;i++){
        const p=(time*1.6+i*0.2)%1,a=i*TAU/5+time*1.5;
        shard(g,sx+Math.cos(a)*21,gy+Math.sin(a)*8-p*22,4.5*(1-p),1.2,-Math.PI/2,'#fff4be');
      }
    }
    g.restore();
  }
  function healGlow(g,x,y,alpha,time=0){
    const a=clamp(alpha);
    if(a<=0.01)return;
    g.save();g.globalAlpha*=a;
    disk(g,x,y-24,26,'#53ff93',0.28,true);
    disk(g,x,y-20,16,'#ffe894',0.2,true);
    g.strokeStyle='rgba(145,255,178,0.68)';g.lineWidth=2;
    g.beginPath();g.ellipse(x,y+2,20,8,0,0,TAU);g.stroke();
    for(let i=0;i<5;i++){
      const p=(time*1.8+i*0.2)%1,sx=x+(i-2)*7,sy=y-6-p*36,gs=3.2*(1-p*0.4);
      g.fillStyle=i%2?'#fff2b0':'#a8ffc8';
      g.beginPath();
      g.moveTo(sx,sy-gs);g.lineTo(sx+gs*0.28,sy-gs*0.28);g.lineTo(sx+gs,sy);
      g.lineTo(sx+gs*0.28,sy+gs*0.28);g.lineTo(sx,sy+gs);g.lineTo(sx-gs*0.28,sy+gs*0.28);
      g.lineTo(sx-gs,sy);g.lineTo(sx-gs*0.28,sy-gs*0.28);g.closePath();g.fill();
    }
    g.restore();
  }
  function rangerAim(g,sx,sy,tx,ty,time=0,isRain=false){
    g.save();
    g.strokeStyle='rgba(255,104,92,0.52)';g.lineWidth=1.6;g.setLineDash([7,5]);
    g.beginPath();g.moveTo(sx,sy);g.lineTo(tx,ty);g.stroke();
    g.setLineDash([]);
    const r=isRain?38:13,pulse=1+Math.sin(time*11)*0.07;
    disk(g,tx,ty,r*0.55,'#ff6b5c',0.16,true);
    g.strokeStyle='#ff8a78';g.lineWidth=1.9;
    g.beginPath();g.arc(tx,ty,r*pulse,0,TAU);g.stroke();
    g.strokeStyle='#ffe0a8';g.lineWidth=1.5;
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      g.beginPath();g.moveTo(tx+Math.cos(a)*(r-5),ty+Math.sin(a)*(r-5));
      g.lineTo(tx+Math.cos(a)*(r+4),ty+Math.sin(a)*(r+4));g.stroke();
    }
    if(isRain){
      for(let i=0;i<6;i++){
        const p=(time*2.2+i/6)%1,a=i*2.4,d=r*0.65*noise(i*7+3);
        shard(g,tx+Math.cos(a)*d,ty+Math.sin(a)*d*0.6-(1-p)*22,7*(1-p*0.4),1,Math.PI/2,'#ffe4b5');
      }
    }
    g.restore();
  }
  function knightGuardArc(g,x,y,facing,time=0){
    const f=facing>0?1:-1,a0=f>0?-0.92:Math.PI-0.92,a1=f>0?0.92:Math.PI+0.92;
    g.save();g.translate(x+f*8,y-14);
    disk(g,f*22,0,18,'#6ec4ff',0.2,true);
    g.strokeStyle='rgba(130,202,255,0.42)';g.lineWidth=7.5;g.lineCap='round';
    g.beginPath();g.arc(0,0,28,a0,a1);g.stroke();
    g.strokeStyle='#b8e2ff';g.lineWidth=2.8;
    g.beginPath();g.arc(0,0,28,a0,a1);g.stroke();
    // 3 subtle facet ticks + travelling specular glint
    g.strokeStyle='#e8f7ff';g.lineWidth=1.5;
    for(const off of [-0.55,0,0.55]){
      const a=(a0+a1)*0.5+off;
      g.beginPath();g.moveTo(Math.cos(a)*24,Math.sin(a)*24);g.lineTo(Math.cos(a)*31,Math.sin(a)*31);g.stroke();
    }
    const sheen=a0+((time*1.3)%1)*(a1-a0-0.3);
    g.strokeStyle='#ffffff';g.lineWidth=3.2;
    g.beginPath();g.arc(0,0,28,sheen,sheen+0.3);g.stroke();
    g.restore();
  }
  function frostWarning(g,x,y,r,progress,time=0){
    const p=clamp(progress);
    g.save();g.translate(x,y);
    g.fillStyle='rgba(103,189,239,0.14)';g.strokeStyle='rgba(168,232,255,0.65)';g.lineWidth=2;
    g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.stroke();
    // Rotating 6-fold snowflake crystal spokes
    g.strokeStyle='rgba(216,248,255,0.65)';g.lineWidth=1.4;
    const rot=time*0.9;
    for(let i=0;i<6;i++){
      const a=rot+i*TAU/6;
      g.beginPath();g.moveTo(Math.cos(a)*r*0.2,Math.sin(a)*r*0.2);g.lineTo(Math.cos(a)*r*0.85,Math.sin(a)*r*0.85);g.stroke();
    }
    // Inward-converging chill shards
    for(let i=0;i<6;i++){
      const q=(time*1.8+i/6)%1,a=i*TAU/6+0.4,dist=r*(1-q*0.75);
      shard(g,Math.cos(a)*dist,Math.sin(a)*dist,5,1.4,a+Math.PI,'#dcf8ff');
    }
    // Crisp radial progress arc
    g.strokeStyle='#dcf8ff';g.lineWidth=3;
    g.beginPath();g.arc(0,0,r,-Math.PI/2,-Math.PI/2+TAU*p);g.stroke();
    g.restore();
  }
  function frostNova(g,x,y,r,alpha,time=0){
    const a=clamp(alpha),p=clamp(1-a);
    g.save();g.translate(x,y);g.globalAlpha*=a;
    disk(g,0,0,r*0.75,'#8ce4ff',0.38*(1-p*0.4),true);
    g.fillStyle='rgba(146,225,255,0.28)';g.strokeStyle='#dcf8ff';g.lineWidth=2.5;
    g.beginPath();g.arc(0,0,r*(0.4+p*0.6),0,TAU);g.fill();g.stroke();
    // 8 asymmetric multi-faceted erupting ice crystals
    for(let i=0;i<8;i++){
      const ang=i*TAU/8+noise(i*5)*0.2,d=r*(0.28+0.48*noise(i*11+2))*(0.6+p*0.4);
      const cx=Math.cos(ang)*d,cy=Math.sin(ang)*d,h=10+noise(i*13)*8;
      g.fillStyle='rgba(162,232,255,0.78)';g.strokeStyle='#ecfbff';g.lineWidth=1.3;
      g.beginPath();g.moveTo(cx-5,cy+4);g.lineTo(cx,cy-h);g.lineTo(cx+5,cy+4);g.closePath();g.fill();g.stroke();
      g.fillStyle='rgba(255,255,255,0.5)';
      g.beginPath();g.moveTo(cx-2,cy+2);g.lineTo(cx,cy-h*0.85);g.lineTo(cx+1,cy+2);g.closePath();g.fill();
    }
    sparks(g,p,x*0.1+y*0.2,'#d4f7ff',10,r*0.95);
    g.restore();
  }
  function reflectedRay(g,beam,time=0){
    const lifeRatio=clamp((beam.life||0)/(beam.max||0.55));
    if(lifeRatio<=0.01)return;
    const pts=[[beam.x0,beam.y0],[beam.x1,beam.y1]];
    if(beam.points?.length){for(const p of beam.points)pts.push([p.x,p.y]);}
    else if(Number.isFinite(beam.x2))pts.push([beam.x2,beam.y2]);
    else if(Number.isFinite(beam.vx))pts.push([beam.x1+beam.vx*68,beam.y1+beam.vy*68]);
    const glowCol=beam.gaze?'#b87aff':'#5cd8ff',midCol=beam.gaze?'#d7b8ff':'#9aeaff';
    g.save();g.globalAlpha*=lifeRatio;g.lineCap='round';g.lineJoin='round';
    if(beam.gaze)g.setLineDash([6,4]);
    const trace=()=>{g.beginPath();pts.forEach(([px,py],i)=>i?g.lineTo(px,py):g.moveTo(px,py));};
    trace();g.strokeStyle=glowCol;g.lineWidth=beam.gaze?8:7;g.globalAlpha*=0.35;g.stroke();
    g.globalAlpha/=0.35;trace();g.strokeStyle=midCol;g.lineWidth=beam.gaze?3.2:2.8;g.stroke();
    g.setLineDash([]);trace();g.strokeStyle='#f5fcff';g.lineWidth=1.2;g.stroke();
    // Bright 4-point prism refraction flare at each intermediate bounce vertex
    for(let i=1;i<pts.length-1;i++){
      const [vx,vy]=pts[i],gs=6+Math.sin(time*15+i)*1.5;
      disk(g,vx,vy,12,glowCol,0.55,true);
      g.fillStyle='#ffffff';g.beginPath();
      g.moveTo(vx,vy-gs);g.lineTo(vx+gs*0.28,vy-gs*0.28);g.lineTo(vx+gs,vy);
      g.lineTo(vx+gs*0.28,vy+gs*0.28);g.lineTo(vx,vy+gs);g.lineTo(vx-gs*0.28,vy+gs*0.28);
      g.lineTo(vx-gs,vy);g.lineTo(vx-gs*0.28,vy-gs*0.28);g.closePath();g.fill();
    }
    g.restore();
  }
  function rallyPulse(g,x,y,t,alpha=1){
    const a=clamp(alpha),p=clamp(t);
    g.save();g.translate(x,y);g.globalAlpha*=a;
    disk(g,0,0,55*(1-p*0.35),'#ffcf61',0.28*(1-p),true);
    g.strokeStyle='#ffda83';g.lineWidth=3.6*(1-p*0.5);
    g.beginPath();g.arc(0,0,40+135*p,0,TAU);g.stroke();
    g.strokeStyle='#fff1b8';g.lineWidth=2.2*(1-p*0.4);
    g.beginPath();g.arc(0,0,25+95*p,0,TAU);g.stroke();
    for(let i=0;i<8;i++){
      const ang=i*TAU/8,r0=20+60*p,r1=r0+16*(1-p*0.5);
      shard(g,Math.cos(ang)*r0,Math.sin(ang)*r0,r1-r0,2,ang,'#ffe69c');
    }
    for(let i=0;i<6;i++){
      const ang=i*TAU/6+0.4,d=28+p*52;
      disk(g,Math.cos(ang)*d,Math.sin(ang)*d*0.7-p*26,2.5,'#ffeaab',(1-p)*0.75,true);
    }
    g.restore();
  }
  function hitRim(g,x,y,rx,ry,alpha,color='#ff7d5b',isWeak=false,time=0){
    const a=clamp(alpha);
    if(a<=0.01)return;
    g.save();g.translate(x,y);g.globalAlpha*=a;
    disk(g,0,0,Math.max(rx,ry)*0.82,color,0.28,true);
    g.strokeStyle=color;g.lineWidth=isWeak?3.4:2.6;g.lineCap='round';
    g.beginPath();g.ellipse(0,0,rx,ry,0,-0.85,0.85);g.stroke();
    g.beginPath();g.ellipse(0,0,rx,ry,0,Math.PI-0.85,Math.PI+0.85);g.stroke();
    if(isWeak){
      for(let i=0;i<4;i++){
        const ang=i*Math.PI/2+Math.PI/4,d=Math.max(rx,ry)*0.95+(1-a)*8;
        shard(g,Math.cos(ang)*d,Math.sin(ang)*d*0.8,8*a+2,2.1,ang,'#ffffff');
      }
    }
    g.restore();
  }
  root.CombatVFX={impact,projectile,dragonFlame,zone,waves,beams,mist,electricity,disk,wet,waterSheet,doorWaterSeepage,waterActorRipples,waterSplashes,furnitureFires,iceSheet,iceCurrent,iceBridgeCracks,gas,steam,airflow,particle,cutAngle,earthPath,bombStatus,environmentCast,electrolysis,goldLegCharge,frontalGuard,medusaGaze,goldFocusLink,dashTelegraph,assassinDashTrail,breakerTelegraph,mageCastSigil,clericChannel,healGlow,rangerAim,knightGuardArc,frostWarning,frostNova,reflectedRay,rallyPulse,hitRim,version:4};
  if(typeof module!=='undefined')module.exports=root.CombatVFX;
})(typeof window!=='undefined'?window:globalThis);
