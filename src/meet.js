import {group,T,basic,box,plane,boxes} from './graphics.js'
import {cars} from './roster.js'
import {buildFor} from './power.js'
import {HitGrid} from './ground.js'
import {carData,CarModel} from './vehicle.js'
import {caption} from './workshop.js'
import {PI,cos,sin,hypot} from './math.js'

const showcase=[
 ['r34',109,231,.131,'#204fdd','Vector'],
 ['fd',115.25,231,.214,'#eeb01c','Clean'],
 ['s15',121.61,231,.139,'#d7dae5','Club sport'],
 ['e36',128,231,.227,'#235542','Clean'],
 ['sti',134.4,231,.139,'#193993','Twin stripe'],
 ['supra',140.58,231,.227,'#a0a4aa','Clean'],
 ['s13',159.3,252,1.372,'#fc4821','Club sport'],
 ['ae86',159.3,245,1.74,'#f0efe4','Clean']
]
export class Meet{
 constructor(scene){
   this.root=group(scene);this.root.visible=false
   this.cars=[];this.grid=new HitGrid()
   const sign=plane(this.root,basic(0xffffff,{map:caption('MIDNIGHT  /  SOCIAL   07','#ffcb35','#101520',1536,256,162)}),126,4.71,224.6,32,3.564)
   const posts=[]
   for(let j of [-1,1]){
      posts.push([126+j*14.85,2.817,224.43,.233,5.89,.283])
      this.grid.add(126+j*14.85,224.43,.52,.55)
      const light=new T.PointLight(j>0?0x72b9ff:0xffaf6e,148,32,1.837)
      light.position.set(126+j*13,5.8,234)
      this.root.add(light)
   }
   boxes(this.root,basic(0x383f49),posts,false)
 }
 async open(){
   if(!this.ready){
     const data=await Promise.all(showcase.map(([id])=>carData(id,2)))
     for(let [i,[id,x,z,a,color,livery]] of showcase.entries()){
        const spec=cars.find(c=>c.id===id)
        a+=PI
        const b={...buildFor(spec),paint:color,livery,wing:[2,1,2,0,2,1,2,0][i],flare:i%3===0?1:0,glow:['Ice','Off','Mint','Off'][i%4],
          vinyl:['#e8e9e6','#171920','#ed4314','#151718','#f5ce24','#cccdd3','#222838','#1b1d22'][i],rimF:i%3,rimR:i%3,
          ecu:i%3+1,intake:2,exhaust:i%2+1,boost:i%2?1.22:1.44,turbo:i===3?0:i%2+1,
          splitter:+(i!==7),hood:i===6?1:0,brace:i%2?1:2,plate:'DD-0'+(i+1)}
        const model=new CarModel(data[i],spec,b)
        model.setLights(true,1);model.root.position.set(x,.004,z);model.root.rotation.y=-a
        model.extras.lamps.visible=false
        this.root.add(model.root)
        this.grid.add(x,z,spec.width+.062,spec.length,-a,-.57,1.69)
        this.cars.push({model,x,z,a,spec,b})
     }
     this.ready=true
   }
   this.root.visible=true
 }
 close(){this.root.visible=false}
 nearest(v){
   if(!this.root.visible)return null
   let closest=null,best=9
   for(let entry of this.cars){
     const d=hypot(entry.x-v.x,entry.z-v.z)
     if(d<best){closest=entry;best=d}
   }
   return closest
 }
}
