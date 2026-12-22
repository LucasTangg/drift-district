import {courses,Course} from '../src/courses.js'
import {Pilot} from '../src/pilot.js'
import {advance} from '../src/competition.js'
import {create} from './session.mjs'

export function slalom(run,pace=.887,ratio=.835,style=0){
 const {event:e,v,world:w}=run
 const r=w.route,n=e.targets.length
 const knots=e.targets.map(({s,offset},i)=>{
    const q=r.sample(s,offset*ratio)
    return [q.x,q.z,q.y]
 })
 // Alternate between left and right halves of each gate, following the bends
 // of the actual road between them.
 const steps=8,a=[]
 for(let i=0;i<n;i++){
   const l=knots[(i+n-1)%n],h=knots[i]
   const left=e.targets[(i+n-1)%n].offset,right=e.targets[i].offset
   for(let j=0;j<steps;j++){
      const q=r.sample((i+j/steps)*r.length/n,(left+(right-left)*(.5-.5*Math.cos(j/steps*Math.PI)))*ratio)
      a.push([q.x,q.z,q.y])
   }
 }
 const line=new Course('',a,r.half*2)
 const pilot=new Pilot(line,{pace,style})
 const missed=[]
 let prev=0
 while(!e.done&&v.time<r.length/7+30){
    const command=pilot.command(v,line.nearest(v.x,v.z))
    advance(run,command)
    if(e.missed>prev){missed.push(e.next);prev=e.missed}
 }
 return {completed:e.done,medal:e.medal,hits:e.hits,missed,time:e.value,penalty:e.penalty}
}
if(process.argv[1]?.endsWith('/slalom.mjs')){
  const [pace=.887,ratio=.835,style=0]=process.argv.slice(2)
  for(const [i,r] of courses.entries()){
    let run=create(i,'Gymkhana'),o=slalom(run,+pace,+ratio,+style)
    console.log(r.name,o.completed,o.medal,o.hits,o.time,'missed',o.missed.join(','))
  }
}
