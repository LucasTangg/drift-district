"""Alternative fitted bumpers, sills, overfenders and stamped extractors."""
from mesh import *

def build_aero(m):
    w,ar,ax,r=m.w,m.arch,m.ax,m.r
    n=m.q(48,14)
    for sign in [-1,1]:
        m.select('Kit rear 2')
        def spat(u,v):
            # A wrapped carbon spat with a chamfer on the leading edge.
            y=lerp(m.b,-ax-ar-.01,u)
            p=vec(m.hull(y,m.floor-.016+v*(.155-.081*u),sign,.025*(1-u*.77)))
            p.z=m.floor-.016+v*(.155-.081*u)
            p.x+=sign*(.025-.046*v)
            return p
        m.patch('carbon',m.q(17),5,spat,sign>0)
        m.patch('carbon',m.q(17),3,lambda t,v:spat(t,0)-vec((sign*.123*v,0,0)))
        m.patch('carbon',m.q(19),4,lambda t,v:spat(0,v).lerp(vec(m.endPt(-1,sign*.737,spat(0,v).z,.03)),t))
        m.path('trim',[spat(t,.98)for t in seq(m.q(24))],.008)
        m.path('carbon',[spat(t,.02)for t in seq(m.q(22))],.012)
    for key,attack in [(3,False),(4,True)]:
        for s in [1,-1]:
            m.select('Kit '+('front ' if s>0 else 'rear ')+str(key))
            lip=m.floor-(.034 if attack else .018)
            high=.393 if s>0 else .335
            def part(t,v,d=0):
                # Return the outer ends into the original wheel arches.
                z=lerp(lip,high,v)
                if s<0:z+=.062*abs(t)**3-.067*fall(t/.59)*v
                if attack:z+=.036*abs(t)**3*(1-v)
                k=.014+.052*(1-v)+(.018 if attack else .011)*sin(2*pi*v)
                k+=.029*fall((abs(t)-.702)/.249)
                if s<0:k=.016+.068*(1-v)-.013*fall((abs(t)-.619)/.163)*(1-v)
                p=vec(m.endPt(s,t,z,d+k))
                if s<0:
                    a=vec(m.endPt(s,t,.264,0))
                    p.y=a.y-d-k+.021*(1-v)**1.8
                    p.x=a.x*(1+.016*sin(pi*v))
                p.x+=t**5*(.04 if attack else .032)
                return p
            m.patch('paint',n,m.q(13,6),lambda t,v:part(2*t-1,v),s>0)
            m.patch('paint',n,3,lambda t,v:part(2*t-1,1,-.073*v))
            m.patch('carbon',n,4,lambda t,v:part(2*t-1,0,lerp(-.135,.045,v)))
            m.path('carbon',[part(2*t-1,0,.041)for t in seq(n)],.012 if attack else .008)
            for sign in [-1,1]:
                def side(t,v):
                    p=part(sign,v)
                    return p.lerp(vec(m.hull(s*(ax+ar),p.z,sign,.006)),t)+vec((.016*sign*sin(pi*t)*sin(pi*v),0,0))
                m.patch('paint',m.q(11),m.q(11),side,sign*s<0)
                m.path('carbon',[side(t,0)for t in seq(m.q(12))],.012)
                if attack:
                    for k in range(2):
                        m.patch('carbon',m.q(12),4,lambda u,v:side(u,.273+.153*k+.146*u)+vec((sign*.073*v*sin(pi*(.04+.92*u))**.6,0,.028*v)))
                else:
                    m.path('paint',[side(t,.342) for t in seq(m.q(14))],.011)
            def duct(a,b,lo,hi,shape,core=False):
                def mouth(u,v,d=0):
                    edge=.032*(1-abs(sin(pi*v))**.379)
                    t=lerp(a+edge+shape*(1-v),b-edge-shape*(1-v),u)
                    return part(t,lerp(lo,hi,v),.013+d)
                m.patch('black',m.q(32 if core else 12,6),m.q(12,5),mouth,s>0)
                for j in [0,1]:
                    m.path('trim',[mouth(t,j,.005)for t in seq(m.q(28))],.009)
                    m.path('trim',[mouth(j,t,.005)for t in seq(m.q(14))],.009)
                    m.patch('paint',m.q(14),4,lambda t,v:mouth(j,t,.024*v)-vec((.008*(2*j-1)*(1-v),0,0)))
                rows=9 if core else 3
                if not m.low:
                    for j in range(rows):
                        m.path('steel' if core else 'grille',[mouth(t,(j+.5)/rows,.007)for t in seq(m.q(21,5))],.0031 if core else .007)
                    if m.fine and core:
                        for j in range(21):
                            m.path('trim',[mouth((j+.5)/21,t,.01)for t in seq(6)],.003)
                return mouth
            if s>0:
                a=.619 if attack else .504
                duct(-a,a,.082,.953,.126 if attack else -.041,True)
                for side in [-1,1]:
                    x1,x2=(a+.073,.934) if side>0 else (-.934,-a-.073)
                    inlet=duct(x1,x2,.164,.858,.009 if attack else .043)
                    m.path('head' if attack else 'white',[inlet(t,.834,.019) for t in seq(m.q(16))],.005)
                    if attack:
                        for j in range(2):m.path('carbon',[inlet(.359+j*.272,v,.018) for v in seq(7)],.012)
            else:
                for side in [-1,1]:
                    x1,x2=(.703,.961) if side>0 else (-.961,-.703)
                    duct(x1,x2,.41,.892,.039)
                if attack:
                    for j in [-3,-2,-1,1,2,3]:
                        m.box('carbon',part(j*.126,.034,-.023),(.011,.243,.086),.005,(-.159,0,0))
                else:
                    m.path('trim',[part(t*.96-.48,.396,.011) for t in seq(n)],.013)

    for sign in [-1,1]:
        for variant in [2,3]:
            wide=variant==2
            m.select('Sill '+str(variant))
            def skirt(t,v):
                y=(ax-ar)*(t*2-1)
                k=(.077 if wide else .044)+.014*cos(t*2*pi)
                z=m.floor-.036+v*(.125+.091*abs(t*2-1)**4)
                return vec((sign*(w+k-.101*v**1.41-.018*abs(t*2-1)**2),y,z))
            m.patch('paint',n,7,skirt,sign<0)
            m.patch('paint',n,3,lambda t,v:skirt(t,1)-vec((sign*.076*v,0,.039*v)))
            m.patch('carbon',n,3,lambda u,v:skirt(u,0)-vec((sign*.191*v,0,.008)))
            m.path('carbon',[skirt(t,0)for t in seq(n)],.013)
            for j in [0,1]:
                m.patch('paint',5,6,lambda t,v:skirt(j,v)-vec((sign*.113*t,0,0)))
                if wide:
                    m.patch('carbon',m.q(14),4,lambda t,v:skirt(j+(.187*t)*(1-2*j),v*.65*(1-t))+vec((sign*.018,0,.001)))
                    m.patch('carbon',m.q(15),4,lambda t,v:skirt(j+(.187*t)*(1-2*j),.65*(1-t))+vec((sign*.018*v,0,.002)))
            m.select('Arches '+str(variant))
            for yc in [ax,-ax]:
                def flare(t,v):
                    a=t*pi
                    ext=(.117 if wide else .131)+.073*abs(cos(a))**3
                    length=ar+ext*v
                    y=yc-length*cos(a)
                    z=r+(ar+(.069 if wide else .076)*v)*sin(a)
                    z=min(z,m.height(y)-.008)
                    reach=(.088 if wide else .063)*(1-smooth(v))+.002
                    return vec(m.hull(y,z,sign,reach))
                m.patch('paint',n,7,flare,sign<0)
                m.patch('trim',n,3,lambda t,v:flare(t,0)-vec((sign*.094*v,0,.002*v)))
                m.path('paint',[flare(t,0)for t in seq(n)],.009)
                for j in [0,1]:
                    m.patch('paint',8,4,lambda t,v:flare(j,t)-vec((0,0,(r-m.floor)*v)))
                    m.patch('trim',3,3,lambda t,v:flare(j,0)-vec((.089*t*sign,0,(r-m.floor)*v)))
                if wide:
                    m.path('seal',[flare(t,.93)for t in seq(n)],.0038)
                    if not m.low:
                        for j in range(10):
                            p=flare(.026+j*.105,.752)
                            m.cyl('steel',p,p+vec((.007*sign,0,0)),.0072,10)
                    for j in range(3):
                        m.path('trim',[flare(.147+.026*j,.181+t*.39)+vec((sign*.003,0,0))for t in seq(9)],.005)
        m.select('Hood extractors')
        for j in range(5):
            def top(t,v):
                y=m.ax-.248+j*.081+.072*v
                p=vec(m.deckPt(y,sign*(.188+.305*t)))
                return p+vec((0,0,.009))
            m.patch('black',m.q(11),4,top)
            m.patch('carbon',m.q(11),3,lambda t,v:top(t,.16+.84*v)+vec((0,0,.002+.021*(1-v))))
            m.path('paint',[top(t,1)for t in seq(m.q(11))],.006)
        m.select('Gills')
        for j in range(3):
            def slat(t,v):
                y=ax-ar-.027-.085*t
                return vec(m.hull(y,.445+j*.044+.025*v+.024*t,sign,.009))
            m.patch('trim',9,3,slat)
            m.path('carbon',[slat(t,1)for t in seq(10)],.006)
