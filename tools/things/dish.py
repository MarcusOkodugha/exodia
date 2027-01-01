# The 20 kg plate of the Wrap (public/things/plates.webp, plate.webp): a deep dish in machined steel, the shape Marcus picked (29 Dec), without
# anybody's name on it but ours. 450 mm across and 50 mm wide as Rogue's 45 lb deep dish; rim 8 mm, web 10 mm: that weighs 20 kg in steel (printed).
#   python dish.py <what: hero|turn|flat> <samples> <from> <to> <out folder>
import bpy, math, sys, random, bmesh, json, os
from mathutils import Vector
what,SPP,A,B,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.render.threads_mode='FIXED'; S.render.threads=max(2,os.cpu_count()//2)
S.render.film_transparent=what!='hero'; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.cycles.max_bounces=8
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; n=W.node_tree.nodes; L=W.node_tree.links
env=n.new('ShaderNodeTexEnvironment'); env.image=bpy.data.images.load('/tmp/ob/studio.exr'); mp=n.new('ShaderNodeMapping'); tc=n.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value=(0,0,2.1)
L.new(tc.outputs['Generated'],mp.inputs[0]); L.new(mp.outputs[0],env.inputs[0]); hs=n.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=.12; L.new(env.outputs[0],hs.inputs['Color']); tw=n.new('ShaderNodeMix'); tw.data_type='RGBA'; tw.blend_type='MULTIPLY'; tw.inputs[0].default_value=1; tw.inputs[7].default_value=(1.05,1,.955,1); L.new(hs.outputs[0],tw.inputs[6]); L.new(tw.outputs[2],n['Background'].inputs[0]); n['Background'].inputs[1].default_value=float(os.environ.get('SKY','.75'))
def area(loc,size,power,col=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.size=size; l.color=col
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-1.8,-1.3,1.5),.5,34,(1,.97,.93)); area((1.9,-.5,.9),.35,16,(.86,.92,1),1.4); area((.1,1.7,1.5),1.4,20,(.95,.97,1),.4)
# in front, behind the camera, two long lights with a dark gap: a face turned to you mirrors them, and so does the rim of a pile
area((-.75,-2.6,1.5),.45,30,(1,.98,.95),2.2); area((.85,-2.6,.9),.22,14,(.9,.95,1),2.2)
def steel(name,rough,aniso,tint=(.60,.605,.62),lines=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; n=t.nodes; L=t.links; b=n['Principled BSDF']; b.inputs['Metallic'].default_value=1; b.inputs['Base Color'].default_value=(*tint,1)
    co=n.new('ShaderNodeTexCoord'); a=n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value=45; a.inputs['Detail'].default_value=8; a.inputs['Roughness'].default_value=.65; L.new(co.outputs['Object'],a.inputs['Vector'])
    rr=n.new('ShaderNodeMapRange'); rr.inputs[1].default_value=.3; rr.inputs[2].default_value=.75; rr.inputs[3].default_value=rough-.02; rr.inputs[4].default_value=rough+.05; L.new(a.outputs['Fac'],rr.inputs[0]); L.new(rr.outputs[0],b.inputs['Roughness'])
    # round edges, as a tool leaves them, and the fine rings of the lathe
    bv=n.new('ShaderNodeBevel'); bv.samples=4; bv.inputs[0].default_value=.0022
    g=n.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value=60; g.inputs['Detail'].default_value=5; L.new(co.outputs['Object'],g.inputs['Vector'])
    h=g.outputs['Fac']
    if lines:
        sx=n.new('ShaderNodeSeparateXYZ'); L.new(co.outputs['Object'],sx.inputs[0]); cx=n.new('ShaderNodeCombineXYZ'); ln=n.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; c2=n.new('ShaderNodeCombineXYZ'); L.new(sx.outputs[0],c2.inputs[0]); L.new(sx.outputs[1],c2.inputs[1]); L.new(c2.outputs[0],ln.inputs[0])
        L.new(ln.outputs['Value'],cx.inputs[0]); L.new(sx.outputs[2],cx.inputs[1]); w=n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=lines; w.inputs['Detail'].default_value=3; L.new(cx.outputs[0],w.inputs['Vector']); ad=n.new('ShaderNodeMath'); ad.inputs[1].default_value=.5; ad.operation='MULTIPLY_ADD'; L.new(g.outputs['Fac'],ad.inputs[0]); L.new(w.outputs['Fac'],ad.inputs[2]); h=ad.outputs[0]
        b.inputs['Anisotropic'].default_value=aniso; tn=n.new('ShaderNodeTangent'); tn.direction_type='RADIAL'; tn.axis='Z'; L.new(tn.outputs[0],b.inputs['Tangent'])
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; bp.inputs['Distance'].default_value=.0006; L.new(h,bp.inputs['Height']); L.new(bv.outputs[0],bp.inputs['Normal']); L.new(bp.outputs[0],b.inputs['Normal'])
    # a little darker down in the corners
    ao=n.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.03; ao.samples=2; mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(tint[0]*.42,tint[1]*.42,tint[2]*.44,1); mx.inputs[7].default_value=(*tint,1); L.new(ao.outputs['AO'],mx.inputs[0]); L.new(mx.outputs[2],b.inputs['Base Color']); return m
TURNED=steel('turned',.24,.6,lines=700); MILLED=steel('milled',.27,0); RAISED=steel('raised',.31,0,(.90,.905,.915))
# the floor of the dish is left as cast, darker and duller, so what stands on it is read from every side
if 1:
    t=TURNED.node_tree; n=t.nodes; L=t.links; b=n['Principled BSDF']; tc=n.new('ShaderNodeTexCoord'); sp=n.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sp.inputs[0]); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-.0095; mr.inputs[2].default_value=-.0050; L.new(sp.outputs[2],mr.inputs[0])
    x2=n.new('ShaderNodeMath'); x2.operation='MULTIPLY'; y2=n.new('ShaderNodeMath'); y2.operation='MULTIPLY_ADD'; L.new(sp.outputs[0],x2.inputs[0]); L.new(sp.outputs[0],x2.inputs[1]); L.new(sp.outputs[1],y2.inputs[0]); L.new(sp.outputs[1],y2.inputs[1]); L.new(x2.outputs[0],y2.inputs[2]); out=n.new('ShaderNodeMath'); out.operation='GREATER_THAN'; out.inputs[1].default_value=.2175**2; L.new(y2.outputs[0],out.inputs[0]); keep=n.new('ShaderNodeMath'); keep.operation='MAXIMUM'; L.new(mr.outputs[0],keep.inputs[0]); L.new(out.outputs[0],keep.inputs[1])
    old=b.inputs['Base Color'].links[0].from_socket; mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; dk=n.new('ShaderNodeMix'); dk.data_type='RGBA'; dk.blend_type='MULTIPLY'; dk.inputs[0].default_value=1; dk.inputs[7].default_value=(.50,.505,.52,1); L.new(old,dk.inputs[6]); L.new(dk.outputs[2],mx.inputs[6]); L.new(old,mx.inputs[7]); L.new(keep.outputs[0],mx.inputs[0]); L.new(mx.outputs[2],b.inputs['Base Color'])
    ro=b.inputs['Roughness'].links[0].from_socket; rm=n.new('ShaderNodeMath'); rm.operation='ADD'; rk=n.new('ShaderNodeMapRange'); rk.inputs[3].default_value=.045; rk.inputs[4].default_value=0; L.new(keep.outputs[0],rk.inputs[0]); L.new(ro,rm.inputs[0]); L.new(rk.outputs[0],rm.inputs[1]); L.new(rm.outputs[0],b.inputs['Roughness'])
# the sides of a letter stay as they were cast, darker and duller; only its top is ground
if 1:
    t=RAISED.node_tree; n=t.nodes; L=t.links; b=n['Principled BSDF']; g=n.new('ShaderNodeNewGeometry'); tc=n.new('ShaderNodeVectorTransform'); tc.vector_type='NORMAL'; tc.convert_from='WORLD'; tc.convert_to='OBJECT'; L.new(g.outputs['Normal'],tc.inputs[0]); sp=n.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs[0],sp.inputs[0]); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.55; mr.inputs[2].default_value=.95; L.new(sp.outputs[2],mr.inputs[0])
    old=b.inputs['Base Color'].links[0].from_socket; mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(.20,.205,.215,1); L.new(old,mx.inputs[7]); L.new(mr.outputs[0],mx.inputs[0]); L.new(mx.outputs[2],b.inputs['Base Color'])
H=.0245; R=.225; RIM=.008; WEB=.0104
def rnd(cx,cz,r,a0,a1,n=6): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def lathe(name,prof,m,seg=256):
    v=[];f=[];k=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for j in range(k): p=i*k+j; q=((i+1)%seg)*k+j; j2=(j+1)%k; f.append((p,q,((i+1)%seg)*k+j2,i*k+j2))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update()
    for p in me.polygons: p.use_smooth=True
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(m); e=o.modifiers.new('e','EDGE_SPLIT'); e.split_angle=math.radians(40); return o
c=.0022; ri=R-RIM; f=.007
# the dish: its web lies low, the deep side is up. closed loop, from the hole out over the top and back under. FLOOR: the web's upper face
FLOOR=-H+.010+.004; UNDER=FLOOR-WEB
prof=[(.03,FLOOR)]+[(ri-f-.0+f*math.sin(math.radians(a)),FLOOR+f-f*math.cos(math.radians(a))) for a in (0,15,30,45,60,75,90)]+[(ri,H-c*.7),(ri+c*.7,H)]+rnd(R-c,H-c,c,90,0)+rnd(R-c,-H+c,c,0,-90)+[(ri+1e-3,-H),(ri,-H+1e-3),(ri,UNDER),(.03,UNDER)]
def cube(a,b,m,rot):
    me=bpy.data.meshes.new('s'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); 
    for v in bm.verts: v.co=Vector((a[0]+(v.co.x+.5)*(b[0]-a[0]),a[1]+(v.co.y+.5)*(b[1]-a[1]),a[2]+(v.co.z+.5)*(b[2]-a[2])))
    bm.to_mesh(me); o=bpy.data.objects.new('s',me); S.collection.objects.link(o); me.materials.append(m); o.rotation_euler=(0,0,rot); bv=o.modifiers.new('b','BEVEL'); bv.width=.0015; bv.segments=3; return o
def word(s,r,th0,cap,wide,space,deep=.0075):
    # letters as cast with the plate: thick, bent along the rim, their edges and feet rounded, then the tops ground bright. cap: how tall, wide: the whole word along its middle, metres
    cu=bpy.data.curves.new('t','FONT'); cu.body=s; cu.size=1; cu.font=FONT; cu.space_character=space; cu.align_x='CENTER'; cu.extrude=.05; cu.resolution_u=24
    o=bpy.data.objects.new('t',cu); S.collection.objects.link(o); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    xs=[v.co.x for v in me.vertices]; ys=[v.co.y for v in me.vertices]; mx=(min(xs)+max(xs))/2; my=(min(ys)+max(ys))/2; kx=wide/(max(xs)-min(xs)); ky=cap/(max(ys)-min(ys))
    for v in me.vertices: v.co=Vector(((v.co.x-mx)*kx,(v.co.y-my)*ky,(v.co.z/.05+1)/2*(deep+.003)-.003))
    o=bpy.data.objects.new('t',me); S.collection.objects.link(o); bpy.context.view_layer.objects.active=o
    re=o.modifiers.new('r','REMESH'); re.mode='VOXEL'; re.voxel_size=.00045; re.use_smooth_shade=True; sm=o.modifiers.new('s','SMOOTH'); sm.iterations=9; sm.factor=.5
    me2=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    for v in me2.vertices:
        x,y,z=v.co; q=r+y; h=x/r; foot=max(0,1-max(0,z)/.0016)**2*.0011; v.co=Vector((q*math.sin(h+th0),q*math.cos(h+th0),FLOOR+z))
    for p in me2.polygons: p.use_smooth=True
    o=bpy.data.objects.new('t',me2); S.collection.objects.link(o); me2.materials.clear(); me2.materials.append(RAISED); return [o]
FONT=bpy.data.fonts.load(sys.argv[6]) if len(sys.argv)>6 else bpy.data.fonts.load('<builtin>')
root=bpy.data.objects.new('plate',None); S.collection.objects.link(root)
parts=[lathe('dish',prof,TURNED),lathe('hub',[(.0255,-H),(.0255,H-.002),(.0275,H),(.0425,H),(.045,H-.0025),(.0455,FLOOR+.006),(.0515,FLOOR),(.0455,-H)],TURNED,128)]
for i in range(4): parts.append(cube((.040,-.0045,UNDER),(ri+.002,.0045,H-.003),MILLED,math.pi/4+i*math.pi/2))
vol=0
for o in parts:
    d=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); bm=bmesh.new(); bm.from_mesh(d); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6); vol+=abs(bm.calc_volume()); bm.free()
vol-=4*.009*(ri-.0455)*.010  # the spokes run through the web
print('KG',round(vol*7850,2))
def marks(deep=.0075):
    # Exodia in the logo's letters, the 20 and the hand: the same outlines as on the bar in the lift (public/things/marks.json, public/lift3d.js; Marcus, 31 Dec: "Shared plate"),
    # cast and ground as the letters were. Read from the rim as it rolls: the hand and one 20 stand on their heads
    out=[]
    marks = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/things/marks.json')))
    for rows in marks['all'] + marks['20']:
        e=rows[0]; hand=e[1]<-800; far=abs(e[1])<500 and e[0]<-700; ox,oy=(-2680 if far else 0),(-2940 if hand else 0)
        cu=bpy.data.curves.new('m','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=.05
        for row in rows:
            sp=cu.splines.new('POLY'); q=list(zip(row[::2],row[1::2])); sp.points.add(len(q)-1); sp.use_cyclic_u=True
            for pt,(x,y) in zip(sp.points,q): pt.co=((ox-x if hand or far else x)/1e4*100,(oy-y if hand or far else y)/1e4*100,0,1)
        o=bpy.data.objects.new('m',cu); S.collection.objects.link(o); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
        for v in me.vertices: v.co=Vector((v.co.x/100,v.co.y/100,(v.co.z/.05+1)/2*(deep+.003)-.003))
        o=bpy.data.objects.new('m',me); S.collection.objects.link(o); re=o.modifiers.new('r','REMESH'); re.mode='VOXEL'; re.voxel_size=.0004; re.use_smooth_shade=True; sm=o.modifiers.new('s','SMOOTH'); sm.iterations=5; sm.factor=.5
        me2=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
        for v in me2.vertices: v.co.z+=FLOOR
        for p in me2.polygons: p.use_smooth=True
        me2.materials.clear(); me2.materials.append(RAISED); o=bpy.data.objects.new('m',me2); S.collection.objects.link(o); out.append(o)
    return out
parts+=marks()
for p in parts: p.parent=root
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
E=math.asin(.17)
def look(e,far=3): co.location=(0,-far*math.cos(e),far*math.sin(e)); co.rotation_euler=(math.pi/2-e,0,0)
S.render.image_settings.color_mode='RGBA'
TURN=[74,69,63,57,50,43,36,30,24,19,14,9.79]
if what=='hero':
    cam.type='PERSP'; cam.lens=70; cam.dof.use_dof=True; cam.dof.focus_distance=.98; cam.dof.aperture_fstop=9
    co.location=(.30,-.78,.66); co.rotation_euler=(Vector((0.0,.0,-.012))-Vector(co.location)).to_track_quat('-Z','Y').to_euler(); root.rotation_euler=(0,0,.35)
    me=bpy.data.meshes.new('f'); me.from_pydata([(-9,-9,-H),(9,-9,-H),(9,9,-H),(-9,9,-H)],[],[(0,1,2,3)]); fl=bpy.data.objects.new('f',me); S.collection.objects.link(fl); fm=bpy.data.materials.new('f'); fm.use_nodes=True; b=fm.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.004,.004,.004,1); b.inputs['Roughness'].default_value=.5; b.inputs['Specular IOR Level'].default_value=.25; me.materials.append(fm)
    S.render.resolution_x=1400; S.render.resolution_y=1050; S.render.resolution_percentage=A; S.render.filepath=OUT+'/hero.png'; bpy.ops.render.render(write_still=True)
elif what=='turn':
    cam.ortho_scale=.468; look(E); S.render.resolution_x=560; S.render.resolution_y=560
    for i in range(A,B): root.rotation_euler=(math.radians(TURN[i])-E,0,0); S.render.filepath=f'{OUT}/turn{i}.png'; bpy.ops.render.render(write_still=True)
else:
    cam.ortho_scale=.46; look(E); S.render.resolution_x=460; S.render.resolution_y=150
    def solid(z,hold):
        o=lathe('u',[(.02,z-H)]+[(r,z+q) for r,q in rnd(R-c,-H+c,c,-90,0)+rnd(R-c,H-c,c,0,90)]+[(ri,z+H),(ri,z+H-.02),(.02,z+H-.02)],TURNED); o.is_holdout=hold; return o
    solid(-2*H,True); up=solid(2*H,False); up.visible_camera=False
    for i in range(A,B):
        S.cycles.seed=i; k=i%7; root.rotation_euler=(0,0,0 if i<7 else [0,1.1,2.9,4.2,5.3,.6,3.6][k]); up.hide_render=i<7; S.render.filepath=f"{OUT}/{'top' if i<7 else 'mid'}{k}.png"; bpy.ops.render.render(write_still=True)
