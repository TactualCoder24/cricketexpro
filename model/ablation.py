from feats import *
import tune_ev as T
D=load();enc=Enc(D);X=enc.x(D);lam=np.load(W+'lam.npy');ds=D[D.lg=='IPL'].groupby('year').date.min()
G=enc.G
def run(name,mod):
    l=lam.copy()
    for g,s in mod.items(): l[G.index(g)]*=s
    r=[]
    for yr in (2023,2024,2025,2026):
        th,_,_=fit(D,enc,X,ds[yr],3,'t2',lam=l,iters=40);r.append(T.ev(D,enc,X,th,yr))
    r=np.mean(r,0);print('>>',name,r.round(5).tolist(),flush=True)
OFF=1e6
run('all',{})
run('inter x3',{'batT':3,'batP':3,'bowP':3})
run('inter x8',{'batT':8,'batP':8,'bowP':8})
run('inter x3, main x2',{'batT':3,'batP':3,'bowP':3,'bat':2,'bow':2})
run('inter x3, ven x3',{'batT':3,'batP':3,'bowP':3,'ven':2,'venS':3,'venI':3,'compPh':3})
run('no player',{'bat':OFF,'bow':OFF,'batT':OFF,'batP':OFF,'bowP':OFF})
run('no venue',{'ven':OFF,'venS':OFF,'venI':OFF})
run('no style matchup',{'sh':OFF,'sp':OFF,'batT':OFF})
run('no batters',{'bat':OFF,'batT':OFF,'batP':OFF})
run('no bowlers',{'bow':OFF,'bowP':OFF})
# IPL-only training
m=(D.lg=='IPL').values;D2=D[m].reset_index(drop=True);X2=X[m];r=[]
for yr in (2023,2024,2025,2026):
    th,_,_=fit(D2,enc,X2,ds[yr],3,'t2',lam=lam,iters=40);r.append(T.ev(D2,enc,X2,th,yr))
print('>> IPL data only',np.mean(r,0).round(5).tolist())
