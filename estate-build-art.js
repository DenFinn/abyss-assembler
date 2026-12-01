(function(root){
'use strict';
const ink='#211a29',brass='#bd9456';
function box(g,x,y,w,h,fill,stroke=ink,line=3){g.fillStyle=fill;g.strokeStyle=stroke;g.lineWidth=line;g.beginPath();g.roundRect(x,y,w,h,4);g.fill();g.stroke();}
function screw(g,x,y){g.fillStyle=brass;g.beginPath();g.arc(x,y,3,0,Math.PI*2);g.fill();g.strokeStyle=ink;g.lineWidth=1;g.beginPath();g.moveTo(x-2,y);g.lineTo(x+2,y);g.stroke();}
function base(g,T){const s=T/96;g.scale(s,s);box(g,-42,-37,84,79,'#292634');box(g,-40,-40,80,76,'#55505b',brass,2);for(const x of [-33,33])for(const y of [-33,29])screw(g,x,y);}
function lightning(g,x1,y1,x2,y2,t){g.beginPath();g.moveTo(x1,y1);for(let i=1;i<6;i++){const p=i/6;g.lineTo(x1+(x2-x1)*p+Math.sin(t*13+i*3)*4,y1+(y2-y1)*p+Math.cos(t*11+i)*4);}g.lineTo(x2,y2);g.stroke();}
function drawShock(g,tr,T,t,selected){
 const broken=tr.integrity===0,on=root.DungeonSim.isShockTrapLive(tr),ready=!broken&&tr.powered!==false;
 g.save();g.translate(tr.x,tr.y);base(g,T);
 box(g,-29,-26,58,50,'#302d3a','#24202b',2);
 for(let i=-1;i<=1;i++){g.strokeStyle=on?'#6e9eaf':'#716974';g.lineWidth=5;g.beginPath();g.moveTo(-22,i*13);g.lineTo(22,i*13);g.stroke();}
 for(const x of [-25,25]){
  box(g,x-7,-27,14,54,broken?'#4d424b':'#8f6946',ink,2);
  for(let y=-20;y<=20;y+=10){g.fillStyle=ready?'#a7c5d1':'#77727e';g.fillRect(x-8,y,16,5);}
 }
 g.fillStyle=on?'#b9faff':ready?'#52adca':'#776a65';g.beginPath();g.arc(0,-28,4,0,Math.PI*2);g.fill();
 if(on){
  // Three distinctly different arc frames, switching at 9 fps.
  const frames=[
   [[[-24,-20],[-15,-20],[-8,-7],[1,-19],[10,-12],[17,-20],[24,-20]],[[-24,0],[-13,8],[-4,-2],[6,12],[15,0],[24,0]],[[-24,20],[-14,13],[-7,22],[3,9],[14,20],[24,20]]],
   [[[-24,-20],[-14,-8],[-5,-22],[5,-9],[15,-17],[24,-10]],[[-24,-1],[-14,-9],[-7,8],[4,-5],[14,10],[24,0]],[[-24,20],[-14,23],[-6,10],[4,22],[13,12],[24,20]]],
   [[[-24,-10],[-16,-22],[-8,-13],[2,-24],[11,-10],[24,-20]],[[-24,0],[-16,12],[-6,-8],[3,5],[12,-4],[24,10]],[[-24,20],[-15,9],[-5,21],[5,13],[15,23],[24,20]]]
  ];
  const seed=Math.round(tr.x/96)+Math.round(tr.y/96)*2,frame=((Math.floor(t*9)+seed)%3+3)%3;
  g.save();g.beginPath();g.roundRect(-29,-25,58,49,4);g.clip();
  const draw=(pts,width,color)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();};
  g.lineCap='round';g.lineJoin='round';
  for(const pts of frames[frame]){
    draw(pts,7,'rgba(42,166,229,.40)');
    draw(pts,3.1,'#5cdcff');draw(pts,1.4,'#efffff');
  }
  const branch=frames[frame][frame][2];
  draw([branch,[branch[0]+6,branch[1]-5],[branch[0]+11,branch[1]-2]],1.6,'#bdf3ff');
  g.restore();
 }
 if(broken){g.strokeStyle='#171421';g.lineWidth=4;g.beginPath();g.moveTo(-22,-30);g.lineTo(3,-3);g.lineTo(-8,8);g.lineTo(22,27);g.stroke();}
 if(selected){g.strokeStyle='#ffe2a2';g.lineWidth=2;g.strokeRect(-45,-45,90,87);}
 g.restore();return true;
}
function drawMimic(g,tr,T,t,selected){
 g.save();g.translate(tr.x,tr.y);g.scale(T/96,T/96);
 g.fillStyle='#140f1d66';g.beginPath();g.ellipse(0,23,35,12,0,0,Math.PI*2);g.fill();
 box(g,-31,-9,62,35,'#805331');box(g,-33,-28,66,28,tr.integrity===0?'#5b493e':'#aa7545',ink,3);
 for(const x of [-22,17]){g.fillStyle=brass;g.fillRect(x,-25,6,48);}
 box(g,-6,-13,12,17,'#d9ac57',ink,2);
 g.fillStyle='#2a202b';g.fillRect(-1,-7,3,7);
 if(tr.mimicAwake||tr.revealed||tr.mimicRevealed||tr.flash>0||t-(tr.biteAt??-10)<.35){g.fillStyle='#211426';g.fillRect(-27,-1,54,12);g.fillStyle='#f8e9c8';for(let x=-21;x<26;x+=10){g.beginPath();g.moveTo(x,-1);g.lineTo(x+7,-1);g.lineTo(x+3,8);g.fill();}}
 if(selected){g.strokeStyle='#ffe2a2';g.lineWidth=2;g.strokeRect(-39,-35,78,66);}g.restore();return true;
}
function drawDoor(g,d,T,selected=false){
 const vertical=d.h>d.w,len=Math.max(d.w,d.h),depth=Math.min(d.w,d.h),broken=d.hp<=0;
 g.save();g.translate(d.x+d.w/2,d.y+d.h/2);if(vertical)g.rotate(Math.PI/2);
 box(g,-len/2+3,-depth/2+7,len-6,depth-14,'#24202c',brass,3);
 const half=(len-22)/2;
 for(const side of [-1,1]){
  const w=d.closed&&!broken?half:17,x=side<0?-len/2+10:len/2-10-w;
  box(g,x,-depth/2+13,w,depth-26,broken?'#514347':'#755447',ink,3);
  if(w>25){for(const off of [10,depth-38]){g.fillStyle='#aa895e';g.fillRect(x+3,-depth/2+13+off,w-6,6);}g.fillStyle='#d0ad6b';g.fillRect(side<0?x+w-11:x+5,-5,6,10);}
 }
 for(const x of [-len/2+7,len/2-7])for(const y of [-depth/2+12,depth/2-12])screw(g,x,y);
 if(broken){g.strokeStyle='#c4a184';g.lineWidth=3;g.beginPath();g.moveTo(-24,19);g.lineTo(-10,27);g.moveTo(5,16);g.lineTo(28,24);g.stroke();}
 if(selected){g.strokeStyle='#ffdf91';g.lineWidth=3;g.strokeRect(-len/2+1,-depth/2+3,len-2,depth-6);}
 g.restore();
}
function drawGeothermal(g,cell,T,t,highlight=false){
 g.save();g.translate(cell.c*T,cell.r*T);g.scale(T/96,T/96);
 // Natural basalt crust; the lightning is a translucent placement hint.
 g.fillStyle='#34313a';g.strokeStyle='#211e28';g.lineWidth=3;
 g.beginPath();[[5,9],[24,4],[48,8],[70,3],[91,12],[88,37],[93,62],[85,91],[61,87],[37,93],[10,87],[3,64],[8,41]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();g.stroke();
 g.fillStyle='#49434b';g.beginPath();g.moveTo(9,14);g.lineTo(36,10);g.lineTo(49,35);g.lineTo(27,45);g.lineTo(8,36);g.closePath();g.fill();
 g.fillStyle='#292630';g.beginPath();g.moveTo(50,54);g.lineTo(83,42);g.lineTo(87,71);g.lineTo(74,87);g.lineTo(42,82);g.closePath();g.fill();
 g.strokeStyle='#75483b';g.lineWidth=7;g.beginPath();g.moveTo(21,67);g.lineTo(34,58);g.lineTo(29,40);g.moveTo(75,26);g.lineTo(65,40);g.lineTo(72,60);g.stroke();
 g.strokeStyle='#e78749';g.lineWidth=2;g.stroke();
 g.save();g.globalAlpha*=highlight ? .68 : cell.generatorId ? .16 : .35;
 g.fillStyle=cell.generatorId?'#b49863':'#ffcc75';g.strokeStyle='#211b26';g.lineWidth=2;
 g.beginPath();g.moveTo(48,27);g.lineTo(35,49);g.lineTo(47,49);g.lineTo(41,66);g.lineTo(62,41);g.lineTo(50,41);g.lineTo(56,27);g.closePath();g.fill();g.stroke();
 g.restore();
 if(highlight){g.strokeStyle='rgba(255,218,150,.65)';g.lineWidth=2;g.setLineDash([6,5]);g.strokeRect(3,3,90,90);g.setLineDash([]);}
 if(highlight&&!cell.generatorId){g.fillStyle='#f6db9e';g.font='bold 11px sans-serif';g.textAlign='center';g.fillText((globalThis.GameI18n?.text || (text=>text))('可建发电机'),48,78);}
 g.restore();
}
function drawFaucet(g,tr,T,t,selected,state){
  const f=root.DungeonSim.faucetOrientation(state,tr),s=T/96;
  const open=!!(tr.faucetOpen&&tr.integrity!==0),flowing=open&&!state?.paused&&!state?.toyPreview;
  g.save();g.translate(tr.x,tr.y);g.rotate(Math.atan2(f.dy,f.dx));g.scale(s,s);
  // Local +X is always away from the mounting wall.
  const a=f.mounted?-43:-19,tip=a+42;
  // Ground/wall drop shadow underneath the pipe body.
  g.fillStyle='rgba(16,12,24,0.42)';
  g.beginPath();g.roundRect(a-4,-10,tip-a+10,28,7);g.fill();
  // Stepped cast-iron & brass wall mounting flange with 4 bolts.
  box(g,a-5,-19,11,38,'#4e4449','#211a29',2.2);
  box(g,a-2,-15,7,30,'#7b6246','#28212a',1.6);
  for(const y of [-13,13])screw(g,a,y);
  for(const y of [-6,6])screw(g,a+1,y);
  // Hexagonal pipe union collar.
  box(g,a+4,-10,10,20,'#9d7544',ink,2.2);
  g.fillStyle='#cfa367';g.fillRect(a+6,-7,6,4);
  g.fillStyle='#6b4c28';g.fillRect(a+6,3,6,4);
  // Cylindrical brass barrel with 3-tone metallic shading.
  box(g,a+12,-7.5,tip-a-16,15,'#b8884a',ink,2.2);
  g.fillStyle='#f2d399';g.fillRect(a+14,-5.5,tip-a-20,3.2);
  g.fillStyle='#6a4a27';g.fillRect(a+14,2.8,tip-a-20,3);
  if(flowing){
    // Draw floor splash directly underneath the downward-pointing elbow before the elbow dome.
    const sx=tip+9,sy=0;
    const jet=g.createLinearGradient(tip-6,0,sx+10,0);jet.addColorStop(0,"rgba(182,238,255,.25)");jet.addColorStop(.45,"rgba(190,240,255,.92)");jet.addColorStop(1,"rgba(95,199,236,.18)");
    g.strokeStyle=jet;g.lineWidth=7;g.lineCap="round";g.beginPath();g.moveTo(tip-5,0);g.quadraticCurveTo(tip+3,Math.sin(t*9)*1.4,sx+7,0);g.stroke();
    g.strokeStyle="rgba(235,253,255,.8)";g.lineWidth=1.8;g.beginPath();g.moveTo(tip+1,-1.5);g.lineTo(sx+4,-1.5);g.stroke();
    g.fillStyle='rgba(145,228,252,0.52)';
    g.beginPath();g.ellipse(sx,sy,13+Math.sin(t*12)*1.5,10+Math.cos(t*12)*1.2,0,0,Math.PI*2);g.fill();
    g.fillStyle='rgba(232,251,255,0.72)';
    g.beginPath();g.ellipse(sx+1,sy,6.5,5,0,0,Math.PI*2);g.fill();
    for(let rIdx=0;rIdx<3;rIdx++){
      const rp=(t*2.1+rIdx*0.333)%1;
      g.strokeStyle=`rgba(190,242,255,${((1-rp)*0.75).toFixed(2)})`;
      g.lineWidth=1.7*(1-rp*0.4);
      g.beginPath();g.ellipse(sx,sy,6+rp*17,5+rp*13,0,0,Math.PI*2);g.stroke();
    }
    for(let i=0;i<7;i++){
      const p=(t*2.7+i*0.142)%1;
      const ang=(i/7)*Math.PI*2+Math.sin(t*3+i)*0.22;
      const dist=6+p*14;
      const dx=sx+Math.cos(ang)*dist,dy=sy+Math.sin(ang)*dist-Math.sin(p*Math.PI)*3.5;
      g.fillStyle=`rgba(220,248,255,${((1-p)*0.9).toFixed(2)})`;
      g.beginPath();g.ellipse(dx,dy,2.3*(1-p*0.4),1.7*(1-p*0.4),ang,0,Math.PI*2);g.fill();
    }
  }
  // Top-down 90-degree downward-curving brass elbow (no visible sideways opening).
  const ex=tip-2;
  g.fillStyle='#b58649';g.strokeStyle=ink;g.lineWidth=2.4;
  g.beginPath();g.arc(ex,0,9.5,0,Math.PI*2);g.fill();g.stroke();
  g.fillStyle='#6e4e2a';
  g.beginPath();g.arc(ex+0.8,0.8,7.2,0.2,Math.PI*1.1);g.fill();
  g.fillStyle='#f2d399';
  g.beginPath();g.ellipse(ex-1.8,-2.8,5.2,3.1,-0.35,0,Math.PI*2);g.fill();
  g.strokeStyle=open?'rgba(165,238,255,0.65)':'rgba(235,208,150,0.45)';g.lineWidth=1.3;
  g.beginPath();g.arc(ex,0,7.5,-0.9,0.9);g.stroke();
  // Valve bonnet & 4-spoke handwheel (rotates when open).
  const vx=a+22;
  box(g,vx-5,-6,10,12,'#8f683a',ink,2);
  g.save();g.translate(vx,0);g.rotate(open?Math.PI/4:0);
  g.strokeStyle=ink;g.lineWidth=5.5;g.beginPath();g.arc(0,0,10.5,0,Math.PI*2);g.stroke();
  g.strokeStyle='#b84a39';g.lineWidth=3.2;g.stroke();
  g.strokeStyle=ink;g.lineWidth=4.2;g.lineCap='round';
  for(let k=0;k<4;k++){const ang=k*Math.PI/2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(ang)*10,Math.sin(ang)*10);g.stroke();}
  g.strokeStyle='#dfb97b';g.lineWidth=2.1;
  for(let k=0;k<4;k++){const ang=k*Math.PI/2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(ang)*10,Math.sin(ang)*10);g.stroke();}
  g.fillStyle='#f2d399';g.strokeStyle=ink;g.lineWidth=1.5;
  g.beginPath();g.arc(0,0,3.2,0,Math.PI*2);g.fill();g.stroke();
  g.restore();
  if(tr.integrity===0){g.strokeStyle=ink;g.lineWidth=4;g.beginPath();g.moveTo(a+8,-8);g.lineTo(a+16,8);g.stroke();}
  g.restore();
  if(selected){g.save();g.strokeStyle='#ffe2a2';g.lineWidth=2;g.strokeRect(tr.x-T*.47,tr.y-T*.47,T*.94,T*.94);g.restore();}
  return true;
}
// A two-leaf sliding hatch opens ahead of ejection and shuts as the bomb rolls.
function frostHatchOpen(tr){
  if(!tr.frostBomb)return 0;
  const b=tr.frostBomb,p=1-Math.max(0,b.timer/(b.max||.85));
  return Math.max(0,Math.min(1,p/.12,(.55-p)/.15));
}
function drawFrostLauncher(g,tr,T,t,selected){
  g.save();g.translate(tr.x,tr.y);base(g,T);
  const ready=tr.integrity!==0&&tr.powered!==false&&tr.cd<=0,open=frostHatchOpen(tr);
  // Recessed rectangular chamber, metal tracks, and solid steel hatch leaves.
  box(g,-34,-29,68,58,'#333c48',ink,3);
  box(g,-27,-23,54,46,'#151d29','#8595a3',2);
  g.save();g.beginPath();g.rect(-32,-25,64,50);g.clip();
  for(const side of [-1,1]){
    const x=side<0?-26-27*open:27*open;
    box(g,x,-21,26,42,'#576573',ink,2);
    g.fillStyle='#74828d';g.fillRect(x+3,-17,20,4);
    g.fillStyle='#3e4855';g.fillRect(x+3,14,20,4);
    g.strokeStyle='#9ba8af';g.lineWidth=1.5;g.strokeRect(x+4,-13,18,25);
    box(g,side<0?x+18:x+4,-4,4,8,'#b6b1a0',ink,1);
  }
  g.restore();
  for(const y of [-27,27]){
    g.strokeStyle='#24202b';g.lineWidth=6;g.beginPath();g.moveTo(-31,y);g.lineTo(31,y);g.stroke();
    g.strokeStyle='#a28c65';g.lineWidth=2;g.stroke();
  }
  // A small frost emblem identifies the device without hiding the door seam.
  for(const x of [-34,34]){g.fillStyle=ready?'#9bdeed':'#68646e';g.beginPath();g.arc(x,0,3,0,Math.PI*2);g.fill();}
  g.strokeStyle='#a7d6e5';g.lineWidth=1.6;for(let i=0;i<3;i++){const a=i*Math.PI/3;g.beginPath();g.moveTo(-5*Math.cos(a),-34-5*Math.sin(a));g.lineTo(5*Math.cos(a),-34+5*Math.sin(a));g.stroke();}
  if(tr.integrity===0){g.strokeStyle=ink;g.lineWidth=4;g.beginPath();g.moveTo(-24,-25);g.lineTo(1,1);g.lineTo(-8,13);g.lineTo(23,27);g.stroke();}
  if(selected){g.strokeStyle='#ffe2a2';g.lineWidth=2;g.strokeRect(-45,-45,90,90);}
  g.restore();return true;
}function drawFrostBomb(g,tr,T){
  const b=tr.frostBomb;if(!b)return;
  const p=1-Math.max(0,b.timer/(b.max||.85)),rise=Math.max(0,Math.min(1,(p-.12)/.10)),x=b.x??tr.x,y=b.y??tr.y;
  if(rise<=0)return;
  const r=T*.14, lift=(1-rise)*r+Math.sin(Math.min(1,Math.max(0,(p-.22)/.78))*Math.PI*3)*r*.12;
  g.save();g.translate(x,y);g.fillStyle='#101a2866';g.beginPath();g.ellipse(0,4,r*1.12,r*.52,0,0,Math.PI*2);g.fill();
  g.translate(0,-lift);g.scale(Math.max(.15,rise),Math.max(.15,rise));g.rotate(b.angle||0);
  g.fillStyle='#7db7cf';g.strokeStyle=ink;g.lineWidth=2.5;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();g.stroke();
  g.strokeStyle='#e1f9ff';g.lineWidth=2;
  for(let i=0;i<3;i++){const a=i*Math.PI/3;g.beginPath();g.moveTo(-r*.7*Math.cos(a),-r*.7*Math.sin(a));g.lineTo(r*.7*Math.cos(a),r*.7*Math.sin(a));g.stroke();}
  g.fillStyle='#e5faff';g.beginPath();g.arc(-r*.35,-r*.42,r*.23,0,Math.PI*2);g.fill();
  g.restore();
}
root.EstateBuildArt={drawShock,drawMimic,drawDoor,drawGeothermal,drawFaucet,drawFrostLauncher,drawFrostBomb,frostHatchOpen};
})(typeof window!=='undefined'?window:globalThis);
