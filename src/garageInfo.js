import {kits} from './options.js'
import {buildFor,derive,dyno,speedInGear} from './power.js'
import {esc,icon} from './icons.js'

const plus=n=>(n>0?'+':'')+n
const badges=items=>'<div class="benchNumbers">'+items.map(([n,l])=>'<span><b>'+n+'</b>'+l+'</span>').join('')+'</div>'
function curve(current,stock){
 const cap=Math.max(current.peak,stock.peak)*1.03
 const max=Math.max(current.samples.at(-1).rpm,stock.samples.at(-1).rpm)
 const points=d=>d.samples.map(v=>Math.round(256*(v.rpm-800)/(max-800))+','+Math.round(50-46*v.hp/cap)).join(' ')
 return '<svg class="benchGraph" viewBox="0 0 256 52" preserveAspectRatio="none" aria-label="Power by RPM. Stock in gray and fitted in yellow.">'+
   '<path d="M0 10h256M0 30h256M0 50h256" stroke="#ffffff18" fill="none"/>'+
   '<polyline points="'+points(stock)+'" stroke="#8591a2" stroke-dasharray="4,3" fill="none" stroke-width="1.6"/>'+
   '<polyline points="'+points(current)+'" stroke="currentColor" stroke-width="2.5" fill="none"/></svg>'
}
const title=(name,action,text)=>'<div class="benchTitle"><span>'+name+'</span>'+(action?'<button data-act="'+action+'">'+text+'</button>':'')+'</div>'
export function bench(ui,p){
 const {b,car,fit}=p,sub=ui.sub
 if(sub==='Body'){
   const match=Object.keys(kits).find(k=>Object.entries(kits[k]).every(([key,v])=>b[key]===v))
   return title('Body packages')+'<div class="kitChoice">'+Object.keys(kits).map(name=>'<button data-act="kit:'+name+'" class="'+(name===match?'chosen':'')+'">'+name+'</button>').join('')+'</div>'
 }
 if(['Wheels','Fitment','Alignment','Tires'].includes(sub)){
   const table=['<span>Axle</span><span>Ride</span><span>Spacer</span><span>Gap</span>']
   for(let [name,g] of [['Front',fit.F],['Rear',fit.R]]){
      table.push('<b>'+name+'</b><span>'+plus(g.height)+'</span><span>'+plus(g.offset)+'</span><span>'+g.clearance+'</span>')
   }
   const guarded=fit.F.adjusted||fit.R.adjusted
   return title('Installed fit · mm','cam:Wheel','Wheel view')+
      '<div class="fitTable">'+table.join('')+'</div>'+
      (guarded?'<div class="fitNote">Height or spacer limited for clearance. Wider fenders allow more offset.</div>':'')
 }
 if(sub==='Engine'){
   const d=dyno(p),stock=derive(car,buildFor(car,false)),base=dyno(stock)
   const delta=key=>plus(Math.round(d[key])-Math.round(base[key]))
   return title(esc(p.engine.engine)+' · '+p.engine.layout,'engineView',ui.app.model.open.Hood?'Close hood':'Inspect engine')+
    curve(d,base)+badges([[delta('peak'),'HP vs stock'],[delta('torque'),'Nm vs stock'],[Math.round(d.powerRPM),'Peak rpm']])
 }
 if(sub==='Gearing'){
   return title('Speed at rev limit · km/h')+badges(b.gears.map((g,i)=>[Math.round(speedInGear(p,i+1)),(i+1)+' ']))
 }
 if(sub==='Drive'){
   const balance=Math.round(100*p.drive)
   return title('Drive torque')+badges([[balance+'%','Front'],[100-balance+'%','Rear'],[b.angle+'°','Lock']])
 }
 if(sub==='Springs'){
   const freq=(n,k)=>(Math.sqrt(2000*k/(p.mass*n))/(2*Math.PI)).toFixed(2)+' Hz'
   return title('Ride frequency')+badges([[freq(p.wf,b.springF),'Front'],[freq(1-p.wf,b.springR),'Rear']])
 }
 if(sub==='Aero'||sub==='Chassis')return title('Load at 100 km/h','cam:Rear','Rear view')+
    badges([[Math.round((.14+.43*b.splitter)*771.6)+' N','Front'],[Math.round((.14+p.wing*.56+b.diffuser*.29)*771.6)+' N','Rear'],[Math.round(p.mass)+' kg','Mass']])
 return ''
}

