import {cars} from '../src/roster.js'
import {courses} from '../src/courses.js'
import {Vehicle,STEP} from '../src/physics.js'
import {Pilot} from '../src/pilot.js'
import {buildFor} from '../src/power.js'
import {roadContact,roadCollision} from '../src/ground.js'
import {DriftJudge} from '../src/scoring.js'
import {EventRun} from '../src/events.js'
import {Replay} from '../src/replay.js'
import {advance} from '../src/competition.js'

export function create(course=0,mode='Time trial',weather='Clear',opts={}){
 const session={mode,weather,course,hour:17,duration:30,rival:1,...opts}
 const route=courses[course]
 const event=new EventRun(session,route)
 const createCar=(id,s)=>{
   const car=cars.find(x=>x.id===id),q=route.sample(s)
   const v=new Vehicle(car,buildFor(car))
   v.reset(q.x,q.z,q.yaw);v.height=q.y;v.score=0;v.combo=1
   return v
 }
 const world={session,route,physics:v=>roadContact(v,session,route),collision:(v,ctx)=>roadCollision(v,ctx,opts.grid)}
 const run={event,world,tick:0,judge:new DriftJudge(),v:createCar(opts.id||'s13',event.start),record:new Replay(300,30,event.paired)}
 if(event.paired){
    run.lead=createCar(session.rival?'s15':'s14',event.start+8.2)
    run.rivalJudge=new DriftJudge();run.pilot=new Pilot(route,{pace:.912,style:.89})
 }
 return run
}

export function drive(run,opts={}){
 const {event:e,world:w,v}=run
 const player=new Pilot(w.route,{pace:.912,style:.89,...opts})
 while(!e.done&&v.time<(opts.limit||w.route.length/7+26)){
    const ctx=w.physics(v)
    const command=player.command(v,ctx.line)
    advance(run,command)
 }
 return run
}
