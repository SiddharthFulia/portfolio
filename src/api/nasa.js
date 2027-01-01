import { get } from './request';
import { ENDPOINTS } from './endpoints';

// ── In-memory cache (10 min TTL, stale data kept for 429 fallback) ──
const _cache = new Map();
const CACHE_TTL = 10 * 60 * 1000;

function getCached(key) {
  const entry = _cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL) { _cache.delete(key); return null; }
  return entry.data;
}

// Return stale cache even if expired (for 429 fallback)
function getStaleCached(key) {
  const entry = _cache.get(key);
  return entry ? entry.data : null;
}

// ── Rate limit cooldown ──
// Kept per endpoint: one busy upstream must not lock out the others.
const _rateLimitUntil = new Map();

function getRateLimitWaitSec(endpoint) {
  const remaining = (_rateLimitUntil.get(endpoint) || 0) - Date.now();
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

function setCache(key, data) {
  _cache.set(key, { data, ts: Date.now() });
  if (_cache.size > 200) _cache.delete(_cache.keys().next().value);
}

/**
 * In-flight request deduplication — prevents duplicate API calls
 * when React strict mode double-renders or navigation triggers re-fetches.
 */
const _inflight = new Map();

/**
 * Cached GET wrapper with request deduplication.
 * Returns { data, error, fromCache }
 */
async function cachedGet(endpoint, params = {}, options = {}) {
  const cacheKey = endpoint + JSON.stringify(params);

  if (!options.skipCache) {
    const cached = getCached(cacheKey);
    if (cached) return { data: cached, error: null, fromCache: true };
  }

  // Deduplicate: if this exact request is already in flight, wait for it
  // (but not for skipCache requests — those are intentionally random/fresh)
  if (!options.skipCache && _inflight.has(cacheKey)) {
    const shared = await _inflight.get(cacheKey);
    // The caller we joined may have aborted (unmount, new search). Ours didn't,
    // so run the request again instead of reporting an empty result.
    if (shared.aborted && !options.signal?.aborted) return cachedGet(endpoint, params, options);
    return shared;
  }

  // If rate limited, return stale cache or wait message
  const wait = getRateLimitWaitSec(endpoint);
  if (wait) {
    const stale = getStaleCached(cacheKey);
    if (stale) return { data: stale, error: null, fromCache: true };
    return { data: null, error: `Rate limited — try again in ${wait}s` };
  }

  const promise = (async () => {
    try {
      const data = await (options.request || get)(endpoint, params, options);
      setCache(cacheKey, data);
      return { data, error: null };
    } catch (err) {
      if (err.name === 'AbortError') return { data: null, error: null, aborted: true };

      // On 429: set cooldown, try returning stale cached data
      if (err.status === 429 || err.message?.includes('429')) {
        _rateLimitUntil.set(endpoint, Date.now() + 30_000); // 30s cooldown
        const stale = getStaleCached(cacheKey);
        if (stale) return { data: stale, error: null, fromCache: true };
        return { data: null, error: 'Rate limited — try again in 30s' };
      }

      return { data: null, error: err.message };
    } finally {
      if (_inflight.get(cacheKey) === promise) _inflight.delete(cacheKey);
    }
  })();

  _inflight.set(cacheKey, promise);
  return promise;
}

// ── APOD ──
export function fetchAPOD(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.APOD, params, options);
}

// ── Asteroids (NeoWs) ──
export function fetchAsteroids(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.NEOWS, params, options);
}

// ── DONKI (Space Weather) ──
// Two satellites watch the Sun and NOAA lists a flare once for each: keep the
// stronger reading, with the place on the Sun if either of them knew it.
const flux = (c = '') => 10 ** 'ABCMX'.indexOf(c[0]) * (parseFloat(c.slice(1)) || 1);
const onDisc = (f) => /^[NS]\d/.test(f.sourceLocation || '');
const oncePerFlare = (list) => {
  const seen = new Map();
  list.forEach((f) => {
    const same = seen.get(f.beginTime);
    if (!same) { seen.set(f.beginTime, f); return; }
    const [strong, weak] = flux(f.classType) > flux(same.classType) ? [f, same] : [same, f];
    const placed = [strong, weak].find(onDisc) || [strong, weak].find((x) => x.sourceLocation) || strong;
    seen.set(f.beginTime, { ...strong, sourceLocation: placed.sourceLocation, activeRegionNum: placed.activeRegionNum });
  });
  return [...seen.values()];
};

export function fetchFlares(params = {}, options = {}) {
  const request = async (...args) => {
    const list = await get(...args);
    return Array.isArray(list) ? oncePerFlare(list) : list;
  };
  return cachedGet(ENDPOINTS.DONKI_FLR, params, { ...options, request });
}

export function fetchStorms(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.DONKI_GST, params, options);
}

export function fetchCMEs(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.DONKI_CME, params, options);
}

// ── EPIC ──
export function fetchEPIC(options = {}) {
  return cachedGet(ENDPOINTS.EPIC, {}, options);
}

export function fetchEPICByDate(date, options = {}) {
  return cachedGet(`${ENDPOINTS.EPIC_DATE}/${date}`, {}, options);
}

export function fetchEPICDates(options = {}) {
  return cachedGet(ENDPOINTS.EPIC_ALL, {}, options);
}

// ── Earth Events (EONET) ──
// EONET is keyless and open to browsers, but refuses connections from our
// server, so ask it directly and keep the proxy as the fallback.
async function requestEonet(endpoint, params, options) {
  try {
    const res = await fetch(`https://eonet.gsfc.nasa.gov/api/v3/events?${new URLSearchParams(params)}`, { signal: options.signal });
    if (res.ok) return await res.json();
  } catch (err) {
    if (options.signal?.aborted) throw err;
  }
  return get(endpoint, params, options);
}

export function fetchEarthEvents(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.EONET, params, { ...options, request: requestEonet });
}

// ── Mars rover photos ──
// NASA's own raw-image feeds. Only the navigation cameras: the rest is mostly
// Sun, sky and calibration frames.
const MARS_PAGE = 100;
const MARS_FEEDS = {
  curiosity: {
    url: (page) => `https://mars.nasa.gov/api/v1/raw_image_items/?${new URLSearchParams({
      order: 'sol desc,date_taken desc', per_page: MARS_PAGE, page,
      condition_1: 'msl:mission', search: 'NAV_LEFT_B|NAV_RIGHT_B', extended: 'thumbnail::sample_type::noteq',
    })}`,
    read: (d) => ({
      total: d.total,
      photos: d.items.map((p) => {
        const src = (p.https_url || p.url).replace(/^http:/, 'https:');
        return { id: p.id, sol: p.sol, date: p.date_taken, title: p.title, credit: p.image_credit || 'NASA/JPL-Caltech', thumb: src, large: src };
      }),
    }),
  },
  perseverance: {
    url: (page) => `https://mars.nasa.gov/rss/api/?${new URLSearchParams({
      feed: 'raw_images', category: 'mars2020', feedtype: 'json', ver: '1.2', num: MARS_PAGE, page,
      // One camera: asking for both takes NASA 12 s instead of 2 s.
      order: 'sol desc', search: 'NAVCAM_LEFT', extended: 'sample_type::full',
    })}`,
    read: (d) => ({
      total: d.total_results,
      photos: d.images.map((p) => ({
        id: p.imageid, sol: p.sol, date: `${p.date_taken_utc}Z`, title: p.title, credit: p.credit || 'NASA/JPL-Caltech',
        thumb: p.image_files.small, large: p.image_files.large,
      })),
    }),
  },
};

// The rovers shoot bursts of the same view: keep one photo per minute.
const onePerMinute = (photos) => {
  let kept = null;
  return photos.filter((p) => {
    const t = Date.parse(p.date);
    if (kept !== null && Math.abs(kept - t) < 60_000) return false;
    kept = t;
    return true;
  });
};

// The feeds allow browsers, so nothing goes through our server.
export function fetchMarsPhotos(rover, page = 0, options = {}) {
  const feed = MARS_FEEDS[rover];
  const request = async (url, _params, { signal }) => {
    const res = await fetch(url, { signal });
    if (!res.ok) throw Object.assign(new Error(`Request failed: ${res.status}`), { status: res.status });
    const { total, photos } = feed.read(await res.json());
    return { total, photos: onePerMinute(photos) };
  };
  return cachedGet(feed.url(page), {}, { ...options, request });
}

// ── Media Search ──
export function fetchMediaSearch(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.IMAGES, params, { ...options, skipCache: true });
}

// File list of one media item (videos aren't in the search result).
export async function fetchMediaAsset(id, options = {}) {
  const { data, error } = await cachedGet('/api/proxy/asset', { id }, options);
  const files = (data?.collection?.items || []).map((i) => i.href.replace(/^http:/, 'https:'));
  return { data: files, error };
}

// ── Fireballs ──
export function fetchFireballs(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.FIREBALL, params, options);
}

// ── ISS Position (no cache) ──
export async function fetchISS(options = {}) {
  try {
    const data = await get(ENDPOINTS.ISS, {}, { timeout: 5000, once: true, ...options });
    return { data, error: null };
  } catch (err) {
    return { data: null, error: err.message };
  }
}

// ── People in Space ──
export function fetchAstros(options = {}) {
  return cachedGet(ENDPOINTS.ASTROS, {}, options);
}

// ── Satellite TLE ──
export function fetchTLE(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.TLE, params, options);
}

// ── TechTransfer ──
export function fetchTechTransfer(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.TECHTRANSFER, params, options);
}

// ── Earth Imagery (a JPEG, not JSON) ──
// Landsat only passes every few days, so the BE answers with the closest clear
// pass and names its real date in X-Capture-Date.
export async function fetchEarthImagery(params = {}, options = {}) {
  const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001';
  try {
    const url = new URL(ENDPOINTS.EARTH_IMAGERY, BE_URL);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url, { signal: options.signal });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      return { data: null, error: body?.message || `Request failed: ${res.status}` };
    }
    return {
      data: { url: URL.createObjectURL(await res.blob()), date: res.headers.get('X-Capture-Date') },
      error: null,
    };
  } catch (err) {
    return { data: null, error: err.message };
  }
}

// ── Pokemon ──
export function fetchPokemonList(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.POKEMON_LIST, params, options);
}
export function fetchPokemonDetail(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.POKEMON_DETAIL, params, options);
}

// ── Artworks ──

// ── Weather ──

// ── Sunrise/Sunset ──

// ── Rick and Morty ──
export function fetchRickMorty(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.RICKMORTY, params, options);
}

// ── Dogs ──
export function fetchRandomDog(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.RANDOM_DOG, params, { ...options, skipCache: true });
}
export function fetchDogBreeds(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.DOG_BREEDS, params, options);
}
export function fetchDogBreed(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.DOG_BREED, params, { ...options, skipCache: true });
}

// ── Quotes ──
export function fetchQuotes(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.QUOTES, params, { ...options, skipCache: true });
}

// ── Countries ──
export function fetchCountries(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.COUNTRIES, params, options);
}

// ── Memes ──
export function fetchMemes(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.MEMES, params, options);
}

// ── Launches ──
export function fetchLaunches(params = {}, options = {}) {
  return cachedGet(ENDPOINTS.LAUNCHES, params, options);
}

// ── Foodish ──

// ── Magic: The Gathering ──
export function fetchMTG(params = {}, options = {}) {
  // Random draws must differ every time, so they never share or cache.
  return cachedGet(ENDPOINTS.MTG, params, params.random ? { ...options, skipCache: true } : options);
}

// ── Helpers ──
export function formatNumber(n) {
  if (n === null || n === undefined) return '—';
  return Number(n).toLocaleString('en-US');
}

export function formatDistance(km) {
  const n = parseFloat(km);
  if (isNaN(n)) return '—';
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M km`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K km`;
  return `${n.toFixed(0)} km`;
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
