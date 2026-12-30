// The moon: how it looks and when it changes. After Jean Meeus, Astronomical
// Algorithms, chapters 48 and 49. Times are good to about a minute.
const R = Math.PI / 180, S = (a) => Math.sin(a * R), C = (a) => Math.cos(a * R), JD0 = 2440587.5;
/** Earth time against atomic time, in seconds, for the years around now. */
const LAG = [[1800, 14], [1850, 7], [1900, -3], [1920, 21], [1940, 24], [1960, 33], [1980, 51], [2000, 64], [2020, 69], [2040, 72], [2060, 85], [2100, 130]];
const lag = (y) => { const i = LAG.findIndex(([a]) => a > y); if (i <= 0) return i ? LAG.at(-1)[1] : LAG[0][1]; const [[a, p], [b, q]] = [LAG[i - 1], LAG[i]]; return p + ((q - p) * (y - a)) / (b - a); };

/** Share that is lit, and the angle from new (0) over full (180) to new. */
export function moonAt(ms) {
  const T = (ms / 864e5 + JD0 + 69 / 86400 - 2451545) / 36525, D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T, M = 357.5291092 + 35999.0502909 * T, N = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
  const long = D + 6.289 * S(N) - 2.1 * S(M) + 1.274 * S(2 * D - N) + 0.658 * S(2 * D) + 0.214 * S(2 * N) + 0.11 * S(D), angle = ((long % 360) + 360) % 360, i = 180 - long;
  return { angle, lit: (1 + C(i)) / 2 };
}
const WORDS = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
export const phaseName = (angle) => WORDS[(angle < 6.5 || angle > 353.5) ? 0 : angle < 83.5 ? 1 : angle < 96.5 ? 2 : angle < 173.5 ? 3 : angle < 186.5 ? 4 : angle < 263.5 ? 5 : angle < 276.5 ? 6 : 7];

const NEW = [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208], FULL = [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209];
const PLANETS = [[299.77, 0.107408, 325], [251.88, 0.016321, 165], [251.83, 26.651886, 164], [349.42, 36.412478, 126], [84.66, 18.206239, 110], [141.74, 53.303771, 62], [207.14, 2.453732, 60], [154.84, 7.30686, 56], [34.52, 27.261239, 47], [207.19, 0.121824, 42], [291.34, 1.844379, 40], [161.72, 24.198154, 37], [239.56, 25.513099, 35], [331.55, 3.592518, 23]];
/** The moment of phase number k: whole numbers are new moons, .25 first quarter, .5 full, .75 last quarter. */
function moment(k) {
  const T = k / 1236.85, T2 = T * T, E = 1 - 0.002516 * T - 0.0000074 * T2, q = Math.round((((k % 1) + 1) % 1) * 4) % 4;
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T2, N = 201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T2 * T, F = 160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T2 * T, O = 124.7746 - 1.56375588 * k + 0.0020672 * T2;
  let j = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.00000015 * T2 * T;
  if (q === 0 || q === 2) {
    const [a, b, c, d, e, f, g] = q ? FULL : NEW;
    j += a * S(N) + b * E * S(M) + c * S(2 * N) + d * S(2 * F) + e * E * S(N - M) + f * E * S(N + M) + g * E * E * S(2 * M) - 0.00111 * S(N - 2 * F) - 0.00057 * S(N + 2 * F) + 0.00056 * E * S(2 * N + M) - 0.00042 * S(3 * N) + 0.00042 * E * S(M + 2 * F) + 0.00038 * E * S(M - 2 * F) - 0.00024 * E * S(2 * N - M) - 0.00017 * S(O) - 0.00007 * S(N + 2 * M) + 0.00004 * S(2 * N - 2 * F) + 0.00004 * S(3 * M) + 0.00003 * S(N + M - 2 * F) + 0.00003 * S(2 * N + 2 * F) - 0.00003 * S(N + M + 2 * F) + 0.00003 * S(N - M + 2 * F) - 0.00002 * S(N - M - 2 * F) - 0.00002 * S(3 * N + M) + 0.00002 * S(4 * N);
  } else {
    j += -0.62801 * S(N) + 0.17172 * E * S(M) - 0.01183 * E * S(N + M) + 0.00862 * S(2 * N) + 0.00804 * S(2 * F) + 0.00454 * E * S(N - M) + 0.00204 * E * E * S(2 * M) - 0.0018 * S(N - 2 * F) - 0.0007 * S(N + 2 * F) - 0.0004 * S(3 * N) - 0.00034 * E * S(2 * N - M) + 0.00032 * E * S(M + 2 * F) + 0.00032 * E * S(M - 2 * F) - 0.00028 * E * E * S(N + 2 * M) + 0.00027 * E * S(2 * N + M) - 0.00017 * S(O) - 0.00005 * S(N - M - 2 * F) + 0.00004 * S(2 * N + 2 * F) - 0.00004 * S(N + M + 2 * F) + 0.00004 * S(N - 2 * M) + 0.00003 * S(N + M - 2 * F) + 0.00003 * S(3 * M) + 0.00002 * S(2 * N - 2 * F) + 0.00002 * S(N - M + 2 * F) - 0.00002 * S(3 * N + M);
    const w = 0.00306 - 0.00038 * E * C(M) + 0.00026 * C(N) - 0.00002 * C(N - M) + 0.00002 * C(N + M) + 0.00002 * C(2 * F);
    j += q === 1 ? w : -w;
  }
  j += PLANETS.reduce((s, [a, b, c], i) => s + c * 1e-6 * S(a + b * k - (i ? 0 : 0.009173 * T2)), 0);
  return (j - JD0) * 864e5 - lag(2000 + k / 12.3685) * 1000;
}
/** The next n changes after a moment: [{ at, name }] */
export function nextPhases(ms, n = 4) {
  const out = [];
  for (let k = Math.floor(((ms / 864e5 + JD0 - 2451550.1) / 29.530588861) * 4 - 2) / 4; out.length < n; k += 0.25) { const at = moment(k); if (at > ms) out.push({ at, name: ["New moon", "First quarter", "Full moon", "Last quarter"][Math.round((((k % 1) + 1) % 1) * 4) % 4] }); }
  return out;
}
export const lastNewMoon = (ms) => { let k = Math.floor((ms / 864e5 + JD0 - 2451550.1) / 29.530588861) + 1; while (moment(k) > ms) k--; return moment(k); };
