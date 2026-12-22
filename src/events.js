import {min,max,clamp,sign,cos,sin,hypot,abs,smooth,lerp,wrap} from './math.js'
import {STEP} from './physics.js'
import {along} from './pilot.js'

export const descriptions={
 'Free roam':'Explore the whole district. Open the map to find roads and change your starting point.',
 'Practice':'No time limit. Follow the route, chain drifts and review your inputs in replay.',
 'Solo drift':'Build up a drift score before the clock runs out. Link corners and skim the orange clips.',
 'Tandem':'Chase the lead car. Match its direction and stay within 12 m during a drift.',
 'Time trial':'Complete a lap through the yellow gates in order. Impacts, resets and shortcuts cost time.',
 'Gymkhana':'Thread the alternating gates. Misses cost three seconds. A clean slide through a gate saves one.',
 'Drift battle':'Outscore a computer rival against the clock. The same judging rules apply to both cars.',
 'Car meet':'Join the night gathering above B2. Cruise the line-up, compare builds and take photos.'
}
export const hasRival=mode=>mode==='Tandem'||mode==='Drift battle'
export const isTimed=mode=>mode==='Time trial'||mode==='Gymkhana'
export const isLimited=mode=>mode==='Solo drift'||hasRival(mode)
export const intro=mode=>isTimed(mode)||isLimited(mode)
export const formatTime=t=>{
 const c=Math.max(0,Math.round(t*100))
 return Math.floor(c/6000)+':'+String(Math.floor(c/100)%60).padStart(2,'0')+'.'+String(c%100).padStart(2,'0')
}
export const formatScore=n=>Math.round(n).toLocaleString('en-US')
export const marks=['','Bronze','Silver','Gold']
export const formatMark=(mode,v)=>isTimed(mode)?formatTime(v):mode==='Tandem'?v.toFixed(2)+' s':formatScore(v)+' pts'
export function finishKey(session,road){
 const mode=session.mode
 return [mode==='Car meet'?'Minato rooftop':road.name,mode,...(isLimited(mode)?[session.duration+' s']:[]),
  ...(hasRival(mode)?[session.rival===0?'S14':'S15']:[]),session.weather].join(' · ')
}
// Target times, drift points per second and tandem overlap. Entries reflect
// how many turns or straights each route offers, including tight B2 corners.
const par={
 'Minato Bay':[67,38,.058], 'Akane Pass':[157,53,.084],
 'Pier 07':[84,54,.084], 'Keihin Works':[96,17,.036],
 'West Circuit':[87,72,.093], 'B2 Parking':[35,16,.042],
 'Runway 09':[63,77,.115], 'Skidpad':[20,138,.168]
}
export function goals(session,road){
 const [seconds,rate,overlap]=par[road.name]||[road.length/19,40,.062]
 const duration=session.duration||90
 const rain=({Wet:1.13,Rain:1.18,Fog:1.025})[session.weather]||1
 const time=seconds*(road.opt.basement?1:rain)*(session.mode==='Gymkhana'?1.21:1)
 if(isTimed(session.mode))return [1.63,1.26,1.053].map(k=>Math.round(time*k*10)/10)
 if(session.mode==='Tandem')return [.43,1,1.82].map(k=>Math.round(duration*overlap*k*10)/10)
 if(session.mode==='Drift battle')return [0,1,1.35]
 return [.44,1,1.73].map(k=>max(30,Math.round(duration*rate*k/10)*10))
}
export function targets(road,gym){
 const gap=gym?min(55,road.half*4.7):max(50,road.half*9)
 const count=max(6,Math.round(road.length/gap))
 return Array.from({length:count},(_,i)=>{
   const s=(i+1)/count*road.length
   const offset=gym&&i!==count-1?(i%2?1:-1)*min(4.34,road.half*(road.opt.basement?.409:.438)):0
   const g=road.sample(s,offset)
   const radius=offset?min(3.12,road.half*(road.opt.basement?.381:.365)):road.half+.44
   return {...g,id:i+1,s,radius,offset}
 })
}
export class EventRun{
 constructor(session,road){
   this.road=road;this.mode=session.mode
   this.limited=isLimited(this.mode);this.lap=isTimed(this.mode)
   this.start=this.limited?({'Keihin Works':1164,'Minato Bay':562}[road.name]||0):0
   this.paired=hasRival(this.mode);this.chase=this.mode==='Tandem'
   this.gym=this.mode==='Gymkhana'
   this.key=finishKey(session,road)
   this.goals=goals(session,road)
   this.limit=session.duration||90
   this.started=!intro(this.mode)
   this.done=false;this.time=0;this.synced=0;this.gap=8.2;this.proximity=0;this.gapTime=0
   this.pairScore=0;this.streak=0;this.bestSync=0;this.points=0;this.rival=0
   this.penalty=0;this.missed=0;this.hits=0;this.bonus=0;this.errors=0;this.resets=0
   this.next=0;this.progress=0;this.prev=0;this.delta=0;this.laps=0
   this.marker=this.lap||this.mode==='Practice'
   this.targets=this.marker?targets(road,this.gym):[]
   this.lastHit=-10;this.off=0
   this.last=road.sample(0)
   this.valid=0;this.medal=0
 }
 get gate(){return this.targets[this.next]}
 get adjusted(){return max(0,this.time+this.penalty-this.bonus)}
 get remaining(){return max(0,this.limit-this.time)}
 get scoreGoal(){return this.goals[1]}
 get syncGoal(){return this.goals[1]}
 pace(leadBy){
   if(!this.chase)return 1
   return clamp(1-(leadBy-8)*.013,.48,1.035)
 }
 get value(){
   return this.lap?Math.round(this.adjusted*100)/100:this.chase?Math.round(this.synced*100)/100:this.points
 }
 resetAt(s){
   if(this.started){
     this.resets++
     if(this.lap)this.penalty+=4
   }
   this.last=this.road.sample(s)
   this.prev=s;this.streak=0
   this.progress=s;this.off=0
 }
 resetDistance(fallback){
    if(!this.lap)return fallback
    return this.next?this.targets[this.next-1].s:0
 }
 begin(input){
   if(!this.started&&input.throttle>.041)this.started=true
   return this.started
 }
 checkGate(v,ctx,judge,dt){
   const q=ctx.line,g=this.gate
   const length=this.road.length
   this.delta=along(q.s,this.prev,length)
   this.prev=q.s
   const moved=hypot(v.x-this.last.x,v.z-this.last.z)
   const plausible=moved<max(1.55,dt*v.speed*3.71)
   if(plausible&&abs(this.delta)<max(2.7,dt*v.speed*4.3))this.progress+=this.delta
   const fx=sin(g.yaw),fz=-cos(g.yaw)
   const dx=v.x-g.x,dz=v.z-g.z
   const ax=this.last.x-g.x,az=this.last.z-g.z
   const now=dx*fx+dz*fz,before=ax*fx+az*fz
   // Intersect the swept path with the gate plane. Driving backwards, being
   // underneath a bridge, skipping a checkpoint or spawning on it never counts.
   const cross=before<0&&now>=0&&plausible&&v.u>0
   const t=cross?-before/(now-before):0
   const across=lerp(ax,dx,t)*-fz+lerp(az,dz,t)*fx
   const onLine=abs(across)<=g.radius&&abs(v.height-g.y)<1.2
   this.last.x=v.x;this.last.z=v.z
   if(cross&&onLine&&this.progress>g.s-12&&abs(along(q.s,g.s,length))<12){
       this.next++;this.hits++
       if(this.gym&&abs(v.angle)>9.31&&v.speed>6.5&&judge.lockout<=0&&!ctx.offCourse){
          this.bonus++;judge.flash('Slide  −1 s')
       }else if(this.lap)judge.flash('Gate  '+this.hits, .716)
   }else if(this.progress>g.s+5.72&&(this.gym&&this.next<this.targets.length-1||!this.lap)){
       this.missed++;this.next++
       if(this.gym){this.penalty+=3;judge.flash('Miss  +3 s')}
   }
   if(this.next>=this.targets.length){
      this.laps++
      if(this.lap)this.done=true
      else{this.next=0;this.progress-=length;judge.flash('Lap '+this.laps+' complete')}
   }
 }
 track(v,ctx,hit,judge,lead=null,other=null,dt=STEP,drifting=false){
   if(!this.started||this.done)return
   this.time+=dt
   if(this.chase&&lead){
     if(this.pair){
        this.proximity+=dt*this.gap;this.gapTime+=dt
     }
     if(this.pair&&drifting&&this.sliding&&v.angle*lead.angle>0&&abs(v.angle-lead.angle)<28){
        this.synced+=dt;this.streak+=dt
        this.bestSync=max(this.bestSync,this.streak)
        this.pairScore+=dt*(120+155*smooth(12,4,this.gap))*(1+min(.78,this.streak*.134))
     }else this.streak=0
   }
   if(hit>2.9&&this.time-this.lastHit>1.21){
      this.lastHit=this.time;this.errors++
      if(this.lap){this.penalty+=2;judge.flash('Impact  +2 s')}
   }
   this.off=ctx.offCourse?this.off+dt:0
   if(this.lap&&this.off>1.27){
      this.penalty+=2;this.off=0;judge.flash('Off course  +2 s')
   }
   if(this.marker)this.checkGate(v,ctx,judge,dt)
   if(this.limited&&this.remaining<.00001){this.time=this.limit;this.done=true}
   if(this.done){
     judge.bank();other?.bank()
     this.points=Math.round(judge.total);this.rival=Math.round(other?.total||0)
     this.medal=this.rank()
   }
 }
 rank(){
    if(!this.done||this.value<=0)return 0
    if(this.paired&&!this.chase){
      if(this.points<=this.rival)return this.points>=this.rival*.75?1:0
      return this.points>=max(this.rival*1.35,this.limit*9)?3:2
    }
    const rank=this.goals.filter(mark=>this.lap?this.value<=mark:this.value>=mark).length
    if(this.gym)return min(rank,this.missed===0?3:this.hits>=this.targets.length*.8?2:this.hits>=this.targets.length*.55?1:0)
    return rank
 }
 summary(v,lead){
   if(!this.started)return ['READY','Accelerate to start']
   if(this.lap){
      const missed=this.gate&&this.progress>this.gate.s+5.72
      const display='Gate '+min(this.targets.length,this.next+1)+' / '+this.targets.length
      const penalty=this.penalty-this.bonus
      return [formatTime(this.adjusted),missed?'Missed gate · Return or reset':display+(penalty?'  ·  '+(penalty>0?'+':'')+penalty+' s':'')]
   }
   if(this.limited){
      const clock=formatTime(this.remaining).slice(0,-1)
      if(this.chase)return [clock,this.gap.toFixed(1)+' m  ·  '+this.synced.toFixed(1)+' / '+this.syncGoal.toFixed(1)+' s in sync']
      if(this.paired)return [clock,'Rival   '+formatScore(lead?.score||0)+' pts']
      return [clock,'Target   '+formatScore(this.scoreGoal)+' pts']
   }
   if(this.mode==='Practice')return ['PRACTICE','Lap '+(this.laps+1)+'   ·   '+formatTime(this.time)]
   if(this.mode==='Car meet')return ['NIGHT MEET','Minato rooftop']
   return ['','']
 }
 result(){
    if(this.mode==='Time trial')return 'Lap complete'
    if(this.gym)return this.missed||this.errors||this.penalty?'Course complete':'Clean run'
    if(this.chase)return this.value>=this.syncGoal?'In sync':'Tandem complete'
    if(this.paired)return this.points===this.rival?'Draw':this.points>this.rival?'Battle won':'Rival wins'
    return this.points>=this.scoreGoal?'Target reached':'Time up'
 }
}
// Rounded footprints give the noses clearance on close tandem passes.
// Resolve the deepest contact with a rotational impulse and tangential friction.
export function bumpCars(a,b){
 if(abs(a.height-b.height)>1.32||hypot(a.x-b.x,a.z-b.z)>6)return 0
 const ma=1/a.p.mass,mb=1/b.p.mass
 const sx=sin(a.yaw),sz=-cos(a.yaw),tx=sin(b.yaw),tz=-cos(b.yaw)
 const ra=a.car.width*.5,rb=b.car.width*.5
 let depth=.0001,nx,nz,ax,bx
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const p=i*(a.car.length*.5-ra)*.5,q=j*(b.car.length*.5-rb)*.5
   const dx=a.x+sx*p-b.x-tx*q
   const dz=a.z+sz*p-b.z-tz*q
   const d=hypot(dx,dz)
   const overlap=ra+rb-d
   if(overlap<=depth)continue
   depth=overlap;ax=p;bx=q
   nx=d>.001?dx/d:-sz;nz=d>.001?dz/d:sx
 }
 if(ax==null)return 0
 const correction=min(depth,.46)/(ma+mb)
 a.x+=nx*correction*ma;a.z+=nz*correction*ma
 b.x-=nx*correction*mb;b.z-=nz*correction*mb
 const af=sx*nx+sz*nz,ar=-sz*nx+sx*nz,bf=tx*nx+tz*nz,br=-tz*nx+tx*nz
 const armA=ax*ar,armB=bx*br
 const rel=a.u*af+a.v*ar+a.yawRate*armA-b.u*bf-b.v*br-b.yawRate*armB
 if(rel>=0)return 0
 const den=ma+mb+armA**2/a.iz+armB**2/b.iz
 const impulse=-rel*(1+.18*smooth(.5,4,-rel))/den
 const ta=ax*af-ra,tb=bx*bf+rb
 const slide=-a.u*ar+a.v*af+a.yawRate*ta+b.u*br-b.v*bf-b.yawRate*tb
 const friction=clamp(-slide/(ma+mb+ta**2/a.iz+tb**2/b.iz),-impulse*.23,impulse*.23)
 a.u+=ma*(impulse*af-friction*ar);a.v+=ma*(impulse*ar+friction*af)
 b.u-=mb*(impulse*bf-friction*br);b.v-=mb*(impulse*br+friction*bf)
 a.yawRate+=(impulse*armA+friction*ta)/a.iz
 b.yawRate-=(impulse*armB+friction*tb)/b.iz
 for(let car of [a,b]){
   car.impact=max(car.impact,clamp(-rel/7))
   car.speed=hypot(car.u,car.v);car.beta=Math.atan2(car.v,max(.6,abs(car.u)))
 }
 return -rel
}
