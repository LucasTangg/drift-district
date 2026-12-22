import {vec,T} from './graphics.js'
import {clamp,lerp,wrap,damp,PI,cos,sin,abs} from './math.js'
export const viewNames=['Chase','Cockpit','Hood','Bumper','Trackside','Free','Orbit']
export class Rig{
 constructor(camera){
   this.cam=camera
   this.heading=0;this.cut=true;this.elevation=0;this.time=0;this.anchor=null
   this.freeYaw=0;this.freePitch=0;this.freeKeys=new Set()
 }
 set(i){
   this.index=i;this.cut=true;this.anchor=null
 }
 drag(dx,dy){
   if(this.index===5){this.freeYaw+=dx*.004;this.freePitch=clamp(this.freePitch-dy*.003,-1.45,1.45)}
   if(this.index===6)this.time+=dx*.018
 }
 update(v,model,dt,{back=false,keys,route,world,partner}={}){
   const cam=this.cam,{x,z,yaw,grade=0,height=0}=v
   const k=this.cut?1:1-Math.exp(-dt*9.75)
   this.time+=dt
   const pos=vec(x,height,z)
   const f=vec(sin(yaw),0,-cos(yaw)),right=vec(cos(yaw),0,sin(yaw))
   const rel=(fw,y,r=0)=>pos.clone().addScaledVector(f,fw).addScaledVector(right,r).add(vec(0,y+fw*grade,0))
   let at,eye,fov=55,bank=0
   const index=back?0:this.index
   const aspect=cam.aspect,wide=aspect<1?15:0
   cam.clearViewOffset()
   if(index===0){
     const q=yaw+v.beta*.645
     this.heading+=wrap(q-this.heading)*k
     this.elevation=lerp(this.elevation,grade,k*.98)
     const a=this.heading+(back?PI:0)
     const dist=7.43+clamp(v.speed/55)*.73+wide*.052
     const bob=sin(v.time*39)*Math.min(.022,v.speed*.00025)
     eye=vec(x-sin(a)*dist,height+2.34+bob-dist*this.elevation*(back?-1:1),z+cos(a)*dist)
     at=vec(x+sin(a)*3.38,height+.774+3.38*this.elevation*(back?-1:1),z-cos(a)*3.38)
     fov=52+clamp(v.speed/52)*11.6+wide;bank=clamp(v.roll*.18,-.02,.02)
   }else if(index===1){
     const driver=model.data.driver||.392
     const seat=Math.min(model.spec.height-.132,model.data.belt+.197)
     eye=rel(-.298,seat+v.heave+driver*v.roll,driver)
     at=rel(16,seat-1.06+v.pitch*13,driver+clamp(v.beta*6,-3.6,3.6))
     bank=v.roll*.86;fov=81+wide
   }else if(index===2){
     eye=rel(model.data.cowl+.074,model.data.belt+.16+v.heave)
     at=rel(22,1.33+v.pitch*10,v.beta*7)
     fov=69+wide;bank=v.roll*.87
   }else if(index===3){
     eye=rel(model.data.front+.199,.419)
     at=rel(20,.795,v.beta*4)
     fov=78+wide
   }else if(index===4){
     if(this.cut||!this.anchor||this.anchor.distanceTo(pos)>37){
       this.anchor=rel(23,1.67,8.3)
       if(route){
         const near=route.nearest(v.x,v.z)
         const p=route.sample(near.s+24)
         this.anchor=vec(p.x+cos(p.yaw)*(route.half+1),p.y+1.935,p.z+sin(p.yaw)*(route.half+1))
       }
     }
     eye=this.anchor.clone()
     at=rel(.17,.68);fov=clamp(513/eye.distanceTo(pos),16,61)+wide
   }else if(index===5){
     if(this.cut){this.eye=rel(-6.1,2.08,-2.01);this.freeYaw=yaw+.23;this.freePitch=-.204}
     const y=this.freeYaw,zp=this.freePitch
     const direction=vec(sin(y)*cos(zp),sin(zp),-cos(y)*cos(zp))
     const axis=(a,b)=>Number(keys?.has(a)||0)-Number(keys?.has(b)||0)
     const step=dt*(keys?.has('ShiftLeft')?32:9)
     this.eye.addScaledVector(direction,step*axis('ArrowUp','ArrowDown'))
     this.eye.addScaledVector(vec(cos(y),0,sin(y)),step*axis('ArrowRight','ArrowLeft'))
     this.eye.y+=step*axis('PageUp','PageDown')
     eye=this.eye;at=eye.clone().add(direction);fov=57+wide
   }else{
     const a=yaw+this.time*.436
     const gap=partner?Math.hypot(partner.x-x,partner.z-z):100
     const pair=clamp((21-gap)/8)
     at=rel(0,.655)
     if(pair){
        at.x+=(partner.x-x)*pair*.48
        at.z+=(partner.z-z)*pair*.48
        at.y+=(partner.height-height)*pair*.48
     }
     const span=gap*pair
     const dist=6.78+span*1.16
     eye=vec(at.x+sin(a)*dist,at.y+.805+.645*sin(this.time*.517)+span*.368,at.z-cos(a)*dist)
     if(partner&&Math.hypot(eye.x-partner.x,eye.z-partner.z)<4.8)eye.y=Math.max(eye.y,partner.height+2.4);fov=32+wide
   }
   if(world&&index!==1){
     const terrain=world.elevation(eye.x,eye.z,height)
     eye.y=Math.max(eye.y,Math.min(height+1.28,terrain)+.165)
     if(height< -3)eye.y=Math.min(-.864,eye.y)
   }
   cam.position.copy(eye);cam.lookAt(at);cam.rotateZ(bank)
   if(index===6||index===4)fov=2*Math.atan(Math.tan((fov-wide)*PI/360)*Math.max(1,1.39/aspect))*180/PI
   cam.fov=fov;cam.updateProjectionMatrix()
   this.cut=false
 }
}
