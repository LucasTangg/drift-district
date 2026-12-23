import {makeRunningGear} from './runningGear.js'
import {instruments} from './cockpit.js'
import {addParts,setParts} from './parts.js'
import {T,mesh,group,std,basic,vec,plane,texture,blot,box} from './graphics.js'
import {clamp,RAD,PI,sin,cos,damp} from './math.js'
const cache=new Map()
async function decode(id,lod){
 const res=await fetch('./cars/'+id+'.'+lod+'.ddm')
 if(!res.ok)throw Error('Mesh not found for '+id)
 const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const size=new Uint32Array(data,0,1)[0]
 const info=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size)))
 const parts=info.parts.map(([name,mat,pivot,n,ni,offset])=>{
   const start=size+4+offset
   const a=new Int16Array(data,start,n*6),pos=new Float32Array(n*3),norm=new Int16Array(n*3),uv=new Float32Array(n*2)
   for(let i=0;i<n;i++){
    for(let j=0;j<3;j++){pos[i*3+j]=a[i*6+j]*.0001;norm[i*3+j]=a[i*6+j+3]}
    const x=pos[i*3]+pivot[0],z=pos[i*3+2]+pivot[2]
    const y=pos[i*3+1]+pivot[1]
    if(['tail','head','led','red','amber'].includes(mat)){
      uv[i*2]=(x+.36*z)*4.66;uv[i*2+1]=y*6.48
    }else{
      uv[i*2]=.5+z/(info.front-info.rear)*(x>0?-1:1);uv[i*2+1]=y/1.3
    }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.BufferAttribute(pos,3))
   geo.setAttribute('normal',new T.BufferAttribute(norm,3,true))
   geo.setAttribute('uv',new T.BufferAttribute(uv,2))
   geo.setIndex(new T.BufferAttribute(new Uint16Array(data,start+n*12,ni),1))
   return {name,mat,pivot,geo}
 })
 return {...info,parts,lod}
}
export function carData(id,lod=0){
 const key=id+lod
 if(!cache.has(key))cache.set(key,decode(id,lod).catch(e=>{cache.delete(key);throw e}))
 return cache.get(key)
}
let reflectorLens
function lensMould(){
 if(reflectorLens)return reflectorLens
 const tex=texture(256,256,(c,w,h)=>{
   const img=c.createImageData(w,h)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       const i=(x+y*w)*4,u=x/256,v=y/256
       const facet=.046*cos(PI*36*u)*cos(PI*32*v)+.063*sin(PI*14*v)
       const row=.12+.143*cos(PI*6*v)
       const bar=Math.max(0,cos(2*PI*9*u)*sin(2*PI*6*v))**4
       const light=.662+row+facet+.21*bar
       img.data[i]=img.data[i+1]=img.data[i+2]=255*light;img.data[i+3]=255
   }
   c.putImageData(img,0,0)
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 return reflectorLens=tex
}
function materials(){
 const alloy=std(0xaab2ba,.27,.88)
 const m={
   paint:new T.MeshPhysicalMaterial({metalness:.7,roughness:.255,clearcoat:.74,clearcoatRoughness:.12}),
   glass:new T.MeshPhysicalMaterial({color:0x182b38,roughness:.096,metalness:.29,clearcoat:1,clearcoatRoughness:.066,ior:1.53,transparent:true,opacity:.54,depthWrite:false}),
   lens:std(0x9ccee4,.085,.47,{transparent:true,opacity:.23,depthWrite:false}),
   chrome:std(0xcbd0d5,.13,.98),steel:std(0x69737b,.27,.76),alloy,rotor:std(0x84888e,.47,.71),
   rim:std(0xd5d6d9,.244,.72),mirror:std(0xbfcdd0,.04,.96),interior:std(0x15161c,.84),rubber:std(0x15171b,.77),
   trim:std(0x0d1014,.49),black:std(0x06070a,.9),seal:std(0x08090b,.61),seat:std(0x242632,.9),
   leather:std(0x303239,.64),dash:std(0x171922,.7),belt:std(0x9b1520),caliper:std(0xbe2920,.34,.25),
   white:std(0xe2e1da),plate:std(0xc9c7be),grille:std(0x16191b,.5,.2),red:std(0xd72319,.23,.36),
   tail:std(0xaa0411,.23,.32,{emissive:0xf2050a,emissiveIntensity:.42}),
   led:std(0xb0061e,.17,.21,{emissive:0xec0315,emissiveIntensity:.44}),
   head:std(0xffffff,.16,.27,{emissive:0xdaeeff,emissiveIntensity:2.45}),
   amber:std(0xec5f0c,.24,.39,{emissive:0xff6008,emissiveIntensity:.49}),
   carbon:std(0x15171b,.35,.48)
 }
 const cells=lensMould()
 for(let k of ['tail','led','amber','head','red']){
   const s=m[k];s.map=cells;s.roughness=.154;s.metalness=.163
   if(k!=='red')s.emissiveMap=cells
 }
 for(let mat of Object.values(m))mat.side=T.DoubleSide
 return m
}
export class CarModel{
 constructor(data,spec,b){
   this.data=data;this.spec=spec;this.mat=materials();this.parts={}
   this.root=group();this.shell=group(this.root)
   const base=group()
   for(const {name,mat,pivot,geo} of data.parts){
     const wheel=['Wheel','Tire','Brake','Coilover'].includes(name)||name.startsWith('Spokes')
     let parent=wheel?base:this.shell
     const g=this.parts[name]??=group(parent,...pivot)
     g.name=name
     const m=mesh(g,geo,this.mat[mat],0,0,0,!['glass','lens'].includes(mat))
     m.name=mat
     if(mat==='glass'||mat==='lens'){m.renderOrder=mat==='glass'?3:2;m.receiveShadow=false}
   }
   makeRunningGear(this,base)
   this.shadow=plane(this.root,basic(0x010208,{transparent:true,opacity:.86,map:blot(),depthWrite:false}),0,.015,0,data.width*3.72,spec.length*1.39,-PI/2)
   this.shadow.receiveShadow=false
   this.plates=[]
   for(let side of [-1,1]){
     const plate=plane(this.shell,basic(0xfaf7ef),...data['plate'+side],.329,.162,0,side===1?PI:0)
     this.plates.push(plate)
   }
   addParts(this)
   instruments(this)
   this.configure(b)
   this.pose()
 }
 configure(b){
   this.b=b
   const {mat:m,data:d,parts:p}=this
   m.paint.color.set(b.paint);m.paint.envMapIntensity=.94
   this.seated(false)
   m.rim.color.set(b.rimColor);m.caliper.color.set(b.caliper)
   setParts(this,b)
   this.updateDials?.()
   const enabled={Flare:b.flare===1,Skirts:b.skirts===1,Lip:b.front===1||b.front===2,Valance:b.rear===1||b.rear===2,Tow:b.tow,Splitter:b.splitter,Diffuser:b.diffuser,Dual:b.exhaust>=2,
     'Radiator grille':b.front<3,'Kit rear 2':b.rear===2,'Hood extractors':b.hood===2,Gills:b.fenders}
   for(let j of [2,3]){
      enabled['Arches '+j]=b.flare===j;enabled['Sill '+j]=b.skirts===j
      enabled['Kit front '+(j+1)]=b.front===j+1;enabled['Kit rear '+(j+1)]=b.rear===j+1
   }
   for(let [name,value] of Object.entries(enabled))if(p[name])p[name].visible=!!value
   this.configureGear(b)
   if(this.plate!==b.plate){
    this.plate=b.plate
    const map=texture(512,256,(ctx,w,h)=>{
      ctx.fillStyle='#f2efe6';ctx.fillRect(0,0,w,h)
      ctx.textAlign='center';ctx.fillStyle='#183a39'
      ctx.font='bold 51px sans-serif';ctx.fillText('横浜  330',256,68)
      ctx.font='bold 119px monospace';ctx.fillText(b.plate,280,205,420)
      ctx.font='bold 52px sans-serif';ctx.fillText('ゆ',40,178)
    })
    this.plates[0].material.map?.dispose()
    for(const p of this.plates){p.material.map=map;p.material.needsUpdate=true}
   }
 }
 seated(active){
   const g=this.mat.glass
   g.opacity=active?.057+.0014*this.b.tint:.424+.0051*this.b.tint
   g.envMapIntensity=active?.145:1.26
 }
 pose(v){
   const {b,data:d,spec:c,shell,parts,mat}=this
   this.moveGear(v)
   if(parts.Steering)parts.Steering.rotation.z=-(v?.steer||0)*6
   mat.led.emissiveIntensity=(v?.brake||v?.hand)?5.9:.395
 }
 place(v,y=0,grade=0){
   this.root.position.set(v.x,y,v.z)
   this.root.rotation.set(grade,-v.yaw,v.bank||0,'YXZ');this.pose(v)
 }
 dispose(){
   this.root.removeFromParent()
   this.disposeGear()
   this.disposeParts()
   this.disposeDials?.()
   for(let m of Object.values(this.mat))m.dispose()
   this.plates[0].material.map?.dispose()
   this.shadow.material.map.dispose();this.shadow.material.dispose()
   this.plates.forEach(p=>p.material.dispose())
 }
}
