import {T,mat,flat,group,part,box,ball,cyl,ring,tile,paint,glow,noise,textMap,shadow,lightSpot,tex,gold,dark,batch,rod} from './art.js'
import {venues,rng} from './catalog.js'
const PI=Math.PI, floor=-.80
export function buildRoom(root,id,quality,own){
 const [name,,base,accent,lamp,sky,key]=venues[id],rand=rng(name),room=group(root),rig=group(room)
 // Separate tall scenery so the table view can cut away obstructing props.
 const ceiling=group(room),bar=group(room)
 const pub=['pub','sports','club','lodge'].includes(key),bright=['mall','club','beach','garden','lodge'].includes(key)
 const brass=gold(),iron=dark(),oak=mat(0xba8b77,.08,.37,tex.wood),warm=flat(lamp),walnut=mat(0xd7bc96,.14,.28,tex.wood)
 const chrome=mat(0xbccbd0,.86,.25),stone=mat(0x635c54),leather=mat(key==='pub'?0x49150d:accent,.11,.36)
 const light=flat(0xffe5a9),light2=flat(0xfffcee)
 const floorMap=own(paint(1536,1536,(c,w,h)=>{
  c.fillStyle='#'+base.toString(16).padStart(6,'0');c.fillRect(0,0,w,h)
  const plank=pub||key==='beach'||key==='roof',size=plank?24:96
  for(let i=0;i<w;i+=size)for(let j=plank?-Math.floor(rand()*180):0;j<h;j+=plank?190:96){
   c.fillStyle=rand()<.45?'#ffd8a11c':'#00000025'
   c.fillRect(i,j,size,plank?190:96)
   c.strokeStyle='#140f0d8c';c.lineWidth=1.6;c.strokeRect(i,j,size,plank?190:96)
   c.strokeStyle='#d5b8a53a';c.lineWidth=.6;c.strokeRect(i+1,j+1,size-2,plank?188:94)
   if(plank)for(let j2=0;j2<14;j2++){c.fillStyle=rand()>.55?'#ffdcaf0b':'#0b000914';c.fillRect(i+rand()*size,j,rand()+.6,190*rand())}
   if(key==='casino'){c.strokeStyle='#eab86266';c.beginPath();c.arc(i+48,j+48,46,0,2*PI);c.stroke()}
  }
  for(let i=0;i<19;i++)glow(c,rand()*w,rand()*h,210,'#03020a55','#05000900')
  noise(c,w,h,17,rand)
 }))
 tile(rig,mat(0x9e7b6b,.03,key==='suite'?.16:.53,floorMap),0,floor,0,19.5,17.4)
 const landscape=own(paint(1536,512,(c,w,h)=>{
  let grad=c.createLinearGradient(0,0,0,h),ss='#'+sky.toString(16).padStart(6,'0')
  grad.addColorStop(0,ss);grad.addColorStop(.59,bright?'#fff1ca':'#ed9074');grad.addColorStop(.8,ss)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  glow(c,1034,239,187,'#ffd990','#ff884600')
  if(['roof','suite','neon','casino'].includes(key)){
   for(let i=0;i<w;){
    const W=rand()*54+16,H=rand()*220+40
    c.fillStyle=rand()<.5?'#191829':'#2b293a';c.fillRect(i,h-H,W,H)
    for(let j=h-H+8;j<h;j+=10)for(let k=i+5;k<i+W-3;k+=7)if(rand()<.39){
     c.fillStyle=rand()<.5?'#e9ba73':'#6887ac';c.fillRect(k,j,3,5)
    }
    i+=W+2
   }
  }else if(key==='beach'){
   c.fillStyle='#219eb0';c.fillRect(0,290,w,222)
   for(let i=0;i<700;i++){c.fillStyle='#e3fffc44';c.fillRect(rand()*w,290+rand()*210,rand()*60,rand()*3)}
  }else{
   for(let k=0;k<4;k++){
    c.beginPath();c.moveTo(0,h)
    for(let i=0;i<=w;i+=3)c.lineTo(i,245+Math.abs(Math.sin(i/120+k))*82+k*46+rand()*12+42*Math.sin(i/55))
    c.lineTo(w,h);c.closePath();c.fillStyle=(key==='lodge'?['#bfced8','#9aafbd','#eaffff','#deecff']:['#89a594','#789659','#537b36','#6a9b45'])[k];c.fill()
   }
  }
  noise(c,w,h,7,rand)
 }))
 const wall=mat(base,.06,.73),panels=mat(accent,.27,.45)
 for(let i=0;i<4;i++){
  let g=group(rig);g.rotation.y=i*PI/2
  let z=i%2?-9.22:-8.35
  if(!['beach','roof','garden'].includes(key))box(g,wall,0,1.4,z,17,4.5,.16)
  tile(g,flat(0xffffff,landscape),0,1.8,z+.12,16.3,4.9,true)
  box(g,oak,0,-.34,z+.2,16.7,.96,.23)
  box(g,brass,0,.145,z+.2,16.7,.048,.29)
  for(let j=-8;j<=8;j+=2){
   box(g,pub?walnut:iron,j,1.54,z+.23,.082,4.75,.17)
   if(i<2&&(key==='lodge'||key==='garden'||key==='mall'))box(ceiling,iron,i%2?0:j,3.62,i%2?j:0,i%2?-2*z:.08,.092,i%2?.08:-2*z)
  }
  if(pub||key==='works'||key==='casino')for(let j=-7;j<=7;j+=2){
   if(i===0&&key!=='pub'||i===1&&j>0)continue
   box(g,wall,j,1.61,z+.25,1.9,3.22,.14)
   for(let y=.4;y<3;y+=.52)box(g,walnut,j,y,z+.33,1.9,.045,.056)
  }
 }
 function stool(g,x,z){
  const o=group(g,x,floor,z)
  for(let [n,m] of [['base',iron],['ring',brass],['leather',leather],['edge',brass]])part(o,'seat_'+n,m)
  shadow(o,0,.004,0,.82,.71,.8)
 }
 function pendant(g,x,z,y=1.14){
  const p=group(g,x,y,z)
  part(p,'lamp_shade',mat(pub?0x0c4235:accent,.55,.27));part(p,'lamp_rim',brass);part(p,'lamp_glow',light)
  const cord=cyl(p,iron,0,1.59,0,.009,2.68,8);cord.userData.cord=true
  lightSpot(p,0,0,.015,.85,.63,lamp,.46,true)
  lightSpot(p,0,floor+.006-y,0,2.6,2.6,lamp,.19)
 }
 function pot(g,x,z,scale=1,palm=false){
  let q=group(g,x,floor,z);q.scale.setScalar(scale)
  cyl(q,mat(0x664334,.13,.48),0,.205,0,.167,.41,16,1.39);cyl(q,iron,0,.413,0,.207,.015,16)
  ring(q,brass,0,.35,0,.222,.012,16)
  if(palm)cyl(q,oak,0,1,0,.08,2,10,.71)
  for(let i=0;i<13;i++){
   let a=i*2.4,b=group(q,0,palm?1.99:.4,0);b.rotation.y=a
   let leaf=ball(b,mat([0x164831,0x426935,0x254636,0x668a37][i%4]),0,palm?.07:.43,palm?.43:.2,.1,8)
   leaf.scale.set(.098,.54+rand()*.19,.04);leaf.rotation.x=palm?1.28:.18+rand()*.9
  }
  shadow(q,0,.005,0,1,.95)
 }
 function sign(g,x,y,z,label,color,w,h){
  let map=own(paint(768,208,(c,W,H)=>{
   c.fillStyle='#100f13';c.fillRect(0,0,W,H);c.strokeStyle=color;c.shadowColor=color;c.shadowBlur=13
   c.lineWidth=4;c.strokeRect(13,13,W-26,H-26);c.strokeRect(24,24,W-48,H-48)
   c.font='italic 1000 106px DM,Arial';c.fillStyle=color;c.textAlign='center';c.fillText(label,W/2,139,W-96);c.fillText(label,W/2,139,W-96)
  }))
  tile(g,flat(0xffffff,map),x,y,z,w,h,true)
  lightSpot(g,x,y,z+.05,w*1.8,h*3,Number('0x'+color.slice(1)),.13,true)
 }
 // Nearby competition tables are simplified models of the other stations.
 const stations=[]
 function table(x,z,a,number){
  const q=group(room,x,0,z);q.rotation.y=a
  for(let sx of [-1,1])for(let sz of [-1,1]){
   part(q,'leg_walnut',oak,sx*1.21,floor,sz*.54)
   part(q,'leg_brass',brass,sx*1.21,floor,sz*.54)
  }
  box(q,oak,0,-.135,0,3.08,.244,1.69)
  box(q,mat(key==='neon'?0x284cbc:0x095845),0,-.015,0,2.97,.03,1.58)
  for(let s of [-1,1]){
   box(q,walnut,0,.011,s*.813,3.15,.1,.14)
   box(q,walnut,1.506*s,.011,0,.14,.1,1.69)
   box(q,brass,0,.065,s*.824,3.11,.008,.009)
   for(let j=-1;j<=1;j++)cyl(q,iron,j*1.433,.062,s*.742,.073,.016,12)
  }
  for(let i=0;i<8;i++)ball(q,mat([0xf3e7ca,0xaf2c16,0x285ba7,0xf9a212][i%4],.06,.22),rand()*2-1,.037,rand()-.5,.037,10)
  shadow(q,0,floor+.007,0,4.5,2.8,.84)
  for(let j of [-1,1])pendant(q,j*.68,0,.93)
  sign(q,0,-.115,.85,'TABLE   '+String(number+1).padStart(2,'0'),'#efc985',.34,.094)
  batch(q)
  stations.push(q)
 }
 const tables=[[0,0],[4.45,0],[4.45,3.7],[0,3.7],[-4.45,3.7],[-4.45,0],[-4.45,-3.7],[0,-6.04],[4.45,-3.7]]
 for(let i=0;i<tables.length;i++)table(...tables[i],0,i)
 const back=group(bar,-.63,0,-2.28);back.rotation.y=-.055
 if(['pub','sports','casino','club','lodge','beach','suite'].includes(key)){
  box(back,oak,0,-.36,0,4.78,.90,.58)
  box(back,walnut,0,.122,0,4.96,.095,.78)
  box(back,brass,0,.071,.33,4.97,.021,.04)
  box(back,warm,0,.028,.30,4.77,.014,.03)
  for(let j=-6;j<=6;j++){
   box(back,brass,j*.39,-.371,.3,.023,.72,.019)
   box(back,walnut,j*.39+.18,-.38,.30,.31,.56,.013)
  }
  rod(back,brass,[-2.38,-.603,.43],[2.38,-.603,.43],.023)
  for(let j=-3;j<=3;j++){stool(back,j*.666,-.004+.632+rand()*.082);lightSpot(back,j*.69,-.27,.351,.85,1.55,lamp,.34,true)}
  let shelves=group(back,0,0,-1.12)
  box(shelves,iron,0,.55,0,4.9,2.78,.14)
  for(let i=0;i<4;i++){
   let y=.07+i*.401
   box(shelves,walnut,0,y,.124,4.85,.044,.26)
   box(shelves,warm,0,y+.027,.21,4.82,.012,.04)
   lightSpot(shelves,0,y+.081,.235,7.5,1,lamp,.36,true)
   for(let k=-20;k<=20;k++){
    if(rand()<.18||abs(k)<6&&i>0)continue
    const bot=group(shelves,k*.115,y+.025,.164)
    bot.scale.set(1,rand()*.57+.78,1)
    part(bot,'bottle_glass',mat([0x31251b,0x364623,0x874114,0xb97529][k*k%3+i&3],.28,.16))
    part(bot,'bottle_label',mat([0xd8b268,0x963f26,0xe8dabb][Math.floor(rand()*3)]));part(bot,'bottle_foil',brass)
   }
  }
  sign(shelves,0,.934,.25,name.toUpperCase(),key==='sports'?'#fd4745':'#ffad59',1.39,.48)
  for(let j=-2;j<=2;j++)pendant(back,j,0,1.22)
  for(let k=0;k<13;k++){
   const ob=group(back,rand()*4.45-2.22,.17,rand()*.4-.17)
   if(k%4===0){part(ob,'bottle_glass',mat(0x80330e,.14,.17));part(ob,'bottle_label',mat(0xead2a1));part(ob,'bottle_foil',brass)}
   else {cyl(ob,mat(0x978370,.54,.2),0,.062,0,.037,.125,14,1.18);cyl(ob,mat(0x5d2805),0,.124,0,.038,.004,14)}
  }
 }else{
  if(key==='works'){
   for(let i=0;i<10;i++){
    box(back,iron,-2.7+i*.58,.34,-.61,.051,2.26,.075)
    rod(back,mat(i%2?0x964015:0xa57d1c,.65,.36),[-3,.1+i*.107,-.8],[3,.1+i*.107,-.8],.046)
    box(back,walnut,-2.5+rand()*5,-.54,-.31,.5,.5,.5)
   }
   sign(back,0,.58,-.54,'BAY 09','#ffb132',1.6,.51)
  }else if(['mall','garden'].includes(key)){
   for(let r of [1.02,.65,.28]){
    cyl(back,mat(0xd1bea1,.15,.31),0,.18-r*.77,0,r,.294)
    cyl(back,mat(0x318da0,.36,.21),0,.33-r*.77,0,r*.948,.017)
    for(let n=0;n<12;n++)cyl(back,flat(0x85ebff,null,.52),.96*r*cos(n*.524),.14-r*.77,.96*r*sin(n*.524),.009,.37,6)
   }
   if(key==='mall')for(let i=0;i<17;i++)box(back,chrome,1.71,-.81+.107*i,-i*.14,.75,.13,.18)
  }else{
   for(let i=-2;i<=2;i++){box(back,leather,i*.7,-.52,0,.68,.41,.67);box(back,leather,i*.7,-.19,-.287,.68,.47,.129);box(back,warm,i*.7,-.68,.34,.69,.023,.015)}
  }
 }
 if(key==='pub'||key==='sports'){
  let darts=group(bar,-3.24,.57,-2.13)
  box(darts,walnut,0,0,-.095,.9,1.28,.094)
  for(let i=0;i<6;i++)cyl(darts,[iron,brass,iron,leather,iron,leather][i],0,0,i*.007,[.33,.32,.295,.225,.18,.04][i],.03,32).rotation.x=PI/2
  for(let i=0;i<6;i++)rod(darts,walnut,[-.55-i*.064,-1.36,0],[-.52-i*.064,.15,-.12],.012)
  let juke=group(bar,2.26,floor,-2.19);juke.rotation.y=-.51
  box(juke,oak,0,.421,0,.63,.84,.39)
  cyl(juke,oak,0,.81,0,.316,.39).rotation.x=PI/2
  ring(juke,warm,0,.794,.20,.276,.022).rotation.x=0
  for(let j of [-1,1])box(juke,warm,j*.277,.47,.2,.035,.64,.025)
  for(let j=0;j<11;j++)box(juke,brass,0,.209+j*.037,.205,.403,.015,.027)
  sign(juke,0,.766,.214,'45 RPM','#61ffbb',.44,.18)
 }
 if(key==='sports'||key==='mall'||key==='neon'){
  for(let k=-2;k<=2;k++)sign(rig,k*2.57,1.38,-7.95,(key==='sports'?['WOLVES   21','FALCONS   09']:['BYTE CLUB','NORTH','WAVE 8','MIRO','INDIGO'])[key==='sports'?abs(k)%2:k+2],k%2?'#83eeff':'#ff54a1',2.3,.93)
 }
 if(key==='club'||key==='lodge'){
  for(let i=0;i<6;i++)for(let j=0;j<4;j++)box(rig,stone,4.5+i*.36,-.618+j*.28,-5.9,.35,.27,.41)
  box(rig,iron,5.4,-.4,-5.65,1.26,.75,.13)
  for(let i=0;i<12;i++)cyl(rig,warm,4.94+i*.081,-.56,-5.52,.087,.19+rand()*.46,6,.01)
  lightSpot(rig,5.37,-.34,-5.35,2.7,2,0xff6909,.91,true)
 }
 if(key==='casino'||key==='suite')for(let u=0;u<36;u++){
  let a=u*2.4,r=.29+.48*rand()
  cyl(ceiling,brass,r*cos(a),2.15,3.71+r*sin(a),.008,1.27,6)
  ball(ceiling,warm,r*cos(a),1.51+r*.51,3.71+r*sin(a),.063,8)
 }
 if(key==='neon'||key==='roof')for(let j=0;j<17;j++){
  box(rig,j%2?warm:flat(0xee37fe),j-8,-.795,0,.008,.005,13)
  box(rig,warm,0,-.792,j-8,16,.005,.008)
 }
 for(let i of [-1,1]){
  pot(bar,i*2.83,-1.36,.79,key==='beach')
  if(pub){
   let q=group(rig,i*2.91,0,1.77)
   cyl(q,walnut,0,-.04,0,.475,.08);cyl(q,iron,0,-.42,0,.085,.73,12)
   stool(q,-.13,-.638);stool(q,.34,.66)
  }
  for(let j=0;j<(key==='garden'?25:6);j++)pot(rig,i*(7.35+rand()*.83),rand()*10-5,.8+rand()*.76,key==='beach')
 }
 const contact=group(room);shadow(contact,0,floor+.007,0,5.61,3.54,.95)
 for(let i of [-1,1])for(let j of [-1,1])shadow(contact,1.47*i,floor+.012,.66*j,.71,.49,.9)
 for(let i of [-1,1])lightSpot(rig,2.52*i,floor+.009,-1.31,2.1,3.46,lamp,.21)
 batch(rig);batch(ceiling);batch(bar)
 room.userData.ceiling=ceiling
 room.userData.bar=bar
 room.userData.tables=tables
 room.userData.stations=stations
 room.userData.contact=contact
 const cords=[]
 room.traverse(o=>{if(o.userData.cord)cords.push(o)})
 room.userData.cords=cords
 return room
}
const {abs,cos,sin}=Math
