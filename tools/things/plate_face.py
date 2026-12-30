# The face of Exodia's own plates for the lift (public/lift3d.js): a relief worked out from real shapes, saved as the way each point faces and how
# bright its steel is. Built after real photos of cast steel plates (Marcus, 30 Dec: "Take a real bar and real plate to know how they look like"):
# a grainy cast floor, raised letters ground bright on top with dark feet, machined rim and hub. Exodia stands in the logo's own lettering
# (Source Serif 4, OFL, public/fonts/serif.woff2) with the hand below it (public/hamsa-512.png).
#   python3 tools/things/plate_face.py      writes public/things/face-20.webp and face-15.webp: three grey pictures side by side (x, y, brightness)
import numpy as np, sys, os, io
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur, zoom, map_coordinates
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); N = 2048; OUT = 1024; R = .2165  # the floor and what stands on it, out to the rim, metres
from fontTools.ttLib import TTFont
f = TTFont(f'{root}/public/fonts/serif.woff2'); f.flavor = None; b = io.BytesIO(); f.save(b)
def font(size, w):
    b.seek(0); t = ImageFont.truetype(io.BytesIO(b.read()), size)
    ax = t.get_variation_axes(); t.set_variation_by_axes([w if 'eight' in str(a['name']) else a['maximum'] if 'ptical' in str(a['name']) else a['default'] for a in ax]); return t
print(font(20, 600).get_variation_axes())
g = (np.arange(N) + .5) / N * 2 * R - R; X, Y = np.meshgrid(g, -g); r = np.hypot(X, Y); px = N / (2 * R)
def text(s, wide, w, size=700):
    t = font(size, w); x0, y0, x1, y1 = t.getbbox(s); im = Image.new('L', (x1 - x0 + 80, y1 - y0 + 80)); ImageDraw.Draw(im).text((40 - x0, 40 - y0), s, 255, font=t); k = wide / (x1 - x0); return np.asarray(im) / 255., k, (im.width / 2, im.height / 2)
def bent(s, wide, w, rad, turned=0.):
    """a word along a circle, its middle straight up (turned: radians clockwise)"""
    im, k, (cx, cy) = text(s, wide, w); a = np.arctan2(X, Y) - turned; a = (a + np.pi) % (2 * np.pi) - np.pi; u = a * rad / k + cx; v = (rad - r) / k + cy
    return map_coordinates(im, [v, u], order=1, cval=0)
def flat(im, k, x, y): return map_coordinates(im, [-(Y - y) / k + im.shape[0] / 2, (X - x) / k + im.shape[1] / 2], order=1, cval=0)
hand = np.asarray(Image.open(f'{root}/public/hamsa-512.png').convert('RGBA')).astype(float); ha = hand[..., 3] / 255.; hl = hand[..., :3].mean(2) / 255.
ys, xs = np.where(ha > .5); ha = ha[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; hl = hl[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; print('hand', ha.shape, np.percentile(hl[ha > .9], [5, 50, 95]))
def raised(m, high, edge):
    d = edt(m > .5) / px; t = np.clip(d / edge, 0, 1); return high * np.sqrt(1 - (1 - t) ** 2)
rng = np.random.default_rng(4); cast = sum(blur(rng.normal(size=(N, N)), s) * s * a for s, a in ((2.2, 1), (4.5, 1.1), (9, .5)))
for num in ('20', '15'):
    H = np.zeros((N, N)); top = np.zeros((N, N))
    marks = np.maximum(bent('Exodia', .205, 640, .157), 0)
    for side in (-1, 1):
        im, k, _ = text(num, .082, 640); marks = np.maximum(marks, flat(im, k, side * .134, -.004))
    k = .108 / ha.shape[0]; HM = flat(ha, k, 0, -.143); HL = flat(np.where(ha > .5, hl, np.median(hl[ha > .9])), k, 0, -.143)
    H = np.maximum(raised(marks, .0042, .0016), raised(HM, .0036, .0016)); top = np.maximum(marks, HM)
    med = np.median(hl[ha > .9]); lines = np.clip((HL - med - .10) / .15, 0, 1) * (blur(HM, 3) > .9); H -= blur(lines, 2.) * .0020 * (HM > .5)   # the hand's own lines, cut into it
    floor = 1 - blur((top > .5).astype(float), 2)
    # the floor swells to the rim and the hub in a curve
    f1 = np.clip((r - (R - .010)) / .010, 0, 1); f2 = np.clip((.074 - r) / .010, 0, 1); H = np.maximum(H, .0052 * (1 - np.sqrt(1 - f1 ** 2)) + .0040 * (1 - np.sqrt(1 - f2 ** 2)))
    H += cast * .000085 * floor * (1 - f1) + blur(rng.normal(size=(N, N)), 1.2) * .000012 * (1 - floor)
    gy, gx = np.gradient(H, 1 / px); nx, ny = -gx, gy; l = np.sqrt(nx ** 2 + ny ** 2 + 1); nx, ny = nx / l, ny / l
    ao = 1.
    for s, a in ((.0016, 1.0), (.0045, 1.0), (.010, .7)): ao = ao * np.clip(1 - a * np.clip(blur(H, s * px) - H, 0, None) / .0020, .18, 1)
    ground = np.clip((edt(top > .5) / px - .0009) / .0008, 0, 1); ground *= 1 - .75 * blur(lines, 1.5)
    tone = (.30 + .035 * np.clip(cast / cast.std(), -2, 2)) * floor + (.50 + .45 * ground) * (1 - floor); tone = np.clip(tone * ao, .02, 1)
    out = [np.asarray(Image.fromarray(np.clip(c * 255 + .5, 0, 255).astype('u1')).resize((OUT, OUT), Image.LANCZOS)) for c in (nx * .5 + .5, ny * .5 + .5, tone)]
    Image.fromarray(np.concatenate(out, 1)).save(f'{root}/public/things/face-{num}.webp', quality=82, method=6); print(num, os.path.getsize(f'{root}/public/things/face-{num}.webp') // 1024, 'KB')
