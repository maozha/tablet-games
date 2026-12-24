"""Speaks a list of texts with the open voice model Ming-3.0-tts-0.5B (MIT licence), into 44.1 kHz wav files. Needs an NVIDIA card with 6 GB.

  python tools/voice/speak_ming.py <jobs.json> <output folder> [lines at once, 12]

jobs.json: [{ "id": "L0001", "text": "...",
              "design": "a description of the speaker",                     # a new voice from words, or
              "ref": "voice.wav", "ref_text": "what is said in voice.wav",  # the same voice as in this recording, and the same pace
              "print": "other.wav",                                         # optional: take only the pace from "ref", and the voice from this one
              "mood": "happy",                                              # optional, with "ref": happy, surprised or calm
              "basic": { "speed": "慢速" },                                  # or speed 慢速/中速/快速, pitch 低/中/高, volume
              "seed": 1, "cfg": 2.0, "say": "how to write it for the model, if different" }, ...]
Every line has its own random numbers, so it sounds the same whatever is spoken next to it.
The model and its program are looked for in .dev/tts (see docs/ENGINE.md). Nothing is sent anywhere: it runs on this computer."""
import glob, io, json, os, sys, time

os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1')
HERE = os.path.dirname(os.path.abspath(__file__))
TTS = os.path.join(os.path.dirname(os.path.dirname(HERE)), '.dev', 'tts')
sys.path.insert(0, glob.glob(os.path.join(TTS, 'ming-code', '*'))[0])

import torch  # noqa: E402
import soundfile as sf  # noqa: E402
import tts_tasks  # noqa: E402
from ming_tts import MingTTS, trim_trailing_silence  # noqa: E402

MOOD = {'happy': '高兴', 'surprised': '惊讶', 'calm': '中性'}
LONGEST = 512                                                                   # places in the model's memory for one line, its reference included
STEPS = 10                                                                      # of the sampler, for each 0.08 s of sound
jobs = json.load(io.open(sys.argv[1], encoding='utf-8'))
out = sys.argv[2]
many = int(sys.argv[3]) if len(sys.argv) > 3 else 12
os.makedirs(out, exist_ok=True)
t0 = time.time()
tts = MingTTS(os.path.join(TTS, 'ming-model'), device='cuda:0', text_normalization=False)
net = tts.model
print('model ready after %.0f s, video memory %.1f GB' % (time.time() - t0, torch.cuda.memory_allocated() / 1e9), flush=True)


def written(j):
    return j.get('say') or j['text']


def request(j):
    a = dict(text=written(j), language_id='English')
    if j.get('design'):
        a.update(task='VOICE_DESIGN', controls={'style': j['design']}, use_zero_spk_emb=True)
    elif j.get('ip'):
        a.update(task='IP', controls={'ip': j['ip']}, use_zero_spk_emb=True)
    elif j.get('free'):
        a.update(task='FREEFORM', instruction=j['free'], use_zero_spk_emb=True)
    else:
        a.update(prompt_wav_path=j['ref'], prompt_text=j['ref_text'], use_spk_emb=True)
        if j.get('mood') or j.get('basic'):
            a.update(task='EMOTION' if j.get('mood') else 'BASIC', controls={'emotion': MOOD[j['mood']]} if j.get('mood') else j['basic'])
        else:
            a.update(task='TTS')
    return tts_tasks.build_task_generation_kwargs(**a)


@torch.inference_mode()
@torch.autocast('cuda', dtype=torch.bfloat16)
def speak(part):
    n, rows, tails = len(part), [], []
    for j in part:
        q = request(j)
        if q['use_zero_spk_emb']:
            latent, who, ref_text = None, [torch.zeros(1, 192)], None
        else:
            torch.manual_seed(1)
            (latent, who), ref_text = tts.prepare_prompt(q['prompt_wav_path'], True), q['prompt_text']
            if j.get('print'):
                who = tts.prepare_prompt(j['print'], True)[1]
        rows.append(net.prepare_input_embed(q['prompt'], q['text'], [w.clone() for w in who], q['instruction'], latent, ref_text, q['use_zero_spk_emb'])[1][0])
        tails.append(latent)
    size, dim, dev = max(len(r) for r in rows), rows[0].shape[-1], rows[0].device
    x, mask = torch.zeros(n, size, dim, device=dev, dtype=rows[0].dtype), torch.zeros(n, size, device=dev, dtype=torch.long)
    for i, r in enumerate(rows):                                                # shorter inputs get empty places in front
        x[i, size - len(r):], mask[i, size - len(r):] = r, 1
    place = (mask.cumsum(-1) - 1).clamp(min=0)
    dice = [torch.Generator(dev).manual_seed(j.get('seed', 1)) for j in part]
    cfg = torch.tensor([j.get('cfg', 2.0) for j in part], device=dev).view(n, 1, 1)
    H, P, D, past, before = net.history_patch_size, net.patch_size, net.latent_dim, None, None
    said, live = [[] for _ in part], set(range(n))
    limit = min((LONGEST - size) // P, 28 + 2 * max(len(written(j)) for j in part))   # nobody speaks slower than that: then it has lost its way
    for step in range(limit):
        r = net.model(attention_mask=mask, position_ids=place, inputs_embeds=x, output_hidden_states=True, return_dict=True, use_cache=True, past_key_values=past)
        past, z = r.past_key_values, r.hidden_states[-1][:, -1:, :]
        if before is None:
            before = torch.zeros(n, H, D, device=dev, dtype=z.dtype)
            for i, t in enumerate(tails):
                if t is not None:
                    k = min(H, t.size(1))
                    before[i, H - k:] = t[0, -k:].to(z.dtype)
        noise = torch.stack([torch.randn((P, D), generator=g, device=dev, dtype=z.dtype) for g in dice])
        latent = net.flowloss.cfm.sample(noise=noise, c=z, latent_history=before, sde_noise=torch.zeros((STEPS, *noise.shape), device=dev, dtype=z.dtype),
                                         cfg_scale=cfg, patch_size=P, sigma=.25, temperature=0)
        done = (net.stop_head(z)[:, 0].softmax(-1)[:, 1] > .5).tolist()
        for i in list(live):
            said[i].append(latent[i])
            if done[i] and step > 3:
                live.discard(i)
        if not live:
            break
        x = net.linear_proj_audio(latent)
        mask = torch.cat([mask, mask.new_ones(n, 1)], 1)
        place = place[:, -1:] + 1
        before = torch.cat([before[:, P:], latent.to(before.dtype)], 1)
    wavs = [trim_trailing_silence(net.audio.decode(torch.cat(s)[None], past_key_values=None, use_cache=False, last_chunk=True)[0].cpu().float()[0], tts.sample_rate) for s in said]
    return [w.numpy().reshape(-1) for w in wavs], live


t0, sec, failed, never, told = time.time(), 0, 0, 0, time.time()
order = sorted(jobs, key=lambda j: (len(written(j)), j['id']))                  # lines of the same length together
for at in range(0, len(order), many):
    part = order[at:at + many]
    try:
        wavs, open_end = speak(part)
    except Exception as e:
        failed += len(part)
        print('  %s ... failed: %s' % (part[0]['id'], repr(e)[:300]), flush=True)
        torch.cuda.empty_cache()
        continue
    never += len(open_end)
    for j, w in zip(part, wavs):
        sf.write(os.path.join(out, j['id'] + '.wav'), w, tts.sample_rate, subtype='PCM_16')
        sec += len(w) / tts.sample_rate
    if time.time() - told > 30:
        told = time.time()
        print('%d of %d, %.0f s of speech in %.0f s' % (min(len(order), at + many), len(order), sec, time.time() - t0), flush=True)
print('DONE %d texts, %d failed, %d without an end, %.0f s of speech in %.0f s, top video memory %.1f GB' % (len(jobs), failed, never, sec, time.time() - t0, torch.cuda.max_memory_allocated() / 1e9), flush=True)
