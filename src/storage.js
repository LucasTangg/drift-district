import {isSticker} from './decals.js'
import {cars} from './roster.js'
import {buildFor} from './power.js'
import {defaultAssists} from './physics.js'
import {price,newCareer} from './career.js'
import {modes,courses} from './courses.js'
import {visual,mechanical,assistOptions} from './options.js'
import {clamp} from './math.js'
export const binds={
 throttle:'KeyW',brake:'KeyS',left:'KeyA',right:'KeyD',hand:'Space',clutch:'ShiftLeft',down:'KeyQ',up:'KeyE',camera:'KeyC',reset:'KeyR',pause:'Escape',photo:'KeyP',telemetry:'KeyT',map:'KeyM',headlight:'KeyL',replay:'KeyV',look:'KeyB',rev:'KeyW',meet:'KeyF'
}
export const keyName=k=>k?.replace(/^Key|^Digit/,'').replace('Arrow','').replace('ShiftLeft','Shift').replace('Escape','Esc').replace('ControlLeft','Ctrl')||'—'
export const defaults={...defaultAssists,quality:2,resolution:1,sound:true,volume:.57,deadzone:.12,dynamic:false,sandbox:false,telemetry:false,sensitivity:1,unit:'km/h',gamepad:true,camera:0,headlight:true}
const key='drift.district.save.1'
function empty(){
 return {id:'s13',bindings:{...binds},settings:{...defaults},career:newCareer(),builds:{},presets:{},records:{},score:0,kms:0,
  session:{mode:'Free roam',course:0,weather:'Clear',hour:18,duration:90,dynamic:false,rival:1}}
}
const number=(n,lo=0,hi=1e12,fallback=lo)=>Number.isFinite(n)?clamp(n,lo,hi):fallback
function applyOptions(o,data,items){
  for(let {key,type,min,max,names,raw,length} of items){
    const v=data?.[key]
    if(v==null||/^gear\d/.test(key))continue
    if(type==='color'&&typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))o[key]=v
    if(type==='text'&&typeof v==='string')o[key]=v.slice(0,length)
    if(type==='range'&&Number.isFinite(v))o[key]=clamp(v,min,max)
    if(type==='select'&&(raw?names.includes(v):Number.isInteger(v)&&v>=0&&v<names.length))o[key]=v
  }
  return o
}
export function cleanBuild(c,data){
 const b=buildFor(c)
 const choices=Object.values(visual).flat()
 applyOptions(b,data,choices)
 applyOptions(b,data,[...Object.values(mechanical(c,{...b,drive:'AWD',diff:'LSD'})).flat()])
 if(isSticker(data?.sticker))b.sticker=data.sticker
 b.gears=b.gears.map((n,i)=>number(data?.gears?.[i],.45,5.15,n))
 return b
}
export function read(raw){
 let data
 try{data=JSON.parse(raw??localStorage.getItem(key))}catch{}
 const s=empty()
 if(!data||typeof data!=='object')return s
 s.score=number(data.score);s.kms=number(data.kms)
 const opt=data.settings||{}
 for(const k of Object.keys(defaults))if(typeof defaults[k]==='boolean'&&typeof opt[k]==='boolean')s.settings[k]=opt[k]
 applyOptions(s.settings,opt,assistOptions)
 s.settings.resolution=number(opt.resolution,.5,1.75,1)
 s.settings.quality=Math.round(number(opt.quality,0,2,2))
 s.settings.camera=Math.round(number(opt.camera,0,6))
 s.settings.volume=number(opt.volume,0,1,.57)
 if(opt.unit==='mph')s.settings.unit='mph'
 for(const k in binds){
   const value=data.bindings?.[k]
   if(typeof value==='string'&&/^[A-Za-z0-9]{1,30}$/.test(value))s.bindings[k]=value
 }
 const m=data.session||{},q=s.session
 if(modes.includes(m.mode))q.mode=m.mode
 if(['Clear','Wet','Rain','Fog'].includes(m.weather))q.weather=m.weather
 q.rival=m.rival===0?0:1
 q.course=Math.round(number(m.course,0,courses.length-1))
 q.duration=Math.round(number(m.duration,30,180,90)/15)*15
 q.hour=number(m.hour,0,23.5,18);q.dynamic=m.dynamic===true
 if(q.mode==='Car meet')q.course=0
 for(let k of ['runs','wins','bestChain'])s.career[k]=number(data.career?.[k])
 for(let [k,v] of Object.entries(data.records||{})){
    if(k.length>150||!modes.includes(k.split(' · ')[1])||!Number.isFinite(v)||v<=0)continue
    s.records[k]=v
    const driver=data.career?.drivers?.[k]
    if(cars.some(c=>c.id===driver))s.career.drivers[k]=driver
    s.career.medals[k]=Math.round(number(data.career?.medals?.[k],0,3))
 }
 for(let [i,c] of cars.entries()){
   if(c.id===data.id&&(s.settings.sandbox||s.score>=price(i)))s.id=c.id
   const prior=data.builds?.[c.id]
   if(prior)s.builds[c.id]=cleanBuild(c,prior)
   const presets=data.presets?.[c.id]
   if(Array.isArray(presets))s.presets[c.id]=presets.filter(p=>p&&typeof p.name==='string'&&p.b).map(p=>({name:p.name.slice(0,42),b:cleanBuild(c,p.b)}))
 }
 return s
}
export const state=read()
export function save(){
 try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}
}
export const current=()=>cars.find(c=>c.id===state.id)
export const build=(c=current())=>state.builds[c.id]??=buildFor(c)
export const presets=()=>state.presets[state.id]??=[]
export const unlocked=i=>state.settings.sandbox||i<3||state.score>=price(i)
export const copy=v=>JSON.parse(JSON.stringify(v))
export function download(blob,filename){
 const url=URL.createObjectURL(blob)
 const a=document.createElement('a')
 a.href=url;a.download=filename;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
