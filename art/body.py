from mesh import *
from designs import forms
from functools import lru_cache
import re

def rolling_radius(tire):
    width,aspect,inches=map(float,re.findall(r'[\d.]+',tire)[:3])
    return width*aspect*.00001+inches*.0127

class Coupe(Sculpt):
    def __init__(self,spec,lod,style):
        super().__init__(lod)
        self.id=spec['id']
        self.s=spec
        self.style=style
        self.waist,self.nose,self.haunch,self.curve,self.crown,self.rake,self.ridge,self.radius=forms[self.id]
        self.w=w=spec['width']/2
        self.h=h=spec['height']
        self.ax=ax=spec['wheelbase']/2
        self.f=f=spec['length']*.5+style.get('bias',-.02)
        self.b=b=f-spec['length']
        self.frontR=rolling_radius(spec['frontTire'])
        self.rearR=rolling_radius(spec['rearTire'])
        self.r=r=max(self.frontR,self.rearR)
        self.arch=ar=r+.047
        self.floor=style.get('floor',.132)
        self.hood=style.get('hood',.644)
        self.tail=style.get('tail',.795)
        self.belt=style.get('belt',.824)
        self.rearBelt=style.get('back',.85)
        self.cowl=style.get('cowl',.65)
        self.deck=style.get('deck',-1.56)
        self.roofback=style.get('roofback',-.959)
        self.roofstart=style.get('roofstart',-.075)
        self.wp=style.get('pillar',.737)
        self.taper=style.get('taper',.045)
        self.sweep=style.get('sweep',.166)
        self.soft=style.get('soft',.23)
        self.door1=min(ax-ar-.044,self.cowl+.035)
        self.door2=style.get('door',-.628)
        self.sillW=w*.938
        self.crownW=w*self.wp
        self.hatch=style.get('hatch',False)
        self.roadster=style.get('open',False)
        self.sedan=style.get('sedan',False)
        self.archHip=style.get('hip',.014)
        self.bubble=style.get('bubble',0)
        self.heightKeys=[(b,self.tail),(b+.32,self.rearBelt-.012),(self.deck,self.rearBelt),(-.24,self.belt+.005),(self.cowl,self.belt),(ax,max(r*2+.099,self.belt-.048)),(f-.24,self.hood+.045),(f,self.hood)]
        self.heightKeys.sort()
        self.height=lru_cache(maxsize=3072)(self.height)
        self.end=lru_cache(maxsize=3072)(self.end)
        self.rearDoorEnd=self.deck+self.style.get('rearpost',.173)
        self.rearDoorBase=-self.ax+self.arch+.021
        self.dashY=max(self.cowl,.61 if self.roadster else .596)
        self.meta=dict(dashY=self.dashY,front=f,rear=b,width=w,radius=self.frontR,rearRadius=self.rearR,arch=ar,hood=self.hood,tail=self.tail,belt=self.belt,cowl=self.cowl,deck=self.deck,roof=[self.roofstart,self.roofback],ax=ax,floor=self.floor,sedan=self.sedan,hatch=self.hatch,roadster=self.roadster,popup=bool(style.get('popup')),lhd=bool(style.get('lhd')),driver=w*(.475 if not style.get('lhd') else -.475))
    def end(self,y):
        return smooth((y-self.ax-self.arch)/(self.f-self.ax-self.arch))+smooth((self.b*-1-self.ax-self.arch-(y-self.b))/(-self.b-self.ax-self.arch))
    def width(self,y):
        waist=self.waist*fall((y+.033)/(self.ax+.02))
        return self.w-self.taper*self.end(y)-waist-.006
    def height(self,y):
        # Low bonnet over the engine, lifted outer rails at each wheel.
        height=spline(self.heightKeys,y)
        rear=self.haunch*.49*fall((y+self.ax)/.807)
        front=self.nose*.37*fall((y-self.ax)/.593)
        return height+front+rear
    def round(self,x):
        k=abs(x)/(self.w-self.taper)
        return self.sweep*((.24+.216*self.soft)*k*k+(.76-.216*self.soft)*k**8)
    def along(self,x,y):
        return y-self.round(x)*self.end(y)*(1 if y>0 else -1)
    def shoulder(self,y):
        return self.width(y)-.05
    def hull(self,y,z,side=1,out=0):
        # Plan view tumblehome, wheel flare and the undercut below the belt line
        bottom=self.floor
        t=clamp((z-bottom)/(self.height(y)-bottom))
        lip=fall((abs(y)-self.ax)/.47)
        bevel=.010*smooth((.25-t)/.25)
        waist=.01*(1-self.soft)*fall((t-.51)/.16)+self.soft*.023*(1-t)**2
        x=self.width(y)-.027*(1-t)**2-.012*t**2-bevel-waist
        hip=self.nose if y>0 else self.haunch
        # Shape a rising shoulder, a tightening rocker and a scalloped door.
        k=self.ridge+.035*clamp(-y/self.ax,-1,1)
        x+=hip*.54*fall((abs(y)-self.ax)/.62)*fall((z-.536)/.387)
        x-=self.waist*.651*fall((y+.148)/1.05)*fall((z-.421+.057*y)/.266)
        x-=.016*self.soft*fall((z-.263)/.199)
        x+=.011*fall((z-k)/self.radius)-.004*fall((z-k+.055)/.04)
        if self.id in ('e36','e46','mustang','r34','r32','ae86'):x+=.007*fall((z-k)/.031)
        x-=.04*smooth((t-.87+self.soft*.10)/(.13+self.soft*.10))
        x=min(x,self.w+.008)+out
        return (side*x,self.along(x,y),z)
    def deckPt(self,y,t):
        # Continuous transverse crown melting into the side panel
        x=self.hull(y,self.height(y))[0]*t
        y0=self.along(x,y)
        bump=(.017+.014*smooth((y-self.cowl)*2))*(1-t*t)
        bump+=.008*self.soft*fall((abs(t)-.44)/.34)
        bump+=.011*fall((abs(t)-.72)/.115)*smooth((y-self.cowl)*2)*smooth((self.f-y)*4)
        if self.id in ('mustang','e46','s2000','350z','r34','sti'):
            bump+=.042*fall(t/.54)*smooth((y-self.cowl)*3.42)*smooth((self.f-y)*2.15)
        hip=self.nose if y>0 else self.haunch
        bump+=hip*.516*fall((abs(t)-.814)/.185)*fall((abs(y)-self.ax)/.68)
        if y>self.cowl:
            fade=smooth((y-self.cowl)*3.3)*smooth((self.f-y)*3.1)
            bump-=self.nose*.71*fall(t/.871)*fade
            crease=.549+.132*clamp((self.f-y)/(self.f-self.cowl))
            bump+=.012*fall((abs(t)-crease)/.096)*fade
        return x,y0,self.height(y)+bump
    def buildShell(self):
        w,h,ax,f,b,r,ar=self.w,self.h,self.ax,self.f,self.b,self.r,self.arch
        self.select('Frame')
        self.box('interior',(0,0,self.floor+.055),(w*1.72,2*ax-.36,.103),.032)
        self.box('black',(0,0,self.floor+.079),(w*1.05,f-b-.21,.122),.03)
        for u in (-1,1):
            z0=self.height(u*ax)
            self.box('black',(0,u*ax,.345),(w*1.33,ar*2,.202),.04)
            for s in (-1,1):
                pts=[(s*(w-.253),u*ax+ar*cos(t*pi),r+ar*sin(t*pi)) for t in seq(self.q(40))]
                self.face('black',pts+[(s*(w-.253),u*ax-ar,self.floor),(s*(w-.253),u*ax+ar,self.floor)])
        for s in (-1,1):
            # Fenders with true arch cut-outs
            for yc in [-ax,ax]:
                part=('Rear' if yc<0 else 'Front')+' fender '+str(s)
                self.select(part)
                n=self.q(52,14)
                arc=[(yc-ar*cos(t*pi),r+ar*sin(t*pi)) for t in seq(n)]
                arc=[(yc-ar,self.floor)]+arc+[(yc+ar,self.floor)]
                def layer(y,z):return self.hull(y,z,s)
                def surface_rows(points):
                    # Include rolling side highlights at consistent heights through arch
                    rows=[]
                    for t in [0,.05,.17,.27,.38,.45,.525,.58,.64,.77,.84,.88,.914,.948,.974,.992,1]:
                        rows.append([layer(y,max(z,lerp(self.floor,self.height(y),t))) for y,z in points])
                    return rows
                # Interpolate the clipped vertical range without collapsing normals.
                def make_rows(points):
                    rows=[]
                    for t in [0,.035,.14,.23,.32,.41,.49,.55,.62,.74,.81,.85,.88,.92,.96,.989,1]:
                        rows.append([layer(y,lerp(z,self.height(y),t)) for y,z in points])
                    return rows
                if yc<0 and self.sedan:
                    # Follow the front shoulder of the rear wheel when cutting the rear door.
                    def bottom(y):
                        if y<self.rearDoorEnd:return self.height(y)
                        h=self.r+sqrt(max(0,(ar+.018)**2-(y+ax)**2))
                        return lerp(min(h,self.height(y)),self.height(y),smooth((self.rearDoorEnd+.176-y)/.176))
                    def stationary(t):
                        return [self.hull(y,lerp(z,bottom(y),t),s) for y,z in arc[1:-1]]
                    self.surface('paint',[stationary(t) for t in seq(self.q(24,11))],s<0)
                    self.select('Rear door '+str(s),(s*(w-.066),self.door2,.537))
                    # Vertical skin from the rolled arch lip to the glass.
                    def cut(u,v,inner=0):
                        y=lerp(self.rearDoorEnd,-ax+ar,u)
                        return self.hull(y,lerp(bottom(y),self.height(y),v),s,inner)
                    self.patch('paint',self.q(43,13),self.q(13,5),cut,s<0)
                    self.patch('trim',self.q(43,13),3,lambda u,v:cut(u,0,-.088*v),s>0)
                    self.path('seal',[cut(t,0,.002) for t in seq(self.q(43,13))],.004)
                    if not self.low:self.patch('leather',self.q(33,10),6,lambda u,v:cut(u,v,-.083),s>0)
                    self.select(part)
                else:
                    self.surface('paint',make_rows(arc[1:-1]),s<0)
                edging=[layer(y,z) for y,z in arc]
                self.surface('trim',[edging,[(s*(w-.035),y,z+.004) for y,z in arc]],s<0)
                self.surface('black',[[(s*(w-.035),y,z+.004) for y,z in arc],[(s*(w-.258),y,z) for y,z in arc]],s<0)
                if not self.low:
                    self.path('paint',edging,.008,8)
                    self.path('rubber',[(x-s*.009,y,z-.003)for x,y,z in edging],.008)
                self.select('Flare')
                def rim(a,b):
                    a=a*pi;dd=ar+b*.07
                    return self.hull(yc-dd*cos(a),r+dd*sin(a),s,.008+.038*(1-b*b))
                self.patch('paint',n,5,rim,s<0)
                self.surface('paint',[[rim(t,0) for t in seq(n)],edging[1:-1]])
                for d in (-1,1):
                    self.patch('paint',3,2,lambda a,t:self.hull(yc+d*(ar+.07*a),lerp(self.floor,r,t),s,.008+.038*(1-a*a)),d*s<0)
                for d in (-1,1):
                    self.patch('paint',4,3,lambda a,t:self.hull(yc+d*ar,lerp(self.floor,r,t),s,.046*a),s*d<0)
                if self.fine:
                    for t in range(9):
                        p=vec(rim((t+.5)/9,.64))
                        self.cyl('chrome',p,p+vec((s*.006,0,0)),.006,8)
            parts=[(b,-ax-ar,'Rear bumper'),(-ax+ar,self.door2,'Rear fender '+str(s)),(self.door2,self.door1,'Door '+str(s)),(self.door1,ax-ar,'Front fender '+str(s)),(ax+ar,f,'Front bumper')]
            for lo,hi,part in parts:
                backDoor=part.startswith('Rear fender') and self.sedan
                if backDoor:part='Rear door '+str(s)
                pivot=(s*(w-.07),self.door1,.55) if part.startswith('Door') else None
                self.select(part,pivot)
                nn=self.q(max(9,math.ceil((hi-lo)*34)),4)
                self.surface('paint',make_rows([(lerp(lo,hi,t),self.floor) for t in seq(nn)]),s<0)
                if not self.low:
                    for zoff,radius,mat in ((.044,.006,'paint'),(.25,.005,'trim'),(.263,.005,'paint')):
                        pts=[self.hull(lerp(lo,hi,t),self.floor+zoff,s,.004)for t in seq(nn)]
                        if self.soft<.5 or zoff<.1:self.path(mat,pts,radius)
                    if part.startswith('Door') or backDoor:
                        for y in [lo,hi]:
                            top=bottom(lo) if backDoor and y==lo else self.height(y)
                            self.path('seal',[self.hull(y,lerp(self.floor+.017,top,t),s,.003)for t in seq(22)],.004)
                        # Coupe, saloon and recessed handles follow the belt.
                        if self.id!='350z' and not backDoor:
                            x,y,z=self.hull(lo+.149,self.height(lo)-.134,s)
                            if self.id=='fd':y=lo+.079;z+=.062
                            self.box('trim',(x,y,z),(.017,.161,.048),.008)
                            self.box('paint',(x+.012*s,y,z+.011),(.018,.148,.023),.008)
                            self.cyl('steel',(x,y-.109,z),(x+.008*s,y-.109,z),.012)
                        # The door card follows the inside of the outer skin all the way round.
                        def card(u,v,gap=.077):
                            y=lerp(lo+.006,hi-.006,u)
                            return self.hull(y,lerp(self.floor+.027,self.height(y)-.021,v),s,-gap)
                        self.patch('leather',self.q(19),10,card,s>0)
                        for edge in [0,1]:
                            self.patch('interior',self.q(17),3,lambda u,v:card(u,edge,lerp(.004,.081,v)))
                            self.patch('trim',self.q(14),3,lambda u,v:card(edge,u,lerp(.004,.081,v)))
                        self.box('interior',(s*(w-.178),(lo+hi)/2,.533),(.108,min(.609,hi-lo-.07),.085),.028)
                        if self.fine:
                            self.path('belt',[card(t,.79,.081) for t in seq(28)],.0019)
                            for j in range(7):
                                self.path('seat',[card(.13+.702*t,.334+.039*j,.083) for t in seq(13)],.004)
                            for j in range(4):
                                self.box('trim',(s*(w-.164),hi-.347-j*.026,.581),(.033,.021,.009),.003)
                        self.box('steel',(s*(w-.172),hi-.4,.668),(.038,.12,.028),.009)
                        self.cyl('trim',(s*(w-.142),hi-.224,.381),(s*(w-.166),hi-.224,.381),.075,28)
                # Crease line through the body
                self.path('paint',[self.hull(lerp(lo,hi,t),self.height(lerp(lo,hi,t))-.12,s,.002)for t in seq(nn)],.003)
            if s==-1 and not self.low:
                self.select('Rear fender '+str(s))
                self.path('seal',[self.hull(-ax-.512+.081*cos(t*2*pi),.621+.08*sin(t*2*pi),s,.002) for t in seq(self.q(52))],.0035)
            self.select('Skirts')
            self.box('paint',(s*(w-.053),0,self.floor+.023),(.145,2*(ax-ar)-.002,.131),.023)
            self.box('carbon',(s*(w-.002),0,self.floor-.036),(.119,2*(ax-ar)+.004,.025),.009)
        for name,lo,hi in [('Hood',self.cowl,f),('Trunk',b,self.deck)]:
            # Centre panel split from fixed outer rails
            hinge=(0,lo,self.height(lo)) if name=='Hood' else (0,self.roofback,self.h-.038) if self.hatch else (0,hi,self.height(hi))
            self.select(name,hinge)
            cut=.828 if name=='Hood' else .765
            self.patch('paint',self.q(44,12),self.q(34,8),lambda t,v:self.deckPt(lerp(lo,hi,v),lerp(-cut,cut,t)))
            if not self.low:
                self.path('seal',[self.deckPt(f if name=='Hood' else b,lerp(-cut,cut,i))for i in seq(30)],.0035)
                # Folded panel returns, braced underside and latch.
                def underside(t,v,d=.014):
                    return vec(self.deckPt(lerp(lo,hi,v),cut*t))+vec((0,0,-d))
                for edge in [-1,1]:
                    self.patch('paint',self.q(24),3,lambda t,v:underside(edge,t,.017*v))
                    self.patch('paint',self.q(28),2,lambda t,v:underside(2*t-1,(edge+1)/2,.017*v))
                self.patch('paint',self.q(32),self.q(23),lambda t,v:underside(t*2-1,v,.012),True)
                if self.fine:
                    v1=.76 if self.style.get('popup') else .889
                    if name=='Hood':
                        self.patch('interior',32,22,lambda u,v:underside((u*2-1)*(.855-.059*abs(2*v-1)**4),lerp(.096,v1,v),.016),True)
                    for edge in (-1,1):
                        for a,b0 in [(.91,.91),(.901,.22),(.225,.85)]:
                            self.path('paint',[underside(edge*lerp(a,b0,t),lerp(.093,v1,t),.019) for t in seq(18)],.011)
                        self.path('seal',[underside(edge*.958,t,.017) for t in seq(25)],.004)
                    for y0 in [.066,v1]:
                        self.path('paint',[underside(t*1.84-.92,y0,.019) for t in seq(26)],.013)
                    center=underside(0,.955 if name=='Hood' else .065,.017)
                    self.path('steel',[center+vec((x,0,z))for x,z in [(-.026,0),(-.024,-.032),(.024,-.032),(.026,0)]],.004)
            for s in (-1,1):
                self.select(('Front' if name=='Hood' else 'Rear')+' fender '+str(s))
                self.patch('paint',self.q(9),self.q(34,8),lambda t,v:self.deckPt(lerp(lo,hi,v),s*lerp(cut,1,t)),s<0)
                self.path('seal',[self.deckPt(lerp(lo,hi,i),s*cut) for i in seq(self.q(34,8))],.0035)
        self.select('Shell')
        self.box('interior',(0,(self.deck+self.cowl)/2,.265),(w*1.54,self.cowl-self.deck,.17),.024)
        # Aperture ledges
        for y in [self.deck,self.cowl]:
            self.patch('paint',self.q(28),3,lambda a,t:self.deckPt(y+(.111 if y<0 else -.08)*t,a*2-1),y>0)
        luggage=max(.056,self.deck-b-.24)
        self.box('interior',(0,self.deck-.04-luggage*.5,.429),(w*1.12,luggage,.175),.031)
        for s in [-1,1]:
            self.path('steel',[(s*(w*.512),self.deck-.064,.554),(s*(w*.558),self.deck-.081,self.rearBelt-.071),(s*(w*.538),self.deck+.017,self.rearBelt-.019)],.009)
        self.box('trim',(0,self.deck-.035,.605),(w*1.34,.06,.328),.02)
        self.box('trim',(0,self.cowl+.035,.56),(w*1.39,.06,.446),.02)

    def buildGlass(self):
        # The pillars, rain gutters and roof share their boundary curves.
        w=self.w
        arch=.008+self.crown*.657
        z0=self.h-arch-.032
        front=self.cowl;back=self.deck;start=self.roofstart;end=self.roofback
        self.select('Roof')
        def roof(t,v):
            a=lerp(end,start,v)
            bow=self.rake*.725*t*t
            y=a+(1-2*v)*bow
            x=t*(self.crownW+(.013+.033*self.soft)*sin(pi*v)-.276*self.curve*t**6)
            z=z0+arch*sin(pi*v)+.032*(1-t*t)-(.012+.38*self.curve)*t**6
            return (x,y,z)
        if not self.roadster:self.patch('paint',self.q(36,10),self.q(20,7),lambda x,y:roof(x*2-1,y))
        else:
            self.path('paint',[roof(x*2-1,1) for x in seq(self.q(42))],.035)
            self.path('trim',[vec(roof(x*2-1,1))+vec((0,-.031,-.009))for x in seq(self.q(37))],.017)
        def windshield(k,t,v):
            y=front if k==1 else back
            top=roof(t,k)
            bot=self.deckPt(y,t)
            a=sin(pi*v)
            x=lerp(bot[0],top[0],v)+self.curve*.643*a*t
            station=lerp(bot[1],top[1],v)+(1-t*t)*a*(.024+self.curve*.66)*(2*k-1)
            rise=a*(.025*(1-t*t)+self.soft*.019+(self.bubble*.737 if k==0 else self.bubble*.323))
            return (x,station,lerp(bot[2],top[2],v)+rise)
        for k in [0,1]:
            if not k and self.roadster: continue
            win=lambda t,v:windshield(k,t,v)
            self.select('Windshield' if k else 'Trunk' if self.hatch else 'Rear window')
            self.patch('glass',self.q(40,10),self.q(16,6),lambda t,v:win(2*t-1,v),k==1)
            for t in (0,1):
                self.path('trim',[win(u*2-1,t) for u in seq(self.q(38,12))],.015)
            if not self.low:
                for s in [-1,1]:
                    self.path('seal',[win(s*.974,v)for v in seq(12)],.018)
                if k:
                    for i in [0,1]:
                        p=[vec(win(lerp(i*.81-.78,i*.81-.145,t),.11+.03*t))+vec((0,.011,.009)) for t in seq(10)]
                        self.path('trim',p,.009)
                        self.cyl('steel',p[5],win(i*.82-.203,.02),.006,8)
                elif self.fine:
                    for i in range(1,13):
                        self.path('steel',[win(t*1.83-.915,i/14) for t in seq(15)],.00075,4)
        for s in [-1,1]:
            # Side glass is cut into a movable frameless section and fixed rear quarter.
            def side(y,v,d=0):
                a,b=windshield(0,s,v),windshield(1,s,v)
                u=clamp((y-a[1])/(b[1]-a[1]))
                x=lerp(a[0],b[0],u)+s*((.013+.033*self.soft)*v+.027*sin(pi*v))*sin(pi*u)
                z=lerp(a[2],b[2],u)+sin(pi*u)*arch*v
                blend=(self.hull(y,self.height(y),s)[0]-lerp(windshield(0,s,0)[0],windshield(1,s,0)[0],u))
                x+=blend*(1-v)*sin(pi*u)
                return x+s*d,y,z
            def spans(t):
                return windshield(0,s,t)[1],windshield(1,s,t)[1]
            self.select('Roof')
            for k in (0,1):
                if not k and self.roadster:continue
                def pillar(x,t):
                    a,b=spans(t)
                    y=lerp(b,b-.057-.015*t,x) if k else lerp(a,a+self.style.get('rearpost',.173)-.076*t,x)
                    return side(y,t,.013*sin(pi*x))
                self.patch('paint',self.q(8),self.q(18),pillar,(k==1)==(s>0))
                self.path('seal',[pillar(1,t) for t in seq(16)],.013)
                self.path('paint',[pillar(.05,t) for t in seq(16)],.014)
            if not self.roadster:self.path('paint',[roof(s,t) for t in seq(self.q(22))],.016)
            else:
                self.select('Door '+str(s))
                self.path('trim',[side(lerp(self.door2,self.door1,t),0) for t in seq(16)],.014)
                self.select('Shell')
                self.patch('paint',self.q(18),3,lambda u,v:vec(self.deckPt(lerp(back,front,u),s)).lerp(vec(side(lerp(back,front,u),0)),v))
                self.path('leather',[((w-.129)*s,lerp(back,front,t),self.belt-.025)for t in seq(16)],.051)
                self.box('trim',(s*(w-.133),back+.087,self.rearBelt-.076),(.155,.261,.181),.045)
                self.select('Cabin')
                x=w*.48*s
                self.path('trim',[(x+.199*cos(t*pi),back+.016,self.rearBelt+.085+.226*sin(t*pi))for t in seq(self.q(36))],.039,12)
                for j in (-1,1):self.cyl('trim',(x+j*.199,back+.016,self.rearBelt-.06),(x+j*.199,back+.016,self.rearBelt+.086),.039)
                self.box('leather',(0,back+.052,self.rearBelt-.014),(w*1.68,.18,.103),.041)
            def sections(t):
                a,b=spans(t)
                lo=a+self.style.get('rearpost',.173)-.076*t
                hi=b-.057-.015*t
                return lo,clamp(self.door2-.074*t,lo+.005,hi-.005),hi
            for k in ([] if self.roadster else [0,1]):
                self.select('Rear door '+str(s) if self.sedan and k==0 else 'Quarter glass' if k==0 else 'Door '+str(s))
                def panel(u,t):
                    a,b=sections(t)[k:k+2]
                    return side(lerp(a,b,u),t)
                self.patch('glass',self.q(16,6),self.q(14,4),panel,s<0)
                for t in [0,1]:
                    self.path('seal',[panel(u,t)for u in seq(self.q(22))],.014)
                    if not self.low:
                        self.path('steel',[vec(panel(u,t))+vec((s*.011,0,0))for u in seq(12)],.004)
                if k==0:
                    self.path('trim',[panel(1,t)for t in seq(12)],.039 if self.sedan else .021)
                    if self.sedan:
                        self.path('seal',[panel(.145,t)for t in seq(16)],.011)
                        self.path('trim',[panel(.988,t)for t in seq(16)],.024)
                        x,y,z=self.hull(-self.ax+.223,self.rearBelt-.128,s)
                        self.box('trim',(x,y,z),(.021,.168,.041),.009)
                        self.box('paint',(x+.012*s,y,z+.009),(.022,.151,.027),.009)
                self.select('Shell')
                # Paint the horizontal belt shelf below the glass.
                def shelf(u,v):
                    y=lerp(back,front,u)
                    return vec(self.deckPt(y,s)).lerp(vec(side(y,0)),v)
                self.patch('paint',self.q(36),2,shelf,s>0)
            self.select('Mirror '+str(s),(s*(w-.114),front-.231,self.belt+.016))
            self.cyl('trim',(s*(w-.138),front-.198,self.belt+.026),(s*(w+.034),front-.253,self.belt+.092),.044,14,.021)
            self.box('trim',(s*(w-.067),front-.205,self.belt+.034),(.037,.124,.082),.015)
            # Swept mirror shell, narrow bevel and inset reflecting glass.
            length=.11 if self.sedan or self.id=='mustang' else .097
            high=.062 if self.sedan else .052
            def frame(t,a,d):
                u=cos(t*2*pi);v=sin(t*2*pi)
                expo=.747+.172*self.soft
                x=math.copysign(abs(u)**expo,u)*length*a
                z=math.copysign(abs(v)**expo,v)*high*a*(1-.103*u)
                return (s*(w+.059+x),front-.314+d-.18*x+.102*z,self.belt+.113+z+.096*x)
            for material,profile in [('paint',[(.015,.127),(.405,.121),(.696,.106),(.93,.077),(1,.039),(.981,.015)]),('trim',[(.981,.015),(.955,-.007),(.889,-.01),(.866,.002)]),('mirror',[(.871,.002),(.48,.004),(.001,.006)])]:
                self.surface(material,[[frame(t,a,depth) for t in seq(self.q(40,12))] for a,depth in profile],s<0)
            if self.id in ('e46','evo9','sti','350z','r34'):
                self.path('white',[frame(.876+t*.148,.945,.074) for t in seq(11)],.005)
