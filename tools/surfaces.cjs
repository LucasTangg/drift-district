// Original seamless concrete, asphalt, scuffed sheet steel and tarmac detail maps.
const sharp=require('sharp')
const size=1024
let seed=8802
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function noise(n){
 const d=Float32Array.from({length:n*n},()=>rnd()*2-1)
 return (x,y)=>{
   let u=x*n/size,v=y*n/size,i=u|0,j=v|0
   u-=i;v-=j;u*=u*(3-2*u);v*=v*(3-2*v)
   const a=d[j*n+i]*(1-u)+d[j*n+(i+1)%n]*u
   const b=d[(j+1)%n*n+i]*(1-u)+d[(j+1)%n*n+(i+1)%n]*u
   return a+(b-a)*v
 }
}
const make=(key)=>{
 const d=Buffer.alloc(size*size*3)
 let layers=Array.from({length:8},(_,i)=>noise(4<<i))
 const asphalt=key==='asphalt',metal=key==='metal'
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const [a,b,c,e,f,g,h,k]=layers.map(l=>l(i,j))
   const pore=rnd()>.983?rnd()*85:0
   let l=asphalt?121:metal?153:163
   l+=a*8+b*8+c*4+e*3+f*4+g*4+h*8+k*10+(rnd()+rnd()-1)*(asphalt?74:31)-pore
   if(!asphalt)l-=Math.max(0,a+b*.7-f*.1)*21
   if(metal)l+=(i%99<1?-28:0)+Math.sin(i/6)*6
   let k0=(j*size+i)*3
   for(let q=0;q<3;q++)d[k0+q]=Math.max(0,Math.min(255,l-q*2))
 }
 for(let i=0;i<(asphalt?700:2700);i++){
   let x=rnd()*size,y=rnd()*size
   let a=rnd()*6.28,len=4+rnd()**6*(asphalt?52:140)
   const v=rnd()>.4?1.14:.81
   for(let j=0;j<len;j++){
     x+=Math.cos(a);y+=Math.sin(a)
     let p=(((Math.floor(y)+size)%size)*size+(Math.floor(x)+size)%size)*3
     for(let q=0;q<3;q++)d[p+q]=Math.min(255,d[p+q]*v)
     a+=(rnd()-.5)*.078
   }
 }
 return sharp(d,{raw:{width:size,height:size,channels:3}}).webp({quality:82}).toFile('public/textures/'+key+'.webp')
}
Promise.all(['concrete','asphalt','metal'].map(make))

