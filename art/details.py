from body import *

class DetailedCar(Coupe):
    def endPt(self,s,t,z,d=0):
        y=self.f if s>0 else self.b
        top=self.height(y)
        width=self.hull(y,min(top,z))[0]
        x=t*width
        offset=.021*fall((z-.244)/.093)+.043*fall((z-.41)/.103)-.019*smooth((z-.45)/.21)
        if s<0:offset+=.02*fall((z-.32)/.162)-.021*fall((z-(self.tail-.171))/.15)+.022*fall((z-self.tail)/.056)
        if self.id in ('na','fd','supra','s2000','350z'):offset-=.039*smooth((z-.417)/.23)
        edge=self.deckPt(y,t)[2]
        offset*=smooth((edge-z)/.046)
        return (x,y+s*(offset*(1-t*t)-self.round(x)+d),z)
    def fascia(self):
        w=self.w
        for s in [-1,1]:
            self.select('Front bumper' if s==1 else 'Rear bumper')
            pt=lambda t,z,d=0:self.endPt(s,t,z,d)
            h=self.hood if s>0 else self.tail
            n=self.q(70,20)
            self.patch('paint',n,self.q(30,10),lambda t,v:pt(t*2-1,lerp(self.floor,self.deckPt(self.f if s>0 else self.b,t*2-1)[2],v)),s>0)
            for level,drop,radius,mat in [(.015,.006,.01,'paint'),(.247,.002,.006,'seal'),(.258,.004,.006,'paint')]:
                self.path(mat,[pt(t*2-1,self.floor+level,drop) for t in seq(n)],radius)
            # Chrome inner radiator and recessed brake cooling ducts
            def grille(a,b,z1,z2,depth=.023,mat='grille',bars=3):
                bevel=min(.018,(z2-z1)*.17)
                def edge(t,z,k):
                    return pt(lerp(a,b,t)+(.023*(1-2*t) if z in (0,1) else 0),lerp(z1,z2,z),depth+k)
                for i in range(2):
                    self.surface('paint' if i==0 else 'trim',[[edge(t,j,(.008 if i else -.021))for t in seq(self.q(22))] for j in [0,.125,.875,1]],s>0)
                self.surface(mat,[[edge(t,j,.009) for t in seq(self.q(24))] for j in [0,.125,.875,1]],s>0)
                if not self.low:
                    for i in range(1,bars+1):
                        self.path('steel',[edge(t,i/(bars+1),.013) for t in seq(self.q(16))],.003 if bars>4 else .006)
                    if self.fine and bars>4:
                        for k in range(1,24):
                            self.path('grille',[edge(k/24,v,.016) for v in seq(5)],.0027)
                    for j in (0,1):self.path('trim',[edge(t,j,.015)for t in seq(self.q(26))],.009)
            if s>0:
                self.select('Radiator grille')
                modern=self.id in ('s15','r34','evo9','sti','supra','350z')
                wide=self.id in ('s14','s15','r34','evo9','sti','e46','350z')
                span={'r32':.687,'r34':.671,'supra':.694,'evo9':.731,'350z':.758,'ae86':.621,'s2000':.711,'fd':.61,'mustang':.727,'jzx100':.523,'e36':.532}.get(self.id,.643 if wide else .53)
                if self.id in ('na','fd','supra','350z','s2000'):
                    self.mouth(span,.324 if self.id=='na' else .374)
                else:grille(-span,span,self.floor+.051,.424 if modern else .372,.018,'black',11 if wide else 9)
                for side in [-1,1]:
                    self.select('Radiator grille')
                    if self.id in ('na','mustang','350z','ae86'):continue
                    if wide and self.id not in ('evo9','r34'):
                        grille(side*max(span+.039,.708),side*.92,self.floor+.049,.391,.017,'trim',1)
                        p=vec(pt(side*.804,.305,.031))
                        axis=vec((side*.45,1,0)).normalized()
                        self.lathe('chrome',p,axis,[(-.031,.074),(.016,.058),(.02,.053),(.001,.045)],36)
                        self.cyl('lens',p,p+axis*.021,.049,28)
                    else:grille(side*(span+.052),side*.934,self.floor+.051,.368 if self.id in ('r34','evo9') else .326,.018,'trim',3)
                    if self.id not in ('s13','s14','s15'):continue
                    self.select('Headlight')
                    self.patch('amber' if self.id=='s13' else 'lens',self.q(14,5),3,lambda t,v:pt(side*lerp(.665,.892,t),lerp(.406,.462,v),.013),side>0)
                    if self.fine and self.id=='s13':
                        for j in range(13):
                            self.path('lens',[pt(side*(.67+.016*j),z,.015) for z in [.412,.455]],.0018)
                self.select('Front bumper')
                self.headlights()
            else:self.taillights()
            self.select('Plate '+str(s))
            z=(.411 if self.tail>.832 else .361) if s<0 else (.306 if self.id in ('fd','na','350z','supra') else .366)
            self.meta['plate'+str(s)]=[0,z,-pt(0,z,.085)[1]]
            if s<0:
                # Recess surround, number plate lamps and shut lines.
                self.patch('trim',self.q(28),4,lambda t,v:pt((t*2-1)*(.299+.039*v),z-.107+.211*v,.008))
                self.path('paint',[pt(t*.67-.335,z+.111,.019) for t in seq(self.q(34))],.013)
                for j in (-1,1):
                    self.box('white',pt(j*.118,z+.104,.031),(.055,.036,.012),.004)
                    self.path('seal',[pt(j*(.354+.332*t*t),lerp(z+.103,self.tail-.023,t),.005)for t in seq(self.q(18))],.004)
                    self.patch('red',self.q(16),3,lambda t,v:pt(j*(.748+.165*t),self.floor+.125+.029*v,.012))
            self.box('trim',pt(0,z,.039),(.358,.055,.185),.013)
            self.box('plate',pt(0,z,.076),(.334,.011,.165),.005)
            for side in [-1,1]:
                self.cyl('steel',pt(side*.158,z+.062,.072),pt(side*.158,z+.062,.091),.005)
            self.select('Splitter' if s>0 else 'Diffuser')
            lip=self.floor-.02
            self.patch('carbon',n,4,lambda t,v:pt(lerp(-1,1,t),lip+.022*v,-.11+.223*v),s<0)
            self.patch('carbon',n,3,lambda t,v:pt(lerp(-1,1,t),lip+.025*v,.113),s>0)
            if s<0:
                for t in (-.66,-.4,-.2,.2,.4,.66):
                    self.box('carbon',pt(t,lip-.014,-.051),(.012,.29,.071),.005)
            self.select('Lip' if s>0 else 'Valance')
            self.patch('paint',n,4,lambda t,v:pt(lerp(-1,1,t),lip+.096*v,.078*(1-v)+.007),s>0)
            for side in [-1,1]:
                self.patch('paint',6,4,lambda t,v:vec(pt(side,lip+.096*v,.078*(1-v)+.007)).lerp(vec((side*(w-.033),s*(self.ax+self.arch),lip+.096*v)),t))
                # Turn the lip back into the wheel house and close its exposed edge.
                self.patch('paint',6,4,lambda t,v:vec(pt(side*(1-.075*v),lip,.085)).lerp(vec((side*(w-.033-.077*v),s*(self.ax+self.arch),lip)),t))
                self.box('paint',(side*(w-.071),s*(self.ax+self.arch+.009),lip+.047),(.08,.018,.095),.007)
        self.select('Exhaust')
        for side in [-1,1]:
            p=(side*w*.636,self.b+.014+self.round(w*.636)*.64,.193)
            self.select('Exhaust' if side<0 else 'Dual',p)
            self.lathe('chrome',p,(0,-1,0),[(-.414,.051),(-.156,.069),(.052,.066),(.079,.061),(.077,.055),(.065,.051)],42)
            self.lathe('black',p,(0,-1,0),[(.068,.055),(.055,.052),(.05,.001)],42)
            self.lathe('chrome',p,(0,-1,0),[(.055,.065),(.072,.069),(.079,.068),(.082,.057),(.072,.055)],54)
            self.lathe('steel',p,(0,-1,0),[(-.602,.026),(-.534,.085),(-.211,.085),(-.175,.058)],36)
            if self.fine:
                for y in [-.47,-.232]:
                    self.lathe('chrome',p,(0,-1,0),[(y,.086),(y+.016,.086)],30)
                    self.cyl('trim',vec(p)+vec((0,-y,.064)),vec(p)+vec((.069*side,-y,.172)),.011)
                self.lathe('alloy',p,(0,-1,0),[(.042,.066),(.048,.067)],36)
        self.select('Tow')
        self.cyl('chrome',(.349,self.f-.11,.346),(.349,self.f+.093,.346),.012)
        self.lathe('red',(.349,self.f+.104,.304),(0,1,0),[(-.012,.034),(-.009,.046),(.009,.046),(.012,.034),(.012,.027),(-.012,.027),(-.012,.034)],32)
    def headlights(self):
        if self.id in ('s14','s15'):return self.swept()
        h=self.hood;pt=lambda t,z,d:self.endPt(1,t,z,d)
        self.select('Headlight')
        self.patch('trim',self.q(48),4,lambda t,v:pt(lerp(-.981,.981,t),lerp(h-.149,h+.007,v),.01),True)
        self.patch('steel',self.q(26),4,lambda t,v:pt(lerp(-.365,.365,t),lerp(h-.121,h-.01,v),.017),True)
        for s in [-1,1]:
            # Three recessed projector cells and wrap-around amber corners
            for j,t in enumerate([.459,.613,.766]):
                z=h-.067
                p=vec(pt(s*t,z,.038))
                axis=Vector((s*(.03+.13*j),1,0)).normalized()
                self.lathe('chrome',p,axis,[(-.024,.06),(.001,.058),(.008,.051),(.008,.043),(-.007,.039)],36)
                self.lathe('steel',p,axis,[(-.002,.045),(.008,.043),(.016,.035),(.022,.007)],24)
                self.cyl('head',p+axis*.019,p+axis*.022,.027 if j==0 else .036,28)
            self.patch('lens',self.q(20),5,lambda u,v:pt(s*lerp(.37,.919,u),lerp(h-.124,h-.006,v),.065-.019*u**8),s>0)
            self.patch('amber',self.q(12),4,lambda u,v:pt(s*lerp(.902-.02*(1-v),.995,u),lerp(h-.117,h-.002,v),.049-.046*u),s>0)
            self.patch('amber',self.q(12),4,lambda u,v:self.hull(self.f-.124*(1-u)-.018*v,h-.116+.115*v,s,.006),s<0)
            self.surface('amber',[[pt(s*.98,h-.115+.113*t,.019) for t in seq(10)],[self.hull(self.f-.018*t,h-.116+.115*t,s,.006) for t in seq(10)]])
            for v in [0,1]:
                self.path('trim',[pt(s*lerp(.369,.989,u),lerp(h-.131,h,v),.057-.047*u**7)for u in seq(self.q(32))],.009)
            if self.fine:
                for u in seq(35):
                    self.path('glass',[pt(s*lerp(.37,.906,u),lerp(h-.113,h-.016,v),.067-.018*u**8) for v in seq(3)],.0009,4)
    def swept(self):
        self.select('Headlight')
        h=self.hood
        point=lambda x,z,d:self.endPt(1,x,z,d)
        modern=self.id=='s15'
        span=.315 if modern else .348
        self.patch('black',self.q(26),4,lambda t,v:point(lerp(-span,span,t)*(.79+.21*v),h-.13+.137*v,.021),True)
        for j in range(4):
            self.path('steel',[point(lerp(-span,span,t)*(.84+.044*j),h-.108+j*.028,.027) for t in seq(self.q(24))],.005)
        for s in [-1,1]:
            def shape(a,b,d=0):
                x=lerp(span+.018,.998,a)
                z=h-.143+(.058 if modern else .029)*a**2+.006*cos(a*pi*2)
                up=h-.034+.051*a+.027*sin(a*pi)
                if modern:up+=.025*sin(a*pi)-.019*cos(a*2*pi)
                q=vec(point(s*x,lerp(z,up,b),.025+d))
                q.y-=.018*a**6
                return q
            self.patch('trim',self.q(32),5,shape,s>0)
            self.patch('lens',self.q(32),6,lambda t,v:shape(t,v,.046*sin(t*pi)**.45),s>0)
            for k in (0,1):
                self.path('seal',[shape(t,k,.038*sin(t*pi)**.48)for t in seq(30)],.009)
            for n,t in enumerate([.191,.481,.71]):
                c=shape(t,.49,.015)
                axis=vec((s*t*.69,1,.17)).normalized()
                rad=[.043,.062,.047][n] if modern else [.044,.055,.049][n]
                self.lathe('chrome',c,axis,[(-.02,rad),(.006,rad),(.021,rad*.91),(.014,rad*.74)],32)
                self.cyl('black',c,c+axis*.018,rad*.79,22)
                self.cyl('head',c+axis*.019,c+axis*.024,rad*(.62 if n!=1 else .74),26)
            # Amber wraparound and a tapered upper lens recessed into the fender
            self.patch('lens',8,4,lambda a,v:shape(.82+a*.161,.141+.69*v,.033),s>0)
            def wing(a,b):
                y=self.f-(.317 if modern else .159)*a
                upper=self.height(y)-.018
                return self.hull(y,upper-(.12 if modern else .104)*(1-a**.9)*(1-b)-.006,s,.005)
            self.patch('trim',self.q(20),5,wing,s>0)
            self.patch('lens',self.q(20),6,lambda a,v:vec(wing(a,v))+vec((s*.009,0,0)),s>0)
            self.patch('amber',12,3,lambda a,v:vec(wing(.039+a*.50,.19+v*.52))+vec((.012*s,0,0)),s>0)
            self.surface('trim',[[shape(1,t,.002) for t in seq(9)],[wing(0,t) for t in seq(9)]])
            self.surface('lens',[[shape(.974,t,.018) for t in seq(9)],[vec(wing(.055,t))+vec((.012*s,0,0))for t in seq(9)]])
            if modern:
                self.path('head',[shape(a*.759+.095,.082,.037) for a in seq(23)],.006)
                self.path('chrome',[wing(a,.98)for a in seq(18)],.005)
    def silviaRear(self):
        self.select('Taillight')
        h=self.tail;modern=self.id=='s15'
        point=lambda t,z,d:self.endPt(-1,t,z,d)
        if not modern:
            self.patch('trim',self.q(48),4,lambda t,v:point(t*1.96-.98,h-.221+.176*v,.015))
            self.patch('tail',self.q(36),4,lambda t,v:point(t*.743-.371,h-.149+.091*v,.025))
        for s in (-1,1):
            def light(t,v,d):
                x=lerp(.302+.063*(1-v),.995,t)
                lo=h-.22+.049*t**3
                hi=h-.082+.052*t
                if modern:
                    lo+=.068*(1-t)**3;hi+=.008*sin(t*pi)
                return point(s*x,lerp(lo,hi,v),d+.012*sin(pi*v))
            self.patch('trim',self.q(34),4,lambda t,v:light(t,v,.02),s<0)
            self.patch('tail',self.q(34),5,lambda t,v:light(.016+.97*t,.041+.92*v,.023),s<0)
            self.patch('led',self.q(28),5,lambda t,v:light(.11+.83*t,.57+.36*v,.026),s<0)
            self.patch('white' if modern else 'amber',self.q(22),2,lambda t,v:light(.07+.79*t,.3+.181*v,.032),s<0)
            def side(a,v):
                return self.hull(self.b+(.298 if modern else .178)*a,h-.177+.134*v+.021*a+.055*a*(1-v),s,.005)
            self.patch('tail',18,4,side,s<0)
            self.surface('tail',[[light(.987,t,.028)for t in seq(9)],[side(.017,t)for t in seq(9)]])
            self.path('led',[side(a,.795)for a in seq(14)],.011)
            self.path('seal',[side(a,0)for a in seq(14)],.005)
            if self.fine:
                for i in range(14):
                    self.path('led',[light(.137+.056*i,v,.031)for v in [.591,.912]],.0025)
    def taillights(self):
        if self.id in ('s14','s15'):return self.silviaRear()
        h=self.tail
        pt=lambda t,z,d:self.endPt(-1,t,z,d)
        self.select('Taillight')
        self.patch('trim',self.q(64),6,lambda t,v:pt(lerp(-.992,.992,t),lerp(h-.245,h-.017,v),.012))
        self.patch('steel',self.q(32),4,lambda t,v:pt(lerp(-.347,.347,t),lerp(h-.19,h-.064,v),.018))
        for s in [-1,1]:
            for a,b,lo,hi,mat in [(.367,.97,-.123,-.048,'tail'),(.36,.71,-.205,-.14,'led'),(.725,.974,-.205,-.14,'amber'),(.247,.351,-.202,-.141,'white')]:
                self.patch(mat,self.q(28,8),5,lambda t,v:pt(s*lerp(a,b,t),h+lerp(lo,hi,v),.028+.009*sin(v*pi)),s<0)
                if self.fine:
                    for v in [.24,.51,.78]:self.path('seal',[pt(s*lerp(a,b,t),h+lerp(lo,hi,v),.03+.009*sin(v*pi)) for t in seq(18)],.001)
            self.patch('tail',6,3,lambda t,v:self.hull(self.b+.116*t,h-.2+.155*v,s,.006),s<0)
            self.surface('tail',[[pt(s*.967,h-.207+.16*t,.029)for t in seq(8)],[self.hull(self.b+.003,h-.2+.155*t,s,.006)for t in seq(8)]])

    def cabin(self):
        w=self.w;h=self.belt;f=self.dashY;b=self.deck
        self.select('Cabin')
        self.box('dash',(0,f-.176,h-.154),(w*1.74,.442,.271),.068)
        self.box('interior',(0,f-.218,h-.05),(w*1.67,.341,.084),.033)
        # Cowl seal runs from dashboard pad to base of the curved windshield.
        def seal(u,v):
            t=u*2-1;p=vec(self.deckPt(self.cowl,t))
            edge=vec((w*.866*t,f-.173,h-.011))
            return edge.lerp(p+vec((0,-.006,-.003)),v)+vec((0,0,-.012*sin(v*pi)))
        self.patch('dash',self.q(38,14),6,seal)
        self.path('trim',[seal(t,.95) for t in seq(self.q(41,11))],.019)
        self.box('trim',(0,.047,.395),(.263,1.31,.305),.053)
        for s in [-1,1]:
            x=s*w*.48
            self.box('seat',(x,-.19,.443),(.48,.522,.177),.074)
            self.box('seat',(x,-.436,.722),(.475,.171,.567),.08,(-.205,0,0))
            self.box('leather',(x,-.509,1.031),(.298,.175,.228),.083,(-.136,0,0))
            if not self.low:
                for i in [-1,1]:
                    self.box('leather',(x+i*.206,-.358,.692),(.095,.186,.453),.042,(-.21,0,0))
                    self.box('leather',(x+i*.205,-.194,.507),(.085,.447,.131),.039)
                    self.box('belt',(x+i*.105,-.302,.727),(.048,.027,.426),.009,(-.212,0,0))
                self.box('dash',(x,-.547,.719),(.424,.067,.506),.026,(-.23,0,0))
        if self.low:return
        if not self.style.get('two'):
            self.box('seat',(0,b+.359,.548),(w*1.51,.65,.157),.069)
            self.box('seat',(0,b+.181,.697),(w*1.54,.2,.299),.072)
            if self.sedan:
                for s in [-1,1]:
                    self.box('leather',(s*w*.474,b+.299,.935),(.281,.193,.226),.067)
        self.box('trim',(0,f-.377,.637),(.294,.144,.267),.023)
        self.box('steel',(0,f-.45,.641),(.237,.028,.171),.011)
        self.box('black',(0,f-.467,.651),(.208,.016,.126),.007)
        for j in [-1,1]:
            self.cyl('chrome',(j*.091,f-.477,.591),(j*.091,f-.496,.591),.019)
        hand=1 if self.meta['driver']>0 else -1
        def airvent(x,z):
            if self.id in ('na','fd','350z','mustang','s2000'):
                p=(x,f-.393,z)
                self.lathe('alloy',p,(0,-1,0),[(-.016,.044),(.021,.046),(.027,.042),(.027,.037),(.011,.036)],24)
                self.cyl('black',p,(x,f-.411,z),.038,22)
                for k in range(-2,3):self.box('steel',(x,f-.416,z+.012*k),(.064-.007*abs(k),.009,.004))
            else:
                self.box('trim',(x,f-.406,z),(.115,.051,.062),.012)
                for k in range(-2,3):self.box('steel',(x,f-.432,z+.011*k),(.101,.009,.004))
                self.box('chrome',(x+.026,f-.438,z),(.021,.006,.008),.002)
        for x in [-.647*hand,-.337*hand,-.07,.07,.674*hand]:
            airvent(x,h-.076)
        # Glove box, stitched dash edge, HVAC knobs and pedal faces.
        self.box('trim',(-hand*.422,f-.384,h-.198),(.419,.045,.119),.014)
        self.box('steel',(-hand*.422,f-.411,h-.163),(.103,.01,.019),.004)
        if self.fine:
            self.path('seat',[(w*1.45*(t-.5),f-.356,h-.016+.006*cos(pi*t)) for t in seq(24)],.004)
            for j in range(2):
                for i in range(21):
                    self.box('black',((i-10)*.032+j*.008,f-.078-.021*j,h-.006),(.022,.011,.008))
            for j in range(3):
                x=self.meta['driver']+(j-1)*.129
                self.cyl('trim',(x,f-.167,.51),(x,f-.237,.259),.012,9)
                self.box('alloy',(x,f-.251,.296),(.069,.024,.11),.009,(-.177,0,0))
                for k in range(4):
                    self.box('trim',(x,f-.271,.262+.023*k),(.058,.009,.008))
            for j in [-1,0,1]:
                u=j*.064
                self.cyl('trim',(u,f-.449,.548),(u,f-.49,.548),.027,20)
                self.cyl('alloy',(u,f-.489,.548),(u,f-.496,.548),.02,20)
                self.box('red',(u,f-.498,.558),(.004,.004,.013))
            for side in [-1,1]:
                x=side*w*.48
                for k in range(6):
                    self.box('leather',(x,-.061-.047*k,.532),(.301,.006,.007),.003)
                    self.path('trim',[(x-.143,-.342-.026*k,.651+.055*k),(x+.143,-.342-.026*k,.651+.055*k)],.003)
                for k in [-1,1]:
                    self.path('belt',[(x+k*.192,-.397-.016*t,.642+.374*t) for t in seq(10)],.002)
                    self.box('trim',(x+k*.114,-.381,.865),(.074,.044,.043),.014)
        self.select('Roll cage')
        top=self.h-.101
        for side in [-1,1]:
            x=side*(w-.19)
            self.path('alloy',[(x,-.638,.255),(x,-.638,top-.084),(x*.926,-.606,top),(0,-.603,top+.018)],.022,12)
            if not self.roadster:
                self.path('alloy',[(x*.93,-.61,top),(x*.93,self.roofstart,top-.041),(x*.98,self.cowl-.069,h-.022),(x,self.cowl-.069,.254)],.02,10)
        self.path('alloy',[(w-.204,-.642,.473),(-w+.204,-.641,top-.066)],.022,10)
        self.select('Cabin')
        self.cyl('steel',(0,.073,.52),(0,.059,.711),.016)
        self.lathe('chrome',(0,.059,.715),(0,0,1),[(-.027,.014),(-.012,.036),(.022,.036),(.032,.023),(.032,.001)],24)
        self.cyl('leather',(-.104,-.273,.525),(-.104,-.035,.634),.019)
        self.box('trim',(0,self.roofstart+.151,self.h-.125),(.237,.048,.081),.017)
        self.box('mirror',(0,self.roofstart+.125,self.h-.125),(.222,.009,.063),.004)
        self.cyl('trim',(0,self.roofstart+.145,self.h-.12),(0,self.roofstart+.092,self.h-.008),.011)
        x=self.meta['driver']
        self.box('dash',(x,f-.321,h-.038),(.463,.212,.179),.078)
        for i in [-1,0,1]:
            p=(x+i*.115,f-.433,h-.031)
            self.cyl('steel',p,(p[0],p[1]-.013,p[2]),.054)
            self.cyl('black',(p[0],p[1]-.014,p[2]),(p[0],p[1]-.018,p[2]),.05)
            if self.fine:
                for j in range(14):
                    a=j*.375-2.45
                    self.cyl('white',(p[0]+sin(a)*.036,p[1]-.02,p[2]+cos(a)*.036),(p[0]+sin(a)*.045,p[1]-.02,p[2]+cos(a)*.045),.0013,5)
                self.cyl('red',(p[0],p[1]-.021,p[2]),(p[0]-.032,p[1]-.022,p[2]-.017),.0023)
        pivot=(x,f-.581,h-.054);self.meta['driver']=x
        self.cyl('trim',(x,f-.35,h-.116),pivot,.042)
        self.select('Steering',pivot)
        self.lathe('leather',pivot,(0,-1,0),[(.016*sin(i*2*pi),.17+.016*cos(i*2*pi)) for i in seq(self.q(14,6))],54)
        self.cyl('steel',pivot,(x,pivot[1]-.023,pivot[2]),.051)
        for a in [0,pi,1.5*pi]:
            self.box('steel',(x+.09*cos(a),pivot[1],pivot[2]+.09*sin(a)),(.172,.019,.038),.008,(0,-a,0))
        self.box('red',(x,pivot[1],pivot[2]+.171),(.021,.034,.034),.009)
        self.cyl('trim',(x,pivot[1]-.023,pivot[2]),(x,pivot[1]-.038,pivot[2]),.045,32)
        self.cyl('leather',(x,pivot[1]-.038,pivot[2]),(x,pivot[1]-.046,pivot[2]),.03,30)
        if self.fine:
            for i in range(6):
                a=i*pi/3
                u=x+.037*cos(a);z=pivot[2]+.037*sin(a)
                self.cyl('chrome',(u,pivot[1]-.038,z),(u,pivot[1]-.043,z),.004,6)
            for i in range(32):
                a=i*pi/16
                self.path('belt',[(x+.158*cos(a+t*.103),pivot[1]-.011,pivot[2]+.158*sin(a+t*.103))for t in [0,1]],.0015,4)
            for s in [-1,1]:
                self.box('trim',(x+s*.102,pivot[1]-.012,pivot[2]),(.065,.012,.033),.004)
                for i in [0,1]:
                    self.box('alloy',(x+s*(.091+i*.021),pivot[1]-.019,pivot[2]),(.013,.009,.014),.004)

    def engine(self):
        from mechanical import build_engine
        build_engine(self)
    def wheel(self):
        # Build once, instance on both axles. The sidewall can stretch independently of the barrel.
        r=self.frontR;R=r*.723
        self.meta['bead']=R
        self.select('Tire')
        axis=(1,0,0);c=(0,0,0)
        prof=[(-.105,R),(-.113,R+.018),(-.115,r-.042),(-.107,r-.016),(-.095,r-.003),(-.083,r)]
        if not self.low:
            for x in [-.062,-.022,.019,.064]:
                prof.extend([(x-.005,r),(x-.004,r-.008),(x+.004,r-.008),(x+.005,r)])
        prof+=[(-x,y) for x,y in prof[:6][::-1]]
        self.lathe('rubber',c,axis,prof,100)
        if not self.low:
            for rad in [R+.011,R+.017,r-.029,r-.025]:
                self.lathe('trim',c,axis,[(.112,rad-.002),(.116,rad),(.112,rad+.002)],80)
        if self.fine:
            for i in range(68):
                a=i*2*pi/68
                for s in [-1,1]:
                    self.path('black',[(s*x,(rad+.0002)*cos(a+j),(rad+.0002)*sin(a+j))for x,j,rad in [(.104,-.005,r-.009),(.086,.006,r),(.04,.022,r),(.022,.033,r),(.002,.052,r)]],.0018,4)
                if i%17>11:
                    self.path('trim',[(.115,rad*cos(a+offset),rad*sin(a+offset))for rad,offset in [(R+.02,0),(r-.035,-.021)]],.0025)
        self.select('Wheel')
        self.lathe('chrome',c,axis,[(-.108,R-.027),(-.105,R),(.11,R+.004),(.12,R+.002),(.122,R-.006),(.117,R-.013),(.108,R-.018),(.074,R-.028),(-.108,R-.027)],84)
        self.lathe('rim',c,axis,[(.06,R-.025),(.084,R-.031),(.098,R-.031),(.109,R-.022)],72)
        self.lathe('rotor',c,axis,[(.019,.072),(.019,R-.054),(.026,R-.054),(.027,R-.059),(.035,R-.059),(.036,R-.054),(.044,R-.054),(.044,.072)],68)
        self.cyl('trim',(-.075,0,0),(.06,0,0),.075,32)
        if self.fine:
            for i in range(28):
                a=i*pi/14
                for j in range(3):
                    b=a+.052*j
                    rad=R-.067-j*.017
                    self.cyl('trim',(.044,rad*cos(b),rad*sin(b)),(.045,rad*cos(b),rad*sin(b)),.0037,6)
                self.cyl('chrome',(.097,(R-.024)*cos(a),(R-.024)*sin(a)),(.106,(R-.024)*cos(a),(R-.024)*sin(a)),.0044,6)
                self.cyl('black',(.027,(R-.058)*cos(a),(R-.058)*sin(a)),(.035,(R-.058)*cos(a),(R-.058)*sin(a)),.005,6)
            self.cyl('trim',(.083,R-.028,.022),(.118,R-.051,.024),.005)
        self.lathe('rim',c,axis,[(.064,.044),(.065,.088),(.085,.077),(.093,.049),(.095,.001)],48)
        self.cyl('trim',(.094,0,0),(.099,0,0),.034,32)
        self.cyl('chrome',(.099,0,0),(.102,0,0),.027,32)
        for i in range(5):
            a=2*pi*i/5
            p=(.047*cos(a),.047*sin(a))
            self.cyl('trim',(.089,*p),(.095,*p),.012,10)
            self.cyl('chrome',(.091,*p),(.103,*p),.008,6)
        # Forged, twisted, Y spoke, basket weave, directional, aero cover, deep dish and rally.
        for key,count,thick,twist,split in [(6,6,.027,0,0),(10,10,.014,.19,0),(5,5,.013,0,.114),(12,12,.007,.08,.286),(7,7,.026,-.304,0),(9,9,.018,.069,0),(4,4,.037,0,0),(8,8,.019,0,.063)]:
            self.select('Spokes '+str(key))
            if key==9:
                self.lathe('rim',c,axis,[(.076,.054),(.099,.068),(.112,R-.082),(.111,R-.059),(.102,R-.054),(.08,R-.059),(.076,.054)],80)
                for j in [0,1]:self.lathe('chrome',c,axis,[(.11,R-.079+j*.014),(.114,R-.076+j*.014)],80)
            if key==4:self.lathe('chrome',c,axis,[(.086,R-.029),(.084,R-.044),(.077,R-.052)],80)
            for i in range(count):
                a=2*pi*i/count+(pi/4 if key==4 else 0)
                for extra in ([-split,split] if split else [0]):
                    rows=[]
                    for t in seq(self.q(11,4)):
                        rad=lerp(.059,R-.021,t)
                        b=a+extra*(t if key==12 else smooth((t-.175)/.81))+twist*(t**1.23)
                        x=.074+(.007 if key==4 else .025 if key==12 else .036)*sin(t*2.08)
                        if key==12 and extra>0:x+=.005
                        wd=thick*(1-(.25 if key!=7 else -.12)*sin(t*pi))
                        if key==7:wd*=.61+.81*t
                        if key==9:wd*=.76+t*.79
                        edge=min(.006,wd*.41)
                        rows.append([(x+dx,rad*cos(b)-dy*sin(b),rad*sin(b)+dy*cos(b))for dx,dy in [(-.014,-wd),(.002,-wd),(.008,-wd+edge),(.008,wd-edge),(.002,wd),(-.014,wd),(-.014,-wd)]])
                    self.surface('rim',rows,True)
                    if key in (7,4,6) and not self.low:
                        self.path('trim',[vec(row[2]).lerp(vec(row[3]),.217) for row in rows[2:-1]],.0028)
        self.select('Brake')
        y=-(R-.088)
        self.box('caliper',(.028,y,.008),(.063,.064,.138),.017,(.095,0,0))
        if not self.low:
            for i in [-1,0,1]:
                self.box('caliper',(.056,y-.003*i,.041*i),(.019,.049,.037),.008)
                self.cyl('steel',(.064,y-.014,.042*i),(.068,y-.014,.042*i),.005,8)
            self.path('chrome',[(.062,y+.023,z) for z in [-.04,.04]],.0034)
            self.cyl('black',(-.085,0,0),(-.18,0,0),.041,24)
            for s in [-1,1]:
                self.cyl('steel',(-.112,0,-.069),(-.29,s*.107,-.11),.016)
            self.select('Coilover')
            self.cyl('steel',(-.134,0,-.035),(-.165,0,.204),.028)
            self.cyl('chrome',(-.147,0,.101),(-.185,0,.366),.014)
            for z in [.116,.307]:
                self.cyl('rim',(-.147-.139*z,0,z),(-.147-.139*z,0,z+.012),.06,32)
            if self.fine:
                self.path('caliper',[(-.164-.027*t+.047*cos(11*pi*t),.047*sin(11*pi*t),.125+.181*t)for t in seq(114)],.007,7)
