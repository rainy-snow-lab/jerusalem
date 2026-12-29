# Записки в Стене Плача: ищет швы кладки на картах высот 91h–96h и раскладывает по ним записки. Печатает строку для js/small.js.
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter as G
S = '../../pack/src/tex/ph'; r = np.random.default_rng(3); H = 19.02; PW = 9.87; out = []
for c in range(6):
    h = np.asarray(Image.open(f'{S}/{91 + c}h.jpg').convert('L'), float); n, m = h.shape; y = (n - 1 - np.arange(n)) / n * H
    d = h - G(h, 6); gx = np.abs(np.gradient(G(h, 1), axis=1)); gy = np.abs(np.gradient(G(h, 1), axis=0)); vert = G(gx * PW / m, 2) > G(gy * 1., 2) * .9
    rows = np.where((y > .35) & (y < 2.15))[0]; w = np.clip(-d[rows] - 22, 0, 60) * np.exp(-((y[rows] - 1.35) / .55) ** 2)[:, None]; w = w * (.25 + 1.5 * (G(r.random(w.shape), (2, 9)) - .5 > .004)); p = (w / w.sum()).ravel()
    for i in r.choice(p.size, 230, p=p, replace=False): a, b = divmod(i, m); out.append((c, int((b + .5) / m * 999), int(round((y[rows[a]] - H / n / 2 + r.normal() * .004) * 1000)), int(vert[rows[a], b])))
D = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'; e = lambda v: D[v >> 6] + D[v & 63]
print(''.join(D[c * 2 + o] + e(u) + e(z) for c, u, z, o in out))
