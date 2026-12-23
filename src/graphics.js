import * as T from '../vendor/three.webgpu.js'
import {PI,sin,cos,clamp,rng} from './math.js'
export {T}
export const vec=(x,y,z)=>new T.Vector3(x,y,z)
export const std=(color,roughness=.6,metalness=.04,other={})=>new T.MeshStandardMaterial({color,metalness,roughness,...other})
export const basic=(color,other={})=>new T.MeshBasicMaterial({color,...other})
export const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g}
export function mesh(parent,geo,mat,x=0,y=0,z=0,shadow=true){
 const obj=new T.Mesh(geo,mat)
 obj.position.set(x,y,z)
 obj.castShadow=shadow;obj.receiveShadow=true
 parent?.add(obj);return obj
}
const cube=new T.BoxGeometry()
export function box(parent,mat,x,y,z,w,h,d,shadow=true){
 const obj=mesh(parent,cube,mat,x,y,z,shadow);obj.scale.set(w,h,d);return obj
}
export function plane(parent,mat,x,y,z,w,h,rx=0,ry=0){
 const m=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z,false);m.rotation.set(rx,ry,0,'YXZ');return m
}
export function texture(w,h,paint,srgb=true){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 paint(canvas.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(canvas)
 if(srgb)tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=8
 return tex
}
export function blot(){
 return texture(128,128,(c,w)=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   for(const [k,a] of [[0,1],[.44,.85],[.71,.38],[1,0]])g.addColorStop(k,'rgba(255,255,255,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,w,w)
 })
}
export function environment(studio=false,night=.1){
 // HDR radiance map with light banks, reflected skyline and horizon.
 const width=512,height=256,buf=new Uint16Array(width*height*4)
 const random=rng(129)
 const buildings=Array.from({length:80},()=>random()*.14)
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const a=i/width,h=(.5-j/height)*PI
  let light=h>0?.29+.44*cos(h):.092
  let rgb=[1,1.12,1.26]
  if(studio){
   light=h>0?.12+.154*cos(h*5):.068
   if(h>-.06&&h<.31&&((a>.04&&a<.41)||(a>.67&&a<.975))&&i%33>2){
     light=1.52
     if(a<.19){light=3.85;rgb=[1.22,.92,.66]}
   }
   if(h>0&&h<.76&&a>.45&&a<.59){light=2.3;rgb=[.78,.93,1.2]}
   if(h>.07&&h<.105)light=2.3
   if(h>.316&&h<.35&&i%112<95)light=4
   const d=Math.tan(h)*.64
   let x=sin(a*2*PI)/d,z=cos(a*2*PI)/d
   if(h>.32&&((Math.abs(x)>1.17&&Math.abs(x)<1.34&&Math.abs(z)<2.5)||(Math.abs(z)>1.42&&Math.abs(z)<1.55&&Math.abs(x)<1.1)))light=10.4
   if(h>.48&&Math.abs(x)<.52&&Math.abs(z)<1.28)light=2.15
  }else{
   if(h<buildings[Math.floor(a*80)])light=h<0?.11:.18
   light*=1-night*.85
   if(h>.24&&h<.328&&a>.69&&a<.706){light=7;rgb=[1,.77,.5]}
   if(h>.062&&h<.114&&i%34<3)light=1.84
  }
  const k=(j*width+i)*4
  for(let l=0;l<3;l++)buf[k+l]=T.DataUtils.toHalfFloat(clamp(light*rgb[l],.014,24))
  buf[k+3]=T.DataUtils.toHalfFloat(1)
 }
 const map=new T.DataTexture(buf,width,height,T.RGBAFormat,T.HalfFloatType)
 map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true;return map
}
export async function makeRenderer(canvas){
 const renderer=new T.WebGPURenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',forceWebGL:new URLSearchParams(location.search).has('gl')})
 await renderer.init()
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 return renderer
}
export function sunlight(scene,x=5,y=9,z=4,intensity=3,color=0xfff2e3,span=18){
 const sun=new T.DirectionalLight(color,intensity)
 sun.position.set(x,y,z);sun.castShadow=true
 const shadow=sun.shadow
 Object.assign(shadow.camera,{top:span,right:span,bottom:-span,left:-span,near:.1,far:160})
 shadow.mapSize.set(2048,2048);shadow.normalBias=.018;shadow.bias=-.00035;shadow.radius=2
 shadow.camera.updateProjectionMatrix()
 scene.add(sun,sun.target)
 return sun
}
export function noiseSurface(size=512,tone=106,range=48){
 const map=texture(size,size,(c,w)=>{
   const im=c.createImageData(w,w),a=im.data,r=rng(543)
   for(let i=0;i<a.length;i+=4){
     const v=tone+(r()+r()-1)*range
     a[i]=a[i+1]=a[i+2]=v;a[i+3]=255
   }
   c.putImageData(im,0,0)
   for(let i=0;i<3300;i++){
     c.beginPath();c.fillStyle=r()>.46?'#1112':'#fff1';c.arc(r()*w,r()*w,r()*2,0,PI*2);c.fill()
   }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}
export function instanced(parent,geometry,mat,items,shadow=true){
 if(!items.length)return
 const mat4=new T.Matrix4(),q=new T.Quaternion(),euler=new T.Euler()
 const m=new T.InstancedMesh(geometry,mat,items.length)
 for(let i=0;i<items.length;i++){
   const [x,y,z,w,h,d,ry=0,rx=0,rz=0,color]=items[i]
   q.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
   m.setMatrixAt(i,mat4.compose(vec(x,y,z),q,vec(w,h,d)))
   if(color!==undefined)m.setColorAt(i,new T.Color(color))
 }
 m.receiveShadow=true;m.castShadow=shadow;m.computeBoundingSphere();parent.add(m);return m
}
export const boxes=(parent,mat,items,shadow)=>instanced(parent,cube,mat,items,shadow)

