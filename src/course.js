import {clamp,rng,point,dist,angle,obstacles,surfaces,zoneNames,shapeNames} from './catalog.js'
import {R,DT,inside,segmentDistance,inZone,wet,board,trial,validDrop} from './physics.js'
const {cos,sin,PI,abs,max,min,hypot}=Math
export function outline(shape,w,h){
 let P
 switch(shape){
 case 3:P=[[-.8,-1],[.8,-1],[1,-.65],[1,.65],[.8,1],[-.8,1],[-1,.65],[-1,-.65]];break
 case 4: case 5:P=Array.from({length:32},(_,i)=>[cos(PI*i/16),sin(PI*i/16)]);break
 case 6:P=[[-1,-.18],[.11,-.18],[.11,-1],[1,-1],[1,1],[-1,1]];break
 case 7:P=[[-1,-1],[-.25,-1],[-.25,-.38],[.25,-.38],[.25,-1],[1,-1],[1,1],[.25,1],[.25,.38],[-.25,.38],[-.25,1],[-1,1]];break
 case 8:P=[[-1,-.8],[-.75,-1],[-.33,-1],[-.14,-.52],[.14,-.52],[.33,-1],[.75,-1],[1,-.8],[1,.8],[.75,1],[.33,1],[.14,.52],[-.14,.52],[-.33,1],[-.75,1],[-1,.8]];break
 case 9:P=[[-1,-1],[-.64,-1],[0,-.46],[.64,-1],[1,-1],[1,1],[.64,1],[0,.46],[-.64,1],[-1,1]];break
 case 10:P=[[-1,-1],[.47,-1],...Array.from({length:16},(_,i)=>[.47+.53*sin((i+1)*PI/16),-cos((i+1)*PI/16)]),[-1,1]];break
 case 11:P=[[-1,-1],[-.2,-1],[-.2,-.16],[.2,-.16],[.2,-1],[1,-1],[1,1],[-1,1]];break
 case 12:P=[[-1,-.05],[-.33,-.05],[.12,-1],[1,-1],[1,.21],[.35,.21],[-.06,1],[-1,1]];break
 case 13:P=[[-1,-.22],[-.26,-1],[.26,-1],[1,-.22],[1,.22],[.26,1],[-.26,1],[-1,.22]];break
 default:P=[[-1,-1],[1,-1],[1,1],[-1,1]]
 }
 return P.map(([x,z])=>point(x*w/2,z*h/2))
}
const obstacle=(type,x,z,a=0,phase=0)=>({type,x,z,a,phase})
const zone=(type,x,z,w,h,a=0)=>({type,x,z,w,h,a})
export function prepare(h){
 h.poly=outline(h.shape,h.w,h.h)
 h.edges=h.poly.map((a,i)=>{
  let b=h.poly[(i+1)%h.poly.length]
  return {a,b,open:h.open.includes(i),x0:min(a.x,b.x)-.06,z0:min(a.z,b.z)-.06,x1:max(a.x,b.x)+.06,z1:max(a.z,b.z)+.06}
 })
 h.pockets=[{...h.cup,goal:true}]
 for(const p of h.other)if(dist(h.cup,p)>.245&&dist(h.start,p)>.25)h.pockets.push({...p,r:.075,goal:false})
 h.portals=[.26,.72].map(t=>point(h.start.x*(1-t)+h.cup.x*t,h.start.z*(1-t)+h.cup.z*t))
 return h
}
export function blank(shape=0,level=2){
 const w=shape===1?2.87:shape===2?4.12:shape===5?2.39:3.44,h=shape===1?1.58:shape===5?2.39:1.8
 const k=[4,5,13].includes(shape),bend=[6,11,12].includes(shape),x=w*.5,z=h*.5
 let start=point(-x*.72,z*(bend?.52:k?.18:.42)),cup={...point(x*(k?.84:.866),z*(k?-.12:-.73)),r:[.156,.136,.119,.105,.093][level]}
 let other=shape<=2?[[-1,-1],[-1,1],[1,-1],[1,1],[0,-1],[0,1]].map(([a,b])=>point(a*(x-.046),b*(z-.047))):[]
 return prepare({w,h,shape,start,cup,other,level,base:'Felt',frame:0,open:[],balls:[],obs:[],zones:[],loot:[],par:3,route:[]})
}
function signature(){
 let h=blank()
 h.start=point(-1.16,.35)
 h.cup={x:1.414,z:-.58,r:.121}
 h.other=h.other.filter(p=>!(p.x>1&&p.z<0))
 h.zones=[zone('Pond',.37,.435,.91,.536,-.10)]
 h.obs=[obstacle(0,-.49,-.385),obstacle(0,.914,.063)]
 h.loot=[{x:.23,z:-.46,id:0}]
 return prepare(h)
}
// The rolling force after initial slip has a closed form estimate. Refine it
// using the same discrete friction steps as the shot integrator.
export function powerFor(d,base='Felt'){
 const [drag,slide]=surfaces[base]
 let v=Math.sqrt(d/((12/49)/slide+(25/98)/drag))
 return clamp((v-.13)/.046,1,100)
}
function free(h,p,extra=.008){
 if(!inside(p,h.poly)||h.edges.some(e=>segmentDistance(p,e.a,e.b)<R+extra))return false
 if(h.obs.some(o=>dist(p,o)<obstacles[o.type].radius+R+extra))return false
 if(h.balls.some(b=>dist(p,b)<R*2+extra))return false
 if(h.pockets.some(q=>!q.goal&&dist(p,q)<q.r+extra))return false
 for(const q of h.zones){
  if(!inZone(p,q,extra))continue
  if(['Bridge','Channel'].includes(q.type)&&abs((p.z-q.z)*cos(q.a)-(p.x-q.x)*sin(q.a))<.117)continue
  return false
 }
 return true
}
function clear(h,a,b){
 const n=Math.ceil(dist(a,b)/.036)
 for(let i=0;i<=n;i++)if(!free(h,point(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n)))return false
 return true
}
// Find a short chain of straight, clear lanes. General custom layouts use a
// grid with line-of-sight simplification when no one-turn solution exists.
export function findPath(h){
 const A=h.start,B=h.cup
 if(!free(h,A)||!free(h,B)||dist(A,B)<.23)return null
 if(clear(h,A,B))return [B]
 let best=1e6,mid
 for(let i=1;i<12;i++)for(let j=1;j<10;j++){
  let p=point((i/12-.5)*h.w,(j/10-.5)*h.h)
  const length=dist(A,p)+dist(B,p)
  if(length>=best||!free(h,p,.036))continue
  if(clear(h,A,p)&&clear(h,p,B)){mid=p;best=length}
 }
 if(mid)return [mid,B]
 const q=[A],visited=new Set(),size=.108
 for(let i=0;i<q.length&&i<1100;i++){
  const p=q[i]
  if(dist(p,B)<.36&&clear(h,p,B)){
   let raw=[B],t=p
   while(t){raw.unshift(point(t.x,t.z));t=t.parent}
   let route=[]
   for(let k=0;k<raw.length-1;){
    let j=raw.length-1
    while(j>k+1&&!clear(h,raw[k],raw[j]))j--
    route.push(raw[j]);k=j
   }
   return route
  }
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   if(!(dx||dz))continue
   const n=point(p.x+dx*size,p.z+dz*size),key=Math.round(n.x/size)*100+Math.round(n.z/size)
   if(!visited.has(key)&&clear(h,p,n)){visited.add(key);n.parent=p;q.push(n)}
  }
 }
 return null
}
export function validate(h,suggested){
 prepare(h)
 let route=suggested&&suggested.every((p,i)=>clear(h,i?suggested[i-1]:h.start,p))?suggested:findPath(h)
 if(!route||route.length>8)return false
 let s=board(h),proof=[]
 for(let i=0;i<route.length;i++){
  const p=route[i],a=s.b[0],last=i===route.length-1,d=dist(a,p)
  let power=powerFor(d+(last?.18:0),h.base),next,cmd,lo=1,hi=100
  for(let j=0;j<10;j++){
   cmd={angle:angle(a,p),power}
   next=trial(h,s,cmd)
   if(next.outcome==='cup'||(!last&&next.outcome==='rest'&&dist(next.b[0],p)<.009))break
   if(next.length<d)lo=power;else hi=power
   power=(lo+hi)/2
  }
  proof.push(cmd)
  if(next.outcome==='cup'){h.route=route.slice(0,i+1).map(t=>point(t.x,t.z));h.proof=proof;return true}
  if(next.outcome!=='rest'||dist(next.b[0],p)>.032)return false
  s=next
 }
 return false
}
export function generate(seed,index,level=2,arcade=true){
 const rand=rng(seed+'@'+index+'#'+level),pick=a=>a[Math.floor(rand()*a.length)],sign=()=>rand()<.5?-1:1
 if(seed==='BREAK01'&&index===0&&level===2){
  const h=signature();if(!arcade)h.loot=[];if(validate(h))return h
 }
 for(let attempt=0;attempt<18;attempt++){
  let pool=level===0?[0,1,3]:level===1?[0,1,2,3,4,10]:shapeNames.map((_,i)=>i)
  const shape=index===0&&level<=2?0:pick(pool)
  let h=blank(shape,level),x=h.w/2,z=h.h/2
  if(shape!==5){h.w*=.94+.12*rand();h.h*=.94+.13*rand();x=h.w/2;z=h.h/2}
  const bend=[6,11,12].includes(shape),narrow=[7,8,9].includes(shape),rounded=[4,5,13].includes(shape)
  h.start.x=-x*(.56+.26*rand());h.start.z=z*(bend?.26+.44*rand():sign()*(.1+rand()*(rounded?.22:.61)))
  h.cup.x=x*(rounded?.70+rand()*.15:.63+rand()*.25)
  h.cup.z=z*(bend?-.33-rand()*.47:sign()*(.07+rand()*(rounded?.17:.69)))
  if(!rounded&&!bend&&shape<=3&&rand()<.26)h.cup={x:rand()<.5?0:x-.11,z:sign()*(z-.105),r:h.cup.r}
  if(shape<=2)h.other=[[-1,-1],[-1,1],[1,-1],[1,1],[0,1],[0,-1]].map(([a,b])=>point(a*(x-.045),b*(z-.045)))
  h.frame=pick([0,1,2,3,4,5])
  if(level&&index)h.base=pick(['Felt','Felt','Tournament','Turf','Hardwood','Carpet','Glass'])
  prepare(h)
  let route=[h.cup]
  if(shape===6)route.unshift(point(x*.47,z*.31))
  else if(shape===11)route.unshift(point(x*.51,z*.52))
  else if(shape===12)route.unshift(point(0,0))
  else if(narrow)route.unshift(point(-x*.5,0),point(x*.5,0))
  else if(level>0&&(index>0||level>=3)&&rand()<.35+.16*level){
   const turn=sign()
   route.unshift(point(-.14*x,turn*z*(rounded?.53:.66)))
   if(level>=3&&rand()<.6)route.splice(1,0,point(.42*x,-turn*z*.5))
  }
  const reserved=[{...h.start,r:.1},...h.pockets.map(p=>({...p,r:p.r+.024}))]
  const lane=(p,r)=>route.every((t,i)=>segmentDistance(p,i?route[i-1]:h.start,t)>r+R+.026)
  const space=(p,r)=>inside(p,h.poly)&&h.edges.every(e=>segmentDistance(p,e.a,e.b)>r+.02)&&reserved.every(q=>dist(q,p)>q.r+r+.04)
  function place(r,kind,fn,tries=52){
   for(let i=0;i<tries;i++){
    let p=point((rand()*2-1)*x,(rand()*2-1)*z)
    if(space(p,r)&&(kind==='loot'||lane(p,r))){fn(p);reserved.push({...p,r});return true}
   }
   return false
  }
  if(route.length>1&&!narrow){
   for(let i=0;i<level+1;i++){
    let t=.3+rand()*.42,p=point(h.start.x*(1-t)+h.cup.x*t,h.start.z*(1-t)+h.cup.z*t),r=.132
    if(space(p,r)&&lane(p,r)){h.obs.push(obstacle(2,p.x,p.z));reserved.push({...p,r});break}
   }
  }
  if(narrow&&level>1){
   h.zones.push(zone('Channel',0,0,.38,z*.69))
   reserved.push({x:0,z:0,r:.34})
  }
  let terrain=['Pond','Water','Fountain','Sand','Ramp','Rough','Ice','Cascade','Turf','Stream']
  if(level>=2)terrain.push('Spinner','Sticky','Channel','Fan','Gap','Slope','Plateau','Rubber','Belt','Magnet','Oil','Island','Seesaw','Ferry','Wave','Lift')
  for(let n=0;n<1+Math.floor(level*.8);n++){
   const type=n===0&&index===0?'Pond':pick(terrain),r=n?.205:.297
   place(r,'zone',p=>h.zones.push(zone(type,p.x,p.z,1.88*r,1.27*r,rand()*PI)))
  }
  for(let n=0;n<level+(index?2:1);n++){
   let type=level===0?pick([0,1,2,10]):level===1?pick([0,2,3,5,8,10,12,15]):Math.floor(rand()*obstacles.length)
   if(level>1&&n===0&&index>0)type=pick([14,15,16,19,20,21,23,40,44,48,52,58,59])
   function put(t){return place(obstacles[t].radius,'obs',p=>h.obs.push(obstacle(t,p.x,p.z,rand()*PI,rand()*PI*2)))}
   if(!put(type)&&n<2)put(0)
  }
  if(level&&rand()<.2+.16*level)for(let i=0;i<1+Math.floor(rand()*level);i++)place(R,'ball',p=>h.balls.push(p))
  if(arcade)for(let i=0;i<1+(level>1?1:0);i++)place(.086,'loot',p=>h.loot.push({...p,id:Math.floor(rand()*20)}))
  if(level>1&&rand()<.55)h.open.push(Math.floor(rand()*h.poly.length))
  if(rand()<.38)[h.start,h.cup]=[point(h.cup.x,h.cup.z),{...h.start,r:h.cup.r}],route=[...route.slice(0,-1).reverse(),h.cup]
  h.par=clamp(1+route.length+Math.round((h.obs.length+h.zones.length*.6)/6),2,6)
  if(validate(h,route))return h
 }
 let safe=blank(0,level);safe.start.z=rand()-.5;safe.obs.push(obstacle(0,-.5,-.62))
 if(!validate(safe))throw Error('No route')
 return safe
}
// AI compares actual forward simulations. Skill controls angular and power error.
export function plan(h,s,skill,seed,inventory=[]){
 const rnd=rng(seed),b=s.b[0],targets=[h.cup,...h.route.slice(0,-1).reverse()]
 let best=Infinity,chosen
 for(let t=0;t<targets.length+9;t++){
  const p=targets[t]||h.cup,d=dist(b,p)
  if(d<.075)continue
  const a=angle(b,p)+(t>=targets.length?(rnd()-.5)*PI*1.25:0)
  let cmd={angle:a,power:clamp(powerFor(d+(t===0?.2:0),h.base)*(t>=targets.length?.43+rnd()*.83:1),4,97),shot:t>=targets.length&&t%3===0?6:0}
  if(t>=targets.length&&inventory.length&&rnd()<.5)cmd.boost=inventory[Math.floor(rnd()*inventory.length)]
  if(cmd.boost===14)cmd.boost=-1
  let out=trial(h,s,cmd),pos=out.b[0]
  let score=out.outcome==='cup'?-2:out.outcome!=='rest'?6:dist(pos,h.cup)+(clear(h,pos,h.cup)?0:2.7)+.15*dist(pos,p)
  if(score<best){chosen=cmd;best=score}
  if(best<0)break
 }
 chosen.angle+=(rnd()-.5)*(.28*(1-skill)+.012)
 chosen.power=clamp(chosen.power*(1+(rnd()-.5)*.39*(1-skill)),1,100)
 return chosen
}
export function parseHole(data){
 const finite=(n,l=-6,r=6)=>{if(!Number.isFinite(n)||n<l||n>r)throw Error('Invalid coordinate or setting');return n}
 const id=(n,len)=>{if(!Number.isInteger(n))throw Error('Invalid type');return finite(n,0,len-1)}
 const pt=p=>point(finite(p.x),finite(p.z))
 const list=(a,fn)=>{if(!Array.isArray(a)||a.length>64)throw Error('Too many parts');return a.map(fn)}
 const name=(n,arr)=>{if(!arr.includes(n))throw Error('Unknown surface');return n}
 let h=blank(id(data.shape,shapeNames.length),id(data.level,5))
 Object.assign(h,{start:pt(data.start),cup:{...pt(data.cup),r:finite(data.cup.r,.07,.2)},base:name(data.base,Object.keys(surfaces)),w:finite(data.w,1.5,5),h:finite(data.h,1.15,3),
  par:id(data.par,10)||1,frame:id(data.frame,6),other:list(data.other,pt),open:list(data.open,n=>id(n,h.poly.length)),balls:list(data.balls,pt),
  zones:list(data.zones,q=>({...pt(q),w:finite(q.w,.05,4),h:finite(q.h,.05,3),type:name(q.type,zoneNames),a:finite(q.a,-10,10)})),
  obs:list(data.obs,q=>({...pt(q),type:id(q.type,obstacles.length),a:finite(q.a,-10,10),phase:finite(q.phase,-10,10)})),
  loot:list(data.loot,q=>({...pt(q),id:id(q.id,20)}))})
 prepare(h)
 if(!validate(h))throw Error('No clear simulated route for this hole.')
 return h
}
