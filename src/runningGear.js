import {T,mesh,basic,texture} from './graphics.js'
import {fitment} from './power.js'
import {PI,RAD,clamp} from './math.js'

export const styles=[6,10,5,12,7,9,4,8]

const lettering=new Map()
function shoulder(compound){
 if(lettering.has(compound))return lettering.get(compound)
 const map=texture(768,768,(ctx,w,h)=>{
    ctx.translate(w/2,h/2)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle='#ece7da'
    const line=(letters,angle,step,size)=>{
      ctx.save()
      ctx.rotate(angle-step*(letters.length-1)*.5)
      ctx.font='italic 900 '+size+'px "Barlow Condensed", sans-serif'
      for(const l of letters){ctx.fillText(l,0,-333,size*.71);ctx.rotate(step)}
      ctx.restore()
    }
    line('DISTRICT',0,.101,39)
    line(compound.toUpperCase()+'  //  05',PI,.091,33)
    for(let a of [1.48,-1.66])line('❯❯❯',a,.047,21)
 })
 lettering.set(compound,map)
 return map
}

export function makeRunningGear(model,base){
 const {root,data:d}=model
 const printMat=basic(0xffffff,{transparent:true,opacity:.83,depthWrite:false,side:T.DoubleSide})
 const printRing=new T.PlaneGeometry(1,1)
 const tires=new Map()
 const wheels=[]
 for(let i=0;i<4;i++){
   const pivot=new T.Group(),spin=new T.Group(),wheel=base.clone(),s=i%2?1:-1
   root.add(pivot);pivot.add(spin);spin.add(wheel)
   const brake=wheel.getObjectByName('Brake'),spring=wheel.getObjectByName('Coilover')
   if(brake)pivot.add(brake)
   if(spring)root.add(spring)
   const tire=wheel.getObjectByName('Tire')
   if(tire){
     for(const [j,m] of tire.children.entries()){
       const key=(i>>1)+'_'+j
       if(!tires.has(key))tires.set(key,{geom:m.geometry.clone(),original:m.geometry.getAttribute('position').array,axle:i<2?'F':'R'})
       m.geometry=tires.get(key).geom
     }
   }
   const print=mesh(wheel,printRing,printMat,.1166,0,0,false)
   print.rotation.y=s*PI*.5;print.receiveShadow=false
   wheels.push({pivot,spin,wheel,brake,spring,print})
 }
 model.wheels=wheels
 model.configureGear=(b)=>{
   const fit=model.fit=fitment(model.spec,b)
   if(b.letters){
     printMat.color.set(b.letters===1?0xffffff:0xfcb527)
     printMat.map=shoulder(b.tire);printMat.needsUpdate=true
   }
   for(const piece of tires.values()){
     const {geom,original,axle}=piece
     const offset=fit[axle].radius-d.radius
     if(offset===piece.offset)continue
     piece.offset=offset
     const pos=geom.getAttribute('position')
     for(let j=0;j<pos.count;j++){
       const y=original[j*3+1],z=original[j*3+2],rad=Math.hypot(y,z)
       const scale=1+offset*clamp((rad-d.bead)/(d.radius-d.bead))/rad
       pos.setY(j,y*scale);pos.setZ(j,z*scale)
     }
     pos.needsUpdate=true;geom.computeBoundingSphere()
   }
   wheels.forEach(({wheel,brake,spring,print},i)=>{
     const a=i<2?'F':'R',s=i%2?1:-1,scale=s*b['width'+a]/225,type=b['rim'+a]
     wheel.scale.x=scale
     if(brake)brake.scale.x=scale
     if(spring)spring.scale.x=scale
     if(!d.bead)wheel.scale.y=wheel.scale.z=fit[a].radius/d.radius
     for(let g of wheel.children)if(g.name.startsWith('Spokes'))g.visible=g.name==='Spokes '+styles[type]
     print.visible=!!b.letters&&d.lod!==2
     print.scale.setScalar((fit[a].radius+d.bead)*1.154||d.radius*2)
   })
 }
 model.moveGear=v=>{
   const {fit,b,spec:c,shell}=model
   const front=fit.F.height,back=fit.R.height
   shell.position.y=(front+back)*.0005+(v?.heave||0)
   shell.rotation.x=(v?.pitch||0)+(front-back)*.001/c.wheelbase
   shell.rotation.z=v?.roll||0
   wheels.forEach(({pivot,spin,spring},i)=>{
     const f=i<2,s=i%2?1:-1,w=v?.wheels[i],k=f?'F':'R',p=fit[k]
     const x=((f?c.frontTrack:c.rearTrack)*.5+p.offset*.001)*s
     pivot.position.set(x,p.center,f?-d.ax:d.ax)
     pivot.rotation.order='YXZ'
     pivot.rotation.y=w?-w.steer:f?.17:0
     pivot.rotation.z=-b['camber'+k]*s*RAD
     spin.rotation.x=w?-w.rotation:0
     if(spring){
       spring.position.copy(pivot.position)
       spring.scale.y=clamp(1+(p.height*.001-(w?.travel||0))/.336,.64,1.37)
     }
   })
 }
 model.disposeGear=()=>{
    for(const {geom} of tires.values())geom.dispose()
    printMat.dispose();printRing.dispose()
 }
}

