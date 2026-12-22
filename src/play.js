import {$,button,tabs,controls,updateField,dialog,check} from './ui.js'
import {esc,icon,icBtn} from './icons.js'
import {state,save,build,current,download,unlocked} from './storage.js'
import {Vehicle,STEP} from './physics.js'
import {cars} from './roster.js'
import {buildFor} from './power.js'
import {Pilot} from './pilot.js'
import {settle,recordLabel,earned,price} from './career.js'
import {advance} from './competition.js'
import {descriptions,isLimited,hasRival,formatScore,formatTime,EventRun,finishKey,isTimed,marks,goals,formatMark,intro} from './events.js'
import {Controls} from './inputs.js'
import {Replay} from './replay.js'
import {DriftJudge} from './scoring.js'
import {Rig,viewNames} from './viewpoints.js'
import {World} from './world.js'
import {CarModel,carData} from './vehicle.js'
import {playHUD,updateHUD,timeText} from './hud.js'
import {drawTrace} from './instruments.js'
import {courses,modes} from './courses.js'
import {clamp,hypot,lerp,abs,wrap} from './math.js'

function standards(s){
 if(!intro(s.mode))return ''
 const par=goals(s,courses[s.course]||courses[0])
 const targets=s.mode==='Drift battle'?['75% of rival','Beat rival','Win by 35%']:par.map(goal=>formatMark(s.mode,goal))
 return '<div class="standards">'+targets.map((label,i)=>'<span class="rank'+(i+1)+'">'+marks[i+1]+'<b>'+label+'</b></span>').join('')+'</div>'+
    (s.mode==='Gymkhana'?'<p>Gold requires every gate. Pass at least 80% for silver or 55% for bronze.</p>':s.mode==='Drift battle'?'<p>Gold also requires at least '+formatScore(s.duration*9)+' drift points.</p>':'')
}
function medal(rank){return rank?'<span class="medal rank'+rank+'"><i></i>'+marks[rank]+'</span>':''}
function progress(){
 const n=earned(state.score).length,next=cars[n]
 const ratio=next?(state.score-price(n-1))/(price(n)-price(n-1)):1
 return '<div class="careerProgress"><strong>'+formatScore(state.score)+' pts</strong> · '+n+' / '+cars.length+' earned'+
 '<div class="ribbon"><i style="width:'+ratio*100+'%"></i></div>'+
 (next?formatScore(price(n)-state.score)+' pts until '+esc(next.model):'All cars earned')+(state.settings.sandbox?'  ·  Sandbox on':'')+'</div>'
}
function careerView(){
 const c=state.career
 const records=Object.entries(state.records).map(([k,v])=>'<div class="recordRow"><div>'+esc(k)+'<small>'+esc(cars.find(x=>x.id===c.drivers[k])?.model||'')+'</small></div>'+medal(c.medals[k])+'<strong>'+recordLabel(k,v)+'</strong></div>').join('')
 return dialog('Driver records',progress()+'<div class="metrics">'+[['Events',c.runs],['Battle wins',c.wins],['Best chain',formatScore(c.bestChain)]].map(([a,b])=>'<span>'+a+'<b>'+b+'</b></span>').join('')+'</div>'+
  '<div class="scroll">'+(records||'<p>Finish a competition or bank a drift chain to set your first record.</p>')+'</div>'+button('session','Back to session'),'wide')
}
function sessions(){
 const s=state.session
 const key=finishKey(s,courses[s.course]||courses[0])
 const best=state.records[key]
 const record=best?recordLabel(key,best):''
 return dialog('Session setup',
  '<div class="scroll"><h3>Mode</h3>'+tabs(modes,s.mode,'mode:')+
  '<p class="modeDesc">'+esc(descriptions[s.mode])+'</p>'+
  (s.mode==='Car meet'?'<h3>Minato · Upper deck</h3>':
   '<h3>Location</h3><div class="locationGrid">'+courses.map((c,i)=>button('course:'+i,'<span>'+esc(c.name)+'</span><small>'+(c.length/1000).toFixed(2)+' km</small>',s.course===i?'active':'')).join('')+'</div>'+
   '<p>'+esc(courses[s.course]?.opt.desc||'')+'</p>')+
  (isLimited(s.mode)?controls([{type:'range',key:'duration',label:'Run length',min:30,max:180,step:15,unit:'s'}],s,'session'):'')+
  (hasRival(s.mode)?controls([{type:'select',key:'rival',label:'Opponent',names:['Silvia S14','Silvia S15'],raw:false}],s,'session'):'')+
  controls([{type:'select',key:'weather',label:'Weather',names:['Clear','Wet','Rain','Fog'],raw:true},
   {type:'range',key:'hour',label:'Start time',min:0,max:23.5,step:.5,unit:'h'}],s,'session')+
  '<div class="timeRow">'+[[6,'Sunrise'],[13,'Noon'],[18,'Sunset'],[22.5,'Night']].map(([h,label])=>button('hour:'+h,label)).join('')+'</div>'+
  check('dynamic','Cycle through day and night',s,'session')+
  '<div id="standards">'+standards(s)+'</div>'+
  '</div><div class="eventLaunch">'+button('career','Records')+'<small id="best">'+(record?'Best   '+record:'')+'</small>'+button('drive',icon('flag',19)+'Drive','primary small')+'</div>','session')
}
function pauseView(a){
 return dialog('Paused',
 '<div class="pauseStats"><strong>'+esc(a.locationLabel())+'</strong><p>'+esc(state.session.mode)+' · '+timeText(a.v.time)+' · '+Math.floor(a.v.score||0).toLocaleString()+' pts</p></div>'+
 '<div class="pauseMenu">'+button('resume','Resume','primary small')+
 button('replay',icon('replay')+'Replay','flat',a.record.count>2?'':'disabled')+
 button('photo',icon('camera')+'Photo mode')+button('settings',icon('settings')+'Settings')+
 button('restart',icon('reset')+'Restart')+button('garage',icon('car')+'Garage')+'</div>'+
 '<p>Tap the handbrake as you turn in. Hold the throttle to keep the rear sliding, then ease off to straighten.</p>')
}
export const playTools={
 locationLabel(){return state.session.mode==='Car meet'?'Minato rooftop':courses[state.session.course]?.name||courses[0].name},
 resultView(){
    const e=this.event,judge=this.judge
    const payout=this.payout
    const main=formatMark(e.mode,e.value)
    const extra=e.gym?e.hits+' / '+e.targets.length+' gates  ·  +'+e.penalty+' s penalties  ·  −'+e.bonus+' s slide bonus':
      e.lap?e.hits+' gates  ·  +'+e.penalty+' s penalties':
      e.chase?'In sync  ·  '+e.bestSync.toFixed(2)+' s best link  ·  '+formatScore(e.pairScore)+' bonus pts':
      e.paired?'Rival   '+formatScore(e.rival)+' pts  ·  Margin '+(e.points>=e.rival?'+':'')+formatScore(e.points-e.rival)+' pts':'Target   '+formatScore(e.scoreGoal)+' pts'
    return dialog(e.result(),'<div class="resultBody scroll"><div class="eyebrow">'+esc(this.locationLabel())+' / '+e.mode+'</div><div class="headline"><strong>'+main+'</strong>'+medal(e.medal)+'</div><p>'+extra+'</p>'+
     (payout.best?'<div class="eyebrow recordTag">Personal best</div>':payout.record?'<p>Personal best  '+formatMark(e.mode,payout.record)+'</p>':'')+
     '<div class="metrics"><span>Best chain<b>'+formatScore(judge.best)+'</b></span><span>Transitions<b>'+judge.links+'</b></span><span>Impacts<b>'+e.errors+'</b></span></div>'+
     '<div class="payout">+'+formatScore(payout.earned)+' career points'+(payout.reward?'  ·  '+formatScore(payout.driving)+' driving  +  '+formatScore(payout.reward)+' event':'')+'</div>'+
     (payout.unlocked.length?'<p class="recordTag">Unlocked  '+payout.unlocked.map(c=>esc(c.model)).join(' · ')+'</p>':'')+progress()+'</div>'+
     '<div class="pauseMenu">'+button('restart',icon('reset')+'Retry','primary small')+button('replay',icon('replay')+'Replay')+button('photo',icon('camera')+'Photo mode')+button('garage',icon('car')+'Garage')+'</div>')
 },
 modalView(name){
    if(name==='session')return sessions()
    if(name==='career')return careerView()
    if(name==='pause')return pauseView(this)
    if(name==='result')return this.resultView()
    if(name==='map')return dialog('District map','<canvas id="worldMap" width="1540" height="1240"></canvas><p>Yellow marks your location. Choose a new starting point from the session menu.</p>','wide')
    return ''
 },
 playView(){
   this.ui.overlay.innerHTML=playHUD(this)
   this.refreshTrace()
   updateHUD(this,this.displayCar())
 },
 playInput(el){
   const {scope,field}=el.dataset
   if(scope==='session'){
      const s=state.session
      updateField(el,s);save();this.ui.draw()
      const key=finishKey(s,courses[s.course]||courses[0]),best=state.records[key]
      if($('#best'))$('#best').textContent=best?'Best   '+recordLabel(key,best):''
      if($('#standards'))$('#standards').innerHTML=standards(s)
   }
   if(scope==='play'&&field==='time'){this.seekReplay(+el.value)}
 },
 playAction(act,id){
   switch(act){
    case 'hour':state.session.hour=Number(id);this.ui.show('session');save();break
    case 'course':state.session.course=Number(id);this.ui.show('session');this.ui.draw();save();break
    case 'mode':
       state.session.mode=id
       if(id==='Car meet'){state.session.course=0;state.session.hour=22.5;state.session.weather='Clear'}
       if(id==='Gymkhana')state.session.course=6
       if(hasRival(id)&&state.session.rival==null)state.session.rival=state.id==='s15'?0:1
       this.ui.show('session');this.ui.draw();save();break
    case 'visit':this.visit();break
    case 'career':this.ui.show('career');break
    case 'seat':this.rivalView=!this.rivalView;this.rig.cut=true;this.ui.draw();break
    case 'drive':this.drive();break
    case 'pause':this.pause();break
    case 'resume':this.resume();break
    case 'restart':this.restart();break
    case 'garage':this.garage();break
    case 'changeCam':this.cycleCamera();break
    case 'map':
     this.ui.show('map');this.world.drawMap($('#worldMap'),this.v,true,this.lead);break
    case 'telemetry':
      if(this.mode==='replay')this.showTrace=!this.showTrace
      else {state.settings.telemetry=!state.settings.telemetry;save()}
      this.ui.draw();break
    case 'trace':this.traceKind=id;this.ui.draw();break
    case 'traceClose':this.showTrace=false;this.ui.draw();break
    case 'replay':this.replay();break
    case 'rate':this.rate=Number(id);this.ui.draw();break
    case 'play':if(this.cursor>=this.record.duration){this.cursor=0;this.world.clearFX();this.rig.cut=true}this.playing=!this.playing;this.ui.draw();break
    case 'backReplay':this.endReplay();break
    case 'csv':download(this.record.csv(),'Drift-'+current().id+'-telemetry.csv');break
   }
 },
 playKey(code){
   const k=state.bindings
   if(code===k.pause||code==='Escape'){if(this.mode==='replay')this.endReplay();else this.pause()}
   else if(code===k.camera)this.cycleCamera()
   else if(code===k.photo)this.photo()
   else if(code===k.telemetry)this.playAction('telemetry')
   else if(this.mode==='replay'){
     if(code==='Space')this.playAction('play')
     if(code==='ArrowLeft'||code==='ArrowRight'){
       this.cursor=clamp(this.cursor+(code==='ArrowLeft'?-.25:.25),0,this.record.duration);this.playing=false;this.world.clearFX();this.rig.cut=true;this.ui.draw()
     }
   }else if(code===k.map)this.playAction('map')
   else if(code===k.replay&&this.record.count>2)this.replay()
   else if(code===k.headlight){state.settings.headlight=!state.settings.headlight;save()}
   else if(code===k.up)this.v.changeGear(this.v.gear+1)
   else if(code===k.down)this.v.changeGear(this.v.gear-1)
   else if(code===k.meet&&this.world.meet.root.visible)this.visit()
   else if(code===k.reset)this.resetCar()
 },
 cycleCamera(){
   this.rig.set((this.rig.index+1)%viewNames.length)
   if(this.mode==='drive'){state.settings.camera=this.rig.index;save()}
   this.ui.toast(viewNames[this.rig.index]+(this.rig.index===5?' · Drag & arrow keys':''),1400)
   if(this.mode==='replay')this.ui.draw()
 },
 async drive(){
   if(this.loading)return
   this.loading=true
   this.startEngine();this.ui.show(null)
   this.sequence++
   this.requested=state.id
   $('#splash').classList.remove('done');$('#loadingText').textContent='Starting at '+this.locationLabel()
   try{
    const rival=hasRival(state.session.mode)?cars[state.session.rival===0?1:2]:null
    const [data,second]=await Promise.all([carData(state.id,1),rival?carData(rival.id,this.quality>0?1:2):null])
    this.world??=new World(this)
    await this.world.start(state.session)
    this.leadModel?.dispose();this.leadModel=this.lead=null
    if(rival){
      const b={...buildFor(rival),paint:rival.id==='s15'?'#ebedf3':'#017c84',livery:'Vector',vinyl:rival.id==='s15'?'#da2526':'#dedfe3',wing:2,rimColor:'#35393a'}
      this.lead=new Vehicle(rival,b,{mode:'Arcade'})
      this.leadModel=new CarModel(second,rival,b)
      this.world.scene.add(this.leadModel.root)
    }
    this.roadCar?.dispose()
    this.roadCar=new CarModel(data,current(),build())
    this.world.scene.add(this.roadCar.root)
    this.rig=new Rig(this.cam);this.rig.set(state.settings.camera)
    if(!this.controls){
      this.controls=new Controls(this)
      this.canvas.addEventListener('pointermove',e=>{if((this.mode==='drive'||this.mode==='replay')&&e.buttons)this.rig.drag(e.movementX,e.movementY)})
    }
    this.v=new Vehicle(current(),build(),state.settings)
    this.mode='drive';this.restart()
    this.frameMode(0,performance.now())
   }catch(e){console.error(e);this.mode='garage';this.ui.draw();this.ui.toast('Could not load this course. '+e.message,4000)}
   finally{
     this.loading=false;this.last=performance.now();$('#splash').classList.add('done')
   }
 },
 restart(){
   this.controls.reset()
   this.cam.clearViewOffset();this.cam.aspect=innerWidth/innerHeight
   this.cam.near=.036;this.cam.far=1800;this.cam.updateProjectionMatrix()
   this.context=null;this.tick=0;this.acc=0;this.totalsSent=false;this.payout=null;this.rivalView=false
   this.judge=new DriftJudge()
   this.event=new EventRun(state.session,this.world.route)
   if(this.lead){
      this.rivalJudge=new DriftJudge()
      this.pilot=new Pilot(this.world.route,{pace:.912,style:.89})
      this.world.spawn(this.lead,this.event.start+8.2)
   }
   this.record=new Replay(300,30,!!this.lead)
   this.world.spawn(this.v,this.event.start)
   if(state.session.mode==='Car meet')this.v.reset(128,256,-.071)
   this.context=this.world.physics(this.v)
   this.rig.cut=true;this.ui.show(null);this.ui.draw()
   this.world.clearFX?.()
   this.last=performance.now()
 },
 resetCar(){
   const meet=state.session.mode==='Car meet'
   const road=state.session.mode==='Free roam'?this.world.physics(this.v).near.road:this.world.route
   const near=road.nearest(this.v.x,this.v.z)
   const t=this.v.time,d=this.v.distance
   const s=this.event.resetDistance(near.s)
   this.event.resetAt(s)
   this.world.spawn(this.v,s,0,road)
   if(meet)this.v.reset(128,256,-.071)
   if(this.lead&&this.event.chase){this.world.spawn(this.lead,s+8.2);this.lead.time=t;this.pilot.reset();this.rivalJudge.lose('Reset')}
   this.v.time=t;this.v.distance=d;this.v.resetNumber=this.event.resets
   if(this.lead&&this.event.chase)this.lead.resetNumber=this.event.resets
   this.world.clearFX()
   this.v.sync=this.event.synced;this.v.pairScore=this.event.pairScore
   if(this.event.started)this.judge.lose(this.event.lap?'Reset  +4 s':'Reset')
   this.context=this.world.physics(this.v);this.rig.cut=true
 },
 garage(){
    if(this.visiting)this.leaveMeet()
    this.keys.clear();this.mode='garage';this.ui.show(null)
    this.bank()
    this.rig?.set(0)
    this.cam.near=.029;this.cam.far=165;this.cam.updateProjectionMatrix()
    this.orbit.preset('Hero',this.model)
    this.orbit.update(.1,true)
    this.ui.tab='Garage';this.ui.pop=null;this.ui.draw()
    this.roadCar?.dispose();this.roadCar=null
    this.leadModel?.dispose();this.leadModel=this.lead=null
    this.world.meet.close()
    if(!unlocked(cars.indexOf(current())))this.select('s13')
    this.ignition=false;this.revUntil=0
 },
 bank(){
   if(!this.judge||this.totalsSent)return
   const result=settle(state,this)
   if(!save())this.ui.toast('Results could not be saved in this browser')
   else if(!this.event.done&&result.unlocked.length)this.ui.toast('Unlocked '+result.unlocked.map(c=>c.model).join(' · '))
 },
 pause(){this.controls.reset();this.ui.show('pause');this.sound.update(null,null,false)},
 resume(){
   this.controls.reset();this.ui.show(null);this.sound.start()
   this.v.assists={...state.settings}
   this.last=performance.now()
 },
 replay(){
   this.world.clearFX()
   this.returnModal=this.ui.modal
   this.ui.show(null)
   this.mode='replay';this.rivalView=false;this.cursor=Math.max(0,this.record.duration-20)
   this.playing=true;this.rate=1;this.traceKind='Drift';this.showTrace=false
   this.beforeRig=this.rig.index
   this.rig.set(6);this.controls.reset();this.ui.draw()
 },
 endReplay(){
   this.world.clearFX()
   this.mode='drive';this.playing=false;this.rivalView=false
   this.rig.set(this.beforeRig);this.controls.reset()
   this.ui.draw();this.ui.show(this.returnModal);this.last=performance.now()
 },
 seekReplay(t){
   this.cursor=t;this.playing=false;this.world.clearFX();this.rig.cut=true
   const toggle=$('[data-act="play"]')
   if(toggle)toggle.innerHTML=icon('play',22)
   this.refreshTrace()
 },
 refreshTrace(){
   if(this.mode==='replay'&&this.showTrace)drawTrace(this.record,this.traceKind,this.cursor,t=>{
      this.seekReplay(t)
   },this.rivalView)
 },
 displayCar(){
   return this.mode==='replay'||this.mode==='photo'&&this.beforePhoto==='replay'?this.record.at(this.cursor):this.v
 },
 displayLead(){
   if(!this.lead)return null
   return this.mode==='replay'||this.mode==='photo'&&this.beforePhoto==='replay'?this.record.at(this.cursor,true):this.lead
 },
 stepRun(input){
   if(this.event.done)return
   const hit=advance(this,input)
   if(hit>2.9)this.sound.hit('crash',clamp(hit/10))
   if(this.event.done){
      this.bank();this.controls.reset();this.sound.update(null,null,false)
      this.ui.show('result')
   }
 },
 frameMode(dt,now){
   const live=this.mode==='drive'
   const input=live?this.controls.get():{}
   if(live&&this.mode!=='drive')return
   if(!this.ui.modal){
     if(live){
       this.acc+=dt
       while(this.acc>=STEP&&!this.ui.modal){this.stepRun(input);this.acc-=STEP}
     }else if(this.playing){
       this.cursor=clamp(this.cursor+dt*this.rate,0,this.record.duration)
       if(this.cursor===this.record.duration){this.playing=false;this.ui.draw()}
       if(this.showTrace&&this.frames%4===0)this.refreshTrace()
     }
   }
   const v=this.displayCar(),w=this.world,lead=this.displayLead()
   const motion=this.ui.modal?0:live?dt:this.playing?dt*this.rate:0
   this.roadCar.place(v,v.height,v.grade)
   this.roadCar.extras.lamps.visible=state.settings.headlight
   this.roadCar.setLights(state.settings.headlight,dt)
   if(lead){
      this.leadModel.place(lead,lead.height,lead.grade)
      this.leadModel.setLights(true,dt)
   }
   const follow=lead&&this.rivalView
   const cockpit=this.rig.index===1&&!input.look
   this.roadCar.seated(cockpit&&!follow)
   this.leadModel?.seated(cockpit&&follow)
   if(cockpit)(follow?this.leadModel:this.roadCar).updateDials?.(follow?lead:v)
   this.rig.update(follow?lead:v,follow?this.leadModel:this.roadCar,this.ui.modal?0:dt,{back:input.look,keys:this.keys,world:w,route:w.route,partner:live?null:follow?v:lead})
   w.show(v,motion,lead)
   this.renderer.toneMappingExposure=w.exposure
   w.film.render()
   this.sound.update(follow?lead:v,follow?this.lead.p:this.p,!this.ui.modal&&(live||this.playing),this.context?.tunnel,v.wet)
   updateHUD(this,v)
 }
}
