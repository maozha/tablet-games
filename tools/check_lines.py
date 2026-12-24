"""List every literal string passed to say(...) in the games that is missing from the collected voice lines (.dev/lines.json)."""
import json, re, glob, io
have = {s for s, _ in json.load(io.open('.dev/lines.json', encoding='utf-8'))['lines']}
miss = {}
for f in glob.glob('js/games/*.js') + glob.glob('js/core/*.js') + ['js/home.js', 'js/playtime.js']:
    src = io.open(f, encoding='utf-8').read()
    for m in re.finditer(r"(?:say|sayAll)\(", src):
        depth, i = 1, m.end()
        while depth and i < len(src):
            c = src[i]
            if c in "'\"":
                j = i + 1
                while src[j] != c: j += 2 if src[j] == '\\' else 1
                i = j
            elif c == '(': depth += 1
            elif c == ')': depth -= 1
            i += 1
        for q in re.finditer(r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"", src[m.end():i]):
            s = (q.group(1) if q.group(1) is not None else q.group(2)).replace("\\'", "'")
            if len(s) > 7 and ' ' in s and s not in have: miss.setdefault(f, set()).add(s)
    for q in re.finditer(r"say: ?(?:'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\")", src):
        s = (q.group(1) if q.group(1) is not None else q.group(2)).replace("\\'", "'")
        if s and s not in have: miss.setdefault(f, set()).add(s)
for f in sorted(miss):
    for s in sorted(miss[f]): print(f, '|', s)
print(len(have), 'lines collected')
