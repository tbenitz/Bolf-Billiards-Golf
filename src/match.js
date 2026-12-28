import {rng,venues,scoreName,relative,dist,clamp} from './catalog.js'
import {generate} from './course.js'
import {board,recover} from './physics.js'
export const copy=x=>structuredClone(x)
export const preset={name:'Player 1',color:'#fffbed',cue:0,style:0,initials:'',loadout:[0,1,2],preview:true}
export const defaults=()=>({profile:{...preset},xp:0,coins:0,tier:0,owned:[0,1,2],settings:{quality:1,shadows:0,lens:false,adaptive:true,auto:false,mute:false,fx:.62,music:.45,amb:.26,preview:true,units:'m',fps:false,slow:false},history:[],saved:[],active:null})
export const stats=()=>({water:0,out:0,scratch:0,used:0,longest:0,banks:0,undos:0,resets:0})
export const total=p=>p.card.reduce((n,r)=>n+r.strokes,0)
export const score=p=>p.card.reduce((n,r)=>n+r.strokes-r.par,0)
export const standings=players=>players.map((p,i)=>({p,i,score:score(p),strokes:total(p)})).sort((a,b)=>Number(!!a.p.out)-Number(!!b.p.out)||(a.p.out&&b.p.out?b.p.out-a.p.out:0)||a.score-b.score)
export const entries=['Weekly Invitational','Front Nine','Grand Eighteen','Club Championship','Power Cup','Classic Open','Mystery Tour','Last Cue Standing']
export function round(config,profiles){
 const c={mode:'quick',seed:'BREAK01',len:9,level:2,venue:0,arcade:true,undo:1,limit:10,cloth:-1,practice:0,...config}
 const comp=['tour','career'].includes(c.mode)
 if(comp){c.undo=4;c.limit=10}
 if(c.mode==='practice'||c.mode==='test'){c.undo=0;c.len=1}
 const rand=rng(c.seed+'rivals')
 const players=profiles.map(p=>({...copy(p),ai:false}))
 if(comp)for(let i=0;i<5;i++)players.push({...preset,name:['Ellis Gray','Juno Lee','Parker Reed','Nico Velez','Remy Fox'][i],color:['#f6cc6a','#baebfb','#f99874','#deafff','#a0e9af'][i],
  ai:true,skill:clamp(.17+.11*i+c.level*.062+.052*rand(),.2,.97),cue:5+4*i,style:1})
 for(const p of players){
  p.card=[];p.bag=c.arcade?[...p.loadout]:[];p.left=[Infinity,3,1,0,0][c.undo];p.stats=stats()
 }
 let holes=[]
 for(let i=0;i<c.len;i++){
  let n=i+c.practice,h=c.custom?copy(c.custom[n]||c.custom[i]):generate(c.seed,n,c.level,c.arcade)
  if(!c.arcade)h.loot=[]
  h.venue=c.shuffle?Math.floor(rand()*12):c.venue;holes.push(h)
 }
 delete c.custom
 let game={config:c,players,holes,index:0,turn:0,ended:false,revision:1}
 startTurn(game);return game
}
export function startTurn(g){
 const h=g.holes[g.index],p=g.players[g.turn]
 g.s=board(h);g.count=0;g.before=null;g.pending=[];g.finished=false;g.entry=null;g.current=stats()
 if(g.config.undo===2)p.left=1
}
export function snapshot(g){
 let p=g.players[g.turn]
 g.before=copy({s:g.s,count:g.count,bag:p.bag,pending:g.pending,current:g.current,stats:p.stats})
}
export function canUndo(g,item=false){
 const p=g.players[g.turn]
 return !!g.before&&!g.finished&&!g.s.moving&&!p.ai&&(item?g.before.bag.includes(14)&&p.bag.includes(14)&&g.config.undo!==4:p.left>0)
}
export function undo(g,item=false){
 if(!canUndo(g,item))return false
 let p=g.players[g.turn],prev=g.before
 if(item)prev.bag.splice(prev.bag.indexOf(14),1)
 else if(isFinite(p.left))p.left--
 Object.assign(g,{s:prev.s,count:prev.count,pending:prev.pending,current:prev.current,before:null})
 p.stats=prev.stats;p.bag=prev.bag
 g.current.undos++;if(item)g.current.used++
 return true
}
export function removeBoost(g,id){
 let p=g.players[g.turn],k=p.bag.indexOf(id)
 if(k>=0){p.bag.splice(k,1);g.current.used++}
}
export function completeShot(g){
 let s=g.s,h=g.holes[g.index],p=g.players[g.turn],msg=''
 const miss=['water','scratch','out'].includes(s.outcome)
 if(miss){
  let saved=s.boost===15||s.boost===19&&s.outcome==='scratch'
  if(s.boost===19&&s.outcome==='scratch')g.count--
  else if(!saved){g.count++;g.current[s.outcome]++}
  msg={water:'Water hazard',scratch:'Wrong pocket',out:'Out of bounds'}[s.outcome]+(saved?' · Protected':' · +1 penalty')
 }
 for(let id of s.collected){
  if(id===14&&g.config.undo===4)id=13
  if(p.bag.length<3)p.bag.push(id)
  else if(p.ai)p.bag.shift(),p.bag.push(id)
  else g.pending.push(id)
 }
 let sunk=s.outcome==='cup'
 if(sunk){
  g.current.longest=s.length;g.current.banks=s.banks
 }else recover(h,s)
 if(sunk||g.config.limit&&g.count>=g.config.limit){
  g.finished=true
  g.entry={n:g.index+1+g.config.practice,strokes:g.count,par:h.par,venue:h.venue,result:sunk?scoreName(g.count,h.par):'Stroke limit',sunk,...g.current}
  p.card.push(g.entry)
  for(let k in p.stats)p.stats[k]=['longest','banks'].includes(k)?Math.max(p.stats[k],g.current[k]):p.stats[k]+g.current[k]
  if(g.config.undo===3&&sunk&&g.count<h.par)p.left++
 }
 return msg
}
export function reset(g){
 snapshot(g);g.count++;g.current.resets++
 let n=board(g.holes[g.index]);n.taken=g.s.taken;n.broken=g.s.broken;g.s=n
 n.outcome='rest';n.collected=[]
 completeShot(g)
}
export function next(g){
 do g.turn++;while(g.turn<g.players.length&&g.players[g.turn].out)
 if(g.turn<g.players.length){startTurn(g);return 'player'}
 g.index++
 if(g.config.event===7&&g.index%3===0&&g.index<g.holes.length){
  const active=standings(g.players).filter(r=>!r.p.out)
  if(active.length>2)active.at(-1).p.out=g.index
 }
 if(g.index>=g.holes.length){g.ended=true;g.index--;g.turn=0;return 'end'}
 g.turn=g.players.findIndex(p=>!p.out);startTurn(g);return 'hole'
}
export function finish(g,db){
 if(g.recorded||['practice','test'].includes(g.config.mode))return
 const pos=standings(g.players).findIndex(r=>r.i===0)+1
 const tournament=g.players.some(p=>p.ai),won=tournament&&pos===1
 let xp=20+g.players[0].card.length*8+(won?45:0),coins=20+g.players[0].card.length*3+(won?70:0)
 db.xp+=xp;db.coins+=coins
 let unlocked=null
 if(g.config.mode==='career'&&g.config.venue===db.tier&&pos<=3&&db.tier<11){db.tier++;unlocked=venues[db.tier][0]}
 g.recorded={xp,coins,pos,won,unlocked}
 db.history.push({time:Date.now(),config:copy(g.config),players:g.players.map(p=>({name:p.name,ai:p.ai,card:copy(p.card),stats:copy(p.stats),out:p.out||0})),won})
}
export async function store(){
 let db=defaults(),conn
 try{
  conn=await new Promise((resolve,reject)=>{
   let r=indexedDB.open('foundry-cue-golf',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('club')
   r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
  })
  let rec=await new Promise((res,rej)=>{
   let r=conn.transaction('club').objectStore('club').get('save')
   r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)
  })
  if(rec)db={...db,...rec}
 }catch{conn=null}
 const save=()=>{
  if(!conn)return
  try{
   let tx=conn.transaction('club','readwrite');tx.objectStore('club').put(db,'save')
   tx.onabort=()=>window.dispatchEvent(new Event('saveerror'))
  }catch{window.dispatchEvent(new Event('saveerror'))}
 }
 return {db,save,persistent:!!conn}
}
