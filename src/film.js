import {T} from './graphics.js'
import {pass,vec2,vec3,vec4,float,uniform,uv,screenSize,cameraNear,cameraFar,perspectiveDepthToViewZ,smoothstep,mix} from '../vendor/three.tsl.js'
import {bloom} from '../vendor/BloomNode.js'
import {dof} from '../vendor/DepthOfFieldNode.js'

// Postprocessing targets are shared between the garage and circuit cameras.
export class Film{
 constructor(renderer,scene,camera,quality=2,studio=false){
   Object.assign(this,{renderer,camera,scene,quality,studio})
   this.focus=uniform(6.64)
   this.range=uniform(8.85)
   this.aperture=uniform(studio?2.76:0)
   this.motion=uniform(0)
   this.falloff=uniform(studio?.41:.13)
   this.textures=[]
 }
 create(photo){
   const {renderer,camera,scene,quality,studio}=this
   const pipeline=new T.RenderPipeline(renderer)
   const stage=pass(scene,camera)
   const out=stage.getTextureNode('output')
   const depth=stage.getTextureNode('depth')
   const coord=uv(),axis=coord.sub(.5)
   const z=stage.getViewZNode()
   const near=uniform(camera.near),far=uniform(camera.far)
   const spread=axis.mul(this.motion).mul(smoothstep(3.7,10,z.negate()))
   let color=out.rgb
   if(!studio||photo){
     for(let i=1;i<=5;i++)color=color.add(out.sample(coord.add(spread.mul(i*.2))).rgb)
     color=color.div(6)
   }
   if(quality>1||photo){
     // Depth discontinuity occlusion, limited to nearby samples.
     let occ=float(0)
     for(let i=0;i<8;i++){
       const a=i*2.39996
       const delta=vec2(Math.sin(a),Math.cos(a)).mul(i*1.16+1.8).div(screenSize)
       const nearby=perspectiveDepthToViewZ(depth.sample(coord.add(delta)).r,near,far)
       const diff=nearby.sub(z)
       occ=occ.add(smoothstep(.018,.164,diff).mul(float(1).sub(smoothstep(.24,1.09,diff))))
     }
     color=color.mul(float(1).sub(occ.mul(.066)))
   }
   const blur=photo||(quality>1&&studio)
   let subject=vec4(color,1)
   if(blur){
     subject=dof(subject,z,this.focus,this.range,this.aperture)
     this.textures.push(subject)
   }
   const glow=bloom(out,.193,.43,1.058)
   const rgb=subject.rgb.add(glow.rgb)
   const vignette=float(1).sub(smoothstep(.056,.497,axis.dot(axis)).mul(this.falloff))
   const grade=rgb.mul(vignette).mul(studio?vec3(1.028,1.022,1.072):vec3(1.015,1.014,1.04))
   pipeline.outputNode=vec4(grade.max(0).pow(1.077),1)
   this.textures.push(stage,glow)
   return pipeline
 }
 render(photo=false){
   if(!photo&&this.quality===0){this.renderer.render(this.scene,this.camera);return}
   const key=photo?'shot':'normal'
   if(!this[key])this[key]=this.create(photo)
   this[key].render()
 }
 dispose(){
   for(let t of this.textures)t.dispose()
   this.normal?.dispose();this.shot?.dispose()
 }
}

