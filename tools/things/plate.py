import bpy, math, sys, random
OUT='/tmp/bl/out/'
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=int(sys.argv[1]) if len(sys.argv)>1 else 96; S.cycles.use_denoising=True
S.render.film_transparent=True; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.75,.85,1,1); W.node_tree.nodes['Background'].inputs[1].default_value=.07
def area(loc,size,power,col=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.size=size; l.color=col
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=loc
    from mathutils import Vector
    o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
area((-2.2,-1.5,1.7),.7,74,(1,.96,.9)); area((2.2,.1,.7),.4,20,(.8,.88,1),1.6); area((-.2,2.0,1.3),1.6,11,(.92,.95,1),.5)
def mat(name,col,rough,metal=0,fn=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if fn: fn(m.node_tree,b)
    return m
def worn(col,edge,rough,bump,scale):
    def fn(t,b):
        n=t.nodes; L=t.links; co=n.new('ShaderNodeTexCoord'); oi=n.new('ShaderNodeObjectInfo')
        a=n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value=9; a.inputs['Detail'].default_value=9; a.inputs['Roughness'].default_value=.68; a.noise_dimensions='4D'; L.new(co.outputs['Object'],a.inputs['Vector']); L.new(oi.outputs['Random'],a.inputs['W'])
        r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.38; r.color_ramp.elements[1].position=.72; r.color_ramp.elements[0].color=(*col,1); r.color_ramp.elements[1].color=(*edge,1); L.new(a.outputs['Fac'],r.inputs[0])
        # scuffs where it meets the floor: fine streaks
        w=n.new('ShaderNodeTexNoise'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(3,3,140); L.new(co.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],w.inputs['Vector']); w.inputs['Scale'].default_value=6; w.inputs['Detail'].default_value=6
        s=n.new('ShaderNodeValToRGB'); s.color_ramp.elements[0].position=.60; s.color_ramp.elements[1].position=.74; L.new(w.outputs['Fac'],s.inputs[0])
        mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(r.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(edge[0]*1.7+.03,edge[1]*1.7+.03,edge[2]*1.5+.03,1)
        mm=n.new('ShaderNodeMath'); mm.operation='MULTIPLY'; mm.inputs[1].default_value=.45; L.new(s.outputs[0],mm.inputs[0]); L.new(mm.outputs[0],mx.inputs[0]); L.new(mx.outputs[2],b.inputs['Base Color'])
        rr=n.new('ShaderNodeMapRange'); rr.inputs[3].default_value=rough-.12; rr.inputs[4].default_value=rough+.18; L.new(a.outputs['Fac'],rr.inputs[0]); L.new(rr.outputs[0],b.inputs['Roughness'])
        g=n.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value=scale; g.inputs['Detail'].default_value=4; L.new(co.outputs['Object'],g.inputs['Vector']); bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.0012; L.new(g.outputs['Fac'],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    return fn
def chips(t,b):
    worn((.010,.058,.31),(.018,.088,.40),.40,.16,90)(t,b); n=t.nodes; L=t.links
    geo=n.new('ShaderNodeNewGeometry'); co=n.new('ShaderNodeTexCoord'); oi=n.new('ShaderNodeObjectInfo')
    bv=n.new('ShaderNodeBevel'); bv.inputs[0].default_value=.004; bv.samples=6; dt=n.new('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; L.new(bv.outputs[0],dt.inputs[0]); L.new(geo.outputs['Normal'],dt.inputs[1])
    ed=n.new('ShaderNodeMapRange'); ed.inputs[1].default_value=.995; ed.inputs[2].default_value=.93; L.new(dt.outputs['Value'],ed.inputs[0])
    nz=n.new('ShaderNodeTexNoise'); nz.noise_dimensions='4D'; nz.inputs['Scale'].default_value=34; nz.inputs['Detail'].default_value=8; nz.inputs['Roughness'].default_value=.7; L.new(co.outputs['Object'],nz.inputs['Vector']); L.new(oi.outputs['Random'],nz.inputs['W'])
    ad=n.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.20; L.new(ed.outputs[0],ad.inputs[0]); L.new(nz.outputs['Fac'],ad.inputs[2])
    th=n.new('ShaderNodeMapRange'); th.inputs[1].default_value=.695; th.inputs[2].default_value=.715; L.new(ad.outputs[0],th.inputs[0])
    old=b.inputs['Base Color'].links[0].from_socket; mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(th.outputs[0],mx.inputs[0]); L.new(old,mx.inputs[6]); mx.inputs[7].default_value=(.30,.30,.31,1); L.new(mx.outputs[2],b.inputs['Base Color']); L.new(th.outputs[0],b.inputs['Metallic'])
BLUE=mat('blue',(.012,.07,.36),.4,0,chips)
def brushed(t,b):
    b.inputs['Anisotropic'].default_value=.75
    tn=t.nodes.new('ShaderNodeTangent'); tn.direction_type='RADIAL'; tn.axis='Z'; t.links.new(tn.outputs[0],b.inputs['Tangent'])
STEEL=mat('steel',(.62,.63,.65),.27,1,brushed); DARK=mat('dark',(.012,.012,.013),.6); INK=mat('ink',(.72,.72,.70),.5,0,worn((.74,.74,.72),(.45,.47,.52),.5,.2,160))
def lathe(name,prof,m,seg=256):
    v=[];f=[];n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for j in range(n-1): p=i*n+j; q=((i+1)%seg)*n+j; f.append((p,q,q+1,p+1))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update()
    for p in me.polygons: p.use_smooth=True
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(m)
    e=o.modifiers.new('e','EDGE_SPLIT'); e.split_angle=math.radians(38); return o
H=.0275
def rnd(cx,cz,r,a0,a1,n=7): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
side=rnd(.2205,-H+.0045,.0045,-90,0)+[(.225,-.016)]+[(.2243,-.0145),(.2243,.0145),(.225,.016)]+rnd(.2205,H-.0045,.0045,0,90)
top=[(.200,H)]+[(.196,H-.001),(.189,H-.0075),(.187,H-.0082),(.103,H-.0082),(.099,H-.0070),(.0965,H-.004),(.093,H-.0035),(.090,H-.0035)]
body=[(r,-z) for r,z in reversed(top)]+side+top
def plate(ang):
    root=bpy.data.objects.new('plate',None); S.collection.objects.link(root)
    parts=[lathe('rubber',body,BLUE),lathe('hub',[(.0905,H-.006),(.0905,H-.0030),(.0893,H-.0022),(.052,H-.0022),(.049,H-.0036),(.0335,H-.0036),(.031,H-.0012),(.0275,H-.0012),(.0255,H-.003),(.0255,-H)],STEEL),lathe('hole',[(.0254,-.02),(.0,-.02)],DARK,48)]
    for k in range(5):
        a=2*math.pi*k/5+.3; b=lathe('bolt',[(0,.0022),(.0042,.0022),(.0055,.0012),(.0055,0)],STEEL,32); b.location=(.071*math.cos(a),.071*math.sin(a),H-.0022); parts.append(b)
        h=lathe('hex',[(.0028,.0024),(0,.0024)],DARK,6); h.location=b.location; parts.append(h)
    for turn in (0,math.pi):
        s='20 KG'; w={'2':.052,'0':.054,' ':.024,'K':.056,'G':.058}; tot=sum(w[c] for c in s); at=-tot/2
        for c in s:
            mid=at+w[c]/2; at+=w[c]
            if c==' ': continue
            cu=bpy.data.curves.new('t','FONT'); cu.body=c; cu.size=.062; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=.0014; cu.bevel_depth=.0006; cu.offset=.0016
            o=bpy.data.objects.new('t',cu); S.collection.objects.link(o); cu.materials.append(INK); th=turn+mid/.145
            o.location=(.145*math.sin(th),.145*math.cos(th),H-.0072); o.rotation_euler=(0,0,-th); parts.append(o)
    for p in parts: p.parent=root
    root.rotation_euler=(0,0,ang); return root
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=.46; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
E=math.asin(.17); co.location=(0,-3*math.cos(E),3*math.sin(E)); co.rotation_euler=(math.pi/2-E,0,0)
S.render.resolution_x=460; S.render.resolution_y=150
def below(z,hold=True):
    o=lathe('u',body,BLUE); o.location=(0,0,z); o.is_holdout=hold; return o
low=below(-2*H); low2=below(-4*H)
random.seed(4)
P=plate(0); 
for i in range(7):
    P.rotation_euler=(0,0,[0.5,2.2,3.9,1.2,5.6,4.7,2.9][i]); P.location=(0,0,0)
    S.cycles.seed=i; S.render.filepath=f'{OUT}top{i}.png'; bpy.ops.render.render(write_still=True)
up=below(2*H,False); up.visible_camera=False
for i in range(7):
    P.rotation_euler=(0,0,[0.5,2.2,3.9,1.2,5.6,4.7,2.9][i])
    S.render.filepath=f'{OUT}mid{i}.png'; bpy.ops.render.render(write_still=True)
