import {button,controls,$,updateField} from './ui.js'
import {icBtn,icon} from './icons.js'
import {RAD,clamp} from './math.js'
import {download} from './storage.js'

function photoSettings(o){
 return controls([
   {type:'range',key:'focal',label:'Focal length',min:18,max:132,step:1,unit:'mm'},
   {type:'range',key:'aperture',label:'Aperture · f/',min:1.2,max:18,step:.1},
   {type:'range',key:'focus',label:'Focus distance',min:.2,max:45,step:.1,unit:'m'},
   {type:'range',key:'exposure',label:'Exposure',min:-2,max:2,step:.1,unit:'EV'},
   {type:'range',key:'roll',label:'Roll',min:-75,max:75,step:1,unit:'°'},
   {type:'range',key:'blur',label:'Motion blur',min:0,max:100,step:1,unit:'%'},
   {type:'range',key:'distance',label:'Distance',min:.55,max:26,step:.05,unit:'m'},
   {type:'range',key:'azimuth',label:'Orbit',min:-180,max:180,step:1,unit:'°'},
   {type:'range',key:'elevation',label:'Elevation',min:-15,max:86,step:1,unit:'°'},
   ...['x','y','z'].map(k=>({type:'range',key:k,label:'Target '+k.toUpperCase(),min:k==='y'?0:-8,max:8,step:.05,unit:'m'}))
 ],o,'photo')
}
export const photoTools={
 photo(){
   this.beforePhoto=this.mode
   this.beforePanel=this.ui.modal
   this.beforePlaying=this.playing
   this.playing=false;this.mode='photo';this.ui.show(null);this.ui.pop=null
   this.keys.clear()
   const o=this.orbit,guest=this.visiting
   const v=guest?{x:guest.x,z:guest.z,yaw:guest.a,height:.004}:this.beforePhoto==='garage'?null:this.rivalView?this.displayLead():this.displayCar()
   this.model.seated(false);this.roadCar?.seated(false);this.leadModel?.seated(false)
   this.photoOrigin=v?[v.x,v.height||0,v.z]:[0,0,0]
   this.restoreOrbit={az:o.az,el:o.el,d:o.d,auto:o.auto,target:o.target.clone(),offset:o.offset,lift:o.lift,zoom:o.zoom}
   if(v){
     o.az=guest?o.az:.94-v.yaw;o.d=7.51;o.el=.21
     o.target.set(v.x,(v.height||0)+.58,v.z)
   }
   o.auto=false;o.free=true;o.minY=this.photoOrigin[1]+.08
   o.lift=0;o.offset=0;o.zoom=1;o.focal=45
   o.update(0,true)
   this.photoParams={focal:45,aperture:5.6,focus:o.d-.32,exposure:0,roll:0,blur:0}
   this.photoHide=false
   this.ui.draw()
 },
 photoView(){
   const o=this.orbit,q=this.photoParams
   Object.assign(q,{distance:o.d,azimuth:o.az/RAD,elevation:o.el/RAD,x:o.target.x-this.photoOrigin[0],y:o.target.y-this.photoOrigin[1],z:o.target.z-this.photoOrigin[2]})
   return (this.photoHide?'':'<div class="panel photoParams"><div class="panelTitle"><h2>Photo mode</h2>'+icBtn('photoClose','close','Exit photo mode')+'</div><div class="fields scroll">'+photoSettings(q)+'<p>Drag to orbit. Right-drag or Shift-drag to pan. Scroll to zoom.</p></div></div>')+
   '<div class="shutter">'+icBtn('photoUI','eye','Toggle controls')+button('capture',icon('camera',19)+'Save PNG','primary small')+'</div>'
 },
 photoInput(el){
   const q=this.photoParams,o=this.orbit
   updateField(el,q)
   o.focal=q.focal;o.roll=q.roll*RAD
   const key=el.dataset.field
   if(key==='distance')o.d=q.distance
   if(key==='azimuth')o.az=q.azimuth*RAD
   if(key==='elevation')o.el=q.elevation*RAD
   if(['x','y','z'].includes(key))o.target[key]=this.photoOrigin[['x','y','z'].indexOf(key)]+q[key]
 },
 framePhoto(dt){
   const q=this.photoParams
   this.orbit.update(dt)
   const studio=this.beforePhoto==='garage',film=studio?this.film:this.world.film
   this.renderer.toneMappingExposure=(studio?.786:this.world.exposure)*(2**q.exposure)
   film.focus.value=q.focus
   film.aperture.value=clamp(16/q.aperture,.22,11.5)
   film.range.value=clamp(q.aperture*1.43*45/q.focal,.6,32)
   film.motion.value=q.blur*.00066
   film.render(true)
 },
 capture(){
   this.framePhoto(.1)
   this.canvas.toBlob(blob=>{
     if(!blob){this.ui.toast('Could not capture this frame');return}
     download(blob,'Drift-District-'+this.model.spec.id+'-'+Date.now()+'.png')
     this.ui.toast('Photo captured')
   },'image/png')
 },
 closePhoto(){
   const o=this.orbit
   Object.assign(o,this.restoreOrbit,{free:false,minY:.1,roll:0})
   this.mode=this.beforePhoto
   this.cam.clearViewOffset()
   this.cam.aspect=innerWidth/innerHeight;this.cam.updateProjectionMatrix()
   this.film.motion.value=0
   this.playing=this.beforePlaying
   this.ui.draw()
   if(this.beforePanel)this.ui.show(this.beforePanel)
   this.last=performance.now()
 }
}
