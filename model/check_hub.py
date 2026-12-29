"""Check the hub files against each other and against the pipeline's own season files."""
import json
L = lambda f: json.load(open('../data/' + f, encoding='utf8')); C = L('careers.json'); S = L('seasons.json'); k = C['k']; F = L('form.json'); bad = []
rows = [dict(zip(k, r), id=i, n=v[0]) for i, v in C['p'].items() for r in v[1]]
def ok(c, *m):
    if not c: bad.append(m)
n = 0
for y, s in S.items():
    c = L(f'cards/{y}.json')['m']; real = [m for m in s['m'] if m[4]]; ok(len(real) == len(c), y, len(real), len(c))
    for m in real:
        x = c.get(f'{m[0]}_{m[2]}_{m[3]}'); ok(x, 'missing', m[:4])
        if not x: continue
        n += 1; ok(x['win'] == m[7], 'winner', m, x['win'])
        for q, i in zip(m[5:7], x['i']):
            if q: ok(q == [i['r'], i['w'], i['b']], 'score', m[:4], q, [i['r'], i['w'], i['b']])
        for i in x['i']:
            ok(sum(b[1] for b in i['bat']) + sum(i['x']) == i['r'], 'card sum', m[:4], i['t'], sum(b[1] for b in i['bat']) + sum(i['x']), i['r'])
            ok(sum(b[3] for b in i['bowl']) + i['x'][0] + i['x'][1] + i['x'][4] == i['r'], 'bowl sum', m[:4]); ok(sum(b[1] for b in i['bowl']) == i['b'], 'balls', m[:4])
    by = {}
    for r in rows:
        if r['y'] == int(y): q = by.setdefault(r['id'], [0, 0, 0]); q[0] += r['r']; q[1] += r['b']; q[2] += r['w']
    ok([b[2] for b in s['bat']] == sorted((q[0] for q in by.values()), reverse=True)[:10], 'bat', y); ok([b[2] for b in s['bowl']] == sorted((q[2] for q in by.values()), reverse=True)[:10], 'bowl', y)
G = L('grounds.json'); V = L('venues.json'); ok(set(G) == set(V), 'grounds', set(G) ^ set(V))
for v, g in G.items():
    tot = [q for s in S.values() for m in s['m'] if m[1] == v and m[4] for q in m[5:7] if q]; ok(max(q[0] for q in tot) == g['high'][0][0], 'ground high', v)
for i, x in L('phases.json').items():
    q = [r for r in rows if r['id'] == i]; b, w = ([sum(p[c] for p in s) for c in range(3)] for s in x['all'])
    ok(b == [sum(r['b'] for r in q), sum(r['r'] for r in q), sum(r['inn'] - r['no'] for r in q)], 'phase bat', x['n'], b); ok(w == [sum(r['bb'] for r in q), sum(r['br'] for r in q), sum(r['w'] for r in q)], 'phase bowl', x['n'], w)
f = 0
for i, v in F.items():
    if v.get('c'):
        q = [r for r in rows if r['id'] == i]; a = [sum(r[x] for r in q) for x in ('r', 'b', 'w', 'br', 'bb')]; b = v['c']; f += 1; ok(a == [b[1], b[2], b[4], b[5], b[6]], 'career', i, a, b)
print(n, 'scorecards and', f, 'careers checked,', len(bad), 'problems'); [print(*b) for b in bad[:25]]
