import {dynoTools} from './instruments.js'
import {photoTools} from './photo.js'
import {socialTools} from './social.js'
import {playTools} from './play.js'
import {T,makeRenderer} from './graphics.js'
import {Orbit} from './camera.js'
import {makeWorkshop} from './workshop.js'
import {CarModel,carData} from './vehicle.js'
import {Film} from './film.js'
import {cars} from './roster.js'
import {derive,boostTarget} from './power.js'
import {UI,$} from './ui.js'
import {state,save,read,build,current,unlocked} from './storage.js'
import {MotorSound} from './sound.js'
import {clamp,damp} from './math.js'

class District{
 constructor(){
   this.mode='garage';this.sequence=0
   this.canvas=$('#screen')
   this.orbit=null
   this.sound=new MotorSound(state.settings)
   this.ignition=false;this.revUntil=0
   this.keys=new Set()
   this.showcase={rpm:0,boost:0,gear:1,throttle:0,load:0}
   this.quality=state.settings.quality
 }
 async init(){
   const data=carData(state.id)
   const ready=Promise.all([document.fonts.load('italic 900 56px "Barlow Condensed"'),document.fonts.load('700 24px "Barlow Condensed"'),document.fonts.load('700 15px Barlow')])
   this.renderer=await makeRenderer(this.canvas)
   this.backend=this.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
   await ready
   const scene=this.scene=new T.Scene(),cam=this.cam=new T.PerspectiveCamera(30,innerWidth/innerHeight,.029,165)
   this.orbit=new Orbit(cam,this.canvas,()=>this.mode==='garage'||this.mode==='photo'||this.mode==='meet')
   this.studio=makeWorkshop(scene,{quality:this.quality});this.studio.update()
   this.film=new Film(this.renderer,scene,cam,this.quality,true)
   this.model=new CarModel(await data,current(),build())
   this.requested=state.id
   scene.add(this.model.root)
   this.p=derive(current(),build())
   this.ui=new UI(this)
   this.bindEvents()
   this.resize()
   this.ui.draw()
   this.orbit.update(0,true)
   this.last=performance.now();this.fps=60;this.since=this.last;this.frames=0
   this.renderer.setAnimationLoop(now=>this.frame(now))
 }
 resize(){
   const dpr=Math.min(1.5,devicePixelRatio)
   const max=[1280,1680,2320][this.quality]
   this.renderer.setPixelRatio(Math.min(max/Math.max(innerWidth,innerHeight),dpr*state.settings.resolution))
   this.renderer.setSize(innerWidth,innerHeight,false)
   this.cam.aspect=innerWidth/innerHeight
   this.cam.updateProjectionMatrix()
   if(this.mode==='garage')this.ui.draw()
   else this.resizeMode?.()
 }
 async select(id){
   const c=cars.find(c=>c.id===id)
   if(!c||!unlocked(cars.indexOf(c)))return
   this.requested=id
   const request=++this.sequence
   try{
     const data=await carData(id)
     if(request!==this.sequence||this.mode!=='garage')return
     const next=new CarModel(data,c,build(c))
     this.model.dispose()
     this.model=next;this.scene.add(next.root)
     state.id=id;save()
     this.p=derive(c,build())
     this.ui.pop=null
     this.ignition=false;this.showcase.rpm=0
     this.orbit.preset('Hero',this.model);this.ui.draw()
   }catch(e){console.error(e);this.ui.toast('Unable to load '+c.model)}
 }
 apply(){
   const c=current(),b=build()
   this.p=derive(c,b)
   this.model.configure(b);this.model.pose()
   if(!save())this.ui.toast('Browser storage unavailable')
   this.ui.updateStats()
 }
 preferences(k){
   if(k==='sound')this.sound.start()
   if(k==='resolution')this.resize()
   if(k==='quality'&&this.quality!==state.settings.quality){
      this.quality=state.settings.quality
      this.film.dispose()
      this.film=new Film(this.renderer,this.scene,this.cam,this.quality,true)
      this.studio.sun.castShadow=this.quality>0
      this.resize();this.world?.qualityChanged(this.quality)
   }
   if(k==='sandbox'&&!unlocked(cars.indexOf(current())))this.select('s13')
   if(this.mode==='garage')this.ui.draw()
 }
 async importSave(file){
   if(!file||file.size>8388608){this.ui.toast('Choose a Drift District save under 8 MB');return}
   try{
     const data=JSON.parse(await file.text())
     if(!data.builds||!data.settings||!data.bindings||!cars.some(c=>c.id===data.id))throw Error()
     const prior={...state}
     Object.assign(state,read(JSON.stringify(data)))
     if(!save()){Object.assign(state,prior);this.ui.toast('Storage full. Previous save kept.');return}
     this.sound.prefs=state.settings
     this.preferences('quality')
     await this.select(state.id);this.ui.show(null);this.ui.toast('Save imported')
   }catch{this.ui.toast('This file is not a Drift District save')}
 }
 startEngine(){
   this.sound.start()
   if(!this.ignition){this.sound.hit('start');this.ignition=true;this.showcase.rpm=460}
 }
 bindEvents(){
   window.addEventListener('resize',()=>this.resize())
   window.addEventListener('keydown',e=>{
     if(this.ui.binding){
       e.preventDefault();let key=this.ui.binding
       if(e.code!=='Escape'||key==='pause'){
         const prev=Object.keys(state.bindings).find(k=>k!==key&&k!=='rev'&&state.bindings[k]===e.code)
         if(prev&&key!=='rev')state.bindings[prev]=state.bindings[key]
         state.bindings[key]=e.code;save()
       }
       this.ui.show('settings');return
     }
     if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){
       if(e.code==='Escape')e.target.blur()
       return
     }
     if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
     if(this.ui.modal){
       if(e.code==='Escape'||e.code===state.bindings.pause)this.ui.act('close')
       else if(e.code==='Enter'&&this.ui.modal==='session')this.action('drive')
       return
     }
     this.keys.add(e.code)
     if(['Space','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.code))e.preventDefault()
     if(this.mode==='garage'){
       if(e.code==='Escape'){if(this.ui.pop){this.ui.pop=null;this.ui.draw()}else this.ui.act('nav:Garage')}
       if(e.code==='Enter')this.ui.act('drive')
       if(e.code===state.bindings.rev)this.startEngine()
       if(e.code==='ArrowLeft'||e.code==='ArrowRight')this.ui.act(e.code==='ArrowLeft'?'prev':'next')
       if(e.code===state.bindings.photo)this.ui.act('photo')
     }else this.keyMode(e.code)
   })
   window.addEventListener('keyup',e=>this.keys.delete(e.code))
   const suspend=()=>{
      this.keys.clear()
      if(this.mode==='drive'&&!this.ui.modal)this.pause()
      this.revUntil=0
      if(document.hidden)this.sound.ctx?.suspend()
   }
   window.addEventListener('blur',suspend)
   document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else if(this.ignition)this.sound.start()})
   window.addEventListener('pointerdown',e=>{
      if(e.target.closest('[data-act="rev"]')){this.holdRev=true;this.startEngine()}
   })
   for(let k of ['pointerup','pointercancel'])window.addEventListener(k,()=>this.holdRev=false)
 }
 frame(now){
   const dt=clamp((now-this.last)/1000,0,.1)
   this.last=now
   if(++this.frames&&now-this.since>800){this.fps=1000*this.frames/(now-this.since);this.frames=0;this.since=now}
   if(this.ui.modal==='settings')this.ui.updatePad()
   if(this.mode==='garage'){
     const m=this.model,g=this.showcase,eng=this.p
     const revving=this.keys.has(state.bindings.rev)||this.revUntil>now||this.holdRev
     const rpmTarget=revving?eng.maxRPM-180+Math.sin(now*.058)*123:eng.idle+Math.sin(now*.011)*21
     g.rpm=damp(g.rpm,rpmTarget,revving?4.21:2.37,dt)
     g.throttle=revving?1:0;g.boost=damp(g.boost,boostTarget(eng,g.rpm,g.throttle),4,dt)
     g.limiter=g.rpm>=eng.maxRPM-102
     if(this.pulling){
       this.pullFrame(dt)
       if(this.pulling){g.rpm=this.pullRPM;g.throttle=1;g.boost=boostTarget(eng,g.rpm)}
     }
     this.sound.update(g,eng,this.ignition)
     m.root.position.y=this.ignition?Math.sin(now*.054)*.0016:0
     m.root.rotation.z=this.ignition?Math.sin(now*.027)*g.throttle*.002:0
     m.seated(this.orbit.cabin&&this.orbit.d<1.09)
     if(this.orbit.cabin)m.updateDials?.(this.ignition?g:null)
     m.animate(dt);this.orbit.update(dt)
     this.film.focus.value=this.orbit.distance*.944
     this.film.range.value=Math.max(2.9,this.orbit.distance*1.44)
     this.film.aperture.value=2.35
     this.renderer.toneMappingExposure=.786
     this.film.render()
   }else if(this.mode==='photo')this.framePhoto(dt)
   else if(this.mode==='meet')this.meetFrame(dt)
   else this.frameMode(dt,now)
   if(!this.visible){this.visible=true;$('#splash').classList.add('done')}
 }
 action(act,id,el,event){
   if(act==='chart'){this.plotType=id;this.ui.draw()}
   else if(act==='pull')this.pull()
   else if(act==='photo')this.photo()
   else if(act==='photoUI'){this.photoHide=!this.photoHide;this.ui.draw()}
   else if(act==='capture')this.capture()
   else if(act==='photoClose')this.closePhoto()
   else if(this.mode==='meet')this.meetAction(act,id)
   else this.playAction(act,id,el,event)
 }
 input(el){if(el.dataset.scope==='photo')this.photoInput(el);else this.playInput(el)}
 drawMode(){
   if(this.mode==='photo')this.ui.overlay.innerHTML=this.photoView()
   else if(this.mode==='meet')this.ui.overlay.innerHTML=this.meetView()
   else this.playView()
 }
 keyMode(code){
   if(this.mode==='photo'){
      if(code==='Escape'||code===state.bindings.photo)this.closePhoto()
      if(code==='Enter')this.capture()
      if(code==='KeyH')this.action('photoUI')
   }else if(this.mode==='meet')this.meetKey(code)
   else this.playKey(code)
 }
}
Object.assign(District.prototype,dynoTools,photoTools,playTools,socialTools)
export const app=new District()
app.init().catch(e=>{
  console.error(e);$('#loadingText').textContent='Unable to start the renderer. Use a browser with WebGPU or WebGL 2. '+e.message
})
