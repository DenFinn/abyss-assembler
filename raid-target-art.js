(function(root){
  'use strict';
  const text=t=>(root.GameI18n?.text||((s)=>s))(t);
  const labels={owner:'搜寻：Aldren',defender:'发现：守卫魔偶',treasure:'抢夺：宝箱',vault_gold:'抢夺：财宝',vault_search:'搜寻：宝库',machine:'抢夺：摇奖机'};
  const DEFENDER_LABEL_MIN_ZOOM=.65;
  const overlaps=(a,b,pad=0)=>a.l<b.r+pad&&a.r>b.l-pad&&a.t<b.b+pad&&a.b>b.t-pad;
  function draw(g,targets,arrivals,zoom,view){
    const used=[],z=Math.max(.08,zoom);
    const bounds=view?{l:view.x-view.w/2/z,r:view.x+view.w/2/z,t:view.y-view.h/2/z,b:view.y+view.h/2/z}:null;
    const visible=p=>!bounds||p.x>=bounds.l&&p.x<=bounds.r&&p.y>=bounds.t&&p.y<=bounds.b;
    const objectives=[],defenders=[];
    for(const m of targets){
      if(!visible(m))continue;
      (m.kind==="defender"?defenders:objectives).push(m);
    }
    const extent=m=>({rx:Math.max(m.rx,12/z),ry:Math.max(m.ry,14/z)});
    function boxAround(x,y,rx,ry){
      return {l:(x-rx)*z,r:(x+rx)*z,t:(y-ry)*z,b:(y+ry)*z};
    }
    const objectiveBoxes=objectives.map(m=>{
      const {rx,ry}=extent(m);
      return boxAround(m.x,m.y,rx,ry);
    });
    const coversObjective=b=>objectiveBoxes.some(a=>overlaps(a,b,4));

    function tag(x,y,label,color,direction=null,secondary=false){
      g.save();g.font='bold 12px Microsoft YaHei, sans-serif';
      g.textAlign='center';g.textBaseline='middle';
      const iconSpace=direction?22:0;
      const w=g.measureText(label).width+16+iconSpace;
      if(bounds){x=Math.max(bounds.l+(w/2+7)/z,Math.min(bounds.r-(w/2+7)/z,x));y=Math.max(bounds.t+14/z,Math.min(bounds.b-14/z,y));}
      g.translate(x,y);g.scale(1/z,1/z);
      const tagBox=offset=>{const b=boxAround(x,y,w/2/z,11/z);b.t+=offset;b.b+=offset;return b;};
      let offset=null;
      for(const candidate of (secondary?[0,-25,25,-50,50]:[0,-25,25,-50,50,-75,75,-100,100,-125,125])){
        const box=tagBox(candidate);
        if(bounds&&(box.t<bounds.t*z+2||box.b>bounds.b*z-2))continue;
        if(secondary&&coversObjective(box))continue;
        if(!used.some(a=>overlaps(a,box,4))){offset=candidate;break;}
      }
      // Never fall back to painting low-priority text over an objective.
      if(offset===null&&secondary){g.restore();return;}
      offset=offset??0;
      used.push(tagBox(offset));
      if(offset&&!direction&&!secondary){g.strokeStyle=color;g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(0,offset+11);g.stroke();}
      g.fillStyle='rgba(17,21,31,.95)';g.strokeStyle=color;g.lineWidth=1.3;
      g.beginPath();g.roundRect(-w/2,offset-11,w,22,4);g.fill();g.stroke();
      if(direction){
        // Dedicated icon slot: no world-space shaft behind the label.
        g.save();g.translate(-w/2+15,offset);g.rotate(Math.atan2(direction.dy,direction.dx));
        g.strokeStyle=color;g.lineWidth=2.3;g.lineCap='round';g.lineJoin='round';
        g.beginPath();g.moveTo(-4,-5);g.lineTo(2,0);g.lineTo(-4,5);g.stroke();g.restore();
      }
      g.fillStyle=color;g.fillText(label,iconSpace/2,offset);g.restore();
    }
    g.save();
    // A compact directional chevron occupies its own slot beside the entry name.
    // No long arrow or path is drawn across other map elements.
    for(const a of arrivals){
      if(!visible(a))continue;
      const color='#8ddcff';
      const side={front:'正门',south:'南侧洞口',east:'东侧洞口'}[a.side]||'';
      const label=text((a.concentrated?'主力来袭：':'来袭：')+side);
      tag(a.x+a.dx*28/z,a.y+a.dy*28/z,label,color,a);    }
    function corners(m,color,rx,ry){
      const tick=9/z;
      g.strokeStyle=color;g.lineWidth=2/z;g.setLineDash(m.pending?[5/z,4/z]:[]);g.beginPath();
      for(const sx of [-1,1])for(const sy of [-1,1]){
        g.moveTo(m.x+sx*(rx-tick),m.y+sy*ry);g.lineTo(m.x+sx*rx,m.y+sy*ry);g.lineTo(m.x+sx*rx,m.y+sy*(ry-tick));
      }g.stroke();g.setLineDash([]);
    }
    const labelFor=m=>text(labels[m.kind]||'攻击目标')+(m.pending?' · '+text('尚未上报'):'');
    for(const m of objectives){
      const loot=['treasure','machine','vault_gold','vault_search'].includes(m.kind),color=loot?'#ffda79':'#ff9c89';
      const {rx,ry}=extent(m);
      corners(m,color,rx,ry);
      tag(m.x,m.y-ry-17/z,labelFor(m),color);
    }
    const near=z>=DEFENDER_LABEL_MIN_ZOOM,color='#b7b9cc';
    for(const m of defenders){
      const {rx,ry}=extent(m);
      const frame=boxAround(m.x,m.y,rx,ry);
      const spaceFree=b=>!coversObjective(b)&&!used.some(a=>overlaps(a,b,2));
      if(near&&spaceFree(frame)){
        corners(m,color,rx,ry);
      }else if(spaceFree(boxAround(m.x,m.y,5/z,5/z))){
        // Grey sightings remain on the overview without competing for text space.
        g.strokeStyle=color;g.lineWidth=1.5/z;g.setLineDash(m.pending?[2/z,2/z]:[]);
        g.beginPath();g.arc(m.x,m.y,4/z,0,Math.PI*2);g.stroke();g.setLineDash([]);
      }
      if(near)tag(m.x,m.y-ry-17/z,labelFor(m),color,null,true);
    }
    g.restore();
    return used;
  }
  root.RaidTargetArt={draw};
})(window);