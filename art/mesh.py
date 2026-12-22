"""Small surface authoring tools for Blender. Units are metres, +Y forward, Z up."""
import bpy, json, struct, gzip, math, os
from mathutils import Vector, Matrix
from math import sin, cos, pi, sqrt, atan2
from collections import defaultdict
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
def lerp(a,b,u): return a+(b-a)*u
def seq(n): return [i/n for i in range(n+1)]
def clamp(v,a=0,b=1): return max(a,min(b,v))
def smooth(t): return clamp(t)**2*(3-2*clamp(t))
def fall(t): return 1-smooth(abs(t))
def vec(p): return Vector(p)
def spline(points,x):
    # Shape-preserving cubic interpolation along the longitudinal axis
    if x<=points[0][0]:return points[0][1]
    if x>=points[-1][0]:return points[-1][1]
    def slope(i):
        a,b=points[i:i+2]
        return (b[1]-a[1])/(b[0]-a[0])
    def tan(i):
        if i==0 or i==len(points)-1:return slope(i if i==0 else i-1)
        a,b=slope(i-1),slope(i)
        return 0 if a*b<=0 else 2*a*b/(a+b)
    for i in range(len(points)-1):
        (x0,y0),(x1,y1)=points[i:i+2]
        if x<=x1:
            t=(x-x0)/(x1-x0)
            return lerp(y0,y1,smooth(t))+t*(1-t)*(x1-x0)*((1-t)*tan(i)-t*tan(i+1))

PALETTE={'paint':'f43b22','glass':'202e38','rubber':'121316','trim':'11141a','black':'07080b','steel':'575d64','chrome':'c9d4e0','alloy':'c1c6c8','caliper':'cf3224','head':'eaf5ff','tail':'ac0918','amber':'f07318','seat':'252630','leather':'303036','grille':'212327','plate':'eeeedd','rotor':'818387','mirror':'acb8c9','red':'e52319','dash':'1e2027','seal':'101014','led':'ff2635','rim':'c8cbd1','lens':'93b5d1','white':'f4f2ea','belt':'b30813','carbon':'212328','interior':'111419'}
class Sculpt:
    def __init__(self,lod):
        self.lod=lod
        self.fine=lod==0
        self.low=lod==2
        self.parts=defaultdict(lambda: [[],[]])
        self.pivots={}
        self.part='Shell'
        self.meta={}
    def select(self,part,pivot=None):
        self.part=part
        if pivot is not None:self.pivots[part]=pivot
    def q(self,n,limit=2):
        return max(limit,round(n*[1,.55,.24][self.lod]))
    def surface(self,mat,rows,flip=False):
        pts,faces=self.parts[(self.part,mat)]
        h=len(rows)
        w=len(rows[0])
        o=len(pts)
        for row in rows:
            assert len(row)==w
            pts.extend(row)
        for j in range(h-1):
            for i in range(w-1):
                k=o+j*w+i
                a=[k,k+1,k+1+w,k+w]
                faces.append(a[::-1] if flip else a)
    def patch(self,mat,u,v,fn,flip=False):
        self.surface(mat,[[fn(x,y) for x in seq(u)] for y in seq(v)],flip)
    def face(self,mat,coords):
        pts,faces=self.parts[(self.part,mat)]
        faces.append(list(range(len(pts),len(pts)+len(coords))))
        pts.extend(coords)
    def box(self,mat,c,d,r=0,rot=None):
        # Six faces, optional spherically rounded edges and corners
        o=vec(c);half=vec(d)*.5
        r=min(r,min(half)*.97)
        if self.low or (not self.fine and r<.004):r=0
        if rot is not None:
            from mathutils import Euler
            R=rot if type(rot)==Matrix else Euler(rot).to_matrix()
        for i in range(3):
            j=(i+1)%3;k=(j+1)%3
            for s in (-1,1):
                def axis(a):
                    if not r:return [-half[a],half[a]]
                    return [-half[a],-half[a]+r,half[a]-r,half[a]]
                rows=[]
                for b in axis(k):
                    row=[]
                    for a in axis(j):
                        p=Vector((0,0,0));p[i]=s*half[i];p[j]=a;p[k]=b
                        if r:
                            core=vec([clamp(p[t],-half[t]+r,half[t]-r) for t in range(3)])
                            p=core+(p-core).normalized()*r
                        row.append(o+(R@p if rot is not None else p))
                    rows.append(row)
                self.surface(mat,rows,s<0)
    def lathe(self,mat,c,axis,profile,n=32,a0=0,a1=2*pi):
        w=vec(axis).normalized()
        u=w.orthogonal().normalized();v=w.cross(u);o=vec(c)
        n=self.q(n,6)
        rows=[]
        for z,r in profile:
            rows.append([o+w*z+(u*cos(lerp(a0,a1,t))+v*sin(lerp(a0,a1,t)))*r for t in seq(n)])
        self.surface(mat,rows)
    def cyl(self,mat,a,b,r,n=16,r2=None,cap=True):
        span=vec(b)-vec(a);l=span.length
        if l<.0001:return
        r2=r if r2==None else r2
        self.lathe(mat,a,span,[(0,r),(l,r2)],n)
        if cap:
            for p,rad,s in [(a,r,-1),(b,r2,1)]:
                w=span.normalized()*s;u=w.orthogonal().normalized();v=w.cross(u)
                self.face(mat,[vec(p)+rad*(u*cos(t*2*pi)+v*sin(t*2*pi)) for t in seq(self.q(n,6))[:-1]])
    def path(self,mat,pts,r=.004,n=6):
        path=[vec(p) for p in pts]
        if len(path)<2:return
        rows=[];u=None
        for i,p in enumerate(path):
            w=(path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
            if u==None or abs(w.dot(u))>.98:u=w.orthogonal().normalized()
            u=(u-u.dot(w)*w).normalized();v=w.cross(u)
            rows.append([p+r*(u*cos(-t*2*pi)+v*sin(-t*2*pi)) for t in seq(self.q(n,4))])
        self.surface(mat,rows,True)
    def export(self,id,save=False):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.scene.unit_settings.system='METRIC'
        bpy.context.preferences.filepaths.save_version=0
        bpy.context.scene.world=bpy.data.worlds.new('Studio')
        bpy.context.scene.world.color=(.22,.22,.22)
        materials={};groups={};count=0;buf=bytearray()
        meta=dict(self.meta,parts=[])
        for (part,label),(pts,faces) in self.parts.items():
            if not faces:continue
            pivot=self.pivots.get(part,(0,0,0))
            pivot=Vector(pivot)
            m=bpy.data.meshes.new(part+' · '+label)
            m.from_pydata([Vector(p)-pivot for p in pts],[],faces)
            m.validate(verbose=False)
            m.update()
            m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
            obj=bpy.data.objects.new(m.name,m)
            if part not in groups:
                col=bpy.data.collections.new(part)
                groups[part]=col
                bpy.context.scene.collection.children.link(col)
            groups[part].objects.link(obj)
            obj.location=pivot
            if label not in materials:
                mat=materials[label]=bpy.data.materials.new(label)
                mat.use_nodes=True
                hexcol=PALETTE.get(label,'808080')
                color=tuple((c/255)**2.2 for c in bytes.fromhex(hexcol))+(1,)
                mat.diffuse_color=color
                bsdf=mat.node_tree.nodes['Principled BSDF']
                bsdf.inputs['Base Color'].default_value=color
                bsdf.inputs['Roughness'].default_value=.21 if label in ('paint','glass','rim','chrome','lens') else .47
                bsdf.inputs['Metallic'].default_value=.78 if label in ('paint','steel','rim','alloy','chrome') else .05
                if label in ('glass','lens'):
                    bsdf.inputs['Transmission Weight'].default_value=.72
                    bsdf.inputs['IOR'].default_value=1.47
                if label=='paint':bsdf.inputs['Coat Weight'].default_value=.65
            m.materials.append(materials[label])
            m.calc_loop_triangles()
            n=len(m.vertices)
            ni=len(m.loop_triangles)*3
            assert n<65536,(part,label,n)
            # Position quantization at 0.1 mm. Normals are signed normalized shorts.
            def convert(v):return [v.x,v.z,-v.y]
            def quant(v,k):return [int(round(x*k)) for x in convert(v)]
            meta['parts'].append([part,label,convert(pivot),n,ni,len(buf)])
            for v in m.vertices:buf.extend(struct.pack('<6h',*quant(v.co,10000),*quant(v.normal,32767)))
            for tri in m.loop_triangles:buf.extend(struct.pack('<3H',*tri.vertices))
            count+=ni//3
        if save:
            # Assemble the four running wheels while retaining an editable rim library.
            for name in ['Flare','Tow','Dual','Air box','Roll cage','Hood extractors','Gills']+[g for g in groups if (g.startswith('Spokes ') and g!='Spokes 6') or g.startswith(('Kit ','Arches ','Sill '))]+[g for g in groups if g.startswith('Engine ') and g!='Engine '+self.s['layout']]:
                if name in groups:
                    groups[name].hide_viewport=True
                    groups[name].hide_render=True
            for name in ['Wheel','Brake','Tire','Coilover']+[g for g in groups if g.startswith('Spokes ')]:
                if name not in groups:continue
                collection=groups[name]
                for ob in list(collection.objects):
                    for i in range(4):
                        sign=[-1,1][i%2]
                        wheel=ob if i==0 else ob.copy()
                        if i!=0:collection.objects.link(wheel)
                        x=self.s['frontTrack' if i<2 else 'rearTrack']/2
                        r=self.frontR if i<2 else self.rearR
                        wheel.location=(sign*x,self.ax*(1 if i<2 else -1),r)
                        width=float(self.s['frontTire' if i<2 else 'rearTire'].split('/')[0])
                        wheel.scale.x=sign*width/225
                        wheel.scale.y=wheel.scale.z=r/self.frontR
            bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art'/(id+'.blend')),compress=True)
        header=json.dumps(meta,separators=(',',':')).encode()
        header+=b' '*(-len(header)%4)
        out=ROOT/'public/cars'/f'{id}.{self.lod}.ddm'
        out.write_bytes(gzip.compress(struct.pack('<I',len(header))+header+buf,compresslevel=6,mtime=0))
        print(out.name,count,'triangles,',len(meta['parts']),'parts,',out.stat().st_size//1024,'KiB',flush=True)
