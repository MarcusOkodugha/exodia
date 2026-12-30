# The room Exodia's plates and bar stand in (public/lift3d.js): what bare steel mirrors is what makes it steel. A photographed studio (Studio Small 03,
# Poly Haven, CC0, as in the npm package @pmndrs/assets) with the long lights of the Wrapped's plate (dish.py) set up in it: two beside each other behind the
# camera with a dark gap between, one overhead, a cold one at the right. Saved five times under each other, each softer than the one before, for smooth and duller steel.
#   python3 tools/things/room.py studio.npy      (the picture as an array of 256 x 512 x 3, linear light) writes public/things/room.webp
import numpy as np, sys, os
from PIL import Image
W, H = 256, 128; a = np.load(sys.argv[1]).astype(float)[:, :, :3]; a = a.reshape(H, 2, W, 2, 3).mean((1, 3)); a = np.roll(a, -int(.30 * W), 1)
g = a.mean(2, keepdims=True); a = np.clip(g + (a - g) * .35, 0, 7)
el = 90 - (np.arange(H) + .5) / H * 180; az = (np.arange(W) + .5) / W * 360 - 180; AZ, EL = np.meshgrid(az, el); low = np.clip((-EL - 2) / 14, 0, 1)[..., None]
a = a * .8 * (1 - .72 * low) + np.array([.030, .030, .032])
def lamp(az0, w, el0, el1, power, col=(1, 1, 1), soft=2.2):
    s = lambda d: 1 / (1 + np.exp(-np.clip(d / soft * 2.2, -40, 40))); m = s(w - np.abs((AZ - az0 + 180) % 360 - 180)) * s(EL - el0) * s(el1 - EL)
    return m[..., None] * power * np.array(col)
a += lamp(-17, 7, -4, 58, 4.6, (1, .985, .96)) + lamp(20, 3.6, -14, 44, 3.2, (.93, .97, 1.03)) + lamp(-10, 78, 66, 76, 4.2) + lamp(84, 9, -12, 42, 2.6, (.90, .96, 1.06)) + lamp(-100, 6, -10, 50, 1.8)
t, p = np.radians(EL).ravel(), np.radians(AZ).ravel(); D = np.c_[np.cos(t) * np.sin(p), np.sin(t), np.cos(t) * np.cos(p)].astype('f4'); area = np.cos(t).astype('f4'); src = a.reshape(-1, 3).astype('f4'); out = [a]
for s in (.075, .16, .32, .65):
    o = np.zeros_like(src)
    for i in range(0, len(D), 1024):
        w = np.exp((np.clip(D[i:i + 1024] @ D.T, -1, 1) - 1) / s ** 2) * area; o[i:i + 1024] = w @ src / w.sum(1, keepdims=True)
    out.append(o.reshape(H, W, 3))
A = np.concatenate(out); im = np.clip(np.sqrt(np.clip(A / 8, 0, 1)) * 255 + .5, 0, 255).astype('u1'); path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'things', 'room.webp')
Image.fromarray(im).save(path, lossless=True, method=6); print(os.path.getsize(path) // 1024, 'KB', im.shape)
if len(sys.argv) > 2: Image.fromarray(im).resize((768, 1920)).save(sys.argv[2])
