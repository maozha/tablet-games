"""Machine-listens to the finished voice pack: decodes every clip from assets/voice and lets the Windows speech recogniser compare it with the text.
  python tools/voice/check_voice.py [work folder]
Very short words and lines with long pauses are often misheard by the recogniser; look at the list it prints."""
import io, json, os, subprocess, sys
from multiprocessing.pool import ThreadPool
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); WORK = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.dev', 'voice')
V = os.path.join(ROOT, 'assets', 'voice'); idx = json.load(io.open(os.path.join(V, 'index.json'), encoding='utf-8')); pack = open(os.path.join(V, 'voice.bin'), 'rb').read(); D = os.path.join(WORK, 'dec'); os.makedirs(D, exist_ok=True)
end = 0
for t, (a, n, ms) in idx.items():
    assert a == end and n > 0 and ms > 0, t; end = a + n
assert end == len(pack)
def dec(a):
    n, t = a; f = os.path.abspath(os.path.join(D, '%04d.wav' % n)); o, z, ms = idx[t]
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'mp3', '-i', '-', '-af', 'adelay=400,apad=pad_dur=0.6', '-ar', '16000', '-ac', '1', f], input=pack[o:o + z], check=True); return {'text': t, 'wav': f}
texts = [t for t in idx if not t.startswith('/')]; rows = ThreadPool(8).map(dec, list(enumerate(texts))); groups = [[r for r in rows if ' ' in r['text']], [r for r in rows if ' ' not in r['text']]]; run = []
for g, part in enumerate(groups):
    f = os.path.join(WORK, 'check%d.json' % g); io.open(f, 'w', encoding='utf-8').write(json.dumps(part, ensure_ascii=False)); n = 5 if g == 0 else 2
    for p in range(n): o = os.path.join(WORK, 'heard%d%d.json' % (g, p)); run.append((o, subprocess.Popen(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', os.path.join(HERE, 'check_voice.ps1'), '-List', f, '-Part', str(p), '-Parts', str(n), '-Out', o])))
heard = []
for o, q in run: q.wait(); heard += json.load(io.open(o, encoding='utf-8-sig'))
bad = [r for r in heard if not r['ok']]; print('%d clips checked, %d heard exactly, %d to look at' % (len(heard), len(heard) - len(bad), len(bad)))
for r in sorted(bad, key=lambda r: -len(r['text'])): print('  %-62s heard: %s' % (r['text'][:62], r['heard'][:60] or '(nothing)'))
