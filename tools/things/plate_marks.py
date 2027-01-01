# What stands raised on Exodia's plates in the lift (public/lift3d.js): Exodia in the logo's own lettering (Source Serif 4, OFL, public/fonts/serif.woff2), the weight,
# and the hand of the logo (public/hamsa-512.png), as outlines. lift3d.js makes them as thick as the letters of the Wrapped's plate (dish.py).
#   python3 tools/things/plate_marks.py       writes public/things/marks.json: what stands on all of them and each one's number, the outlines [outer edge, holes...], each a row x, y, x, y in tenths of a millimetre
import numpy as np, os, json, io
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from skimage.measure import find_contours, approximate_polygon
from scipy.ndimage import gaussian_filter as blur, zoom
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); f = TTFont(f'{root}/public/fonts/serif.woff2'); print({a.axisTag: (a.minValue, a.maxValue) for a in f['fvar'].axes})
f = instantiateVariableFont(f, {a.axisTag: 700 if a.axisTag == 'wght' else a.minValue if a.axisTag == 'opsz' else a.defaultValue for a in f['fvar'].axes})
b = io.BytesIO(); f.flavor = None; f.save(b)
def word(s, wide, space=0):
    """the letters' outer edges, traced from a large drawing of them (the font's own outlines lie over each other)"""
    b.seek(0); t = ImageFont.truetype(b, 900); x = 100.; im = Image.new('L', (900 * len(s), 1300)); d = ImageDraw.Draw(im); at = []
    for ch in s: at.append(x); d.text((x, 100), ch, 255, font=t); x += t.getlength(ch) + space
    cs = [approximate_polygon(c, .55)[:-1][:, ::-1] * [1, -1] for c in find_contours(np.asarray(im) / 255., .5)]; cs = [c for c in cs if len(c) > 3 and abs(area(c)) > 60]
    cs = [np.concatenate([np.linspace(p, q, max(1, int(np.hypot(*(q - p)) / 40)) , endpoint=False) for p, q in zip(c, np.roll(c, -1, 0))]) for c in cs]
    pts = np.concatenate(cs); lo, hi = pts.min(0), pts.max(0); k = wide / (hi[0] - lo[0]); mid = (lo + hi) / 2; return [(c - mid) * k for c in cs]
area = lambda c: .5 * np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1])
def inside(p, c):
    x, y = p; a, b = c, np.roll(c, -1, 0); m = (a[:, 1] > y) != (b[:, 1] > y); d = b[:, 1] - a[:, 1]; d[d == 0] = 1e-12; return (np.sum(m & (x < (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / d + a[:, 0])) % 2) == 1
def shapes(cs):
    cs = sorted(cs, key=lambda c: -abs(area(c))); deep = [sum(inside(c[0], d) for d in cs[:i]) for i, c in enumerate(cs)]; out = []
    for i, c in enumerate(cs):
        if deep[i] % 2 == 0: out.append([c if area(c) > 0 else c[::-1]] + [d if area(d) < 0 else d[::-1] for j, d in enumerate(cs) if deep[j] == deep[i] + 1 and inside(d[0], c)])
    return out
def bend(c, r): a = c[:, 0] / r; q = r + c[:, 1]; return np.c_[q * np.sin(a), q * np.cos(a)]
im = np.asarray(Image.open(f'{root}/public/hamsa-512.png').convert('RGBA')).astype(float); al = im[..., 3] / 255; lum = im[..., :3].mean(2) / 255; med = np.median(lum[al > .9]); solid = np.where(al > .5, al, al) * 1.
lines = np.clip((lum - med - .08) / .12, 0, 1) * (al > .5); H = zoom(blur(al, .8) - 0.0, 2, order=1) - 1.0 * zoom(blur(lines, .9), 2, order=1); H = np.pad(H, 4)
ys, xs = np.where(zoom(al, 2, order=1) > .5); cx, cy, hi = (xs.min() + xs.max()) / 2 + 4, (ys.min() + ys.max()) / 2 + 4, ys.max() - ys.min(); k = .098 / hi; hand = []
for c in find_contours(H, .5):
    c = approximate_polygon(c, .7)[:-1]
    if len(c) > 3 and abs(area(c)) > 90: hand.append(np.c_[(c[:, 1] - cx) * k, -(c[:, 0] - cy) * k + -.147])
out = {'all': shapes([bend(c, .160) for c in word('Exodia', .196, 22)]) + shapes(hand)}
# every plate has its number (Marcus, 1 Jan: "What is this new plate?": the small ones had none), all drawn as large as on a 20; lift3d.js makes them as small as the plate is. How wide, and how far from the middle
NUMBER = {'20': (.084, .134), '15': (.084, .134), '10': (.080, .134), '5': (.046, .134), '2.5': (.096, .142), '1.25': (.104, .149)}
for n, (wide, mid) in NUMBER.items(): out[n] = [x for side in (-1, 1) for x in shapes([c + [side * mid, 0] for c in word(n, wide, 10)])]
out = {n: [[np.round(c * 1e4).astype(int).ravel().tolist() for c in x] for x in s] for n, s in out.items()}
p = f'{root}/public/things/marks.json'; json.dump(out, open(p, 'w'), separators=(',', ':')); print(os.path.getsize(p) // 1024, 'KB', [len(x) for x in out.values()])
import sys
if len(sys.argv) > 1:
    i = Image.new('L', (1000, 1000)); d = ImageDraw.Draw(i)
    for x in out['all'] + out[sys.argv[2] if len(sys.argv) > 2 else '20']:
        for j, c in enumerate(x): d.polygon([(500 + c[a] * .22, 500 - c[a + 1] * .22) for a in range(0, len(c), 2)], fill=0 if j else 255)
    i.save(sys.argv[1])
