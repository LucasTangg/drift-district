import {clamp,abs,smooth,sign,max,min} from './math.js'
export class DriftJudge{
 constructor(){
   this.total=0;this.chain=0;this.combo=1;this.direction=0
   this.idle=0;this.event='';this.ttl=0;this.penalty=0;this.best=0
   this.links=0;this.clean=0;this.lastClip=-1;this.clips=new Map();this.lockout=0;this.fault=null
 }
 flash(event,duration=1.09){this.event=event;this.ttl=duration}
 bank(){
   this.best=max(this.best,this.chain)
   this.total+=this.chain;this.chain=0;this.combo=1;this.direction=0;this.clean=0
 }
 lose(reason){
   if(this.lockout>0)return
   this.lockout=1.48
   const lost=this.chain
   this.chain=0;this.combo=1;this.direction=0;this.clean=0
   this.flash(reason+(lost>50?'  −'+Math.round(lost).toLocaleString():''),1.64)
   this.penalty++
 }
 update(v,context,dt){
   this.ttl=max(0,this.ttl-dt)
   this.lockout=max(0,this.lockout-dt)
   const {surface,wall=100,clip=100,clipId=-1,oppDistance=200,offset=0,half=10,offCourse=false}=context
   const angle=abs(v.angle)
   const fault=offCourse&&v.speed>4?'Off course':v.speed>6&&(v.u<0||angle>77||abs(v.yawRate)>3.64)?'Spin':null
   if(fault&&fault!==this.fault)this.lose(fault)
   if(fault)this.lockout=max(this.lockout,.43)
   this.fault=fault
   const drifting=this.lockout<=0&&angle>8.3&&angle<76&&v.u>4.2&&v.kmh>24&&surface!=='grass'
   if(drifting){
     const side=sign(v.angle)
     if(this.direction&&this.direction!==side&&this.idle<.96&&abs(v.yawRate)<2.82){
       this.links++;this.combo=min(8,this.combo+.6);this.flash('Transition')
     }
     this.direction=side;this.idle=0
     this.clean+=dt
     const speed=clamp(v.kmh/84,.3,2.3)
     const quality=smooth(7,32,angle)*(1-.83*smooth(55,76,angle))
     const proximity=clamp(1-(wall-.2)/2.4)
     const line=clamp(1-abs(abs(offset)/half-.51))
     const tandem=smooth(12,3.75,oppDistance)
     this.combo=min(8,this.combo+dt*.168)
     const raw=(29+272*quality)*speed*(.84+.29*line+.64*proximity+.91*tandem)
     this.chain+=dt*raw*this.combo
     if(clip<4.9&&clipId!==-1&&(!this.clips.has(clipId)||v.distance-this.clips.get(clipId)>130)){
        this.clips.set(clipId,v.distance)
        this.lastClip=clipId;const bonus=Math.round(170*(1-clip/6))
        this.chain+=bonus*this.combo;this.flash('Clip +'+bonus)
     }else if(this.ttl<=0){
       if(tandem>.36)this.flash('Tandem',.4)
       else if(proximity>.5)this.flash('Wall run',.44)
       else if(angle>36)this.flash('Deep angle',.43)
     }
   }else if((this.idle+=dt)>1.72&&this.chain>0){this.flash('Banked +'+Math.round(this.chain).toLocaleString());this.bank()}
   v.score=this.total+this.chain;v.combo=this.combo
   return drifting
 }
}
