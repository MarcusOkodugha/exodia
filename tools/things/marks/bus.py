exec(open('/tmp/ob/fix/lib.py').read())
mats('bodi',(.42,.44,.47),.25,.75,1); mats('KACA',(.012,.014,.017),.04,0,1).inputs['Alpha'].default_value=1
mats('HITAM_GLOSS',(.01,.01,.011),.08,0,1); mats('hitam_dp',(.015,.015,.016),.6); mats('krum',(.7,.7,.72),.15,1)
mats('material',(.018,.018,.019),.75); mats('material_18',(.018,.018,.019),.75)
st=bpy.data.materials['krum']
for o in bpy.context.scene.objects:
    if o.type=='MESH' and 'pelek' in o.name: o.data.materials[0]=st
