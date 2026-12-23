import {clamp,rng,sin,TAU,lerp} from './math.js'
const voices={
 I4:[4,[0,.25,.5,.75],.51],I6:[6,[0,1/6,2/6,.5,4/6,5/6],.34],V6:[6,[0,.154,.333,.493,.666,.823],.44],
 V8:[8,[0,.124,.24,.379,.5,.621,.751,.873],.21],'flat-four':[4,[0,.207,.5,.782],.35],'two-rotor':[4,[0,.25,.501,.75],.93]
}
export class MotorSound{
 constructor(prefs){this.prefs=prefs;this.notes=[];this.lastGear=1;this.prev=0;this.lastPop=0}
 start(){
   if(!this.prefs.sound)return
   if(!this.ctx)this.init()
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
 }
 init(){
   const a=this.ctx=new AudioContext(),bus=this.bus=a.createGain()
   const limit=a.createDynamicsCompressor()
   limit.threshold.value=-14;limit.ratio.value=5;limit.attack.value=.004;limit.release.value=.19
   this.master=a.createGain();this.master.gain.value=0
   bus.connect(this.master);this.master.connect(limit);limit.connect(a.destination)
   const echo=a.createDelay(.5),send=this.send=a.createGain(),returnGain=a.createGain()
   echo.delayTime.value=.126;send.gain.value=.08;returnGain.gain.value=.39
   bus.connect(send);send.connect(echo);echo.connect(returnGain);returnGain.connect(echo);echo.connect(this.master)
   const rnd=rng(543),noise=this.noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate),pcm=noise.getChannelData(0)
   for(let i=0;i<pcm.length;i++)pcm[i]=rnd()*2-1
   const layer=(kind,filter,freq,q)=>{
     const node=kind==='noise'?a.createBufferSource():a.createOscillator()
     if(kind==='noise'){node.buffer=noise;node.loop=true}else node.type=kind
     const eq=a.createBiquadFilter();eq.type=filter;eq.frequency.value=freq;eq.Q.value=q
     const gain=a.createGain();gain.gain.value=0
     node.connect(eq);eq.connect(gain);gain.connect(bus);node.start()
     return {node,eq,gain:gain.gain}
   }
   this.low=layer('sawtooth','lowpass',630,.51)
   this.high=layer('sawtooth','bandpass',710,1)
   this.sub=layer('sine','lowpass',250,.7)
   this.intake=layer('noise','bandpass',1100,2)
   this.turbo=layer('sine','lowpass',7000,.58)
   this.gear=layer('triangle','lowpass',3600,.65)
   this.rubber=layer('noise','bandpass',1480,8)
   this.tires=layer('sine','bandpass',1284,1.5)
   this.wind=layer('noise','lowpass',460,.68)
   this.rain=layer('noise','highpass',1150,.51)
 }
 voice(engine){
   if(!this.ctx)return
   const [n,times,bright]=voices[engine.layout]||voices.I4
   const seed=rng(engine.displacementCc+n)
   const wave=(bank)=>{
    const real=new Float32Array(129),imag=new Float32Array(129)
    const fire=times.map((t,i)=>[t+.002*seed(),.74+seed()*.51+((i%2===0)===bank?.27:-.11)])
    for(let h=1;h<129;h++){
      for(const [t,v] of fire){
        const a=TAU*h*t
        const f=Math.exp(-h/(15+bright*41))/(1+.077*h)*v
        real[h]+=Math.cos(a)*f;imag[h]+=Math.sin(a)*f
      }
    }
    return this.ctx.createPeriodicWave(real,imag)
   }
   this.low.node.setPeriodicWave(wave(true));this.high.node.setPeriodicWave(wave(false))
   this.key=engine.engine;this.count=n;this.bright=bright;this.size=engine.displacementCc
 }
 hit(type,amount=1){
   if(!this.ctx||!this.prefs.sound||amount<.02)return
   const a=this.ctx,t=a.currentTime
   const [freq,end,duration,volume,q]={
    start:[250,98,.531,.26,1.15],blow:[5800,1300,.35,.216,1.35],pop:[366,74,.139,.71,1.28],
    shift:[350,104,.088,.264,.72],crash:[961,110,.391,.8,.8],click:[1560,170,.039,.109,5]
   }[type]
   const n=a.createBufferSource(),eq=a.createBiquadFilter(),gain=a.createGain()
   n.buffer=this.noise;eq.type='bandpass';eq.Q.value=q;eq.frequency.setValueAtTime(freq,t);eq.frequency.exponentialRampToValueAtTime(end,t+duration)
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume*amount,t+.007);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
   n.connect(eq);eq.connect(gain);gain.connect(this.bus);n.start(t,Math.random());n.stop(t+duration)
 }
 update(s,p,enabled=true,tunnel=false,wet=0){
   if(!this.ctx)return
   const now=this.ctx.currentTime
   const to=(param,v,k=.038)=>param.setTargetAtTime(v,now,k)
   to(this.master.gain,this.prefs.sound?this.prefs.volume:0)
   to(this.send.gain,tunnel?.414:.054,.113)
   if(!enabled){
    for(let l of [this.low,this.high,this.sub,this.intake,this.turbo,this.gear,this.rubber,this.tires,this.wind,this.rain])to(l.gain,0,.071)
    return
   }
   if(this.key!==p.engine.engine)this.voice(p.engine)
   const rpm=s.rpm||900,rev=rpm/p.maxRPM,throttle=s.throttle||0,load=s.load||throttle*.41
   const speed=s.speed||0,boost=s.boost||0,slip=s.slip||0
   const pulse=rpm/120*(1+.004*sin(now*31)+.003*sin(now*19))
   const growl=clamp(.241+.42*throttle+.18*rev+.23*load)*(s.limiter?.28:s.shift?.35:1)
   const oscillator=(l,f,g)=>{to(l.node.frequency,Math.max(2,f),.022);to(l.gain,g,.025)}
   oscillator(this.low,pulse,growl*.624)
   oscillator(this.high,pulse*(1.003+sin(now*17)*.001),growl*.418)
   oscillator(this.sub,pulse*this.count*.5,growl*.18)
   to(this.low.eq.frequency,313+rev*914+load*1213)
   to(this.high.eq.frequency,482+rpm*(.126+this.bright*.118))
   to(this.intake.gain,.063*rev+.161*throttle)
   to(this.intake.eq.frequency,128+rev*1626)
   oscillator(this.turbo,1860+boost*1446+rev*1159,.028*boost)
   oscillator(this.gear,252+speed*39,.027*clamp(speed/26)*(1-(s.clutch||0)))
   oscillator(this.tires,913+slip*219+sin(now*48)*58,.067*slip)
   to(this.rubber.eq.frequency,1409+sin(now*24)*171);to(this.rubber.gain,slip*.35)
   to(this.wind.gain,.235*clamp(speed/45));to(this.rain.gain,wet*.05)
   if(this.prev>.68&&throttle<.61&&this.lastBoost>.32)this.hit('blow',this.lastBoost)
   if(this.lastGear!==s.gear){this.hit('shift');if(this.lastBoost>.22)this.hit('blow',this.lastBoost*.7)}
   if(this.prev>.39&&throttle<=.39&&rev>.58&&now-this.lastPop>.18){this.hit('pop',.74);this.lastPop=now}
   if(s.limiter&&now-this.lastPop>.22){this.hit('pop',.33);this.lastPop=now}
   this.lastGear=s.gear;this.lastBoost=boost;this.prev=throttle
 }
}

