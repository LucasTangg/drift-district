import {engineSwaps} from './power.js'
const r=(key,label,min,max,step,unit='')=>({key,label,min,max,step,unit,type:'range'})
const choice=(key,label,names,raw=false)=>({key,label,names,raw,type:'select'})
const list=(key,label,names)=>choice(key,label,names,true)
const toggle=(key,label)=>choice(key,label,['Off','On'])
const color=(key,label)=>({type:'color',key,label})
const text=(key,label,length)=>({type:'text',key,label,length})
export const palette=['#f0481b','#ffbd18','#bd0d24','#9d357f','#6436ac','#1a5de0','#28aebe','#225d47','#6c725f','#dbc59d','#e2e6e8','#9ca7af','#333943','#101115']
export const kits={
 Factory:{front:0,rear:0,skirts:0,flare:0,fenders:0,splitter:0,diffuser:0,wing:0,hood:0,tow:0},
 Street:{front:1,rear:1,skirts:1,flare:0,fenders:0,splitter:1,diffuser:1,wing:1,hood:0,tow:0},
 Touring:{front:3,rear:3,skirts:3,flare:3,fenders:1,splitter:0,diffuser:1,wing:3,hood:0,tow:0},
 Circuit:{front:2,rear:2,skirts:1,flare:1,fenders:1,splitter:1,diffuser:1,wing:4,hood:2,tow:1},
 'Time attack':{front:4,rear:4,skirts:2,flare:2,fenders:1,splitter:1,diffuser:1,wing:5,hood:2,tow:1}
}
const wheels=['Six spoke','Turbine 10','Split five','Basket weave','Directional 7','Aero disc','Deep four','Rally split 8']
export const visual={
 Paint:[color('paint','Body color'),list('finish','Finish',['Solid','Metallic','Pearl','Matte','Carbon','Satin','Candy','Color shift','Chrome']),r('tint','Window tint',0,95,1,'%'),list('glow','Underglow',['Off','Amber','Ice','Violet','Mint','Rose'])],
 Graphics:[list('livery','Vinyl',['Clean','Vector','Twin stripe','Club sport','Rising sun','Checker fade','Mountain team','Touring works','Speed lines','Heritage']),text('number','Race number',3),color('vinyl','Accent color'),color('secondary','Second color'),r('vinylOpacity','Vinyl opacity',0,100,1,'%'),text('plate','License plate',8)],
 Decals:[{key:'sticker',type:'upload'},r('stickerScale','Image size',10,300,5,'%'),r('stickerX','Image horizontal',-100,100,1),r('stickerY','Image vertical',-90,90,1),r('stickerTurn','Image rotation',-180,180,1,'°'),r('stickerOpacity','Image opacity',0,100,1,'%'),text('decal','Door lettering',18),choice('decalFont','Typeface',['Racing','Block','Monospace','Script']),r('outline','Outline',0,16,1),r('decalScale','Letter size',30,195,5,'%'),r('decalX','Horizontal',-75,75,1),r('decalY','Vertical',-90,90,1),r('decalTurn','Rotation',-180,180,1,'°')],
 Body:[choice('front','Front bumper',['Standard','Street lip','Track canards','Touring ducts','Time attack']),choice('rear','Rear bumper',['Standard','Street valance','Track spats','Touring vents','Time attack']),choice('skirts','Side skirts',['Standard','Street','Winglets','Sculpted']),choice('flare','Fenders',['Standard','Bolt-on 48 mm','Vented 83 mm','Smooth 58 mm']),toggle('fenders','Fender vents'),choice('hood','Hood',['Body color','Carbon','Vented']),toggle('scoop','Roof scoop'),choice('mirror','Mirrors',['Delete','Street','Carbon GT']),toggle('tow','Tow hook')],
 Aero:[choice('wing','Rear wing',['None','Street spoiler','GT wing','Ducktail','Pedestal','Twin plane']),toggle('splitter','Front splitter'),toggle('diffuser','Rear diffuser'),choice('exhaust','Exhaust',['Single','Free flow','Dual']),choice('head','Headlights',['Projector','Ice LED','Smoked amber']),choice('tail','Taillights',['Ruby','Smoked','Clear lens'])],
 Wheels:[choice('rimF','Front wheel',wheels),choice('rimR','Rear wheel',wheels),color('rimColor','Wheel finish'),r('widthF','Front width',175,335,5,'mm'),r('widthR','Rear width',175,345,5,'mm'),r('offsetF','Front spacer',-20,45,1,'mm'),r('offsetR','Rear spacer',-20,45,1,'mm'),r('profileF','Front sidewall',-18,17,1,'mm'),r('profileR','Rear sidewall',-18,17,1,'mm'),choice('letters','Tire print',['None','White','Gold']),color('caliper','Caliper paint')],
 Fitment:[r('rideF','Front height',-47,35,1,'mm'),r('rideR','Rear height',-47,35,1,'mm'),r('camberF','Front camber',-9,2,.1,'°'),r('camberR','Rear camber',-9,2,.1,'°')]
}
const stage=['Factory','Street','Sport','Race']
export function mechanical(car,b){
 const swaps=car.drive==='AWD'||car.id==='350z'||car.id==='mustang'?[]:[list('swap','Engine',['Original',...Object.keys(engineSwaps).filter(k=>car.length>4.3||!k.includes('I6'))])]
 return {
 Engine:[...swaps,choice('ecu','ECU map',stage),choice('turbo','Turbocharger',['Factory','Quick spool','Mid-frame','Large frame']),r('boost','Boost target',.15,2.2,.05,'bar'),choice('intake','Intake',stage),choice('exhaust','Exhaust',['Single','Free flow','Dual']),choice('cooler','Intercooler',stage),choice('internals','Internals',['Factory','Forged','Race']),r('redline','Rev limit',5400,10500,100,'rpm')],
 Gearing:[list('gearbox','Transmission',['Auto','Manual','Sequential']),choice('clutch','Clutch',['Factory','Sport','Twin disc']),r('final','Final drive',2.3,6,.01),...b.gears.map((x,i)=>r('gear'+i,'Gear '+(i+1),.45,5.15,.01))],
 Drive:[list('drive','Driven wheels',['RWD','AWD','FWD']),...(b.drive==='AWD'?[r('split','Front bias',10,90,1,'%')]:[]),list('diff','Differential',['Open','LSD','Locked']),...(b.diff==='LSD'?[r('lock','LSD locking',0,100,1,'%')]:[]),r('angle','Steering lock',26,70,1,'°')],
 Springs:[r('springF','Front springs',18,160,1,'N/mm'),r('springR','Rear springs',18,160,1,'N/mm'),r('compression','Compression',1,9,.1,'kN·s/m'),r('rebound','Rebound',1,10,.1,'kN·s/m'),r('barF','Front anti-roll',0,52,1,'N/mm'),r('barR','Rear anti-roll',0,52,1,'N/mm')],
 Alignment:[...visual.Fitment,r('caster','Caster',2,12,.1,'°'),r('toeF','Front toe',-.62,.62,.01,'°'),r('toeR','Rear toe',-.62,.62,.01,'°')],
 Tires:[list('tire','Compound',['Street','Sport','Drift','Slick','Rain']),r('psiF','Front pressure',20,47,1,'psi'),r('psiR','Rear pressure',20,47,1,'psi'),...visual.Wheels.slice(3,5),r('brakes','Brake force',45,148,1,'%'),r('balance','Front bias',40,85,1,'%'),r('hand','Handbrake',20,166,1,'%')],
 Chassis:[r('lighten','Weight reduction',0,18,1,'%'),r('ballast','Front weight shift',-7,7,1,'%'),choice('brace','Reinforcement',['Factory','Strut brace','Cage']),...visual.Aero.slice(0,3)]
 }
}
export const assistOptions=[list('mode','Handling',['Arcade','Assisted','Simulation']),r('counter','Countersteer assist',0,1,.05),r('recovery','Recovery assist',0,1,.05),r('sensitivity','Steering speed',.35,2.25,.05),r('linearity','Stick linearity',.65,2.8,.05),r('deadzone','Stick dead zone',0,.39,.01)]
