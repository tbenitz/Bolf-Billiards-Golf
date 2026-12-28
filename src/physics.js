import {clamp,dist,point,obstacles,surfaces} from './catalog.js'
export const DT=1/180, R=.042, MASS=.17
const {cos,sin,hypot,abs,max,min,sqrt}=Math
export function inside(p,poly){
 let ok=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[i],b=poly[j]
  if((a.z>p.z)!=(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)ok=!ok
 }
 return ok
}
export function closest(p,a,b){
 const x=b.x-a.x,z=b.z-a.z,t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1),0,1)
 return point(a.x+t*x,a.z+t*z)
}
export function segmentDistance(p,a,b){return dist(p,closest(p,a,b))}
// Transform and analytic velocity of a moving compound collider.
export function pose(o,time){
 const {rate,motion,reach}=obstacles[o.type],phase=time*rate+o.phase
 let t=sin(phase),d=cos(phase)*rate,x=0,z=0,vx=0,vz=0,a=0,w=0,y=0
 switch(motion){
  case 'slide':z=reach*t;vz=reach*d;break
  case 'long':x=reach*t;vx=reach*d;break
  case 'orbit':x=reach*t;z=reach*cos(phase);vx=reach*d;vz=-rate*x;break
  case 'rot':a=phase;w=rate;break
  case 'swing':a=1.13*t;w=1.13*d;break
  case 'flip':a=.6*Math.tanh(t*4);w=2.4*d*(1-(a/.6)**2);break
  case 'rise':y=-.2*(.5+.5*t);break
 }
 let c=cos(o.a),s=sin(o.a)
 return {x:o.x+c*x-s*z,z:o.z+s*x+c*z,a:o.a+a,y,vx:c*vx-s*vz,vz:s*vx+c*vz,w}
}
export const wet=t=>['Water','Stream','Fountain','Channel','Ferry','Current','Cascade','Pond','Island'].includes(t)
export const roundZone=t=>['Water','Pond','Fountain','Magnet','Spinner','Island','Cascade'].includes(t)
export function zoneLocal(p,q){
 const c=cos(q.a),s=sin(q.a),x=p.x-q.x,z=p.z-q.z
 return point((c*x+s*z)*2/q.w,(c*z-s*x)*2/q.h)
}
export function inZone(p,q,margin=0){
 const c=cos(q.a),s=sin(q.a),x=p.x-q.x,z=p.z-q.z
 let u=(c*x+s*z)/(q.w*.5+margin),v=(c*z-s*x)/(q.h*.5+margin)
 return roundZone(q.type)?u*u+v*v<1:abs(u)<1&&abs(v)<1
}
export function deck(q,t){
 if(q.type=='Channel'||q.type=='Bridge')return 0
 if(q.type=='Ferry')return .62*sin(t*1.8)
 return null
}
function ball(p){return {...p,y:0,vx:0,vz:0,vy:0,rx:0,rz:0,spin:0,ax:0,az:0,ay:0,r:R,m:MASS}}
export function board(h){
 return {b:[ball(h.start),...h.balls.map(ball)],time:0,broken:[],taken:[],moving:false}
}
export function strike(s,{angle,power,shot=0,sx=0,sy=0,boost=-1}){
 const b=s.b[0],c=cos(angle),d=sin(angle)
 const impulse=MASS*(.13+clamp(power,1,100)*.046)*([1,1.32,.57,1,1,.98,.93,1][shot])*(boost===0?1.3:1)
 const speed=impulse/MASS
 let follow=clamp(sy+(shot===3?-1.65:shot===4?1.55:0),-2,2)
 const side=shot===5?(sx||.85):sx
 b.r=boost===8?R*.63:R;b.m=boost===9?MASS*2:MASS
 // rx,rz are the rim velocities of a sphere. I = 2/5 mr².
 Object.assign(b,{vx:speed*c,vz:speed*d,rx:follow*speed*c,rz:follow*speed*d,spin:side*speed,
  vy:(shot===6?.72*speed:0)+(boost===5?1.83:boost===10?.87:0)})
 Object.assign(s,{moving:true,shot,boost,age:0,outcome:'',collected:[],banks:0,first:null,ghost:-1,warp:false,
  prev:point(b.x,b.z),safe:point(b.x,b.z),length:0,stop:0,contact:'',elapsed:0})
}
function touch(s,b,kind,v,emit){
 if(!s.first&&b===s.b[0])s.first={x:b.x,z:b.z,y:b.y,kind}
 if(v>.07)emit?.(kind,v,b)
}
function bounce(s,b,x,z,r,h,e,vx,vz,kind,emit){
 if(b.y>h+.00001||h<=0)return
 let dx=b.x-x,dz=b.z-z,radius=r+b.r,d2=dx*dx+dz*dz
 if(d2>=radius*radius)return
 let l=sqrt(d2)||.00001,nx=l>.00001?dx/l:1,nz=dz/l
 b.x=x+nx*(radius+.00001);b.z=z+nz*(radius+.00001)
 const vn=(b.vx-vx)*nx+(b.vz-vz)*nz
 if(vn>=0)return
 const k=clamp(b.spin*.24,-abs(vn)*.28,abs(vn)*.28)
 b.vx-=(1+e)*vn*nx+k*nz;b.vz-=(1+e)*vn*nz-k*nx
 b.rx*=.59;b.rz*=.59;b.spin*=.61
 if(b===s.b[0]&&kind==='rail'&&vn<-.08)s.banks++
 touch(s,b,kind,-vn,emit)
}
function hitObstacles(b,h,s,player,emit){
 for(let i=0;i<h.obs.length;i++){
  const o=h.obs[i],desc=obstacles[o.type]
  if(s.broken.includes(i)||player&&s.ghost===i||abs(b.x-o.x)>desc.radius+b.r||abs(b.z-o.z)>desc.radius+b.r)continue
  const a=pose(o,s.time),c=cos(a.a),d=sin(a.a)
  for(const [u,v,l,r,y,top,e] of desc.parts){
   if(b.y>=top+a.y)continue
   let x=a.x+u*c-v*d,z=a.z+v*c+u*d
   if(l){
    const co=cos(a.a+y),si=sin(a.a+y),t=clamp((b.x-x)*co+(b.z-z)*si,-l/2,l/2)
    x+=co*t;z+=si*t
   }
   if((b.x-x)**2+(b.z-z)**2>=(r+b.r)**2)continue
   if(player&&(s.boost===1||s.boost===16)&&s.ghost===-1){
    s.ghost=i
    if(s.boost===16)s.broken.push(i)
    emit?.('phase',1,b);break
   }
   const rate=s.boost===4?0:s.boost===17?.25:1
   bounce(s,b,x,z,r,top+a.y,e,rate*(a.vx-(z-a.z)*a.w),rate*(a.vz+(x-a.x)*a.w),'bumper',emit)
  }
 }
}
function end(s,b,kind,emit){
 if(b!==s.b[0]){b.gone=true;return}
 s.moving=false;s.outcome=kind;s.end=point(b.x,b.z)
 emit?.(kind,1,b)
}
function interact(s,h,b,i,emit){
 const player=i===0,boost=player?s.boost:-1
 let surf=h.base,ax=0,az=0,floor=0,launch=0,hazard='',on=''
 for(const q of h.zones){
  if(!inZone(b,q))continue
  let t=q.type,c=cos(q.a),d=sin(q.a),p=zoneLocal(b,q),bridge=deck(q,s.time)
  if(bridge!=null&&abs(p.z-bridge)<min(.85,.30/q.h)){floor=.017;continue}
  if(t==='Island'&&hypot(p.x,p.z)<.48)continue
  if(wet(t)){if(boost!==2)hazard='water';else surf='Glass';continue}
  if(t==='Gap'){hazard='out';continue}
  if(b.y>.026&&!['Ramp','Plateau','Lift','Wave','Seesaw','Slope'].includes(t))continue
  on=t
  if(surfaces[t])surf=t
  switch(t){
   case 'Magnet':ax-=p.x*2.3;az-=p.z*2.3;break
   case 'Fan':if(boost!==12){ax+=c*2.7;az+=d*2.7}break
   case 'Belt':ax+=c*2.16;az+=d*2.16;surf='Glass';break
   case 'Spinner':ax-=p.z*3;az+=p.x*3;break
   case 'Slope':ax-=c*1.6;az-=d*1.6;floor=.034*(1+p.x);break
   case 'Seesaw':{let k=sin(s.time*2);floor=.047*(1+k*p.x);ax-=c*k*2;az-=d*k*2;break}
   case 'Lift':floor=.059*(1+sin(s.time*2.8));break
   case 'Wave':floor=.03*(1+sin(p.x*5));ax-=cos(p.x*5)*c*1.5;az-=cos(p.x*5)*d*1.5;break
   case 'Plateau':floor=.076*min(1,3*(1-abs(p.x)));if(abs(p.x)>.667){ax+=Math.sign(p.x)*c*2;az+=Math.sign(p.x)*d*2}break
   case 'Ramp':floor=.046*(1+p.x);ax-=c*1.35;az-=d*1.35
    if(p.x>.79&&b.y<=floor+.007)launch=max(0,(b.vx*c+b.vz*d)*.57)
  }
 }
 if(player&&on!==s.contact){if(on)emit?.('surface',on,b);s.contact=on}
 if(hazard&&b.y<.004&&b.vy<=0){end(s,b,hazard,emit);return}
 if(player&&!hazard&&b.y<.022&&inside(b,h.poly)&&!h.zones.some(q=>(wet(q.type)||q.type=='Gap')&&inZone(b,q,R*1.65)))s.safe=point(b.x,b.z)
 if(player&&boost===18&&!s.warp&&dist(b,h.portals[0])<.09){
  Object.assign(b,h.portals[1]);s.warp=true;emit?.('phase',1,b)
 }
 if(player&&boost===7&&s.age<.38){let f=3.15/(hypot(b.vx,b.vz)||1);ax+=f*b.vx;az+=f*b.vz}
 if(player&&boost===3&&dist(b,h.cup)<.42){ax+=(h.cup.x-b.x)*12;az+=(h.cup.z-b.z)*12}
 const f=surfaces[surf],v=hypot(b.vx,b.vz),spin=b.spin*(player&&s.shot===5?1.15:.045)
 if(b.y<=floor+.0001&&b.vy<=0){
  if(b.vy<-1.25){b.vy*=-.21;touch(s,b,'land',-b.vy,emit)}else b.vy=launch
  b.y=floor
  // Coulomb friction removes slip, with the corresponding torque on the sphere.
  const dx=b.vx-b.rx,dz=b.vz-b.rz,slip=hypot(dx,dz),mu=boost===6?2.12:1
  if(slip>.008){
   let k=min(1/3.5,f[1]*mu*DT/slip)
   b.vx-=dx*k;b.vz-=dz*k;b.rx+=2.5*dx*k;b.rz+=2.5*dz*k
  }else{
   let k=v>0?max(0,1-f[0]*mu*DT/v):0
   b.vx*=k;b.vz*=k;b.rx=b.vx;b.rz=b.vz
  }
  let adj=DT*MASS/b.m
  b.vx+=(ax-b.vz*spin)*adj;b.vz+=(az+b.vx*spin)*adj
  b.spin*=.991
 }else{
  b.vy-=(boost===10?5.22:9.81)*DT;b.y+=b.vy*DT
  if(b.y<floor)b.y=floor
 }
 const speed=hypot(b.vx,b.vz)
 if(speed>6.7){b.vx*=6.7/speed;b.vz*=6.7/speed}
 b.x+=b.vx*DT;b.z+=b.vz*DT
 b.ax+=b.rz*DT/b.r;b.az-=b.rx*DT/b.r;b.ay+=b.spin*DT/b.r
 if(player){
  s.length+=min(6.7,speed)*DT
  for(let j=0;j<h.loot.length;j++)if(!s.taken.includes(j)&&dist(b,h.loot[j])<.109&&b.y<.18){
   s.taken.push(j);s.collected.push(h.loot[j].id);emit?.('loot',h.loot[j].id,b)
  }
 }
 if(b.y<.035){
  for(const hole of h.pockets){
   const dx=hole.x-b.x,dz=hole.z-b.z,d=dx*dx+dz*dz,r=hole.r
   if(d<r*r*1.8){
    // The lip pulls slow balls in. Only a fast glancing hit can rattle out.
    let limit=r-(b.r-R)*.43-max(0,speed-2.05)*.006
    if(d<limit*limit){end(s,b,hole.goal?'cup':'scratch',emit);return}
    b.vx+=dx*DT*10;b.vz+=dz*DT*10
   }
  }
 }
 hitObstacles(b,h,s,player,emit)
 if(b.y<.052)for(const edge of h.edges){
  if(edge.open||b.x<edge.x0||b.x>edge.x1||b.z<edge.z0||b.z>edge.z1)continue
  const q=closest(b,edge.a,edge.b)
  bounce(s,b,q.x,q.z,0,.052,boost===11?.994:f[2],0,0,'rail',emit)
 }
 if(!inside(b,h.poly)){end(s,b,'out',emit);return}
}
function pair(s,a,b,emit){
 const dx=b.x-a.x,dz=b.z-a.z,dy=(b.y+b.r)-(a.y+a.r),r=a.r+b.r
 const d=sqrt(dx*dx+dz*dz+dy*dy)||.00001
 if(d>=r)return
 const x=dx/d,z=dz/d,y=dy/d,sep=(r-d)/2
 a.x-=x*sep;a.z-=z*sep;b.x+=x*sep;b.z+=z*sep
 const vn=(b.vx-a.vx)*x+(b.vz-a.vz)*z+(b.vy-a.vy)*y
 if(vn>=0)return
 const j=-1.94*vn/(1/a.m+1/b.m)
 a.vx-=j*x/a.m;a.vz-=j*z/a.m;b.vx+=j*x/b.m;b.vz+=j*z/b.m
 a.vy=max(0,a.vy-j*y/a.m);b.vy=max(0,b.vy+j*y/b.m)
 touch(s,a,'ball',-vn,emit)
}
export function step(s,h,emit){
 if(!s.moving)return
 s.age+=DT;s.time+=DT*(s.boost===4?0:s.boost===17?.25:1)
 for(let i=0;i<s.b.length;i++){
  if(!s.b[i].gone)interact(s,h,s.b[i],i,emit)
  if(!s.moving)return
 }
 let quiet=true
 for(let i=0;i<s.b.length;i++){
  let a=s.b[i];if(a.gone)continue
  for(let j=i+1;j<s.b.length;j++)if(!s.b[j].gone)pair(s,a,s.b[j],emit)
  if(abs(a.vx)+abs(a.vz)+abs(a.vy)>.024||abs(a.rx)+abs(a.rz)>.042)quiet=false
 }
 s.stop=quiet?s.stop+1:0
 if(s.stop>=5||s.age>13){
  for(let b of s.b)Object.assign(b,{vx:0,vz:0,rx:0,rz:0,vy:0,spin:0})
  s.moving=false;s.outcome='rest'
 }
}
export function validDrop(h,s,p,r=R){
 return inside(p,h.poly)&&h.edges.every(e=>segmentDistance(p,e.a,e.b)>r+.002)
  &&h.pockets.every(q=>dist(p,q)>q.r+.012)
  &&h.zones.every(q=>!wet(q.type)&&q.type!=='Gap'||!inZone(p,q,.015))
  &&h.obs.every((o,i)=>s.broken.includes(i)||dist(o,p)>obstacles[o.type].radius+r)
  &&s.b.every((b,i)=>!i||b.gone||dist(p,b)>2*r+.001)
}
export function recover(h,s){
 let b=s.b[0],p=s.outcome==='water'?s.safe:s.outcome==='rest'?b:s.prev
 if(s.outcome!=='rest'||s.boost===8||s.boost===2||s.ghost>=0||h.obs.some(o=>obstacles[o.type].motion!=='fixed'&&dist(b,o)<=obstacles[o.type].radius+R)){
  let found=validDrop(h,s,p)?p:null
  for(let r=.025;!found&&r<1;r+=.025)for(let k=0;k<24;k++){
   let q=point(p.x+cos(k*Math.PI/12)*r,p.z+sin(k*Math.PI/12)*r)
   if(validDrop(h,s,q)){found=q;break}
  }
  p=found||h.start
 }
 s.b=s.b.map((v,i)=>({...ball(i?v:p),ax:v.ax,ay:v.ay,az:v.az,gone:v.gone,vx:0,vy:0,vz:0,rx:0,rz:0,spin:0}))
 s.b[0].y=0;s.b[0].r=R;s.b[0].m=MASS
}
export function trial(h,state,cmd,trace=false,limit=13.2){
 const s={...state,b:state.b.map(b=>({...b})),taken:[...state.taken],broken:[...state.broken]}
 strike(s,cmd)
 const path=[],b=s.b[0]
 let n=0
 while(s.moving&&s.age<limit){
  if(trace&&n++%3===0)path.push({x:b.x,z:b.z,y:b.y})
  step(s,h)
 }
 if(trace)path.push({x:b.x,z:b.z,y:b.y})
 s.path=path
 return s
}
