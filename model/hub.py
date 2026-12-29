"""Careers, scorecards, records and batter-v-bowler figures from the raw match files.
Needs only Python. Run from the model folder. Writes data/careers.json, records.json, matchups.json, phases.json, grounds.json and cards/<year>.json."""
import json, glob, os, re
from collections import defaultdict
RAW = 'raw/ipl/json/ipl_match/'; OUT = '../data/'
load = lambda f: json.load(open(f, encoding='utf8'))
def dump(o, f):
    os.makedirs(os.path.dirname(OUT + f), exist_ok=True)
    with open(OUT + f, 'w', encoding='utf8', newline='\n') as h: json.dump(o, h, separators=(',', ':'), ensure_ascii=False)
CANON = {'Delhi Daredevils': 'DC', 'Delhi Capitals': 'DC', 'Kings XI Punjab': 'PBKS', 'Punjab Kings': 'PBKS', 'Royal Challengers Bangalore': 'RCB', 'Royal Challengers Bengaluru': 'RCB', 'Chennai Super Kings': 'CSK', 'Mumbai Indians': 'MI', 'Kolkata Knight Riders': 'KKR', 'Rajasthan Royals': 'RR', 'Sunrisers Hyderabad': 'SRH', 'Deccan Chargers': 'DCH', 'Gujarat Titans': 'GT', 'Lucknow Super Giants': 'LSG', 'Gujarat Lions': 'GL', 'Rising Pune Supergiant': 'RPS', 'Rising Pune Supergiants': 'RPS', 'Pune Warriors': 'PWI', 'Kochi Tuskers Kerala': 'KTK'}
NOT_BOWLER = {'run out', 'retired out', 'retired hurt', 'retired not out', 'obstructing the field'}
NOT_OUT = {'retired hurt', 'retired not out'}
M = sorted(load('work/matches.json'), key=lambda m: (m['d'], int(m['id'])))
M = [m for m in M if not (m['d'] == '2025-05-08' and m['nr'])]  # voided and replayed, so its figures do not count
J = {m['id']: load(RAW + m['id'] + '.json') for m in M}

# one display name per player: the 2027 squad list first, then the newest Cricsheet name
NAME = {}
for m in M:
    for n, i in J[m['id']]['info']['registry']['people'].items(): NAME[i] = re.sub(r' \(\d+\)$', '', n)
for t in load('squads.json').values():
    for p in t: NAME[p['id']] = p['name']

KEYS = ['m', 'inn', 'no', 'r', 'b', 'hs', 'hsn', 'f', 's', 'l', 'c', 'dk', 'bi', 'bb', 'br', 'w', 'md', 'bw', 'bwr', 'w4', 'w5', 'ct', 'st', 'pom']
C = defaultdict(lambda: dict.fromkeys(KEYS, 0))  # (player, year, team)
VS = defaultdict(lambda: [0] * 5)                # (batter, bowler): balls, runs, outs, fours, sixes
PH = defaultdict(lambda: {e: [[[0] * 5 for _ in range(3)] for _ in range(2)] for e in ('all', 'new')})  # batting and bowling by phase
cards = defaultdict(dict); R = defaultdict(list)

for m in M:
    j = J[m['id']]; info = j['info']; ids = info['registry']['people']; y = m['y']; key = f"{m['d']}_{m['t1']}_{m['t2']}"
    assert key not in cards[y], key
    nm = lambda n: NAME[ids[n]]
    xi = {CANON[t]: [ids[n] for n in ps] for t, ps in info['players'].items()}; side = {i: t for t, ps in xi.items() for i in ps}
    for i, t in side.items(): C[i, y, t]['m'] += 1
    for n in info.get('player_of_match', []): C[ids[n], y, side[ids[n]]]['pom'] += 1
    inns = []; supers = []
    for inn in j['innings']:
        t = CANON[inn['team']]; bt = {}; bw = {}; fow = []; worm = []; tot = wk = legal = 0; ex = defaultdict(int); p_r = p_b = 0
        opp = m['t2'] if t == m['t1'] else m['t1']; sup = bool(inn.get('super_over')); how = {}; big = []
        for o in inn.get('overs', []):
            ov = defaultdict(lambda: [0, 0]); ph = 0 if o['over'] < 6 else 1 if o['over'] < 15 else 2; eras = [] if sup else ['all', 'new'] if y >= 2023 else ['all']
            for d in o['deliveries']:
                a, z, n = ids[d['batter']], ids[d['bowler']], ids[d['non_striker']]; r = d['runs']; e = d.get('extras', {})
                for q in (a, n): bt.setdefault(q, [0, 0, 0, 0])
                A = bt[a]; B = bw.setdefault(z, [0, 0, 0, 0, 0, 0]); wide = 'wides' in e; ok = not wide and 'noballs' not in e; conc = r['batter'] + e.get('wides', 0) + e.get('noballs', 0)
                four = r['batter'] == 4 and not r.get('non_boundary'); six = r['batter'] == 6 and not r.get('non_boundary')
                A[0] += r['batter']; A[1] += not wide; A[2] += four; A[3] += six; legal += ok; tot += r['total']; p_r += r['total']; p_b += not wide
                B[0] += ok; B[2] += conc; B[4] += e.get('wides', 0); B[5] += e.get('noballs', 0); ov[z][0] += ok; ov[z][1] += conc
                for k, v in e.items(): ex[k] += v
                for q in eras:
                    v = PH[a][q][0][ph]; v[0] += not wide; v[1] += r['batter']; v[3] += four; v[4] += six
                    v = PH[z][q][1][ph]; v[0] += ok; v[1] += conc; v[3] += ok and r['total'] == 0
                if not sup:
                    v = VS[a, z]; v[0] += not wide; v[1] += r['batter']; v[3] += four; v[4] += six
                    for lim in (50, 100):
                        if A[0] >= lim > A[0] - r['batter']: big.append((lim, A[1], a))
                for w in d.get('wickets', []):
                    o_ = ids[w['player_out']]; k = w['kind']; f = [x for x in w.get('fielders', []) if x.get('name')]; bt.setdefault(o_, [0, 0, 0, 0])
                    fn = lambda: ', '.join(('sub ' if x.get('substitute') else '') + (nm(x['name']) if x['name'] in ids else x['name']) for x in f)
                    b_ = nm(d['bowler'])
                    how[o_] = {'caught': f'c {fn() or "sub"} b {b_}', 'bowled': f'b {b_}', 'lbw': f'lbw b {b_}', 'caught and bowled': f'c & b {b_}', 'stumped': f'st {fn()} b {b_}', 'hit wicket': f'hit wicket b {b_}', 'run out': f'run out ({fn()})' if f else 'run out'}.get(k, k)
                    if k not in NOT_OUT:
                        wk += 1; fow.append([tot, wk, o_, f'{legal // 6}.{legal % 6}'])
                        if not sup: R['stand'].append([p_r, p_b, t, opp, key, sorted({a, n}), wk, 1])
                    elif not sup and p_r: R['stand'].append([p_r, p_b, t, opp, key, sorted({a, n}), wk + 1, 0])
                    p_r = p_b = 0
                    if k not in NOT_OUT:
                        for q in eras: PH[o_][q][0][ph][2] += 1
                    if k not in NOT_BOWLER:
                        B[3] += 1
                        for q in eras: PH[z][q][1][ph][2] += 1
                        if not sup: VS[a, z][2] += 1
                    if not sup:
                        if k == 'caught and bowled': C[z, y, opp]['ct'] += 1
                        elif k in ('caught', 'stumped'):
                            for x in f[:1]:
                                i = ids.get(x['name'])
                                if not x.get('substitute') and i in side: C[i, y, side[i]]['ct' if k == 'caught' else 'st'] += 1
            worm.append([tot, wk])
            for z, (lb, c) in ov.items():
                if lb == 6 and c == 0 and len(ov) == 1: bw[z][1] += 1
        ex['pen'] = sum(inn.get('penalty_runs', {}).values()) if inn.get('penalty_runs') else 0
        if sup: supers.append([t, tot, wk]); continue
        if p_r: R['stand'].append([p_r, p_b, t, opp, key, sorted({a, n}), wk + 1, 0])
        for i, (r, b, f4, f6) in bt.items():
            c = C[i, y, t]; out = i in how and how[i] not in NOT_OUT; c['inn'] += 1; c['no'] += not out; c['r'] += r; c['b'] += b; c['f'] += f4; c['s'] += f6; c['l'] += 50 <= r < 100; c['c'] += r >= 100; c['dk'] += out and r == 0
            if (r, not out) > (c['hs'], bool(c['hsn'])): c['hs'], c['hsn'] = r, int(not out)
            R['score'].append([r, b, f4, f6, int(not out), i, t, opp, key])
        for i, (b, md, r, w, wd, nb) in bw.items():
            c = C[i, y, opp]; c['bi'] += 1; c['bb'] += b; c['br'] += r; c['w'] += w; c['md'] += md; c['w4'] += w == 4; c['w5'] += w >= 5
            if (w, -r) > (c['bw'], -c['bwr']) or c['bi'] == 1: c['bw'], c['bwr'] = w, r
            R['fig'].append([w, r, b, i, opp, t, key])
        for lim, b, i in big: R[f'fast{lim}'].append([b, i, t, opp, key, bt[i][0], int(i not in how or how[i] in NOT_OUT)])
        inns.append(dict(t=t, r=tot, w=wk, b=legal, x=[ex['byes'], ex['legbyes'], ex['wides'], ex['noballs'], ex['penalty'] + ex['pen']], tg=(inn.get('target') or {}).get('runs'), bat=[[i, *v, how.get(i, 'not out')] for i, v in bt.items()], bowl=[[i, *v] for i, v in bw.items()], fow=fow, ov=worm, dnb=[i for i in xi[t] if i not in bt]))
        R['total'].append([tot, wk, legal, t, opp, key, int(wk == 10 or legal >= 120)])
    oc = info['outcome']; by = oc.get('by', {}); win = CANON.get(oc.get('winner') or oc.get('eliminator'))
    if win and 'runs' in by and not oc.get('method'): R['winr'].append([by['runs'], win, m['t2'] if win == m['t1'] else m['t1'], key])
    if win and 'wickets' in by and not oc.get('method') and len(inns) > 1: R['chase'].append([inns[1]['r'], inns[1]['w'], inns[1]['b'], win, inns[0]['t'], key])
    cards[y][key] = dict(v=m['v'], st=info['event'].get('stage') or (f"Match {info['event']['match_number']}" if info['event'].get('match_number') else ''), win=win, by=by, tie=int(oc.get('result') == 'tie'), dl=int(oc.get('method') == 'D/L'), nr=int(oc.get('result') == 'no result'), toss=[CANON[info['toss']['winner']], info['toss']['decision']], pom=[ids[n] for n in info.get('player_of_match', [])], u=info.get('officials', {}).get('umpires', []), so=supers, i=inns)

for y, c in cards.items():
    used = {q for k in c.values() for i in k['i'] for q in [*(b[0] for b in i['bat']), *(b[0] for b in i['bowl']), *i['dnb']]} | {q for k in c.values() for q in k['pom']}
    dump(dict(n={i: NAME[i] for i in sorted(used)}, m=c), f'cards/{y}.json')
dump({i: dict(n=NAME[i], **{e: [[[int(v) for v in p] for p in s] for s in x[e]] for e in x if any(p[0] >= 100 for s in x[e] for p in s)}) for i, x in PH.items() if any(p[0] >= 100 for s in x['all'] for p in s)}, 'phases.json')
P = defaultdict(list)
for (i, y, t), c in sorted(C.items(), key=lambda x: (x[0][1], x[0][0])): P[i].append([y, t] + [int(c[k]) for k in KEYS])
dump(dict(k=['y', 't'] + KEYS, p={i: [NAME[i], v] for i, v in P.items()}), 'careers.json')
top = lambda k, f, n=25, keep=lambda x: True: sorted(filter(keep, R[k]), key=f)[:n]
rec = dict(score=top('score', lambda x: (-x[0], x[1])), fig=top('fig', lambda x: (-x[0], x[1])), stand=top('stand', lambda x: (-x[0], x[1])), fast50=top('fast50', lambda x: (x[0], -x[5])), fast100=top('fast100', lambda x: (x[0], -x[5])), high=top('total', lambda x: (-x[0], x[2])), low=top('total', lambda x: (x[0], x[2]), keep=lambda x: x[6]), winr=top('winr', lambda x: -x[0]), chase=top('chase', lambda x: (-x[0], x[2])))
dump(rec, 'records.json')
G = defaultdict(lambda: [defaultdict(lambda: [0] * 6), defaultdict(lambda: [0] * 4)]); at = {k: m['v'] for c in cards.values() for k, m in c.items()}
for r, b, f4, f6, no, i, t, o, k in R['score']: q = G[at[k]][0][i]; q[0] += 1; q[1] += r; q[2] += b; q[3] = max(q[3], r); q[4] += not no; q[5] += f6
for w, r, b, i, t, o, k in R['fig']: q = G[at[k]][1][i]; q[0] += 1; q[1] += w; q[2] += r; q[3] += b
pick = lambda k, f, v, col, n=5, keep=lambda x: True: sorted((x for x in R[k] if at[x[col]] == v and keep(x)), key=f)[:n]
who = lambda x, c: x + [NAME[x[c]]]
dump({v: dict(bat=[[i, NAME[i], *q] for i, q in sorted(b.items(), key=lambda x: (-x[1][1], x[1][2]))[:10]], bowl=[[i, NAME[i], *q] for i, q in sorted(w.items(), key=lambda x: (-x[1][1], x[1][2]))[:10]],
    score=[who(x, 5) for x in pick('score', lambda x: (-x[0], x[1]), v, 8)], fig=[who(x, 3) for x in pick('fig', lambda x: (-x[0], x[1]), v, 6)], high=pick('total', lambda x: (-x[0], x[2]), v, 5), low=pick('total', lambda x: (x[0], x[2]), v, 5, keep=lambda x: x[6]), chase=pick('chase', lambda x: (-x[0], x[2]), v, 5)) for v, (b, w) in sorted(G.items())}, 'grounds.json')
L = sorted({i for k in VS for i in k}); ix = {i: n for n, i in enumerate(L)}
dump(dict(p=[[i, NAME[i]] for i in L], m=[[ix[a], ix[b], *v] for (a, b), v in VS.items()]), 'matchups.json')
print(len(M), 'matches', len(P), 'players', len(VS), 'pairs')
