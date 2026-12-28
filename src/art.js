import * as T from 'three'
import {rng} from './catalog.js'
export {T}
const geometries=new Map(),materials=new Map(),library={}
const pi=Math.PI
const geom=(key,fn)=>{if(!geometries.has(key))geometries.set(key,fn());return geometries.get(key)}
export function unpack(glb){
 // Read the tightly packed, unskinned primitives of the Bob kit.
 let v=new DataView(glb),n=v.getUint32(12,true)
 const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(glb,20,n)))
 function attr(id){
  const a=gltf.accessors[id],b=gltf.bufferViews[a.bufferView],size={VEC3:3,VEC2:2,SCALAR:1}[a.type]
  const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  return new T.BufferAttribute(new Type(glb,n+28+(a.byteOffset||0)+(b.byteOffset||0),size*a.count),size)
 }
 for(let node of gltf.nodes){
  const g=new T.BufferGeometry(),p=gltf.meshes[node.mesh].primitives[0]
  g.setIndex(attr(p.indices));g.setAttribute('position',attr(p.attributes.POSITION));g.setAttribute('normal',attr(p.attributes.NORMAL))
  let uv=[],a=g.attributes.position
  for(let i=0;i<a.count;i++)uv.push(a.getX(i)*.78+.5,a.getZ(i)*3.5+a.getY(i)*3.1+.72)
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(node.name.startsWith("rail_"))g.rotateY(Math.PI)
  library[node.name]=g
 }
}
export function mat(color,metalness=0,roughness=.65,map=null,extra={}){
 let key=[color,metalness,roughness,map?.uuid,JSON.stringify(extra)].join('-')
 if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,metalness,roughness,map,...extra}))
 return materials.get(key)
}
export function flat(color,map=null,opacity=1,extra={}){
 let key=['f',color,map?.uuid,opacity,JSON.stringify(extra)].join('-')
 if(!materials.has(key))materials.set(key,new T.MeshBasicMaterial({color,map,opacity,transparent:opacity<1,toneMapped:false,...extra}))
 return materials.get(key)
}
export function group(parent,x=0,y=0,z=0){
 const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
}
export function mesh(g,shape,m,x=0,y=0,z=0){
 let o=new T.Mesh(shape,typeof m==='object'?m:mat(m));o.position.set(x,y,z);g.add(o);return o
}
export const part=(g,name,m,x=0,y=0,z=0)=>mesh(g,library[name],m,x,y,z)
export function box(g,m,x,y,z,w,h,d){
 const o=mesh(g,geom('b',()=>new T.BoxGeometry()),m,x,y,z)
 o.scale.set(w,h,d);return o
}
export function cyl(g,m,x,y,z,r,h,n=32,top=1){
 const o=mesh(g,geom('c'+n+'-'+top,()=>new T.CylinderGeometry(top,1,1,n)),m,x,y,z)
 o.scale.set(r,h,r);return o
}
export function ball(g,m,x,y,z,r,n=24){
 const o=mesh(g,geom('s'+n,()=>new T.SphereGeometry(1,n,Math.floor(n*.65))),m,x,y,z)
 o.scale.setScalar(r);return o
}
export function ring(g,m,x,y,z,r,t,n=48){
 const o=mesh(g,geom('r'+r+'-'+t+'-'+n,()=>new T.TorusGeometry(r,t,8,n)),m,x,y,z);o.rotation.x=-pi/2;return o
}
export function tile(g,m,x,y,z,w,h,upright=false){
 const o=mesh(g,geom('p',()=>new T.PlaneGeometry()),m,x,y,z)
 o.scale.set(w,h,1);if(!upright)o.rotation.x=-pi/2;return o
}
export function paint(w,h,fn,repeat=false){
 const c=document.createElement('canvas');c.width=w;c.height=h
 let ctx=c.getContext('2d');fn(ctx,w,h)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
export function noise(ctx,w,h,amt,rand,grain=false){
 const data=ctx.getImageData(0,0,w,h),buf=data.data
 for(let i=0;i<buf.length;i+=4){
  const k=i/4,y=k/w|0,x=k%w
  const d=(rand()+rand()-1+(grain?((x+y)%3===0?.22:-.1):0))*amt
  buf[i]+=d;buf[i+1]+=d;buf[i+2]+=d
 }
 ctx.putImageData(data,0,0)
}
export function glow(ctx,x,y,r,from,to='rgba(0,0,0,0)'){
 let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,from);g.addColorStop(1,to)
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
}
export function textMap(str,fg,bg=null,size=88,font='bold',w=768,h=144){
 return paint(w,h,(c,w,h)=>{
  if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
  c.font=font+' '+size+'px "DM",Arial,sans-serif';c.fillText(str,w/2,h/2,w*.96)
 })
}
export const colors=[['#051e1c','#045b4e','#168965'],['#071e31','#095380','#1b8eb1'],['#2f0d1c','#82203f','#ba4a52'],['#200d35','#53367f','#9369ca'],['#060c1a','#152745','#375476'],['#182318','#3e6941','#88ae73'],['#2b1310','#8f4226','#bc7044']]
export function clothMap(color=0,w=1536){
 let h=w/2
 return paint(w,h,(c,w,h)=>{
  let rand=rng('worsted')
  const pal=colors[color]
  c.save();c.scale(1,.6)
  let shade=c.createRadialGradient(w*.5,h*.56,0,w*.5,h*.79,w*.61)
  shade.addColorStop(0,pal[2]);shade.addColorStop(.6,pal[1]);shade.addColorStop(1,pal[0])
  c.fillStyle=shade;c.fillRect(0,0,w,h*2)
  glow(c,w*.215,h*.98,w*.365,'#73ffcb1f','#54e3ca00');glow(c,w*.815,h*.69,w*.42,'#5effd224','#22bcfa00')
  c.restore()
  for(let i=0;i<3300;i++){
   c.fillStyle=rand()<.5?'#eefaff0b':'#0309220e'
   c.fillRect(rand()*w,rand()*h,rand()*1.5+.5,rand()*3)
  }
  c.strokeStyle='#d4fff330';c.lineWidth=1.4
  c.beginPath();c.moveTo(.235*w,0);c.lineTo(.235*w,h);c.stroke()
  c.beginPath();c.arc(.235*w,h/2,h*.181,Math.PI/2,Math.PI*1.5);c.stroke()
  c.fillStyle='#eefbe680';c.beginPath();c.arc(.235*w,h/2,4,0,Math.PI*2);c.fill()
  // Faded maker's mark under the weave
  c.fillStyle='#052d2825';c.textAlign='center';c.font='italic 1000 '+Math.round(w*.032)+'px DM,Arial'
  c.fillText('CUE GOLF',w*.5,h*.523)
  c.font='700 '+Math.round(w*.009)+'px DM,Arial';c.fillText('F O U N D R Y    •    S P O R T',w*.5,h*.564)
  for(let y=0;y<h;y+=3){c.fillStyle='#0107090a';c.fillRect(0,y,w,1)}
  noise(c,w,h,29,rand,true)
 })
}
function woodMap(light=false){
 return paint(1024,256,(c,w,h)=>{
  let r=rng('fiddleback')
  c.fillStyle=light?'#c38454':'#693217';c.fillRect(0,0,w,h)
  for(let n=0;n<1200;n++){
   let y=r()*h,drift=(r()-.5)*5
   c.strokeStyle=r()<.51?'#20080425':'#ffb4601d'
   c.lineWidth=r()*1.45;c.beginPath()
   for(let x=0;x<=w;x+=8)c.lineTo(x,y+Math.sin(x*.006+y*.07)*4+3*Math.sin(x*.012+y*.021)+drift*Math.cos(.012*x))
   c.stroke()
  }
  noise(c,w,h,12,r)
 },true)
}
export const tex={}
export function kit(){
 tex.wood=woodMap();tex.light=woodMap(true)
 tex.shadow=paint(128,128,c=>{
  let g=c.createRadialGradient(64,64,1,64,64,63)
  for(let [x,y] of [[0,.95],[.42,.77],[.69,.38],[.86,.13],[1,0]])g.addColorStop(x,'rgba(0,0,0,'+y+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 tex.flare=paint(128,128,c=>{glow(c,64,64,63,'#ffffff88','#ffffff00');glow(c,64,64,29,'#ffffffee','#ffffff00')})
 tex.grain=paint(256,256,(c,w,h)=>{c.fillStyle='#777';c.fillRect(0,0,w,h);noise(c,w,h,186,rng(566),true)},true)
 tex.grain.colorSpace=T.NoColorSpace;tex.grain.repeat.set(7,4)
}
export function shadow(g,x,y,z,w,d,opacity=.6){
 return tile(g,flat(0x09090b,tex.shadow,opacity,{transparent:true,depthWrite:false}),x,y,z,w,d)
}
export function lightSpot(g,x,y,z,w,d,col,opacity=.45,up=false){
 return tile(g,flat(col,tex.flare,opacity,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}),x,y,z,w,d,up)
}
export function batch(g){
 const clusters=new Map(),inverse=g.matrixWorld.clone()
 g.updateWorldMatrix(true,true);inverse.copy(g.matrixWorld).invert()
 g.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.userData.cord)return
  const key=o.geometry.uuid+o.material.uuid
  if(!clusters.has(key))clusters.set(key,[])
  clusters.get(key).push(o)
 })
 for(const group of clusters.values()){
  if(group.length<2)continue
  const inst=new T.InstancedMesh(group[0].geometry,group[0].material,group.length)
  const tmp=new T.Matrix4()
  group.forEach((o,i)=>{inst.setMatrixAt(i,tmp.multiplyMatrices(inverse,o.matrixWorld));o.removeFromParent()})
  g.add(inst)
 }
}
export function clean(g){
 g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.owned)o.geometry.dispose()})
 g.removeFromParent()
}
export function clearMaps(maps){
 for(let [k,m] of materials)if(maps.has(m.map)){materials.delete(k);m.dispose()}
 for(let t of maps)t.dispose()
 maps.clear()
}
export function reflection(warm=true){
 // Floating point panoramic light probe with fluorescent strips and pendant lights.
 const w=256,h=128,data=new Float32Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let u=x/w,v=y/h,d=(x+y*w)*4
  const band=(v>.66&&v<.709&&x%51<33)?5:0
  const source=((x-79)**2/1300+(y-94)**2/45<1||(x-189)**2/800+(y-101)**2/32<1)?9:0
  const ceiling=(v>.5?.29:.053)+(v>.44&&v<.5&&x%22<10?.62:0)
  data[d]=ceiling+band+source;data[d+1]=ceiling*.93+band*(warm?.66:.93)+source
  data[d+2]=ceiling*.94+band*(warm?.38:1.26)+source;data[d+3]=1
 }
 const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
 t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;return t
}
export function polygon(g,pts,m,y,w,h){
 const shape=new T.Shape(pts.map(p=>new T.Vector2(p.x,-p.z)))
 let b=new T.ShapeGeometry(shape);b.rotateX(-pi/2)
 const uv=b.attributes.uv,p=b.attributes.position
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/w+.5,.5-p.getZ(i)/h)
 let o=mesh(g,b,m,0,y,0);o.userData.owned=true;return o
}
export const gold=()=>mat(0xe5a543,.67,.225),dark=()=>mat(0x171717,.34,.38)
export function rod(g,m,a,b,r,n=12){
 const A=new T.Vector3(...a),B=new T.Vector3(...b),mid=A.clone().lerp(B,.5)
 const o=cyl(g,m,mid.x,mid.y,mid.z,r,A.distanceTo(B),n)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return o
}
