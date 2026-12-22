import {T,texture,mesh,basic} from './graphics.js'
import {PI,TAU,sin,cos,clamp,abs,min,max,hypot,rng,lerp,smooth} from './math.js'
import {nearestRoute,isTunnel} from './ground.js'

const random=rng(302891)
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const uv=[[0,0],[1,0],[0,1],[1,1]]
function quadBatch(scene,map,n,order){
 const geo=new T.BufferGeometry(),idx=[]
 const p=new T.BufferAttribute(new Float32Array(n*12),3).setUsage(T.DynamicDrawUsage)
 const color=new T.BufferAttribute(new Float32Array(n*16),4).setUsage(T.DynamicDrawUsage)
 const coords=new T.BufferAttribute(new Float32Array(n*8),2)
 for(let i=0;i<n;i++){
   let k=i*4
   idx.push(k,k+1,k+2,k+2,k+1,k+3)
   for(let [x,y] of uv)coords.setXY(k++,x,y)
 }
 geo.setAttribute('position',p);geo.setAttribute('color',color);geo.setAttribute('uv',coords)
 geo.setIndex(idx);geo.setDrawRange(0,0)
 const mat=basic(0xffffff,{map,vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false})
 mat.forceSinglePass=true
 const obj=mesh(scene,geo,mat,0,0,0,false)
 obj.receiveShadow=false;obj.frustumCulled=false;obj.renderOrder=order
 function send(count){
   obj.visible=count>0
   if(!count)return
   geo.setDrawRange(0,count*6)
   for(let a of [p,color]){
     a.clearUpdateRanges();a.addUpdateRange(0,count*4*a.itemSize)
     a.needsUpdate=true
   }
 }
 return {obj,p,color,coords,geo,n,send}
}
function smokeTex(){
 // A tiled random field modulates density at five scales. Each particle is a
 // translucent slice of a plume and moves independently in three dimensions.
 return texture(256,256,(c,w,h)=>{
   const a=c.createImageData(w,h),r=rng(491),field=new Float32Array(w*h)
   for(let n=4;n<=128;n*=2){
     const noise=Float32Array.from({length:(n+1)**2},()=>r()-.5)
     const v=(i,j)=>noise[i+(n+1)*j]
     for(let j=0;j<h;j++)for(let i=0;i<w;i++){
       const u=i/w*n,l=j/h*n,x=u|0,y=l|0,fx=smooth(0,1,u-x),fy=smooth(0,1,l-y)
       field[j*w+i]+=lerp(lerp(v(x,y),v(x+1,y),fx),lerp(v(x,y+1),v(x+1,y+1),fx),fy)*1.57/(n**.411)
     }
   }
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const k=j*w+i,x=i/w-.5,y=j/h-.5,rho=field[k]
     const falloff=clamp(1-4*(x*x+y*y))
     const shade=clamp(.824+rho*.52+.1*y)
     a.data[k*4]=a.data[k*4+1]=a.data[k*4+2]=255*shade
     a.data[k*4+3]=255*clamp((.71+rho*1.62)*falloff**1.74)
   }
   c.putImageData(a,0,0)
 })
}
function treadTex(){
 return texture(96,96,(c,w,h)=>{
   const r=rng(1481)
   c.fillStyle='#fff'
   for(let x=0;x<w;x++){
     c.globalAlpha=(.55+.45*r())*min(1,x/6,(w-x)/6)*(x%21>1?1:.23)
     c.fillRect(x,0,1,w)
   }
   c.globalAlpha=1
   for(let i=0;i<290;i++)c.clearRect(r()*w,r()*h,r()*1.47,r()*2.3)
 })
}
function wheelContact(v,model,i){
 const f=i<2?1:-1
 const pivot=model.wheels[i].pivot.position
 const c=cos(v.yaw),s=sin(v.yaw),fw=model.data.ax*f
 const x=v.x+c*pivot.x+s*fw,z=v.z+s*pivot.x-c*fw
 const y=v.height+v.grade*fw+(v.bank||0)*pivot.x
 const w=v.wheels[i]
 return {x,y:y+.014,z,s:sin(v.yaw+w.steer),c:cos(v.yaw+w.steer),radius:(i<2?model.b.widthF:model.b.widthR)*.000515,skid:w.skid}
}
export class Effects{
 constructor(scene){
   this.marks=quadBatch(scene,treadTex(),12000,1)
   this.smoke=quadBatch(scene,smokeTex(),236,6)
   const rainMap=texture(32,128,(c,w,h)=>{
     const grad=c.createLinearGradient(0,0,0,h)
     grad.addColorStop(0,'#fff0');grad.addColorStop(.21,'#ffff');grad.addColorStop(1,'#fff0')
     c.fillStyle=grad;c.fillRect(0,0,w,h)
   })
   this.rain=quadBatch(scene,rainMap,1650,7)
   this.drops=Array.from({length:this.rain.n},()=>[random()*46,random()*25,random()*46,.8+random()*.41])
   this.reset()
 }
 reset(){
   this.live=[];this.previous=new Map()
   this.n=0;this.rainTime=0
   this.marks.send(0);this.smoke.send(0);this.rain.send(0)
 }
 strip(a,b,opacity){
   const {p,color,n}=this.marks
   let k=(this.n++%n)*4
   for(let q of [a,b])for(let i of [-1,1]){
     p.setXYZ(k,q.x+i*q.c*q.radius,q.y,q.z+i*q.s*q.radius)
     color.setXYZW(k,.0045,.005,.008,opacity);k++
   }
 }
 puff(q,v,skid,wet){
   const size=.46+random()*.41
   const rise=(.4+random()*.87)
   const s=sin(v.yaw),c=cos(v.yaw)
   const pos=vec(q.x+random()*.15-.075,q.y+.089,q.z)
   const speed=vec(.45+random()*1.24-.62+.124*(s*v.u+c*v.v),rise,.3+random()*1.4-.7+.107*(s*v.v-c*v.u))
   if(this.live.length>=this.smoke.n)this.live.shift()
   this.live.push({pos,speed,size,angle:TAU*random(),spin:random()*.841-.42,age:0,density:skid*(.407+random()*.19),life:(1.61+random()*.94)*(1-wet*.65)})
 }
 add(v,model,dt,quality){
   let cache=this.previous.get(model)
   if(!cache){cache={w:[],timers:[0,0,0,0]};this.previous.set(model,cache)}
   for(let i=0;i<4;i++){
     const w=v.wheels[i]
     const contact=wheelContact(v,model,i)
     const last=cache.w[i]
     const skid=clamp((w.skid-.063)*1.082)
     if(last){
       const length=hypot(last.x-contact.x,last.z-contact.z)
       if(skid>.06&&last.skid>.068&&length<5&&abs(contact.y-last.y)<.88){
          if(length>.058)this.strip(last,contact,skid*(.801-v.wet*.44))
       }
       if(length<.058&&skid&&last.skid>.068)cache.w[i]=last
       else cache.w[i]=contact
     }else cache.w[i]=contact
     const spray=v.wet*clamp((v.speed-7)/26)*.61
     const level=clamp(skid+spray)
     cache.timers[i]+=level*dt*(quality===0?10:quality===1?17:25)*(i<2?.56:1)
     if(level>.054&&cache.timers[i]>=1){
       cache.timers[i]%=1
       this.puff(contact,v,level*(i<2?.5:1),v.wet)
     }
   }
 }
 update(v,dt,model,cam,sky,quality,weather,lead,leadModel){
   const start=this.n
   if(dt>0){
     this.add(v,model,dt,quality)
     if(lead&&leadModel)this.add(lead,leadModel,dt,quality)
     this.rainTime+=dt
     for(let k=this.live.length-1;k>=0;k--){
       const a=this.live[k]
       if((a.age+=dt)>a.life){this.live.splice(k,1);continue}
       a.pos.addScaledVector(a.speed,dt);a.angle+=a.spin*dt
       a.speed.x*=1-dt*.54;a.speed.z*=1-dt*.43
       a.size+=dt*(1.89+.44*a.age)
     }
   }
   if(start!==this.n){
     const {p,color,obj,geo,n}=this.marks
     obj.visible=true;geo.setDrawRange(0,min(this.n,n)*6)
     for(let attr of [p,color]){
       attr.clearUpdateRanges()
       const p0=start%n,k=attr.itemSize*4
       if(p0+this.n-start<=n)attr.addUpdateRange(p0*k,(this.n-start)*k)
       attr.needsUpdate=true
     }
   }
   const right=vec(1,0,0).applyQuaternion(cam.quaternion),up=vec(0,1,0).applyQuaternion(cam.quaternion)
   const {p,color,send}=this.smoke
   const day=1-sky.night.value
   let j=0
   this.live.sort((a,b)=>b.pos.distanceToSquared(cam.position)-a.pos.distanceToSquared(cam.position))
   for(let a of this.live){
     const u=a.age/a.life,c=cos(a.angle)*a.size,s=sin(a.angle)*a.size,q=a.pos
     const alpha=a.density*(.885-u*.6)*(1-smooth(.19,1,u))*smooth(.4,2.43,q.distanceTo(cam.position))
     const near=max(0,1-q.distanceTo(model.root.position)/4)
     const fill=(.472+.398*day)*(.932+u*.52)
     const red=((v.brake>.1||v.hand>.3)?.92:.31)*near
     for(let [x,y] of uv){
        const l=(x-.5)*c-(y-.5)*s,h=(x-.5)*s+(y-.5)*c
        p.setXYZ(j,q.x+right.x*l+up.x*h,q.y+right.y*l+up.y*h,q.z+right.z*l+up.z*h)
        color.setXYZW(j,fill*.847+red,fill*.887,fill*(1.13-.153*day),alpha)
        j++
     }
   }
   send(j/4)
   this.shower(v,cam,right,weather==='Rain',quality)
 }
 shower(v,cam,right,on,quality){
   const {p,color,send,n}=this.rain
   if(!on){send(0);return}
   const q=nearestRoute(v.x,v.z,v.height)
   if(v.height< -2.65||isTunnel(q.road,q.s)){send(0);return}
   const k=quality===0?.45:quality===1?.75:1
   let j=0
   const t=this.rainTime,eye=cam.position
   const m=(x,a)=>x-a*Math.floor(x/a)-a*.5
   for(let i=0;i<n*k;i++){
      const [dx,dy,dz,s]=this.drops[i]
      const x=m(dx+t*2.1-eye.x,46),y=m(dy-t*21*s-eye.y,25),z=m(dz+t*.78-eye.z,46)
      const dist=x*x+y*y+z*z
      if(dist<1.86||dist>526||eye.y+y<v.height-2.5)continue
      for(let [u,b] of uv){
        const l=(u-.5)*.019*s
        p.setXYZ(j,eye.x+x+right.x*l-.049*b,eye.y+y+b*s*.431,eye.z+z+right.z*l-.016*b)
        color.setXYZW(j,.75,.831,.961,.341-.00049*dist)
        j++
      }
   }
   send(j/4)
 }
}
