import {cars} from './roster.js'
import {isTimed,formatMark} from './events.js'

export const price=i=>Math.max(i-2,0)*1500
export const earned=(score)=>cars.filter((c,i)=>score>=price(i))
export const newCareer=()=>({runs:0,wins:0,bestChain:0,medals:{},drivers:{}})
export const recordLabel=(key,value)=>formatMark(key.split(' · ')[1],value)

// Commit a run once, independently of how often its results or replay are opened.
export function settle(s,run){
 if(run.totalsSent||!run.judge)return run.payout
 const {judge,event:e,v}=run,career=s.career,key=e.key
 judge.bank()
 const before=s.score,record=s.records[key]
 const value=e.done?e.value:Math.round(judge.total)
 const finished=e.done||!e.lap&&!e.limited
 const best=finished&&value>0&&(!record||(isTimed(e.mode)?value<record:value>record))
 if(best){
   s.records[key]=value
   career.drivers[key]=v.car.id
 }
 let reward=0
 if(e.done){
    career.runs++
    if(e.paired&&!e.chase&&e.points>e.rival)career.wins++
    if(e.medal||e.lap)reward=[100,350,650,1050][e.medal]+(best?150:0)
    career.medals[key]=Math.max(career.medals[key]||0,e.medal)
 }
 career.bestChain=Math.max(career.bestChain,Math.round(judge.best))
 // Raw scores and PBs stay unbounded. Career credit for holding one
 // long combo tapers off, so a single skidpad run cannot buy the roster.
 const raw=Math.floor(judge.total+e.pairScore)
 const scale=320+e.time*16
 const driving=Math.round(scale*2.1*(1-Math.exp(-raw/(scale*2.1))))
 s.score+=driving+reward
 s.kms+=v.distance/1000
 const unlocked=cars.filter((c,i)=>before<price(i)&&price(i)<=s.score)
 run.totalsSent=true
 return run.payout={reward,driving,earned:s.score-before,unlocked,best,record}
}
