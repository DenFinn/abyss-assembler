/* The same grounded sticky-resin language for the campaign and the tactics lab.
 * Pure Canvas rendering; it does not confer any hidden combat bonuses.
 * Shapes are deterministically seeded by the world position (no random flicker).
 */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.GlueVisuals=factory();
})(typeof self!=="undefined"?self:this,function(){
  "use strict";
  const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const hash=(x,y)=>Math.sin(x*12.9898+y*78.233)*43758.5453;
  const fract=x=>x-Math.floor(x);
  function shape(g,r,x,y,seed,stretch=1){
    g.beginPath();
    const count=20;
    for(let i=0;i<=count;i++){
      const a=i/count*TAU,wiggle=.92+.12*Math.sin(i*3.4+seed)+.09*Math.sin(i*5.7-seed*.7);
      const px=x+Math.cos(a)*r*wiggle*stretch,py=y+Math.sin(a)*r*wiggle*.68;
      if(i===0)g.moveTo(px,py);else g.lineTo(px,py);
    }
    g.closePath();
  }
  function puddle(g,zone,x=zone.x,y=zone.y,r=zone.radius,now=0,onIce=false){
    if(!zone||!(zone.life>0)||r<=0)return;
    if(zone.burning)return burning(g,zone,x,y,r,now);
    const seed=fract(hash(zone.x,zone.y))*TAU,alpha=clamp((zone.life||0)/Math.max(.01,zone.maxLife||3),0,1);
    g.save();g.translate(x,y);g.globalAlpha=.22+.48*Math.min(1,alpha*2.6);
    // Resin spreads in a low, wide sticky pool; not a circular AOE marker.
    const rim=g.createRadialGradient(-r*.16,-r*.15,r*.06,0,0,r*1.08);
    rim.addColorStop(0,"#b4b76d");rim.addColorStop(.38,"#929a50");
    rim.addColorStop(.78,"#667743");rim.addColorStop(1,"#394e36");
    g.fillStyle="rgba(14,28,22,.55)";
    shape(g,r*1.12,3,5,seed);g.fill();
    g.fillStyle=rim;g.strokeStyle="#d0c984";g.lineWidth=3;
    shape(g,r,0,0,seed);g.fill();g.stroke();
    if(onIce){
      g.save();shape(g,r,0,0,seed);g.clip();
      g.lineWidth=1.1;g.strokeStyle="rgba(200,235,239,.48)";
      for(let i=0;i<6;i++){
        const a=seed+i*1.07,dx=Math.cos(a)*r*.69,dy=Math.sin(a)*r*.40;
        g.beginPath();g.moveTo(dx,dy);g.lineTo(dx-r*.13,dy+r*.07);g.lineTo(dx-r*.23,dy-r*.03);g.stroke();
      }
      g.restore();
    }
    // Volume and uneven clumps; the highlights make the puddle look deep.
    for(let i=0;i<7;i++){
      const v=seed+i*2.27,dx=Math.cos(v)*(r*.2+r*.31*fract(Math.sin(v*19)*123)),
        dy=Math.sin(v*1.3)*r*.30,rr=r*(.12+.12*fract(Math.sin(v*9)*73));
      g.fillStyle=i%2?"rgba(63,81,42,.65)":"rgba(209,210,127,.64)";
      g.beginPath();g.ellipse(dx,dy,rr,rr*.49,v*.1,0,TAU);g.fill();
    }
    // Ropey torn edges instead of a perfect ring.
    for(let i=0;i<5;i++){
      const a=seed+i*1.37,dx=Math.cos(a)*r*.77,dy=Math.sin(a)*r*.45;
      g.strokeStyle="rgba(191,199,120,.83)";g.lineWidth=2.5+i%3;
      g.beginPath();g.moveTo(dx,dy);g.quadraticCurveTo(dx+Math.cos(a)*r*.16,dy+Math.sin(a)*r*.05,
        dx+Math.cos(a)*r*.34,dy+Math.sin(a)*r*.19);g.stroke();
      g.fillStyle="#a9b778";g.beginPath();g.arc(dx+Math.cos(a)*r*.34,dy+Math.sin(a)*r*.19,2.3,0,TAU);g.fill();
    }
    // Glossy veils shimmer slowly but the footprint doesn't pulse wildly.
    const light=.34+.14*Math.sin(now*1.7+seed);
    g.strokeStyle="rgba(242,239,179,"+light+")";g.lineWidth=3;g.lineCap="round";
    g.beginPath();g.moveTo(-r*.39,-r*.16);g.quadraticCurveTo(-r*.09,-r*.37,r*.17,-r*.21);g.stroke();
    g.beginPath();g.moveTo(r*.09,r*.18);g.quadraticCurveTo(r*.39,r*.07,r*.43,r*.18);g.stroke();
    g.restore();
  }
  function flame(g,x,y,h,w,t,seed){
    const lean=Math.sin(t*8+seed)*w*.35;
    g.save();g.translate(x,y);
    g.fillStyle="#d65d2d";g.strokeStyle="#783b2c";g.lineWidth=1.15;
    g.beginPath();g.moveTo(-w,0);g.quadraticCurveTo(-w*1.2,-h*.4,lean,-h);g.quadraticCurveTo(w*.2,-h*.47,w*.72,-h*.65);g.quadraticCurveTo(w*1.3,-h*.15,w,0);g.quadraticCurveTo(0,3,-w,0);g.closePath();g.fill();g.stroke();
    g.fillStyle="#ffbd54";g.beginPath();g.moveTo(-w*.48,0);g.quadraticCurveTo(-w*.65,-h*.26,lean*.65,-h*.62);g.quadraticCurveTo(w*.7,-h*.18,w*.45,0);g.closePath();g.fill();
    g.fillStyle="#ffe4a1";g.beginPath();g.ellipse(0,-h*.13,w*.24,h*.14,0,0,TAU);g.fill();g.restore();
  }
  function burning(g,zone,x=zone.x,y=zone.y,r=zone.radius,now=0){
    if(!(zone.life>0)||r<=0)return;
    const seed=fract(hash(zone.x,zone.y))*TAU,age=Math.max(0,(zone.maxLife||3)-zone.life);
    const fade=Math.min(1,zone.life/.35),flash=Math.max(0,1-age/.25);
    g.save();g.translate(x,y);g.globalAlpha=.88*fade;
    g.fillStyle="rgba(31,19,17,.55)";shape(g,r*1.12,3,5,seed);g.fill();
    const resin=g.createRadialGradient(-r*.16,-r*.15,r*.05,0,0,r*1.08);
    resin.addColorStop(0,"#d6a44d");resin.addColorStop(.42,"#a66834");resin.addColorStop(.78,"#74452b");resin.addColorStop(1,"#493225");
    g.fillStyle=resin;g.strokeStyle="#e79543";g.lineWidth=2.5;
    shape(g,r,0,0,seed);g.fill();g.stroke();
    for(let i=0;i<8;i++){
      const a=seed+i*2.27,dx=Math.cos(a)*r*(.2+.3*fract(Math.sin(a*19)*123)),dy=Math.sin(a*1.3)*r*.38;
      const p=(age*.9+i*.173)%1,rr=2+p*4;
      g.fillStyle=i%2?"#714329":"#ba7939";g.beginPath();g.ellipse(dx,dy,r*.14,r*.075,a*.1,0,TAU);g.fill();
      g.strokeStyle="rgba(255,206,112,"+(.65*(1-p))+")";g.lineWidth=1.4;g.beginPath();g.ellipse(dx,dy,rr,rr*.58,0,0,TAU);g.stroke();
      if(i<6){const h=10+5*Math.sin(age*9+i*2.1)+flash*7;flame(g,dx,dy,h,3.8,age,a);}
      if(i%2===0){const q=(age*.7+i*.19)%1;g.fillStyle="rgba(94,75,68,"+(.24*(1-q))+")";g.beginPath();g.ellipse(dx+Math.sin(q*4+a)*6,dy-12-q*18,3+q*4,2+q*3,0,0,TAU);g.fill();}
    }
    if(flash){g.globalAlpha=.25*flash;g.fillStyle="#ffe4a1";shape(g,r,0,0,seed);g.fill();}
    g.restore();
  }
  function burningCoat(g,x,y,lift,now,until){
    if(!(until>now))return;
    g.save();g.globalAlpha=Math.min(1,(until-now)/.3);
    for(let i=0;i<3;i++)flame(g,x-12+i*12,y-lift-3-(i%2)*7,9+3*Math.sin(now*9+i),3.1,now,i);
    g.restore();
  }
  function projectile(g,pr,x=pr.x,y=pr.y,scale=1,now=0){
    if(pr.kind!=="goblin_glue")return false;
    const a=Math.atan2(pr.vy,pr.vx);
    g.save();g.translate(x,y);g.rotate(a);g.scale(scale,scale);
    g.lineCap="round";
    // Sticky strands lag behind the heavy main glob.
    for(let i=0;i<4;i++){
      const off=(i-1.5)*5;
      g.strokeStyle=i%2?"#cbd49b":"#738553";g.lineWidth=2.2+i*.45;
      g.beginPath();g.moveTo(-5,off*.55);g.bezierCurveTo(-12,off+2,-22,-off*.8,-33-i*5,off*.6);
      g.stroke();
      g.fillStyle="#92a864";g.beginPath();g.arc(-33-i*5,off*.6,1.5+i*.5,0,TAU);g.fill();
    }
    const seed=fract(hash(pr.ownerId?.length||1,pr.x*.03));
    g.fillStyle="#394c34";shape(g,17,-2,0,seed*TAU,1.13);g.fill();
    const grad=g.createRadialGradient(-7,-7,0,1,2,22);
    grad.addColorStop(0,"#e4dfaa");grad.addColorStop(.32,"#b1bd78");
    grad.addColorStop(.75,"#728953");grad.addColorStop(1,"#425c3a");
    g.fillStyle=grad;g.strokeStyle="#d4d69c";g.lineWidth=1.6;
    shape(g,16,0,0,seed*TAU,1.13);g.fill();g.stroke();
    g.fillStyle="#e3e2af";g.beginPath();g.ellipse(-6,-5,5,3,-.3,0,TAU);g.fill();
    g.restore();return true;
  }
  // Local hero-sprite coordinates: low sticky film and trails where the resin makes contact.
  function binding(g,h,t=0){
    const coat=Math.max(0,h.glueCoat||0),arm=Math.max(0,h.glueHandCoat||0);
    if(!coat&&!arm)return;
    const alpha=clamp(coat/.33,.28,1);
    g.save();g.globalAlpha=alpha;g.lineCap="round";
    const lag=clamp((h.x-(h.glueAnchorX??h.x))*.34,-25,25);
    if(coat>0){
      // A single irregular film bridges the boots; thin strands stretch back to the floor.
      g.fillStyle="rgba(116,142,71,.68)";g.strokeStyle="#b6bf80";g.lineWidth=1.4;
      g.beginPath();g.moveTo(-20,4);g.quadraticCurveTo(-17,-7,-12,-5);
      g.quadraticCurveTo(-9,1,-5,0);g.quadraticCurveTo(2,4,8,-1);
      g.quadraticCurveTo(14,-5,19,3);g.quadraticCurveTo(20,9,9,9);
      g.quadraticCurveTo(-6,7,-18,9);g.closePath();g.fill();g.stroke();
      for(const x of [-14,0,14]){
        g.beginPath();g.moveTo(x,5);g.quadraticCurveTo(x+lag*.5,10,x+lag,13);g.stroke();
      }
    }
    if(arm>0){
      g.globalAlpha=clamp(arm/1.2,.25,.64);g.strokeStyle="#b0bf7d";g.lineWidth=2.3;
      g.beginPath();g.moveTo(18,-46);g.quadraticCurveTo(27,-41,20,-34);
      g.quadraticCurveTo(23,-28,16,-25);g.stroke();
    }
    g.restore();
  }
  return {puddle,burning,burningCoat,projectile,binding};
});
