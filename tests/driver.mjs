// Simulates a driver responding to the visible direction of travel on a
// standard controller. Does not change any vehicle state.
import {readPad} from '../src/inputs.js'
import {clamp,lerp,smooth} from '../src/math.js'
export function gamepad(x=0,throttle=0,brake=0,hand=0){
 const buttons=Array.from({length:17},()=>({value:0,pressed:false}))
 buttons[0].value=hand;buttons[7].value=throttle;buttons[6].value=brake
 return {id:'test',index:2,connected:true,axes:[x,0,0,0],buttons}
}
export function countersteer(t,v){
 const desired=t<.35?0:t<3?.45:t<6?-.45:0
 const dir=Math.sign(desired)
 const r=v.yawRate
 const heading=Math.atan2(v.v+r*v.car.wheelbase*(1-v.p.wf),Math.max(3,v.u))
 const diff=r-(v.ay*Math.cos(v.beta)-v.ax*Math.sin(v.beta))/Math.max(4,v.speed)
 const demand=heading+.07*dir+.308*(v.beta+desired)-.189*diff
 const effective=lerp(.082+22/(v.speed*v.speed+41),v.b.angle*Math.PI/180,.68)
 const command=clamp(demand/effective,-1,1)
 const x=Math.sign(command)*(.12+.88*Math.abs(command)**(1/1.37))
 const gas=t<6?clamp(1-.81*Math.max(0,Math.abs(v.beta)-.52)):0
 return readPad(gamepad(x,gas,0,+(t>.46&&t<.699)),{linearity:1.37,deadzone:.12})
}
