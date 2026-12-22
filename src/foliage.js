import {T,texture,std,instanced} from './graphics.js'
import {PI,TAU,rng,sin,cos,lerp,smooth} from './math.js'

function needles(){
 const t=texture(512,960,(c,w,h)=>{
  const r=rng(211)
  const stroke=(x,z,u,v,width,color)=>{
    c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  const branch=(x,y,len,a,d,tone)=>{
    const u=x+cos(a)*len,v=y+sin(a)*len
    const slope=a-((a<PI/2)?1:-1)*(.088+r()*.22)
    const color='rgb('+tone+','+tone+','+tone+')'
    stroke(x,y,u,v,d*1.5+.853,color)
    if(d){
      for(let i=0;i<12;i++){
        const f=.18+i*.067+r()*.073,side=i%2?1:-1
        branch(lerp(x,u,f),lerp(y,v,f),len*(.08+.41*(1-f)+.12*r()),slope+side*(.46+r()*.746),d-1,Math.floor(tone*(.82+.475*r())))
      }
    }else{
      for(let j=0;j<5;j++)stroke(u,v,u+3+9*r()-7,v-r()*14,1+r()*2.3,color)
    }
  }
  stroke(w/2,47,w/2,h,14,'#765e49')
  c.lineCap='round'
  for(let i=0;i<156;i++){
    const frac=i/157
    const side=i%2===0?1:-1
    const l=9+(177+20*sin(frac*66))*frac**.738
    const spread=(.48+.57*r())*l
    const off=.56-.806*(1-frac)+.25*r()
    const shade=Math.floor(142+69*r()+31*(1-frac))
    branch(w*.5,32+frac*783,spread,side===1?off:PI-off,2,shade)
  }
 })
 t.anisotropy=2
 return t
}
function broadleaf(){
 const t=texture(448,448,(c,w,h)=>{
  const r=rng(911)
  for(let j=0;j<368;j++){
    const r0=r()**.72*178,angle=TAU*r()
    const x=w/2+cos(angle)*r0,y=h/2+sin(angle)*r0
    const t=174-y*.149-x*.034+32*sin(angle*6)+r()*26
    c.beginPath();c.lineWidth=.946;c.strokeStyle='#6e5346'
    c.moveTo(220,288);c.quadraticCurveTo(x,263,x,y);c.stroke()
    for(let k=0;k<126;k++){
      const radius=r()**.57*31,a=TAU*r(),u=x+radius*cos(a),v=y+radius*sin(a)
      const light=Math.floor(t*(.73+r()*.554)+15*(k/126))
      c.fillStyle='rgb('+light+','+light+','+light+')'
      c.beginPath();c.ellipse(u,v,2+r()*3,5+r()*6,a,0,TAU);c.fill()
    }
  }
 })
 t.anisotropy=2
 return t
}
function sprayGeometry(pine){
 const geo=new T.BufferGeometry(),p=[],uv=[],idx=[],norm=[],colors=[]
 for(let i=0;i<(pine?3:4);i++){
   const axis=Math.PI*i/3,ax=cos(axis),az=sin(axis),b=i*4
   for(let k=0;k<4;k++){
     const u=k%2,x=.5+u-1,y=(k>>1)-.5
     if(i===3)p.push(x,y*.31,y)
     else p.push(ax*x,y+sin(3*i)*.036,x*az)
     uv.push(u,y+.5)
     const tone=1+y*.53
     colors.push(tone,tone,tone)
     norm.push(ax*x,.82,x*az)
   }
   idx.push(b,b+1,b+2,b+2,b+1,b+3)
 }
 for(let [name,data,n] of [['position',p,3],['normal',norm,3],['color',colors,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,n))
 geo.setIndex(idx);return geo
}
export function canopy(parent,pines,leaf){
 const a=needles(),b=broadleaf()
 for(let [map,data] of [[a,pines],[b,leaf]]){
   const mat=std(0xffffff,1,0,{map,side:T.DoubleSide,alphaTest:.33,vertexColors:true,emissiveMap:map,emissive:0x090d0b})
   mat.shadowSide=T.DoubleSide
   instanced(parent,sprayGeometry(map===a),mat,data,true)
 }
}
