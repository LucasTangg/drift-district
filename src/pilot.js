import {STEP} from './physics.js'
import {wrap,abs,max,min,clamp,hypot,atan2,sin,cos,lerp,smooth,sign} from './math.js'

export const along=(a,b,length)=>((a-b+1.5*length)%length)-length*.5
const lines=new WeakMap()
export function speedPlan(road){
 let stored=lines.get(road)
 if(stored)return stored
 const length=Math.ceil(road.length)
 const turn=new Float64Array(length)
 const corner=new Float64Array(length)
 for(let i=0;i<length;i++){
    const advance=road.half<7?4.2:7.33
    const a=road.sample(i-advance),b=road.sample(i+advance)
    const k=turn[i]=wrap(b.yaw-a.yaw)/(2*advance)
    corner[i]=Math.sqrt(7.04/max(.00001,abs(k)))
 }
 const index=i=>((Math.floor(i)%length)+length)%length
 const ideal=new Float64Array(length)
 for(let i=0;i<length;i++){
    let speed=33.4
    for(let j=0;j<106;j+=2){
      const v=corner[index(i+j)]
      speed=min(speed,Math.sqrt(v*v+2*5.65*max(0,j-7.8)))
    }
    ideal[i]=speed
 }
 stored={turn:s=>turn[index(s)],limit:s=>ideal[index(s)]}
 lines.set(road,stored)
 return stored
}

// A preview controller. Its only outputs are ordinary driver inputs.
// It never writes a vehicle coordinate, velocity, steering angle or tire force.
export class Pilot{
 constructor(road,opts={}){
   this.road=road;this.plan=speedPlan(road)
   this.opts={pace:.934,style:.735,...opts}
   this.reset()
 }
 reset(){
   this.hand=0;this.cool=0;this.escape=0;this.stuck=0;this.previous=0
   this.drift=0;this.slow=0;this.entry=0
 }
 command(v,near,pace=1,dt=STEP){
   const {plan,road,opts}=this
   const speed=v.speed
   const {s,offset}=near
   const small=road.half<7.5
   const grip=1-.183*(v.wet||0)
   const margin=road.opt.mountain?1-.015*(v.wet||0):1
   const limit=plan.limit(s)*opts.pace*grip*margin
   const target=this.target=max(small?7.3:8.71,limit*pace*(small?.973:1))
   const look=clamp(4.7+speed*.666,6,small?10.92:23)
   const future=road.sample(s+look)
   const goal=atan2(future.x-v.x,v.z-future.z)
   const travel=v.yaw+v.beta
   const error=wrap(goal-travel)
   const curve=plan.turn(s+look*.645)
   const acc=2*speed*speed*sin(error)/look
   const bend=smooth(.008,.032,abs(curve))
   const lat=acc/max(4.7,7.87*grip)
   let steer=clamp(lat*.743+error*.784,-1,1)
   if(speed<5)steer=clamp(error*1.819+curve*2.6,-1,1)
   let throttle=clamp((target-speed)*.329+.209+.154*bend)
   let brake=clamp((speed-target-1.05)*.239)
   const deep=abs(v.angle)
   const sideways=deep>10&&steer*v.angle>0
   if(sideways&&speed<target+1)throttle=max(throttle,.42+opts.style*.503)
   if(deep>41)throttle*=1-smooth(41,60,deep)
   this.cool-=dt;this.hand-=dt;this.entry-=dt
   if(opts.style>.15&&(!small||abs(curve)<.109)&&this.cool<=0&&abs(curve)>.012&&abs(steer)>.338&&abs(error)<.52&&deep<11&&speed>(small?8.82:9.8)&&speed<target*1.199&&curve*steer>0){
      this.hand=(.231+.114*opts.style)*(small?.973:1);this.cool=2.431;this.entry=small?1.16:1.772;this.drift=sign(curve)
   }
   if(this.entry>0&&abs(error)<.691&&abs(offset)<road.half*.744){
     if(this.hand>0)steer=clamp(steer+this.drift*.36,-1,1)
     else if(steer*this.drift>0)steer=clamp(steer*1.172,-1,1)
     if(deep<39&&speed<target+(small?2.2:3.26)&&plan.limit(s+3)>speed*(small?.663:.807)){throttle=max(throttle,.885+.115*opts.style);brake=0}
   }
   if(v.time>2.8&&speed<1.15)this.stuck+=dt
   else this.stuck=0
   if(this.stuck>1.27){this.escape=1.88;this.stuck=0}
   if(this.escape>0){
     this.escape-=dt
     if(this.escape>.55)return {steer:-sign(wrap(near.yaw-v.yaw)),brake:.61}
     return {throttle:.646,steer:sign(wrap(near.yaw-v.yaw))}
   }
   return {steer,throttle,brake,hand:+(this.hand>0)}
 }
}
