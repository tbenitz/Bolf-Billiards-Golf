// No network requests. Ambience, table sounds and victory accents are synthesized.
export function makeAudio(settings){
 let context,fx,ambient,random,roll,volume
 const music=new Audio()
 music.loop=true
 function apply(){
  const v=settings.mute?0:1
  music.volume=settings.music*v
  if(context){fx.gain.value=settings.fx*v;ambient.gain.value=settings.amb*v}
 }
 function source(target,freq,duration,gain,delay=0,end=freq,noise=false){
  if(!context||settings.mute)return
  let t=context.currentTime+delay,src=noise?context.createBufferSource():context.createOscillator(),amp=context.createGain()
  if(noise){
   src.buffer=random
   let f=context.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=.9;src.connect(f).connect(amp)
  }else{src.frequency.value=freq;src.frequency.exponentialRampToValueAtTime(end,t+duration);src.connect(amp)}
  amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(gain,t+Math.min(duration*.09,.014))
  amp.gain.exponentialRampToValueAtTime(.0001,t+duration);amp.connect(target)
  src.start(t);src.stop(t+duration+.005)
 }
 function init(){
  if(context){if(context.state==='suspended')context.resume();return}
  try{context=new AudioContext()}catch{return}
  let a=context
  random=a.createBuffer(1,a.sampleRate*2,a.sampleRate)
  const data=random.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  fx=a.createGain();fx.connect(a.destination);ambient=a.createGain();ambient.connect(a.destination)
  const loop=(bus,hz,amount)=>{
   let n=a.createBufferSource(),f=a.createBiquadFilter(),gain=a.createGain()
   n.buffer=random;n.loop=true;f.type='lowpass';f.frequency.value=hz
   n.connect(f).connect(gain).connect(bus);gain.gain.value=amount;n.start();return {f,gain}
  }
  loop(ambient,340,.095);roll=loop(fx,240,0)
  apply()
 }
 function sound(k,v=1){
  if(!context||settings.mute)return
  const a=Math.min(.6,.052+.105*v)
  const tone=(...args)=>source(fx,...args)
  if(['ball','bumper','strike','rail','land'].includes(k)){
   let f={ball:1430,bumper:682,strike:965,rail:234,land:161}[k]
   tone(f,.082,a,0,f*.56);tone(f*2.86,.05,a*.48,0,f,true);tone(f*.412,.106,a*.52)
  }else if(k==='water'){tone(970,.54,.67,0,80,true);for(let j=0;j<5;j++)tone(306+56*j,.18,.058,j*.047,60)}
  else if(k==='cup'||k==='scratch'||k==='out'){tone(312,.31,.39,0,67);tone(428,.26,.49,.074,81,true);tone(242,.12,.16,.19,111)}
  else if(k==='win'){[523,659,784,1046].forEach((n,i)=>tone(n,.63,.113,.106*i));tone(1270,1.83,.135,.25,80,true)}
  else if(k==='loot'||k==='phase'){tone(680,.23,.09,0,934);tone(1280,.27,.08,.112)}
  else if(k==='gate')source(ambient,186,.185,.052,0,83,true)
  else if(k==='fountain')source(ambient,1940,1.25,.061,0,475,true)
  else tone(462,.079,.051,0,228)
 }
 function rolling(speed){
  if(!roll)return
  roll.gain.gain.setTargetAtTime(Math.min(.15,speed*.048),context.currentTime,.06)
  roll.f.frequency.value=156+speed*110
 }
 return {init,apply,sound,rolling,music,load(file){
  if(music.src)URL.revokeObjectURL(music.src)
  music.src=URL.createObjectURL(file);apply();return music.play()
 }}
}
