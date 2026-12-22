import {vec,T} from './graphics.js'
import {PI,clamp,lerp,wrap,damp,cos,sin} from './math.js'
export class Orbit{
 constructor(cam,canvas,active){
   this.cam=cam;this.canvas=canvas;this.active=active
   this.target=vec(0,.59,0);this.focus=this.target.clone()
   this.azimuth=this.az=.886;this.elevation=this.el=.178
   this.distance=this.d=6.93;this.panning=false;this.rotating=false
   this.offset=0;this.lift=0;this.ox=0;this.oy=0;this.zoom=1
   this.focal=45;this.roll=0;this.auto=false;this.free=false
   this.pointers=new Map()
   canvas.addEventListener('contextmenu',e=>e.preventDefault())
   canvas.addEventListener('pointerdown',e=>{
     if(!active())return
     canvas.setPointerCapture(e.pointerId)
     this.pointers.set(e.pointerId,[e.clientX,e.clientY])
     this.auto=false;this.rotating=true;this.panning=e.button===2||e.shiftKey
     canvas.style.cursor='grabbing'
   })
   const up=e=>{this.pointers.delete(e.pointerId);this.rotating=this.pointers.size>0;canvas.style.cursor=''}
   canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up)
   canvas.addEventListener('pointermove',e=>{
     if(!this.pointers.has(e.pointerId)||!active())return
     const [x,y]=this.pointers.get(e.pointerId),dx=e.clientX-x,dy=e.clientY-y
     this.pointers.set(e.pointerId,[e.clientX,e.clientY])
     if(this.pointers.size>=2){
       let [x2,y2]=[...this.pointers.entries()].find(([id])=>id!==e.pointerId)[1]
       this.d=clamp(this.d*Math.hypot(x-x2,y-y2)/Math.max(1,Math.hypot(e.clientX-x2,e.clientY-y2)),.26,24)
     }else if(this.panning){
       this.target.addScaledVector(vec(1,0,0).applyQuaternion(cam.quaternion),-dx*this.d*.001)
       this.target.y=clamp(this.target.y+dy*this.d*.001,-.12,3.7)
     }else{
       this.az-=dx*.006
       this.el=clamp(this.el+dy*.004,-.26,1.5)
     }
   })
   canvas.addEventListener('wheel',e=>{
     if(!active())return
     e.preventDefault()
     this.d=clamp(this.d*Math.exp(clamp(e.deltaY,-90,90)*.002),.37,this.free?42:10)
   },{passive:false})
 }
 preset(key,model){
   const d=model.data
   const presets={
    Hero:[.886,.178,6.93,0,.587,0],Rear:[2.39,.155,6.939,0,.58,.09],Side:[PI*.5,.095,7.48,0,.595,0],
    Front:[.14,.165,5.8,0,.571,-.34],Wheel:[1.22,.076,1.65,-.736,.359,-d.ax],
    Cabin:[-.06,.024,1.019,.24,.727,-.273],Engine:[.406,.726,2.88,0,.688,-d.ax],Top:[.002,1.488,8.428,0,0,0],
    Door:[1.663,.347,4.16,-.436,.706,.22]
   }
   const r=d.driver
   presets.Cabin=[PI+.222*Math.sign(r),.269,.746,r*.38,d.belt-.019,-.424]
   this.cabin=key==='Cabin'
   let [a,e,z,...t]=presets[key]||presets.Hero
   this.az=a;this.el=e;this.d=z;this.target.set(...t);this.auto=false
 }
 update(dt,snap=false){
   const k=snap?1:1-Math.exp(-dt*(this.rotating?26:8))
   if(this.auto)this.az+=dt*.167
   this.azimuth+=wrap(this.az-this.azimuth)*k;this.elevation=lerp(this.elevation,this.el,k)
   this.distance=lerp(this.distance,this.d,k);this.focus.lerp(this.target,k)
   this.ox=lerp(this.ox,this.offset,k);this.oy=lerp(this.oy,this.lift,k)
   const cam=this.cam,a=this.azimuth,e=this.elevation
   const d=Math.min(this.free?45:8.15,this.distance*this.zoom)
   const h=cos(e)*d
   cam.position.set(-sin(a)*h,sin(e)*d,-cos(a)*h).add(this.focus)
   cam.position.y=Math.max(this.minY||.104,cam.position.y)
   cam.lookAt(this.focus)
   if(this.roll)cam.rotateZ(this.roll)
   cam.fov=this.free?2*Math.atan(12*Math.max(1,1.37/cam.aspect)/this.focal)*180/PI:2*Math.atan(Math.tan(29.1*PI/360)*Math.max(1,(cam.aspect<.9?1.405:1.66)/cam.aspect)*this.distance*this.zoom/d)*180/PI
   if(this.cabin&&!this.free)cam.fov=2*Math.atan(Math.tan(59*PI/360)*Math.max(1,1.39/cam.aspect))*180/PI
   const w=innerWidth,hp=innerHeight
   cam.setViewOffset(w,hp,-this.ox*w,-this.oy*hp,w,hp)
   cam.updateProjectionMatrix()
 }
}
