// A number from 0 to 1 that looks like chance and is always the same for the same place: hash(p).
// Written for this site. It works on whole numbers, because those don't lose their last digits far
// from the corner. Each fold (n ^ n >> …) brings the high digits down to the low ones, and each odd
// factor carries them up again, until a step to the next cell changes all of them.
export const HASH = `
precision highp int;
float hash(vec2 p) {
  uvec2 at = uvec2(ivec2(floor(p * 64.0))) * uvec2(0x3f6a2e15u, 0x5b1c94d7u);
  uint n = at.x + at.y;
  n = (n ^ n >> 15) * 0x2d9e6b4bu;
  n = (n ^ n >> 13) * 0x71c3a58du;
  return float((n ^ n >> 16) >> 8) / 16777216.0;
}`;

// The same for WebGL 1, which has no such numbers. Two steps that never meet again (the golden
// section and its sister for a plane) spread the cells, and one product mixes both ways.
export const HASH_1 = `
float hash(vec2 p) {
  vec2 q = fract(p * vec2(0.6180340, 0.7548777));
  float mixed = (q.x + 1.37) * (q.y + 2.71);
  return fract(mixed * dot(q, vec2(91.7, 53.9)) + mixed * 17.3);
}`;
