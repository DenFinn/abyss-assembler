/* Generated full-body poses, registered once per identity. Kneeling frames keep
   the same scale as standing; costume and rank are never redrawn in code. */
(function(root){
'use strict';
const data=root.InvestitureMotionData,im=new Image(),walkImage=new Image(),kneelImage=new Image(),bowImage=new Image(),failures=[];
function load(image,file){return new Promise(resolve=>{image.onload=resolve;image.onerror=()=>{failures.push(file);resolve();};image.src=new URL(file,document.currentScript.src).href;});}
const ready=Promise.all([load(im,data.file),load(walkImage,data.walk.file),load(kneelImage,data.kneel.file),load(bowImage,data.ceremonyBow.file)]);
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function walkAt(t){
 const approach=t>1.1&&t<4.1,leave=t>14&&t<17;
 if(!approach&&!leave)return null;
 const distance=approach?400*smooth((t-1.1)/3):540*smooth((t-14)/3);
 return Math.floor(distance/data.walk.stride*data.walk.frames.length)%data.walk.frames.length;
}
function frameAt(t){
 if(t<1.1)return 0;
 if(t<4.1)return 0;
 if(t<4.2)return 3;if(t<4.55)return 4;if(t<4.95)return 5;if(t<5.5)return 6;
 if(t<7.2)return 7;if(t<9.5)return 8;if(t<10.4)return 7;
 if(t<10.67)return 6;if(t<10.94)return 5;if(t<11.2)return 9;
 if(t<12.18)return 10;if(t<14)return 11;
 return 11;
}
// All generated kneeling poses face right; the front foot and head agree.
function kneelAt(t){
 if(t<=1.1)return 0;
 if(t<4.1)return null;
 if(t<4.2)return 0;
 if(t<4.55)return 1;
 if(t<4.95)return 2;
 if(t<5.5)return 3;
 if(t<7.2)return 4;
 if(t<7.85)return 4;
 if(t<9.5)return 4;
 if(t<10.4)return 4;
 if(t<10.65)return 2;
 if(t<11.05)return 1;
 if(t<11.2)return 0;
 return null;
}
function draw(g,x,y,t,{left=false,documentInHands=false,measureOnly=false}={}){
 const walking=walkAt(t),kneeling=kneelAt(t),useWalk=walking!==null&&walkImage.complete&&walkImage.naturalWidth,useKneel=!useWalk&&kneeling!==null&&kneelImage.complete&&kneelImage.naturalWidth;
 const useBow=t>=5.5&&t<10.4&&bowImage.complete&&bowImage.naturalWidth;
 const clip=useBow?data.ceremonyBow:useWalk?data.walk:useKneel?data.kneel:data;
 const index=useBow?0:useWalk?walking:useKneel?kneeling:frameAt(t),f=clip.frames[index],k=data.standingHeight/clip.sourceStandingHeight,sprite=useBow?bowImage:useWalk?walkImage:useKneel?kneelImage:im;
 if(!measureOnly&&sprite.complete&&sprite.naturalWidth){g.save();g.translate(x,y);g.scale(useBow||useWalk||useKneel?(left?-1:1):(left?1:-1),1);g.drawImage(sprite,...f.rect,-f.anchor[0]*k,-f.anchor[1]*k,f.rect[2]*k,f.rect[3]*k);g.restore();}
 if(!measureOnly&&documentInHands){g.save();g.translate(x+(left?-6:6),y-42);g.fillStyle='#e8d6ac';g.strokeStyle='#29212b';g.lineWidth=1.5;g.beginPath();g.moveTo(-16,-5);g.lineTo(16,-6);g.lineTo(18,10);g.lineTo(-17,11);g.closePath();g.fill();g.stroke();g.strokeStyle='#9b8365';g.lineWidth=1;g.beginPath();g.moveTo(-10,0);g.lineTo(10,0);g.moveTo(-10,5);g.lineTo(4,5);g.stroke();g.restore();}
 const shoulderY=y+(f.shoulderY-f.anchor[1])*k;
 const bowed=useKneel&&index===4;
 const shoulder=(px,py)=>({x:x+(left?-1:1)*(px-f.anchor[0])*k,y:y+(py-f.anchor[1])*k});
 return {frame:index,walking:!!useWalk,poseSource:useBow?'ceremony-bow':useWalk?'walk':useKneel?'kneel':'ceremony',identity:data.identity,rightShoulder:useBow?shoulder(...f.rightShoulder):bowed?shoulder(210,226):{x:x-8,y:shoulderY+5},leftShoulder:useBow?shoulder(...f.leftShoulder):bowed?shoulder(277,233):{x:x+5,y:shoulderY+5},standingHeight:data.standingHeight};
}
root.InvestitureMotion={ready,failures,data,image:im,walkImage,kneelImage,bowImage,walkAt,kneelAt,frameAt,draw};
})(window);
