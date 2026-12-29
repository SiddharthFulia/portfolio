// Turns a picture into its own source code and back. `front` runs down the
// picture: below it every character cell shows a letter in the picture's
// colours, at the edge the letters fill up into solid blocks, behind it the
// canvas goes clear and the real picture underneath is what you see.
//
// The letters are the text of this shader (see letters.js).
export const VERT = `#version 300 es
in vec2 at;
out vec2 uv;
void main() {
  uv = vec2(at.x, 1.0 - at.y);
  gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0);
}`;

export const FRAG = `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform sampler2D letters;
uniform vec4 crop;
uniform vec2 size;
uniform vec2 cell;
uniform vec2 sheet;
uniform float front;
uniform float band;
uniform float time;
uniform float seed;
uniform float wait;
uniform float blur;
uniform vec3 hue;
in vec2 uv;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1130) + seed);
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x * 7.31);
}

void main() {
  vec2 p = uv * size;
  vec2 id = floor(p / cell);
  vec2 inside = fract(p / cell);
  float luck = hash(id);

  float edge = front + (luck - 0.5) * band * 0.7;
  float past = edge - (id.y + 0.5) * cell.y;
  float near = exp(-abs(past) / (band * 0.45));

  vec2 middle = (id + 0.5) * cell / size;
  vec3 tone = textureLod(picture, crop.xy + middle * crop.zw, 4.0).rgb;
  float light = dot(tone, vec3(0.3, 0.59, 0.11));

  float swap = floor(time * 16.0 + luck * 16.0) * step(0.3, near);
  vec2 slot = mod(id + vec2(floor(seed * 40.0) + swap * 5.0, floor(seed * 90.0) + swap), sheet);
  float ink = textureLod(letters, (slot + clamp(inside, 0.03, 0.97)) / sheet, blur).r;

  vec3 paper = tone * 0.2 + hue * 0.035;
  vec3 glow = mix(tone * 1.35 + 0.1, hue, 0.38) * (0.42 + light * 1.15);
  vec3 code = mix(paper, glow, ink);

  float fill = smoothstep(-cell.y * 1.6, 0.0, past);
  vec3 block = mix(tone, hue, 0.42) * 1.2 + 0.16 * near;
  vec2 gap = step(vec2(0.07, 0.05), inside) * step(inside, vec2(0.93, 0.95));
  vec3 look = mix(code, mix(paper, block, gap.x * gap.y), fill);

  float line = exp(-abs(p.y - front) / 1.6) + 0.35 * exp(-abs(p.y - front) / 16.0);
  float done = smoothstep(band * 0.18, band * 0.62, past);
  float early = mix(smoothstep(-band * 1.9, -band * 1.1, past), 1.0, wait);
  float cover = (1.0 - done) * early;
  float shine = clamp(line, 0.0, 1.0) * mix(0.55, 0.9, wait);
  color = vec4(look * cover + (hue * 0.7 + 0.3) * shine, max(cover, shine * 0.85));
}`;
