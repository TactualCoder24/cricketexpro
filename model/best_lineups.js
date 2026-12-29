// Try bench players in every squad and keep the twelve that wins most (data/best.json). About 15 minutes.
const R='../',fs=require('fs'),E=require(R+'js/engine.js'),S=require(R+'js/scenario.js'),D=require(R+'data/model.json');
const T=Object.keys(D.teams),cap={CSK:'Ruturaj Gaikwad',DC:'KL Rahul',GT:'Shubman Gill',KKR:'Ben Stokes',LSG:'Nicholas Pooran',MI:'Rohit Sharma',PBKS:'Shreyas Iyer',RCB:'Rajat Patidar',RR:'Riyan Parag',SRH:'Pat Cummins'};
const cur=t=>D.teams[t].filter(p=>p.xi).sort((a,b)=>a.xi-b.xi),wo=l=>l.map((p,i)=>({...p,ord:i+1,xi:i+1}));const opp={};for(const t of T)opp[t]=wo(cur(t));
const ev=(t,l,n,seed)=>{const L=wo(l);let s=0,k=0;for(const o of T){if(o===t)continue;s+=E.match(D,L,opp[o],'Eden Gardens, Kolkata',{n,seed:seed+k,raw:1}).p;k++}return s/k};
const ok=l=>l.reduce((s,p)=>s+p.os,0)<=4&&l.some(p=>p.wk)&&l.filter(p=>p.s&&S.overs(p)>1.8).length>=5&&l.filter(p=>S.role(p)!=='bowler').length>=6;
const put=(l,y,at)=>{const m=l.slice();if(at==null){const v=y.pos+.4;at=m.findIndex(p=>(p.xi||p.pos+.4)>v);if(at<0)at=m.length}m.splice(at,0,y);return m};
const px=l=>{const q=E.strength(D,wo(l));return q.b+q.w};const out={};
const moves=(t,l)=>{const c=[];for(const x of l){if(x.n===cap[t])continue;const rest=l.filter(p=>p!==x);for(const y of D.teams[t]){if(l.includes(y)||y.nw||y.n1<8)continue;for(const at of y.pos<3.6&&!l.slice(0,2).includes(cap)?[null,1]:[null])c.push(put(rest,y,at))}}return c};
for(const t of (process.argv[2]||T.join()).split(',')){const l=cur(t),k=l=>l.map(p=>p.id).join();let beam=[l],all=new Map([[k(l),[l,px(l)]]]);
 for(let d=0;d<3;d++){const c=new Map();for(const b of beam)for(const m of moves(t,b))if(!c.has(k(m)))c.set(k(m),[m,px(m)]);const s=[...c.values()].sort((a,b)=>b[1]-a[1]).slice(0,400);s.filter(x=>ok(x[0])).forEach(x=>all.set(k(x[0]),x));beam=s.slice(0,30).map(x=>x[0])}
 const c=[...all.values()].filter(x=>x[0]!==l).sort((a,b)=>b[1]-a[1]).slice(0,40).map(x=>[ev(t,x[0],900,100),x[0]]).sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>[ev(t,x[1],5000,300),x[1]]).sort((a,b)=>b[0]-a[0]);const b=c[0][1];const s0=ev(t,l,12000,900),s1=ev(t,b,12000,900);const pick=s1>s0+.005?b:l;out[t]=pick.map(p=>p.id);
 console.log(t,(s0*100).toFixed(1),'->',(s1*100).toFixed(1),'OUT',l.filter(p=>!pick.includes(p)).map(p=>p.n).join(', '),'IN',pick.filter(p=>!l.includes(p)).map(p=>p.n).join(', '),'| top3',pick.slice(0,3).map(p=>p.n).join(', '));}
fs.writeFileSync(R+'data/best.json',JSON.stringify(out));
