// What the page needs to know about each lookup beyond its line in
// data/osintTools.js (that file is in the first download of every page, this
// one only here): the fields of its form, who answers, and who else could.
//
//   fields  key and `path` are the backend's (services/osint/<id>.js), the
//           wording is ours. check(value) false shows `wrong` instead of asking.
//           ours: true stays in the browser (the amount of money to convert)
//           unseen: true comes with the address, the report has the control for it
//   by      the source, shown under every answer
//   limit   what the source allows, when it is known
//   or      lookups that answer nearly the same when this source does not
import {
  ArrowLeftRight, Barcode, Bitcoin, BookOpen, Cake, CalendarClock, CircleUserRound, CloudSun, Compass, Contact, CreditCard, Fingerprint,
  Flag, FolderGit2, Images, Landmark, Laugh, Mails, MapPin, MapPinned, MessageCircle, Network, Orbit, Phone, Route, ScanSearch, Shapes,
  ShieldAlert, VenusAndMars, Waypoints, Wind, Wrench,
} from 'lucide-react'
import { OSINT_CATEGORIES, OSINT_TOOLS } from '../../data/osintTools'
import { hostOf, isIp, isIp4, isIsbn, registered } from './clue'

const text = (key, label, more) => ({ key, label, path: true, required: true, ...more })
const extra = (key, label, more) => ({ key, label, ...more })

const ip = text('ip', 'IP address', { placeholder: '1.1.1.1', check: isIp, wrong: 'That is not an IP address. They look like 1.1.1.1 or 2606:4700::1111.' })
const asn = text('asn', 'Network number', { placeholder: '15169', hint: 'Also with AS in front', clean: (v) => v.replace(/^as\s*/i, ''), check: (v) => /^\d{1,10}$/.test(v), wrong: 'A network number has digits only, like 15169.' })
const site = (v) => v.replace(/^https?:\/\//i, '').replace(/[/?#].*$/, '')
const domain = text('domain', 'Domain', { placeholder: 'example.com', clean: (v) => hostOf(site(v)) || site(v), check: (v) => !!hostOf(v), wrong: 'That is not a domain. They look like example.com.' })
const name = text('name', 'First name', { placeholder: 'Sarah', hint: 'One first name, without the family name', check: (v) => !/[\d@/]/.test(v), wrong: 'A first name has letters only.' })
const decimal = (max) => (v) => v.trim() !== '' && Math.abs(+v) <= max

const STATES = 'Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,District Of Columbia,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Puerto Rico,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming'.split(',')

const INFO = {
  ipwho: { icon: MapPin, by: ['ipwho.is', 'https://ipwho.is'], fields: [ip], or: ['ipapi-lite', 'dnslytics'] },
  'ipapi-lite': { icon: MapPinned, head: 'IP location, *second opinion*', by: ['ipapi.co', 'https://ipapi.co'], limit: ['ipapi.co answers this site 1,000 times a day.', 'When they are used up, it answers again tomorrow.'], fields: [ip], or: ['ipwho', 'dnslytics'] },
  ipify: { icon: Fingerprint, by: ['ipify.org', 'https://www.ipify.org'], fields: [] },
  bgpview: { icon: Network, by: ['RIPEstat', 'https://stat.ripe.net'], fields: [asn], or: ['peeringdb'] },
  peeringdb: { icon: Waypoints, by: ['PeeringDB', 'https://www.peeringdb.com'], fields: [asn], or: ['bgpview'] },
  otx: {
    icon: ShieldAlert, by: ['AlienVault OTX', 'https://otx.alienvault.com'], or: ['urlscan'],
    fields: [
      text('indicator', 'Address, domain, link or file hash', { placeholder: 'example.com', wide: true }),
      extra('type', 'Read it as', { options: [['', 'Find out'], ['IPv4', 'IPv4 address'], ['IPv6', 'IPv6 address'], ['domain', 'Domain'], ['hostname', 'Host name'], ['url', 'Link'], ['file', 'File hash'], ['cve', 'CVE']] }),
    ],
  },
  rdap: { icon: CalendarClock, by: ['rdap.org', 'https://about.rdap.org'], fields: [{ ...domain, clean: (v) => { const host = hostOf(site(v)); return host ? registered(host) : site(v) } }] },
  dnslytics: { icon: Route, by: ['DNSlytics', 'https://dnslytics.com'], fields: [{ ...ip, placeholder: '8.8.8.8', check: isIp4, wrong: 'This source knows IPv4 addresses only, like 8.8.8.8.' }], or: ['ipwho'] },
  mxrecords: { icon: Mails, by: ['Cloudflare DNS', 'https://developers.cloudflare.com/1.1.1.1/'], fields: [domain], or: ['rdap'] },
  urlscan: {
    icon: ScanSearch, by: ['urlscan.io', 'https://urlscan.io'], or: ['otx'],
    fields: [text('query', 'Domain or search', { placeholder: 'domain:example.com', hint: 'A domain, or a search like ip:1.1.1.1', wide: true, clean: (v) => (/[:\s"]/.test(v) ? v : isIp(v) ? `ip:"${v}"` : hostOf(v) ? `domain:${v}` : v) })],
  },
  genderize: { icon: VenusAndMars, by: ['genderize.io', 'https://genderize.io'], names: true, fields: [name], or: ['wikipedia'] },
  agify: { icon: Cake, by: ['agify.io', 'https://agify.io'], names: true, fields: [name], or: ['wikipedia'] },
  nationalize: { icon: Flag, by: ['nationalize.io', 'https://nationalize.io'], names: true, fields: [name], or: ['wikipedia'] },
  binlist: { icon: CreditCard, by: ['HandyAPI', 'https://www.handyapi.com/bin-list'], fields: [text('bin', 'First 6 to 8 digits of the card', { placeholder: '45717360', hint: 'Never type a whole card number. More than eight digits are cut off.', digits: true, clean: (v) => v.replace(/\D/g, '').slice(0, 8), check: (v) => /^\d{6,8}$/.test(v), wrong: 'Six to eight digits are needed.' })] },
  coingecko: { icon: Bitcoin, by: ['CoinGecko', 'https://www.coingecko.com'], limit: ['CoinGecko allows a handful of questions a minute.', 'Wait a minute, then try again.'], fields: [text('coinId', 'Coin', { placeholder: 'bitcoin', hint: 'Its name in lower case, like ethereum', clean: (v) => v.toLowerCase().replace(/\s+/g, '-') })] },
  exchangerate: {
    icon: ArrowLeftRight, by: ['Frankfurter, rates of the European Central Bank', 'https://frankfurter.dev'],
    fields: [
      extra('amount', 'Amount', { ours: true, unseen: true }),
      text('base', 'From', { placeholder: 'USD', clean: (v) => v.toUpperCase(), check: (v) => /^[A-Z]{3}$/.test(v), wrong: 'Three letters, like USD.' }),
      extra('target', 'To', { path: true, placeholder: 'All of them', clean: (v) => v.toUpperCase(), check: (v) => /^[A-Z]{3}$/.test(v), wrong: 'Three letters, like EUR.' }),
    ],
  },
  fdic: { icon: Landmark, by: ['FDIC BankFind', 'https://banks.data.fdic.gov/bankfind-suite/bankfind'], fields: [extra('name', 'Bank', { placeholder: 'Chase' }), extra('state', 'State', { options: [['', 'Any'], ...STATES.map((n) => [n, n])] })] },
  wikipedia: { icon: BookOpen, by: ['Wikipedia', 'https://en.wikipedia.org'], fields: [text('query', 'Topic', { placeholder: 'Ada Lovelace' })], or: ['wikidata'] },
  wikidata: { icon: Shapes, by: ['Wikidata', 'https://www.wikidata.org'], fields: [text('query', 'Search', { placeholder: 'Ada Lovelace', wide: true }), extra('lang', 'Language', { placeholder: 'en' })], or: ['wikipedia'] },
  openlibrary: { icon: Barcode, by: ['Open Library', 'https://openlibrary.org'], fields: [text('isbn', 'ISBN', { placeholder: '9780140328721', hint: 'On the back of the book, above the bars', clean: (v) => v.replace(/[\s-]/g, ''), check: isIsbn, wrong: 'That is not a valid ISBN. One of the digits is wrong or missing.' })] },
  urban: { icon: MessageCircle, by: ['Urban Dictionary', 'https://www.urbandictionary.com'], fields: [text('term', 'Word', { placeholder: 'yeet' })], or: ['wikipedia'] },
  phone: { icon: Phone, by: ['this site, with the libphonenumber rules', 'https://github.com/catamphetamine/libphonenumber-js'], fields: [text('num', 'Phone number', { placeholder: '+1 415 555 2671', hint: 'With the country code in front' })] },
  nominatim: { icon: Compass, by: ['OpenStreetMap', 'https://nominatim.openstreetmap.org'], fields: [text('query', 'Place', { placeholder: 'Times Square' })] },
  'open-meteo': {
    icon: CloudSun, by: ['Open-Meteo', 'https://open-meteo.com'],
    fields: [
      text('lat', 'Latitude', { number: true, placeholder: '48.85', check: decimal(90), wrong: 'Between -90 and 90.' }),
      text('lng', 'Longitude', { number: true, placeholder: '2.35', check: decimal(180), wrong: 'Between -180 and 180.' }),
    ],
  },
  waqi: { icon: Wind, by: ['Open-Meteo and Copernicus', 'https://open-meteo.com/en/docs/air-quality-api'], fields: [text('city', 'City', { placeholder: 'Delhi' })] },
  'nasa-neo': { icon: Orbit, by: ['NASA', 'https://api.nasa.gov'], fields: [text('date', 'Day', { date: true })] },
  'github-user': { icon: CircleUserRound, by: ['GitHub', 'https://github.com'], limit: ['GitHub answers this site 60 times an hour.', 'When they are used up, it answers again within the hour.'], fields: [text('user', 'User name', { placeholder: 'octocat', clean: (v) => v.replace(/^@/, '') })] },
  'github-repo': { icon: FolderGit2, by: ['GitHub', 'https://github.com'], limit: ['GitHub answers this site 60 times an hour.', 'When they are used up, it answers again within the hour.'], fields: [text('owner', 'Owner', { placeholder: 'facebook' }), text('repo', 'Repository', { placeholder: 'react' })] },
  picsum: { icon: Images, by: ['Lorem Picsum', 'https://picsum.photos'], fields: [] },
  randomuser: {
    icon: Contact, by: ['randomuser.me', 'https://randomuser.me'], again: 'Another one',
    fields: [
      extra('results', 'How many', { number: true, placeholder: '1', check: (v) => +v >= 1 && +v <= 20, wrong: 'From 1 to 20.' }),
      extra('nat', 'Country', { options: [['', 'Any'], ...'AU BR CA CH DE DK ES FI FR GB IE IN IR MX NL NO NZ RS TR UA US'.split(' ').map((c) => [c.toLowerCase(), null, c])] }),
      extra('gender', 'Gender', { options: [['', 'Any'], ['female', 'Woman'], ['male', 'Man']] }),
    ],
  },
  joke: { icon: Laugh, by: ['icanhazdadjoke', 'https://icanhazdadjoke.com'], again: 'Another one', fields: [] },
}

// "Domain lookup (WHOIS)" becomes "Domain *lookup*": the last word is the coloured one.
const headline = (title) => title.replace(/\s*\(.*\)$/, '').replace(/(\S+)$/, '*$1*')
const build = (t, cat) => ({ ...t, cat, hue: cat.hue, ...INFO[t.id], head: INFO[t.id]?.head ?? headline(t.title) })

const CAT = Object.fromEntries(OSINT_CATEGORIES.map((c) => [c.slug, c]))
/** The 31 lookups, in the order they stand on the page. */
export const TOOLS = OSINT_TOOLS.map((t) => build(t, CAT[t.cat]))
const BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]))

/** A lookup by its id. Null for a name nobody knows. */
export const toolOf = (id, more = []) => BY_ID[id] ?? more.find((t) => t.id === id) ?? null

/** Lookups the backend has and this page does not know yet: they get a plain form. */
export const NEW = { slug: 'new', label: 'New', short: 'New', hue: 'var(--accent)' }
export const unknownTools = (manifest) => manifest.filter((t) => !BY_ID[t.name]).map((t) => ({
  id: t.name, title: t.name, desc: t.description, head: t.name, cat: NEW, hue: NEW.hue, icon: Wrench,
  fields: (t.paramSchema || []).map((f) => ({ key: f.key, label: f.label, hint: f.helper, placeholder: f.placeholder, path: f.source === 'path', required: f.required, number: f.type === 'number' })),
}))

/** The values as the source wants them. */
export function cleaned(tool, inputs) {
  const out = {}
  for (const f of tool.fields) {
    const v = String(inputs[f.key] ?? '').trim()
    if (v) out[f.key] = f.clean ? f.clean(v) : v
  }
  return out
}

/** { key: message } for every field that cannot be asked like this. */
export function mistakes(tool, inputs) {
  const out = {}
  for (const f of tool.fields) {
    const v = inputs[f.key] ?? ''
    if (!v) { if (f.required) out[f.key] = `${f.label} is missing.` } else if (f.check && !f.check(v)) out[f.key] = f.wrong
  }
  return out
}

/** /osint?tool=rdap&domain=example.com */
export function hrefFor(id, inputs = {}) {
  const q = new URLSearchParams({ tool: id })
  for (const [k, v] of Object.entries(inputs)) if (v !== '' && v != null) q.set(k, v)
  return `/osint?${q}`
}
