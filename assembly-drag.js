/* The tangible, inventory-backed 3-part workbench.  Preview only:
 * inventory is consumed solely by DungeonSim.assembleHomeMonster.
 */
(function(root){
"use strict";
const Sim=root.DungeonSim, Spr=root.DungeonSprites, Sfx=root.SoundFX||{};
const board=document.getElementById("assemblyToyCanvas");
const tray=document.getElementById("assemblyToyTray");
const hint=document.getElementById("assemblyToyHint");
const counter=document.getElementById("assemblyToyCount");
const clearBtn=document.getElementById("btnAssemblyToyClear");
const modal=document.getElementById("assemblyModal");
if(!board||!tray||!modal)return;
const ctx=board.getContext("2d");
const names={head:"头部",body:"躯干",leg:"腿部",wing:"翅膀"};
const defs={head:Sim.getHead,body:Sim.getBody,leg:Sim.getLeg,wing:Sim.getWing};
let state=null,drag=null,ghost=null,onChange=()=>{},paletteKey="",preview=null;
let parts={head:null,body:null,leg:null,wing:null},originals={},targetId="",bodyX=360,readyAt=0,notificationUntil=0;
let openStock=null;
const loose={},snaps={},boundsCache=new Map();
let lastFrame=0,magnetFlashAt=0;
const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
const iconScale=k=>k==="body"?.98:.9;
// Cache the real drawn sprite bounds, so differently shaped heads/legs rest
// on the platform rather than using a single invisible rectangular floor.
function partBounds(k,id){
  const key=k+":"+id;if(boundsCache.has(key))return boundsCache.get(key);
  const c=document.createElement("canvas");c.width=c.height=256;
  const g=c.getContext("2d",{willReadFrequently:true});Spr.drawPartIcon(g,k,id,128,128,iconScale(k),0);
  const a=g.getImageData(0,0,256,256).data;let l=256,r=0,t=256,b=0;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++)if(a[(y*256+x)*4+3]>40){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
  const v=l<=r?{cx:(l+r)/2-128,cy:(t+b)/2-128,hw:(r-l+1)/2,hh:(b-t+1)/2}:{cx:0,cy:0,hw:25,hh:25};
  boundsCache.set(key,v);return v;
}
// Fit visible artwork rather than the oversized transparent sprite canvas.
const inventoryIconCache=new Map();
function drawInventoryIcon(canvas,k,id){
  const key=k+":"+id;
  if(!inventoryIconCache.has(key)){
    const src=document.createElement("canvas");src.width=src.height=256;
    Spr.drawPartIcon(src.getContext("2d"),k,id,128,128,iconScale(k),0);
    const b=partBounds(k,id),w=b.hw*2,h=b.hh*2;
    const out=document.createElement("canvas");out.width=out.height=144;
    const scale=Math.min(126/w,126/h);
    out.getContext("2d").drawImage(src,128+b.cx-b.hw+.5,128+b.cy-b.hh+.5,w,h,72-w*scale/2,72-h*scale/2,w*scale,h*scale);
    inventoryIconCache.set(key,out);
  }
  canvas.width=canvas.height=144;
  canvas.getContext("2d").drawImage(inventoryIconCache.get(key),0,0);
}
function clearMotion(){for(const k of Object.keys(names)){delete loose[k];delete snaps[k];}lastFrame=0;magnetFlashAt=0;}
function setLoose(k,point,velocity=0){
  const v=parts[k];if(!v)return;
  const b=partBounds(k,v.id),x=limit(point.x,45,W-45);
  const sign=x<bodyX?-1:1;
  loose[k]={uid:v.uid,x,y:limit(point.y,45,310),vx:limit(velocity,-145,145),vy:0,angle:0,omega:sign*(k==="head"?2.8:1.4),
    tilt:sign*(k==="head"?1.15:v.id==="wheel"?1.25:k==="wing"?.6:.42),hits:0,rest:false,b};
  delete snaps[k];
}
function looseFloor(v){return Math.abs(v.x-bodyX)<110?275:309;}
function support(v){return Math.abs(Math.sin(v.angle))*v.b.hw+Math.abs(Math.cos(v.angle))*v.b.hh;}
function stepLoose(dt){
  if(parts.body)return;
  for(const [k,v] of Object.entries(loose)){
    if(!parts[k]||parts[k].uid!==v.uid){delete loose[k];continue;}
    if(v.rest||(drag?.source==="stage"&&drag.kind===k))continue;
    v.vy+=760*dt;v.x=limit(v.x+v.vx*dt,40,W-40);v.y+=v.vy*dt;
    v.angle+=v.omega*dt;
    const floor=looseFloor(v),bottom=v.y+support(v);
    if(bottom>=floor){
      v.y=floor-support(v);
      if(v.vy>0){if(v.vy>35&&v.hits<3){v.vy*=-.30;v.hits++;v.omega*=.63;}
        else{v.vy=0;v.angle+=(v.tilt-v.angle)*Math.min(1,dt*9);v.omega*=Math.exp(-dt*12);}}
      v.vx*=Math.exp(-dt*8);
      if(Math.abs(v.vy)<5&&Math.abs(v.vx)<3&&Math.abs(v.angle-v.tilt)<.025){v.angle=v.tilt;v.y=floor-support(v);v.rest=true;}
    }
    v.angle=limit(v.angle,-1.55,1.55);
  }
  // Loose pieces cannot settle in exactly the same place. Push overlapping
  // floor pieces apart, keeping their visual weight and small bounce.
  const all=Object.values(loose);
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
    const a=all[i],b=all[j],dx=b.x-a.x,dy=b.y-a.y,reach=Math.min(65,(a.b.hw+b.b.hw)*.62);
    if(Math.abs(dy)>Math.min(38,(a.b.hh+b.b.hh)*.7)||Math.abs(dx)>=reach)continue;
    const shift=(reach-Math.abs(dx))/2,sign=dx<0?-1:1;
    a.x=limit(a.x-sign*shift,40,W-40);b.x=limit(b.x+sign*shift,40,W-40);
    a.rest=b.rest=false;
  }
}
function visualPose(k){
  const a=locations()[k],v=loose[k],snap=snaps[k];
  if(!parts.body&&v)return {x:v.x,y:v.y,angle:v.angle,loose:true};
  if(snap){
    const u=limit((now()-snap.at)/480,0,1),e=1-Math.pow(1-u,3);
    if(u>=1){delete snaps[k];return {...a,angle:0};}
    return {x:snap.x+(a.x-snap.x)*e,y:snap.y+(a.y-snap.y)*e-Math.sin(u*Math.PI)*17,angle:snap.angle*(1-e),centerMix:snap.centered?1-e:0};
  }
  return {...a,angle:0};
}
function detachBody(){
  const pose=Object.fromEntries(Object.keys(names).filter(k=>k!=="body"&&parts[k]).map(k=>[k,visualPose(k)]));
  parts.body=null;
  for(const [k,v] of Object.entries(pose))setLoose(k,v);
}
function absorbLoose(){
  for(const [k,v] of Object.entries(loose)){
    if(parts[k])snaps[k]={x:v.x,y:v.y,angle:v.angle,at:now(),centered:true};
    delete loose[k];
  }
  magnetFlashAt=now();
}
const stockPages={head:0,body:0,leg:0,wing:0},pageSize=8;
const tileStacks=new WeakMap();
const W=720,H=340,magnetRadius=116;
const now=()=>performance.now();
const ready=()=>Boolean(parts.body&&parts.head&&parts.leg);
const count=()=>["body","head","leg"].filter(k=>parts[k]).length;
function escape(s){return String(s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function announce(s,bad=false,persist=false){
  hint.textContent=s;hint.classList.toggle("toy-error",bad);
  if(bad)Sfx.error?.();
  notificationUntil=persist?Infinity:now()+(bad?2400:1400);
}
function defaultHint(){
  if(targetId)return "点击零件或拖入替换，拖出拆下；确认后生效。";
  if(!parts.body)return "点击零件即可试装，也可拖进工作台；放入躯干后自动吸附。";
  if(!ready())return "点击零件或拖进工作台，自动装到对应部位；拖出拆下。";
  return "点击或拖入替换 · 拖出拆下";
}
function selection(){return Object.fromEntries(Object.keys(names).map(k=>[k,parts[k]&&{...parts[k]}]));}
function dirty(){return Object.keys(names).some(k=>(parts[k]?.uid||null)!==(originals[k]?.uid||null));}
function setTarget(m){
  finishDrag();targetId=m?.id||"";originals={};
  for(const k of Object.keys(names)){
    const id=m?.[k+"Id"],hp=m?.[k+"Hp"];
    if(id&&hp>0){
      const maxHp=defs[k](id).hp,hostMax=m["max"+k[0].toUpperCase()+k.slice(1)+"Hp"]||maxHp;
      originals[k]={uid:m.partUids[k],id,hp:Math.max(0,Math.min(maxHp,hp-Math.max(0,hostMax-maxHp))),maxHp,mounted:true};
    }
  }
  parts=Object.fromEntries(Object.keys(names).map(k=>[k,originals[k]?{...originals[k]}:null]));
  bodyX=360;clearMotion();paletteKey="";openStock=null;for(const k of Object.keys(stockPages))stockPages[k]=0;renderTray();changed();
}
function changed(){
  preview=null;readyAt=ready()?now():0;
  counter.textContent=count()+"/3 组件";
  clearBtn.disabled=!Object.values(parts).some(Boolean);
  announce(defaultHint(),false,true);
  updateUsed();
  onChange(selection());
}
function locations(){
  const lifting=parts.leg?1:0;
  return {
    body:{x:bodyX,y:lifting?208:267},
    head:{x:bodyX,y:lifting?131:193},
    leg:{x:bodyX,y:274},wing:{x:bodyX+85,y:196}
  };
}
function contained(p){return p.x>=0&&p.y>=0&&p.x<W&&p.y<H;}
function pos(clientX,clientY){
  const rect=board.getBoundingClientRect();
  return {x:(clientX-rect.left)*W/rect.width,y:(clientY-rect.top)*H/rect.height};
}
function trayDropPoint(clientX,clientY){
  const p=pos(clientX,clientY),rect=board.parentElement.getBoundingClientRect();
  // The visible stage includes margins around a fitted canvas on wide screens.
  if(clientX>=rect.left&&clientX<rect.right&&clientY>=rect.top&&clientY<rect.bottom)
    return {x:limit(p.x,0,W-1),y:limit(p.y,0,H-1)};
  return p;
}
function stock(kind){const list=state?Sim.listHomePartInstances(state,kind).filter(p=>p.hp>0):[];if(originals[kind])list.unshift(originals[kind]);return list;}
function getPiece(kind,uid){return stock(kind).find(p=>p.uid===uid)||null;}
// Only identical functional states share a card. Used parts affect the
// assembly shield bonus; an original mounted part must remain recoverable.
function rarity(def){
  return def?.rareGoldenDragon?3:def?.jackpot?2:0;
}
function stackParts(kind,pieces){
  const groups=new Map();
  for(const p of pieces){
    const key=JSON.stringify([p.id,p.hp,p.maxHp,!!p.used,!!p.mounted]);
    if(!groups.has(key))groups.set(key,{piece:p,items:[],def:defs[kind](p.id)});
    groups.get(key).items.push(p);
  }
  return [...groups.values()].sort((a,b)=>
    rarity(b.def)-rarity(a.def)||
    (b.def?.hp||0)-(a.def?.hp||0)||
    (b.def?.atk||0)-(a.def?.atk||0)||
    (b.def?.support||0)-(a.def?.support||0)||
    (b.def?.spd||0)-(a.def?.spd||0)||
    a.piece.id.localeCompare(b.piece.id)||
    b.piece.hp-a.piece.hp||
    Number(!!a.piece.used)-Number(!!b.piece.used)||
    Number(!!a.piece.mounted)-Number(!!b.piece.mounted)
  );
}
function renderTray(){
  if(!state)return;
  const list=["head","body","leg","wing"];
  const stockMap=Object.fromEntries(list.map(k=>[k,stock(k)]));
  const signature=JSON.stringify(list.map(k=>[k,stockMap[k].map(p=>[p.uid,p.id,p.hp,p.maxHp,!!p.used,!!p.mounted])]));
  if(signature===paletteKey)return;
  paletteKey=signature;tray.replaceChildren();
  for(const k of list){
    const col=document.createElement("section");col.className="toy-part-group";col.dataset.kind=k;
    const title=document.createElement("button");title.type="button";title.className="toy-group-toggle";
    title.id="toyStockToggle-"+k;title.setAttribute("aria-controls","toyStock-"+k);
    title.innerHTML='<strong>'+names[k]+'</strong><span>'+stockMap[k].length+' 件 <span class="toy-stock-arrow">⌄</span></span>';
    const seal=document.createElement("canvas");seal.className="toy-category-seal";seal.width=48;seal.height=48;seal.setAttribute("aria-hidden","true");root.WorkbenchArt.drawSocket(seal.getContext("2d"),k,48);title.prepend(seal);
    title.addEventListener("click",()=>{openStock=openStock===k?null:k;updateStockView();});col.append(title);
    const page=document.createElement("div");page.className="toy-stock-page";page.id="toyStock-"+k;
    page.setAttribute("role","region");page.setAttribute("aria-labelledby",title.id);
    const shelf=document.createElement("div");shelf.className="toy-shelf";
    if(!stockMap[k].length){const empty=document.createElement("span");empty.className="toy-empty";empty.textContent="暂无可用零件，去摇奖机获取";shelf.append(empty);}
    for(const [index,stack] of stackParts(k,stockMap[k]).entries()){
      const p=stack.piece,el=document.createElement("button");el.dataset.index=index;
      el.type="button";el.className="toy-part";el.dataset.kind=k;el.dataset.uid=p.uid;
      el.dataset.partId=p.id;el.dataset.rarity=String(rarity(stack.def));el.dataset.stackCount=String(stack.items.length);
      tileStacks.set(el,stack);
      el.title=(stack.def?.name||p.id)+"；点击试装，或拖进工作台自动吸附（耐久 "+p.hp+"/"+p.maxHp+"）"+(p.mounted?" · 原装件":p.used?" · 旧件":"");
      const pic=document.createElement("canvas");drawInventoryIcon(pic,k,p.id);
      const lbl=document.createElement("span");lbl.className="toy-part-name";
      lbl.textContent=stack.def?.name||p.id;
      const hp=document.createElement("small");hp.textContent="耐久 "+p.hp+"/"+p.maxHp+(p.mounted?" · 原装":p.used?" · 旧件":"");
      const note=document.createElement("span");note.className="toy-part-note";note.textContent=Sim.getPartPlayerNote(k,p.id);
      const amount=document.createElement("span");amount.className="toy-stack-count";amount.textContent=p.mounted?"原装":"×"+stack.items.length;
      el.append(pic,lbl,hp,note,amount);shelf.append(el);
    }
    const pager=document.createElement("div");pager.className="toy-stock-pager";
    const prev=document.createElement("button"),next=document.createElement("button"),label=document.createElement("span");
    prev.type=next.type="button";prev.textContent="‹ 上一页";next.textContent="下一页 ›";
    prev.setAttribute("aria-label",names[k]+"库存上一页");next.setAttribute("aria-label",names[k]+"库存下一页");
    prev.addEventListener("click",()=>{stockPages[k]--;updateStockView();});
    next.addEventListener("click",()=>{stockPages[k]++;updateStockView();});
    pager.append(prev,label,next);page.append(shelf,pager);col.append(page);tray.append(col);
  }
  updateStockView();updateUsed();
}
function updateStockView(){
  for(const group of tray.querySelectorAll(".toy-part-group")){
    const k=group.dataset.kind,tiles=[...group.querySelectorAll(".toy-part")],pages=Math.max(1,Math.ceil(tiles.length/pageSize));
    stockPages[k]=Math.max(0,Math.min(pages-1,stockPages[k]));
    group.querySelector(".toy-group-toggle").setAttribute("aria-expanded",String(openStock===k));
    group.querySelector(".toy-stock-page").hidden=openStock!==k;
    tiles.forEach((tile,i)=>{tile.hidden=Math.floor(i/pageSize)!==stockPages[k];});
    const pager=group.querySelector(".toy-stock-pager"),buttons=pager.querySelectorAll("button");
    buttons[0].disabled=stockPages[k]===0;buttons[1].disabled=stockPages[k]===pages-1;
    pager.querySelector("span").textContent=(stockPages[k]+1)+" / "+pages+" 页";
  }
  tray.classList.toggle("stock-open",Boolean(openStock));
}
function updateUsed(){
  for(const el of tray.querySelectorAll(".toy-part")){
    const k=el.dataset.kind;
    const stack=tileStacks.get(el);
    const selected=stack?.items.find(p=>p.uid===parts[k]?.uid);
    const mounted=Boolean(selected);
    // Selecting a stack reserves exactly one real instance; the simulation
    // still owns inventory consumption. Reopening that card selects the
    // same piece so it cannot be duplicated or silently swapped.
    if(stack){
      el.dataset.uid=(selected||stack.piece).uid;
      const left=stack.items.length-(mounted?1:0);
      el.dataset.availableCount=String(left);
      el.querySelector(".toy-stack-count").textContent=stack.piece.mounted?"原装":"×"+left;
      el.setAttribute("aria-label",(stack.def?.name||stack.piece.id)+"，"+(stack.piece.mounted?"原装件":"可用 "+left+" 件")+(mounted?"，已试装一件":""));
    }
    el.classList.toggle("toy-mounted",mounted);
    el.setAttribute("aria-pressed",String(mounted));
  }
  const mountedHost=document.getElementById("assemblyMountedParts");
  if(mountedHost){
    const signature=Object.keys(names).map(k=>parts[k]?.uid||"").join("|");
    if(mountedHost.dataset.selection!==signature){
      mountedHost.dataset.selection=signature;mountedHost.replaceChildren();
      for(const k of Object.keys(names)){
        const row=document.createElement("div"),label=document.createElement("span"),value=document.createElement("strong");
        row.dataset.kind=k;
        label.textContent=names[k];value.textContent=parts[k]?defs[k](parts[k].id)?.name||parts[k].id:"未放入";
        const icon=document.createElement("canvas");icon.width=96;icon.height=96;icon.className="mounted-part-icon";icon.setAttribute("aria-hidden","true");
        if(parts[k])Spr.drawPartIcon(icon.getContext("2d"),k,parts[k].id,48,55,.62,0);else root.WorkbenchArt.drawSocket(icon.getContext("2d"),k,96);
        const info=document.createElement("div");info.className="mounted-part-copy";info.append(label,value);
        if(parts[k]){
          const piece=getPiece(k,parts[k].uid),health=document.createElement("small");health.className="mounted-part-health";
          health.textContent=piece?"耐久 "+piece.hp+" / "+piece.maxHp:"已放入";
          if(piece){const meter=document.createElement("span");meter.className="mounted-hp-track";const bar=document.createElement("i");bar.style.width=Math.min(100,piece.hp/piece.maxHp*100)+"%";meter.append(bar);info.append(meter);}
          info.append(health);
        }
        const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.title="拆下"+names[k];
        remove.disabled=!parts[k]||(k==="body"&&Boolean(targetId));
        remove.addEventListener("click",()=>{if(k==="body")detachBody();else {parts[k]=null;delete loose[k];delete snaps[k];}changed();});
        row.className=parts[k]?"is-mounted":"";row.append(icon,info,remove);mountedHost.append(row);
      }
    }
  }
}
function sync(s){
  if(!s)return;
  state=s;
  for(const k of Object.keys(parts)){
    if(parts[k]&&!getPiece(k,parts[k].uid)){if(k==="body")detachBody();else parts[k]=null;delete loose[k];delete snaps[k];}
  }

  counter.textContent=count()+"/3 组件";clearBtn.disabled=!Object.values(parts).some(Boolean);
  renderTray();updateUsed();
  if(ready()&&!readyAt)readyAt=now();
  if(!ready())readyAt=0;
  if(!drag&&now()>notificationUntil)announce(defaultHint(),false,true);
}
function makeGhost(k,id){
  ghost=document.createElement("div");ghost.className="toy-drag-ghost";
  const c=document.createElement("canvas");c.width=124;c.height=124;
  Spr.drawPartIcon(c.getContext("2d"),k,id,62,72,.8,0);
  ghost.append(c);document.body.append(ghost);
}
function moveGhost(x,y){
  if(ghost)ghost.style.transform="translate3d("+(x-62)+"px,"+(y-62)+"px,0)";
}
function begin(k,p,source,e){
  if(drag||!state||!p||state.phase!=="prep")return;
  if(e.button!==undefined&&e.button!==0)return;
  drag={kind:k,piece:{uid:p.uid,id:p.id},source,screenX:e.clientX,screenY:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,
    point:pos(e.clientX,e.clientY),start:now(),lastMove:now(),vx:0};
  makeGhost(k,p.id);moveGhost(e.clientX,e.clientY);
  Sfx.select?.();
  document.body.classList.add("toy-dragging");
  e.preventDefault();
  if(e.currentTarget?.setPointerCapture)try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
}
function finishDrag(){
  if(ghost){ghost.remove();ghost=null;}
  document.body.classList.remove("toy-dragging");drag=null;
}
function drop(p){
  const k=drag.kind,piece=drag.piece,wasStage=drag.source==="stage",old=parts[k];
  if(wasStage&&(!contained(p)||(parts.body&&k!=="body"&&Math.hypot(p.x-locations()[k].x,p.y-locations()[k].y)>magnetRadius))){
    if(k==="body"&&targetId){announce("躯干必须用另一件躯干替换。",true);return;}
    if(k==="body"){detachBody();}
    else {parts[k]=null;delete loose[k];delete snaps[k];}
    changed();Sfx.salvage?.();announce(k==="body"?"躯干已取回，其他零件留在台上。":names[k]+"已经取回零件盘。",false);return;
  }
  if(!contained(p)){
    announce("把零件拖进工作台范围，松开后才能放下。",true);return;
  }
  if(old?.uid===piece.uid&&!wasStage){
    announce("这件"+names[k]+"已经在工作台上。",true);
    return;
  }
  if(k==="wing"&&parts.body&&Sim.hasBuiltInWings(parts.body.id)){announce("龙躯自带翅膀，不能加装外接翼。",true);return;}
  if(k==="body"){
    bodyX=Math.max(150,Math.min(570,p.x));
  }else if(wasStage&&parts.body&&Math.hypot(p.x-locations()[k].x,p.y-locations()[k].y)>magnetRadius){
    announce("再靠近一点"+names[k]+"的发光接口，就能吸附上去。",true);return;
  }
  if(!getPiece(k,piece.uid)){
    announce("这件零件已经不在库存里，不能装上。",true);return;
  }
  const hadBody=Boolean(parts.body);
  parts[k]={...piece,pop:1.0};
  if(k==="body"&&Sim.hasBuiltInWings(piece.id)){parts.wing=null;delete loose.wing;delete snaps.wing;}
  if(k==="body"){if(!hadBody)absorbLoose();}
  else if(!parts.body)setLoose(k,p,drag.vx||0);
  else {delete loose[k];snaps[k]={x:p.x,y:p.y,angle:0,at:now()};magnetFlashAt=now();}
  openStock=null;updateStockView();
  changed();Sfx.deploy?.();
}
function pointerMove(e){
  if(!drag)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>=5){
    drag.moved=true;
    if(drag.source==="tray"){openStock=null;updateStockView();}
  }
  drag.screenX=e.clientX;drag.screenY=e.clientY;
  const point=pos(e.clientX,e.clientY),t=now();
  drag.vx=limit((point.x-drag.point.x)/Math.max(.016,(t-drag.lastMove)/1000),-145,145);
  drag.lastMove=t;drag.point=point;
  moveGhost(e.clientX,e.clientY);
  if(ghost)ghost.style.opacity="0.94";
  const hoverPoint=drag.source==='tray'?trayDropPoint(e.clientX,e.clientY):drag.point;
  if(contained(hoverPoint)&&drag.kind!=="body"&&parts.body){
    const a=locations()[drag.kind];
    const d=Math.hypot(drag.point.x-a.x,drag.point.y-a.y);
    if(d<magnetRadius||drag.source==="tray"){if(ghost&&!parts[drag.kind])ghost.style.opacity="0.24";announce("✨ 磁力吸附 · 松手装上"+names[drag.kind],false);notificationUntil=now()+240;}
  }
  e.preventDefault();
}
function pointerUp(e){
  if(!drag)return;
  if(drag.source==="tray"&&!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<5){
    // A normal card click is the keyboard-equivalent quick-fit action.
    // Keep the same UID and validation path as dragging into the stage.
    drop(drag.kind==="body"?{x:bodyX,y:267}:locations()[drag.kind]);
    finishDrag();e.preventDefault();return;
  }
  const p=drag.source==='tray'?trayDropPoint(e.clientX,e.clientY):pos(e.clientX,e.clientY);
  drop(p);finishDrag();e.preventDefault();
}
document.addEventListener("pointerdown",e=>{
  if(e.button!==0||!openStock||drag||!modal.classList.contains("open")||tray.contains(e.target))return;
  openStock=null;updateStockView();
},true);
tray.addEventListener("pointerdown",e=>{
  const tile=e.target.closest(".toy-part");if(!tile||!tray.contains(tile))return;
  const k=tile.dataset.kind,p=getPiece(k,tile.dataset.uid);
  begin(k,p,"tray",e);
});
tray.addEventListener("keydown",e=>{
  if(!["Enter"," "].includes(e.key))return;
  const tile=e.target.closest(".toy-part");if(!tile||drag||state?.phase!=="prep")return;
  const k=tile.dataset.kind,p=getPiece(k,tile.dataset.uid);if(!p)return;
  e.preventDefault();drag={kind:k,piece:{uid:p.uid,id:p.id},source:"tray"};
  drop(k==="body"?{x:bodyX,y:267}:locations()[k]);finishDrag();
});
board.addEventListener("pointerdown",e=>{
  if(drag||!state)return;
  const p=pos(e.clientX,e.clientY),anchors=Object.fromEntries(Object.keys(names).map(k=>[k,visualPose(k)]));
  const order=["head","body","leg","wing"];
  const k=order.find(k=>parts[k]&&Math.hypot(p.x-anchors[k].x,p.y-anchors[k].y)<42);
  if(k)begin(k,parts[k],"stage",e);
});
root.addEventListener("pointermove",pointerMove,{passive:false});
root.addEventListener("pointerup",pointerUp,{passive:false});
root.addEventListener("pointercancel",()=>{if(drag){finishDrag();announce("已取消拖动，零件留在原处。",false);}});
clearBtn.addEventListener("click",()=>reset());
function reset(){
  if(targetId){setTarget(state.monsters.find(m=>m.id===targetId));return;}
  parts={head:null,body:null,leg:null,wing:null};bodyX=360;clearMotion();finishDrag();changed();
}
function prepareBuild(s){
  if(!ready()){announce("先用鼠标拖齐躯干、头和腿，才能真正组装。",true);return false;}
  for(const k of ["body","head","leg"]){
    if(!getPiece(k,parts[k].uid)){announce(names[k]+"已经不在库存里，请重新拼装。",true);sync(s);return false;}
  }
  s.benchPartUids=s.benchPartUids||{};
  for(const k of ["body","head","leg"]){
    s.bench[k==="leg"?"legId":k+"Id"]=parts[k].id;
    s.benchPartUids[k]=parts[k].uid;
  }
  return true;
}
function draw(time){
  if(!modal.classList.contains("open"))return;
  const t=time||0, p=locations(),frame=now();
  const dt=lastFrame?Math.min(.05,(frame-lastFrame)/1000):.016;lastFrame=frame;
  stepLoose(dt);
  ctx.clearRect(0,0,W,H);
  root.WorkbenchArt.drawBackdrop(ctx,bodyX,Boolean(parts.body)||count()>0,ready(),t);
  ctx.textAlign="left";ctx.font="12px sans-serif";
  const readyNow=ready(),elapsed=readyNow?(now()-readyAt)/1000:0;
  const fullyJoined=readyNow&&elapsed>.50;
  if(parts.body&&!fullyJoined){
    for(const k of ["head","leg"]){
      if(parts[k])continue;
      ctx.save();ctx.translate(p[k].x,p[k].y);
      const glow=.45+.2*Math.sin(t*4);
      ctx.strokeStyle=k==="head"?"rgba(245,155,139,"+glow+")":"rgba(207,170,242,"+glow+")";
      ctx.lineWidth=2.8;ctx.setLineDash([5,5]);
      ctx.beginPath();ctx.arc(0,0,k==="head"?31:38,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      ctx.font="12px sans-serif";ctx.textAlign="center";ctx.fillStyle="#f0dfec";
      ctx.fillText((globalThis.GameI18n?.text || (text=>text))(k==="head"?"装头":"装腿"),0,5);ctx.restore();
    }
  }
  if(!fullyJoined){
    const order=["wing","leg","body","head"];
    for(const k of order){
      const v=parts[k];if(!v||(drag?.source==="stage"&&drag.kind===k))continue;
      const a=visualPose(k);let bounce=0,scale=1;
      const falling=!parts.body?loose[k]:null;
      if(falling){
        const floor=looseFloor(falling),height=Math.max(0,floor-falling.y-support(falling));
        ctx.save();ctx.globalAlpha=.32/(1+height/70);ctx.fillStyle="#100e17";
        ctx.beginPath();ctx.ellipse(falling.x,floor,Math.max(12,falling.b.hw*.9),5,0,0,Math.PI*2);ctx.fill();ctx.restore();
      }
      if(v.pop>0&&!falling&&!snaps[k]){
        bounce=Math.sin((1-v.pop)*Math.PI*3)*v.pop*19;
        scale=1+Math.sin((1-v.pop)*Math.PI)*v.pop*.16;
        v.pop=Math.max(0,v.pop-.075);
      }
      ctx.save();ctx.translate(a.x,a.y+bounce);ctx.rotate(a.angle||0);
      const b=falling?falling.b:snaps[k]?partBounds(k,v.id):null;
      const mix=falling?1:(a.centerMix||0);
      Spr.drawPartIcon(ctx,k,v.id,b?-b.cx*mix:0,b?-b.cy*mix:0,iconScale(k)*scale,t);
      ctx.restore();
      if(snaps[k]){
        ctx.save();ctx.strokeStyle="rgba(229,185,255,.48)";ctx.lineWidth=1.7;ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(p[k].x,p[k].y);ctx.stroke();ctx.restore();
      }
    }
  }
  const flash=1-(frame-magnetFlashAt)/550;
  if(magnetFlashAt&&flash>0&&parts.body){
    ctx.save();ctx.globalAlpha=flash*.6;ctx.strokeStyle="#e8c3ff";ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(bodyX,275,100*(1-flash)+20,12*(1-flash)+4,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  if(fullyJoined){
    if(!preview||preview.bodyId!==parts.body.id||preview.headId!==parts.head.id||preview.legId!==parts.leg.id){
      preview=Sim.createMonster(parts.head.id,parts.body.id,parts.leg.id,bodyX,281,"toy-mock",state.map);
      preview.facing=1;
    }
    preview.wingId=parts.wing?.id||null;preview.wingHp=parts.wing?Sim.getWing(parts.wing.id).hp:0;preview.maxWingHp=preview.wingHp;
    const walk=Math.min(1,(elapsed-.38)/.65);
    const wander=Math.sin(Math.max(0,elapsed-1)*1.5)*24*walk;
    preview.facing=Math.cos(Math.max(0,elapsed-1)*1.5)<0?-1:1;
    preview.x=bodyX+wander;
    const pulse=Math.max(0,1-(elapsed-.38)/.6);
    ctx.save();
    if(pulse>0){ctx.globalAlpha=.95;ctx.strokeStyle="rgba(224,180,253,"+pulse+")";ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(preview.x,220,45+45*(1-pulse),0,2*Math.PI);ctx.stroke();}
    Spr.drawModularMonster(ctx,preview.x,282,.96,preview,t,"balanced",
      {time:t,locomotion:{speed:walk*55,travel:Math.max(0,elapsed-1)*42,dirX:preview.facing}});
    ctx.restore();
  }
  if(drag){
    const a=parts.body&&drag.kind!=="body"?p[drag.kind]:null;
    const d=a?Math.hypot(drag.point.x-a.x,drag.point.y-a.y):Infinity;
    const near=a&&d<magnetRadius&&!parts[drag.kind];
    if(near){
      ctx.save();ctx.strokeStyle="rgba(224,180,253,.74)";ctx.lineWidth=3;
      ctx.setLineDash([6,7]);ctx.beginPath();ctx.moveTo(drag.point.x,drag.point.y);ctx.lineTo(a.x,a.y);ctx.stroke();ctx.setLineDash([]);
      ctx.beginPath();ctx.arc(a.x,a.y,34+Math.sin(t*10)*3,0,2*Math.PI);ctx.stroke();
      Spr.drawPartIcon(ctx,drag.kind,drag.piece.id,
        drag.point.x*.24+a.x*.76,drag.point.y*.24+a.y*.76,.91,t);
      ctx.restore();
    }
  }
}
root.GolemAssemblyDrag={init(callback){onChange=typeof callback==="function"?callback:()=>{};},sync,draw,reset,selection,ready,prepareBuild,announce,setTarget,dirty,target:()=>targetId,stagePose:k=>parts[k]?{...visualPose(k),rest:!!loose[k]?.rest}:null};
})(typeof window!=="undefined"?window:globalThis);
