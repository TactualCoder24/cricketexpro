importScripts('engine.js', 'scenario.js', 'jobs.js');
onmessage = e => { const { id, job, arg } = e.data; try { postMessage({ id, out: Jobs[job](arg) }); } catch (err) { postMessage({ id, err: String(err && err.stack || err) }); } };
