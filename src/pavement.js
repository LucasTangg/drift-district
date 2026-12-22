import {T,group,vec,mesh,std,basic,texture,boxes,box,plane} from './graphics.js'
import {texture as sample,uniform,uv,vec2,vec3,screenUV,reflector,float,mix,smoothstep} from '../vendor/three.tsl.js'
import {surface} from './workshop.js'
import {roads,pass} from './courses.js'
import {PI,TAU,sin,cos,rng,clamp,lerp,smooth,abs,max,min,hypot} from './math.js'

export function roadbed(path,t1,t2,y1,y2,material,parent,{start=0,end=Infinity,step=1,period=32,overscan=0}={}){
 const pos=[],uvs=[],idx=[]
 let k=0
 for(let i=0;i<path.points.length;i+=step){
    const p=path.points[i]
    if(p.s<start||p.s>end)continue
    const {x,y,z,nx,nz}=p
    pos.push(x+nx*t1,y+y1,z+nz*t1,x+nx*t2,y+y2,z+nz*t2)
    uvs.push(0,p.s/period,1,p.s/period)
    if(k>=2)idx.push(k-2,k-1,k,k,k-1,k+1)
    k+=2
 }
 if(!idx.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(idx);g.computeVertexNormals()
 return mesh(parent,g,material,0,0,0,false)
}
function markings(){
 const map=texture(1024,2048,(c,w,h)=>{
  const random=rng(295)
  for(let x of [21,w-29]){
   c.fillStyle='#e1dfce';c.fillRect(x,0,8,h)
   for(let k=0;k<8;k++){
     c.fillStyle='#c7bd9c';c.fillRect(x<100?4:w-13,k*256,9,38)
   }
  }
  c.fillStyle='#eab350'
  c.fillRect(503,0,6,h)
  for(let j=0;j<4;j++)c.fillRect(517,j*512,6,253)
  for(let j=0;j<19000;j++)c.clearRect(random()*w,random()*h,random()*4,random()*6)
 })
 map.wrapT=T.RepeatWrapping;return map
}
function streaks(){
 const map=texture(512,1024,(c,w,h)=>{
   const r=rng(89);c.fillStyle='white';c.fillRect(0,0,w,h)
   for(let x of [0,92,165,217,298,357,424,512]){
    let g=c.createLinearGradient(x-38,0,x+38,0)
    g.addColorStop(0,'#09091200');g.addColorStop(.47,x===0||x===512?'#050611b3':'#05061134');g.addColorStop(1,'#09091200')
    c.fillStyle=g;c.fillRect(x-38,0,76,h)
    for(let i=0;i<114;i++){
     c.fillStyle=r()<.78?'#0d0d120a':'#ffffff14'
     c.fillRect(x-19+r()*39,-14+r()*h,.45+r()*1.14,r()*382)
    }
   }
   for(let i=0;i<24;i++){
     c.strokeStyle='#14141845';c.lineWidth=r()+.3
     let x=r()*w,y=r()*h
     c.beginPath();c.moveTo(x,y)
     for(let j=0;j<38;j++){x+=r()*3.9-1.95;y+=r()*6;c.lineTo(x,y)}
     c.stroke()
   }
 })
 map.wrapT=T.RepeatWrapping;return map
}
export class Paving{
 constructor(scene){
   const base=surface('asphalt'),patina=streaks(),paint=markings()
   this.night=uniform(0);this.wet=uniform(0)
   const tex=sample(base,uv().mul(vec2(3.2,6.4)))
   const road=sample(patina)
   const mark=sample(paint)
   const glow=this.night,wet=this.wet
   const color=tex.rgb.mul(road.rgb).mul(mix(vec3(.49,.518,.586),vec3(.192,.248,.321),wet))
   const lane=mix(color,mark.rgb.mul(.82),mark.a)
   // Staggered pools follow the physical 32 m street light spacing.
   const side=uv().x.sub(.124).sub(uv().y.floor().mod(2).mul(.752))
   const dist=vec2(side.mul(1.15),uv().y.fract().sub(.5).mul(1.45)).length()
   const spot=float(1).sub(smoothstep(0,.67,dist)).pow(1.75)
   const light=spot.mul(glow).mul(road.r).mul(vec3(.39,.239,.107)).mul(tex.r.mul(2.8).add(.21))
   const streak=side.abs().mul(1.91).add(uv().y.fract().sub(.5).abs().mul(.79)).add(tex.r.mul(.073))
   const reflected=vec3(.59,.36,.175).mul(float(1).sub(smoothstep(0,.68,streak)).pow(4)).mul(glow).mul(wet)
   const lit=light.add(reflected).add(mark.a.mul(glow).mul(mark.rgb).mul(.219))
   const roadMat=(mirror=false)=>{
     const m=new T.MeshStandardNodeMaterial()
     m.side=T.DoubleSide
     m.roughnessNode=float(.881).sub(wet.mul(.463)).sub(tex.r.mul(.096))
     m.metalnessNode=wet.mul(.221)
     m.colorNode=lane
     m.emissiveNode=lit
     if(mirror){
       const node=reflector({resolutionScale:.39,generateMipmaps:true,bounces:false})
       node.target.rotation.x=-PI/2;node.target.position.y=.054;scene.add(node.target)
       node.uvNode=screenUV.flipX().add(vec2(tex.r.sub(.18).mul(.027),tex.g.sub(.18).mul(.089)))
       m.emissiveNode=lit.add(node.rgb.mul(wet.mul(.379)).mul(road.r))
     }
     return m
   }
   this.flat=roadMat();this.rain=roadMat(true)
   this.asphalt=[];this.labels=[]
   this.rails=std(0x707780,.59,.52,{side:T.DoubleSide})
   const barrier=std(0x787976,.85,.06,{map:surface('concrete',1,9),side:T.DoubleSide})
   const earth=std(0x44413d,.9,.03,{side:T.DoubleSide})
   const lines=std(0xcfcfc9,.72,.08)
   this.paint=lines
   const posts=[],flash=[],stripe=[],legs=[],guard=[],heads=[],yellow=[],clip=[]
   const tiles=group(scene)
   const pads=[]
   this.lamps=basic(0xffd78e);this.reflectors=basic(0xff412c)
   this.posts=[]
   this.clipMarks=[]
   roads.forEach((path,i)=>{
     const width=path.half,level=path.level
     if(!path.opt.open&&!path.opt.race){
       const strip=roadbed(path,-width,width,level,level,this.flat,tiles)
       if(!path.opt.mountain&&!path.opt.raised)this.asphalt.push(strip)
     }
     if(path.opt.mountain||path.opt.raised){
       for(let side of [-1,1]){
         roadbed(path,side*(width-.012),side*(width+.87),level+.04,level+.04,this.rails,tiles)
         roadbed(path,side*(width+.86),side*(width+.91),level+.04,level-(path.opt.mountain?3:.89),earth,tiles)
       }
     }
     if(path.opt.rails){
      for(let side of [-1,1]){
       const x=side*(width+.176),opts={start:path.opt.mountain?32:7,end:path.length-(path.opt.mountain?36:7)}
       roadbed(path,x,x,.32,.62,this.rails,tiles,opts)
       roadbed(path,x,x-side*.066,.615,.659,this.rails,tiles,opts)
       for(let s=opts.start;s<opts.end;s+=4.1){
        const p=path.sample(s,x)
        posts.push([p.x,p.y+.373,p.z,.123,.748,.15,-p.yaw])
        if((Math.floor(s/4.1)%3)===1){
          const q=path.sample(s,x-side*.101)
          flash.push([q.x,q.y+.609,q.z,.109,.093,.187,-q.yaw])
        }
       }
      }
     }
     if(!path.opt.open&&!path.opt.race){
       for(let s=16;s<path.length-10;s+=32){
         const side=(Math.floor(s/32)%2)*2-1
         const p=path.sample(s,side*(width+.61)),q=path.sample(s,side*(width-1.86))
         if(path.opt.tunnel&&s>path.opt.tunnel[0]-6&&s<path.opt.tunnel[1]+6)continue
         const crossing=roads.some(other=>other!==path&&other.nearest(p.x,p.z).dist<other.half+1)
         if(crossing)continue
         const height=path.opt.mountain?6.51:8.251
         posts.push([p.x,p.y+height*.5,p.z,.123,height,.123,-p.yaw])
         posts.push([p.x,p.y+.54,p.z,.234,1.08,.224,-p.yaw])
         posts.push([(p.x+q.x)*.5,p.y+height,(p.z+q.z)*.5,2.65,.126,.11,-p.yaw,0,-.068*side])
         legs.push([q.x,q.y+height+.064,q.z,1.214,.21,.44,-q.yaw])
         heads.push([q.x,q.y+height-.057,q.z,1.172,.042,.419,-q.yaw])
         this.posts.push({x:q.x,y:q.y+height-.131,z:q.z})
       }
     }
     if(!path.opt.link&&!path.opt.pad){
       for(let c of path.clips){
         clip.push([c.x,c.y+.376,c.z,.239,.67,.209,-c.yaw])
         stripe.push([c.x,c.y+.481,c.z,.245,.132,.218,-c.yaw])
         this.clipMarks.push(c)
       }
     }
     if(path.opt.tunnel){
       const [start,end]=path.opt.tunnel,opts={start:start-2.1,end:end+2.1}
       const bank=std(0x505442,.951,.023,{side:T.DoubleSide,map:surface('granite',4,4)})
       roadbed(path,-width-4,width+4,9.71,9.71,bank,tiles,{start:start+2,end:end-2})
       roadbed(path,-width-1,width+1,6.989,6.989,barrier,tiles,opts)
       for(let side of [-1,1]){
         const x=side*(width+.92)
         roadbed(path,side*(width+3),side*(width+12),9.673,-2,bank,tiles,{start:start+.8,end:end-1})
         roadbed(path,x,x,-.03,7.6,barrier,tiles,opts)
         roadbed(path,x-side*.063,x-side*.063,.949,1.34,std(0xc0792b,.65,.28,{side:T.DoubleSide}),tiles,opts)
         for(let s=start;s<end;s+=8){
            const p=path.sample(s,x*.79)
            heads.push([p.x,p.y+6.456,p.z,.35,.18,4.491,-p.yaw])
            this.posts.push({x:p.x,y:p.y+5.88,z:p.z,tunnel:true})
            posts.push([p.x,p.y+6.727,p.z,.52,.454,4.648,-p.yaw])
         }
       }
       for(let s of [start,end]){
         const p=path.sample(s)
         guard.push([p.x,p.y+8.571,p.z,29,4.587,4.23,-p.yaw])
         for(let side of [-1,1]){
            const q=path.sample(s,side*(width+3.43))
            guard.push([q.x,q.y+3.254,q.z,5.183,7.525,4.23,-q.yaw])
         }
       }
     }
   })
   boxes(tiles,this.rails,posts,false);boxes(tiles,std(0x363942,.418,.72),legs,false)
   boxes(tiles,this.reflectors,flash,false);boxes(tiles,this.lamps,heads,false)
   boxes(tiles,std(0xf14e24),clip,false);boxes(tiles,lines,stripe,false)
   boxes(tiles,std(0x747476),guard,true)
   this.positions=[]
   // Near-field pools light the car as it passes individual lamps.
   for(let i=0;i<3;i++){
     const lamp=new T.PointLight(i?0xffd49a:0xffddb2,0,18,1.9)
     scene.add(lamp);this.positions.push(lamp)
   }
 }
 show(v,sky,quality){
   this.night.value=sky.lampPower
   this.wet.value=v.wet
   this.lamps.color.setRGB(.58+5*sky.lampPower,.51+3.48*sky.lampPower,.32+1.73*sky.lampPower)
   this.reflectors.color.setRGB(.65+sky.lampPower,.151,.029)
   let useMirror=v.wet>.4&&quality>0&&v.height<5&&v.height> -1
   if(useMirror!==this.reflecting){
     this.reflecting=useMirror
     for(const m of this.asphalt)m.material=useMirror?this.rain:this.flat
   }
   const closest=[]
   for(let p of this.posts){
     const d=(v.x-p.x)**2+(v.z-p.z)**2
     if(Math.abs(v.height-p.y)>12||(v.height< -3.2)!==!!p.basement)continue
     if(d<624)closest.push({p,d})
   }
   closest.sort((a,b)=>a.d-b.d)
   for(let i=0;i<this.positions.length;i++){
     const q=closest[i],lamp=this.positions[i]
     lamp.intensity=q?(q.p.tunnel?159:sky.lampPower*117)*(1-smooth(230,619,q.d)):0
     lamp.color.set(q?.p.tunnel?0xffddaa:0xffd49a)
     if(q)lamp.position.copy(q.p)
   }
 }
}
