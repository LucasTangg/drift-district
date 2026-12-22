import {Vehicle,STEP} from '../src/physics.js'
import {cars} from '../src/roster.js'
import {buildFor,dyno} from '../src/power.js'
import {clamp} from '../src/math.js'

export const maximum={ecu:3,turbo:3,intake:3,cooler:3,boost:2.2,exhaust:2,internals:2,clutch:2,lighten:12,angle:67}
export function manoeuvre(car,mode='Arcade',action='link',opt={}){
   const b={...buildFor(car,opt.stock!==true),...opt.tune}
   const v=new Vehicle(car,b,{mode,...opt.assist})
   const {wet=0,throttle=1,steer=1,speed=17}=opt
   v.reset(0,0,0,speed)
   if(action==='catch'){
     const beta=(opt.angle??56)/57.29578
     v.u=Math.cos(beta)*speed;v.v=-Math.sin(beta)*speed;v.beta=-beta
     v.steer=-(opt.initial??.53);v.yawRate=opt.rate??.83
   }
   let last=0,peak=0,counter=0,hold=0,switchHold=0,recovery=0,cross=0,rot=0,skids=0,top=0,load=0
   const hist=[]
   for(let i=0;i<(opt.seconds||8)*120;i++){
      let t=i/120
      let input={throttle:t<6?throttle:0,steer:t<.35?0:t<3?steer:t<6?-steer:0,hand:+(t>.46&&t<.70)}
      if(action==='hold')input={...input,steer:t<.35||t>=6?0:steer}
      if(action==='flick')input={throttle:t<.48?.26:t<.79?0:t<4.1?throttle:0,steer:t<.42?-.84:t<4.1?steer:0}
      if(action==='catch')input={steer:0,throttle:0}
      if(action==='launch')input={throttle:1}
      if(action==='custom')input=opt.input(t,v)
      v.step(input,{wet})
      if(!Number.isFinite(v.speed+v.angle+v.yawRate+v.rpm))throw Error('Invalid state for '+car.id)
      top=Math.max(top,v.kmh)
      if(i%30===0)hist.push(Math.round(v.angle))
      if(v.u<0||Math.abs(v.angle)>76)skids++
      peak=Math.max(Math.abs(v.angle),peak);rot=Math.max(Math.abs(v.yawRate),rot)
      if(v.angle>12&&v.steer<-.051)counter+=STEP
      if(t>=1.2&&t<3)hold+=v.angle/216
      if(t>=4&&t<5.8)switchHold+=v.angle/216
      if(t>=3&&v.angle< -9&&!cross)cross=t-3
      if(t>=6.6)recovery=Math.max(recovery,Math.abs(v.angle))
      if(Math.abs(v.angle)>3)last=t
      load=Math.max(load,...v.wheels.map(w=>w.load/(v.p.mass*9.81)))
   }
   return {id:car.id,peak,counter,hold,switchHold,cross,recovery,speed:v.kmh,top,rot,last,skids,load,hist,hp:dyno(v.p).peak}
}
if(process.argv[1]?.endsWith('/handling.mjs')){
 const [action='link',mode='Arcade',build='street',wet=0,throttle=1,steer=1,speed=17,id]=process.argv.slice(2)
 console.log('car     hp peak    avg L    avg R   peak yaw   linked   spin   kph   settled')
 for(let c of cars.filter(c=>!id||c.id===id)){
   const m=manoeuvre(c,mode,action,{tune:build==='max'?maximum:{},stock:build==='stock',wet:+wet,throttle:+throttle,steer:+steer,speed:+speed})
   console.log(c.id.padEnd(8),...[m.hp,m.peak,m.hold,m.switchHold,m.rot*57.296,m.cross,m.skids/120,m.top,m.last].map((n,i)=>n.toFixed([5,6,8].includes(i)?2:0).padStart(5)),id?m.hist.join(' '):'')
 }
}
