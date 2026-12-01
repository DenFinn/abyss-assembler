/* Royal commission: unified illustrated art style across the platinum knight,
   royal herald (illustrated adventurer sprite), and full-body illustrated king. */
(function(root){
'use strict';
const edge='#211c27',floor=264;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,k)=>a+(b-a)*k;

function pose(t){
 const arrive=smooth((t-1.1)/3),kneel=smooth((t-4.2)/1.15)*(1-smooth((t-10.4)/1.1));
 const leave=smooth((t-14)/3);
 const x=mix(365,765,arrive)-leave*540;
 let sword='rest',touch=null;
 if(t>=5.5&&t<6.35)sword='lower-right';else if(t<7.2&&t>=6.35){sword='right';touch='right';}
 else if(t>=7.2&&t<7.85)sword='lift';else if(t>=7.85&&t<8.6)sword='lower-left';
 else if(t>=8.6&&t<9.5){sword='left';touch='left';}else if(t>=9.5&&t<10.3)sword='withdraw';
 return {t,x,kneel,arrive,leave,walking:(arrive>0&&arrive<1)||(leave>0&&leave<1),right:leave===0,
  sword,touch,scroll:smooth((t-11.7)/.75),duration:17,
  rightShoulder:{x:x-10,y:floor-64+kneel*21},leftShoulder:{x:x+12,y:floor-64+kneel*21-2},
  stage:t<1.1?'announce':t<4.2?'approach':t<5.5?'kneel':t<7.2?'right':t<7.85?'lift':t<9.5?'left':t<10.4?'withdraw':t<11.7?'rise':t<14?'commission':'leave'};
}

function drawScroll(g,x,y){
 g.save();g.translate(x,y);
 g.fillStyle='#ecd8a8';g.strokeStyle=edge;g.lineWidth=1.8;g.lineJoin='round';
 g.beginPath();g.moveTo(-15,-9);g.lineTo(15,-10);g.lineTo(16,8);g.lineTo(-16,9);g.closePath();g.fill();g.stroke();
 g.strokeStyle='#8e7355';g.lineWidth=1.3;g.beginPath();g.moveTo(-9,-3);g.lineTo(9,-3);g.moveTo(-9,2);g.lineTo(5,2);g.stroke();
 g.fillStyle='#a63d39';g.beginPath();g.arc(9,4,3.5,0,Math.PI*2);g.fill();
 g.restore();
}

function draw(ctx,{Sprites,kingImage,kingBody,kingArm,lead,clerk,t}){
 const g=ctx,p=pose(t);
 // Illustrated royal herald carrying the commission scroll (same art style as all characters)
 const clerkAdvance=smooth((t-10.35)/1.65),clerkRetreat=smooth((t-13)/1);
 const clerkX=500+clerkAdvance*215-clerkRetreat*85;
 const clerkY=floor+29*(1-clerkAdvance+clerkRetreat);
 const clerkWalking=(t>10.35&&t<12)||(t>13&&t<14);
 const herald={...(clerk||{}),cls:'cleric',tier:'silver',appearanceVariant:'A',gender:clerk?.gender||'female',hp:100,ko:false,presentationWalk:clerkWalking,characterTravel:t<13?clerkAdvance*215:clerkRetreat*85};
 // Measure first: near right shoulder gets a foreground sword, far left
 // shoulder gets a sword occluded by the knight's silhouette.
 const opts={left:!p.right||t>=11.65,documentInHands:t>=12.18};
 const motion=root.InvestitureMotion.draw(g,p.x,floor,t,{...opts,measureOnly:true});
 p.rightShoulder=motion.rightShoulder;p.leftShoulder=motion.leftShoulder;p.motionFrame=motion.frame;p.identity=motion.identity;
 const kx=848,ky=floor,ks=116/832,ox=kx-330*ks,oy=ky-843*ks;
 const pivot={x:ox+207*ks,y:oy+429*ks};
 const bladeLength=57;
 const rest={grip:{x:pivot.x-15,y:pivot.y-3},angle:-Math.PI/2};
 const high={grip:{x:pivot.x-8,y:pivot.y-19},angle:-Math.PI*.73};
 function contact(target,angle){
  return {grip:{x:target.x-Math.cos(angle)*bladeLength,y:target.y-Math.sin(angle)*bladeLength},angle};
 }
 function between(a,b,q){const k=smooth(q);return {grip:{x:mix(a.grip.x,b.grip.x,k),y:mix(a.grip.y,b.grip.y,k)},angle:mix(a.angle,b.angle,k)};}
 // Raise first, descend slowly from above, pause on the shoulder, lift
 // clear again, and only then move to the second shoulder.
 const r=contact(p.rightShoulder,-3.20),l=contact(p.leftShoulder,-3.78);
 let swordPose=rest;
 if(t>=4.95&&t<5.5)swordPose=between(rest,high,(t-4.95)/.55);
 else if(t>=5.5&&t<6.35)swordPose=between(high,r,(t-5.5)/.85);
 else if(t>=6.35&&t<7.2)swordPose=r;
 else if(t>=7.2&&t<7.85)swordPose=between(r,high,(t-7.2)/.65);
 else if(t>=7.85&&t<8.6)swordPose=between(high,l,(t-7.85)/.75);
 else if(t>=8.6&&t<9.5)swordPose=l;
 else if(t>=9.5&&t<9.95)swordPose=between(l,high,(t-9.5)/.45);
 else if(t>=9.95&&t<10.4)swordPose=between(high,rest,(t-9.95)/.45);
 const {grip,angle}=swordPose;
 const ux=Math.cos(angle),uy=Math.sin(angle),tip={x:grip.x+ux*bladeLength,y:grip.y+uy*bladeLength};
 p.blade={a:{x:grip.x+ux*8,y:grip.y+uy*8},b:tip};p.swordGrip=grip;
 // Rigid blade; no stretching, downward sweep or strike effects.
 function paintSword(){
 g.save();g.translate(grip.x,grip.y);g.rotate(angle);
 g.lineJoin='round';g.strokeStyle=edge;g.lineWidth=1.6;
 g.fillStyle='#825336';g.fillRect(-8,-2.4,16,4.8);g.strokeRect(-8,-2.4,16,4.8);
 g.fillStyle='#d9ad55';g.beginPath();g.arc(-9,0,3.1,0,Math.PI*2);g.fill();g.stroke();
 g.fillStyle='#dce5e9';g.beginPath();g.moveTo(9,-3.2);g.lineTo(bladeLength-6,-2.3);g.lineTo(bladeLength,0);g.lineTo(bladeLength-6,2.3);g.lineTo(9,3.2);g.closePath();g.fill();g.stroke();
 g.strokeStyle='#f8fbff';g.lineWidth=1;g.beginPath();g.moveTo(11,-.5);g.lineTo(bladeLength-3,-.5);g.stroke();
 g.fillStyle='#e5ba61';g.strokeStyle=edge;g.lineWidth=1.3;g.beginPath();g.roundRect(5,-8,5,16,2);g.fill();g.stroke();g.restore();
 }
 // For the near-side shoulder, put the entire sword above the knight layer.
 // Switch at the end of descent, under the chin; lift clear before changing depth.
 const front=t>=6.27&&t<7.25;
 p.swordLayer=front?'front':'behind';
 if(!front)paintSword();
 // Foreground characters occlude the blade rather than being pierced by it.
 g.save();g.fillStyle='rgba(10,8,15,.38)';g.beginPath();g.ellipse(p.x,floor+2,23,7,0,0,Math.PI*2);g.fill();g.restore();
 root.InvestitureMotion.draw(g,p.x,floor,t,opts);
 // Near shoulder: the entire blade overlaps the adventurer, not just a
 // decorative tip. Far shoulder: the head naturally occludes the blade.
 if(front)paintSword();
 Sprites.drawAdventurer(g,clerkX,clerkY,1.08,herald,t,t<13);
 if(t<12.18)drawScroll(g,clerkX+24,clerkY-38);
 g.save();g.fillStyle='rgba(10,8,15,.38)';g.beginPath();g.ellipse(kx,ky+2,27,8,0,0,Math.PI*2);g.fill();g.restore();
 if(kingBody?.naturalWidth&&kingArm?.naturalWidth){
  g.drawImage(kingBody,ox,oy,640*ks,884*ks);
  // Rotate the original painted sleeve and hand as one articulated limb.
  const vx=grip.x-pivot.x,vy=grip.y-pivot.y;
  g.save();g.translate(pivot.x,pivot.y);g.rotate(Math.atan2(vy,vx)-Math.PI);
  g.scale(Math.hypot(vx,vy)/124,ks);
  g.drawImage(kingArm,-207,-429,640,884);g.restore();
 }else if(kingImage?.naturalWidth){g.drawImage(kingImage,ox,oy,640*ks,884*ks);}

 // Ceremonial golden glint at sword-touch moments (right & left shoulder).
 if(p.touch==='right'||p.touch==='left'){
  const sh=p.touch==='right'?p.rightShoulder:p.leftShoulder;
  const phase=p.touch==='right'?clamp((t-6.35)/.85):clamp((t-8.6)/.9);
  const pulse=Math.sin(phase*Math.PI);
  if(pulse>0){
   g.save();
   const rg=g.createRadialGradient(sh.x,sh.y,1,sh.x,sh.y,6*pulse+2);
   rg.addColorStop(0,`rgba(255,238,175,${0.4*pulse})`);
   rg.addColorStop(1,'rgba(255,210,110,0)');
   g.fillStyle=rg;g.beginPath();g.arc(sh.x,sh.y,6*pulse+2,0,Math.PI*2);g.fill();
   g.strokeStyle=`rgba(255,244,200,${0.6*pulse})`;g.lineWidth=2.2;
   const r=3*pulse+1;
   g.beginPath();g.moveTo(sh.x-r,sh.y);g.lineTo(sh.x+r,sh.y);g.moveTo(sh.x,sh.y-r);g.lineTo(sh.x,sh.y+r);g.stroke();
   g.restore();
  }
 }
 return p;
}
root.RoyalCeremony={pose,draw,duration:17};
})(window);
