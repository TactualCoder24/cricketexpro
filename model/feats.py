import pandas as pd,numpy as np,subprocess,os,json,sys
W='work/'
ST=['RF','RM','LF','OS','LS','SLA','LWS','']; HN=['R','L','U']; K=5
def load():
    D=pd.read_pickle(W+'D.pkl'); D=D[D.wides==0].copy()
    r=D.runs_batter.values; y=np.zeros(len(D),np.uint8); y[r==1]=1; y[(r==2)|(r==3)]=2; y[(r==4)|(r==5)]=3; y[r>=6]=4; y[D.wicket.values]=5
    D['y']=y; return D
class Enc:
    """Column index layout; keeps names so parameters can be read back."""
    def __init__(s,D):
        s.off={};s.P=0;s.grp=[];s.names=[];s.G=[]
        s.bat=sorted(set(D.batter_id));s.bow=sorted(set(D.bowler_id));s.ven=sorted(set(D.ven));s.comp=sorted(set(D.lg+'|'+D.year.astype(str)))
        def add(n,size): s.off[n]=s.P;s.P+=size;s.grp+= [len(s.G)]*size;s.G.append(n)
        nb,nw,nv=len(s.bat),len(s.bow),len(s.ven)
        for n,z in [('ov',40),('wk',24),('bf',18),('comp',len(s.comp)),('compPh',len(s.comp)*3),('bat',nb),('batT',nb*2),('batP',nb*3),('bow',nw),('bowP',nw*3),('sh',24),('sp',32),('ven',nv),('venS',nv*3),('venI',nv),('rrr',30)]: add(n,z)
    def x(s,D):
        o=s.off;ov=D.ov.values;ph=np.where(ov<6,0,np.where(ov<15,1,2));inn=(D.innings.values==2).astype(int)
        b=pd.Categorical(D.batter_id,s.bat).codes.astype(np.int64);w=pd.Categorical(D.bowler_id,s.bow).codes.astype(np.int64);v=pd.Categorical(D.ven,s.ven).codes.astype(np.int64);c=pd.Categorical(D.lg+'|'+D.year.astype(str),s.comp).codes.astype(np.int64)
        st=pd.Categorical(D.st,ST).codes.astype(int);hd=pd.Categorical(D.hand,HN).codes.astype(int);spin=((st>=3)&(st<=6)).astype(int)
        bf=np.digitize(D.bf.values,[1,4,9,16,31]);wk=np.minimum(D.wk.values,7)
        sph=np.where(ov<3,0,np.where(ov<6,1,np.where(ov<15,2,3)))
        seg=np.where(spin==1,2,np.where(ov<3,0,1))
        tb=np.where(D.lg=='Hundred',100,D.target_overs.fillna(20).values*6); rr=(D.target_runs.fillna(0).values-D.rs.values)/np.maximum(tb-D.lb.values,1)*6
        rb=np.digitize(rr,[4,6,7.5,9,10.5,12,14,17,22])
        neg=lambda a,m:np.where(m,a,-1)
        X=[o['ov']+inn*20+ov,o['wk']+ph*8+wk,o['bf']+ph*6+bf,o['comp']+c,o['compPh']+c*3+ph,neg(o['bat']+b,b>=0),neg(o['batT']+b*2+spin,b>=0),neg(o['batP']+b*3+ph,b>=0),neg(o['bow']+w,w>=0),neg(o['bowP']+w*3+ph,w>=0),o['sh']+st*3+hd,o['sp']+st*4+sph,neg(o['ven']+v,v>=0),neg(o['venS']+v*3+seg,v>=0),neg(o['venI']+v,(v>=0)&(inn==1)),neg(o['rrr']+ph*10+rb,inn==1)]
        return np.stack(X,1).astype(np.int32)
LAM0=dict(ov=1,wk=5,bf=5,comp=20,compPh=60,bat=20,batT=60,batP=60,bow=30,bowP=60,sh=60,sp=60,ven=60,venS=80,venI=100,rrr=5)
def fit(D,enc,X,T,H,tag,lam=None,init='-',iters=60,em=0,bin_='./fit'):
    age=(pd.Timestamp(T)-D.date).dt.days.values; w=np.where(age>0,.5**(age/(H*365.25)),0); m=w>0.04
    f=f'{W}d_{tag}.bin'
    if lam is None: lam=np.array([[LAM0[g]]*K for g in enc.G],np.float32)
    with open(f,'wb') as h:
        np.array([m.sum(),X.shape[1],enc.P,K,len(enc.G)],np.int32).tofile(h);np.array(enc.grp,np.int32).tofile(h);X[m].tofile(h);D.y.values[m].tofile(h);w[m].astype(np.float32).tofile(h);np.asarray(lam,np.float32).tofile(h)
    out=f'{W}t_{tag}.bin';print(tag,subprocess.run([bin_,f,init,out,str(iters),str(em)],capture_output=True,text=True).stdout.strip(),flush=True);os.remove(f)
    a=np.fromfile(out,np.float32);n=enc.P*K;return a[:n].reshape(-1,K),a[n:2*n].reshape(-1,K),a[2*n:].reshape(-1,K)
def prob(th,X,drop=None):
    s=np.zeros((len(X),K),np.float32)
    for q in range(X.shape[1]):
        x=X[:,q];s+=np.where((x>=0)[:,None],th[np.maximum(x,0)],0)
    e=np.exp(np.concatenate([np.zeros((len(X),1),np.float32),s],1));return e/e.sum(1,keepdims=True)
