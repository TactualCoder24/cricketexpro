/* Names and colours. Change SITE.name here to rename the site. */
const SITE = { name: 'CricketExpro', tag: 'Ball-by-ball simulator for IPL 2027 and every season since 2008', updated: '29 December 2026' };
const TEAMS = {
  CSK: { n: 'Chennai Super Kings', c: '#F3BC1C', k: '#1b1500', cap: 'Ruturaj Gaikwad' },
  DC: { n: 'Delhi Capitals', c: '#2C6FD1', k: '#fff', cap: 'KL Rahul', was: 'Delhi Daredevils until 2018' },
  GT: { n: 'Gujarat Titans', c: '#4A6078', k: '#fff', cap: 'Shubman Gill' },
  KKR: { n: 'Kolkata Knight Riders', c: '#6A3FA8', k: '#fff', cap: 'Ben Stokes' },
  LSG: { n: 'Lucknow Super Giants', c: '#1FA3C4', k: '#04222b', cap: 'Nicholas Pooran' },
  MI: { n: 'Mumbai Indians', c: '#1746A0', k: '#fff', cap: 'Rohit Sharma' },
  PBKS: { n: 'Punjab Kings', c: '#E0202E', k: '#fff', cap: 'Shreyas Iyer', was: 'Kings XI Punjab until 2020' },
  RCB: { n: 'Royal Challengers Bengaluru', c: '#8E1622', k: '#fff', cap: 'Rajat Patidar', was: 'Royal Challengers Bangalore until 2023' },
  RR: { n: 'Rajasthan Royals', c: '#E8559E', k: '#2b0217', cap: 'Riyan Parag' },
  SRH: { n: 'Sunrisers Hyderabad', c: '#F27A1A', k: '#261000', cap: 'Pat Cummins' },
  DCH: { n: 'Deccan Chargers', c: '#8C9BB0', k: '#10151c' }, GL: { n: 'Gujarat Lions', c: '#D9683C', k: '#210b02' },
  RPS: { n: 'Rising Pune Supergiant', c: '#A2478E', k: '#fff' }, PWI: { n: 'Pune Warriors India', c: '#3F8F9B', k: '#fff' }, KTK: { n: 'Kochi Tuskers Kerala', c: '#B8763A', k: '#fff' }
};
const NOW = ['CSK', 'DC', 'GT', 'KKR', 'LSG', 'MI', 'PBKS', 'RCB', 'RR', 'SRH'];
const STYLE = { RF: 'Right-arm fast', RM: 'Right-arm medium-fast', LF: 'Left-arm pace', OS: 'Off spin', LS: 'Leg spin', SLA: 'Left-arm orthodox', LWS: 'Left-arm wrist spin', '': 'Does not bowl' };
const LEAGUE = { IPL: 'IPL', T20I: 'T20 internationals', SMAT: 'Syed Mushtaq Ali', BBL: 'Big Bash', PSL: 'PSL', CPL: 'CPL', SA20: 'SA20', ILT20: 'ILT20', MLC: 'Major League Cricket', Hundred: 'The Hundred', Blast: 'T20 Blast', BPL: 'BPL', LPL: 'Lanka Premier League', NPL: 'Nepal Premier League', SuperSmash: 'Super Smash', CSA: 'CSA T20', MajorClubs: 'SL Major Clubs', MSL: 'Mzansi Super League', ETPL: 'European T20 PL' };
