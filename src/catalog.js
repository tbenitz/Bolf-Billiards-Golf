// Each venue has its own floor, lighting recipe, wall palette and architectural kit.
export const venues=[
 ['The Breakroom','Neighborhood bar',0x412316,0xb25829,0xffaf5e,0x11212a,'pub'],
 ['Fox Hollow','Golf clubhouse',0x643b21,0xc49058,0xffdca4,0x9fc6cf,'club'],
 ['The Galleria','Shopping mall',0xa5a097,0x306472,0x99ffef,0xbacdda,'mall'],
 ['Royale','Casino resort',0x43102b,0xa36a32,0xffcb65,0x301631,'casino'],
 ['Overtime','Sports bar',0x442314,0xa02026,0xff602e,0x143858,'sports'],
 ['Afterglow','Rooftop lounge',0x372d32,0xbc5054,0xff8556,0x82486b,'roof'],
 ['Timberline','Mountain lodge',0x4a301d,0xa07549,0xffb560,0x9dbad2,'lodge'],
 ['Palm Cay','Tropical resort',0x854e22,0xe8ad59,0xffbd6b,0x75c2cc,'beach'],
 ['Bay 09','Industrial warehouse',0x49433d,0xd67a1b,0xffbc62,0x414761,'works'],
 ['Orchid House','Botanical conservatory',0x426253,0x246b4c,0xffe48e,0xa9cdbc,'garden'],
 ['The Summit','Luxury penthouse',0x484b52,0xc59152,0xffe1bf,0x38436c,'suite'],
 ['Phase Shift','Futuristic arcade',0x111222,0x4c27a6,0x34edfd,0x141030,'neon']
]
export const difficulty=['Relaxed','Easy','Standard','Advanced','Expert']
export const shots=[
 ['Standard','A level strike. Aim with the pointer or arrow keys.'],
 ['Power','A stronger strike with up to 32% more speed.'],
 ['Precision','A slower strike with finer keyboard adjustment.'],
 ['Draw','Backspin pulls the ball back after contact.'],
 ['Follow','Topspin carries the ball through contact.'],
 ['Curve','Arcade swerve. Use side spin to change direction.'],
 ['Jump','A steep strike to clear low walls and water.'],
 ['Bank','An extended guide through cushion rebounds.']
]
// name, icon, description, accent
export const boosts=[
 ['Super Strike','bolt','30% more launch speed.','#ffc05b'],
 ['Ghost Ball','ghost','Pass through the first obstacle you touch.','#b6a1ff'],
 ['Water Walker','wave','Roll across water and gaps filled with water.','#56d9ff'],
 ['Magnet Pocket','magnet','The cup attracts your ball within 42 cm.','#ff8498'],
 ['Freeze Time','snow','Moving mechanisms freeze for this shot.','#90e4ff'],
 ['Jump Boost','up','Leap higher, even with a level cue.','#d2f279'],
 ['Sticky Ball','stop','Double the rolling resistance.','#fb9658'],
 ['Rocket Roll','rocket','Accelerate for the first 0.38 seconds.','#fc9364'],
 ['Shrink Ball','shrink','Roll at 63% of normal size.','#82e1b7'],
 ['Heavy Ball','weight','Double mass resists fans and other balls.','#c3c9dc'],
 ['Feather Ball','feather','Lower gravity and a little loft.','#cfeafe'],
 ['Extra Bounce','bounce','Near-elastic cushion rebound.','#ff9764'],
 ['Wind Immunity','wind','Ignore fan forces.','#9addf1'],
 ['Perfect Aim','target','Preview the full path through every collision.','#dcfb76'],
 ['Mulligan','undo','Use immediately to undo a completed strike.','#f6ce7b'],
 ['Penalty Shield','shield','Cancel one hazard penalty.','#76caff'],
 ['Obstacle Buster','hammer','Break through one bumper or gate.','#fe835c'],
 ['Time Slow','clock','Moving mechanisms run at quarter speed.','#f0a6ff'],
 ['Portal Shot','portal','Warp once from the violet ring to its partner.','#c6a0ff'],
 ['Second Chance','life','Wrong pocket refunds your shot and any penalty.','#ff7da0']
]
export const cueNames=['Maple Classic','Walnut House','Ash & Brass','Cherrywood','Ebony Eight','Birch Crown','Carbon S','Slate Pro','Graphite Air','Onyx 12','Alloy Core','Black Ice','Aurum','Ivory Crest','Rose Inlay','Imperial','Malachite','Platinum','Candy Pop','Citrus','Riviera','Coral Club','Zebra','Dragon Fruit','Ion','Photon','Pulse','Aperture','Short Hop','Skyhook']
export const finishes=['Solid','Stripe','Metallic','Crystal','Marble','Aurora']
export const cloth=['Emerald','Ocean','Claret','Violet','Midnight','Sage','Copper']
export const qualities=['Low','Balanced','High','Ultra','Photography']
export const surfaces={
 Felt:[.78,2.13,.83,'#127857'],Tournament:[.56,1.95,.86,'#087684'],Carpet:[1.28,2.9,.70,'#54694e'],
 Sand:[4.2,5.4,.5,'#e5b365'],Rubber:[1.73,3.3,.97,'#9e4954'],Ice:[.17,.43,.84,'#aff4fc'],
 Hardwood:[.55,1.58,.76,'#b97841'],Glass:[.4,1.2,.88,'#86cad5'],Rough:[1.97,3.1,.70,'#33553a'],Turf:[1.05,2.8,.75,'#79a541'],
 Oil:[.09,.22,.67,'#40344e'],Sticky:[5.4,6.4,.46,'#a05fa9']
}
export const zoneNames=['Water','Stream','Fountain','Channel','Gap','Bridge','Ferry','Ramp','Plateau','Slope','Fan','Belt','Spinner','Magnet','Lift','Seesaw','Wave','Current','Cascade','Pond','Island',...Object.keys(surfaces)]
export const shapeNames=['Classic','Club','Extended','Octagon','Oval','Circle','L shape','Causeway','Twin bays','Hourglass','Dome','Courtyard','Dogleg','Diamond']
export const frameNames=['Walnut','Tournament','Tavern','Marble','Glass','Ebony']
// Collision templates. Each leaf is a capsule [x,z,length,radius,angle,height,restitution].
// Compound mechanisms share an origin and clock, including their moving collision surfaces.
export const obstacles=[]
const pi=Math.PI
const p=(x=0,z=0,r=.095,h=.12,e=.94)=>[x,z,0,r,0,h,e]
const bar=(l,a=0,x=0,z=0,r=.035,h=.094,e=.82)=>[x,z,l,r,a,h,e]
const star=(n,l,r=.027)=>Array.from({length:n},(_,i)=>bar(l,i*pi/n,0,0,r))
const ring=(n,r,s,off=0)=>Array.from({length:n},(_,i)=>p(Math.cos(i*2*pi/n+off)*r,Math.sin(i*2*pi/n+off)*r,s))
const add=(name,parts,motion='fixed',rate=1,reach=0)=>obstacles.push({name,parts,motion,rate,reach,
 radius:Math.max(...parts.map(([x,z,l,r])=>Math.hypot(x,z)+l/2+r))+reach})
add('Brass bumper',[p()])
add('Spring pin',[p(0,0,.069,.16,1.15)])
add('Rubber drum',[p(0,0,.133,.105,.68)])
add('Twin posts',[p(0,-.137,.06),p(0,.137,.06)])
add('Tripod',ring(3,.116,.059))
add('Four corners',ring(4,.154,.05,pi/4))
add('Pinwheel',ring(5,.143,.044),'rot',1.8)
add('Crown',ring(6,.16,.04))
add('Slalom',[p(-.13,-.078,.06),p(0,.078,.06),p(.13,-.078,.06)])
add('Triangle rack',[p(0,0,.052),...ring(3,.135,.065)])
add('Low fence',[bar(.37,0,0,0,.025,.048)])
add('Long rail',[bar(.58)])
add('Bank block',[bar(.33,pi/4,0,0,.05)])
add('Spring gate',[bar(.26,pi/2,0,0,.03,.09,1.17)],'slide',2,.125)
add('Sliding wall',[bar(.34)],'slide',1.6,.205)
add('Shuttle bumper',[p()],'slide',2.4,.22)
add('Orbit bumper',[p(0,0,.078)],'orbit',1.7,.21)
add('Hammer',[p(.16,0,.086),bar(.21,0,.045)],'swing',2.2)
add('Pendulum',[p(.225,0,.071),bar(.21,0,.105,0,.021)],'swing',1.5)
add('Windmill',star(2,.56),'rot',1.44)
add('Revolving door',[bar(.54)],'rot',1.12)
add('Turbine',star(3,.46,.022),'rot',-1.78)
add('Saw rotor',star(4,.385,.019),'rot',2.24)
add('Pinball flipper',[bar(.31,0,.135,0,.042,.078,1.04)],'flip',3.2)
add('Paddle pair',[bar(.18,0,-.115),bar(.18,0,.115)],'swing',2.7)
add('Boom crane',[bar(.36,0,.11,0,.027),p(.289,0,.046)],'rot',.76)
add('Revolving drum',[p(),...ring(3,.114,.05)],'rot',-2.3)
add('Beacon',[p(),p(.176,0,.042)],'rot',2.5)
add('Fan blades',star(3,.6,.016),'rot',.84)
add('Swing bridge',[bar(.46,0,0,0,.064,.065)],'swing',1.5)
add('Crossroads',star(2,.36))
add('Tee gate',[bar(.32),bar(.19,pi/2,0,.095)])
add('Elbow',[bar(.24,0,-.035,-.1),bar(.24,pi/2,.085,.02)])
add('Funnel',[bar(.28,.46,0,-.145),bar(.28,-.46,0,.145)])
add('Tunnel',[bar(.41,0,0,-.125),bar(.41,0,0,.125)])
add('Chicane',[bar(.28,0,-.09,-.065),bar(.28,0,.09,.065)])
add('Arrowhead',[bar(.235,.77,0,.081),bar(.235,-.77,0,-.081)])
add('Zigzag',[bar(.195,.77,-.14),bar(.195,-.77),bar(.195,.77,.14)])
add('Fork',[bar(.215,0,-.08),bar(.19,.64,.096,.056),bar(.19,-.64,.096,-.056)])
add('Hurdle',[bar(.34,0,0,0,.021,.045),p(-.17,0,.043),p(.17,0,.043)])
add('Elevator',[bar(.365,0,0,0,.044,.165)],'rise',2.1)
add('Portcullis',[bar(.383),p(-.2,0,.065),p(.2,0,.065)],'rise',1.75)
add('Pop-up posts',ring(3,.14,.054),'rise',3)
add('Vault door',[bar(.27,pi/2,0,0,.067)],'slide',.9,.24)
add('Rail car',[bar(.214,0,0,0,.078)],'long',1.44,.258)
add('Trolley pair',[p(-.12,0,.069),p(.12,0,.069)],'slide',1.32,.166)
add('Moving blocks',[bar(.09,0,-.132,0,.055),bar(.09,0,.132,0,.055)],'long',1.67,.13)
add('Piston',[bar(.184,pi/2,0,0,.042,.1,1.09)],'long',3.24,.19)
add('Orbital rail',[bar(.237)],'orbit',1.27,.129)
add('Button',[p(0,0,.133,.159)],'rise',2.24)
add('Dumbbell',[bar(.293),p(-.147,0,.071),p(.147,0,.071)],'rot',1.28)
add('Triple arm',[...ring(3,.163,.048),p(0,0,.053)],'rot',-1.67)
add('Trip gate',[bar(.25,0,.1,0,.031,.055)],'flip',1.76)
add('Metronome',[bar(.411),p(-.205,0,.053)],'swing',1.03)
add('Wind vane',[bar(.3),bar(.157,pi/2,.15)],'rot',1.56)
add('Turnstile',[...star(2,.392),p()],'rot',-.82)
add('Box maze',[bar(.28,0,0,-.155),bar(.28,0,0,.155),bar(.17,pi/2,.18),bar(.066,pi/2,-.18,-.13)])
add('Switchback',[bar(.27,0,-.064,-.167),bar(.27,0,.064,.167),bar(.28,pi/2,.2,-.027)])
add('Squeeze',[p(-.124,0,.073),p(.124,0,.073)],'swing',1.34)
add('Clockwork',[...ring(4,.19,.043),bar(.265,pi/4)],'rot',1.23)
export const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angle=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x)
export const point=(x,z)=>({x,z})
export function rng(str){
 let a=1779033703
 for(const c of String(str))a=Math.imul(a^c.charCodeAt(0),3432918353)
 return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
export const scoreName=(strokes,par)=>strokes==1?'Hole in one':({'-3':'Albatross','-2':'Eagle','-1':'Birdie',0:'Par',1:'Bogey',2:'Double bogey',3:'Triple bogey'})[strokes-par]||relative(strokes-par)
export const relative=n=>n>0?'+'+n:n===0?'E':String(n)
export const newSeed=()=>Math.random().toString(36).slice(2,9).toUpperCase()
