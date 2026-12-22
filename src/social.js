import {carData,CarModel} from './vehicle.js'
import {copy,current,save,state,unlocked,keyName} from './storage.js'
import {dyno,derive} from './power.js'
import {cars} from './roster.js'
import {button} from './ui.js'
import {icon,icBtn,esc} from './icons.js'

export const socialTools={
 async visit(index){
    if(!this.world.meet.root.visible)return
    const list=this.world.meet.cars
    if(index==null){
       const closest=this.world.meet.nearest(this.v)
       index=closest?list.indexOf(closest):this.meetIndex||0
    }
    this.meetIndex=(index+list.length)%list.length
    const entry=list[this.meetIndex]
    const seq=++this.sequence
    const {spec,b,model,x,z,a}=entry
    if(!this.visiting){
       this.returnOrbit={az:this.orbit.az,el:this.orbit.el,auto:this.orbit.auto,d:this.orbit.d,
          offset:this.orbit.offset,lift:this.orbit.lift,zoom:this.orbit.zoom,target:this.orbit.target.clone()}
    }else this.removeVisitor()
    this.mode='meet';this.controls.reset();this.sound.update(null,null,false)
    this.visiting=entry
    this.meetCompare=false
    this.meetModel=null
    const o=this.orbit
    Object.assign(o,{cabin:false,d:6.65,az:.682-a,el:.193,auto:false,offset:0,lift:.016,zoom:1.042})
    o.target.set(x,.66,z)
    this.cam.near=.026
    o.update(0,true)
    this.ui.draw()
    try{
       const data=await carData(spec.id)
       if(this.sequence!==seq||this.visiting!==entry)return
       const hi=this.meetModel=new CarModel(data,spec,b)
       hi.root.position.copy(model.root.position);hi.root.rotation.copy(model.root.rotation)
       this.world.meet.root.add(hi.root)
       hi.animate(1)
       model.root.visible=false
       if(this.mode==='meet')this.ui.draw()
    }catch{
       this.ui.toast('Using the driving model for this car')
    }
 },
 removeVisitor(){
    if(!this.visiting)return
    this.visiting.model.root.visible=true
    this.meetModel?.dispose()
    this.meetModel=null;this.visiting=null
 },
 leaveMeet(){
    this.sequence++
    this.removeVisitor()
    Object.assign(this.orbit,this.returnOrbit)
    this.controls.reset();this.mode='drive';this.rig.cut=true
    this.cam.near=.036;this.cam.clearViewOffset()
    this.ui.draw();this.last=performance.now()
 },
 meetFrame(dt){
    const w=this.world
    this.meetModel?.animate(dt)
    this.orbit.update(dt)
    this.renderer.toneMappingExposure=w.exposure*1.12
    w.film.motion.value=0;w.film.focus.value=this.orbit.distance-.47
    w.film.range.value=this.orbit.distance*1.29;w.film.aperture.value=2.51
    w.film.render()
 },
 meetView(){
    const {spec,b}=this.visiting,p=derive(spec,b),o=this.meetModel?.open||{}
    const d=dyno(p),self=dyno(this.p)
    const available=unlocked(cars.indexOf(spec)),n=this.meetIndex
    const heading='<div class="eyebrow">Minato meet  /  '+String(n+1).padStart(2,'0')+' of 08</div>'
    const parts=[['Hood','Hood'],['Door 1','Doors'],['Trunk','Trunk'],['Lights off','Lights']].map(([k,label])=>button('greet:'+k,label,o[k]?'flat accent':'flat',this.meetModel?'':'disabled')).join('')
    const compare=this.meetCompare?'<aside class="panel compare"><div class="panelTitle"><h3>Compare builds</h3>'+icBtn('compare','close','Close comparison')+'</div><div class="specRow"><b></b><b>Lineup</b><b>Yours</b></div>'+
      [['Power',Math.round(d.peak)+' hp',Math.round(self.peak)+' hp'],['Torque',Math.round(d.torque)+' Nm',Math.round(self.torque)+' Nm'],
       ['Weight',Math.round(p.mass)+' kg',Math.round(this.p.mass)+' kg'],['Engine',p.engine.engine,this.p.engine.engine],['Drive',b.drive,this.p.b.drive],
       ['Gearbox',b.gearbox,this.p.b.gearbox],['Tires',b.tire,this.p.b.tire]].map(row=>'<div class="specRow">'+row.map(value=>'<span>'+esc(value)+'</span>').join('')+'</div>').join('')+'</aside>':''
    return '<div class="meetTop"><div>'+heading+'<h2>'+esc(spec.model)+'</h2><b>'+esc(spec.make)+' / '+spec.year+'  ·  '+esc(p.engine.engine)+'  ·  '+Math.round(d.peak)+' HP</b></div>'+
      '<div class="meetNav">'+icBtn('visitPrev','prev','Previous build')+icBtn('visitNext','next','Next build')+icBtn('photo','camera','Photo mode')+icBtn('leaveMeet','close','Return to my car')+'</div></div>'+
      compare+'<div class="meetBar panel"><div>'+parts+'</div><div>'+button('compare','Compare',this.meetCompare?'flat accent':'flat')+
      button('copySetup',icon('save',16)+(available?'Save as preset':'Car locked'),'primary small',available?'':'disabled')+'</div></div>'
 },
 meetAction(action,id){
   if(action==='visitPrev'||action==='visitNext')return this.visit(this.meetIndex+(action==='visitPrev'?-1:1))
   if(action==='leaveMeet')return this.leaveMeet()
   if(action==='compare')this.meetCompare=!this.meetCompare
   if(action==='greet'&&this.meetModel){
      this.meetModel.toggle(id)
      if(id==='Door 1')for(const door of ['Door -1','Rear door 1','Rear door -1'])this.meetModel.toggle(door)
   }
   if(action==='copySetup'){
      const {spec,b}=this.visiting
      if(!unlocked(cars.indexOf(spec)))return
      const list=state.presets[spec.id]??=[]
      const name='Minato meet 0'+(this.meetIndex+1)
      if(list.some(x=>x.name===name&&JSON.stringify(b)===JSON.stringify(x.b)))this.ui.toast('Already in '+spec.model+' builds')
      else{
         list.push({name,b:copy(b)})
         if(save())this.ui.toast('Saved to '+spec.model+' · Builds')
         else{list.pop();this.ui.toast('Not enough local storage')}
      }
   }
   this.ui.draw()
 },
 meetKey(code){
    if(['Escape',state.bindings.meet,state.bindings.pause].includes(code))this.leaveMeet()
    if(code==='ArrowLeft'||code==='ArrowRight')this.meetAction(code==='ArrowLeft'?'visitPrev':'visitNext')
    if(code===state.bindings.photo)this.photo()
 }
}
