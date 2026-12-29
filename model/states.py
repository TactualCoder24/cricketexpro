import pandas as pd,json
D=pd.read_pickle('work/D.pkl');M={m['id']:m for m in json.load(open('work/matches.json'))}
D=D[(D.lg=='IPL')&(D.year>=2020)];S=[]
for (mid,inn),g in D.groupby(['match_id','innings'],sort=False):
    m=M[str(mid)]
    if m['nr'] or m['dl'] or not m['w'] or m['ov']!=20: continue
    bt=m['bf'] if inn==1 else (m['t1'] if m['bf']==m['t2'] else m['t2']);px,py=(m['p1'],m['p2']) if bt==m['t1'] else (m['p2'],m['p1'])
    for lb in (36,60,90):
        k=g[(g.lb==lb)&g.legal]
        if not len(k): continue
        q=g[g.lb==lb].iloc[0];h=g[g.seq<q.seq];ns=None
        nsid=h[h.batter==q.non_striker].batter_id;ns=nsid.iloc[0] if len(nsid) else None
        out=[]
        name={**dict(zip(h.batter,h.batter_id))}
        for p in h.player_out.dropna(): 
            if p in name and name[p] in px: out.append(px.index(name[p]))
        if q.batter_id not in px: continue
        s=px.index(q.batter_id);n=px.index(ns) if ns in px else next((i for i in range(len(px)) if i!=s and i not in out),None)
        us={};
        for b,z in h[h.legal].groupby('bowler_id').size().items(): us[b]=round(z/6)
        used=[min(4,us.get(b,0)) for b in py];bw=h.bowler_id.iloc[-1]
        bf=lambda i:int(((h.batter_id==px[i])&(h.wides==0)).sum())
        S.append(dict(id=str(mid),y=m['y'],v=m['v'],inn=int(inn),lb=lb,bat=px,bowl=py,runs=int(q.rs),wk=int(q.wk),target=int(q.target_runs) if inn==2 else 0,s=s,n=n,sb=bf(s),nb=bf(n),out=out,used=used,last=py.index(bw) if bw in py else -1,win=int(m['w']==bt)))
json.dump(S,open('work/states.json','w'));print(len(S))
