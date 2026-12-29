exec(open('/tmp/ob/fix/lib.py').read())
# silver: metal flakes under a clear lacquer. Its badge, the names and the wheels' caps have no logo left
def silver():
    M=bpy.data.materials['Material.024']; t=M.node_tree; n=t.nodes; L=t.links; b=[x for x in n if x.type=='BSDF_PRINCIPLED'][0]
    for k in ('Base Color','Roughness','Metallic','Normal'):
        for l in list(b.inputs[k].links): L.remove(l)
    b.inputs['Base Color'].default_value=(.56,.57,.585,1); b.inputs['Metallic'].default_value=.92; b.inputs['Roughness'].default_value=.3; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.03
    co=n.new('ShaderNodeTexCoord'); v=n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=2600; L.new(co.outputs['Object'],v.inputs['Vector']); r=n.new('ShaderNodeMapRange'); r.inputs[3].default_value=.24; r.inputs[4].default_value=.38; L.new(v.outputs['Color'],r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness'])
silver()
mats('Material.030',(.05,.05,.052),.4,.3)  # its brakes: dark, not yellow
mats('Material.025',(.42,.43,.44),.25,1)
hide(lambda o,m:o.name[7:] in ('148','150') or ('Material.031' in m and max(o.dimensions)<1.2 and min(sorted(o.dimensions)[1:])>.05*o.dimensions.z and o.name[7:] in ('171','193','217','237')) or 'Material.053' in m)
# its tyres were a rough mesh, black on black: our own, turned to the same size, rubber you can see against the dark
def tyres():
    bpy.context.view_layer.update(); m=bpy.data.materials.new('rubber'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.03,.03,.031,1); b.inputs['Roughness'].default_value=.55
    for o in list(bpy.context.scene.objects):
        if o.type!='MESH' or 'Material.036' not in [x.name for x in o.data.materials]: continue
        P=[o.matrix_world@v.co for v in o.data.vertices]; lo=[min(p[i] for p in P) for i in range(3)]; hi=[max(p[i] for p in P) for i in range(3)]; x,y,z=[(a+c)/2 for a,c in zip(lo,hi)]; w=(hi[0]-lo[0])/2; R=(hi[2]-lo[2])/2; o.hide_render=True; r0=R*.80
        prof=[(r0,-w*.93),(r0+.02*R,-w*.975)]+[(R*q,-w*k) for q,k in ((.86,1.0),(.865,.985),(.875,.985),(.88,1.0),(.92,.99),(.955,.955),(.98,.90),(.993,.83),(1,.74))]
        for c in (-.42,0,.42): prof+=[(R,w*(c-.045)),(R*.978,w*(c-.04)),(R*.978,w*(c+.04)),(R,w*(c+.045))]
        prof+=[(q,-k) for q,k in reversed(prof[:11])]; N=160; V=[]; F=[]; n=len(prof)
        for i in range(N):
            a=2*math.pi*i/N; V+=[(x+k,y+q*math.cos(a),z+q*math.sin(a)) for q,k in prof]
        for i in range(N): F+=[(i*n+j,((i+1)%N)*n+j,((i+1)%N)*n+j+1,i*n+j+1) for j in range(n-1)]
        me=bpy.data.meshes.new('tyre'); me.from_pydata(V,[],F); me.materials.append(m)
        for p in me.polygons: p.use_smooth=True
        t=bpy.data.objects.new('tyre',me); bpy.context.scene.collection.objects.link(t); e=t.modifiers.new('e','EDGE_SPLIT'); e.split_angle=math.radians(40)
tyres()
