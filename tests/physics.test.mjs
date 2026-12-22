import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vehicle,STEP} from '../src/physics.js'
import {cars} from '../src/roster.js'
import {buildFor,derive,engineTorque,dyno,speedInGear} from '../src/power.js'
import {rng} from '../src/math.js'
const create=(id=0,changes={},mode='Arcade')=>new Vehicle(cars[id],Object.assign(buildFor(cars[id]),changes),{mode})
function run(v,sec,input,road={}){
 const series=[]
 for(let n=0;n<Math.round(sec/STEP);n++){
   v.step(typeof input==='function'?input(n*STEP):input,road)
   series.push(v.angle)
 }
 return series
}
test('Does not move while parked. Full throttle accelerates through three gears',()=>{
 const v=create()
 run(v,4,{})
 assert.equal(v.speed,0)
 run(v,7,{throttle:1})
 assert.ok(Math.abs(v.x)<.02 && v.kmh>95 && v.kmh<150 && v.gear>=3)
})
test('Brake stops before reverse engages, then forward returns',()=>{
 const v=create()
 v.reset(0,0,0,17)
 run(v,1,{brake:1});assert.ok(v.kmh<35&&v.gear>0)
 run(v,2.2,{brake:1});assert.ok(v.u<0&&v.gear===-1)
 run(v,2.2,{throttle:1});assert.ok(v.u>0&&v.gear>0)
})
test('Hold angle, link to opposite side and regain grip',()=>{
 const v=create();v.reset(0,0,0,17)
 const s=run(v,8,t=>({throttle:t<6?1:0,steer:t<.35?0:t<3?1:t<6?-1:0,hand:t>.46&&t<.70?1:0}))
 assert.ok(Math.min(...s.slice(190,360))>18)
 assert.ok(Math.max(...s.slice(500,680))< -12)
 assert.ok(Math.max(...s.map(Math.abs))<42)
 assert.ok(Math.abs(v.angle)<1)
})
test('Clutch kick unloads rear axle then causes wheelspin on re-engagement',()=>{
 const v=create();v.reset(0,0,0,14)
 run(v,1,{steer:.6,throttle:.2})
 const rpm=v.rpm
 run(v,.39,{clutch:1,throttle:1,steer:.75})
 assert.ok(v.rpm>rpm+500)
 run(v,.3,{throttle:1,steer:.75})
 assert.ok(v.wheels[2].slip>.22)
})
test('Braking distance rises on wet pavement',()=>{
 const s=wet=>{const v=create();v.reset(0,0,0,24);run(v,2,{brake:.95},{wet});return v.distance}
 assert.ok(s(1)>s(0)*1.1)
})
test('ECU, tire radius, spring rates, drive conversions and final drive are live',()=>{
 const v=create(),w=create(0,{ecu:3,profileR:7,springF:101,drive:'FWD',final:3})
 assert.ok(engineTorque(w.p,5300)>engineTorque(v.p,5300))
 assert.ok(speedInGear(w.p,2)>speedInGear(v.p,2))
 for(const c of [v,w])run(c,1,{throttle:1})
 assert.ok(w.wheels[0].drive>0&&Math.abs(w.wheels[0].travel-v.wheels[0].travel)>.001)
})
test('Force integration repeats across render schedules',()=>{
 const schedule=hz=>{let n=0,v=create()
  for(let frame=1;frame<=6*hz;frame++){
   const target=Math.round(frame/STEP/hz)
   for(;n<target;n++)v.step({throttle:1,steer:Math.sin(n*.011)})
  }
  return [v.x,v.z,v.yaw,v.speed]
 }
 assert.deepEqual(schedule(30),schedule(144))
})
test('All chassis remain finite in variable-grip stress tests',()=>{
 const random=rng(505)
 for(let i=0;i<cars.length;i++)for(let mode of ['Arcade','Assisted','Simulation']){
  const v=create(i,{},mode)
  for(let j=0;j<36;j++){
    run(v,.45,{throttle:random()>.24?1:0,hand:random()<.09?1:0,steer:random()*2-1,clutch:random()>.93?1:0},{wet:random()})
    assert.ok(Number.isFinite(v.speed+v.yaw+v.x+v.z+v.rpm+v.roll)&&v.speed<105,cars[i].id+' '+mode)
    assert.ok(Math.abs(v.yawRate)<12)
  }
 }
})

