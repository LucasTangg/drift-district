import {state} from './storage.js'
import {abs,clamp,sign} from './math.js'
export const actions=['throttle','brake','left','right','hand','clutch','look']
export function readPad(pad,settings){
   const value=i=>{
     const b=pad?.buttons?.[i]
     return clamp(Number.isFinite(b?.value)?b.value:b?.pressed?1:0)
   }
   const raw=pad?.axes?.[0]
   const x=Number.isFinite(raw)?clamp(raw,-1,1):0
   const zone=clamp(settings.deadzone??.12,0,.5)
   const linearity=clamp(settings.linearity??1.37,.5,3)
   const steer=sign(x)*clamp((abs(x)-zone)/(1-zone))**linearity
   return {steer:steer||0,throttle:value(7),brake:value(6),hand:value(0),clutch:value(2),
     look:value(11)>.5,camera:value(3)>.5,reset:value(1)>.5,up:value(5)>.5,down:value(4)>.5,pause:value(9)>.5,map:value(8)>.5,meet:value(12)>.5}
}
export function combinePad(input,p){
  for(let action of ['throttle','brake','hand','clutch','look'])input[action]=Math.max(input[action]||0,p[action])
  if(abs(p.steer)>abs(input.steer||0))input.steer=p.steer
  return input
}
export const activePad=(pads=[])=>Array.from(pads).find(p=>p&&p.connected!==false&&p.axes?.length&&p.buttons?.length>=8)
export function controller(){
   try{return activePad(navigator.getGamepads?.()||[])}catch{return null}
}
export class Controls{
 constructor(app){
   this.app=app;this.fingers={};this.buttons=[]
   const finger=e=>{
     const key=e.target.closest('[data-drive]')?.dataset.drive
     if(!key)return
     e.preventDefault()
     e.target.setPointerCapture(e.pointerId)
     this.fingers[e.pointerId]=key
     e.target.closest('[data-drive]').classList.add('held')
   }
   const up=e=>{
     if(!this.fingers[e.pointerId])return
     delete this.fingers[e.pointerId]
     e.target.closest('[data-drive]')?.classList.remove('held')
   }
   document.addEventListener('pointerdown',finger)
   document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)
 }
 reset(){
   this.fingers={};this.app.keys.clear()
   for(const el of document.querySelectorAll('[data-drive].held'))el.classList.remove('held')
 }
 get(){
   const {keys}=this.app,bindings=state.bindings,s=state.settings
   const held=Object.values(this.fingers)
   const result={}
   for(const action of actions)result[action]=+(keys.has(bindings[action])||held.includes(action))
   result.steer=result.right-result.left
   const pad=s.gamepad&&controller()
   if(!pad){this.buttons={};this.padIndex=null;return result}
   if(this.padIndex!==pad.index){this.buttons={};this.padIndex=pad.index}
   const p=readPad(pad,s)
   for(let action of ['camera','reset','up','down','pause','map','meet']){
      if(p[action]&&!this.buttons[action]){
        if(this.app.ui.modal==='pause'&&action==='pause')this.app.resume()
        else if(this.app.ui.modal==='map'&&['pause','map'].includes(action))this.app.ui.show(null)
        else if(!this.app.ui.modal)this.app.playKey(bindings[action])
      }
      this.buttons[action]=p[action]
   }
   return combinePad(result,p)
 }
}
