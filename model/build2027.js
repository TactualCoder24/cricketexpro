// Merge squads with fitted ratings, build a provisional 2027 fixture list, write site/data/model.json
const fs=require('fs'),E=require('../js/engine.js'),W='work/';
const P=JSON.parse(fs.readFileSync(W+'fit/now.json')),S=JSON.parse(fs.readFileSync('squads.json')),M=JSON.parse(fs.readFileSync(W+'matches.json'));
const ROLE={BAT:[4,[0,0,0,0]],WK:[3,[0,0,0,0]],AR:[7,[.25,.25,1.1,.5]],BWL:[10,[.7,.6,1.5,.9]]},SPIN=[.1,.25,2.6,.25];
const PRICE_INFO={'Hardik Pandya':{out:.35,miss:.15,note:'Has not played since May 2026; reports on 28 December say he needs about three more weeks of recovery.'},'Sai Sudharsan':{note:'Lower-back niggle on 24 December 2026.'}};
const teams={};
for(const[t,l]of Object.entries(S)){teams[t]=l.map(q=>{let p=P.pl[q.id];if(q.new){const[r,h,s]=q.new,R=ROLE[r];p={...p,h,s,pos:R[0],pr:['OS','LS','SLA','LWS'].includes(s)&&(r==='BWL'||r==='AR')?SPIN.map(x=>r==='AR'?x*.55:x):R[1]}}
 const o={id:q.id,n:q.name,os:q.os,wk:q.wk,xi:q.xi||0,h:p.h==='U'?'R':p.h,s:p.s,b:p.b,w:p.w,pos:p.pos,pr:p.pr,wd:p.wd,sb:p.sb,sw:p.sw,n1:p.n1};if(q.new)o.nw=1;Object.assign(o,PRICE_INFO[q.name]||{});return o})}
const PP={base:P.base,wk:P.wk,bf:P.bf,rrr:P.rrr,sh:P.sh,sp:P.sp,ven:P.ven};
const EB=[17,16.5,16,15,13,11,9,7,5,4,3,2];let all=Object.values(teams).flat();
const mean=(a,w)=>a.reduce((s,x,i)=>s+x*w[i],0)/w.reduce((s,x)=>s+x,0);
all.forEach(p=>{const v=E.value(PP,p);p._v=v});
const XI=all.filter(p=>p.xi);const mb=mean(XI.map(p=>p._v.b),XI.map(p=>EB[p.xi-1])),mw=[0,1,2].map(h=>mean(XI.map(p=>p._v.w[h]),XI.map(p=>[p.pr[0]+p.pr[1],p.pr[2],p.pr[3]][h]+1e-6)));
all.forEach(p=>{const ov=[p.pr[0]+p.pr[1],p.pr[2],p.pr[3]],tot=ov[0]+ov[1]+ov[2],k=tot>4?4/tot:1;const slot=Math.max(1,Math.min(12,Math.round(p.xi||p.pos)));
 p.vb=+((p._v.b-mb)*20).toFixed(2);p.vw=+(-(ov.reduce((s,o,h)=>s+6*o*k*(p._v.w[h]-mw[h]),0))).toFixed(2);p.val=+((p._v.b-mb)*EB[slot-1]+EB[slot-1]*.12+p.vw+tot*k*.7).toFixed(2);if(p.nw)p.val-=5;else if(p.n1<4)p.val-=3;p.val=+p.val.toFixed(2);if(p.xi)p.ord=p.xi;for(const k of Object.keys(p))if(k[0]==='_')delete p[k]});
// fixtures: 2026 match-ups with home and away swapped
const HV={MI:[['Wankhede, Mumbai',7]],CSK:[['Chepauk, Chennai',7]],DC:[['Arun Jaitley, Delhi',7]],GT:[['Narendra Modi, Ahmedabad',7]],LSG:[['Ekana, Lucknow',7]],KKR:[['Eden Gardens, Kolkata',7]],SRH:[['Uppal, Hyderabad',7]],RCB:[['Chinnaswamy, Bengaluru',5],['Raipur',2]],RR:[['Sawai Mansingh, Jaipur',4],['Barsapara, Guwahati',3]],PBKS:[['Mullanpur, New Chandigarh',4],['Dharamsala',3]]};
const home={};for(const[t,l]of Object.entries(HV))for(const[v]of l)home[v]=t;
const L=M.filter(m=>m.y===2026&&!m.po),cnt={},fx=[];
for(const m of L){const h=home[m.v],a=h===m.t1?m.t2:m.t1;if(h!==m.t1&&h!==m.t2)console.log('??',m);const H=a,A=h;const c=cnt[H]=(cnt[H]||0)+1;const q=HV[H];const v=q.length===1||c<=q[0][1]?q[0][0]:q[1][0];fx.push([H,A,v])}
console.log(fx.length,cnt);
delete PP._x;fs.writeFileSync('../data/model.json',JSON.stringify({asOf:'2026-12-29',...PP,teams,fixtures:fx,homes:HV}));
console.log('BAT',all.slice().sort((a,b)=>b.vb-a.vb).slice(0,22).map(p=>p.n+' '+p.vb).join(', '));console.log('BOWL',all.slice().sort((a,b)=>b.vw-a.vw).slice(0,22).map(p=>p.n+' '+p.vw).join(', '));
console.log('worst bat in XI',XI.filter(p=>p.xi<8).sort((a,b)=>a.vb-b.vb).slice(0,12).map(p=>p.n+' '+p.vb).join(', '));
const DD=JSON.parse(fs.readFileSync('../data/model.json')),cal={};for(const t in teams){const l=E.order(DD.teams[t].filter(p=>p.xi));cal[E.calKey(l)]=+E.calib(DD,l,100000).toFixed(4)}
const out=JSON.parse(fs.readFileSync('../data/model.json'));out.cal=cal;fs.writeFileSync('../data/model.json',JSON.stringify(out));console.log('calibration',Object.values(cal));
const T={};for(const t in teams){const g=E.strength(PP,E.order(teams[t].filter(p=>p.xi)));T[t]=[g.b,g.w]}const A0=[0,1].map(i=>Object.values(T).reduce((s,x)=>s+x[i],0)/10);console.log(Object.entries(T).map(([t,x])=>t+' '+(x[0]-A0[0]).toFixed(1)+'/'+(x[1]-A0[1]).toFixed(1)).join('  '));
