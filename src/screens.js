import {venues,boosts,difficulty,cueNames,finishes,cloth,qualities,obstacles,shapeNames,frameNames,shots,newSeed,relative,angle,dist,clamp} from './catalog.js'
import {cameras,cueColors} from './view.js'
import {copy,entries,preset,score,total,standings} from './match.js'
import {$,esc,btn,icon,tool,field,select,row,showPanel,showPop,card,token,scoreTable,leader,exportScore,pad,download} from './ui.js'
const primary=(a,t)=>btn(a,t,'primary')
const secondary=(a,t)=>btn(a,t,'secondary')
const grid=(s,cls='')=>'<div class="grid '+cls+'">'+s+'</div>'
const bar=s=>'<div class="bar">'+s+'</div>'
const note=s=>'<p class="note">'+s+'</p>'
const check=(id,text,on)=>`<label class="toggle"><input type="checkbox" id="${id}" ${on?'checked':''}>${text}</label>`
const val=id=>$('#'+id).value,n=id=>Number(val(id))
const undoRules=['Unlimited','Three per round','One per hole','Earn on birdies','None']
const formatDate=t=>new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})
const practiceHint=['Large targets and long guides','Modest hazards and generous previews','Varied layouts and moving obstacles','Tight lines and short previews','Complex routes and minimal assistance']
export function screens(app){
 let setup,profiles,mode,event=0,equip,tab=1,record,slot=0,old,from='home',details=-1
 const {db,save,view,audio,toast}=app
 function menu(){
  const g=app.game,c=g.config
  const actions=[
   ['quick','play','Quick play','9 or 18 holes · New seed'],
   ['practice','target','Practice','Choose any hole'],
   ['career','flag','Career','Climb the club tour'],
   ['tour','trophy','Tournaments','Play five AI rivals'],
   ['multi','players','Multiplayer','2–8 local players'],
   ['editor','edit','Course builder','Design, test and share'],
   ['equipment','aim','Equipment','Cues, balls and loadout'],
   ['records','card','Records','Local scores and history'],
   ['settings','gear','Settings','Graphics, audio and guides']
  ]
  showPanel('Clubhouse',grid(actions.map(args=>row(...args)).join(''),'triple')+
    note(esc(c.seed)+' · '+difficulty[c.level]+' · '+(c.arcade?'Arcade':'Classic')+' · '+(c.limit?c.limit+' strokes per hole':'No stroke limit'))+
    bar(secondary('help',icon('help',17)+' Rules')+secondary('score','Scorecard')+secondary('reset','Reset ball +1')+primary('close','Resume '+icon('play',16))),'wide')
 }
 function quick(which){
  mode=which
  const last=app.game.config
  setup={mode,seed:mode==='practice'?last.seed:newSeed(),len:mode==='practice'?1:9,venue:app.hole.venue,level:last.level,arcade:last.arcade,undo:mode==='practice'?0:1,limit:mode==='practice'?0:10,cloth:-1,practice:mode==='practice'?app.game.index+last.practice:0}
  profiles=[copy(db.profile),{...copy(db.profile),name:'Player 2',color:'#ffb372',cue:1}]
  showSetup()
 }
 function readSetup(){
  setup.seed=val('seed').trim().replace(/[^a-zA-Z0-9_-]/g,'').slice(0,32)||newSeed()
  setup.venue=n('venue');setup.level=n('difficulty');setup.arcade=n('rules')===0;setup.limit=n('limit')
  setup.cloth=n('cloth')-1
  if(mode==='practice')setup.practice=n('practice')
  else{setup.undo=n('undo');setup.len=n('length')}
  if(mode==='multi'){
   profiles.forEach((p,i)=>{
    p.name=val('name'+i).trim()||'Player '+(i+1);p.cue=n('cue'+i);p.color=val('color'+i);p.preview=$('#assist'+i).checked
    p.initials=p.name.slice(0,2).toUpperCase()
   })
  }
 }
 function showSetup(){
  let c=setup
  let body=grid(field('Venue',select('venue',venues.map(v=>v[0]+' · '+v[1]),c.venue))+
   field('Difficulty',select('difficulty',difficulty,c.level))+
   field(mode==='practice'?'Hole number':'Round length',mode==='practice'?select('practice',Array.from({length:18},(_,i)=>'Hole '+(i+1)),c.practice):select('length',[9,18],c.len,true))+
   field('Rules',select('rules',['Arcade · Power-ups','Classic · No assists from items'],+!c.arcade))+
   (mode==='practice'?'':field('Mulligans',select('undo',undoRules,c.undo)))+
   field('Stroke limit',`<select id="limit">${[0,6,8,10,12,15,20].map(i=>`<option value="${i}" ${i===c.limit?'selected':''}>${i||'None'}</option>`).join('')}</select>`)+
   field('Felt color',select('cloth',['Venue default',...cloth],c.cloth+1))+
   field('Course seed',`<div class="bar" style="flex-wrap:nowrap"><input id="seed" maxlength="32" value="${esc(c.seed)}">${tool('reroll','swap','Random seed')}</div>`,mode==='practice'?'':'span'))
  if(mode==='multi'){
   body+='<h3>Pass the cue</h3>'+note('Finish the entire hole before passing the device. Each player starts with the same table and clock.')+
    profiles.map((p,i)=>`<div class="grid quad" style="align-items:end">${field('Player '+(i+1),'<input maxlength="18" id="name'+i+'" value="'+esc(p.name)+'">')+field('Cue',select('cue'+i,cueNames,p.cue))+field('Ball','<input type="color" id="color'+i+'" value="'+p.color+'">')+check('assist'+i,'Guide',p.preview)}</div>`).join('')+
    bar((profiles.length<8?secondary('more','+ Add player'):'')+(profiles.length>2?secondary('less','Remove last'):''))
  }
  body+=note('<span id="reason">'+practiceHint[c.level]+'</span>. Water, open edges and unmarked pockets add one penalty stroke. Aim for the green flag.')+
    bar(secondary('loadout','Starting items')+primary('begin',mode==='practice'?'Practice hole':'Tee off '+icon('right',16)))
  showPanel({multi:'Local multiplayer',practice:'Practice',quick:'Quick play'}[mode],body,mode==='multi'?'wide':'','home')
 }
 function competition(kind){
  mode=kind
  if(kind==='career'){
   const tier=db.tier
   showPanel('Club tour',grid(card('Experience',db.xp+' XP')+card('Wallet',db.coins+' C')+card('Venues',tier+1+' / 12'),'triple stats')+
    note('Finish in the top three to unlock the next venue. The tour alternates between classic and arcade. Field size is six, with no mulligans.')+
    grid(venues.map((v,i)=>btn('stage-'+i,'<div><small>Stage '+pad(i+1)+' · '+(i>tier?'Locked':difficulty[Math.floor(i*.4)])+'</small><b style="display:block">'+v[0]+'</b><p>'+(i%2?'Classic':'Arcade')+' · '+(i>=8?18:9)+' holes</p></div>','choice '+(tier===i?'selected':''))).join(''),'triple')+
    note('Your career cue and loadout come from Equipment. Earn coins for new cues. Power-ups unlock with each venue.'),'wide','home')
  }else{
   const desc=['A shared seed for the week. Classic.','Short arcade event.','Eighteen classic holes.','The featured venue, with tighter targets.','Arcade with a custom loadout.','No power-ups. Pure cue play.','A different room at each stop.','Last place drops out every three holes.']
   showPanel('Tournaments',grid(entries.map((e,i)=>row('event-'+i,'trophy',e,desc[i],event===i)).join(''))+
   grid(field('Home venue',select('eventVenue',venues.map(v=>v[0]),app.hole.venue))+field('Skill',select('eventLevel',difficulty,2)))+
   note('Six players, one seed and no mulligans. AI opponents take simulated physics shots. Watch each turn or skip to the standings.')+
   bar(secondary('equipment','Equipment')+primary('enter','Enter tournament')),'wide','home')
  }
 }
 function compete(i){
  const career=mode==='career',week=Math.floor((Date.now()+259200000)/604800000)
  if(career&&i>db.tier){toast('Finish in the top three at '+venues[db.tier][0]);return}
  const weekly=!career&&event===0
  const c={mode,seed:career?'CLUB-'+pad(i+1):weekly?'WEEK-'+week:newSeed(),len:career?(i>=8?18:9):[9,9,18,18,9,9,9,18][event],
   venue:career?i:weekly?week%12:n('eventVenue'),arcade:career?!(i%2):[1,4,6].includes(event),level:career?Math.floor(i*.4):weekly?2:event===3?Math.max(3,n('eventLevel')):n('eventLevel'),
   shuffle:!career&&event===6,event:career?-1:event}
  let p=copy(db.profile)
  if(career){if(!db.owned.includes(p.cue))p.cue=0;p.loadout=p.loadout.map((v,i)=>v>4+db.tier*2?i:v)}
  app.begin(c,[p])
 }
 function settings(){
  let s=db.settings
  const slider=(n,id)=>field(n,`<input type="range" min="0" max="100" id="${id}" value="${s[id]*100}">`)
  showPanel('Settings',grid(field('Graphics',select('quality',qualities,s.quality))+field('Distance',select('units',['m','ft'],s.units,true))+field('Shadows',select('shadows',['Match preset','Contact only','1K dynamic','2K dynamic'],s.shadows||0))+check('lens','Lens blur',s.lens))+
  note('Rendering with '+view.api+'. Balanced limits resolution for smaller devices. The physics step stays at 180 Hz.')+
  grid([['adaptive','Adaptive resolution'],['fps','Show frame rate'],['preview','Trajectory guide'],['auto','Auto ball follow'],['slow','Slow replays'],['mute','Mute audio']].map(([id,label])=>check(id,label,s[id])).join(''))+
  '<h3>Audio</h3>'+grid(slider('Effects','fx')+slider('Ambience','amb')+slider('Music','music')+field('Local music','<input id="song" type="file" accept="audio/*">'))+
  bar(secondary('musicToggle',audio.music.paused?'Play music':'Pause music')+primary('apply','Done'))+note('Music stays on this device. '+(app.persistent?'Progress saves automatically in IndexedDB.':'Storage unavailable. This session is temporary.')),'','home')
 }
 function equipment(){
  if(!equip)equip=copy(db.profile)
  showPanel('Equipment',grid(field('Player name',`<input id="name" maxlength="18" value="${esc(equip.name)}">`)+field('Initials',`<input id="initials" maxlength="2" value="${esc(equip.initials)}">`)+field('Ball color',`<input id="color" type="color" value="${equip.color}">`)+field('Finish',select('finish',finishes,equip.style)),'quad')+
   bar(btn('editBag',equip.loadout.map(token).join('')+' Loadout','secondary')+primary('wear','Equip '+cueNames[equip.cue]))+
   note('All designs have the same physics. Try every cue in casual play. Career unlocks cost 50 coins per cue. Balance '+db.coins+' C.')+
   grid(cueNames.map((name,i)=>btn('cue-'+i,`<span class="cue" style="--cue:#${cueColors[i].toString(16).padStart(6,'0')}"></span><b>${name}</b><small>${db.owned.includes(i)?'Career ready':'Trial · 50 C'}</small>`,'choice '+(i===equip.cue?'selected':''))).join(''),'triple')+
   (!db.owned.includes(equip.cue)?btn('buy','Unlock '+cueNames[equip.cue]+' for career · 50 C','primary wide'):''),'wide','home')
 }
 function readEquip(){
  Object.assign(equip,{name:val('name').trim()||'Player 1',initials:val('initials').toUpperCase().slice(0,2),color:val('color'),style:n('finish')})
 }
 function inventory(){
  const g=app.game,p=from==='bag'?g.players[g.turn]:from==='setup'?profiles[0]:equip,ids=from==='bag'?p.bag:p.loadout
  let body=note(from==='bag'?'Each item has one charge. Select it to arm your next strike. New pickups can replace a full slot.':'Choose a slot, then choose its ability. Each item starts with one charge.')+
    '<div class="flex">'+ids.map((id,i)=>btn('slot-'+i,token(id)+' Slot '+(i+1),'chip '+(i===slot?'selected':''))).join('')+'</div>'
  if(from==='bag'){
   if(!ids.length)body+=note('Empty bag. Roll through glowing tokens to collect abilities.')
   body+=ids.map((id,i)=>row('item-'+i,token(id),boosts[id][0],boosts[id][2],app.cmd.boost===id)).join('')
   body+=bar(secondary('disarm','Disarm')+primary('close','Return'))
  }else{
   body+=note('Career allows the first '+Math.min(20,5+db.tier*2)+' abilities. Casual play allows all 20.')+
     grid(boosts.map(([name,,desc],i)=>row('pick-'+i,token(i),name,desc,ids[slot]===i)).join(''))+
     btn('saveBag','Done','primary wide')
  }
  showPanel(from==='bag'?'Power-ups':'Starting loadout',body,from==='bag'?'':'wide')
 }
 function scorecard(){
  let g=app.game,p=g.players[g.turn],c=g.config
  const current=g.finished?0:g.count,best=db.history.filter(r=>r.config.seed===c.seed&&r.config.arcade===c.arcade&&r.config.level===c.level).flatMap(r=>r.players.filter(q=>!q.ai).flatMap(q=>q.card.filter(k=>k.n===g.index+1+c.practice&&k.sunk).map(k=>k.strokes)))
  showPanel('Scorecard',grid(card('Total strokes',total(p)+current)+card('Completed',p.card.length+' / '+c.len)+card('To par',relative(score(p)))+card('Best here',best.length?Math.min(...best):'–'),'quad')+
   scoreTable(g.players,c.len,g.holes,c.practice)+(g.players.length===1?note(p.card.map(r=>'#'+r.n+' '+r.result).join(' · ')||'Your results will appear here as you finish each hole.'):leader(g.players))+
   note('Seed '+esc(c.seed)+' · '+difficulty[c.level]+' · '+(c.arcade?'Arcade':'Classic')+' · '+undoRules[c.undo]+' mulligans')+
   bar(secondary('copy',icon('link',16)+(['custom','test'].includes(c.mode)?' Export course':' Share seed'))+secondary('export',icon('save',16)+' CSV')+primary('close','Continue')),'wide')
 }
 function records(){
  let list=db.history.map((r,i)=>({...r,i})).reverse().filter(r=>+r.config.arcade===tab)
  let cards=list.flatMap(r=>r.players[0].card),count=s=>cards.filter(r=>r.result===s).length
  let scores=list.map(r=>score(r.players[0])),avg=a=>a.length?(a.reduce((n,v)=>n+v,0)/a.length).toFixed(2):'–'
  let best=len=>{let a=list.filter(r=>r.players[0].card.length===len).map(r=>total(r.players[0]));return a.length?Math.min(...a):'–'}
  const sum=k=>cards.reduce((n,r)=>n+(r[k]||0),0)
  let facts=[['Rounds',list.length],['Holes',cards.length],['Avg to par',avg(scores)],['Shots / hole',avg(cards.map(r=>r.strokes))],['Best nine',best(9)],['Best eighteen',best(18)],['Wins',list.filter(r=>r.won).length],['Items used',sum('used')],['Water',sum('water')],['Out of bounds',sum('out')],['Longest',Math.max(0,...cards.map(r=>r.longest)).toFixed(2)+'m'],['Most banks',Math.max(0,...cards.map(r=>r.banks))],...['Hole in one','Albatross','Eagle','Birdie','Par','Bogey','Double bogey','Triple bogey'].map(n=>[n,count(n)])]
  let recordMap=new Map()
  for(let item of list){
   const {config:c,players:[p]}=item
   if(p.card.length!==c.len)continue
   for(let k of [(c.shuffle?'Mixed':venues[c.venue][0])+' · '+c.len,c.seed+' · '+difficulty[c.level]+' · '+c.len])
    recordMap.set(k,Math.min(total(p),recordMap.get(k)??Infinity))
  }
  showPanel('Club records','<div class="flex">'+['Classic','Arcade'].map((t,i)=>btn('tab-'+i,t,'chip '+(i===tab?'selected':''))).join('')+'</div>'+
   grid(facts.map(([k,v])=>card(k,v)).join(''),'quad')+'<h3>Best by venue and seed</h3>'+[...recordMap].map(([k,v])=>'<p>'+esc(k)+' · '+v+' strokes</p>').join('')+
   '<h3>Round history</h3>'+(list.length?list.map(r=>row('record-'+r.i,'card',esc(r.config.seed)+' · '+relative(score(r.players[0])),formatDate(r.time)+' · '+r.config.len+' holes · '+venues[r.config.venue][0])).join(''):note('Finish a round to post your first score. Practice and builder tests stay off the board.')),'wide','home')
 }
 function inspect(){
  const h=app.hole,g=app.game,ft=db.settings.units==='ft'
  let names=[...new Set([...h.obs.map(o=>obstacles[o.type].name),...h.zones.map(q=>q.type),...h.loot.map(q=>boosts[q.id][0]),...h.balls.map(()=> 'Object ball')])]
  showPanel('Table '+pad(g.index+1+g.config.practice),grid(card('To flag',(dist(g.s.b[0],h.cup)*(ft?3.28084:1)).toFixed(2)+' '+db.settings.units)+card('Par',h.par))+
   '<h3>'+shapeNames[h.shape]+' · '+frameNames[h.frame]+'</h3>'+note(venues[h.venue][0]+' · '+h.base+' surface · '+difficulty[h.level])+
   note(names.join(' · ')||'Clear playing surface')+note('Avoid water, unmarked pockets and orange edges. Each costs one penalty stroke. A green guide endpoint means the ball can drop.')+
   bar(secondary('cam-1','Overhead')+secondary('cam-4','Orbit')+primary('cam-6','Walk venue')),'')
 }
 function help(){
  showPanel('How to play',`<h3>Aim for the lime flag</h3>
   <p>Click or drag across the table to aim. Move the power slider and press <b>Strike</b> or Space. The dotted path uses the shot simulator. The open circle is the predicted endpoint within guide range. Green means a sink and red warns of a penalty.</p>
   <h3>Make every stroke count</h3><p>Each strike adds one. Finish below par for a negative score. The running score covers completed holes. Lowest score wins.</p>
   <p>Water, orange open edges and any unmarked pocket cost one extra stroke. Water drops you near the shore. Otherwise return to the previous spot. Reset ball costs one. Red bumpers rebound. Amber moving gates follow a fixed cycle.</p>
   <h3>Change the shot</h3><p>Open Standard to pick a technique. Drag the spin dot up for follow, down for draw or sideways for side spin. Curve is an arcade swerve. A jump clears low hazards but can clear a rail too.</p>
   <p>In arcade play, strike through a glowing token to collect it. Choose an item to arm one shot. A mulligan restores the last position, clock, score and bag. Tournaments disable mulligans.</p>
   <h3>Shortcuts</h3><p>← → fine aim · Shift for extra precision · ↑ ↓ power · Space strike · Q shots · S spin · 1–3 items · U undo · C camera · F fullscreen · Tab scorecard · Esc menu.</p>
   <p>Right drag to orbit. Shift + drag to pan. Scroll to zoom. Use WASD and drag to explore on foot. Press C to leave walk mode.</p>`+btn('close','Back to the table','primary wide'))
 }
 function popup(a){
  if(a==='camera')showPop('Camera',cameras.map((t,i)=>row('cam-'+i,'camera',t,'',i===view.mode)).join('')+row('auto','target','Auto follow',db.settings.auto?'On':'Off',db.settings.auto),'camera')
  if(a==='shots')showPop('Shot type',shots.map(([t,s],i)=>row('shot-'+i,'aim',t,s,app.cmd.shot===i)).join(''))
  if(a==='spin')showPop('Cue contact',note('Top for follow, bottom for draw. Drag left or right for side spin.')+`<div class="spinpad"><i style="left:${50+app.cmd.sx*45}%;top:${50-app.cmd.sy*45}%"></i></div>`+bar(secondary('center','Center')+primary('dismiss','Apply')))
 }

 function commitSettings(){
  let s=db.settings
  for(let id of ['adaptive','preview','auto','fps','slow','mute'])s[id]=$('#'+id).checked
  s.units=val('units');s.quality=n('quality');s.shadows=n('shadows');s.lens=$('#lens').checked
  for(let id of ['fx','music','amb'])s[id]=n(id)/100
  audio.apply();save()
 }
 async function action(a,i){
  const g=app.game,p=g.players[g.turn]
  switch(a){
   case 'home':menu();break
   case 'quick':case 'practice':case 'multi':quick(a);break
   case 'reroll':$('#seed').value=newSeed();break
   case 'begin':readSetup();app.begin(setup,profiles.slice(0,mode==='multi'?8:1));break
   case 'more':case 'less':
    readSetup()
    if(a==='more')profiles.push({...copy(preset),name:'Player '+(profiles.length+1),color:['#f8ce54','#e45d76','#6fd1ed','#a0dd71','#e28af4','#f2b474','#cfbaff','#74cdad'][profiles.length],cue:profiles.length})
    else profiles.pop()
    showSetup();break
   case 'career':case 'tour':competition(a);break
   case 'event':{
    const prev=[n('eventVenue'),n('eventLevel')]
    event=i;competition('tour');$('#eventVenue').value=prev[0];$('#eventLevel').value=prev[1];break
   }
   case 'stage':case 'enter':compete(i);break
   case 'records':records();break
   case 'tab':tab=i;records();break
   case 'record':
    record=db.history[i]
    showPanel('Round '+record.config.seed,scoreTable(record.players,record.config.len)+leader(record.players)+bar(secondary('exportRecord','Export CSV')+(!['custom','test'].includes(record.config.mode)?primary('again','Replay course'):'')),'wide','records');break
   case 'again':app.begin({...record.config,mode:'quick',event:-1,undo:1},[db.profile]);break
   case 'exportRecord':exportScore(record);break
   case 'score':scorecard();break
   case 'export':exportScore(g);break
   case 'copy':{
    const c=g.config
    if(['custom','test'].includes(c.mode)){
     download('Cue-Golf-course.json',JSON.stringify({name:c.seed,holes:g.holes,venue:c.venue,cloth:c.cloth}));break
    }
    const params=new URLSearchParams({seed:c.seed,level:c.level,venue:c.venue,holes:c.len===18?18:9,rules:+c.arcade})
    if(c.shuffle)params.set('shuffle','1')
    if(c.mode==='practice')params.set('practice',c.practice)
    let text=location.protocol.startsWith('http')?location.origin+location.pathname+'?'+params:'Seed '+c.seed+' · '+difficulty[c.level]+' · '+(c.shuffle?'Mixed':venues[c.venue][0])+' · '+(c.mode==='practice'?'Hole '+(c.practice+1):c.len+' holes')+' · '+(c.arcade?'Arcade':'Classic')
    try{await navigator.clipboard.writeText(text);toast('Copied course · '+c.seed)}
    catch{showPanel('Share course',field('Copy this seed or link','<input readonly value="'+esc(text)+'">'),'','score');$('#panel input').select()}
    break
   }
   case 'settings':settings();break
   case 'musicToggle':if(!audio.music.src){$('#song').click();return}
    if(audio.music.paused)audio.music.play().catch(()=>toast('Choose a music file'));else audio.music.pause()
    commitSettings();settings();break
   case 'apply':commitSettings();view.setQuality(db.settings.quality,db.settings.adaptive,db.settings.shadows);app.refresh();app.close();break
   case 'equipment':equip=copy(db.profile);equipment();break
   case 'cue':{
    readEquip();equip.cue=i;let old=$('.body').scrollTop;equipment();$('.body').scrollTop=old;break
   }
   case 'buy':if(db.coins<50){toast('Earn coins by finishing a round');return}
    if(!db.owned.includes(equip.cue)){db.coins-=50;db.owned.push(equip.cue);save();equipment()}break
   case 'wear':
    readEquip();db.profile=copy(equip)
    if(!p.ai&&g.players.length===1){Object.assign(p,equip);view.equip(p)}
    save();app.close();toast('Equipment saved · New loadouts apply next round');break
   case 'bag':from='bag';slot=0;inventory();break
   case 'slot':if(from==='bag'){app.action('item-'+i);return}slot=i;inventory();break
   case 'loadout':readSetup();from='setup';slot=0;inventory();break
   case 'editBag':readEquip();from='equipment';slot=0;inventory();break
   case 'pick':{
    let p=from==='setup'?profiles[0]:equip,old=$('.body').scrollTop
    p.loadout[slot]=i;slot=(slot+1)%3;inventory();$('.body').scrollTop=old;break
   }
   case 'saveBag':if(from==='setup'){for(let p of profiles)p.loadout=[...profiles[0].loadout];showSetup()}else equipment();break
   case 'inspect':inspect();break
   case 'help':help();break
   case 'shots':case 'spin':case 'camera':popup(a);break
   case 'auto':db.settings.auto=!db.settings.auto;save();popup('camera');break
   case 'center':app.cmd.sx=app.cmd.sy=0;popup('spin');app.hud();break
   case 'shot':app.cmd.shot=i;app.close();toast(shots[i][1]);break
   case 'cam':view.cameraMode(i);app.close();toast(cameras[i]);break
  }
 }
 function change(e){
  let id=e.target.id
  if(id==='difficulty')$('#reason').textContent=practiceHint[n(id)]
  if(id==='song'&&e.target.files?.length)audio.load(e.target.files[0]).then(()=>{$('[data-act=musicToggle]').textContent='Pause music'}).catch(()=>toast('Unable to play that file.'))
  if(['music','fx','amb','mute'].includes(id)){
   let s=db.settings;s[id]=id==='mute'?e.target.checked:n(id)/100;audio.apply()
  }
 }
 return {action,change}
}
