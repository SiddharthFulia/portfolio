// What a browser remembers of its own work: node --test scripts/test-own-work.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

const box = new Map();
let broken = false;
globalThis.localStorage = {
  getItem: (k) => { if (broken === 'off') throw new Error('off'); return box.get(k) ?? null; },
  setItem: (k, v) => { if (broken) throw new Error('full'); box.set(k, v); },
};
const { keepOwn, listOwn, ownWork, vaultOpen } = await import('../src/lib/ownWork.js');

/** A server with these rows, and what it was asked. */
const server = (rows) => { const asked = []; return { asked, ask: async (id) => { asked.push(id); const row = rows[id]; return typeof row === 'string' ? { data: null, error: row } : row ? { data: { id, ...row } } : { data: null, error: 'Not found' }; } }; };
const fill = (lane, n) => { const rows = {}; for (let i = 1; i <= n; i++) { keepOwn(lane, `${lane}${i}`); rows[`${lane}${i}`] = { status: 'completed' }; } return rows; };

test('newest first, each once, and only so many', () => {
  for (const id of ['a', 'b', 'a', undefined, null]) keepOwn('one', id);
  assert.deepEqual(ownWork('one'), ['a', 'b']);
  fill('many', 50); assert.equal(ownWork('many').length, 36); assert.equal(ownWork('many')[0], 'many50');
  keepOwn('rows', { id: 7, title: 'x' }); keepOwn('rows', { id: 7, title: 'y' }); assert.deepEqual(ownWork('rows'), [{ id: 7, title: 'y' }]);
  assert.deepEqual(ownWork('nothing'), []);
});

test('a page asks for no more than it shows, and what is over only once', async () => {
  const s = server(fill('p', 30));
  const first = await listOwn('p', s.ask, { status: 'completed', page: 1, limit: 12 });
  assert.deepEqual([first.data.items.length, first.data.total, s.asked.length, first.data.items[0].id], [12, 30, 12, 'p30']);
  const third = await listOwn('p', s.ask, { page: 3, limit: 12 });
  assert.deepEqual([third.data.items.length, third.data.total, s.asked.length, new Set(s.asked).size], [6, 30, 30, 30]);
});

test('the filter counts what it finds, and what still runs is asked for again', async () => {
  const s = server({ run: { status: 'processing' }, wait: { status: 'queued' }, done: { status: 'completed' } });
  for (const id of ['run', 'wait', 'done']) keepOwn('f', id);
  for (const [status, n] of [['processing', 1], ['failed', 0], ['all', 3], [undefined, 3]]) assert.deepEqual([(await listOwn('f', s.ask, { status })).data.items.length, (await listOwn('f', s.ask, { status })).data.total], [n, n], status);
  assert.equal(s.asked.filter((id) => id === 'done').length, 1); assert.equal(s.asked.filter((id) => id === 'run').length, 8);
});

test('what the server deleted is forgotten, and a server that is down takes nothing away', async () => {
  for (const id of ['old', 'x', 'y']) keepOwn('g', id);
  assert.deepEqual((await listOwn('g', server({ x: { status: 'completed' }, old: 'combine job not found' }).ask)).data.items.map((r) => r.id), ['x']);
  assert.deepEqual(ownWork('g'), ['x']);
  keepOwn('h', 'z');
  const down = await listOwn('h', server({ z: 'Failed to fetch' }).ask);
  assert.deepEqual([down.data, down.error, ownWork('h')], [null, 'Failed to fetch', ['z']]);
});

test('storage that is full, switched off or holds something else', async () => {
  broken = true; keepOwn('i', 'a'); keepOwn('i', 'b'); assert.deepEqual(ownWork('i'), ['b', 'a']);
  broken = 'off'; keepOwn('j', 'a'); assert.deepEqual(ownWork('j'), ['a']); assert.deepEqual(ownWork('k'), []); assert.equal(vaultOpen(), false);
  broken = false; for (const odd of ['{', '{}', '7', 'null']) { box.set('sid-own-l', odd); assert.deepEqual(ownWork('l'), []); }
});
