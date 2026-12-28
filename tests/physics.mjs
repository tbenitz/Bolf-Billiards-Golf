import {test} from 'node:test'
import assert from 'node:assert/strict'
import {point,dist,angle,obstacles,boosts,scoreName,shots,shapeNames,zoneNames} from '../src/catalog.js'
import {DT,board,step,trial,strike,recover,validDrop,inside,pose,R} from '../src/physics.js'
import {blank,prepare,generate,validate,parseHole} from '../src/course.js'
const plain=()=>prepare({...blank(),other:[],start:point(-1,0),cup:{x:1.3,z:.6,r:.11}})
const drive=(h,power=64,add={})=>trial(h,board(h),{power,angle:0,...add},true)
test('Fixed steps, spin and previews match live play for all shot types and item effects',()=>{
 const h=generate('BREAK01',0)
 for(let i=0;i<=boosts.length;i++)for(let shot=0;shot<shots.length;shot++){
  const cmd={angle:-.216,power:68,shot,boost:i-1,sx:.2,sy:.15}
  const s=board(h),prev=trial(h,s,cmd,true)
  assert.equal(s.moving,false)
  strike(s,cmd)
  for(let n=0;s.moving;n++){step(s,h);assert(n<14/DT)}
  assert.deepEqual(prev.b,s.b)
  assert.equal(s.outcome,prev.outcome)
  assert(s.b.every(b=>Number.isFinite(b.x+b.z+b.y)))
 }
})
test('Cushions, gaps and pocket rules',()=>{
 const h=plain()
 assert(drive(h,72).banks>0)
 h.open=[1];prepare(h)
 assert.equal(drive(h,72).outcome,'out')
 h.other=[point(.2,0)];prepare(h)
 assert.equal(drive(h,72).outcome,'scratch')
 h.cup={x:-.2,z:0,r:.106};prepare(h)
 assert.equal(drive(h,72).outcome,'cup')
})
test('One metre of travel on high friction terrain uses up extra energy',()=>{
 const h=plain()
 h.zones=[{type:'Sand',w:1,h:.5,x:-.37,z:0,a:0}]
 const sand=drive(h,31)
 h.zones[0].type='Ice'
 const ice=drive(h,31)
 assert(sand.length<ice.length)
 h.zones[0].type='Pond'
 const water=drive(h,44)
 assert.equal(water.outcome,'water')
 recover(h,water)
 assert(validDrop(h,water,water.b[0]))
 assert.notEqual(drive(h,44,{boost:2}).outcome,'water')
})
test('Collision transfer and backspin change the result',()=>{
 const h=plain()
 h.balls=[point(-.57,0)]
 const straight=drive(h,39),back=drive(h,39,{shot:3}),follow=drive(h,39,{shot:4})
 assert.equal(straight.first.kind,'ball')
 assert(straight.b[1].x>-.43)
 assert(back.b[0].x<follow.b[0].x)
 assert(straight.b[0].x>back.b[0].x)
})
test('Fast boosted strikes cannot cross low static rails on the ground',()=>{
 const h=plain()
 h.obs=[{type:10,x:0,z:0,a:Math.PI/2,phase:0}]
 for(const boost of [-1,0,8]){
  const s=drive(h,100,{boost,shot:1})
  assert.equal(s.first.kind,'bumper')
  assert(s.path.every(p=>p.x<=.001))
 }
 assert(drive(h,64,{boost:16}).broken.includes(0))
 assert(drive(h,68,{boost:1}).path.some(p=>p.x>.14))
 assert(drive(h,67,{shot:6}).path.some(p=>p.x>.14&&p.y>.04))
})
test('Every obstacle and terrain has a finite physical simulation',()=>{
 assert.equal(obstacles.length,60)
 const h=plain()
 for(let i=0;i<obstacles.length;i++){
  const o={type:i,x:0,z:0,a:.12,phase:.6};h.obs=[o]
  assert(Object.values(pose(o,1)).every(Number.isFinite))
  assert(obstacles[i].parts.every(p=>p.length===7&&p[3]>0&&p[5]>0))
  const s=drive(h,63)
  assert(!s.moving&&Number.isFinite(s.length))
 }
 h.obs=[]
 for(let type of zoneNames){
  h.zones=[{type,x:0,z:0,w:.65,h:.4,a:0}]
  const s=drive(h,57)
  assert(!s.moving&&Number.isFinite(s.length))
 }
})
test('900 sampled holes have re-playable routes, deterministic geometry and no out-of-bounds start',()=>{
 const shapes=new Set(),types=new Set()
 for(let d=0;d<5;d++)for(let i=0;i<180;i++){
  let seed='CORNER-'+Math.floor(i/18)
  const h=generate(seed,i%18,d)
  if(i%18===0)assert.deepEqual(h,generate(seed,i%18,d))
  assert(inside(h.start,h.poly)&&inside(h.cup,h.poly))
  shapes.add(h.shape);h.obs.forEach(o=>types.add(o.type))
  let s=board(h)
  for(const c of h.proof)s=trial(h,s,c)
  assert.equal(s.outcome,'cup',seed+' '+d+' '+i)
 }
 assert.equal(shapes.size,shapeNames.length)
 assert(types.size>=55)
})
test('Custom tables round trip, and crossed routes or invalid imports are rejected',()=>{
 const h=blank()
 assert(validate(h))
 const from=parseHole(JSON.parse(JSON.stringify(h)))
 assert.deepEqual(from.cup,h.cup)
 assert.throws(()=>parseHole({...h,start:{x:NaN,z:0}}))
 assert.throws(()=>parseHole({...h,obs:[{x:0,z:0,a:0,phase:0,type:90}]}))
 h.zones.push({type:'Water',x:0,z:0,w:1,h:3,a:0})
 assert.equal(validate(h),false)
})
test('Golf score names',()=>{
 assert.equal(scoreName(1,4),'Hole in one')
 for(let [i,label] of ['Albatross','Eagle','Birdie','Par','Bogey','Double bogey','Triple bogey'].entries())assert.equal(scoreName(i+2,5),label)
})
