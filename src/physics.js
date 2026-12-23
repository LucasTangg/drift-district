import {clamp,lerp,smooth,damp,approach,wrap,RAD,DEG,abs,sin,cos,atan2,sign,min,max,hypot,sqrt} from './math.js'
import {derive,engineTorque,boostTarget,rpmPerRad} from './power.js'

export const STEP=1/120
const GRAVITY=9.81
const tireGrip={Street:.958,Sport:1.07,Slick:1.214,Drift:.99,Rain:1.016}
const friction=(x,k=1.34)=>sin(k*Math.atan(x))
const neutral={throttle:0,brake:0,steer:0,hand:0,clutch:0}
export const defaultAssists={mode:'Arcade',counter:.83,recovery:.76,sensitivity:1,linearity:1.37}
const newWheel=()=>({omega:0,rotation:0,slip:0,alpha:0,fx:0,fy:0,load:0,travel:0,velocity:0,steer:0,skid:0})
export class Vehicle{
 constructor(car,build,assists={}){
   this.assists={...defaultAssists,...assists}
   this.configure(car,build)
   this.reset()
 }
 configure(car,build){
   this.p=derive(car,build)
   this.b=build
   this.car=car
   this.iz=this.p.yawInertia
 }
 reset(x=0,z=0,yaw=0,speed=0){
   Object.assign(this,{x,z,yaw,u:speed,v:0,speed:abs(speed),yawRate:0,ay:0,ax:0,beta:0,steer:0,command:0,gear:1,rpm:this.p.idle,
   boost:0,shift:0,lastShift:0,throttle:0,brake:0,hand:0,clutch:0,clutchHeat:0,limiter:0,roll:0,pitch:0,heave:0,
   reverseTime:0,spin:0,flick:0,previousInput:0,normalG:1,throttleLimit:1,distance:0,time:0,impact:0,score:0,combo:1,sync:0,pairScore:0,resetNumber:0,latG:0,slip:0,load:0,kick:0,engineTorque:0,wheels:[newWheel(),newWheel(),newWheel(),newWheel()]})
   while(this.gear<this.b.gears.length&&this.b.gears[this.gear-1]*this.p.ratio*speed/this.p.radius*rpmPerRad>this.p.maxRPM*.84)this.gear++
   this.rpm=max(this.rpm,speed/this.p.radius*this.b.gears[this.gear-1]*this.p.ratio*rpmPerRad)
   for(const [i,w] of this.wheels.entries())w.omega=speed/(i<2?this.p.frontRadius:this.p.radius)
 }
 changeGear(next){
   if(this.shift>0||this.gear===next||next<1||next>this.b.gears.length)return
   this.gear=next
   this.shift=(this.b.gearbox==='Sequential'?.114:.219)-this.b.clutch*.024
   this.lastShift=this.time
 }
 inputs(input,dt){
   const {p,b}=this
   let {throttle=0,brake=0,steer=0,hand=0,clutch=0}=input
   if(this.gear>0){
     this.reverseTime=brake>.3&&throttle<.1&&abs(this.u)<.9?this.reverseTime+dt:0
     if(this.reverseTime>.23){this.gear=-1;this.reverseTime=0}
   }else if(throttle>.1&&this.u>-.8)this.gear=1
   if(this.gear<0)[throttle,brake]=[brake,throttle]
   this.throttle=approach(this.throttle,clamp(throttle),dt*(throttle>this.throttle?5.8:9.2))
   this.brake=approach(this.brake,clamp(brake),dt*8)
   this.hand=approach(this.hand,clamp(hand),dt*12)
   if(this.clutch>.8&&clutch<.2)this.kick=.21
   this.kick=max(0,this.kick-dt)
   this.clutch=approach(this.clutch,clamp(clutch),dt*(clutch?18:12+2*b.clutch))
   this.shift=max(0,this.shift-dt)
   this.limiter=max(0,this.limiter-dt)
   const gears=b.gears,g=this.gear
   if(g>0&&b.gearbox==='Auto'&&this.time-this.lastShift>.42&&!this.shift&&clutch<.1&&hand<.1){
     let roadRPM=abs(this.u)/p.radius*p.ratio*gears[g-1]*rpmPerRad
     if(g<gears.length&&this.rpm>p.maxRPM*.93&&roadRPM>p.maxRPM*(abs(this.beta)>.18?.89:.72))this.changeGear(g+1)
     else if(g>1&&roadRPM<p.maxRPM*(this.throttle>.45?.43:.33)&&this.rpm<p.maxRPM*.72&&abs(this.beta)<.37)this.changeGear(g-1)
   }
   this.steering(clamp(steer,-1,1),dt)
 }
 steering(input,dt){
   const {assists:a,b,u,v,speed,yawRate:r}=this
   const sim=a.mode==='Simulation',arcade=a.mode==='Arcade'
   const gain=arcade?1:sim?0:a.counter
   const recovery=arcade?1:sim?0:a.recovery
   // Capture the brief counter-lock transfer when a driver switches sides.
   // The old steering load decays as the springs settle. The new lock only
   // affects front tire direction, with no direct yaw or velocity injection.
   const inputSign=abs(input)>.38?sign(input):0
   this.flick=damp(this.flick,0,3.55,dt)
   if(inputSign&&this.previousInput*inputSign<0){
      const loaded=max(abs(this.latG),abs(this.roll)*17)
      this.flick=inputSign*smooth(.19,.86,loaded)*smooth(6,14,speed)
   }
   if(inputSign)this.previousInput=inputSign
   if(abs(this.latG)<.08&&abs(input)<.03)this.previousInput=0
   const reversing=abs(input)<abs(this.command)||input*this.command<0
   const rate=a.sensitivity*((reversing?6.8:3.95)+abs(this.flick)*(sim?.63:1.49))
   this.command=approach(this.command,input,dt*rate)
   const lock=b.angle*RAD
   const limit=lerp(lock,min(lock,(.082+22/(speed*speed+41))),smooth(1,18,speed))
   const drift=smooth(.04,.31,abs(this.beta))*smooth(2,8,u)
   const driver=this.command*lerp(limit,lock,sim?.68:arcade?0:.092)
   const moving=smooth(2,7,speed)*smooth(-2.3,1.6,u)
   const catchUp=smooth(.51,.973,abs(this.beta))*recovery*moving
   // A steering servo follows the front contact patch motion. Countersteer and
   // recovery only change wheel orientation. All translation is force-driven.
   const velocityHeading=atan2(v+r*this.car.wheelbase*(1-this.p.wf),max(3,u))
   const excess=sign(this.beta)*max(0,abs(this.beta)-.58)
   const feedback=velocityHeading*(.97+.03*(b.caster-5))*gain - r*.086*recovery+excess*.48*recovery
   let target=driver*(1-.63*gain*drift)+feedback*smooth(2,7,u)*lerp(.34,1,drift)
   if(!sim&&u>-.8){
     const pedalAngle=.291+.281*this.throttle+.044*smooth(.41,.95,this.throttle)
     const demand=this.command*pedalAngle
     const yawOfTravel=(this.ay*cos(this.beta)-this.ax*sin(this.beta))/max(4,speed)
     const errorRate=r-yawOfTravel
     const restoring=errorRate*this.beta>0
     const servo=velocityHeading+.072*this.command+.29*(demand+this.beta)-(.182+(restoring?.024:0))*errorRate
     const correction=smooth(.012,.158,abs(this.beta))*max(smooth(3,8,u),catchUp)
     target=lerp(target,servo,correction*(arcade?1:.76*gain+.24*recovery))
     target+=this.flick*limit*.163*(1-drift)*gain
     target=lerp(target,velocityHeading+.336*this.beta-.229*errorRate,catchUp*.58)
   }
   target=clamp(target,-lock,lock)
   const rack=3.55+.8*gain+3.64*catchUp+.61*abs(this.flick)
   this.steer=approach(this.steer,damp(this.steer,target,(sim?13.4:15)+catchUp*7,dt),dt*rack*a.sensitivity)
 }
 step(input=neutral,road={},dt=STEP){
   const {p,b,wheels:ws,car}=this
   const mass=p.mass, L=car.wheelbase, wf=p.wf, u=this.u,v=this.v,r=this.yawRate
   this.time+=dt
   this.inputs(input,dt)
   const sim=this.assists.mode==='Simulation'
   const arcade=this.assists.mode==='Arcade'
   const loadTransfer=this.ax*mass*p.cg/L
   const wet=road.wet||0,mu=(tireGrip[b.tire]||1)*(road.grip??1)*(1-wet*(b.tire==='Rain'?.103:b.tire==='Slick'?.482:.286))
   const roadRate=(u*cos(road.heading||0)+v*sin(road.heading||0))
   const normal=clamp(1/Math.hypot(1,road.grade||0,road.bank||0)+roadRate*roadRate*(road.curvatureY||0)/GRAVITY,.16,1.75)
   this.normalG=damp(this.normalG,normal,21,dt)
   const frontWeight=mass*GRAVITY*this.normalG*wf-loadTransfer+this.speed**2*(.14+b.splitter*.43)
   const rearWeight=mass*GRAVITY*this.normalG*(1-wf)+loadTransfer+this.speed**2*(.14+p.wing*.56+b.diffuser*.29)
   const rollF=(b.springF*.45+b.barF)/(b.springF*.45+b.barF+b.springR*.45+b.barR)
   const lateral=mass*this.ay*p.cg
   const gear=(this.gear===-1?-car.reverse:b.gears[this.gear-1])*p.ratio
   const torqueLimit=(360+b.clutch*164)*(1+.16*max(0,car.torqueNm/260-1))
   const wheelI=1.05+mass*.00034
   // On an assisted AWD launch the centre clutch releases during a slide,
   // then restores the configured bias as the wheels regain grip.
   const split=p.drive*(1-(p.drive>0&&p.drive<1&&!sim?(arcade?.398:.21)*smooth(.064,.253,abs(this.beta))*smooth(.37,.838,this.throttle):0))
   // Set normal loads, suspension displacement and wheel coordinate frames.
   for(let i=0;i<4;i++){
     const w=ws[i],front=i<2,side=i%2===0?-1:1
     const fit=front?p.fit.F:p.fit.R
     const track=front?car.frontTrack:car.rearTrack
     const weight=front?frontWeight:rearWeight
     const load=max(70,weight*.5-side*lateral*(front?rollF:1-rollF)/track)
     const staticLoad=mass*GRAVITY*.5*(front?wf:1-wf)
     const k=(front?b.springF:b.springR)*1000
     const damper=(w.velocity>0?b.compression:b.rebound)*1000
     const bump=.092+fit.height*.00076
     const stop=clamp((w.travel-bump+.021)/.023)
     const spring=k*w.travel+stop*stop*3460+min(0,w.travel+.082)*128000
     w.velocity+=dt*(load-staticLoad-spring-damper*w.velocity)/(mass*.21)
     w.travel=clamp(w.travel+dt*w.velocity,-.102,bump+.006)
     if(w.travel>=bump+.006||w.travel<=-.102)w.velocity=0
     w.load=clamp(lerp(load,staticLoad+spring+damper*w.velocity,.41),45,mass*GRAVITY*.7)
     const x=w.x=L*((front?1:0)-wf)
     const y=w.y=side*(track/2+.001*fit.offset)
     const toe=(front?b.toeF:b.toeR)*RAD*side
     // A drift knuckle tends toward parallel steering near full lock.
     const ackermann=lerp(.45,.096,smooth(38,64,b.angle)*smooth(.45,.904,abs(this.steer)))
     const angle=w.steer=clamp((front?this.steer+ackermann*side*sin(this.steer)**2*track/L:0)-toe,-b.angle*RAD,b.angle*RAD)
     const c=w.cos=cos(angle),s=w.sin=sin(angle)
     const a=u-r*y,h=v+r*x
     w.vx=a*c+h*s
     w.vy=h*c-a*s
     w.radius=front?p.frontRadius:p.radius
     w.alpha=atan2(w.vy,max(abs(w.vx),2.6))
     const camber=front?b.camberF:b.camberR,psi=front?b.psiF:b.psiR
     const width=front?b.widthF:b.widthR
     const temp=1-.00074*(psi-31)**2
     const tilt=camber+side*this.roll*DEG-(front?side*this.steer*b.caster*.225:0)
     w.capacity=mu*(front?1:(b.tire==='Drift'?.927:.994))*w.load*clamp(1-.0044*(tilt+1.25)**2,.72,1)*temp*(width/221)**.19*clamp((w.load/3200)**(-.104),.8,1.175)
     w.latDemand=clamp(w.vy/max(abs(w.vx),2.6),-3,3)*(7.7+.13*b.brace+.026*(psi-31))*(front?1.04:1)
     const brake=mass*GRAVITY*.31*.742*this.brake*.01*b.brakes*(front?b.balance*.01:1-b.balance*.01)
     w.brake=brake+(front?0:2860*this.hand*.01*b.hand)
     w.drive=(front?split:1-split)*.5
     w.sumX=w.sumY=0
   }
   const driveSpeed=()=>((ws[0].omega+ws[1].omega)*split+(ws[2].omega+ws[3].omega)*(1-split))*.5
   // Progressive auto-clutch lets the engine come onto its torque curve on launch.
   const bite=lerp(p.idle*.96,p.idle+this.throttle*1250,1-smooth(2,7,abs(u)))
   const launch=clamp((this.rpm-bite)/1390+.55*smooth(.4,5,abs(u)))*clamp(this.throttle*9+abs(u)*.31)
   const clutch=launch*(1-this.clutch)*(1-smooth(0,.042,this.shift))*(1-this.hand)
   const cut=this.shift>.03||this.limiter>0
   const restore=arcade?1:sim?0:this.assists.recovery*.61
   const slipGuard=clamp(1-restore*(max(0,abs(this.beta)-.475)*1.24+.38*smooth(.71,1.1,abs(this.beta))),.084,1)
   const launchControl=arcade && this.gear===1 && !this.kick && abs(this.command)<.24 && this.clutch<.1
   const driveSlip=max(0,split*(ws[0].slip+ws[1].slip)*.5+(1-split)*(ws[2].slip+ws[3].slip)*.5)
   const high=smooth(.375,.61,engineTorque(p,max(this.rpm,p.engine.torqueRPM))/mass)
   const limitSlip=.32+.72*smooth(0,.73,abs(this.beta))+.31*abs(this.command)
   const reduce=high*smooth(limitSlip,limitSlip+.91,driveSlip)*(arcade?.54:sim?0:.32)
   this.throttleLimit=damp(this.throttleLimit,1-reduce,13,dt)
   const pedal=this.throttle*(1-(sim?0:high*.27)*(1-this.throttle))
   const gas=(cut?0:pedal)*slipGuard*this.throttleLimit*(launchControl?clamp(1-.73*max(0,driveSlip-.26),.43,1):1)
   this.boost=damp(this.boost,boostTarget(p,this.rpm,gas),gas>.2?1/p.tau:9,dt)
   const engineInertia=p.inertia
   const ss=5,h=dt/ss
   for(let k=0;k<ss;k++){
     const spin=driveSpeed()
     const mismatch=this.rpm/rpmPerRad-spin*gear
     const clutchTorque=clamp(mismatch*8.6,-torqueLimit*clutch,torqueLimit*clutch)
     const drag=(this.rpm-p.idle)*.0085*(1-gas)
     this.engineTorque=gas*engineTorque(p,this.rpm,this.boost)-drag
     this.rpm=clamp(this.rpm+(this.engineTorque-clutchTorque)*h*rpmPerRad/engineInertia,p.idle,p.maxRPM+98)
     if(this.rpm>=p.maxRPM)this.limiter=.047
     const wheelTorque=clutchTorque*gear*p.efficiency
     for(let i=0;i<4;i++){
       const w=ws[i]
       const slip=w.slip=(w.omega*w.radius-w.vx)/max(abs(w.vx),3.25)
       const dx=slip*9.7,dy=w.latDemand
       const demand=hypot(dx,dy)
       // Combined slip saturates on a load-sensitive friction circle.
       const scale=w.capacity*friction(demand,b.tire==='Drift'?1.239:1.34)/max(.0001,demand)
       const fx=scale*dx
       const fy=-scale*dy
       const torque=wheelTorque*w.drive-fx*w.radius
       w.omega=approach(w.omega+torque*h/wheelI,0,w.brake*h/wheelI)
       w.sumX+=fx
       w.sumY+=fy
     }
     if(b.diff!=='Open'){
       for(let i of [0,2]){
         if(!ws[i].drive)continue
         const limit=b.diff==='Locked'?1e6:(31+abs(wheelTorque)*ws[i].drive*.86)*b.lock*.01*h/wheelI
         const correction=clamp(.5*(ws[i+1].omega-ws[i].omega),-limit,limit)
         ws[i].omega+=correction;ws[i+1].omega-=correction
       }
     }
   }
   let fx=-(p.drag*u*abs(u)+mass*.127*clamp(u,-1,1)+mass*GRAVITY*(road.grade||0))
   let fy=-.79*v*abs(v)-mass*GRAVITY*(road.bank||0),mz=-r*(53+b.brace*22)
   this.slip=0
   for(let i=0;i<4;i++){
     const w=ws[i]
     w.rotation=(w.rotation+w.omega*dt)%(Math.PI*2)
     w.fx=w.sumX/ss;w.fy=w.sumY/ss
     const x=w.fx*w.cos-w.fy*w.sin
     const y=w.fx*w.sin+w.fy*w.cos
     fx+=x;fy+=y;mz+=w.x*y-w.y*x
     w.skid=clamp((hypot(w.slip,w.alpha)-.146)*2.6)*smooth(1.2,5,max(this.speed,abs(w.omega)*w.radius))
     this.slip=max(this.slip,w.skid)
   }
   this.ax=damp(this.ax,fx/mass,14,dt)
   this.ay=damp(this.ay,fy/mass,14,dt)
   this.latG=this.ay/GRAVITY
   const front=(ws[0].travel+ws[1].travel)*.5,rear=(ws[2].travel+ws[3].travel)*.5
   this.roll=(ws[0].travel+ws[2].travel-ws[1].travel-ws[3].travel)/(car.frontTrack+car.rearTrack)
   this.pitch=(rear-front)/L
   this.heave=-(front+rear)*.5
   this.yawRate+=mz/this.iz*dt
   const dr=(r+this.yawRate)*dt*.5
   const du=u+fx/mass*dt,dv=v+fy/mass*dt
   this.u=du*cos(dr)+dv*sin(dr)
   this.v=dv*cos(dr)-du*sin(dr)
   if(this.speed<.19&&this.throttle<.036&&(this.distance<.15||this.hand>.2||this.brake>.2)){
     this.u=this.v=this.yawRate=0
     for(let w of ws)w.omega=0
   }else if(this.speed<.19&&this.throttle<.036&&!road.grade){
     this.u=approach(this.u,0,dt*.75);this.v=approach(this.v,0,dt*.75);this.yawRate=approach(this.yawRate,0,dt)
   }
   this.speed=hypot(this.u,this.v)
   this.yaw=wrap(this.yaw+dr)
   this.beta=atan2(this.v,max(.6,abs(this.u)))
   this.x+=(sin(this.yaw)*this.u+cos(this.yaw)*this.v)*dt
   this.z+=(-cos(this.yaw)*this.u+sin(this.yaw)*this.v)*dt
   this.load=gas*clutch
   this.distance+=this.speed*dt
   this.impact=max(0,this.impact-2*dt)
 }
 get kmh(){return this.speed*3.6}
 get angle(){return -this.beta*DEG}
 get forward(){return [sin(this.yaw),-cos(this.yaw)]}
 // Resolve a contact against static scenery in world space.
 collide(nx,nz,depth,restitution=.19){
   const c=cos(this.yaw),s=sin(this.yaw)
   const a=s*nx-c*nz,b=c*nx+s*nz
   const inward=this.u*a+this.v*b
   this.x+=nx*depth;this.z+=nz*depth
   if(inward>=0)return 0
   this.u-=a*inward*(1+restitution)
   this.v-=b*inward*(1+restitution)
   this.impact=max(this.impact,clamp(-inward/9))
   this.yawRate*=.73
   return -inward
 }
}
