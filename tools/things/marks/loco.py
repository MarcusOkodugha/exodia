exec(open('/tmp/ob/fix/lib.py').read())
hide(lambda o,m: 'Material' in m or 'material_0' in m or ('White' in m and o.name in('Object_189','Object_187','Object_164','Object_166','Object_185','Object_170','Object_168','Object_111')) or o.name in('Object_176','Object_177'))
mats('Body',(.004,.035,.075),.28,0,.6); mats('Wheels',(.03,.028,.026),.55,.4)
