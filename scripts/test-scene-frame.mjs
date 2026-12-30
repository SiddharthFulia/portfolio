// Tests of the camera of the Scene tab: node --test scripts/test-scene-frame.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { FORMS, LENS, frame, reach, withoutGround } from '../src/components/luxe/sceneFrame.js';
import { sanitiseScene } from '../src/components/luxe/sceneSpec.js';

const put = (geometry, args, position = [0, 0, 0], more = {}) => ({ geometry, args, position, rotation: [0, 0, 0], scale: [1, 1, 1], animation: 'none', ...more });
const flatGround = put('plane', [10, 10], [0, -0.01, 0], { rotation: [-1.57, 0, 0] });
// The answer that was cut: a dragon on a tower, from the ground up to 5.4.
const tower = [
  flatGround, put('cylinder', [0.5, 0.5, 4, 16], [0, 2, 0]), put('icosahedron', [0.4], [0, 5, 0], { animation: 'float' }), put('capsule', [0.2, 0.8, 8, 16], [0, 4.2, 0]),
  put('cylinder', [0.3, 0.3, 2, 12], [0, 3.2, 0.3]), put('cylinder', [0.3, 0.3, 2, 12], [0, 3.2, -0.3]), put('cone', [0.5, 1, 8], [0, 2.5, 0.8]), put('cone', [0.5, 1, 8], [0, 2.5, -0.8]),
];

// How far the shapes get in a real camera of three.js, 1 is the edge, while it goes once around.
function edge(meshes, aspect, { target: middle, way, far } = frame(meshes)) {
  const camera = new THREE.PerspectiveCamera(LENS, aspect, 1e-4, 1e6);
  const target = new THREE.Vector3(...middle), start = new THREE.Vector3(...way).multiplyScalar(far(aspect)), p = new THREE.Vector3();
  let most = 0;
  for (let i = 0; i < 48; i++) {
    camera.position.copy(start).applyAxisAngle(new THREE.Vector3(0, 1, 0), (i / 48) * Math.PI * 2).add(target);
    camera.lookAt(target); camera.updateMatrixWorld();
    for (const [x, y, z, r] of meshes.flatMap(reach)) for (const a of r ? [0, 1, 2, 3, 4, 5, 6, 7] : [0]) {
      p.set(x + r * Math.cos(a * 0.785), y, z + r * Math.sin(a * 0.785));
      assert.ok(p.clone().applyMatrix4(camera.matrixWorldInverse).z < 0, 'in front of the camera');
      p.project(camera); most = Math.max(most, Math.abs(p.x), Math.abs(p.y));
    }
  }
  return most;
}
const STAGES = [1.58, 1.25, 0.8]; // desktop, a stage beside a long panel, a phone

test('the tower: all of it in the picture, and it uses the room', () => {
  const shapes = tower.slice(1);
  for (const aspect of STAGES) {
    const most = edge(shapes, aspect, frame(tower));
    assert.ok(most <= 0.83 && most > 0.74, `${aspect}: ${most}`);
  }
  assert.ok(edge(shapes, 1.58, { target: [0, 0, 0], way: [0.4, 1.5, 7.2], far: () => 1 }) > 1.5, 'the old place of the camera did cut it off');
});

test('every form, moved in every way, on every stage', () => {
  for (const geometry of Object.keys(FORMS)) for (const animation of ['none', 'spin-y', 'spin-x', 'spin-xy', 'float', 'pulse', 'orbit-center']) for (const aspect of STAGES) {
    const most = edge([put(geometry, undefined, [2, 1, -1], { rotation: [0.4, 0.2, 0.9], scale: [1, 0.6, 1.4], animation })], aspect);
    assert.ok(most <= 0.83 && most > 0.5, `${geometry} ${animation} ${aspect}: ${most}`);
  }
});

test('wide, tiny, huge, far off the middle, one and many', () => {
  const row = Array.from({ length: 11 }, (_, i) => put('box', [1, 1, 1], [i * 3 - 15, 0, 0]));
  for (const [name, meshes] of Object.entries({
    row, tiny: [put('sphere', [0.01, 16, 16])], huge: [put('box', [256, 20, 256], [0, 0, 0], { scale: [20, 20, 20] })],
    away: [put('box', [1, 2, 1], [38, -30, 40]), put('sphere', [1, 16, 16], [36, -30, 40])],
  })) for (const aspect of STAGES) assert.ok(edge(meshes, aspect) <= 0.83, `${name} ${aspect}`);
  assert.equal(frame([]), null);
});

test('what is ground and what is not', () => {
  const kinds = (meshes) => withoutGround(meshes).map((s) => s.spec.geometry);
  const house = put('box', [1, 2, 1], [0, 1, 0]);
  assert.deepEqual(kinds([flatGround, house]), ['box']);
  assert.deepEqual(kinds([put('box', [12, 0.1, 12]), house]), ['box'], 'a very flat wide box');
  assert.deepEqual(kinds([put('cylinder', [6, 6, 0.1, 32]), house]), ['box'], 'a disc');
  assert.deepEqual(kinds([put('plane', [20, 20], [0, 0, -8]), house]), ['box'], 'a wall behind it');
  assert.deepEqual(kinds([flatGround]), ['plane'], 'ground only');
  assert.deepEqual(kinds([put('plane', [1.6, 1.6], [0, 0, 0], { rotation: [-1.57, 0, 0] }), house]).length, 2, 'a small base belongs to it');
  const dragon = [put('capsule', [0.5, 1.6, 8, 16], [0, 1, 0]), put('box', [3.4, 0.08, 1], [0, 1.6, 0])];
  assert.equal(kinds(dragon).length, 2, 'wings are no ground');
});

test('a shape named like something every object has is no shape', () => {
  for (const name of ['toString', 'constructor', '__proto__', 'hasOwnProperty', undefined, null, 7, {}, ['nothing']]) {
    const { meshes } = sanitiseScene({ meshes: [{ geometry: name, position: [0, 1, 0] }, { geometry: 'box' }] });
    assert.deepEqual(meshes.map((m) => m.geometry), ['icosahedron', 'box'], String(name?.toString));
    assert.ok(frame(meshes).far(1.6) > 0);
  }
  assert.equal(sanitiseScene('a scene'), null);
  assert.deepEqual(sanitiseScene({ meshes: 'none' }).meshes, []);
});
