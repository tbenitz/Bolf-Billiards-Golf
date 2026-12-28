import {shapeNames,frameNames,obstacles,zoneNames,surfaces,boosts,dist,point,clamp,cloth,newSeed,venues} from './catalog.js'
import {pose,wet,roundZone,segmentDistance} from './physics.js'
import {blank,parseHole,validate,generate,prepare} from './course.js'
import {copy} from './match.js'
import {$,esc,field,btn,tool,icon,select,showPanel,download,pad,row} from './ui.js'
const {cos,sin,PI,min,max,abs}=Math
const tools=['Start','Target','Obstacle','Hazard or platform','Power-up','Other ball','Wrong pocket','Open / close rail','Erase']
export function createEditor(app){
 let course={name:'My Course',holes:[blank()],venue:0,cloth:-1},ix=0,toolIndex=2,variant=0,rotation=0,scale=1,history=[],ok=true,hover,prev
 const h=()=>course.holes[ix]
 function saveStep(){history.push(copy(h()));if(history.length>48)history.shift()}
 function present(){
  const a=h()
  const choices=toolIndex===2?obstacles.map(o=>o.name):toolIndex===3?zoneNames:toolIndex===4?boosts.map(b=>b[0]):null
  let settings=field('Table shape',select('shape',shapeNames,a.shape))+field('Frame',select('frame',frameNames,a.frame))+
    field('Surface',select('base',Object.keys(surfaces),a.base,true))+field('Par',select('par',[1,2,3,4,5,6,7,8,9],a.par,true))
  let toolsHTML=field('Place on table',select('brush',tools,toolIndex))+(choices?field('Part',select('variant',choices,variant)):'')+
   ([2,3].includes(toolIndex)?field('Rotation · '+rotation+'°','<input id="rotate" aria-label="Rotation" type="range" min="0" max="345" step="15" value="'+rotation+'">'):'')+
   (toolIndex===3?field('Size',select('scale',['Small','Medium','Large'],scale)):'')+
   '<div class="flex">'+btn('edUndo',icon('undo',16)+' Undo','chip')+btn('edClear','Clear','chip')+btn('edRandom','Generate','chip')+'</div>'
  const top=`<div class="bar"><div class="flex">${tool('edPrev','back','Previous hole')}<b>Hole ${pad(ix+1)} / ${pad(course.holes.length)}</b>${tool('edNext','right','Next hole')}</div><div class="flex">${btn('edAdd','+ Hole','chip')+btn('edDuplicate','Duplicate','chip')+btn('edRemove','Remove','chip')}</div></div>`
  const lower=`<div class="grid quad">${field('Course name','<input id="edName" maxlength="36" value="'+esc(course.name)+'">')+field('Venue',select('edVenue',venues.map(v=>v[0]),course.venue))+field('Felt',select('edCloth',['Venue default',...cloth],course.cloth+1))+field('Fill to',select('edLength',[9,18],course.holes.length<=9?9:18,true))}</div>
  <div class="bar"><div class="flex">${btn('edFill','Fill course','chip')+btn('edShelf','Course library','chip')+btn('edSave','Save','chip')+btn('edExport','Export','chip')+btn('edImport','Import','chip')}</div><div class="flex">${btn('edTest','Test hole','secondary')+btn('edPlay','Play course','primary')}</div></div>
  <input id="library" type="file" accept=".json,application/json">`
  showPanel('Course builder',`<div class="editor"><div>${top}<canvas id="editor" width="1100" height="556" aria-label="Click to place the selected item"></canvas><p id="verdict"></p><div class="grid quad" style="margin-top:14px">${settings}</div></div><div>${toolsHTML}<p class="note">Click to place. Erase with right-click. Changing shape starts a fresh table.</p></div></div>${lower}`,'huge','home')
  const canvas=$('#editor')
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
   let r=canvas.getBoundingClientRect(),p=point((e.clientX-r.left-r.width*.5)*1100/r.width/factor(),(e.clientY-r.top-r.height*.5)*556/r.height/factor())
   place(p,e.button===2?8:toolIndex)
  }
  confirm()
 }
 function factor(){return min(990/h().w,482/h().h)}
 function place(p,t){
  const a=h(),id=variant,ang=rotation*PI/180
  if(abs(p.x)>a.w/2+.09||abs(p.z)>a.h/2+.09)return
  if(t!==7&&t!==8&&!insideEditor(p,a)){app.toast('Choose a spot on the felt');return}
  saveStep()
  const target=[a.obs,a.zones,a.loot,a.balls,a.other]
  if(t===8){
   let best=.29,item
   for(let k of target)for(let n=0;n<k.length;n++){
    const d=dist(p,k[n]);if(d<best){best=d;item=[k,n]}
   }
   if(item)item[0].splice(item[1],1)
  }else if(t===7){
   let near=a.edges.map(e=>segmentDistance(p,e.a,e.b)),i=near.indexOf(min(...near))
   a.open=a.open.includes(i)?a.open.filter(j=>j!==i):[...a.open,i]
  }else if(t===0)a.start=p
  else if(t===1)a.cup={...p,r:a.cup.r}
  else if(target[t-2].length>=48)app.toast('Limit of 48 parts in this category')
  else if(t===2)a.obs.push({...p,type:id,a:ang,phase:0})
  else if(t===3)a.zones.push({...p,type:zoneNames[id],a:ang,w:[.27,.52,.8][scale],h:[.22,.36,.54][scale]})
  else if(t===4)a.loot.push({...p,id})
  else if(t===5)a.balls.push(p)
  else if(t===6)a.other.push(p)
  confirm()
 }
 function insideEditor(p,a){
  let hit=false
  for(const e of a.edges){
   let {a,b}=e
   if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)hit=!hit
  }
  return hit
 }
 function confirm(){
  let a=h()
  ok=validate(a)
  $('#verdict').innerHTML=ok?'<span class="good">Playable · '+a.proof.length+' simulated '+(a.proof.length===1?'shot':'shots')+' to target</span>':'<span class="bad">No verified route. Move objects away from the start, cup or shot lane.</span>'
  draw()
 }
 function draw(){
  let a=h(),c=$('#editor').getContext('2d'),k=factor()
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1100,556);c.translate(550,278);c.scale(k,k)
  c.beginPath();a.poly.forEach(p=>c.lineTo(p.x,p.z));c.closePath();c.fillStyle='#11634f';c.fill()
  c.lineCap='round'
  function line(p,q,w,col){c.beginPath();c.moveTo(p.x,p.z);c.lineTo(q.x,q.z);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function disc(p,r,col){c.beginPath();c.arc(p.x,p.z,r,0,2*PI);c.fillStyle=col;c.fill()}
  for(const e of a.edges)line(e.a,e.b,e.open?.016:.073,e.open?'#ff5e33':'#ae7c4c')
  for(const q of a.zones){
   c.save();c.translate(q.x,q.z);c.rotate(q.a)
   c.fillStyle=wet(q.type)?'#229dc6':surfaces[q.type]?.[3]||'#905534'
   if(roundZone(q.type)){c.beginPath();c.ellipse(0,0,q.w/2,q.h/2,0,0,2*PI);c.fill()}else c.fillRect(-q.w/2,-q.h/2,q.w,q.h)
   c.font='.063px DM, sans-serif';c.textAlign='center';c.fillStyle='#fff';c.fillText(q.type,0,.02,q.w*.87);c.restore()
  }
  for(const o of a.obs){
   const b=pose(o,0)
   c.save();c.translate(b.x,b.z);c.rotate(b.a)
   for(const [x,z,l,r,t] of obstacles[o.type].parts){
    let dx=l/2*cos(t),dz=l/2*sin(t)
    line(point(x-dx,z-dz),point(x+dx,z+dz),2*r,obstacles[o.type].motion==='fixed'?'#d75237':'#f6ad42')
    disc(point(x,z),.021,'#f5d384')
   }
   c.restore()
  }
  if(ok){
   let p=a.start;c.setLineDash([.013,.026])
   for(let q of a.route){line(p,q,.011,'#cdff91bb');p=q}
   c.setLineDash([])
  }
  for(let p of a.loot){disc(p,.058,boosts[p.id][3]);disc(p,.032,'#162f2c')}
  for(let p of a.balls)disc(p,.043,'#56a1df')
  for(let p of a.pockets){disc(p,p.r+.015,p.goal?'#c0ff55':'#957d53');disc(p,p.r,'#081412')}
  disc(a.start,.047,'white')
 }
 function change(e){
  let {id,value}=e.target,a=h(),v=Number(value)
  switch(id){
   case 'brush':toolIndex=v;variant=0;present();break
   case 'variant':variant=v;break
   case 'rotate':rotation=v;e.target.previousElementSibling.textContent='Rotation · '+v+'°';break
   case 'scale':scale=v;break
   case 'shape':saveStep();course.holes[ix]=blank(v);present();break
   case 'frame':case 'base':case 'par':saveStep();a[id]=id==='base'?value:v;confirm();break
   case 'edName':course.name=value;break
   case 'edVenue':course.venue=v;break
   case 'edCloth':course.cloth=v-1;break
   case 'library':if(e.target.files.length)load(e.target.files[0]);break
  }
 }
 async function load(file){
  try{
   if(file.size>1500000)throw Error('Course file is too large')
   let obj=JSON.parse(await file.text())
   if(!Array.isArray(obj.holes)||obj.holes.length<1||obj.holes.length>18||!venues[obj.venue]||!Number.isInteger(obj.venue)||!Number.isInteger(obj.cloth)||obj.cloth< -1||obj.cloth>=cloth.length)throw Error('Invalid course')
   course={name:String(obj.name||'Imported').slice(0,36),venue:obj.venue,cloth:obj.cloth,holes:obj.holes.map(parseHole)}
   ix=0;history=[];present();app.toast('Imported '+course.holes.length+' verified holes')
  }catch(e){app.toast(e.message)}
 }
 function action(a,i){
  if(a==='editor'){present();return}
  if(a==='edUndo'){if(history.length)course.holes[ix]=history.pop();present();return}
  if(a==='edClear'||a==='edRandom'){saveStep();course.holes[ix]=a==='edClear'?blank(h().shape):generate(newSeed(),ix,2);present();return}
  if(a==='edShelf'){
   showPanel('Course library',(app.db.saved.map((c,i)=>row('edLoad-'+i,'flag',esc(c.name),c.holes.length+' holes')).join('')||'<p>No saved courses yet.</p>')+btn('edNew','New course','primary wide'),'','editor')
   return
  }
  if(a==='edLoad'||a==='edNew'){
   course=a==='edLoad'?copy(app.db.saved[i]):{name:'New course',holes:[blank()],venue:0,cloth:-1}
   ix=0;history=[];present();return
  }
  if(a==='edImport'){$('#library').click();return}
  if(a==='edRemove'){
   if(course.holes.length>1)course.holes.splice(ix,1)
   ix=max(0,ix-1);history=[];present();return
  }
  if(!ok){app.toast('Verify this hole first');return}
  let count=course.holes.length
  if(a==='edTest'||a==='edPlay'){
   if(a==='edPlay'&&![9,18].includes(count)){app.toast('Use Fill course to reach 9 or 18 holes');return}
   app.begin({mode:a==='edTest'?'test':'custom',custom:course.holes,practice:a==='edTest'?ix:0,len:count,seed:'CUSTOM-'+newSeed(),venue:course.venue,cloth:course.cloth,limit:a==='edTest'?0:10},[app.db.profile]);return
  }
  if(a==='edSave'){
   course.name=course.name.trim()||'Course '+(app.db.saved.length+1)
   let j=app.db.saved.findIndex(c=>c.name===course.name)
   if(j<0)app.db.saved.push(copy(course));else app.db.saved[j]=copy(course)
   app.save();app.toast('Saved '+course.name);return
  }
  if(a==='edExport'){download('Cue-Golf-course.json',JSON.stringify(course));return}
  if(a==='edFill'){
   const len=Number($('#edLength').value),seed=newSeed()
   while(course.holes.length<len)course.holes.push(generate(seed,course.holes.length,2))
  }
  if(a==='edAdd'||a==='edDuplicate'){
   if(count===18){app.toast('18 holes maximum');return}
   course.holes.splice(ix+1,0,a==='edAdd'?blank():copy(h()));ix++
  }
  if(a==='edNext')ix=(ix+1)%count
  if(a==='edPrev')ix=(ix+count-1)%count
  history=[];present()
 }
 return {action,change}
}
