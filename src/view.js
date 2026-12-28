import {T,mat,flat,group,part,box,ball,cyl,ring,tile,paint,noise,shadow,lightSpot,tex,gold,dark,kit,unpack,batch,clean,clearMaps,reflection} from './art.js'
import {WebGPURenderer} from 'three/webgpu'
import {buildTable} from './table.js'
import {buildRoom} from './room.js'
import {venues,clamp,rng,boosts} from './catalog.js'
import {R,trial} from './physics.js'
const {PI,cos,sin,atan2,abs,min,max,hypot}=Math, V=(...a)=>new T.Vector3(...a)
export const cameras=['Table','Overhead','Cue','First person','Free orbit','Follow','Walk']
export const cueColors=[0x6d2713,0x3b1c11,0xc9965f,0x8e2216,0x17191f,0xf2da96,0x191721,0x4e535d,0x333840,0x060b14,0x516074,0x142833,0xd19439,0xffeecd,0x7d1438,0x343157,0x0a7f66,0xb9cccf,0xfc478b,0xe7fc41,0x1094ae,0xf7765f,0xe9ecff,0xb80f7f,0x12f8e7,0x4c71ff,0xf12758,0xb664ed,0xa8845e,0x109a88]
function makeBall(g,color,style,letters,own){
 const map=own(paint(512,256,(ctx,w,h)=>{
  ctx.fillStyle=style===1?'#fbfaf1':color;ctx.fillRect(0,0,w,h)
  if(style===1){ctx.fillStyle=color;ctx.fillRect(0,80,w,96)}
  if(style===4){
   const rand=rng('agate')
   for(let i=0;i<84;i++){
    ctx.strokeStyle=rand()>.5?'#ffffff56':'#00000048';ctx.lineWidth=rand()*5;ctx.beginPath()
    for(let x=0;x<=w;x+=3)ctx.lineTo(x,i*4+22*sin(.034*x+i*.16)+rand()*3)
    ctx.stroke()
   }
  }
  for(let x of [64,192,320,448]){
   ctx.fillStyle=letters?'#fffaeb':'#c53123'
   ctx.beginPath();ctx.arc(x,128,letters?32:8,0,PI*2);ctx.fill()
   if(letters){ctx.font='1000 37px DM';ctx.textAlign='center';ctx.fillStyle='#152231';ctx.fillText(letters,x,141,55)}
  }
  for(let y of [10,246]){ctx.fillStyle='#cf271b';ctx.fillRect(0,y-3,w,6)}
  noise(ctx,w,h,4,rng(99))
 }))
 const m=mat(0xffffff,style===2?.83:.09,.102,map,style===3?{opacity:.51,transparent:true}:{})
 const p=ball(g,m,0,0,0,R,40)
 return p
}
function cue(g,id){
 let stick=group(g)
 const fore=mat(cueColors[id],id>=6?.55:.17,.26),trim=gold()
 const mm={tip:mat(0x33566b),ivory:mat(0xfff2d5),ash:id>=6&&id<=11?mat(0x41404b,.34,.27):mat(0xf2cb91,.12,.35),fore,leather:dark(),trim,cap:fore}
 for(const [n,m] of Object.entries(mm))part(stick,'cue_'+n,m)
 for(let i=0;i<2+id%5;i++)cyl(stick,fore,0,.14+i*.025,0,.0109,.006,18)
 for(let i=0;i<3;i++)cyl(stick,trim,0,.26+i*.012,0,.0116,.005,18)
 if(id>=28)stick.scale.y=.79
 stick.scale.x=stick.scale.z=1.16
 return stick
}
export async function createView(canvas,glb,quality){
 kit();unpack(glb)
 let renderer,api='WebGL 2'
 const useGPU=!!navigator.gpu&&!location.search.includes('webgl')
 if(useGPU){
  try{
   const adapter=await navigator.gpu.requestAdapter()
   if(adapter&&(!adapter.info?.isFallbackAdapter||location.search.includes("forcegpu"))){
    renderer=new WebGPURenderer({canvas,antialias:true,alpha:false})
    await renderer.init();api=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
   }
  }catch(err){console.warn('WebGPU initialization failed',err);renderer=null}
 }
 if(!renderer)renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.009,52)
 const sceneRig=group(scene),roomMaps=new Set(),tableMaps=new Set(),clubMaps=new Set()
 const roomTex=t=>(roomMaps.add(t),t),tableTex=t=>(tableMaps.add(t),t),clubTex=t=>(clubMaps.add(t),t)
 scene.environment=reflection();scene.environmentIntensity=.42
 const ambient=new T.HemisphereLight(0xfff1d9,0x945940,0.69),key=new T.DirectionalLight(0xffeed5,1.93),rim=new T.DirectionalLight(0xb9dcff,.62)
 key.position.set(-2,6,-2);rim.position.set(3,2,-4);scene.add(ambient,key,rim)
 const barLamp=new T.PointLight(0xffb355,3.8,4.8,2)
 barLamp.position.set(-.72,1,-2.23);scene.add(barLamp)
 let station=0,tableX=0,tableZ=0,prevX=0,prevZ=0,nextX=4.45,nextZ=0
 let venue=-1,room,table,club,h,conf,balls,stick,zoom=1,mode=0,yaw=0,pitch=.85,pan=V(),walk=V(0,.87,1.68),walkPitch=-.33,cut=true
 const keys=new Set(),ray=new T.Raycaster(),plane=new T.Plane(V(0,1,0),0)
 let shadowSetting=0,size=1,samples=0,fps=60,auto=true,barTime=0,lastCheck=0
 function resize(){
  camera.aspect=innerWidth/innerHeight
  const cap=[.82,1,1.35,1.65,2][quality]
  const ratio=min(devicePixelRatio*(quality>=3?1.3:1),cap,Math.sqrt([.89,1.65,2.65,3.8,6.1][quality]*1e6/(innerWidth*innerHeight)))
  renderer.setPixelRatio(max(.49,ratio*size));renderer.setSize(innerWidth,innerHeight,false)
  camera.updateProjectionMatrix()
 }
 window.addEventListener('resize',resize);resize()
 function setQuality(q,adapt=true,shadow=0){
  quality=q;size=1;samples=0;auto=adapt;resize()
  shadowSetting=shadow
  let resolution=shadow===0?[0,0,1024,1536,2048][q]:[0,0,1024,2048][shadow]
  renderer.shadowMap.enabled=resolution>0
  key.castShadow=!!resolution
  if(resolution){
   const params=key.shadow
   if(params.map&&resolution!==params.mapSize.x){params.map.dispose();params.map=null}
   params.mapSize.set(resolution,resolution)
   Object.assign(params.camera,{near:.1,far:15,left:-2.9,right:2.9,bottom:-2.9,top:2.9})
   params.camera.updateProjectionMatrix()
   params.normalBias=.003;params.bias=-.0003;params.radius=2
   renderer.shadowMap.type=T.PCFShadowMap
  }
 }
 function shadows(obj){
  obj.traverse(o=>{
   if(!o.isMesh||o.material.transparent||o.material.isMeshBasicMaterial)return
   o.receiveShadow=true
   o.castShadow=o.geometry.type!=='ShapeGeometry'&&o.geometry.type!=='PlaneGeometry'
  })
 }
 function setHole(hole,config){
  h=hole;conf=config
  if(venue!==conf.venue||quality!==conf.quality){
   if(room){clean(room);clearMaps(roomMaps)}
   venue=conf.venue
   scene.background=new T.Color(venues[venue][5])
   scene.fog=new T.Fog([0,4,3,8,11].includes(venue)?0x140f13:venues[venue][5],6.8,22)
   room=buildRoom(sceneRig,venue,quality,roomTex)
   barLamp.color.setHex(venues[venue][4])
  }
  const sites=room.userData.tables
  station=config.index%sites.length
  const [x,z]=sites[station]
  prevX=tableX-x;prevZ=tableZ-z;tableX=x;tableZ=z
  const destination=sites[(station+1)%sites.length]
  nextX=destination[0]-x;nextZ=destination[1]-z
  room.position.set(-x,0,-z)
  room.userData.stations.forEach((table,i)=>table.visible=i!==station)
  room.userData.contact.position.set(x,0,z)
  barLamp.position.set(-.72-x,1,-2.23-z)
  if(table){clean(table.root);clearMaps(tableMaps)}
  table=buildTable(sceneRig,h,conf,tableTex);shadows(table.root)
  equip(conf)
  zoom=1;pan.set(0,0,0);guideKey='';cut=true
 }
 function equip(config){
  conf={...conf,...config}
  if(club){clean(club);clearMaps(clubMaps)}
  club=group(sceneRig)
  balls=[h.start,...h.balls].map((p,i)=>{
   let color=i?['#c93c22','#f1bc24','#2d4ecb','#773887'][(i-1)%4]:conf.color
   let obj=makeBall(club,color,i?i%2:conf.style,i?String(i+1):conf.initials,clubTex)
   let contact=shadow(club,0,.003,0,R*3.12,R*2.78,.88)
   let outer=shadow(club,0,.002,0,R*5.1,R*3.6,.49)
   return {obj,contact,outer}
  })
  stick=cue(club,conf.cue);shadows(club)
 }
 const guide=group(sceneRig),aimMat=flat(0xfbfff6,null,1,{depthTest:false}),dotGeo=new T.SphereGeometry(1,8,6)
 const dots=new T.InstancedMesh(dotGeo,aimMat,360)
 dots.frustumCulled=false;dots.renderOrder=15;guide.add(dots)
 const ghost=ring(guide,flat(0xffffff,null,.9,{depthTest:false}),0,.006,0,R,.0034),first=ring(guide,flat(0xffffff,null,.8,{depthTest:false}),0,.006,0,.025,.003)
 ghost.renderOrder=66;first.renderOrder=66
 const halo=ring(guide,flat(0xffffff,null,.79),0,.004,0,.072,.002)
 const cueShade=shadow(sceneRig,0,.002,0,1,.041,.52)
 const aGlow=ring(sceneRig,flat(0xcef967,null,.85),0,.004,0,.077,.004)
 let guideKey='',guideTime=-2,lastPreview
 function updateGuide(s,cmd,help,time){
  const key=[cmd.angle,cmd.power,cmd.shot,cmd.sx,cmd.sy,cmd.boost,s.b[0].x,s.b[0].z,help,s.broken.length].join(';')
  if(guideKey===key&&(!h.obs.some(o=>o.type>5)||time-guideTime<.085))return
  guideKey=key;guideTime=time
  let b=s.b[0],limit=cmd.boost===13?14:cmd.shot===7?6:[6,4.6,3.38,1.8,.85][h.level]
  let pred=trial(h,s,cmd,true,help?limit:.14);lastPreview=pred
  const path=pred.path,matrix=new T.Matrix4()
  let dist=.095,n=0,carried=0,total=0,maxLen=cmd.boost===13?24:cmd.shot===7?9:[8,5.3,3.45,1.55,.83][h.level]
  if(!help)maxLen=.27
  let end=path[0]
  for(let i=1;i<path.length&&n<350;i++){
   const a=path[i-1],b=path[i],len=hypot(b.x-a.x,b.z-a.z,b.y-a.y)
   if(len>.29)continue
   while(dist<=len&&n<350&&total+dist<=maxLen){
    const k=dist/len,r=(total+dist<.24?.006:.0057)
    matrix.makeScale(r,r,r);matrix.setPosition(a.x+(b.x-a.x)*k,.014+a.y+(b.y-a.y)*k,a.z+(b.z-a.z)*k)
    dots.setMatrixAt(n++,matrix)
    dist+=total+dist<.23?.009:.042
   }
   total+=len;dist-=len;end=b
   if(total>=maxLen)break
  }
  dots.count=n;dots.instanceMatrix.needsUpdate=true
  halo.position.set(b.x,.004,b.z)
  const danger=help&&['water','out','scratch'].includes(pred.outcome)&&total<maxLen
  ghost.visible=help;ghost.position.set(end.x,end.y+.013,end.z)
  ghost.material.color.setHex(danger?0xff623e:pred.outcome==='cup'&&total<maxLen?0xccff65:0xffffff)
  first.visible=!!(help&&pred.first&&pred.length<maxLen)
  if(first.visible)first.position.set(pred.first.x,pred.first.y+.016,pred.first.z)
 }
 const drops=Array.from({length:22},()=>ball(sceneRig,flat(0x9df2ff),0,0,0,.008,7))
 let splashStart=-3,splashP
 function splash(p,t){splashStart=t;splashP={...p}}
 let lastMode=0
 function cameraMode(n){
  if(mode!==n)lastMode=mode
  mode=n;zoom=1;pan.set(0,0,0);yaw=0;pitch=.86
  if(n===6){walk.set(0,.87,1.69);walkPitch=-.33}
 }
 let smoothTarget=V(),moveStart=-20,moveDir=1
 function fly(t,dir=1){moveStart=t;moveDir=dir;cut=true}
 function updateCam(s,cmd,opt,dt,t){
  let b=s.b[0],pos=V(),target=V(),fov=30,aspect=camera.aspect,wide=aspect>1.05
  let m=opt.replay?5:opt.follow&&s.moving&&mode!==6?5:mode
  let w=h.w+.42,d=h.h+.42,el=m===1?1.57065:m===4?pitch:.826,az=m===4?yaw:0
  const K=Math.tan(PI/12),fill=wide?.82:.924
  const portrait=aspect<.825&&(m===0||m===1)
  if(portrait){
   az=-PI/2
   if(m===0)el=1.179
   ;[w,d]=[d,w]
  }
  const elevated=m===0||m===1||m===4&&pitch>.34
  room.userData.ceiling.visible=!elevated
  room.userData.bar.visible=!(elevated&&(station>=6||m===4&&cos(yaw)<-.3))
  for(let cord of room.userData.cords)cord.visible=!elevated
  scene.fog.near=6.8;scene.fog.far=22
  if(m===0||m===1||m===4){
   let distance=max(w/(2*K*aspect*fill)+d/2*cos(el),d*sin(el)/(2*K*(wide?.617:portrait?.592:.53))+d/2*cos(el))
   if(m===4)distance+=abs(sin(yaw))*.64
   const vertical=wide?.129:0
   distance/=zoom
   scene.fog.near=max(6.8,distance+1.8);scene.fog.far=scene.fog.near+16
   target.copy(pan);target.z=pan.z+vertical*distance*K/sin(el)
   pos.set(sin(az)*cos(el),sin(el),cos(az)*cos(el)).multiplyScalar(distance).add(target)
   if(t-moveStart<1.55){
    let u=clamp((t-moveStart)/1.55,0,1),f=1-u*u*(3-2*u)
    pos.x+=prevX*f;target.x+=prevX*f;pos.z+=prevZ*f;target.z+=prevZ*f
    pos.y+=sin(u*PI)*1.46;pos.z-=sin(u*PI)*.48
   }
  }else if(m===6){
   let x=Number(keys.has('d'))-Number(keys.has('a')),z=Number(keys.has('s'))-Number(keys.has('w'))
   const next=walk.clone().addScaledVector(V(x*cos(yaw)+z*sin(yaw),0,z*cos(yaw)-x*sin(yaw)),dt*1.86)
   if(!room.userData.tables.some(([x,z])=>abs(x-tableX-next.x)<1.72&&abs(z-tableZ-next.z)<1.016))walk.copy(next)
   walk.x=clamp(walk.x,-8.35-tableX,8.35-tableX);walk.z=clamp(walk.z,-7.66-tableZ,7.66-tableZ)
   pos.copy(walk);target.copy(pos).add(V(-sin(yaw)*cos(walkPitch),sin(walkPitch),-cos(yaw)*cos(walkPitch)));fov=68
  }else{
   let a=cmd.angle,back=m===2?1.41:m===3?.47:1.84,up=m===2?.81:m===3?.176:1.17
   if(m===5){a+=opt.replay?.92+.43*sin(t):.54;back=opt.replay?1.22:1.86}
   pos.set(b.x-back*cos(a)/zoom,up/zoom+.085,b.z-back*sin(a)/zoom)
   let f=m===2?.46:m===3?.89:.29
   target.set(b.x+f*cos(a),.05+b.y*.53,b.z+f*sin(a));fov=m===2?49:m===3?48:54
  }
  let k=cut?1:1-Math.exp(-dt*(m===6?30:10))
  camera.position.lerp(pos,k);smoothTarget.lerp(target,k);camera.fov+=(fov-camera.fov)*k
  camera.lookAt(smoothTarget);camera.updateProjectionMatrix();camera.updateMatrixWorld();cut=false
 }
 function drag(dx,dy,panning=false){
  if(mode===6){yaw-=dx*.005;walkPitch=clamp(walkPitch-dy*.005,-1.49,1.31);return}
  if(mode!==4)cameraMode(4)
  if(panning){
   pan.x=clamp(pan.x-(dx*cos(yaw)+dy*sin(yaw))*.003/zoom,-2,2)
   pan.z=clamp(pan.z-(dy*cos(yaw)-dx*sin(yaw))*.003/zoom,-1.4,1.4)
  }else{yaw-=dx*.007;pitch=clamp(pitch+dy*.006,.083,1.56)}
 }
 function getPoint(x,y){
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
  const hit=ray.ray.intersectPlane(plane,V())
  return hit?{x:hit.x,z:hit.z}:null
 }
 function project(p,y=.05){
  const v=V(p.x,y,p.z).project(camera);return {x:(v.x+1)*.5*innerWidth,y:(1-v.y)*.5*innerHeight}
 }
 function render(s,cmd,opt,dt,t){
  updateCam(s,cmd,opt,dt,t)
  const b=s.b[0]
  let facing=atan2(camera.position.x-smoothTarget.x,camera.position.z-smoothTarget.z)
  table.animate(s,t,facing,cmd.boost,Math.asin(clamp((camera.position.y-smoothTarget.y)/camera.position.distanceTo(smoothTarget),-1,1)))
  balls.forEach(({obj,contact,outer},i)=>{
   const a=s.b[i];obj.visible=outer.visible=contact.visible=!!a&&!a.gone
   if(!obj.visible)return
   let fall=i===0&&opt.fall||0
   obj.position.set(a.x,a.y+a.r+.001-fall*fall*.27,a.z);obj.rotation.set(a.ax+1.29,a.ay+.61,a.az+.31)
   obj.scale.setScalar(a.r*(1-(opt.fall&&s.outcome!=='out'?fall*.95:0)))
   if(i===0&&conf.style===5)obj.material.color.setHSL((t*.24)%1,.84,.66)
   contact.position.set(a.x,.003,a.z);outer.position.set(a.x+.021,.002,a.z+.013)
   contact.visible=contact.visible&&a.y<.046&&!fall;outer.visible=outer.visible&&!fall
  })
  const aiming=!s.moving&&!opt.hide&&mode!==6
  stick.visible=aiming;guide.visible=aiming;cueShade.visible=aiming&&!renderer.shadowMap.enabled
  aGlow.visible=cmd.boost>=0&&!opt.hide
  if(aGlow.visible){aGlow.position.set(b.x,b.y+.01,b.z);aGlow.material.color.set(boosts[cmd.boost][3])}
  if(aiming){
   let offset=.064+.0011*cmd.power-(opt.strike||0)*(.024+.0011*cmd.power)
   let away=V(-cos(cmd.angle),cmd.shot===6?.44:.108,-sin(cmd.angle)).normalize()
   stick.position.set(b.x,b.r+.002+cmd.sy*.023,b.z).addScaledVector(away,offset)
   stick.quaternion.setFromUnitVectors(V(0,1,0),away)
   // Clip the cue shadow against the nearest rail in the direction of the butt.
   let length=1.45
   for(const edge of h.edges){
    let dx=edge.b.x-edge.a.x,dz=edge.b.z-edge.a.z
    let det=away.x*dz-away.z*dx
    if(Math.abs(det)<.000001)continue
    let x=edge.a.x-b.x,z=edge.a.z-b.z,u=(x*dz-z*dx)/det,v=(x*away.z-z*away.x)/det
    if(v>=0&&v<=1&&u>0)length=min(length,u)
   }
   cueShade.scale.set(max(.001,length-offset),.043,1)
   cueShade.position.set(b.x+away.x*(length+offset)/2+.015,.002,b.z+away.z*(length+offset)/2+.021)
   cueShade.rotation.set(-PI/2,0,-cmd.angle,'XYZ')
   updateGuide(s,cmd,opt.preview,t)
  }
  let sp=t-splashStart
  for(let j=0;j<drops.length;j++){
   let o=drops[j];o.visible=sp>=0&&sp<.6
   if(o.visible)o.position.set(splashP.x+cos(j*2.4)*sp*.38,sp*(.94+(j%6)*.14)-3.32*sp*sp,splashP.z+sin(j*2.4)*sp*.4)
  }
  renderer.render(scene,camera)
  if(dt>0&&dt<.2){fps=.94*fps+.06/dt;samples++}
  if(auto&&samples>90&&t-lastCheck>5){
   let next=clamp(size+(fps<32?-.12:fps>55?.06:0),.64,1)
   if(next!==size){size=next;resize()}
   lastCheck=t
  }
 }
 return {render,setHole,setQuality,equip,getPoint,project,drag,fly,splash,keys,cameraMode,
  zoomBy:d=>zoom=clamp(zoom*d,.62,3.65),get mode(){return mode},get api(){return api},get preview(){return lastPreview},
  get fps(){return Math.round(fps)},get walked(){return hypot(walk.x-nextX,walk.z-nextZ)<2.18},
  get walkHint(){
   if(this.walked)return 'Arrived · Start next hole'
   const x=nextX-walk.x,z=nextZ-walk.z
   const dir=atan2(x*cos(yaw)-z*sin(yaw),-x*sin(yaw)-z*cos(yaw))
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(dir*4/PI)+8)%8]
   return arrow+'  Table '+((station+1)%9+1)+' · '+hypot(x,z).toFixed(1)+' m'
  },get room(){return room}}
}
