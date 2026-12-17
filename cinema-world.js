/* Layered hand-drawn scenery with atmospheric lighting, parallax depth,
   and visual escalation across infamy tiers (captain -> bounty -> guild -> crown). */
(function(root){
'use strict';
const edge='#211c27',Y=264,W=1120,H=320;
const noise=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x);};
let g;

function shape(points,fill,stroke=edge,width=2.4){
 g.beginPath();for(let i=0;i<points.length;i++)i?g.lineTo(...points[i]):g.moveTo(...points[i]);
 g.closePath();g.fillStyle=fill;g.fill();
 if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.lineJoin='round';g.stroke();}
}
function line(points,color=edge,width=2){
 g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));
 g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke();
}
function blob(x,y,rx,ry,fill,seed=1,stroke=edge){
 const points=[];for(let i=0;i<10;i++){const a=i*Math.PI/5,r=.86+noise(seed+i)*.14;points.push([x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r]);}
 g.beginPath();g.moveTo((points[9][0]+points[0][0])/2,(points[9][1]+points[0][1])/2);
 for(let i=0;i<10;i++){const p=points[i],n=points[(i+1)%10];g.quadraticCurveTo(p[0],p[1],(p[0]+n[0])/2,(p[1]+n[1])/2);}
 g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke();}
}
function glow(x,y,r,inner,outer='rgba(255,190,90,0)'){
 const rg=g.createRadialGradient(x,y,1,x,y,r);
 rg.addColorStop(0,inner);rg.addColorStop(1,outer);
 g.fillStyle=rg;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
function skyGrad(stops,width=W,top=0){
 const lg=g.createLinearGradient(0,top,0,Y);
 for(const [p,c] of stops)lg.addColorStop(p,c);
 g.fillStyle=lg;g.fillRect(0,top,width,Y+6-top);
}
function vignette(strength=.28,width=W,top=0){
 const vg=g.createRadialGradient(width*.5,top+(H-top)*.48,width*.26,width*.5,top+(H-top)*.5,width*.62);
 vg.addColorStop(0,'rgba(12,14,22,0)');vg.addColorStop(1,`rgba(10,12,20,${strength})`);
 g.fillStyle=vg;g.fillRect(0,top,width,H-top);
}
function post(x,y,h){shape([[x-5,y],[x-7,y-h],[x+5,y-h-2],[x+7,y]],'#79533c');line([[x-2,y-8],[x-3,y-h+7]],'#ae8052',1.5);}
function crown(x,y,w,h,color,hi=null){
 g.beginPath();g.moveTo(x-w*.9,y-h*.1);
 for(const a of [[-1.08,-.6,-.65,-.55],[-.7,-1,-.25,-.8],[.05,-1.1,.35,-.75],[.9,-.9,.85,-.45],[1.2,-.2,.8,.08],[.65,.58,.1,.38],[-.45,.58,-.6,.24],[-1.1,.38,-.9,-.1]])
  g.quadraticCurveTo(x+a[0]*w,y+a[1]*h,x+a[2]*w,y+a[3]*h);
 g.closePath();g.fillStyle=color;g.fill();
 if(hi){
  g.save();g.clip();
  g.fillStyle=hi;g.beginPath();g.ellipse(x-w*.18,y-h*.42,w*.72,h*.48,-.2,0,Math.PI*2);g.fill();
  g.restore();
 }
 g.strokeStyle=edge;g.lineWidth=2;g.stroke();
}
function tree(x,y=Y,height=180,fall=0,notch=0,felled=false){
 const k=height/180,cut=40;
 g.save();g.translate(x,y);g.scale(k,k);
 // Project the shadow onto the ground, outside the tree's rotation transform.
 const reach=Math.max(0,Math.sin(fall))*(felled?125:155);
 g.fillStyle='rgba(24,28,22,0.27)';g.beginPath();
 g.ellipse(reach*.49,2,34+reach*.49,6+reach*.018,0,0,Math.PI*2);g.fill();
 if(felled){
  // The upper trunk pivots around the actual cut, not the buried roots.
  g.translate(0,-cut);g.rotate(fall);g.translate(0,cut);
  g.beginPath();g.rect(-180,-300,360,300-cut);g.clip();
 }else g.rotate(fall);
 // Trunk
 shape([[-13,1],[-8,-87],[-27,-111],[-33,-139],[-23,-144],[-14,-118],[1,-102],[20,-136],[29,-134],[11,-88],[14,-11],[25,2],[8,0],[-1,5]],'#6e4934');
 shape([[-6,-61],[-4,-92],[3,-110],[0,-62],[3,-14],[-1,-7]],'#9b7349',null);
 // Bark lines
 line([[-5,-18],[-4,-45]],'#483024',1.4);line([[5,-28],[6,-62]],'#483024',1.4);
 // Chop notch when being felled
 if(notch>0){
  const nw=Math.min(18,5+notch*13);
  shape([[-13,-34],[-13+nw,-42],[-13,-50]],'#d7b57c','#3f281c',1.6);
 }
 // Layered foliage crowns with sunlit top highlight
 crown(-27,-132,48,38,'#3d6245','#557f55');
 crown(26,-141,50,40,'#486d48','#658e57');
 crown(-6,-163,53,35,'#5a7f4c','#7ea35e');
 line([[-13,-1],[-25,5]],edge,1.6);
 g.restore();
}
function rock(x,y=Y,k=1,broken=false,cracks=0,withShadow=true){
 g.save();g.translate(x,y);g.scale(k,k);
 if(broken){
  g.fillStyle='rgba(30,28,32,0.22)';g.beginPath();g.ellipse(0,2,46,6,0,0,Math.PI*2);g.fill();
  for(let i=0;i<4;i++){g.save();g.translate((i-1.5)*25,(i%2)*2);g.rotate((i-1.5)*.22);g.scale(.35,.33);rock(0,0,1,false,0);g.restore();}
  g.restore();return;
 }
 if(withShadow){g.fillStyle='rgba(26,28,34,0.28)';g.beginPath();g.ellipse(0,2,52,7,0,0,Math.PI*2);g.fill();}
 shape([[-51,0],[-62,-22],[-39,-57],[-7,-75],[32,-61],[53,-26],[43,0]],'#737e8c');
 shape([[-39,-57],[-7,-75],[32,-61],[4,-34],[-30,-23]],'#9ea9b2',null);
 shape([[4,-34],[32,-61],[53,-26],[43,0],[12,-12]],'#566070',null);
 line([[4,-34],[12,-12],[43,0]],'#3f4756',2.2);
 if(cracks>0){
  g.strokeStyle='#242834';g.lineWidth=2.2;
  line([[-24,-36],[-8,-44],[5,-33]],'#242834',2.2);
  if(cracks>.35)line([[-8,-44],[-14,-22],[4,-14]],'#242834',2.2);
  if(cracks>.65)line([[5,-33],[22,-42],[30,-20]],'#242834',2.4);
  // Subtle mineral glint inside deep cracks
  if(cracks>.5)line([[-12,-41],[-6,-36]],'#dce9f2',1.3);
 }
 g.restore();
}
function logs(x,y=Y,k=1){
 g.save();g.translate(x,y);g.scale(k,k);
 g.fillStyle='rgba(24,22,20,0.28)';g.beginPath();g.ellipse(2,2,36,6,0,0,Math.PI*2);g.fill();
 for(const [a,b]of [[-20,-12],[10,-14],[-4,-31]]){
  shape([[a-19,b-6],[a+23,b-7],[a+27,b+7],[a-18,b+7]],'#7a4a35');
  shape([[a-18,b-6],[a+22,b-7],[a+23,b-2],[a-18,b-1]],'#9d6548',null);
  blob(a-18,b,9,8,'#cfa86e',a);
  line([[a-21,b],[a-16,b+2]],'#80523c',1.4);
 }
 g.restore();
}
function chest(x,y=Y,k=1,open=false){
 g.save();g.translate(x,y);g.scale(k,k);
 g.fillStyle='rgba(20,16,18,0.32)';g.beginPath();g.ellipse(0,2,28,5,0,0,Math.PI*2);g.fill();
 if(open){
  shape([[-26,-26],[-24,-52],[23,-50],[25,-26]],'#8f5b31');
  shape([[-21,-26],[20,-26],[18,-36],[-19,-36]],'#ffd769',null);
  glow(0,-34,34,'rgba(255,220,105,0.45)');
 }
 shape([[-25,-26],[24,-24],[27,0],[-26,1]],'#9d693e');
 if(!open)shape([[-26,-26],[-23,-44],[23,-42],[25,-24]],'#c18a4d');
 line([[-13,open?-25:-39],[-13,-4]],'#dfbe68',4);
 line([[13,open?-25:-38],[14,-4]],'#dfbe68',4);
 shape([[-5,-24],[7,-24],[7,-12],[-5,-12]],'#eed077');
 g.restore();
}
function paper(x,y,k=1,wanted=false){
 g.save();g.translate(x,y);g.scale(k,k);
 shape([[-25,-30],[24,-31],[27,1],[-27,2]],wanted?'#ebd49e':'#e8d7ad',edge,1.7);
 if(wanted){
  // Red header bar + menacing horned silhouette sketch
  shape([[-18,-26],[18,-26],[18,-21],[-18,-21]],'#9d3b38',null);
  shape([[-7,-7],[-10,-15],[-5,-19],[0,-16],[5,-19],[10,-15],[7,-7]],'#4a3a3d',null);
  line([[-15,-3],[10,-3]],'#8c755e',1.4);
 }else{
  for(let i=0;i<3;i++)line([[-17,-23+i*7],[9+(i%2)*8,-24+i*7]],'#8c755e',1.5);
 }
 blob(17,-2,5,5,'#a63d39');
 g.restore();
}
function wall(x,y=Y,k=1){
 g.save();g.translate(x,y);g.scale(k,k);
 shape([[-50,0],[-50,-59],[-16,-61],[-16,-44],[17,-43],[18,-22],[51,-23],[51,0]],'#b49a79');
 line([[-50,-21],[50,-23]],'#6f6057');line([[-49,-41],[16,-43]],'#6f6057');
 line([[-31,-21],[-30,0]],'#6f6057');line([[4,-22],[4,0]],'#6f6057');
 g.restore();
}
function cottage(x,y=Y,w=150,h=110,color='#ac9576',lit=true){
 const rw=w/150,rh=h/110;
 shape([[x,y],[x+3*rw,y-h],[x+w-3*rw,y-h+2*rh],[x+w,y]],color,edge,Math.max(1.5,2.2*rh));
 shape([[x-10*rw,y-h+4*rh],[x+w*.48,y-h-42*rh],[x+w+10*rw,y-h+5*rh],[x+w*.6,y-h]],'#6f4743',edge,Math.max(1.5,2.2*rh));
 shape([[x-7*rw,y-h+3*rh],[x+w*.48,y-h-39*rh],[x+w*.5,y-h+1]],'#865650',null);
 line([[x+10*rw,y-h+10*rh],[x+11*rw,y-2]],'#5c473b',Math.max(1.6,4*rw));
 line([[x+w-10*rw,y-h+10*rh],[x+w-10*rw,y-1]],'#5c473b',Math.max(1.6,4*rw));
 // Door scaled to cottage height
 const dh=h*.42,dw=w*.2;
 shape([[x+w*.5-dw/2,y],[x+w*.5-dw/2+1,y-dh],[x+w*.5+dw/2-1,y-dh],[x+w*.5+dw/2,y]],'#433a42',edge,Math.max(1.2,1.8*rh));
 // Windows strictly inside upper wall below eaves
 const wy=y-h*.72,ww=Math.max(7,w*.15),wh=Math.max(8,h*.22);
 for(const q of [.13,.72]){
  const wx=x+w*q;
  shape([[wx,wy],[wx+ww,wy],[wx+ww,wy+wh],[wx,wy+wh]],lit?'#f0c66c':'#788996',edge,Math.max(1.2,1.6*rh));
  if(lit)glow(wx+ww/2,wy+wh/2,20*rw,'rgba(248,195,90,0.22)');
  line([[wx+ww/2,wy+1],[wx+ww/2,wy+wh-1]],'#655648',1.2);
  line([[wx+1,wy+wh/2],[wx+ww-1,wy+wh/2]],'#655648',1.2);
 }
}
function flag(x,y,color='#8d4a50',t=0){
 const wave=Math.sin(t*4+x*.02)*4;
 line([[x,y],[x,y-76]],'#685747',3);
 shape([[x+1,y-76],[x+44,y-73+wave],[x+33,y-58+wave*.6],[x+2,y-56]],color);
}
function torchPost(x,y,t=0){
 line([[x,y],[x,y-68]],'#4b3d35',4);
 shape([[x-6,y-70],[x+6,y-70],[x+4,y-62],[x-4,y-62]],'#362f37');
 const fl=Math.sin(t*13+x)*.16+1;
 glow(x,y-75,46*fl,'rgba(255,175,70,0.34)');
 blob(x,y-76,5*fl,8*fl,'#ffba52',x,null);
 blob(x,y-75,2.5*fl,4.5*fl,'#fff0b5',x+1,null);
}
function wagon(x,y=Y,t=0){
 g.save();g.translate(x,y);
 g.fillStyle='rgba(18,16,24,0.35)';g.beginPath();g.ellipse(0,2,66,7,0,0,Math.PI*2);g.fill();
 shape([[-60,-24],[60,-25],[58,-62],[-61,-60]],'#8d6541');
 shape([[-54,-61],[-48,-102],[39,-106],[53,-61]],'#d2c59c');
 shape([[-48,-102],[39,-106],[44,-86],[-50,-84]],'#e4dab6',null);
 line([[-51,-42],[50,-43]],'#5a4332',2.2);
 // Hanging lantern at front
 glow(-62,-52,32,'rgba(255,195,88,0.36)');
 shape([[-66,-56],[-58,-56],[-59,-46],[-65,-46]],'#ffd476','#4a3930',1.5);
 for(const wx of [-38,38]){
  blob(wx,-11,17,17,'#4a3c42',wx);
  blob(wx,-11,8,8,'#a48b64',wx,null);
  for(let a=0;a<4;a++){const r=a*Math.PI/4;line([[wx-Math.cos(r)*14,-11-Math.sin(r)*14],[wx+Math.cos(r)*14,-11+Math.sin(r)*14]],'#705742',1.6);}
 }
 g.restore();
}
function bridge(x,y=Y){
 shape([[x-166,y+5],[x+176,y+5],[x+151,y+54],[x+111,y+52],[x+87,y+23],[x-83,y+22],[x-111,y+50],[x-151,y+51]],'#6e747c');
 shape([[x-160,y+7],[x-155,y-20],[x-66,y-33],[x+65,y-35],[x+161,y-22],[x+170,y+8]],'#979ca0');
 line([[x-151,y-8],[x-66,y-18],[x+62,y-20],[x+160,y-9]],'#4e525d',3);
 for(let i=0;i<7;i++)line([[x-140+i*45,y-12],[x-139+i*45,y+5]],'#4e525d',1.5);
}
function fence(x,y=Y){for(let i=0;i<5;i++)post(x+i*38,y,39+(i%2)*4);line([[x-3,y-27],[x+155,y-30]],'#75543d',7);line([[x-3,y-12],[x+155,y-15]],'#75543d',6);}
function fields(x,y=Y){shape([[x-170,y-7],[x-111,y-66],[x+128,y-60],[x+181,y-4]],'#7f7f4d',null);for(let i=0;i<10;i++){const xx=x-130+i*29;line([[xx,y-10],[xx+6,y-39],[xx+13,y-27]],'#bfa85e',2);}}
function gate(x,y=Y,royal=false,t=0){
 shape([[x-58,y],[x-57,y-176],[x-35,y-175],[x-35,y-190],[x-15,y-189],[x-14,y-175],[x+14,y-174],[x+14,y-188],[x+35,y-188],[x+36,y-174],[x+59,y-176],[x+59,y]],royal?'#99887d':'#7a7d82');
 shape([[x-55,y],[x-54,y-174],[-18+x,y-174],[-18+x,y]],royal?'#ab998b':'#8d9196',null);
 shape([[x-30,y],[x-30,y-88],[x-18,y-104],[x+19,y-104],[x+31,y-87],[x+32,y]],'#2d2d3a');
 for(const px of [-18,-6,6,18])line([[x+px,y-3],[x+px,y-98]],'#535362',2.2);
 for(const py of [y-30,y-60,y-85])line([[x-28,py],[x+28,py]],'#535362',2);
 if(royal){
  shape([[x-14,y-146],[x,y-160],[x+14,y-146],[x+10,y-124],[x-10,y-124]],'#d8b566','#4b3a2c',1.8);
 }
 flag(x+40,y-175,royal?'#a23e4d':'#4b6787',t);
 flag(x-42,y-175,royal?'#a23e4d':'#4b6787',t+1.2);
 torchPost(x-72,y,t);torchPost(x+74,y,t+.8);
}
function floor(camera,kind,width=W){
 const lg=g.createLinearGradient(0,Y,0,H);
 if(kind==='forest'){lg.addColorStop(0,'#6e6f4b');lg.addColorStop(1,'#4d523a');}
 else if(kind==='quarry'){lg.addColorStop(0,'#9d8769');lg.addColorStop(1,'#6f5e4b');}
 else{lg.addColorStop(0,'#887660');lg.addColorStop(1,'#594d42');}
 g.fillStyle=lg;g.fillRect(-10,Y-2,width+20,H-Y+8);
 line([[-10,Y],[width*.4,Y+2],[width*.7,Y-1],[width+10,Y]],'#3e3936',2.5);
 // Pebbles, grass tufts, wheel ruts
 for(let i=Math.floor(camera/140)-1;i<(camera+width)/140+1;i++){
  const x=i*140-camera+noise(i)*70,py=Y+12+noise(i+3)*34;
  line([[x,py],[x+18,py-1],[x+30,py+1]],'rgba(48,44,38,0.34)',1.5);
  if(kind==='forest'){
   const gx=x+42,gy=Y+2;
   line([[gx,gy],[gx-4,gy-9]],'#4e7448',2);line([[gx,gy],[gx+2,gy-11]],'#608952',2);line([[gx,gy],[gx+7,gy-8]],'#4e7448',1.8);
  }
 }
}
function arch(x,y,w,h,fill,stroke='#49424b',width=2){
 g.beginPath();g.moveTo(x,y+h);g.lineTo(x,y+w*.42);g.bezierCurveTo(x,y-w*.12,x+w,y-w*.12,x+w,y+w*.42);g.lineTo(x+w,y+h);g.closePath();
 g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
}
function curtain(x,y,w,h){
 shape([[x,y],[x+w,y],[x+w-2,y+h*.22],[x+w*.81,y+h*.53],[x+w*.71,y+h],[x+w*.39,y+h+4],[x+w*.5,y+h*.41],[x+w*.27,y+h*.2],[x,y+h*.14]],'#823d49','#3b2a36',2.3);
 shape([[x+w*.76,y+5],[x+w*.73,y+h*.31],[x+w*.59,y+h*.58],[x+w*.57,y+h]],'#5c2d37',null);
 line([[x+w*.45,y+h*.45],[x+w*.77,y+h*.5]],'#d6b36c',4);
}
function banner(x,y,w=44,h=97,color='#823e4a',crest='#d6b46c'){
 shape([[x,y],[x+w,y+1],[x+w-2,y+h-15],[x+w*.5,y+h],[x+2,y+h-16]],color,'#3c2d37',1.8);
 line([[x-5,y-3],[x+w+5,y-3]],'#be9a5e',4);
 shape([[x+w*.27,y+31],[x+w*.5,y+19],[x+w*.73,y+31],[x+w*.66,y+53],[x+w*.36,y+53]],crest,null);
}
// Royal floor grid: every longitudinal joint and carpet edge uses
// the same projection; horizontal rows stay perfectly level.
const ROYAL_FLOOR_BACK=Y-22;
const ROYAL_FLOOR_VANISH=720;
const ROYAL_FLOOR_STEP=120;
const ROYAL_FLOOR_OFFSET=75;
function royalFloorX(i,y){
 const bottom=ROYAL_FLOOR_OFFSET+i*ROYAL_FLOOR_STEP;
 const depth=.80+.20*(y-ROYAL_FLOOR_BACK)/(H-ROYAL_FLOOR_BACK);
 return ROYAL_FLOOR_VANISH+(bottom-ROYAL_FLOOR_VANISH)*depth;
}
function floorTiles(royal=false,dark=false){
 const lg=g.createLinearGradient(0,Y-23,0,H);
 if(royal){lg.addColorStop(0,'#9d8773');lg.addColorStop(1,'#6d5b4e');}
 else if(dark){lg.addColorStop(0,'#6e5e50');lg.addColorStop(1,'#493e36');}
 else{lg.addColorStop(0,'#94806c');lg.addColorStop(1,'#6b5c4d');}
 g.fillStyle=lg;g.fillRect(0,Y-23,W,H-(Y-23));
 if(royal){
  line([[0,ROYAL_FLOOR_BACK],[W,ROYAL_FLOOR_BACK]],'#453c45',2);
  for(const y of [250,273,296,320])line([[0,y],[W,y]],'rgba(78,66,58,0.42)',1.2);
  for(let i=-5;i<15;i++)line([[royalFloorX(i,ROYAL_FLOOR_BACK),ROYAL_FLOOR_BACK],[royalFloorX(i,H),H]],'rgba(78,66,58,0.34)',1.2);
 }else{
  line([[0,Y-23],[W,Y-22]],'#453c45',2);
  for(const y of [Y-8,Y+15,Y+43])line([[0,y],[W,y+1]],'rgba(78,66,58,0.42)',1.2);
  const vanish=720;
  for(let i=-5;i<15;i++){const bottom=i*119;const top=vanish+(bottom-vanish)*.64;line([[top,Y-22],[bottom,H]],'rgba(78,66,58,0.34)',1.2);}
 }
}
function dustMotes(t,count,color='rgba(255,236,184,0.42)'){
 g.fillStyle=color;
 for(let i=0;i<count;i++){
  const mx=((noise(i*7.1)*W+t*(9+noise(i)*10))%W+W)%W;
  const my=30+noise(i*3.7)*210+Math.sin(t*1.6+i)*8;
  const r=1.1+noise(i*5.3)*1.6;
  g.globalAlpha=.25+.35*Math.sin(t*2.2+i*1.7);
  g.beginPath();g.arc(mx,my,r,0,Math.PI*2);g.fill();
 }
 g.globalAlpha=1;
}
// Strict orthographic left elevation: no second armrest, no front face,
 // no receding edges. All furniture shares the hall's existing outlines.
function royalThroneSide(){
 g.save();g.translate(1074,287);
 const outline='#3c3039',gold='#dca64c',light='#f0ca79',red='#a32e43';
 // Freestanding canopy and curtain, anchored to the raised platform.
 shape([[-115,-207],[0,-207],[0,-26],[-115,-26]],'#56313e',null);
 shape([[-123,-217],[4,-217],[4,-207],[-123,-207]],gold,outline,2);
 shape([[-119,-215],[0,-215],[0,-212],[-119,-212]],light,null);
 shape([[-26,-207],[0,-207],[0,-24],[-17,-24],[-18,-109],[-34,-148],[-44,-174]],'#a33347',outline,2);
 shape([[-19,-201],[-8,-201],[-8,-29],[-13,-29],[-14,-111]],'#75283c',null);
 line([[-23,-121],[-2,-121]],gold,4);
 shape([[-5,-207],[4,-207],[4,-27],[-5,-27]],'#967864',outline,1.8);
 line([[-3,-201],[-3,-31]],'#c4a584',1.5);
 shape([[-108,-207],[-71,-207],[-71,-175],[-89,-165],[-108,-175]],red,outline,1.8);
 shape([[-101,-193],[-93,-187],[-89,-197],[-85,-187],[-77,-193],[-79,-179],[-99,-179]],light,null);
 // Ground contact and staircase, ascending right toward the throne.
 g.fillStyle='rgba(18,14,24,.30)';g.beginPath();g.ellipse(-72,2,76,6,0,0,Math.PI*2);g.fill();
 shape([[-145,0],[-145,-8],[-130,-8],[-130,-17],[-113,-17],[-113,-27],[0,-27],[0,0]],'#8e7569',outline,2.1);
 shape([[-145,0],[-145,-8],[-130,-8],[-130,-17],[-113,-17],[-113,-27],[-7,-27],[-7,-22],[-108,-22],[-108,-12],[-125,-12],[-125,-3],[-140,-3],[-140,0]],red,outline,1.2);
 line([[-145,-8],[-130,-8],[-130,-17],[-113,-17],[-113,-27],[-7,-27]],light,2);
 g.translate(8,0);
 // One visible side of the throne; right-hand tall back, left-facing seat.
 shape([[-83,-27],[-83,-71],[-31,-71],[-31,-137],[-24,-153],[-17,-153],[-10,-139],[-10,-27]],gold,outline,2.3);
 shape([[-29,-137],[-25,-144],[-19,-143],[-17,-78],[-29,-78]],red,outline,1.6);
 shape([[-89,-77],[-33,-77],[-33,-65],[-89,-65],[-93,-69]],red,outline,2);
 line([[-88,-75],[-35,-75]],'#d46069',1.4);
 shape([[-77,-62],[-21,-62],[-21,-34],[-77,-34]],'#942d40',outline,1.8);
 // Side-panel inlay and only the near armrest.
 shape([[-48,-55],[-42,-48],[-48,-41],[-54,-48]],light,null);
 shape([[-83,-94],[-31,-94],[-31,-85],[-83,-85],[-87,-89]],gold,outline,2);
 line([[-83,-92],[-34,-92]],light,1.6);
 shape([[-81,-85],[-73,-85],[-73,-65],[-81,-65]],gold,outline,1.5);
 g.restore();
}
function royalRoom(t=0){
 const wg=g.createLinearGradient(0,0,0,240);
 wg.addColorStop(0,'#4e4653');wg.addColorStop(1,'#6b6064');
 g.fillStyle=wg;g.fillRect(0,0,W,H);
 shape([[0,155],[W,155],[W,236],[0,236]],'#62575c',null);
 for(let row=0;row<5;row++)for(let col=0;col<10;col++){
  const x=col*133-(row%2)*59,y=26+row*41;
  line([[x+4,y],[x+124,y+noise(col+row)*2]],'rgba(60,52,64,0.28)',1);
  if((col+row)%3===0)line([[x+4,y],[x+4,y+35]],'rgba(60,52,64,0.28)',1);
 }
 // Tall stained-glass lancet windows with volumetric golden light shafts
 for(const [x,w]of [[103,112],[397,105],[625,122]]){
  arch(x-13,13,w+26,178,'#524a56','#413b47',2);
  arch(x,22,w,134,'#9eb0b4','#45414c',2);
  shape([[x+5,91],[x+w-5,53],[x+w-5,151],[x+5,151]],'#cad4c4',null);
  // Subtle stained glass accent
  shape([[x+w*.5-14,44],[x+w*.5,30],[x+w*.5+14,44],[x+w*.5,62]],'rgba(220,175,92,0.55)',null);
  line([[x+w*.5,30],[x+w*.5,151]],'#605b64',3.5);line([[x+3,98],[x+w-4,98]],'#605b64',3.5);
  shape([[x-4,153],[x+w+5,153],[x+w+11,165],[x-10,165]],'#a59784','#585057',1.7);
  // Slanted volumetric sunbeam
  const sg=g.createLinearGradient(x,120,x+85,290);
  sg.addColorStop(0,'rgba(255,232,175,0.16)');sg.addColorStop(1,'rgba(255,232,175,0)');
  g.fillStyle=sg;g.beginPath();g.moveTo(x+6,155);g.lineTo(x+w-6,155);g.lineTo(x+w+74,310);g.lineTo(x-38,310);g.closePath();g.fill();
 }
 for(const [x,y,w,h]of [[323,42,40,103],[803,42,40,103]])banner(x,y,w,h);
 for(const x of [25,1090]){
  shape([[x-16,7],[x+15,6],[x+15,236],[x-16,235]],'#a99b86','#625961',2);
  shape([[x+3,17],[x+15,17],[x+15,234],[x+3,234]],'#8b7f76',null);
  shape([[x-25,5],[x+24,5],[x+21,19],[x-22,20]],'#b6a88e','#625961',2);shape([[x-24,230],[x+23,230],[x+28,242],[x-28,242]],'#b6a88e','#625961',2);
 }
 floorTiles(true);
 // Carpet occupies six tile columns, from the y=250 joint to the front.
 const carpetTop=250,carpetLeft=2,carpetRight=8;
 shape([[royalFloorX(carpetLeft,carpetTop),carpetTop],[royalFloorX(carpetRight,carpetTop),carpetTop],[royalFloorX(carpetRight,H),H],[royalFloorX(carpetLeft,H),H]],'#823e4d',null);
 const trim='rgba(222,188,118,0.55)';
 line([[royalFloorX(carpetLeft,carpetTop),carpetTop],[royalFloorX(carpetRight,carpetTop),carpetTop]],trim,2.4);
 line([[royalFloorX(carpetLeft,H-4)+9,H-4],[royalFloorX(carpetRight,H-4)-9,H-4]],trim,2.4);
 vignette(.18);
 royalThroneSide();
 // Flickering candelabras with warm halos
 for(const x of [62,570,908]){
  const fl=.92+Math.sin(t*11+x)*.1;
  glow(x,Y-88,58*fl,'rgba(255,204,110,0.34)');
  shape([[x-12,Y-8],[x+11,Y-8],[x+4,Y-17],[x+3,Y-64],[x-4,Y-65],[x-5,Y-17]],'#a98b5b','#51454a',1.6);
  for(const dx of [-11,0,11]){
   line([[x,Y-48],[x+dx,Y-60],[x+dx,Y-71]],'#c2a367',2);
   shape([[x+dx-3,Y-72],[x+dx+3,Y-72],[x+dx+3,Y-84],[x+dx-3,Y-84]],'#dfd0a6','#7c715f',1);
   blob(x+dx,Y-88,2.6*fl,4.8*fl,'#ffd478',x+dx,null);
  }
 }
 dustMotes(t,18,'rgba(255,235,175,0.5)');
}
function guildRoom(authority='captain',t=0){
 const isGuild=authority==='guild',isBounty=authority==='bounty';
 // Wall tone deepens and warms as infamy rises (cozy daylight -> golden dusk -> torchlit war hall)
 const wg=g.createLinearGradient(0,0,0,242);
 if(isGuild){wg.addColorStop(0,'#463834');wg.addColorStop(.55,'#5e4c43');wg.addColorStop(1,'#6d584b');}
 else if(isBounty){wg.addColorStop(0,'#6e5c4a');wg.addColorStop(.55,'#87725c');wg.addColorStop(1,'#968066');}
 else{wg.addColorStop(0,'#8b7b63');wg.addColorStop(.55,'#a69579');wg.addColorStop(1,'#b5a385');}
 g.fillStyle=wg;g.fillRect(0,0,W,H);

 // Subtle hand-drawn plaster & stonework texture on the upper wall
 g.save();
 g.strokeStyle=isGuild?'rgba(38,28,24,0.22)':'rgba(84,68,52,0.16)';
 g.lineWidth=1.2;
 for(let row=0;row<4;row++){
  const ry=58+row*32;
  for(let col=0;col<9;col++){
   const rx=col*132+(row%2)*58;
   if(noise(row*13+col)>.38){
    g.beginPath();g.moveTo(rx,ry);g.lineTo(rx+42+noise(col+row)*32,ry);g.stroke();
   }
   if(noise(row*7+col*3)>.62){
    g.beginPath();g.moveTo(rx+18,ry);g.lineTo(rx+18,ry+18);g.stroke();
   }
  }
 }
 g.restore();

 // Warm lower oak wainscoting along the back wall
 const wainY=174;
 shape([[0,wainY],[W,wainY],[W,242],[0,242]],isGuild?'#4a3529':'#664a36',null);
 line([[0,wainY],[W,wainY]],'#36251c',2.4);
 line([[0,wainY+3],[W,wainY+3]],isGuild?'#694d3b':'#8c6849',1.6);
 for(let wx=18;wx<W;wx+=38){
  line([[wx,wainY+5],[wx,238]],'rgba(40,26,18,0.34)',1.4);
 }

 // Ceiling wooden rafters & main heavy timber beam
 shape([[0,0],[W,0],[W,16],[0,16]],'#3f2d23',null);
 for(let rx=24;rx<W;rx+=92){
  shape([[rx,0],[rx+16,0],[rx+14,15],[rx+2,15]],'#543c2e','#2c1f19',1.4);
 }
 shape([[0,14],[W,14],[W,39],[0,38]],'#5c4232','#2b1e18',2.2);
 line([[0,18],[W,18]],'#856146',1.6);
 line([[0,38],[W,38]],'#2e2019',2.2);

 // Framed regional adventure map on the central back wall behind the counter
 const mapX=496,mapY=72,mapW=136,mapH=74;
 shape([[mapX-6,mapY-6],[mapX+mapW+6,mapY-6],[mapX+mapW+6,mapY+mapH+6],[mapX-6,mapY+mapH+6]],'#5c3e2c','#2b1e18',2.2);
 shape([[mapX,mapY],[mapX+mapW,mapY],[mapX+mapW,mapY+mapH],[mapX,mapY+mapH]],isGuild?'#b69e78':'#d9c59c','#4c3728',1.5);
 // Map geography: coastline, tiny hills, dotted expedition trail & red wax pin
 shape([[mapX+4,mapY+mapH-4],[mapX+4,mapY+42],[mapX+38,mapY+34],[mapX+74,mapY+48],[mapX+108,mapY+28],[mapX+mapW-4,mapY+36],[mapX+mapW-4,mapY+mapH-4]],isGuild?'#a38b67':'#c7b084',null);
 line([[mapX+18,mapY+26],[mapX+26,mapY+16],[mapX+34,mapY+26]],'#7a6248',1.4);
 line([[mapX+82,mapY+24],[mapX+90,mapY+14],[mapX+98,mapY+24]],'#7a6248',1.4);
 g.save();g.setLineDash([4,4]);
 line([[mapX+22,mapY+62],[mapX+58,mapY+52],[mapX+94,mapY+58],[mapX+116,mapY+42]],'#9c3832',1.7);
 g.restore();
 blob(mapX+116,mapY+42,4,4,'#b83a34',3,'#3e1b1a');
 blob(mapX+22,mapY+62,3.2,3.2,'#446c8a',4,'#243544');

 // Wall shelves flanking the map (potions, ledgers, scrolls)
 for(const [sx,sw] of [[396,80],[652,82]]){
  for(const sy of [106,144]){
   shape([[sx,sy],[sx+sw,sy],[sx+sw,sy+7],[sx,sy+7]],'#634431','#2e2019',1.8);
   line([[sx+3,sy+2],[sx+sw-3,sy+2]],'#966d4a',1.3);
   shape([[sx+8,sy+7],[sx+14,sy+7],[sx+10,sy+15],[sx+6,sy+15]],'#4c3426',null);
   shape([[sx+sw-14,sy+7],[sx+sw-8,sy+7],[sx+sw-6,sy+15],[sx+sw-10,sy+15]],'#4c3426',null);
  }
 }
 // Left shelf items: stacked ledgers + amber/green potion bottles
 shape([[404,90],[436,90],[436,105],[404,105]],'#82433d','#302022',1.5);
 shape([[408,82],[432,82],[432,90],[408,90]],'#4a6378','#29313d',1.4);
 shape([[446,92],[456,92],[458,105],[444,105]],'#589968','#28382c',1.4);
 shape([[449,87],[453,87],[453,92],[449,92]],'#c9a775','#3c2e22',1.2);
 shape([[462,95],[470,95],[472,105],[460,105]],'#c97d3b','#3c291b',1.4);
 shape([[405,134],[444,134],[444,143],[405,143]],'#d6c096','#4c3b2d',1.4);
 shape([[450,126],[468,126],[468,143],[450,143]],'#7d5c3e','#30231b',1.4);
 // Right shelf items: scrolls, trophy mug, ruby flask
 shape([[660,94],[690,94],[690,105],[660,105]],'#d6bf93','#4a392c',1.4);
 shape([[698,89],[712,89],[710,105],[700,105]],'#b8924f','#3b2c1c',1.5);
 shape([[716,94],[725,94],[727,105],[714,105]],'#ad4448','#381d22',1.4);
 shape([[662,128],[686,128],[686,143],[662,143]],'#526a5b','#26332c',1.4);
 shape([[692,132],[724,132],[724,143],[692,143]],'#8c5a3c','#36241b',1.4);

 // War banners draped when infamy rises (positioned cleanly without hiding the map)
 if(isGuild){
  banner(404,38,36,80,'#8d363e','#e1bc6e');
  banner(688,38,36,80,'#8d363e','#e1bc6e');
 }else if(isBounty){
  banner(404,38,34,70,'#4b5f7d','#d4b46c');
  banner(690,38,34,70,'#4b5f7d','#d4b46c');
 }

 // Vertical timber pillars with diagonal ceiling braces
 for(const x of [33,370,790,1090]){
  // Diagonal braces under ceiling beam
  if(x>50)shape([[x-9,38],[x-28,38],[x-9,60]],'#593e2e','#2c1f19',1.8);
  if(x<W-50)shape([[x+8,38],[x+27,38],[x+8,60]],'#593e2e','#2c1f19',1.8);
  shape([[x-10,32],[x+9,33],[x+11,238],[x-12,237]],'#6b4c39','#2c1f19',2.2);
  line([[x-3,42],[x-2,231]],'#9d754c',2);
  // Stone pillar base plinth
  shape([[x-14,228],[x+13,228],[x+15,241],[x-16,241]],'#736962','#312a29',1.8);
 }

 // Open city-facing stone masonry arch — sky & storybook townscape shift with infamy
 arch(826,33,224,203,'#6f655d','#382f2d',2.6);
 // Carved stone voussoir joints around the arch frame
 g.save();
 g.strokeStyle='rgba(46,38,36,0.48)';g.lineWidth=1.6;
 for(let a=Math.PI*.06;a<=Math.PI*.94;a+=Math.PI/9){
  const cx=938,cy=124,rIn=93,rOut=111;
  g.beginPath();g.moveTo(cx-Math.cos(a)*rIn,cy-Math.sin(a)*rIn*.92);
  g.lineTo(cx-Math.cos(a)*rOut,cy-Math.sin(a)*rOut*.92);g.stroke();
 }
 for(const sy of [146,174,202]){
  line([[828,sy],[844,sy]],'rgba(46,38,36,0.48)',1.6);
  line([[1032,sy],[1048,sy]],'rgba(46,38,36,0.48)',1.6);
 }
 // Keystone at arch apex
 shape([[929,28],[947,28],[944,47],[932,47]],'#8c8075','#382f2d',1.8);
 g.restore();

 const archSky=g.createLinearGradient(844,46,844,230);
 if(isGuild){archSky.addColorStop(0,'#272a42');archSky.addColorStop(.55,'#5e3c45');archSky.addColorStop(1,'#945749');}
 else if(isBounty){archSky.addColorStop(0,'#546b87');archSky.addColorStop(.6,'#a3877b');archSky.addColorStop(1,'#dfa472');}
 else{archSky.addColorStop(0,'#76a3b5');archSky.addColorStop(.6,'#b3cbbd');archSky.addColorStop(1,'#e2dfbe');}
 g.save();
 arch(844,48,187,183,archSky,null);
 g.clip();
 // Soft clouds outside
 g.fillStyle=isGuild?'rgba(210,130,110,0.18)':'rgba(255,250,235,0.42)';
 g.beginPath();g.ellipse(890+Math.sin(t*.2)*8,84,38,11,0,0,Math.PI*2);g.fill();
 g.beginPath();g.ellipse(984-Math.sin(t*.16)*6,104,32,9,0,0,Math.PI*2);g.fill();
 // Far rolling hills & distant clock-tower spire silhouette
 blob(880,210,95,46,isGuild?'#3a3442':isBounty?'#6c6c6b':'#7e9b89',7,null);
 blob(995,212,92,42,isGuild?'#322e3b':isBounty?'#5f6062':'#6c8c7c',11,null);
 shape([[942,174],[949,134],[956,174]],isGuild?'#413948':isBounty?'#6b6465':'#6f847d',null);
 shape([[939,174],[959,174],[959,205],[939,205]],isGuild?'#413948':isBounty?'#6b6465':'#6f847d',null);
 // Midground leafy trees tucked behind the village rooftops
 blob(852,188,20,18,isGuild?'#334038':'#4c7352',3,'#2a332d');
 blob(1024,190,22,18,isGuild?'#334038':'#4c7352',5,'#2a332d');
 // Cobblestone road outside the guild door
 shape([[840,214],[1036,214],[1036,236],[840,236]],isGuild?'#574e4a':'#948570',null);
 // Storybook cottages with chimneys
 shape([[924,142],[931,142],[931,158],[924,158]],'#69574e','#342925',1.4);
 for(const [x,w,h] of [[846,56,48],[906,70,62],[978,56,45]]){
  cottage(x,224,w,h,isGuild?'#695d55':isBounty?'#9e8c74':'#bfa988',true);
 }
 g.restore();
 // Re-stroke arch inner rim cleanly
 arch(844,48,187,183,'rgba(0,0,0,0)','#3d3230',2.4);

 // Cozy wooden barrel & guild supplies tucked beside the right end of the counter
 shape([[730,192],[758,192],[762,213],[758,234],[730,234],[726,213]],'#7c5238','#2e2019',2);
 line([[727,203],[761,203]],'#453e42',3);
 line([[727,223],[761,223]],'#453e42',3);
 line([[737,194],[737,232]],'#543625',1.2);
 line([[750,194],[750,232]],'#543625',1.2);

 // Carved oak guild counter
 shape([[414,178],[708,179],[710,234],[413,235]],'#6b4a36','#2c1f19',2.2);
 // Recessed decorative front panels
 for(const px of [426,518,610]){
  shape([[px,189],[px+82,189],[px+82,223],[px,223]],'#5c3e2d','#3c281e',1.6);
  line([[px+3,192],[px+79,192]],'#876145',1.2);
 }
 // Counter plinth base & thick beveled countertop
 shape([[410,228],[712,228],[713,236],[409,236]],'#4a3225','#2c1f19',1.8);
 shape([[406,169],[716,170],[713,182],[409,181]],'#b08454','#2c1f19',2.2);
 line([[411,173],[711,173]],'#d6ac76',1.8);

 // Countertop storytelling props: open ledger + quill, sealed dispatch scroll, glowing desk candle
 shape([[458,169],[508,169],[506,158],[460,158]],'#7a453f','#362324',1.6);
 shape([[463,160],[503,160],[501,167],[465,167]],'#efe0bc',null);
 line([[483,160],[483,167]],'#8c7356',1.2);
 // Quill in inkwell
 shape([[514,169],[522,169],[521,161],[515,161]],'#383640','#1f1d24',1.4);
 line([[518,162],[528,147]],'#f2e6cf',2.2);
 // Rolled parchment with crimson wax seal
 shape([[612,169],[642,169],[642,160],[612,160]],'#d6be90','#4f3d2e',1.5);
 blob(612,164,4,5,'#ead6af',7,'#4f3d2e');
 blob(627,164,3,3,'#b53935',2,null);
 // Small brass candlestick with flickering warm flame
 const cfl=.93+Math.sin(t*14)*.09;
 glow(672,150,36*cfl,'rgba(255,196,96,0.34)');
 shape([[665,169],[679,169],[675,165],[669,165]],'#c99b49','#3e2c18',1.4);
 shape([[670,165],[674,165],[674,155],[670,155]],'#f2e4c2','#6b5a46',1.1);
 blob(672,151,2.6*cfl,4.6*cfl,'#ffc960',9,null);

 // Hanging wrought-iron guild lantern above the map
 const lfl=.94+Math.sin(t*9.5+1.3)*.08;
 line([[564,38],[564,45]],'#2f282b',2.6);
 glow(564,54,isGuild?106*lfl:82*lfl,isGuild?'rgba(255,168,72,0.34)':'rgba(255,204,112,0.24)');
 shape([[555,44],[573,44],[570,61],[558,61]],'#3a3136','#201a1e',1.8);
 shape([[558,47],[570,47],[568,58],[560,58]],'#ffd980',null);

 // Pillar wall sconces / lanterns (warm cozy glow at every tier, intensifying with infamy)
 for(const sx of [370,790]){
  const fl=.92+Math.sin(t*10+sx)*.1;
  glow(sx,114,isGuild?118*fl:isBounty?86*fl:64*fl,isGuild?'rgba(255,168,72,0.36)':isBounty?'rgba(255,194,104,0.26)':'rgba(255,214,132,0.20)');
  shape([[sx-6,118],[sx+6,118],[sx+4,129],[sx-4,129]],'#362e36','#1f1a20',1.6);
  blob(sx,111,isGuild?5.2*fl:4.2*fl,isGuild?8.4*fl:6.6*fl,'#ffb74d',sx,null);
  blob(sx,112,2.4*fl,4.2*fl,'#fff0b5',sx+1,null);
 }

 // Warm flagstone floor + woven crimson-and-gold guild runner rug
 floorTiles(false,isGuild);
 shape([[256,251],[962,251],[996,294],[214,294]],isGuild?'#692b33':'#8c3b3e','#421e22',1.8);
 line([[260,256],[958,256]],'rgba(226,184,106,0.68)',2);
 line([[222,289],[988,289]],'rgba(226,184,106,0.68)',2);

 // Sunlight shaft spilling through the archway in daylight/dusk
 if(!isGuild){
  const sg=g.createLinearGradient(960,80,710,305);
  sg.addColorStop(0,isBounty?'rgba(255,186,112,0.18)':'rgba(255,244,212,0.20)');
  sg.addColorStop(1,'rgba(255,220,160,0)');
  g.fillStyle=sg;g.beginPath();g.moveTo(856,65);g.lineTo(1030,65);g.lineTo(790,320);g.lineTo(600,320);g.closePath();g.fill();
 }
 dustMotes(t,isGuild?20:12,isGuild?'rgba(255,190,115,0.45)':'rgba(255,242,208,0.42)');
 vignette(isGuild?.32:.16);
}
function woodland(camera){
 // A continuous hill surface for each layer; roots always lie on that
 // layer's ground rather than arbitrary screen-height coordinates.
 function ridge(x,depth){return depth.base+Math.sin(x/depth.wave+depth.phase)*depth.amp+Math.sin(x/83+depth.phase)*depth.amp*.16;}
 function land(depth){
  const shift=camera*depth.parallax,points=[[-20,Y+1]];
  for(let sx=-20;sx<=W+24;sx+=8)points.push([sx,ridge(sx+shift,depth)]);
  points.push([W+24,Y+1]);shape(points,depth.soil,null);
  for(let i=Math.floor((shift-100)/depth.spacing);i<Math.ceil((shift+W+100)/depth.spacing);i++){
   const wx=i*depth.spacing+noise(i+depth.phase*17)*depth.spacing*.66,sx=wx-shift;
   const h=depth.height*(.74+noise(i+29)*.53),feet=ridge(wx,depth)+h*.16;
   g.save();g.translate(sx,feet);g.scale(h/100,h/100);
   // Root flare and shadow merge directly with the hill below.
   g.fillStyle=depth.shadow;g.beginPath();g.ellipse(0,0,15,3.5,0,0,Math.PI*2);g.fill();
   shape([[-9,0],[-4,-49],[-18,-67],[-12,-71],[-1,-57],[11,-77],[16,-73],[6,-48],[6,-3],[12,0]],depth.bark,null);
   if(noise(i+5)>.72){
    shape([[-26,-38],[0,-100],[26,-38],[12,-41],[20,-21],[-20,-21],[-12,-41]],depth.leaf,null);
    shape([[-21,-40],[0,-97],[2,-42]],depth.highlight,null);
   }else{
    blob(-17,-66,24,24,depth.leaf,i+2,null);
    blob(17,-70,27,27,depth.leaf,i+9,null);
    blob(0,-88,29,25,depth.highlight,i+13,null);
    blob(-4,-62,29,20,depth.leaf,i+21,null);
   }
   g.restore();
  }
 }
 land({base:151,wave:180,phase:1,amp:23,parallax:.12,spacing:48,height:60,soil:'#88a597',bark:'#7a9386',leaf:'#729487',highlight:'#86a59a',shadow:'rgba(64,99,85,.13)'});
 land({base:192,wave:208,phase:4,amp:22,parallax:.29,spacing:76,height:82,soil:'#628773',bark:'#63796b',leaf:'#537a66',highlight:'#6b9078',shadow:'rgba(38,72,52,.17)'});
 land({base:229,wave:155,phase:2,amp:9,parallax:.63,spacing:112,height:62,soil:'#527657',bark:'#5d7258',leaf:'#406a4c',highlight:'#608256',shadow:'rgba(32,59,37,.22)'});
 // Low vegetation at the edge of the clear walking lane.
 for(let i=Math.floor(camera/63)-1;i<Math.ceil((camera+W)/63)+1;i++){
  const x=i*63-camera+noise(i+12)*37,gy=Y-5-noise(i+7)*10;
  if(noise(i+28)>.42)blob(x,gy-2,11+noise(i)*11,4+noise(i+13)*5,'#607d50',i+8,null);
  line([[x-5,gy],[x-1,gy-8],[x+1,gy],[x+6,gy-6]],'#82915d',1.3);
 }
}
// Grounded rocky ridges, with varied exposed strata instead of repeated
// foreground boulders. Each debris cluster belongs to its own terrain layer.
function quarryLandscape(camera){
 const layers=[
  {shift:.12,base:158,amp:40,wave:190,phase:1,color:'#8c9ca3',shade:'#788b95',light:'#a2afb2',spacing:240},
  {shift:.29,base:202,amp:29,wave:170,phase:3,color:'#8c8b84',shade:'#767975',light:'#a3a19a',spacing:150},
  {shift:.64,base:239,amp:12,wave:145,phase:2,color:'#8e8672',shade:'#777568',light:'#a99d83',spacing:93}
 ];
 for(let j=0;j<layers.length;j++){
  const d=layers[j],offset=camera*d.shift;
  const ridge=x=>d.base+Math.sin(x/d.wave+d.phase)*d.amp+Math.sin(x/53+d.phase)*d.amp*.19;
  const pts=[[-24,Y+1]];
  if(j===0){
   // Continuous distant mountain silhouette, with facets extending down
   // into the land. No isolated boulders against the sky.
   const step=125, peaks=[];
   for(let i=Math.floor((offset-260)/step);i<=Math.ceil((offset+W+260)/step);i++){
    const wx=i*step,x=wx-offset;
    peaks.push([x,ridge(wx)-18-noise(i+90)*39]);
   }
   const silhouette=[[peaks[0][0],Y+1],...peaks,[peaks.at(-1)[0],Y+1]];
   shape(silhouette,'#83959b',null);
   for(let i=1;i<peaks.length-1;i++){
    const [x,y]=peaks[i],prev=peaks[i-1],next=peaks[i+1];
    if(y<prev[1]&&y<next[1])shape([[x,y],next,[x+56,Y+1],[x-12,Y+1]],'#74898f',null);
   }
   continue;
  }
  for(let x=-24;x<=W+32;x+=12)pts.push([x,ridge(x+offset)]);
  pts.push([W+32,Y+1]);shape(pts,d.color,null);
  for(let i=Math.floor((offset-180)/d.spacing);i<Math.ceil((offset+W+180)/d.spacing);i++){
   const wx=i*d.spacing+noise(i+23+j*11)*d.spacing*.57,x=wx-offset;
   const h=(j===0?57:j===1?45:19)*(.68+noise(i+9+j)*.65);
   const w=h*(1.3+noise(i+7)*.8),y=ridge(wx)+h*.72;
   const a=[x-w*.59,y],b=[x-w*.73,y-h*.30],c=[x-w*.33,y-h*.83],e=[x+w*.03,y-h],f=[x+w*.48,y-h*.68],k=[x+w*.69,y-h*.22],z=[x+w*.53,y];
   g.fillStyle=j===2?'rgba(52,48,39,.18)':'rgba(57,66,68,.11)';
   g.beginPath();g.ellipse(x,y,w*.65,Math.max(2,h*.09),0,0,Math.PI*2);g.fill();
   shape([a,b,c,e,f,k,z],d.shade,null);
   shape([b,c,e,f,[x+w*.05,y-h*.47],[x-w*.26,y-h*.25]],d.light,null);
   shape([[x+w*.05,y-h*.47],f,k,z,[x+w*.11,y]],d.shade,null);
   if(j<2)line([[x-w*.45,y-h*.39],[x-w*.05,y-h*.57],[x+w*.33,y-h*.53]],d.color,1.5);
  }
 }
 // Low rubble and tufts sit behind the clear path, not in the working lane.
 for(let i=Math.floor(camera/85)-1;i<Math.ceil((camera+W)/85)+1;i++){
  const x=i*85-camera+noise(i+16)*35,y=Y-5-noise(i+11)*8;
  if(noise(i+9)>.4)shape([[x-8,y],[x-6,y-4],[x+2,y-7],[x+9,y-2],[x+7,y]],'#9a927e',null);
  else line([[x-4,y],[x,y-7],[x+2,y],[x+5,y-5]],'#777f58',1.5);
 }
}
function treasuryFort(time,gateOpen,defense){
 const ground=Y,stone='#777e88',light='#a5aab0',dark='#4e5663';
 function block(x,y,w,h,color=stone){
  shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color);
  for(let row=1;row<h/18;row++){
   const yy=y+row*18;line([[x,yy],[x+w,yy]],dark,1.25);
   for(let xx=x+(row%2?16:32);xx<x+w;xx+=34)line([[xx,yy-18],[xx,yy]],dark,1);
  }
 }
 function tower(x,w){
  block(x,ground-109,w,109);block(x-5,ground-119,w+10,10,light);
  for(let k=0;k<3;k++)block(x-5+k*(w+10)/3,ground-130,(w+10)/3-7,11,light);
  for(const yy of [ground-78,ground-45])shape([[x+w*.5-3,yy-9],[x+w*.5+3,yy-9],[x+w*.5+3,yy+9],[x+w*.5-3,yy+9]],'#252c37');
 }
 // Rear wall, twin towers and recessed iron-bound door.
 block(345,ground-65,720,65,'#646d78');
 block(400,ground-109,200,109,dark);
 tower(364,78);tower(559,78);
 block(442,ground-109,117,20,stone);
 shape([[442,ground],[442,ground-65],[460,ground-89],[539,ground-89],[559,ground-65],[559,ground]],'#343944');
 if(!gateOpen){
  shape([[451,ground],[451,ground-64],[466,ground-81],[533,ground-81],[550,ground-64],[550,ground]],'#534b46');
  for(let x=460;x<550;x+=13)line([[x,ground-65],[x,ground]],'#8c7863',3);
  for(const yy of [ground-55,ground-26])line([[451,yy],[550,yy]],'#242e3a',7);
  for(let x=458;x<550;x+=15)for(const yy of [ground-55,ground-26]){g.fillStyle='#c2ad82';g.beginPath();g.arc(x,yy,2,0,Math.PI*2);g.fill();}
  if(defense.gateHp<120)line([[478,ground-82],[491,ground-57],[481,ground-30],[514,ground]],'#292529',4);
 }else{
  for(let i=0;i<7;i++)shape([[451+i*14,ground],[458+i*14,ground-7-noise(i)*12],[472+i*14,ground]],'#726557',null);
 }
 shape([[483,ground-108],[518,ground-108],[518,ground-93],[500,ground-83],[483,ground-93]],'#933e45');
 shape([[500,ground-106],[506,ground-98],[500,ground-91],[494,ground-98]],'#dfba71',null);
 flag(608,ground-132,'#983f4c',time);
 // Interior counting house, a stone vault rather than another cottage.
 block(985,ground-131,165,131,'#8c9096');
 shape([[970,ground-131],[1067,ground-175],[1165,ground-131]],'#434c5a');
 line([[977,ground-129],[1158,ground-129]],light,5);
 block(1000,ground-120,12,120,light);block(1122,ground-120,12,120,light);
 shape([[1020,ground],[1020,ground-68],[1067,ground-93],[1115,ground-68],[1115,ground]],'#414653');
 shape([[1040,ground],[1040,ground-52],[1095,ground-52],[1095,ground]],'#292e38');
 torchPost(964,ground,time);torchPost(1160,ground,time);
 // Second defensive line at the real simulated x=800.
 if(defense.facilities){
  block(862,ground-78,18,78,stone);block(920,ground-78,18,78,stone);
  block(858,ground-82,84,12,light);
  if(defense.innerGateHp>0){
   for(let x=882;x<921;x+=9){line([[x,ground-68],[x,ground-5]],'#333d49',5);line([[x-1,ground-68],[x-1,ground-5]],'#9cabb2',1.5);}
   for(const yy of [ground-50,ground-23])line([[879,yy],[922,yy]],'#59636d',6);
   if(defense.innerGateHp<60)line([[888,ground-63],[912,ground-36],[889,ground-5]],'#d1a873',2);
  }else for(let i=0;i<5;i++)line([[879+i*8,ground-3],[900+i*6,ground-12-noise(i)*8]],'#454b54',4);
 }
}
function raidBackdrop(camera,target,time,gateOpen,defense={},width=W,top=0){
 const caravan=target==="caravan",royal=target==="treasury";
 skyGrad([[0,caravan?"#829ca6":"#536179"],[.55,caravan?"#b7bda3":"#ae8b79"],[1,"#d0b994"]],width,top);
 for(let i=-2;i<Math.max(8,Math.ceil(width/245)+2);i++){
  const x=i*245-camera*.17%245;
  blob(x+80,207,176,88,caravan?"#879785":"#7d7d76",i+20,null);
 }
 if(!caravan){
  for(let i=-2;i<Math.max(9,Math.ceil(width/150)+2);i++){
   const x=i*150-camera*.35%150;
   shape([[x,Y-10],[x+5,147],[x+45,121],[x+86,151],[x+120,150],[x+122,Y-10]],"#797570",null);
  }
 }
 floor(camera,"town",width);
 g.save();g.translate(-camera,0);
 if(caravan){
  fields(225,Y-12);fence(300,Y-7);
  wagon(620,Y-5,time);wagon(774,Y-5,time);
 }else if(royal){
  treasuryFort(time,gateOpen,defense);
 }else{
  const gx=500,col=royal?"#8e9090":"#876b4b",height=royal?109:88;
  // Side view, defensive wall occupies its own plane; actual gate state
  // comes from the combat journal rather than a fixed movie.
  for(const x of [gx-120,gx+67]){
   shape([[x,Y],[x,Y-height],[x+65,Y-height],[x+65,Y]],col);
   for(let k=1;k<5;k++)line([[x,Y-height+k*height/5],[x+65,Y-height+k*height/5]],royal?"#66676d":"#624b38",2);
   for(let k=0;k<3;k++)shape([[x+k*23,Y-height],[x+k*23,Y-height-13],[x+k*23+14,Y-height-13],[x+k*23+14,Y-height]],col);
  }
  shape([[gx-54,Y-height],[gx+65,Y-height],[gx+65,Y-height+21],[gx-54,Y-height+21]],col);
  shape([[gx-54,Y],[gx-54,Y-height],[gx-37,Y-height],[gx-37,Y]],col);
  shape([[gx+46,Y],[gx+46,Y-height],[gx+65,Y-height],[gx+65,Y]],col);
  if(!gateOpen){
   shape([[gx-37,Y],[gx-37,Y-height+22],[gx+46,Y-height+22],[gx+46,Y]],"#694f3d");
   for(let x=gx-30;x<gx+40;x+=13)line([[x,Y-height+23],[x,Y]],"#987454",3);
   line([[gx-36,Y-40],[gx+46,Y-40]],"#4b4541",5);
  }else{
   shape([[gx-37,Y],[gx-37,Y-16],[gx-14,Y-8],[gx+9,Y-18],[gx+46,Y]],"#88735f",null);
  }
  flag(gx+68,Y-height,royal?"#963c48":"#536f78",time);
  cottage(800,Y-6,200,royal?120:94,royal?"#b0a397":"#9e8465",true);
  cottage(1070,Y-6,240,royal?158:126,royal?"#b3aa9a":"#9f815e",true);
  if(royal){gate(1320,Y,true,time);torchPost(1050,Y,time);}
  else{for(const x of [1065,1120,1185]){shape([[x,Y],[x,Y-35],[x+42,Y-35],[x+42,Y]],"#936d45");line([[x,Y-35],[x+42,Y]],"#59432f",3);}}
 }
 g.restore();vignette(.15,width,top);
}
function draw(ctx,{kind='town',camera=0,target='caravan',length=3200,authority='captain',time=0,gateOpen=false,gateHp,innerGateHp,facilities,viewWidth=W,viewTop=0}={}){
 g=ctx;g.save();
 if(kind==='raid'){raidBackdrop(camera,target,time,gateOpen,{gateHp,innerGateHp,facilities},viewWidth,viewTop);g.restore();return;}
 if(kind==='guild'||kind==='royal'){
  if(kind==='royal')royalRoom(time);else guildRoom(authority,time);
  g.restore();return;
 }
 // Multi-stop atmospheric sky gradient
 if(kind==='forest'){
  skyGrad([[0,'#6c969e'],[.55,'#98b7a8'],[1,'#c7d4b8']]);
 }else if(kind==='quarry'){
  skyGrad([[0,'#6b8299'],[.58,'#9ba9ad'],[1,'#cfc5b2']]);
 }else{
  // Dramatic twilight raid sky
  skyGrad([[0,'#2b2d47'],[.48,'#6a495c'],[.82,'#b86e56'],[1,'#dfa16b']]);
 }
 // Soft drifting clouds / mist bands
 g.fillStyle=kind==='town'?'rgba(240,168,120,0.16)':'rgba(248,252,244,0.22)';
 for(let i=-1;i<6;i++){
  const cx=i*280-((camera*.06+time*4)%280);
  g.beginPath();g.ellipse(cx+110,64+noise(i)*32,96,20,0,0,Math.PI*2);g.fill();
 }
 // Far parallax mountains / hills / skyline
 if(kind==='forest'){
  woodland(camera);
 }else if(kind==='quarry'){
  quarryLandscape(camera);
 }else{
  // Distant town / fortress silhouette against sunset
  for(let i=-1;i<6;i++){
   const x=i*320-(camera*.12%320);
   shape([[x,Y],[x+20,176],[x+66,158],[x+114,182],[x+166,138],[x+196,138],[x+204,174],[x+262,162],[x+330,Y]],'rgba(52,40,56,0.52)',null);
  }
 }
 floor(camera,kind);
 g.save();g.translate(-camera,0);
 if(kind==='forest'||kind==='quarry'){
  // Only the actual work target is on the walkable ground.
 }else{
  for(let i=0;i<Math.ceil(length/480)+3;i++){
   const x=450+i*480;
   if(i%2)cottage(x,Y-8,130+noise(i)*42,85+noise(i+1)*30,'#9a826c',true);
   else tree(x,Y-6,130);
  }
 }
 // The dungeon is off screen; do not imply it is an above-ground castle.
 if(kind==='town')gate(90,Y,false,time);
 if(kind==='town'){
  if(target==='caravan'){wagon(length-190,Y,time);wagon(length+20,Y,time);torchPost(length-275,Y,time);}
  else gate(length-100,Y,target==='treasury',time);
  for(const x of [1050,2030,3030])if(x<length){flag(x,Y,'#93454c',time);torchPost(x-44,Y,time);}
  fields(600,Y);fence(660,Y-5);bridge(1630,Y);
  if(length>3400){wall(3000,Y,1.4);gate(3100,Y,false,time);}
 }
 g.restore();
 // Ambient particles (leaves in forest, dust in quarry, embers in raid)
 if(kind==='forest')dustMotes(time,14,'rgba(144,186,118,0.55)');
 else if(kind==='town')dustMotes(time,16,'rgba(255,176,96,0.48)');
 else dustMotes(time,10,'rgba(225,215,195,0.35)');
 vignette(kind==='town'?.32:.16);
 g.restore();
}
function prop(ctx,index,x,y,height,{angle=0,alpha=1,notch=0,cracks=0,open=false,felled=false,withShadow=true}={}){
 g=ctx;g.save();g.globalAlpha*=alpha;
 if(index===0){tree(x,y,height,angle,notch,felled);g.restore();return;}
 g.translate(x,y);g.rotate(angle);
 if(index===1)rock(0,0,height/75,false,cracks,withShadow);
 else if(index===2)logs(0,0,height/45);
 else if(index===3)chest(0,0,height/44,open);
 else if(index===4)paper(0,0,height/32,false);
 else if(index===5)wall(0,0,height/61);
 else if(index===6)paper(0,0,height/32,true);
 g.restore();
}
root.CinemaWorld={draw,prop};
})(window);
