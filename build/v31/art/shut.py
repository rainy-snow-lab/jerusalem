# Рисунки на железных шторах рынка: портреты собраны из старых фотографий и картин, перешедших в общественное достояние (список в README).
# python3 shut.py <папка с im_*.jpg> <tex/shut.webp>
import sys, numpy as np
from PIL import Image, ImageFilter, ImageOps
from scipy.ndimage import gaussian_filter as G, zoom
S, OUT = sys.argv[1:3]; W, H = 1024, 640; rg = np.random.default_rng(7)
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float)
def noise(sc, seed): r = np.random.default_rng(seed); n = G(r.normal(size=(H, W)), sc); return (n - n.min()) / (n.max() - n.min())
# имя: центр лица x, y и высота лица от подбородка до макушки в долях снимка (по ширине кадра 300), сдвиг на шторе, краски от тёмной к светлой, фон, второй фон
D = {
 'einstein':   dict(c=(166, 98), f=92, x=.50, pal='1b1f3b 3a4f8f e0533d f7a93b fdf0c4', bg='2aa7a0', b2='f2c14e', inv=0),
 'golda':      dict(c=(136, 118), f=112, x=.46, pal='2b1a3d 7a2e6b d9486e f6a57c fff1d6', bg='f3b92f', b2='e2603f', inv=0),
 'herzl':      dict(c=(160, 118), f=168, x=.55, pal='101d2c 1f4f72 3d9aa3 e9c46a fff3cf', bg='e76f51', b2='f4a261', inv=0),
 'montefiore': dict(c=(152, 146), f=118, x=.50, pal='1c1430 47306e b4457a f08a5d ffe9b8', bg='6a4c93', b2='1982c4', inv=0),
 'bialik':     dict(c=(142, 112), f=128, x=.42, pal='14213d 27548a 3f9b7a f2b632 fff6da', bg='c8553d', b2='588b8b', inv=0),
 'sholem':     dict(c=(204, 72), f=72, x=.53, pal='231942 5e548e be5a83 f2a65a fff0c9', bg='8ab17d', b2='e9c46a', inv=0),
 'benyehuda':  dict(c=(158, 182), f=236, x=.54, pal='0b2545 13519c 2d9cdb f2c94c fff8e1', bg='d7263d', b2='f46036', inv=0),
 'kook':       dict(c=(158, 105), f=150, x=.48, pal='14213d 2a6f97 4fb3a5 f2c14e fff4d2', bg='b5446e', b2='f49d37', inv=0)}
R = []
for q, (k, o) in enumerate(D.items()):
    im = ImageOps.exif_transpose(Image.open(f'{S}/im_{k}.jpg')).convert('L'); a = np.asarray(im, float) / 255; s = H * .66 / o['f']; a = zoom(a, s, order=3).clip(0, 1); a = G(a, s * .42)
    cx, cy = o['c'][0] * s, o['c'][1] * s; X0 = int(W * o['x'] - cx); Y0 = int(H * .47 - cy); g = np.full((H, W), np.nan); y0, x0 = max(0, Y0), max(0, X0); y1, x1 = min(H, Y0 + a.shape[0]), min(W, X0 + a.shape[1]); g[y0:y1, x0:x1] = a[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0]
    ins = ~np.isnan(g); face = g[int(H * .2):int(H * .75), int(W * o['x'] - H * .28):int(W * o['x'] + H * .28)]; lo, hi = np.nanpercentile(face, [3, 97]); v = np.clip((np.nan_to_num(g, nan=lo) - lo) / (hi - lo), 0, 1)
    v = v + (v - G(v, 26)) * .55; n1 = noise(5, q * 9 + 1); n2 = noise(60, q * 9 + 2); v = np.clip(v + (n1 - .5) * .05, 0, 1)
    # пять красок трафаретом, край чуть размыт, как у баллончика
    pal = [hx(c) for c in o['pal'].split()]; T = [.20, .42, .66, .90]; c = np.broadcast_to(pal[0], (H, W, 3)).copy()
    for t, p in zip(T, pal[1:]): m = G((v > t).astype(float), 1.3)[..., None]; c = c * (1 - m) + p * m
    # фон: две краски широкими мазками, вокруг портрета ореол
    yy, xx = np.mgrid[0:H, 0:W]; bg = hx(o['bg']); b2 = hx(o['b2']); st = 1 / (1 + np.exp(-((xx * .55 + yy) / 90 + (n2 - .5) * 9 - 6.4) * 3)); st = (np.sin((xx * .5 + yy * .9) / 74 + (n2 - .5) * 7) > .35).astype(float); st = G(st, 3)[..., None]; b = bg * (1 - st) + b2 * st
    e = ((xx - W * o['x']) / (H * .60)) ** 2 + ((yy - H * .50) / (H * .60)) ** 2; sh = ((xx - W * o['x']) / (H * .74)) ** 2 + ((yy - H * 1.02) / (H * .42)) ** 2; m = np.maximum(1 - e, 1 - sh) + (n1 - .5) * .22 + (n2 - .5) * .35; dx = np.minimum(xx - x0, x1 - 1 - xx) / 40.; m = np.clip(np.minimum(m * 7, np.where(ins, dx, -1)), 0, 1); m = G(m, 1.6)[..., None]
    halo = G((m[..., 0] > .3).astype(float), 13)[..., None]; b = b * (1 - halo * .55) + hx('fff6e0') * halo * .55; c = b * (1 - m) + c * m
    # брызги, подтёки, выцветание, планки шторы
    for _ in range(170): x, y, r = rg.integers(0, W), rg.integers(0, H), rg.exponential(2.2) + .6; mm = (xx[max(0, y - 14):y + 14, max(0, x - 14):x + 14] - x) ** 2 + (yy[max(0, y - 14):y + 14, max(0, x - 14):x + 14] - y) ** 2 < r * r; c[max(0, y - 14):y + 14, max(0, x - 14):x + 14][mm] = pal[rg.integers(0, 5)]
    for _ in range(9): x, y, l, w = rg.integers(20, W - 20), rg.integers(int(H * .3), int(H * .8)), rg.integers(40, 170), rg.integers(2, 5); seg = c[y:y + l, x:x + w]; seg[:] = seg * .25 + c[y, x] * .75
    c = c * (.86 + .2 * noise(24, q + 70)[..., None]); ph = (yy / H * 26) % 1; sl = .80 + .30 * np.sin(ph * np.pi) ** .8 - .34 * (ph < .10) + .10 * ((ph > .2) & (ph < .34)); c = c * sl[..., None]; rub = noise(2.2, q + 40) > .80 - .10 * (ph < .3); c[rub] = c[rub] * .75 + np.array([120, 122, 122]) * .25 * sl[rub][:, None]
    R.append(Image.fromarray(np.clip(c, 0, 255).astype('uint8')).resize((512, 512), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 2)))
O = Image.new('RGB', (2048, 1024)); [O.paste(r, (i // 2 * 512, i % 2 * 512)) for i, r in enumerate(R)]; O.save(OUT, quality=86, method=6); import os; print(O.size, os.path.getsize(OUT))
pv = Image.new('RGB', (1640, 512 * 1)); [pv.paste(r.resize((400, 250)), (i % 4 * 410, i // 4 * 256)) for i, r in enumerate(R)]; pv.save('/tmp/shut.jpg')
