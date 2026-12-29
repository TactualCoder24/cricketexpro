const fs=require('fs'),E=require('../js/engine.js'),W='work/';const M=JSON.parse(fs.readFileSync(W+'matches.json'));
const [,,out,N='800',pit,form,y0='2010',y1='2026']=process.argv;if(process.env.S)E.CFG.shrink=+process.env.S;if(pit)E.CFG.pitchSd=+pit;if(form)E.CFG.formSd=+form;
const HOME={'Wankhede, Mumbai':'MI','Brabourne, Mumbai':'MI','DY Patil, Navi Mumbai':'MI','Arun Jaitley, Delhi':'DC','Eden Gardens, Kolkata':'KKR','Chinnaswamy, Bengaluru':'RCB','Chepauk, Chennai':'CSK','Narendra Modi, Ahmedabad':'GT','Ekana, Lucknow':'LSG','Sawai Mansingh, Jaipur':'RR','Barsapara, Guwahati':'RR','Mullanpur, New Chandigarh':'PBKS','PCA Mohali':'PBKS','Dharamsala':'PBKS','Holkar, Indore':'PBKS','Uppal, Hyderabad':'SRH','Rajkot':'GL','Kanpur':'GL','MCA, Pune':'RPS','Kochi':'KTK','Raipur':'DC','Visakhapatnam':'DC'};
const P={},rows=[],raw={};const L=p=>Math.log(p/(1-p));const t=Date.now();
for(const m of M){if(m.y<+y0||m.y>+y1||m.nr||!m.w||!m.i1||!m.i2)continue;const p=P[m.y]||(P[m.y]=JSON.parse(fs.readFileSync(`${W}fit/pre${m.y}.json`)));
 const A=m.p1.map(i=>p.pl[i]),B=m.p2.map(i=>p.pl[i]);
 let h=HOME[m.v]||'';if(m.v==='Narendra Modi, Ahmedabad'&&m.y<2022)h=m.y===2010||m.y===2014||m.y===2015?'RR':'';if(m.v==='Uppal, Hyderabad'&&m.y<2013)h='DCH';if(m.v==='MCA, Pune'&&m.y<2014)h='PWI';if(m.v==='MCA, Pune'&&m.y===2018)h='CSK';if([2009,2020].includes(m.y)||(m.y===2021&&1)||m.y===2022||m.po&&0)h='';if(m.v==='Visakhapatnam'&&m.y<2024)h='';if(m.v==='Raipur'&&m.y===2026)h='RCB';if(m.v==='Barsapara, Guwahati'&&m.y<2019)h='RR';
 // the paper gap between the two sides, from direct play with the toss left open, then shrunk
 const g=L(E.match(p,A,B,m.v,{n:4000,seed:+m.id%1e6+7,raw:1,unc:0,formSd:0}).p);raw[m.id]=g;
 const r=E.match(p,A,B,m.v,{n:+N,first:m.bf===m.t1?'A':'B',seed:+m.id%1e6,raw:1,edge:(h===m.t1?.11:h===m.t2?-.11:0)-(1-E.CFG.shrink)*g/E.CFG.logitPerUnit});
 const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,mu=mean(r.s1),mu2=mean(r.s2);rows.push([m.id,m.y,m.d,m.v,m.t1,m.t2,+(m.w===m.t1),r.p,h===m.t1?1:h===m.t2?-1:0,+(m.bf===m.t1),m.i1[0],mu,Math.sqrt(mean(r.s1.map(x=>(x-mu)**2))),m.i2[0],mu2,+m.dl,+m.po,m.i1[2],+(m.tw===m.t1)].join('|'))}
fs.writeFileSync(out,'id|y|d|v|t1|t2|win|p|home|bf1|i1|m1|sd1|i2|m2|dl|po|lb1|toss\n'+rows.join('\n'));fs.writeFileSync(W+'gaps.json',JSON.stringify(raw));console.log(rows.length,(Date.now()-t)/1000+'s')
