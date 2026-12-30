# The 911 Turbo S as it is in the Wrap: its paint, wheels, brakes and lamps set up anew on the model named in public/things/SOURCES.md, in a photo studio of its own:
# long soft boxes over and along it, so its lines are drawn by the light (Marcus, 30 Dec: "actual 911 Turbo S silver … really find the sharp, clean, best").
#   python car.py o=<out.png> f=<scene.gltf> yaw=-38 s=256 px=1700
import bpy,sys,math,json,os
from mathutils import Vector,Matrix
from bpy_extras.object_utils import world_to_camera_view as see
A=dict(a.split('=',1) for a in sys.argv[1:] if '=' in a); yaw=float(A.get('yaw',-38)); smp=int(A.get('s',64)); px=int(A.get('px',900)); out=A['o']; g=lambda k,d: float(A.get(k,d))
if A['f'].endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=A['f'])
else:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A['f'])
S=bpy.context.scene; bpy.context.view_layer.update(); O=bpy.data.objects
def mat(name,col,rough,metal=0,coat=0,glow=None,power=0,alpha=1,spec=.5):
    M=bpy.data.materials.get(name) or bpy.data.materials.new(name); M.use_nodes=True; t=M.node_tree; b=[x for x in t.nodes if x.type=='BSDF_PRINCIPLED'][0]
    for i in b.inputs:
        for l in list(i.links): t.links.remove(l)
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.015; b.inputs['Alpha'].default_value=alpha; b.inputs['Specular IOR Level'].default_value=spec
    b.inputs['Emission Strength'].default_value=power
    if glow: b.inputs['Emission Color'].default_value=(*glow,1)
    return M,t,b
def use(M,*nums):
    for n in nums:
        for s in O[f'Object_{n}'].material_slots: s.material=M
hide=lambda *n: [setattr(O[f'Object_{k}'],'hide_render',True) for k in n]
# the paint: fine metal flakes, each lying its own way, under a clear lacquer
M,t,b=mat('Material.024',(g('paint',.6),g('paint',.6)*1.012,g('paint',.6)*1.035),g('rough',.27),1,1); N=t.nodes; L=t.links
co=N.new('ShaderNodeTexCoord'); v=N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=900; L.new(co.outputs['Object'],v.inputs['Vector'])
nm=N.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=g('flake',.05); L.new(v.outputs['Color'],nm.inputs['Color']); L.new(nm.outputs[0],b.inputs['Normal'])
mat('Material.027',(.012,.012,.013),.12,0,1)       # black gloss: roof edge, sills, vents
mat('Material.006',(.012,.012,.013),.35)
mat('Material.009',(.014,.014,.015),.38)
mat('Material.004',(.01,.01,.01),.6)
mat('Material.018',(.012,.012,.012),.5)
mat('Material.028',(.008,.008,.009),.3)
mat('Material.026',(.004,.005,.006),.0,0,1,spec=.8) # its windows, dark as in the photo
mat('Material.012',(.32,.32,.33),.2,1)            # the four pipes, black chrome
mat('Material.025',(.86,.87,.88),.3,1)             # the wheels: cut faces …
use(mat('dark wheel',(.03,.03,.032),.25,.6,1)[0],*(int(x) for x in A.get('dark','167,189,213,233').split(',')))  # its sides, dark as on his picture
mat('Material.032',(.02,.02,.021),.3,0,1)
mat('Material.031',(.75,.52,.02),.3,0,.6)
mat('Material.030',(.86,.60,.012),.28,0,1)          # … and yellow brakes, as on his picture
mat('Material.035',(.20,.20,.21),.34,1)
mat('Material.034',(.3,.3,.3),.3,1)
mat('Material.029',(.2,.002,.002),.2,0,1,(1,0,0),.35)
mat('Material.011',(.05,.002,.002),.15,0,1)
mat('Material',(.5,.004,.002),.2,0,0,(1,.0,.0),g('lamp',9))
# its names have no place here
hide(42,148,150,114,116,144,146)
for n in (78,): hide(n)
for n in range(162,249):
    o=O.get(f'Object_{n}')
    if o and o.material_slots and o.material_slots[0].material.name=='Material.031' and max(o.dimensions)<.12: o.hide_render=True # the crest in the middle of each wheel
# tyres: their own rough mesh was black on black, so ours, turned to the same size
R_=mat('rubber',(.022,.022,.023),.5)[0]
for o in list(S.objects):
    if o.type!='MESH' or 'Material.036' not in [x.name for x in o.data.materials if x]: continue
    P=[o.matrix_world@q.co for q in o.data.vertices]; lo=[min(p[i] for p in P) for i in range(3)]; hi=[max(p[i] for p in P) for i in range(3)]; x,y,z=[(a+c)/2 for a,c in zip(lo,hi)]; w=(hi[0]-lo[0])/2; R=(hi[2]-lo[2])/2; o.hide_render=True; r0=R*.80
    prof=[(r0,-w*.93),(r0+.02*R,-w*.975)]+[(R*q,-w*k) for q,k in ((.86,1.0),(.865,.985),(.875,.985),(.88,1.0),(.92,.99),(.955,.955),(.98,.90),(.993,.83),(1,.74))]
    for c in (-.42,0,.42): prof+=[(R,w*(c-.045)),(R*.978,w*(c-.04)),(R*.978,w*(c+.04)),(R,w*(c+.045))]
    prof+=[(q,-k) for q,k in reversed(prof[:11])]; K=200; V=[]; F=[]; n=len(prof)
    for i in range(K): a=2*math.pi*i/K; V+=[(x+k,y+q*math.cos(a),z+q*math.sin(a)) for q,k in prof]
    for i in range(K): F+=[(i*n+j,((i+1)%K)*n+j,((i+1)%K)*n+j+1,i*n+j+1) for j in range(n-1)]
    me=bpy.data.meshes.new('tyre'); me.from_pydata(V,[],F); me.materials.append(R_)
    for p in me.polygons: p.use_smooth=True
    T=O.new('tyre',me); S.collection.objects.link(T); e=T.modifiers.new('e','EDGE_SPLIT'); e.split_angle=math.radians(40)
exec(open(A['fix']).read()) if A.get('fix') else None
mat('Material.019',(.02,.004,.004),.03,0,1,alpha=.12)  # clear lenses
# metres, its front to the left, on the floor
def bounds():
    dg=bpy.context.evaluated_depsgraph_get(); lo=Vector((1e9,)*3); hi=-lo; P=[]
    for o in S.objects:
        if o.type!='MESH' or o.hide_render or o.name.startswith('_'): continue
        e=o.evaluated_get(dg); m=o.matrix_world
        for q in e.data.vertices:
            p=m@q.co; P.append(p)
            for i in range(3): lo[i]=min(lo[i],p[i]); hi[i]=max(hi[i],p[i])
    return lo,hi,P
bpy.context.view_layer.update(); lo,hi,_=bounds(); k=4.535/(hi.y-lo.y)
top=O.new('_R',None); S.collection.objects.link(top)
for o in list(S.objects):
    if o.parent is None and o is not top: o.parent=top
top.matrix_world=Matrix.Rotation(math.radians(-90+yaw),4,'Z')@Matrix.Scale(k,4)@Matrix.Translation(-Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z)))
bpy.context.view_layer.update(); lo,hi,P=bounds()
# the studio
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; wt=W.node_tree; bg=wt.nodes['Background']; bg.inputs[1].default_value=g('sky',.17)
if not A.get('only'):
    tc=wt.nodes.new('ShaderNodeTexCoord'); sp=wt.nodes.new('ShaderNodeSeparateXYZ'); no=wt.nodes.new('ShaderNodeTexNoise'); mp=wt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.4,1.4,7); no.inputs['Scale'].default_value=2.2; no.inputs['Detail'].default_value=5
    wt.links.new(tc.outputs['Generated'],sp.inputs[0]); wt.links.new(tc.outputs['Generated'],mp.inputs[0]); wt.links.new(mp.outputs[0],no.inputs['Vector']); ad=wt.nodes.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.16; wt.links.new(no.outputs[0],ad.inputs[0]); wt.links.new(sp.outputs[2],ad.inputs[2])
    ra=wt.nodes.new('ShaderNodeValToRGB'); e=ra.color_ramp.elements; e[0].position=.0; e[0].color=(.12,.12,.13,1); e[1].position=1; e[1].color=(.75,.82,.95,1)
    for q_,c_ in ((.10,(.10,.105,.12,1)),(.30,(.14,.15,.17,1)),(.36,(1.5,1.55,1.65,1)),(.5,(2.6,2.7,2.9,1)),(.68,(.9,.97,1.1,1))): k_=e.new(q_); k_.color=c_
    wt.links.new(ad.outputs[0],ra.inputs[0]); wt.links.new(ra.outputs[0],bg.inputs[0])
else: bg.inputs[1].default_value=0
def box(at,to,wide,high,power,col=(1,1,1)):
    l=bpy.data.lights.new('_l','AREA'); l.shape='RECTANGLE'; l.size=wide; l.size_y=high; l.energy=0 if A.get('only') else power; l.color=col; o=O.new('_l',l); S.collection.objects.link(o); o.location=at; o.rotation_euler=(Vector(at)-Vector(to)).to_track_quat('Z','Y').to_euler(); o.visible_camera=False; return o
c,s=math.cos(math.radians(yaw)),math.sin(math.radians(yaw)); turn=lambda x,y,z: (x*c-y*s,x*s+y*c,z) # along the car: x its length, front at -x, y the side away from us
q=g('key',1)
box(turn(0,.2,4.2),turn(0,0,0),6.4,1.5,330*q)                               # over it
box(turn(-.3,-5.2,2.5),turn(0,0,.75),7.5,.55,170*q,(1,.985,.96))             # a long line along its side
box(turn(5.6,-1.0,2.2),turn(1.9,0,.8),3.6,1.0,120*q,(.95,.975,1))              # its tail
box(turn(.5,5.5,2.6),turn(0,0,.9),6,.5,150*q,(.86,.92,1))                      # an edge of light from behind
for (a,b_,z,wd,h,p) in ((-.2,-3.2,.10,5,.35,14),): box(turn(a,b_,z),turn(0,0,.5),wd,h,p*q)
me=bpy.data.meshes.new('_f'); r=20; me.from_pydata([(-r,-r,0),(r,-r,0),(r,r,0),(-r,r,0)],[],[(0,1,2,3)]); fl=O.new('_f',me); S.collection.objects.link(fl); fl.is_shadow_catcher=True; fl.visible_glossy=False
D=g('dist',15); el=math.asin(.17); cam=bpy.data.cameras.new('_c'); cam.lens=95; co=O.new('_c',cam); S.collection.objects.link(co); S.camera=co; aim=Vector((0,0,.62)); co.location=aim+Vector((0,-math.cos(el),math.sin(el)))*D; co.rotation_euler=(math.pi/2-el,0,0); S.render.resolution_x=px; S.render.resolution_y=px; bpy.context.view_layer.update()
uv=[see(S,co,p) for p in P]; x0,x1=min(u.x for u in uv),max(u.x for u in uv); y0,y1=min(u.y for u in uv),max(u.y for u in uv); w=x1-x0; pad=.045*w; X0,X1,Y0,Y1=x0-pad,x1+pad,y0-pad*.95,y1+pad*.6
cam.lens*=1/(X1-X0); cam.shift_x=((X0+X1)/2-.5)/(X1-X0); cam.shift_y=((Y0+Y1)/2-.5)/(X1-X0); S.render.resolution_y=round(px*(Y1-Y0)/(X1-X0)); bpy.context.view_layer.update()
f=see(S,co,Vector((0,0,0))); mid=2*D*math.tan(math.atan(36/2/cam.lens)); 
S.render.engine='CYCLES'; S.cycles.samples=smp; S.cycles.use_denoising=True; S.cycles.max_bounces=10; S.cycles.denoising_prefilter='ACCURATE'; S.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'; S.render.film_transparent=True; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=g('ev',0); S.render.filepath=out
if A.get('part'): x0_,x1_,y0_,y1_=map(float,A['part'].split(',')); S.render.use_border=True; S.render.use_crop_to_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=x0_,x1_,1-y1_,1-y0_
def onto(u,v_):
    # the point of the car seen at u, v of the picture
    fr=cam.view_frame(scene=S); tr,br,bl,tl=fr; d=(bl+(br-bl)*u+(tl-bl)*(1-v_)); d=(co.matrix_world.to_3x3()@d).normalized(); fl.hide_set(True); hit,at,nn,_,ob,_=S.ray_cast(bpy.context.evaluated_depsgraph_get(),co.location,d); fl.hide_set(False); return at-d*.004 if hit else None
if A.get('strip'):
    (ua,va,ub,vb,hh)=map(float,A['strip'].split(',')); n_=60; V=[]; F=[]
    for i in range(n_+1):
        for q_ in (0,1):
            k=i/n_; in_=min(k,1-k)*n_; V.append(onto(ua+(ub-ua)*k+(.006 if i==0 and q_ else 0),va+(vb-va)*k+q_*hh))
    F=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n_)]; assert all(V); me=bpy.data.meshes.new('_s'); me.from_pydata(V,[],F); me.materials.append(mat('reflector',(.3,.003,.002),.16,0,1,(1,0,0),.015)[0]); t_=O.new('_s',me); S.collection.objects.link(t_)
print('META',json.dumps(dict(n='car',sprite=round(mid,2),wide=round(w/(X1-X0)*mid,2),deep=round(hi.y-lo.y,2),high=round((y1-y0)/(X1-X0)*mid,2),up=round(hi.z,2),foot=[round(f.x,4),round(1-f.y,4)])))
bpy.ops.render.render(write_still=True)
