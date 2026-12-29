// Puts the card together: every part with its place, how far it lifts out of the
// stack and when. Order 1 leaves first and comes back last.
import { Group, InstancedMesh, Matrix4, Mesh, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { breathe } from '../afterPaint';
import { chip, circuitBoard, memory, powerPlug, powerStage } from './board';
import { FANS, FIN, backplate, bracket, fan, fin, heatPipes, lightLine, screws, shroud, vapourChamber } from './cooler';

//   lift   where it goes in the exploded view (x, y, height)
//   gap    how far it moves when the card only opens a little
const PARTS = [
  { id: 'screws', order: 1, lift: [0, 0, 262], gap: 100, make: screws },
  { id: 'shroud', order: 0.9, lift: [0, 0, 226], gap: 92, make: shroud },
  { id: 'fans', order: 0.76, lift: [0, 0, 176], gap: 82 },
  { id: 'fins', order: 0.6, lift: [0, 0, 122], gap: 72 },
  { id: 'pipes', order: 0.46, lift: [0, 0, 89], gap: 66, make: heatPipes },
  { id: 'chamber', order: 0.34, lift: [0, 0, 62], gap: 60, make: vapourChamber },
  { id: 'chip', order: 0.2, lift: [0, 0, 19], gap: 0, make: chip },
  { id: 'memory', order: 0.14, lift: [0, 0, 11], gap: 0, make: memory },
  { id: 'power', order: 0.1, lift: [0, 0, 11], gap: 0, make: powerStage },
  { id: 'plug', order: 0.1, lift: [0, 26, 11], gap: 0, make: powerPlug },
  { id: 'board', order: 0, lift: [0, 0, 0], gap: 0, make: circuitBoard },
  { id: 'bracket', order: 0.3, lift: [-34, 0, 0], gap: 0, make: bracket },
  { id: 'backplate', order: 0.1, lift: [0, 0, -38], gap: 0, make: backplate },
];

export async function buildCard(finishes, gone) {
  const card = new Group(), geometries = [];
  const mesh = (list, finish) => {
    const geometry = mergeGeometries(list);
    list.forEach((g) => g.dispose());
    geometries.push(geometry);
    return shaded(new Mesh(geometry, finishes[finish]));
  };
  const shaded = (m) => { m.castShadow = m.receiveShadow = true; return m; };
  const solid = (made) => Object.entries(made).map(([finish, list]) => mesh(list, finish));

  const rotors = [];
  const special = {
    fans(group) {
      const kinds = { 1: solid(fan(1)), [-1]: solid(fan(-1)) };
      FANS.forEach((x, i) => {
        const turn = i % 2 ? -1 : 1, rotor = new Group();
        rotor.add(...kinds[turn].map((m) => (m.parent ? m.clone() : m)));
        rotor.position.set(x, 0, 30);
        rotor.userData.turn = turn;
        rotors.push(rotor);
        group.add(rotor);
      });
    },
    fins(group) {
      const geometry = mergeGeometries(fin());
      geometries.push(geometry);
      const row = shaded(new InstancedMesh(geometry, finishes.fin, FIN.count));
      const spot = new Matrix4();
      for (let i = 0; i < FIN.count; i++) row.setMatrixAt(i, spot.makeTranslation((i - (FIN.count - 1) / 2) * FIN.gap, 0, 0));
      row.frustumCulled = false; // three measures only the first one
      group.add(row);
    },
  };

  const parts = [];
  for (const { id, make, ...rest } of PARTS) {
    if (gone()) break;
    const group = new Group();
    if (make) group.add(...solid(make())); else special[id](group);
    if (id === 'shroud') {
      const { light, glass } = lightLine();
      geometries.push(light);
      const line = new Mesh(light, finishes.light), shell = mesh([glass.face, glass.edge], 'glass');
      shell.position.z = 41.2;
      shell.castShadow = shell.receiveShadow = false;
      shell.renderOrder = 2;
      group.add(line, shell);
    }
    if (id === 'chip') {
      const halo = new Mesh(new PlaneGeometry(130, 130), finishes.halo);
      geometries.push(halo.geometry);
      halo.position.z = 5;
      halo.renderOrder = 3;
      group.add(halo);
    }
    card.add(group);
    parts.push({ id, group, ...rest });
    await breathe();
  }
  card.rotation.x = -Math.PI / 2; // drawn from above; in the scene height is up
  let triangles = 0;
  card.traverse((o) => { if (o.isMesh) triangles += ((o.geometry.index ?? o.geometry.attributes.position).count / 3) * (o.count ?? 1); });
  return { card, parts, rotors, triangles, dispose: () => geometries.forEach((g) => g.dispose()) };
}
