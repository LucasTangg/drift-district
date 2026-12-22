import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create,drive} from './session.mjs'
import {slalom} from './slalom.mjs'
import {advance} from '../src/competition.js'
import {bumpCars,formatTime} from '../src/events.js'
import {Replay} from '../src/replay.js'
import {settle,earned} from '../src/career.js'
import {read,cleanBuild} from '../src/storage.js'
import {cars} from '../src/roster.js'
import {courses} from '../src/courses.js'
import {buildFor} from '../src/power.js'

test('A competitive session waits for gas. Solo automatically settles once',()=>{
 const r=create(4,'Solo drift')
 for(let i=0;i<200;i++)advance(r,{steer:1,brake:1})
 assert.equal(r.v.time,0);assert.equal(r.record.count,0)
 drive(r)
 const s=read('{}')
 assert.equal(r.event.time,30);assert.ok(r.event.done&&r.event.points>0)
 const result=settle(s,r),before=JSON.stringify(s)
 advance(r,{throttle:1});settle(s,r)
 assert.equal(JSON.stringify(s),before)
 assert.equal(s.records[r.event.key],r.event.points)
 assert.equal(result.best,true)
 assert.equal(s.career.runs,1)
 assert.equal(earned(1499).length,3);assert.equal(earned(1500).length,4);assert.equal(earned(24000).length,19)
 assert.deepEqual(read(before).career,s.career)
})
test('No medals or competition PB for an abandoned timed event',()=>{
 const r=create(4),s=read('{}')
 for(let i=0;i<120;i++)advance(r,{throttle:1})
 assert.equal(settle(s,r).best,false)
 assert.equal(s.career.runs,0);assert.deepEqual(s.records,{})
 assert.equal(formatTime(59.999),'1:00.00')
})
test('Forward, ordered, same-level gate crossings only. Reset applies once',()=>{
 const {event:e,world:w,judge,v}=create(5)
 const g=e.gate
 e.begin({throttle:1});e.prev=e.progress=g.s-.34
 const check=(a,b,h=-6,u=12)=>{
    const p=w.route.sample(g.s+b)
    Object.assign(v,{x:p.x,z:p.z,u,speed:12,height:h})
    e.last=w.route.sample(g.s+a)
    e.track(v,{line:w.route.sample(g.s+b)},0,judge)
 }
 check(.15,-.13);check(-.14,.12,0);check(-.14,.12,-6,-9);check(-28,.08)
 assert.equal(e.hits,0)
 check(-.16,.12)
 assert.equal(e.hits,1)
 check(-.16,.12)
 assert.equal(e.hits,1)
 assert.equal(e.resetDistance(227),g.s)
 e.resetAt(g.s)
 assert.equal(e.penalty,4);assert.equal(e.next,1)
})
test('Time trials cross all required gates, including the tunnel and underground parking',()=>{
 for(let [i,c] of courses.entries()){
    const {event:e}=drive(create(i))
    assert.equal(e.hits,e.targets.length,c.name)
    assert.ok(e.done&&e.penalty===0,c.name)
 }
})
test('Alternating gymkhana slalom is traversable everywhere, testing misses separately',()=>{
 for(let [i,c] of courses.entries()){
   const r=create(i,'Gymkhana')
   const clean=i===5?slalom(r,.7,.96):slalom(r,.95,.93)
   assert.equal(clean.completed,true,c.name)
   assert.deepEqual(clean.missed,[],c.name)
 }
 const {event:e}=drive(create(6,'Gymkhana'))
 assert.ok(e.done&&e.penalty>=3*e.missed&&e.missed>2&&e.medal<3)
})
test('Recorded chase has two distinct, time-aligned tracks, scoring, distance and inputs',async()=>{
 const r=drive(create(2,'Tandem')),e=r.event
 assert.ok(e.synced>0&&e.pairScore>0&&e.medal>=1)
 assert.equal(r.record.count,901);assert.equal(r.record.duration,30)
 const player=r.record.at(30),lead=r.record.at(30,true)
 assert.equal(Math.round(player.score),e.points)
 assert.equal(Math.round(lead.score),e.rival)
 assert.ok(Math.abs(player.sync-e.synced)<.001)
 assert.ok(Math.abs(lead.time-player.time)<.001)
 assert.ok(Math.abs(lead.x-r.lead.x)<.001)
 const csv=await r.record.csv().text()
 assert.equal(csv.split('\n').length,1803)
 assert.ok(csv.includes('lead,30.00000')&&!csv.includes('NaN'))
})
test('Battle outcome reflects the two independently judged runs and can be won or lost',()=>{
 const cases=[drive(create(2,'Drift battle')),drive(create(4,'Drift battle')),drive(create(6,'Drift battle','Rain',{id:'s15',rival:0}))]
 for(let {event:e,judge:j,rivalJudge:ai} of cases){
    assert.equal(Math.round(j.total),e.points)
    assert.equal(Math.round(ai.total),e.rival)
    assert.equal(e.result(),e.points>e.rival?'Battle won':e.points===e.rival?'Draw':'Rival wins')
    assert.equal(e.medal>=2,e.points>e.rival)
 }
})
test('Contact conserves linear momentum and cannot create energy or collide across floors',()=>{
 const {v:a,lead:b}=create(4,'Tandem')
 a.reset(0,0,0,25);b.reset(.83,-3.84,0,10)
 const energy=()=>[a,b].reduce((n,v)=>n+v.p.mass*(v.u*v.u+v.v*v.v)+v.iz*v.yawRate*v.yawRate,0)
 const momentum=()=>[a,b].reduce((n,v)=>n+v.p.mass*v.u,0)
 b.height=6
 assert.equal(bumpCars(a,b),0)
 b.height=0
 const before=energy(),p=momentum()
 assert.ok(bumpCars(a,b)>4)
 assert.ok(energy()<before&&Math.abs(momentum()-p)<.001&&Math.abs(a.yawRate)>.03)
})
test('Replay ring wraps, uses the short rotation, and cuts across resets',()=>{
 const rec=new Replay(1,3)
 const {v}=create()
 for(let i=0;i<4;i++){v.x=i;v.yaw=i===1?3.13:-3.13;v.resetNumber=+(i===3);rec.append(v)}
 assert.equal(rec.frame(0).x,1)
 assert.ok(Math.abs(rec.frame(.5).yaw)>3.12)
 assert.equal(rec.frame(1.5).x,2);assert.equal(rec.frame(2).x,3)
})
test('Builds and valid settings survive reload, broken save fields cannot select missing courses or gears',()=>{
 for(let c of cars)assert.deepEqual(cleanBuild(c,buildFor(c)),buildFor(c))
 const s=read(JSON.stringify({session:{mode:'xy',course:99},settings:{sandbox:false},id:'mustang',builds:{s13:{gears:[],boost:1e8,paint:'bad'}}}))
 assert.equal(s.id,'s13');assert.equal(s.session.mode,'Free roam');assert.ok(courses[s.session.course]);assert.ok(s.builds.s13.gears.length>3&&s.builds.s13.boost<=2.2)
})
