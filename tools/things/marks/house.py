exec(open('/tmp/ob/fix/lib.py').read())
hide(lambda o,m:'ground' in m)
for o in bpy.context.scene.objects:
    if o.type=='MESH' and 'mainDoor' in [m.name for m in o.data.materials]:
        z=[(o.matrix_world@Vector(c)).z for c in o.bound_box]; print('DOOR',max(z)-min(z))
