import bpy,sys,math,os,json,re
from mathutils import Vector,Matrix
# name long(m, along its length) yaw samples width_px
A=dict(a.split('=',1) for a in sys.argv[1:]); f=A['f']; n=A['n']; long=float(A['long']); yaw=math.radians(float(A.get('yaw',35))); px=int(A.get('px',700)); smp=int(A.get('s',24)); axis=A.get('axis','')
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=f)
E=globals()
if A.get('fix') and os.path.exists(A['fix']): exec(open(A['fix']).read(),E)
def bounds():
    dg=bpy.context.evaluated_depsgraph_get(); lo=Vector((1e9,)*3); hi=-lo
    for o in S.objects:
        if o.type!='MESH' or o.hide_render: continue
        e=o.evaluated_get(dg); m=o.matrix_world
        for v in e.data.vertices:
            p=m@v.co
            for i in range(3): lo[i]=min(lo[i],p[i]); hi[i]=max(hi[i],p[i])
    return lo,hi
def bb():
    lo=Vector((1e18,)*3); hi=-lo
    for o in S.objects:
        if o.type=='MESH' and not o.hide_render:
            for c in o.bound_box:
                p=o.matrix_world@Vector(c)
                for i in range(3): lo[i]=min(lo[i],p[i]); hi[i]=max(hi[i],p[i])
    return lo,hi
bpy.context.view_layer.update(); lo,hi=bounds(); size=hi-lo
fl_=axis=='flip'
if not axis or fl_: axis='x' if size.x>size.y else 'y'
if fl_: axis+='-'
if A.get('list'):
    for o in S.objects:
        if o.type=='MESH': print('OBJ',o.name,[m.name if m else None for m in o.data.materials],len(o.data.polygons),[round(x,2) for x in (o.matrix_world@((Vector(o.bound_box[0])+Vector(o.bound_box[6]))/2))])
k=long/(size.x if axis[0]=='x' else size.y)
if A.get('tall'): k=float(A['tall'])/size.z
print('SIZE',[round(v,3) for v in size],axis,k)
ang={'x':0,'x-':math.pi,'y':-math.pi/2,'y-':math.pi/2}[axis]  # its front then looks to -x
base=Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(ang,4,'Z')@Matrix.Scale(k,4)@Matrix.Translation(-Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z)))
R=bpy.data.objects.new('R',None); S.collection.objects.link(R)
for o in list(S.objects):
    if o.parent is None and o is not R: o.parent=R
R.matrix_world=base; bpy.context.view_layer.update()
lo,hi=bounds(); H=hi.z; D=max(hi.x-lo.x,hi.y-lo.y,H)
el=math.asin(.17); W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; t=W.node_tree; env=t.nodes.new('ShaderNodeTexEnvironment'); env.image=bpy.data.images.load('/tmp/ob/studio.hdr'); mp=t.nodes.new('ShaderNodeMapping'); tc=t.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value=(0,0,math.radians(float(A.get('env',120)))); t.links.new(tc.outputs['Generated'],mp.inputs[0]); t.links.new(mp.outputs[0],env.inputs[0]); t.links.new(env.outputs[0],t.nodes['Background'].inputs[0]); t.nodes['Background'].inputs[1].default_value=float(A.get('sky',.32))
def area(d,size,p,col):
    l=bpy.data.lights.new('a','AREA'); l.energy=p*D*D; l.size=size*D; l.color=col; o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=Vector(d)*D*1.6+Vector((0,0,H*.4)); o.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler()
g=float(A.get('key',1)); area((-.75,-.75,.85),.55,38*g,(1,.965,.91)); area((.95,.35,.45),.35,20*g*float(A.get('rim',1)),(.82,.89,1)); area((-.1,1,.8),.8,16*g*float(A.get('rim',1)),(.92,.95,1))
S.render.engine='CYCLES'; S.cycles.samples=smp; S.cycles.use_denoising=True; S.cycles.max_bounces=8; S.cycles.transparent_max_bounces=24; S.render.film_transparent=True; S.cycles.film_transparent_glass=False
if A.get('t'): S.render.threads_mode='FIXED'; S.render.threads=int(A['t'])
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=float(A.get('ev',0))
# the floor: only what it darkens
me=bpy.data.meshes.new('fl'); r=D*3; me.from_pydata([(-r,-r,0),(r,-r,0),(r,r,0),(-r,r,0)],[],[(0,1,2,3)]); fl=bpy.data.objects.new('fl',me); S.collection.objects.link(fl); fl.is_shadow_catcher=True; fl.visible_glossy=False; fm=bpy.data.materials.new('fl'); me.materials.append(fm)
if A.get('nofloor'): fl.hide_render=True
# what it covers of the picture
dg=bpy.context.evaluated_depsgraph_get(); X=[1e9,-1e9]; Y=[1e9,-1e9]
for o in S.objects:
    if o.type!='MESH' or o.hide_render or o is fl: continue
    m=o.matrix_world
    for v in o.evaluated_get(dg).data.vertices:
        p=m@v.co; y=p.z*math.cos(el)+p.y*math.sin(el); X[0]=min(X[0],p.x); X[1]=max(X[1],p.x); Y[0]=min(Y[0],y); Y[1]=max(Y[1],y)
pad=.04*(X[1]-X[0]); w=X[1]-X[0]+2*pad; h=Y[1]-Y[0]+pad*1.6; cx=(X[0]+X[1])/2; cy=(Y[0]+Y[1])/2-pad*.2
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=max(w,h); cam.clip_end=D*20; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
f3=Vector((0,-math.cos(el),math.sin(el))); up=Vector((0,math.sin(el),math.cos(el))); co.location=f3*D*6+up*cy+Vector((cx,0,0)); co.rotation_euler=(math.pi/2-el,0,0)
S.render.resolution_x=px; S.render.resolution_y=round(px*h/w); S.render.filepath=f'/tmp/ob/r/{n}.png'
if not A.get('dry'): bpy.ops.render.render(write_still=True)
print('META',json.dumps(dict(n=n,sprite=round(w,2),wide=round(X[1]-X[0],2),deep=round(hi.y-lo.y,2),high=round(Y[1]-Y[0],2),up=round(H,2),foot=[round((0-cx+w/2)/w,4),round((cy+h/2)/h,4)])))
