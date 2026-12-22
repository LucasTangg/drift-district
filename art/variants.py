"""Original lamp, grille, trim, bonnet and tail geometry for each chassis."""
from details import *

class StreetCar(DetailedCar):
    def panel(self,sign,a,b,lo,hi,mat,depth=.022,r=.023,taper=0,slope=0,arch=0,deflect=0):
        # Bevelled patch following a bumper, possibly tapered or upswept.
        def sample(u,v,d=0):
            w=(r*(1-abs(sin(pi*v))**.3)+taper*(1-v))*(1 if b>a else -1)
            t=lerp(a+w,b-w,u)
            x,y,z=self.endPt(sign,t,lerp(lo,hi,v)+slope*u+arch*sin(pi*u),depth+d+.005*sin(pi*v))
            return vec((x,y-sign*deflect*u**4,z))
        self.surface(mat,[[sample(u,v) for u in seq(self.q(22,6))] for v in [0,.07,.27,.5,.73,.93,1]],(a<b)==(sign>0))
        return sample
    def outline(self,sample,mat='trim',r=.007):
        for k in [0,1]:
            self.path(mat,[sample(u,k) for u in seq(self.q(28))],r)
            self.path(mat,[sample(k,u) for u in seq(self.q(12))],r)
    def lamp(self,center,axis,r,lit=True,halo=False):
        p=vec(center);n=vec(axis).normalized()
        self.lathe('trim',p,n,[(-.019,r*1.09),(.007,r*1.1),(.008,r*.93),(.003,r*.89)],36)
        self.lathe('chrome',p,n,[(-.017,r),(.006,r*.981),(.011,r*.869),(.004,r*.737),(.018,r*.63)],40)
        self.cyl('steel',p+n*.008,p+n*.016,r*.759,32)
        self.cyl('head' if lit else 'lens',p+n*.012,p+n*.021,r*.58,32)
        if halo:self.lathe('head',p,n,[(.017,r*.84),(.019,r*.906)],44)
        self.lathe('lens',p,n,[(.007,r),(.024,r*.635),(.028,.001)],40)
    def mouth(self,span,hi):
        mid=(hi+.158)*.5;rad=(hi-.158)*.5
        if self.id=='na':mid+=.016
        n=1.091 if self.id in ('na','fd') else .551
        def p(t,r,d):
            def oval(a):return math.copysign(abs(a)**n,a)
            x=span*oval(cos(t*2*pi))*r
            return self.endPt(1,x,mid+rad*oval(sin(t*2*pi))*r+.021*(x/span)**2,d)
        self.patch('black',self.q(64),6,lambda u,v:p(u,v,.013))
        for sc,mat,r in [(1,'paint',.018),(.951,'trim',.012)]:
            self.path(mat,[p(t,sc,.019) for t in seq(self.q(60))],r)
        if self.low:return
        for k in range(8):
            off=k/4-.885;length=(1-abs(off)**(2/n))**(n/2)
            self.path('steel',[self.endPt(1,span*(t*2-1)*length*.971,mid+rad*off+.021*(t*2-1)**2,.016) for t in seq(self.q(26))],.0029)
    def opening(self,s,a,b,lo,hi,count=4,outer='trim',vert=False,**kwargs):
        g=self.panel(s,a,b,lo,hi,'black',**kwargs)
        self.outline(g,outer,.009)
        for j in range(count):
            u=(j+1)/(count+1)
            self.path('steel',[g(u,t,.003) if vert else g(t,u,.003) for t in seq(self.q(13))],.0041)
        return g
    def stripe(self,z0,z1,mat='trim'):
        for s in [-1,1]:
            self.select('Front bumper' if s>0 else 'Rear bumper')
            self.panel(s,-1,1,z0,z1,mat,.009,r=0)
            self.select('Shell')
            for a,b in [(self.b,-self.ax-self.arch),(-self.ax+self.arch,self.door2),(self.door1,self.ax-self.arch),(self.ax+self.arch,self.f),(self.door2,self.door1)]:
                if a==self.door2:self.select('Door '+str(s))
                self.patch(mat,self.q(24),4,lambda t,v:self.hull(lerp(a,b,t),lerp(z0,z1,v),s,.006),s<0)
    def popups(self):
        # Hinge at the trailing edge. Shell lies flush when stowed.
        mx=self.id=='na';rx=self.id=='fd'
        h=self.hood
        width=.283 if mx else .319 if rx else .344
        for s in [-1,1]:
            mid=s*self.w*(.613 if mx else .623)
            front=self.f-(.151 if mx else .129);length=.351 if mx else .384
            rear=front-length
            def top(t,v):
                y=lerp(rear,front,v)
                x=mid+(t-.5)*width
                return vec(self.deckPt(y,x/self.hull(y,self.height(y))[0]))+vec((0,0,.009))
            pivot=top(.5,0)
            self.select('Pod '+str(s),pivot)
            self.patch('paint',self.q(20),self.q(17),top)
            for k in [0,1]:
                self.path('seal',[top(t,k)for t in seq(self.q(17))],.004)
                self.path('seal',[top(k,t)for t in seq(self.q(17))],.005)
                self.patch('trim',self.q(15),4,lambda u,v:top(k,u)-vec((0,-u*v*.033,u*v*.179)),k==1)
            def face(u,v):return top(u,1)+vec((0,.033*(1-v),-.187*(1-v)))
            self.patch('trim',self.q(20),6,face,True)
            if mx or rx:
                for u in ([.5] if mx else [.273,.726]):
                    self.lamp(face(u,.532),(.03*s,1,-.236),.079 if mx else .0606)
            else:
                def flat(u,v):return face(.107+.786*u,.126+.777*v)+vec((0,.004,0))
                self.patch('chrome',self.q(17),4,flat)
                self.patch('head',12,3,lambda u,v:flat(.066+u*.864,.1+.8*v)+vec((0,.003,0)))
                self.outline(flat,'steel',.007)
                if not self.low:
                    for j in range(11):self.path('lens',[flat(j/11+.046,k)+vec((0,.006,0)) for k in [0,1]],.0024)
            self.select('Headlight')
            a=.514 if mx else .542
            if mx or rx:
                self.panel(1,s*a,s*.927,h-.114,h-.059,'trim',.018,r=.12,slope=.037)
                self.panel(1,s*(a+.022),s*.904,h-.107,h-.069,'white',.027,r=.095,slope=.037)
                self.panel(1,s*.789,s*.909,h-.075,h-.026,'amber',.029,r=.041)
            else:
                self.panel(1,s*.5,s*.967,h-.164,h-.066,'trim',.018)
                self.panel(1,s*.536,s*.81,h-.152,h-.086,'white',.023)
                self.panel(1,s*.818,s*.957,h-.151,h-.081,'amber',.025)
        if self.id in ('ae86','180sx','fc'):
            self.opening(1,-.552,.552,h-.146,h-.033,2)
        if self.id=='ae86':
            self.stripe(.34,.492,'trim');self.stripe(.184,.339,'black')
            for side in [-1,1]:
                self.select('Front bumper')
                self.panel(1,side*.515,side*.889,.267,.318,'amber',.024)
                self.select('Rear bumper')
                self.panel(-1,side*.536,side*.868,.263,.306,'red',.028)
    def bmw(self):
        e46=self.id=='e46';h=self.hood
        span=.382 if e46 else .297
        for s in [-1,1]:
            self.opening(1,s*.023,s*span,h-.166,h-.016,9,'chrome',True,r=.037,taper=.017,arch=.006)
            def outline(u,v):
                a=.022*sin(pi*u*2)**2 if e46 else .004
                return self.endPt(1,s*lerp(span+.037,.977,u),h-.173+v*.145+(1-v)*a+.013*u,.024)
            self.patch('trim',self.q(32),5,outline)
            for j,t in enumerate([.163,.511]):
                self.lamp(outline(t,.521),(s*(.043+.187*j),1,.032),.061,True,e46)
            self.panel(1,s*(span+.036),s*.821,h-.167,h-.034,'lens',.065,r=.011,slope=.012)
            self.panel(1,s*.828,s*.983,h-.165,h-.037,'white' if e46 else 'amber',.041,slope=.027)
            if e46:
                self.select('Front fender '+str(s))
                self.patch('trim',10,5,lambda t,v:self.hull(self.ax-.659+.235*t,.571+.08*v+.04*t,s,.009))
                for j in range(3):self.path('chrome',[self.hull(self.ax-.659+.233*t,.584+j*.023+.04*t,s,.016) for t in seq(8)],.004)
                self.select('Headlight')
        if not e46:self.stripe(.429,.492)
    def mustang(self):
        h=self.hood
        self.opening(1,-.594,.594,h-.279,h-.043,7,'trim',False,r=.047,taper=.061)
        for s in [-1,1]:
            self.panel(1,s*.576,s*.97,h-.286,h-.038,'trim',.024,r=.027,taper=.014)
            self.lamp(self.endPt(1,s*.748,h-.161,.047),(s*.219,1,.119),.106)
            self.lamp(self.endPt(1,s*.397,h-.173,.045),(s*.061,1,.031),.082,False)
            self.panel(1,s*.692,s*.939,h-.367,h-.311,'amber',.017,slope=.012)
            self.select('Rear fender '+str(s))
            for j in range(3):
                self.patch('trim',5,3,lambda t,v:self.hull(-.818-.033*j+.013*t,.458+.146*v+.022*j,s,.007))
            self.select('Headlight')
    def headlights(self):
        if self.id.startswith('s1'):return super().headlights()
        self.select('Headlight')
        if self.style.get('popup'):return self.popups()
        if self.id in ('e36','e46'):return self.bmw()
        if self.id=='mustang':return self.mustang()
        if self.id in ('supra','350z','s2000'):return self.sportlights()
        h=self.hood;gtr=self.id in ('r32','r34');r34=self.id=='r34';jzx=self.id=='jzx100';sti=self.id=='sti'
        span={'r32':.309,'r34':.34,'evo9':.415,'jzx100':.325,'sti':.427}[self.id]
        if sti:
            self.opening(1,-.207,.207,h-.213,h-.009,4,'trim',False,taper=.052)
            for s in [-1,1]:self.opening(1,s*.239,s*.46,h-.162,h-.03,2,'trim',False,taper=.038)
        else:
            self.opening(1,-span,span,h-(.201 if not gtr else .147),h-.016,6 if jzx else 2,'chrome' if jzx else 'trim',False,r=.019,taper=.046 if not gtr else .008)
        for s in (-1,1):
            if r34:
                self.opening(1,s*.418,s*.626,.458,.515,0)
                self.panel(1,s*.78,s*.927,.393,.452,'white',.022)
            if self.id=='evo9':
                self.lamp(self.endPt(1,s*.822,.293,.011),(s*.44,1,0),.054,False)
            drop=.182 if not sti else .216
            def pt(u,v,d=0):
                t=lerp(span+.013,.99,u)
                low=h-drop+(.047 if not gtr else .022)*u**2
                upper=h-.027+.021*u+.016*sin(pi*u)
                if sti or self.id=='evo9':low+=.052*(1-u)**2
                return vec(self.endPt(1,s*t,lerp(low,upper,v),.018+d+.012*sin(pi*v)))
            self.patch('trim',self.q(35),6,pt,s>0)
            self.outline(pt,'trim')
            spots=[.218,.579] if gtr else [.21,.579] if sti else [.174,.498,.77]
            for j,u in enumerate(spots):
                rad=(.059+.009*j if gtr else .066 if sti else .044+.014*(j==1))
                self.lamp(pt(u,.485,.009),(s*(.03+.24*j),1,.147),rad,True)
            self.patch('lens',self.q(26),6,lambda u,v:pt(u,v,.041*sin(u*pi)**.3),s>0)
            self.patch('white' if r34 else 'amber',12,4,lambda u,v:pt(.759+.231*u,.105+.796*v,.043))
            self.patch('lens',self.q(16),5,lambda u,v:self.hull(self.f-u*(.253 if not gtr else .13),h-.158+.148*v+.015*u,s,.008),s<0)
            if r34:self.path('steel',[pt(t,.239,.047) for t in seq(27)],.004)


    def sportlights(self):
        zed=self.id=='350z';supra=self.id=='supra';h=self.hood
        for s in [-1,1]:
            # A curved reflector basin, stepped projectors and a continuous wrap-around lens.
            span=.601 if zed else .343 if supra else .413
            def face(u,v,d=0):
                x=lerp(span,.991,u)
                center=h-(.105 if zed else .047)+(.068 if zed else .019)*u
                half=(.029+.063*sin(pi*(u*.874))**.609) if zed else (.005+.073*sin(pi*u)**.473) if supra else .018+.059*sin(pi*(u*.923))**.531
                z=center+half*(2*v-1)
                p=vec(self.endPt(1,x*s,min(z,h+.002),.019+.014*sin(pi*v)+d))
                if z>h:p+=vec((0,-.536*(z-h),z-h))
                return p
            self.patch('trim',self.q(42,14),9,face,s>0)
            self.outline(face,'seal',.007)
            for j,u in enumerate([.467,.762] if zed else [.242,.487,.742]):
                pos=face(u,.466,.012)
                axis=(s*(.098+.164*j),1,.354 if supra else .215)
                radius=(.044 if j==0 else .053) if zed else [.047,.056,.046][j] if supra else [.041,.049,.038][j]
                self.lamp(pos,axis,radius,lit=j<2,halo=j==1 and zed)
            self.patch('lens',self.q(32),8,lambda u,v:face(u,v,.006+.049*(sin(pi*v)*sin(pi*u))**.526),s>0)
            self.path('chrome',[face(t,.068,.009) for t in seq(self.q(33))],.0045)
            if supra:
                self.patch('amber',12,4,lambda u,v:face(.881+.079*u,.325+.29*v,.009))
                self.path('paint',[face(t,.996,.001) for t in seq(self.q(26))],.007)
                self.patch('amber',12,4,lambda u,v:self.hull(self.f-.193+.127*u,h-.084+.029*v,s,.011))
                continue
            length=.611 if zed else .367
            def flank(u,v,d):
                y=self.f-length*u
                k=self.height(y)
                lo=k-(.107+.124*sin(u*pi)*(1 if zed else .397))*(1-u**1.47)
                return vec(self.hull(y,lerp(lo,k-.008,v),s,d))
            self.patch('trim',self.q(28),6,lambda u,v:flank(u,v,.006))
            self.patch('lens',self.q(28),6,lambda u,v:flank(u,v,.017))
            self.path('chrome',[flank(u,.108,.018) for u in seq(22)],.005)
            self.path('head',[flank(u*.59+.069,.368,.019) for u in seq(18)],.006)
            self.patch('amber',14,4,lambda u,v:flank(.269+u*(.49 if zed else .25),.142+.183*v,.021))
            self.surface('trim',[[face(.989,t) for t in seq(12)],[flank(0,t,.006) for t in seq(12)]])
            self.surface('lens',[[face(.975,t)+vec((0,.013,0)) for t in seq(12)],[flank(.027,t,.019) for t in seq(12)]])
            def crown(u,v,d=0):
                y=self.f-u*length
                a=span+.02
                return vec(self.deckPt(y,s*lerp(lerp(a,.99,u**.851),.995,v)))+vec((0,0,d))
            self.patch('trim',self.q(30),5,lambda u,v:crown(u,v,.005))
            self.patch('lens',self.q(30),6,lambda u,v:crown(u,v,.016*sin(pi*v)+.009))
            self.path('chrome',[crown(u,.032,.009)for u in seq(self.q(26))],.004)
            self.path('white',[crown(u,.691,.014) for u in seq(self.q(18))],.003)
            if zed:
                self.select('Door '+str(s))
                x,y,z=self.hull(self.door2+.121,self.belt-.161,s,.018)
                self.box('alloy',(x,y,z),(.025,.055,.185),.011,(-.116,0,0))
                self.select('Headlight')

    def tailCell(self,t,z,r,mat='tail',oval=1,ring=True,depth=.031):
        # Individual curved reflector, lens and rim follow the full rear profile.
        def lens(rad,a,d):
            x=t+cos(a*2*pi)*rad*r*oval/(self.w-self.taper-.025)
            return self.endPt(-1,x,z+r*rad*sin(a*2*pi),depth+d)
        for material,p in [('trim',[(1.125,-.021),(1.124,.002),(1.04,.008)]),('steel',[(1.04,.008),(.988,.01)]),
         (mat,[(1,.011),(.883,.019),(.739,.021),(.68,.017)]),('led' if mat=='tail' and ring else mat,[(.687,.018),(.578,.024),(.494,.024)]),
         (mat,[(.504,.023),(.283,.028),(.001,.028)])]:
            self.surface(material,[[lens(rad,a,d)for a in seq(self.q(40,13))] for rad,d in p])
        if not self.low:
            for size in (.785,.392):
                self.path('red' if mat=='tail' else 'lens',[lens(size,t,.025 if size<.7 else .021) for t in seq(self.q(36,11))],.0018)
    def taillights(self):
        if self.id in ('s13','s14','s15'):return super().taillights()
        self.select('Taillight')
        h=self.tail
        mx=self.id=='na';rx=self.id in ('fc','fd');r34=self.id=='r34';sky=self.id in ('r32','r34')
        if self.id in ('180sx','ae86','fc','fd'):
            self.panel(-1,-.997,.997,h-.245,h-.024,'trim',.017,r=.04,arch=.007)
            if self.id=='180sx':
                self.panel(-1,-.371,.371,h-.179,h-.071,'tail',.023,r=.021)
                self.panel(-1,-.154,.154,h-.209,h-.173,'white',.029,r=.006)
        if self.id=='mustang':
            self.tailCell(0,h-.159,.111,'chrome',1,False,.039)
            self.tailCell(0,h-.159,.081,'trim',1,False,.065)
        for s in [-1,1]:
            if sky or rx or self.id=='180sx':
                if self.id in ('fd','180sx'):
                    self.panel(-1,s*.293,s*.99,h-.213,h-.071,'tail',.023,r=.021,slope=.015)
                if sky:
                    self.panel(-1,s*.288,s*.958,h-.295,h-.037,'paint',.009,r=.085)
                    self.panel(-1,s*.413,s*.844,h-.339,h-.296,'white',.018,r=.009)
                sizes=[(.447,.076),(.738,.105)] if r34 else [(.493,.086),(.759,.086)] if sky else [(.447,.065),(.668,.065)] if self.id!='180sx' else [(.481,.08),(.731,.08)]
                for u,r in sizes:self.tailCell(s*u,h-(.164 if sky else .134),r,depth=.034 if sky else .028)
                if not sky and self.id!='180sx':
                    self.panel(-1,s*.798,s*.952,h-.186,h-.102,'amber',.039,r=.031,slope=.018)
                    self.panel(-1,s*.247,s*.351,h-.169,h-.119,'white',.031,r=.018)
            elif self.id=='mustang':
                self.panel(-1,s*.377,s*.947,h-.299,h-.041,'trim',.018,r=.032)
                for i in range(3):
                    u=.389+i*.183
                    g=self.panel(-1,s*u,s*(u+.167),h-.283,h-.058,'tail',.036,r=.019,taper=.007,slope=.003)
                    self.outline(g,'trim')
                    for n in range(1,8):
                        self.path('led',[g(t,n/8,.004)for t in seq(self.q(12))],.003)
                    if i==1:self.panel(-1,s*(u+.021),s*(u+.139),h-.268,h-.211,'white',.052,r=.015)
            elif self.id=='supra':
                self.panel(-1,s*.186,s*.993,h-.218,h-.047,'trim',.019,r=.107,slope=.014)
                for j,mat in enumerate(['white','tail','tail','amber']):
                    self.tailCell(s*(.321+.179*j),h-.134+j*.004,.051 if j in (0,3) else .059,mat,1.038,True,.031)
            elif mx or self.id=='s2000':
                self.panel(-1,s*.362,s*.948,h-.215,h-.058,'trim' if mx else 'tail',.02,r=.139,slope=.031)
                self.tailCell(s*.528,h-.126,.061 if mx else .066,'tail',1.431 if mx else 1,True,.032)
                self.tailCell(s*.787,h-.113,.064,'amber' if mx else 'tail',1.14,True,.032)
                if mx:self.tailCell(s*.662,h-.151,.029,'white',1,False,.044)
                else:self.panel(-1,s*.62,s*.755,h-.245,h-.206,'white',.026)
            elif self.id=='350z':
                def blade(u,v):
                    t=.528+.459*u
                    bottom=h-.244+.094*u
                    return self.endPt(-1,s*t,lerp(bottom,h-.221+.206*u,v),.023)
                self.patch('tail',self.q(24),5,blade)
                self.outline(blade,'trim')
                self.path('led',[vec(blade(u,.629))+vec((0,-.005,0))for u in seq(23)],.018)
                self.panel(-1,s*.638,s*.963,.327,.383,'white',.024,slope=.02)
                def corner(u,v,d=0):
                    return self.hull(self.b+.512*u,h-.148+.177*u+.131*(1-u)*v,s,.009+d)
                self.patch('tail',self.q(24),6,corner)
                self.path('led',[corner(t,.591,.004) for t in seq(self.q(26))],.009)
                self.path('seal',[corner(t,.033,.003) for t in seq(self.q(26))],.004)
                if self.fine:
                    for j in range(13):
                        self.path('red',[vec(blade(.193+j*.059,t))+vec((0,-.007,0)) for t in [.14,.54]],.003)
            elif self.id in ('evo9','sti'):
                sti=self.id=='sti'
                self.panel(-1,s*.409,s*.99,h-.304,h-.039,'white' if sti else 'trim',.019,r=.053,taper=.064,slope=.028)
                if sti:
                    self.panel(-1,s*.458,s*.971,h-.295,h-.187,'tail',.035,r=.039)
                    self.tailCell(s*.692,h-.123,.078,'tail',1,True,.039)
                    self.tailCell(s*.692,h-.123,.043,'white',1,False,.063)
                else:
                    self.tailCell(s*.773,h-.159,.088,'tail',1,True,.038)
                    self.tailCell(s*.533,h-.114,.047,'tail',1,True,.037)
                    self.panel(-1,s*.54,s*.678,h-.251,h-.218,'white',.045)
            else:
                chaser=self.id=='jzx100';trueno=self.id=='ae86'
                start=.261 if chaser else .302 if trueno else .396
                lo=h-.234 if trueno else h-.25
                self.panel(-1,s*start,s*.983,lo,h-.04,'trim',.02,r=.023,slope=.016)
                self.panel(-1,s*(start+.014),s*.97,lo+.012,h-.055,'tail',.03,r=.018,slope=.016)
                self.panel(-1,s*(start+.029),s*.719,lo+.079,lo+.133,'white',.042,r=.006,slope=.007)
                self.panel(-1,s*.746,s*.951,lo+.084,lo+.146,'amber' if self.id!='e46' else 'white',.044,r=.008,slope=.008)
                if not self.low:
                    for j in range(5):
                        z=lo+.021+.011*j
                        self.path('led',[self.endPt(-1,s*lerp(start+.041,.95,t),z+.013*t,.048)for t in seq(20)],.0027)
            if not mx and self.id not in ('350z','mustang','supra','r32','r34'):
                length=.247 if self.sedan else .151
                def side(u,v,d):return self.hull(self.b+length*u,h-.205+.162*v+.032*u,s,d)
                self.patch('tail',self.q(16),5,lambda u,v:side(u,v,.008))
                self.path('led',[side(t,.677,.011)for t in seq(14)],.009)
                if self.sedan:self.patch('white',12,4,lambda u,v:side(u,.441+.164*v,.011))
    def finish(self):
        w=self.w
        if self.id in ('sti','fc'):
            self.select('Hood')
            length=.457 if self.id=='sti' else .353
            mid=0 if self.id=='sti' else -.232
            span=.289 if self.id=='sti' else .173
            def top(x,v):
                p=vec(self.deckPt(self.ax+(v-.777)*length,(mid+span*(2*x-1))/w))
                p.z+=.011+(.106 if self.id=='sti' else .071)*v**.74
                return p
            self.patch('paint',self.q(21),self.q(23),top)
            for i in (0,1):
                self.patch('paint',self.q(16),4,lambda u,v:top(i,u)-vec((0,0,(.122*u+.009)*v)))
            self.patch('trim',self.q(18),4,lambda u,v:top(u,1)-vec((0,.006,v*.104)))
            for i in range(4):self.path('paint',[top(.18+i*.211,1)-vec((0,0,v*.105))for v in [0,1]],.005)
        if self.id in ('evo9','r34'):
            self.select('Hood')
            for s in (-1,1):
                for j in range(4):
                    def vent(u,v):
                        p=vec(self.deckPt(self.ax-.19+j*.092+.069*v,s*(.152+u*.258)))
                        return p+vec((0,0,.011+.012*v))
                    self.patch('trim',self.q(14),3,vent)
                    self.path('paint',[vent(t,0) for t in seq(self.q(16))],.009)
        if self.id in ('supra','fd','s2000'):
            for s in (-1,1):
                if self.id=='s2000':
                    self.select('Front fender '+str(s))
                    for j in range(4):
                        self.path('alloy',[self.hull(self.door1+.089+.021*j+.011*t,.512+.017*t,s,.009) for t in [0,1]],.004)
                    continue
                if self.id=='fd':
                    self.select('Front fender '+str(s))
                    def vent(u,v):
                        y=lerp(self.door1+.032+.126*(1-v)**1.48,self.door1+.085+.223*(1-v)**.756,u)
                        return self.hull(y,.216+.375*v+.029*sin(pi*u),s,.008+.004*sin(pi*u))
                else:
                    self.select('Rear fender '+str(s))
                    def vent(u,v):
                        y=lerp(-self.ax+self.arch+.026,self.door2-.018,u)
                        z=.229+.174*v+.043*(1-u)+.008*sin(pi*v)
                        return self.hull(y,z,s,.011+.004*sin(pi*u))
                self.patch('black',self.q(15),self.q(19),vent)
                self.path('paint',[vent(1,t)for t in seq(18)],.011)
                self.path('paint',[vent(t,1)for t in seq(16)],.012)
                self.path('trim',[vent(0,t)for t in seq(16)],.007)
                if self.id=='fd':
                    self.patch('paint',self.q(14),6,lambda t,v:vec(vent(t,.229+.082*v+.14*t))+vec((.015*s,0,0)))
                else:
                    self.path('steel',[vent(.085,t)for t in seq(13)],.004)
        if self.id=='ae86':
            for k in ['Skirts','Lip','Valance']:
                if (k,'paint') in self.parts:self.parts[(k,'trim')]=self.parts.pop((k,'paint'))
        # Reinforced rear apron, visible seams and amber side repeater.
        for s in [-1,1]:
            self.select('Front fender '+str(s))
            if self.id not in ('s13','ae86','350z'):
                self.patch('amber',10,4,lambda u,v:self.hull(self.ax-self.arch-.135+u*.083,.591+.023*v,s,.006))
            self.select('Rear bumper')
            self.path('seal',[self.hull(self.b+(.54*t),self.floor+.247,s,.006)for t in seq(self.q(21))],.004)
            self.select('Diffuser')
            self.patch('carbon',self.q(24),4,lambda u,v:self.endPt(-1,s*lerp(.02,.442,u),self.floor-.02+.062*v,.081-.049*v))
