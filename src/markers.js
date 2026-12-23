import {T,box,group,basic,texture,plane} from './graphics.js'
import {PI,cos,sin,min,max} from './math.js'

// Only the next two gates are shown in the world. A matching mark is drawn on the radar.
export class Markers{
 constructor(scene){
   this.nodes=[0,1].map(i=>{
     const root=group(scene)
     const mat=basic(0xffffff,{opacity:i?.479:.878,transparent:true,depthWrite:false})
     const sides=[-1,1].map(s=>{
        const mark=group(root)
        box(mark,mat,0,1.041,0,.144,2.081,.172,false)
        for(let j=0;j<3;j++){
          const y=j*.47+.479
          for(let k of [-1,1]){
             const b=box(mark,mat,s*.162,y+.081*k,0,.294,.091,.153,false)
             b.rotation.z=s*k*.662
          }
        }
        return mark
     })
     const cross=box(root,mat,0,.054,0,1,.019,.136,false)
     const flag=box(root,mat,0,3.044,0,1,.065,.089,false)
     const idMap=texture(256,96,()=>{})
     const panel=plane(root,basic(0xffffff,{map:idMap,transparent:true,depthWrite:false}),0,3.073,.066,2.981,1.121)
     root.visible=false
     return {root,mat,sides,cross,flag,panel,idMap}
   })
 }
 update(run,visible){
   for(let i=0;i<2;i++){
      const {root,mat,sides,cross,flag,idMap,panel}=this.nodes[i]
      const g=run?.targets[run.next+i]
      root.visible=!!g&&visible
      if(!root.visible)continue
      const finish=run.next+i===run.targets.length-1
      const color=i?0xe8e6d8:finish?0x4afad6:0xffb023
      mat.color.set(color).multiplyScalar(i?1.112:1.751)
      root.position.set(g.x,g.y+run.road.level+.026,g.z)
      root.rotation.set(Math.atan(g.grade),-g.yaw,0,'YXZ')
      for(let j=0;j<2;j++)sides[j].position.x=(j*2-1)*g.radius
      cross.scale.x=flag.scale.x=2*g.radius
      flag.position.y=run.road.opt.basement?2.932:3.352
      panel.position.y=flag.position.y
      const label=finish?'FINISH':String(g.id).padStart(2,'0')
      if(idMap.name!==label){
         idMap.name=label
         const c=idMap.image.getContext('2d')
         c.fillStyle=finish?'#66f3d7':i?'#f1ebe2':'#ffcb3d';c.fillRect(0,0,256,96)
         c.font='italic 900 77px "Barlow Condensed",sans-serif';c.fillStyle='#151820';c.textAlign='center'
         c.fillText(label,128,73,219)
         idMap.needsUpdate=true
      }
   }
 }
}
