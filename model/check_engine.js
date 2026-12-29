/* A side that loses a first-choice player must be rated with the replacement in it: "out" should match picking the replacement. Run: node check_engine.js */
const E = require('../js/engine.js'), S = require('../js/scenario.js'), D = require('../data/model.json'), id = (t, n) => D.teams[t].find(p => p.n === n).id;
const pts = sc => { const a = S.apply(D, sc), r = E.season(D, a.teams, S.fixtures(D, sc), { ...a.o, n: 1000, seed: 11 }), t = r.codes.indexOf('DC'); return r.pts[t].reduce((x, y) => x + y, 0) / 1000; };
const base = pts({}), both = pts({ out: { [id('DC', 'Lungi Ngidi')]: 1, [id('DC', 'Jaydev Unadkat')]: 1 } });
console.log(`Delhi ${base.toFixed(2)} points; without Ngidi and Unadkat ${both.toFixed(2)}`); if (both > base + 0.6) { console.log('WRONG: losing two bowlers should not help'); process.exitCode = 1; }
