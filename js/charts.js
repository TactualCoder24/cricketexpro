/* Charts, all plain SVG or HTML strings */
function ticks(lo, hi, given) { if (given) return given; const raw = (hi - lo) / 4, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= raw * 0.8), out = []; for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + 1e-9; v += s) out.push(+v.toFixed(6)); if (out[0] > lo + s * 0.4 && lo !== 0) out.unshift(+(out[0] - s).toFixed(6)); if (out[out.length - 1] < hi - s * 0.05) out.push(+(out[out.length - 1] + s).toFixed(6)); return out; }
const Charts = {
  /* The ground: 100 dots around a pitch, one for each percent of simulated titles */
  ground(shares) {
    const rings = [14, 20, 28, 38], P = []; // seats per ring, from the boundary rope outwards
    rings.forEach((n, r) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i + 0.5) / n * 2 * Math.PI; P.push([a, 300 + Math.cos(a) * (128 + r * 38), 230 + Math.sin(a) * (86 + r * 34)]); } });
    P.sort((a, b) => a[0] - b[0]);
    const seats = []; const list = Object.entries(shares).sort((a, b) => b[1] - a[1]); let left = 100;
    const c = list.map(([t, p]) => [t, Math.floor(p * 100), p * 100 % 1]); left -= c.reduce((s, x) => s + x[1], 0);
    c.slice().sort((a, b) => b[2] - a[2]).slice(0, left).forEach(x => x[1]++); c.forEach(([t, n]) => { for (let i = 0; i < n; i++) seats.push(t); });
    const lab = {}; seats.forEach((t, i) => { (lab[t] = lab[t] || []).push(P[i][0]); });
    const stripes = Array.from({ length: 9 }, (_, i) => `<rect x="${170 + i * 30}" y="130" width="15" height="200" class="stripe"/>`).join('');
    return `<svg class="ground" viewBox="-22 -22 644 504" role="img" aria-label="Title chances: ${list.map(([t, p]) => t + ' ' + Math.round(p * 100) + '%').join(', ')}">
      <defs><clipPath id="oval"><ellipse cx="300" cy="230" rx="108" ry="70"/></clipPath></defs>
      <ellipse cx="300" cy="230" rx="108" ry="70" class="turf"/><g clip-path="url(#oval)">${stripes}</g><ellipse cx="300" cy="230" rx="103" ry="65" class="rope"/>
      <rect x="292" y="200" width="16" height="60" rx="1" class="pitch"/><path d="M290 207h20M290 253h20" class="crease"/><path d="M296 201v4M300 201v4M304 201v4M296 255v4M300 255v4M304 255v4" class="stump"/>
      ${seats.map((t, i) => `<circle cx="${P[i][1].toFixed(1)}" cy="${P[i][2].toFixed(1)}" r="10.5" fill="${TEAMS[t].c}"${tip(`${teamName(t)}: ${pc(shares[t], 1)} of simulated titles`).replace(' tabindex="0"', '')}/>`).join('')}
      ${Object.entries(lab).map(([t, a]) => { const m = (a[0] + a[a.length - 1]) / 2, x = 300 + Math.cos(m) * 286, y = 230 + Math.sin(m) * 228; return `<text x="${x.toFixed(0)}" y="${(y + 5).toFixed(0)}" class="glab">${t}</text>`; }).join('')}</svg>`;
  },
  /* predicted points with the middle 80% of simulations */
  range(x, lo, hi, c, min = 4, max = 24, base) {
    const f = v => (v - min) / (max - min) * 100;
    return `<div class="range"${tip(`Average ${x.toFixed(1)} points; 8 in 10 simulations fall between ${lo} and ${hi}`)}><i style="left:${f(lo)}%;width:${f(hi) - f(lo)}%;background:${c}"></i>${base != null ? `<u style="left:${f(base)}%"></u>` : ''}<b style="left:${f(x)}%;background:${c}"></b></div>`;
  },
  bar: (p, c, l) => `<div class="bar"${tip(l)}><i style="width:${Math.max(1, p * 100)}%;background:${c || 'var(--accent)'}"></i></div>`,
  heat(rows, cols, val, label) {
    const mx = Math.max(...rows.flatMap(r => cols.map((_, i) => val(r, i))));
    return `<div class="scroll"><table class="heat"><thead><tr><th class="name">Team</th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th class="name">${chip(r)}</th>${cols.map((c, i) => { const v = val(r, i), k = v / mx; return `<td style="--k:${(k * 100).toFixed(0)}%" class="${k > 0.55 ? 'hot' : ''}"${tip(label(r, i, v))}>${v >= 0.005 ? Math.round(v * 100) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  },
  /* two overlaid step histograms of scores */
  hist(series, w = 900, h = 240) {
    if (innerWidth < 940) w = Math.max(320, innerWidth - 32);
    const all = series.flatMap(s => s.v), lo = Math.floor(Math.min(...all.slice().sort((a, b) => a - b).slice(all.length * 0.005 | 0, (all.length * 0.005 | 0) + 1)) / 10) * 10, hi = Math.ceil(all.slice().sort((a, b) => a - b)[Math.floor(all.length * 0.995)] / 10) * 10, B = 10, n = Math.max(1, (hi - lo) / B);
    const bins = series.map(s => { const b = new Array(n).fill(0); s.v.forEach(x => { const i = Math.floor((x - lo) / B); if (i >= 0 && i < n) b[i] += 1 / s.v.length; }); return b; }), mx = Math.max(...bins.flat()), X = v => 30 + (v - lo) / (hi - lo) * (w - 50), Y = p => h - 30 - p / mx * (h - 60);
    return `<svg viewBox="0 0 ${w} ${h}" class="plot" role="img" aria-label="Distribution of simulated scores">
      ${Array.from({ length: Math.floor((hi - lo) / 40) + 1 }, (_, i) => lo + i * 40).map(v => `<line x1="${X(v)}" x2="${X(v)}" y1="20" y2="${h - 30}" class="grid"/><text x="${X(v)}" y="${h - 10}" class="ax">${v}</text>`).join('')}
      ${bins.map((b, k) => { let d = `M${X(lo)} ${Y(0)}`; b.forEach((p, i) => { d += `V${Y(p).toFixed(1)}H${X(lo + (i + 1) * B).toFixed(1)}`; }); return `<path d="${d}V${Y(0)}Z" fill="${series[k].c}" fill-opacity=".22" stroke="${series[k].c}" stroke-width="2"/>`; }).join('')}
      ${Array.from({ length: n }, (_, i) => `<rect x="${X(lo + i * B)}" y="10" width="${X(lo + B) - X(lo)}" height="${h - 40}" fill="transparent"${tip(`${lo + i * B}\u2013${lo + (i + 1) * B - 1} runs: ` + series.map((s, k) => s.n + ' ' + pc(bins[k][i], 1)).join(', ')).replace(' tabindex="0"', '')}/>`).join('')}
      <line x1="30" x2="${w - 20}" y1="${h - 30}" y2="${h - 30}" class="base"/></svg>`;
  },
  /* one or more lines over seasons, labelled at the right end */
  line(series, xs, o = {}) {
    const w = o.w || (innerWidth < 700 ? Math.max(320, innerWidth - 32) : 560), h = o.h || 230, all = series.flatMap(s => s.v).filter(v => v != null), pad = (Math.max(...all) - Math.min(...all)) * 0.12 || 1, tk = ticks(o.lo != null ? o.lo : Math.min(...all) - pad, o.hi != null ? o.hi : Math.max(...all) + pad, o.rank), lo = o.lo != null ? o.lo : tk[0], hi = o.hi != null ? o.hi : tk[tk.length - 1], f = o.f || (v => v), R = series.length > 1 ? 74 : 40;
    const X = i => 44 + i / (xs.length - 1) * (w - 44 - R), Y = v => h - 28 - (v - lo) / (hi - lo) * (h - 46);
    return `<svg viewBox="0 0 ${w} ${h}" class="plot" role="img" aria-label="${esc(o.label || '')}">
      ${tk.map(v => `<line x1="44" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="38" y="${Y(v) + 4}" class="ax e">${f(v)}</text>`).join('')}
      ${xs.map((x, i) => i % (o.every || 3) === 0 || i === xs.length - 1 && i % (o.every || 3) > 1 ? `<text x="${X(i)}" y="${h - 8}" class="ax">${x}</text>` : '').join('')}
      ${series.map(s => `<path d="${s.v.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('')}" fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(xs.length - 1)}" cy="${Y(s.v[s.v.length - 1])}" r="4.5" fill="${s.c}" class="ring"/><text x="${X(xs.length - 1) + 9}" y="${Y(s.v[s.v.length - 1]) + 4 + (s.dy || 0)}" class="end">${esc(s.n || f(s.v[s.v.length - 1]))}</text>`).join('')}
      ${xs.map((x, i) => `<rect x="${X(i) - (w - 44 - R) / xs.length / 2}" y="0" width="${(w - 44 - R) / xs.length}" height="${h - 24}" fill="transparent" class="hit"${tip(x + ': ' + series.map(s => (s.n ? s.n + ' ' : '') + f(s.v[i])).join(', ')).replace(' tabindex="0"', '')}/>`).join('')}</svg>`;
  },
  /* predicted chance against what happened */
  calibration(cal) {
    const w = 420, h = 400, X = p => 50 + p * (w - 70), Y = p => h - 44 - p * (h - 64);
    return `<svg viewBox="0 0 ${w} ${h}" class="plot sq" role="img" aria-label="Predicted win chance against actual win rate">${[0, .25, .5, .75, 1].map(v => `<line x1="${X(0)}" x2="${X(1)}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="42" y="${Y(v) + 4}" class="ax e">${v * 100}%</text><text x="${X(v)}" y="${h - 24}" class="ax">${v * 100}%</text>`).join('')}
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" class="diag"/>${cal.map(([p, a, n]) => `<circle cx="${X(p)}" cy="${Y(a)}" r="${4 + Math.sqrt(n) / 4}" fill="var(--accent)" class="ring"${tip(`Model said ${pc(p)}; the side won ${pc(a)} of ${n} positions`)}/>`).join('')}
      <text x="${X(.5)}" y="${h - 4}" class="ax">What the model said</text><text x="${X(.03)}" y="${Y(1) - 8}" class="ax s">How often they won</text></svg>`;
  }
};
