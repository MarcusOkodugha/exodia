import bpy,sys,math,numpy as np
from mathutils import Vector
A=dict(a.split('=',1) for a in sys.argv[1:]); px=int(A.get('px',1000)); smp=int(A.get('s',24)); fl=lambda k,d:float(A.get(k,d))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
Z=np.load('/tmp/tp/temple.npz'); v,f,b=Z['v'],Z['f'],Z['b']
me=bpy.data.meshes.new('t'); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel().astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype=np.int32)); me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
rng=np.random.default_rng(3); col=rng.random((b.max()+1,3))[b]; at=me.color_attributes.new('stone','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.c_[col,np.ones(len(v))].astype(np.float32).ravel())
me.update(); ob=bpy.data.objects.new('t',me); S.collection.objects.link(ob)
m=bpy.data.materials.new('marble'); m.use_nodes=True; T=m.node_tree; N=T.nodes; L=T.links; bs=N['Principled BSDF']; me.materials.append(m)
def n(t,**k):
    o=N.new(t)
    for a,x in k.items(): setattr(o,a,x)
    return o
def mth(op,a,b=None,c=None,clamp=False):
    o=n('ShaderNodeMath',operation=op,use_clamp=clamp)
    for i,x in enumerate((a,b,c)):
        if x is None: continue
        if isinstance(x,(int,float)): o.inputs[i].default_value=x
        else: L.new(x,o.inputs[i])
    return o.outputs[0]
def mix(fac,a,c,mode='MIX'):
    o=n('ShaderNodeMix',data_type='RGBA',blend_type=mode); 
    for i,x in ((0,fac),(6,a),(7,c)):
        if isinstance(x,(int,float)): o.inputs[i].default_value=x
        elif isinstance(x,tuple): o.inputs[i].default_value=(*x,1)
        else: L.new(x,o.inputs[i])
    return o.outputs[2]
def ramp(x,lo,hi): 
    o=n('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP'); L.new(x,o.inputs[0]); o.inputs[1].default_value=lo; o.inputs[2].default_value=hi; return o.outputs[0]
geo=n('ShaderNodeNewGeometry'); st=n('ShaderNodeVertexColor',layer_name='stone'); sep=n('ShaderNodeSeparateColor'); L.new(st.outputs[0],sep.inputs[0])
off=n('ShaderNodeVectorMath',operation='SCALE'); L.new(st.outputs[0],off.inputs[0]); off.inputs[3].default_value=7.3
pos=n('ShaderNodeVectorMath',operation='ADD'); L.new(geo.outputs['Position'],pos.inputs[0]); L.new(off.outputs[0],pos.inputs[1])
def tex(name,size,kind='diff',data=False):
    s=n('ShaderNodeVectorMath',operation='SCALE'); L.new(pos.outputs[0],s.inputs[0]); s.inputs[3].default_value=1/size
    import glob
    i=n('ShaderNodeTexImage',projection='BOX',projection_blend=.25); i.image=bpy.data.images.load(glob.glob(f'/tmp/tp/tex/{name}_{kind}.*')[0]); 
    if data: i.image.colorspace_settings.name='Non-Color'
    L.new(s.outputs[0],i.inputs[0]); return i.outputs[0]
def hsv(c,s,val):
    o=n('ShaderNodeHueSaturation'); L.new(c,o.inputs[4]); o.inputs[1].default_value=s; o.inputs[2].default_value=val; return o.outputs[0]
def noise(scale,det=6,vec=None,rough=.6):
    o=n('ShaderNodeTexNoise'); o.inputs['Scale'].default_value=scale; o.inputs['Detail'].default_value=det; o.inputs['Roughness'].default_value=rough; L.new(vec or geo.outputs['Position'],o.inputs[0]); return o.outputs[0]
warm=hsv(tex('marble_rock_02',2.6),.62,1.45); pale=hsv(tex('marble_cliff_05',2.6),.55,1.9); grim=hsv(tex('marble_rock_01',1.3),.75,1.25)
k=mth('ADD',mth('MULTIPLY',sep.outputs[0],.75),mth('MULTIPLY',noise(.8),.35)); c=mix(ramp(k,.35,.8),warm,pale)
tone=n('ShaderNodeMapRange'); L.new(sep.outputs[1],tone.inputs[0]); tone.inputs[3].default_value=.8; tone.inputs[4].default_value=1.1
g=n('ShaderNodeCombineColor'); [L.new(tone.outputs[0],g.inputs[i]) for i in range(3)]; c=mix(1.,c,g.outputs[0],'MULTIPLY')
c=mix(mth('MULTIPLY',ramp(noise(1.1,5),.5,.72),.5),c,mix(1.,c,(1.,.80,.56),'MULTIPLY'))   # the honey colour old marble gets
nz=n('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'],nz.inputs[0]); up=ramp(nz.outputs[2],.35,.9)
ao=n('ShaderNodeAmbientOcclusion',samples=8); ao.inputs['Distance'].default_value=.35; occ=mth('SUBTRACT',1.,ao.outputs['AO'])
st_=n('ShaderNodeMapping'); L.new(geo.outputs['Position'],st_.inputs[0]); st_.inputs['Scale'].default_value=(5,5,.45); run=noise(1.,7,st_.outputs[0],.65)
dirt=mth('ADD',mth('MULTIPLY',ramp(occ,.25,.85),mth('ADD',.35,ramp(run,.4,.65))),mth('MULTIPLY',up,mth('MULTIPLY',ramp(noise(2.2,8),.42,.62),.75)),clamp=True)
streak=mth('MULTIPLY',ramp(run,.56,.7),mth('MULTIPLY',ramp(noise(.55,3),.4,.6),.8)); dirt=mth('ADD',dirt,streak,clamp=True); dirt=mth('MULTIPLY',dirt,fl('dirt',1))
c=mix(dirt,c,mix(1.,grim,(.42,.37,.31),'MULTIPLY'))
L.new(c,bs.inputs['Base Color']); 
h=mix(ramp(k,.35,.8),tex('marble_rock_02',2.6,'disp',True),tex('marble_cliff_05',2.6,'disp',True)); h=mix(dirt,h,tex('marble_rock_01',1.3,'disp',True)); bw=n('ShaderNodeRGBToBW'); L.new(h,bw.inputs[0])
hh=mth('ADD',bw.outputs[0],mth('MULTIPLY',noise(90,6,pos.outputs[0],.7),.3)); bu=n('ShaderNodeBump'); bu.inputs['Distance'].default_value=.028; bu.inputs['Strength'].default_value=fl('bump',.4); L.new(hh,bu.inputs['Height']); L.new(bu.outputs[0],bs.inputs['Normal'])
bs.inputs['Roughness'].default_value=.62; bs.inputs['Specular IOR Level'].default_value=.35
# light: a low sun, a real sky, and what the ground gives back
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; t=W.node_tree; env=t.nodes.new('ShaderNodeTexEnvironment'); env.image=bpy.data.images.load(A.get('hdr','/tmp/tp/sky.hdr')); mp=t.nodes.new('ShaderNodeMapping'); tc=t.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value=(0,0,math.radians(fl('env',0))); t.links.new(tc.outputs['Generated'],mp.inputs[0]); t.links.new(mp.outputs[0],env.inputs[0]); t.links.new(env.outputs[0],t.nodes['Background'].inputs[0]); t.nodes['Background'].inputs[1].default_value=fl('sky',.5)
su=bpy.data.lights.new('s','SUN'); su.energy=fl('sun',5); su.angle=math.radians(.6); su.color=(1,.87,.70); so=bpy.data.objects.new('s',su); S.collection.objects.link(so)
saz,sel=math.radians(fl('saz',215)),math.radians(fl('sel',34)); d=Vector((math.cos(saz)*math.cos(sel),math.sin(saz)*math.cos(sel),math.sin(sel))); so.rotation_euler=d.to_track_quat('Z','Y').to_euler()
fm=bpy.data.meshes.new('fl'); r=60; fm.from_pydata([(-r,-r,0),(r,-r,0),(r,r,0),(-r,r,0)],[],[(0,1,2,3)]); fo=bpy.data.objects.new('fl',fm); S.collection.objects.link(fo); mm=bpy.data.materials.new('fl'); mm.use_nodes=True; mm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.28,.24,.19,1); fm.materials.append(mm); fo.is_shadow_catcher=True
if A.get('sprite'):   # on the app's stage only the sky's soft shadow lies on the floor: a hard one would fall along with it
    hc=bpy.data.collections.new('lit'); [hc.objects.link(o_) for o_ in S.objects if o_.type=='MESH' and o_ is not fo]; so.light_linking.receiver_collection=hc
S.render.film_transparent=True
az,el=math.radians(fl('az',242)),math.radians(fl('el',7)); D=fl('dist',34); tgt=Vector((fl('tx',0),fl('ty',0),fl('tz',3.35))); p=Vector((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el)))*D+tgt
ca=bpy.data.cameras.new('c'); ca.lens=fl('lens',80); ca.sensor_width=36; co=bpy.data.objects.new('c',ca); S.collection.objects.link(co); S.camera=co; co.location=p; co.rotation_euler=(p-tgt).to_track_quat('Z','Y').to_euler()
S.render.engine='CYCLES'; S.cycles.samples=smp; S.cycles.use_denoising=True; S.cycles.max_bounces=8; S.cycles.diffuse_bounces=5; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=fl('ev',0)
S.render.resolution_x=px; S.render.resolution_y=round(px*fl('asp',.72)); S.render.filepath=A.get('o','/tmp/tp/r.png'); bpy.ops.render.render(write_still=True)

if A.get('sprite'):
    from bpy_extras.object_utils import world_to_camera_view as W2
    import json; bpy.context.view_layer.update(); X=lambda q:W2(S,co,Vector(q)); f0=X((0,0,0)); print('SPR',json.dumps(dict(mpp=36/ca.lens*D/px,foot=[f0.x*S.render.resolution_x,(1-f0.y)*S.render.resolution_y],res=[S.render.resolution_x,S.render.resolution_y])))
