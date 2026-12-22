import {T,mesh,instanced,std,group,box,vec} from './graphics.js'
import {bay,docks,industrial,circuit,runway,basement,skidpad,pass,roads} from './courses.js'
import {PI,TAU,cos,sin,rng,abs,max,min,hypot} from './math.js'

const ink=0x202734,steel=0x66727b,cream=0xe0e1d5,amber=0xffae20,orange=0xdd4723,cyan=0x2ebfb7,navy=0x164164
const half=PI/2
// Local x runs along a frontage. Positive z points toward the street.
function frame(a,x,z,yaw,y=0){
 const c=cos(yaw),s=sin(yaw)
 const pos=(u,v,w)=>[x+u*c+w*s,y+v,z-u*s+w*c]
 function put(color,u,v,w,width,height,depth,kind='beams',r=0,rx=0,rz=0){
   a.add(kind,color,...pos(u,v,w),width,height,depth,yaw+r,rx,rz)
 }
 function solid(u,v,w,width,height,depth,r=0){
   const [X,Y,Z]=pos(u,v,w)
   a.grid.add(X,Z,width,depth,yaw+r,Y-height*.5-.09,Y+height*.5)
 }
 function sign(str,u,v,w,width,height,bg,fg,r=0){
   a.sign(str,...pos(u,v,w),yaw+r,width,height,bg,fg)
 }
 function light(u,v,w){
   const [x,y,z]=pos(u,v,w)
   a.posts.push({x,y,z})
 }
 return {put,solid,sign,light,pos}
}
function beside(a,path,d,side,margin){
 const p=path.sample(d,side*(path.half+margin))
 return frame(a,p.x,p.z,-p.yaw-side*half,p.y)
}
function free(a,p,r){
 if(roads.some(k=>!k.opt.basement&&k.nearest(p.x,p.z).dist<k.half+r))return false
 const grid=a.grid.grid
 for(let x=Math.floor((p.x-r)/32);x<=Math.floor((p.x+r)/32);x++)for(let z=Math.floor((p.z-r)/32);z<=Math.floor((p.z+r)/32);z++){
    for(const o of grid.get(4096*x+z)||[]){
      if(o.top<-.15)continue
      const dx=p.x-o.x,dz=p.z-o.z
      if(abs(o.c*dx-o.s*dz)<o.hw+r&&abs(o.s*dx+o.c*dz)<o.hd+r)return false
    }
 }
 return true
}

export function downtown(a){
 const random=rng(998)
 const stores=[['MINATO   /   MART','#146358'],['R32    COFFEE','#563b2f'],['光    CAMERA','#9b302b'],['港食堂   •   DINER','#222737'],['BAY     EXPRESS','#1a4f89'],['MOTOR   SUPPLY','#bc3b17'],['スタジオ    86','#7b3952'],['TYRE   GARAGE','#191a1c']]
 const leaves=[]
 for(let s of [-1,1])for(let d=14;d<bay.length;d+=18.2){
   const p=bay.sample(d,s*(bay.half+13.2))
   if(p.x>267||p.z>612||p.x>90&&p.x<213&&p.z>97&&p.z<346||p.x>42&&p.x<99&&p.z>184&&p.z<251||!free(a,p,8.44))continue
   const {put,solid,sign,light}=beside(a,bay,d,s,13.2)
   const i=Math.floor(random()*stores.length),floors=1+Math.floor(random()*4),h=4.9+3.3*floors
   const paint=[0xbfc4bc,0x626a73,0xb27b60,0x918474][i%4]
   const strip=[cyan,amber,orange,cream][i%4]
   put(paint,0,h/2-.1,0,15.1,h,7.7,'concrete');solid(0,h/2,0,15.12,h,7.78)
   put(steel,0,h,0,15.47,.37,8.1,'steel')
   put(cream,-4,h+1,1,3.1,2,2.7,'steel')
   put(ink,0,2.05,3.94,15,4.06,.24)
   for(let j=-3;j<=3;j++){
     put(j===0?navy:0x3a565a,j*2.04,1.76,4.11,1.91,2.85,.14)
     put(cream,j*2.04,2.45,4.195,1.915,.045,.029)
     if(j!==0){
        put(strip,j*2.04,1.06,4.22,1.83,.165,.03)
        for(let k=0;k<3;k++)put(random()<.47?0xf0be82:0xdde4d7,2.04*j-.67+.61*k,1.68,4.2,.47,.69,.044)
     }else put(cream,.72,1.28,4.28,.057,.54,.071)
   }
   for(let k=0;k<floors;k++){
     const v=6.37+k*3.27
     put(steel,0,v-1.39,3.92,15.25,.198,.53)
     for(let t=-2;t<=2;t++){
       put(ink,t*2.8,v,3.91,2.47,1.97,.134)
       put(random()<.18?0xe9b26b:0x334453,t*2.8,v,4.01,2.245,1.78,.096)
       put(steel,t*2.8,v,4.1,.072,1.84,.061)
     }
   }
   put(strip,0,3.35,4.73,15.2,.17,1.87,'steel',0,.096)
   put(cream,0,3.18,5.47,14.61,.054,.093,'light')
   put(ink,0,4.42,4.171,14.8,1.7,.6)
   sign(stores[i][0],0,4.42,4.5,14.59,1.56,stores[i][1])
   put(ink,6.62,6.87,5.18,.184,1.19,2.72)
   for(let j of [-1,1])sign('24 H',6.62+j*.104,6.87,5.28,2.43,1.05,stores[i][1],'#ffffff',j*half)
   put(0x919082,0,.014,5.61,15.9,.224,3.77,'concrete')
   light(0,3.12,5.5)
   // Illuminated vending machine, small pavement sign and open shop steps.
   put(i%2?0xb72e23:navy,-6.02,1.13,4.8,1.45,2.02,.89,'steel')
   put(ink,-6.02,.712,5.254,.94,.195,.04)
   for(let z=0;z<3;z++){
      put(0xfffbd7,-6.02,1.16+z*.331,5.26,1.266,.285,.02,'light')
      for(let t=0;t<7;t++)put([navy,orange,cyan,amber][(t+z)%4],-6.53+t*.168,1.16+z*.331,5.285,.094,.204,.03)
   }
 }
 for(let s of [-1,1])for(let d=10;d<bay.length;d+=12.65){
   const p=bay.sample(d,s*(bay.half+2.46))
   if(!free(a,p,1.72))continue
   const {put,solid,pos,sign}=beside(a,bay,d,s,2.46)
   const t=random()
   if(t<.35){
      put(0x828384,0,.28,0,2.41,.74,1.43,'concrete')
      put(0x654737,0,2,0,.31,4.1,.31,'drums')
      for(let i=0;i<6;i++)leaves.push([...pos(random()*2.25-1,4.1+random()*1.7,random()*1.61-.79),1.36,1.26,1.45,random()*6,.25,.3,[0x41644d,0x587350,0x6c8041][i%3]])
      solid(0,1,0,2.34,2,1.34)
   }else if(t<.65){
      for(let k of [-1,1]){
        put(steel,k*.96,.311,0,.123,.731,.69)
        put(ink,k*.96,.701,-.29,.097,.771,.096)
      }
      for(let k=-1;k<=1;k++){
        put(0x9a6541,0,.612,.204*k,2.373,.088,.184)
        put(0x9a6541,0,.891+.112*k,-.277,2.373,.092,.075)
      }
      solid(0,.54,0,2.37,1.08,.64)
   }else if(t<.79){
      put(steel,0,1.61,0,.089,3.3,.11)
      put(navy,0,3.02,0,2.37,.769,.128)
      sign('BUS   /   03',0,3.02,.072,2.34,.73,'#163960')
      put(cream,0,2.44,0,1.15,.239,.25,'light')
      solid(0,1,0,.165,2,.176)
   }else for(let k=-1;k<=1;k++){
      put(steel,k*1.38,.44,0,.137,.989,.137,'drums')
      put(amber,k*1.38,.784,0,.145,.114,.145,'drums')
      solid(k*1.38,.42,0,.142,.84,.142)
   }
 }
 instanced(a.root,new T.IcosahedronGeometry(1,1),std(0xffffff,.9,.01),leaves,true)
 for(const d of [31,194,428,735,936,1178,1376]){
    for(let k=-7;k<=7;k++){
       const p=bay.sample(d,k*1.398)
       a.add('lines',cream,p.x,bay.level+.026,p.z,.744,.008,3.621,-p.yaw)
    }
    for(let s of [-1,1]){
      const p=bay.sample(d+3,s*(bay.half+1.28))
      if(!free(a,p,.39))continue
      const {put,solid}=frame(a,p.x,p.z,-p.yaw)
      put(steel,0,3,0,.199,6,.215,'steel')
      put(ink,-s*2.8,5.96,0,5.73,.154,.179)
      put(ink,-s*4.9,5.61,0,1.96,.828,.47)
      for(let j=-1;j<=1;j++)put(j===-1?0x28eb93:0x4a3939,-s*4.9+j*.59,5.6,.256,.374,.415,.11,j===-1?'light':'beams')
      solid(0,1,0,.251,2,.25)
    }
 }
}


export function dockside(a){
 // Straddle carriers parked along the loading lanes, with hanging spreaders.
 for(let s of [-1,1])for(let d=23;d<docks.length;d+=63.7){
   const p=docks.sample(d,s*(docks.half+11.28))
   if(!free(a,p,7.52))continue
   const {put,solid,sign,light}=beside(a,docks,d,s,11.28)
   const col=s===1?0xc35a27:0x26617b
   for(let k of [-1,1]){
     put(col,0,1.372,k*3.12,11.74,1.143,.933,'steel')
     for(let j of [-1,1]){
        put(col,4.481*j,7.1,3.12*k,.771,12.42,.87,'steel')
        put(amber,j*4.481,2.45,3.12*k,.795,.474,.909)
        put(steel,j*3.41,11.231,3.12*k,.298,4.5,.295,'beams',0,0,-j*.535)
        for(let pair=0;pair<2;pair++)put(ink,(4.92-1.46*pair)*j,.741,k*3.12,1.638,1.282,1.638,'drums',0,half)
     }
     solid(0,6,3.12*k,11.721,12,1.398)
     put(col,0,13.11,3.12*k,12.17,1.124,1.12,'steel')
     for(let j=-5;j<6;j++)put(amber,j,14.123,3.12*k,.085,1.091,.087)
     put(amber,0,14.603,3.12*k,11.63,.09,.09)
     put(steel,k*4.35,13.01,0,1.441,1.36,6.41)
     for(let j of [-1,1])put(ink,k*3.9,10.28,j*1.03,.053,5.38,.065)
   }
   put(amber,0,7.53,0,10.2,.852,2.786,'steel')
   put(cream,3.38,11.887,3.981,2.148,2.097,1.865,'steel')
   put(navy,3.38,11.981,4.921,1.947,1.203,.075)
   put(cream,0,12.5,3.453,3.21,.163,.241,'light');light(0,11.817,3.66)
   sign('07  /  CARGO',0,13.18,3.71,6.66,.9,'#1a3548')
 }
 // Low warning rails and lane identification.
 for(let d=13,i=0;d<docks.length;d+=16.7,i++){
    const side=i%2?1:-1,p=docks.sample(d,(docks.half+3.9)*side)
    if(!free(a,p,3.21))continue
    const {put,sign,solid}=beside(a,docks,d,side,3.9)
    put(ink,0,.42,0,5.91,1.07,.789,'concrete');solid(0,.45,0,5.92,1.03,.79)
    for(let j=-3;j<=3;j++)put(amber,j*.835,.456,.407,.382,.84,.03,'beams',0,0,.334)
    for(let k of [-1,1])put(0xff9011,k*2.57,1.039,0,.173,.261,.184,'light')
    if(i%3===0){
       put(steel,0,2.071,0,.129,3.198,.129)
       sign('PIER  07     /     '+(i%2?'EAST':'WEST'),0,3.452,.157,5.82,1.252,'#245162')
    }
 }
 for(let i=0;i<21;i++){
   const {put,solid,light}=frame(a,785,189+22*i,-half)
   put(ink,0,.357,0,.846,.986,.845,'drums')
   put(amber,0,.903,0,1.246,.245,1.246,'drums');solid(0,.46,0,1.06,1,1.06)
   put(steel,4,3.33,0,.191,6.786,.216)
   put(0xffbb60,4,6.724,0,.778,.38,1.225,'light');light(4,6.381,.42)
 }
 for(const [x,z,r] of [[825,352,-half],[496,710,PI]]){
   const {put,sign}=frame(a,x,z,r)
   put(ink,0,1.44,0,201,7.691,31,'steel')
   put(0x813d31,0,-1,0,202,2.06,31.16)
   put(cream,0,5.47,0,202,.382,31.17)
   for(let j=-6;j<5;j++)for(let k=0;k<3;k++){
     put([0x9a4228,0x465968,0x1a4752,0xaf9a65][(j+6+k)%4],j*13.2,7.213+k*3.15,0,12.938,3.013,26,'steel')
   }
   for(let j=0;j<5;j++){
      put(cream,74,7.609+3.182*j,0,17.88,3.3,26)
      put(navy,74,7.93+3.182*j,13.11,15.541,1.27,.35)
   }
   put(orange,83,23,0,6,8.086,7)
   put(steel,66,26,0,.314,11.7,.34)
   put(orange,66,31.85,0,.387,.592,.413,'light')
   sign('MINATO     LINE',55,3,15.59,26,2.11)
 }
}

export function pipeway(a){
 // Pipe bridges have no road-level collision between their legs.
 for(let d=99,j=0;d<industrial.length;d+=182,j++){
   const p=industrial.sample(d)
   if([-1,1].some(k=>!free(a,industrial.sample(d,k*15.78),1.78)))continue
   const {put,solid,light,sign}=frame(a,p.x,p.z,-p.yaw)
   for(let s of [-1,1]){
     for(const z of [-1.36,1.36]){
        put(steel,15.78*s,4.32,z,.44,8.76,.42,'steel')
        put(amber,15.78*s,1.264,z,.52,2.72,.52)
        put(steel,0,7.87,z,32.12,.32,.39)
        put(steel,0,10.35,z,32.12,.31,.37)
        for(let k=-6;k<6;k++)put(steel,1.31+k*2.632,9.11,z,.216,3.563,.211,'beams',0,0,k%2?.838:-.838)
     }
     solid(15.78*s,4,0,.59,8,3.29)
     put(0xffbd63,13.16*s,7.64,0,3.342,.169,.494,'light');light(12*s,7.316,0)
     put(0xff4724,15.78*s,10.671,0,.348,.52,.366,'light')
   }
   for(let k=-1;k<2;k++){
      put(k===0?0xbb6650:0xbbb8a8,0,8.764,k*.84,.744,35.6,.744,'drums',0,0,half)
      for(let h=-3;h<=3;h++)put(ink,h*5.34,8.764,k*.84,.801,.149,.801,'drums',0,0,half)
   }
   sign('KEIHIN    /    UNIT  '+String(j+1).padStart(2,'0'),0,8.986,1.646,12,1.966,'#293948','#ffcc58')
 }
 for(let s of [-1,1])for(let d=6,i=0;d<industrial.length;d+=6,i++){
   const p=industrial.sample(d,s*(industrial.half+2.8))
   if(!free(a,p,1.89))continue
   const {put,solid}=beside(a,industrial,d,s,2.8)
   put(0x878c91,0,.659,0,6.127,.31,.147)
   put(steel,0,.351,0,.181,.817,.207)
   put(i%6?cream:amber,0,.827,.079,.106,.102,.082,'light')
   solid(0,.452,0,6.04,.837,.193)
 }
}


export function circuitEdge(a){
 for(let s of [-1,1])for(let d=3,j=0;d<circuit.length;d+=5.65,j++){
    const p=circuit.sample(d,s*(circuit.half+5.94))
    if(!free(a,p,2.65))continue
    const {put,sign,solid}=beside(a,circuit,d,s,5.94)
    put(cream,0,.39,0,5.819,.847,.477,'concrete');solid(0,.39,0,5.766,.908,.496)
    put(steel,0,1.944,0,.108,2.77,.112)
    put(steel,0,3.64,.185,.094,.83,.1,'beams',0,.48)
    for(let k=0;k<5;k++)put(steel,0,1.164+k*.529,0,5.77,.031,.025)
    for(let j=-1;j<=1;j++)put(steel,j*1.91,2.13,0,.018,2.63,.023)
    if(j%3===0)sign(['WEST   /   05','DRIFT   DISTRICT','SIDEWAYS','西    MOTORSPORT'][Math.floor(j/3)%4],0,.46,.257,5.55,.698,j%2?'#bd3624':'#202636')
    if(j%11===0){
       put(orange,0,2.45,.15,1.99,.966,.14)
       sign('ZONE   '+(Math.floor(j/11)+1),0,2.45,.24,1.904,.713,'#a53621')
    }
 }
 for(const d of [14,287,462,695,921,1180,1390]){
   const side=d===14?-1:1
   const p=circuit.sample(d,side*21.8)
   if(!free(a,p,4.81))continue
   const {put,sign,solid}=beside(a,circuit,d,side,12.52)
   put(cream,0,1.767,0,5.872,3.682,4.718,'concrete')
   put(navy,0,4.714,0,5.92,2.167,4.812,'steel')
   for(let k=-2;k<3;k++)put(cream,k*1.371,4.714,2.45,.103,2.167,.157)
   put(orange,0,5.89,0,6.83,.257,5.62,'steel')
   solid(0,2.96,0,6,6,4.77)
   sign('RACE    CONTROL',0,3,2.39,5.66,.819,'#213e52')
 }
 // Start lights and painted starting boxes.
 const start=circuit.sample(35)
 const {put}=frame(a,start.x,start.z,-start.yaw)
 put(ink,0,5.44,.151,5.77,.986,.841)
 for(let i=-2;i<=2;i++)put(0x5dff76,i*1.057,5.438,.582,.62,.623,.076,'light')
 for(let n=0;n<8;n++){
    const p=circuit.sample(26-n*8.8,(n%2?1:-1)*3.31)
    const {put}=frame(a,p.x,p.z,-p.yaw)
    put(cream,0,.125,0,3,.009,.102,'lines')
    for(let k of [-1,1])put(cream,1.45*k,.125,.683,.1,.009,1.31,'lines')
 }
}

export function basementDetail(a){
 const blue=0x167c91,green=0x1cb99b
 // Hanging wayfinding follows the lap, exit markers face back toward the ramp.
 for(let i=0;i<8;i++){
    const p=basement.sample(13+i*basement.length/8)
    const {put,sign}=frame(a,p.x,p.z,-p.yaw,-6)
    put(ink,0,3.968,0,7.214,1.041,.218)
    for(let k of [-1,1])put(steel,2.99*k,4.878,0,.054,1.11,.073)
    sign('B2   /   '+(i<4?'EAST':'WEST')+'   '+(i+1)+'    ↑',0,3.975,.121,7.11,.96,i<4?'#14677c':'#ac6024')
    sign('EXIT    /    出口',0,3.975,-.12,7.11,.958,'#166451','#fffce5',PI)
    put(i<4?0x73d5ff:0xffaf4e,0,3.424,0,7.164,.067,.232,'light')
    for(let j=0;j<3;j++)for(let k of [-1,1])put(cream,k*.614,.047,j*1.46,1.591,.012,.232,'lines',-k*.678)
 }
 for(let side of [-1,1]){
   const {put,sign,solid}=frame(a,side>0?204.31:93.69,198,-side*half,-6)
   for(let i=-7;i<=7;i++){
      const x=i*11.08
      put(i%2?green:blue,x,3.52,.03,10.91,.291,.163)
      put(cream,x,4.21,.24,4.67,.13,.281,'light')
      put(steel,x+4.76,2.661,.147,.296,5.44,.475)
      if(i%4===0){
        put(orange,x,1.54,.387,.863,1.282,.291)
        put(cream,x,1.817,.552,.592,.268,.03)
        put(0xf83309,x,2.29,.4,.145,.215,.144,'light')
      }
   }
 }
 for(const [x,z,rot] of [[110,282,PI],[178,282,PI],[149,113,0]]){
   const {put,sign,solid}=frame(a,x,z,rot,-6)
   put(steel,0,1.984,0,9.66,4.115,3.119,'steel');solid(0,1.983,0,9.66,4,3.12)
   put(ink,0,1.487,1.603,4.747,2.923,.158)
   for(let k of [-1,1]){
      put(cream,1.112*k,1.399,1.721,2.111,2.778,.09)
      put(blue,1.112*k,1.843,1.782,1.511,.276,.059)
      put(amber,k*3.481,.518,2.5,.184,1.061,.187,'drums')
   }
   put(0x8dffdc,0,3.926,1.828,5.28,.11,.211,'light')
   sign('LIFT    /    B2',0,3.423,1.724,5.241,.867,'#156360')
 }
 // Dedicated exit route from the back wall, independent of race chevrons.
 for(let j=0;j<7;j++){
    const p=frame(a,144,254+3.77*j,PI,-6)
    for(let k of [-1,1])p.put(green,k*.787,.054,0,2.098,.015,.385,'lines',-k*.672)
 }
}

export function southPad(a){
 // Numbered radial stations leave the whole pad free for a donut or figure eight.
 for(let i=0;i<24;i++){
   const yaw=i*TAU/24,x=-272+sin(yaw)*80,z=518+cos(yaw)*80
   if(!free(a,{x,z},2.5))continue
   const {put,solid,sign}=frame(a,x,z,yaw+PI)
   put(ink,0,.726,0,.093,1.531,.102)
   put(i%3?cream:amber,0,.536,0,.222,.623,.222)
   put(ink,0,1.167,0,3.04,.957,.157)
   sign(String((i*15+180)%360).padStart(3,'0')+'°',0,1.175,.093,3,.891,'#29313a','#ffdd79')
   solid(0,.796,0,.211,1.614,.213)
   put(0xffb831,0,1.714,0,.384,.117,.148,'light')
 }
 for(let side of [-1,1])for(let j=1;j<=15;j++){
    const x=-272+side*j*5
    a.add('lines',j%2?cream:amber,x,.046,518,.126,.015,j%2?1.3:3.08)
 }
 for(let j=-2;j<=2;j++){
   const {put,solid,sign}=frame(a,-284+j*11.8,603.5,PI)
   const col=j%2?0xd44735:navy
   put(col,0,3.486,0,10.978,.352,9.581,'steel')
   for(let k of [-1,1]){
     put(col,k*2.67,3.948,0,5.689,.171,9.5,'steel',0,0,-k*.145)
     for(let v of [-1,1]){
       put(steel,5.165*k,1.674,v*4.35,.119,3.557,.129)
       solid(5.165*k,1.69,v*4.35,.164,3.43,.17)
     }
     for(let n=0;n<4;n++)put(ink,3.77*k,.148+n*.267,2.211,.906,.25,.906,'drums')
   }
   put(cream,0,3.238,3.853,8.72,.096,.16,'light')
   sign(['TYRES','SETUP','TELEMETRY','BRAKES','SERVICE'][j+2],0,3.59,4.811,8.122,.81,'#1e2733')
   put(col,1.132,.65,1,2.41,1.27,.995,'steel')
   for(let y of [.3,.54,.78,1.02])put(steel,1.11,y,1.53,2.124,.054,.062)
   put(ink,.577,1.765,1,1.06,.741,.139)
   put(0x69a0c2,.577,1.774,1.08,.966,.616,.028,'light')
   solid(1.132,.65,1,2.416,1.26,1.01)
 }
 for(let i=1;i<=4;i++){
   const {put,sign}=frame(a,-188,518+13*i,-half)
   put(ink,0,1.036,0,2.77,.862,.162)
   for(const k of [-1,1])put(steel,k,.432,0,.074,.946,.074)
   sign(i*13+' m',0,1.046,.095,2.609,.812)
 }
}


function retiredJet(a,x,z,yaw,paint,broken){
 const {put,solid,sign}=frame(a,x,z,yaw)
 const root=group(a.root,x,0,z);root.rotation.y=yaw
 const worn=std(0xb7b7ac,.74,.21,{side:T.DoubleSide}),stripe=std(paint,.8,.17,{side:T.DoubleSide})
 const hull=new T.LatheGeometry([[0,-17.3],[.59,-17.01],[1.29,-15.89],[1.78,-14.27],[1.94,-12.05],[1.964,8.79],[1.77,11.442],[1.35,13.757],[.68,16.119],[.044,17.548]].map(([x,y])=>new T.Vector2(x,-y)).reverse(),36)
 const body=mesh(root,hull,worn,0,3.32,0)
 body.rotation.x=-half
 solid(0,3.06,0,3.853,4.26,30.81)
 // Airfoil sections narrow toward the tips, with the rear spar swept back.
 function wing(rows,mat){
    const pos=[],index=[]
    for(let [u,y,z,chord,depth] of rows){
      const k=pos.length/3
      for(let i=0;i<=12;i++){
        const t=i*TAU/12
        pos.push(u,y+depth*sin(t),z+chord*cos(t))
        const j=k+i
        if(k&&i)index.push(j-14,j-1,j,j,j-13,j-14)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals()
    mesh(root,g,mat)
 }
 for(let s of [-1,1]){
    wing([[s*1.11,2.71,0,4.112,.487],[s*5.6,2.72,1.096,2.706,.275],[s*12.83,3.38,4.421,1.772,.13],[s*16.41,3.89,6.324,.817,.104],[s*16.63,4.84,6.54,.529,.049]],worn)
    wing([[s*.46,3.91,13.52,2.51,.23],[s*6.89,4.34,16.52,.893,.066]],stripe)
    put(ink,s*1.217,4.16,-14.752,.112,.704,2.64,'beams',-s*.624,.251)
    put(paint,1.964*s,3.436,-1.44,.064,.371,21.18)
    for(let j=0;j<23;j++)if(j!==6&&j!==18){
       put(j%6===3?0x11141b:0x233a41,1.924*s,3.861,j*.893-11.181,.087,.441,.329)
       if(j%3===1)put(0x936a47,1.939*s,3.592,j*.893-11.214,.036,.422,.043)
    }
    for(let j of [-11.778,8.04]){
       put(steel,s*1.941,3.59,j,.091,1.87,1.113)
       put(cream,s*1.998,3.61,j,.09,1.714,.945)
       put(ink,s*2.066,4,j,.062,.337,.342)
    }
    if(!broken||s===1){
       put(cream,s*5.741,1.742,-1.685,2.131,3.32,2.131,'drums',0,half)
       put(ink,s*5.741,1.742,-3.381,1.811,.18,1.811,'drums',0,half)
       put(steel,s*5.741,1.742,-3.504,.34,.441,.34,'drums',0,half)
       for(let j=0;j<9;j++)put(0x58606b,s*5.741,1.742,-3.489,1.634,.065,.056,'beams',0,0,j*PI/9)
       solid(s*5.741,1.742,-1.685,2.14,2.16,3.3)
    }
    for(let j of [-1,1]){
      put(ink,s*2.194,.548,1.13+j*.57,1.103,.572,1.103,'drums',0,0,half)
      put(steel,s*2.194,1.6,1.11,.249,2.227,.257)
    }
    put(ink,s*.319,.47,-11.62,.94,.42,.94,'drums',0,0,half)
    put(steel,s*.148,1.093,-11.6,.121,1.309,.135)
 }
 const fin=new T.Shape()
 fin.moveTo(5,15);fin.lineTo(10,17.8);fin.lineTo(10,15.1);fin.lineTo(4,9.1);fin.closePath()
 const tail=mesh(root,new T.ExtrudeGeometry(fin,{depth:.246,bevelEnabled:false}),stripe,-.123,0,0)
 tail.quaternion.setFromAxisAngle(vec(1,1,1).normalize(),TAU/3)
 for(let k of [-1,1])sign('HAMA',k*2.013,3.1,-5,5.34,.861,'#aaaba1','#2c464c',k*half)
}
export function apron(a){
 retiredJet(a,-607,456,-1.88,0x962e25,false)
 retiredJet(a,-688,621,.849,0x2b5d68,true)
 for(let j=0;j<4;j++){
    const {put,solid,sign}=frame(a,-806+j*78,435,0)
    for(let s of [-1,1]){
       put(amber,21.41*s,5.28,0,.64,10.682,.68)
       put(ink,20.67*s,3.199,.08,.67,6.46,.71)
       put(0xfaaa2f,21.42*s,10.952,0,.37,.56,.371,'light')
       for(let k=0;k<6;k++)put(amber,20.67*s,.471+k,.086,.69,.571,.74)
    }
    for(let n=-19;n<=19;n++)put(steel,n,5.71,-.554,.052,11.1,.19)
    put(cream,0,10.93,.14,31.24,.2,.44,'light')
    sign('CLOSED    /    0'+(j+1),0,3.4,.445,9.76,1.23,'#6b3929')
    for(let k of [-1,0,1]){
       put(0x8a8c87,6.8*k,.53,1.5,6.58,1.117,.77,'concrete')
       solid(6.8*k,.54,1.5,6.58,1.124,.77)
    }
 }
 // Tire islands on the outside of the cone course, beyond both slalom lanes.
 for(let d=30,j=0;d<runway.length;d+=31.3,j++){
    const side=j%2?1:-1,p=runway.sample(d,side*(runway.half+2.25))
    if(!free(a,p,1.75))continue
    const {put,solid,sign}=beside(a,runway,d,side,2.25)
    for(let n=-1;n<=1;n++)for(let k=0;k<4;k++){
       put(k===3?(j%2?orange:cream):ink,n*.989,.15+k*.259,0,.98,.25,.98,'drums')
    }
    solid(0,.503,0,2.972,1.06,.994)
    put(steel,0,1.61,0,.071,1.37,.082)
    put(orange,0,1.976,0,2.02,.862,.137)
    sign('09   /   '+String(j+1).padStart(2,'0'),0,1.97,.077,1.97,.84,'#a43b1c')
 }
}

export function mountainFurniture(a){
 for(let s of [-1,1])for(let d=36,i=0;d<pass.length-54;d+=15.23,i++){
    if(d>1189&&d<1381)continue
    const {put,sign}=beside(a,pass,d,s,1.131)
    put(cream,0,.659,0,.137,1.397,.135)
    put(ink,0,1.127,0,.148,.282,.149)
    put(s===1?0xff5933:0xffc148,0,1.158,0,.16,.124,.155,'light')
    if(i%10===2&&s===1){
       const p=pass.sample(d)
       put(steel,0,1.36,-.374,.066,2.98,.084)
       put(navy,0,2.59,-.373,2.58,.818,.159)
       sign('峠   '+Math.round(p.y)+' m',0,2.59,-.284,2.55,.786,'#23494e')
    }
    if(i%17===1&&s===-1){
       put(orange,0,1.77,-.207,.118,3.621,.125)
       put(orange,0,3.54,-.167,1.174,.227,1.174,'drums',.593,half)
       put(0x7e989d,.062,3.54,-.049,1.052,.222,1.052,'drums',.593,half)
    }
 }
 for(let [d,rev] of [[1206,0],[1368,PI]]){
    const p=pass.sample(d)
    const {put,sign}=frame(a,p.x,p.z,-p.yaw+rev,p.y)
    for(let k of [-1,1]){
       put(0x737472,k*10.97,4.389,0,4.079,9.48,4.949,'concrete')
       for(let j=0;j<7;j++)put(j%2?ink:amber,9.242*k,.63+j*.64,2.499,.44,.775,.061,'lines')
       put(0x70ffc1,7.266*k,6.465,2.564,.718,.391,.197,'light')
    }
    put(0x7e827c,0,8.724,0,25.96,3.289,5,'concrete')
    put(0x474f4b,0,10.368,0,26.31,.389,5.315,'steel')
    sign('赤根    /    AKANE   TUNNEL',0,8.688,2.564,13.133,1.76,'#214743')
 }
}
