import {clamp,lerp,wrap,DEG} from './math.js'
const fs=['x','z','yaw','height','grade','bank','u','v','yawRate','speed','beta','steer','rpm','gear','boost','ax','ay','latG','roll','pitch','heave','throttle','brake','hand','clutch','load','shift','limiter','slip','distance','time','score','combo','hour','wet','impact','tunnel','sync','pairScore','resetNumber']
const wheelFields=['rotation','omega','steer','alpha','slip','travel','load','skid']
const width=fs.length+4*wheelFields.length
export class Replay{
 constructor(seconds=300,hz=30,tandem=false){
   this.max=seconds*hz
   this.hz=hz
   this.stride=width*(tandem?2:1)
   this.tandem=tandem
   this.buffer=new Float32Array(this.max*this.stride)
   this.clear()
 }
 clear(){this.count=this.start=0}
 append(v,opponent){
   const offset=((this.start+this.count)%this.max)*this.stride
   const copy=(car,k)=>{
     for(const f of fs)this.buffer[k++]=car[f]||0
     for(const w of car.wheels)for(const f of wheelFields)this.buffer[k++]=w[f]||0
   }
   copy(v,offset)
   if(opponent&&this.tandem)copy(opponent,offset+width)
   if(this.count===this.max)this.start=(this.start+1)%this.max
   else this.count++
 }
 get duration(){return Math.max(0,(this.count-1)/this.hz)}
 frame(n,second=false){
   let f=clamp(n,0,this.count-1),i=Math.floor(f),t=f-i
   const k=j=>((j+this.start)%this.max)*this.stride+(second?width:0)
   let a=k(i),b=k(Math.min(i+1,this.count-1))
   if(this.buffer[a+fs.length-1]!==this.buffer[b+fs.length-1])t=0
   const take=key=>{
     const x=this.buffer[a++],y=this.buffer[b++]
     if(key==='yaw'||key==='rotation')return x+wrap(y-x)*t
     if(key==='gear')return x
     return lerp(x,y,t)
   }
   const v={wheels:[]}
   for(const name of fs)v[name]=take(name)
   for(let i=0;i<4;i++){
     const w={}
     for(const name of wheelFields)w[name]=take(name)
     v.wheels.push(w)
   }
   v.angle=-v.beta*DEG;v.kmh=v.speed*3.6
   return v
 }
 at(time,second=false){return this.frame(time*this.hz,second)}
 csv(){
   let rows=[['driver','seconds','drift_deg',...fs,...['FL','FR','RL','RR'].flatMap(p=>wheelFields.map(f=>p+'_'+f))].join(',')]
   for(let i=0;i<this.count;i++)for(let j=0;j<=(this.tandem?1:0);j++){
     const v=this.frame(i,!!j)
     rows.push([j?'lead':'player',...( [i/this.hz,v.angle,...fs.map(f=>v[f]),...v.wheels.flatMap(w=>wheelFields.map(f=>w[f]))] ).map(x=>x.toFixed(5))].join(','))
   }
   return new Blob([rows.join('\n')],{type:'text/csv'})
 }
}
