import {app} from './src/main.js'
import {T} from './src/graphics.js'
import {state,current,build} from './src/storage.js'
import {STEP} from './src/physics.js'
import {courses,modes} from './src/courses.js'
import {cars} from './src/roster.js'

const tray=parent.document.querySelector('#tray')
const text=s=>parent.document.querySelector('#report').textContent=s
const check=(s)=>parent.document.querySelector(s)
function select(id,list){
 return '<select aria-label="'+id+'" id="'+id+'">'+list.map((r,i)=>'<option value="'+i+'">'+r+'</option>').join('')+'</select>'
}
const frame=()=>new Promise(requestAnimationFrame)
async function ship(name,payload){
 const res=await fetch('/'+name,{method:'POST',headers:{'x-stage':'__STAGE_TOKEN__'},body:payload})
 if(!res.ok)throw Error('Export failed • '+res.status)
}
const blob=(canvas,fmt='jpeg',quality=.96)=>new Promise(resolve=>canvas.toBlob(resolve,'image/'+fmt,quality))
async function output(name){
 const data=await blob(app.canvas)
 await ship('preview/'+name+'.jpg',data)
 text('Saved '+name+' · '+Math.round(data.size/1024)+' KiB')
}
async function home(){
 if(app.mode==='photo')app.closePhoto()
 if(app.mode!=='garage')app.garage()
 app.ui.show(null)
}
async function go(){
 const s=state.session
 s.course=+check('#course').value;s.hour=+check('#hour').value;s.weather=check('#weather').selectedOptions[0].textContent
 s.mode=modes[+check('#mode').value]
 await home()
 await app.drive()
 app.ui.show(null)
 app.world.spawn(app.v,+check('#metres').value)
 app.context=app.world.physics(app.v)
 app.rig.cut=true
 app.renderer.updateFrame(0)
 app.frameMode(0,performance.now())
}
async function scripted(){
 await go()
 app.restart()
 const inputs=t=>({throttle:t<5?1:.67,steer:t<3.27?0:t<4.66?-.88:-.38,hand:t>3.57&&t<3.806?1:0})
 for(let t=0;t<4.663;t+=STEP){
    app.stepRun(inputs(t))
    if(t>2.769&&app.tick%3===0){
       app.roadCar.place(app.v,app.v.height,app.v.grade)
       app.world.show(app.v,3*STEP)
    }
 }
 app.rig.cut=true
 app.renderer.updateFrame(0)
 app.frameMode(0,performance.now())
 app.frozen=true
 await output('drift')
}
const actions={
 'Garage':home,
 'Load car':async()=>{await home();await app.select(cars[+check('#vehicle').value].id)},
 'Go':go,
 'Drift sample':scripted,
 'Freeze':()=>{app.frozen=!app.frozen;text(app.frozen?'Fixed camera':'Playing')},
 'View':()=>{if(app.mode==='garage'){app.orbit.preset(check('#angle').selectedOptions[0].textContent,app.model);app.orbit.update(0,true)}else app.cycleCamera()},
 'Inspect':async()=>{
    app.renderer.updateFrame(0)
    if(app.mode==='garage')app.frame(performance.now())
    else app.frameMode(0,performance.now())
    await output('shot')
 },
 'Clean UI':()=>{const o=document.querySelector('#overlay');o.hidden=!o.hidden},
 'Audit':async()=>{const test=await import('./audit.js');await test.audit({text,app,home,go,ship,blob,frame,check})},
 'Film':async()=>{const tool=await import('./trailer.js');await tool.run({text,app,home,go,ship,blob,frame,check})}
}
async function init(){
 while(!app.visible)await frame()
 const gameFrame=app.frame.bind(app)
 app.renderer.setAnimationLoop(t=>{if(!app.frozen)gameFrame(t)})
 state.settings.sound=false
 state.settings.sandbox=true;state.settings.camera=0
 tray.innerHTML=select('vehicle',cars.map(c=>c.model))+select('angle',['Hero','Rear','Front','Side','Top','Wheel','Cabin','Engine'])+
 select('course',courses.map(c=>c.name))+select('mode',modes)+select('weather',['Clear','Wet','Rain','Fog'])+
 '<label>Hour <input type="number" value="18" step=".5" id="hour"></label><label>Metres <input type="number" value="0" id="metres"></label>'+
 Object.keys(actions).map(key=>'<button>'+key+'</button>').join('')+'<label>Take <input id="take" value="test"></label>'
 tray.addEventListener('click',async e=>{
   if(e.target.tagName!=='BUTTON')return
   const id=e.target.textContent
   try{
    text(id+'…')
    if(!['Inspect','Freeze','Clean UI'].includes(id))app.frozen=false
    await actions[id]()
    if(check('#report').textContent===id+'…')text(id+' • '+current().model+' • '+app.backend+' • '+Math.round(app.fps)+' FPS')
   }catch(e){text(e.stack||e.message);console.error(e)}
 })
 text('Ready • '+app.backend)
}
init()
