import {boosts,venues,difficulty,shots,cueNames,finishes,qualities,relative,cloth,frameNames,shapeNames,obstacles,zoneNames,surfaces} from './catalog.js'
import {cameras,cueColors} from './view.js'
import {score,total,standings,canUndo,entries} from './match.js'
export const $=s=>document.querySelector(s)
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const pad=n=>String(n).padStart(2,'0')
const paths={
 menu:'M3 6h18M3 12h18M3 18h13',x:'M5 5l14 14M19 5L5 19',up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',right:'M9 5l7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',
 undo:'M9 5l-6 6 6 6M3 11h10a7 7 0 0 1 7 7v1', sound:'M3 9v6h4l5 4V5L7 9H3m13-1q4 4 0 8m3-11q7 7 0 14',mute:'M3 9v6h4l5 4V5L7 9H3m13 0 6 6m0-6-6 6',
 gear:'M10 3h4l.6 2.2 2 .9 2.1-1.2 2.4 3.8-1.8 1.8v3l1.8 1.8-2.4 3.8-2.1-1.2-2 .9L14 21h-4l-.6-2.2-2-.9-2.1 1.2-2.4-3.8 1.8-1.8v-3L2.9 8.7l2.4-3.8 2.1 1.2 2-.9L10 3 M15.1 12a3.1 3.1 0 1 1-6.2 0 3.1 3.1 0 1 1 6.2 0',
 card:'M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1 M8 8h8M8 12h1m3 0h4M8 16h1m3 0h4',
 camera:'M4 7h4l1.5-3h5L16 7h4a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2 M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9.5 9a2.7 2.7 0 1 1 4 2.4q-1.5.8-1.5 2.6m0 3h.01',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',aim:'M4 20 14 10m-9 6-2 3 2 2 3-2 M21 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M10 16l-2-2',
 flag:'M5 22V3m0 .5q4-3 8 0t7 0v10q-3 3-7 0t-8 0',pin:'M12 22Q4 14 4 9a8 8 0 1 1 16 0q0 5-8 13 M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 bolt:'M14 2 4 14h7l-1 8 10-13h-7l1-7',ghost:'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3-4 3 M9 10v2m6-2v2',
 wave:'M2 6q2-3 5 0t5 0 5 0 5 0M2 12q2-3 5 0t5 0 5 0 5 0M2 18q2-3 5 0t5 0 5 0 5 0',
 magnet:'M4 4v8a8 8 0 0 0 16 0V4h-5v8a3 3 0 0 1-6 0V4H4 M4 9h5m6 0h5',
 snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',
 stop:'M7 3h10l4 4v10l-4 4H7l-4-4V7ZM8 12h8',rocket:'M7 11Q13 2 21 3q0 8-9 14l-5-6M6 14l-3 5 6-2M8 9H3l4-4h5m3 11v5l4-4v-5',
 shrink:'m3 3 6 6H3m6 0V3m12 18-6-6h6m-6 0v6',weight:'M6 8h12l3 12H3L6 8M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 feather:'M3 21 16 8M7 17V12L15 3a4.5 4.5 0 0 1 6 6l-8 8H7',bounce:'M3 5l8 13L21 3m0 7V3h-7M3 21h18',wind:'M3 8h10a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 1v6m0 10v6M1 12h6m10 0h6M12 12h.01',shield:'M12 22q9-4 9-15L12 2 3 7q0 11 9 15M8 12l3 3 5-6',
 hammer:'M3 18 14 7l3 3L6 21ZM12 4l3-2 7 7-3 3Z',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',portal:'M15 12a6 10 0 1 1-12 0 6 10 0 1 1 12 0 M8 12h14m-4-4 4 4-4 4',
 life:'M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6Z',trophy:'M7 3h10v7a5 5 0 1 1-10 0ZM7 5H3q0 8 5 8m9-8h4q0 8-5 8M12 15v6m-5 0h10',
 players:'M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2M17 4a4 4 0 0 1 0 7m2 3q3 1 3 6',
 play:'M6 3v18l15-9Z',save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',swap:'M4 7h16l-4-4m4 14H4l4 4',edit:'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4',
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0Zm7-6v6', link:'m9 15 6-6m-5-2 3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3',
}
export const icon=(n,size=21)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]||paths.target}"/></svg>`
export const btn=(a,label,cls='',help='')=>`<button type="button" data-act="${a}" class="${cls}" ${help?'title="'+esc(help)+'" aria-label="'+esc(help)+'"':''}>${label}</button>`
export const tool=(a,ico,help,cls='')=>btn(a,icon(ico),'square '+cls,help)
export const select=(name,list,value,raw=false)=>`<select id="${name}">${list.map((t,i)=>`<option value="${raw?esc(t):i}" ${String(raw?t:i)===String(value)?'selected':''}>${esc(t)}</option>`).join('')}</select>`
export const field=(title,html,cls='')=>`<label class="field ${cls}"><span>${title}</span>${html}</label>`
export const card=(n,v)=>`<div class="metric"><small>${n}</small><b>${v}</b></div>`
export const brand=`<div class="brand"><svg viewBox="0 0 42 38" width="42" height="38" fill="currentColor"><path d="M13 2h4L9 31H5zM16 2l25 6-28 9z"/><path fill="white" d="M13 27a9 9 0 1 1 2 6H1l1-3h13l1-1H4l1-2z"/><path fill="#122015" d="M21 22q4-1 6 3-4-2-7-1z"/></svg><strong>CUE<span>GOLF</span></strong></div>`
export function token(id){
 let b=boosts[id]
 return b?`<span class="token" style="--accent:${b[3]}">${icon(b[1],23)}</span>`:'<span class="token empty"></span>'
}
export function drawHUD(g,cmd,db,view){
 const c=g.config,h=g.holes[g.index],p=g.players[g.turn],sett=db.settings
 const comp=c.mode==='career'||c.mode==='tour'
 const mode={quick:'Quick play',practice:'Practice',multi:'Pass & play',career:'Career',tour:entries[c.event],test:'Playtest',custom:'Custom course'}[c.mode]
 const info=`<div class="venue">${icon('pin',15)}<span>${venues[h.venue][0]}</span><i></i>${g.players.length>1?esc(p.name):mode}</div>`
 const stats=`<section class="score glass">
 ${card('Hole',pad(g.index+1+c.practice)+(c.len>1?'<sup> / '+pad(c.len)+'</sup>':''))}
 ${card('Par',h.par)}${card('Strokes',g.count)}${card('Score',relative(score(p)))}
 ${tool('score','card','Scorecard & standings (Tab)')}</section>`
 let hotbar=`<header>
 <div class="left">${tool('home','menu','Game menu (Esc)','glass')}<div>${brand}${info}</div></div>
 ${stats}
 <div class="actions">
 ${c.undo!==4?btn('undo',icon('undo')+'<span>'+(p.left===Infinity?'∞':p.left)+'</span>','glass undo','Undo previous strike (U)'):''}
 ${tool('sound',sett.mute?'mute':'sound',sett.mute?'Enable sound':'Mute sound','glass')}
 ${tool('settings','gear','Settings','glass')}
 ${tool('full','full','Fullscreen (F)','glass wideOnly')}
 </div></header>
 <div id="side">${tool('camera','camera','Camera views (C)','glass')}${tool('inspect','target','Inspect table','glass')}${tool('help','help','How to play (H)','glass')}</div>
 <div id="status"></div>`
 const spin=`<span class="spinball"><i style="left:${50+cmd.sx*40}%;top:${50-cmd.sy*40}%"></i></span>`
 let bottom=`<footer><section class="tech glass">
 ${btn('shots',icon('aim',26)+'<div><small>Shot type</small><b>'+shots[cmd.shot][0]+'</b></div>'+icon('up',15),'shot','Select shot type (Q)')}
 ${btn('spin',spin+'<div><small>Spin</small><b id="spinlabel">'+(cmd.sy>.16?'Top':cmd.sy<-.16?'Back':cmd.sx>.12?'Right':cmd.sx<-.12?'Left':'Center')+'</b></div>','spin','Apply spin (S)')}
 </section>
 <section class="power glass"><div class="meter">
 <label for="power"><small>Shot power</small><b id="percent">${cmd.power}%</b></label>
 <input id="power" type="range" min="1" max="100" step="1" value="${cmd.power}" aria-label="Shot power" style="--p:${cmd.power}%">
 </div>${btn('strike','STRIKE '+icon('aim',25),'strike','Strike the ball (Space)')}</section>
 <section class="bag glass">${c.arcade?`<div class="bagTitle"><small>Power-ups</small>${btn('bag',icon('up',14),'','Manage power-ups')}</div><div class="slots">${[0,1,2].map(i=>{let id=p.bag[i],b=boosts[id];return btn(b?'item-'+i:'bag',token(id)+(b?'<sup>1</sup>':''),'slot '+(id!==undefined&&cmd.boost===id?'active':''),b?b[0]+' · '+b[2]:'Empty slot')}).join('')}</div>`:btn('score',icon('card')+'<div><small>Classic</small><b>Scorecard</b></div>','shot')}</section>
 </footer>`
 $('#hud').innerHTML=hotbar+bottom+`<div id="hint">${icon('mouse',15)} Drag to aim <i></i> <kbd>←</kbd><kbd>→</kbd> Fine aim <i></i> <kbd>↑</kbd><kbd>↓</kbd> Power <i></i><kbd>Space</kbd> Strike</div><div id="fps"></div>`
 if(view.mode===6)$('#hint').textContent='W A S D to walk   •   Drag to look   •   C to return'
 else if(view.mode===4)$('#hint').textContent='Drag to orbit   •   Shift + drag to pan   •   Click to aim   •   Scroll to zoom'
 else if([2,3].includes(view.mode))$('#hint').textContent='Drag left or right to aim   •   ↑ ↓ Power   •   Space to strike'
 if(p.ai)$('#hint').textContent='Watching '+p.name
 let label=$('#status')
 if(g.config.mode==='test')label.innerHTML=btn('editor',icon('back',16)+' Return to builder','glass')
 else if(g.finished&&view.mode===6)label.innerHTML=btn('walkNext','Walk to the table on the right','glass')
 else if(p.ai)label.innerHTML=btn('skipAI',icon('play',16)+' Simulate opponents','glass')
 else if(view.mode===6)label.innerHTML=btn('cam-0','Back to table','glass')
 else if(cmd.boost>=0)label.innerHTML=btn('disarm',icon(boosts[cmd.boost][1],16)+boosts[cmd.boost][0]+icon('x',15),'glass')
 $('#hud').classList.toggle('walking',view.mode===6||p.ai)
}
export function showPanel(title,html,wide='',back='',closable=true,sub='Cue Golf'){
 $('#pop').innerHTML=''
 $('#panel').innerHTML=`<div class="veil"><section role="dialog" aria-label="${esc(title)}" class="panel glass ${wide}"><div class="panelHead">${back?tool(back,'back','Back'):''}<div><small>${esc(sub)}</small><h2>${esc(title)}</h2></div>${closable?tool('close','x','Close'):''}</div><div class="body">${html}</div></section></div>`
}
export function showPop(title,html,side=''){
 $('#pop').innerHTML=`<section class="popover glass ${side}"><div class="popTitle">${title}${tool('dismiss','x','Close')}</div>${html}</section>`
}
export function row(a,i,t,s='',active=false){
 return btn(a,(typeof i==='string'&&i.startsWith('<')?i:icon(i))+'<div><b>'+t+'</b>'+(s?'<small>'+s+'</small>':'')+'</div>'+icon('right',16),'row'+(active?' selected':''))
}
export function scoreTable(players,len,holes=null,offset=0){
 let per=Math.min(9,len),result=''
 for(let j=0;j<len;j+=9){
  const line=(name,arr,last='',cls='')=>'<tr class="'+cls+'"><th>'+esc(name)+'</th>'+Array.from({length:per},(_,i)=>'<td>'+(arr[i+j]??'–')+'</td>').join('')+'<th>'+last+'</th></tr>'
  const par=holes?holes.map(h=>h.par):Array.from({length:len},(_,i)=>players.find(p=>p.card[i])?.card[i].par)
  result+='<div class="scroll"><table>'+line('Hole',Array.from({length:len},(_,i)=>i+1+offset),'Total')+line('Par',par,par.slice(j,j+per).reduce((a,b)=>a+(b||0),0),'par')+players.map(p=>line(p.name,p.card.map(r=>'<span class="'+(r.strokes<r.par?'good':r.strokes>r.par?'bad':'')+'">'+r.strokes+'</span>'),p.card.slice(j,j+per).reduce((n,r)=>n+r.strokes,0))).join('')+'</table></div>'
 }
 return result
}
export function leader(players){
 return '<h3>Standings</h3>'+standings(players).map(({p,i,score,strokes},rank)=>`<div class="rank ${!p.ai?'human':''}"><small>${pad(rank+1)}</small><b>${esc(p.name)}</b><span>${p.out?'Eliminated':'Thru '+p.card.length}</span><span>${strokes} strokes</span><b>${relative(score)}</b></div>`).join('')
}
export const download=(file,data,mime='application/json')=>{
 const url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a')
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)
}
export function exportScore(g){
 const lines=[['Seed','Rules','Player','Hole','Venue','Par','Strokes','Result','Relative','Water','Out','Scratch','Power-ups','Cushions','Finish distance (m)']]
 for(const p of g.players)for(const r of p.card)lines.push([g.config.seed,g.config.arcade?'Arcade':'Classic',p.name,r.n,venues[r.venue][0],r.par,r.strokes,r.result,r.strokes-r.par,r.water,r.out,r.scratch,r.used,r.banks,r.longest.toFixed(2)])
 download('Cue-Golf-'+g.config.seed+'.csv',lines.map(l=>l.map(v=>'"'+(typeof v==='string'&&/^[=+@\-\t\r]/.test(v)?"'":'')+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv')
}
