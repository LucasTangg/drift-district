import {T,group,vec,plane,mesh,box,boxes,instanced,std,basic,texture,environment,sunlight,blot} from './graphics.js'
import {reflector,texture as sample,screenUV,vec2,uniform} from '../vendor/three.tsl.js'
import {rng,sin,cos,PI,clamp,lerp,damp} from './math.js'

export function surface(key,u=1,v=1){
 const map=new T.TextureLoader().load('./textures/'+key+'.webp')
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(u,v);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
 return map
}
export function caption(str,color='#eee',bg='',w=768,h=172,size=108,ital=true){
 return texture(w,h,(c)=>{
   if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
   c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
   c.font=(ital?'italic 900 ':'700 ')+size+'px "Barlow Condensed", sans-serif'
   c.fillText(str,w*.5,h*.46,w*.94)
 })
}
function workshopWindow(){
 return texture(1024,512,(c,w,h)=>{
  const r=rng(477)
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#658fb0');g.addColorStop(.43,'#c8d5d8');g.addColorStop(.7,'#ffcd91');g.addColorStop(1,'#ff9c65');c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<3500;i++){
   c.fillStyle=r()<.6?'#fff2':'#191d2811'
   c.fillRect(r()*w,r()*h,1+r()*2,1+r()*8)
  }
  for(let l of [0,1]){
   let x=0
   while(x<w){
    const bw=25+r()*123,y=236+r()*185+75*l
    c.fillStyle=l?'#313948':'#596978';c.fillRect(x,y,bw,h-y);c.fillRect(x+6,y-r()*18,bw*.52,20)
    c.fillRect(x+bw*.78,y-r()*55,2,62)
    for(let y0=y+12;y0<h;y0+=15)for(let i=x+5;i<x+bw-7;i+=11){
     c.fillStyle=r()<.25?'#ffdcaf':'#1d283154';c.fillRect(i,y0,7,8)
    }
    x+=bw
   }
  }
  for(let k=0;k<5;k++){
   c.strokeStyle='#213342';c.lineWidth=k===3?3:1.6;c.beginPath();c.moveTo(0,63+k*16);c.quadraticCurveTo(611,250+k*7,1024,19+26*k);c.stroke()
  }
  c.fillStyle='#243242';c.fillRect(744,56,10,456);c.fillRect(669,129,151,9)
  for(let i=0;i<6;i++)c.fillRect(686+i*22,105,5,35)
 })
}
export function makeWorkshop(scene,{quality=2}={}){
 const root=group(scene),L=PI/2,r=rng(7721)
 const studio=environment(true)
 scene.environment=studio;scene.background=new T.Color(0x111522);scene.environmentIntensity=.84
 scene.fog=new T.FogExp2(0x313646,.026)
 const hemi=new T.HemisphereLight(0xdce9ff,0xb4a59b,.65);root.add(hemi)
 const sun=sunlight(scene,5,9,-5,1.86,0xffebd2,6.5)
 const fill=new T.DirectionalLight(0x8cbfff,1.27);fill.position.set(-5,3,5);root.add(fill)
 const rim=new T.SpotLight(0xe2f5ff,110,17,.94,.72,2)
 rim.position.set(-2,4.77,-1.3);root.add(rim)
 const lamps=[]
 function bulb(x,y,z,col,intensity,distance){
  const lamp=new T.PointLight(col,intensity,distance,2)
  lamp.position.set(x,y,z);lamp.userData.base=intensity;root.add(lamp);lamps.push(lamp)
 }
 bulb(3,2.52,5.95,0xffae69,41,8)
 bulb(5.8,2.9,-3.5,0xff7440,55,7)
 bulb(-3.9,2,5.8,0x83aeff,51,8)
 const arr={beams:[],black:[],grey:[],zinc:[],paint:[],safety:[],tools:[],glass:[],orange:[],white:[],warm:[],red:[],slats:[],chalk:[],rubber:[],ao:[]}
 const mat={
   beams:std(0x303339,.43,.58),black:std(0x10141b,.61,.29),grey:std(0x494e55,.42,.48),
   zinc:std(0x838890,.38,.78),paint:std(0x232f3c,.38,.31),safety:std(0xc38d37,.6,.19),tools:std(0xac231e,.39,.43),glass:std(0x1a3543,.14,.68),
   orange:std(0xc35127,.52,.25),white:basic(new T.Color(3.9,4.7,5.55)),warm:basic(new T.Color(4,2.8,1.67)),
   red:basic(new T.Color(2.1,.06,.018)),slats:std(0x424751,.55,.45),chalk:std(0xbbc1bb,.57,.16),rubber:std(0x17181c,.85),
   ao:basic(0x06080c,{transparent:true,opacity:.59,map:blot(),depthWrite:false})
 }
 const add=(key,...data)=>arr[key].push(data)
 const groundMap=surface('concrete',4,4)
 const floor=new T.MeshStandardNodeMaterial({color:0x666d77,roughness:.585,metalness:.18,map:groundMap})
 let reflect
 if(quality>0){
   reflect=reflector({resolutionScale:quality===2?.46:.32,generateMipmaps:true,bounces:false})
   const grain=sample(groundMap)
   reflect.uvNode=screenUV.flipX().add(vec2(grain.g.sub(.47).mul(.016),grain.r.sub(.45).mul(.058)))
   floor.emissiveNode=reflect.rgb.mul(grain.r.mul(.351).add(.019))
 }
 const slab=plane(root,floor,0,0,0,21,19,-L)
 if(reflect)slab.add(reflect.target)
 const wall=std(0x858894,.76,.17,{map:surface('metal',5,2)})
 const base=std(0x52535a,.88,.063,{map:surface('concrete',4,1)})
 const joint=std(0x272a31,.91,.03)
 const decalMap=texture(1024,128,(c,w,h)=>{
    c.fillStyle='#eac078';c.fillRect(0,0,w,h)
    for(let i=0;i<4700;i++)c.clearRect(r()*w,r()*h,r()*6,r()*3)
 })
 const boundary=std(0xb5a892,.82,.04,{transparent:true,opacity:.73,map:decalMap,depthWrite:false})
 function stripe(x,z,w,h){plane(root,boundary,x,.004,z,w,h,-L)}
 for(let i=-3;i<=3;i++){
    box(root,joint,i*2.86,.0004,0,.012,.001,17,false)
    box(root,joint,0,.0004,i*2.8,18,.001,.012,false)
 }
 for(let s of [-1,1]){
   stripe(1.94*s,0,.059,6.87)
   stripe(2.03*s,0,.019,6.87)
   stripe(0,3.39*s,3.89,.062)
   for(let j=-1;j<=1;j++)stripe(2.26*s,j*2.7,.52,.058)
   for(let j=-8;j<9;j++)add('black',3.76*s,.002,j*.3,.086,.004,.25)
 }
 const wheelshade=basic(0x030406,{transparent:true,opacity:.8,map:blot(),depthWrite:false})
 for(let x of [-.73,.73])for(let z of [-1.24,1.24])plane(root,wheelshade,x,.011,z,.741,.72,-L)
 // Recessed maintenance bay with expansion joints, bolt strips and a painted bay number.
 for(let s of [-1,1])for(let i=0;i<7;i++){
   const z=-2.15+.664*i
   add('grey',1.54*s,.006,z,.16,.011,.63)
   for(let j=0;j<14;j++)add('black',1.54*s,.015,z-.282+.043*j,.123,.005,.022)
 }
 const windowMat=basic(0xffffff,{map:workshopWindow()});windowMat.color.multiplyScalar(1.6)
 const poster=(g,tex,x,y,z,w,h,bright=.95)=>{
    const m=basic(0xffffff,{map:tex,transparent:true,depthWrite:false,side:T.DoubleSide})
    m.color.multiplyScalar(bright)
    return plane(g,m,x,y,z,w,h)
 }
 const logo=texture(1024,384,(c,w,h)=>{
   c.fillStyle='#15191f';c.fillRect(0,0,w,h)
   c.fillStyle='#fbc44e'
   for(let i=0;i<3;i++){c.beginPath();c.moveTo(52+i*69,240);c.lineTo(112+i*69,240);c.lineTo(190+i*69,75);c.lineTo(130+i*69,75);c.fill()}
   c.font='italic 900 196px "Barlow Condensed",sans-serif';c.fillStyle='#ebe8dc';c.fillText('DISTRICT',335,240,607)
   c.fillStyle='#fbc44e';c.font='bold 40px sans-serif';c.fillText('自 動 車 整 備       //       MOTOR WORKS',69,320,870)
 })
 function bay(yaw,distance,span,id){
   const g=group(root);g.rotation.y=yaw;g.translateZ(-distance)
   const b=(m,x,y,z,w,h,d)=>box(g,m,x,y,z,w,h,d,false)
   b(wall,0,3.3,-.24,span,6.7,.21);b(base,0,.728,-.08,span,1.47,.2)
   b(mat.paint,0,.75,.046,span,1.07,.054)
   b(mat.safety,0,1.38,.027,span,.045,.066)
   const local=(key,x,y,z,w,h,d,rx=0,rz=0)=>{
     const p=vec(x,y,z-distance).applyAxisAngle(vec(0,1,0),yaw)
     add(key,p.x,p.y,p.z,w,h,d,yaw,rx,rz)
   }
   for(let i=-3;i<=3;i++){
     const x=i*3
     local('beams',x,3,.11,.247,6,.321)
     local('grey',x,2.92,.273,.264,5.84,.038)
     local('black',x,.54,.328,.33,1.08,.109)
     for(let j=0;j<5;j++)local('safety',x,.16+j*.19,.39,.29,.086,.021,0,-.26)
     for(let dz of [0,1])local('zinc',x+.183+dz*.074,2.213,.116,.036,3.99,.036)
   }
   for(let y of [2.61,4.18,5.66]){
    local('beams',0,y,.18,span,.179,.21)
    local('zinc',0,y-.056,.304,span,.029,.026)
   }
   for(let y of [3.94,4.06])local('orange',0,y,.334,span,.058,.063)
   function window(x,y,w,h){
     plane(g,windowMat,x,y,.058,w,h)
     for(let j=0;j<=7;j++)local('black',x-w*.5+w*j/7,y,.143,.052,h+.107,.075)
     for(let j=0;j<=3;j++)local('black',x,y-h*.5+h*j/3,.153,w+.083,.061,.081)
     local('beams',x,y-h*.5,.204,w+.201,.096,.147)
   }
   if(id===0){
     // Hydraulic lift to the side of a partly lowered steel roller shutter.
     for(let i=-2;i<=2;i++)window(3*i+1.49,4.86,2.74,1.19)
     b(mat.black,-1.5,1.88,.358,5.59,3.77,.312)
     for(let j=0;j<34;j++)local('slats',-1.5,.088+j*.104,.547,5.31,.088,.076)
     local('black',-1.5,3.68,.533,5.6,.248,.319)
     local('warm',-1.5,3.526,.811,3.75,.049,.092)
     poster(g,logo,-1.5,2.36,.607,3.68,1.217,.864)
     for(let x of [1.51,4.43,7.46])window(x,2.64,2.57,1.86)
     for(let x of [-5.25,1.83]){
       local('tools',x,1.824,1.3,.34,3.65,.429)
       local('black',x,1.697,1.549,.21,3.33,.07)
       local('zinc',x,1.723,1.605,.044,3.29,.062)
       local('safety',x,.39,1.55,.463,.332,.31)
       local('beams',x,.116,1.34,.649,.212,.78)
     }
   }else{
     for(let x=-7.5;x<=7.5;x+=3){
       window(x,4.897,2.64,1.158)
       if(x<1||x>=6)window(x,2.967,2.64,1.37)
     }
     const signMap=caption('港 湾  /  03','#eee8de','#2b333a',600,156,116,false)
     poster(g,signMap,4.49,3.02,.34,2.52,.703,.87)
   }
   if(id===1){
     b(mat.paint,1.52,1.3,.35,2.35,2.6,.24)
     b(mat.glass,1.52,1.83,.482,1.81,.758,.054)
     for(let x of [.635,1.5,2.41])local('grey',x,1.827,.524,.048,.818,.066)
     local('zinc',.771,1.225,.517,.327,.054,.063)
     local('red',1.52,2.799,.408,.703,.15,.08)
     poster(g,caption('EXIT','#fff','',256,87,68),1.52,2.799,.459,.619,.155)
     for(let [x,label,bg] of [[-3.21,'D R I F T','#a6371f'],[3.15,'走 り 屋','#14171a']]){
       const tex=texture(192,1024,(c,w,h)=>{
         c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle='#eee9d8';c.textAlign='center'
         const a=label.split(' ');c.font='bold 126px "Barlow Condensed",sans-serif'
         a.forEach((t,i)=>c.fillText(t,w/2,231+i*(595/a.length)))
         c.fillStyle='#ffbf39';c.fillRect(25,h-137,143,15)
         c.font='italic 900 53px "Barlow Condensed", sans-serif';c.fillText('DD',w/2,h-50)
       })
       poster(g,tex,x,2.84,.601,.636,3.25,.66)
       local('black',x,4.493,.601,.804,.035,.04)
     }
   }
   for(let i=-2;i<=2;i++)local('white',i*3+1.5,4.131,.48,1.72,.041,.093)
 }
 bay(-L,8.5,16,0);bay(PI,7.86,18,1);bay(L,8.5,16,2);bay(0,7.86,18,3)
 // Roof trusses and suspended softbox rails.
 box(root,mat.black,0,5.92,0,18,.17,16,false)
 for(let i=-3;i<=3;i++){
   const x=i*2.65
   add('beams',x,5.6,0,.166,.377,16)
   for(let z of [-5.45,-.28,5.45]){
      add('black',x,4.625,z,.308,.114,3.826)
      for(let j of [-1,1]){
       add('white',x+j*.093,4.56,z,.078,.044,3.637)
       add('grey',x,5.087,z+j*1.47,.022,1.065,.022)
      }
   }
 }
 for(let z=-7;z<8;z+=3){
    add('beams',0,5.18,z,17,.16,.19)
    for(let i=-8;i<8;i++)add('grey',i+.5,5.38,z,.055,1.15,.057,0,0,(i%2?.991:-.991))
 }
 function bench(x,z,width,kind='tools'){
   add('black',x,.525,z,width,.995,.81)
   add('zinc',x,1.076,z,width+.081,.077,.87)
   for(let i=-1;i<=1;i++){
     let a=x+i*width/3
     for(let j=0;j<6;j++){
       add(kind,a,.179+j*.147,z-.416,width/3-.048,.135,.029)
       add('zinc',a,.209+j*.147,z-.446,width/3-.133,.02,.044)
     }
     for(let j=0;j<3;j++){
       let h=.124+r()*.23
       add(r()<.33?'orange':'grey',a+.18*(j-1),1.113+h*.5,z,.12,h,.167)
       add('black',a+.18*(j-1),1.14+h,z,.065,.056,.077)
     }
   }
   add('beams',x,1.73,z+.31,width,1.38,.132)
   for(let i=0;i<18;i++){
     let a=x-width*.423+i*width*.049
     add('zinc',a,1.849,z+.225,.026,.39+r()*.18,.035)
     add(i%3?'black':'tools',a,1.587,z+.225,.064,.171,.058)
   }
   add('grey',x,2.443,z+.166,width,.119,.556)
   add('warm',x,2.372,z-.094,width*.86,.033,.064)
 }
 bench(-1.418,6.817,3.562);bench(4.713,6.723,2.452,'paint');bench(-5.995,6.881,2.473,'grey')
 const tires=[],ribs=[],drums=[],rings=[]
 for(let [x,z,n] of [[3.06,5.87,4],[3.564,5.11,2],[6.269,-.246,4],[5.774,.448,3],[5.566,3.619,5],[-4.35,5.605,4],[-3.69,5.968,3],[-6.5,-3.2,5],[-5.84,-3.28,3],[.77,-6.46,4]]){
   for(let i=0;i<n;i++){
     const y=.13+i*.266
     tires.push([x,y,z,.692,.251,.692])
     for(let k=0;k<4;k++)ribs.push([x,y+.068-.046*k,z,.697,.014,.697])
   }
 }
 for(let [x,z] of [[6.128,2.715],[5.659,1.963],[-3.846,5.04],[-4.41,4.731],[6.89,-1.633],[-5.361,-3.77]]){
   drums.push([x,.472,z,.616,.943,.616])
   for(let i=0;i<4;i++)rings.push([x,.027+.294*i,z,.634,.03,.634])
 }
 const cylinder=new T.CylinderGeometry(.5,.5,1,38)
 instanced(root,cylinder,mat.rubber,tires);instanced(root,cylinder,mat.black,ribs,false)
 instanced(root,cylinder,mat.orange,drums);instanced(root,cylinder,mat.zinc,rings,false)
 for(let [key,items] of Object.entries(arr))boxes(root,mat[key],items,['beams','paint','tools'].includes(key))
 const ambient=basic(0x04060a,{transparent:true,opacity:.74,depthWrite:false,map:blot()})
 for(let [x,z] of [...tires,...drums].filter((a,i)=>i%2===0).map(a=>[a[0],a[2]]))plane(root,ambient,x,.011,z,1.9,1.9,-L)
 const mood={intensity:1,tone:'Neutral'}
 return {root,sun,mood,update(){
   const intensity=mood.intensity
   sun.intensity=1.69*intensity;rim.intensity=81*intensity;fill.intensity=1.16*intensity
   const cool=mood.tone==='Cool',warm=mood.tone==='Warm'
   sun.color.set(warm?0xffbd82:cool?0xa8c7fd:0xffeed8)
   rim.color.set(warm?0xffd1aa:cool?0xb7dcff:0xf5f8ff)
   scene.environmentIntensity=.785*intensity
   hemi.intensity=clamp(.42*intensity,.128,.88)
   for(let l of lamps)l.intensity=l.userData.base*intensity
 }}
}

