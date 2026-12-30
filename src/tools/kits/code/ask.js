// Asks a worker and waits only so long. Something newer stops what is still
// running, and that answer never comes.
//   const ask = asker(() => new Worker(new URL("./x.worker.js", import.meta.url), { type: "module" }));
//   const r = await ask(data, 1500);     // { late: true } when it took too long
export function asker(make) {
  let worker = null, stop = null;
  const drop = () => { worker?.terminate(); worker = null; };
  const ask = (data, ms = 1500) => new Promise((done, fail) => {
    if (stop) { stop(); drop(); }
    worker ??= make();
    const timer = setTimeout(() => { stop = null; drop(); done({ late: true }); }, ms);
    stop = () => clearTimeout(timer);
    worker.onmessage = (e) => { clearTimeout(timer); stop = null; done(e.data); };
    worker.onerror = (e) => { clearTimeout(timer); stop = null; drop(); fail(new Error(e.message)); };
    worker.postMessage(data);
  });
  ask.close = () => { stop?.(); stop = null; drop(); };
  return ask;
}
