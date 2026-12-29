"""One tidy record per IPL match: teams, line-ups, toss, scores, winner (work/matches.json)."""
import pandas as pd,json
W='work/'
canon={'Delhi Daredevils':'DC','Delhi Capitals':'DC','Kings XI Punjab':'PBKS','Punjab Kings':'PBKS','Royal Challengers Bangalore':'RCB','Royal Challengers Bengaluru':'RCB','Chennai Super Kings':'CSK','Mumbai Indians':'MI','Kolkata Knight Riders':'KKR','Rajasthan Royals':'RR','Sunrisers Hyderabad':'SRH','Deccan Chargers':'DCH','Gujarat Titans':'GT','Lucknow Super Giants':'LSG','Gujarat Lions':'GL','Rising Pune Supergiant':'RPS','Rising Pune Supergiants':'RPS','Pune Warriors':'PWI','Kochi Tuskers Kerala':'KTK'}
M=pd.read_pickle(W+'M.pkl');m=M[M.lg=='IPL'].copy();R=[];xi=json.load(open(W+'xi.json'))
mc=pd.read_csv('raw/ritesh/csv/Match_Info.csv').astype({'match_number':str}).set_index('match_number')
m=m.sort_values(['date','match_id']);m['rev']=m.groupby('year').date.transform('size')-m.groupby('year').cumcount()
m['po']=m.rev<=m.year.map(lambda y:3 if y<=2009 else 4) # the last matches of a season are the knockouts
s=lambda v:v if isinstance(v,str) and v in canon else None
for r in m.itertuples():
    x=xi[str(r.match_id)];q=mc.loc[str(r.match_id)];w=s(r.winner) or s(q.winner) or s(q.eliminator);i=lambda a,b,c:[int(a),int(b),int(c)] if a==a else None
    R.append(dict(id=str(r.match_id),y=int(r.year),d=str(r.date)[:10],v=r.ven,t1=canon[x[2]],t2=canon[x[3]],p1=x[0],p2=x[1],bf=canon.get(r.bat_first),w=canon.get(w),tie=str(r.result)=='tie',dl=str(r.method)=='D/L',nr=str(r.result)=='no result',po=bool(r.po),tw=canon.get(x[4]),td=x[5],i1=i(r.inn1_runs,r.inn1_wkts,r.inn1_legal),i2=i(r.inn2_runs,r.inn2_wkts,r.inn2_legal),ov=r.target_overs if r.target_overs==r.target_overs else 20,pom=q.player_of_match if isinstance(q.player_of_match,str) else None))
json.dump(R,open(W+'matches.json','w'));print(len(R),'matches')
