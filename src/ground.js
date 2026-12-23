import {smooth,lerp,clamp,sin,cos,hypot,abs,max,min} from './math.js'
import {roads,pass,basement,ramp} from './courses.js'
export const portArea=(x,z)=>x>267&&z>167
export const inHills=(x,z)=>x< -139&&z< -75
export const isTunnel=(path,s)=>path.opt.tunnel&&s>path.opt.tunnel[0]&&s<path.opt.tunnel[1]
export const onRamp=(x,z)=>abs(x-144)<7.4&&z>=259&&z<=339
export const parkingFloor=(x,z)=>x>=93&&x<=205&&z>=110&&z<=287
export const underCover=(x,z,y)=>y< -3.1&&parkingFloor(x,z)
export function nearestRoute(x,z,height=0){
 if(onRamp(x,z)&&(height< -1||z>292)){
    const q=ramp.nearest(x,z)
    if(abs(q.y-height)<1.91){q.road=ramp;return q}
 }
 if(underCover(x,z,height)){
    const q=basement.nearest(x,z);q.road=basement;return q
 }
 let best=Infinity,closest
 for(let r of roads){
   if(r.opt.basement||r.opt.ramp)continue
   const q=r.nearest(x,z)
   if(r.opt.raised){
     if(abs(q.y-height)>1.5||q.dist>r.half+1.8)continue
     if(q.y>1.4&&abs(q.y-height)<.61){q.road=r;return q}
   }
   const score=q.dist-r.half+(r.opt.raised?-2:0)
   if(score<best){closest=q;best=score;q.road=r}
 }
 return closest
}
export function mountainHeight(x,z,p){
 const hills=smooth(-139,-325,x)*smooth(-75,-198,z)
 const valley=51+35*sin(.014*x+.32)*cos(z*.017)+15*cos((x-z)*.041)+6*sin(x*.087+z*.096)+1.34*sin(x*.48+z*.26)
 const rise=(valley+max(-z-412,0)*.137)*hills
 // Maintain clearance on both the tangent and normal of the centreline.
 const rock=p.y+max(0,p.dist-11)*(.34+.58*cos(x*.062+z*.048))
 const ridge=lerp(rock,rise,smooth(17,69,p.dist))
 return lerp(p.y-.561,ridge,smooth(11,36,p.dist))-.173
}
export class HitGrid{
 constructor(){this.grid=new Map()}
 add(x,z,w,d,yaw=0,y=-1,top=18){
   const obj={x,z,hw:w/2,hd:d/2,y,top,c:Math.cos(yaw),s:Math.sin(yaw)}
   const reach=Math.hypot(w,d)*.5+3
   for(let u=Math.floor((x-reach)/32);u<=Math.floor((x+reach)/32);u++)for(let v=Math.floor((z-reach)/32);v<=Math.floor((z+reach)/32);v++){
     const k=4096*u+v
     if(!this.grid.has(k))this.grid.set(k,[])
     this.grid.get(k).push(obj)
   }
 }
 query(v,ctx){
   const list=this.grid.get(Math.floor(v.x/32)*4096+Math.floor(v.z/32))
   let force=0
   if(!list)return force
   for(let o of list){
     if(v.height>o.top||v.height+1.24<o.y)continue
     const fw=v.car.length*.28
     for(let f of [-fw,fw]){
       const dx=v.x+Math.sin(v.yaw)*f-o.x,dz=v.z-Math.cos(v.yaw)*f-o.z
       const x=o.c*dx-o.s*dz,z=o.s*dx+o.c*dz
       let a=x-clamp(x,-o.hw,o.hw),b=z-clamp(z,-o.hd,o.hd)
       const dist=hypot(a,b)
       ctx.wall=min(ctx.wall,dist-.94)
       if(dist>=.964)continue
       if(dist<.001){
          if(o.hw-abs(x)<o.hd-abs(z))a=Math.sign(x)||1
          else b=Math.sign(z)||1
       }else{a/=dist;b/=dist}
       force=max(force,v.collide(o.c*a+o.s*b,-o.s*a+o.c*b,.97-dist))
     }
   }
   return force
 }
}


export function where(x,z,y=0){
 if(portArea(x,z))return 'Container port'
 if(inHills(x,z))return 'Akane Pass'
 if(z<0)return x<256?'Higashi':'East works'
 if(x< -340)return z<362?'West circuit':'Airfield'
 return z>327?'Seafront':'Minato Bay'
}

export function roadContact(v,session,route){
 const {x,z,yaw}=v
 const near=nearestRoute(x,z,v.height),{road,s,dist,offset}=near
 const {half,opt}=road
 const tunnel=!!isTunnel(road,s)||underCover(x,z,v.height)
 const mountain=!!opt.mountain
 const on=dist<=half+.52
 const grass=!on&&(inHills(x,z)||x< -383&&z<354)
 const surface=on?'road':grass?'grass':portArea(x,z)?'quay':'concrete'
 const grip=opt.basement?.915:on?1:grass?.61:portArea(x,z)?.89:.943
 let ground=on?near.y+road.level:grass&&mountain?max(-.1,mountainHeight(x,z,near)):-.086
 if(opt.basement)ground=-5.99
 if(opt.ramp||opt.raised)ground=near.y+road.level
 if(portArea(x,z)&&!on)ground=-.054
 if(x>47.5&&x<90.5&&z>200&&z<238)ground=.088
 if(abs(x+272)<84&&abs(z-518)<83)ground=.014
 if(z>=444&&z<=641&&x> -857&&x< -348)ground=.014
 v.tunnel=tunnel
 v.hour=(session.hour+(session.dynamic?v.time/41:0))%24
 v.wet=(session.weather==='Rain'?.96:session.weather==='Wet'?.79:session.weather==='Fog'?.131:0)*(tunnel?.19:1)
 v.height=ground+.008
 v.grade=on?cos(yaw-near.yaw)*near.grade:0
 v.bank=on?sin(near.yaw-yaw)*near.grade:0
 const inRails=(opt.ramp&&z<331&&z>279)||(opt.rails&&s>(mountain?32:7)&&s<road.length-(mountain?36:7)&&dist<half+4.2)
 const reach=v.car.width*.5+abs(sin(near.yaw-yaw))*v.car.length*.244
 let clip=100,clipId=-1
 for(let c of road.clips){
    const dx=c.x-x,dz=c.z-z,d=dx*dx+dz*dz
    if(d<clip*clip){clip=Math.sqrt(d);clipId=road.name+c.s}
 }
 const free=['Free roam','Car meet'].includes(session.mode)
 const line=free||road===route?near:route.nearest(x,z)
 const away=route.opt.pad?hypot(x+272,z-518)>83:line.dist>route.half+1.51||abs(v.height-line.y)>3
 let curvatureY=0
 if(on&&(opt.mountain||opt.raised||opt.ramp)){
    const spread=max(2.8,v.car.wheelbase*1.4)
    curvatureY=(road.sample(s+spread).grade-road.sample(s-spread).grade)/(spread*2)
 }
 return {heading:near.yaw-yaw,curvatureY,area:on&&opt.zone||where(x,z),wall:inRails?half+.17-reach-abs(offset):100,reach,inRails,clip,clipId,near,line,grade:v.grade,bank:v.bank,grip,surface,wet:v.wet,
   half:free?half:route.half,offset:line.offset,tunnel,offCourse:!free&&away}
}

export function roadCollision(v,ctx,grid){
 let hit=0
 if(ctx.inRails){
    const q=ctx.near,nx=cos(q.yaw),nz=sin(q.yaw)
    const dx=(v.x-q.x)*nx+(v.z-q.z)*nz
    const penetration=abs(dx)+ctx.reach-q.road.half-.17
    if(penetration>0)hit=v.collide(-Math.sign(dx)*nx,-Math.sign(dx)*nz,penetration,.127)
 }
 for(let [key,lo,hi] of [['x',-872,787],['z',-762,661]]){
    const dir=v[key]>hi?-1:v[key]<lo?1:0
    if(dir)hit=max(hit,v.collide(key==='x'?dir:0,key==='z'?dir:0,abs(v[key]-clamp(v[key],lo,hi))))
 }
 return max(hit,grid?grid.query(v,ctx):0)
}
