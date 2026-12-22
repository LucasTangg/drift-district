import {STEP} from './physics.js'
import {bumpCars} from './events.js'
import {along} from './pilot.js'
import {hypot,abs,wrap,clamp,max} from './math.js'

// Both seats are stepped on the same clock, including during a replay recording.
// world.physics returns an independent contact description for each car.
export function advance(run,input){
 const {v,world:w,lead,judge,rivalJudge:other,event:e}=run
 if(e.done||!e.begin(input))return 0
 const ctx=run.context=w.physics(v)
 let lc,command
 if(lead){
   lc=w.physics(lead)
   const leadBy=along(lc.line.s,ctx.line.s,w.route.length)
   command=run.pilot.command(lead,lc.line,e.pace(leadBy))
 }
 if(run.tick===0)run.record.append(v,lead)
 v.step(input,ctx)
 if(lead)lead.step(command,lc)
 let hit=w.collision(v,ctx)
 if(lead){
   const obstacle=w.collision(lead,lc)
   const contact=bumpCars(v,lead)
   if(contact>.15){
     // A side impact may push either car up against a barrier.
     hit=max(hit,contact,w.collision(v,ctx))
     if(w.collision(lead,lc)>2.9)other.lose('Impact')
   }
   if(max(obstacle,contact)>2.9)other.lose('Impact')
   const gap=e.gap=hypot(lead.x-v.x,lead.z-v.z)
   const parallel=abs(wrap(v.yaw-lead.yaw))<.82
   const isChasing=along(lc.line.s,ctx.line.s,w.route.length)>-1.6
   const pair=e.chase&&gap<12&&abs(lead.height-v.height)<1.84&&parallel&&isChasing
       &&!ctx.offCourse&&!lc.offCourse&&v.speed>5&&lead.speed>5&&contact<1.6
   const sliding=other.update(lead,lc,STEP)
   if(pair&&sliding&&lead.angle*v.angle>0)ctx.oppDistance=gap
   e.pair=pair;e.sliding=sliding
 }
 if(hit>2.9)judge.lose('Impact')
 const drifting=judge.update(v,ctx,STEP)
 e.track(v,ctx,hit,judge,lead,other,STEP,drifting)
 v.sync=e.synced
 v.pairScore=e.pairScore
 if(++run.tick%4===0||e.done)run.record.append(v,lead)
 return hit
}
