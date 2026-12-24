"""Listens to recordings with the open speech recogniser Whisper (small.en) and measures them.

  python tools/voice/listen.py <jobs.json> <folder with the wav files> <report.json> [words.json]

For each job it reports what was heard (off: number of wrong words), how well the recording fits the text it should say (fit: 0 is best,
compared with what was heard), the pitch, the speed and any odd silence or noise.
With words.json, single words get a harder test, because a recogniser guesses a lot when it hears just one word: which of all the words in
that file is it? rank 1 = the right one, margin = how far it is ahead of the best wrong one. words.json: { "words": ["map", "nap", ...] };
the first run adds how likely each word is in general, so that common words do not win for nothing."""
import io, json, os, re, sys, time

os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1')
HERE = os.path.dirname(os.path.abspath(__file__))
TTS = os.path.join(os.path.dirname(os.path.dirname(HERE)), '.dev', 'tts')

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
import torch  # noqa: E402
from scipy.signal import resample_poly  # noqa: E402
from transformers import WhisperForConditionalGeneration, WhisperProcessor  # noqa: E402

NUM = {'0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten', '11': 'eleven', '12': 'twelve'}
DIGIT = {v: k for k, v in NUM.items()}

# spelled differently, said the same
SOUNDS = {'son': 'sun', 'color': 'colour', 'colors': 'colours', 'gray': 'grey', 'cozy': 'cosy', 'pair': 'pear', 'pare': 'pear', 'bare': 'bear', 'read': 'red', 'to': 'two', 'too': 'two', 'for': 'four', 'fore': 'four', 'ate': 'eight',
          'won': 'one', 'hi': 'high', 'wail': 'whale', 'wales': 'whale', 'doughnut': 'donut', 'shoo': 'shoe', 'knot': 'not', 'knight': 'night', 'whole': 'hole', 'flour': 'flower', 'their': 'there', 'theyre': 'there', 'sea': 'see', 'bee': 'be',
          'rollie': 'roly', 'rolly': 'roly', 'boeing': 'boing', 'syncs': 'sinks', 'already': 'allready', 'burr': 'brr', 'wizzbang': 'whizzbang',
          'nun': 'none', 'jamb': 'jam', 'matt': 'mat', 'capp': 'cap', 'fur': 'fir', 'okay': 'ok', 'buy': 'by', 'bye': 'by', 'its': 'it is', 'lets': 'let us'}


def plain(s):
    s = s.lower().replace('&', ' and ').replace('+', ' and ').replace('=', ' makes ').replace("'", '')
    s = re.sub(r'\d+', lambda m: ' ' + NUM.get(m.group(0), m.group(0)) + ' ', s)
    return [SOUNDS.get(w, w) for w in re.sub(r'[^a-z ]', ' ', s).split()]


def far(a, b):  # number of wrong, missing or extra words
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for k, y in enumerate(b, 1):
            p, d[k] = d[k], min(d[k] + 1, d[k - 1] + 1, p + (x != y))
    return d[-1]


def measure(x, sr):
    n = sr // 100
    e = np.array([np.sqrt((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, max(1, len(x) - n), n)])
    on = np.where(e > max(.004, e.max() * .03))[0]
    if not len(on):
        return {'sec': len(x) / sr, 'silent': True}
    a, b = on[0], on[-1] + 1
    gaps, run = 0, 0
    for v in e[a:b] > max(.004, e.max() * .03):
        run = 0 if v else run + 1
        gaps = max(gaps, run)
    y = x[a * n:b * n]
    f0, w, h = [], sr * 40 // 1000, sr // 50
    for i in range(0, len(y) - w, h):
        q = y[i:i + w] - y[i:i + w].mean()
        if np.sqrt((q ** 2).mean()) < e.max() * .15:
            continue
        s = np.fft.rfft(q * np.hanning(w), 2 * w)
        ac = np.fft.irfft(np.abs(s) ** 2)[:w]
        lo, hi = sr // 520, sr // 75
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] / (ac[0] + 1e-12) > .45:
            f0.append(sr / k)
    return {'sec': round(len(x) / sr, 2), 'talk': round((b - a) / 100, 2), 'lead': round(a / 100, 2), 'tail': round(len(e) / 100 - b / 100, 2), 'gap': gaps / 100,
            'peak': round(float(np.abs(x).max()), 2), 'pitch': int(np.median(f0)) if f0 else 0, 'lively': round(float(np.std(12 * np.log2(np.array(f0) / np.median(f0)))), 1) if len(f0) > 4 else 0}


jobs = json.load(io.open(sys.argv[1], encoding='utf-8'))
folder, out = sys.argv[2], sys.argv[3]
jobs = [j for j in jobs if os.path.exists(os.path.join(folder, j['id'] + '.wav'))]
proc = WhisperProcessor.from_pretrained(os.path.join(TTS, 'whisper'))
net = WhisperForConditionalGeneration.from_pretrained(os.path.join(TTS, 'whisper'), torch_dtype=torch.float32).to('cuda:0').eval()
HEAD = [net.config.decoder_start_token_id, proc.tokenizer.convert_tokens_to_ids('<|notimestamps|>')]
END = net.config.eos_token_id


def load(j):  # the recording at 16 kHz
    x, sr = sf.read(os.path.join(folder, j['id'] + '.wav'), dtype='float32')
    x = x if x.ndim == 1 else x[:, 0]
    j['m'] = measure(x, sr)
    g = np.gcd(sr, 16000)
    return resample_poly(x, 16000 // g, sr // g).astype('float32')


def digits(t):  # Three and five! -> 3 and 5!
    return re.sub('[A-Za-z]+', lambda m: DIGIT.get(m.group(0).lower(), m.group(0)), t)


def ways(j):  # the ways a recogniser may write this line; any of them is right
    a = [j['text'], j.get('say') or j['text']]
    a += [t.replace('Roly', 'Rollie').replace('Whizz-Bang', 'Wizzbang') for t in a]
    a += [digits(t) for t in a]
    return a + [t.replace('!', '.') for t in a] + [t.rstrip('.!') + '.' for t in a] + [t.rstrip('.!') for t in a]


def score(enc, texts):  # log-probability of each text, and its number of word pieces; enc: one recording for all texts, or one for each
    toks = [proc.tokenizer.encode(' ' + t, add_special_tokens=False) + [END] for t in texts]
    n = max(len(t) for t in toks)
    ids = torch.tensor([HEAD + t[:-1] + [END] * (n - len(t)) for t in toks], device='cuda:0')
    want = torch.tensor([t + [END] * (n - len(t)) for t in toks], device='cuda:0')
    real = torch.tensor([[1.] * len(t) + [0.] * (n - len(t)) for t in toks], device='cuda:0')
    enc = enc if enc.shape[0] == len(texts) else enc.expand(len(texts), -1, -1)
    p = net(encoder_outputs=(enc,), decoder_input_ids=ids, use_cache=False).logits[:, 1:].log_softmax(-1).gather(-1, want[..., None])[..., 0]
    return (p * real).sum(1), real.sum(1)


def heard(n):  # places in the recogniser's memory for n samples; the rest of its 30 seconds is empty
    return min(1500, n // 320 + 25)


def features(wavs):
    return proc(wavs, sampling_rate=16000, return_tensors='pt').input_features.to('cuda:0')


t0, rows, words = time.time(), [], []
jobs.sort(key=lambda j: len(j['text']))
for at in range(0, len(jobs), 8):
    part = jobs[at:at + 8]
    wavs = [load(j) for j in part]
    f = features([np.r_[np.zeros(4800, 'float32'), x] for x in wavs])
    with torch.inference_mode():
        said = proc.batch_decode(net.generate(f, max_new_tokens=10 + 3 * max(len(j['text'].split()) for j in part)), skip_special_tokens=True)
        enc = net.model.encoder(f)[0][:, :heard(4800 + max(len(x) for x in wavs))]
        want = [score(enc, list(w)) for w in dict.fromkeys(zip(*[ways(j) for j in part]))]
        q, qn = score(enc, [s.strip() or '.' for s in said])
    fit = (torch.stack([w / n for w, n in want]).amax(0) - q / qn).tolist()
    for j, s, v, x in zip(part, said, fit, wavs):
        a, b = plain(j['text']), plain(s)
        same = ''.join(a) == ''.join(b)
        rows.append(dict(id=j['id'], text=j['text'], heard=s.strip(), off=0 if same else far(a, b), words=len(a), fit=round(min(0., v), 2), **j['m']))
        if len(a) == 1 and not j['m'].get('silent'):
            words.append((rows[-1], a[0], x))

if len(sys.argv) > 4 and words:                                                 # which word is it?
    file = json.load(io.open(sys.argv[4], encoding='utf-8'))
    vocab, forms = file['words'], []
    for k, v in enumerate(vocab):                                               # each word three times in a row, in the ways the recogniser may write it
        for w in ([v, DIGIT[v]] if v in DIGIT else [v]):
            forms += [(k, ' '.join([w.capitalize() + '.'] * 3)), (k, ' '.join([w] * 3))]
    of = torch.tensor([k for k, _ in forms], device='cuda:0')
    table = []
    for at in range(0, len(words), 8):
        clips = []
        for r, _, x in words[at:at + 8]:
            y = x[max(0, int((r['lead'] - .04) * 16000)):int((r['lead'] + r['talk'] + .06) * 16000)]
            clips.append(np.concatenate([np.zeros(4800, 'float32')] + [np.r_[y, np.zeros(4000, 'float32')]] * 3))
        with torch.inference_mode():
            enc = net.model.encoder(features(clips))[0]
            for i, c in enumerate(clips):
                p = torch.cat([score(enc[i:i + 1, :heard(len(c))], [t for _, t in forms[k:k + 80]])[0] for k in range(0, len(forms), 80)])
                table.append(torch.stack([p[of == k].logsumexp(0) for k in range(len(vocab))]).cpu().numpy())
    table = np.array(table)
    if 'prior' not in file and len(words) >= 2 * len(vocab):                    # enough different words to know what is likely in general
        file['prior'] = [round(float(np.median(table[[i for i, (_, w, _) in enumerate(words) if w != v], k])), 2) for k, v in enumerate(vocab)]
        json.dump(file, io.open(sys.argv[4], 'w', encoding='utf-8'), ensure_ascii=False)
    table -= np.array(file.get('prior', 0))
    for (r, w, _), t in zip(words, table):
        if w in vocab:
            k = vocab.index(w)
            order = [int(i) for i in np.argsort(-t) if i != k]
            r.update(rank=1 + int((t > t[k]).sum()), margin=round(float(t[k] - t[order[0]]), 1), rival=vocab[order[0]])
json.dump(rows, io.open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('%d recordings, %d heard exactly, %.0f s, top video memory %.1f GB' % (len(rows), sum(1 for r in rows if not r['off']), time.time() - t0, torch.cuda.max_memory_reserved() / 1e9), flush=True)
ranked = [r for r in rows if 'rank' in r]
if ranked:
    print('%d single words, %d recognised among %d words' % (len(ranked), sum(1 for r in ranked if r['rank'] == 1), len(vocab)))
