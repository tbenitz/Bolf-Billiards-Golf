import test from 'node:test'
import assert from 'node:assert/strict'
import {copy,defaults,preset,round,completeShot,next,finish,score,snapshot,removeBoost,reset,undo,canUndo} from '../src/match.js'
import {board,trial,step,strike,inside} from '../src/physics.js'
import {plan,blank,prepare} from '../src/course.js'
import {point,angle} from '../src/catalog.js'
function take(g,cmd){
 snapshot(g)
 if(cmd.boost>=0)removeBoost(g,cmd.boost)
 g.count++
 strike(g.s,cmd)
 while(g.s.moving)step(g.s,g.holes[g.index])
 return completeShot(g)
}
function solve(g){
 for(let cmd of g.holes[g.index].proof){take(g,cmd);g.pending=[]}
 assert(g.finished)
 assert(g.entry.sunk)
}
test('Mulligan restores the full pre-shot board, score, bag and obstacle clock',()=>{
 const g=round({},[preset]),p=g.players[0],before=copy(g.s)
 take(g,{power:14,angle:0,boost:0})
 assert.equal(p.bag.length,2)
 assert.equal(g.count,1)
 assert(undo(g))
 assert.equal(p.left,2)
 assert.equal(g.count,0)
 assert.deepEqual(p.bag,preset.loadout)
 assert.deepEqual(g.s,before)
 assert(!canUndo(g))
})
test('Hazards charge one stroke, shield prevents penalty, reset restores legal start',()=>{
 for(let kind of ['water','out','scratch']){
  let h=blank()
  h.other=[];h.start=point(-.83,0)
  if(kind==='water')h.zones.push({type:'Pond',w:.5,h:.7,a:0,x:0,z:0})
  if(kind==='out')h.open=[1]
  if(kind==='scratch')h.other.push(point(.14,0))
  prepare(h)
  const g=round({custom:[h],len:1},[{...preset,loadout:[15,19,2]}])
  take(g,{angle:0,power:74})
  assert.equal(g.count,2)
  assert.equal(g.current[kind],1)
  assert(inside(g.s.b[0],h.poly))
  assert(undo(g))
  take(g,{angle:0,power:74,boost:15});assert.equal(g.count,1)
  assert(undo(g))
  if(kind==='scratch'){
   take(g,{angle:0,power:74,boost:19})
   assert.equal(g.count,0)
  }
  reset(g);assert.equal(g.count,1);assert.equal(g.s.b[0].x,h.start.x)
 }
})
test('8 local players see identical tables but separate stats and power-ups',()=>{
 let g=round({mode:'multi',seed:'FRIENDS',len:9,level:3},Array.from({length:8},(_,i)=>({...preset,name:'Guest '+i})))
 let stable=copy(g.holes)
 for(let hole of stable)for(let i=0;i<8;i++){
  assert.equal(g.turn,i);assert.deepEqual(g.s.b,board(hole).b)
  assert.equal(g.s.time,0);solve(g);next(g)
 }
 assert(g.ended)
 assert.deepEqual(stable,g.holes)
 for(let p of g.players)assert.equal(p.card.length,9)
})
test('18 holes, no classic loot, stroke cap, tournament and career accounting',()=>{
 const db=defaults(),g=round({mode:'career',arcade:false,seed:'CAREER',len:18,venue:0},[preset])
 assert.equal(g.config.undo,4)
 for(let h of g.holes){
  assert.equal(h.loot.length,0)
  for(let i=0;i<6;i++){
   if(!i)solve(g)
   else for(let j=0;j<10;j++)reset(g)
   assert(!canUndo(g))
   next(g)
  }
 }
 assert(g.ended)
 assert(score(g.players[0])<0)
 finish(g,db);finish(g,db)
 assert.equal(db.tier,1)
 assert(db.coins>0&&db.xp>0)
 assert.equal(db.history.length,1)
 assert.equal(db.history[0].won,true)
})
test('AI commands replay in the live integrator and elimination reduces the field',()=>{
 const g=round({mode:'tour',seed:'ELIM',len:18,level:3,event:7},[preset])
 while(!g.ended){
  const p=g.players[g.turn],h=g.holes[g.index]
  if(!g.turn)solve(g)
  else while(!g.finished){
   const cmd=plan(h,g.s,p.skill,'turn-'+g.index+'-'+g.turn+'-'+g.count,p.bag)
   const predicted=trial(h,g.s,cmd)
   take(g,cmd)
   assert.equal(predicted.outcome,g.s.outcome)
  }
  next(g)
 }
 assert.equal(g.players.length,6)
 assert.equal(g.players.filter(p=>p.out).length,4)
 assert.deepEqual(g.players.map(p=>p.card.length).sort((a,b)=>a-b),[3,6,9,12,18,18])
})
test('Practice has unlimited undos and no posted record',()=>{
 const g=round({mode:'practice',practice:13},[preset]),db=defaults()
 assert.equal(g.holes.length,1)
 for(let i=0;i<15;i++){take(g,{angle:0,power:10});assert(undo(g))}
 solve(g);next(g);finish(g,db)
 assert.equal(db.history.length,0)
})
