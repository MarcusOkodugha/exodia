import bpy,sys,math,numpy as np
from mathutils import Vector,Matrix
A=dict(a.split('=',1) for a in sys.argv[1:]); px=int(A.get('px',1000)); smp=int(A.get('s',16)); fl=lambda k,d:float(A.get(k,d))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; bpy.ops.import_scene.gltf(filepath=A['f'])
O=[o for o in S.objects if o.type=='MESH']
for o in O:
    if o.data.users>1: o.data=o.data.copy()
def co(o):
    a=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',a); M=np.array(o.matrix_world); return a.reshape(-1,3)@M[:3,:3].T+M[:3,3]
P=np.concatenate([co(o) for o in O]); rng=np.random.default_rng(1)
if A.get('level'):
    zc=np.quantile(P[:,2],.12); L=P[P[:,2]<zc+.4]; best=(0,None); q=L[rng.integers(0,len(L),20000)]
    for _ in range(600):
        a,b,c=q[rng.integers(0,len(q),3)]; n=np.cross(b-a,c-a); l=np.linalg.norm(n)
        if l<1e-6: continue
        n/=l; n*=np.sign(n[2]) or 1
        if n[2]<.95: continue
        k=(abs((q-a)@n)<.03).sum()
        if k>best[0]: best=(k,(n,a@n))
    n,d0=best[1]; print('PLANE',n,d0,best[0]/len(q))
    R=np.array(Vector(n).rotation_difference(Vector((0,0,1))).to_matrix())
else: R=np.eye(3); d0=np.quantile(P[:,2],.0002); n=np.array([0,0,1.])
Q=P@R.T; Q[:,2]-=(d0 if A.get('level') else np.quantile(P[:,2],.0002)); body=Q[Q[:,2]>fl('bodyz',.8)]; c=body[:,:2].mean(0); w,V=np.linalg.eigh(np.cov((body[:,:2]-c).T)); ax=V[:,1]; ang=math.atan2(ax[1],ax[0])+math.radians(fl('turn',0))
c0,s0=math.cos(-ang),math.sin(-ang); Rz=np.array([[c0,-s0,0],[s0,c0,0],[0,0,1]]); B=(body-np.r_[c,0])@Rz.T; lo,hi=np.quantile(B,.0005,axis=0),np.quantile(B,.9995,axis=0); print('BODY',lo.round(2),hi.round(2),'len',hi[0]-lo[0],'wid',hi[1]-lo[1])
k=fl('long',9.4)/(hi[0]-lo[0]); mid=np.r_[(lo[:2]+hi[:2])/2,0]
T=Rz@R; cut=fl('cut',.05)
def put(o):
    p=co(o)@R.T; p[:,2]-=(d0 if A.get('level') else np.quantile(P[:,2],.0002)); return ((p-np.r_[c,0])@Rz.T-mid)*k
from scipy.ndimage import label
al=np.concatenate([put(o) for o in O]); lo_=np.array([-6,-3,0]); ok=(al[:,2]>=cut)&(abs(al[:,0])<5)&(abs(al[:,1])<fl('hy',1.95)); gi=((al-lo_)/.09).astype(int); G=np.zeros((140,70,60),bool); q=gi[ok]; G[q[:,0],q[:,1],q[:,2]]=1; lab,_n=label(G,np.ones((3,3,3))); big=np.bincount(lab.ravel())[1:].argmax()+1
for o in O:
    p=(co(o)@R.T); p[:,2]-=(d0 if A.get('level') else np.quantile(P[:,2],.0002)); p=((p-np.r_[c,0])@Rz.T-mid)*k; bad=(p[:,2]<cut)|(abs(p[:,0])>fl('hx',5))|(abs(p[:,1])>fl('hy',1.95)); gj=np.clip(((p-lo_)/.09).astype(int),0,[139,69,59]); bad|=lab[gj[:,0],gj[:,1],gj[:,2]]!=big; bad=bad if A.get('scan') else np.zeros(len(p),bool); neg=o.matrix_world.determinant()<0; o.parent=None; o.matrix_world=Matrix.Identity(4); p[:,2]-=cut; o.data.vertices.foreach_set('co',p.astype(np.float32).ravel())
    if o.data.has_custom_normals: 
        bpy.context.view_layer.objects.active=o; bpy.ops.mesh.customdata_custom_splitnormals_clear()
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.verts[i] for i in np.nonzero(bad)[0]],context='VERTS'); bm.to_mesh(o.data); bm.free(); o.data.update()
if A.get('scan'):
    M=O[0].data.materials[0]; M.use_nodes=True; N=M.node_tree.nodes; L=M.node_tree.links; bs=[x for x in N if x.type=='BSDF_PRINCIPLED']
    if not bs or A.get('newmat'):
        im=[x for x in N if x.type=='TEX_IMAGE'][0]; b=N.new('ShaderNodeBsdfPrincipled'); L.new(im.outputs[0],b.inputs['Base Color']); L.new(b.outputs[0],[x for x in N if x.type=='OUTPUT_MATERIAL'][0].inputs[0])
    else: b=bs[0]; im=[x for x in N if x.type=='TEX_IMAGE'][0]
    h=N.new('ShaderNodeHueSaturation'); h.inputs[1].default_value=fl('sat',.8); h.inputs[2].default_value=fl('val',1); L.new(im.outputs[0],h.inputs[4]); ga=N.new('ShaderNodeGamma'); ga.inputs[1].default_value=fl('gam',1); L.new(h.outputs[0],ga.inputs[0]); L.new(ga.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=fl('rough',.55); b.inputs['Metallic'].default_value=0
    for l in list(b.inputs['Metallic'].links)+list(b.inputs['Roughness'].links): L.remove(l)
    g=N.new('ShaderNodeRGBToBW'); L.new(im.outputs[0],g.inputs[0]); bu=N.new('ShaderNodeBump'); bu.inputs['Distance'].default_value=.006; bu.inputs['Strength'].default_value=fl('bump',.5); L.new(g.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
else:   # dust that lies on what looks up, mud from the tracks, bare metal at the edges, no two square metres alike
    for M in {m for o in O for m in o.data.materials if m}:
        M.use_nodes=True; t=M.node_tree; bs=[x for x in t.nodes if x.type=='BSDF_PRINCIPLED']
        if not bs: continue
        b=bs[0]; X=lambda k:t.nodes.new(k)
        g=X('ShaderNodeNewGeometry'); sp=X('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Normal'],sp.inputs[0]); ps=X('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Position'],ps.inputs[0])
        def nz(sc,lo,hi,r=.65):
            o=X('ShaderNodeTexNoise'); o.inputs['Scale'].default_value=sc; o.inputs['Detail'].default_value=8; o.inputs['Roughness'].default_value=r; t.links.new(g.outputs['Position'],o.inputs[0]); q=X('ShaderNodeMapRange'); t.links.new(o.outputs[0],q.inputs[0]); q.inputs[1].default_value=lo; q.inputs[2].default_value=hi; return q.outputs[0]
        def mt(op,a,c):
            o=X('ShaderNodeMath'); o.operation=op; o.use_clamp=True
            for i_,x in enumerate((a,c)):
                if isinstance(x,(int,float)): o.inputs[i_].default_value=x
                else: t.links.new(x,o.inputs[i_])
            return o.outputs[0]
        ao=X('ShaderNodeAmbientOcclusion'); ao.samples=6; ao.inputs['Distance'].default_value=.18; occ=mt('SUBTRACT',1.,ao.outputs['AO'])
        up=mt('MULTIPLY',mt('MULTIPLY',sp.outputs[2],1.),nz(3,.35,.65)); low=X('ShaderNodeMapRange'); t.links.new(ps.outputs[2],low.inputs[0]); low.inputs[1].default_value=1.25; low.inputs[2].default_value=.15; mud=mt('MULTIPLY',low.outputs[0],nz(4,.33,.6))
        f=mt('ADD',mt('ADD',mt('MULTIPLY',up,.45),mt('MULTIPLY',mud,.75)),mt('MULTIPLY',occ,.3)); f=mt('MULTIPLY',f,fl('dust',1))
        mx=X('ShaderNodeMix'); mx.data_type='RGBA'; t.links.new(f,mx.inputs[0]); mx.inputs[7].default_value=(.105,.09,.07,1); inp=b.inputs['Base Color']
        if inp.links: t.links.new(inp.links[0].from_socket,mx.inputs[6])
        else: mx.inputs[6].default_value=inp.default_value
        hs=X('ShaderNodeHueSaturation'); hs.inputs[2].default_value=fl('val',1); hs.inputs[1].default_value=fl('sat',1); hs.inputs[0].default_value=fl('hue',.5)
        if inp.links: t.links.new(mx.inputs[6].links[0].from_socket,hs.inputs[4]); t.links.new(hs.outputs[0],mx.inputs[6])
        t.links.new(mx.outputs[2],inp)
        r=b.inputs['Roughness']; mr=X('ShaderNodeMix'); t.links.new(f,mr.inputs[0]); mr.inputs[3].default_value=.95
        if r.links: t.links.new(r.links[0].from_socket,mr.inputs[2])
        else: mr.inputs[2].default_value=r.default_value
        t.links.new(mr.outputs[0],r)
src=open('/tmp/tp/stone.py').read(); src=src[src.index('# light: a low sun'):]; exec(src)
