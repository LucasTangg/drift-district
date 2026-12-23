import {clamp,lerp,min,max,abs,smooth,PI,interpolate} from './math.js'
export const rpmPerRad=30/PI
export const engineSwaps={
 '2.0 turbo I4':{engine:'SR20DET',torqueNm:274.6,torqueRPM:4800,powerKW:184,powerRPM:6400,layout:'I4',displacementCc:1998,induction:'turbo',extraMass:0},
 '2.5 turbo I6':{engine:'RB25DET',torqueNm:343,torqueRPM:3200,powerKW:206,powerRPM:6400,layout:'I6',displacementCc:2498,induction:'turbo',extraMass:48},
 '3.0 twin turbo I6':{engine:'2JZ-GTE',torqueNm:441,torqueRPM:3600,powerKW:206,powerRPM:5600,layout:'I6',displacementCc:2997,induction:'turbo',extraMass:68},
 '5.7 NA V8':{engine:'LS1',torqueNm:475,torqueRPM:4400,powerKW:257,powerRPM:5600,layout:'V8',displacementCc:5665,induction:'natural',extraMass:34}
}
export function tireSize(code){
 const [width,profile,rim]=code.match(/[\d.]+/g).map(Number)
 return {width,profile,rim,radius:width*profile*.00001+rim*.0127}
}
// Mesh and kinematics share the same rolling radii, arch centres and usable track.
export const wingLoad=[0,1,2,.41,1.48,2.48]
export const wingMass=[0,4,8,2,5,10]
export function fitment(car,b){
 const stock=[tireSize(car.frontTire).radius,tireSize(car.rearTire).radius]
 const crown=Math.max(...stock)*2000+47
 const flare=[0,48,83,58][b.flare]||0
 const fit={}
 for(const [i,k] of ['F','R'].entries()){
   const radius=stock[i]*1000+b['profile'+k],a=b['camber'+k]*PI/180
   const width=b['width'+k],offset=b['offset'+k],ride=b['ride'+k]
   // Contact lies on the rounded shoulder at high camber.
   const roll=radius*Math.cos(a)+.364*width*Math.abs(Math.sin(a))
   const center=Math.max(roll,radius)
   const track=i?car.rearTrack:car.frontTrack
   const space=(car.width-track)*500+flare
   const shoulder=.498*width*Math.cos(a)+.65*radius*Math.sin(a)
   const limit=Math.floor(space-shoulder+2)
   const spacer=Math.min(offset,limit)
   const height=Math.max(ride,Math.ceil(center*2+11-crown-1e-5))
   fit[k]={radius:radius*.001,center:center*.001,height,offset:spacer,
      clearance:Math.round(crown+height-2*center),inset:Math.round(space-shoulder-spacer),adjusted:spacer!==offset||height!==ride}
 }
 return fit
}
export const turboCar=e=>/turbo/i.test(e.induction)
export function buildFor(c,street=true){
 const tuned=street?1:0,boost=turboCar(c)
 const rim=['s14','r34','e46','350z','fd'].includes(c.id)?2:['e36','s2000','jzx100','sti','fc'].includes(c.id)?1:0
 return {ecu:tuned,turbo:tuned&&(boost||c.powerKW<142)?1:0,boost:boost?.72+.38*tuned:.55,intake:tuned,exhaust:tuned,cooler:tuned,internals:0,swap:'Original',
   redline:Math.ceil((c.powerRPM+900)/100)*100,gears:[...c.gears],final:c.finalDrive,clutch:tuned,gearbox:'Auto',diff:tuned?'LSD':'Open',lock:74,drive:c.drive,split:32,
   springF:Math.round(c.mass*.043+10*tuned),springR:Math.round(c.mass*.035+13*tuned),
   compression:3.3,rebound:4.4,barF:20,barR:18,rideF:-24*tuned,rideR:-21*tuned,
   camberF:-.8-2*tuned,camberR:-.6-.9*tuned,caster:6.5,toeF:-.06,toeR:.09,angle:37+24*tuned,
   tire:'Sport',psiF:31,psiR:33,widthF:tireSize(c.frontTire).width+10*tuned,widthR:tireSize(c.rearTire).width+20*tuned,
   brakes:100,balance:63,hand:100,lighten:0,ballast:0,brace:tuned,
   splitter:tuned,wing:tuned,diffuser:tuned,body:tuned,front:tuned,rear:tuned,skirts:tuned,
   rimF:rim,rimR:rim,caliper:'#be2920',letters:0,offsetF:9*tuned,offsetR:9*tuned,profileF:0,profileR:0,flare:0,fenders:0,mirror:1,scoop:0,hood:0,head:0,tail:0,tow:0,
   paint:c.color||'#ed3918',finish:'Metallic',rimColor:c.id==='sti'?'#c99e52':['r34','evo9','r32','s2000'].includes(c.id)?'#43444c':'#97989b',tint:32,glow:'Off',
   plate:c.id==='s13'?'13-00':String(c.year),livery:'Clean',decal:'',vinyl:'#f4eadb',decalX:0,decalY:0,decalScale:100,decalTurn:0,decalFont:0,outline:4,
   secondary:'#151922',number:'07',vinylOpacity:100,sticker:'',stickerScale:100,stickerX:0,stickerY:0,stickerTurn:0,stickerOpacity:100}
}
export function derive(car,b){
 const engine=b.swap==='Original'?car:engineSwaps[b.swap]||car
 const extra=(engine.extraMass||0)-(b.swap==='Original'?0:clamp((car.displacementCc-2000)*.025,-10,56))
 const fit=fitment(car,b)
 const wing=wingLoad[b.wing]
 const mass=car.mass+extra-b.lighten*.01*car.mass+9*b.brace+4*b.turbo+wingMass[b.wing]
 const wf=clamp((car.front||.535)+.01*b.ballast+.45*extra/mass,.415,.67)
 const frontRadius=fit.F.radius,radius=fit.R.radius
 const ratio=b.final*car.primaryReduction
 const hasTurbo=turboCar(engine)
 const boost=b.turbo?min(b.boost,[0,1.23,1.72,2.2][b.turbo]):hasTurbo?min(.85,b.boost):0
 const boostStart=(hasTurbo?1350:1900)+420*b.turbo
 const natural=1/(hasTurbo?1.515:1)
 const t=engine.torqueNm,r=engine.torqueRPM,p=engine.powerRPM
 const tp=engine.powerKW*1000*rpmPerRad/p
 const peak=min(r,p-200)
 const curve=[[700,t*.525],[peak*.53,t*.79],[peak*.82,t*.958],[peak,t],[p,tp],[p+800,tp*.839],[p+2500,tp*.567]]
 const drive=b.drive==='RWD'?0:b.drive==='FWD'?1:b.split*.01
 return {car,b,fit,wing,engine,wf,mass,radius,frontRadius,ratio,boost,boostStart,natural,curve,drive,
   powerMod:(1+.037*b.ecu+.022*b.intake+.029*b.exhaust+.016*b.internals+.013*b.cooler)*(1-.06*max(0,boost-1.16-.21*b.internals)),
   tau:.16+.076*b.turbo-.014*b.cooler,inertia:clamp(.136+.000039*engine.displacementCc-.012*b.clutch,.12,.43),
   cg:(car.cg||.477)+.0005*(fit.F.height+fit.R.height)-b.lighten*.001,
   yawInertia:mass*(car.wheelbase**2*.204+car.width**2*.081)*(car.yaw||1),
   efficiency:.9+.012*b.clutch-(b.drive==='AWD'?.054:0),idle:max(850,p*.14),
   drag:.385*car.width*car.height*.54+.026*wing+.005*b.splitter+.01*b.flare-.012*b.diffuser,
   maxRPM:b.redline}
}
export const boostTarget=(p,rpm,throttle=1)=>p.boost*smooth(p.boostStart,p.boostStart+1800,rpm)*throttle*(1-.09*smooth(p.maxRPM-1400,p.maxRPM,rpm))
export function engineTorque(p,rpm,boost=boostTarget(p,rpm)){
 return interpolate(p.curve,rpm)*p.natural*p.powerMod*(1+boost*.715)*(1+.025*p.b.internals*smooth(p.engine.powerRPM-500,p.engine.powerRPM+1100,rpm))
}
export function speedInGear(p,g,rpm=p.maxRPM){
 return rpm*3.6*(p.radius*(1-p.drive)+p.frontRadius*p.drive)/(rpmPerRad*p.ratio*p.b.gears[g-1])
}
export function dyno(p){
 let samples=[],peak=0,torque=0,powerRPM=0,torqueRPM=0
 for(let rpm=800;rpm<=p.maxRPM;rpm+=50){
   const boost=boostTarget(p,rpm),nm=engineTorque(p,rpm,boost),hp=nm*rpm/7120.91
   if(hp>peak){peak=hp;powerRPM=rpm}
   if(nm>torque){torque=nm;torqueRPM=rpm}
   samples.push({rpm,boost,nm,hp,gears:p.b.gears.map((_,i)=>speedInGear(p,i+1,rpm))})
 }
 return {samples,peak,torque,powerRPM,torqueRPM}
}
