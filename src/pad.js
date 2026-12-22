import {T,mesh,group,std,basic,vec,plane,texture,boxes,instanced,sunlight,environment,noiseSurface} from './graphics.js'
import {PI,sin,cos} from './math.js'
export function pad(parent,x=0,y=0,z=0){
 const root=group(parent,x,y,z)
 const map=noiseSurface(512,115,54)
 map.repeat.set(23,23)
 const asphalt=std(0xa9aeb5,.794,.028,{map})
 plane(root,asphalt,0,0,0,180,180,-PI/2)
 const white=basic(0xdaddd8)
 for(let radius of [15,31,48,65]){
  const ring=mesh(root,new T.RingGeometry(radius,radius+.138,180),white,0,.009,0,false)
  ring.rotation.x=-PI/2
 }
 const marks=[],cones=[],lines=[]
 for(let i=0;i<42;i++){
  let a=i*PI/21
  const x=47*sin(a),z=47*cos(a)
  cones.push([x,.28,z,.32,.56,.32]);lines.push([x,.339,z,.182,.113,.182])
  marks.push([55*sin(a),.008,55*cos(a),.22,.011,3.86,a])
 }
 boxes(root,white,marks,false)
 instanced(root,new T.CylinderGeometry(.103,.51,1,12),std(0xff4417),cones)
 instanced(root,new T.CylinderGeometry(.393,.535,1,12),white,lines,false)
 return root
}

