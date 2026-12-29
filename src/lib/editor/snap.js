// Edges that attract each other on the timeline.
import { clipEnd } from './doc';

/** Every time worth snapping to, without the clips that are being moved. */
export function snapPoints(doc, except, playhead) {
  const skip = new Set(except);
  const points = [0, playhead, ...doc.markers.map((m) => m.t)];
  for (const track of doc.tracks) {
    if (track.hidden) continue;
    for (const c of track.clips) if (!skip.has(c.id)) points.push(c.start, clipEnd(c));
  }
  return [...new Set(points)];
}

/** The nearest point within reach of any of the edges: { by, at } or null. */
export function snap(edges, points, reach) {
  let best = null;
  for (const e of edges) {
    for (const p of points) {
      const by = p - e;
      if (Math.abs(by) <= reach && (!best || Math.abs(by) < Math.abs(best.by))) best = { by, at: p };
    }
  }
  return best;
}
