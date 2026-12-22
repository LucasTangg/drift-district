import {courses} from '../src/courses.js'
import {create,drive} from './session.mjs'
const [modes='Time trial,Gymkhana,Drift battle,Tandem',weather='Clear',duration=30,id='s13',rival=1,style=.89,pace=.912]=process.argv.slice(2)
for(const mode of modes.split(',')){
 console.log(mode,weather,id)
 for(const [i,road] of courses.entries()){
   const run=drive(create(i,mode,weather,{duration:+duration,id,rival:+rival}),{style:+style,pace:+pace,limit:mode==='Time trial'||mode==='Gymkhana'?road.length/8+15:+duration+.5})
   const {event:e,v,lead}=run
   const info=e.lap?[e.hits+'/'+e.targets.length,'pen',e.penalty,'next',e.gate?.s.toFixed(0)||'-']:e.paired?[e.rival,e.synced.toFixed(2),'gap',e.gap.toFixed(2)]:[]
   console.log(i,e.done?e.result():'FAILED',e.value,'m'+e.medal,'score',Math.round(v.score),...info,'hits',e.errors)
 }
}
