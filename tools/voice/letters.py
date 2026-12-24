"""The sounds of the letters ("sss", "mmm", "t"), for the phonics game. A speech model spells single letters out ("ess"), so the sounds are cut
out of words the storyteller really said: the "sss" of "six", the "t" of "tap". Short sounds stay as they are, long ones are made longer.

  python tools/voice/letters.py <folder>       writes every letter sound as a wav file, for listening

The words are in tools/voice/voices/letters. TABLE says where the sound is in each word (in thousandths of a second)."""
import io, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, resample_poly, sosfiltfilt

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 24000
# letter: (word, from, to, how, length in seconds, loudness)
#   cut    as it is, with a soft end                 noise  hiss: endless noise with the same colour
#   slow   a vowel, spoken more slowly               hum    voice: the same waves again and again, slowly falling
#   buzz   hiss and voice together
TABLE = {
    's': ('six', 432, 545, 'noise', .75, .085), 'f': ('ef', 825, 925, 'noise', .7, .045), 'sh': ('she', 252, 348, 'noise', .7, .085), 'h': ('hat', 408, 462, 'noise', .32, .06),
    'z': ('zee', 350, 418, 'buzz', .7, .1), 'v': ('vee', 372, 432, 'buzz', .65, .11),
    'm': ('mmm', 398, 735, 'cut', .06, .12), 'n': ('hen', 610, 700, 'hum', .6, .12), 'l': ('lion', 480, 520, 'hum', .5, .12), 'r': ('grrr', 470, 565, 'hum', .55, .12),
    'a': ('at', 384, 562, 'slow', .3, .13), 'e': ('egg', 402, 556, 'slow', .28, .13), 'i': ('it', 408, 540, 'slow', .26, .13), 'o': ('odd', 388, 560, 'slow', .3, .13), 'u': ('up', 386, 503, 'slow', .26, .13),
    't': ('tap', 386, 452, 'cut', .025, .085), 'p': ('pig', 400, 462, 'cut', .025, .085), 'k': ('kite', 396, 467, 'cut', .025, .085), 'c': ('kite', 396, 467, 'cut', .025, .085), 'ck': ('kite', 396, 467, 'cut', .025, .085),
    'b': ('buh', 396, 600, 'cut', .07, .12), 'd': ('duh', 292, 480, 'cut', .07, .12), 'g': ('guh', 415, 612, 'cut', .07, .12), 'j': ('juh', 420, 640, 'cut', .07, .11),
    'w': ('wuh', 316, 462, 'cut', .06, .12), 'y': ('yes', 396, 500, 'cut', .045, .12), 'qu': ('queen', 397, 480, 'cut', .06, .12), 'ch': ('etch', 558, 722, 'cut', .05, .09), 'x': ('box', 640, 805, 'cut', .04, .09),
}
EVEN = {'f': .4}                                                                # an f is an even breath; her "ef" still has some of the "e" in it
dice = np.random.RandomState(4)


def load(word):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(HERE, 'voices', 'letters', word + '.flac'), '-ac', '1', '-ar', '48000', '-f', 's16le', '-'], stdout=subprocess.PIPE, check=True).stdout
    return resample_poly(np.frombuffer(raw, '<i2').astype(float) / 32768, 1, 2)


def shape(x, up, down):
    n, t = len(x), np.arange(len(x)) / SR
    return x * np.sin(np.pi / 2 * np.clip(t / up, 0, 1)) ** 2 * np.sin(np.pi / 2 * np.clip((n / SR - t) / down, 0, 1)) ** 2


def noise(x, sec, even=1.):  # hiss with the colour of x; even: how much of the colour stays, 0 would be a plain hiss
    n, hop = 512, 128
    w = np.hanning(n)
    mag = np.sqrt(np.mean([np.abs(np.fft.rfft(x[i:i + n] * w)) ** 2 for i in range(0, len(x) - n, hop // 2)], 0))
    if even < 1:
        mag = np.maximum(mag / mag.max(), 1e-3) ** even * np.clip((np.arange(len(mag)) * SR / n - 500) / 900, .02, 1)
    out = np.zeros(int(sec * SR) + 2 * n)
    for i in range(0, len(out) - n, hop):
        out[i:i + n] += np.fft.irfft(mag * np.exp(2j * np.pi * dice.rand(len(mag))), n) * w
    out = out[n:n + int(sec * SR)]
    return out * np.sqrt((x ** 2).mean() / (out ** 2).mean())


def beats(x):  # where the voice's waves begin: one mark for each opening of the vocal cords
    y = sosfiltfilt(butter(2, [90, 420], 'band', fs=SR, output='sos'), np.pad(x, 400, 'reflect'))[400:-400]
    a = np.correlate(y - y.mean(), y - y.mean(), 'full')[len(y) - 1:]
    lo, hi = SR // 420, SR // 120
    T = lo + int(np.argmax(a[lo:hi]))
    marks = [int(np.argmax(y[:int(T * 1.2)]))]
    while marks[-1] + int(1.35 * T) < len(y):
        k = marks[-1] + int(.7 * T)
        marks.append(k + int(np.argmax(y[k:marks[-1] + int(1.35 * T)])))
    return np.array(marks), T


def voice(x, sec, loop, fall=0.):  # speaks x more slowly, or for as long as needed, without changing the colour of the voice
    marks, T = beats(x)
    gaps = np.diff(marks)
    N = int(sec * SR)
    out, weight, pos, k = np.zeros(N + 4 * T), np.zeros(N + 4 * T), float(T), 0
    last = len(marks) - 2
    while pos < N + T:
        u = pos / N
        at = (1 - abs(2 * (pos / SR * 2.1 % 1) - 1)) * last if loop else min(1., u) * last
        i = max(1, min(last, int(round(at + (dice.rand() - .5) * (1.2 if loop else 0)))))
        g = int(gaps[min(i, len(gaps) - 1)])
        a, b = max(0, marks[i] - g), min(len(x), marks[i] + g)
        w = np.hanning(2 * g + 1)[a - marks[i] + g:b - marks[i] + g]
        p = int(pos) - (marks[i] - a)
        if p >= 0 and p + b - a <= len(out):
            out[p:p + b - a] += x[a:b] * w
            weight[p:p + b - a] += w
        beat = (np.median(gaps) if loop else g) * 2 ** (fall * u / 12) * (1 + (dice.rand() - .5) * .012)
        pos += beat
        k += 1
    return (out / np.maximum(weight, .35))[T:T + N]


def buzz(x, sec, hiss=None):
    low, high = butter(4, 1100, 'low', fs=SR, output='sos'), butter(4, 1100, 'high', fs=SR, output='sos')
    v = voice(sosfiltfilt(low, x), sec, True, 1.5)
    marks, T = beats(v)
    puff = np.interp(np.arange(len(v)), marks, np.arange(len(marks)))           # the hiss comes in little puffs, one for each wave of the voice
    h = sosfiltfilt(high, x) if hiss is None else hiss * .45 * np.sqrt((v ** 2).mean() / (hiss ** 2).mean())
    return v + noise(h, sec, 1. if hiss is None else EVEN['f'])[:len(v)] * (.62 + .55 * np.cos(2 * np.pi * puff))


def bright(x, much):  # small tablet speakers play almost nothing below 400 Hz, and there would be little left of "mmm" and "vvv"
    return x + much * sosfiltfilt(butter(1, 420, 'high', fs=SR, output='sos'), x)


def letter(g):
    word, a, b, how, sec, level = TABLE[g]
    x = load(word)
    cut = x[max(0, int(a * SR / 1000)):int(b * SR / 1000)]
    if g == 'qu':                                                                # a clear k from "queen", then the "wuh"
        w, a, b = TABLE['w'][:3]
        w, n = load(w)[int(a * SR / 1000):int(b * SR / 1000)], SR // 100
        cut = np.r_[cut[:-n] * 4, cut[-n:] * 4 * np.linspace(1, 0, n) + w[:n] * np.linspace(0, 1, n), w[n:]]
    if g in 'mnlrvz':
        cut = bright(cut, 2.2)
    if how == 'cut':
        y = shape(cut, .004, sec)
    elif how == 'slow':
        y = shape(voice(cut, sec, False), .012, .07)
    elif how == 'noise':
        y = shape(noise(cut, sec, EVEN.get(g, 1.)), .06 if sec > .5 else .04, .2 if sec > .5 else .14)
    elif how == 'hum':
        y = shape(voice(cut, sec, True, 2.), .04, .16)
    else:                                                                        # her v is little more than a hum: the breath comes from her f
        w, a, b = TABLE['f'][:3]
        y = shape(buzz(cut, sec, load(w)[int(a * SR / 1000):int(b * SR / 1000)] if g == 'v' else None), .05, .16)
    n = SR // 50
    e = np.array([np.sqrt((y[i:i + n] ** 2).mean()) for i in range(0, max(1, len(y) - n), n // 2)])
    y = y * level / np.sqrt((e[e > e.max() * .4] ** 2).mean())
    k = np.abs(y)
    y = np.sign(y) * np.where(k > .6, .6 + .3 * np.tanh((k - .6) / .3), k)       # no peak above .9
    return np.r_[np.zeros(int(.03 * SR)), y, np.zeros(int(.07 * SR))]


def letter_sounds(letters):
    return [(g, letter(g)) for g in letters]


if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for g, x in letter_sounds(sorted(TABLE)):
        wavfile.write(os.path.join(sys.argv[1], g + '.wav'), SR, (np.clip(x, -1, 1) * 32000).astype('int16'))
