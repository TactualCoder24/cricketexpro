import numpy as np
from feats import prob
def ev(D,enc,X,th,yr):
    m=((D.lg=='IPL')&(D.year==yr)).values;x=X[m].copy();a=enc.comp.index(f'IPL|{yr}');b=enc.comp.index(f'IPL|{yr-1}');x[:,3]+=b-a;x[:,4]+=(b-a)*3
    p=prob(th,x);y=D.y.values[m];runs=np.array([0,1,2,4,6,0]);return -np.log(p[np.arange(len(y)),y]).mean(),np.corrcoef(p@runs,runs[y])[0,1]
