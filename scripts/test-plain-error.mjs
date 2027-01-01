// Tests of the sentences a visitor reads instead of a parser's: node --test scripts/test-plain-error.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { noAnswer, plain, readAnswer, UNREADABLE, unparsed } from '../src/lib/plainError.js';

console.warn = () => {};
const BROKEN = ['', '{', '{"a"', '{"a":1 "b":2}', '{a:1}', '[1 2]', '[1,2', '[1,]', '<!DOCTYPE html><html>', '"abc', '{"a":"b\nc"}', '"\\x"', '"\\u12"', '-', '1.', '1e', '{} {}', 'nope', 'tru', '{"a":[{"b":1}'];

test('every way this browser words broken JSON', () => {
  for (const text of BROKEN) {
    let words;
    try { JSON.parse(text); } catch (err) { words = err.message; }
    assert.equal(plain(words), UNREADABLE, words);
    assert.equal(plain(`Upload failed: ${words}`), `Upload failed: ${UNREADABLE}`, words);
  }
});

test('Firefox, Safari and Python', () => {
  for (const words of [
    'JSON.parse: unexpected character at line 1 column 1 of the JSON data', "JSON.parse: expected ',' or ']' after array element at line 125 column 6 of the JSON data",
    "JSON Parse error: Expected ']'", 'JSON Parse error: Unrecognized token \'<\'', 'The string did not match the expected pattern.',
    'Expecting value: line 1 column 1 (char 0)', "Expecting ',' delimiter: line 125 column 6 (char 2801)", 'Extra data: line 2 column 1 (char 9)',
  ]) assert.equal(plain(words), UNREADABLE, words);
});

test('no connection, no time, no reason', () => {
  const NONE = ['Failed to fetch', 'NetworkError when attempting to fetch resource.', 'Load failed', 'Request failed: 502', 'HTTP 503', 'Server returned 504'], AWAY = 'The server did not answer. Try again in a moment.';
  for (const words of NONE) { assert.equal(plain(words), AWAY); assert.equal(plain(`Delete failed: ${words}`), `Delete failed: ${AWAY}`); }
  const real = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true });
  for (const words of NONE) assert.match(plain(words), /^No answer came back\. Check your connection/, 'only without a connection is it the connection');
  if (real) Object.defineProperty(globalThis, 'navigator', real); else delete globalThis.navigator;
  assert.equal(noAnswer(), AWAY);
  assert.match(plain('signal timed out'), /took too long/);
  assert.equal(plain('Delete failed: Request failed: 404'), 'Delete failed: It is no longer there.');
  assert.match(plain('HTTP 500'), /did not answer properly/);
});

test('reasons in plain words stay', () => {
  for (const words of ['You have used your 20 pictures for today.', 'That file is too large.', 'Unexpected end of the line in your code', 'Expected 3 pictures, got 2', 'Error: x is not valid', 'Wrong password', '', null, undefined])
    assert.equal(plain(words), words);
  assert.equal(unparsed('Request failed: 500'), 'Request failed: 500');
});

test('readAnswer: broken bodies get the sentence, everything else stays', async () => {
  for (const body of BROKEN) await assert.rejects(readAnswer(new Response(body)), (err) => err.message === UNREADABLE && err.cause.name === 'SyntaxError');
  assert.deepEqual(await readAnswer(new Response('{"a":1}')), { a: 1 });
  const cut = new Response(new ReadableStream({ start(c) { c.error(new TypeError('network error')); } }));
  await assert.rejects(readAnswer(cut), { name: 'TypeError' });
});
