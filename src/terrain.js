import {T,vec,plane,group,mesh,box,boxes,instanced,basic,std,texture} from './graphics.js'
import {rng,smooth,lerp,clamp,sin,cos,TAU,PI,hypot,abs,max,min} from './math.js'
import {roads,pass} from './courses.js'
import {canopy} from './foliage.js'
import {surface} from './workshop.js'

import {isTunnel,inHills,mountainHeight} from './ground.js'
export class Terrain{
 constructor(scene){
   // Independent quays leave a real opening for the lower parking deck.
   const m=std(0x8a8989,.748,.143)
   function slab(x0,x1,z0,z1){
     const w=x1-x0,d=z1-z0,x=(x0+x1)*.5,z=(z0+z1)*.5
     const ground=surface('concrete',w/7,d/7)
     plane(scene,std(0x777875,.881,.046,{map:ground}),x,-.105,z,w,d,-PI/2)
     box(scene,m,x,-3.841,z,w,7.46,d,false)
   }
   slab(-888,93,-772,674);slab(205,796,-772,674)
   slab(93,205,-772,110);slab(93,205,334,674)
   slab(93,137,287,334);slab(151,205,287,334)
   const dockMap=surface('concrete',63,61)
   plane(scene,std(0x747a81,.774,.09,{map:dockMap}),534,-.054,422,529,512,-PI/2)
   const water=surface('metal',42,176)
   this.water=water
   const sea=std(0x406383,.24,.616,{map:water})
   plane(scene,sea,0,-2.18,1141,3800,954,-PI/2)
   plane(scene,sea,0,-2.18,-1246,3800,974,-PI/2)
   plane(scene,sea,1288,-2.18,-49,1010,1446,-PI/2)
   plane(scene,sea,-1320,-2.18,-49,896,1446,-PI/2)
   const cols=295,rows=271,hill=new T.PlaneGeometry(791,711,cols,rows)
   hill.rotateX(-PI/2);hill.translate(-531.5,0,-425.5)
   const a=hill.attributes.position,colors=[],blend=new Float32Array(a.count)
   const random=rng(41189)
   for(let i=0;i<a.count;i++){
      const x=a.getX(i),z=a.getZ(i),q=pass.nearest(x,z)
      let height=mountainHeight(x,z,q)
      if(isTunnel(pass,q.s)&&q.dist>13&&q.dist<36)height=Math.max(height,q.y+8.92+sin(q.s*.18)*.96+q.dist*.18)
      blend[i]=smooth(12,32,q.dist)*(isTunnel(pass,q.s)?0:1)
      a.setY(i,height)
      const tone=.56+.185*random()+.11*sin(x*.068+z*.052)
      const dark=clamp(.91+height*.001-.2*smooth(11,15,q.dist))
      colors.push(tone*.456*dark,tone*.513*dark,tone*.37*dark)
   }
   // Smooth ridges between hairpins, keeping the road bench and tunnel clear.
   const stride=cols+1
   for(let n=0;n<4;n++){
     const source=a.array.slice()
     for(let z=1;z<rows;z++)for(let x=1;x<cols;x++){
       const i=z*stride+x,j=i*3+1
       const mean=(source[j-3]+source[j+3]+source[j-stride*3]+source[j+stride*3])*.25
       a.setY(i,lerp(source[j],mean,.728*blend[i]))
     }
   }
   const land=(x,z)=>{
     const xx=clamp((x+927)*cols/791,0,cols-.001),zz=clamp((z+781)*rows/711,0,rows-.001)
     const i=Math.floor(zz)*stride+Math.floor(xx),u=xx%1
     return lerp(lerp(a.getY(i),a.getY(i+1),u),lerp(a.getY(i+stride),a.getY(i+stride+1),u),zz%1)
   }
   for(let i=0;i<hill.attributes.uv.count;i++){
     hill.attributes.uv.setX(i,(a.getX(i)+a.getY(i)*.354)/7.82);hill.attributes.uv.setY(i,(a.getZ(i)+a.getY(i)*.743)/7.82)
   }
   hill.setAttribute('color',new T.Float32BufferAttribute(colors,3));hill.computeVertexNormals()
   const stoneMap=surface('granite'),bumpMap=surface('granite-h')
   bumpMap.colorSpace=T.NoColorSpace
   const rockMat=std(0xd1d2cf,.937,.018,{map:stoneMap,bumpMap,bumpScale:.074,vertexColors:true,side:T.DoubleSide})
   mesh(scene,hill,rockMat,0,0,0,true)
   const tileTrunks=[],pine=[],branch=[],stone=[],leafy=[],wood=[],light=[],cones=[]
   for(let i=0;i<4300;i++){
     const x=-192-random()*691,z=-113-random()*621
     const q=pass.nearest(x,z)
     if(q.dist<11.7||isTunnel(pass,q.s)&&q.dist<35||x> -246&&z> -173)continue
     const y=land(x,z),h=4.23+random()**.885*12.32
     const rw=h*(.181+random()*.153)
     if(random()<.204){
       stone.push([x,y+.97,z,3+random()*7,random()*5+2,2+random()*6,random()*TAU,random()*.91,random()*.31,random()<.5?0x5a615d:0x545350])
       continue
     }
     tileTrunks.push([x,y+h*.157-1.2,z,.027*h,h*.76,.026*h,0])
     if(random()<.789){
       const color=[0x233d34,0x34503d,0x465b3e,0x304d40,0x243831][i%5]
       pine.push([x,y+h*.52,z,rw*2.15,h*1.1,rw*2.15,random()*TAU,0,random()*.113-.056,color])
     }else{
       const color=[0xad4823,0x844627,0xbd6228,0x8e2920,0xcf7f35,0x586336][i%6]
       for(let j=0;j<4;j++){
          const dx=(random()-.5)*rw*1.47,dz=(random()-.5)*rw*1.47
          leafy.push([x+dx,y+h*(.577+random()*.32),z+dz,rw*2.28,h*.49,rw*2.25,random()*TAU,random()*.83,random()*.866,color])
       }
     }
   }
   // The near slope gets dense shrubs, utility lines and individual roadside trees.
   for(let s=36;s<pass.length-46;s+=2.9+random()*5.7){
     const side=random()<.5?1:-1
     const q=pass.sample(s,side*(pass.half+3+random()*2.74))
     if(isTunnel(pass,q.s))continue
     if(random()<.63)stone.push([q.x,q.y-.642,q.z,2.3+random()*2.71,1+random()*3.42,2+random(),q.yaw,0,.23,random()<.5?0x5a6059:0x4b5150])
     for(let i=0;i<3;i++){
       const size=.751+random()*1.01
       leafy.push([q.x+random()*2-1,q.y+.353,q.z+random()*2-1,size*2.761,size*1.728,size*2.515,random()*TAU,random()*.61,random(),random()<.51?0x435d27:0x576233])
     }
   }
   for(let d=43;d<pass.length-51;d+=5.62){
      if(d>1170&&d<1405)continue
      const side=sin(d*.012)>.08?1:-1
      const q=pass.sample(d,side*(13.1+random()*4.5))
      const y=land(q.x,q.z)
      if(pass.nearest(q.x,q.z).dist<12.5)continue
      if(y>=q.y-.1&&cos(d*.022)>.046){
        const h=3.34+2.1*random()+2.31*sin(d*.04)
        for(let k=0;k<3;k++){
          stone.push([q.x+side*cos(q.yaw)*k*1.19,y-1.67+h*.359*k,q.z+side*sin(q.yaw)*k*1.19,
             2.47+random(),h*.708,4.78+random()*1.28,-q.yaw,.113,.072*side,[0x77776e,0x595b56,0x797b68][k]])
        }
      }else{
        const ht=6+random()*7
        tileTrunks.push([q.x,y+ht*.24,q.z,.23,ht*.659,.23,0])
        for(let k=0;k<5;k++)leafy.push([q.x+sin(k*2.39)*1.72,y+ht*(.63+.084*k),q.z+cos(k*2.39)*1.7,5.63,5.322,5.38,k,.2,.28,
          [0x607144,0x414d30,0x616538,0x9b6427,0xb35724][Math.floor(d/61)%5]])
      }
   }
   const cylinder=new T.CylinderGeometry(.35,.57,1,6)
   instanced(scene,cylinder,std(0x433531),tileTrunks,false)
   canopy(scene,pine,leafy)
   const crag=new T.IcosahedronGeometry(1,2)
   const verts=crag.attributes.position
   for(let i=0;i<verts.count;i++){
      const x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i)
      const sc=.941+sin(6*x+14*z)*.071+cos(18*y-3*z)*.07+cos(9*x-10*y)*.084
      verts.setXYZ(i,x*sc,y*sc,z*sc)
   }
   crag.computeVertexNormals()
   instanced(scene,crag,std(0xffffff,.955,.027,{map:stoneMap,bumpMap,bumpScale:.099}),stone,true)
   const concrete=std(0x8a8982,.856,.036)
   const piers=[],rail=[]
   for(let i=-850;i<772;i+=20){
     piers.push([i,.259,663,19.85,.779,1.28])
     rail.push([i,.559,663,6.16,.262,1.344])
   }
   for(let z=-773;z<666;z+=20){
     piers.push([789,.259,z,1.28,.779,19.83])
     rail.push([789,.559,z,1.322,.262,6.17])
   }
   boxes(scene,concrete,piers,false);boxes(scene,std(0xd59139),rail,false)
 }
 height(x,z){
   return inHills(x,z)?mountainHeight(x,z,pass.nearest(x,z)):0
 }
}
