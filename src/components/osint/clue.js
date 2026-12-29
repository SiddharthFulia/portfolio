// What did the visitor paste? Reads a line of text and says what it is and which
// lookups can answer it, with the value already in the shape they want.
//
//   readClue('1.1.1.1')          { kind: 'ip', label: 'IP address', value: '1.1.1.1', fits: [...], run: [...] }
//   readClue('hxxps://a[.]com')  links that were made harmless are read too
//   findTools('whois')           lookups by name, for the same field
//
//   fits   [{ id, inputs }]  everything that can answer, best first
//   run    ids that are asked together for the full report
//   q      what goes into the address bar when that is not the value
//   note   what was done with the text, or why nothing here can answer it
//   shelf  the part of the directory that has a source for it instead
//
// Card numbers are cut to the first eight digits and mail addresses to their
// domain here, before anything reaches the address bar or a server.
import { OSINT_TOOLS } from '../../data/osintTools.js'

const COUNTRY_ENDS = new Set('ac ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bm bn bo br bs bt bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg er es et eu fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st su sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug uk us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw'.split(' '))
const OTHER_ENDS = new Set('com org net edu gov mil int info biz name pro aero coop museum mobi tel travel jobs cat asia arpa app dev page xyz online site website store shop blog cloud tech space live news media digital agency studio design art world today life team group company solutions services systems network software email social chat games game play fun club vip top win bid loan link click help support guide wiki academy school university education science health care hospital bank finance money capital fund insurance legal law house homes estate rent hotel flights tours cafe restaurant bar pizza beer coffee food kitchen fitness yoga run bike auto cars taxi energy solar green eco earth farm garden pet dog photo photography photos pictures gallery video film movie music audio radio show theater tickets events party gift fashion clothing shoes jewelry beauty kids toys baby family dating sexy adult black blue red pink one now zone city berlin london paris nyc tokyo amsterdam wien hamburg koeln swiss scot wales google youtube amazon apple microsoft zip mov ink lol icu cyou rest quest monster hair skin makeup buzz best cool rocks ninja expert host hosting press report review reviews tools works build codes computer technology ventures partners consulting marketing market markets trade trading exchange cash credit tax pay foundation ngo ong church faith community center international global'.split(' '))
const MONEY = new Set('AUD BGN BRL CAD CHF CNY CZK DKK EUR GBP HKD HUF IDR ILS INR ISK JPY KRW MXN MYR NOK NZD PHP PLN RON SEK SGD THB TRY USD ZAR'.split(' '))
// Tickers that are also words or names only count in capitals.
const COINS = { bitcoin: 'bitcoin', btc: 'bitcoin', ethereum: 'ethereum', eth: 'ethereum', solana: 'solana', ripple: 'ripple', xrp: 'ripple', cardano: 'cardano', ADA: 'cardano', dogecoin: 'dogecoin', doge: 'dogecoin', polkadot: 'polkadot', DOT: 'polkadot', litecoin: 'litecoin', ltc: 'litecoin', bnb: 'binancecoin', tether: 'tether', usdt: 'tether', usdc: 'usd-coin', chainlink: 'chainlink', LINK: 'chainlink', avax: 'avalanche-2', SOL: 'solana', tron: 'tron', trx: 'tron', monero: 'monero', xmr: 'monero', xlm: 'stellar', uniswap: 'uniswap', ATOM: 'cosmos' }

const only = (s) => s.replace(/\D/g, '')
const fit = (id, inputs) => ({ id, inputs })

/* ── Checks, also used by the forms of the single lookups ── */
const quad = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/
export const isIp4 = (s) => quad.test(s)
export function isIp6(s) {
  if (!/^[\da-f:.]+$/i.test(s) || s.split(':').length < 3) return false
  try { return !!new URL(`http://[${s}]/`) } catch { return false }
}
export const isIp = (s) => isIp4(s) || isIp6(s)

/** The host as the net spells it (münchen.de becomes xn--…), or null. */
export function hostOf(s) {
  let host
  try { host = new URL(`http://${s}`).hostname } catch { return null }
  if (!/^(?=.{4,253}$)([a-z\d_]([a-z\d_-]{0,61}[a-z\d])?\.)+[a-z][a-z\d-]{0,61}[a-z\d]$/.test(host)) return null
  const end = host.slice(host.lastIndexOf('.') + 1)
  return COUNTRY_ENDS.has(end) || OTHER_ENDS.has(end) || end.startsWith('xn--') ? host : null
}
/** The part somebody registered: mail.shop.co.uk becomes shop.co.uk. */
export function registered(host) {
  const parts = host.split('.')
  const two = parts.length > 2 && parts.at(-1).length === 2 && /^(com?|net|org|gov|edu|ac|or|ne|go|gob|nic|mil)$/.test(parts.at(-2))
  return parts.slice(two ? -3 : -2).join('.')
}

const privateIp = (ip) => (isIp4(ip)
  ? /^(0|10|127|192\.168|169\.254|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])|192\.0\.2|198\.51\.100|203\.0\.113|198\.1[89]|22[4-9]|2[34]\d|25[0-5])\./.test(ip)
  : /^(::1?$|f[cde]|2001:db8)/i.test(ip))

export function isIsbn(s) {
  const d = s.replace(/[\s-]/g, '').toUpperCase()
  if (/^97[89]\d{10}$/.test(d)) return [...d].reduce((n, c, i) => n + +c * (i % 2 ? 3 : 1), 0) % 10 === 0
  if (/^\d{9}[\dX]$/.test(d)) return [...d].reduce((n, c, i) => n + (c === 'X' ? 10 : +c) * (10 - i), 0) % 11 === 0
  return false
}
const luhn = (d) => [...d].reverse().reduce((n, c, i) => { const v = +c * (i % 2 ? 2 : 1); return n + (v > 9 ? v - 9 : v) }, 0) % 10 === 0

const iso = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d && y >= 1900 && y <= 2200 ? t.toISOString().slice(0, 10) : null
}
const localDay = (shift = 0) => { const t = new Date(); return iso(t.getFullYear(), t.getMonth() + 1, t.getDate()) && new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate() + shift)).toISOString().slice(0, 10) }
export function readDate(s) {
  const word = { today: 0, tonight: 0, tomorrow: 1, yesterday: -1 }[s.toLowerCase()]
  if (word !== undefined) return localDay(word)
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s)
  if (m) return iso(+m[1], +m[2], +m[3])
  m = /^(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})$/.exec(s)
  if (m) return iso(+m[3], +m[2], +m[1])
  const month = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?'
  const at = (name) => 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(name.toLowerCase().slice(0, 3)) / 3 + 1
  m = new RegExp(`^(\\d{1,2})(?:st|nd|rd|th|\\.)?\\s+${month},?\\s+(\\d{4})$`, 'i').exec(s)
  if (m) return iso(+m[3], at(m[2]), +m[1])
  m = new RegExp(`^${month}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})$`, 'i').exec(s)
  return m ? iso(+m[3], at(m[1]), +m[2]) : null
}

export function readPlace(s) {
  const m = /^\(?([+-]?\d{1,2}(?:\.\d+)?)\s*°?\s*([NS])?\s*[,;\s]\s*([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([EW])?\)?$/i.exec(s)
  if (!m || !(m[2] || m[4] || /\.\d/.test(m[1]) || /\.\d/.test(m[3]))) return null
  const lat = +m[1] * (/s/i.test(m[2] || '') ? -1 : 1)
  const lng = +m[3] * (/w/i.test(m[4] || '') ? -1 : 1)
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat: String(+lat.toFixed(5)), lng: String(+lng.toFixed(5)) } : null
}

/* ── Kinds ── */
const nothing = (kind, label, value, note, shelf) => ({ kind, label, value, note, shelf, fits: [], run: [] })

function asIp(ip, note) {
  const six = !isIp4(ip)
  if (privateIp(ip)) return nothing('ip', 'Private address', ip, 'It only exists inside a home, office or test network. No lookup can place it.')
  const fits = [
    fit('ipwho', { ip }), fit('otx', { indicator: ip }), ...(six ? [] : [fit('dnslytics', { ip })]),
    fit('urlscan', { query: `ip:"${ip}"` }), fit('ipapi-lite', { ip }),
  ]
  return { kind: 'ip', label: six ? 'IPv6 address' : 'IP address', value: ip, note, fits, run: ['ipwho', 'dnslytics', 'otx', 'urlscan'] }
}

function asHost(host, note, url) {
  const base = registered(host)
  return {
    kind: url ? 'link' : 'domain', label: url ? 'Link' : host === base || host === `www.${base}` ? 'Domain' : 'Host name', value: host, note, ...(url && { q: url }),
    fits: [fit('rdap', { domain: base }), fit('mxrecords', { domain: base }), fit('otx', { indicator: url || host }), fit('urlscan', { query: `domain:${host}` })],
    run: ['rdap', 'mxrecords', 'otx', 'urlscan'],
  }
}

const HASHES = { 32: 'MD5', 40: 'SHA-1', 64: 'SHA-256' }
function asHash(s) {
  const value = s.toLowerCase()
  const fits = [fit('otx', { indicator: value, type: 'file' })]
  if (value.length === 64) fits.push(fit('urlscan', { query: `hash:${value}` }))
  return { kind: 'hash', label: `File hash (${HASHES[value.length]})`, value, fits, run: fits.map((f) => f.id) }
}

function asRepo(owner, repo, note) {
  const value = `${owner}/${repo}`
  return { kind: 'repo', label: 'GitHub repository', value, note, fits: [fit('github-repo', { owner, repo }), fit('github-user', { user: owner })], run: ['github-repo', 'github-user'] }
}
const asUser = (user, note) => ({ kind: 'user', label: 'User name', value: `@${user}`, note, fits: [fit('github-user', { user })], run: ['github-user'] })

function asMoney(base, target, amount) {
  const inputs = { base, ...(target && { target }), ...(amount && { amount }) }
  return { kind: 'money', label: target ? 'Two currencies' : 'Currency', value: [amount, base, target && `to ${target}`].filter(Boolean).join(' '), fits: [fit('exchangerate', inputs)], run: ['exchangerate'] }
}

function asCard(digits, note) {
  const bin = digits.slice(0, 8)
  return { kind: 'card', label: digits.length > 8 ? 'Card number' : 'Start of a card number', value: bin, note, fits: [fit('binlist', { bin })], run: ['binlist'] }
}

const cityName = (s) => s.split(',')[0].trim()

function asWords(text) {
  const words = text.split(/\s+/)
  const one = words.length === 1
  const plain = /^[\p{L}\p{M}'’. -]+$/u.test(text)
  const coin = COINS[text] || COINS[text.toLowerCase()]
  const address = /\d/.test(text) && !one && (/,/.test(text) || /\b(street|st|road|rd|avenue|ave|lane|ln|drive|dr|boulevard|blvd|square|sq|platz|stra(ss|ß)e|str|weg|allee|rue|via|viale|piazza|plaza|calle|nagar|marg|court|way)\b/i.test(text))
  const postcode = /^[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}$/i.test(text)
  if (address || postcode) return { kind: 'place', label: postcode ? 'Postcode' : 'Postal address', value: text, fits: [fit('nominatim', { query: text })], run: ['nominatim'] }

  const wiki = [fit('wikipedia', { query: text }), fit('wikidata', { query: text })]
  if (coin) return { kind: 'coin', label: 'Cryptocurrency', value: text, fits: [fit('coingecko', { coinId: coin }), ...wiki], run: ['coingecko', 'wikipedia'] }
  if (words.length > 9 || text.length > 90) return nothing('text', 'A longer text', text, 'Paste one thing at a time: an address, a domain, a number or a name.')

  const fits = [...wiki, fit('nominatim', { query: text })]
  if (!one && /\b(bank|trust|savings|credit union|bancorp)\b/i.test(text)) fits.unshift(fit('fdic', { name: text }))
  if (one && /^[a-z\d][a-z\d-]{1,38}$/i.test(text)) fits.push(fit('github-user', { user: text }))
  if (words.length < 5) fits.push(fit('urban', { term: text }))
  if (plain && words.length < 4) fits.push(fit('waqi', { city: cityName(text) }))
  if (plain && one) for (const id of ['genderize', 'agify', 'nationalize']) fits.push(fit(id, { name: text }))
  if (plain && !fits.some((f) => f.id === 'fdic')) fits.push(fit('fdic', { name: text }))
  return { kind: 'text', label: one ? 'Word or name' : 'Words', value: text, fits, run: fits.slice(0, 3).map((f) => f.id) }
}

/* ── From text to clue ── */
const refang = (s) => s
  .replace(/^h(xx|tt)p(s?)(:\/\/|\[:\/\/\]|\[:\]\/\/)/i, 'http$2://')
  .replace(/\s?[[({](\.|dot)[\])}]\s?/gi, '.')
  .replace(/\s?[[({](@|at)[\])}]\s?/gi, '@')

// Anything typed twice is read once.
let last = { raw: null, clue: null }
export function readClue(raw) {
  if (last.raw !== raw) last = { raw, clue: read(raw) }
  return last.clue
}

function read(raw) {
  const written = String(raw ?? '').normalize('NFKC').replace(/[\u200b-\u200f\u2060\ufeff]/g, '').replace(/\s+/g, ' ').trim()
  const text = refang(written.replace(/^["'“”‘’<([]+(?=\S)(.*?)["'“”‘’>]*$/, (all, inner) => (/^[([]/.test(all) ? all : inner)).replace(/[,;]$/, '').replace(/^(\S+\.[a-z]{2,})\.$/i, '$1'))
  if (text.length < 2) return null
  const note = text === written ? undefined : /\[|\(|hxx/i.test(written) ? 'The link was written so that nobody can click it. It is read the normal way.' : undefined
  const solid = !/\s/.test(text)
  const digits = only(text)

  if (/^cve-\d{4}-\d{4,}$/i.test(text)) {
    const id = text.toUpperCase()
    return { kind: 'cve', label: 'Security hole (CVE)', value: id, fits: [fit('otx', { indicator: id, type: 'cve' }), fit('wikipedia', { query: id })], run: ['otx', 'wikipedia'] }
  }

  // Addresses on the net
  const bare = text.replace(/^\[|\]$/g, '')
  if (isIp(bare)) return asIp(bare.toLowerCase())
  const [, ipPart, tail] = /^(\d+\.\d+\.\d+\.\d+)([:/].*)$/.exec(text) || []
  if (ipPart && isIp4(ipPart)) return asIp(ipPart, tail[0] === ':' ? 'Without the port number.' : 'The first address of that range.')
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(text)) return nothing('ip', 'Not quite an IP address', text, 'Each of the four numbers goes from 0 to 255.')
  if (/^([\da-f]{2}[:-]){5}[\da-f]{2}$/i.test(text)) return nothing('mac', 'Hardware address (MAC)', text, 'Nothing here looks up the maker of a device. The directory lists sources that do.', 'IP & MAC Address')
  if (/^as\s?\d{1,10}$/i.test(text)) {
    const asn = digits
    return { kind: 'asn', label: 'Network number', value: `AS${asn}`, fits: [fit('bgpview', { asn }), fit('peeringdb', { asn })], run: ['bgpview', 'peeringdb'] }
  }

  if (solid && /^[^@\s/]+@[^@\s/]+$/.test(text)) {
    const host = hostOf(text.split('@')[1])
    if (host) {
      const clue = asHost(host)
      return { ...clue, kind: 'mail', label: 'Mail address', note: `Only the part after the @ is looked up. The person stays out of it.`, run: ['mxrecords', 'rdap', 'otx'] }
    }
  }

  if (solid && (/^(https?|ftp):\/\//i.test(text) || /^[^/\s]+\.[^/\s]+[/:?#]/.test(text))) {
    let url = null
    try { url = new URL(/^[a-z]+:\/\//i.test(text) ? text : `http://${text}`) } catch { /* no link after all */ }
    const host = url && (isIp4(url.hostname) ? url.hostname : hostOf(url.hostname))
    if (host) {
      const path = url.pathname.split('/').filter(Boolean)
      const map = /(^|\.)google\.|openstreetmap/.test(host) && /[@=/](-?\d+\.\d+)[,/](-?\d+\.\d+)/.exec(url.href)
      if (map) return { ...read(`${map[1]}, ${map[2]}`), note: 'Taken out of the map link.' }
      if (/^(www\.)?github\.com$/.test(host) && path[0]) return path[1] ? asRepo(path[0], path[1].replace(/\.git$/, ''), 'Taken out of the GitHub link.') : asUser(path[0], 'Taken out of the GitHub link.')
      if (/\.wikipedia\.org$/.test(host) && path[0] === 'wiki' && path[1]) {
        const query = decodeURIComponent(path[1]).replace(/_/g, ' ')
        return { kind: 'text', label: 'Wikipedia article', value: query, fits: [fit('wikipedia', { query }), fit('wikidata', { query })], run: ['wikipedia', 'wikidata'] }
      }
      if (isIp4(host)) return asIp(host, 'Taken out of the link.')
      return asHost(host, note || (path.length || url.search ? `Looked up by its site, ${registered(host)}.` : undefined), /^https?:/i.test(text) ? url.href : `http://${text}`)
    }
  }

  // Numbers
  const place = readPlace(text)
  if (place) return { kind: 'coords', label: 'Coordinates', value: `${place.lat}, ${place.lng}`, fits: [fit('open-meteo', place), fit('nominatim', { query: `${place.lat}, ${place.lng}` })], run: ['nominatim', 'open-meteo'] }
  const date = readDate(text)
  if (!date && /^\d{4}-\d{1,2}-\d{1,2}$/.test(text)) return nothing('date', 'Not a real date', text, 'Dates are read as year, month, day: 2026-12-29.')
  if (date) return { kind: 'date', label: 'Date', value: date, fits: [fit('nasa-neo', { date })], run: ['nasa-neo'] }

  if (solid && /^[\da-f]+$/i.test(text) && HASHES[text.length]) return asHash(text)
  if (/^(0x[\da-fA-F]{40}|bc1[a-z\d]{25,60}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(text)) return nothing('wallet', 'Crypto wallet', text, 'Nothing here follows the money of a wallet. The directory lists sources that do.', 'Blockchain & Cryptocurrency')

  if (/^(\+|00)[\d\s().\-/]{6,24}$/.test(text)) {
    const num = `+${text.startsWith('00') ? digits.slice(2) : digits}`
    if (num.length >= 8 && num.length <= 16) return { kind: 'phone', label: 'Phone number', value: num, fits: [fit('phone', { num })], run: ['phone'] }
  }
  // Ten digits can be a book or a phone: 415-555-2671 and 4155552671 read as a phone.
  if (/^[\dxX\s-]+$/.test(text) && isIsbn(text) && !/^\d{3}[\s-]\d{3}[\s-]\d{4}$|^[2-9]\d{9}$/.test(text)) {
    const isbn = text.replace(/[\s-]/g, '').toUpperCase()
    return { kind: 'isbn', label: 'Book number (ISBN)', value: isbn, fits: [fit('openlibrary', { isbn })], run: ['openlibrary'] }
  }
  if (/^[\d\s().\-/]+$/.test(text) && digits.length >= 13 && digits.length <= 19 && luhn(digits)) return asCard(digits, 'Only the first eight digits are kept and sent. The rest never leaves this page.')
  if (/^\(?\d{2,5}\)?[\s.\-/][\d\s.\-/]{4,}$/.test(text) && digits.length >= 8 && digits.length <= 12) return { kind: 'phone', label: 'Phone number', value: text, note: 'Put the country code in front, like +1 or +44, or nobody knows which country it is from.', fits: [fit('phone', { num: text })], run: ['phone'] }
  if (/^\d+$/.test(text)) {
    if (digits.length <= 5) return { kind: 'number', label: 'Number', value: digits, note: `Read as the network number AS${digits}${digits.length > 3 ? ', or as a postcode' : ''}.`, fits: [fit('bgpview', { asn: digits }), fit('peeringdb', { asn: digits }), ...(digits.length > 3 ? [fit('nominatim', { query: digits })] : [])], run: ['bgpview', 'peeringdb'] }
    if (digits.length <= 8) return asCard(digits)
    if (digits.length === 10) return { kind: 'phone', label: 'Phone number', value: digits, note: 'Put the country code in front, like +1 or +91.', fits: [fit('phone', { num: digits }), ...(isIsbn(digits) ? [fit('openlibrary', { isbn: digits })] : [])], run: ['phone'] }
    return nothing('number', 'A long number', digits, 'It is no valid card, book or phone number. Phone numbers need a + and the country code.')
  }

  // Money
  const pair = /^(\d+(?:[.,]\d+)?)?\s*([a-z]{3})\s*(?:to|in|into|->|→|\/|=|,| )\s*([a-z]{3})$/i.exec(text)
  if (pair) {
    const [from, to] = [pair[2].toUpperCase(), pair[3].toUpperCase()]
    if (MONEY.has(from) && MONEY.has(to) && from !== to) return asMoney(from, to, pair[1]?.replace(',', '.'))
  }
  const sum = /^(\d+(?:[.,]\d+)?)?\s*([A-Z]{3})$/.exec(text)
  if (sum && MONEY.has(sum[2])) return asMoney(sum[2], sum[2] === 'EUR' ? 'USD' : 'EUR', sum[1]?.replace(',', '.'))

  // Names on the net
  if (/^@[a-z\d][\w-]{0,38}$/i.test(text)) return asUser(text.slice(1), 'GitHub is the one site asked for it.')
  const repo = /^([a-z\d][a-z\d-]{0,38})\/([\w.-]{1,100})$/i.exec(text)
  if (repo) return asRepo(repo[1], repo[2])
  const host = solid && hostOf(text)
  if (host && /\./.test(text)) return asHost(host, note)

  // A clue in the middle of a longer text
  if (!solid && text.split(' ').length > 3) {
    for (const part of text.split(' ')) {
      const word = refang(part.replace(/^[<("'[]+|[>)"',;:!?\].]+$/g, ''))
      if (isIp(word) || /^https?:\/\/\S+\.\S/i.test(word) || /^[^@\s]+@[^@\s]+\.\S+$/.test(word)) {
        const inside = read(word)
        if (inside?.fits.length) return { ...inside, note: 'The first address found in your text.' }
      }
    }
  }
  if (solid && /[a-z]/i.test(text) && /[\d_]/.test(text) && /^[a-z\d][\w-]{1,38}$/i.test(text)) {
    const user = text.replace(/_/g, '-')
    return { kind: 'user', label: 'User name or word', value: text, fits: [fit('github-user', { user: text.includes('_') ? user : text }), fit('wikipedia', { query: text }), fit('wikidata', { query: text }), fit('urban', { term: text })], run: ['github-user', 'wikipedia'] }
  }
  if (!/[\p{L}\d]/u.test(text)) return null
  return asWords(text)
}

/* ── Lookups by name ── */
const WORDS = {
  ipwho: 'ip geolocation geoip where located ipwho.is', 'ipapi-lite': 'ip geolocation geoip second ipapi.co', ipify: 'ip my own whoami what is my ipify.org',
  bgpview: 'asn bgp as number provider isp ripe', peeringdb: 'asn exchange internet ix data centre', otx: 'threat malware virus alienvault phishing blacklist reputation hash cve safe',
  rdap: 'whois owner registrar registration expires expiry', dnslytics: 'ip asn range cidr dns', mxrecords: 'mx mail email e-mail dns server', urlscan: 'url scan link phishing safe screenshot',
  genderize: 'gender sex male female first name', agify: 'age old first name', nationalize: 'nationality origin first name',
  binlist: 'bin card credit debit bank issuer visa mastercard', coingecko: 'crypto coin bitcoin price cryptocurrency', exchangerate: 'currency money exchange euro dollar convert converter fx', fdic: 'bank banks insured fdic',
  wikipedia: 'encyclopedia article summary', wikidata: 'facts entity q-number', openlibrary: 'book isbn author cover library', urban: 'slang meaning dictionary word definition urban',
  phone: 'phone telephone number mobile caller country code', nominatim: 'map address coordinates geocode geocoder openstreetmap where', 'open-meteo': 'weather forecast rain temperature wind sun', waqi: 'air quality pollution smog aqi pm2.5',
  'nasa-neo': 'asteroid meteor space nasa near earth', 'github-user': 'github profile user developer', 'github-repo': 'github repository repo code stars', picsum: 'photo picture image placeholder lorem', randomuser: 'random fake test person identity persona', joke: 'joke funny random laugh',
}
const INDEX = OSINT_TOOLS.map((t) => ({
  id: t.id,
  words: `${t.id} ${t.title} ${WORDS[t.id] || ''}`.toLowerCase().split(/[^\p{L}\d.]+/u).filter(Boolean),
}))

/** Lookups whose name starts with these words: 'wea' finds the weather. */
export function findTools(raw, extra = []) {
  const asked = String(raw ?? '').toLowerCase().trim()
  if (asked.length < 3 || /[@/:]/.test(asked)) return []
  const exact = OSINT_TOOLS.find((t) => t.id === asked || t.title.toLowerCase() === asked)
  if (exact) return [exact.id]
  const parts = asked.split(/\s+/)
  return [...INDEX, ...extra.map((t) => ({ id: t.id, words: `${t.id} ${t.title} ${t.desc}`.toLowerCase().split(/\W+/) }))]
    .filter(({ words }) => parts.every((p) => words.some((w) => w.startsWith(p)))).map((t) => t.id)
}
