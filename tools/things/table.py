# The rendered pictures (thing.py) become public/things/*.webp, and the lines of THINGS in public/js/50-weighs.js.
#   python3 table.py <folder with name.png> <file with the META lines>
import json, os, re, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '../..')
SAID = [  # kg, picture, one, many, soft (how much it gives on its springs), about
    (1379, 'car', 'a car', 'cars', .03, 0), (11500, 'boat', 'a sailing boat', 'sailing boats', .004, 0), (19500, 'bus', 'a full coach', 'full coaches', .022, 0),
    (42600, 'a320', 'a passenger plane', 'passenger planes', .02, 0), (57000, 'tank', 'a tank', 'tanks', .02, 0), (101000, 'loco', 'a locomotive', 'locomotives', .01, 0),
    (150000, 'house', 'a whole house', 'houses', .003, 1), (277000, 'a380', 'the biggest passenger plane there is', 'of the biggest passenger planes', .014, 0),
    (560000, 'a380', 'the biggest passenger plane, full', 'of the biggest passenger planes, full', .014, 0), (1210000, 'ship', 'a ship as heavy as Vasa', 'ships as heavy as Vasa', .003, 0),
    (1690000, 'sub', 'a submarine', 'submarines', .003, 0)]
def faded(picture):  # its shadow dies out before the picture's edge: cut off there it was a line on the floor
    a = np.array(picture.convert('RGBA')); h, w = a.shape[:2]; y, x = np.mgrid[:h, :w]; near = np.minimum(np.minimum(x, w - 1 - x) / (w * .12), np.minimum(y, h - 1 - y) / (h * .14)).clip(0, 1); near = near * near * (3 - 2 * near)
    shadow = (a[..., :3].max(2) < 14) & (a[..., 3] < 235); a[..., 3] = np.where(shadow, a[..., 3] * near, a[..., 3]); return Image.fromarray(a)
meta = {}
for line in open(sys.argv[2]):
    if line.startswith('META'):
        one = json.loads(line[5:]); meta[one['n']] = one
rows = []
for kg, name, one, many, soft, about in SAID:
    if name not in meta: continue
    m = meta[name]; picture = faded(Image.open(os.path.join(sys.argv[1], name + '.png'))); picture.save(os.path.join(root, 'public/things', name + '.webp'), quality=70 if name == 'ship' else 84, alpha_quality=90, method=6)
    high = m['sprite'] * picture.height / picture.width
    rows.append(f"  {{ kg: {kg}, one: '{one}', many: '{many}', picture: '{name}', sprite: {m['sprite']}, foot: {m['foot']}, wide: {m['wide']}, deep: {m['deep']}, high: {round(high, 2)}, low: {round(high * (1 - m['foot'][1]), 2)}, soft: {soft}{', about: true' if about else ''} }}")
path = os.path.join(root, 'public/js/50-weighs.js'); text = open(path).read(); text = re.sub(r'const THINGS = \[\n.*?\n\];', lambda _: 'const THINGS = [\n' + ',\n'.join(rows) + '\n];', text, flags=re.S); open(path, 'w').write(text); print(len(rows))
