# Голоса города: записи с Freesound (CC0, CC BY) -> короткие mp3 в base64, каждый звук отдельным файлом, игра берёт их по мере надобности.
# python3 voices.py <папка с {номер}.flac> <папка snd игры>
import numpy as np, subprocess, json, base64, os, sys
A, OUT = sys.argv[1:3]; SR = 32000
def rd(i, a, b, af):
    c = ['ffmpeg', '-v', 'error', '-ss', str(a), '-t', str(b - a), '-i', f'{A}/{i}.flac', '-ac', '1', '-ar', str(SR)] + (['-af', af] if af else []) + ['-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).copy()
def level(x, rms):  # громкость по среднему, пики мягко прижаты
    x = x - x.mean(); x = x * 10 ** (rms / 20) / np.sqrt((x ** 2).mean() + 1e-12); return np.tanh(x * 1.05) / 1.05 * .92
def loop(x, f, pad=.25):
    n = int(f * SR); L = len(x) - n; t = np.linspace(0, np.pi / 2, n); y = x[:L].copy(); y[:n] = x[:n] * np.sin(t) + x[L:] * np.cos(t); p = int(pad * SR); return np.concatenate([y[-p:], y, y[:p]]), [pad, round(pad + L / SR, 4)]
def put(k, x, br, lp=None):
    d = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{br}k', '-write_xing', '0', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    json.dump({'d': base64.b64encode(d).decode(), **({'l': lp} if lp else {})}, open(f'{OUT}/v_{k}.b64.json', 'w')); print(k, f'{len(x)/SR:.1f} с, {len(d)//1000} КБ, пик {abs(x).max():.2f}')
def one(k, i, a, b, rms=-19, af=None, br=56, fi=.01, fo=.3):
    x = level(rd(i, a, b, af), rms); n, m = int(fi * SR), int(fo * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5; put(k, x, br)
def lop(k, i, a, b, rms=-22, af=None, br=48, f=1.5): x, l = loop(level(rd(i, a, b, af), rms), f); put(k, x, br, l)
EV = 'dynaudnorm=f=500:g=21:m=12'
one('muez1', 506830, 0, 62, af='highpass=140', fi=.6, fo=4)
one('muez2', 524350, 3, 72, af='highpass=180,afftdn=nr=12:nf=-38,volume=4,alimiter=limit=.24:level=0,' + EV, fi=1.5, fo=5)
one('siren', 524351, .3, 28.6, rms=-20, af='highpass=220,lowpass=5200,afftdn=nr=16:nf=-45,' + EV, fi=2.5, fo=4)
one('pilgrim', 50421, 0, 56, rms=-17, af='highpass=110', fi=.8, fo=3)
one('shofar1', 435886, 0, 3.7, rms=-15, fo=.4); one('shofar2', 435887, 0, 17.5, rms=-17, fo=.8); one('shofar3', 435889, 0, 22.3, rms=-17, fo=.8)
one('cry1', 51389, 0, 6.6, rms=-17, af='highpass=130', fi=.05, fo=.15); one('cry2', 51389, 7, 13.9, rms=-17, af='highpass=130', fi=.05, fo=.3)
one('swift1', 512467, 1, 13.8, rms=-20, af='highpass=1800,afftdn=nr=10', fi=.8, fo=1.5); one('swift2', 478455, .5, 11.5, rms=-21, af='highpass=1800,afftdn=nr=10', fi=.5, fo=1.5)
one('shutter', 524695, 12.6, 16.9, rms=-18, af='highpass=70', fo=.4)
lop('souk', 524356, 3, 45.5, af='highpass=120,afftdn=nr=8:nf=-50,' + EV); lop('pray', 524354, 5, 56, af='highpass=110,afftdn=nr=8:nf=-50,' + EV)
lop('kids', 52039, 0, 23.8, af='highpass=200,' + EV); lop('dice', 167566, 1, 29, rms=-24, af='highpass=100', f=.6)
