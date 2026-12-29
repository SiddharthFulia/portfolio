// A file that was dropped on /tools, on its way to the tool that was picked.
let waiting = null;
export const handOver = (files) => { waiting = files; };
export const takeOver = () => { const f = waiting; waiting = null; return f; };
