import {venues,boosts,dist,angle,clamp,difficulty,obstacles,relative,newSeed,shots} from './catalog.js'
import {strike,step,DT,trial,board} from './physics.js'
import {plan} from './course.js'
import {round,copy,store,canUndo,undo,snapshot,removeBoost,next,reset,completeShot,finish,score,total,standings} from './match.js'
import {createView,cameras} from './view.js'
import {makeAudio} from './audio.js'
import {screens} from './screens.js'
import {createEditor} from './editor.js'
import {$,esc,pad,btn,icon,token,card,drawHUD,showPanel,scoreTable,leader,exportScore} from './ui.js'

async function start(){
 const {db,save:write,persistent}=await store(),cfg=db.settings,canvas=$('#scene')
 document.body.classList.toggle('lens',!!cfg.lens)
 const view=await createView(canvas,window.club,cfg.quality)
 delete window.club
 const audio=makeAudio(cfg)
 view.setQuality(cfg.quality,cfg.adaptive,cfg.shadows)
 let g,h,cmd,cache=null,phase='aim',stateTime=0,dtAccum=0,now=0,lastFrame=0,toastId,replay,returnMode=0,skip=false
 let lastAmbient=0,flyEnd=0,activePointer,savePending=false,locked=false
 const panel=$('#panel'),pop=$('#pop'),hudEl=$('#hud')
 const player=()=>g.players[g.turn]
 const modal=()=>!!panel.childElementCount
 const app={get game(){return g},get hole(){return h},get cmd(){return cmd},view,db,audio,save,close,refresh,begin,action,toast,hud,persistent}
 const ui=screens(app),editor=createEditor(app)
 const setPhase=p=>{phase=p;stateTime=now}
 function toast(t,ms=2400){
  clearTimeout(toastId);$('#toast').textContent=t
  toastId=setTimeout(()=>$('#toast').textContent='',ms)
 }
 function save(){
  if(g&&g.config.mode!=='test'&&!['roll','fall','swing','replay'].includes(phase))db.active=g.ended?null:copy(g)
  write()
 }
 function hide(){
  pop.innerHTML='';panel.innerHTML='';view.keys.clear()
 }
 function close(){
  hide()
  if(g.ended)summary()
  else if(g.pending.length)incoming()
  else if(g.finished&&view.mode!==6)result()
  hud()
 }
 function hud(){
  drawHUD(g,cmd,db,view)
  document.body.classList.toggle('rolling',['swing','roll','fall'].includes(phase))
  document.body.classList.toggle('replaying',phase==='replay')
 }
 function prepareAim(){
  const b=g.s.b[0]
  cmd={angle:angle(b,h.cup)+(g.count?0:.081),power:g.count?34:45,shot:0,sx:0,sy:0,boost:-1}
 }
 function refresh(){
  const p=player()
  document.body.classList.toggle('lens',!!cfg.lens)
  view.setHole(h,{...p,index:g.index+g.config.practice,quality:cfg.quality,cloth:g.config.cloth,venue:h.venue})
 }
 function begin(config,profiles){
  if(config.mode==='test'&&!cache)cache={g,cmd,phase}
  if(config.mode!=='test')cache=null
  g=round(config,profiles);skip=false
  setupTurn(false)
  if(!player().ai)toast('Aim for the flag. Water, open edges and wrong pockets add one stroke.',3700)
 }
 function setupTurn(fly=false,fromHistory=false){
  h=g.holes[g.index];hide();replay=null;setPhase('aim');dtAccum=0
  view.cameraMode(0);prepareAim();refresh()
  if(fly){view.fly(now);flyEnd=now+1.53}else flyEnd=0
  hud();save()
  if(fromHistory){close();if(player().ai&&!g.finished&&!g.ended)botsMenu()}
  else if(g.turn>0&&!player().ai){
   showPanel('Pass the cue','<div class="result">'+esc(player().name)+'</div><p>Hole '+pad(g.index+1)+' · '+venues[h.venue][0]+' · Par '+h.par+'</p>'+btn('close','Ready to play','primary wide'),'','',false)
  }
 }
 function fresh(){
  let args=new URLSearchParams(location.search)
  if(args.has('seed')){
   const num=(k,m,d)=>args.has(k)&&Number.isInteger(+args.get(k))?clamp(+args.get(k),0,m):d
   const seed=args.get('seed').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,32)||newSeed()
   begin({seed,level:num('level',4,2),venue:num('venue',11,0),len:num('holes',18,9)===18?18:9,arcade:!!num('rules',1,1),
    shuffle:!!num('shuffle',1,0),...(args.has('practice')?{mode:'practice',practice:num('practice',17,0),limit:0}:{})},[db.profile])
  }else if(db.active?.revision===1){g=copy(db.active);setupTurn(false,true)}
  else {g=round({},[db.profile]);setupTurn()}
 }
 function setPower(v){
  cmd.power=Math.round(clamp(v,1,100))
  const slider=$('#power')
  if(slider){slider.value=cmd.power;slider.style.setProperty('--p',cmd.power+'%');$('#percent').textContent=cmd.power+'%'}
 }
 function applyAim(x,y){
  const p=view.getPoint(x,y),b=g.s.b[0]
  if(!p||dist(p,b)<.026)return
  cmd.angle=angle(b,p)
 }
 function arm(i){
  const p=player(),id=p.bag[i]
  if(id===undefined)return
  if(id===14){mulligan(true);return}
  cmd.boost=cmd.boost===id?-1:id
  hide();hud();toast(cmd.boost===-1?'Item saved for later':boosts[id][0]+' · '+boosts[id][2])
 }
 function mulligan(item=false){
  if(!undo(g,item)){toast('No mulligan available for this shot');return}
  h=g.holes[g.index];hide();prepareAim();hud();save();toast('Mulligan · Previous shot restored')
 }
 function fire(){
  if(phase!=='aim'||g.finished||view.mode===6||modal()||g.ended||now<flyEnd)return
  pop.innerHTML='';snapshot(g)
  replay={state:copy(g.s),command:{...cmd}}
  g.count++
  if(cmd.boost>=0)removeBoost(g,cmd.boost)
  setPhase('swing');hud()
 }
 function event(kind,v,b){
  if(kind==='water')view.splash(b,now)
  if(kind==='loot'){toast('Collected '+boosts[v][0]);audio.sound('loot');return}
  if(kind==='surface'){toast(v,850);return}
  audio.sound(kind,v)
 }
 function settle(){
  setPhase('aim')
  audio.rolling(0)
  const msg=completeShot(g)
  if(msg)toast(msg)
  cmd.boost=-1
  if(g.finished&&g.entry.sunk&&!player().ai)audio.sound('win')
  if(!g.finished)prepareAim()
  save();hud()
  if(g.pending.length){incoming();return}
  if(g.finished){
   if(player().ai){setPhase('botEnd');return}
   result()
  }else if(player().ai)setPhase('botAim')
 }
 function incoming(){
  const id=g.pending[0]
  showPanel('Bag full','<div class="flex">'+token(id)+'<b>'+boosts[id][0]+'</b></div><p class="note">'+boosts[id][2]+' Choose an item to replace.</p>'+player().bag.map((n,i)=>btn('replace-'+i,token(n)+' Replace '+boosts[n][0],'secondary wide')).join('')+btn('discard','Keep existing items','primary wide'),'','',false)
 }
 function result(){
  const r=g.entry
  if(!r)return
  const last=g.index+1===g.holes.length,more=g.turn<g.players.length-1
  const canWalk=!last&&!more&&g.config.mode!=='test'
  const replayBtn=replay?btn('replay',icon('play',15)+' Replay','secondary')+btn('slow',icon('clock',15)+' Slow motion','secondary'):''
  const nextLabel=g.config.mode==='test'?'Back to builder':more?g.players[g.turn+1].ai?'Rivals play':'Next player':last?'Finish round':'Next hole'
  showPanel('Hole '+pad(r.n)+' complete','<div class="result">'+esc(r.result)+'</div><div class="grid triple stats">'+card('Par',r.par)+card('Strokes',r.strokes)+card('To par',relative(r.strokes-r.par))+'</div>'+
  '<p class="note">'+esc(player().name)+' · '+total(player())+' total strokes · '+relative(score(player()))+' for the round</p><div class="flex">'+replayBtn+
   btn('score',icon('card',16)+' Scorecard','secondary')+(canWalk?btn('walk','Walk to next table','secondary'):'')+'</div>'+btn('next',nextLabel+' '+icon('right',16),'primary wide'),'','',false,venues[h.venue][0])
 }
 function startReplay(slow){
  if(!replay)return
  hide();returnMode=view.mode;setPhase('replay')
  replay.play=copy(replay.state);replay.speed=slow?.32:1;replay.done=0
  strike(replay.play,replay.command);dtAccum=0;hud()
  $('#status').innerHTML=btn('endReplay',icon('x',15)+' Replay · '+(slow?'Slow motion':'Live speed'),'glass')
 }
 function endReplay(){
  setPhase('aim');view.cameraMode(returnMode);hud();result()
 }
 function botsMenu(){
  showPanel('Rivals on the tee',leader(g.players)+
   '<p class="note">Watch each rival play this hole, or calculate all remaining shots with the same physics.</p>'+
   '<div class="bar">'+btn('watch','Watch shots','secondary')+btn('skipAI','Simulate rivals','primary')+'</div>','','',false)
 }
 function aiCommand(){
  const p=player()
  return plan(h,g.s,p.skill,g.config.seed+'-'+g.index+'-'+g.turn+'-'+g.count,p.bag)
 }
 async function simulate(){
  hide();setPhase('simulating');locked=true;audio.rolling(0)
  while(player().ai&&!g.ended){
   if(!g.finished){
    $('#status').innerHTML='<div class="glass" style="padding:10px 16px">Simulating '+esc(player().name)+'…</div>'
    await new Promise(r=>setTimeout(r,8))
    if(g.s.moving){while(g.s.moving)step(g.s,h);completeShot(g)}
    while(!g.finished){
     const c=aiCommand()
     g.count++
     if(c.boost!=null&&c.boost>=0)removeBoost(g,c.boost)
     g.s=trial(h,g.s,c);delete g.s.path
     completeShot(g)
    }
   }
   const n=next(g)
   if(n!=='player'&&!g.players[0].out)break
   h=g.holes[g.index]
  }
  locked=false
  afterBots()
 }
 function afterBots(){
  if(g.ended){summary();return}
  setPhase('aim');h=g.holes[g.index];prepareAim();save();hud()
  showPanel('Through '+g.index+(g.index===1?' hole':' holes'),leader(g.players)+btn('continueAI','Continue to hole '+(g.index+1),'primary wide'),'','',false)
 }
 function advance(walked=false){
  if(g.config.mode==='test'){backEditor();return}
  hide()
  let ai=player().ai
  const how=next(g)
  if(how==='end'){summary();return}
  if(how==='hole'&&ai){
   if(g.players[0].out){h=g.holes[g.index];simulate().catch(showError)}
   else afterBots()
   return
  }
  setupTurn(how==='hole'&&!walked)
  if(player().ai){
   if(ai)setPhase('botAim')
   else botsMenu()
  }
 }
 function summary(){
  setPhase('end');finish(g,db);save();hide()
  let p=g.players[0],r=g.recorded,c=g.config
  const details=r?'<p class="note">+'+r.xp+' XP · +'+r.coins+' coins'+(r.unlocked?' · Unlocked '+r.unlocked:'')+'</p>':''
  const winner=standings(g.players)[0].p.name
  showPanel(g.players[0].out?'Eliminated':c.mode==='practice'?'Practice complete':'Round complete',
   '<div class="result">'+(g.players.length>1?esc(winner)+' wins':relative(score(p)))+'</div>'+
   (g.players.length>1?leader(g.players):'')+scoreTable(g.players,c.len,g.holes,c.practice)+details+
   '<div class="flex">'+btn('export','Export CSV','secondary')+btn('restart','Replay course','secondary')+btn('quick','New round','primary')+btn('home','Clubhouse','secondary')+'</div>','wide','',false,esc(c.seed))
 }
 function backEditor(){
  if(cache){g=cache.g;cmd=cache.cmd;phase=cache.phase;h=g.holes[g.index];cache=null;refresh();hud()}
  else {g=round({},[db.profile]);setupTurn()}
  editor.action('editor')
 }
 async function action(full){
  if(locked)return
  let [a,num]=full.split('-'),i=Number(num)
  audio.init()
  if(a==='full'){
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Use the browser fullscreen key')}
   return
  }
  if(a==='sound'){cfg.mute=!cfg.mute;audio.apply();write();hud();return}
  if(a==='endReplay'){endReplay();return}
  if(a==='skipAI'&&player().ai){
   if(phase==='swing'){strike(g.s,cmd)}
   if(phase==='fall')completeShot(g)
   await simulate();return
  }
  if(['roll','fall','swing','replay','botEnd','simulating'].includes(phase))return
  if(a==='dismiss'){pop.innerHTML='';hud();return}
  if(a!=='strike')audio.sound('ui')
  if(a==='close'){close();return}
  if(a==='walkNext'){
   if(!view.walked){toast('Move closer to the marked table, then tap again.');return}
   advance(true);return
  }
  if(a==='walk'){
   hide();view.cameraMode(6);hud();toast('Follow the arrow with WASD. Press C to skip the walk.');return
  }
  if(a==='reset'){
   if(g.finished||g.ended||player().ai){toast('Finish the current turn first');return}
   hide();reset(g);prepareAim();hud();save();toast('Ball reset · +1 penalty')
   if(g.finished)result();return
  }
  if(a==='replay'||a==='slow'){startReplay(a==='slow'||cfg.slow);return}
  if(a==='next'){advance();return}
  if(a==='watch'){hide();setPhase('botAim');return}
  if(a==='continueAI'){setupTurn(true);return}
  if(a==='restart'){
   const profiles=g.players.filter(q=>!q.ai).map(q=>({name:q.name,style:q.style,initials:q.initials,color:q.color,cue:q.cue,loadout:q.loadout,preview:q.preview}))
   begin({...g.config,custom:g.config.mode==='custom'?g.holes:undefined},profiles);return
  }
  if(a==='editor'&&g.config.mode==='test'){backEditor();return}
  if(a.startsWith('ed')&&a!=='editBag'&&a!=='equipment'){editor.action(a,i);return}
  if(a==='replace'||a==='discard'){
   let id=g.pending.shift();if(a==='replace')player().bag[i]=id
   close();save();return
  }
  if(a==='undo'){mulligan();return}
  if(a==='item'){arm(i);return}
  if(a==='disarm'){cmd.boost=-1;close();return}
  if(a==='strike'){fire();return}
  if(['camera','shots','spin'].includes(a)&&pop.innerHTML&&pop.dataset.current===a){pop.innerHTML='';return}
  pop.dataset.current=a
  await ui.action(a,i)
 }

 function run(name){action(name).catch(err=>{console.error(err);toast('Could not complete that action · '+err.message)})}
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(b){run(b.dataset.act);b.blur()}
  else if(e.target.classList.contains('veil')&&panel.querySelector('[data-act=close]'))close()
 })
 function updateSpin(e,pad){
  let rect=pad.getBoundingClientRect(),x=((e.clientX-rect.x)/rect.width-.5)*2.23,y=(.5-(e.clientY-rect.y)/rect.height)*2.23
  let len=Math.max(1,Math.hypot(x,y))
  cmd.sx=x/len;cmd.sy=y/len
  pad.firstElementChild.style.left=50+cmd.sx*45+'%';pad.firstElementChild.style.top=50-cmd.sy*45+'%'
  hud()
 }
 document.addEventListener('pointerdown',e=>{
  audio.init()
  const contact=e.target.closest('.spinpad')
  if(contact){contact.setPointerCapture(e.pointerId);updateSpin(e,contact);return}
  if(e.target!==canvas||modal()||phase!=='aim'||player().ai)return
  if(pop.innerHTML){pop.innerHTML='';return}
  const orbit=view.mode===6||view.mode===4||e.button===2||e.shiftKey
  const behind=view.mode===2||view.mode===3||view.mode===5
  activePointer={startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,orbit,behind,id:e.pointerId}
  canvas.setPointerCapture(e.pointerId)
  if(!orbit&&!behind)applyAim(e.clientX,e.clientY)
 })
 document.addEventListener('pointermove',e=>{
  let pad=e.target.closest?.('.spinpad')
  if(pad&&pad.hasPointerCapture(e.pointerId)){updateSpin(e,pad);return}
  const p=activePointer
  if(!p||e.pointerId!==p.id||phase!=='aim'||modal())return
  let dx=e.clientX-p.x,dy=e.clientY-p.y
  if(p.orbit){let m=view.mode;view.drag(dx,dy,e.shiftKey);if(view.mode!==m)hud()}
  else if(p.behind)cmd.angle+=dx*.0054
  else applyAim(e.clientX,e.clientY)
  p.x=e.clientX;p.y=e.clientY
 })
 document.addEventListener('pointerup',e=>{
  let p=activePointer
  if(p&&p.id===e.pointerId&&p.orbit&&view.mode===4&&Math.hypot(p.x-p.startX,p.y-p.startY)<4)applyAim(e.clientX,e.clientY)
  activePointer=null
 })
 canvas.onpointercancel=()=>activePointer=null
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();view.zoomBy(Math.exp(clamp(-e.deltaY*.0012,-.35,.35)))
 },{passive:false})
 document.addEventListener('input',e=>{
  if(e.target.id==='power')setPower(+e.target.value)
  if(['edName','rotate'].includes(e.target.id))editor.change(e)
  if(['music','amb','fx'].includes(e.target.id))ui.change(e)
 })
 document.addEventListener('change',e=>{
  if($('#editor'))editor.change(e)
  ui.change(e)
 })
 window.addEventListener('saveerror',()=>toast('Storage unavailable · Playing in memory'))
 window.addEventListener('blur',()=>{view.keys.clear();activePointer=null})
 document.addEventListener('visibilitychange',()=>{lastFrame=performance.now();audio.rolling(0)})
 document.addEventListener('keyup',e=>view.keys.delete(e.key.toLowerCase()))
 document.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase()
  if(k==='escape'){
   if(phase==='replay'){run('endReplay');return}
   if(modal()){
    if(panel.querySelector('[data-act=close]'))close()
    return
   }
   if(pop.innerHTML){pop.innerHTML='';return}
   if(view.mode===6){run('cam-0');return}
   run('home');return
  }
  if(modal()||e.ctrlKey||e.metaKey||e.altKey||phase!=='aim'||player().ai)return
  if(k==='f'){run('full');return}
  if(k==='c'){run('cam-'+(view.mode>=5?0:view.mode+1));return}
  if(view.mode===6){view.keys.add(k);return}
  if(['arrowup','arrowdown','arrowleft','arrowright','tab',' '].includes(k))e.preventDefault()
  if(k==='arrowup'||k==='arrowdown')setPower(cmd.power+(k==='arrowup'?1:-1)*(e.shiftKey?5:1))
  if(k==='arrowleft'||k==='arrowright')cmd.angle+=(k==='arrowleft'?-1:1)*(e.shiftKey?.0009:cmd.shot===2?.0022:.006)
  if(e.repeat)return
  const name={' ':'strike',enter:'strike',q:'shots',s:'spin',u:'undo',tab:'score',h:'help','1':'item-0','2':'item-1','3':'item-2'}[k]
  if(name)run(name)
 })
 function frame(ms){
  if(document.hidden){requestAnimationFrame(frame);return}
  const dt=lastFrame?clamp((ms-lastFrame)/1000,.001,.18):1/60;lastFrame=ms;now+=dt
  let age=now-stateTime,fall=0,hit=0
  let sceneState=g.s
  if(!modal()&&!locked){
   if(phase==='aim'&&!g.finished){
    g.s.time+=dt
    if(now-lastAmbient>1.4){
     lastAmbient=now
     if(h.obs.some(o=>obstacles[o.type].motion!=='fixed'))audio.sound('gate')
     if(h.zones.some(q=>q.type==='Fountain')||[2,9].includes(h.venue))audio.sound('fountain')
    }
   }
   if(phase==='botAim'&&age>.37){
    const c=aiCommand()
    Object.assign(cmd,{shot:0,boost:-1,sx:0,sy:0},c)
    setPhase('botFire');hud()
   }else if(phase==='botFire'&&age>.74){setPhase('aim');fire()}
   else if(phase==='botEnd'&&age>.77)advance()
   if(phase==='swing'){
    hit=clamp(age/.146,0,1)**3
    if(hit>=1){strike(g.s,cmd);dtAccum=0;audio.sound('strike',cmd.power*.052);setPhase('roll')}
   }else if(phase==='roll'){
    dtAccum+=dt
    while(dtAccum>=DT&&g.s.moving){step(g.s,h,event);dtAccum-=DT}
    const b=g.s.b[0]
    audio.rolling(Math.hypot(b.vx,b.vz))
    if(!g.s.moving){if(g.s.outcome==='rest')settle();else {setPhase('fall');audio.rolling(0)}}
   }else if(phase==='fall'){
    fall=clamp(age/.36,0,1)
    if(age>.48){settle();fall=0}
   }else if(phase==='replay'){
    dtAccum+=dt*replay.speed
    while(dtAccum>=DT&&replay.play.moving){step(replay.play,h,event);dtAccum-=DT}
    if(!replay.play.moving){replay.done+=dt;fall=clamp(replay.done/.52,0,1);if(replay.done>.94)endReplay()}
   }
  }
  if(phase==='simulating'||locked){requestAnimationFrame(frame);return}
  if(!modal()||!hudEl.dataset.frozen){
   const rep=phase==='replay'
   view.render(rep?replay.play:g.s,rep?replay.command:cmd,{preview:cfg.preview&&player().preview!==false,follow:cfg.auto,
    replay:rep,fall,strike:hit,hide:rep||g.finished||phase==='fall'||phase==='end'||now<flyEnd-.24},dt,now)
   let walkButton=$('[data-act=walkNext]')
   if(walkButton&&walkButton.textContent!==view.walkHint)walkButton.textContent=view.walkHint
   if(cfg.fps)$('#fps').textContent=view.api+' · '+view.fps+' FPS'
   hudEl.dataset.frozen=modal()?'yes':''
  }
  requestAnimationFrame(frame)
 }
 fresh()
 if(!db.history.length&&!db.active?.count)$('#hint').insertAdjacentHTML('beforeend','<i class="rulesTip"></i><span class="rulesTip">Water, open edges & wrong pockets +1</span>')
 if(!persistent)toast('Saves unavailable · This session stays in memory')
 console.info('CUE GOLF · '+view.api+' · 180 Hz physics')
 frame(performance.now());$('#loading').hidden=true
}
start().catch(showError)
