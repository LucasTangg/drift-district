export const {sin,cos,tan,atan2,abs,sign,min,max,sqrt,hypot,exp,PI}=Math
export const TAU=2*PI, RAD=PI/180, DEG=1/RAD
export const clamp=(v,a=0,b=1)=>min(b,max(a,v))
export const lerp=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const wrap=x=>atan2(sin(x),cos(x))
export const approach=(v,w,d)=>v+clamp(w-v,-d,d)
export const damp=(v,w,k,dt)=>lerp(v,w,1-exp(-k*dt))
export function rng(seed=56){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function interpolate(pts,x){
  let n=pts.length
  if(x<=pts[0][0])return pts[0][1]
  for(let i=1;i<n;i++){
    const [x1,y1]=pts[i]
    if(x<=x1){
      const [x0,y0]=pts[i-1]
      return lerp(y0,y1,(x-x0)/(x1-x0))
    }
  }
  return pts[n-1][1]
}

