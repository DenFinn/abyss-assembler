/* Local canvas artwork for the estate workshop. No downloaded game assets. */
(function(root){
"use strict";
const W=720,H=340,back=document.createElement("canvas");back.width=W;back.height=H;
const g=back.getContext("2d");
function polygon(c,points,fill,stroke="#100e15",width=2){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function ellipse(c,x,y,rx,ry,fill,stroke,width=2){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
// Hand-drawn Canvas interpretation of the approved composition. All
// geometry is local, editable and uses the game's existing sprite style.
const ink="#35243f",woodEdge="#663d48",gold="#f4be76";
function rounded(c,x,y,w,h,r,fill,stroke=ink,lw=1.8){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
}
function gradient(c,x,y,w,h,top,bottom){
  const v=c.createLinearGradient(x,y,x+w,y+h);v.addColorStop(0,top);v.addColorStop(1,bottom);return v;
}
function line(c,pts,col,w=1.4){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=w;c.lineCap="round";c.lineJoin="round";c.stroke();
}
function gear(c,x,y,r){
  const pts=[];for(let i=0;i<40;i++){const a=i*Math.PI/20,rr=i%4===0||i%4===3?r:r*.78;pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr]);}
  polygon(c,pts,"#e8ad61","#75483e",1.8);ellipse(c,x,y,r*.34,r*.34,"#936044","#ffcf89",1.2);
}
g.fillStyle="#3d2b50";g.fillRect(0,0,W,H);
const brick=["#503858","#583b62","#553961","#5e4067","#513957"];
for(let row=0;row<8;row++)for(let col=-1;col<11;col++){
  const x=col*78+(row%2)*39,y=row*34-4,j=(row*13+col*7+100)%5;
  rounded(g,x+1,y+2,74,30,3,brick[j],null);
  line(g,[[x+5,y+5],[x+70,y+5]],"#98759a38",1.7);
  line(g,[[x+73,y+9],[x+73,y+28],[x+7,y+31]],"#2d203d66",1.6);
}
// Keep the central wall clear: no arch, signs, sketches or decorative symbols.
const vignette=g.createRadialGradient(360,180,80,360,150,410);
vignette.addColorStop(0,"#76547713");vignette.addColorStop(1,"#21172e65");g.fillStyle=vignette;g.fillRect(0,0,W,265);
// Continuous wooden floor, with perspective seams and quiet colour variation.
const floor=gradient(g,0,265,0,75,"#c68a60","#8e4d54");g.fillStyle=floor;g.fillRect(0,265,W,75);
for(let i=0;i<4;i++){
  const y=[265,281,305,339][i];line(g,[[0,y],[720,y]],"#70434b",1.6);
  if(i<3){const next=[281,305,339][i];for(let x=-100+i*47;x<820;x+=123){line(g,[[x,y],[360+(x-360)*1.13,next]],"#78464e",1.4);}}
}
line(g,[[0,267],[720,267]],"#efb48277",1.8);
function plank(x,y,w,h){
  rounded(g,x+2,y+3,w,h,3,"#39243b55",null);
  rounded(g,x,y,w,h,3,gradient(g,x,y,0,h,"#dc9b64","#b37151"),woodEdge,1.9);
  line(g,[[x+5,y+2.7],[x+w-5,y+2.7]],"#ffd394",1.5);
}
function jar(x,y,col,dark,h,w=22){
  const l=x-w/2;
  rounded(g,x-w*.31,y-h-7,w*.62,8,2,"#e8b06f",woodEdge,1.5);
  line(g,[[x-w*.24,y-h-5],[x+w*.24,y-h-5]],"#ffde9d",1.2);
  rounded(g,l,y-h,w,h,5,gradient(g,l,y-h,w,h,col,dark),ink,1.7);
  rounded(g,l+4,y-h+5,3,h-12,1,"#fff4e5a0",null);
  line(g,[[l+5,y-4],[l+w-5,y-4]],"#e6bdde65",1.1);
}
function book(x,y,w,h,col,ang=0){
  g.save();g.translate(x,y);g.rotate(ang);
  rounded(g,0,-h,w,h,2,col,ink,1.5);
  line(g,[[2,-h+6],[w-2,-h+6]],"#eec18b",1.7);
  line(g,[[2,-6],[w-2,-6]],"#eec18b",1.7);
  g.restore();
}
function chest(x,y,w,h){
  rounded(g,x+3,y+3,w,h,5,"#2f203b55",null);
  rounded(g,x,y,w,h,5,gradient(g,x,y,0,h,"#b77855","#835054"),ink,2);
  rounded(g,x,y,w,h*.38,4,"#cf915d",woodEdge,1.4);
  for(const off of [5,w-11])rounded(g,x+off,y+1,6,h-2,1,"#e6b06e","#946047",1);
  rounded(g,x+w*.5-5,y+h*.34,10,10,2,gold,woodEdge,1.3);
  rounded(g,x+w*.5-1.4,y+h*.34+3,2.8,4,1,"#6d424c",null);
}
// Left: one real pegboard, recognisable tools and only one gear.
rounded(g,15,58,123,84,8,"#2d203a77",null);
rounded(g,11,54,123,84,8,"#a96a50",ink,2.2);
rounded(g,16,59,113,74,5,gradient(g,16,59,0,74,"#cf9364","#bb7856"),"#e9ac78",1.4);
for(let j=0;j<4;j++)for(let i=0;i<7;i++)ellipse(g,26+i*15,69+j*16,1.2,1.2,"#85504e",null);
for(const [x,y] of [[20,63],[125,63],[20,129],[125,129]])ellipse(g,x,y,2.8,2.8,gold,"#925b44",1);
g.save();g.translate(48,89);g.rotate(-.28);
rounded(g,-5,-3,10,36,4,"#bd8055",ink,1.8);
line(g,[[-2,7],[-2,27]],"#e7b77b",1.3);
rounded(g,-21,-17,42,21,6,"#a58ab4",ink,2);
rounded(g,-20,-16,32,18,4,"#d1b5d1","#8e6d9a",1);
line(g,[[-15,-13],[7,-13]],"#f9deed",1.7);g.restore();
g.save();g.translate(91,87);g.rotate(.12);
polygon(g,[[-5,0],[-11,-15],[-8,-21],[-1,-12],[3,-4],[8,-14],[14,-18],[15,-11],[9,1],[5,6],[-3,6]],"#baa6c2",ink,1.7);
line(g,[[-2,4],[-10,28]],ink,9);line(g,[[4,4],[13,27]],ink,9);
line(g,[[-2,5],[-10,28]],"#b284b2",5.5);line(g,[[4,5],[13,27]],"#8d6a9f",5.5);ellipse(g,1,3,3.8,3.8,"#e6c2ad",ink,1);g.restore();
gear(g,112,119,10);
// Solid three-drawer cabinet, rather than unrelated floating decorations.
ellipse(g,87,267,80,5,"#35233a66",null);
rounded(g,15,204,141,61,3,gradient(g,15,204,0,61,"#b17453","#8c4d4d"),ink,2.2);
for(let i=0;i<3;i++){
  const x=21+i*43;rounded(g,x,217,39,38,4,"#b77956","#70434c",1.5);
  rounded(g,x+3,220,33,32,3,"#bc805c","#d4986d",1);
  ellipse(g,x+19.5,235,3.2,3.2,gold,"#805043",1);
}
plank(9,201,153,9);
jar(32,201,"#8fadd5","#6578a9",30);jar(62,201,"#c99bc9","#a05f9c",23,20);jar(91,201,"#efba6d","#c8804a",28);
rounded(g,111,189,41,11,3,"#a75f7e",ink,1.5);rounded(g,115,180,37,9,3,"#d08a81",ink,1.5);
line(g,[[115,183],[147,183]],"#f2c18a",2);
// Right: continuous wooden shelf uprights with a few different stored objects.
ellipse(g,637,267,73,5,"#35233a66",null);
for(const x of [572,702])rounded(g,x,113,8,152,2,"#975d4c",woodEdge,1.5);
for(const y of [111,176,242]){
  polygon(g,[[575,y+6],[588,y+6],[575,y+19]],"#a6694e",woodEdge,1.2);
  polygon(g,[[707,y+6],[694,y+6],[707,y+19]],"#a6694e",woodEdge,1.2);
  plank(563,y,149,9);
}
jar(590,111,"#95b6de","#647eae",27);jar(622,111,"#ce9fcf","#935f9f",23,19);chest(655,87,48,24);
book(579,176,13,32,"#ae6582");book(594,176,13,36,"#ce8d61");book(610,176,13,29,"#8c6aaa",-.17);
// One small cluster of crystals provides a playful magical accent.
polygon(g,[[663,173],[657,154],[664,140],[672,154],[670,174]],"#bb9bda",ink,1.5);
polygon(g,[[672,173],[678,151],[685,145],[687,160],[680,174]],"#d7b2e1",ink,1.4);
polygon(g,[[662,175],[651,163],[652,154],[661,161]],"#a68cc9",ink,1.4);
line(g,[[664,143],[665,158],[662,170]],"#f0d7ef",1.4);plank(649,173,41,4);
chest(578,210,67,32);jar(680,242,"#a2c7c1","#689caa",27);
// A matching pair of solid lanterns, with the fire painted separately.
function lamp(c,x,t){
  const f=.9+.065*Math.sin(t*8.1)+.035*Math.sin(t*17.3);
  c.save();c.globalCompositeOperation="screen";
  const glow=c.createRadialGradient(x,97,7,x,99,110*f);
  glow.addColorStop(0,"rgba(255,181,86,"+(.42*f)+")");glow.addColorStop(.34,"rgba(255,132,59,"+(.18*f)+")");glow.addColorStop(1,"rgba(255,120,50,0)");
  c.fillStyle=glow;c.fillRect(x-120,0,240,220);c.restore();
  c.save();
  rounded(c,x-10,48,20,24,3,"#37233955",null);
  rounded(c,x-12,45,21,24,3,"#a66b52",ink,1.8);
  ellipse(c,x,55,5,5,"#bd865d",ink,1.5);
  line(c,[[x,61],[x,68]],ink,3);
  ellipse(c,x,70,4,5,"#c49261",ink,1.5);
  polygon(c,[[x-18,84],[x-11,75],[x,71],[x+11,75],[x+18,84]],"#a76c4a",ink,2);
  line(c,[[x-11,80],[x,75],[x+11,80]],"#eeb27a",1.4);
  polygon(c,[[x-14,85],[x+14,85],[x+10,111],[x-10,111]],"#e5a14d",ink,2);
  polygon(c,[[x-10,87],[x+10,87],[x+7,109],[x-7,109]],"#ffcb77",null);
  const sway=Math.sin(t*7)*1.8;
  c.shadowColor="#ffd77b";c.shadowBlur=8*f;
  polygon(c,[[x,88+sway],[x+6,98],[x,108],[x-6,98]],"#fff0ae",null);c.shadowBlur=0;
  line(c,[[x-13,86],[x-9,110]],"#8a553f",2);line(c,[[x+13,86],[x+9,110]],"#8a553f",2);
  rounded(c,x-13,110,26,5,2,"#b87c4e",ink,1.7);
  polygon(c,[[x-6,116],[x+6,116],[x,127]],"#9a624b",ink,1.5);
  c.restore();
}
function drawBackdrop(c,x,active,complete,time=0){
  c.drawImage(back,0,0);
  lamp(c,185,time);lamp(c,535,time+2.7);
  for(const [tx,phase] of [[185,0],[535,2.7]]){
    const f=.9+.08*Math.sin((time+phase)*8.1);
    c.save();c.translate(tx,287);c.scale(1,.31);c.globalCompositeOperation="screen";
    const glow=c.createRadialGradient(0,0,0,0,0,136);
    glow.addColorStop(0,"rgba(255,165,84,"+(.19*f)+")");glow.addColorStop(1,"rgba(255,146,72,0)");
    c.fillStyle=glow;c.fillRect(-136,-136,272,272);c.restore();
  }
  // Keep the original assembly platform position and size for the physics.
  ellipse(c,x,294,145,20,"#35223877",null);
  c.beginPath();c.moveTo(x-128,275);c.lineTo(x-128,288);
  c.bezierCurveTo(x-128,311,x+128,311,x+128,288);c.lineTo(x+128,275);c.closePath();
  c.fillStyle=gradient(c,x-128,275,256,20,"#80536e","#59364f");c.fill();c.strokeStyle=ink;c.lineWidth=2.5;c.stroke();
  ellipse(c,x,276,128,20,"#f1b87f",ink,2.4);
  ellipse(c,x,275,113,14,"#a16a93",active?(complete?"#ffe1a5":"#ffcfaa"):"#ffd7a2",1.7);
  if(active){
    const light=c.createRadialGradient(x,270,4,x,270,120);
    light.addColorStop(0,complete?"#fbd08a42":"#f3a38b20");light.addColorStop(1,"#aa66ff00");
    c.fillStyle=light;c.fillRect(x-120,150,240,150);
  }
}
function drawSocket(c,kind,size=64){
  c.save();c.scale(size/64,size/64);c.lineJoin="round";c.lineCap="round";
  const fill="#aea0b8",edge="#51445e";
  if(kind==="head"){
    polygon(c,[[17,22],[14,10],[26,17],[38,17],[50,10],[47,25],[46,43],[38,51],[25,51],[17,43]],fill,edge,2.5);
    c.fillStyle=edge;c.fillRect(24,29,5,5);c.fillRect(36,29,5,5);c.fillRect(27,42,11,2);
  }else if(kind==="body"){
    polygon(c,[[21,17],[26,13],[38,13],[43,17],[54,20],[53,34],[45,34],[43,51],[21,51],[19,34],[11,34],[10,20]],fill,edge,2.5);
    polygon(c,[[32,24],[39,32],[32,40],[25,32]],"#e3d8e8",edge,2);
  }else if(kind==="leg"){
    polygon(c,[[17,16],[46,16],[44,29],[40,29],[43,49],[49,50],[49,55],[31,55],[31,34],[28,34],[26,55],[10,55],[10,50],[16,48],[20,29],[16,29]],fill,edge,2.5);
  }else{
    polygon(c,[[31,31],[20,17],[7,11],[11,36],[21,32],[29,45],[32,36],[35,45],[43,32],[53,36],[57,11],[44,17],[33,31]],fill,edge,2.5);
  }
  c.restore();
}
root.WorkbenchArt={drawBackdrop,drawSocket};
})(window);
