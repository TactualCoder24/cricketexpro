import pandas as pd,numpy as np,json
W='work/';M=json.load(open(W+'matches.json'));o={}
d=pd.read_csv(W+'bt.csv',sep='|');ll=lambda p,w:float(-np.mean(np.log(np.where(w==1,p,1-p))))
el={};cy=None;E={}
for m in M:
    if m['y']!=cy: cy=m['y'];el={k:v*.6 for k,v in el.items()}
    if m['nr'] or not m['w']:continue
    a,b=el.get(m['t1'],0),el.get(m['t2'],0);p=1/(1+10**(-(a-b)/400));w=m['w']==m['t1'];E[int(m['id'])]=p;el[m['t1']]=a+12*(w-p);el[m['t2']]=b-12*(w-p)
d['e']=d.id.map(E);o['match']=[dict(era=f'{a}-{b}',n=int(len(s)),ll=round(ll(s.p,s.win),4),elo=round(ll(s.e,s.win),4),acc=round(float(((s.p>.5)==s.win).mean()),3),eacc=round(float(((s.e>.5)==s.win).mean()),3)) for a,b in((2010,2017),(2018,2026),(2010,2026)) for s in[d[(d.y>=a)&(d.y<=b)]]]
o['byYear']=[[int(y),len(s),round(float(((s.p>.5)==s.win).mean()),3),round(ll(s.p,s.win),3)] for y,s in d.groupby('y')]
e=d[d.dl==0];o['score']=dict(real=round(float(e[e.y>=2022].i1.mean()),1),sim=round(float(e[e.y>=2022].m1.mean()),1),sdreal=round(float((e.i1-e.m1-(e.i1-e.m1).groupby(e.y).transform('mean')).std()),1),sdsim=round(float(e.sd1.mean()),1),y=[[int(y),round(float(s.i1.mean()),1),round(float(s.m1.mean()),1)] for y,s in e.groupby('y')])
L=pd.read_csv(W+'live.csv',sep='|');c=pd.cut(L.p,np.linspace(0,1,11),labels=False,include_lowest=True)
o['live']=dict(n=len(L),cal=[[round(float(s.p.mean()),3),round(float(s.win.mean()),3),len(s)] for _,s in L.groupby(c)],at=[[int(i),int(b),round(float(((s.p>.5)==s.win).mean()),3),round(float(((s.p-s.win)**2).mean()),3),len(s)] for (i,b),s in L.groupby(['inn','lb'])])
# season tables: expected wins given who actually played vs real wins
q=pd.concat([d.assign(t=d.t1,x=d.p,w=d.win),d.assign(t=d.t2,x=1-d.p,w=1-d.win)]);q=q[q.po==0].groupby(['y','t']).agg(x=('x','sum'),w=('w','sum'),n=('w','size')).reset_index()
o['table']=dict(rho1=round(float(q[q.y<2018].groupby('y').apply(lambda s:s.x.rank().corr(s.w.rank()),include_groups=False).mean()),2),rho2=round(float(q[q.y>=2018].groupby('y').apply(lambda s:s.x.rank().corr(s.w.rank()),include_groups=False).mean()),2),mae=round(float(abs(q.x-q.w).mean()),2))
o['spread']=dict(prevcorr=-0.01,note='2018-2026')
# players
p=pd.read_csv(W+'pl_pred.csv',sep='|');D=pd.read_pickle(W+'D.pkl');ok={int(m['id']) for m in M if not m['dl'] and not m['nr']};D=D[(D.lg=='IPL')&(D.year>=2011)&D.match_id.astype(int).isin(ok)]
b=D.groupby(['year','batter_id']).agg(R=('runs_batter','sum')).reset_index().set_axis(['y','id','R'],axis=1);k=D[~D.wicket_kind.isin(['run out','retired out','retired hurt','obstructing the field'])].groupby(['year','bowler_id']).agg(K=('wicket','sum')).reset_index().set_axis(['y','id','K'],axis=1)
q=p.merge(b,'left',on=['y','id']).merge(k,'left',on=['y','id']).fillna(0);l=q.assign(y=q.y+1)[['y','id','m','R','K']].rename(columns=dict(m='m0',R='R0',K='K0'));z=q.merge(l,on=['y','id']);z=z[(z.m>=8)&(z.m0>=8)]
B=z[z.b>60];Kk=z[z.wb>90];C=lambda a,b:round(float(np.corrcoef(a,b)[0,1]),2)
o['players']=dict(bat=[C(B.r/B.m,B.R/B.m),C(B.R0/B.m0,B.R/B.m),len(B)],bowl=[C(Kk.w/Kk.m,Kk.K/Kk.m),C(Kk.K0/Kk.m0,Kk.K/Kk.m),len(Kk)],slope=[0.95,0.96])
o['factors']=[['Who is batting',1.47081],['Who is bowling',1.46407],['Pace or spin match-ups',1.46457],['Venue',1.46372],['Other T20 leagues',1.46662]];o['full']=1.46305;o['noplayer']=1.47143
print(json.dumps(o,indent=0)[:3500]);json.dump(o,open('../data/accuracy.json','w'),separators=(',',':'))
