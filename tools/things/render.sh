# How public/things/*.webp were rendered: Blender as a Python module (pip install bpy), the models of public/things/SOURCES.md in /tmp/ob/glb,
# marks/ copied to /tmp/ob/fix. Then: python table.py /tmp/ob/final /tmp/ob/meta.txt
cd /tmp/bl; F=/tmp/ob/fix; G=/tmp/ob/glb
t(){ n=$1; shift; v/bin/python thing.py px=1400 s=56 n=$n fix=$F/$n.py "$@" 2>/tmp/ob/$n.err | grep "^META" >> /tmp/ob/meta.txt; cp /tmp/ob/r/$n.png /tmp/ob/final/$n.png; }
rm -f /tmp/ob/meta.txt
( t house f=$G/15f33b45.glb long=16 tall=7.8 axis=y t=2; t car f=$G/8568d9d1.glb long=4.29 t=2; t bus f=$G/1fceed1b.glb long=12.92 t=2 ; t boat f=$G/84f398b3.glb long=14 axis=flip t=2; t ship f=/tmp/ob/ship/ship.gltf long=56 yaw=25 axis=flip t=2 )&
( t tank f=$G/2577a4ec.glb long=9.77 t=2; t loco f=$G/109653d3.glb long=21.18 t=2; t a320 f=$G/8006237d.glb long=37.6 axis=flip t=2; t a380 f=$G/705b26ed.glb long=72.7 axis=x t=2; t sub f=$G/d89f6a3c.glb long=65 axis=flip yaw=25 ev=1.3 t=2 )&
wait; echo done >> /tmp/ob/meta.txt
