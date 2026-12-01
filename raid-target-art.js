(function(root){
  'use strict';
  const text=t=>(root.GameI18n?.text||((s)=>s))(t);
  const labels={owner:'搜寻：Aldren',defender:'发现：守卫魔偶',treasure:'抢夺：宝箱',vault_gold:'抢夺：财宝',vault_search:'搜寻：宝库',machine:'抢夺：摇奖机'};
  function draw(g,targets,arrivals,zoom,view){
    const used=[],z=Math.max(.08,zoom);
    const bounds=view?{l:view.x-view.w/2/z,r:view.x+view.w/2/z,t:view.y-view.h/2/z,b:view.y+view.h/2/z}:null;
    const visible=p=>!bounds||p.x>=bounds.l&&p.x<=bounds.r&&p.y>=bounds.t&&p.y<=bounds.b;
    function tag(x,y,label,color,direction=null){
      g.save();g.font='bold 12px Microsoft YaHei, sans-serif';
      g.textAlign='center';g.textBaseline='middle';
      const iconSpace=direction?22:0;
      const w=g.measureText(label).width+16+iconSpace;
      if(bounds){x=Math.max(bounds.l+(w/2+7)/z,Math.min(bounds.r-(w/2+7)/z,x));y=Math.max(bounds.t+14/z,Math.min(bounds.b-14/z,y));}
      g.translate(x,y);g.scale(1/z,1/z);
      let offset=0;
      for(const candidate of [0,-25,25,-50,50,-75,75,-100,100,-125,125]){
        const box={l:x*z-w/2,r:x*z+w/2,t:y*z+candidate-11,b:y*z+candidate+11};
        if(bounds&&(box.t<bounds.t*z+2||box.b>bounds.b*z-2))continue;
        if(!used.some(a=>box.l<a.r+4&&box.r>a.l-4&&box.t<a.b+3&&box.b>a.t-3)){offset=candidate;break;}
      }
      used.push({l:x*z-w/2,r:x*z+w/2,t:y*z+offset-11,b:y*z+offset+11});
      if(offset&&!direction){g.strokeStyle=color;g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(0,offset+11);g.stroke();}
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
    for(const m of targets){
      if(!visible(m))continue;
      const loot=['treasure','machine','vault_gold','vault_search'].includes(m.kind),color=loot?'#ffda79':m.kind==='defender'?'#b7b9cc':'#ff9c89';
      const rx=Math.max(m.rx,12/z),ry=Math.max(m.ry,14/z),tick=9/z;
      g.strokeStyle=color;g.lineWidth=2/z;g.setLineDash(m.pending?[5/z,4/z]:[]);g.beginPath();
      for(const sx of [-1,1])for(const sy of [-1,1]){
        g.moveTo(m.x+sx*(rx-tick),m.y+sy*ry);g.lineTo(m.x+sx*rx,m.y+sy*ry);g.lineTo(m.x+sx*rx,m.y+sy*(ry-tick));
      }g.stroke();g.setLineDash([]);
      tag(m.x,m.y-ry-17/z,text(labels[m.kind]||'攻击目标')+(m.pending?' · '+text('尚未上报'):''),color);
    }
    g.restore();
    return used;
  }
  root.RaidTargetArt={draw};
})(window);
