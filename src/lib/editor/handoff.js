// Files picked on the project page, on their way to the editor that opens next.
const waiting = new Map();
export const handOver = (projectId, files) => { if (files?.length) waiting.set(projectId, [...files]); };
export const takeOver = (projectId) => { const f = waiting.get(projectId); waiting.delete(projectId); return f; };
