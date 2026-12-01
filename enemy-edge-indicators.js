/* Screen-space markers for living, arrived enemies. */
(function(root){
"use strict";
function layout(heroes,cam,w,h){
  if(w<100||h<100)return [];
  const radius=Math.max(17,Math.min(24,Math.min(w,h)*.048)),pad=radius+10;
  const cx=w/2,cy=h/2,markers=[];
  for(const hero of heroes){
    if(!hero.active||hero.ko||hero.escaped||hero.hp<=0||hero.maidenCage)continue;
    const x=cx+(hero.x-cam.x)*cam.zoom,y=cy+(hero.y-cam.y-24)*cam.zoom;
    const foot=cy+(hero.y-cam.y)*cam.zoom;
    if(x+22*cam.zoom>=0&&x-22*cam.zoom<=w&&foot+10*cam.zoom>=0&&foot-65*cam.zoom<=h)continue;
    const dx=x-cx,dy=y-cy,t=Math.min((cx-pad)/Math.max(1e-8,Math.abs(dx)),(cy-pad)/Math.max(1e-8,Math.abs(dy)));
    const px=cx+dx*t,py=cy+dy*t,angle=Math.atan2(dy,dx);
    const near=markers.find(m=>!!m.hero.prepScout===!!hero.prepScout&&Math.hypot(m.x-px,m.y-py)<radius*2+10);
    if(near){near.count++;near.memberIds.push(hero.id);continue;}
    markers.push({x:px,y:py,angle,radius,hero,count:1,memberIds:[hero.id]});
  }
  return markers;
}
function hit(markers,x,y){
  return (markers||[]).find(m=>Math.hypot(x-m.x,y-m.y)<=m.radius+9)||null;
}
function draw(g,markers,sprites,w=g.canvas.width,h=g.canvas.height){
  for(const m of markers){
    const {x,y,radius:r,angle:a,hero}=m;
    const scout=hero.prepScout,color=scout?"#d7a6ff":"#f2a99a";
    g.save();g.translate(x,y);
    g.save();g.rotate(a);g.fillStyle=color;g.strokeStyle="#391d27";g.lineWidth=2;
    g.beginPath();g.moveTo(r+8,0);g.lineTo(r-1,-6);g.lineTo(r-1,6);g.closePath();g.fill();g.stroke();g.restore();
    g.fillStyle="#222a3d";g.strokeStyle="#401f28";g.lineWidth=6;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();g.stroke();
    g.save();g.beginPath();g.arc(0,0,r-2,0,Math.PI*2);g.clip();
    if(scout&&root.PrepScoutArt?.portrait)root.PrepScoutArt.portrait(g,0,0,r);
    else sprites.drawAdventurer(g,0,r*2.35,r/34,{cls:hero.cls,tier:hero.tier,gender:hero.gender,appearanceVariant:hero.appearanceVariant,hp:hero.hp,maxHp:hero.maxHp,noShadow:true},0,true);
    g.restore();g.strokeStyle=color;g.lineWidth=2.5;g.beginPath();g.arc(0,0,r-1,0,Math.PI*2);g.stroke();
    if(scout){
      g.fillStyle="#21182d";g.fillRect(-r,r+4,r*2,5);
      g.fillStyle=color;g.fillRect(-r,r+4,r*2*Math.max(0,Math.min(1,hero.hp/hero.maxHp)),5);
      g.font="bold 11px sans-serif";g.textAlign="center";g.textBaseline="middle";
      const label=(root.GameI18n?.text||(t=>t))("探子");
      const bw=g.measureText(label).width+12,lx=x<r*2?r*.55:x>w-r*2?-r*.55:0;
      const ly=y>r*3?-r-12:r+20;
      g.fillStyle="#21182d";g.fillRect(lx-bw/2,ly-9,bw,18);g.fillStyle=color;g.fillText(label,lx,ly);
    }
    if(m.count>1){
      const label=String(m.count),bw=Math.max(18,label.length*7+8);
      g.fillStyle="#422430";g.strokeStyle="#f2a99a";g.lineWidth=1.2;g.beginPath();g.roundRect(r-bw*.75,r-12,bw,17,6);g.fill();g.stroke();
      g.fillStyle="#fff0d9";g.font="bold 11px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText((globalThis.GameI18n?.text || (text=>text))(label),r-bw*.25,r-3.5);
    }
    g.restore();
  }
}
const api={layout,draw,hit};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.EnemyEdgeIndicators=api;
})(typeof window!=="undefined"?window:globalThis);
