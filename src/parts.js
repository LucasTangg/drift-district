import {loadSticker,numbers} from './decals.js'
import {T,group,vec,box,boxes,plane,mesh,texture,blot,basic,std} from './graphics.js'
import {engineSwaps,turboCar} from './power.js'
import {PI,clamp,damp,lerp,sin,cos} from './math.js'

function weave(){
 const map=texture(128,128,(c)=>{
   for(let i=0;i<16;i++)for(let j=0;j<16;j++){
     const flip=(i+j)%4<2
     for(let t=0;t<8;t++){
       const val=31+(flip?13:0)+Math.round(sin(PI*t/7)*26)
       c.fillStyle='rgb('+val+','+val+','+(val+2)+')'
       c.fillRect(i*8+(flip?t:0),j*8+(flip?0:t),flip?1:8,flip?8:1)
     }
   }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(13,5)
 return map
}
function artwork(b,image,carbon){
 return texture(2048,624,(ctx,w,h)=>{
   ctx.fillStyle=b.paint;ctx.fillRect(0,0,w,h)
   if(b.finish==='Carbon'){
      ctx.save();ctx.scale(.31,.31);ctx.fillStyle=ctx.createPattern(carbon.image,'repeat');ctx.fillRect(0,0,w/.31,h/.31);ctx.restore()
   }
   ctx.globalAlpha=b.vinylOpacity*.01
   const path=(color,...pts)=>{
     ctx.beginPath();ctx.fillStyle=color
     for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1])
     ctx.fill()
   }
   let c=b.vinyl,black=b.secondary
   if(b.livery==='Vector'){
    path(black,0,210,792,411,1494,346,1254,403,2056,416,832,470,0,354)
    path(c,0,194,1130,461,596,430,0,289)
    path(c,0,430,1170,486,2048,408,2048,426,1171,523,0,469)
    for(let j=0;j<8;j++)path(black,948+j*49,412-j*5,990+j*49,412-j*5,1066+j*38,432,1030+j*38,432)
   }else if(b.livery==='Club sport'){
    ctx.fillStyle=black;ctx.fillRect(0,391,w,125)
    path(c,0,411,2048,411,2048,440,0,440)
    path(c,0,461,2048,461,2048,473,0,473)
    numbers(ctx,b,1002,389,105)
    ctx.font='italic 900 57px "Barlow Condensed", sans-serif';ctx.fillStyle=c;ctx.fillText('DISTRICT  //  WORKS',1062,552,344)
   }else if(b.livery==='Rising sun'){
    for(let j=0;j<13;j++){
      let a=PI*2*j/13
      path(c,666,462,666+1700*cos(a),462+1700*sin(a),666+1700*cos(a+.139),462+1700*sin(a+.139))
    }
    ctx.beginPath();ctx.arc(666,462,153,0,2*PI);ctx.fillStyle=c;ctx.fill()
   }else if(b.livery==='Twin stripe'){
     ctx.fillStyle=c;ctx.fillRect(0,395,w,54);ctx.fillRect(0,463,w,11)
   }else if(b.livery==='Checker fade'){
     path(black,0,180,2048,496,2048,557,0,385)
     ctx.save();ctx.transform(1,.15,-.33,1,96,177)
     for(let j=0;j<4;j++)for(let i=0;i<36;i++)if((i+j)%2){
        const r=31*(1-i/41)
        ctx.fillStyle=c;ctx.fillRect(i*62-r,j*59-r,2*r,2*r)
     }
     ctx.restore()
     numbers(ctx,b,1060,368,93,true)
   }else if(b.livery==='Mountain team'){
     path(black,0,370,265,294,411,350,584,229,896,405,1111,307,1567,451,2048,318,2048,584,0,584)
     path(c,280,432,584,229,889,402,643,307,711,375,564,273,474,352,517,297)
     path(c,0,524,2048,458,2048,497,0,546)
     numbers(ctx,b,1041,394,91)
   }else if(b.livery==='Touring works'){
     path(black,0,0,487,0,1270,497,2048,464,2048,624,0,624)
     for(let i=0;i<3;i++)path(c,-260+i*182,0,-111+i*182,0,876+i*182,523,775+i*182,523)
     path(c,0,562,2048,469,2048,485,0,579)
     numbers(ctx,b,1026,368,105)
   }else if(b.livery==='Speed lines'){
     for(let j=0;j<12;j++){
       const v=182+j*30
       path(j%3===0?black:c,0,v,2112-j*48,374+j*11,0,v+21)
     }
     numbers(ctx,b,1028,367,101,true)
   }else if(b.livery==='Heritage'){
     for(const [y,t,ink] of [[332,89,black],[302,19,c],[433,19,c]]){
       ctx.fillStyle=ink;ctx.fillRect(0,y,w,t)
     }
     numbers(ctx,b,1024,378,107,true)
   }
   if(image){
     ctx.save()
     ctx.globalAlpha=b.stickerOpacity*.01
     ctx.translate(1024+b.stickerX*8,368-b.stickerY*2.75)
     ctx.rotate(b.stickerTurn*PI/180)
     const k=Math.min(532/image.width,225/image.height)*b.stickerScale*.01
     ctx.scale(k,k);ctx.drawImage(image,-image.width*.5,-image.height*.5);ctx.restore()
   }
   ctx.globalAlpha=1
   if(b.decal){
     ctx.save()
     ctx.translate(1038+b.decalX*7,373-b.decalY*2)
     ctx.scale(b.decalScale*.01,b.decalScale*.01)
     ctx.rotate(b.decalTurn*PI/180)
     ctx.fillStyle=c;ctx.font=['italic 900 145px "Barlow Condensed",sans-serif','900 131px sans-serif','bold 125px monospace','italic bold 132px cursive'][b.decalFont]
     ctx.textAlign='center';ctx.textBaseline='middle'
     ctx.strokeStyle=black;ctx.lineJoin='round';ctx.lineWidth=b.outline*2
     if(b.outline)ctx.strokeText(b.decal,0,0,700)
     ctx.fillText(b.decal,0,0,700)
     ctx.restore()
   }
 })
}
function spoilerBlade(parent,mat,width,high,sweep,span){
 const p=[],uv=[],idx=[],steps=40,n=14
 for(let j=0;j<=steps;j++){
   const t=2*j/steps-1,x=t*width
   for(let k=0;k<n;k++){
      const a=k/n*2*PI,q=cos(a),z=q*span*(1-.12*t*t)+.03+t*t*sweep
      const y=high+(1-t*t)*.014+.019*sin(a)*(1-q*.51)+.013*q+.011*q*q
      p.push(x,y,z);uv.push(j/steps,k/n)
      if(j){
        const b=(j-1)*n+k,c=(j-1)*n+(k+1)%n
        idx.push(b,c,b+n,c,c+n,b+n)
      }
   }
 }
 for(let j of [0,steps])for(let k=1;k<n-1;k++)idx.push(j*n,j*n+k,j*n+k+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const m=mesh(parent,g,mat);m.userData.disposable=true;return m
}
export function addParts(model){
 const {mat:m,shell,parts:p,data:d}=model
 const w=d.width,tail=-d.rear
 const vinyl=m.paint.clone(),carbon=weave()
 m.carbon.map=carbon
 model.trim={vinyl,carbon}
 const pods=['Pod -1','Pod 1'].map(k=>p[k]).filter(Boolean)
 for(const pod of pods){
   pod.position.sub(p.Hood.position);p.Hood.add(pod);pod.rotation.x=.467
 }
 const wing=group(p.Trunk,0,d.tail-p.Trunk.position.y,tail-p.Trunk.position.z-.146)
 const spoiler=group(wing),gt=group(wing),duck=group(wing),pedestal=group(wing),twin=group(wing)
 const id=model.spec.id
 const tall=['supra','evo9','sti','r34','r32','180sx','fd'].includes(id)
 const span=['evo9','sti','r34','supra'].includes(id)?.845:.739
 const rise=tall?.292:['na','s2000','350z','e36','e46','ae86'].includes(id)?.081:.157
 wing.position.z-=d.hatch?.045:0
 for(let s of [-1,1]){
    if(id==='supra'||id==='180sx'||id==='fd'){
      const curve=new T.CatmullRomCurve3([vec(w*span*s,-.041,-.011),vec(w*span*s,.106,.03),vec(w*span*.949*s,rise-.039,.073),vec(w*span*.818*s,rise,.075)])
      const g=new T.TubeGeometry(curve,14,.036,12,false)
      const post=mesh(spoiler,g,m.paint)
      post.scale.z=1.84;post.position.z=-.06;post.userData.disposable=true
    }else{
      const fin=box(spoiler,m.paint,w*span*s,rise*.429,.017,.044,rise*1.23,.157)
      fin.rotation.x=tall?.242:.37
    }
    box(gt,m.carbon,w*.486*s,.147,-.061,.043,.422,.122).rotation.x=.32
    box(gt,m.chrome,w*.486*s,.038,-.102,.123,.017,.188)
    box(gt,m.carbon,w*1.043*s,.344,.013,.021,.134,.31).rotation.x=.088
 }
 spoilerBlade(spoiler,m.paint,w*(span+(['supra','fd','180sx'].includes(id)?-.121:.05)),rise,tall?.042:.013,.086)
 box(spoiler,m.led,0,rise+.035,.117,.576,.011,.01)
 if(id==='sti')box(spoiler,m.paint,0,.079,.005,w*1.7,.05,.24)
 spoilerBlade(gt,m.carbon,w*1.063,.345,.018,.121)
 box(gt,m.carbon,0,.375,.123,w*2.095,.035,.018)
 // A rolled trunk lip, swept pedestal wing and separate twin-plane assembly.
 const duckProfile=(x,t)=>{
    const camber=1-x*x
    return [w*x*.856,.104*t-.034+.032*camber+.016*sin(PI*t),.123+.071*t-.111*x*x]
 }
 const lipPts=[],lipUV=[],lipIdx=[]
 for(let i=0;i<=40;i++)for(let j=0;j<=6;j++){
    const k=i*7+j
    lipPts.push(...duckProfile(i/20-1,j/6));lipUV.push(i/40,j/6)
    if(i*j)lipIdx.push(k-8,k-1,k-7,k-7,k-1,k)
 }
 const lipGeo=new T.BufferGeometry()
 lipGeo.setAttribute('position',new T.Float32BufferAttribute(lipPts,3));lipGeo.setAttribute('uv',new T.Float32BufferAttribute(lipUV,2));lipGeo.setIndex(lipIdx);lipGeo.computeVertexNormals()
 mesh(duck,lipGeo,m.paint).userData.disposable=true
 spoilerBlade(duck,m.paint,w*.867,.096,-.112,.036).position.z=.143
 spoilerBlade(pedestal,m.paint,w*.943,.197,.024,.087)
 spoilerBlade(twin,m.carbon,w*1.086,.378,.023,.155)
 spoilerBlade(twin,m.rim,w*1.081,.483,.012,.07).position.z=.112
 for(let s of [-1,1]){
    box(pedestal,m.paint,w*.646*s,.084,-.041,.075,.237,.149).rotation.x=.256
    box(pedestal,m.trim,w*.646*s,.011,-.061,.092,.029,.209)
    box(pedestal,m.paint,w*.926*s,.178,.039,.03,.096,.231).rotation.x=.121
    box(twin,m.carbon,w*.421*s,.176,-.036,.031,.454,.143).rotation.x=.284
    box(twin,m.chrome,w*.421*s,.027,-.098,.139,.029,.217)
    box(twin,m.carbon,w*1.083*s,.421,.099,.021,.226,.395).rotation.x=-.057
    for(let j=0;j<2;j++)box(twin,m.alloy,w*1.095*s,.39+j*.09,.105*j,.012,.014,.015)
 }
 const scoop=group(shell,0,model.spec.height-.014,-(d.roof[0]+d.roof[1])*.5)
 box(scoop,m.paint,0,.046,0,.449,.077,.554).rotation.x=.102
 box(scoop,m.black,0,.048,-.28,.376,.064,.021)
 for(let s of [-1,1])box(scoop,m.paint,.207*s,.021,0,.041,.131,.556)
 const vents=p['Hood extractors']||group(p.Hood,0,-p.Hood.position.y,-p.Hood.position.z)
 if(p['Hood extractors']){
    vents.position.sub(p.Hood.position)
    p.Hood.add(vents)
 }else
 for(let s of [-1,1]){
  let g=group(vents,.285*s,d.belt-.032,-d.ax-.1)
  g.rotation.x=.141
  box(g,m.trim,0,.002,0,.246,.023,.374)
  for(let i=-2;i<=2;i++)box(g,m.carbon,0,.027,i*.068,.242,.022,.056).rotation.x=-.231
 }
 const glowMap=blot()
 const under=plane(model.root,basic(0xffffff,{map:glowMap,transparent:true,opacity:.86,blending:T.AdditiveBlending,depthWrite:false}),0,.021,0,w*4.9,model.spec.length*1.53,-PI/2)
 under.renderOrder=1;under.receiveShadow=false
 const markerMap=blot()
 const halos=group(shell)
 const haloMat=basic(0xffefda,{transparent:true,opacity:.218,blending:T.AdditiveBlending,map:markerMap,depthWrite:false})
 for(let s of [-1,1]){
   const pod=p['Pod '+s]
   const light=pod?plane(pod,haloMat,0,-.158,model.spec.id==='na'?-.396:-.422,.436,.197,-.28,PI):
        plane(halos,haloMat,s*w*.619,d.hood-.069,-d.front-.039,.55,.189,0,PI)
   light.receiveShadow=false;light.renderOrder=5
 }
 const badges=[]
 for(let s of [1,-1]){
   const z=s===1?-d.front-.04:tail+.048
   const h=s===1?d.hood-.069:d.tail-.11
   const mat=basic(0xffffff,{map:captionBadge(model.spec.model),transparent:true,depthWrite:false,opacity:.92})
   const badge=plane(shell,mat,0,h,z,.281,.055,0,s===1?PI:0);badge.receiveShadow=false
   badges.push(badge)
 }
 const lamps=group(shell)
 for(let s of [-1,1]){
   const lamp=new T.SpotLight(0xfff0d8,56,49,.447,.61,1.68)
   lamp.position.set(.491*s,.613,-d.front-.093);lamp.target.position.set(s*1.95,-1.77,-20)
   lamps.add(lamp,lamp.target)
 }
 lamps.visible=false
 const inserts=[]
 if(!p.Gills)for(let s of [-1,1]){
   const a=group(shell)
   for(let i=-1;i<=1;i++){
     box(a,m.trim,s*(w+.001),.515+i*.046,-d.ax+.464,.016,.118,.023).rotation.x=.27
   }
   inserts.push(a)
 }
 const bumperF=group(shell),bumperR=group(shell)
 for(let s of [-1,1]){
   for(let j of [0,1])box(bumperF,m.carbon,s*(w-.069),.253+.065*j,-d.front+.161,.208,.016,.318).rotation.set(.211,s*-.366,s*.11)
   if(!p['Kit rear 2'])box(bumperR,m.carbon,s*(w-.065),.191,tail-.186,.186,.195,.313).rotation.x=-.222
 }
 model.extras={pods,spoiler,gt,duck,pedestal,twin,scoop,vents,under,halos,lamps,haloMat,badges,inserts,bumperF,bumperR}
 model.open={}
 model.toggle=k=>{model.open[k]=!model.open[k]}
 model.setLights=(on,dt=.016)=>{
   const key=on?1:0
   if(model.lightKey!==key){
     model.lightKey=key
     m.head.emissiveIntensity=on?(model.b.head===2?1.28:2.64):0
     halos.visible=on
   }
   for(let g of pods){
     g.rotation.x=damp(g.rotation.x,on?.467:0,11,dt)
     for(let b of g.children)if(b.material===haloMat)b.visible=on&&g.rotation.x>.335
   }
 }
 model.animate=(dt,close=false)=>{
   model.setLights(!model.open['Lights off'],dt)
   for(let [key,s,ax] of [['Hood',1,'x'],['Trunk',-.94,'x'],['Door 1',1.018,'y'],['Door -1',-1.018,'y'],['Rear door 1',.96,'y'],['Rear door -1',-.96,'y']]){
     if(!p[key])continue
     const a=close?0:model.open[key]?s:0
     p[key].rotation[ax]=damp(p[key].rotation[ax],a,7,dt)
   }
   for(let s of [-1,1]){
     const door=p['Door '+s],mirror=p['Mirror '+s]
     if(!mirror.userData.home)mirror.userData.home=mirror.position.clone()
     mirror.position.copy(mirror.userData.home).sub(door.position).applyAxisAngle(vec(0,1,0),door.rotation.y).add(door.position)
     mirror.rotation.y=door.rotation.y
   }
 }
 model.disposeParts=()=>{
    model.trim.disposed=true
    for(let m of [vinyl,under.material,haloMat,...badges.map(b=>b.material)]){m.map?.dispose();m.dispose()}
    carbon.dispose()
    for(let obj of [scoop,wing,vents,halos,under,lamps,...badges,...pods])obj.traverse(m=>{if(m.geometry?.type==='PlaneGeometry'||m.userData?.disposable)m.geometry.dispose()})
 }
}
function captionBadge(name){
 return texture(512,100,(c,w,h)=>{
  c.font='700 66px "Barlow Condensed",sans-serif';c.fillStyle='#edebdf';c.textAlign='center';c.letterSpacing='8px'
  c.fillText(name.split(' ')[0].toUpperCase(),w/2,69,w-20)
 })
}
export function setParts(model,b){
 const {mat:m,parts:p,trim,extras:e}=model
 const engine=engineSwaps[b.swap]||model.spec
 for(const name of Object.keys(p))if(name.startsWith('Engine '))p[name].visible=name==='Engine '+engine.layout
 if(p['Roll cage'])p['Roll cage'].visible=b.brace===2
 if(p['Shock brace'])p['Shock brace'].visible=b.brace>0
 if(p['Air box'])p['Air box'].visible=!b.intake
 if(p.Intake){
   p.Intake.visible=!!b.intake
   p.Intake.scale.setScalar([1,.893,.966,1.043][b.intake])
 }
 if(p.Turbo){
   p.Turbo.visible=!!b.turbo||turboCar(engine)
   p.Turbo.scale.setScalar([.744,.831,.91,1][b.turbo])
 }
 if(p.Cooler){
   p.Cooler.visible=!!b.cooler
   p.Cooler.scale.set(.844+.079*b.cooler,.747+.115*b.cooler,1)
 }
 if(p.Plumbing)p.Plumbing.visible=!!b.intake||!!b.cooler
 e.spoiler.visible=b.wing===1;e.gt.visible=b.wing===2;e.duck.visible=b.wing===3
 e.pedestal.visible=b.wing===4;e.twin.visible=b.wing===5
 e.scoop.visible=!!b.scoop&&!model.data.roadster;e.vents.visible=b.hood===2
 e.bumperF.visible=b.front===2;e.bumperR.visible=b.rear===2
 e.inserts.forEach(g=>g.visible=!!b.fenders)
 for(let s of [-1,1]){
   const mirror=p['Mirror '+s]
   mirror.visible=!!b.mirror
   mirror.scale.set(b.mirror===2?.81:1,b.mirror===2?.63:1,b.mirror===2?.848:1)
   mirror.children.forEach(el=>{if(el.name==='paint')el.material=b.mirror===2?m.carbon:m.paint})
 }
 for(let g of [p.Exhaust,p.Dual])if(g){
   const scale=[.681,1,.843][b.exhaust]
   g.userData.mount??=g.position.z
   g.scale.setScalar(scale)
   g.position.z=g.userData.mount+(b.rear>=3?.165:b.rear?.109:.081)-.069*scale
 }
 model.lightKey=null
 const led=b.head===1,smoke=b.head===2
 m.head.emissive.set(led?0x93caff:smoke?0xffca65:0xfdf1da)
 m.head.emissiveIntensity=smoke?1.58:2.84
 m.lens.opacity=smoke?.562:.268;m.lens.color.set(smoke?0x171922:led?0x9aeaff:0xa3b7c2)
 e.haloMat.color.copy(m.head.emissive);e.haloMat.opacity=smoke?.128:.29
 for(let lamp of e.lamps.children)if(lamp.isLight)lamp.color.copy(m.head.emissive)
 m.tail.color.set([0xce0314,0x260e15,0xe7e2d6][b.tail]);m.tail.emissiveIntensity=[.37,.152,.23][b.tail]
 m.led.color.set([0xd30c11,0x400306,0xece5d9][b.tail])
 const constants={
   Solid:[.159,.291,.856,.143],Metallic:[.694,.253,.736,.089],Pearl:[.538,.209,.91,.087],
   Matte:[.248,.732,.11,.49],Carbon:[.39,.416,.682,.16],
   Satin:[.61,.464,.28,.349],Candy:[.429,.157,1,.053],'Color shift':[.824,.215,.942,.057],Chrome:[1,.095,.369,.079]
 }[b.finish]
 const paint=m.paint
 ;[paint.metalness,paint.roughness,paint.clearcoat,paint.clearcoatRoughness]=constants
 paint.iridescence=b.finish==='Pearl'?.36:b.finish==='Color shift'?1:0
 paint.iridescenceIOR=1.6;paint.iridescenceThicknessMinimum=191;paint.iridescenceThicknessMaximum=b.finish==='Color shift'?720:431
 if(b.finish==='Candy')paint.color.multiplyScalar(.77)
 if(b.finish==='Carbon'){paint.color.set(0xffffff);paint.map=trim.carbon}else paint.map=null
 if(model.finish!==b.finish){paint.needsUpdate=true;model.finish=b.finish}
 p.Hood.children.forEach(el=>{if(el.name==='paint')el.material=b.hood===1?m.carbon:paint})
 const image=loadSticker(model,b.sticker,(m,b)=>m.configure(b))
 const art=b.livery!=='Clean'||b.decal||image
 const hash=JSON.stringify([b.livery,b.vinyl,b.secondary,b.vinylOpacity,b.number,b.paint,b.finish,b.decal,b.decalX,b.decalY,b.decalScale,b.outline,b.decalTurn,b.decalFont,!!image,b.stickerX,b.stickerY,b.stickerTurn,b.stickerScale,b.stickerOpacity])
 if(model.lastArt!==hash){
   model.lastArt=hash
   const vinyl=trim.vinyl
   if(vinyl.map!==trim.carbon)vinyl.map?.dispose()
   vinyl.copy(paint);vinyl.color.set(0xffffff);vinyl.map=art?artwork(b,image,trim.carbon):null;vinyl.needsUpdate=true
   for(const [key,g] of Object.entries(p)){
     if(/fender|door|Skirts|Flare|Arches |Sill /i.test(key)){
       for(let child of g.children)if(child.name==='paint')child.material=art?vinyl:paint
     }
   }
 }
 e.under.visible=b.glow!=='Off'
 if(e.under.visible)e.under.material.color.set({Amber:0xff601b,Ice:0x55bbff,Violet:0x8c44fe,Mint:0x26ffac,Rose:0xff316a}[b.glow])
}
