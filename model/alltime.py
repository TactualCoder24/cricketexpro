"""Most-used twelve of every team-season, each player rated against that season's own IPL average."""
import json,numpy as np,pandas as pd
W='work/';M=json.load(open(W+'matches.json'));D=pd.read_pickle(W+'D.pkl');A=D[D.lg=='IPL'];exec(open('history.py').read().split("sqn=")[0].split("D=pd.read")[0].replace("OUT='../data/'",""))
S=json.load(open('squads.json'));sqn={p['id']:p['name'] for t in S.values() for p in t};full=json.load(open(W+'iplnames.json'))
meta=pd.read_pickle(W+'meta.pkl');meta=meta[meta.cricsheet_id.notna()].drop_duplicates('cricsheet_id').set_index('cricsheet_id').name.astype(str)
def nm(i):
    s=sqn.get(i) or meta.get(i);return s if isinstance(s,str) and s not in('nan','<NA>') else full.get(i,i)
A=A.assign(ph=np.digitize(A.ov,[6,15]),sp=A.st.isin(['OS','LS','SLA','LWS']).astype(int))
F={y:json.load(open(f'{W}fit/post{y}.json')) for y in range(2008,2027)};AV={}
for y,f in F.items():
    q=A[A.year==y];b=np.zeros((6,5));w=np.zeros((3,5))
    for (ph,sp),g in q.groupby(['ph','sp']):
        c=g.batter_id.value_counts();b[ph*2+sp]=sum(np.array(f['pl'][i]['b'][ph*2+sp])*n for i,n in c.items() if i in f['pl'])/c.sum()
    for ph,g in q.groupby('ph'):
        c=g.bowler_id.value_counts();w[ph]=sum(np.array(f['pl'][i]['w'][ph])*n for i,n in c.items() if i in f['pl'])/c.sum()
    AV[y]=(b,w)
B0,W0=AV[2026];out={}
fo=A.groupby(['match_id','innings','batter_id'],sort=False).seq.min().reset_index();fo['pos']=fo.sort_values('seq').groupby(['match_id','innings']).cumcount()+1;fo['match_id']=fo.match_id.astype(str);fo=fo.merge(pd.DataFrame(M)[['id','y']].rename(columns={'id':'match_id'}),on='match_id')
A4=A.assign(p4=np.digitize(A.ov,[3,6,15]));bw=A4.groupby(['year','bowler_id','p4']).legal.sum().unstack(fill_value=0)/6
for y in F:
    cnt={}
    for m in M:
        if m['y']!=y: continue
        for t,p in((m['t1'],m['p1']),(m['t2'],m['p2'])):
            for i in p: cnt.setdefault(t,{}).setdefault(i,0);cnt[t][i]+=1
    for t,c in cnt.items():
        sel=sorted(c,key=lambda i:-c[i])[:14];pos={i:(fo[(fo.y==y)&(fo.batter_id==i)].pos.mean() if ((fo.y==y)&(fo.batter_id==i)).any() else 11.) for i in sel}
        P=[]
        for i in sel:
            f=F[y]['pl'].get(i)
            if not f: continue
            pr=[round(float(x)/c[i],2) for x in bw.loc[(y,i)].reindex([0,1,2,3],fill_value=0)] if (y,i) in bw.index else [0]*4
            P.append(dict(id=i,n=nm(i),m=c[i],h=f['h'] if f['h']!='U' else 'R',s=f['s'],b=np.rint(np.array(f['b'])-AV[y][0]+B0).astype(int).tolist(),w=np.rint(np.array(f['w'])-AV[y][1]+W0).astype(int).tolist(),pos=round(float(pos[i]),1),pr=pr,wd=f['wd']))
        # twelve: at least enough bowling
        ch=P[:11];rest=P[11:];ov=sum(min(4,sum(p['pr'])) for p in ch);rest.sort(key=lambda p:-(min(4,sum(p['pr'])) if ov<20 else p['m']));ch+=rest[:1]
        out[f'{t}|{y}']=ch
json.dump(out,open('../data/alltime.json','w'),separators=(',',':'));print(len(out),{k:[p['n'] for p in out[k]] for k in('DCH|2009','SRH|2016','MI|2013')})
