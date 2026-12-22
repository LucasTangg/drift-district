import {cars} from '../src/roster.js'
import {Vehicle,STEP} from '../src/physics.js'
import {Pilot,along} from '../src/pilot.js'
import {buildFor} from '../src/power.js'
import {roadContact,roadCollision} from '../src/ground.js'
import {DriftJudge} from '../src/scoring.js'
import {clamp} from '../src/math.js'
export function cards(c,id='s15',pace=.934,style=.735,weather='Clear',detail=0){
 const car=cars.find(a=>a.id===id)
 const v=new Vehicle(car,buildFor(car))
 const start=c.sample(0)
 v.reset(start.x,start.z,start.yaw)
 v.height=start.y
 const pilot=new Pilot(c,{pace,style}),judge=new DriftJudge()
 let drift=0,deep=0,max=0,avg=0,hits=0,t=0,vmax=0,out=0,progress=0,last=0
 let timeout=c.length/7+34
 let steer,throttle,brake,hand
 let session={weather,mode:'Tandem',hour:18}
 while(v.time<timeout&&progress<c.length){
    const ctx=roadContact(v,session,c)
    const near=ctx.line
    const command=pilot.command(v,near)
    ;({steer,throttle,brake,hand}=command)
    progress+=along(near.s,last,c.length);last=near.s
    v.step(command,ctx)
    const hit=roadCollision(v,ctx)
    if(hit>1.9)hits++
    judge.update(v,ctx,STEP)
    max=Math.max(max,near.dist);avg+=near.dist
    vmax=Math.max(vmax,v.kmh)
    if(near.dist>c.half+1.49)out++
    if(Math.abs(v.angle)>9&&v.speed>6)drift++
    if(Math.abs(v.angle)>23&&v.speed>6)deep++
    if(detail&&t%detail===0)console.log([v.time.toFixed(2),near.s.toFixed(0),near.offset.toFixed(2),v.kmh.toFixed(0)+'/'+(pilot.target*3.6).toFixed(0),'g'+v.gear,Math.round(v.angle)+'°',v.yawRate.toFixed(2),steer.toFixed(2),throttle.toFixed(1),brake?.toFixed(1),hand?'H':'',ctx.offCourse?'Off':''].join(' '))
    t++
    if(Math.abs(near.offset)>36||progress< -48)break
 }
 const pct=n=>Math.round(n*100/t)
 return [Math.round(progress/c.length*100)+'% in '+v.time.toFixed(1)+'s',Math.round(vmax)+'kph','drift '+pct(drift)+'%/'+pct(deep)+'%','dev '+(avg/t).toFixed(1)+'/'+max.toFixed(1),'hits '+hits,'out '+pct(out)+'%','score '+Math.round(judge.total+judge.chain)].join(' | ')
}

