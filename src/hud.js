import {clamp,sin,cos,PI,abs,smooth,lerp} from './math.js'
import {state,keyName} from './storage.js'
import {button,$,tabs,dialog} from './ui.js'
import {icBtn,icon,esc} from './icons.js'
import {viewNames} from './viewpoints.js'
import {traceView} from './instruments.js'

export const timeText=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+String(Math.floor(t*10)%10)
const text=(id,val)=>{const el=document.getElementById(id);if(el&&el.textContent!==String(val))el.textContent=val}
export function playHUD(a){
 const s=state.session
 const rev=a.mode==='replay'
 if(rev)return replayHUD(a)
 return '<div class="driveLayer displayOnly"><section class="scoreHud"><div class="eyebrow"><img alt="" src="./dd.svg" width="32">'+esc(s.mode)+'</div><div class="scoreLine"><strong id="pts">0</strong><em id="combo">×1.0</em></div><div id="judge"></div></section>'+
 '<div class="targetHud"><b id="clock"></b><small id="obj"></small>'+(s.mode==='Car meet'?button('visit',icon('car',17)+'<span id="visitLabel">Browse lineup</span><kbd>'+esc(keyName(state.bindings.meet))+'</kbd>','flat visit'):'')+'</div>'+
 '<section class="hudTools">'+icBtn('map','map','World map')+icBtn('telemetry','dial','Live telemetry',state.settings.telemetry)+icBtn('changeCam','camera','Change camera')+icBtn('pause','pause','Pause')+'</section>'+
 '<div class="navHud"><canvas id="radar" width="440" height="440"></canvas><div id="area"></div></div>'+
 '<canvas width="530" height="414" id="speed"></canvas><div class="angleHud" id="driftDial"><div id="degrees"></div><div class="angleTrack"><i></i></div></div>'+
 '<div id="tips"></div><div class="touch">'+[['left','prev'],['right','next'],['hand','Hand'],['brake','Brake'],['throttle','Gas']].map(([key,name])=>'<button aria-label="'+key+'" data-drive="'+key+'">'+(name.length===4&&key!=='hand'?icon(name):name)+'</button>').join('')+'</div>'+
 (state.settings.telemetry?'<aside class="live"><div class="eyebrow">Telemetry</div><pre id="data"></pre><canvas id="traceLive" width="462" height="100"></canvas></aside>':'')+'</div>'
}
function replayHUD(a){
 const {record:r}=a
 return '<div class="replayHead"><div class="eyebrow"><i></i>Replay</div>'+(r.tandem?button('seat',a.rivalView?'Rival':'Player','flat seat','aria-label="Switch replay car"'):'')+icBtn('telemetry','dial','Run telemetry')+icBtn('photo','camera','Photo mode')+icBtn('backReplay','close','Exit replay')+'</div>'+
  (r.tandem?'<div id="pairStats" class="pairStats"></div>':'')+
  '<div class="replayDock panel"><div class="timeline">'+button('play',icon(a.playing?'pause':'play',22),'iconBtn','aria-label="Play or pause"')+'<output id="stamp">'+timeText(a.cursor)+'</output><input aria-label="Replay time" type="range" id="seek" min="0" max="'+r.duration+'" step=".001" data-field="time" data-scope="play" value="'+a.cursor+'"><output>'+timeText(r.duration)+'</output></div>'+
  '<div class="replayOpts">'+button('changeCam',icon('camera',20)+viewNames[a.rig.index])+
  [0.25,.5,1,2].map(speed=>button('rate:'+speed,speed+'×',speed===a.rate?'flat accent':'flat')).join('')+button('csv','Export CSV','flat csv')+'</div></div>'+
  (a.showTrace?traceView(r,a.traceKind):'')
}
export function updateHUD(app,v){
 const judge=app.judge
 if(app.mode==='replay'){
   const bar=$('#seek')
   if(bar){bar.value=app.cursor;bar.style.setProperty('--pct',100*app.cursor/app.record.duration+'%')}
   text('stamp',timeText(app.cursor))
   if(app.record.tandem){
     const lead=app.displayLead()
     text('pairStats','You   '+Math.round(v.score).toLocaleString()+'    /    Rival   '+Math.round(lead.score).toLocaleString()+'   ·   '+Math.hypot(v.x-lead.x,v.z-lead.z).toFixed(1)+' m'+(app.event.chase?'   ·   '+v.sync.toFixed(2)+' s in sync':''))
   }
   return
 }
 const mph=state.settings.unit==='mph'
 text('pts',Math.floor(v.score||0).toLocaleString('en-US'))
 text('combo','×'+judge.combo.toFixed(1))
 text('judge',app.event.streak>.1?'In sync  +'+Math.round(app.event.pairScore):judge.ttl>0?judge.event:judge.chain>35?'+'+Math.floor(judge.chain).toLocaleString():'')
 const [clock,obj]=app.event?.summary(v,app.lead)||[]
 const parked=app.world.meet.nearest(v)
 text('clock',parked?parked.spec.model:clock||'')
 text('obj',parked?parked.spec.engine+'  ·  '+parked.b.livery:obj||'')
 if(app.world.meet.root.visible)text('visitLabel',parked?'Inspect car':'Browse lineup')
 text('area',app.context?.area||app.locationLabel())
 const angle=$('#driftDial')
 if(!angle)return
 angle.style.opacity=abs(v.angle)>6&&v.kmh>16?'1':'0'
 text('degrees',Math.round(abs(v.angle))+'°')
 angle.style.setProperty('--angle',clamp(v.angle/70,-1,1)*48+50+'%')
 speedometer($('#speed'),v,app.p.maxRPM,mph)
 app.world.drawMap($('#radar'),v,false,app.lead)
 const tips=$('#tips')
 if(tips){
    tips.style.opacity=v.time>7||abs(v.angle)>6||app.ui.modal?'0':'1'
    if(v.time<7&&!tips.innerHTML){
      const key=k=>'<kbd>'+esc(state.bindings[k].replace('Key','').replace('Escape','Esc'))+'</kbd>'
      tips.innerHTML=key('throttle')+' Gas '+key('left')+key('right')+' Steer '+key('hand')+' Slide '+key('reset')+' Reset '+key('pause')+' Pause'
    }
 }
 if($('#data')){
   const wheels=v.wheels
   const f=(n,d=1)=>n.toFixed(d).padStart(6)
   text('data','RPM    '+f(v.rpm,0)+'   '+f(v.boost,2)+' bar\nLateral'+f(v.latG,2)+' g\nSteer  '+f(v.steer*57.296)+'°  β'+f(v.angle)+'°\nSlip    '+f(wheels[0].alpha*57.296)+'°  '+f(wheels[2].alpha*57.296)+'°\nTravel  '+f(wheels[0].travel*1000)+'   '+f(wheels[2].travel*1000)+' mm\n'+app.backend+'  '+Math.round(app.fps)+' FPS')
   const c=$('#traceLive').getContext('2d')
   c.clearRect(0,0,462,100)
   let n=app.record.count
   for(let [field,color] of [['angle','#ffcf35'],['latG','#67d9f8']]){
     c.beginPath();c.strokeStyle=color;c.lineWidth=3
     const data=app.record
     for(let i=Math.max(0,n-121);i<n;i+=2){
       const s=data.frame(i)
       c.lineTo(462-(n-i)*3.8,50-s[field]*(field==='angle'?.75:31))
     }
     c.stroke()
   }
 }
}
function speedometer(canvas,v,limit,mph){
 const c=canvas.getContext('2d'),k=clamp(v.rpm/limit),white='#f7f7f0',gold='#ffd345'
 c.clearRect(0,0,530,414);c.save()
 c.scale(2,2);c.translate(138,132)
 const gradient=c.createRadialGradient(0,0,20,0,0,122)
 gradient.addColorStop(0,'#080b10b9');gradient.addColorStop(.64,'#080b1093');gradient.addColorStop(1,'#080b1000')
 c.fillStyle=gradient;c.fillRect(-126,-126,252,252)
 function arc(r,s,e,color,w){
   c.beginPath();c.arc(0,0,r,(.89+1.18*s)*PI,(.89+1.18*e)*PI);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 arc(92,0,.862,'#f6f6ff43',5)
 arc(92,.873,1,'#ec4c43bb',5)
 arc(92,0,k,k>.93?'#ff5343':gold,5)
 for(let i=0;i<=60;i++)arc(82,i/60,(i+.21)/60,i/60<k?white:'#ffffff61',i%5===0?8:3)
 c.textAlign='center';c.fillStyle=white;c.font='italic 800 67px "Barlow Condensed", sans-serif'
 c.shadowColor='#0009';c.shadowBlur=10;c.fillText(String(Math.round(v.kmh*(mph?.621371:1))),-9,15)
 c.shadowBlur=0;c.fillStyle=gold;c.font='italic 900 27px "Barlow Condensed", sans-serif'
 c.fillText(v.gear<0?'R':v.gear,56,11)
 c.font='700 12px Barlow, sans-serif';c.fillStyle=white;c.fillText(mph?'MPH':'KM/H',-8,34)
 c.font='600 11px Barlow,sans-serif';c.fillStyle='#f1f3f7d6';c.fillText(Math.round(v.rpm/10)*10+' RPM',0,-48)
 for(let i=0;i<2;i++){
   c.fillStyle='#11151ac9';c.fillRect(-69,45+i*7,138,4)
   c.fillStyle=i?'#f2705e':'#fdcf39';c.fillRect(-69,45+i*7,138*(i?Math.max(v.brake,v.hand):v.throttle),4)
 }
 if(v.hand>.1||v.clutch>.1){
  c.font='italic 800 17px "Barlow Condensed"';c.fillStyle='#ffce35';c.fillText(v.hand>.1?'HANDBRAKE':'CLUTCH',0,74)
 }
 c.restore()
}
export function drawMap(canvas,roads,v,large=false,opponent,chosen,gate,meet){
 if(!canvas)return
 const c=canvas.getContext('2d'),{width:w,height:h}=canvas
 const size=large?1830:246,k=large?Math.min(w/size,h/1530):w/size
 c.clearRect(0,0,w,h);c.save()
 if(!large){
   c.beginPath();c.arc(w/2,h/2,w*.473,0,Math.PI*2);c.fillStyle='#080c13c7';c.fill()
   c.strokeStyle='#ffffff56';c.lineWidth=3;c.stroke();c.clip()
 }else{c.fillStyle='#121b27';c.fillRect(0,0,w,h)}
 c.translate(w/2,h/2)
 if(!large)c.rotate(-v.yaw)
 c.scale(k,k)
 c.translate(large?39:-v.x,large?39:-v.z)
 if(large){
   c.lineWidth=1;c.strokeStyle='#4652634f'
   for(let i=-10;i<=10;i++){
     c.beginPath();c.moveTo(i*100,-850);c.lineTo(i*100,850)
     c.moveTo(-1000,i*100);c.lineTo(1000,i*100);c.stroke()
   }
 }
 c.lineJoin='round';c.lineCap='round'
 for(let path of roads){
   c.beginPath()
   for(let i=0;i<path.points.length;i+=large?2:1)c.lineTo(path.points[i].x,path.points[i].z)
   if(path.loop)c.closePath()
   c.strokeStyle=path===chosen?'#edc04e':'#a3b2bc'
   c.lineWidth=large?(path===chosen?9:5):path.half*1.65;c.stroke()
   if(!large){c.lineWidth=path.half*1.22;c.strokeStyle=path===chosen?'#725936':'#3b4452';c.stroke()}
 }
 if(large){
    c.font='700 21px Barlow,sans-serif';c.textAlign='center';c.lineWidth=8;c.strokeStyle='#111922'
    for(const p of roads)if(p.label){
       const {x,z}=p.sample(0);c.fillStyle=p===chosen?'#ffcf35':'white'
       c.strokeText(p.label,x,z-27);c.fillText(p.label,x,z-27)
    }
 }
 function pointer(car,color){
   c.save();c.translate(car.x,car.z);c.rotate(car.yaw);c.scale(large?1.55:.881,large?1.55:.881)
   c.beginPath();c.moveTo(0,-13);c.lineTo(9,11);c.lineTo(0,7);c.lineTo(-9,11);c.closePath()
   c.lineWidth=2.6;c.strokeStyle='#0a1019';c.stroke();c.fillStyle=color;c.fill()
   c.restore()
 }
 if(meet)for(const {x,z,a} of meet)pointer({x,z,yaw:a},'#bed2d7')
 if(gate){
   c.save();c.translate(gate.x,gate.z);c.rotate(-gate.yaw)
   c.strokeStyle='#ffde55';c.lineWidth=4;c.beginPath();c.arc(0,0,large?22:11,0,2*PI);c.stroke()
   c.restore()
 }
 if(opponent)pointer(opponent,'#80e2ea')
 pointer(v,'#ffcc33')
 c.restore()
}
