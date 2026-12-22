// Periodic stone surface with warped bedding, cracks and gravel.
const sharp=require('sharp')
const size=1024
let seed=713
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function octave(n){
 const d=Float32Array.from({length:n*n},()=>random()-.5),m=n-1
 return (x,y)=>{
   let u=x*n/size,v=y*n/size,i=Math.floor(u),j=Math.floor(v)
   u-=i;v-=j;u*=u*(3-2*u);v*=v*(3-2*v)
   const a=d[(j&m)*n+(i&m)]*(1-u)+d[(j&m)*n+((i+1)&m)]*u
   const b=d[((j+1)&m)*n+(i&m)]*(1-u)+d[((j+1)&m)*n+((i+1)&m)]*u
   return a+(b-a)*v
 }
}
const oct=Array.from({length:9},(_,i)=>octave(4<<i))
const color=Buffer.alloc(size*size*3),disp=Buffer.alloc(size*size)
for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  let x=i+37*oct[1](i,j)+8*oct[4](i,j),y=j+52*oct[0](i,j)+26*oct[1](i,j)+8*oct[3](i,j)
  let [a,b,c,d,e,f,g,h,k]=oct.map(l=>l(x,y))
  const r=(a,b)=>Math.abs(a+b*.35)
  const crease=(r(a,b)<.009?-.31:0)+(r(c,e)<.013?-.13:0)
  let v=1-r(a,b)-.68*r(b,c)-.42*r(c,d)-.29*r(e,f)+.24*d+.17*e+.21*f+.16*g+.16*h+.23*k+.27*(random()-.5)+crease
  let r0=i+j*size
  disp[r0]=Math.max(0,Math.min(255,60+v*177))
  let hue=16*a+29*oct[2](i,j)
  for(let l=0;l<3;l++)color[r0*3+l]=Math.max(0,Math.min(255,128+(v-.19)*129+hue*(1-l)-l*4))
}
async function put(){
 for(let [key,d,channels] of [['granite',color,3],['granite-h',disp,1]])await sharp(d,{raw:{width:size,height:size,channels}}).webp({quality:85}).toFile('public/textures/'+key+'.webp')
}
put()
