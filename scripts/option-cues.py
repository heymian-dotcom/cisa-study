#!/usr/bin/env python3
"""How often can the key be found from the wording of the options alone?

A word-pattern model sees only the four options, never the stem, and is tested
on topics it was not trained on. Chance is 25%. A figure far above 35% means
that learners can pick up habits of the writers in place of knowledge.
Usage: python3 scripts/option-cues.py [daily extra plus exam] [--show]"""
import collections, glob, json, math, os, random, re, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'authoring')
kinds = [a for a in sys.argv[1:] if not a.startswith('--')] or ['daily', 'extra', 'plus', 'exam']
Q = []
for k in kinds:
    for f in sorted(glob.glob(os.path.join(root, k, '*.json'))):
        for q in json.load(open(f, encoding='utf-8')):
            Q.append((os.path.basename(f)[:-5], k + (' ' + q['f'] if q.get('f') else ''), q['opts']))

def feats(o, lang):
    if lang == 'en':
        w = re.findall(r"[a-z][a-z'-]+", o[1].lower().replace('’', "'"))
        f = {'w:' + x: 1 for x in w}
        f.update({'b:' + a + '_' + b: 1 for a, b in zip(w, w[1:])})
        if w: f['first:' + w[0]] = 1
        f['len'] = (len(w) - 8) / 6
    else:
        z = re.sub(r'[^\u4e00-\u9fffA-Za-z0-9，]', '', o[0])
        f = {'u:' + c: 1 for c in z}
        f.update({'b:' + z[i:i + 2]: 1 for i in range(len(z) - 1)})
        f['len'] = (len(z) - 11) / 6
    return f

def run(lang, seed=5, epochs=8):
    r = random.Random(seed); X = [(t, s, [feats(o, lang) for o in opts]) for t, s, opts in Q]
    topics = sorted({x[0] for x in X}); r.shuffle(topics); got = collections.defaultdict(list); W = None
    for fold in (set(topics[i::5]) for i in range(5)):
        w = collections.defaultdict(float); train = [x[2] for x in X if x[0] not in fold]
        for e in range(epochs):
            r.shuffle(train); lr = .25 / (1 + e)
            for F in train:
                s = [sum(w[k] * v for k, v in f.items()) for f in F]; m = max(s); p = [math.exp(x - m) for x in s]; z = sum(p)
                for i, f in enumerate(F):
                    g = (i == 0) - p[i] / z
                    for k, v in f.items(): w[k] += lr * (g * v - 1e-3 * w[k])
        for t, s, F in X:
            if t in fold:
                v = [sum(w[k] * x for k, x in f.items()) for f in F]; m = max(v)
                got[s].append((v[0] == m) / v.count(m)); got['all'].append(got[s][-1])
        W = w
    return {k: round(100 * sum(v) / len(v)) for k, v in sorted(got.items())}, W

for lang in ('en', 'zh'):
    res, w = run(lang)
    print(lang, 'options only picks the key in % of cases:', res)
    if '--show' in sys.argv:
        n = collections.Counter(k for _, _, o in Q for x in o for k in feats(x, lang)); it = sorted(((v, k) for k, v in w.items() if n[k] >= 15))
        print('  wrong-looking:', ' '.join(k[2:] for _, k in it[:25])); print('  right-looking:', ' '.join(k[2:] for _, k in it[::-1][:25]))
