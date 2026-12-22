import {test} from 'node:test'
import assert from 'node:assert/strict'
import {activePad,readPad,combinePad} from '../src/inputs.js'
import {Vehicle} from '../src/physics.js'
import {cars} from '../src/roster.js'
import {buildFor} from '../src/power.js'
import {manoeuvre,maximum} from './handling.mjs'
import {gamepad,countersteer} from './driver.mjs'

test('Analog signals respect pedal levels, center drift, dead zone, release and stick response',()=>{
 const s={linearity:1.37,deadzone:.12},p=gamepad(.09,.48,.31,.6)
 const axes=readPad(activePad([null,{connected:false},p]),s)
 assert.equal(axes.steer,0);assert.equal(axes.throttle,.48)
 assert.equal(axes.brake,.31);assert.equal(axes.hand,.6)
 assert.equal(combinePad({steer:-1,throttle:1},axes).throttle,1)
 assert.equal(readPad(gamepad(-1),s).steer,-1)
 assert.equal(readPad(gamepad(1),s).steer,1)
 assert.equal(readPad(gamepad(.55),s).steer,-readPad(gamepad(-.55),s).steer)
 assert.ok(readPad(gamepad(.55),s).steer<readPad(gamepad(.55),{...s,linearity:1}).steer)
 assert.equal(activePad([null]),undefined)
 let last=-1
 for(let i=-100;i<=100;i++){
    const {steer}=readPad(gamepad(i/100),s)
    assert.ok(steer>=last);last=steer
 }
})
test('Every street build sustains and transitions then regains grip in both assist modes',()=>{
 for(const car of cars)for(const mode of ['Arcade','Assisted']){
   const m=manoeuvre(car,mode)
   assert.ok(m.hold>16&&m.switchHold< -12&&m.peak<50&&m.cross<1&&m.cross>.25&&m.skids===0&&m.last<7.84,car.id+' '+mode)
 }
})
test('All chassis can hold a signed drift with simulated stick input and all steering assistance off',()=>{
 for(const car of cars){
   const m=manoeuvre(car,'Simulation','custom',{input:countersteer})
   assert.ok(m.hold>11&&m.switchHold< -8&&m.peak<48&&m.skids===0&&m.counter>1,car.id)
 }
 const noCounter=manoeuvre(cars[0],'Simulation','hold')
 assert.ok(noCounter.skids>0)
})
test('Scandinavian flick produces a drift without applying the handbrake',()=>{
 for(const car of cars){
   const m=manoeuvre(car,'Arcade','flick',{throttle:.9,steer:.9})
   assert.ok(m.hold>10&&m.skids===0&&m.peak>16&&m.last<5.7,car.id)
 }
})
test('Each model responds to throttle angle and recovers from a 56 degree dry slide',()=>{
 for(const car of cars){
   const low=manoeuvre(car,'Arcade','hold',{throttle:.57,steer:.9})
   const hard=manoeuvre(car,'Arcade','hold',{throttle:1,steer:.9})
   const recover=manoeuvre(car,'Arcade','catch')
   assert.ok(hard.hold>low.hold+6,car.id)
   assert.ok(recover.last<1.8&&recover.skids===0,car.id)
 }
})
test('High output builds including 1000+ hp stay controllable through wet transitions',()=>{
 let peak=0
 for(const car of cars)for(const mode of ['Arcade','Assisted']){
   const m=manoeuvre(car,mode,'link',{tune:maximum,wet:.97})
   peak=Math.max(peak,m.hp)
   assert.ok(m.peak<63&&m.hold>17&&m.switchHold< -15&&m.cross<1.2&&m.skids===0&&m.last<7.87,car.id+' '+mode)
 }
 assert.ok(peak>1000)
})
test('A crest unloads the chassis, a dip compresses it, and rebound settles',()=>{
 const car=cars[1],b=buildFor(car),v=new Vehicle(car,b)
 const ride=curve=>{
   v.reset(0,0,0,24)
   for(let i=0;i<45;i++)v.step({},{curvatureY:curve})
   return {normal:v.normalG,travel:v.heave,weight:v.wheels.reduce((sum,x)=>sum+x.load,0)}
 }
 const dip=ride(.007),flat=ride(0),crest=ride(-.007)
 assert.ok(dip.travel<flat.travel-.009&&crest.travel>flat.travel+.009)
 assert.ok(crest.normal<1&&crest.weight<flat.weight&&flat.weight<dip.weight)
 for(let i=0;i<180;i++)v.step({},{})
 assert.ok(Math.abs(v.heave-flat.travel)<.001)
})
