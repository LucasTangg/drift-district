import {derive,buildFor,dyno,speedInGear} from './power.js'
import {icon,icBtn,esc} from './icons.js'
import {build,current,presets} from './storage.js'
import {$,tabs,button} from './ui.js'
import {clamp,DEG,lerp} from './math.js'

const tones=['#ffd143','#74dfdb','#ff7465','#aea2ff','#79b2ff','#eb85c4','#e6e7ef']
const number=(n,d=0)=>n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const fmt=(n,u)=>number(n,['bar','g','s'].includes(u)?2:0)+' '+u
export function plot(canvas,series,{xName='RPM',cursor=null,onCursor=null,xMax,xMin,xTicks=6,progress=1}={}){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1)
 const w=rect.width,h=rect.height
 if(!w||!h)return
 canvas.width=w*dpr;canvas.height=h*dpr
 const c=canvas.getContext('2d')
 c.scale(dpr,dpr)
 const start=xMin??Math.min(...series.map(s=>s.points[0][0])),end=xMax??Math.max(...series.map(s=>s.points.at(-1)[0]))
 let lo=0,hi=0
 for(const s of series)for(let i=0;i<s.points.length;i++){
   const y=s.points[i][1];lo=Math.min(lo,y);hi=Math.max(hi,y)
 }
 const unit=Math.max(.01,10**Math.floor(Math.log10((hi-lo||1)/4)))
 const step=unit*Math.ceil((hi-lo||1)/unit/5)
 hi=Math.max(step,Math.ceil(hi/step)*step);lo=Math.floor(lo/step)*step
 const x0=w<420?38:55,x1=w-18,y0=18,y1=h-32
 const X=n=>x0+(x1-x0)*(n-start)/(end-start||1),Y=n=>y1-(y1-y0)*(n-lo)/(hi-lo)
 c.font='600 13px Barlow, sans-serif';c.textBaseline='middle'
 function segment(x,y,xx,yy,color,width=1){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()
 }
 c.textAlign='right'
 for(let y=lo;y<hi+.0001;y+=step){
   segment(x0,Y(y),x1,Y(y),Math.abs(y)<.0001?'#ffffff44':'#ffffff17')
   c.fillStyle='#a5adb8';c.fillText(number(y,step<.1?2:step<1?1:0),x0-9,Y(y))
 }
 c.textAlign='center'
 xTicks=w<420?3:xTicks
 for(let j=0;j<=xTicks;j++){
   const x=lerp(start,end,j/xTicks)
   segment(X(x),y0,X(x),y1,'#ffffff13')
   c.fillStyle='#a5adb8';c.fillText(number(x,xName==='s'?1:0),X(x),y1+17)
 }
 const probe=cursor??(start+(end-start)*.63)
 const legend=[]
 for(let j=0;j<series.length;j++){
   const s=series[j],color=s.color||tones[j%tones.length],pts=s.points
   let closest=0
   c.beginPath();c.lineWidth=s.compare?1.65:2.55
   c.strokeStyle=color;c.lineJoin='round'
   c.setLineDash(s.compare?[5,5]:[])
   const count=s.compare?pts.length:Math.max(1,Math.floor(progress*pts.length))
   for(let i=0;i<count;i++){
     const pt=pts[i]
     if(Math.abs(pt[0]-probe)<Math.abs(pts[closest][0]-probe))closest=i
     c.lineTo(X(pt[0]),Y(pt[1]))
   }
   c.globalAlpha=s.compare?.57:1;c.stroke();c.setLineDash([]);c.globalAlpha=1
   const [x,y]=pts[closest]
   if(!s.compare){
     c.beginPath();c.arc(X(x),Y(y),4.05,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle='#13161c';c.lineWidth=1.5;c.stroke()
   }
   legend.push('<span style="--tone:'+color+'" class="'+(s.compare?'comparison':'')+'">'+esc(s.name)+' <b>'+fmt(y,s.unit)+'</b></span>')
 }
 segment(X(probe),y0,X(probe),y1,'#f3f5ff67')
 const legendNode=canvas.parentElement.querySelector('.legend')
 if(legendNode)legendNode.innerHTML='<b>'+fmt(probe,xName)+'</b>'+legend.join('')
 if(onCursor){
   canvas.onpointermove=e=>{
     if(e.pointerType==='touch'&&!e.buttons)return
     onCursor(lerp(start,end,clamp((e.clientX-rect.left-x0)/(x1-x0))))
   }
   canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);canvas.onpointermove(e)}
 }
}
const modes=['Power','Boost','Gearing']
const summary=(d,p)=>'<div class="dynoPeaks"><span>Peak power<b>'+number(d.peak)+' <small>HP</small></b>'+number(d.powerRPM)+' rpm</span><span>Peak torque<b>'+number(d.torque)+' <small>NM</small></b>'+number(d.torqueRPM)+' rpm</span><span>Boost<b>'+p.boost.toFixed(2)+' <small>BAR</small></b>'+p.engine.engine+'</span></div>'
export const dynoTools={
 dynoView(){
   const mode=this.plotType||'Power',p=this.p,d=dyno(p)
   return '<section class="bench panel"><div class="panelTitle"><h2>Dynamometer</h2>'+icBtn('nav:Garage','close','Return to garage')+'</div><div class="dynoLayout scroll"><div class="curvePane">'+tabs(modes,mode,'chart:')+
     '<div class="chart"><canvas aria-label="Estimated '+mode+' curves" id="dynoPlot"></canvas><div class="legend"></div></div></div>'+
     '<div class="benchInfo"><div class="eyebrow">'+p.car.make+' '+esc(p.car.model)+'</div>'+summary(d,p)+
     '<label class="row">Compare<span class="pick"><select id="comparison" aria-label="Compare builds"><option value="-2">Off</option><option value="-1">Factory</option>'+presets().map(({name},i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('')+'</select>'+icon('down',14)+'</span></label><div id="difference"></div>'+
     '<div class="ratios"><div><span>Gear</span><span>Ratio</span><span>Limit · km/h</span></div>'+p.b.gears.map((g,i)=>'<div><b style="color:'+tones[i]+'">'+(i+1)+'</b><span>'+g.toFixed(3)+'</span><span>'+speedInGear(p,i+1).toFixed(1)+'</span></div>').join('')+
     '</div>'+button('pull',icon('dial',21)+'Run pull','primary small')+'</div></div>'+
     '<div class="dynoNote">Simulation estimates at the crank. Gear speeds assume no tire slip and ignore drag. Dashed lines show the comparison build.</div></section>'
 },
 updateDyno(){
   const canvas=$('#dynoPlot')
   if(!canvas)return
   const sel=$('#comparison')
   if(this.compareBuild>=-2&&this.compareBuild<presets().length)sel.value=this.compareBuild
   sel.onchange=()=>{this.compareBuild=+sel.value;this.updateDyno()}
   const idx=+sel.value,a=this.p,d=dyno(a),series=[]
   const mode=this.plotType||'Power'
   const push=(name,unit,fn,color,data,compare)=>series.push({name,unit,color:tones[color],points:data.samples.map(s=>[s.rpm,fn(s)]),compare})
   function add(p,data,compare=false){
     if(mode==='Power'){
        push('Power','hp',s=>s.hp,0,data,compare)
        push('Torque','Nm',s=>s.nm,1,data,compare)
     }else if(mode==='Boost')push('Boost','bar',s=>s.boost,2,data,compare)
     else p.b.gears.forEach((g,i)=>push('G'+(i+1),'km/h',s=>s.gears[i],i,data,compare))
   }
   add(a,d)
   if(idx!==-2){
     const p=derive(current(),idx===-1?buildFor(current(),false):presets()[idx].b)
     const ref=dyno(p)
     add(p,ref,true)
     const delta=(v,unit)=>'<b class="'+(v>=0?'gain':'loss')+'">'+(v>=0?'+':'')+Math.round(v)+' '+unit+'</b>'
     $('#difference').innerHTML='Current lead '+delta(d.peak-ref.peak,'hp')+' '+delta(d.torque-ref.torque,'Nm')
   }else $('#difference').innerHTML=''
   const draw=x=>{
     if(this.pulling&&x!=null)return
     plot(canvas,series,{xMin:0,cursor:x??this.pullRPM??a.engine.torqueRPM,onCursor:draw,progress:this.pulling?clamp((this.pullRPM-800)/(a.maxRPM-800)):1})
   }
   this.drawCurve=draw;draw()
 },
 pull(){
   if(this.pulling)return
   this.startEngine();this.pulling=true;this.pullRPM=800
   this.updateDyno()
   buttonText('Measuring…')
   function buttonText(str){const b=$('[data-act="pull"]');if(b)b.innerHTML=icon('dial',21)+str}
   this.endPull=()=>{this.pulling=false;this.pullRPM=null;this.drawCurve?.();buttonText('Run pull')}
 },
 pullFrame(dt){
   this.pullRPM+=dt*(this.p.maxRPM-800)/5.7
   if(this.ui.tab!=='Dyno'||this.pullRPM>=this.p.maxRPM)this.endPull()
   else this.drawCurve()
 }
}
export const traceSets={
 'Drift':[['Drift','°',s=>s.angle],['Steer','°',s=>s.steer*DEG]],
 'Tires':[['FL','°',s=>s.wheels[0].alpha*DEG],['FR','°',s=>s.wheels[1].alpha*DEG],['RL','°',s=>s.wheels[2].alpha*DEG],['RR','°',s=>s.wheels[3].alpha*DEG]],
 'G-force':[['Lateral','g',s=>s.latG],['Longitudinal','g',s=>s.ax/9.81]],
 'Inputs':[['Throttle','%',s=>s.throttle*100],['Brake','%',s=>s.brake*100],['Handbrake','%',s=>s.hand*100],['Clutch','%',s=>s.clutch*100]],
 'Travel':['FL','FR','RL','RR'].map((x,i)=>[x,'mm',s=>s.wheels[i].travel*1000]),
 'Speed':[['Speed','km/h',s=>s.speed*3.6]],'RPM':[['Engine','rpm',s=>s.rpm]]
}
export function traceView(record,kind='Drift'){
 return '<div class="trace panel"><div class="panelTitle"><h2>Run telemetry</h2>'+button('csv','Export CSV')+icBtn('traceClose','close','Close telemetry')+'</div>'+
 tabs(Object.keys(traceSets),kind,'trace:')+'<div class="chart"><canvas aria-label="Recorded run telemetry" id="tracePlot"></canvas><div class="legend"></div></div></div>'
}
export function drawTrace(rec,kind,cursor,onCursor,second=false){
 const canvas=$('#tracePlot')
 if(!canvas||!rec.count)return
 const series=traceSets[kind].map(([name,unit,fn])=>({name,unit,points:[]}))
 const stride=Math.max(1,Math.floor(rec.count/1700))
 for(let i=0;i<rec.count;i+=stride){
   const s=rec.frame(i,second)
   for(let j=0;j<series.length;j++)series[j].points.push([i/rec.hz,traceSets[kind][j][2](s)])
 }
 plot(canvas,series,{cursor,xName:'s',onCursor})
}
