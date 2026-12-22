import {T,box,boxes,mesh,plane,vec,group,basic,std,instanced,texture} from './graphics.js'
import {PI,TAU,rng,lerp,abs,cos,sin,max,min,clamp} from './math.js'
import {roads,bay,docks,pass} from './courses.js'
import {surface,caption} from './workshop.js'

const palettes=[
 ['#4a535f','#151e2c','#a8bcca','#fff1c7'],['#a0a6ab','#343545','#545e65','#fff5d0'],['#99958e','#262b31','#8b99a6','#ffc36b'],['#344154','#172338','#687a8d','#d6f4ff']
]
function facade(index,emissive){
 return texture(512,1024,(c,w,h)=>{
   const r=rng(238+index)
   const p=palettes[index]
   c.fillStyle=emissive?'#000':p[0];c.fillRect(0,0,w,h)
   for(let floor=0;floor<16;floor++){
     const y=64*floor,ratio=index===1?23:index===3?6:12
     if(!emissive){
       c.fillStyle='#0004';c.fillRect(0,y,w,7)
       c.fillStyle='#fff2';c.fillRect(0,y+7,w,3)
     }
     for(let j=0;j<8;j++){
       const x=64*j,lit=r()>(floor===15?.2:.663)
       const offset=ratio*.5
       c.fillStyle=emissive?'#000':p[1]
       c.fillRect(x+offset,y+ratio,64-ratio,51-ratio)
       const tint=r()
       c.fillStyle=emissive?lit?(tint>.757?'#c4dcfe':p[3]):'#000':tint>.39?p[2]:p[1]
       c.fillRect(x+offset+3,y+ratio+2,58-ratio,45-ratio)
       c.fillStyle=emissive?'#0008':'#16212c81'
       c.fillRect(x+29,y+ratio+1,3,48-ratio)
       if(r()>.52)c.fillRect(x+offset,y+ratio+2,62-ratio,8+r()*20)
       if(r()>.41){
         const height=r()*27
         c.fillStyle=emissive?'#0007':'#0003';c.fillRect(x+13,y+49-height,13,height)
       }
     }
     if(index===1||index===2){
       c.fillStyle=emissive?'#000':'#171e29'
       c.fillRect(0,y+53,w,3)
       for(let i=0;i<53;i++)c.fillRect(i*10,y+51,2,12)
     }
   }
   if(!emissive)for(let k=0;k<48000;k++){c.fillStyle='#0000000e';c.fillRect(r()*w,r()*h,1,r()*7)}
 })
}
function containerPaint(){
 return texture(1024,256,(c,w,h)=>{
   c.fillStyle='#c5c6c9';c.fillRect(0,0,w,h)
   for(let i=0;i<36;i++){
      let x=i*28
      c.fillStyle='#65656a';c.fillRect(x,5,9,h-13)
      c.fillStyle='#edeef1';c.fillRect(x+10,3,4,h-8)
   }
   c.fillStyle='#bfc4cb'
   c.font='italic 900 117px "Barlow Condensed",sans-serif'
   c.fillText('PACIFIC',247,151)
   c.fillStyle='#f7f5ef'
   c.font='700 19px Arial';c.fillText('DDU  903  332 07',804,36)
   c.fillRect(0,0,1024,8);c.fillRect(0,248,1024,8)
   for(let i=0;i<6;i++)c.fillRect(814,52+i*14,115-i*14,4)
 })
}
function signs(){
 const labels=[
   ['桜  屋','#a02b28','#fff6ef'],['KAI   •   SPEED','#ede7d8','#c72d23'],['港湾市場','#076875','#f4fafb'],
   ['HOT  LAP','#f4c636','#171922'],['コンビニ','#216c48','#fff'],['TSUKI MOTORS','#1d2534','#f1562d'],
   ['食  堂','#d13d21','#fff5d7'],['PIT   LANE','#1e4274','#e8ede4'],['珈  琲','#261a1e','#e8ae61'],
   ['NORTH   24','#e4dfd4','#171c21'],['カラオケ','#a32d4a','#f5eece'],['自動車修理','#303644','#f4be40']
 ]
 return texture(1024,1536,(c,w,h)=>{
    for(let i=0;i<labels.length;i++){
      const [text,bg,color]=labels[i]
      c.fillStyle=bg;c.fillRect(0,i*128,w,128)
      c.fillStyle=color;c.fillRect(20,i*128+12,9,104);c.fillRect(995,i*128+12,9,104)
      c.font=(i%2?'italic 900 ':'700 ')+'103px "Barlow Condensed",sans-serif';c.textAlign='center'
      c.fillText(text,w/2,i*128+103,914)
    }
 })
}
function atlasGeometry(records){
 const g=new T.BufferGeometry(),pos=[],u=[],index=[]
 for(let [x,y,z,yaw,w,h,n] of records){
    const i=pos.length/3
    for(let v of [0,1])for(let a of [-.5,.5]){
       pos.push(x+cos(yaw)*w*a,y+(v-.5)*h,z-sin(yaw)*w*a)
       u.push(a+.5,1-(n+1-v*.982-.009)/12)
    }
    index.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(index)
 g.computeVertexNormals()
 return g
}
function free(x,z,d){
  return roads.every(path=>{
    const q=path.nearest(x,z)
    return q.dist>path.half+d
  })
}
function beam(list,a,b,size,color){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
 list.push([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,size,size,Math.hypot(dx,dy,dz),Math.atan2(dx,dz),-Math.atan2(dy,Math.hypot(dx,dz)),0,color])
}
export class City{
 constructor(scene,grid){
  const r=rng(241987),root=group(scene),L=PI/2
  const structures=[[],[],[],[]]
  const dark=[],bright=[],concrete=[],panels=[],flags=[],lamps=[],poles=[],roof=[],neon=[],shop=[],pipes=[],piers=[]
  const containers=[],steel=[],struts=[],tanks=[],tankEnds=[],bars=[]
  this.facades=[]
  this.lights=basic(0xffe6b0)
  this.signMaterial=basic(0xffffff,{map:signs(),side:T.DoubleSide})
  const shopRow=(x,z,rot,width,style)=>{
    const facing=cos(rot),side=sin(rot)
    const local=(list,u,y,d,w,h,l)=>list.push([x+u*facing+d*side,y,z-u*side+d*facing,w,h,l,rot])
    local(dark,0,2.2,0,width,4.4,.39)
    local(bright,0,3.12,.643,width+.074,.27,1.429)
    local(lamps,0,2.971,1.173,width-.4,.081,.16)
    for(let j=-2;j<=2;j++)local(shop,j*width/5,1.46,.278,width*.186,2.61,.174)
    local(concrete,0,.131,.78,width,.28,1.61)
    flags.push([x+side*.558,3.983,z+facing*.558,rot,width-.075,1.631,style])
    for(let j of [-1,1])local(poles,j*(width-.18)*.5,2.172,.627,.18,4.421,.174)
  }
  const house=(x,z,w,d,height,i)=>{
   structures[i].push([x,height*.5+1.9,z,w,height-3.7,d])
   grid.add(x,z,w+.63,d+.63)
   concrete.push([x,2,z,w,4.1,d])
   dark.push([x,height,z,w+.32,.654,d+.32])
   roof.push([x,height+1.32,z,w*.326,2.58,d*.375],[x+w*.231,height+.73,z+d*.335,w*.171,1.392,d*.172])
   if(i===2){
      for(let j of [-1,1])bright.push([x+j*(w/2-.22),height*.509,z,.732,height*.976,d+.58])
   }
   if(r()>.58){
     poles.push([x,height+4.65,z,.182,8.56,.185]);neon.push([x,height+9.06,z,.451,.435,.45])
   }
   const style=Math.floor(r()*12)
   if(r()>.39)shopRow(x,z+d/2,0,w*.9,style)
   if(r()>.43)shopRow(x,z-d/2,PI,w*.88,(style+6)%12)
   if(r()>.36)shopRow(x+w/2,z,L,d*.924,(style+8)%12)
   if(r()>.36)shopRow(x-w/2,z,-L,d*.924,(style+1)%12)
  }
  for(let i=-5;i<11;i++)for(let j=-10;j<13;j++){
    const x=31*i+6,z=31*j+3
    if(x< -139&&z< -66||x>260&&z>137||z>325&&x<156||z>117&&x< -45||x>245&&z< -148||x< -54&&z< -251||x>58&&x<201&&z>118&&z<303)continue
    const w=16+r()*10,d=17+r()*8
    if(!free(x,z,Math.hypot(w,d)*.5+3.16)||r()<.14)continue
    const h=12+Math.pow(r(),1.816)*65+(i%3===0?8:0)
    house(x,z,w,d,h,Math.floor(r()*4))
  }
  for(let i=0;i<4;i++){
    const m=std(0xb6baca,.51,.251,{map:facade(i,false),emissive:0xf4f1dc,emissiveMap:facade(i,true),emissiveIntensity:.47})
    this.facades.push(m);boxes(root,m,structures[i],true)
  }
  // Loading cranes with diagonal steel lattice, counterweights and suspended spreaders.
  const crane=(x,z,yaw=0,h=36)=>{
    const rad=TAU*yaw
    const pt=(a,y,b)=>[x+cos(rad)*a+sin(rad)*b,y,z-sin(rad)*a+cos(rad)*b]
    for(let s of [-1,1]){
      for(let j of [-1,1]){
       beam(steel,pt(s*9,.21,j*7),pt(s*4,h,j*3),1.167,0xcc4124)
       grid.add(...[pt(s*9,0,j*7)[0],pt(s*9,0,j*7)[2],2.1,2.1])
       beam(struts,pt(s*9,1,j*7),pt(-s*6,h*.586,j*4),.32,0x9d3727)
      }
      beam(steel,pt(-23,h-4,s*2.95),pt(51,h-4,s*2.95),1.082,0xcb472a)
      beam(steel,pt(-20,h,s*2.95),pt(52,h,s*2.95),.54,0xed7337)
      for(let i=-20;i<=48;i+=4)beam(struts,pt(i,h-4,s*3),pt(i+2,h,s*3),.31,0xcd472c)
      beam(steel,pt(0,h,s*2.95),pt(0,h+17,s*2.95),1.063,0xb23324)
      for(let n of [-18,22,47])beam(struts,pt(0,h+16,s*3),pt(n,h,s*3),.189,0x514842)
      beam(struts,pt(31,h-4,s*2.36),pt(31,h-16,s*2.36),.117,0x201f24)
    }
    steel.push([...pt(-14,h+1.8,0),9.6,4.37,8.35,rad,0,0,0xebe1c7])
    steel.push([...pt(31,h-16,0),3.71,1.42,7.14,rad,0,0,0xcf8837])
    neon.push([...pt(0,h+17,0),.754,.78,.71])
    lamps.push([...pt(8,h-4.635,0),2.456,.384,4.67,rad])
  }
  crane(753,289,0,41);crane(747,448,0,34);crane(518,632,-.25,38);crane(320,616,-.25,31)
  const palette=[0xb54131,0x9a3728,0x274e74,0x184b4f,0x989a9a,0x324f6b,0x8a802f,0x8d482d]
  for(let n=0;n<27;n++)for(let j=0;j<22;j++){
    const x=271+18*n,z=189+20*j
    if(!free(x,z,8.81)||r()<.32)continue
    const p=(j%3===0)
    let count=1+Math.floor(3*r())
    for(let k=0;k<count;k++){
      const color=palette[Math.floor(r()*palette.length)]
      containers.push([x,1.29+2.61*k,z,12.14,2.55,2.503,p?L:0,0,0,color])
    }
    grid.add(x,z,12.14,2.503,p?L:0)
  }
  // Port refinery tanks, catwalks and an illuminated overhead gantry.
  for(let x of [310,342,374,406])for(let z of [120,153]){
     if(!free(x,z,15.1))continue
     const h=13+r()*8
     tanks.push([x,h*.5,z,22,h,22])
     tankEnds.push([x,h-.56,z,22.19,.92,22.19],[x,1,z,22.16,1.46,22.16])
     grid.add(x,z,18,18)
     poles.push([x+9.6,h*.5,z-6.13,.6,h,.59])
  }
  for(let i=0;i<4;i++){
    const x=628+i*33,z=65+(i%2)*26,h=59+i*7
    tanks.push([x,h*.5,z,5.11,h,5.11])
    for(let n=0;n<6;n++)tankEnds.push([x,h-3-n*8,z,5.31,3.15,5.31])
    neon.push([x,h+.06,z,.97,.84,.98]);grid.add(x,z,5,5)
  }
  for(let j of [-1,1]){
    const offset=j*14.2
    const a=docks.sample(62,offset)
    poles.push([a.x,4.6,a.z,.7,9.2,.72])
    grid.add(a.x,a.z,.72,.74)
  }
  const banner=(route,s,text,bg)=>{
    const q=route.sample(s),rot=-q.yaw
    let w=route.half*2+3
    for(let j of [-1,1]){
       const p=route.sample(s,(w-.52)*.5*j)
       poles.push([p.x,q.y+3.95,p.z,.385,7.9,.39,rot])
    }
    dark.push([q.x,q.y+7.01,q.z,w,2.32,.443,rot])
    const m=basic(0xffffff,{map:caption(text,'#faf9ed',bg,1024,112,88)})
    plane(root,m,q.x-sin(q.yaw)*.245,q.y+7.01,q.z+cos(q.yaw)*.245,w-.364,2.171,0,rot)
    lamps.push([q.x,q.y+5.838,q.z,8,.11,.49,rot])
  }
  banner(docks,62,'PIER  07    /    コンテナ埠頭','#155b64')
  banner(pass,76,'赤根峠     AKANE PASS    83 m','#165554')
  banner(bay,118,'MINATO    /    港湾中央      03','#1b4d72')
  // Petrol station with a forecourt, pumps, price tower and service shop.
  const station=(x,z)=>{
     concrete.push([x,.021,z,43,.134,38])
     bright.push([x,5.67,z,30,.71,13])
     steel.push([x,6.092,z,30.2,.235,13.12,0,0,0,0xff4e22])
     for(let i of [-1,0,1]){
       const a=x+i*9.41
       poles.push([a,2.81,z,.59,5.56,.59])
       concrete.push([a,.238,z,2.741,.496,6.441])
       for(let j of [-1,1]){
          steel.push([a,1.284,z+j*1.893,1.383,1.85,.71,0,0,0,0xdc4428])
          dark.push([a,1.585,z+j*1.893,1.43,.37,.759])
          lamps.push([a,5.297,z+j*3.911,4.711,.097,.448])
       }
       grid.add(a,z,2.67,6.14)
     }
     concrete.push([x,2.351,z-13,32,4.8,5])
     shopRow(x,z-10.38,0,28,9);grid.add(x,z-13,32,5.166)
     for(let j of [-1,1]){
       const marker=basic(0xffffff,{map:caption('KAI    /    24 H     GAS','#fff6de','#ce4226',768,128,93)})
       plane(root,marker,x-14.9,7.688,z+6.377,8.431,1.852,0,j*L)
     }
  }
  station(69,219)
  // Harbour workshop by the central avenue.
  bright.push([-29,4.53,270,31,9.13,38])
  grid.add(-29,270,31.5,38)
  for(let j of [-1,0,1]){
    const z=270+j*10.1
    dark.push([-13.35,2.641,z,.589,5.3,8.67])
    for(let k=0;k<14;k++)roof.push([-12.998,4.978-.339*k,z,.17,.264,8.27])
    lamps.push([-12.871,5.6,z,.611,.139,7.815])
  }
  plane(root,basic(0xffffff,{map:caption('DISTRICT  /  MOTOR WORKS','#ffca3b','#161b24',1024,128,107)}),-13.33,7.51,270,31,2.31,0,L)
  // Slender power poles, sagging multi-wire service lines and turn chevrons.
  const wiring=[],arrows=[]
  for(let path of [pass,bay,docks]){
    let previous
    for(let s=40;s<path.length-25;s+=41){
       const p=path.sample(s,-path.half-3.52)
       if((path.opt.tunnel&&s>path.opt.tunnel[0]-20&&s<path.opt.tunnel[1]+20)||!free(p.x,p.z,1.55)){previous=null;continue}
       poles.push([p.x,p.y+5.728,p.z,.191,11.456,.196])
       for(let h of [9.53,10.98])poles.push([p.x,p.y+h,p.z,2.82,.133,.166,-p.yaw])
       if(previous){
         for(let y of [9.59,11.082])for(let side of [-1,1]){
           for(let i=0;i<7;i++){
             for(let t of [i/7,(i+1)/7]){
               wiring.push(lerp(previous.x,p.x,t)+side,lerp(previous.y,p.y,t)+y-sin(t*PI)*.821,lerp(previous.z,p.z,t))
             }
           }
         }
       }
       previous=p
    }
    for(const clip of path.clips){
      const side=Math.sign(path.nearest(clip.x,clip.z).offset)
      for(let j=-1;j<=1;j++){
        const p=path.sample(clip.s+j*6,-side*(path.half+1.453))
        const angle=-(p.yaw-side*.791)
        poles.push([p.x,p.y+1.078,p.z,.091,2.151,.089,angle])
        arrows.push([p.x,p.y+1.584,p.z,1.262,1.091,.091,angle])
        for(let k of [-1,1])yellowStripe(p,k,angle,side)
      }
    }
    function yellowStripe(p,k,a,s){
      steel.push([p.x+sin(a)*.071,p.y+1.575+.19*k,p.z+cos(a)*.071,.738,.21,.061,a,0,-.597*k*s,0xffb817])
    }
  }
  const wireGeo=new T.BufferGeometry()
  wireGeo.setAttribute('position',new T.Float32BufferAttribute(wiring,3))
  root.add(new T.LineSegments(wireGeo,new T.LineBasicMaterial({color:0x15171c,opacity:.69,transparent:true})))
  boxes(root,std(0x252a34,.723,.139),dark,false)
  boxes(root,std(0xc4c9cb,.54,.32),bright,true)
  boxes(root,std(0x7b8084,.8,.094),concrete,true)
  boxes(root,std(0x1e3242,.247,.43,{emissive:0x63432c,emissiveIntensity:.42}),shop,false)
  boxes(root,this.lights,lamps,false)
  boxes(root,std(0x4d535a,.522,.6),poles,false)
  boxes(root,std(0x717984,.688,.37),roof,false)
  boxes(root,basic(new T.Color(2.631,.035,.01)),neon,false)
  boxes(root,std(0xffffff,.61,.271,{map:containerPaint()}),containers,true)
  boxes(root,std(0xffffff,.491,.301),steel,true)
  boxes(root,std(0xffffff,.692,.394),struts,false)
  boxes(root,std(0x21242a),arrows,false)
  mesh(root,atlasGeometry(flags),this.signMaterial,0,0,0,false)
  const tank=new T.CylinderGeometry(.488,.501,1,24)
  instanced(root,tank,std(0xcec9ba,.692,.254),tanks,true)
  instanced(root,tank,std(0xb93a26,.61,.383),tankEnds,false)
 }
 update(light){
   for(let mat of this.facades)mat.emissiveIntensity=.06+light*1.23
   this.lights.color.setRGB(.86+2.16*light,.81+1.879*light,.73+1.623*light)
   this.signMaterial.color.setScalar(.623+.618*light)
 }
}

