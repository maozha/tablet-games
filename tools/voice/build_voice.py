"""Records the storyteller: every spoken line of the games -> assets/voice/voice.bin + index.json

  python tools/voice/build_voice.py            record what is new or changed, listen to it, record unclear lines again, then pack
  python tools/voice/build_voice.py --takes    only record and listen, do not pack
  python tools/voice/build_voice.py --pack     only pack the recordings that are there

Needs Python with numpy and scipy, ffmpeg, an NVIDIA card with 6 GB, and the open voice model in .dev/tts (see docs/ENGINE.md).
Nothing is sent anywhere. The lines come from tools/voice/lines.json, the speakers from tools/voice/voices/voices.json.
Every take is kept in .dev/voice/takes; .dev/voice/report.json says what the speech recogniser heard in it."""
import hashlib, io, json, os, re, subprocess, sys
from multiprocessing.pool import ThreadPool
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, resample_poly, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
WORK = os.path.join(ROOT, '.dev', 'voice')
TAKES = os.path.join(WORK, 'takes')
REPORT = os.path.join(WORK, 'report.json')
PYTHON = os.path.join(ROOT, '.dev', 'tts', 'python', 'tools', 'python.exe')     # has the voice model's packages
os.makedirs(TAKES, exist_ok=True)
sys.path.insert(0, HERE)
SR = 24000                                                                      # of the finished pack
data = json.load(io.open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))
cast = json.load(io.open(os.path.join(HERE, 'voices', 'voices.json'), encoding='utf-8'))


# ---------------------------------------------------------------- who says what, and how
def single(text):
    return ' ' not in text


def plan(text):
    """speaker, mood and spelling for one line"""
    who = cast['says'].get(text, 'storyteller')
    say = cast['spelling'].get(text)
    if not say:
        say = text
        for a, b in cast['words'].items():
            say = say.replace(a, b)
        for a, b in cast['patterns']:
            say = re.sub(a, b, say)
        if single(text) and text[-1].isalpha():
            say = say[0].upper() + say[1:] + '.'                                # a full stop makes a calm, complete word
    return who, 'happy' if who == 'storyteller' and any(re.search(h, text) for h in cast['happy']) else None, say


def speaker(text):
    v = dict(cast['speakers'][plan(text)[0]])
    if text in cast['quick']:                                                   # some short words are clearer at the pace of the first sample
        v['file'] = v.pop('print')
    return v


def key(text):
    who, mood, say = plan(text)
    v = speaker(text)
    return hashlib.sha1(json.dumps([who, v['file'], mood, say] + ([v['print']] if 'print' in v else [])).encode()).hexdigest()[:12]


def itself(text):
    """a side character whose sample recording already is this line"""
    v = cast['speakers'][plan(text)[0]]
    return os.path.join(HERE, 'voices', v['file']) if v['text'] == text else None


def job(text, take):
    who, mood, say = plan(text)
    v = speaker(text)
    j = {'id': '%s_%d' % (key(text), take), 'text': text, 'say': say, 'ref': os.path.join(HERE, 'voices', v['file']), 'ref_text': v['text'], 'seed': take}
    if mood:
        j['mood'] = mood
    if 'print' in v:
        j['print'] = os.path.join(HERE, 'voices', v['print'])
    return j


def wav(i):
    return os.path.join(TAKES, i + '.wav')


# ---------------------------------------------------------------- recording and listening
def run(tool, *args):
    env = dict(os.environ, PYTHONNOUSERSITE='1', PYTHONIOENCODING='utf-8', PYTHONUTF8='1')
    log = os.path.join(WORK, tool + '.log')
    with open(log, 'wb') as f:
        r = subprocess.run([PYTHON, os.path.join(HERE, tool), *args], env=env, stderr=f).returncode
    if r:
        raise SystemExit('%s stopped with an error (%s):\n%s' % (tool, log, io.open(log, encoding='utf-8', errors='replace').read()[-1500:]))


def write(name, what):
    f = os.path.join(WORK, name)
    json.dump(what, io.open(f, 'w', encoding='utf-8'), ensure_ascii=False)
    return f


def record(jobs, note):
    todo = [j for j in jobs if not os.path.exists(wav(j['id']))]
    print('%s: %d takes, %d to record' % (note, len(jobs), len(todo)), flush=True)
    if todo:
        run('speak_ming.py', write('jobs.json', todo), TAKES)
    known = load_report()
    new = [j for j in jobs if j['id'] not in known]
    if new:
        words, r = os.path.join(WORK, 'words.json'), os.path.join(WORK, 'heard.json')
        if not os.path.exists(words):
            write('words.json', {'words': sorted({t.strip('.!').lower() for t in ALL if single(t)})})
        run('listen.py', write('listen.json', new), TAKES, r, words)
        for q in json.load(io.open(r, encoding='utf-8')):
            known[q['id']] = q
        json.dump(known, io.open(REPORT, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    return known


def load_report():
    return json.load(io.open(REPORT, encoding='utf-8')) if os.path.exists(REPORT) else {}


def faults(q):
    """0 is a perfect take; 1 and more means: record it again"""
    if not q or q.get('silent'):
        return 99
    n = len(q['text'])
    lo, hi = .14 + .030 * n, .75 + .105 * n                                     # seconds of talking to expect
    if 'rank' in q:                                                             # a single word: is it clearly this one, and no other?
        f = 1. * (q['rank'] > 1) + max(0., 4. - q['margin']) * .25
        f = min(f, .5) if not q['off'] and q['fit'] > -.15 else f               # written down exactly right without any help: that counts more
        lo, hi = .15, 1.
    else:
        f = 2. * (q['off'] > 0) + .5 * q['off'] + max(0., -q['fit'] - .15) * 1.5
    return f + 1.5 * (q['talk'] < lo) + 1.5 * (q['talk'] > hi) + 1.5 * (q['peak'] > .985) + 1. * (q['gap'] > .85) + .6 * (q['lead'] < .01)


def best(text, known, top=12):
    c = [(faults(known.get('%s_%d' % (key(text), t))), t) for t in range(1, top + 1) if '%s_%d' % (key(text), t) in known]
    if not c:
        return 99, 0
    pitch = [known['%s_%d' % (key(text), t)].get('pitch', 0) for _, t in c]
    mid = max(60., float(np.median(pitch)))
    # among good takes prefer the typical one: neither shrill nor flat
    return min((f + min(.4, abs(np.log2(max(60, known['%s_%d' % (key(text), t)].get('pitch', 0)) / mid)) * .5), t) for f, t in c)


def studio(texts):
    texts = [t for t in texts if not itself(t)]
    known = record([job(t, k) for t in texts for k in ((1, 2) if len(t) < 14 else (1,))], 'first round')
    for r, takes in enumerate(((4, 5), (6, 7, 8), (9, 10, 11, 12))):
        weak = [t for t in texts if best(t, known)[0] >= 1]
        print('%d of %d lines are clear (%d of the others are single words)' % (len(texts) - len(weak), len(texts), len([t for t in weak if single(t)])), flush=True)
        if not weak:
            break
        known = record([job(t, k) for t in weak for k in takes], 'round %d' % (r + 2))
    return known


# ---------------------------------------------------------------- sound shaping
def load(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', '48000', '-f', 's16le', '-'], stdout=subprocess.PIPE, check=True).stdout
    return resample_poly(np.frombuffer(raw, '<i2').astype(float) / 32768, SR // 8000, 48000 // 8000)


def frames(x, ms=10):
    n = SR * ms // 1000
    return np.array([np.sqrt((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, max(1, len(x) - n), n)])


def trim(x, pre=.03, post=.09):
    e = frames(x)
    on = np.where(e > max(.0025, e.max() * .012))[0]
    if not len(on):
        return x
    return x[max(0, int(on[0] * .01 * SR - pre * SR)):int((on[-1] + 1) * .01 * SR + post * SR)]


def fade(x, a=.006, b=.05):
    x = x.copy()
    n, m = min(len(x) // 2, int(a * SR)), min(len(x) // 2, int(b * SR))
    x[:n] *= np.linspace(0, 1, n)
    x[-m:] *= np.linspace(1, 0, m) ** 1.5
    return x


def syllables(t):
    n = 0
    for w in re.findall('[a-z]+', t.lower().replace("'", '')):
        k = len(re.findall('[aeiouy]+', w))
        k -= k > 1 and bool(re.search('([^aeiouyl]|[aeiouy]l|ll)e$|[^td]ed$', w))
        n += max(1, k)
    return n


def calm(x, t):
    """short lines come out a little fast for small children: up to 15 % slower, at the same pitch"""
    f = min(1.15, syllables(t) / (len(x) / SR - .12) / 4.8)
    if f < 1.03:
        return x
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'atempo=%.4f' % (1 / f), '-f', 'f32le', '-'],
                         input=x.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, '<f4').astype(float)


HP = butter(2, 80, 'high', fs=SR, output='sos')


def polish(x):
    return sosfilt(HP, x)


def loud(x, target=.125, top=.93):
    e = frames(x, 30)
    act = e[e > e.max() * .25]
    x = x * (target / np.sqrt((act ** 2).mean()))
    a, k = np.abs(x), .62                                                       # soft limiter
    return np.sign(x) * np.where(a > k, k + (top - k) * np.tanh((a - k) / (top - k)), a)


def mp3(x, kbps):
    raw = (np.clip(x, -1, 1) * 32000).astype('<i2').tobytes()
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '%dk' % kbps, '-write_xing', '0',
                           '-id3v2_version', '0', '-f', 'mp3', '-'], input=raw, stdout=subprocess.PIPE, check=True).stdout


# ---------------------------------------------------------------- the pack
def pack(texts, known):
    from letters import letter_sounds
    clean = os.path.join(WORK, 'clean')
    os.makedirs(clean, exist_ok=True)

    def finish(t):
        f, take = (0, 0) if itself(t) else best(t, known)
        if not take and not itself(t):
            raise SystemExit('no recording yet for: ' + t)
        x = fade(loud(polish(calm(trim(load(itself(t) or wav('%s_%d' % (key(t), take)))), t))))
        wavfile.write(os.path.join(clean, key(t) + '.wav'), SR, (np.clip(x, -1, 1) * 32000).astype('int16'))
        return t, mp3(x, 40), len(x) / SR

    def sound(q):
        g, x = q
        wavfile.write(os.path.join(clean, 'P_' + g + '.wav'), SR, (np.clip(x, -1, 1) * 32000).astype('int16'))
        return '/' + g + '/', mp3(x, 56), len(x) / SR

    pool, blob, index, total = ThreadPool(8), bytearray(), {}, 0
    for t, b, sec in pool.map(finish, texts) + pool.map(sound, letter_sounds(data['phonemes'])):
        index[t] = [len(blob), len(b), int(round(sec * 1000))]
        blob += b
        total += sec
    out = os.path.join(ROOT, 'assets', 'voice')
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'voice.bin'), 'wb').write(blob)
    io.open(os.path.join(out, 'index.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps(index, ensure_ascii=False, separators=(',', ':')))
    print('%d clips, %.1f minutes, %.2f MB' % (len(index), total / 60, len(blob) / 1048576))


ALL = [t for t, _ in data['lines']]

if __name__ == '__main__':
    some = [a for a in sys.argv[1:] if not a.startswith('--')]                  # only lines with this text in them, for trying things out
    texts = [t for t in ALL if not some or any(a in t for a in some)]
    known = load_report() if '--pack' in sys.argv else studio(texts)
    weak = [(round(best(t, known)[0], 1), t, {k: known.get('%s_%d' % (key(t), best(t, known)[1]), {}).get(k) for k in ('heard', 'rival', 'margin', 'fit', 'talk')}) for t in texts if not itself(t) and best(t, known)[0] >= 1]
    print('%d lines to check by ear:' % len(weak))
    for w in sorted(weak, key=lambda w: -w[0]):
        print('  ', w)
    if '--takes' not in sys.argv and not some:
        pack(texts, known)
