import {specs} from './specs.js'

// Front load fraction, CG height and yaw inertia multipliers are simulation estimates.
// These are independent of the selected catalogue measurements in specs.js.
const chassis={
 s13:    ['#f0481b',.535,.452,.950],
 s14:    ['#68419c',.524,.465,1.04],
 s15:    ['#d9e3e8',.541,.449,.982],
 '180sx':['#b90623',.532,.449,.989],
 r32:    ['#454855',.589,.469,1.03],
 r34:    ['#1351e7',.568,.472,1.06],
 '350z': ['#d96316',.533,.459,.934],
 ae86:   ['#f2efe7',.528,.486,.926],
 supra:  ['#b3bbc4',.532,.458,1.049],
 jzx100: ['#f3f1ec',.557,.493,1.116],
 fc:     ['#e7ecf0',.511,.439,.881],
 fd:     ['#fcb90c',.501,.421,.842],
 na:     ['#d71527',.511,.433,.862],
 s2000:  ['#f0ebe2',.501,.428,.897],
 evo9:   ['#a81023',.598,.495,1.007],
 sti:    ['#1147cb',.588,.488,1.051],
 e36:    ['#e2b512',.509,.475,1.024],
 e46:    ['#477da2',.506,.482,1.041],
 mustang:['#27416b',.541,.497,1.128]
}
export const cars=specs.map(s=>{
 const [color,front,cg,yaw]=chassis[s.id]
 return {...s,color,front,cg,yaw}
})
