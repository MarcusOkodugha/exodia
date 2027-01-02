# The 911's rear lights switched on, as a picture of light alone that the stage lays over car.webp (48-plates.js): the bar burning through to
# nearly white, its red on the paint around it, the bloom a camera sees in the dark, and its red on the floor behind the car. What shines is
# found in car.webp itself, by its red. python lamps.py   (writes lamps.webp and, without the floor, bloom.webp in public/things; LAMP in 48-plates.js says where it lies)
import os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
here = os.path.dirname(os.path.abspath(__file__)); things = os.path.join(here, '../../public/things')
car = np.asarray(Image.open(os.path.join(things, 'car.webp')).convert('RGBA')).astype(np.float32) / 255; h, w = car.shape[:2]
LEFT, RIGHT, UP, DOWN = .5, 1.16, -.16, 1.2  # what of the car's picture it covers, its width and height being 1
x0, x1, y0, y1 = round(LEFT * w), round(RIGHT * w), round(UP * h), round(DOWN * h)
big = np.zeros((y1 - y0, x1 - x0, 4), np.float32); big[-y0:-y0 + h, :w - x0] = car[:, x0:]
r, g, b, a = (big[..., at] for at in range(4)); yy, xx = np.mgrid[:big.shape[0], :big.shape[1]]; X = (xx + x0) / w; Y = (yy + y0) / h
rear = (a > .9) & (X > .66) & (Y > .3) & (Y < .56)                       # the bar, the lamps at its ends and the one in the wing; not the reflectors low down
hot = np.clip((r - g - .42) / .3, 0, 1) * rear * (r > .72)               # lit already
glass = np.clip((r - g * 2.2 - .1) / .12, 0, 1) * rear * (g < .2) * (1 - hot)  # dark red glass: its lamp comes on too, not as strong
blur = lambda m, size: gaussian_filter(m, size * w)
lamp = blur(hot, .0008) + .32 * blur(glass, .0012)
core = np.clip(blur(hot, .0012) * 1.9 - .5, 0, 1)
near, mid, wide, far = blur(lamp, .004), blur(lamp, .011), blur(lamp, .028), blur(lamp, .062)
light = np.clip(lamp * .8 + near * .8 + mid * 1.1 + wide * 1.9 + far * 2.4, 0, 1)
pool = np.exp(-((X - .93) / .15) ** 2 - ((Y - .88) / .08) ** 2) * .27 * (1 - np.clip(a * 1.4 - .4, 0, 1) * (big[..., :3].max(2) > .05))  # on the floor behind it, never on the car
edge = np.minimum.reduce([(X - LEFT) / .05, (RIGHT - X) / .05, (Y - UP) / .08, (DOWN - Y) / .08]).clip(0, 1); edge = edge * edge * (3 - 2 * edge)
red = np.array([255, 26, 14]); heart = np.array([255, 214, 196])
rgb = red + (heart - red) * (core ** 1.3)[..., None] * .95
def save(name, alpha, wide):
    out = Image.fromarray(np.dstack([rgb, alpha * edge * 255]).clip(0, 255).astype(np.uint8)); out = out.resize((wide, round(wide * out.height / out.width)), Image.LANCZOS); path = os.path.join(things, name + '.webp')
    out.save(path, quality=82, alpha_quality=92, method=6); print(name, out.size, os.path.getsize(path)); return out
out = save('lamps', 1 - (1 - light) * (1 - pool), 1000); save('bloom', np.clip(near * .5 + mid * 1.1 + wide * 1.9 + far * 2.4, 0, 1), 300)
ys, xs = np.nonzero(hot > .5); print('middle', X[0, int(xs.mean())], Y[int(ys.mean()), 0])
if os.environ.get('SEE'):
    full = Image.new('RGBA', (x1, y1 - y0), (6, 6, 7, 255)); full.alpha_composite(Image.open(os.path.join(things, 'car.webp')).convert('RGBA'), (0, -y0)); full.alpha_composite(out.resize((x1 - x0, y1 - y0)), (x0, 0)); full.save(os.environ['SEE'])
