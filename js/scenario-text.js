/* Reads a scenario written in plain English and turns it into the simulator's settings.
   Everything is matched by rules in this file; nothing is sent anywhere. */
(function (root) {
  'use strict';
  const VENUES = {
    'Wankhede, Mumbai': 'wankhede stadium|wankhede', 'Brabourne, Mumbai': 'brabourne', 'DY Patil, Navi Mumbai': 'dy patil|navi mumbai', 'Chepauk, Chennai': 'chepauk|chidambaram|ma chidambaram', 'Arun Jaitley, Delhi': 'arun jaitley|feroz shah kotla|kotla', 'Eden Gardens, Kolkata': 'eden gardens|eden garden|eden', 'Chinnaswamy, Bengaluru': 'm chinnaswamy|chinnaswamy|chinnaswami', 'Uppal, Hyderabad': 'rajiv gandhi|uppal', 'Narendra Modi, Ahmedabad': 'narendra modi stadium|narendra modi|motera|ahmedabad', 'Ekana, Lucknow': 'ekana', 'Sawai Mansingh, Jaipur': 'sawai mansingh|sawai man singh|jaipur', 'Mullanpur, New Chandigarh': 'mullanpur|new chandigarh|chandigarh', 'PCA Mohali': 'mohali', Dharamsala: 'dharamsala|dharamshala', 'Barsapara, Guwahati': 'barsapara|guwahati', Raipur: 'raipur', Visakhapatnam: 'visakhapatnam|vizag', 'MCA, Pune': 'pune', 'Holkar, Indore': 'indore|holkar', Dubai: 'dubai', Sharjah: 'sharjah', 'Abu Dhabi': 'abu dhabi', Ranchi: 'ranchi', Rajkot: 'rajkot', Cuttack: 'cuttack', Nagpur: 'nagpur', Kanpur: 'kanpur', Kochi: 'kochi', 'Newlands, Cape Town': 'newlands|cape town', 'Kingsmead, Durban': 'kingsmead|durban', Centurion: 'centurion', 'Wanderers, Johannesburg': 'wanderers|johannesburg', UAE: 'uae|the emirates|emirates', 'South Africa': 'south africa'
  };
  const TEAMS = { MI: 'mumbai indians|mumbai|mi', CSK: 'chennai super kings|chennai|csk', DC: 'delhi capitals|delhi|dc', GT: 'gujarat titans|gujarat|titans|gt', KKR: 'kolkata knight riders|knight riders|kolkata|kkr', LSG: 'lucknow super giants|super giants|lucknow|lsg', PBKS: 'punjab kings|kings xi punjab|punjab|pbks|kxip', RCB: 'royal challengers bengaluru|royal challengers bangalore|royal challengers|bengaluru|bangalore|rcb', RR: 'rajasthan royals|rajasthan|rr', SRH: 'sunrisers hyderabad|sunrisers|hyderabad|srh' };
  const NICK = { sky: 'Suryakumar Yadav', surya: 'Suryakumar Yadav', bhuvi: 'Bhuvneshwar Kumar', hitman: 'Rohit Sharma', 'king kohli': 'Virat Kohli', boom: 'Jasprit Bumrah', jaddu: 'Ravindra Jadeja', suryavanshi: 'Vaibhav Sooryavanshi', 'vaibhav suryavanshi': 'Vaibhav Sooryavanshi', yuzi: 'Yuzvendra Chahal' };
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019\u2018`]/g, "'").replace(/'s\b/g, '').replace(/n't\b/g, ' not').replace(/'/g, '').replace(/\b([a-z])\.\s?(?=[a-z]\b|[a-z]\.)/g, '$1').replace(/\b([a-z]{1,3})\.\s?(?=[a-z])/g, (m, a) => a.length === 1 ? a + ' ' : m);
  const COMMON = new Set('what when where which while their there these those every match matches games season seasons whole entire injured injury misses missing miss unavailable without peak great best worst poor form forms pitch pitches track tracks wicket wickets surface ground grounds stadium flat slow green turning turner turners spin spinning spinner spinners swing seaming heavy friendly batting batters bowling bowlers bowler batter score scores scoring higher lower more less fewer stronger weaker better worse strong weak improve improves trade traded trades moves move moved joins joined signs swap swaps swapped exchange playoffs playoff final finals knockout knockouts advantage neutral impact player players overseas foreign captains captain first last three five seven eight always toss chase chases field fields wins lose loses beats beat defeat defeats against twice both home away extra help helps early night evening with from into only over under after before about really very much slightly plays playing played play team teams retire retires retired banned suspended ruled dropped available returns return recovers fully healthy struggle struggles struggling dominates dominate rank dust dusty bouncy high small runs other than leave leaves gets makes takes title table topper league format rained washed washout result held hosted hosts abroad shifted scrapped removed allowed anyone everyone nobody should would could suppose imagine again still never doing during being become becomes'.split(' '));
  const NUM = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, half: 7 };
  const near = (a, b) => { // edit distance, given up on once it passes 2
    if (Math.abs(a.length - b.length) > 2) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length];
  };
  function index(D) {
    if (D._names) return D._names; const L = [], tok = {};
    for (const t in D.teams) for (const p of D.teams[t]) { const w = plain(p.n).replace(/[^a-z0-9]+/g, ' ').trim().split(' '), x = { id: p.id, n: p.n, t, os: p.os, w, val: p.val, xi: p.xi }; L.push(x); w.forEach(k => { (tok[k] = tok[k] || []).push(x); }); }
    const N = { L, tok }; Object.defineProperty(D, '_names', { value: N, enumerable: false }); return N;
  }
  function parse(text, D, caps) {
    const N = index(D), sc = {}, miss = [], notes = [], hit = [];
    const put = (k, i, v) => { (sc[k] = sc[k] || {})[i] = v; };
    const state = (k, id, v) => { for (const q of ['out', 'fit', 'form', 'miss']) if (sc[q]) delete sc[q][id]; put(k, id, v); };
    const homes = t => D.homes[t].map(x => x[0]);

    /* swap names for markers: @v ground, @t team, @p player */
    function mark(c) {
      const E = { v: [], t: [], p: [], amb: [] }; let s = ' ' + plain(c).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
      const sub = (map, k) => Object.entries(map).flatMap(([v, a]) => a.split('|').map(x => [x, v])).sort((a, b) => b[0].length - a[0].length).forEach(([a, v]) => { while (s.includes(` ${a} `)) { s = s.replace(` ${a} `, ` @${k}${E[k].length} `); E[k].push(v); } });
      const full = N.L.map(p => [p.w.join(' '), p]).concat(Object.entries(NICK).map(([a, n]) => [a, N.L.find(p => p.n === n)])).filter(x => x[1] && x[0].length > 2).sort((a, b) => b[0].length - a[0].length);
      for (const [a, p] of full) if (s.includes(` ${a} `)) { s = s.replace(` ${a} `, ` @p${E.p.length} `); E.p.push(p); }
      sub(VENUES, 'v'); sub(TEAMS, 't');
      const W = s.trim().split(' '), out = [];
      for (let i = 0; i < W.length; i++) {
        const w = W[i]; let c0 = null, used = 1;
        if (w[0] !== '@' && w.length > 2 && !COMMON.has(w) && !(w === 'will' || w === 'head' && W[i + 1] === 'to')) {
          c0 = N.tok[w]; if (!c0 && w.length >= 5) { const m = Object.keys(N.tok).filter(k => k.length >= 4 && near(w, k) <= (w.length >= 8 ? 2 : 1)); if (m.length) { c0 = [...new Set(m.flatMap(k => N.tok[k]))]; } }
          while (c0 && c0.length > 1 && W[i + used] && W[i + used][0] !== '@') { const n = c0.filter(p => p.w.some(k => k === W[i + used] || W[i + used].length >= 5 && near(k, W[i + used]) <= 1)); if (!n.length) break; c0 = n; used++; }
          if (c0 && c0.length === 1 && W[i + 1] && used === 1 && c0[0].w.some(k => k !== w && (k === W[i + 1] || W[i + 1].length >= 5 && near(k, W[i + 1]) <= 1))) used = 2;
        }
        if (!c0) { out.push(w); continue; }
        const word = W.slice(i, i + used).join(' '), last = c0.filter(p => p.w[p.w.length - 1] === w); c0 = (last.length && last.length < c0.length && last.length <= 3 && !c0.some(p => p.w[0] === w && p.xi) ? last : c0).slice().sort((a, b) => b.val - a.val);
        i += used - 1; if (c0.length > 3) { E.amb.push([word, c0]); out.push('@x'); continue; }
        if (c0.length > 1) notes.push(`Took \u201c${word}\u201d as ${c0[0].n}, not ${c0.slice(1).map(p => p.n).join(' or ')}.`);
        out.push('@p' + E.p.length); E.p.push(c0[0]);
      }
      E.s = ' ' + out.join(' ') + ' '; E.raw = c.trim(); return E;
    }
    /* "all overseas players" and "captains" stand for a list */
    function groups(E) {
      const s = E.s; if (/ (overseas|foreign) (players?|stars|cricketers)| overseas /.test(s)) { E.p.push(...N.L.filter(p => p.os && (!E.t.length || E.t.includes(p.t)))); E.group = 'overseas'; E.s = s.replace(/ (all |every |the )*(overseas|foreign)( players?| stars| cricketers)?/, ' @g'); }
      else if (/ (every|all|the|their)? ?captains? /.test(s) && !/toss|chase|field|bowl|bat /.test(s)) { E.p.push(...N.L.filter(p => (!E.t.length || E.t.includes(p.t)) && caps && caps[p.t] === p.n)); E.group = 'captains'; E.s = s.replace(/ (all |every |the |their )*captains?/, ' @g'); }
    }
    const size = s => / (very|extremely|super|really|total|absolute|massive|massively|much|huge|rank|big|complete) /.test(s) ? 2 : / (slightly|slight|little|bit|bit of) /.test(s) ? 0.5 : 1;
    function conditions(s) {
      const c = {}, k = size(s), runs = s.match(/ (\d+) (?:more |extra |fewer |less )?runs? | by (\d+) /), field = /pitch|track|surface|deck|wickets? |strip|ground|stadium|scor|dew|conditions|@v|everywhere/.test(s);
      if (/ no spin | (less|little|no) (turn|spin|help for spin)/.test(s)) c.spin = -2; else if (/ (spin|spinning|spinners?|turn|turns|turning|turners?|turner|dust|dusty|dustbowl) /.test(s)) c.spin = k === 2 ? 3 : k === 1 ? 2 : 1;
      if (/ (swing|swinging|swings|seam|seaming|seamer|green|greentop|green top|grassy|grass) /.test(s)) c.swing = k === 2 ? 3 : k === 1 ? 2 : 1;
      if (/ dew| dewy/.test(s)) { if (/ no dew| without dew/.test(s)) return null; c.dew = k === 0.5 ? 0.2 : 0.5; }
      if (/ (flat|flatter|road|roads|belters?|batting friendly|batting paradise|high scoring|good for batting|batting) /.test(s) || / (higher|more|extra) (scores?|scoring|runs)| scores? (are |is |go |go up |goes )*(higher|up)| runs? (higher|more|extra)|help batters?|small(er)? boundar/.test(s)) c.pitch = k === 2 ? 2 : k === 1 ? 1 : 0.5;
      else if (/ (slow|slower|slowish|low scoring|sticky|difficult|tough|bowling friendly|bowler friendly|good for bowling|two paced) /.test(s) || / (lower|fewer|less) (scores?|scoring|runs)| scores? (are |is |go |go down |goes )*(lower|down)| runs? (lower|fewer|less)|help (the )?bowlers?|big(ger)? boundar/.test(s)) c.pitch = k === 2 ? -2 : k === 1 ? -1 : -0.5;
      if (c.pitch && runs) c.pitch = Math.sign(c.pitch) * Math.max(0.5, Math.min(2, Math.round((runs[1] || runs[2]) / 10) / 2));
      return Object.keys(c).length && (field || c.dew || c.spin || c.swing) ? c : undefined;
    }
    /* The one thing a clause asks for. Returns a function to run on its names, false for a request that cannot be simulated, or null if nothing was recognised. */
    function action(E) {
      let s = E.s; const has = r => r.test(s), T = E.t, P = E.p, V = E.v;
      if (has(/impact/) && has(/ (no|without|remove|removed|scrap|scrapped|ban|banned|abolish|abolished|end|ends|gone|not) /)) return () => { sc.noImpact = 1; };
      if (has(/no home (advantage|edge|support)|without home advantage|neutral/)) return () => { sc.neutral = 1; };
      if (has(/ no playoffs?| without playoffs?|topper wins|top of the table (wins|takes)|table toppers? (wins?|takes?|are|is)/)) return () => { sc.format = 'league'; };
      if (has(/top (six|6) /)) return () => { sc.format = 'six'; }; if (has(/only (a |the )?final|final only|top (two|2) (only|play|straight|go)/)) return () => { sc.format = 'top2'; }; if (has(/semi ?finals?/) && !V.length) return () => { sc.format = 'semis'; };
      if (!P.length && has(/toss|captain|every(one| team| side)|always|all teams/) && has(/ (chase|chases|field|fields|bowl first|bowls first|bat second) /)) return () => { sc.toss = 1; };
      if (!P.length && has(/toss|captain|every(one| team| side)|always|all teams/) && has(/ (bat|bats) (first)? ?/)) return () => { sc.toss = 0; };
      const c = !P.length || has(/pitch|track|surface/) ? conditions(s) : undefined;
      if (c === null) return false;
      if (c) return () => { const v = V.length ? V.flatMap(x => (root.Scenario || API.S).GROUPS[x] || [x]) : T.length ? T.flatMap(homes) : null; if (v) v.forEach(x => put('vcond', x, Object.assign({}, (sc.vcond || {})[x], c))); else sc.cond = Object.assign({}, sc.cond, c); };
      if (!P.length) {
        const big = /(all|every|whole|entire|season|ipl|tournament|2027)/, ko = / (final|finals|playoffs?|knockouts?) /;
        if (!V.length && T.length === 1 && has(/ (in|at|to) @t0/) && (has(ko) || has(big) && !has(/win|beat|lose/))) { V.push(homes(T[0])[0]); T.length = 0; }
        else if (V.length && T.length && has(/home|play|move|shift|games|matches|at @v|to @v/)) return () => T.forEach(t => put('home', t, V[0]));
        if (V.length && has(ko)) return () => { sc.finalAt = V[0]; }; if (V.length && has(big)) return () => { sc.at = V[0]; };
        const cnt = s.match(/(first|last|next) (\w+)/), n = cnt ? +cnt[2] || NUM[cnt[2]] : 0, F = D.fixtures.map((f, i) => [...f, i]);
        if (T.length === 2 && has(/washed|washout|rain|no result|abandon/)) return () => F.filter(f => T.includes(f[0]) && T.includes(f[1])).forEach(f => put('fixed', f[3], 'NR'));
        const win = has(/ (win|wins|won|beat|beats|defeat|defeats|thrash|thrashes|unbeaten|undefeated|whitewash) /), lose = has(/ (lose|loses|lost) /);
        if (T.length === 2 && (win || lose)) return () => { const [a, b] = s.indexOf('@t0') < s.indexOf('@t1') ? T : [T[1], T[0]], L = F.filter(f => T.includes(f[0]) && T.includes(f[1])), all = has(/twice|both|every|all|always/); if (!L.length) { notes.push(`${a} and ${b} do not meet in the provisional fixtures.`); return; } (all ? L : L.slice(0, 1)).forEach(f => put('fixed', f[3], lose ? b : a)); if (!all && L.length > 1) notes.push(`${a} and ${b} meet twice. Only the first match is fixed; write \u201ctwice\u201d for both.`); };
        if (T.length === 1 && (win || lose) && (n || has(/ (all|every|unbeaten|undefeated) /))) return () => { let L = F.filter(f => f.slice(0, 2).includes(T[0])); if (has(/ home /)) L = L.filter(f => f[0] === T[0]); if (has(/ away /)) L = L.filter(f => f[1] === T[0]); if (n) L = cnt[1] === 'last' ? L.slice(-n) : L.slice(0, n); L.forEach(f => put('fixed', f[3], lose ? f.slice(0, 2).find(t => t !== T[0]) : T[0])); };
        if (T.length && !(win || lose)) {
          const k = size(s) === 2 ? 0.45 : size(s) === 0.5 ? 0.15 : 0.3;
          if (has(/ (stronger|better|improve|improves|improved|boost|boosted|great form|good form|peak form|in form|on fire|dominate|dominates|strong) /) && !has(/ out of form | not /)) return () => T.forEach(t => put('adj', t, k));
          if (has(/ (weaker|worse|weak|struggle|struggles|struggling|collapse|collapses|poor form|bad form|out of form|poor) /)) return () => T.forEach(t => put('adj', t, -k));
        }
        return null;
      }
      const all = f => () => P.forEach(f);
      if (has(/swap|exchange/) && P.length === 2 || P.length === 2 && has(/@p\d+ (is |are |gets )?(traded |swapped )?for @p\d+/)) return () => { state2('move', P[0].id, P[1].t); state2('move', P[1].id, P[0].t); };
      if (T.length && has(/ (to|joins?|joined|for|signs?|signed|buy|buys|bought|get|gets|sign|back at|back with|at|in|play|plays|goes) /) && !has(/injur|unavailable|ruled| miss| without /) && !(E.group)) { const to = has(/ (to|join|joins|joined|for|with|at|in) @t(\d)/) ? T[+s.match(/ (?:to|join|joins|joined|for|with|at|in) @t(\d)/)[1]] : T[0]; if (!has(/form/)) return all(p => { if (p.t === to) notes.push(`${p.n} is already at ${to}.`); else state2('move', p.id, to); }); }
      if (has(/out of form|off form|(bad|poor|terrible|worst|no|awful) (form|season|year|run)|not in form|struggl|slump|loses form|lost form|flops?| cold /)) return all(p => state('form', p.id, -1));
      if (has(/(in|peak|great|good|best|top|red hot|hot|superb|career best|unreal|amazing) (form|season|year|touch|nick)|on fire|dominat| hot |unstoppable|prime|smash/)) return all(p => state('form', p.id, 1));
      if (has(/ (not|never|no longer) (get |gets |be )?(injured|out|miss|misses|hurt)|(fully |stays? |remains? |is |are |be )fit |healthy|recover|available all| returns? /) && !has(/not fit|not (fully )?(fit|available)|unavailable/)) return all(p => state('fit', p.id, 1));
      const m = s.match(/(?:miss|misses|missing|out for|out of|injured for|banned for|without \S+ for|unavailable for|rested for)(?: the| about| around)? (?:first |last |next |opening )?(\w+) (?:match|game|week)/);
      if (m) { let n = +m[1] || NUM[m[1]] || 0; if (/week/.test(m[0])) n *= 2; if (n && n < 14) return all(p => state('miss', p.id, n)); }
      if (has(/injur|unavailable|unfit|not fit|not available|ruled|banned|suspend|retire|dropped|hurt|absent|withdraw|pulls? out|(does |do |will |is |are )not play|not playing|quits?|leaves?|gone| miss| without | no @[pg]| out |not there|sits? out|removed?| ban /)) return all(p => state('out', p.id, 1));
      return null;
    }
    const state2 = (k, id, v) => put(k, id, v);
    const parts = []; let d = '';
    plainSplit(text).forEach(x => { if (x.sep) d = x.t; else if (x.t.trim()) parts.push({ d, t: x.t }); });
    const L = []; for (const p of parts) { const E = mark(p.t); E.d = p.d; groups(E); L.push(E); }
    /* "swap A and B" is one request even though it contains "and" */
    for (let i = 0; i + 1 < L.length; i++) if (/swap|exchange/.test(L[i].s) && L[i].p.length === 1 && L[i + 1].p.length === 1) { L[i].p.push(L[i + 1].p[0]); L[i].raw += ' and ' + L[i + 1].raw; L.splice(i + 1, 1); }
    let wait = [], prev = null;
    for (const E of L) {
      const own = E.p.length + E.t.length + E.v.length, act = action(E);
      for (const [w, c] of E.amb) miss.push(`\u201c${w}\u201d could be ${c.slice(0, 4).map(p => p.n).join(', ')}${c.length > 4 ? ' and others' : ''}. Add the full name.`);
      if (act === false) { miss.push(`\u201c${E.raw}\u201d: there is no setting for less dew than usual.`); continue; }
      if (act) {
        for (const w of wait) { if (w.p.length && E.p.length || w.t.length && E.t.length && !E.p.length || w.v.length && E.v.length) { const same = E.group ? w.p : w.p; E.p.unshift(...same); if (!E.p.length) { E.t.push(...w.t); E.v.push(...w.v); } } else if (own === 0 && (w.p.length || w.t.length || w.v.length)) { E.p.push(...w.p); E.t.push(...w.t); E.v.push(...w.v); } else miss.push(`Not sure what to do with \u201c${w.raw}\u201d.`); }
        wait = []; if (E.amb.length && !E.p.length && !E.t.length && !E.v.length) continue;
        const re = action(E) || act; re(); hit.push(E.raw); prev = E; continue;
      }
      if (E.amb.length) continue;
      if (own && E.d === 'and' && prev && !wait.length && /@[ptv]\d+ $/.test(prev.s) && E.p.length === own && prev.p.length) { const q = { s: prev.s, p: E.p, t: prev.t, v: prev.v, group: null }, a = action(q); if (a) { a(); hit.push(E.raw); prev = Object.assign(q, { raw: E.raw }); continue; } }
      if (own) { wait.push(E); continue; }
      if (/^\s*(what( happens)?|if|what if|suppose|imagine|so|then|also|please|simulate( the season)?( with)?|how about|would|happens|rest( is| as)? (usual|same))*\s*$/.test(E.s)) continue;
      miss.push(`Did not understand \u201c${E.raw}\u201d.`);
    }
    for (const w of wait) miss.push(w.p.length ? `What happens to ${w.p.map(p => p.n).join(' and ')}? Try \u201cinjured\u201d, \u201cin peak form\u201d or \u201cto MI\u201d.` : `Not sure what to do with \u201c${w.raw}\u201d.`);
    return { sc, miss, notes: [...new Set(notes)], ok: Object.keys(sc).length > 0 };
  }
  function plainSplit(t) {
    t = String(t).slice(0, 600).replace(/\b([A-Za-z])\.\s?(?=[A-Za-z]\b)/g, '$1 ').replace(/\b([A-Z])\.\s?(?=[A-Z][a-z])/g, '$1 '); const out = []; let at = 0; const re = /\s*(?:[;\n.!?]+|,(?!\d)|\s(?:and|but|while|plus|then|also|&)\s)\s*/gi; let m;
    while ((m = re.exec(t))) { out.push({ t: t.slice(at, m.index) }, { sep: 1, t: /and|&/i.test(m[0]) ? 'and' : ',' }); at = m.index + m[0].length; if (!m[0].length) re.lastIndex++; } out.push({ t: t.slice(at) }); return out;
  }
  const API = { parse, plain };
  if (typeof module !== 'undefined' && module.exports) { API.S = require('./scenario.js'); module.exports = API; } else root.ScenarioText = API;
})(typeof self !== 'undefined' ? self : this);
