import {prepareSticker} from './decals.js'
import {bench} from './garageInfo.js'
import {controller,readPad} from './inputs.js'
import {recordLabel,price} from './career.js'
import {brand,esc,icon,icBtn} from './icons.js'
import {current,state,build,save,unlocked,presets,copy,keyName,defaults,binds,download} from './storage.js'
import {cars} from './roster.js'
import {derive,dyno,buildFor} from './power.js'
import {visual,mechanical,palette,assistOptions,kits} from './options.js'

export const $=s=>document.querySelector(s)
export const $$=s=>[...document.querySelectorAll(s)]
const D='data-act='
export const button=(act,label,cls='flat',extra='')=>'<button '+D+'"'+act+'" class="'+cls+'" '+extra+'>'+label+'</button>'
export const tabs=(names,key,prefix,cls='tabs')=>'<div class="'+cls+'">'+names.map(name=>button(prefix+name,name,name===key?'active':'')).join('')+'</div>'
const nav=['Garage','Customize','Tuning','Dyno']
export function header(ui){
 return '<header>'+button('nav:Garage',brand,'logo','aria-label="Drift District garage"')+
  tabs(nav,ui.tab,'nav:','nav')+
  '<nav class="utilities">'+icBtn('sound',state.settings.sound?'audio':'mute',state.settings.sound?'Mute audio':'Enable audio')+
  icBtn('settings','settings','Settings')+icBtn('full','full','Full screen')+'</nav></header>'
}
const setValue=(obj,key,v)=>/^gear\d/.test(key)?obj.gears[+key[4]]=v:obj[key]=v
const getValue=(obj,key)=>/^gear\d/.test(key)?obj.gears[+key[4]]:obj[key]
const pct=(v,a,b)=>(v-a)/(b-a)*100+'%'
const fmt=(v,step,unit='')=>Number(v).toFixed(step<.1?2:step<1?1:0)+(unit==='°'?unit:' '+unit)
export function controls(list,obj,scope='build'){
 return list.map(o=>{
  const {key,label,type,names,raw,unit,step,min,max}=o,v=getValue(obj,key),attr=' data-field="'+key+'" data-scope="'+scope+'" aria-label="'+esc(label)+'"'
  if(type==='upload')return '<div class="decalPicker">'+(v?'<img alt="Applied door decal" src="'+v+'">':'')+button('upload',v?'Replace image':'Upload decal','flat accent')+(v?button('removeImage','Remove'):'<small>PNG, JPEG or WebP<br>Up to 8 MB</small>')+'<input hidden type="file" id="sticker" accept="image/png,image/jpeg,image/webp"></div>'
  if(type==='range')return '<label class="slider"><span>'+label+'</span><output>'+fmt(v,step,unit)+'</output><input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" data-unit="'+(unit||'')+'" style="--pct:'+pct(v,min,max)+'"'+attr+'></label>'
  if(type==='select')return '<label class="row"><span>'+label+'</span><span class="pick"><select'+attr+(raw?' data-raw':'')+'>'+names.map((name,i)=>'<option value="'+esc(raw?name:i)+'"'+((raw?name:i)===v?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select>'+icon('down',14)+'</span></label>'
  if(type==='text')return '<label class="row"><span>'+label+'</span><input type="text" value="'+esc(v)+'" maxlength="'+o.length+'"'+attr+'></label>'
  if(type==='color')return '<div class="colors"><label class="row"><span>'+label+'</span><span class="colorCode">'+esc(v)+'</span><input type="color"'+attr+' value="'+esc(v)+'"></label><div class="swatches">'+palette.map(c=>button('paint:'+key+':'+c,'',v.toLowerCase()===c?'active':'','style="--swatch:'+c+'" aria-label="'+c+'"')).join('')+'</div></div>'
  return ''
 }).join('')
}
export function updateField(el,obj){
 const {field:key,unit}=el.dataset
 const v=el.type==='text'||el.type==='color'||el.hasAttribute('data-raw')?el.value:Number(el.value)
 setValue(obj,key,v)
 if(el.type==='range'){
  el.style.setProperty('--pct',pct(v,+el.min,+el.max))
  el.parentElement.querySelector('output').textContent=fmt(v,+el.step,unit)
 }
 if(el.type==='color')el.previousElementSibling.textContent=v
 return v
}
export function stats(p,compact=false){
 const d=dyno(p)
 return '<div class="stats'+(compact?' compact':'')+'">'+
   '<span><b>'+Math.round(d.peak)+'</b> HP</span><i></i><span><b>'+Math.round(d.torque)+'</b> NM</span><i></i><span><b>'+Math.round(p.mass).toLocaleString('en-US')+'</b> KG</span><i></i><span><b>'+p.b.drive+'</b></span></div>'
}
function nameplate(){
 const c=current(),parts=c.model.split(' '),last=parts.length>1?parts.pop():''
 return '<section class="vehicleLabel"><div class="eyebrow"><span class="flagJP '+(c.make==='BMW'?'de':c.make==='Ford'?'us':'')+'"></span>'+esc(c.make)+' <span class="slash">/</span> '+c.year+'</div>'+
  '<div class="nameLine">'+button('cars','<h1>'+esc(parts.join(' '))+' <em>'+esc(last)+'</em></h1>','name','aria-label="Select vehicle"')+
  '<div class="cycler">'+icBtn('prev','prev','Previous vehicle')+icBtn('next','next','Next vehicle')+'</div></div><div id="carStats">'+stats(derive(c,build()))+'</div></section>'
}
export const toolStrip=()=>'<aside class="tools">'+icBtn('inspect','door','Inspect body panels')+icBtn('view','orbit','Camera angles')+icBtn('light','light','Workshop lighting')+icBtn('photo','camera','Photo mode')+'</aside>'
function home(ui){
 const s=state.session
 return '<div class="home">'+nameplate()+toolStrip()+
  '<div class="launch">'+button('session',icon('map',23)+'<span><small>'+esc(s.mode)+'</small><b>'+esc(ui.app.locationLabel())+'</b></span>'+icon('down',18),'eventBtn','aria-label="Choose location and mode"')+
  button('drive',icon('flag',25)+'<span>Drive</span><kbd>Enter</kbd>','primary go')+'</div>'+
  '<footer>'+button('cars',icon('grid',17)+'Change car','foot')+
  '<i></i>'+button('rev',icon('engine',21)+'Rev engine <kbd>'+keyName(state.bindings.rev)+'</kbd>','foot','aria-label="Rev engine"')+
  '<span class="hint">'+icon('orbit',18)+'Drag to orbit <i></i>'+icon('zoom',17)+'Scroll to zoom</span></footer></div>'
}
function editor(ui){
 const c=current(),b=build()
 const items=ui.tab==='Customize'?{...visual,Body:visual.Body.filter(o=>o.key!=='scoop'||!ui.app.model.data.roadster)}:mechanical(c,b)
 if(!items[ui.sub])ui.sub=Object.keys(items)[0]
 return '<aside class="panel editor"><div class="panelTitle"><h2>'+ui.tab+'</h2>'+icBtn('nav:Garage','close','Return to garage')+'</div>'+
 tabs(Object.keys(items),ui.sub,'sub:')+'<div class="fields scroll"><div class="tuneReport" id="bench">'+bench(ui,ui.app.p)+'</div>'+controls(items[ui.sub],b)+'</div>'+
 '<div class="panelFoot">'+button('resetBuild',icon('reset',16)+'Reset')+button('presets',icon('save',16)+'Builds','flat accent')+'</div></aside>'+
 '<section class="miniTitle"><div class="eyebrow">'+c.make+' '+c.model+'</div><div id="carStats">'+stats(ui.app.p,true)+'</div></section>'+
 toolStrip()+'<div class="accept">'+button('nav:Garage',icon('check',20)+'Done','primary small')+'</div>'
}
export function dialog(title,body,cls=''){
 return '<div class="shade" data-act="dismiss"><div class="dialog '+cls+'" role="dialog" aria-label="'+esc(title)+'"><div class="panelTitle"><h2>'+esc(title)+'</h2>'+icBtn('close','close','Close')+'</div>'+body+'</div></div>'
}
function roster(){
 return dialog('Select vehicle','<div class="rosterAccess"><strong>'+Math.floor(state.score).toLocaleString()+' career points</strong>'+check('sandbox','Sandbox · all cars')+'</div><div class="vehicleList scroll">'+cars.map((c,i)=>{
  const enabled=unlocked(i)
  return button('choose:'+c.id,'<span class="modelCode">'+c.year+'</span><span><small>'+c.make+'</small><strong>'+esc(c.model)+'</strong></span><span class="tail">'+(enabled?(state.id===c.id?icon('check'):(c.drive+'<br>'+Math.round(c.powerKW*1.341)+' HP')):price(i).toLocaleString()+' PTS')+'</span>',state.id===c.id?'selected':'',enabled?'':'disabled')
 }).join('')+'</div><div class="summary">'+(state.settings.sandbox?'Sandbox is on. Your career points still count.':'Earn 1,500 career points per unlock. Your builds stay saved when switching modes.')+'</div>','wide')
}
function presetDialog(){
 const p=presets()
 return dialog('Saved builds','<div class="presetSave"><input aria-label="Build name" id="presetName" type="text" maxlength="24" placeholder="Build name" value="Setup '+(p.length+1)+'">'+button('savePreset','Save','primary small')+'</div><div class="presets scroll">'+
 p.map(({name,b},i)=>'<div class="saved"><div><strong>'+esc(name)+'</strong>'+stats(derive(current(),b),true)+'</div>'+button('fetch:'+i,'Load')+icBtn('delete:'+i,'close','Remove '+name)+'</div>').join('')+
 (!p.length?'<p>Save the current setup to compare its curves on the dyno.</p>':'')+'</div>'+button('factory','Restore factory build','flat')+' '+button('street','Street build','flat accent'))
}
const settingsTabs=['Handling','Keys','Video','Sound','Save']
function settings(ui){
 const s=state.settings,sub=ui.setting||'Handling',opt=(key,label,names)=>({key,label,names,type:'select'})
 let content=''
 if(sub==='Handling')content=controls(assistOptions.filter(o=>s.mode==='Assisted'||!['counter','recovery'].includes(o.key)),s,'settings')+'<p>'+({Arcade:'Automatic countersteer and spin recovery. Steer into a bend and tap the handbrake. Lift off to straighten.',Assisted:'Adjust the steering correction and recovery gains above. Use the throttle to balance rotation.',Simulation:'Full driver input, minimal steering filters. A controller and manual gearbox work well here.'})[s.mode]+'</p>'+(ui.app.mode==='garage'?check('sandbox','Sandbox · unlock all cars'):'')+check('gamepad','Gamepad')+'<div id="padFeedback"><span id="padStatus"></span><div class="padAxes">'+['steer','throttle','brake'].map(k=>'<span>'+k+' <output id="pad-'+k+'">0%</output><i></i></span>').join('')+'</div></div>'+check('telemetry','Live telemetry')
 if(sub==='Keys')content='<div class="bindings">'+Object.entries(state.bindings).map(([k,v])=>'<label><span>'+({up:'Shift up',down:'Shift down',hand:'Handbrake',look:'Look back',rev:'Garage rev',brake:'Brake / reverse'}[k]||k)+'</span>'+button('bind:'+k,keyName(v),'bindBtn')+'</label>').join('')+'</div>'+button('resetKeys','Reset keys')+'<p>Controller · Steer with the left stick. RT / LT control throttle and brake. A is handbrake, X is clutch, LB / RB shift, Y cycles cameras, B resets, Start pauses and D-pad up opens the meet lineup.</p>'
 if(sub==='Video')content=controls([opt('quality','Graphics',['Performance','Balanced','Ultra']),{key:'resolution',label:'Resolution scale',type:'range',min:.5,max:1.75,step:.05},{...opt('unit','Speed',['km/h','mph']),raw:true}],s,'settings')+check('headlight','Headlights')+'<p>'+ui.app.backend+' · Ultra adds depth of field and contact shading. Performance disables reflections and post-processing.</p>'
 if(sub==='Sound')content=check('sound','Audio')+controls([{key:'volume',label:'Volume',min:0,max:1,step:.01,type:'range'}],s,'settings')
 if(sub==='Save')content='<p>Builds, records and settings are saved in this browser.</p><p>'+Math.floor(state.score).toLocaleString()+' career points · '+state.kms.toFixed(1)+' km</p>'+button('export','Export save')+'<label class="flat">Import save<input type="file" id="restore" accept=".json" hidden></label><div class="records">'+Object.entries(state.records).map(([k,v])=>'<p>'+esc(k)+' <b>'+recordLabel(k,v)+'</b></p>').join('')+'</div>'
 return dialog('Settings',tabs(settingsTabs,sub,'setTab:')+'<div class="scroll settingsPanel">'+content+'</div>')
}
export function check(k,label,o=state.settings,scope='settings'){
 return '<label class="row"><span>'+label+'</span><input type="checkbox" data-flag="'+k+'" data-scope="'+scope+'" '+(o[k]?'checked':'')+'></label>'
}
function popover(ui){
 const model=ui.app.model
 const map={
   inspect:['Inspect',[['Hood','Hood'],['Door -1','Left door'],['Door 1','Right door'],...(model.data.sedan?[['Rear door -1','Rear left'],['Rear door 1','Rear right']]:[]),['Trunk',model.data.hatch?'Hatch':'Trunk'],['Lights off',model.data.popup?'Lower headlights':'Lights off']].map(([k,label])=>button('part:'+k,label+(model.open[k]?icon('check',15):''),model.open[k]?'active':'')).join('')],
   view:['Camera',['Hero','Front','Side','Rear','Wheel','Cabin','Engine','Top'].map(k=>button('cam:'+k,k,'')).join('')+button('turntable','Auto orbit',ui.app.orbit.auto?'active':'')],
   light:['Lighting',controls([{key:'intensity',label:'Intensity',type:'range',min:.24,max:1.85,step:.01},{key:'tone',label:'Color',type:'select',names:['Neutral','Warm','Cool'],raw:true}],ui.app.studio.mood,'light')]
 }
 const [name,body]=map[ui.pop]
 return '<div class="pop"><div class="panelTitle"><h3>'+name+'</h3>'+icBtn('dismissPop','close','Dismiss')+'</div>'+body+'</div>'
}
export class UI{
 constructor(app){
   this.app=app;this.tab='Garage';this.sub='Paint';this.modal=null
   this.overlay=$('#overlay');this.window=$('#modal')
   document.addEventListener('click',e=>{
     const el=e.target.closest('[data-act]')
     if(!el||el.disabled)return
     if(el.classList.contains('shade')&&e.target!==el)return
     if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur()
     this.act(el.dataset.act,el,e)
   })
   document.addEventListener('input',e=>this.input(e.target))
   document.addEventListener('change',e=>this.change(e.target))
   $('#screen').addEventListener('pointerdown',()=>{if(this.pop){this.pop=null;$('.pop')?.remove()}})
 }
 updatePad(){
    const status=$('#padStatus')
    if(!status)return
    const connected=state.settings.gamepad&&controller()
    const label=!state.settings.gamepad?'Gamepad input off':connected?connected.id:'Press a button on a connected gamepad'
    if(status.textContent!==label)status.textContent=label
    const p=readPad(connected,state.settings)
    for(const k of ['steer','throttle','brake']){
      const out=$('#pad-'+k),v=Math.round(p[k]*100)
      if(out.textContent!==v+'%')out.textContent=v+'%'
      out.nextElementSibling.style.setProperty('--value',k==='steer'?(50+v/2)+'%':v+'%')
    }
 }
 updateStats(){
   if($('#carStats'))$('#carStats').innerHTML=stats(this.app.p,this.tab!=='Garage')
   if($('#bench'))$('#bench').innerHTML=bench(this,this.app.p)
 }
 toast(msg,ttl=2150){
   const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(this.timer);this.timer=setTimeout(()=>t.classList.remove('show'),ttl)
 }
 draw(){
   const a=this.app
   this.overlay.className='mode-'+a.mode
   if(a.mode==='garage'){
     const edit=this.tab==='Customize'||this.tab==='Tuning'
     const isPhone=innerWidth<=655||innerWidth/innerHeight<.91
     a.orbit.offset=edit&&!isPhone?Math.min(.218,203/innerWidth):.037
     a.orbit.lift=edit?(isPhone?-.187:-.025):isPhone?-.026:-.092
     a.orbit.zoom=edit?(isPhone?1.08:Math.max(1.255,1.89-innerWidth*.000505)):1.024
     this.overlay.innerHTML=header(this)+(this.tab==='Garage'?home(this):edit?editor(this):a.dynoView())+(this.pop?popover(this):'')
     if(this.tab==='Dyno')a.updateDyno()
   }else a.drawMode()
 }
 show(key){
   this.pop=null;this.modal=key;this.binding=null
   if(!key){this.window.innerHTML='';return}
   this.window.innerHTML=key==='cars'?roster():key==='presets'?presetDialog():key==='settings'?settings(this):this.app.modalView(key)
 }
 async change(el){
   if(el.id==='sticker'&&el.files.length){
     const c=current(),b=build(),old=b.sticker
     try{
       const image=await prepareSticker(el.files[0])
       if(c!==current()||b!==build()||this.app.mode!=='garage')return
       b.sticker=image
       if(!save()){b.sticker=old;throw Error('Storage full. The previous decal was kept.')}
       this.app.apply();this.draw()
       this.toast('Decal fitted to both sides')
     }catch(e){this.toast(e.message);el.value=''}
     return
   }
   if(el.id==='restore')this.app.importSave(el.files[0])
   if(el.dataset.flag){
      const obj=el.dataset.scope==='settings'?state.settings:state.session
      obj[el.dataset.flag]=el.checked;this.app.preferences(el.dataset.flag);save()
      if(el.dataset.flag==='sandbox'&&this.modal==='cars')this.show('cars')
   }
   if(el.dataset.scope==='settings'&&el.dataset.field==='quality')this.app.preferences('quality')
 }
 input(el){
   const a=this.app,{scope,field}=el.dataset
   if(!field)return
   if(scope==='build'){
     updateField(el,build());a.apply()
     if(['drive','diff','swap'].includes(field))this.draw()
   }else if(scope==='settings'){
     updateField(el,state.settings);save()
     if(field!=='quality')a.preferences(field)
     if(field==='mode')this.show('settings')
   }else if(scope==='light'){
     updateField(el,a.studio.mood);a.studio.update()
   }else a.input(el)
 }
 act(value,el,event){
   const [act,id,third]=value.split(':')
   const a=this.app
   if(act==='nav'){this.tab=id;this.pop=null;this.sub=null;a.orbit.preset('Hero',a.model);this.draw()}
   else if(act==='sub'){
     this.sub=id
     if(id==='Graphics'||id==='Decals')a.orbit.preset('Side',a.model)
     if(id==='Body'||id==='Aero')a.orbit.preset(id==='Aero'?'Rear':'Hero',a.model)
     this.draw()
   }
   else if(act==='upload')$('#sticker').click()
   else if(act==='removeImage'){build().sticker='';a.apply();this.draw()}
   else if(act==='kit'){Object.assign(build(),kits[id]);a.apply();this.draw()}
   else if(act==='engineView'){
     a.model.toggle('Hood')
     a.orbit.preset(a.model.open.Hood?'Engine':'Hero',a.model)
     this.updateStats()
   }
   else if(act==='sound'){state.settings.sound=!state.settings.sound;a.sound.start();save();this.draw()}
   else if(act==='full'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>this.toast('Full screen unavailable'))}
   else if(['settings','cars','session','presets'].includes(act))this.show(act)
   else if(act==='close'||act==='dismiss'){if(this.modal==='career')this.show('session');else if(this.modal==='pause')a.resume();else if(this.modal==='result')a.garage();else if(this.modal==='settings'&&a.mode==='drive')this.show('pause');else this.show(null)}
   else if(act==='prev'||act==='next'){
     const n=cars.length
     let i=cars.findIndex(c=>c.id===a.requested)
     do{i=(i+(act==='next'?1:-1)+n)%n}while(!unlocked(i))
     a.select(cars[i].id)
   }else if(act==='choose'){this.show(null);a.select(id)}
   else if(act==='paint'){build()[id]=third;a.apply();this.draw()}
   else if(act==='rev'){a.revUntil=performance.now()+720;a.startEngine()}
   else if(['view','inspect','light','dismissPop'].includes(act)){this.pop=this.pop===act||act==='dismissPop'?null:act;this.draw()}
   else if(act==='part'){a.model.toggle(id);this.draw()}
   else if(act==='cam'){a.orbit.preset(id,a.model);if(id==='Engine')a.model.open.Hood=true;this.pop=null;this.draw()}
   else if(act==='turntable'){a.orbit.auto=!a.orbit.auto;this.pop=null;this.draw()}
   else if(act==='setTab'){this.setting=id;this.show('settings')}
   else if(act==='bind'){this.binding=id;el.textContent='Press key';el.classList.add('active')}
   else if(act==='resetKeys'){state.bindings={...binds};save();this.show('settings')}
   else if(act==='export')download(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),'drift-district.json')
   else if(act==='savePreset'){
     const name=$('#presetName').value.trim()||'Setup '+(presets().length+1)
     presets().push({name,b:copy(build())})
     if(!save()){presets().pop();this.toast('Storage full. Export your builds or remove a saved setup.');return}
     this.show('presets')
   }else if(act==='delete'){presets().splice(+id,1);save();this.show('presets')}
   else if(['fetch','street','factory','resetBuild'].includes(act)){
     if(act==='resetBuild'){
       const b=build(),fields=this.tab==='Tuning'?mechanical(current(),b):visual
       const base=buildFor(current())
       for(let f of fields[this.sub])setValue(b,f.key,getValue(base,f.key))
     }else state.builds[state.id]=act==='fetch'?copy(presets()[+id].b):buildFor(current(),act!=='factory')
     a.apply();this.show(null);this.draw();this.toast(act==='resetBuild'?'Section reset':'Build loaded')
   }else a.action(act,id,el,event)
 }
}
