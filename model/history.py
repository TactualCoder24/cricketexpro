import pandas as pd,numpy as np,json
W='work/';OUT='../data/'
D=pd.read_pickle(W+'D.pkl');M=json.load(open(W+'matches.json'));A=D[D.lg=='IPL'].copy();A['match_id']=A.match_id.astype(str)
full=json.load(open(W+'iplnames.json'));S=json.load(open('squads.json'))
meta=pd.read_pickle(W+'meta.pkl');meta=meta[meta.cricsheet_id.notna()].drop_duplicates('cricsheet_id').set_index('cricsheet_id').name.astype(str)
sqn={p['id']:p['name'] for t in S.values() for p in t}
def nm(i):
    if i in sqn: return sqn[i]
    s=meta.get(i); return s if isinstance(s,str) and s not in('nan','<NA>') else full.get(i,i)
dump=lambda o,f:json.dump(o,open(OUT+f,'w'),separators=(',',':'),default=lambda x:x.item() if hasattr(x,'item') else str(x))
BW=~A.wicket_kind.isin(['run out','retired out','retired hurt','obstructing the field'])
A['bw']=(A.wicket&BW).astype(int);A['conc']=A.runs_batter+A.wides+A.noballs;A['bf1']=(A.wides==0).astype(int);A['spin']=A.st.isin(['OS','LS','SLA','LWS']);A['pace']=A.st.isin(['RF','RM','LF']);A['ph']=np.digitize(A.ov,[6,15])
mm=pd.DataFrame(M)
# matches washed out without a ball are not in Cricsheet; the PBKS-DC game of 8 May 2025 was voided and replayed
WASH=[('2008-05-22','Arun Jaitley, Delhi','DC','KKR'),('2009-04-21','Kingsmead, Durban','MI','RR'),('2009-04-25','Newlands, Cape Town','CSK','KKR'),('2011-04-19','Chinnaswamy, Bengaluru','RCB','RR'),('2012-04-24','Eden Gardens, Kolkata','KKR','DCH'),('2012-04-25','Chinnaswamy, Bengaluru','RCB','CSK'),('2015-04-26','Eden Gardens, Kolkata','KKR','RR'),('2017-04-25','Chinnaswamy, Bengaluru','RCB','SRH'),('2024-05-13','Narendra Modi, Ahmedabad','GT','KKR'),('2024-05-16','Uppal, Hyderabad','SRH','GT'),('2024-05-19','Barsapara, Guwahati','RR','KKR'),('2025-05-17','Chinnaswamy, Bengaluru','RCB','KKR')]
mm=mm[~((mm.d=='2025-05-08')&mm.nr)]
mm=pd.concat([mm,pd.DataFrame([dict(id='w%d'%i,y=int(d[:4]),d=d,v=v,t1=a,t2=b,nr=True,tie=False,dl=False,po=False,i1=None,i2=None,w=None,bf=None,wash=True) for i,(d,v,a,b) in enumerate(WASH)])]).sort_values('d',kind='stable')
for c in('nr','tie','dl','po'): mm[c]=mm[c].astype(bool)
mm=mm.astype(object).where(mm.notna(),None);mm['y']=mm.y.astype(int)
A=A.merge(mm[['id','t1','t2','bf','w']].rename(columns={'id':'match_id','bf':'bfst'}),on='match_id');A['bt']=np.where(A.innings==1,A.bfst,np.where(A.bfst==A.t1,A.t2,A.t1));A['bwt']=np.where(A.bt==A.t1,A.t2,A.t1)
seasons={}
for y,g in mm.groupby('y'):
    T={}
    for r in g[~g.po.astype(bool)].itertuples():
        for t in(r.t1,r.t2): T.setdefault(t,dict(t=t,p=0,w=0,l=0,n=0,pts=0,rf=0,bf=0,ra=0,ba=0))['p']+=1
        if r.nr or not isinstance(r.w,str):
            for t in(r.t1,r.t2): T[t]['n']+=1;T[t]['pts']+=1
            continue
        l=r.t2 if r.w==r.t1 else r.t1;T[r.w]['w']+=1;T[r.w]['pts']+=2;T[l]['l']+=1
        if r.i1 and r.i2:
            a=r.bf;b=r.t2 if a==r.t1 else r.t1;bl=lambda i,mx:mx if i[1]>=10 else i[2];ov=r.ov*6
            i1r=r.i1[0];b1=int(ov)
            if r.dl: i1r=int(A[(A.match_id==r.id)&(A.innings==2)].target_runs.iloc[0])-1;b1=int(ov)
            b2=int(ov) if r.i2[0]<=i1r else r.i2[2];T[a]['rf']+=i1r;T[a]['bf']+=b1;T[b]['ra']+=i1r;T[b]['ba']+=b1;T[b]['rf']+=r.i2[0];T[b]['bf']+=b2;T[a]['ra']+=r.i2[0];T[a]['ba']+=b2
    tb=[]
    for t in T.values(): tb.append([t['t'],t['p'],t['w'],t['l'],t['n'],t['pts'],round(6*(t['rf']/max(t['bf'],1)-t['ra']/max(t['ba'],1)),3)])
    tb.sort(key=lambda x:(-x[5],-x[6]));q=A[A.year==y]
    b=q.groupby('batter_id').agg(r=('runs_batter','sum'),b=('bf1','sum'),t=('bt','last'));b['x']=q[q.runs_batter>=6].groupby('batter_id').size();b=b.fillna(0).sort_values('r',ascending=False).head(10)
    w=q.groupby('bowler_id').agg(w=('bw','sum'),r=('conc','sum'),b=('legal','sum'),t=('bwt','last'));w['e']=w.r/w.b*6;w=w.sort_values(['w','e'],ascending=[False,True]).head(10)
    fin=g[g.po.astype(bool)].iloc[-1];po=[[r.t1,r.t2,r.w] for r in g[g.po.astype(bool)].itertuples()]
    ms=[[r.d,r.v,r.t1,r.t2,r.bf,r.i1[:2]+[r.i1[2]] if r.i1 else None,r.i2 if r.i2 else None,r.w if isinstance(r.w,str) else None,int(r.tie),int(r.dl),int(r.po),r.pom] for r in g.itertuples()]
    seasons[int(y)]=dict(tb=tb,champ=fin.w,ru=fin.t2 if fin.w==fin.t1 else fin.t1,po=po,bat=[[nm(i),r.t,int(r.r),int(r.b),int(r.x)] for i,r in b.iterrows()],bowl=[[nm(i),r.t,int(r.w),round(r.e,2)] for i,r in w.iterrows()],m=ms)
dump(seasons,'seasons.json')
for y in(2008,2009,2012,2015,2019,2023,2024,2025,2026): print(y,seasons[y]['champ'],len(seasons[y]['m']),[(x[0],x[5],x[6]) for x in seasons[y]['tb']],seasons[y]['bat'][0],seasons[y]['bowl'][0])
# trends
tr=[]
for y,q in A.groupby('year'):
    f=q[q.innings==1];mt=mm[(mm.y==y)&~mm.nr.astype(bool)&~mm.dl.astype(bool)];i1=[i[0] for i in mt.i1 if i];r=dict(y=int(y),n=len(mm[mm.y==y]),avg1=round(float(np.mean(i1)),1),t200=round(float(np.mean([x>=200 for x in i1])),3),rr=round(q.runs_total.sum()/q.legal.sum()*6,2),ph=[round(z.runs_total.sum()/z.legal.sum()*6,2) for _,z in q.groupby('ph')],six=round((q.runs_batter>=6).sum()/len(mt),2),four=round((q.runs_batter==4).sum()/len(mt),2),dot=round(((q.runs_total==0)&q.legal).sum()/q.legal.sum(),3),spin=round(q[q.legal].spin.mean(),3),es=round(q[q.spin].conc.sum()/q[q.spin].legal.sum()*6,2),ep=round(q[q.pace].conc.sum()/q[q.pace].legal.sum()*6,2),chase=round(float(np.mean([(m.w!=m.bf) for m in mt.itertuples() if isinstance(m.w,str)])),3),fld=round(float(np.mean(mm[mm.y==y].td=='field')),3),wk=round(q.wicket.sum()/q.legal.sum()*120,2),swk=round(q[q.spin].bw.sum()/max(q.bw.sum(),1),3))
    # win% by powerplay lead and by top-4 etc
    tr.append(r)
dump(tr,'trends.json');print(tr[0],tr[-1])
# venues
V={};P=json.load(open(W+'fit/now.json'))
for v,q in A.groupby('ven'):
    ms=mm[(mm.v==v)&~mm.nr.astype(bool)];rec=ms[ms.y>=2023]
    def st(ms,q):
        z=ms[~ms.dl.astype(bool)];i1=[i[0] for i in z.i1 if i]
        if not i1: return None
        bat1=[m.w==m.bf for m in z.itertuples() if isinstance(m.w,str)];tw=[m.w==m.tw for m in ms.itertuples() if isinstance(m.w,str) and isinstance(m.tw,str)]
        ec=lambda s:round(s.conc.sum()/s.legal.sum()*6,2) if s.legal.sum()>120 else None
        return dict(n=len(ms),avg1=round(float(np.mean(i1))),hi=max(i1),lo=min(i1),bf=round(float(np.mean(bat1)),3),toss=round(float(np.mean(tw)),3),fld=round(float(np.mean(ms.td=='field')),3),rr=round(q.runs_total.sum()/q.legal.sum()*6,2),es=ec(q[q.spin]),ep=ec(q[q.pace]),pp=ec(q[q.pace&(q.ov<3)]),dt=ec(q[q.ov>=15]),swk=round(q[q.spin].bw.sum()/max(q.bw.sum(),1),3),ps=round(q[q.legal].spin.mean(),3),e1=ec(q[q.innings==1]),e2=ec(q[q.innings==2]),pw=round(q[q.pace&(q.ov<3)].bw.sum()/max(len(q.drop_duplicates('mi'))*2,1),2))
    V[v]=dict(all=st(ms,q),rec=st(rec,q[q.year>=2023]) if len(rec) else None,y=[int(ms.y.min()),int(ms.y.max())],mod=P['ven'].get(v))
dump(V,'venues.json');print({k:(x['all']['n'],x['rec'] and x['rec']['avg1']) for k,x in V.items() if x['rec']})
# franchise table and head to head
fr={};h={}
for m in M:
    for t in(m['t1'],m['t2']):
        f=fr.setdefault(t,dict(p=0,w=0,t=0,f=0,y=[],po=0));f['p']+=1;f['w']+=m['w']==t
        if m['y'] not in f['y']: f['y'].append(m['y'])
    a,b=sorted((m['t1'],m['t2']));z=h.setdefault(a+'|'+b,[0,0,0]);z[0 if m['w']==a else 1 if m['w']==b else 2]+=1
for y,s in seasons.items():
    fr[s['champ']]['t']+=1;fr[s['champ']]['f']+=1;fr[s['ru']]['f']+=1
    for t in {t for p in s['po'] for t in p[:2]}: fr[t]['po']+=1
dump(dict(fr=fr,h2h=h),'teams.json');print({k:(v['p'],v['w'],v['t'],v['f'],v['po']) for k,v in fr.items()})
# player form by league and season, plus IPL career, for 2027 squads and record books
ids={p['id'] for t in S.values() for p in t};X=D[D.batter_id.isin(ids)|D.bowler_id.isin(ids)].copy()
X['bw']=(X.wicket&~X.wicket_kind.isin(['run out','retired out','retired hurt','obstructing the field'])).astype(int);X['conc']=X.runs_batter+X.wides+X.noballs;X['bf1']=(X.wides==0).astype(int);X['spin']=X.st.isin(['OS','LS','SLA','LWS'])
outs=X[X.wicket].assign(b=np.where(X[X.wicket].player_out==X[X.wicket].batter,X[X.wicket].batter_id,''))
F={i:{'f':[],'c':None} for i in ids}
def rows(k1,flt,lab):
    b=X[flt&X.batter_id.isin(ids)].groupby(['batter_id']+k1).agg(m=('mi','nunique'),r=('runs_batter','sum'),b=('bf1','sum'));o=outs[flt.reindex(outs.index)&(outs.b!='')].groupby(['b']+k1).size()
    w=X[flt&X.bowler_id.isin(ids)].groupby(['bowler_id']+k1).agg(m=('mi','nunique'),w=('bw','sum'),c=('conc','sum'),l=('legal','sum'));R={}
    for i,r in b.iterrows(): R[i]=[int(r.m),int(r.r),int(r.b),int(o.get(i,0)),0,0,0]
    for i,r in w.iterrows(): z=R.setdefault(i,[0]*7);z[0]=max(z[0],int(r.m));z[4:]=[int(r.w),int(r.c),int(r.l)]
    return R
for (i,l,y),r in rows(['lg','year'],X.date>='2024-01-01','').items(): F[i]['f'].append([l,int(y)]+r)
for (i,l),r in rows(['lg'],X.lg=='IPL','').items(): F[i]['c']=r
sp=X[(X.date>='2023-06-01')&X.batter_id.isin(ids)].groupby(['batter_id','spin']).agg(r=('runs_batter','sum'),b=('bf1','sum'))
for (i,s),r in sp.iterrows(): F[i].setdefault('vs',[None,None])[int(s)]=[int(r.r),int(r.b)]
for i in F: F[i]['f'].sort(key=lambda z:(-z[1],-z[3]-15*z[6]))
dump(F,'form.json')
