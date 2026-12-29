from feats import *
import statsmodels.api as sm
D=load();enc=Enc(D);X=enc.x(D);RV=np.array([0,1,2.05,4,6,-5.5]);o=enc.off;out=[]
for y in range(2010,2027):
    a=np.fromfile(f'{W}t_spre{y}.bin',np.float32);n=enc.P*K;th=a[:n].reshape(-1,K);h=a[n:2*n].reshape(-1,K)
    m=((D.lg=='IPL')&(D.year==y)).values;x=X[m].copy();ca=enc.comp.index(f'IPL|{y}');cb=enc.comp.index(f'IPL|{y-1}');x[:,3]+=cb-ca;x[:,4]+=(cb-ca)*3
    d=D[m];act=RV[d.y.values];full=prob(th,x)@RV
    def alt(cols):
        z=x.copy();z[:,cols]=-1;return prob(th,z)@RV
    nb=alt([5,6,7]);nw=alt([8,9])
    out.append(pd.DataFrame(dict(y=y,bat=d.batter_id.values,bow=d.bowler_id.values,act=act,full=full,nb=nb,nw=nw,hb=h[np.maximum(x[:,5],0)].max(1)*(x[:,5]>=0),hw=h[np.maximum(x[:,8],0)].max(1)*(x[:,8]>=0),spin=d.st.isin(['OS','LS','SLA','LWS']).values,ph=np.digitize(d.ov,[6,15]))))
q=pd.concat(out);q.to_pickle(W+'pl_oos.pkl');q['lvl']=q.groupby('y').act.transform('mean')-q.groupby('y').full.transform('mean')
for who,nz,hh in(('bat','nb','hb'),('bow','nw','hw')):
    g=q.groupby(['y',who]).agg(n=('act','size'),r=('act','sum'),z=(nz,'sum'),f=('full','sum'),l=('lvl','sum'),h=(hh,'first')).reset_index()
    g['obs']=(g.r-g.l-g.z)/g.n;g['pred']=(g.f-g.z)/g.n
    for lo,hi in((0,1e9),(0,60),(60,250),(250,1e9)):
        s=g[(g.h>=lo)&(g.h<hi)];r=sm.WLS(s.obs,sm.add_constant(s.pred),weights=s.n).fit();print(who,lo,hi,'n',len(s),'const',r.params.iloc[0].round(3),'slope',r.params.iloc[1].round(2),'+-',r.bse.iloc[1].round(2),'sd pred',np.sqrt(np.average((s.pred-np.average(s.pred,weights=s.n))**2,weights=s.n)).round(3))
