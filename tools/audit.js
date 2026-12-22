import {prepareSticker} from './src/decals.js'
import {cleanBuild,read} from './src/storage.js'
import {dyno,derive} from './src/power.js'
import {visual,mechanical,kits} from './src/options.js'
import {cars} from './src/roster.js'
import {Course,roads,skyway,flyover,ramp,courses} from './src/courses.js'
import {state,current,build} from './src/storage.js'
import {carData,CarModel} from './src/vehicle.js'
import {STEP,Vehicle} from './src/physics.js'
import {Pilot} from './src/pilot.js'
import {advance} from './src/competition.js'
import {EventRun} from './src/events.js'
import {buildFor} from './src/power.js'
import {DriftJudge} from './src/scoring.js'
import {Replay} from './src/replay.js'

export async function audit(ctx){
 const {app,text,ship,blob,check,frame,home}=ctx
 const cmd=check('#take').value
 await home()
 app.frozen=true
 const {renderer,canvas}=app
 const scene=app.scene
 const camera=app.cam
 const snap=async(name,render,n=2)=>{
    for(let j=0;j<n;j++){
      await frame()
      renderer.updateFrame(1/30)
      render()
    }
    const data=await blob(canvas)
    await ship('preview/'+name+'.jpg',data)
 }
 const win=()=>{app.orbit.update(.25,true);app.film.focus.value=app.orbit.distance*.944;app.film.range.value=app.orbit.distance*1.16;app.film.aperture.value=2;renderer.toneMappingExposure=.786;app.film.render()}
 try{
   if(cmd==='garagecheck'){
     const check=(ok,msg)=>{if(!ok)throw Error(msg)}
     const sheet=document.createElement('canvas');sheet.width=640;sheet.height=300
     const brush=sheet.getContext('2d')
     brush.fillStyle='#ffbe27';brush.beginPath();brush.arc(320,150,141,0,Math.PI*2);brush.fill()
     brush.font='italic 900 186px sans-serif';brush.fillStyle='#13171f';brush.textAlign='center';brush.fillText('41',305,218)
     const logo=await prepareSticker(new File([await blob(sheet,'png')],'roundel.png',{type:'image/png'}))
     const log=[]
     for(const c of cars){
        text('Fit check • '+c.model)
        await app.select(c.id)
        const base=buildFor(c),car=app.model
        check(car.spec===c,c.id+' load')
        const configs=new Map()
        for(const option of [...Object.values(visual).flat(),...Object.values(mechanical(c,{...base,drive:'AWD'})).flat()])configs.set(option.key,option)
        let tested=0
        for(const [key,o] of configs){
           const values=o.type==='select'?o.names.map((n,i)=>o.raw?n:i):o.type==='range'?[o.min,o.max]:o.type==='color'?['#4070c2']:o.type==='text'?['72']:o.type==='upload'?[logo]:[]
           if(c.id==='na'||c.id==='s2000'){if(key==='scoop')continue}
           for(const value of values){
             const b=structuredClone(base)
             if(/^gear\d/.test(key))b.gears[+key.at(-1)]=value
             else b[key]=value
             const saved=cleanBuild(c,b)
             check(/^gear\d/.test(key)?saved.gears[+key.at(-1)]===value:saved[key]===value,c.id+' restore '+key+' '+String(value).slice(0,20))
             car.configure(saved);car.pose()
             const p=derive(c,saved)
             check(Number.isFinite(dyno(p).peak)&&p.fit.F.clearance>=11&&p.fit.R.clearance>=11,c.id+' fit '+key)
             if(key.startsWith('rim'))for(const {wheel} of car.wheels)check(wheel.children.filter(g=>g.name.startsWith('Spokes')&&g.visible).length===1,c.id+' wheel count')
             tested++
           }
        }
        for(const kit of Object.values(kits)){
           const b={...base,...kit}
           car.configure(b);car.pose()
           const p=car.parts,e=car.extras
           check(p.Lip.visible===(b.front===1||b.front===2)&&p['Kit front 4'].visible===(b.front===4)&&p['Sill 2'].visible===(b.skirts===2)&&p['Arches 3'].visible===(b.flare===3),c.id+' body')
           check([e.spoiler,e.gt,e.duck,e.pedestal,e.twin].filter(i=>i.visible).length===+!!b.wing,c.id+' wings')
        }
        const d=car.data
        const hinges=['Hood','Trunk','Door 1','Door -1',...(d.sedan?['Rear door 1','Rear door -1']:[])]
        for(let k of hinges)car.open[k]=true
        car.animate(3)
        for(let k of hinges)check(Math.abs(car.parts[k].rotation[k.includes('oor')?'y':'x'])>.87,c.id+' open '+k)
        for(let k of hinges)car.open[k]=false
        car.animate(3)
        for(let k of hinges)check(Math.abs(car.parts[k].rotation[k.includes('oor')?'y':'x'])<.01,c.id+' shut '+k)
        if(d.popup){
           check(car.extras.pods.length===2,c.id+' pods')
           for(const on of [false,true]){
             car.setLights(on,2)
             check(car.extras.pods.every(p=>on?p.rotation.x>.46:p.rotation.x<.01),c.id+' headlight movement')
           }
        }
        const b=read(JSON.stringify({builds:{[c.id]:{...base,...kits['Time attack'],letters:1,livery:'Speed lines',sticker:logo,finish:'Candy'}}})).builds[c.id]
        car.configure(b);car.pose()
        for(let j=0;j<45&&!car.trim.image;j++)await frame()
        check(car.trim.image?.naturalWidth>0&&b.sticker===logo,c.id+' sticker')
        app.orbit.preset('Side',car);app.orbit.zoom=1;app.orbit.lift=app.orbit.offset=0
        await snap('fitted_'+c.id,win)
        for(let lod of [1,2]){
          const m=new CarModel(await carData(c.id,lod),c,b)
          m.configure(base);m.pose();m.animate(1);m.dispose()
        }
        log.push({id:c.id,tested,hinges:hinges.length,popups:d.popup})
     }
     await ship('metrics/garage.json',JSON.stringify(log))
     await app.select('s13')
     text('Review complete • '+cmd+' • '+log.length+' cars, '+log.reduce((n,row)=>n+row.tested,0)+' settings')
     return
   }else if(cmd==='wheels'){
     await app.select('350z')
     const car=app.model
     for(let j=0;j<8;j++){
       const b={...buildFor(car.spec),letters:1+j%2,profileF:j%2?17:-17,camberF:-4,offsetF:28,rideF:-44,rimF:j,widthF:265,flare:j>3?1:0}
       car.configure(b);car.pose()
       app.orbit.preset('Wheel',car)
       app.orbit.offset=0;app.orbit.lift=0;app.orbit.zoom=1
       await snap('wheel_'+j,win)
     }
     await app.select('s13')
   }else if(cmd==='cockpit'){
     Object.assign(state.session,{course:0,mode:'Practice',weather:'Clear',hour:14})
     await app.drive();app.ui.show(null)
     app.rig.set(1)
     for(let i=0;i<540;i++)app.stepRun({throttle:1})
     await snap('cabin_speed',()=>app.frameMode(0,performance.now()))
     text('Review complete • '+cmd+' • '+Math.round(app.v.kmh)+' km/h, '+Math.round(app.v.rpm)+' RPM')
     return
   }else if(cmd.startsWith('race')){
     const [,mode='Tandem',course=2,weather='Clear',rival=1]=cmd.split('/')
     Object.assign(state.session,{mode,course:+course,weather,rival:+rival,duration:30,hour:17.32})
     await app.drive();app.ui.show(null)
     const w=app.world,e=app.event
     let line=w.route
     if(e.gym){
       const n=e.targets.length,a=[]
       for(let i=0;i<n;i++){
         const left=e.targets[(i+n-1)%n].offset,right=e.targets[i].offset
         for(let j=0;j<8;j++){
            const q=line.sample((i+j/8)*line.length/n,(left+(right-left)*(.5-.5*Math.cos(j/8*Math.PI)))*(+course===5?.96:.93))
            a.push([q.x,q.z,q.y])
         }
       }
       line=new Course('',a,line.half*2)
     }
     const guide=new Pilot(line,e.gym?{pace:+course===5?.7:.95,style:0}:{pace:.912,style:.89})
     let synced=0;app.reviewTime=0
     while(!e.done&&app.v.time<270){
         const ctx=w.physics(app.v)
         app.stepRun(guide.command(app.v,e.gym?line.nearest(app.v.x,app.v.z):ctx.line))
         if(e.streak>synced){synced=e.streak;app.reviewTime=e.time}
     }
     if(!e.done)throw Error('Unfinished run')
     app.rig.cut=true
     await snap('finish',()=>app.frameMode(0,performance.now()))
     text('Review complete • '+cmd+' • '+e.result()+' '+e.value+' · '+e.medal+' · '+app.record.count+' frames · '+(app.reviewTime||0).toFixed(1)+' s')
     return
   }else if(cmd==='checkAI'){
     await ctx.go()
     const result=[],w=app.world
     for(let [i,r] of courses.entries())for(let id of ['s14','s15'])for(let weather of ['Clear','Rain']){
       w.route=r
       const s=w.session
       Object.assign(s,{course:i,mode:'Time trial',weather})
       const c=cars.find(c=>c.id===id),v=new Vehicle(c,buildFor(c))
       w.spawn(v)
       const pilot=new Pilot(r,{pace:.912,style:.89})
       const e=new EventRun(s,r),test={v,world:w,tick:0,judge:new DriftJudge(),event:e,record:new Replay(10,30)}
       let impact=0,off=0
       while(!e.done&&v.time<r.length/10+18){
          const ctx=w.physics(v)
          const hit=advance(test,pilot.command(v,ctx.line))
          impact=Math.max(impact,hit)
          if(ctx.offCourse)off++
       }
       result.push([i,id,weather,e.done,e.hits,e.targets.length,Math.round(v.time),+impact.toFixed(2),off])
       text('Full course • '+r.name+' '+id+' '+weather)
       await frame()
     }
     await ship('metrics/ai.json',JSON.stringify(result))
     app.garage()
     text('Review complete • '+cmd+' • '+result.filter(row=>row[3]).length+' / '+result.length)
     return
   }else if(cmd==='landmarks'){
     await ctx.go()
     const {world:w,v}=app
     for(const [id,i,d] of [['shops',0,33],['hairpin',1,1180],['dock',2,63],['works',3,61],['west',4,25],['b2',5,16],['planes',6,121],['runway',6,202],['apron',6,696],['pad',7,206]]){
        const r=w.route=courses[i]
        w.spawn(v,d);app.context=w.physics(v);app.rig.set(0)
        app.rig.cut=true
        await snap('look_'+id,()=>app.frameMode(0,performance.now()))
     }
     app.garage()
   }else if(cmd==='locations'){
     await ctx.go()
     const problems=[]
     const {world:w,v}=app
     for(let [index,r] of roads.entries()){
       let count=0
       for(let d=0;d<r.length;d+=1.01){
         const p=r.sample(d)
         v.reset(p.x,p.z,p.yaw);v.height=p.y
         const road=w.physics(v)
         w.collision(v,road)
         let drift=Math.hypot(v.x-p.x,v.z-p.z)
         if((drift>.01||Math.abs(v.height-p.y)>.298)&&count++<7)problems.push([index,Math.round(d),Math.round(p.x),Math.round(p.z),+drift.toFixed(2),+v.height.toFixed(2),+p.y.toFixed(2)])
       }
     }
     await ship('metrics/clearance.json',JSON.stringify(problems))
     for(let [index,r] of [...courses,skyway,flyover,ramp].entries()){
       w.route=r
       const starts=index<8?[0,Math.round(r.length*.324),Math.round(r.length*.579)]:[15,Math.round(r.length*.51)]
       for(let [j,pos] of starts.entries()){
          w.spawn(v,pos)
          app.rig.cut=true
          app.context=w.physics(v)
          await snap('area'+index+'_'+j,()=>app.frameMode(0,performance.now()))
          text('Survey • '+(r.name||r.opt.zone))
       }
     }
     text('Review complete • '+cmd+' • '+problems.length+' flags')
     return
   }else if(cmd==='road'){
     await ctx.go()
     const a=app.world.route
     for(let i=0;i<a.length;i+=60){
       app.world.spawn(app.v,i)
       app.rig.cut=true
       const v=app.v
       app.context=app.world.physics(v)
       await snap('road_'+String(i).padStart(4,'0'),()=>app.frameMode(0,performance.now()))
       text('Road • '+i+' m')
     }
   }else{
     const [action,filter]=cmd.split('/')
     const ids=filter?.split(',')
     const labels=action==='body'?['Hero','Side','Rear']:action==='inside'?['Cabin','Engine','Wheel']:action==='hi'?['Hero','Front','Side','Rear','Top']:['Hero','Rear']
     for(let c of cars){
       if(ids&&!ids.includes(c.id))continue
       text('Reviewing '+c.model)
       await app.select(c.id)
       if(current()!==c)throw Error(c.id+' failed to load')
       const car=app.model
       if(action==='inside'||action==='open'){
          car.open.Hood=true
          car.open['Door -1']=true;car.open['Door 1']=true
          car.open['Rear door -1']=true;car.open['Rear door 1']=true
          car.open.Trunk=true
          car.animate(2)
       }
       if(action==='body'){
          for(const [j,kit] of Object.entries([kits.Touring,kits.Circuit,kits['Time attack']])){
            car.configure({...buildFor(c),...kit,offsetF:34,offsetR:37,exhaust:2,rimF:+j+4,rimR:+j+4,letters:1})
            car.pose()
            for(const angle of labels){
              app.orbit.preset(angle,car);app.orbit.offset=0;app.orbit.lift=0;app.orbit.zoom=1
              if(angle==='Rear')app.orbit.az=2.55
              await snap(c.id+'kit'+j+'_'+angle.toLowerCase(),win)
            }
          }
          continue
       }
       if(action==='kit'){
          const b=build()
          car.configure({...b,wing:2,mirror:2,hood:2,front:2,rear:2,flare:1,tow:1,scoop:1,livery:'Club sport',rimF:2,rimR:1,exhaust:2,fenders:1})
       }
       for(let angle of labels){
          car.open.Hood=angle==='Cabin'?false:action==='inside'||action==='open'
          car.animate(2)
          app.orbit.preset(angle,car)
          app.orbit.offset=0;app.orbit.lift=0;app.orbit.zoom=1
          if(angle==='Rear')app.orbit.az=2.669
          app.model.animate(.1)
          await snap(c.id+'_'+angle.toLowerCase(),win)
       }
     }
     await app.select(cars[0].id)
   }
   text('Review complete • '+cmd)
 }finally{app.frozen=false;app.last=performance.now()}
}
