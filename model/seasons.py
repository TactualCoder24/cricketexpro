"""Fit the ball model as of every date we need and export compact parameter files."""
from feats import *
os.makedirs(W+'fit',exist_ok=True)
D=load();enc=Enc(D);X=enc.x(D);lam=np.load(W+'lam.npy');M=pd.read_pickle(W+'M.pkl')
full=pd.read_pickle(W+'D.pkl')
ipl=D[D.lg=='IPL'];st=ipl.groupby('year').date.min();en=ipl.groupby('year').date.max()
nm=pd.concat([D[['batter_id','batter']].set_axis(['i','n'],axis=1),D[['bowler_id','bowler']].set_axis(['i','n'],axis=1)]).drop_duplicates('i',keep='last').set_index('i').n
sm,hm=json.load(open(W+'styles.json'));o=enc.off
RUN=np.array([1,2.05,4,6,0.])
# entry position per batter-innings
first=full.groupby(['mi','innings','batter_id'],sort=False).agg(seq=('seq','min'),date=('date','first'),lg=('lg','first')).reset_index()
first['pos']=first.sort_values('seq').groupby(['mi','innings']).cumcount()+1
full['ph4']=np.digitize(full.ov,[3,6,15]);
bo=full.groupby(['mi','innings','bowler_id','ph4'],sort=False).agg(b=('legal','sum'),date=('date','first'),lg=('lg','first')).reset_index()
wd=full[full.lg.isin(['IPL','T20I','SMAT','BBL','SA20','CPL','PSL','ILT20'])]
def usage(T,H=1.0):
    T=pd.Timestamp(T);g=first[first.date<T];w=.5**((T-g.date).dt.days/(365*H))*np.where(g.lg=='IPL',3,1)
    a=pd.DataFrame(dict(i=g.batter_id,w=w,wp=w*g.pos)).groupby('i').sum();pos=((a.wp+.15*7)/(a.w+.15))
    b=bo[bo.date<T];w=.5**((T-b.date).dt.days/(365*H))*np.where(b.lg=='IPL',3,1)
    c=pd.DataFrame(dict(i=b.bowler_id,p=b.ph4,x=w*b.b/6)).pivot_table(index='i',columns='p',values='x',aggfunc='sum',fill_value=0)
    # matches played (weighted): any batting or bowling appearance
    ap=pd.concat([g[['mi','batter_id','date','lg']].set_axis(['mi','i','d','lg'],axis=1),b[['mi','bowler_id','date','lg']].set_axis(['mi','i','d','lg'],axis=1)]).drop_duplicates(['mi','i'])
    ap['w']=.5**((T-ap.d).dt.days/(365*H))*np.where(ap.lg=='IPL',3,1);n=ap.groupby('i').w.sum()
    prop=c.div(n.reindex(c.index)+.3,axis=0)
    z=wd[wd.date<T];z=z[z.date>T-pd.Timedelta(days=1500)];ws=z.groupby('bowler_id').agg(w=('wides','size'),k=('wides',lambda s:(s>0).sum()));base=ws.k.sum()/ws.w.sum();wide=(ws.k+base*300)/(ws.w+300)
    return pos,prop,wide,base,n
def export(tag,T,compyr,players):
    th,h,_=fit(D,enc,X,T,3,'s'+tag,lam=lam,iters=60)
    c=enc.comp.index(f'IPL|{compyr}') if f'IPL|{compyr}' in enc.comp else None
    pos,prop,wide,wb,n=usage(T)
    R=lambda a:np.rint(np.asarray(a)*1000).astype(int).tolist();g=lambda k,i,m=1:th[o[k]+i*m:o[k]+i*m+m]
    phs=np.array([0]*6+[1]*9+[2]*5)
    cb=(th[o['comp']+c]+th[o['compPh']+c*3+phs]) if c is not None else np.zeros((20,5))
    P=dict(tag=tag,T=str(T)[:10],base=[R(th[o['ov']+i*20:o['ov']+i*20+20]+cb) for i in(0,1)],wk=R(th[o['wk']:o['wk']+24]),bf=R(th[o['bf']:o['bf']+18]),rrr=R(th[o['rrr']:o['rrr']+30]),sh=R(th[o['sh']:o['sh']+24]),sp=R(th[o['sp']:o['sp']+32]),wideBase=round(wb,4),ven={},pl={})
    for v in sorted(set(ipl.ven)):
        i=enc.ven.index(v);P['ven'][v]=R(np.concatenate([g('ven',i),g('venS',i,3),g('venI',i)]))
    bi={b:i for i,b in enumerate(enc.bat)};wi={b:i for i,b in enumerate(enc.bow)}
    for p in players:
        a=np.zeros((6,5));sb=sw=.0;nb=nw=0
        if p in bi:
            i=bi[p];b=g('bat',i)[0];t=g('batT',i,2);q=g('batP',i,3)
            for ph in range(3):
                for s in range(2): a[ph*2+s]=b+t[s]+q[ph]
            nb=h[o['bat']+i].max()
            sb=1/np.sqrt(h[o['bat']+i]+lam[enc.G.index('bat')])
        else: sb=1/np.sqrt(lam[enc.G.index('bat')])
        w=np.zeros((3,5))
        if p in wi:
            i=wi[p];w=g('bow',i)+g('bowP',i,3);sw=1/np.sqrt(h[o['bow']+i]+lam[enc.G.index('bow')])
        else: sw=1/np.sqrt(lam[enc.G.index('bow')])
        P['pl'][p]=dict(n=nm.get(p,p),h=hm.get(p,'R'),s=sm.get(p,'') or ('RM' if p in prop.index and prop.loc[p].sum()>.3 else ''),b=R(a),w=R(w),pos=round(float(pos.get(p,8)),2),pr=[round(float(x),3) for x in prop.loc[p]] if p in prop.index else [0]*4,wd=round(float(wide.get(p,wb)),4),sb=R(sb),sw=R(sw),n1=round(float(n.get(p,0)),1))
    json.dump(P,open(W+f'fit/{tag}.json','w'),separators=(',',':'))
    return th,h
if __name__=='__main__':
    n2i={}
    for _,r in ipl[['batter','batter_id']].drop_duplicates().iterrows(): n2i[r.batter]=r.batter_id
    allp=pd.concat([full[full.lg=='IPL'][['batter','batter_id']].set_axis(['n','i'],axis=1),full[full.lg=='IPL'][['bowler','bowler_id']].set_axis(['n','i'],axis=1),full[full.lg=='IPL'][['non_striker','batter_id']].set_axis(['n','i'],axis=1).iloc[0:0]]).drop_duplicates()
    dup=allp.groupby('n').i.nunique();print('ambiguous names',dup[dup>1].index.tolist());n2i=dict(zip(allp.n,allp.i))
    mi=pd.read_csv('raw/ritesh/csv/Match_Info.csv');xi={}
    for r in mi.itertuples(): xi[str(r.match_number)]=[[ (n2i.get(x.strip()) or 'x:'+x.strip()) for x in str(s).split(',')] for s in (r.team1_players,r.team2_players)]+[r.team1,r.team2,r.toss_winner,r.toss_decision]
    json.dump(xi,open(W+'xi.json','w'));json.dump({v:k for k,v in n2i.items()},open(W+'iplnames.json','w'))
    ymap=dict(zip(M[M.lg=='IPL'].match_id.astype(str),M[M.lg=='IPL'].year));ps={}
    for k,v in xi.items(): ps.setdefault(ymap.get(k),set()).update(v[0]+v[1])
    for y in range(2009,2027): export(f'pre{y}',st[y],y-1,sorted(ps[y]))
    for y in range(2008,2027): export(f'post{y}',en[y]+pd.Timedelta(days=1),y,sorted(ps[y]))
    sq=json.load(open('squads.json'));ids=sorted({p['id'] for t in sq.values() for p in t})
    th,h=export('now','2026-12-29',2026,ids);np.savez(W+'now.npz',th=th,h=h)
