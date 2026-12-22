import {Vehicle} from '../src/physics.js'
import {cars} from '../src/roster.js'
import {buildFor} from '../src/power.js'
const scenarios={
  arc:t=>({throttle:1,steer:t>.35?1:0,hand:t>.46&&t<.76?1:0}),
  power:t=>({throttle:1,steer:t>.35?1:0}),
  switch:t=>({throttle:t<6?1:0,steer:t<.35?0:t<3?1:t<6?-1:0,hand:t>.46&&t<.70?1:0}),
  brake:t=>({throttle:t<4?1:0,steer:t>.35&&t<3?1:0,hand:t>.46&&t<.74?1:0,brake:t>5&&t<7?.82:0}),
  kick:t=>({throttle:t<1?.21:1,steer:t>.35&&t<6?.79:0,clutch:t>.88&&t<1.28?1:0}),
  pull:t=>({throttle:1,steer:0}),
  half:t=>({throttle:.68,steer:t>.3?.68:0,hand:t>.36&&t<.65?1:0})
}
const [name='arc',speed=17,mode='Arcade',idx=0,wet=0]=process.argv.slice(2)
const car=cars[+idx]
const b=buildFor(car)
const v=new Vehicle(car,b,{mode})
v.reset(0,0,0,+speed)
console.log('sec  km/h  rpm gear   slip steer yaw/s   rear% gripFx  frontY rearY')
let peak=0
for(let i=0;i<120*9;i++){
 const t=i/120
 v.step(scenarios[name](t),{wet:+wet})
 peak=Math.max(peak,Math.abs(v.angle))
 if(i%60===0)console.log(t.toFixed(1),...[v.kmh,v.rpm,v.gear,v.angle,v.steer*57.3,v.yawRate*57.3,v.wheels[2].slip*100,v.wheels[2].fx,v.wheels[0].fy,v.wheels[2].fy].map(n=>Math.round(n).toString().padStart(5)))
}
console.log('Peak',peak.toFixed(1))

