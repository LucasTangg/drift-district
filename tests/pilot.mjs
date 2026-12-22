import {cards} from './pilot-run.mjs'
import {courses} from '../src/courses.js'
const [which='all',car='s15',pace=.934,style=.735,weather='Clear',detail=0]=process.argv.slice(2)
for(let c of (which==='all'?courses:which.split(',').map(i=>courses[Number(i)]))){
 console.log(c.name,cards(c,car,+pace,+style,weather,+detail))
}

