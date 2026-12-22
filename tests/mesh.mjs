import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {cars} from '../src/roster.js'

export function model(id,lod=0){
 const b=gunzipSync(readFileSync(new URL('../public/cars/'+id+'.'+lod+'.ddm',import.meta.url)))
 const len=b.readUInt32LE(0)
 const data=JSON.parse(b.subarray(4,4+len))
 const groups=data.parts.map(([name,material,pivot,n,ni,offset])=>{
   let start=4+len+offset
   const verts=Array.from({length:n},(_,i)=>pivot.map((x,k)=>x+b.readInt16LE(start+i*12+k*2)/1e4))
   const tri=new Uint16Array(b.buffer,b.byteOffset+start+12*n,ni)
   return {name,material,pivot,verts,tri}
 })
 return {...data,groups}
}
function projection(groups){
 const bins=new Map(),key=(x,z)=>Math.floor(x*15)+Math.floor(z*15)*512
 for(const {verts,tri} of groups)for(let i=0;i<tri.length;i+=3){
    const a=verts[tri[i]],b=verts[tri[i+1]],c=verts[tri[i+2]]
    const area=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2])
    if(Math.abs(area)<1e-8)continue
    const cell={a,b,c,area}
    for(let x=Math.floor(Math.min(a[0],b[0],c[0])*15);x<=Math.floor(Math.max(a[0],b[0],c[0])*15);x++){
       for(let z=Math.floor(Math.min(a[2],b[2],c[2])*15);z<=Math.floor(Math.max(a[2],b[2],c[2])*15);z++){
          const k=x+512*z
          if(!bins.has(k))bins.set(k,[])
          bins.get(k).push(cell)
       }
    }
 }
 return (x,z)=>{
   let h=Infinity
   for(const {a,b,c,area} of bins.get(key(x,z))||[]){
     const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/area
     const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/area
     if(u>=0&&v>=0&&u+v<=1)h=Math.min(h,u*a[1]+v*b[1]+(1-u-v)*c[1])
   }
   return h
 }
}
export function clearance(data){
 const hood=projection(data.groups.filter(g=>g.name==='Hood'&&['paint','interior'].includes(g.material)))
 const result={}
 for(let {name,verts} of data.groups)if(/^(Engine |Shock brace|Powertrain|Air box|Turbo|Plumbing|Intake|Cooler)/.test(name))for(let [x,y,z] of verts){
    if(y<.42)continue
    const gap=hood(x,z)-y
    const mm=Math.round(gap*1e4)/10
    if(!(name in result)||result[name]>mm)result[name]=mm
 }
 return result
}
if(process.argv[1]?.endsWith('/mesh.mjs')){
 for(const c of cars){
   const d=model(c.id)
   if(!d.motorZ)continue
   const gaps=clearance(d)
   console.log(c.id,Math.min(...Object.values(gaps)),Object.entries(gaps).filter(([n,g])=>g<6).map(([n,g])=>n+' '+g).join(', '))
 }
}
