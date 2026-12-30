// Where the sun stands, after Jean Meeus, Astronomical Algorithms, chapter 25.
// Good to about a hundredth of a degree: rising and setting to the minute.
const R = Math.PI / 180, S = (a) => Math.sin(a * R), C = (a) => Math.cos(a * R);
/** Height of the sun over the horizon in degrees, without the bending of light. */
export function height(ms, lat, lon) {
  const T = (ms / 864e5 + 2440587.5 + 69 / 86400 - 2451545) / 36525, L = 280.46646 + 36000.76983 * T, M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const c = (1.914602 - 0.004817 * T) * S(M) + (0.019993 - 0.000101 * T) * S(2 * M) + 0.000289 * S(3 * M), o = 125.04 - 1934.136 * T, long = L + c - 0.00569 - 0.00478 * S(o), e = 23.4392911 - 0.0130042 * T + 0.00256 * C(o);
  const dec = Math.asin(S(e) * S(long)) / R, ra = Math.atan2(C(e) * S(long), C(long)) / R, d = ms / 864e5 + 2440587.5 - 2451545;
  const turn = 280.46061837 + 360.98564736629 * d + 0.000387933 * T * T + lon - ra;
  return Math.asin(S(lat) * S(dec) + C(lat) * C(dec) * C(turn)) / R;
}
/** When the sun goes through a height between two moments: [{ at, up }] */
export function crossings(from, to, lat, lon, h) {
  const out = [], step = 6e5; let a = height(from, lat, lon) - h;
  for (let t = from; t < to; t += step) {
    const end = Math.min(to, t + step), b = height(end, lat, lon) - h;
    if (a <= 0 !== b <= 0) { let lo = t, hi = end; while (hi - lo > 500) { const m = (lo + hi) / 2; if (height(m, lat, lon) - h <= 0 === a <= 0) lo = m; else hi = m; } out.push({ at: (lo + hi) / 2, up: b > 0 }); }
    a = b;
  }
  return out;
}
export function highest(from, to, lat, lon) { let best = from; for (let t = from; t < to; t += 6e5) if (height(t, lat, lon) > height(best, lat, lon)) best = t; let lo = best - 6e5, hi = best + 6e5; while (hi - lo > 500) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (height(a, lat, lon) < height(b, lat, lon)) lo = a; else hi = b; } return (lo + hi) / 2; }

/** Name, latitude, longitude (north and east count up), time zone. */
export const CITIES = [["Ahmedabad", 23.02, 72.57, "Asia/Kolkata"], ["Bengaluru", 12.97, 77.59, "Asia/Kolkata"], ["Bhopal", 23.26, 77.41, "Asia/Kolkata"], ["Bhubaneswar", 20.3, 85.82, "Asia/Kolkata"], ["Chandigarh", 30.73, 76.78, "Asia/Kolkata"], ["Chennai", 13.08, 80.27, "Asia/Kolkata"], ["Delhi", 28.61, 77.21, "Asia/Kolkata"], ["Guwahati", 26.14, 91.74, "Asia/Kolkata"], ["Hyderabad", 17.39, 78.49, "Asia/Kolkata"], ["Jaipur", 26.91, 75.79, "Asia/Kolkata"], ["Kochi", 9.93, 76.27, "Asia/Kolkata"], ["Kolkata", 22.57, 88.36, "Asia/Kolkata"], ["Leh", 34.16, 77.58, "Asia/Kolkata"], ["Lucknow", 26.85, 80.95, "Asia/Kolkata"], ["Mumbai", 19.08, 72.88, "Asia/Kolkata"], ["Panaji", 15.49, 73.83, "Asia/Kolkata"], ["Pune", 18.52, 73.86, "Asia/Kolkata"], ["Varanasi", 25.32, 82.97, "Asia/Kolkata"],
  ["Amsterdam", 52.37, 4.9, "Europe/Amsterdam"], ["Athens", 37.98, 23.73, "Europe/Athens"], ["Auckland", -36.85, 174.76, "Pacific/Auckland"], ["Bangkok", 13.76, 100.5, "Asia/Bangkok"], ["Beijing", 39.9, 116.4, "Asia/Shanghai"], ["Berlin", 52.52, 13.41, "Europe/Berlin"], ["Buenos Aires", -34.6, -58.38, "America/Argentina/Buenos_Aires"], ["Cairo", 30.04, 31.24, "Africa/Cairo"], ["Cape Town", -33.92, 18.42, "Africa/Johannesburg"], ["Chicago", 41.88, -87.63, "America/Chicago"], ["Colombo", 6.93, 79.86, "Asia/Colombo"], ["Denver", 39.74, -104.99, "America/Denver"], ["Dhaka", 23.81, 90.41, "Asia/Dhaka"], ["Dubai", 25.2, 55.27, "Asia/Dubai"], ["Dublin", 53.35, -6.26, "Europe/Dublin"], ["Helsinki", 60.17, 24.94, "Europe/Helsinki"], ["Hong Kong", 22.32, 114.17, "Asia/Hong_Kong"], ["Istanbul", 41.01, 28.98, "Europe/Istanbul"], ["Jakarta", -6.21, 106.85, "Asia/Jakarta"], ["Kathmandu", 27.72, 85.32, "Asia/Kathmandu"], ["Lagos", 6.52, 3.38, "Africa/Lagos"], ["Lisbon", 38.72, -9.14, "Europe/Lisbon"], ["London", 51.51, -0.13, "Europe/London"], ["Los Angeles", 34.05, -118.24, "America/Los_Angeles"], ["Madrid", 40.42, -3.7, "Europe/Madrid"], ["Melbourne", -37.81, 144.96, "Australia/Melbourne"], ["Mexico City", 19.43, -99.13, "America/Mexico_City"], ["Moscow", 55.76, 37.62, "Europe/Moscow"], ["Nairobi", -1.29, 36.82, "Africa/Nairobi"], ["New York", 40.71, -74.01, "America/New_York"], ["Oslo", 59.91, 10.75, "Europe/Oslo"], ["Paris", 48.86, 2.35, "Europe/Paris"], ["Reykjavik", 64.15, -21.94, "Atlantic/Reykjavik"], ["Rome", 41.9, 12.5, "Europe/Rome"], ["San Francisco", 37.77, -122.42, "America/Los_Angeles"], ["São Paulo", -23.55, -46.63, "America/Sao_Paulo"], ["Seoul", 37.57, 126.98, "Asia/Seoul"], ["Singapore", 1.35, 103.82, "Asia/Singapore"], ["Stockholm", 59.33, 18.07, "Europe/Stockholm"], ["Sydney", -33.87, 151.21, "Australia/Sydney"], ["Tokyo", 35.68, 139.69, "Asia/Tokyo"], ["Toronto", 43.65, -79.38, "America/Toronto"], ["Tromsø", 69.65, 18.96, "Europe/Oslo"], ["Vancouver", 49.28, -123.12, "America/Vancouver"], ["Vienna", 48.21, 16.37, "Europe/Vienna"], ["Warsaw", 52.23, 21.01, "Europe/Warsaw"], ["Zurich", 47.38, 8.54, "Europe/Zurich"]];
