import numpy as np
def tex(i,fn):
    w,h=i.size; a=np.empty(w*h*4,dtype=np.float32); i.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1].copy(); fn(a); i.pixels.foreach_set(a[::-1].ravel()); i.update()
def box(a,x0,y0,x1,y1): h,w=a.shape[:2]; return a[int(y0*h):int(np.ceil(y1*h)),int(x0*w):int(np.ceil(x1*w)),:3]
def mats(m,col=None,rough=None,metal=None,coat=None,plain=False):
    M=bpy.data.materials.get(m); t=M.node_tree; b=[x for x in t.nodes if x.type=='BSDF_PRINCIPLED'][0]
    def put(k,v):
        s=b.inputs[k]
        for l in list(s.links): t.links.remove(l)
        s.default_value=v
    if col: put('Base Color',(*col,1))
    if rough is not None: put('Roughness',rough)
    if metal is not None: put('Metallic',metal)
    if coat is not None: put('Coat Weight',coat)
    if plain:
        for l in list(b.inputs['Normal'].links): t.links.remove(l)
    return b
def hide(fn):
    for o in bpy.context.scene.objects:
        if o.type=='MESH' and fn(o,[m.name if m else '' for m in o.data.materials]): o.hide_render=True
