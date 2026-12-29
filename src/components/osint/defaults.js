// The question each lookup opens with when a link names none: /osint?tool=ipwho.
//
// Keys are the names the backend answers to (services/osint/index.js), values
// use the keys of its paramSchema. scripts/check-workbench.mjs compares the
// names with data/osintTools.js.

export const TOOL_DEFAULTS = {
  // Network
  ipwho:         { ip: '8.8.8.8' },
  'ipapi-lite':  { ip: '1.1.1.1' },
  ipify:         {},
  bgpview:       { asn: '15169' },      // Google
  peeringdb:     { asn: '15169' },
  rdap:          { domain: 'github.com' },
  dnslytics:     { ip: '8.8.8.8' },
  mxrecords:     { domain: 'github.com' },
  phone:         { num: '+14155552671' }, // classic US example
  // Identity / name
  genderize:     { name: 'Sarah' },
  agify:         { name: 'Sarah' },
  nationalize:   { name: 'Sarah' },
  // Finance
  binlist:       { bin: '45717360' },  // Visa
  coingecko:     { coinId: 'bitcoin' },
  exchangerate:  { base: 'USD', target: 'EUR' },
  fdic:          { name: 'JPMorgan', limit: '5' },
  // Knowledge
  wikipedia:     { query: 'Ada Lovelace' },
  wikidata:      { query: 'Ada Lovelace' },
  openlibrary:   { isbn: '9780140328721' }, // Fantastic Mr Fox
  urban:         { term: 'yeet' },
  // Science / environment
  'nasa-neo':    { date: new Date().toISOString().slice(0, 10) },
  waqi:          { city: 'New York' },
  // Fun / demo
  randomuser:    {},
  picsum:        { limit: '6' },
  joke:          {},
  // GitHub
  'github-user': { user: 'torvalds' },
  'github-repo': { owner: 'torvalds', repo: 'linux' },
  // Location / weather
  nominatim:     { query: 'Times Square' },
  'open-meteo':  { lat: '40.7', lng: '-74.0' },
  // Threat intel
  urlscan:       { query: 'domain:wikipedia.org' },
  otx:           { indicator: 'github.com' },
}
