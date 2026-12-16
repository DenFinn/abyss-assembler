/* Full-screen assembly and refit share one inventory-backed staging surface. */
(function(root){
"use strict";
const Sim=root.DungeonSim,Spr=root.DungeonSprites,Drag=root.GolemAssemblyDrag,Preview=root.GolemAssemblyPreview;
const $=id=>document.getElementById(id);
const kinds=["head","body","leg","wing"],names={head:"头部",body:"躯干",leg:"腿部",wing:"翅膀"};
const defFor=(kind,id)=>(kind==="head"?Sim.getHead:kind==="body"?Sim.getBody:kind==="leg"?Sim.getLeg:Sim.getWing)(id);
root.GolemWorkbench={create({getState,notify,saved,getTime}){
  const modal=$("assemblyModal");let rolePage=0,partPage=0,catalogGroup=0,lastPreview="",busy=false;
  let catalog=[],catalogSignature="";
  const saleSelected=new Set();let saleRows=[],saleSignature="",saleKind="all",saleConfirmKey=null;
  const state=()=>getState();
  // Step-by-step golden bouncing arrow guide (Body -> Head -> Legs -> Assemble)
  // Only shown when tutorials are enabled, first assembly isn't done, and player actually has Body+Head+Legs available.
  const guideArrow=document.createElement("div");
  guideArrow.id="assemblyGuideArrow";
  guideArrow.className="wb-guide-arrow";
  guideArrow.setAttribute("aria-hidden","true");
  guideArrow.hidden=true;
  guideArrow.innerHTML='<svg viewBox="0 0 36 32" width="36" height="32"><path d="M18 30 3 13h9V3h12v10h9Z" fill="#ffd66b" stroke="#2b1a10" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  let guidePulseTarget=null;
  function clearGuideArrow(){
    guideArrow.hidden=true;
    if(guidePulseTarget){guidePulseTarget.classList.remove("wb-guide-pulse");guidePulseTarget=null;}
  }
  function syncGuideArrow(){
    const card=modal?.querySelector(".assembly-card")||modal?.firstElementChild;
    if(card&&guideArrow.parentElement!==card)card.append(guideArrow);
    const s=state();
    const buildPanel=document.querySelector('[data-assembly-panel="build"]');
    if(!modal.classList.contains("open")||!s||!card||buildPanel?.hidden||s.phase!=="prep"||s.homeWorkshopLessonDone||Drag.target()||root.AbyssTutorialsDisabled?.()){
      clearGuideArrow();return;
    }
    const selected=Drag.selection(),inv=s.inventory||{};
    const hasBody=Boolean(selected.body)||(inv.bodies?.length||0)>0;
    const hasHead=Boolean(selected.head)||(inv.heads?.length||0)>0;
    const hasLeg=Boolean(selected.leg)||(inv.legs?.length||0)>0;
    // Never trap the player in an uncompletable tutorial if they don't have all 3 required part types yet.
    if(!hasBody||!hasHead||!hasLeg){clearGuideArrow();return;}
    const pickDrawerOrPart=kind=>{
      const toggle=$("toyStockToggle-"+kind);
      if(toggle?.getAttribute("aria-expanded")==="true"){
        const firstPart=document.querySelector('#assemblyToyTray .toy-part[data-kind="'+kind+'"]:not([hidden])');
        if(firstPart)return firstPart;
      }
      return toggle;
    };
    let target=null;
    if(!selected.body)target=pickDrawerOrPart("body");
    else if(!selected.head)target=pickDrawerOrPart("head");
    else if(!selected.leg)target=pickDrawerOrPart("leg");
    else if(Drag.ready()&&!$("btnAssemblyBuild").disabled)target=$("btnAssemblyBuild");
    if(!target){clearGuideArrow();return;}
    if(guidePulseTarget&&guidePulseTarget!==target)guidePulseTarget.classList.remove("wb-guide-pulse");
    guidePulseTarget=target;
    target.classList.add("wb-guide-pulse");
    const cr=card.getBoundingClientRect(),tr=target.getBoundingClientRect();
    if(!cr.width||!tr.width){clearGuideArrow();return;}
    guideArrow.hidden=false;
    guideArrow.style.left=Math.round(tr.left-cr.left+tr.width*0.5)+"px";
    guideArrow.style.top=Math.round(tr.top-cr.top-8)+"px";
  }
  function stepSelect(id,delta){
    const select=$(id),options=[...select.options].filter(o=>!o.disabled),i=options.findIndex(o=>o.value===select.value);
    const next=options[i+delta];if(next){select.value=next.value;select.dispatchEvent(new Event("change"));}
  }
  function selectArrows(id,prev,next){
    const select=$(id),options=[...select.options].filter(o=>!o.disabled),i=options.findIndex(o=>o.value===select.value);
    $(prev).disabled=i<=0;$(next).disabled=i<0||i>=options.length-1;
  }
  function page(name){
    document.querySelectorAll("[data-assembly-panel]").forEach(e=>e.hidden=e.dataset.assemblyPanel!==name);
    document.querySelectorAll("[data-assembly-page]").forEach(e=>e.setAttribute("aria-pressed",String(e.dataset.assemblyPage===name)));
    if(name==="catalog")renderCatalog();
    if(name==="sell")syncSell();else {saleConfirmKey=null;hideSaleConfirm();}
    requestAnimationFrame(syncGuideArrow);
  }
  function inspect(name){
    modal.dataset.inspector=name;document.querySelectorAll("[data-inspector-panel]").forEach(e=>e.hidden=e.dataset.inspectorPanel!==name);
    document.querySelectorAll("[data-inspector-page]").forEach(e=>e.setAttribute("aria-pressed",String(e.dataset.inspectorPage===name)));
    renderInfo();
  }
  function renderInfo(){
    const selected=Drag.selection(),complete=Drag.ready();
    // Build only shows the ground-load constraint; capabilities live in Actions/Parts.
    const body=selected.body?Sim.getBody(selected.body.id):null;
    const leg=selected.leg?Sim.getLeg(selected.leg.id):null;
    const load=body&&leg?{weight:body.weight,support:leg.support}:null;
    const compatibility=$("assemblyCompatibility"),checkKey=JSON.stringify(load);
    if(compatibility.dataset.content!==checkKey){
      compatibility.dataset.content=checkKey;compatibility.hidden=!load;compatibility.replaceChildren();
      if(load){
        const over=load.weight>load.support;
        const row=document.createElement("div");row.dataset.tone=over?"warn":"ok";
        row.textContent=(over?"超载 · ":"")+"重量"+load.weight+" / 承重"+load.support;
        const track=document.createElement("div"),fill=document.createElement("div");
        track.className="assembly-load-track";track.setAttribute("aria-hidden","true");
        fill.className="assembly-load-fill";fill.dataset.tone=over?"warn":"ok";
        fill.style.width=(load.support>0?Math.min(100,100*load.weight/load.support):100)+"%";
        track.append(fill);compatibility.append(row,track);
      }
    }
    const role=selected.body?Sim.getMonsterRoleInfo(selected.head?.id,selected.body.id,selected.leg?.id):null;
    const pages=role?[
      {title:role.label,text:"主要动作："+role.action},
      {title:"布防建议",text:role.suggestedPosition},
      {title:"风险",text:role.risks.join("；")}
    ]:[{title:"选择零件",text:"任意顺序放入零件，躯干会吸附头与腿。"}];
    rolePage=Math.min(rolePage,pages.length-1);
    const item=pages[rolePage],host=$("assemblyRolePreview"),signature=item.title+item.text;
    if(host.dataset.content!==signature){
      host.dataset.content=signature;host.replaceChildren();const title=document.createElement("strong"),text=document.createElement("p");
      title.textContent=item.title;text.textContent=item.text;host.append(title,text);
    }
    $("assemblyRolePage").textContent=(rolePage+1)+" / "+pages.length;
    $("assemblyRolePrev").disabled=rolePage===0;$("assemblyRoleNext").disabled=rolePage===pages.length-1;
    $("assemblyActionBox").style.display=complete?"":"none";document.querySelector(".assembly-preview-empty").hidden=complete;
    if(complete){
      const build={headId:selected.head.id,bodyId:selected.body.id,legId:selected.leg.id};
      const key=JSON.stringify(build)+"|"+(selected.wing?.id||"");
      const preferredWing=key!==lastPreview?(selected.wing?.id||""):null;
      if(key!==lastPreview)lastPreview=key;
      Preview.sync(build,getTime(),state(),preferredWing);
    }
    $("assemblyPartPage").textContent=names[kinds[partPage]];
    $("assemblyPartPrev").disabled=partPage===0;$("assemblyPartNext").disabled=partPage===kinds.length-1;
    // The preview module owns these authoritative capability/resistance rows.
    const notes=$("assemblyPartNotes");
    if(complete){
      for(const row of notes.children)row.hidden=!row.firstElementChild?.textContent.startsWith(names[kinds[partPage]]);
      if(![...notes.children].some(row=>!row.hidden)){
        const row=document.createElement("div"),title=document.createElement("strong");title.textContent=names[kinds[partPage]]+" · 未装配";row.append(title);notes.append(row);
      }
    }
    else{
      const k=kinds[partPage],p=selected[k];notes.replaceChildren();
      const row=document.createElement("div"),title=document.createElement("strong"),text=document.createElement("p");
      title.textContent=names[k]+" · "+(p?defFor(k,p.id).name:"未装配");
      text.textContent=p?Sim.getPartPlayerNote(k,p.id):"从库存拖入零件。";row.append(title,text);
      if(p&&k!=="wing"){const resist=document.createElement("div");resist.innerHTML=Preview.resistanceHTML(k,p.id);row.append(resist);}
      notes.append(row);
      // Force the authoritative preview to rebuild its notes after partial edits.
      lastPreview="";Preview.invalidate?.();
    }
  }
  function refreshRoster(){
    const s=state(),target=Drag.target(),roster=$("assemblyTargetMonster");
    const live=s.monsters.filter(m=>m.bodyHp>0&&!m.nativeKind&&!m.awayOnRaid);
    const missing=m=>[!m.headId||m.headHp<=0?"缺头":"",!m.legId||m.legHp<=0?"缺腿":"",m.wingId&&m.wingHp<=0?"翼损毁":""].filter(Boolean).join("、");
    const disabled=m=>Boolean(m.machineDuty||s.homeSpinJob?.operatorId===m.id);
    const signature=JSON.stringify(live.map(m=>[m.id,m.bodyId,m.displayName,missing(m),disabled(m)]));
    if(roster.dataset.roster!==signature){
      roster.dataset.roster=signature;roster.replaceChildren(new Option("＋ 新魔偶",""));
      live.forEach((m,i)=>{const damage=missing(m),option=new Option((damage?"⚠ ":"")+(m.displayName||Sim.getBody(m.bodyId).name)+" · "+(i+1)+(damage?"（"+damage+"）":""),m.id);option.disabled=disabled(m);if(damage){option.dataset.missingParts=damage;option.style.color="#ffb58c";}roster.append(option);});
    }
    if(target&&!live.some(m=>m.id===target))Drag.setTarget(null);
    roster.value=Drag.target();
    selectArrows("assemblyTargetMonster","assemblyTargetPrev","assemblyTargetNext");
  }
  function sync(){
    if(busy||!modal.classList.contains("open"))return;
    busy=true;
    try{
      const s=state(),inv=s.inventory;
      Drag.sync(s);refreshRoster();
      $("assemblyStats").textContent="库存  头 "+inv.heads.length+" · 躯 "+inv.bodies.length+" · 腿 "+inv.legs.length+" · 翼 "+(inv.wings||[]).length+"　｜　控制 "+Sim.getControlledCount(s)+" / "+(s.controlCap||12);
      const refit=Boolean(Drag.target()),selected=Drag.selection();
      $("assemblyCommitNote").textContent=s.phase!=="prep"?"布防期可修改":refit?"确认后生效 · 拆下的部件返仓":"试装免费 · 确认后消耗零件";
      $("btnAssemblyBuild").textContent=refit?"确认修改":"确认组装";
      $("btnAssemblyToyClear").textContent=refit?"↶ 还原":"↶ 清空";
      $("btnAssemblyBuild").disabled=s.phase!=="prep"||(refit?!Drag.dirty()||!selected.body:!Drag.ready()||Sim.getControlledCount(s)>=(s.controlCap||12));
      $("assemblyEmptyState").hidden=kinds.some(k=>Sim.listHomePartInstances(s,k).some(p=>p.hp>0))||refit;
      renderInfo();syncSell();
      if(document.querySelector('[data-assembly-panel="catalog"]')?.hidden===false)renderCatalog();
      requestAnimationFrame(syncGuideArrow);
    }finally{busy=false;}
  }
  function open(){
    if(!state().homeLevel){notify("宅邸版才能使用工作台",true);return;}
    modal.classList.add("open");document.body.classList.add("assembly-open");Drag.sync(state());
    saleSelected.clear();saleConfirmKey=null;hideSaleConfirm();Drag.setTarget(null);page("build");inspect("loadout");rolePage=partPage=0;sync();
  }
  function close(){clearGuideArrow();saleSelected.clear();saleConfirmKey=null;hideSaleConfirm();modal.classList.remove("open");document.body.classList.remove("assembly-open");}
  function runCommit(s,selected,target){
    if(target){
      const m=s.monsters.find(m=>m.id===target);if(!m)return{ok:false,reason:"这只魔偶已不在场"};
      for(const k of ["body","head","leg","wing"]){
        const desired=selected[k]?.uid||null,current=m[k+"Hp"]>0?m.partUids?.[k]||null:null;
        if(desired===current)continue;
        const r=Sim.reconfigureHomeMonster(s,target,k,desired);if(!r.ok)return r;
      }
      return {ok:true,monster:m};
    }
    const result=Sim.assembleHomeMonster(s);if(!result.ok)return result;
    if(selected.wing){const r=Sim.reconfigureHomeMonster(s,result.monster.id,"wing",selected.wing.uid);if(!r.ok)return r;}
    return result;
  }
  function commit(){
    const s=state(),selected=Drag.selection(),target=Drag.target();
    if(!target&&!Drag.prepareBuild(s))return;
    // Validate the complete transfer before consuming any real part. The same
    // synchronous simulation operations then preserve UID, damage and reserves.
    const check=runCommit(structuredClone(s),selected,target);
    if(!check.ok){Drag.announce(check.reason,true);return;}
    const result=runCommit(s,selected,target);
    if(!result.ok){Drag.announce(result.reason,true);return;}
    if(target){Drag.setTarget(result.monster);notify("修改完成，拆下的零件已返仓",false);}
    else{Drag.setTarget(null);notify("魔偶拼装完成",false);}
    saved(target?"工作台改装":"自由拼装魔偶",result.monster);sync();
  }
  function hideSaleConfirm(){
    $("assemblySellConfirm").hidden=true;
  }
  function saleVisible(){
    const filter=$("assemblySellFilter").value;
    return saleRows.filter(p=>(saleKind==="all"||p.kind===saleKind)&&
      (filter==="all"||filter==="damaged"&&p.hp<p.maxHp||filter==="full"&&p.hp>=p.maxHp||filter==="used"&&p.used));
  }
  let saleStacks=[],saleStackControls=[];
  function groupSaleRows(rows){
    const groups=new Map();
    for(const p of rows){
      const key=JSON.stringify([p.kind,p.id,p.hp,p.maxHp,!!p.used,p.price]);
      if(!groups.has(key))groups.set(key,{...p,items:[]});
      groups.get(key).items.push(p);
    }
    return [...groups.values()];
  }
  function setStackQuantity(stack,count){
    const n=Math.max(0,Math.min(stack.items.length,Math.trunc(count)||0));
    const chosen=stack.items.filter(p=>saleSelected.has(p.uid));
    // Preserve previously selected UIDs when increasing or decreasing a stack.
    const keep=chosen.concat(stack.items.filter(p=>!saleSelected.has(p.uid))).slice(0,n);
    for(const p of stack.items)saleSelected.delete(p.uid);
    for(const p of keep)saleSelected.add(p.uid);
    syncSaleSelection();
  }
  function selectedSaleRows(){return saleRows.filter(p=>saleSelected.has(p.uid));}
  function saleKey(rows){return JSON.stringify(rows.map(p=>[p.kind,p.id,p.uid,p.price]));}
  function syncSaleSelection(){
    const rows=selectedSaleRows(),total=rows.reduce((n,p)=>n+p.price,0),allowed=["prep","intermission"].includes(state().phase);
    for(const {stack,card,check,quantity,minus,plus,subtotal} of saleStackControls){
      const n=stack.items.filter(p=>saleSelected.has(p.uid)).length;
      check.checked=n===stack.items.length;check.indeterminate=n>0&&n<stack.items.length;
      card.classList.toggle("selected",n>0);
      quantity.textContent=String(n)+" / "+stack.items.length;
      minus.disabled=n===0;plus.disabled=n===stack.items.length;
      subtotal.textContent=String(n*stack.price)+" g";
    }
    $("assemblySellCount").textContent=String(rows.length);
    $("assemblySellTotal").textContent=String(total);
    for(const kind of kinds){
      $("assemblySellCount-"+kind).textContent=String(rows.filter(p=>p.kind===kind).length);
    }
    $("btnAssemblySell").disabled=!rows.length||!allowed;
    $("assemblySellClear").disabled=!rows.length;
    $("assemblySellSelectVisible").disabled=!saleVisible().some(p=>!saleSelected.has(p.uid));
    $("assemblySellDeselectVisible").disabled=!saleVisible().some(p=>saleSelected.has(p.uid));
    if(saleConfirmKey!==null&&(saleConfirmKey!==saleKey(rows)||!allowed)){saleConfirmKey=null;hideSaleConfirm();}
  }
  function syncSell(){
    if(document.querySelector('[data-assembly-panel="sell"]')?.hidden!==false)return;
    const s=state(),grid=$("assemblySellGrid"),nav=$("assemblySellCategories");
    saleRows=kinds.flatMap(kind=>Sim.listHomePartInstances(s,kind).map(p=>({...p,kind,price:Sim.getHomePartSellValue(kind,p.id)}))).filter(p=>p.price>0);
    const available=new Set(saleRows.map(p=>p.uid));
    for(const uid of saleSelected)if(!available.has(uid))saleSelected.delete(uid);
    const visible=saleVisible();
    const key=JSON.stringify([saleKind,$("assemblySellFilter").value,saleRows.map(p=>[p.kind,p.id,p.uid,p.hp,p.maxHp,p.used,p.price])]);
    if(saleSignature!==key){
      saleSignature=key;grid.replaceChildren();nav.replaceChildren();
      saleStacks=groupSaleRows(visible);saleStackControls=[];
      const make=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
      for(const kind of ["all",...kinds]){
        const b=make("button","");b.type="button";b.dataset.kind=kind;
        b.append(make("span","",kind==="all"?"全部":names[kind]),make("span","catalog-count",String(saleRows.filter(p=>kind==="all"||p.kind===kind).length)));
        b.setAttribute("aria-pressed",String(saleKind===kind));
        b.onclick=()=>{saleKind=kind;grid.scrollTop=0;syncSell();};nav.append(b);
      }
      for(const stack of saleStacks){
        const p=stack,card=make("article","sale-part-card sale-stack");
        card.dataset.partId=p.id;card.dataset.kind=p.kind;card.dataset.used=String(!!p.used);
        card.dataset.hp=String(p.hp);card.dataset.stockCount=String(p.items.length);
        const head=make("label","sale-stack-head");
        const check=make("input","");check.type="checkbox";check.value=p.uid;
        check.onchange=()=>setStackQuantity(stack,check.checked?stack.items.length:0);
        const canvas=make("canvas","");canvas.width=80;canvas.height=80;Spr.drawPartIcon(canvas.getContext("2d"),p.kind,p.id,40,43,.65,0);
        const copy=make("div","sale-part-copy");
        copy.append(make("strong","",defFor(p.kind,p.id).name),make("small","","耐久 "+p.hp+"/"+p.maxHp));
        if(p.used)copy.append(make("small","sale-used","使用过的零件"));
        const info=make("div","sale-stack-info");
        info.append(make("strong","sale-stack-count","×"+p.items.length),make("small","sale-price",String(p.price)+" g"));
        head.append(check,canvas,copy,info);
        const footer=make("div","sale-stack-footer"),minus=make("button","sale-quantity-button","−"),plus=make("button","sale-quantity-button","+");
        minus.type=plus.type="button";
        minus.setAttribute("aria-label","减少出售数量");plus.setAttribute("aria-label","增加出售数量");
        const quantity=make("span","sale-stack-quantity"),subtotal=make("strong","sale-stack-subtotal");
        const current=()=>stack.items.filter(p=>saleSelected.has(p.uid)).length;
        minus.onclick=()=>setStackQuantity(stack,current()-1);
        plus.onclick=()=>setStackQuantity(stack,current()+1);
        footer.append(minus,quantity,plus,subtotal);
        card.append(head,footer);grid.append(card);
        saleStackControls.push({stack,card,check,quantity,minus,plus,subtotal});
      }
      if(!visible.length)grid.append(make("p","sale-empty","没有符合条件的库存零件"));
    }
    syncSaleSelection();
  }
  function confirmSale(){
    syncSell();const rows=selectedSaleRows();if(!rows.length||$("btnAssemblySell").disabled)return;
    saleConfirmKey=saleKey(rows);$("assemblySellConfirmCount").textContent=String(rows.length);
    $("assemblySellConfirmGold").textContent=String(rows.reduce((n,p)=>n+p.price,0));
    $("assemblySellConfirm").hidden=false;
  }
  function commitSale(){
    const key=saleConfirmKey;syncSell();const rows=selectedSaleRows();
    if(!key||saleConfirmKey!==key||saleKey(rows)!==key)return;
    saleConfirmKey=null;hideSaleConfirm();
    const r=Sim.sellHomeParts(state(),rows.map(({kind,id,uid})=>({kind,id,uid})));
    if(r.ok){saleSelected.clear();notify("获得 "+r.goldGained+" 金",false);saved("出售零件");}
    else notify(r.reason,true);
    sync();
  }
  function buildCatalog(){
    const s=state();
    Sim.syncDiscoveredParts(s);
    const seen=(kind,id)=>s.discoveredParts?.[{head:"heads",body:"bodies",leg:"legs",wing:"wings"}[kind]]?.includes(id);
    const loot=id=>s.discoveredLoot?.includes(id);
    const groups=[
      ["头部","head",Sim.HEADS],["躯干","body",Sim.BODIES],
      ["腿部","leg",Sim.LEGS],["翅膀","wing",Sim.WINGS],
      ["装备",null,Sim.AMP_DEFS],["武技",null,Sim.SKILLS]
    ].map(([label,kind,all])=>({label,kind,all,known:all.filter(d=>kind?seen(kind,d.id):loot(d.id))}));
    const signature=groups.map(g=>g.label+":"+g.all.length+":"+g.known.map(d=>d.id).join(",")).join("|");
    if(catalogSignature===signature)return;
    catalogSignature=signature;
    catalog=[];catalogGroup=Math.max(0,Math.min(catalogGroup,groups.length-1));
    const grid=$("assemblyCatalogGrid"),nav=$("assemblyCatalogCategories");
    grid.replaceChildren();nav.replaceChildren();
    const element=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
    for(const [index,{label,kind,all,known}]of groups.entries()){
      const cards=[];
      for(const def of known){
        const card=element("article","catalog-part");card.hidden=true;card.dataset.discovered="true";
        const header=element("div","catalog-card-heading");
        if(kind){
          const c=document.createElement("canvas");c.width=112;c.height=108;
          Spr.drawPartIcon(c.getContext("2d"),kind,def.id,56,57,.8,0);header.append(c);
        }
        const title=element("div","catalog-card-title");
        title.append(element("strong","",def.name));
        if(kind)title.append(element("small","catalog-stat","耐久 "+def.hp));
        header.append(title);card.append(header);
        const copy=element("div","catalog-copy");
        const stats=kind==="head"?[["智力",def.int],["攻击",def.atk]]:
          kind==="body"?[["重量",def.weight],["攻击",def.atk],["射程",def.range],["冷却",def.cd+"s"]]:
          kind==="leg"?[["承重",def.support],["速度",def.spd]]:
          kind==="wing"?[["载重上限",def.weightLimit]]:[];
        if(stats.length){
          const strip=element("div","catalog-stat-grid");
          for(const [label,value]of stats){
            const chip=element("div","catalog-stat");
            chip.append(element("span","",label),element("b","",String(value)));strip.append(chip);
          }
          copy.append(strip);
        }
        const note=element("p","catalog-note",kind?Sim.getPartPlayerNote(kind,def.id):(def.desc||def.tag||""));
        copy.append(note);
        if(["head","body","leg"].includes(kind)){const res=element("div","catalog-resist");res.innerHTML=Preview.resistanceHTML(kind,def.id);copy.append(res);}
        card.append(copy);grid.append(card);cards.push(card);
      }
      // Render generic anonymous placeholders, never undiscovered names,
      // data attributes, artwork, statistics or descriptions.
      for(let i=known.length;i<all.length;i++){
        const card=element("article","catalog-part catalog-unknown");card.hidden=true;card.dataset.discovered="false";
        card.append(element("span","catalog-unknown-icon","?"),element("strong","","未发现"),element("small","","获得后解锁资料"));
        grid.append(card);cards.push(card);
      }
      catalog.push({cards,found:known.length,total:all.length});
      const button=element("button","");button.type="button";
      button.append(element("span","",label),element("span","catalog-count",known.length+" / "+all.length));
      button.onclick=()=>{if(catalogGroup!==index)grid.scrollTop=0;catalogGroup=index;renderCatalog();};nav.append(button);
    }
  }
  function renderCatalog(){
    buildCatalog();
    for(const [i,g]of catalog.entries())for(const card of g.cards)card.hidden=i!==catalogGroup;
    const g=catalog[catalogGroup];
    const count=$("assemblyCatalogPage");
    if(g){
      const value=g.found+" / "+g.total;
      if(count.dataset.count!==value){count.dataset.count=value;count.replaceChildren(document.createTextNode(value));}
      $("assemblyCatalogProgress").value=g.found;$("assemblyCatalogProgress").max=Math.max(1,g.total);
    }
    [...$("assemblyCatalogCategories").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===catalogGroup)));
  }
  Drag.init(()=>{if(!busy)sync();});
  $("assemblyToyTray")?.addEventListener("click",()=>requestAnimationFrame(syncGuideArrow));
  window.addEventListener("resize",()=>{if(modal.classList.contains("open"))syncGuideArrow();});
  document.querySelectorAll("[data-assembly-page]").forEach(b=>b.onclick=()=>page(b.dataset.assemblyPage));
  document.querySelectorAll("[data-inspector-page]").forEach(b=>b.onclick=()=>inspect(b.dataset.inspectorPage));
  $("assemblyTargetMonster").onchange=()=>{rolePage=partPage=0;Drag.setTarget(state().monsters.find(m=>m.id===$("assemblyTargetMonster").value)||null);sync();};
  $("assemblyTargetPrev").onclick=()=>stepSelect("assemblyTargetMonster",-1);$("assemblyTargetNext").onclick=()=>stepSelect("assemblyTargetMonster",1);
  $("btnAssemblyBuild").onclick=commit;
  $("assemblyRolePrev").onclick=()=>{rolePage--;renderInfo();};$("assemblyRoleNext").onclick=()=>{rolePage++;renderInfo();};
  $("assemblyPartPrev").onclick=()=>{partPage--;renderInfo();};$("assemblyPartNext").onclick=()=>{partPage++;renderInfo();};
  $("assemblySellFilter").onchange=()=>{$("assemblySellGrid").scrollTop=0;syncSell();};
  $("assemblySellSelectVisible").onclick=()=>{for(const p of saleVisible())saleSelected.add(p.uid);syncSaleSelection();};
  $("assemblySellDeselectVisible").onclick=()=>{for(const p of saleVisible())saleSelected.delete(p.uid);syncSaleSelection();};
  $("assemblySellClear").onclick=()=>{saleSelected.clear();syncSaleSelection();};
  $("btnAssemblySell").onclick=confirmSale;
  $("assemblySellCancel").onclick=()=>{saleConfirmKey=null;hideSaleConfirm();};
  $("assemblySellCommit").onclick=commitSale;
  for(const id of ["btnOpenAssembly","btnOpenAssemblySide"])$(id).addEventListener("click",open);
  $("btnCloseAssembly").onclick=close;
  $("btnAssemblyGetParts").onclick=()=>{close();$("homeMachinePanel").scrollIntoView({block:"nearest"});$("btnSpin777").focus();};
  return {open,close,sync};
}};
})(window);
