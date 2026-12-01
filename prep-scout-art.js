(function(root){
  'use strict';
  const base=document.currentScript.src;
  const sheet=new Image();
  sheet.src=new URL('assets/characters/arcane-scout-v1/scout-actions.png',base).href;
  const reactions=new Image();
  reactions.src=new URL('assets/characters/arcane-scout-v1/scout-hurt-return.png',base).href;
  function portrait(g,x,y,r){
    if(!sheet.complete||!sheet.naturalWidth)return false;
    g.drawImage(sheet,120,5,165,150,x-r,y-r,r*2,r*2);return true;
  }
  function draw(g,sc){
    if(!sheet.complete||!sheet.naturalWidth)return false;
    const t=sc.animationTime||0,disabled=sc.pitState||sc.scoutParalyzed>0||sc.scoutFrozen>0,scanning=!disabled&&sc.status==='scanning',running=!disabled&&sc.status==='fleeing';
    const row=scanning||sc.bolt?1:running?2:0;
    // Channel begins with the two preparation poses, then holds the eye rune.
    const frame=sc.bolt?2:scanning?((sc.scanProgress||0)<.5?Math.floor((sc.scanProgress||0)*4):2+Math.floor(t*4)%2):
      Math.floor((sc.travel||0)/(running?25:23))%4;
    let im=sheet,col=frame,rr=row,rows=3,anchor=325;
    const returning=sc.returnTime>0,elapsed=1.4-(sc.returnTime||0);
    if(reactions.complete&&reactions.naturalWidth&&(returning||sc.hurtTime>0)){
      im=reactions;rows=2;anchor=438;
      if(returning){
        const recoil=sc.returnReason==='defeated'&&elapsed<.22;
        rr=recoil?0:1;col=recoil?Math.min(2,Math.floor(elapsed/.075)):Math.min(3,Math.floor(Math.max(0,elapsed-.22)/.26));
      }else{rr=0;col=Math.min(3,Math.floor((.42-sc.hurtTime)/.105));}
    }
    const w=im.naturalWidth/4,h=im.naturalHeight/rows,k=.17;
    g.save();g.translate(sc.x,sc.y);
    g.fillStyle='rgba(10,8,15,.35)';g.beginPath();g.ellipse(0,1,17,5,0,0,Math.PI*2);g.fill();
    if(sc.facing<0)g.scale(-1,1);
    if(sc.hitFlash>0)g.filter='brightness(1.35)';
    if(returning)g.globalAlpha*=Math.min(1,sc.returnTime/.3);
    g.drawImage(im,col*w,rr*h,w,h,-190*k,-anchor*k,w*k,h*k);
    g.restore();return true;
  }
  function drawSurvey(g,state,zoom=1){
    const sc=state.prepScout;if(!sc)return;
    if(sc.bolt){
      const b=sc.bolt,p=Math.max(0,Math.min(1,1-b.remaining/b.duration));
      const x=b.x+(b.tx-b.x)*p,y=b.y+(b.ty-b.y)*p-26;
      g.save();g.strokeStyle='#bc8fff';g.lineWidth=2;
      g.beginPath();g.moveTo(b.x+(b.tx-b.x)*Math.max(0,p-.18),b.y+(b.ty-b.y)*Math.max(0,p-.18)-26);g.lineTo(x,y);g.stroke();
      g.shadowColor='#bd8bff';g.shadowBlur=14;g.fillStyle='#f2e3ff';g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();g.restore();
    }
    if(sc.pitState||sc.scoutParalyzed>0||sc.scoutFrozen>0)return;
    const scanning=sc.status==='scanning';
    if(!scanning&&!(sc.scanAfterglow>0))return;
    const T=root.DungeonMap.TILE;
    const p=Math.max(0,Math.min(1,(sc.scanProgress||0)/(sc.scanDuration||15)));
    const radius=T*(.7+2.3*Math.min(1,p/.85)),fade=scanning?Math.min(1,(sc.scanProgress||0)*2):sc.scanAfterglow/1.2;
    const seen=(x,y)=>{
      const q=root.DungeonMap.worldToCell(x,y);
      return !!sc.surveyCells?.[`${q.c},${q.r}`]&&root.DungeonMap.hasLineOfSight(sc.x,sc.y,x,y,state.gates,state.map);
    };
    g.save();g.globalAlpha*=fade;g.beginPath();g.arc(sc.x,sc.y,radius,0,Math.PI*2);g.clip();
    // An expanding architectural wireframe; no changes to simulation knowledge.
    const prism=(x,y,w,h,lift)=>{
      g.strokeRect(x-w/2,y-h/2,w,h);g.strokeRect(x-w/2,y-h/2-lift,w,h);
      g.beginPath();for(const dx of [-w/2,w/2])for(const dy of [-h/2,h/2]){g.moveTo(x+dx,y+dy);g.lineTo(x+dx,y+dy-lift);}g.stroke();
    };
    g.lineWidth=1.2/Math.max(.55,zoom);
    for(let r=0;r<state.map.rows;r++)for(let c=0;c<state.map.cols;c++){
      const tile=state.map.tiles[r][c],x=(c+.5)*T,y=(r+.5)*T,d=Math.hypot(x-sc.x,y-sc.y);
      if(d>radius||!seen(x,y))continue;
      const edge=Math.max(0,1-Math.abs(radius-d)/(T*2));
      g.strokeStyle=`rgba(173,139,255,${.28+edge*.4})`;
      if(tile.wall)prism(x,y,T-5,T-5,32);
      else{g.strokeStyle=`rgba(115,222,241,${.12+edge*.22})`;g.strokeRect(x-T/2+4,y-T/2+4,T-8,T-8);}
    }
    g.strokeStyle='rgba(151,221,255,.5)';
    for(const o of [...(state.traps||[]),...(state.map.homeFurniture||[]),...(state.chests||[]),...(state.reflectors||[])]){
      if(o.removed||o.integrity===0)continue;
      const pos=Number.isFinite(o.x)?o:{x:(o.c+(o.w||1)/2)*T,y:(o.r+(o.h||1)/2)*T};
      if(Number.isFinite(pos.x)&&seen(pos.x,pos.y)&&Math.hypot(pos.x-sc.x,pos.y-sc.y)<=radius)prism(pos.x,pos.y,o.w?o.w*T-12:46,o.h?o.h*T-12:34,30);
    }
    for(const m of state.monsters||[]){
      if(m.bodyHp<=0||m.awayOnRaid||!seen(m.x,m.y)||Math.hypot(m.x-sc.x,m.y-sc.y)>radius)continue;
      g.strokeStyle='rgba(201,165,255,.75)';prism(m.x,m.y-20,46,30,54);
      g.strokeStyle='rgba(130,245,241,.85)';g.beginPath();g.ellipse(m.x,m.y-38,32,12,0,0,Math.PI*2);g.stroke();
      g.beginPath();g.moveTo(m.x,m.y-73);g.lineTo(m.x,m.y+4);g.moveTo(m.x-24,m.y-35);g.lineTo(m.x+24,m.y-35);g.stroke();
      for(const y of [-62,-35,-5]){g.beginPath();g.arc(m.x,m.y+y,3,0,Math.PI*2);g.stroke();}
    }
    g.restore();g.save();g.globalAlpha*=fade;g.lineWidth=3;g.strokeStyle='rgba(192,147,255,.7)';
    g.beginPath();g.arc(sc.x,sc.y,radius,0,Math.PI*2);g.stroke();
    g.lineWidth=1;g.strokeStyle='rgba(148,241,255,.45)';g.beginPath();g.arc(sc.x,sc.y,Math.max(0,radius-18),0,Math.PI*2);g.stroke();g.restore();
  }
  root.PrepScoutArt={draw,drawSurvey,portrait,sheet,reactions};
})(window);
