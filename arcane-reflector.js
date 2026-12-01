(function(root){
"use strict";
// Deterministic two-dimensional reflector geometry. No animation or AI here.
// The mirror is a LINE segment: ordinary arrows are never reflected.
const LENGTH=68, EPS=1e-8;
const cross=(a,b,c,d)=>a*d-b*c;
function segment(m){
 const h=(m.length||LENGTH)*.5,a=m.angle||0,dx=Math.cos(a)*h,dy=Math.sin(a)*h;
 return {ax:m.x-dx,ay:m.y-dy,bx:m.x+dx,by:m.y+dy};
}
function hit(x0,y0,x1,y1,m){
 if(m.hp<=0)return null;
 const e=segment(m),dx=x1-x0,dy=y1-y0,ex=e.bx-e.ax,ey=e.by-e.ay;
 const den=cross(dx,dy,ex,ey);
 if(Math.abs(den)<EPS)return null;
 const ox=e.ax-x0,oy=e.ay-y0;
 const t=cross(ox,oy,ex,ey)/den,u=cross(ox,oy,dx,dy)/den;
 if(t<=EPS||t>1+EPS||u<-EPS||u>1+EPS)return null;
 const clamped=Math.min(1,t);
 return {t:clamped,u:Math.max(0,Math.min(1,u)),x:x0+dx*clamped,y:y0+dy*clamped};
}
function bounce(vx,vy,m){
 const nx=-Math.sin(m.angle||0),ny=Math.cos(m.angle||0);
 const d=vx*nx+vy*ny;
 return {vx:vx-2*d*nx,vy:vy-2*d*ny};
}
function reflectedPath(a,b,m,maxDistance=Infinity){
 if(m.hp<=0)return null;
 const nx=-Math.sin(m.angle||0),ny=Math.cos(m.angle||0),
  ds=(a.x-m.x)*nx+(a.y-m.y)*ny,dt=(b.x-m.x)*nx+(b.y-m.y)*ny;
 // Source and receiver must be on the SAME mirror side. A two-sided mirror
 // reflects from either side, but never teleports sight through its glass.
 if(ds*dt<=EPS)return null;
 const virtual={x:b.x-2*dt*nx,y:b.y-2*dt*ny};
 const h=hit(a.x,a.y,virtual.x,virtual.y,m);
 if(!h)return null;
 const d1=Math.hypot(h.x-a.x,h.y-a.y),d2=Math.hypot(h.x-b.x,h.y-b.y);
 if(d1+d2>maxDistance||d1<2||d2<2)return null;
 return {x:h.x,y:h.y,first:d1,second:d2,distance:d1+d2,mirror:m};
}
const api={segment,hit,bounce,reflectedPath,LENGTH};
root.ArcaneReflector=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
