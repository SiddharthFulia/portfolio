// Tests of the video editor's timeline operations: node --test scripts/test-editor-ops.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// The modules are written for Vite (imports without endings), so they are bundled first.
const lib = fileURLToPath(new URL('../src/lib/editor/', import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: "export * as ops from './ops'; export * as doc from './doc'; export * as spec from './spec'; export * as srt from './srt';", resolveDir: lib },
  bundle: true, format: 'esm', write: false, logLevel: 'error',
});
const { ops, doc: D, spec, srt } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);

const M = (id, sec = 10, kind = 'video') => ({ id, kind, durationSec: sec, width: 1920, height: 1080 });
const starts = (t) => t.clips.map((c) => [c.mediaId || c.overlay?.text, +c.start.toFixed(3), +D.clipLength(c).toFixed(3)]);
const base = () => {
  let d = D.newDoc();
  for (const id of ['A', 'B', 'C']) d = ops.addMedia(d, M(id)).doc;
  return d;
};
const id = (d, m) => D.allClips(d).find((c) => c.mediaId === m).id;
const main = (d) => D.mainTrack(d);

test('files line up on the main track', () => assert.deepEqual(starts(main(base())), [['A', 0, 10], ['B', 10, 10], ['C', 20, 10]]));
test('split keeps the content', () => {
  const d = base(); const r = ops.split(d, 13, null); const c = main(r.doc).clips;
  assert.equal(c.length, 4); assert.deepEqual([c[1].in, c[1].out, c[2].in, c[2].out], [0, 3, 3, 10]);
  assert.equal(ops.split(d, 10, null).ids.length, 0);
});
test('split of a reversed, faster clip', () => {
  let d = base(); d = ops.patchClips(d, [id(d, 'A')], { reverse: true, speed: 2 }); d = ops.settle(d, d);
  const r = ops.split(d, 2, null).doc; const [l, m] = main(r).clips;
  assert.deepEqual([l.in, l.out, m.in, m.out], [6, 10, 0, 6]);
});
test('delete closes up with the magnet, text follows its clip', () => {
  let d = base(); const t = ops.addOverlay(d, { id: 'x', type: 'overlay', overlay: { kind: 'text', text: 'hi' }, start: 0, in: 0, out: 3, speed: 1 }, { t: 21 }); d = t.doc;
  const n = ops.settle(ops.removeClips(d, [id(d, 'A')]), d);
  assert.deepEqual(starts(main(n)), [['B', 0, 10], ['C', 10, 10]]);
  assert.equal(D.findClip(n, 'x').clip.start, 11);
});
test('without the magnet a gap stays, ripple closes it', () => {
  let d = base(); d = { ...d, ui: { magnet: false } };
  assert.deepEqual(starts(main(ops.settle(ops.removeClips(d, [id(d, 'B')]), d))), [['A', 0, 10], ['C', 20, 10]]);
  assert.deepEqual(starts(main(ops.settle(ops.removeClips(d, [id(d, 'B')], { ripple: true }), d))), [['A', 0, 10], ['C', 10, 10]]);
});
test('reordering by dragging', () => {
  const d = base(); const mv = (m, dt) => ops.settle(ops.moveClips(d, [id(d, m)], { dt, heldId: id(d, m) }), d, [id(d, m)]);
  assert.deepEqual(starts(main(mv('A', 4))).map((x) => x[0]), ['A', 'B', 'C']);
  assert.deepEqual(starts(main(mv('A', 6))).map((x) => x[0]), ['B', 'A', 'C']);
  assert.deepEqual(starts(main(mv('A', 17))).map((x) => x[0]), ['B', 'C', 'A']);
  assert.deepEqual(starts(main(mv('C', -6))).map((x) => x[0]), ['A', 'C', 'B']);
  assert.deepEqual(starts(main(mv('C', -20))).map((x) => x[0]), ['C', 'A', 'B']);
});
test('moving to another track makes one', () => {
  const d = base(); const n = ops.moveClips(d, [id(d, 'B')], { dt: 0, heldId: id(d, 'B'), target: { newTrack: 'visual' } });
  assert.equal(n.tracks.length, 3); assert.equal(n.tracks[1].clips.length, 1);
  assert.deepEqual(starts(main(ops.settle(n, d))), [['A', 0, 10], ['C', 10, 10]]);
});
test('putting a clip onto another pushes, never deletes', () => {
  let d = { ...base(), ui: { magnet: false } };
  d = ops.moveClips(d, [id(d, 'C')], { dt: 10, heldId: id(d, 'C') });           // C at 30, gap 20..30
  const n = ops.settle(ops.moveClips(d, [id(d, 'A')], { dt: 16, heldId: id(d, 'A') }), d);   // A wants 16, over B (10..20) second half
  assert.deepEqual(starts(main(n)), [['B', 10, 10], ['A', 20, 10], ['C', 30, 10]]);
});
test('trim stops at the end of the file and at neighbours', () => {
  let d = base(); const b = id(d, 'B');
  assert.equal(D.clipLength(D.findClip(ops.trim(d, b, 'end', 99, { length: 10 }), b).clip), 10);
  const t = ops.trim(d, b, 'start', 13, { length: 10 }); const c = D.findClip(t, b).clip; assert.deepEqual([c.start, c.in, c.out], [13, 3, 10]);
  assert.deepEqual(starts(main(ops.settle(t, d))), [['A', 0, 10], ['B', 10, 7], ['C', 17, 10]]);
  d = { ...d, ui: { magnet: false } };
  assert.equal(D.findClip(ops.trim(d, b, 'start', 5, { length: 10 }), b).clip.start, 10);
});
test('freeze frame puts a still between two halves', () => {
  const d = base(); const r = ops.freezeFrame(d, id(d, 'A'), 4, 2); const c = main(r.doc).clips;
  assert.deepEqual(c.slice(0, 3).map((x) => [x.start, D.clipLength(x), x.freeze]), [[0, 4, 0], [4, 2, 2], [6, 6, 0]]);
  assert.equal(c[3].start, 12);
});
test('speed changes the length and carries keyframes', () => {
  let d = base(); const a = id(d, 'A'); d = ops.patchClips(d, [a], { userKeys: { x: [{ t: 4, v: 1, ease: 'linear' }] } });
  const c = D.findClip(ops.setSpeed(d, [a], 2), a).clip; assert.equal(D.clipLength(c), 5); assert.equal(c.userKeys.x[0].t, 2);
});
test('copy, paste, duplicate', () => {
  const d = base(); const r = ops.duplicate(d, [id(d, 'A')]); const s = ops.settle(r.doc, d, r.ids);
  assert.deepEqual(starts(main(s)).map((x) => x[0]), ['A', 'A', 'B', 'C']);
  const t = ops.addOverlay(d, { id: 'x', type: 'overlay', overlay: { text: 'hi' }, in: 0, out: 3, speed: 1 }, { t: 2 }).doc;
  const p = ops.pasteClips(t, ops.copyClips(t, ['x']), 3); assert.equal(p.doc.tracks.filter((x) => x.kind === 'visual').length, 3);
});
test('detached sound', () => {
  const d = base(); const r = ops.detachSound(d, [id(d, 'B')]); const s = r.doc.tracks.find((t) => t.kind === 'audio').clips[0];
  assert.equal(s.start, 10); assert.equal(s.mediaId, 'B'); assert.equal(D.findClip(r.doc, id(d, 'B')).clip.volume, 0);
});
test('subtitles there and back', () => {
  const raw = '1\r\n00:00:01,500 --> 00:00:03,000\r\n<i>Hello</i>\r\nyou\r\n\r\n2\r\n00:01:00,000 --> 00:01:02,250\r\nTwo\r\n';
  const l = srt.parseSubtitles(raw); assert.deepEqual(l, [{ from: 1.5, to: 3, text: 'Hello\nyou' }, { from: 60, to: 62.25, text: 'Two' }]);
  assert.deepEqual(srt.parseSubtitles(srt.toSrt(l)), l);
  assert.equal(srt.parseSubtitles('WEBVTT\n\n00:01.000 --> 00:02.000\nHi')[0].from, 1);
});
test('documents pass the shared check', () => {
  const d = base(); const x = JSON.parse(JSON.stringify(d)); assert.deepEqual(spec.checkDoc(x), []);
  assert.deepEqual(spec.checkDoc(ops.freezeFrame(d, id(d, 'A'), 4, 2).doc), []);
});
test('new music ends with the pictures and can be pulled longer', () => {
  let d = ops.addMedia(base(), M('song', 180, 'audio')).doc; d = ops.endWithPictures(d, ['song']);
  const c = D.allClips(d).find((x) => x.mediaId === 'song');
  assert.equal(c.out, 30); assert.ok(c.fadeOut > 0);
  assert.equal(D.findClip(ops.trim(d, c.id, 'end', 50, { length: 180 }), c.id).clip.out, 50);
});
test('music under the whole film stays when a clip moves, detached sound travels', () => {
  const d = ops.addMedia(base(), M('song', 25, 'audio')).doc; const s = ops.detachSound(d, [id(d, 'C')]);
  const out = ops.settle(ops.removeClips(s.doc, [D.mainTrack(s.doc).clips[0].id]), s.doc);
  const at = (m, kind) => out.tracks.filter((t) => t.kind === kind).flatMap((t) => t.clips).find((c) => c.mediaId === m).start;
  assert.equal(at('song', 'audio'), 0); assert.equal(at('C', 'audio'), 10);
});
