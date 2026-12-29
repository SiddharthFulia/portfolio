// The same parts as a drawing: every surface gives way to its edges. The solid
// is still drawn, in the colour of the paper, so lines behind it stay hidden.
import { BufferGeometry, Color, EdgesGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments, LinearSRGBColorSpace, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import { breathe } from '../afterPaint';

const LINES = 1; // a layer of its own

export async function blueprint(card, finishes, gone) {
  const fill = new MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
  const pen = new LineBasicMaterial({ transparent: true, opacity: 0.9 });
  const fine = new LineBasicMaterial({ transparent: true, opacity: 0.28 }); // for what lies close together
  const dense = [finishes.trace, finishes.fin, finishes.gold];
  const made = new Map(), all = [];
  const meshes = [];
  card.traverse((o) => { if (o.isMesh && !o.material.transparent) meshes.push(o); });

  for (const mesh of meshes) {
    if (gone()) break;
    if (!made.has(mesh.geometry)) {
      let edges = new EdgesGeometry(mesh.geometry, 38);
      if (mesh.isInstancedMesh) edges = row(edges, mesh);
      made.set(mesh.geometry, edges);
      await breathe();
    }
    const line = new LineSegments(made.get(mesh.geometry), dense.includes(mesh.material) ? fine : pen);
    line.layers.set(LINES);
    line.frustumCulled = false;
    mesh.add(line);
    all.push(line);
  }

  const back = new Color(), front = new Color();
  return {
    paint(paper, ink) { fill.color.copy(back.setRGB(...paper, LinearSRGBColorSpace)); pen.color.copy(front.setRGB(...ink, LinearSRGBColorSpace)); fine.color.copy(front); },
    render(renderer, scene, camera) {
      const shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      scene.overrideMaterial = fill;
      const glowing = [finishes.halo, finishes.glass];
      glowing.forEach((m) => { m.visible = false; });
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      camera.layers.set(LINES);
      renderer.render(scene, camera);
      camera.layers.set(0);
      glowing.forEach((m) => { m.visible = true; });
      renderer.shadowMap.autoUpdate = shadows;
    },
    dispose() { all.forEach((l) => l.removeFromParent()); made.forEach((g) => g.dispose()); fill.dispose(); pen.dispose(); fine.dispose(); },
  };
}

/** The edges of one fin, repeated for the whole row. */
function row(edges, mesh) {
  const from = edges.attributes.position, out = [], place = new Matrix4(), v = new Vector3();
  for (let i = 0; i < mesh.count; i += 2) {
    mesh.getMatrixAt(i, place);
    for (let k = 0; k < from.count; k++) out.push(...v.fromBufferAttribute(from, k).applyMatrix4(place).toArray());
  }
  edges.dispose();
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(out, 3));
  return g;
}
