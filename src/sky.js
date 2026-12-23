import {T,mesh,std,basic,sunlight,vec,texture,environment} from './graphics.js'
import {positionLocal,float,vec3,vec2,uniform,mix,smoothstep,texture as tex,uv} from '../vendor/three.tsl.js'
import {PI,TAU,clamp,lerp,rng,cos,sin,abs,max,smooth} from './math.js'
function clouds(){
  const map=texture(1024,512,(c,w,h)=>{
    const r=rng(145),d=c.createImageData(w,h)
    const heights=new Float32Array(w*h)
    for(let k=0;k<8;k++){
       let n=4<<k,m=n>>1
       const v=Float32Array.from({length:n*m},()=>r()-.5)
       const scale=1.44*.557**k
       for(let y=0;y<h;y++){
         const u=y*m/h,j=u|0,t=smooth(0,1,u-j)
         for(let x=0;x<w;x++){
            const a=x*n/w,i=a|0,b=smooth(0,1,a-i)
            const k=(j+1)%m,l=(i+1)%n
            heights[x+y*w]+=scale*lerp(lerp(v[i+j*n],v[l+j*n],b),lerp(v[i+k*n],v[l+k*n],b),t)
         }
       }
    }
    for(let k=0;k<w*h;k++){
       const x=k%w,y=Math.floor(k/w)
       const shade=heights[k]
       d.data[4*k]=255*clamp(.45+shade*.9)
       d.data[4*k+1]=255*clamp(.45+(shade-heights[(k+5*w+4)%(w*h)])*2.91)
       d.data[4*k+2]=r()>.996?255:0;d.data[4*k+3]=255
    }
    c.putImageData(d,0,0)
  },false)
  map.wrapS=map.wrapT=T.RepeatWrapping;return map
}
const col=x=>new T.Color(x)
export class Atmosphere{
 constructor(scene){
   this.scene=scene
   this.time=0
   this.light=sunlight(scene,12,32,-18,2.64,0xffe0b2,44)
   this.light.shadow.normalBias=.045
   this.hemi=new T.HemisphereLight(0xd7e4ff,0xb7a89b,1.12);scene.add(this.hemi)
   this.env=scene.environment=environment(false,.27)
   scene.fog=new T.FogExp2(0xefc7a3,.0022)
   this.zenith=uniform(col(0x2754a0))
   this.horizon=uniform(col(0xfaa17c))
   this.glow=uniform(col(0xffb370))
   this.cloudColor=uniform(col(0x8e6d80))
   this.night=uniform(0);this.cloudy=uniform(0)
   this.direction=uniform(vec(0,.03,-.99))
   this.wind=uniform(0)
   const dir=positionLocal.normalize(),alt=dir.y.max(.001)
   const fade=smoothstep(0,.61,alt.pow(.71))
   const sky=mix(this.horizon,this.zenith,fade)
   const proximity=dir.dot(this.direction).max(0)
   const sunDisk=smoothstep(.999645,.999746,proximity)
   const cloudMap=clouds()
   const skyUv=dir.xz.div(alt.add(.034)).mul(vec2(.087,.131)).add(vec2(this.wind,.315))
   const cloud=tex(cloudMap,skyUv)
   const density=smoothstep(.36,.81,cloud.r.add(this.cloudy.mul(.42))).mul(smoothstep(.006,.136,alt))
   const glare=this.glow.mul(proximity.pow(9).mul(.71).add(proximity.pow(202).mul(1.75)).add(sunDisk.mul(18)))
   const glow=glare.mul(float(1).sub(this.cloudy.mul(.947)))
   const skyLayer=sky.add(glow).add(tex(cloudMap,uv()).b.pow(9).mul(this.night).mul(.65))
   const rim=proximity.pow(5).mul(this.glow).mul(cloud.g).mul(.67)
   const dense=this.cloudColor.mul(cloud.g.add(.76)).add(rim)
   const skyMat=new T.MeshBasicNodeMaterial({side:T.BackSide,fog:false,depthWrite:false})
   skyMat.colorNode=mix(skyLayer,dense,density.mul(.82))
   this.sky=mesh(scene,new T.SphereGeometry(1320,56,32),skyMat,0,0,0,false)
   this.sky.frustumCulled=false;this.sky.renderOrder=-10;this.sky.receiveShadow=false
   // Distant mountains are layered silhouettes with a ragged ridgeline.
   this.ridges=[]
   const random=rng(789)
   for(let layer=0;layer<3;layer++){
     const g=new T.BufferGeometry(),pos=[],idx=[]
     for(let i=0;i<=1330;i++){
       const a=TAU*i/1330,r=835+layer*121
       const height=88+layer*38+sin(a*5+layer)*53+cos(11*a)*29+sin(a*19+layer)*17+cos(a*63+layer)*6+sin(a*153)*3+random()*4.1
       const y=height*(.23+.77*smooth(-.53,.61,cos(a+.43)))+layer*12
       pos.push(r*sin(a),-162,-r*cos(a),r*sin(a),y,-r*cos(a))
       const k=i*2
       if(i)idx.push(k-2,k-1,k,k,k-1,k+1)
     }
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
     const m=mesh(scene,g,basic(0x676c83,{side:T.DoubleSide,fog:false}),0,0,0,false)
     m.receiveShadow=false;this.ridges.push(m)
   }
 }
 update(v,dt,weather){
   const h=v.hour??18.5
   const sun=sin((h-6)/24*TAU)
   const twilight=1-smooth(.015,.46,abs(sun))
   const night=1-smooth(-.322,.046,sun)
   const covered=clamp(smooth(-2.6,-4.87,v.height||0)+(v.tunnel?1:0))
   const cloudy=weather==='Rain'?.94:weather==='Fog'?.715:0
   const day=1-night
   this.time+=dt;this.wind.value=this.time*.0011
   this.night.value=night;this.cloudy.value=cloudy
   const set=(dst,a,b,c)=>{
     dst.set(a).lerp(col(b),twilight).lerp(col(c),night)
   }
   set(this.zenith.value,0x2261ac,0x27366f,0x061029)
   set(this.horizon.value,0xdcecff,0xff9979,0x334277)
   set(this.glow.value,0xfff5da,0xffb166,0x879df5)
   set(this.cloudColor.value,0xe4eef5,0x795787,0x1a2750)
   this.zenith.value.lerp(col(0x354455),cloudy*.79).multiplyScalar(1-night*cloudy*.8)
   this.horizon.value.lerp(col(0x9eb0c5),cloudy*.89).multiplyScalar(1-night*cloudy*.77)
   this.cloudColor.value.lerp(col(0x555e72),cloudy*.8).multiplyScalar(1-night*cloudy*.83)
   const dx=cos((h-18)*PI/12),dy=max(.056,sun*.95)+night*.37
   const direction=this.direction.value.set(.235*dx-.18*sin(h*.41),dy,-dx).normalize()
   const fog=this.scene.fog
   fog.color.copy(this.horizon.value).lerp(this.zenith.value,.265)
   fog.density=weather==='Fog'?.0098:weather==='Rain'?.0041:.0022+night*.00023
   for(let i=0;i<this.ridges.length;i++){
     const m=this.ridges[i]
     m.position.set(v.x*.91,0,v.z*.91)
     m.material.color.copy(fog.color).lerp(this.zenith.value,.64-i*.204).multiplyScalar(.731+i*.119).lerp(fog.color,cloudy*.74)
   }
   fog.color.lerp(this.ridges[0].material.color,.846*(1-cloudy*.66))
   this.sky.position.set(v.x,v.height||0,v.z)
   this.scene.environmentIntensity=(.71-.412*night)*(1-.319*cloudy)
   this.light.target.position.set(v.x,v.height||0,v.z)
   this.light.position.copy(this.light.target.position).addScaledVector(direction,68)
   this.light.position.y=max(this.light.position.y,(v.height||0)+19.4)
   this.light.color.set(0xfff3dd).lerp(col(0xffae74),twilight).lerp(col(0x88abff),night)
   this.light.intensity=(.67+day*2.74)*(1-.945*cloudy)*(1-.988*covered)
   this.hemi.color.set(0xd9e9ff).lerp(col(0xffd8e2),twilight*.52).lerp(col(0x8eaeff),night*.926)
   this.hemi.groundColor.set(0xa4a6b0).lerp(col(0x38406a),night)
   this.hemi.intensity=1.12-.46*night
   this.lampPower=clamp(.04+night*.91+twilight*.69+cloudy*.618+covered)
   this.exposure=.965+.107*twilight+.186*night
 }
}
