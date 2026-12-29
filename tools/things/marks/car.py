exec(open('/tmp/ob/fix/lib.py').read())
hide(lambda o,m:'material_0' in m)
b=mats('paint',(.30,.006,.008),.3,0,1); mats('plate',(.6,.6,.58),.5,plain=True)
for m in bpy.data.materials:
    if m.name=='coat': print('COAT',[ (k.name,k.default_value) for k in m.node_tree.nodes['Principled BSDF'].inputs if k.name in('Alpha','Roughness')])
