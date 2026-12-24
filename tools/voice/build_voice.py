"""Records the storyteller: every spoken line of the games -> assets/voice/voice.bin + index.json

  python tools/voice/build_voice.py [work folder]

Needs Windows 10/11 (its built-in voices), Python with numpy and scipy, and ffmpeg. No internet.
The lines come from tools/voice/lines.json (see docs/ENGINE.md for how to collect them again).
To use another narrator, put <id>.wav files made any other way into <work>/raw and run again with --pack.
"""
import io, json, os, re, subprocess, sys
from multiprocessing.pool import ThreadPool
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, lfilter

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
WORK = args[0] if args else os.path.join(ROOT, '.dev', 'voice')
RAW = os.path.join(WORK, 'raw'); os.makedirs(RAW, exist_ok=True)
data = json.load(io.open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))
SR = 16000

# ---------------------------------------------------------------- who says what
STYLE = {
    'story': ('Zira', 'pitch="+8%" range="+45%" rate="-7%"'), 'word': ('Zira', 'pitch="+6%" rate="-28%"'), 'short': ('Zira', 'pitch="+8%" range="+45%" rate="-15%"'),
    'kid': ('Zira', 'pitch="+26%" range="+60%" rate="+2%"'), 'pirate': ('David', 'pitch="-6%" range="+70%" rate="+2%"'), 'granny': ('Zira', 'pitch="-14%" range="+30%" rate="-16%"'),
    'prof': ('Mark', 'pitch="+4%" range="+35%" rate="-6%"'), 'king': ('David', 'pitch="-16%" range="+50%" rate="-10%"'), 'monster': ('Mark', 'pitch="-12%" range="+80%" rate="-8%"')
}
WHO = {"Hi! I'm Pebble. Let's play!": 'kid', 'Ahoy! I am Captain Flip!': 'pirate', 'Hello, little one! Granny Snow loves this game.': 'granny', 'I am Professor Frost. I think ahead. Do you?': 'prof', 'I am King Icicle, the best hopper of all!': 'king',
       'Yum yum!': 'monster', 'Mmm, delicious!': 'monster', 'That was tasty!': 'monster'}
SAY = {'Roly': '<phoneme alphabet="ipa" ph="ˈroʊli">Roly</phoneme>', 'yoyo': 'yo-yo', 'dino': '<phoneme alphabet="ipa" ph="ˈdaɪnoʊ">dino</phoneme>', 'mop': 'mop'}
def ssml(text, group):
    single = ' ' not in text and len(text) < 13
    who = WHO.get(text) or ('word' if single else 'short' if len(text) < 17 else 'story')
    body = text.replace('&', '&amp;').replace('<', '&lt;')
    for w in SAY: body = re.sub(r'\b%s\b' % w, SAY[w], body)
    v, p = STYLE[who]
    return v, '<prosody %s>%s</prosody>' % (p, body)

# ---------------------------------------------------------------- letter sounds. kind, IPA, seconds
PH = {'s': ('noise', 's', .75), 'f': ('noise', 'f', .7), 'sh': ('noise', 'ʃ', .7), 'z': ('mix', 'z', .7), 'v': ('mix', 'v', .65),
      'm': ('hum', 'm', .7), 'n': ('hum', 'n', .7), 'l': ('hum', 'l', .6), 'r': ('hum', 'ɹ', .55),
      'a': ('hum', 'æ', .36), 'e': ('hum', 'ɛ', .34), 'i': ('hum', 'ɪ', .34), 'o': ('hum', 'ɑ', .36), 'u': ('hum', 'ʌ', .34),
      't': ('stop', 'tə', .022), 'p': ('stop', 'pə', .024), 'k': ('stop', 'kə', .022), 'c': ('stop', 'kə', .022), 'ck': ('stop', 'kə', .022),
      'b': ('stop', 'bə', .09), 'd': ('stop', 'də', .085), 'g': ('stop', 'gə', .09), 'j': ('stop', 'dʒə', .075), 'w': ('stop', 'wə', .15), 'y': ('stop', 'jə', .15), 'qu': ('stop', 'kwə', .12),
      'ch': ('as is', 'tʃ', 0), 'x': ('as is', 'ks', 0), 'h': ('breath', 'ʌ', .3)}

jobs, index = [], {}
for n, (text, group) in enumerate(data['lines']):
    v, s = ssml(text, group); jobs.append({'id': 'L%04d' % n, 'voice': v, 'ssml': s, 'text': text})
for g in data['phonemes']:
    jobs.append({'id': 'P_' + g, 'voice': 'Zira', 'ssml': '<prosody pitch="+8%%"><phoneme alphabet="ipa" ph="%s">x</phoneme></prosody>' % PH[g][1], 'text': '/' + g + '/'})
if '--pack' not in sys.argv:
    last = os.path.join(WORK, 'jobs.json'); old = {}
    if os.path.exists(last): old = {j['id']: (j['voice'], j['ssml']) for j in json.load(io.open(last, encoding='utf-8'))}
    todo = [j for j in jobs if old.get(j['id']) != (j['voice'], j['ssml']) or not os.path.exists(os.path.join(RAW, j['id'] + '.wav'))]
    print('%d of %d lines are new or changed' % (len(todo), len(jobs))); running = []
    for k in range(4 if todo else 0):                                        # four speakers at once
        if not todo[k::4]: continue
        f = os.path.join(WORK, 'jobs%d.json' % k); io.open(f, 'w', encoding='utf-8').write(json.dumps(todo[k::4], ensure_ascii=False))
        running.append(subprocess.Popen(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', os.path.join(HERE, 'speak.ps1'), '-List', f, '-Out', RAW]))
    if any(q.wait() for q in running): raise SystemExit('speaking failed')
    io.open(last, 'w', encoding='utf-8').write(json.dumps(jobs, ensure_ascii=False))

# ---------------------------------------------------------------- sound shaping
def load(i):
    r, x = wavfile.read(os.path.join(RAW, i + '.wav')); x = x.astype(float) / 32768
    if x.ndim > 1: x = x[:, 0]
    if r != SR: raise SystemExit('expected %d Hz, got %d' % (SR, r))
    return x
def frames(x, ms=10): n = SR * ms // 1000; return np.array([np.sqrt((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, max(1, len(x) - n), n)])
def trim(x, th=.004, pre=.02, post=.05):
    e = frames(x); on = np.where(e > th)[0]
    if not len(on): return x
    return x[max(0, int(on[0] * .01 * SR - pre * SR)):int((on[-1] + 1) * .01 * SR + post * SR)]
def fade(x, a=.004, b=.02):
    x = x.copy(); n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5; return x
HP = butter(2, 85, 'high', fs=SR, output='sos'); HI = butter(1, 2600, 'high', fs=SR, output='sos')
def polish(x): x = sosfilt(HP, x); return x + .45 * sosfilt(HI, x)          # less rumble, a little more sparkle
def loud(x, target=.125, top=.93):
    e = frames(x, 30); act = e[e > e.max() * .25]; x = x * (target / np.sqrt((act ** 2).mean()))
    a = np.abs(x); k = .62; y = np.where(a > k, k + (top - k) * np.tanh((a - k) / (top - k)), a); return np.sign(x) * y  # soft limiter
rng = np.random.RandomState(4)
def steady(x):
    e = frames(x); on = np.where(e > e.max() * .5)[0]; a, b = on[0] * .01, (on[-1] + 1) * .01; m = (a + b) / 2; w = max(.05, (b - a) * .55); return x[int((m - w / 2) * SR):int((m + w / 2) * SR)]
def noise_like(x, sec):                                                      # endless noise with the same colour
    n = 256; w = np.hanning(n); mag = np.sqrt(np.mean([np.abs(np.fft.rfft(x[i:i + n] * w)) ** 2 for i in range(0, len(x) - n, 64)], 0)); mag = np.convolve(np.pad(mag, 2, 'edge'), np.ones(5) / 5, 'valid'); out = np.zeros(int(sec * SR) + n)
    for i in range(0, len(out) - n, 64): out[i:i + n] += np.fft.irfft(mag * np.exp(2j * np.pi * rng.rand(len(mag))), n) * w
    out = out[:int(sec * SR)]; return out * np.sqrt((x ** 2).mean() / (out ** 2).mean())
def period(x):
    y = x - x.mean(); a = np.correlate(y, y, 'full')[len(y) - 1:]; lo, hi = SR // 330, SR // 120; return lo + int(np.argmax(a[lo:hi]))
def hum_like(x, sec):                                                        # repeat whole pitch periods, cross-fading, so there is no buzz
    T = period(x); level = np.sqrt((x ** 2).mean()); grain = 2 * T; w = np.hanning(grain + 1)[:grain]; N = int(sec * SR); out = np.zeros(N + 2 * grain); norm = np.zeros_like(out); span = len(x) - grain - T; pos = 0; k = 0
    while pos < N:
        want = int((.5 - .5 * np.cos(np.pi * (k * .09 % 2))) * max(1, span - T)); best = max(range(want, min(span, want + T)), key=lambda q: np.dot(x[q:q + grain], ref) if k else 0) if span > T else 0
        g = x[best:best + grain]; g = g * level / (np.sqrt((g ** 2).mean()) + 1e-9); out[pos:pos + grain] += g * w; norm[pos:pos + grain] += w; ref = np.roll(g, -T) * 1.0; ref[-T:] = g[-T:]; pos += T + (rng.randint(-1, 2) if k % 3 == 0 else 0); k += 1
    return (out / np.maximum(norm, .3))[:N]
def breath(x, sec):                                                          # /h/: the mouth shape of a vowel, but whispered
    y = x * np.hanning(len(x)); a = np.correlate(y, y, 'full')[len(y) - 1:len(y) + 17]; from scipy.linalg import solve_toeplitz
    c = solve_toeplitz(a[:17] * (1 + 1e-6 * (np.arange(17) == 0)), a[1:18]); return lfilter([1], np.r_[1, -c], rng.randn(int(sec * SR)))
def voicing_starts(x):
    n = int(.025 * SR); s = int(.004 * SR); sm = x
    for i in range(0, len(sm) - n, s):
        y = sm[i:i + n] - sm[i:i + n].mean(); e = np.sqrt((y ** 2).mean()); 
        if e < .02: continue
        a = np.correlate(y, y, 'full')[n - 1:]
        if a[SR // 330:SR // 120].max() / a[0] > .6: return i / SR + .008
    return .05
def shape(x, up, down): n = len(x); t = np.arange(n) / SR; return x * np.clip(t / up, 0, 1) * np.clip((n / SR - t) / down, 0, 1) ** 1.3
def phoneme(g):
    kind, ipa, sec = PH[g]; x = polish(trim(load('P_' + g)))
    if kind == 'noise': y = shape(noise_like(steady(x), sec), .06, .18); t = .075
    elif kind == 'hum': y = shape(hum_like(steady(x), sec), .035, .12); t = .13
    elif kind == 'mix':
        lo = butter(4, 900, 'low', fs=SR, output='sos'); hi = butter(4, 900, 'high', fs=SR, output='sos'); s = steady(x); a = hum_like(sosfilt(lo, x)[len(x) // 4:-len(x) // 4], sec); b = noise_like(sosfilt(hi, s), sec)
        T = period(a); am = .55 + .45 * np.sin(2 * np.pi * np.arange(len(b)) / T); y = shape(a * 1.6 + b * am, .05, .15); t = .1
    elif kind == 'stop': v = voicing_starts(x); y = fade(x[:int((v + sec) * SR)], .002, max(.03, sec * .6)); t = .12
    elif kind == 'breath': y = shape(breath(steady(x), sec), .05, .16); t = .06
    else: y = fade(x); t = .1
    y = np.r_[np.zeros(int(.03 * SR)), loud(y, t, .85), np.zeros(int(.06 * SR))]; return y

def mp3(x, kbps):
    raw = (np.clip(x, -1, 1) * 32000).astype('<i2').tobytes()
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', str(kbps) + 'k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=raw, stdout=subprocess.PIPE, check=True).stdout

pack = bytearray(); total = 0; clean = os.path.join(WORK, 'clean'); os.makedirs(clean, exist_ok=True)
def finish(j):
    x = phoneme(j['id'][2:]) if j['id'].startswith('P_') else fade(loud(polish(trim(load(j['id'])))))
    wavfile.write(os.path.join(clean, j['id'] + '.wav'), SR, (np.clip(x, -1, 1) * 32000).astype('int16'))
    return mp3(x, 40 if j['id'].startswith('P_') else 32), len(x) / SR
for j, (b, sec) in zip(jobs, ThreadPool(8).map(finish, jobs)):
    index[j['text']] = [len(pack), len(b), int(round(sec * 1000))]; pack += b; total += sec
out = os.path.join(ROOT, 'assets', 'voice'); os.makedirs(out, exist_ok=True)
open(os.path.join(out, 'voice.bin'), 'wb').write(pack)
io.open(os.path.join(out, 'index.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps(index, ensure_ascii=False, separators=(',', ':')))
print('%d clips, %.1f minutes, %.2f MB' % (len(index), total / 60, len(pack) / 1048576))
