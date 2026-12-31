# How public/things/*.webp were rendered: Blender as a Python module (pip install bpy), the models of public/things/SOURCES.md in /tmp/ob/glb,
# marks/ copied to /tmp/ob/fix. Then: python table.py /tmp/ob/final /tmp/ob/meta.txt
cd /tmp/bl; F=/tmp/ob/fix; G=/tmp/ob/glb
t(){ n=$1; shift; v/bin/python thing.py px=1400 s=56 n=$n fix=$F/$n.py "$@" 2>/tmp/ob/$n.err | grep "^META" >> /tmp/ob/meta.txt; cp /tmp/ob/r/$n.png /tmp/ob/final/$n.png; }
rm -f /tmp/ob/meta.txt
( t bus f=$G/1fceed1b.glb long=12.92 t=2; )&
wait; echo done >> /tmp/ob/meta.txt
# The tank and the temple, in the light and from the height of a new game (sky: polyhaven drackenstein_quarry_puresky 2k as /tmp/tp/sky.hdr, stone: SOURCES.md, 4k, in /tmp/tp/tex)
# python temple.py .015 && python stone.py sprite=1 s=40 px=1700 el=5 lens=70 dist=31 az=236 tz=3.0 tx=.2 ty=-.2 asp=.74 saz=296 sel=36 sky=.33 sun=8 bump=.55 o=/tmp/tp/s_temple.png > /tmp/tp/s2.log
# python tank.py sprite=1 s=48 px=1500 el=6 lens=80 asp=.6 hy=3 hx=8 cut=0 bodyz=.0 tz=1.3 sky=.5 f=<T-10M> long=10.29 turn=0 az=231 dist=25 saz=298 sel=40 sun=7.5 val=.55 sat=.7 hue=.525 dust=.8 o=/tmp/tp/s_tank.png > /tmp/tp/s1.log
# python crop.py tank s_tank.png s1.log 8.1 0 <out>; python crop.py temple s_temple.png s2.log 13 1 <out>   (their META lines go to table.py)
# The plate: studio.exr is hdri/studio of the npm package @pmndrs/assets. python dish.py turn 56 0 12 <out> makes plate.webp (flat 64 0 14 plates.webp, still the older one: nothing of the letters is seen there), then python dish_sheet.py <out>
# The car: C='f=<scene.gltf of SOURCES.md> yaw=-36 px=3200 rough=.33 flake=.06 sky=.12 paint=.52 ev=.1 strip=.727,.711,.807,.703,.0095'; python car.py $C o=car.png s=96 lamp=.8; python car.py $C o=lamps.png s=24 lamp=3 only=1; python glow.py car.png lamps.png out.png .9; then to 2400 wide and a light unsharp mask
