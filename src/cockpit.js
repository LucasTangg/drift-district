import {texture,plane,basic} from './graphics.js'
import {clamp,PI} from './math.js'
import {engineSwaps} from './power.js'

const typefaces={
 red:['s13','s14','s15','180sx','r32','r34','evo9','sti'],
 gold:['350z','ae86','fc','e36','e46','jzx100'],
 ice:['fd','supra','na','mustang']
}
function gauge(c,x,rad,label,value,limit,step,alarm,color){
 c.save();c.translate(x,150)
 const arc=(radius,a,b,fill,width)=>{
    c.beginPath();c.arc(0,0,radius,PI*(.749+1.504*a),PI*(.749+1.504*b))
    c.lineWidth=width;c.strokeStyle=fill;c.stroke()
 }
 const grad=c.createRadialGradient(0,15,12,0,-21,rad+15)
 grad.addColorStop(0,'#141923');grad.addColorStop(1,'#252e36')
 c.fillStyle=grad;c.beginPath();c.arc(0,0,rad,0,PI*2);c.fill()
 arc(rad,.003,1,'#858992',4)
 arc(rad-8,0,alarm,'#b5bac1',2)
 if(alarm<1)arc(rad-8,alarm,1,'#fb4324',8)
 const n=Math.round(limit/step)
 c.textAlign='center';c.textBaseline='middle'
 for(let i=0;i<=n*5;i++){
   const t=i/(n*5),a=PI*(.749+1.504*t),major=i%5===0
   arc(rad-(major?17:13),t,t+.0028,t>=alarm?'#ff5341':'#f5eadc',major?14:6)
   if(major){
      c.fillStyle='#f9f3e6';c.font='700 23px "Barlow Condensed",sans-serif'
      c.fillText(i*step/5|0,Math.cos(a)*(rad-37),Math.sin(a)*(rad-37))
   }
 }
 c.fillStyle='#f0e9e1';c.font='700 17px Barlow,sans-serif'
 c.fillText(label,0,rad*.382)
 c.rotate(PI*(.749+1.504*clamp(value/limit)))
 c.shadowColor=color;c.shadowBlur=8
 c.fillStyle=color;c.beginPath();c.moveTo(-20,-5);c.lineTo(rad-16,0);c.lineTo(-20,5);c.fill()
 c.shadowBlur=0;c.fillStyle='#333d44';c.beginPath();c.arc(0,0,12,0,2*PI);c.fill()
 c.restore()
}
function speedScreen(c,p,color){
 c.fillStyle='#07090b';c.fillRect(0,0,960,300)
 c.strokeStyle=color;c.lineWidth=5
 c.beginPath();c.moveTo(33,245);c.quadraticCurveTo(71,51,403,47);c.lineTo(914,47);c.stroke()
 for(let i=0;i<80;i++){
    const x=i*10.1+92
    c.fillStyle=i/80<p.rpm/p.limit?(i>69?'#ff3c1f':color):'#452817'
    c.fillRect(x,58+101*(1-Math.min(1,i/34))**3,7,42)
 }
 c.fillStyle=color;c.textAlign='center';c.font='700 161px "Barlow Condensed",sans-serif'
 c.fillText(p.speed,493,246)
 c.font='700 51px "Barlow Condensed",sans-serif';c.fillText('km/h',661,246)
 c.font='700 76px "Barlow Condensed",sans-serif';c.fillText(p.gear,809,226)
}
function cluster(c,p,accent,id){
 c.clearRect(0,0,960,300)
 if(id==='s2000')return speedScreen(c,p,accent)
 c.fillStyle='#090d12';c.beginPath();c.roundRect(6,3,947,294,101);c.fill()
 const limit=Math.ceil(p.limit/1000)+1,red=p.limit/1000
 gauge(c,180,132,'km/h',p.speed,id==='ae86'||id==='na'?200:300,id==='ae86'||id==='na'?20:30,1,accent)
 gauge(c,480,143,'×1000',p.rpm/1000,limit,1,(red-.33)/limit,accent)
 gauge(c,779,132,p.boosted?'bar':'% ',p.boosted?p.boost:p.gas,p.boosted?3:100,p.boosted?1:20,.88,accent)
 c.textAlign='center';c.fillStyle='#090b0f';c.fillRect(441,223,78,63)
 c.fillStyle=accent;c.font='italic 900 58px "Barlow Condensed",sans-serif';c.fillText(p.gear,480,274)
 c.font='700 24px Barlow,sans-serif'
 c.fillText(p.speed,180,247);c.fillText(p.boosted?p.boost.toFixed(2):p.gas,779,247)
}
export function instruments(model){
 const {data:d,spec:s}=model
 if(d.lod===2)return
 const x=d.driver,f=d.dashY||d.cowl
 const live=texture(960,300,()=>{}),radio=texture(512,320,()=>{})
 const color=typefaces.gold.includes(s.id)||s.id==='s2000'?'#ff9636':typefaces.ice.includes(s.id)?'#69cef8':'#ff4433'
 const buildScreen=(map,x,y,z,w,h)=>{
   const display=plane(model.shell,basic(0xffffff,{map,transparent:true,alphaTest:.4}),x,y,z,w,h)
   display.receiveShadow=false;display.renderOrder=1
   return display
 }
 const main=buildScreen(live,x,d.belt-.031,-f+.457,.365,.115)
 const centre=buildScreen(radio,0,.654,-f+.479,.195,.114)
 let prior='',stack=''
 model.updateDials=(v)=>{
   const b=model.b
   const motor=engineSwaps[b.swap]||s
   const boosted=!!b.turbo||motor.induction.includes('turbo')
   const c={rpm:Math.round((v?.rpm||0)/50)*50,speed:Math.round(v?.kmh||0),
     gear:v?.gear<0?'R':v?.gear||'N',boost:Math.round((v?.boost||0)*50)/50,
     gas:Math.round(100*(v?.throttle||0)),limit:b.redline,boosted}
   const code=[c.rpm,c.speed,c.gear,c.boost,c.gas,c.limit,c.boosted].join('.')
   if(code!==prior){
      cluster(live.image.getContext('2d'),c,color,s.id)
      live.needsUpdate=true;prior=code
   }
   const next=[motor.engine,b.ecu,b.gearbox,b.drive,b.tire,b.boost,b.turbo].join('.')
   if(next!==stack){
      const g=radio.image.getContext('2d')
      g.fillStyle='#061019';g.fillRect(0,0,512,320)
      g.fillStyle=color;g.font='700 36px Barlow,sans-serif';g.fillText('DD   /   ENGINE',27,54)
      g.fillRect(28,72,452,3)
      g.fillStyle='#f3f4f8';g.font='italic 900 69px "Barlow Condensed",sans-serif'
      g.fillText(motor.engine,27,150,450)
      g.font='600 35px Barlow,sans-serif'
      g.fillText(b.drive+'   /   '+b.gearbox.toUpperCase(),27,206,450)
      g.fillStyle=color;g.fillText('ECU '+b.ecu+'     '+b.tire.toUpperCase(),27,275,450)
      radio.needsUpdate=true;stack=next
   }
 }
 model.disposeDials=()=>{
   for(const screen of [main,centre]){
      screen.geometry.dispose();screen.material.map.dispose();screen.material.dispose()
   }
 }
}
