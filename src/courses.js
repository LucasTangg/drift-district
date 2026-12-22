import {clamp,hypot,cos,sin,atan2,lerp,wrap,PI,abs,max,min} from './math.js'
// Each control point is [east, south, elevation]. s is distance along the centreline.
export class Course{
 constructor(name,knots,width=15,loop=true,opt={}){
   this.name=name;this.label=opt.noLabel?'':name
   this.half=width/2;this.loop=loop;this.knots=knots
   this.opt=opt;this.points=[];this.length=0
   const at=i=>knots[loop?(i+knots.length)%knots.length:clamp(i,0,knots.length-1)]
   let prev
   const add=(x,z,y=0)=>{
     if(prev)this.length+=hypot(x-prev.x,z-prev.z)
     prev={x,z,y,s:this.length};this.points.push(prev)
   }
   for(let i=0;i<knots.length-(loop?0:1);i++){
      const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2)
      const count=Math.max(8,Math.ceil(hypot(b[0]-c[0],b[1]-c[1])/3.4))
      for(let j=0;j<count;j++){
         const u=j/count
         function coord(k){
           const [w,x,y,z]=[a,b,c,d].map(t=>t[k]||0)
           if(opt.linear)return lerp(x,y,u)
           return x+.5*u*((y-w)+u*((2*w-5*x+4*y-z)+u*(3*(x-y)+z-w)))
         }
         add(coord(0),coord(1),coord(2))
      }
   }
   add(...at(knots.length-1+(loop?1:0)))
   const p=this.points,n=p.length
   for(let j=0;j<n;j++){
     const a=p[j===0?(loop?n-2:0):j-1],b=p[j===n-1?(loop?1:j):j+1]
     p[j].yaw=atan2(b.x-a.x,a.z-b.z)
     p[j].grade=(b.y-a.y)/max(.01,hypot(b.x-a.x,b.z-a.z))
     p[j].nx=cos(p[j].yaw);p[j].nz=sin(p[j].yaw)
   }
   this.clips=[]
   for(let m=25;m<this.length-15;m+=5){
     const curve=wrap(this.sample(m+10).yaw-this.sample(m-10).yaw)
     if(abs(curve)>.39){
       const q=this.sample(m,Math.sign(curve)*(this.half-.68))
       this.clips.push(q);m+=39
     }
   }
 }
 sample(s,offset=0){
   const p=this.points,l=this.length
   s=this.loop?((s%l)+l)%l:clamp(s,0,l)
   let a=0,b=p.length-1
   while(b-a>1){const mid=(a+b)>>1;if(p[mid].s>s)b=mid;else a=mid}
   const u=p[a],v=p[b],t=(s-u.s)/(v.s-u.s||1)
   const yaw=u.yaw+wrap(v.yaw-u.yaw)*t
   return {x:lerp(u.x,v.x,t)+cos(yaw)*offset,z:lerp(u.z,v.z,t)+sin(yaw)*offset,y:lerp(u.y,v.y,t),grade:lerp(u.grade,v.grade,t),yaw,s}
 }
 nearest(x,z){
   const p=this.points
   let best=Infinity,index=0
   for(let i=0;i<p.length;i++){
      const dx=x-p[i].x,dz=z-p[i].z,d=dx*dx+dz*dz
      if(d<best){best=d;index=i}
   }
   let s=p[index].s
   for(let j of [index-1,index]){
     if(j<0||j>=p.length-1)continue
     const a=p[j],b=p[j+1],dx=b.x-a.x,dz=b.z-a.z
     const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1))
     const d=(x-a.x-t*dx)**2+(z-a.z-t*dz)**2
     if(d<best){s=lerp(a.s,b.s,t);best=d}
   }
   const q=this.sample(s)
   return {...q,dist:Math.sqrt(best),offset:(x-q.x)*cos(q.yaw)+(z-q.z)*sin(q.yaw)}
 }
}
export const pass=new Course('Akane Pass',[
 [-212,-153,0],[-215,-258,4],[-253,-306,9],[-355,-307,16],[-421,-329,19],[-431,-364,21],[-406,-397,23],
 [-276,-409,28],[-231,-446,31],[-234,-478,32],[-273,-502,34],[-430,-468,41],[-488,-481,45],
 [-498,-518,46],[-464,-554,49],[-383,-569,54],[-319,-604,58],[-323,-645,62],[-390,-681,67],
 [-530,-662,75],[-673,-681,81],[-752,-651,83],[-814,-543,76],[-787,-463,71],[-710,-453,66],
 [-646,-475,62],[-601,-450,59],[-603,-406,56],[-671,-376,51],[-775,-358,47],[-812,-311,44],
 [-796,-254,40],[-705,-239,36],[-589,-317,29],[-516,-307,26],[-518,-261,23],[-578,-203,20],
 [-553,-142,16],[-459,-128,12],[-338,-163,6],[-263,-117,1],[-226,-118,0]
],15.6,true,{mountain:true,rails:true,zone:'Akane Pass',tunnel:[1206,1368],type:'Mountain',desc:'Climbing hairpins and a ridge tunnel'})
export const docks=new Course('Pier 07',[
 [324,388],[321,274],[367,226],[450,232],[464,277],[420,352],[439,401],[514,412],
 [592,342],[610,266],[654,239],[699,273],[699,417],[644,480],[534,465],[483,510],[504,575],[459,603],[331,568],[295,512]
],19.4,true,{industrial:true,zone:'Container port',type:'Dockyard',desc:'Containers, cranes and second-gear links'})
export const bay=new Course('Minato Bay',[
 [20,345],[18,237],[16,126],[62,63],[185,57],[248,123],[257,219],[212,305],[162,333],[113,407],[108,521],[59,573],[-103,568],[-160,501],[-110,412],[-21,391]
],22,true,{city:true,zone:'Minato Bay',type:'Street',desc:'Coastal boulevard and the downtown arc'})
export const industrial=new Course('Keihin Works',[
   [295,-91],[288,-253],[322,-462],[405,-631],[547,-685],[673,-631],[726,-496],[721,-309],
   [676,-215],[602,-206],[530,-284],[501,-447],[446,-486],[397,-421],[418,-269],[512,-181],[563,-98],[521,-32],[394,-9]
 ],23.8,true,{industrial:true,zone:'Keihin Works',type:'High speed',desc:'Refinery sweepers and a long acceleration straight'})
export const circuit=new Course('West Circuit',[
   [-419,138],[-418,61],[-457,-2],[-541,3],[-601,72],[-648,77],[-717,21],[-791,39],[-820,111],
   [-779,155],[-704,144],[-670,178],[-695,239],[-662,285],[-596,276],[-549,218],[-561,138],[-518,107],
   [-488,149],[-511,242],[-462,293],[-420,251]
 ],18.6,true,{race:true,zone:'West Circuit',type:'Competition',desc:'Bank your combo through linked S-bends and painted clipping zones'})
export const basement=new Course('B2 Parking',[
   [144,252,-6],[181,246,-6],[190,224,-6],[176,200,-6],[160,177,-6],[186,151,-6],[178,127,-6],
   [139,127,-6],[111,142,-6],[111,167,-6],[132,191,-6],[119,222,-6],[114,244,-6]
 ],12.7,true,{basement:true,open:true,zone:'Minato · B2',type:'Parking lot',desc:'Tight turns between pillars underneath the city'})
export const runway=new Course('Runway 09',[
  [-417,508],[-479,507],[-527,482],[-596,527],[-657,483],[-725,519],[-797,499],[-821,533],
  [-789,576],[-695,566],[-610,601],[-556,586],[-509,558],[-417,593],[-378,561]
 ],17.6,true,{open:true,air:true,zone:'Hama Airfield',type:'Gymkhana',desc:'Fast slalom, wide sweeps and precision gates on a disused runway'})
export const skidpad=new Course('Skidpad',Array.from({length:16},(_,i)=>[-272+52*cos(i*PI/8),518-52*sin(i*PI/8)]),
  28,true,{open:true,pad:true,zone:'South pad',type:'Test arena',desc:'Open asphalt for donuts, balance tests and setup changes'})
export const courses=[bay,pass,docks,industrial,circuit,basement,runway,skidpad]
export const modes=['Free roam','Practice','Solo drift','Tandem','Time trial','Gymkhana','Drift battle','Car meet']
const link=(knots,width=18,opt={})=>new Course('',knots,width,false,{noLabel:true,link:true,...opt})
export const ramp=link([[144,341],[144,331,0],[144,311,-1.54],[144,282,-4.61],[144,265,-6],[144,253,-6]],14,{ramp:true,open:true,zone:'B2 access'})
export const skyway=link([[77,-332],[131,-377,.5],[217,-417,6.5],[317,-383,10],[421,-330,10],[518,-335,10],
 [567,-414,10],[560,-493,9],[614,-541,7],[677,-510,3],[726,-496,0]],17,{raised:true,rails:true,zone:'Route 8'})
export const flyover=link([[414,68],[472,56,0],[571,-12,4.5],[607,-124,10],[581,-248,13],[527,-367,19],[453,-496,15],[388,-566,8],[327,-530,3],[322,-462]],16.4,{raised:true,rails:true,zone:'Keihin expressway'})
export const streets=[
 link([[-212,-153],[-184,-71],[-104,-24],[17,54],[16,126]]),
 link([[20,345],[104,345],[244,375],[324,388]]),
 link([[185,57],[290,33],[414,68],[450,232]]),
 link([[-110,412],[-237,355],[-328,207],[-212,84],[17,54]]),
 link([[-104,-24],[-128,-172],[-61,-299],[77,-332],[196,-255],[212,-88],[185,57]]),
 link([[-328,207],[-382,179],[-419,138]],15),
 link([[-462,293],[-468,358],[-422,429],[-417,508]],16),
 link([[-237,355],[-257,420],[-272,466]],15),
 link([[-220,518],[-192,518],[-160,501]],15),
 link([[-324,518],[-359,542],[-378,561]],15),
 link([[196,-255],[244,-198],[295,-91]]),
 link([[394,-9],[391,24],[414,68]]),
 link([[563,-98],[545,25],[566,139],[598,186],[654,239]]),
 ramp,skyway,flyover
]
export const roads=[...courses,...streets]
for(let [i,road] of roads.entries())road.level=road.opt.ramp||road.opt.open?.01:.045+(i%12)*.006
