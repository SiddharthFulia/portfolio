// The key a browser shows the server: node --test scripts/test-browser-key.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

const box = new Map();
let off = false;
globalThis.localStorage = {
  getItem: (k) => { if (off) throw new Error('off'); return box.get(k) ?? null; },
  setItem: (k, v) => { if (off) throw new Error('off'); box.set(k, v); },
};
let n = 0;
const fresh = () => import(`../src/lib/browserKey.js?${n++}`);

test('made once and kept, and the one of the downloads is used on', async () => {
  const first = (await fresh()).browserKey();
  assert.match(first, /^[0-9a-f]{48}$/);
  assert.equal((await fresh()).browserKey(), first);
  const older = 'an-older-key-of-the-downloads'; box.set('sid-ytdl-key', older); assert.equal((await fresh()).browserKey(), older);
  box.set('sid-ytdl-key', 'broken'); assert.match((await fresh()).browserKey(), /^[0-9a-f]{48}$/, 'one the server would refuse is made anew');
  const { browserKey, keyStays } = await fresh(); assert.notEqual(browserKey('chess'), browserKey()); assert.equal(keyStays('chess'), true);
});

test('sent where the server asks for it and nowhere else', async () => {
  const { browserKey, keyFor } = await fresh();
  const { ENDPOINTS: E } = await import('../src/api/endpoints.js');
  const asked = ['AUDIO', 'AUDIO_STATUS', 'CINEMA', 'CINEMA_LIST', 'CINEMA_RENDER', 'IMAGE_ENHANCE', 'IMAGE_ENHANCE_LIST', 'JOB_LOGS', 'LIPSYNC', 'LIPSYNC_STATUS', 'MESH_GENERATE', 'MESH_LIST', 'SENTINEL_RECORDINGS', 'SENTINEL_SESSIONS', 'YTDL', 'YTDL_LIST', 'YTDL_STATUS', 'YTDL_FILE'];
  for (const name of asked) { assert.ok(E[name], name); for (const path of [E[name], `${E[name]}/x`]) assert.deepEqual(keyFor(path), { 'X-Client-Key': browserKey() }, name); }
  assert.deepEqual(keyFor('/api/room/analyze'), { 'X-Client-Key': browserKey() });
  for (const path of ['/api/audiobooks', '/api/ai-video/list', '/api/groq', '/api/games/board', '/api/vault/login', 'https://elsewhere.example/api/cinema']) assert.deepEqual(keyFor(path), {}, path);
});

test('with the storage switched off it lasts until the page is reloaded', async () => {
  off = true; const { browserKey } = await fresh(); assert.equal(browserKey(), browserKey());
  assert.notEqual((await fresh()).browserKey(), browserKey());
});
