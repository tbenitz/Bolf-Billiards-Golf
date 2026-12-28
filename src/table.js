import {T,mat,flat,group,part,box,ball,cyl,ring,tile,mesh,paint,glow,noise,textMap,shadow,lightSpot,tex,gold,dark,batch,rod,clothMap,polygon} from './art.js'
import {obstacles,dist,angle,point,boosts,surfaces,rng} from './catalog.js'
import {pose,R,wet,roundZone,deck,closest} from './physics.js'
const {PI,cos,sin,min,max,hypot,abs}=Math
const white=0xfff7d5,lime=0xc1fa50
export function buildTable(root,h,conf,own){
 const table=group(root),rig=group(table),brass=gold(),ebony=dark(),ivory=mat(white,.18,.23),black=flat(0x030608)
 const frame=[mat(0xac8060,.14,.32,tex.wood),mat(0x1f2c3b,.44,.31),mat(0xcf9b6e,.14,.35,tex.light),mat(0xc4c2b7,.18,.19,tex.light),mat(0x315170,.64,.165),mat(0x201718,.2,.23,tex.wood)][h.frame]
 let color=conf.cloth===-1?({Tournament:1,Turf:5,Carpet:2,Hardwood:6,Glass:4}[h.base]||0):conf.cloth
 const felt=own(clothMap(color,[896,1536,2048,2304,2560][conf.quality]))
 const fabric=mat(0xffffff,0,.87,felt)
 if(conf.quality>=2){fabric.bumpMap=tex.grain;fabric.bumpScale=.002}
 const cushion=mat([0x0b4637,0x104871,0x741934,0x422467,0x162744,0x3f5328,0x83311e][color],0,.9)
 const trim=h.frame===4?flat(0x6ae7ff):brass
 polygon(rig,h.poly,fabric,0,h.w,h.h)
 polygon(rig,h.poly,ebony,-.176,h.w,h.h).material.side=T.DoubleSide
 const sub=group(rig)
 for(const edge of h.edges){
  const {a,b,open}=edge,len=dist(a,b),dir=angle(a,b),p=group(sub,(a.x+b.x)/2,0,(a.z+b.z)/2)
  p.rotation.y=-dir
  if(open){
   box(p,ebony,0,-.089,0,len,.17,.018)
   for(let i=-len/2+.03;i<len/2;i+=.078)box(p,flat(0xff653e),i,.003,.018,.044,.003,.022).rotation.y=.4
   continue
  }
  const curve=h.shape===4||h.shape===5||h.shape===10&&len<.25
  const side=h.pockets.filter(q=>dist(q,closest(q,a,b))<.065&&dist(q,a)>.16&&dist(q,b)>.16)
  const startHole=h.pockets.some(q=>dist(q,a)<.105),endHole=h.pockets.some(q=>dist(q,b)<.105)
  const cuts=side.map(q=>(q.x-p.position.x)*cos(dir)+(q.z-p.position.z)*sin(dir)).sort((a,b)=>a-b)
  let start=-len/2+(startHole?.131:curve?-.024:0)
  for(const f of [...cuts,len/2+(endHole?-.131:curve?.024:0)+.101]){
   let end=f-.101,l=end-start
   if(l>.006){
    const q=group(p,start+l/2,0,0)
    for(const [n,m] of [['wood',frame],['apron',frame],['nose',cushion],['inlay',trim]])part(q,'rail_'+n,m).scale.x=l
    box(q,ebony,0,-.186,-.175,l,.013,.028)
    box(q,trim,0,-.049,-.19,l,.006,.01)
    let count=Math.round(l/.41)
    for(let j=0;j<count;j++){
     let d=box(q,ivory,((j+.5)/count-.5)*l,.034,-.119,.021,.003,.021)
     d.rotation.y=PI/4
    }
    for(let k=0;k<5;k++)box(q,flat(0x061416,null,.17-k*.029,{depthWrite:false}),0,.001,.004+k*.007,l,.0009,.0083)
   }
   start=f+.101
  }
  if(!curve){
   let r=startHole?.147:.095
   cyl(p,frame,-len/2-r*.38,-.068,-.071,r+.029,.20,32)
   cyl(p,trim,-len/2-r*.38,.018,-.071,r+.033,.034,32)
   cyl(p,ebony,-len/2-r*.38,.034,-.071,r+.022,.009,32)
   for(let k=0;k<3;k++)cyl(p,trim,-len/2-r*.38+cos(k*1.54)*r,.041,-.071-sin(k*1.54)*r,.006,.004,8)
  }
  for(const t of cuts){
   box(p,brass,t,.016,-.12,.202,.032,.151)
   box(p,ebony,t,.027,-.109,.186,.017,.148)
   box(p,frame,t,-.075,-.082,.21,.168,.19)
  }
  if(len>1.2&&b.x<a.x){
   let plaque=own(textMap('F O U N D R Y    •    Nº  8','#fbe4a3','#2b1f17',64,'900',720,100))
   box(p,brass,0,-.103,-.196,.431,.066,.01)
   tile(p,flat(0xffffff,plaque),0,-.103,-.203,.417,.056,true).rotation.y=PI
   for(let i of [-1,1])cyl(p,brass,i*.175,-.104,-.203,.006,.006,12).rotation.x=PI/2
  }
 }
 for(let i of [-1,1])for(let j of [-1,1]){
  let x=i*h.w*([4,5,13].includes(h.shape)?.309:.411),z=j*h.h*([4,5,13].includes(h.shape)?.301:.363)
  if((h.shape===6||h.shape===12)&&i<0&&j<0)z=.1
  if(h.shape===12&&i>0&&j>0)z=.046
  for(let [partName,m] of [['walnut',frame],['brass',trim],['block',frame]])part(rig,'leg_'+partName,m,x,-.8,z)
 }
 let flag,halo,banner
 for(const q of h.pockets){
  let r=q.r,p=group(rig,q.x,0,q.z)
  const drop=q.goal?.009:.042
  cyl(p,ebony,0,.005,0,r+.022,drop*2,48)
  cyl(p,black,0,drop+.006,0,r,.009,48)
  ring(p,q.goal?flat(lime):brass,0,drop+.009,0,r+.008,.009)
  ring(p,mat(0x241b15,.11,.4),0,drop+.011,0,r-.003,.0065)
  if(!q.goal)continue
  lightSpot(p,0,.012,0,r*4,r*4,lime,.22)
  halo=ring(table,flat(lime,null,.42,{depthWrite:false}),q.x,.012,q.z,r+.039,.002)
  flag=group(table,q.x,0,q.z)
  const height=.481
  shadow(p,.014,.003,.066,.085,.32,.32)
  cyl(flag,flat(0xf3ffcf),0,height/2,0,.006,height,12)
  for(let k=0;k<4;k++)cyl(flag,ebony,0,.049+k*.072,0,.0068,.032,12)
  ball(flag,brass,0,height+.006,0,.013)
  const map=own(paint(320,180,(c,w,h)=>{
   c.fillStyle='#c2fa46';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(90,30,194,8);c.lineTo(316,16);c.lineTo(261,90);c.lineTo(316,163);c.quadraticCurveTo(119,194,0,162);c.fill()
   c.fillStyle='#173418';c.font='italic 1000 124px DM,Arial';c.textAlign='center';c.fillText(String(conf.index+1),126,133)
  }))
  banner=tile(flag,flat(0xffffff,map,1,{alphaTest:.5,side:T.DoubleSide}),.123,height-.077,0,.244,.16,true)
 }
 const movers=[],water=[]
 for(let i=0;i<h.zones.length;i++)buildZone(table,h.zones[i],i,f=>water.push(f),own,conf.quality)
 batch(rig)
 for(let o of h.obs){
  const q=group(table),body=group(q),obs=obstacles[o.type]
  const col=obs.motion==='fixed'?0xd23822:0xea8620
  for(const [x,z,l,r,a,ht] of obs.parts){
   const p=group(body,x,0,z);p.rotation.y=-a
   if(l===0){
    const scale=group(p);scale.scale.set(r/.096,ht/.12,r/.096)
    for(const [n,m] of [['base',ebony],['band',mat(col,.15,.32)],['red',mat(col,.31,.23)],['top',brass],['screw',ebony]])part(scale,'pin_'+n,m)
    ring(scale,ivory,0,.083,0,.089,.006)
    for(let j=0;j<8;j++)box(scale,ivory,.048*cos(j*PI/4),.115,.048*sin(j*PI/4),.012,.002,.012).rotation.y=PI/4
   }else{
    for(let k of [-1,1]){
     cyl(p,ebony,k*l*.5,ht*.5,0,r,ht,16)
     cyl(p,brass,k*l*.5,ht,0,r*.86,.007,16)
     cyl(p,ebony,k*l*.5,ht+.004,0,r*.36,.007,6)
    }
    box(p,ebony,0,ht*.5,0,l,ht,r*2)
    box(p,mat(col,.31,.26),0,ht*.54,0,l,ht*.39,r*2.04)
    box(p,brass,0,ht-.002,0,l,.006,r*1.67)
    for(let i=-l/2+.027;i<l/2-.018;i+=.05)box(p,ebony,i,ht+.002,0,.021,.003,r*1.45).rotation.y=.38
   }
   shadow(p,.012,.0025,.021,l+r*3.7,r*3.6,.69)
  }
  if(['rot','flip','swing'].includes(obs.motion))cyl(body,brass,0,.062,0,.027,.127,16)
  batch(body)
  movers.push(q)
 }
 const pickups=h.loot.map(q=>{
  let p=group(table,q.x,0,q.z),token=group(p,0,.128,0),color=Number('0x'+boosts[q.id][3].slice(1))
  ring(p,flat(color,null,.85),0,.003,0,.071,.003)
  lightSpot(p,0,.004,0,.36,.26,color,.42)
  lightSpot(token,0,0,-.004,.39,.35,color,.32,true)
  ring(token,flat(color),0,0,0,.084,.006).rotation.x=0
  let map=own(paint(128,128,c=>{
   c.fillStyle='#fffcea';c.beginPath()
   if(q.id===0||q.id===7){
    c.moveTo(74,1);c.lineTo(16,72);c.lineTo(53,72);c.lineTo(42,127);c.lineTo(113,49);c.lineTo(74,49);c.lineTo(92,1)
   }else{
    for(let i=0;i<8;i++){let a=i*PI/4,r=i%2?25:60;c.lineTo(64+r*cos(a),64+r*sin(a))}
   }
   c.fill()
  }))
  tile(token,flat(0xffffff,map,1,{side:T.DoubleSide,alphaTest:.42}),0,0,.002,.119,.119,true)
  return {p,token}
 })
 const portals=h.portals.map(q=>ring(table,flat(0xba83ff),q.x,.006,q.z,.088,.008))
 return {root:table,animate(state,time,yaw,selected,elevation){
  for(let i=0;i<movers.length;i++){
   let p=pose(h.obs[i],state.time),q=movers[i]
   q.position.set(p.x,p.y,p.z);q.rotation.y=-p.a
   q.visible=!state.broken.includes(i)&&state.ghost!==i||(!state.broken.includes(i)&&!state.moving)
  }
  pickups.forEach(({p,token},i)=>{p.visible=!state.taken.includes(i);token.position.y=.123+.023*sin(time*2.53+i);token.rotation.order="YXZ";token.rotation.y=yaw+.32*sin(time*2);token.rotation.x=-max(0,elevation-.42)})
  for(let o of portals)o.visible=selected===18||state.moving&&state.boost===18
  halo.scale.setScalar(1+.058*sin(time*3.25));halo.material.opacity=.42+.23*sin(time*3.25)
  flag.rotation.y=yaw+.06*sin(time*2);banner.rotation.x=-max(0,elevation-.49)*.93
  for(let f of water)f(time,state.time)
 }}
}
function buildZone(root,q,id,anim,own,quality){
 const g=group(root,q.x,.001,q.z);g.rotation.y=-q.a
 const type=q.type,w=q.w,h=q.h,isWet=wet(type),round=roundZone(type),rand=rng(type+id),brass=gold()
 if(isWet){
  const map=own(paint(512,320,(c,w,h)=>{
   c.save();c.scale(1,h/w)
   const grad=c.createRadialGradient(256,256,1,256,256,round?259:379)
   grad.addColorStop(0,'#084560');grad.addColorStop(.55,'#0c86a1');grad.addColorStop(.82,'#34c5c8');grad.addColorStop(.98,'#71d7c1');grad.addColorStop(1,'#226c66')
   c.fillStyle=grad;c.fillRect(0,0,w,w);c.restore()
   for(let i=0;i<390;i++){
    let x=rand()*w,y=rand()*h;c.strokeStyle='rgba(172,250,255,'+rand()*.42+')';c.lineWidth=.6+rand()*2;c.beginPath()
    c.moveTo(x,y);c.quadraticCurveTo(x+6,y-4,x+rand()*43+8,y+rand()*4);c.stroke()
   }
   noise(c,w,h,18,rand)
  }))
  let m=mat(0x35c1ed,.08,.35,map,{transparent:true,opacity:.96})
  if(round){
   const c=new T.CircleGeometry(1,72);c.rotateX(-PI/2)
   let water=mesh(g,c,m,0,.003,0);water.scale.set(w/2,1,h/2);water.userData.owned=true
   const rim=ring(g,mat(0xb89c62,.5,.32),0,.003,0,1,.026,72);rim.scale.set(w/2,h/2,.38)
   let n=Math.floor((w+h)*25)
   for(let i=0;i<n;i++){
    let a=(i+.28*rand())*2*PI/n,r=.017+rand()*.028
    let stone=ball(g,mat([0x6f655c,0x47423d,0x595142,0x685744,0x928267][i%5],.05,.65),w*.495*cos(a),.008,h*.495*sin(a),r,9)
    stone.scale.set(1.4*r,r*.74,r*.94);stone.rotation.y=-a-PI/2
    if(i%6===0||i===2)for(let j=0;j<9;j++){
     let x=stone.position.x+(rand()-.5)*.06,z=stone.position.z+(rand()-.5)*.045
     let b=cyl(g,mat([0x689843,0x7fa536,0x344d1b][j%3]),x,.039,z,.009,.05+rand()*.094,5,.04)
     b.rotation.x=rand()-.5;b.rotation.z=rand()-.5
    }
   }
   if(type==='Island')cyl(g,mat(0x7aa13d),0,.009,0,w*.24,.019,38).scale.z=h*.24
   if(type==='Pond'||type==='Water')for(let i=0;i<6;i++){
    let a=rand()*1.5+(i>2?2.5:0),r=(.05+.044*rand())*h
    cyl(g,mat(0x619e3c),.33*w*cos(a),.009,.33*h*sin(a),r,.006,12)
    if(i%2===0)for(let j=0;j<6;j++){
     const b=ball(g,mat(0xffafbb),.33*w*cos(a)+.011*cos(j*1.05),.017,.33*h*sin(a)+.011*sin(j*1.05),.009,8)
     b.scale.y=.012
    }
   }
  }else{
   tile(g,m,0,.003,0,w,h)
   for(let s of [-1,1])box(g,brass,0,.005,s*h*.5,w,.012,.013)
  }
  const waves=[]
  for(let j=0;j<4;j++){
   const wave=ring(g,flat(0xd8ffff,null,.27,{depthWrite:false}),w*(rand()-.5)*.5,.007,h*(rand()-.5)*.49,h*.096,.0016,24);waves.push(wave)
  }
  anim(t=>{waves.forEach((o,i)=>{let k=(t*.43+i*.26)%1;o.scale.set(k*1.83+.28,k+.25,1);o.material.opacity=.36})})
  if(type==='Fountain'||type==='Cascade'){
   let jets=[]
   for(let j=0;j<22;j++)jets.push(ball(g,flat(0xc6faff,null,.75),0,0,0,.006,7))
   anim(t=>jets.forEach((b,i)=>{let k=(t*1.6+i*.054)%1;b.position.set(.103*k*cos(i*2.4),.48*k*(1-k),.103*k*sin(i*2.4))}))
  }
  if(type==='Current'||type==='Stream'){
   let boat=group(g);box(boat,mat(0xc45d26),0,.017,0,.087,.027,.039);cyl(boat,flat(white),0,.058,0,.032,.063,3,.01)
   anim(t=>boat.position.x=sin(t*1.67)*w*.33)
  }
 }
 if(deck(q,0)!==null){
  let bridge=group(g)
  const n=Math.ceil(w/.055)
  for(let i=0;i<n;i++){
   let slat=group(bridge,(i-(n-1)/2)*w/n,0,0)
   slat.scale.set(w/n/.054,1,min(1,h/.32))
   part(slat,'slat_board',mat(0xbd8043,.08,.56));part(slat,'slat_bolt',brass)
  }
  batch(bridge);anim((t,clock)=>bridge.position.z=deck(q,clock)*h/2)
 }
 if(isWet||type==='Bridge'){batch(g);return}
 const color=surfaces[type]?.[3]||({Gap:'#100e0c',Fan:'#159eba',Belt:'#e57d28',Magnet:'#b62674',Ramp:'#d39b48',Spinner:'#397cc8'})[type]||'#956a39'
 const map=own(paint(384,256,(c,w,h)=>{
  c.fillStyle=color;c.fillRect(0,0,w,h);c.strokeStyle=type==='Gap'?'#ff6329':'#ffffff77';c.lineWidth=8;c.strokeRect(0,0,w,h)
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(67+i*101,44);c.lineTo(124+i*101,125);c.lineTo(67+i*101,212);c.stroke()}
  c.fillStyle='#151819ba';c.fillRect(51,99,282,59);c.fillStyle='#fff';c.font='900 42px DM,Arial';c.textAlign='center';c.fillText(type.toUpperCase(),192,145,265)
  noise(c,w,h,type==='Sand'?65:13,rand)
 }))
 const m=mat(0xffffff,.03,.69,map,{side:T.DoubleSide})
 if(round){
  const circle=new T.CircleGeometry(1,32);circle.rotateX(-PI/2)
  let o=mesh(g,circle,m,0,.004,0);o.scale.set(w/2,1,h/2);o.userData.owned=true
  anim((t,clock)=>{if(type==='Spinner')map.center.set(.5,.5),map.rotation=clock})
 }else if(['Ramp','Plateau','Seesaw','Wave','Lift','Slope'].includes(type)){
  const plane=new T.PlaneGeometry(w,h,24,1);plane.rotateX(-PI/2)
  let o=mesh(g,plane,m,0,.002,0);o.userData.owned=true
  const update=(t,clock)=>{
   const pos=plane.attributes.position
   for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)*2/w
    let y=type==='Ramp'?.046*(1+u):type==='Slope'?.034*(1+u):type==='Wave'?.03*(1+sin(u*5)):type==='Lift'?.059*(1+sin(clock*2.8)):type==='Seesaw'?.047*(1+u*sin(clock*2)):.076*min(1,3*(1-abs(u)))
    pos.setY(i,y)
   }
   pos.needsUpdate=true;plane.computeVertexNormals()
  }
  update(0,0);if(type==='Seesaw'||type==='Lift')anim(update)
  if(type==='Ramp')box(g,brass,w/2,.045,0,.009,.092,h)
 }else tile(g,m,0,.005,0,w,h)
}

