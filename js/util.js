/* Small helpers shared by every page */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pc = (x, d = 0) => { const v = x * 100; return v > 0 && v < 0.5 && !d ? '<1%' : v > 99.5 && v < 100 && !d ? '>99%' : v.toFixed(d) + '%'; };
const sg = (x, d = 1) => (+x.toFixed(d) === 0 ? '' : x > 0 ? '+' : x < 0 ? '\u2212' : '') + Math.abs(x).toFixed(d);
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const quant = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))];
const chip = (t, big) => `<span class="chip${big ? ' big' : ''}" style="--c:${TEAMS[t].c};--k:${TEAMS[t].k}">${t}</span>`;
const teamName = t => TEAMS[t] ? TEAMS[t].n : t;
const teamLink = t => NOW.includes(t) ? `<a class="tl" href="#team-${t.toLowerCase()}">${chip(t)}<span>${teamName(t)}</span></a>` : `<span class="tl">${chip(t)}<span>${teamName(t)}</span></span>`;
const opt = (v, l, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`;
const date = d => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const tip = s => ` data-tip="${esc(s)}" tabindex="0"`;
const store = { get(k, d) { try { const v = (localStorage.getItem('cricketexpro.' + k) || localStorage.getItem('paari.' + k)); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('cricketexpro.' + k, JSON.stringify(v)); } catch (e) { } } };

/* data files load once, when a page first needs them */
const DB = {}; const need = (...names) => Promise.all(names.map(n => DB[n] || (DB[n] = fetch('data/' + n + '.json').then(r => { if (!r.ok) throw new Error(n); return r.json(); }).then(j => DB[n] = j))));

/* Worker pool. Falls back to running on the page if workers are blocked. */
const Pool = (() => {
  let ws = [], seq = 0, ready = null; const wait = {}; const size = Math.max(1, Math.min(4, navigator.hardwareConcurrency || 2));
  function start() {
    return ready || (ready = need('model').then(async ([D]) => {
      Jobs.init(D);
      try {
        for (let i = 0; i < size; i++) { const w = new Worker('js/worker.js'); w.busy = 0; w.onmessage = e => { w.busy--; const p = wait[e.data.id]; delete wait[e.data.id]; if (p) e.data.err ? p[1](new Error(e.data.err)) : p[0](e.data.out); }; w.onerror = () => { w.dead = true; }; ws.push(w); }
        await Promise.race([Promise.all(ws.map(w => send(w, 'init', D))), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]);
      } catch (e) { ws.forEach(w => { try { w.terminate(); } catch (x) { } }); ws = []; }
    }));
  }
  const send = (w, job, arg) => new Promise((ok, no) => { const id = ++seq; wait[id] = [ok, no]; w.busy++; w.postMessage({ id, job, arg }); });
  return {
    size, start,
    async run(job, arg) { await start(); if (!ws.length) { await new Promise(r => setTimeout(r, 0)); return Jobs[job](arg); } return send(ws.slice().sort((a, b) => a.busy - b.busy)[0], job, arg); },
    get lanes() { return ws.length || 1; }, get slow() { return !ws.length; }
  };
})();
/* Run a job in slices, showing progress after each; stops as soon as `alive` says the answer is stale. */
async function slices(job, make, total, step, alive, onPart) {
  await Pool.start(); const parts = []; let next = 0; if (Pool.slow) step = Math.max(8, Math.round(step / 6));
  const lane = async () => { while (next < total && alive()) { const seed = 1000 + next; next += step; const r = await Pool.run(job, make(step, seed)); if (!alive()) return; parts.push(r); onPart(parts, Math.min(1, parts.length * step / total)); } };
  await Promise.all(Array.from({ length: Pool.lanes }, lane)); return parts;
}
/* One tooltip for the whole site */
(() => {
  const t = document.createElement('div'); t.id = 'tip'; t.hidden = true; t.setAttribute('role', 'tooltip'); document.addEventListener('DOMContentLoaded', () => document.body.append(t));
  const show = (e, x, y) => { t.textContent = e.dataset.tip; t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px'; t.style.top = (y - h - 14 < 8 ? y + 18 : y - h - 14) + 'px'; };
  addEventListener('pointermove', e => { const m = e.target.closest && e.target.closest('[data-tip]'); if (m) show(m, e.clientX, e.clientY); else t.hidden = true; });
  addEventListener('focusin', e => { const m = e.target.closest('[data-tip]'); if (m && m.matches(':focus-visible')) { const b = m.getBoundingClientRect(); show(m, b.x + b.width / 2, b.y); } });
  addEventListener('focusout', () => { t.hidden = true; }); addEventListener('scroll', () => { t.hidden = true; }, true);
})();
const E2 = Engine;
