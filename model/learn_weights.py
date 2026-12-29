"""Learn how hard to pull each group of ratings towards average (work/lam.npy)."""
from feats import *
D=load();enc=Enc(D);X=enc.x(D);ds=D[D.lg=='IPL'].groupby('year').date.min()
_,_,lam=fit(D,enc,X,ds[2023],3,'em',em=4,iters=40);np.save(W+'lam.npy',lam)
