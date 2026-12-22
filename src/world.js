import {T} from './graphics.js'
import {Film} from './film.js'
import {courses,roads} from './courses.js'
import {drawMap} from './hud.js'
import {Paving} from './pavement.js'
import {Terrain} from './terrain.js'
import {HitGrid,nearestRoute,roadContact,roadCollision,underCover,onRamp} from './ground.js'
import {Atmosphere} from './sky.js'
import {Venues} from './venues.js'
import {City} from './city.js'
import {Meet} from './meet.js'
import {Markers} from './markers.js'
import {Effects} from './effects.js'

export class World{
 constructor(app){
   this.app=app
   const scene=this.scene=new T.Scene()
   this.grid=new HitGrid()
   this.sky=new Atmosphere(scene)
   this.terrain=new Terrain(scene)
   this.paving=new Paving(scene)
   this.city=new City(scene,this.grid)
   this.venues=new Venues(scene,this.grid,this.paving)
   this.fx=new Effects(scene)
   this.gates=new Markers(scene)
   this.meet=new Meet(scene)
   this.exposure=.84
   this.qualityChanged(app.quality)
 }
 qualityChanged(q){
   this.film?.dispose()
   this.film=new Film(this.app.renderer,this.scene,this.app.cam,q)
   this.sky.light.castShadow=q>0
 }
 async start(session){
   this.session=session
   this.route=courses[session.course]||courses[0]
   this.meet.close()
   if(session.mode==='Car meet')await this.meet.open()
 }
 spawn(v,s=0,offset=0,road=this.route,speed=0){
    const q=road.sample(s,offset)
    v.reset(q.x,q.z,q.yaw,speed)
    v.grade=q.grade;v.height=q.y+(road.level||0)
    v.score=0;v.combo=1
    this.physics(v)
 }
 physics(v){return roadContact(v,this.session,this.route)}
 collision(v,ctx){
   let hit=roadCollision(v,ctx,this.grid)
   if(this.meet.root.visible)hit=Math.max(hit,this.meet.grid.query(v,ctx))
   return hit
 }
 elevation(x,z,y){
   const {road,dist,y:h}=nearestRoute(x,z,y)
   if(underCover(x,z,y)&&!onRamp(x,z))return -6
   return dist<road.half+1.3?h+(road.level||0):this.terrain.height(x,z)
 }
 clearFX(){this.fx.reset()}
 show(v,dt,lead){
   this.sky.update(v,dt,this.session.weather)
   this.gates.update(this.app.event,this.app.mode==='drive')
   this.paving.show(v,this.sky,this.app.quality)
   this.city.update(this.sky.lampPower)
   this.terrain.water.offset.y=this.sky.time*.006
   this.fx.update(v,dt,this.app.roadCar,this.app.cam,this.sky,this.app.quality,this.session.weather,lead,this.app.leadModel)
   this.exposure=this.sky.exposure
   this.film.motion.value=Math.min(.013,v.speed*.00019)
 }
 drawMap(canvas,v,large,lead){drawMap(canvas,roads,v,large,lead,this.route,this.app.event?.gate,this.meet.root.visible?this.meet.cars:null)}
}
