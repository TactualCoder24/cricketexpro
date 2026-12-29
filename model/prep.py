"""Turn the Cricsheet men's T20 snapshot into a feature table for the ball model."""
import pandas as pd, numpy as np, json, re
SN='raw/gb/data/snapshot/'
M=pd.read_parquet(SN+'matches.parquet'); D=pd.read_parquet(SN+'deliveries.parquet')
FULL={'India','Australia','England','South Africa','New Zealand','Pakistan','West Indies','Sri Lanka','Bangladesh','Afghanistan','Zimbabwe','Ireland'}
LG={'Indian Premier League':'IPL','Vitality Blast':'Blast','Vitality Blast Men':'Blast','NatWest T20 Blast':'Blast','Syed Mushtaq Ali Trophy':'SMAT','Big Bash League':'BBL','Bangladesh Premier League':'BPL','Caribbean Premier League':'CPL','Pakistan Super League':'PSL','Super Smash':'SuperSmash',"The Hundred Men's Competition":'Hundred','CSA T20 Challenge':'CSA','Ram Slam T20 Challenge':'CSA','MiWAY T20 Challenge':'CSA','Mzansi Super League':'MSL','Lanka Premier League':'LPL','International League T20':'ILT20','SA20':'SA20','Major Clubs T20 Tournament':'MajorClubs','Major League Cricket':'MLC','Nepal Premier League':'NPL','European T20 Premier League':'ETPL'}
M['lg']=M.event.map(LG)
fm=M.team1.isin(FULL)&M.team2.isin(FULL)&M.lg.isna(); M.loc[fm,'lg']='T20I'
M=M[M.lg.notna()].copy(); M['date']=pd.to_datetime(M.date)
VN=[('Wankhede','Wankhede, Mumbai'),('Brabourne','Brabourne, Mumbai'),('DY Patil','DY Patil, Navi Mumbai'),('Arun Jaitley|Feroz Shah','Arun Jaitley, Delhi'),('Eden Gardens(?!, Auck)|^Eden Gardens$','Eden Gardens, Kolkata'),('Chinnaswamy','Chinnaswamy, Bengaluru'),('Chidambaram','Chepauk, Chennai'),('Rajiv Gandhi International','Uppal, Hyderabad'),('Narendra Modi|Motera','Narendra Modi, Ahmedabad'),('Ekana','Ekana, Lucknow'),('Sawai Mansingh','Sawai Mansingh, Jaipur'),('Yadavindra|Mullanpur','Mullanpur, New Chandigarh'),('IS Bindra|Punjab Cricket Association','PCA Mohali'),('Dharamsala|Himachal Pradesh Cricket Association Stadium','Dharamsala'),('Barsapara','Barsapara, Guwahati'),('Shaheed Veer','Raipur'),('Visakhapatnam','Visakhapatnam'),('Maharashtra Cricket Association Stadium|Subrata Roy','MCA, Pune'),('Holkar','Holkar, Indore'),('Dubai International','Dubai'),('Sheikh Zayed|Zayed Cricket','Abu Dhabi'),('Sharjah','Sharjah'),('JSCA','Ranchi'),('Saurashtra','Rajkot'),('Barabati','Cuttack'),('Vidarbha Cricket Association Stadium, Jamtha','Nagpur'),('Green Park','Kanpur'),('Nehru Stadium, Kochi','Kochi'),('Newlands','Newlands, Cape Town'),('Kingsmead','Kingsmead, Durban'),("St George","St George's Park, Gqeberha"),('SuperSport Park','Centurion'),('Wanderers','Wanderers, Johannesburg'),('Buffalo Park','East London'),('Kimberley|Diamond Oval','Kimberley'),('Mangaung|Bloemfontein','Bloemfontein')]
def vn(v):
    v=str(v)
    if 'Auckland' in v: return v
    for p,n in VN:
        if re.search(p,v): return n
    return v.split(',')[0]
M['ven']=M.venue.map(vn)
M['abn']=M.result.astype(str).eq('no result')
M=M.sort_values(['date','match_id']).reset_index(drop=True); M['mi']=M.index
D=D[D.innings<=2].merge(M[['match_id','mi','lg','ven','year','target_runs','target_overs','date']],on='match_id').sort_values(['mi','innings','seq']).reset_index(drop=True)
print(len(M),len(D)); print(M.lg.value_counts().to_dict())
# meta
mt=pd.read_pickle('work/meta.pkl'); mt=mt[mt.cricsheet_id.notna()].drop_duplicates('cricsheet_id').set_index('cricsheet_id')
def sty(s):
    s=str(s).lower()
    if s in('nan','<na>','none','') : return ''
    l='left' in s
    if 'orthodox' in s: return 'SLA'
    if 'wrist' in s or 'unorthodox' in s or 'chinaman' in s: return 'LWS'
    if 'legbreak' in s or 'googly' in s or 'leg spin' in s: return 'LS'
    if 'offbreak' in s or 'off spin' in s: return 'OS'
    if 'fast' in s: return 'LF' if l else ('RM' if s.replace('right-arm ','').startswith('medium') else 'RF')
    if 'medium' in s or 'slow' in s: return 'LF' if l else 'RM'
    return ''
sm={i:sty(s) for i,s in mt.bowling_style.items()}; hm={i:('L' if 'left' in str(s).lower() else 'R') for i,s in mt.batting_style.items() if str(s) not in('nan','<NA>','None')}
OV=json.load(open('styles_override.json')); 
for i,(h,s) in OV.items():
    if h: hm[i]=h
    if s: sm[i]=s
D['st']=D.bowler_id.map(sm).fillna(''); D['hand']=D.batter_id.map(hm).fillna('U')
print('bowl style missing share',(D.st=='').mean(),'IPL',(D[D.lg=='IPL'].st=='').mean()); print(D[(D.lg=='IPL')&(D.st=='')].groupby('bowler').size().sort_values().tail(12))
# state
g=D.groupby(['mi','innings'],sort=False)
D['lb']=g.legal.cumsum()-D.legal            # legal balls before
D['wk']=(g.wicket.cumsum()-D.wicket).clip(upper=9).astype(int)
D['rs']=g.runs_total.cumsum()-D.runs_total
D['ov']=(D.lb//6).clip(upper=19).astype(int)
hun=D.lg.eq('Hundred'); D.loc[hun,'ov']=(D.lb[hun]*1.2//6).clip(upper=19).astype(int)
fb=(D.wides==0); D['bf']=(fb.astype(int)).groupby([D.mi,D.innings,D.batter_id]).cumsum()-fb.astype(int)
D.to_pickle('work/D.pkl'); M.to_pickle('work/M.pkl'); json.dump([sm,hm],open('work/styles.json','w'))
