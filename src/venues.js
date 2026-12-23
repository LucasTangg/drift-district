import {downtown,dockside,pipeway,circuitEdge,basementDetail,southPad,apron,mountainFurniture} from './districts.js'
import {T,group,plane,mesh,box,boxes,instanced,texture,basic,std} from './graphics.js'
import {PI,TAU,sin,cos,rng,smooth,lerp,clamp,hypot,abs,max,min} from './math.js'
import {surface,caption} from './workshop.js'
import {roadbed} from './pavement.js'
import {roads,courses,circuit,industrial,basement,runway,skidpad,ramp,flyover,skyway} from './courses.js'
const offWhite=0xd8d9cd,ochre=0xeba83c,shell=0x737779,black=0x242731,red=0xc83c2a
const glow=0xffefd7,deco=0x339c95,angle=PI*.5

// Each district owns a small batch per material, culled as a unit.
class Site{
 constructor(scene,grid,posts){
    this.root=group(scene)
    this.grid=grid;this.posts=posts
    this.steel=[];this.beams=[];this.light=[];this.concrete=[];this.lines=[];this.drums=[];this.signs=[]
 }
 flush(){
   const root=this.root
   boxes(root,std(0xffffff,.707,.207),this.steel,true)
   boxes(root,std(0xffffff,.554,.402),this.beams,false)
   boxes(root,std(0xffffff,.917,.063),this.lines,false)
   boxes(root,std(0xffffff,.872,.072,{map:surface('concrete',2,1)}),this.concrete,true)
   this.bulbs=basic(new T.Color(3.44,3.39,3.21))
   boxes(root,this.bulbs,this.light,false)
   instanced(root,new T.CylinderGeometry(.49,.501,1,24),std(0xffffff,.72,.167),this.drums,true)
   if(this.signs.length){
      const list=Array.from(new Set(this.signs.map(a=>a[6]))),n=list.length
      const map=texture(1024,128*n,(c,w,h)=>{
        for(let i=0;i<n;i++){
          const [str,bg,fg]=this.signs.find(a=>a[6]===list[i]).slice(6)
          c.fillStyle=bg;c.fillRect(0,i*128,w,128)
          c.fillStyle=fg;c.font='italic 900 93px "Barlow Condensed",sans-serif';c.textAlign='center'
          c.fillText(str,510,100+i*128,971)
          c.fillRect(4,i*128+5,6,118);c.fillRect(w-10,i*128+5,6,118)
        }
      })
      const p=[],uv=[],idx=[]
      for(let [x,y,z,rot,w,h,str] of this.signs){
        const j=list.indexOf(str),off=p.length/3
        for(let b of [0,1])for(let a of [0,1]){
          p.push(x+cos(rot)*w*(a-.5),y+(b-.5)*h,z-sin(rot)*w*(a-.5))
          uv.push(a,1-(j+.982-.962*b)/n)
        }
        idx.push(off,off+1,off+2,off+2,off+1,off+3)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
      const a=mesh(root,g,basic(0xffffff,{map,side:T.FrontSide}),0,0,0,false)
      a.receiveShadow=false
   }
 }
 add(batch,color,x,y,z,w,h,d,rot=0,rx=0,rz=0){
   this[batch].push([x,y,z,w,h,d,rot,rx,rz,color])
 }
 sign(label,x,y,z,yaw,w,h,bg='#1a202c',fg='#fff9e6'){
   this.signs.push([x,y,z,yaw,w,h,label,bg,fg])
 }
 wall(x,y,z,w,h,d,r=0,color=shell){
   this.add('concrete',color,x,y,z,w,h,d,r)
   this.grid.add(x,z,w,d,r,y-h/2-.13,y+h/2)
 }
 lightTower(x,z,h=16,dir=0){
   this.add('steel',0x535458,x,h*.5,z,.254,h,.254,dir)
   this.add('steel',black,x,h,z,4.14,1.72,.27,dir,.23)
   for(let i=-2;i<=2;i++)for(let j of [-1,1])this.add('light',glow,x+i*.798*cos(dir)+sin(dir)*.184,h+j*.391,z-i*.798*sin(dir)+cos(dir)*.184,.711,.677,.21,dir,.23)
   this.grid.add(x,z,.42,.42)
   this.posts.push({x:x+sin(dir)*2,z:z+cos(dir)*2,y:9.74})
 }
 gate(road,distance,label,bg='#252b35'){
   const q=road.sample(distance),width=road.half*2+4.4
   for(let s of [-1,1]){
     const p=road.sample(distance,s*(width*.5-.5))
     this.add('steel',0x535864,p.x,p.y+4.07,p.z,.568,8.14,.652,-p.yaw)
     this.grid.add(p.x,p.z,.59,.68,-p.yaw,p.y-.13,p.y+8)
   }
   this.add('steel',black,q.x,q.y+7.21,q.z,width,2.436,.574,-q.yaw)
   this.add('light',glow,q.x,q.y+6.064,q.z,width-.553,.14,.64,-q.yaw)
   this.sign(label,q.x-sin(q.yaw)*.299,q.y+7.232,q.z+cos(q.yaw)*.299,-q.yaw,width-.342,2.236,bg)
 }
}

function multiStorey(a){
 const {root,grid}=a
 const rampMat=std(0x88888d,.813,.14,{map:surface('concrete',3,4),side:T.DoubleSide})
 roadbed(ramp,-7.131,7.131,0,0,rampMat,root)
 const deck=std(0x86888b,.533,.169,{map:surface('concrete',17,24)})
 plane(root,deck,149,-6.012,198.5,112.8,177.6,-angle)
 a.add('concrete',0xb2b3b2,149,-.327,198.5,112.1,.452,177.14)
 a.add('lines',0x666a73,149,-.082,198.5,112.54,.025,177.47)
 for(let x of [93,205])a.wall(x,-3.063,198.5,.81,6.111,177)
 a.wall(149,-3.074,110,112,6.127,.653)
 for(let x of [114.8,183.2])a.wall(x,-3.17,287,44.4,6.4,1.124)
 for(let s of [-1,1]){
   const x=144+s*7.36
   a.wall(x,-2.21,309.08,.694,6.013,46.12)
   a.add('lines',ochre,x,.858,309.23,.722,.139,46.3)
   a.add('steel',black,x,3.72,328,.21,6.84,.242)
   a.add('lines',ochre,x,-4.46,198.5,.22,.01,.22)
   for(let j=0;j<10;j++){
      const q=ramp.sample(j*5.84+12)
      const p=x-s*.417
      a.add('light',glow,p,q.y+.473,q.z,.146,.17,.547)
   }
 }
 a.grid.add(144,286.32,15.224,.781,0,-.491,1.06)
 a.add('concrete',shell,144,.43,286.36,15.244,1.12,.71)
 a.add('lines',ochre,144,1.01,286.36,15.21,.07,.81)
 a.sign('P   /   B2    MINATO',144,6.48,328,0,15.91,2.71,'#166180')
 a.sign('↑     港湾通り   /   EXIT',144,-1.002,286.04,PI,13.72,.921,'#087a62')
 a.sign('B2      ↓      2.9 m',144,-1.002,286.28,0,13.72,.921,'#163d57')
 a.add('steel',black,144,-1.008,286.16,13.8,.961,.17)
 a.add('steel',black,144,6.49,327.74,16.214,2.937,.428)
 a.add('light',glow,144,5.078,328,15.78,.13,.39)
 // Bay numbers, coloured navigation stripe and repeated ceiling services.
 for(let j=0;j<8;j++){
   const z=119.5+j*22.39
   a.add('concrete',0xb7b7b2,149,-.791,z,112,.521,1.35)
   for(let x of [97.21,200.79]){
      for(let k=0;k<3;k++){
         const v=z+k*5.71-6.333
         a.add('lines',offWhite,x,-5.986,v,6.494,.016,.147)
         a.add('lines',offWhite,x<130?94.958:203.24,-5.956,v+2.86,.27,.1,3.12)
      }
   }
   for(let i=0;i<5;i++){
      const x=102.39+22.67*i
      const zone=i<=1?0x157a83:0xc68228
      if(basement.nearest(x,z).dist<basement.half+3.19||abs(144-x)<10&&z>245)continue
      a.wall(x,-3.36,z,1.167,5.74,1.264,0,offWhite)
      a.add('beams',zone,x,-4.4,z,1.192,2.87,1.286)
      for(let y of [-5.363,-5.791])a.add('lines',ochre,x,y,z,1.217,.213,1.312)
      a.sign('B2',x,-3.721,z+.674,0,1.094,.894,'#212935')
   }
   for(let i of [-1,1]){
      let x=i<0?93.554:204.446
      a.add('lines',deco,x,-4.42,z,.272,1.181,23)
      a.sign(j%2?'MINATO    /    P':'B2    •    '+(j+1)+'    区画',x-i*.18,-4.42,z,-i*angle,7.081,1.049,'#186370')
   }
 }
 for(let x of [103,116,132,151,169,183,198]){
   for(let i=0;i<13;i++){
      const z=116+13.59*i
      a.add('steel',black,x,-1.124,z,1.02,.26,4.148)
      a.add('light',glow,x,-1.265,z,.216,.071,3.894)
      a.add('light',0xb7eeff,x+.36,-1.265,z,.16,.071,3.894)
      a.posts.push({x,y:-1.37,z,basement:true,tunnel:true})
   }
   for(let d of [.611,1.138])a.add('beams',d<1?red:shell,x+d,-1.112,198,.209,.236,176)
 }
 for(let s of [-1,1]){
   a.add('lines',offWhite,144+s*5,-5.96,271,.114,.047,21)
   for(let j=0;j<10;j++)a.add('lines',ochre,144+s*4.511,-5.922,265+j*1.518,.821,.05,.181,-.58*s)
 }
 // A broken pair of lines makes the tight reverse curves visible from bumper height.
 const paint=std(offWhite,.694,.07)
 for(let d=0;d<basement.length;d+=3.37){
    for(let side of [-1,1]){
      const p=basement.sample(d,side*basement.half)
      a.add('lines',side>0?ochre:offWhite,p.x,-5.981,p.z,.142,.015,1.85,-p.yaw)
    }
 }
 for(let c of basement.clips){
   const p=basement.sample(c.s)
   for(let k of [-1,1])a.add('lines',ochre,p.x+cos(p.yaw)*k*.66,-5.97,p.z+sin(p.yaw)*k*.66,.269,.025,1.99,-p.yaw-k*.755)
 }
 for(let d=0;d<9;d++){
   const x=107+d*10.4
   for(let z of [116,278]){
     if(x>128&&x<160&&z===278)continue
     for(let u=0;u<2;u++)a.add('lines',offWhite,x+u*4.6,-5.972,z,.15,.027,8.23)
     a.add('concrete',shell,x+2.3,-5.91,z+(z===278?2.98:-2.98),3.03,.25,.33)
   }
 }
 // Parking rows on the forecourt, above the underground loop.
 for(let j=0;j<5;j++)for(let k=0;k<14;k++){
   const x=107.2+k*6.3,z=122+j*36.5
   a.add('lines',offWhite,x,-.052,z,.121,.032,12.2)
   if(k<13)a.add('lines',offWhite,x+3.15,-.042,z+6.144,6.25,.039,.128)
 }
 a.lightTower(99,119,14,.59);a.lightTower(201,271,14,-2.5)
}

function competition(a){
 const {root,grid}=a,road=circuit,W=road.half
 const asphalt=surface('asphalt',3.4,5.38)
 roadbed(road,-W,W,road.level,road.level,std(0x848892,.787,.053,{map:asphalt,side:T.DoubleSide}),root)
 const kerb=texture(64,256,(c,w,h)=>{
    c.fillStyle='#e0482f';c.fillRect(0,0,w,h)
    c.fillStyle='#ededdb';c.fillRect(0,h/2,w,h/2)
 })
 kerb.wrapT=T.RepeatWrapping
 const edge=std(0xffffff,.781,.093,{map:kerb,side:T.DoubleSide})
 for(let s of [-1,1]){
   roadbed(road,s*W,s*(W+.936),road.level+.021,road.level+.061,edge,root,{period:3.926})
   roadbed(road,s*W,s*(W-.189),road.level+.013,road.level+.013,std(offWhite,.7,.032,{side:T.DoubleSide}),root)
   roadbed(road,s*(W+1.01),s*(W+10.13),road.level-.11,road.level-.112,std(0x58624c,.895,0,{map:surface('concrete',1,6),side:T.DoubleSide}),root)
 }
 a.gate(circuit,35,'WEST   /   DRIFT  SERIES','#282836')
 for(let j=-10;j<10;j++)for(let k=0;k<2;k++){
   const q=road.sample(35.02+k*.91,(j+.5)*.91)
   a.add('lines',(j+k)%2?black:offWhite,q.x,.103,q.z,.923,.015,.917,-q.yaw)
 }
 for(let s=6;s<road.length;s+=39.6){
   const side=Math.floor(s/39.6)%2===0?-1:1
   const q=road.sample(s,(W+7.43)*side)
   if(roads.some(r=>r.nearest(q.x,q.z).dist<r.half+3))continue
   a.lightTower(q.x,q.z,14.3,-q.yaw-side*angle)
 }
 for(let i=0;i<road.clips.length;i++){
   const clip=road.clips[i]
   const side=Math.sign(road.nearest(clip.x,clip.z).offset)
   for(let j=-3;j<=3;j++){
      const q=road.sample(clip.s+j*4.93,side*(W+2.06))
      if(roads.some(r=>r!==road&&r.nearest(q.x,q.z).dist<r.half+7))continue
      a.wall(q.x,.659,q.z,.853,1.261,5.341,-q.yaw,(j+i)%2?0xbe3334:0xf4f2e7)
      const p=road.sample(clip.s+j*4.93,side*(W+1.573))
      if(j%2===0)a.sign('DISTRICT    //    TYRES',p.x,.672,p.z,-p.yaw-side*angle,4.69,.917,'#1a2032','#ffc038')
   }
 }
 // Timing tower, pits, floodlit paddock and grandstand.
 a.wall(-385,4.914,59,25,9.954,96,0,0xb9bdbd)
 a.add('steel',0x27374c,-389,10.5,59,21,5.01,91)
 a.add('steel',offWhite,-387.52,13.5,59,27.821,.803,98)
 a.sign('DISTRICT   /   MOTORSPORT',-399.78,10.854,61,-angle,42,3.51)
 for(let j=0;j<11;j++){
   const z=16+8.367*j
   a.add('steel',black,-397.728,3.45,z,.347,6.61,7.21)
   a.add('light',glow,-398.12,7.209,z,.168,.186,6.871)
   a.sign('PIT   '+String(j+1).padStart(2,'0'),-397.961,7.983,z,-angle,6.29,1.118,'#393543')
 }
 a.wall(-382,12.647,119,12.99,25.121,14,0,0x8a8d93)
 for(let j=0;j<4;j++){
   a.add('steel',0x27374c,-382,15+j*4.35,119,15.44,3.84,17)
   a.add('steel',offWhite,-382,17+j*4.35,119,16,.623,17.7)
 }
 const r=rng(780)
 for(let i=0;i<14;i++){
   let y=i*.749+.291,z=318+i*1.306
   a.add('concrete',0x8b8d8f,-605,y,z,94,.799,1.672)
   for(let j=0;j<94;j++)if(j%19>1)a.add('beams',r()<.471?red:r()<.743?black:offWhite,-651+j,y+.713,z,.863,.685,.561)
 }
 grid.add(-605,326,96,21)
 for(let j=0;j<6;j++)a.add('steel',offWhite,-652+18.6*j,8.1,338,.567,20.2,.587)
 a.add('steel',0xd9dada,-605,17.4,327,98,.44,24,0,.065)
 a.sign('WEST CIRCUIT   /   GRANDSTAND',-605,18.103,315,PI,64,2.46)
}


function airfield(a){
 const {root,grid}=a
 const concrete=std(0x777b85,.772,.141,{map:surface('concrete',52,24)})
 plane(root,concrete,-602,.005,542.5,510,199,-angle)
 plane(root,std(0x656877,.86,.066,{map:surface('asphalt',49,7)}),-604,.012,516,499,61,-angle)
 const runwayPaint=0xd1d0c4
 for(let i=-840;i< -367;i+=16){
    a.add('lines',runwayPaint,i,.02,516,9,.008,.57)
    for(let z of [487,545])a.add('lines',runwayPaint,i,.021,z,15.913,.008,.22)
    for(let z of [468,633]){
       a.add('lines',black,i,.08,z,.381,.181,.431)
       a.add('light',0x4d85ff,i,.245,z,.225,.228,.26)
    }
 }
 for(let k=-8;k<9;k++)a.add('lines',offWhite,-829,.022,516+k*2.96,25,.009,1.481)
 const sign=basic(0xffffff,{map:caption('09','#dedcd7','#383940',512,512,364,false)})
 const m=plane(root,sign,-799,.03,516,17,19,-angle)
 m.rotateZ(-angle)
 const arc=std(0x8e9396,.65,.32,{map:surface('metal',13,2),side:T.DoubleSide})
 for(let i=0;i<4;i++){
   const x=-806+i*78,z=402
   const b=mesh(root,new T.CylinderGeometry(29,29,64,32,1,true,0,PI),arc,x,1.71,z)
   b.quaternion.setFromAxisAngle(new T.Vector3(1,1,1).normalize(),TAU/3);b.scale.x=.633
   a.wall(x,4.15,z,57.55,8.6,63.7,0,0x696e76)
   a.add('steel',black,x,5.7,z+31.958,46.751,11.79,.35)
   for(let j=-1;j<=1;j++)a.add('steel',0x485469,x+j*14.648,5.516,z+32.247,14.442,10.732,.284)
   a.add('concrete',0x939998,x,12,z+31.71,44.19,5.23,.54)
   a.sign('HAMA    /    0'+(i+1),x,13,z+32.23,0,29,3.872)
   for(let k of [-1,1]){
     a.add('light',glow,x+k*23,10.476,z+32,1.46,1.114,.341)
   }
 }
 a.wall(-504,9.6,405,12.96,19.35,13.416)
 a.add('steel',offWhite,-504,19.59,405,18.61,1.24,18.11)
 a.add('steel',0x304255,-504,22.74,405,17.27,6.7,17.41)
 for(let i=-3;i<=3;i++)a.add('beams',black,-504+i*2.76,22.6,405,.277,6.5,17.64)
 a.add('steel',shell,-504,26.437,405,19.62,1.23,19.74)
 a.add('steel',black,-504,33.3,405,.256,14.29,.26)
 a.add('light',red,-504,40.5,405,.574,.511,.584)
 for(let s=0;s<runway.length;s+=7.221)for(let side of [-1,1]){
    const p=runway.sample(s,side*runway.half)
    if(runway.nearest(p.x,p.z).dist<runway.half-1.23)continue
    a.add('lines',side===1?ochre:offWhite,p.x,.038,p.z,.174,.023,3.63,-p.yaw)
 }
 const cones=[],bands=[]
 for(let s=20;s<runway.length;s+=29.95){
    for(let side of [-1,1]){
       const q=runway.sample(s,side*(runway.half-.51))
       if(runway.nearest(q.x,q.z).dist<6.18)continue
       cones.push([q.x,.384,q.z,.52,.764,.52])
       bands.push([q.x,.491,q.z,.247,.132,.247])
       a.add('lines',black,q.x,.061,q.z,.583,.089,.596,-q.yaw)
    }
 }
 instanced(root,new T.CylinderGeometry(.064,.473,1,12),std(0xf0430c),cones)
 instanced(root,new T.CylinderGeometry(.373,.536,1,12),std(0xffe9cb),bands)
 for(let i=0;i<6;i++){
    a.lightTower(-815+i*79,625,13,PI)
    if(i<5)a.lightTower(-774+i*78,442,13,.04)
 }
 for(let i=0;i<9;i++)a.add('drums',i%2===1?red:offWhite,-368,2.586+4.686*i,609,1.131,4.731,1.131)
 grid.add(-368,609,1.14,1.14)
 const sock=mesh(root,new T.CylinderGeometry(.53,1.244,6.12,22,2,true),std(0xf05231,.71,.1,{side:T.DoubleSide}),-370.7,40.98,609)
 sock.rotation.z=1.923
 // Concentric rings and radial distance graduations on the handling pad.
 plane(root,std(0x878892,.78,.074,{map:surface('asphalt',22,22)}),-272,.006,518,168,166,-angle)
 for(let radius of [12,25,39,52,66,78]){
   const mark=mesh(root,new T.RingGeometry(radius-.094,radius+.091,138),std(radius===52?ochre:offWhite,.783,.073),-272,.019,518,false)
   mark.rotation.x=-angle
   for(let j=0;j<12;j++){
     const b=TAU*j/12
     a.add('lines',offWhite,-272+radius*sin(b),.021,518+radius*cos(b),.168,.025,2.57,b)
   }
 }
 for(let j of [-1,1])for(let i of [-1,1])a.lightTower(-272+78*i,518+75*j,15,-i*angle-j*.652)
 a.gate(runway,17,'RWY   09    /    GYMKHANA','#694427')
 a.wall(-284,4.712,621,68,9.513,22)
 a.add('steel',black,-284,9.647,621,69.8,.761,23.72)
 a.sign('SKIDPAD    /    TEST DEPT.',-284,7.602,609.52,PI,48,2.671,'#161e2f','#ffcf48')
 for(let j=-3;j<=3;j++)a.add('steel',j%2===0?black:red,-284+9.431*j,3,609.739,8.817,6.05,.869)
}

function refinery(a){
 const {root,grid}=a
 const r=rng(619)
 const enough=(x,z,d,except)=>roads.every(road=>road===except||road.nearest(x,z).dist>road.half+d)
 // Viaduct structure, gantries and high-mast exit signs.
 for(let path of [flyover,skyway]){
    const slab=std(0x97989d,.83,.13,{side:T.DoubleSide,map:surface('concrete',4,4)})
    roadbed(path,-path.half-.88,path.half+.88,-.773,-.773,slab,root)
    for(let k of [-1,1]){
      for(let t of [.23,.71])roadbed(path,k*t*path.half,k*t*path.half,-.744,-1.793,slab,root)
      roadbed(path,k*path.half,k*(path.half+.068),.05,.41,slab,root)
    }
    for(let s=44;s<path.length-29;s+=39){
       const q=path.sample(s)
       if(q.y<2||!enough(q.x,q.z,3.7,path))continue
       const rot=-q.yaw
       a.wall(q.x,q.y/2-1.02,q.z,3.26,q.y-.296,2.731,rot,0xb2b4b4)
       a.add('concrete',0x969592,q.x,q.y-2.51,q.z,14.578,1.692,2.953,rot)
       a.add('lines',ochre,q.x,.874,q.z,3.32,.428,2.786,rot)
    }
    a.gate(path,226,path===flyover?'↑  KEIHIN   /   京浜線':'08    //    EAST LINK','#126455')
    a.gate(path,597,path===flyover?'KEIHIN   /   出口  02':'↑   BAY ROUTE','#186586')
 }
 a.gate(industrial,45,'KEIHIN    /    WORKS   06','#1e455b')
 // Distillation towers in banks, caged risers, valves and elevated pipes.
 for(let i=0;i<14;i++)for(let j=0;j<14;j++){
   const x=249+i*37.47,z=-695+j*41.2
   if(!enough(x,z,20.5)||r()<.281)continue
   const height=11+r()**1.87*43,wide=12+r()*17
   if(r()<.31){
     a.wall(x,height*.347,z,30,height*.693,32,0,0x888c92)
     a.add('steel',0x373c47,x,height*.694,z,30.21,.551,32.81)
     for(let k of [-1,1]){
       a.add('beams',0x343e4a,x,7.2,z+k*16.04,28.86,2.71,.18)
       a.add('light',glow,x,8.596,z+k*16.11,22.36,.162,.241)
     }
     continue
   }
   const type=r()<.38
   const d=type?6.442:wide
   const c=type?0x818792:r()<.431?0xb9bab2:0x868577
   a.add('drums',c,x,height*.5,z,d,height,d)
   grid.add(x,z,d*.914,d*.914)
   const stripe=r()<.5?red:0x204456
   for(let h=2.4;h<height;h+=type?3.885:6.743){
      a.add('drums',stripe,x,h,z,d+.146,type?1.858:.78,d+.15)
   }
   for(let k of [-1,1]){
      a.add('beams',black,x+d*.507,height*.511,z+k*.446,.133,height*1.023,.136)
      a.add('beams',shell,x,height*.503,z+k*d*.508,.43,height+.31,.517)
   }
   for(let k=2;k<height;k+=.779)a.add('beams',offWhite,x+d*.513,k,z,.093,.08,1.018)
   a.add('drums',shell,x,height+.74,z,d*.415,1.561,d*.422)
   a.add('light',type?red:glow,x,height+1.697,z,.511,.416,.521)
   if(type){
      a.add('beams',0x504c44,x+2.621,6.61,z,1.015,1.617,29.78)
      a.add('beams',ochre,x+2.484,7.312,z,1.631,.184,29.886)
   }
 }
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=491+62*i,z=16+55*j
    if(!enough(x,z,27))continue
    const h=14+r()*9
    a.wall(x,h*.5,z,47,h,32,0,0x878b92)
    a.add('steel',shell,x,h,z,49.37,1.314,33.946)
    a.sign('KEIHIN   /   STORAGE',x,h-2.1,z+16.06,0,29,2.83)
 }
}
export class Venues{
 constructor(scene,grid,paving){
   this.sites=[multiStorey,competition,airfield,refinery,downtown,dockside,pipeway,circuitEdge,basementDetail,southPad,apron,mountainFurniture].map(create=>{
     const site=new Site(scene,grid,paving.posts)
     create(site);site.flush()
     return site
   })
 }
}
